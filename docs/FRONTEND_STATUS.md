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

