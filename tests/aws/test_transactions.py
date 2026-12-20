from copy import deepcopy
from decimal import Decimal
import json
from pathlib import Path
import pytest
from backend.aws.transactions import compile_transaction, numbers, component

CASE = json.loads(
    (Path(__file__).resolve().parents[2] / "shared/claim-plan.json").read_text()
)


def compile(plan=None, **kw):
    params = dict(
        table="BlanketRun",
        org="D",
        shift="T1",
        subject="subject-1",
        command=CASE["command"],
        membership_version=1,
        organization_version=1,
        shift_version=1,
    )
    return compile_transaction(plan or CASE["plan"], **(params | kw))


def test_real_claim_plan_has_one_target_per_item_and_atomic_receipt():
    result = compile()
    actions = result["TransactItems"]
    assert len(actions) == 11
    targets = []
    for action in actions:
        body = next(iter(action.values()))
        row = body.get("Item", body.get("Key"))
        targets.append((row["PK"], row["SK"]))
    assert len(set(targets)) == len(actions)
    stock = next(
        a["Put"]["Item"]
        for a in actions
        if "Put" in a and a["Put"]["Item"]["SK"] == "STOCK#P1#BLK"
    )
    assert (stock["F"], stock["R"]) == (10, 20)
    receipt = actions[-1]["Put"]["Item"]
    assert receipt["status"] == 201
    assert receipt["result"] == CASE["plan"]["result"]
    assert receipt["intent"]["body"] == CASE["command"]["body"]
    assert "subject-1" in receipt["PK"]
    assert "attribute_not_exists" in actions[-1]["Put"]["ConditionExpression"]


@pytest.mark.parametrize(
    "field", ["membership_version", "organization_version", "shift_version"]
)
def test_invalid_guard_version(field):
    with pytest.raises(ValueError):
        compile(**{field: True})


@pytest.mark.parametrize("mutation", ["unguarded", "duplicate", "revision"])
def test_malformed_plan_rejected(mutation):
    plan = deepcopy(CASE["plan"])
    if mutation == "unguarded":
        plan["expected"] = plan["expected"][:2]
    if mutation == "duplicate":
        plan["writes"].append(plan["writes"][0])
    if mutation == "revision":
        plan["writes"][0]["row"]["v"] = 999
    with pytest.raises(ValueError):
        compile(plan)


def test_tenant_and_shift_are_part_of_every_key():
    with pytest.raises(ValueError):
        compile(shift="T2")
    for action in compile(org="OTHER")["TransactItems"]:
        body = next(iter(action.values()))
        assert body.get("Item", body.get("Key"))["PK"].startswith("ORG#OTHER")


@pytest.mark.parametrize("bad", ["D#SHIFT#T1", "", None, "a/b"])
def test_key_components(bad):
    with pytest.raises(ValueError):
        component(bad)


def test_decimal_conversion_preserves_booleans_and_counts():
    assert numbers({"n": 30, "ok": True, "lat": 28.61}) == {
        "n": 30,
        "ok": True,
        "lat": Decimal("28.61"),
    }
    with pytest.raises(ValueError):
        numbers(float("nan"))
    with pytest.raises(ValueError):
        numbers(float("inf"))
