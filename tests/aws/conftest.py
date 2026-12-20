import os
import time
from uuid import uuid4
import boto3
import pytest
from moto import mock_aws
from backend.aws.store import Store, pack
from backend.aws.transactions import entity_key
from backend.local.seed import seed


@pytest.fixture
def cloud(monkeypatch):
    endpoint = os.getenv("EMBER_DYNAMODB_LOCAL")
    if endpoint and endpoint != "http://127.0.0.1:8098":
        raise RuntimeError("Tests only allow the dedicated loopback endpoint")
    mock = mock_aws()
    if not endpoint:
        mock.start()
    client = boto3.client(
        "dynamodb",
        region_name="ap-south-1",
        endpoint_url=endpoint,
        aws_access_key_id="localtest",
        aws_secret_access_key="localtest",
    )
    table = "EmberTest" + uuid4().hex
    client.create_table(
        TableName=table,
        KeySchema=[
            {"AttributeName": "PK", "KeyType": "HASH"},
            {"AttributeName": "SK", "KeyType": "RANGE"},
        ],
        AttributeDefinitions=[
            {"AttributeName": k, "AttributeType": "S"} for k in ["PK", "SK"]
        ],
        BillingMode="PAY_PER_REQUEST",
    )
    store = Store(client, table, "D")
    now = int(time.time())
    s = seed(now)
    s["shift"] = "T1"

    def put(row):
        client.put_item(TableName=table, Item=pack(row))

    put(dict(PK="ORG#D", SK="META", activeShift="T1", v=1))
    pk = "ORG#D#SHIFT#T1"
    put(
        dict(
            PK=pk,
            SK="META",
            status="OPEN",
            v=1,
            catalog=s["catalog"],
            matrix=s["matrix"],
        )
    )
    for entity in ["sites", "stocks", "needs", "volunteers", "runs"]:
        for key, row in s[entity].items():
            put(dict(row, **entity_key(pk, entity, key)))
    for scope in ["C1", "V1", "V2", "V4", "V6", "P1", "P2", "S1", "S2"]:
        put(
            dict(
                PK="ORG#D",
                SK="USER#" + scope,
                role={"C": "COORD", "V": "VOL", "P": "POINT", "S": "SHELTER"}[scope[0]],
                scopeId=scope,
                enabled=True,
                v=1,
            )
        )
    monkeypatch.setenv("ISSUER", "https://issuer.example.invalid/pool")
    monkeypatch.setenv("CLIENT_ID", "test-client")
    yield store, now, put
    client.delete_table(TableName=table)
    if not endpoint:
        mock.stop()
