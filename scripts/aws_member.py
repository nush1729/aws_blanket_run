"""Explicit operator assignment after Cognito registration. No client role claims."""

import argparse
import re
import boto3
from backend.aws.store import Store, pack
from backend.aws.transactions import component


def assign(store, subject, role, scope):
    component(subject)
    patterns = {
        "COORD": "C1",
        "VOL": r"V[1-6]",
        "POINT": r"P[1-9][0-9]{0,2}",
        "SHELTER": r"S[1-9][0-9]{0,2}",
    }
    if role not in patterns or not re.fullmatch(patterns[role], scope):
        raise ValueError("Invalid role or scope")
    org = store.get(store.opk, "META")
    if not org:
        raise ValueError("Seed an organization first")
    shift = component(org["activeShift"])
    pk = store.opk + "#SHIFT#" + shift
    if role != "COORD":
        prefix = {"VOL": "VOL", "POINT": "PT", "SHELTER": "SH"}[role]
        if not store.get(pk, prefix + "#" + scope):
            raise ValueError("Assignment target does not exist")
    rows = [
        dict(
            PK=store.opk,
            SK="USER#" + subject,
            v=1,
            enabled=True,
            role=role,
            scopeId=scope,
        ),
        dict(PK=store.opk, SK="ASSIGN#" + scope, subject=subject, v=1),
    ]
    store.client.transact_write_items(
        TransactItems=[
            {
                "Put": {
                    "TableName": store.table,
                    "Item": pack(row),
                    "ConditionExpression": "attribute_not_exists(PK)",
                }
            }
            for row in rows
        ]
    )


def main():
    p = argparse.ArgumentParser(description=__doc__)
    for name in ["profile", "table", "org", "pool", "username", "role", "scope"]:
        p.add_argument("--" + name, required=True)
    p.add_argument("--region", default="ap-south-1")
    args = p.parse_args()
    # Operator runs this only after deployment approval, with temporary credentials.
    session = boto3.Session(profile_name=args.profile, region_name=args.region)
    user = session.client("cognito-idp").admin_get_user(
        UserPoolId=args.pool, Username=args.username
    )
    if not user["Enabled"] or user["UserStatus"] != "CONFIRMED":
        raise ValueError("User must be enabled and confirmed")
    subject = next(a["Value"] for a in user["UserAttributes"] if a["Name"] == "sub")
    assign(
        Store(session.client("dynamodb"), args.table, args.org),
        subject,
        args.role,
        args.scope,
    )
    print("Membership assigned. No identifiers printed.")


if __name__ == "__main__":
    main()
