"""Operator-only creation of a synthetic demonstration shift. No reset endpoint."""
import argparse
import time
from uuid import uuid4
import boto3
from backend.aws.store import Store,pack
from backend.aws.transactions import entity_key
from backend.local.seed import seed


def initialize(store, now):
    if store.get(store.opk,'META'):raise ValueError('Organization exists. Refusing to reset it.')
    state=seed(now);shift=state['shift'];pk=store.opk+'#SHIFT#'+shift
    rows=[dict(PK=store.opk,SK='META',activeShift=shift,v=1),
          dict(PK=pk,SK='META',status='OPEN',v=1,catalog=state['catalog'],matrix=state['matrix'])]
    for entity in ['sites','stocks','needs','volunteers','runs']:
        for key,row in state[entity].items():rows.append(dict(row,**entity_key(pk,entity,key)))
    if len(rows)>100:raise ValueError('Seed exceeds transaction limit')
    store.client.transact_write_items(TransactItems=[{'Put':dict(TableName=store.table,Item=pack(row),ConditionExpression='attribute_not_exists(PK)')} for row in rows])
    return shift


def main():
    parser=argparse.ArgumentParser(description=__doc__)
    for name in ['profile','table','org']:parser.add_argument('--'+name,required=True)
    parser.add_argument('--region',default='ap-south-1')
    args=parser.parse_args()
    session=boto3.Session(profile_name=args.profile,region_name=args.region)
    store=Store(session.client('dynamodb'),args.table,args.org)
    shift=initialize(store,int(time.time()))
    print('Synthetic shift created. Set initialShift in public settings to '+shift)


if __name__=='__main__':main()
