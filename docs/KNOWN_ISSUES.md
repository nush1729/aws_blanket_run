# Known limits

* **Hosted on AWS** at https://d1sutx2ctjn8oe.cloudfront.net (stack `ember-demo`, ap-south-1) since 20 December 2026 IST. Claim, pickup and receipt are verified on the hosted shift. Still open: hosted returns and rerouting, mapped-site saving, authenticated denial checks on every endpoint (script: `scripts/hosted_denial_check.py`), concurrency and lost-response retries, self-service invitations, coordinator MFA, automatic expiry, an AWS budget alert, teardown ownership and an independent phone review. Seeded shifts last about 90 minutes and are rotated by hand. See [hosted acceptance evidence](HOSTED_ACCEPTANCE.md).
* **Local training only.** Loopback cookies are scoped to the local host. Accounts and private site registrations persist on disk. A solo volunteer needs a team invitation to practise staff-confirmed handoffs. Each team has six volunteer assignments and up to four legacy counters at seeded hubs, sharing the P6–P999 namespace with mapped points. Vehicle capacities and duty windows are preset. The volunteer can change the starting point while idle. Switching off duty is explicit. Stock, requests, invitations and sessions reset when the worker restarts. There is no public password reset or email verification. Keep real data out of this simulator.
* **Mobile** uses a responsive web manifest and offline reconnect page. No native store build or physical installation test. Full access from another device requires deployment.
* **Operational limits.** One pickup source per run and up to two assigned drops. Use independent runs to pool stock. Incidents remain held. Frozen rows need a point recount and coordinator approval. Intake accepts verified items only. The simulator does not transfer across depots, write off in-transit losses, automatically resolve disputes, track beneficiaries, score drivers, track personal journeys or verify four-digit codes. Receipts use the scoped shelter role. Hours and routes are illustrative. The current shift uses fixed demo windows and weekly or historical trends are unavailable.
* **Verification.** No NGO validation, field pilot, independent usability test or third-party security review. The urgency formula is an unvalidated prototype. Test speed and coverage on actual devices before release. Activity shows the most recent 20 events per item.

* **Maps** · Public sites only. No site editing, address lookup, road-time guarantee or live traffic. Mapped sites use two-hour training windows. Directions share coordinates with Google Maps on click. Tile outages leave numeric entry available. No physical GPS or field route verification. See [routing assumptions](MAPPED_SITES.md).

* **Demo contact** · The reserved example inbox never receives mail. Opening a draft depends on the device’s email app. Copy and manual selection are available. Operational reports belong in My run.

[Ember brand revision](BRAND.md) · The client branding and demo contact address have changed. Existing AWS configuration names and the v1.2 schema stay unchanged.


## Hosted acceptance review · 20 December 2026 IST

The Ember demo stack in ap-south-1 is deployed and reports CREATE_COMPLETE. The hosted site and deep links respond successfully. All 32 deployed API routes match the contract and returned 401 without a token. This verifies route coverage and unauthenticated access only.

A signed-in volunteer claimed 20 blankets. The shelter reduced its request to 10 before the point confirmed pickup of 10. The shelter confirmed receipt of 10. DynamoDB showed 20 free, zero reserved and zero on board. The point reported a count of 19, submitted the recount and the coordinator approved it. The final ledger showed 19 free, 10 delivered and one loss against 30 initial units. Seven events were present. The old shift was preserved and a fresh synthetic shift used.

Local verification passed 87 Python tests with one skipped and 30 AWS tests against DynamoDB Local. The hosted map preview opened, but registration was not submitted. Hosted returns, authenticated denial cases, lost-response retries, concurrent claims and map registration still need verification. Self-service team invitations, coordinator MFA and scheduled expiry are not implemented. Operator role assignment and manual expiry remain available. Record teardown ownership and timing and complete the independent phone review before release.

No deployment, deletion or GitHub push was performed during this review. Keep credentials and personal identifiers out of evidence.

See [hosted acceptance evidence](HOSTED_ACCEPTANCE.md).
