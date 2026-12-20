# Project status · 18 December 2026 IST

**App** · Local candidate 2af60e8 on app/vertical-slice. [Test results](TEST_RESULTS.md) cover 57 Python tests, 21 browser tests, five scenarios and one intercepted hosted smoke check.

**Cloud** · Developer 2 owns cost clearance, adapter, config, hosted verification and deployment. No live cloud sign-off, public release or spending is recorded here.

**Combined gate** · Seven of twelve numbered app stages are marked locally done, four partial and one blocked in the [tracker](TASK_TRACKER.md). This is a count of stages only. A joint mandatory-gate percentage awaits agreement and evidence from both owners.

**Next checkpoint** · Compare [v1.2](MAPPED_SITES.md) with Developer 2, agree onboarding and transaction conditions, then follow [next steps](NEXT_STEPS.md).

[Developer 1 release checklist](RELEASE_CHECKLIST.md) · Five stages remain open, including live integration and independent usability testing.

[Ember brand revision](BRAND.md) · The client branding and demo contact address have changed. Existing AWS configuration names and the v1.2 schema stay unchanged.

## AWS foundation started

The user has taken over AWS integration. Local persistence, handler, infrastructure template and browser adapter now exist. 87 Python tests pass, and 30 AWS tests pass against DynamoDB Local including the competing-claim race. No live identity, hosting or deployment has been verified. Hosting (S3 + CloudFront) is in the template, lint-clean and undeployed. Next: billing eligibility, then deploy. See [runbook](AWS_RUNBOOK.md). See [AWS setup](AWS_SETUP.md) for account checks, tooling and remaining implementation.
