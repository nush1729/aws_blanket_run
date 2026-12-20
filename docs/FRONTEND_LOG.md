<!-- 30c75daa-3a10-54bc-ab63-95d9114f6bcd -->
## Stage 00 · PARTIAL

**owner** "app"

**stage** "00"

**status** "PARTIAL"

**startedIST** "2026-12-18T07:28:04.824073+05:30"

**done** ["Contract · retrospective local review"]

**decisions** ["Use v1.1 changes in docs/SHIFT_UPDATE.md"]

**commands** [".venv/bin/python -m pytest -q"]

**tests** [{"name": "OpenAPI examples and guard plan", "environment": "local", "outcome": "PASS"}]

**issues** ["Developer 2 approval"]

**remaining** ["Developer 2 approval"]

**handoff** "See docs/NEXT_STEPS.md and docs/DEVELOPER_2_HANDOFF.md"

**evidence** "OpenAPI examples and guard plan · local exit 0 · docs/TEST_RESULTS.md"

**artifacts** ["shared/openapi.yaml"]

**domainSummary** "Contract · OpenAPI examples and guard plan. See [verification](TEST_RESULTS.md)."

**finishedIST** "2026-12-18T07:28:04.884834+05:30"

**headBeforeLog** "fe9a3b1"

**workingPaths** ""

<!-- 1a4f8494-39a2-5a13-95c8-1850f9fe371b -->
## Stage 01 · DONE

**owner** "app"

**stage** "01"

**status** "DONE"

**startedIST** "2026-12-18T07:28:04.913181+05:30"

**done** ["Foundation · retrospective local review"]

**decisions** ["Use v1.1 changes in docs/SHIFT_UPDATE.md"]

**commands** ["npm --prefix frontend run test:e2e"]

**tests** [{"name": "Production bundle and role entry", "environment": "local", "outcome": "PASS"}]

**issues** []

**remaining** []

**handoff** "See docs/NEXT_STEPS.md and docs/DEVELOPER_2_HANDOFF.md"

**evidence** "Production bundle and role entry · local exit 0 · docs/TEST_RESULTS.md"

**artifacts** ["frontend/src/main.tsx"]

**finishedIST** "2026-12-18T07:28:04.955338+05:30"

**headBeforeLog** "fe9a3b1"

**workingPaths** ""

<!-- f9b29841-c390-5891-972e-035ab0a6f36d -->
## Stage 02 · DONE

**owner** "app"

**stage** "02"

**status** "DONE"

**startedIST** "2026-12-18T07:28:04.978866+05:30"

**done** ["Scoped reads · retrospective local review"]

**decisions** ["Use v1.1 changes in docs/SHIFT_UPDATE.md"]

**commands** [".venv/bin/python -m pytest -q"]

**tests** [{"name": "Shift checks and role isolation", "environment": "local", "outcome": "PASS"}]

**issues** []

**remaining** []

**handoff** "See docs/NEXT_STEPS.md and docs/DEVELOPER_2_HANDOFF.md"

**evidence** "Shift checks and role isolation · local exit 0 · docs/TEST_RESULTS.md"

**artifacts** ["backend/domain/queries.py"]

**domainSummary** "Scoped reads · Shift checks and role isolation. See [verification](TEST_RESULTS.md)."

**finishedIST** "2026-12-18T07:28:05.020051+05:30"

**headBeforeLog** "fe9a3b1"

**workingPaths** ""

<!-- 0eda0dc3-3f62-542a-9377-ef9e3a3eb0b2 -->
## Stage 03 · DONE

**owner** "app"

**stage** "03"

**status** "DONE"

**startedIST** "2026-12-18T07:28:05.042338+05:30"

**done** ["Claim · retrospective local review"]

**decisions** ["Use v1.1 changes in docs/SHIFT_UPDATE.md"]

**commands** ["cd frontend && node scenarios.mjs --film"]

**tests** [{"name": "201 and 409 with one event and F10 R20", "environment": "local", "outcome": "PASS"}]

**issues** []

**remaining** []

**handoff** "See docs/NEXT_STEPS.md and docs/DEVELOPER_2_HANDOFF.md"

**evidence** "201 and 409 with one event and F10 R20 · local exit 0 · docs/TEST_RESULTS.md"

**artifacts** ["backend/domain/engine.py"]

