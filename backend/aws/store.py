"""DynamoDB adapter using the low-level SDK, with durable command recovery."""

from decimal import Decimal
import json
from uuid import UUID
from boto3.dynamodb.types import TypeSerializer, TypeDeserializer
from botocore.exceptions import ClientError, BotoCoreError
from backend.aws.transactions import compile_transaction, component, numbers, entity_key
from backend.domain.engine import DomainError, require, decide, check_invariants
from backend.domain.queries import read

SER, DES = TypeSerializer(), TypeDeserializer()


def pack(row):
    return {k: SER.serialize(v) for k, v in numbers(row).items()}


def unpack(row):
    def native(v):
        if isinstance(v, Decimal):
            return int(v) if v == v.to_integral_value() else float(v)
        if isinstance(v, dict):
            return {k: native(x) for k, x in v.items()}
        if isinstance(v, list):
            return [native(x) for x in v]
        return v

    return native({k: DES.deserialize(v) for k, v in row.items()})


def wire_transaction(transaction):
    actions = []
    for action in transaction["TransactItems"]:
        kind, body = next(iter(action.items()))
        body = dict(body)
        for field in ("Item", "Key", "ExpressionAttributeValues"):
            if field in body:
                body[field] = pack(body[field])
        # Conservative serialized-byte caps below DynamoDB limits.
        if "Item" in body and len(json.dumps(body["Item"]).encode()) > 300_000:
            raise DomainError(409, "ITEM_LIMIT")
        actions.append({kind: body})
    result = {"TransactItems": actions}
    require(len(json.dumps(result).encode()) <= 3_000_000, "TRANSACTION_LIMIT")
    return result


class Store:
    def __init__(self, client, table, org):
        self.client, self.table, self.org = client, table, component(org)
        self.opk = "ORG#" + self.org

    def get(self, pk, sk):
        r = self.client.get_item(
            TableName=self.table, Key=pack({"PK": pk, "SK": sk}), ConsistentRead=True
        )
        return unpack(r["Item"]) if "Item" in r else None

    def query(self, pk, reverse=False):
        args = dict(
            TableName=self.table,
            KeyConditionExpression="PK = :pk",
            ExpressionAttributeValues=pack({":pk": pk}),
            ConsistentRead=True,
            ScanIndexForward=not reverse,
        )
        rows = []
        while True:
            result = self.client.query(**args)
            rows.extend(unpack(i) for i in result["Items"])
            require(len(rows) <= 2000, "SHIFT_TOO_LARGE", 503)
            if not result.get("LastEvaluatedKey"):
                return rows
            args["ExclusiveStartKey"] = result["LastEvaluatedKey"]

    def membership(self, subject):
        component(subject)
        m = self.get(self.opk, "USER#" + subject)
        if not m or m.get("enabled") is not True:
            raise DomainError(
                403,
                "MEMBERSHIP_REQUIRED",
                "Your account needs an enabled team assignment. Contact your coordinator.",
            )
        role = m.get("role")
        scope = m.get("scopeId", "")
        import re

        patterns = {
            "COORD": "C1",
            "VOL": r"V[1-6]",
            "POINT": r"P[1-9][0-9]{0,2}",
            "SHELTER": r"S[1-9][0-9]{0,2}",
        }
        require(
            role in patterns and re.fullmatch(patterns[role], scope),
            "MEMBERSHIP_REQUIRED",
            403,
        )
        return m

    def snapshot(self, subject, requested=None):
        for _ in range(3):
            member = self.membership(subject)
            org = self.get(self.opk, "META")
            require(org, "SHIFT_UNAVAILABLE", 503)
            shift = component(org["activeShift"])
            require(requested is None or requested == shift, "SHIFT_CHANGED")
            pk = self.opk + "#SHIFT#" + shift
            before = self.get(pk, "META")
            require(before and before.get("status") == "OPEN", "SHIFT_CLOSED")
            rows = self.query(pk)
            events = self.query(pk + "#EV", True)
            after = self.get(pk, "META")
            if (
                before != after
                or org != self.get(self.opk, "META")
                or member != self.membership(subject)
            ):
                continue
            s = {k: {} for k in ("sites", "stocks", "needs", "volunteers", "runs")}
            s.update(
                shift=shift,
                catalog=before["catalog"],
                matrix=before["matrix"],
                events=[],
                receipts={},
            )
            prefixes = {
                "PT": "sites",
                "SH": "sites",
                "STOCK": "stocks",
                "NEED": "needs",
                "VOL": "volunteers",
                "RUN": "runs",
            }
            for row in rows:
                if row["SK"] == "META":
                    continue
                prefix, identifier = row["SK"].split("#", 1)
                entity = prefixes[prefix]
                s[entity][identifier.replace("#", "~")] = {
                    k: v for k, v in row.items() if k not in ("PK", "SK")
                }
            s["events"] = [
                {k: v for k, v in r.items() if k not in ("PK", "SK")} for r in events
            ]
            check_invariants(s)
            return s, member, org, before
        raise DomainError(503, "SNAPSHOT_BUSY")

    def receipt(self, subject, shift, key):
        return self.get(
            self.opk + "#SHIFT#" + component(shift) + "#ID#" + component(subject),
            "CMD#" + str(UUID(key)),
        )

    def authorize_replay(self, subject, shift):
        self.membership(subject)
        org = self.get(self.opk, "META")
        require(org and org.get("activeShift") == shift, "SHIFT_CHANGED")
        meta = self.get(self.opk + "#SHIFT#" + shift, "META")
        require(meta and meta.get("status") == "OPEN", "SHIFT_CLOSED")

    def read(self, subject, path, shift, query, now):
        if path.startswith("commands/"):
            self.authorize_replay(subject, shift)
            r = self.receipt(subject, shift, path[9:])
            require(r, "UNKNOWN", 404)
            return dict(committed=True, status=r["status"], result=r["result"])
        s, m, _, _ = self.snapshot(subject, shift)
        return read(s, path, dict(m, sub=subject), query, now)

    def command(self, subject, command, now):
        intent = {k: command[k] for k in ("method", "path", "body", "shift")}

        def recover():
            self.authorize_replay(subject, command["shift"])
            r = self.receipt(subject, command["shift"], command["key"])
            if r:
                require(r["intent"] == intent, "KEY_REUSE")
                return r["status"], r["result"]

        original = recover()
        if original:
            return original
        s, m, o, meta = self.snapshot(subject, command["shift"])
        plan = decide(s, command, dict(m, sub=subject), now)
        tx = compile_transaction(
            plan,
            table=self.table,
            org=self.org,
            shift=s["shift"],
            subject=subject,
            command=command,
            membership_version=m["v"],
            organization_version=o["v"],
            shift_version=meta["v"],
        )
        try:
            self.client.transact_write_items(**wire_transaction(tx))
        except (ClientError, BotoCoreError):
            original = recover()
            if original:
                return original
            # Missing receipt is inconclusive. Preserve the original browser key.
            raise DomainError(503, "OUTCOME_UNKNOWN")
        return plan["status"], plan["result"]
