"""Operator-only creation of a synthetic demonstration shift. No reset endpoint."""
import argparse
import time
from uuid import uuid4
import boto3
from backend.aws.store import Store,pack
from backend.aws.transactions import entity_key
from backend.local.seed import seed


def initialize(store, now, rotate=False):
    org=store.get(store.opk,'META')
    if org and not rotate:raise ValueError('Organization exists. Use --rotate for a fresh shift.')
    state=seed(now);shift=state['shift'];pk=store.opk+'#SHIFT#'+shift
    rows=[dict(PK=pk,SK='META',status='OPEN',v=1,catalog=state['catalog'],matrix=state['matrix'])]
    if not org:rows.insert(0,dict(PK=store.opk,SK='META',activeShift=shift,v=1))
    for entity in ['sites','stocks','needs','volunteers','runs']:
        for key,row in state[entity].items():rows.append(dict(row,**entity_key(pk,entity,key)))
    if len(rows)>100:raise ValueError('Seed exceeds transaction limit')
    items=[{'Put':dict(TableName=store.table,Item=pack(row),ConditionExpression='attribute_not_exists(PK)')} for row in rows]
    if org:items.append({'Update':dict(TableName=store.table,Key=pack(dict(PK=store.opk,SK='META')),UpdateExpression='SET activeShift=:s, v=v+:one',ConditionExpression='v=:v',ExpressionAttributeValues=pack({':s':shift,':v':org['v'],':one':1}))})
    store.client.transact_write_items(TransactItems=items)
    return shift


def main():
    parser=argparse.ArgumentParser(description=__doc__)
    for name in ['profile','table','org']:parser.add_argument('--'+name,required=True)
    parser.add_argument('--region',default='ap-south-1')
    parser.add_argument('--rotate',action='store_true',help='Create a fresh synthetic shift for an existing organization')
    args=parser.parse_args()
    session=boto3.Session(profile_name=args.profile,region_name=args.region)
    store=Store(session.client('dynamodb'),args.table,args.org)
    shift=initialize(store,int(time.time()),args.rotate)
    print('Synthetic shift created. Set initialShift in public settings to '+shift)


if __name__=='__main__':main()