**domainSummary** "Claim · 201 and 409 with one event and F10 R20. See [verification](TEST_RESULTS.md)."

**finishedIST** "2026-12-18T07:28:05.084101+05:30"

**headBeforeLog** "fe9a3b1"

**workingPaths** ""

<!-- 387955a5-68c2-5063-b78c-7d5c92f48827 -->
## Stage 04 · DONE

**owner** "app"

**stage** "04"

**status** "DONE"

**startedIST** "2026-12-18T07:28:05.106056+05:30"

**done** ["Custody · retrospective local review"]

**decisions** ["Use v1.1 changes in docs/SHIFT_UPDATE.md"]

**commands** [".venv/bin/python -m pytest -q"]

**tests** [{"name": "30 carried after pickup and 20 unassigned on need reduction", "environment": "local", "outcome": "PASS"}]

**issues** []

**remaining** []

**handoff** "See docs/NEXT_STEPS.md and docs/DEVELOPER_2_HANDOFF.md"

**evidence** "30 carried after pickup and 20 unassigned on need reduction · local exit 0 · docs/TEST_RESULTS.md"

**artifacts** ["tests/domain/test_local.py"]

**domainSummary** "Custody · 30 carried after pickup and 20 unassigned on need reduction. See [verification](TEST_RESULTS.md)."

**finishedIST** "2026-12-18T07:28:05.147555+05:30"

**headBeforeLog** "fe9a3b1"

**workingPaths** ""

<!-- 7348a07e-a940-5364-84f8-4b9fcd38873b -->
## Stage 05 · DONE

**owner** "app"

**stage** "05"

**status** "DONE"

**startedIST** "2026-12-18T07:28:05.169329+05:30"

**done** ["Recovery · retrospective local review"]

**decisions** ["Use v1.1 changes in docs/SHIFT_UPDATE.md"]

**commands** [".venv/bin/python -m pytest -q"]

**tests** [{"name": "Return, lost response and breakdown retention", "environment": "local", "outcome": "PASS"}]

**issues** []

**remaining** []

**handoff** "See docs/NEXT_STEPS.md and docs/DEVELOPER_2_HANDOFF.md"

**evidence** "Return, lost response and breakdown retention · local exit 0 · docs/TEST_RESULTS.md"

**artifacts** ["tests/domain/test_local.py"]

**domainSummary** "Recovery · Return, lost response and breakdown retention. See [verification](TEST_RESULTS.md)."

**finishedIST** "2026-12-18T07:28:05.209676+05:30"

**headBeforeLog** "fe9a3b1"

**workingPaths** ""

<!-- ae783474-fcd2-586d-b450-04bc2b01b761 -->
## Stage 06 · DONE

**owner** "app"

**stage** "06"

**status** "DONE"

**startedIST** "2026-12-18T07:28:05.231079+05:30"

**done** ["Operations · retrospective local review"]

**decisions** ["Use v1.1 changes in docs/SHIFT_UPDATE.md"]

**commands** ["npm --prefix frontend run test:e2e"]

**tests** [{"name": "Coverage, pooling, P6 registration and zero count", "environment": "local", "outcome": "PASS"}]

**issues** []

**remaining** []

**handoff** "See docs/NEXT_STEPS.md and docs/DEVELOPER_2_HANDOFF.md"

**evidence** "Coverage, pooling, P6 registration and zero count · local exit 0 · docs/TEST_RESULTS.md"

**artifacts** ["frontend/tests/account.spec.ts"]

**domainSummary** "Operations · Coverage, pooling, P6 registration and zero count. See [verification](TEST_RESULTS.md)."

**finishedIST** "2026-12-18T07:28:05.271897+05:30"

**headBeforeLog** "fe9a3b1"

**workingPaths** ""

<!-- 22e99e86-1d75-53b3-911b-b40ffdce85f5 -->
## Stage 07 · DONE

**owner** "app"

**stage** "07"

**status** "DONE"

**startedIST** "2026-12-18T07:28:05.293523+05:30"

**done** ["Local rehearsal · retrospective local review"]

**decisions** ["Use v1.1 changes in docs/SHIFT_UPDATE.md"]

**commands** ["npm --prefix frontend run test:e2e"]

**tests** [{"name": "Separate contexts completed signup and assignment", "environment": "local", "outcome": "PASS"}]

