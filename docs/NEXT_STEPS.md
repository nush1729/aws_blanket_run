# Resume from 2af60e8

**Developer 1** · From a prepared checkout run `.venv/bin/python -m pytest -q` and `npm --prefix frontend run test:e2e`. Repeat the real sign-in, browser and transaction checks with Developer 2 after the cloud prerequisites are met. Run the [R17 phone review](PHONE_REVIEW.md) independently and verify a real phone over HTTPS.

**Developer 2 · Claude Pro** · Start with `shasum -a 256 shared/openapi.yaml`. Follow the [handoff](DEVELOPER_2_HANDOFF.md) and [amendment](MAPPED_SITES.md). Run the README setup locally before proposing a hosted change.

> Review the v1.2 registration, routing, invitation, volunteer assignment and reconciliation contracts with Developer 1. Compare guarded writes, support new optional response fields and implement hosted onboarding without local training routes. Keep the agreed cost gate and do not claim cloud evidence from the intercepted test. Record redacted results in the cloud checkpoint.

[Developer 1 release checklist](RELEASE_CHECKLIST.md) · Five stages remain open, including live integration and independent usability testing.

## AWS foundation started

The user has taken over AWS integration. Local persistence, handler, infrastructure template and browser adapter now exist. 87 Python tests pass, and 30 AWS tests pass against DynamoDB Local including the competing-claim race. No live identity, hosting or deployment has been verified. Hosting (S3 + CloudFront) is in the template, lint-clean and undeployed. Next: billing eligibility, then deploy. See [runbook](AWS_RUNBOOK.md). See [AWS setup](AWS_SETUP.md) for account checks, tooling and remaining implementation.


## Hosted acceptance review · 20 December 2026 IST

The Ember demo stack in ap-south-1 is deployed and reports CREATE_COMPLETE. The hosted site and deep links respond successfully. All 32 deployed API routes match the contract and returned 401 without a token. This verifies route coverage and unauthenticated access only.

A signed-in volunteer claimed 20 blankets. The shelter reduced its request to 10 before the point confirmed pickup of 10. The shelter confirmed receipt of 10. DynamoDB showed 20 free, zero reserved and zero on board. The point reported a count of 19, submitted the recount and the coordinator approved it. The final ledger showed 19 free, 10 delivered and one loss against 30 initial units. Seven events were present. The old shift was preserved and a fresh synthetic shift used.

Local verification passed 87 Python tests with one skipped and 30 AWS tests against DynamoDB Local. The hosted map preview opened, but registration was not submitted. Hosted returns, authenticated denial cases, lost-response retries, concurrent claims and map registration still need verification. Self-service team invitations, coordinator MFA and scheduled expiry are not implemented. Operator role assignment and manual expiry remain available. Record teardown ownership and timing and complete the independent phone review before release.

No deployment, deletion or GitHub push was performed during this review. Keep credentials and personal identifiers out of evidence.

See [hosted acceptance evidence](HOSTED_ACCEPTANCE.md).


The production frontend build and 21 local browser tests passed. The billing console showed no budget configured. Set up a budget alert with the account owner. See [hosted acceptance](HOSTED_ACCEPTANCE.md).


## Delhi region and new pages · 20 December 2026 IST

Delhi locality names, static road routes, a local cold-night forecast model, route cards, a mock scoreboard, pledge and partner pages and a refreshed landing page were added without AWS or contract changes. See [Delhi region](DELHI.md). The 87 Python tests and 22 browser tests pass locally. Hosted deployment of this build is pending. Hosted returns, denial checks and retry checks still need to run against the final build.

## Hero, role tiles and wording cleanup · 20 December 2026 IST

The home page now opens on an animated illustration with a live Delhi chip, the repeated illustration became four role tiles, the logo underline and the home dashboards link were removed, and demo or synthetic wording was taken out of visible text. The hosted site was rebuilt, uploaded and the shift rotated to T-c5c7bf. An unauthenticated claim returns 401. The signed-in claim flow on the new shift is not yet run because it needs a person to sign in. Still open: hosted returns, rerouting, mapped-site saving, denial checks on every endpoint and the independent phone review.
