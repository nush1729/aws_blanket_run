# AWS integration · local foundation

The user has taken over the former Developer 2 responsibilities. Work continues on aws-integration from ae3998a. No previous AWS implementation was supplied. The user reports having a Free Tier account. Exact account plan, expiry and service eligibility remain unverified. No AWS calls or provisioning have occurred.

## Find the account plan

1. Sign in to https://console.aws.amazon.com/console/home and inspect the Cost and usage widget for free-plan expiry and days remaining. If absent, look for the widget in Add widgets.
2. Open https://console.aws.amazon.com/billing/ and inspect Free Tier. The Credits page shows credit expiry, which must be distinguished from account-plan expiry.
3. For the newer simplified experience, open https://settings.aws.com and select Billing for Free Tier days and credits.
4. Record only the plan label and expiry or days remaining. Keep account identifiers, credentials and billing amounts private. Deployment remains subject to the existing zero-spending gate.

Verified guidance from [AWS usage tracking](https://docs.aws.amazon.com/awsaccountbilling/latest/aboutv2/tracking-free-tier-usage.html) and [AWS Settings billing](https://docs.aws.amazon.com/accounts/latest/reference/view-billing-information.html).

## Local foundation

Python 3.14.6, Node 22.17.1 and Java 26.0.2 are available. AWS CLI and SAM CLI were not found. The baseline 57 tests and contract checksum were verified.

backend/aws/transactions.py compiles native Python transaction values from engine plans. It guards enabled membership, active organization shift, open shift and entity revisions. Changed items carry their own conditions. New items, audit events and receipts require absence. The receipt stores the exact canonical intent fields for subsequent comparison. It is scoped by tenant, shift and subject. Finite floating values become Decimal for SDK serialization. Tests use the published 20-unit claim fixture and verify duplicate targets and unguarded writes are rejected.

The transaction model follows [DynamoDB transaction constraints](https://docs.aws.amazon.com/amazondynamodb/latest/APIReference/API_TransactWriteItems.html). No network operation is implemented here. No concurrency or persistence claim is established by compiler tests.

## Work remaining

- Add SDK serialization, item and transaction byte-size limits, coherent snapshot loading and a persistent adapter. Establish META revision changes on policy, matrix and registry updates. Preserve the current engine's field names when storing rows.
- Implement conditional transaction execution, retry receipt lookup and authorized replay. Test concurrency and rollback with DynamoDB Local before cloud verification.
- Implement authenticated API handlers, tenant membership and onboarding, hosted browser adapter and runtime packaging.
- Create and validate infrastructure after selecting an eligible account configuration. The local Python version is not yet a selected Lambda runtime.
- Review all contract cases, physical phone usability and deployment cleanup.

Run `.venv/bin/python -m pytest tests/aws -q` to verify the compiler. It has 13 passing tests. This stage remains partial.