**issues** []

**remaining** []

**handoff** "See docs/NEXT_STEPS.md and docs/DEVELOPER_2_HANDOFF.md"

**evidence** "Separate contexts completed signup and assignment · local exit 0 · docs/TEST_RESULTS.md"

**artifacts** ["frontend/tests/account.spec.ts"]

**finishedIST** "2026-12-18T07:28:05.334442+05:30"

**headBeforeLog** "fe9a3b1"

**workingPaths** ""

<!-- 21877676-fe0e-525e-a9be-220eb7d9d999 -->
## Stage 08 · BLOCKED

**owner** "app"

**stage** "08"

**status** "BLOCKED"

**startedIST** "2026-12-18T07:28:05.356013+05:30"

**done** ["AWS integration · retrospective local review"]

**decisions** ["Use v1.1 changes in docs/SHIFT_UPDATE.md"]

**commands** ["npm --prefix frontend run test:hosted"]

**tests** [{"name": "Intercepted adapter smoke only", "environment": "local", "outcome": "PASS"}]

**issues** ["Developer 2 hosted inputs and live evidence"]

**remaining** ["Developer 2 hosted inputs and live evidence"]

**handoff** "See docs/NEXT_STEPS.md and docs/DEVELOPER_2_HANDOFF.md"

**evidence** "Intercepted adapter smoke only · local exit 0 · docs/TEST_RESULTS.md"

**artifacts** ["frontend/hosted-check.mjs"]

**finishedIST** "2026-12-18T07:28:05.396799+05:30"

**headBeforeLog** "fe9a3b1"

**workingPaths** ""

<!-- 5e8b89de-4141-5fe4-990f-90320754fa16 -->
## Stage 09 · PARTIAL

**owner** "app"

**stage** "09"

**status** "PARTIAL"

**startedIST** "2026-12-18T07:28:05.419393+05:30"

**done** ["Interface · retrospective local review"]

**decisions** ["Use v1.1 changes in docs/SHIFT_UPDATE.md"]

**commands** ["npm --prefix frontend run test:e2e"]

**tests** [{"name": "Responsive browser checks and 200 percent CSS zoom", "environment": "local", "outcome": "PASS"}]

**issues** ["Physical phone and independent R17 review"]

**remaining** ["Physical phone and independent R17 review"]

**handoff** "See docs/NEXT_STEPS.md and docs/DEVELOPER_2_HANDOFF.md"

**evidence** "Responsive browser checks and 200 percent CSS zoom · local exit 0 · docs/TEST_RESULTS.md"

**artifacts** ["frontend/tests/dashboard.spec.ts"]

**finishedIST** "2026-12-18T07:28:05.460365+05:30"

**headBeforeLog** "fe9a3b1"

**workingPaths** ""

<!-- e47a329f-5cc4-5abb-8261-aac3c701bc13 -->
## Stage 10 · PARTIAL

**owner** "app"

**stage** "10"

**status** "PARTIAL"

**startedIST** "2026-12-18T07:28:05.481708+05:30"

**done** ["Joint verification · retrospective local review"]

**decisions** ["Use v1.1 changes in docs/SHIFT_UPDATE.md"]

**commands** ["cd frontend && node scenarios.mjs --film"]

**tests** [{"name": "Five local scenarios", "environment": "local", "outcome": "PASS"}]

**issues** ["Joint AWS verification"]

**remaining** ["Joint AWS verification"]

**handoff** "See docs/NEXT_STEPS.md and docs/DEVELOPER_2_HANDOFF.md"

**evidence** "Five local scenarios · local exit 0 · docs/TEST_RESULTS.md"

**artifacts** ["frontend/scenarios.mjs"]

**finishedIST** "2026-12-18T07:28:05.522529+05:30"

**headBeforeLog** "fe9a3b1"

**workingPaths** ""

<!-- b1cd4735-7935-50ad-9818-cedd40cd83c4 -->
## Stage 11 · PARTIAL

**owner** "app"

**stage** "11"

**status** "PARTIAL"

**startedIST** "2026-12-18T07:28:05.544235+05:30"

**done** ["Release · retrospective local review"]

**decisions** ["Use v1.1 changes in docs/SHIFT_UPDATE.md"]

**commands** ["cd frontend && node scenarios.mjs --film"]

