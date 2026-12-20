# AWS runbook · cost-controlled path to a hosted Ember demo

Written 20 December 2026 IST. Budget ceiling: USD 99 of credits. Nothing below has been executed. Every cloud step needs the owner's explicit go-ahead.

## State of the local work (verified 20 Dec)

| Piece | State |
| --- | --- |
| Transaction compiler (`backend/aws/transactions.py`) | Done, tested |
| DynamoDB store, receipts, revision guards (`backend/aws/store.py`) | Done. 30 AWS tests pass against DynamoDB Local, including the competing-claim race |
| Lambda handler, JWT claim checks, no demo actors (`backend/aws/handler.py`) | Done locally |
| SAM template (`infrastructure/template.yaml`) | Passes cfn-lint. 32 routes, Cognito Lite, provisioned 20/20 DynamoDB, 1-day logs |
| Browser adapter (`cloud-client`) | Built. Adapter smoke test passes against a synthetic provider |
| Lambda package (`scripts/build_lambda.py`) | Builds release/lambda.zip locally |
| Role assignment (`scripts/aws_member.py`) and seed (`scripts/aws_seed.py`) | Written, operator-only |
| Frontend hosting | Added 20 Dec: private S3 bucket, CloudFront with origin access control, HTTPS redirect, security headers, and a viewer-request function that rewrites extensionless deep links to index.html while leaving /auth-adapter.js and /public-config.json as files. cfn-lint passes. Not deployed. The `AppOrigin` parameter is gone: the CloudFront domain feeds Cognito callbacks and API CORS, with no circular dependency |
| Hosted self-service onboarding / invitation redemption | Not implemented. Roles are assigned by the operator script |
| SAM CLI, AWS CLI | Not installed |

## Cost guardrails (do these before any deploy)

1. Billing → Budgets: create a USD 20 monthly budget with alerts at 50 percent and 80 percent, emailed to the owner.
2. Billing → Free Tier / Credits: record plan label, credit balance and expiry. Credits cover most services but not every one.
3. Use one region (ap-south-1) and one stack named `ember-demo`. Never leave a second stack running.
4. Keep DynamoDB provisioned at 20/20 (allowance is 25; transactions cost double, so 5 would throttle the claim race), Lambda 256 MB, log retention 1 day, API throttling 5/10.
5. Avoid: NAT gateways, WAF, Cognito Plus tier, provisioned concurrency, Bedrock/SageMaker, extra regions, CloudFront paid plans.
6. After each test session check Cost Explorer. Expected demo cost is under USD 5 a month. Tear down with `sam delete` after the event. The table has Retain, so delete it manually after exporting evidence.

## Workflow

1. Owner: read plan label, credits and expiry from Billing. Create the budget alert. (30 min)
2. Dev: install AWS CLI and SAM CLI after owner approval, then configure a least-privilege IAM Identity Center or IAM user profile. The owner enters keys. Keys are never shared with the assistant.
3. Done locally: hosting resources are in the template. A single deploy creates everything. Caching is disabled for the demo so config changes show at once. Delete the bucket contents before `sam delete`.
4. Dev: `sam validate`, then `sam build`, then `sam deploy --guided` with the owner present. Capture outputs (API URL, issuer, client ID, auth domain).
5. Dev: generate public-config.json from outputs. Run `scripts/package.py --config ... --adapter cloud-client/dist/auth-adapter.js`. Upload to S3. Invalidate CloudFront.
6. Owner: sign up two or three real test accounts in the hosted UI. Dev runs `scripts/aws_seed.py` once, then `scripts/aws_member.py` to assign COORD, VOL, POINT and SHELTER roles.
7. Joint acceptance on the hosted URL: callback and sign-out, role denial, a claim race from two accounts, retry after a lost response, partial delivery with a return, shortage freeze, recount and reconcile. Then a physical-phone pass using docs/PHONE_REVIEW.md.
8. Record redacted evidence with `scripts/checkpoint.py --owner cloud`. Update docs/TEST_RESULTS.md.
9. Tear down, or keep the stack for the demo window only.

## Priorities

1. Billing eligibility and budget alert (blocks everything).
2. ~~Hosting resources in the template~~ (done locally).
3. Deploy, configure and seed.
4. Joint acceptance and phone review.
5. Hosted invitation redemption and team onboarding (can be replaced by the operator script for the hackathon demo).
6. Polish: demo video, README, architecture diagram.

## Alignment with the original Developer 2 plan (checked 20 Dec)

Matches: one account, one region (ap-south-1), single table with PK/SK and no GSIs, one SAM stack, JWT authorizer with the `blanket-run/access` scope, receipts and events in the same transaction, one-day logs, no paid add-ons, local DynamoDB first, review the change set before executing.

Deliberate differences:
- Hosting is S3 + CloudFront from the template, not manual Amplify upload. If the Free plan blocks CloudFront, fall back to Amplify manual deploy and add an origin parameter back to the template.
- DynamoDB default is 20/20 provisioned as in the plan (the earlier 5/5 would throttle transactions).
- No EventBridge expiry schedule. The plan marks it optional. Expiry uses the coordinator's manual command.
- MFA for privileged users is not configured yet. Open item, optional for the demo.

Deploy with `sam deploy --guided --no-execute-changeset`, inspect the change set, then execute. Use a named profile (`blanket-demo`). The plan's 19 Dec 18:00 IST target has passed: confirm the real hackathon submission deadline before scheduling.

## Deployment record · 20 December 2026 IST

Stack `ember-demo` in ap-south-1 created from the reviewed change set (CREATE_COMPLETE). Free plan account, credits ample, CloudFront accepted. App origin https://d1sutx2ctjn8oe.cloudfront.net. Static site, unauthenticated API (401) and deep links verified. Four test accounts were registered and assigned C1, V1, P1 and S1 with `scripts/aws_member.py`. Hosted end-to-end acceptance (claim, receipt, return, recount) is still to be run by the owners. Rotate the synthetic shift with `scripts.aws_seed --rotate` before each rehearsal because seeded site windows last about 90 minutes. Teardown: empty the site bucket, `sam delete --stack-name ember-demo`, then delete the retained table.


## Hosted acceptance review · 20 December 2026 IST

The Ember demo stack in ap-south-1 is deployed and reports CREATE_COMPLETE. The hosted site and deep links respond successfully. All 32 deployed API routes match the contract and returned 401 without a token. This verifies route coverage and unauthenticated access only.

A signed-in volunteer claimed 20 blankets. The shelter reduced its request to 10 before the point confirmed pickup of 10. The shelter confirmed receipt of 10. DynamoDB showed 20 free, zero reserved and zero on board. The point reported a count of 19, submitted the recount and the coordinator approved it. The final ledger showed 19 free, 10 delivered and one loss against 30 initial units. Seven events were present. The old shift was preserved and a fresh synthetic shift used.

Local verification passed 87 Python tests with one skipped and 30 AWS tests against DynamoDB Local. The hosted map preview opened, but registration was not submitted. Hosted returns, authenticated denial cases, lost-response retries, concurrent claims and map registration still need verification. Self-service team invitations, coordinator MFA and scheduled expiry are not implemented. Operator role assignment and manual expiry remain available. Record teardown ownership and timing and complete the independent phone review before release.

No deployment, deletion or GitHub push was performed during this review. Keep credentials and personal identifiers out of evidence.

See [hosted acceptance evidence](HOSTED_ACCEPTANCE.md).
