<!-- edc92abb-e12f-52a0-b833-2d1e5d14b480 -->
## Stage 00–01 · Local transaction foundation · PARTIAL

**owner** "cloud"

**stage** "00–01 · Local transaction foundation"

**status** "PARTIAL"

**startedIST** "2026-12-20T02:37:23.160516+00:00"

**done** ["Verified baseline contract", "Implemented pure transaction compiler", "13 compiler tests passed"]

**decisions** ["User takes over AWS ownership", "Canonical intent stored in subject-scoped receipt"]

**commands** [".venv/bin/python -m pytest tests/aws -q"]

**tests** [{"name": "13 compiler tests", "environment": "local", "outcome": "PASS"}]

**issues** ["Account eligibility unverified", "AWS CLI and SAM unavailable"]

**remaining** ["Persistence adapter, auth, infrastructure and cloud evidence"]

**handoff** "docs/AWS_SETUP.md"

**artifacts** ["backend/aws/transactions.py", "docs/AWS_SETUP.md"]

**finishedIST** "2026-12-20T08:07:23.240146+05:30"

**headBeforeLog** "ae3998a"

**workingPaths** "?? backend/aws/\n?? tests/aws/"

<!-- 3038b209-f726-582e-94aa-4a1318cdd35e -->
## Stage 02-05 · Local AWS persistence, handler, template, adapter · PARTIAL

**owner** "cloud"

**stage** "02-05 · Local AWS persistence, handler, template, adapter"

**status** "PARTIAL"

**startedIST** "2026-12-20T09:00:00+05:30"

**done** ["DynamoDB store with receipts and revision guards", "Lambda handler with JWT claim checks", "SAM template passes cfn-lint", "Browser adapter bundle and adapter check", "Lambda zip builds locally", "Role assignment and seed tools"]

**decisions** ["Operator assigns roles for the demo", "Hosting to be added as S3 plus CloudFront", "USD 99 credit ceiling with budget alerts"]

**commands** [".venv/bin/python -m pytest -q", "EMBER_DYNAMODB_LOCAL=http://127.0.0.1:8098 .venv/bin/python -m pytest tests/aws -q", "cfn-lint infrastructure/template.yaml", "node frontend/adapter-check.mjs"]

**tests** [{"name": "Full Python suite 87 passed 1 skipped (Moto)", "environment": "local", "outcome": "PASS"}, {"name": "30 AWS tests incl. race on DynamoDB Local", "environment": "local", "outcome": "PASS"}, {"name": "cfn-lint", "environment": "local", "outcome": "PASS"}]

**issues** ["Account plan and credit expiry unverified", "AWS CLI and SAM CLI not installed", "No hosting resources in template"]

**remaining** ["Hosting resources", "Deploy", "Hosted onboarding", "Joint acceptance", "Phone review"]

**handoff** "docs/AWS_RUNBOOK.md"

**finishedIST** "2026-12-20T11:29:56.613843+05:30"

**headBeforeLog** "aa35b92"

**workingPaths** "M backend/aws/transactions.py\n M tests/aws/test_transactions.py\n?? backend/aws/handler.py\n?? backend/aws/store.py\n?? cloud-client/\n?? infrastructure/\n?? tests/aws/conftest.py\n?? tests/aws/test_store.py"

<!-- 808fa37f-36ac-53dc-a871-638c4daa3177 -->
## Stage Hosted acceptance review · PARTIAL

**owner** "cloud"

**stage** "Hosted acceptance review"

**status** "PARTIAL"

**startedIST** "2026-12-20T15:00:00+05:30"

**done** ["Verified deployed stack and static routes", "Compared 32 API routes with contract and checked unsigned denial", "Confirmed hosted claim, request reduction, pickup, receipt and stock reconciliation against DynamoDB"]

**decisions** ["Use synthetic shift for acceptance", "Keep deployment unchanged and preserve prior shift"]

**commands** [".venv/bin/python -m pytest -q", "EMBER_DYNAMODB_LOCAL=http://127.0.0.1:8098 .venv/bin/python -m pytest tests/aws -q"]

**tests** [{"name": "Python suite 87 passed 1 skipped", "outcome": "PASS", "environment": "local"}, {"name": "DynamoDB Local 30 passed", "outcome": "PASS", "environment": "local"}, {"name": "32 unsigned routes returned 401", "outcome": "PASS", "environment": "hosted"}, {"name": "Hosted claim to receipt and recount approval", "outcome": "PASS", "environment": "hosted"}]

**issues** ["Hosted return, mapped registration and exhaustive role denial remain unverified", "Self-service membership and coordinator MFA remain open"]

**remaining** ["Verify hosted return and site registration", "Verify authenticated endpoint denials and retry behavior", "Record teardown owner and date", "Complete independent phone review"]

**handoff** "docs/AWS_RUNBOOK.md"

**finishedIST** "2026-12-20T15:18:48.516125+05:30"

**headBeforeLog** "7697daa"

**workingPaths** ""