**tests** [{"name": "165 second synthetic walkthrough", "environment": "local", "outcome": "PASS"}]

**issues** ["Hosted release and both owners’ approval"]

**remaining** ["Hosted release and both owners’ approval"]

**handoff** "See docs/NEXT_STEPS.md and docs/DEVELOPER_2_HANDOFF.md"

**evidence** "165 second synthetic walkthrough · local exit 0 · docs/TEST_RESULTS.md"

**artifacts** ["demo/blanket-run.mp4"]

**finishedIST** "2026-12-18T07:28:05.585675+05:30"

**headBeforeLog** "fe9a3b1"

**workingPaths** ""
<!-- 066110f5-913b-5d6e-8988-e26d05cdc19e -->
## Stage v1.2 · PARTIAL

**owner** "app"

**stage** "v1.2"

**status** "PARTIAL"

**startedIST** "2026-12-18T07:38:39.929911+05:30"

**done** ["Local review of mapped sites, routing, stock reconciliation and AWS handoff"]

**decisions** ["Separate fixture and mapped routing", "Require an independent approval against the current recount"]

**commands** [".venv/bin/python -m pytest -q", "npm --prefix frontend run test:e2e", "npm --prefix frontend run test:scenarios", "npm --prefix frontend run test:hosted", ".venv/bin/python scripts/package.py"]

**tests** [{"name": "44 Python", "environment": "local", "outcome": "PASS"}, {"name": "14 browser", "environment": "local", "outcome": "PASS"}, {"name": "5 scenarios", "environment": "local", "outcome": "PASS"}, {"name": "intercepted identity and hosted ZIP scan", "environment": "local", "outcome": "PASS"}]

**issues** ["No live AWS proof"]

**remaining** ["Developer 2 contract review, deployment and hosted acceptance"]

**handoff** "Follow docs/MAPPED_SITES.md and docs/DEVELOPER_2_HANDOFF.md"

**evidence** "Local commands passed. See docs/TEST_RESULTS.md"

**artifacts** ["docs/MAPPED_SITES.md", "shared/openapi.yaml"]

**domainSummary** "v1.2 · Direct-distance travel estimates for mapped pairs only. Verified recount and coordinator approval preserve held and carried quantities. See [tests](TEST_RESULTS.md)."

**finishedIST** "2026-12-18T07:38:39.995830+05:30"

**headBeforeLog** "3df2e5a"

**workingPaths** ""
<!-- 3289d412-b7e8-5d34-a3dd-1eeb0334e8f1 -->
## Stage 09 · branding and contact · PARTIAL

**owner** "app"

**stage** "09 · branding and contact"

**status** "PARTIAL"

**startedIST** "2026-12-18T07:45:35.771324+05:30"

**done** ["UI and local release review"]

**decisions** ["Contact draft only, no change to v1.2 API"]

**commands** ["npm --prefix frontend run build", "npm --prefix frontend run test:e2e", ".venv/bin/python -m pytest -q"]

**tests** [{"name": "47 Python", "environment": "local", "outcome": "PASS"}, {"name": "15 browser", "environment": "local", "outcome": "PASS"}, {"name": "5 scenarios", "environment": "local", "outcome": "PASS"}, {"name": "hosted smoke and scan", "environment": "local", "outcome": "PASS"}]

**issues** ["No live AWS or physical device evidence"]

**remaining** ["See docs/RELEASE_CHECKLIST.md"]

**handoff** "Serve /contact publicly with SPA routing."

**evidence** "Local commands passed. See docs/TEST_RESULTS.md"

**artifacts** ["docs/RELEASE_CHECKLIST.md"]

**domainSummary** "a342e1c · Added regression checks for R4, R19 and R20. No change to the domain contract."

**finishedIST** "2026-12-18T07:45:35.835749+05:30"

**headBeforeLog** "a342e1c"

**workingPaths** ""
<!-- f5fe4cf5-61ac-50b0-a6b7-79d801e6ca5f -->
## Stage 09 · Ember identity · PARTIAL

**owner** "app"

**stage** "09 · Ember identity"

**status** "PARTIAL"

**startedIST** "2026-12-18T12:58:11.619148+05:30"

**done** ["Ember branding, theme previews and walkthrough"]

**decisions** ["Preserve v1.2 API and resource identifiers"]

