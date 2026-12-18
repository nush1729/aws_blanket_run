import json
from pathlib import Path
from jsonschema import Draft202012Validator
from backend.domain.engine import check_invariants, decide


def load(path):
    return json.loads(Path(path).read_text())


def test_openapi_examples():
    spec = load("shared/openapi.yaml")
    for ex in load("shared/examples.json"):
        operation = spec["paths"][ex["path"]][ex["method"]]

        def validate(part, data):
            schema = dict(
                part["content"]["application/json"]["schema"],
                components=spec["components"],
            )
            Draft202012Validator.check_schema(schema)
            Draft202012Validator(schema).validate(data)

        if "body" in ex:
            validate(operation["requestBody"], ex["body"])
        validate(
            operation["responses"].get(ex["status"], operation["responses"]["default"]),
            ex["response"],
        )


def test_shared_seed_and_plan():
    for name in load("fixtures/manifest.json")["scenarios"].values():
        s = load("fixtures/" + name + ".json")
        check_invariants(s)
        assert (
            sum(st["F"] + st["R"] for st in s["stocks"].values() if st["sku"] == "BLK")
            == 82
        )
    x = load("shared/claim-plan.json")
    plan = decide(load("fixtures/standard.json"), x["command"], x["actor"], x["now"])
    assert x["plan"] == plan
    assert len(plan["expected"]) == 6 and len(plan["writes"]) == 4
