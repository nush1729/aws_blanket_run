# Project status · 18 December 2026 IST

**App** · Local candidate 2af60e8 on app/vertical-slice. [Test results](TEST_RESULTS.md) cover 57 Python tests, 21 browser tests, five scenarios and one intercepted hosted smoke check.

**Cloud** · Developer 2 owns cost clearance, adapter, config, hosted verification and deployment. No live cloud sign-off, public release or spending is recorded here.

**Combined gate** · Seven of twelve numbered app stages are marked locally done, four partial and one blocked in the [tracker](TASK_TRACKER.md). This is a count of stages only. A joint mandatory-gate percentage awaits agreement and evidence from both owners.

**Next checkpoint** · Compare [v1.2](MAPPED_SITES.md) with Developer 2, agree onboarding and transaction conditions, then follow [next steps](NEXT_STEPS.md).

[Developer 1 release checklist](RELEASE_CHECKLIST.md) · Five stages remain open, including live integration and independent usability testing.

[Ember brand revision](BRAND.md) · The client branding and demo contact address have changed. Existing AWS configuration names and the v1.2 schema stay unchanged.

## AWS foundation started

The user has taken over AWS integration. Local persistence, handler, infrastructure template and browser adapter now exist. 87 Python tests pass, and 30 AWS tests pass against DynamoDB Local including the competing-claim race. No live identity, hosting or deployment has been verified. Hosting (S3 + CloudFront) is in the template, lint-clean and undeployed. Next: billing eligibility, then deploy. See [runbook](AWS_RUNBOOK.md). See [AWS setup](AWS_SETUP.md) for account checks, tooling and remaining implementation.


## Hosted acceptance review · 20 December 2026 IST

The Ember demo stack in ap-south-1 is deployed and reports CREATE_COMPLETE. The hosted site and deep links respond successfully. All 32 deployed API routes match the contract and returned 401 without a token. This verifies route coverage and unauthenticated access only.

A signed-in volunteer claimed 20 blankets. The shelter reduced its request to 10 before the point confirmed pickup of 10. The shelter confirmed receipt of 10. DynamoDB showed 20 free, zero reserved and zero on board. The point reported a count of 19, submitted the recount and the coordinator approved it. The final ledger showed 19 free, 10 delivered and one loss against 30 initial units. Seven events were present. The old shift was preserved and a fresh synthetic shift used.

Local verification passed 87 Python tests with one skipped and 30 AWS tests against DynamoDB Local. The hosted map preview opened, but registration was not submitted. Hosted returns, authenticated denial cases, lost-response retries, concurrent claims and map registration still need verification. Self-service team invitations, coordinator MFA and scheduled expiry are not implemented. Operator role assignment and manual expiry remain available. Record teardown ownership and timing and complete the independent phone review before release.

No deployment, deletion or GitHub push was performed during this review. Keep credentials and personal identifiers out of evidence.

See [hosted acceptance evidence](HOSTED_ACCEPTANCE.md).


## Delhi region and new pages · 20 December 2026 IST

Delhi locality names, static road routes, a local cold-night forecast model, route cards, a mock scoreboard, pledge and partner pages and a refreshed landing page were added without AWS or contract changes. See [Delhi region](DELHI.md). The 87 Python tests and 22 browser tests pass locally. Hosted deployment of this build is pending. Hosted returns, denial checks and retry checks still need to run against the final build.