**commands** ["npm --prefix frontend run build", "npm --prefix frontend run test:e2e", ".venv/bin/python -m pytest -q"]

**tests** [{"name": "47 Python", "environment": "local", "outcome": "PASS"}, {"name": "16 browser", "environment": "local", "outcome": "PASS"}, {"name": "5 scenarios", "environment": "local", "outcome": "PASS"}, {"name": "intercepted hosted smoke and scan", "environment": "local", "outcome": "PASS"}]

**issues** ["No live AWS or physical device evidence"]

**remaining** ["See docs/RELEASE_CHECKLIST.md"]

**handoff** "See docs/DEVELOPER_2_HANDOFF.md"

**evidence** "See docs/TEST_RESULTS.md"

**artifacts** ["docs/BRAND.md", "demo/ember.mp4"]

**domainSummary** "Ember · Client branding in f665583 preserves the v1.2 schema, balance rules and tenant mappings. See [API contracts](API_CONTRACTS.md)."

**finishedIST** "2026-12-18T12:58:11.671289+05:30"

**headBeforeLog** "f665583"

**workingPaths** ""
<!-- 70b50e47-2445-53da-8d7e-dd6ed95d755b -->
## Stage 09 · Client readiness 2af60e8 · PARTIAL

**owner** "app"

**stage** "09 · Client readiness 2af60e8"

**status** "PARTIAL"

**startedIST** "2026-12-18T13:11:24.914235+05:30"

**done** ["Hosted adapter and package checks", "R21 and R22 previews", "Offline recovery and keyboard checks", "Clean archive build"]

**decisions** ["Preserve v1.2 contract", "Require explicit hosted registration"]

**commands** ["npm --prefix frontend run build", "npm --prefix frontend run test:e2e", ".venv/bin/python -m pytest -q", "npm --prefix frontend run test:hosted", "npm --prefix frontend run test:scenarios", ".venv/bin/python scripts/package.py"]

**tests** [{"name": "57 Python", "environment": "local", "outcome": "PASS"}, {"name": "21 browser", "environment": "local", "outcome": "PASS"}, {"name": "5 scenarios", "environment": "local", "outcome": "PASS"}, {"name": "intercepted hosted smoke and ZIP scan", "environment": "local", "outcome": "PASS"}]

**issues** ["Physical phone, R17 and live AWS pending", "Starlette test client deprecation warning"]

**remaining** ["See docs/RELEASE_CHECKLIST.md"]

**handoff** "See docs/DEVELOPER_2_HANDOFF.md"

**evidence** "See docs/TEST_RESULTS.md"

**artifacts** ["docs/PHONE_REVIEW.md", "docs/lab-ember.json"]

**domainSummary** "Client 2af60e8 · The R22 reminder is advisory. No change to the decision engine, fixtures or API hash."

**finishedIST** "2026-12-18T13:15:12.961048+05:30"

**headBeforeLog** "2af60e8"

**workingPaths** ""
<!-- b4d08584-5858-5340-83b0-d736b886d8aa -->
## Stage Delhi region and new pages · PARTIAL

**owner** "app"

**stage** "Delhi region and new pages"

**status** "PARTIAL"

**startedIST** "2026-12-20T15:30:00+05:30"

**done** ["Renamed training sites to Delhi localities", "Generated static OSRM road routes", "Trained and shipped a cold-night forecast model", "Added Delhi planner, scoreboard, give and partner pages and a landing refresh"]

**decisions** ["Keep the engine matrix and contract unchanged", "No AWS routing or map service", "Pledges and partner messages stay local drafts"]

**commands** [".venv/bin/python -m pytest -q", "npm --prefix frontend run test:e2e"]

**tests** [{"name": "Python suite 87 passed 1 skipped", "outcome": "PASS", "environment": "local"}, {"name": "22 browser tests", "outcome": "PASS", "environment": "local"}]

**issues** ["Hosted build not yet redeployed", "Sites are illustrative, not verified addresses"]

**remaining** ["Rebuild and upload the hosted site", "Run hosted returns and denial checks on the final build"]

**handoff** "docs/DELHI.md"

**finishedIST** "2026-12-20T15:55:40.152766+05:30"

**headBeforeLog** "7697daa"

