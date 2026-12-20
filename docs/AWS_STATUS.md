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

