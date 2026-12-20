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