**workingPaths** "M backend/local/seed.py\n M fixtures/area.json\n M fixtures/expired.json\n M fixtures/standard.json\n M frontend/scenarios.mjs\n M frontend/src/Workspace.tsx\n M frontend/src/main.tsx\n M frontend/src/services/local.tsx\n M frontend/tsconfig.json\n M shared/examples.json\n?? frontend/src/Delhi.tsx\n?? frontend/src/data/\n?? frontend/src/delhi.css\n?? frontend/tests/delhi.spec.ts\n?? scripts/delhi_routes.py\n?? scripts/train_cold_model.py"

<!-- ed29734a-6dbd-537a-83fb-e954d40e5b1a -->
## Stage Hero, role tiles, wording cleanup and hosted redeploy · PARTIAL

**owner** "app"

**stage** "Hero, role tiles, wording cleanup and hosted redeploy"

**status** "PARTIAL"

**startedIST** "2026-12-20T17:20:00+05:30"

**done** ["Replaced the photo carousel with an animated illustration hero and a live Delhi chip", "Replaced the repeated illustration with four role tiles", "Removed the logo underline and the dashboards link from the home page", "Removed demo, synthetic, sample, simulation and practice wording from visible text", "Rebuilt and uploaded the hosted site and rotated the hosted shift to T-c5c7bf", "Merged aws-integration into main"]

**decisions** ["Hero motion respects reduced motion", "Sign-in settings reused from the previous upload", "No passwords or tokens handled by the agent"]

**commands** ["npm --prefix frontend run test:e2e", "npm --prefix frontend run build:aws", "python scripts/package.py --config <public-config> --adapter cloud-client/dist/auth-adapter.js", "python -m scripts.aws_seed --org D --rotate"]

**tests** [{"name": "22 browser tests", "outcome": "PASS", "environment": "local"}, {"name": "Packager safety checks on the hosted build", "outcome": "PASS", "environment": "local"}, {"name": "Hosted home page serves the new bundle", "outcome": "PASS", "environment": "hosted"}, {"name": "Rotate command creates shift T-c5c7bf and activates it", "outcome": "PASS", "environment": "hosted"}, {"name": "Unauthenticated POST runs/claim is refused with 401", "outcome": "PASS", "environment": "hosted"}]

**issues** ["The signed-in claim flow on the new shift was not run because it needs a person to sign in"]

**remaining** ["Run claim, pickup, receipt and recount on shift T-c5c7bf as a signed-in volunteer and point", "Hosted returns, rerouting, mapped-site saving and denial checks on every endpoint", "Independent phone review"]

**handoff** "docs/NEXT_STEPS.md"

**finishedIST** "2026-12-20T17:46:56.121331+05:30"

**headBeforeLog** "50358bc"

**workingPaths** ""

<!-- 1374e046-532e-58e0-83ae-f18ff3a41aaf -->
## Stage Hosted claim to receipt on rotated shift T-c5c7bf · PARTIAL

**owner** "app"

**stage** "Hosted claim to receipt on rotated shift T-c5c7bf"

**status** "PARTIAL"

**startedIST** "2026-12-20T17:50:00+05:30"

**done** ["V1 claimed 20 blankets from P1 to S1", "Pickup and receipt confirmed in the hosted app", "Read DynamoDB run and stock rows after each step"]

**decisions** ["Read state rows with the operator profile; no passwords or tokens handled by the agent"]

**commands** ["aws dynamodb query on the shift partition"]

**tests** [{"name": "Hosted claim, pickup and receipt on T-c5c7bf, run CLOSED with 20 received", "outcome": "PASS", "environment": "hosted"}, {"name": "Ledger identity I+J = F+R+C+D+Q+L at every read", "outcome": "PASS", "environment": "hosted"}, {"name": "Unauthenticated POST runs/claim returns 401", "outcome": "PASS", "environment": "hosted"}]

**issues** ["No separate event log found under the shift key; evidence is from state rows"]

**remaining** ["Hosted returns and rerouting after a shrunk request", "Recount and approval on the new shift", "Denial checks on every endpoint", "Concurrency and lost-response retries", "Independent phone review"]

**handoff** "docs/HOSTED_ACCEPTANCE.md"

**finishedIST** "2026-12-20T17:54:14.159591+05:30"

**headBeforeLog** "8e1e03d"

**workingPaths** ""

