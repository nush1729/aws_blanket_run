"""Pure DynamoDB transaction compiler. No credentials, network or SDK calls.

The caller must authenticate, load a coherent snapshot and run the domain engine.
This produces native Python values for subsequent SDK serialization.
Every command advances shift META to serialize snapshot validation.
"""

from copy import deepcopy
from decimal import Decimal
import math
import re
from uuid import UUID


def component(value):
    if not isinstance(value, str) or not re.fullmatch(r"[A-Za-z0-9_.~-]{1,128}", value):
        raise ValueError("Invalid key component")
    return value


def numbers(value):
    """Preserve quantities and convert finite fractional values for the SDK."""
    if isinstance(value, float):
        if not math.isfinite(value):
            raise ValueError("Nonfinite number")
        return Decimal(str(value))
    if isinstance(value, Decimal) and not value.is_finite():
        raise ValueError("Nonfinite number")
    if isinstance(value, dict):
        return {k: numbers(v) for k, v in value.items()}
    if isinstance(value, list):
        return [numbers(v) for v in value]
    return value


def version(value, minimum=1):
    if type(value) is not int or value < minimum:
        raise ValueError("Invalid revision")
    return value


def entity_key(partition, entity, identifier):
    component(identifier)
    prefixes = {"stocks": "STOCK", "needs": "NEED", "volunteers": "VOL", "runs": "RUN"}
    if entity == "sites":
        if not re.fullmatch(r"[PS][1-9][0-9]{0,2}", identifier):
            raise ValueError("Invalid site")
        prefix = "PT" if identifier.startswith("P") else "SH"
    else:
        prefix = prefixes[entity]
    return {"PK": partition, "SK": prefix + "#" + identifier.replace("~", "#")}


def compile_transaction(
    plan,
    *,
    table,
    org,
    shift,
    subject,
    command,
    membership_version,
    organization_version,
    shift_version,
):
    """Compile an engine plan with authorization/epoch guards and durable receipt.

    META revisions must advance whenever registry, policy, routing, or active shift
    changes. A loader and persistence adapter must enforce that protocol.
    """
    if not table:
        raise ValueError("Missing table")
    org_key = "ORG#" + component(org)
    partition = org_key + "#SHIFT#" + component(shift)
    component(subject)
    key = str(UUID(command["key"]))
    if command["shift"] != shift:
        raise ValueError("Shift mismatch")
    actions = []
    targets = set()

    def add(kind, target, condition, names, values=None, item=None):
        pair = (target["PK"], target["SK"])
        if pair in targets:
            raise ValueError("Duplicate transaction target")
        targets.add(pair)
        body = {
            "TableName": table,
            "ConditionExpression": condition,
            "ExpressionAttributeNames": names,
        }
        body["Item" if kind == "Put" else "Key"] = {**(item or {}), **target}
        if values:
            body["ExpressionAttributeValues"] = values
        actions.append({kind: body})

    add(
        "ConditionCheck",
        {"PK": org_key, "SK": "USER#" + subject},
        "#v = :v AND #enabled = :yes",
        {"#v": "v", "#enabled": "enabled"},
        {":v": version(membership_version), ":yes": True},
    )
    add(
        "ConditionCheck",
        {"PK": org_key, "SK": "META"},
        "#v = :v AND #shift = :shift",
        {"#v": "v", "#shift": "activeShift"},
        {":v": version(organization_version), ":shift": shift},
    )
    add(
        "Update",
        {"PK": partition, "SK": "META"},
        "#v = :v AND #status = :open",
        {"#v": "v", "#status": "status"},
        {":v": version(shift_version), ":open": "OPEN"},
    )
    actions[-1]["Update"]["UpdateExpression"] = "SET #v = :next"
    actions[-1]["Update"]["ExpressionAttributeValues"][":next"] = shift_version + 1
    writes = {}
    for write in plan["writes"]:
        ref = (write["entity"], write["id"])
        if ref in writes:
            raise ValueError("Duplicate write")
        writes[ref] = write["row"]
    for expected in plan["expected"]:
        ref = (expected["entity"], expected["id"])
        revision = version(expected["v"], 0)
        target = entity_key(partition, *ref)
        row = writes.pop(ref, None)
        if row is not None and version(row["v"]) != revision + 1:
            raise ValueError("Write revision must advance once")
        add(
            "Put" if row is not None else "ConditionCheck",
            target,
            "#v = :v" if revision else "attribute_not_exists(#pk)",
            {"#v": "v"} if revision else {"#pk": "PK"},
            {":v": revision} if revision else None,
            row,
        )
    if writes:
        raise ValueError("Unguarded write")
    event = deepcopy(plan["event"])
    event.update(id=key, path=command["path"])
    event["sku"] = (
        "ALL"
        if command["path"]
        in ("collection-points", "mapped-points", "shelters", "volunteers/me")
        else command["body"].get("sku")
        or plan["result"].get("sku")
        or command["path"].split("~")[-1]
    )
    intent = {k: deepcopy(command[k]) for k in ("method", "path", "body", "shift")}
    for target, item in [
        ({"PK": partition + "#EV", "SK": f'{event["at"]:016d}#{key}'}, event),
        (
            {"PK": partition + "#ID#" + subject, "SK": "CMD#" + key},
            {
                "intent": intent,
                "status": plan["status"],
                "result": deepcopy(plan["result"]),
                "eventId": key,
                "createdAt": event["at"],
            },
        ),
    ]:
        add("Put", target, "attribute_not_exists(#pk)", {"#pk": "PK"}, item=item)
    if len(actions) > 100:
        raise ValueError("Transaction exceeds item limit")
    return {"TransactItems": numbers(actions)}
