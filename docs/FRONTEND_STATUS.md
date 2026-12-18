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
