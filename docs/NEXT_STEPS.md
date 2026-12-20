# Resume from 2af60e8

**Developer 1** · From a prepared checkout run `.venv/bin/python -m pytest -q` and `npm --prefix frontend run test:e2e`. Repeat the real sign-in, browser and transaction checks with Developer 2 after the cloud prerequisites are met. Run the [R17 phone review](PHONE_REVIEW.md) independently and verify a real phone over HTTPS.

**Developer 2 · Claude Pro** · Start with `shasum -a 256 shared/openapi.yaml`. Follow the [handoff](DEVELOPER_2_HANDOFF.md) and [amendment](MAPPED_SITES.md). Run the README setup locally before proposing a hosted change.

> Review the v1.2 registration, routing, invitation, volunteer assignment and reconciliation contracts with Developer 1. Compare guarded writes, support new optional response fields and implement hosted onboarding without local training routes. Keep the agreed cost gate and do not claim cloud evidence from the intercepted test. Record redacted results in the cloud checkpoint.

[Developer 1 release checklist](RELEASE_CHECKLIST.md) · Five stages remain open, including live integration and independent usability testing.

## AWS foundation started

The user has taken over AWS integration. Local persistence, handler, infrastructure template and browser adapter now exist. 87 Python tests pass, and 30 AWS tests pass against DynamoDB Local including the competing-claim race. No live identity, hosting or deployment has been verified. Hosting (S3 + CloudFront) is in the template, lint-clean and undeployed. Next: billing eligibility, then deploy. See [runbook](AWS_RUNBOOK.md). See [AWS setup](AWS_SETUP.md) for account checks, tooling and remaining implementation.
