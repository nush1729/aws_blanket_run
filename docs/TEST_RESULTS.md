# Verification · 18 December 2026 IST

Local macOS, Node 22.17.1, npm 10.9.2, Python 3.14.6 and Chrome 159.0.8154.107. No cloud resources used. The results describe synthetic runs.

## Developer 1 readiness · 2af60e8

* 57 Python tests passed, including 10 packaging checks. A clean Git archive repeated offline npm ci, both builds, the ZIP scan and Python suite with the existing Python environment. One Starlette test client deprecation warning remains. Contract regeneration produced no API or fixture drift.
* 21 Playwright tests passed in local Chrome. New checks cover offline navigation and reconnect, keyboard skip with reduced motion, and three R22 confirmation previews using intercepted reads (20 to 200, 0 to 20 and 20 to 199). They do not submit those edits. The separate domain test covers reconfirmation and replay.
* Intercepted HTTPS checks passed for R21 full planned load, Bearer and shift headers, role redirect, login, registration, logout, missing registration, invalid callback and 401/403 data removal. This stub does not perform a real provider exchange. The 33-file awaiting-adapter ZIP is incomplete.
* Five scenario runs passed. Race returned 201 and 409 with one event and F10 R20. Replan finished D30 C0 with five still needed at Lake. No-show released to F12. Pool delivered 12 + 13. Central showed 36.4% committed. The captioned video duration was rechecked at 165 seconds.
* [Local lab](lab-ember.json) sampled three fresh contexts at each width. Home LCP ranged from 76 to 140 ms at 360px and 80 to 108 ms at 1280px. Maximum cumulative layout shift was 0.00262. Two-frame theme switch time was 20 to 34.7 ms. These local measurements do not establish mobile network performance.
* Live R1–R22 verification, [independent phone review](PHONE_REVIEW.md) and joint approvals remain open.

## Ember client f665583

47 Python tests, 16 browser tests and five local scenarios passed. The browser suite includes mobile theme persistence and text contrast checks. Reviewed the homepage and dashboard in both themes at 360 and 1366 pixels. The production build, intercepted adapter smoke test and 33-file hosted package scan passed. [Walkthrough](../demo/ember.mp4) runs 165 seconds. Physical device and live AWS verification remain open.

## UI revision a342e1c

47 Python and 15 browser tests passed locally. A separate checkout repeated npm ci, the production build, contract regeneration, all Python tests, Contact Us and 200% CSS zoom including /contact. The keyboard focus change was included in this separate run. The five scenario rehearsals, intercepted identity and hosted scan passed. The captioned local video is 165 seconds.

Additional coverage includes R4 same-key retries at simulated +601 seconds, R19 expiry with an unknown zone, R20 withdrawal after pooling, mobile navigation with Escape, blank draft prevention, topic changes, clipboard copying and manual fallback. No mail was sent. [Release checklist](RELEASE_CHECKLIST.md).

## v1.2 verification · 3df2e5a

44 Python tests, 14 browser tests, both production builds, five synthetic scenarios, intercepted identity test and hosted ZIP scan passed. A shared fixture initially exposed a single mapped option to a two-option synthetic test. The mapped test now creates its own private team. The first hosted scan found a local role switch in the mapping chunk. The hosted build now excludes it.

* Map tests cover invalid coordinates and roles, duplicate locations, tenant isolation, registered S10 after reload, a distant shelter outside the available window, a 10-unit claim, six delivered and four rerouted to a second shelter.
* Recounts of zero, 26, 30 and 35 against 30 recorded tested losses, no change and gains. Stale versions, wrong roles, approval replay and a recount below held quantity were tested.
* A 390px browser flow registered both site types, used real app staff assignments, blocked tile requests, reported a shortage, recounted, approved and checked marker and directions output. [Desktop](sites1366.png) and [mobile](sites390.png) previews used live map tiles for sample coordinates with isolated local data. The 390px and 1366px layouts had no horizontal overflow. GPS accuracy, real directions, hosted deployment and physical devices remain unverified.

## v1.1 verification · fe9a3b1

A separate local checkout of fe9a3b1 also passed 37 Python and 13 browser tests, a production build and deterministic contract regeneration.

The app workspace passed 37 Python tests, 13 browser tests, both production builds, the intercepted hosted check and all five scenario rehearsals. The web packaging scan passed. The 200% CSS zoom check covered twelve pages in Chrome. A three-account browser test covered solo signup, cancellation, joining with a code, registering P6, moving a driver, counting zero of one and reviewing the shortage. The session suite checked invalid roles, expired codes, takeover attempts, rejection of a move during a hold, invite consumption, old session revocation and roster isolation.

The extra point tests covered a repeated creation with one event, duplicate names, storage reload, route feasibility, cross-point rejection, stale counts and a freeze with five reserved of twelve. A simultaneous claim and shortage produced one successful writer. A breakdown during return kept all 30 units in custody, locked the volunteer and rejected a false check-in. A scenario locator initially expected the old inventory label. The final run checked the same amounts under the revised label.

## Earlier clean checkout

A local clone of d82cc26 used a fresh virtual environment, pinned requirements, npm ci and a production build. The Python suite passed 32 tests. The initial browser suite passed 11 tests. The hosted build passed its intercepted identity test. All five disposable scenarios passed. Contract regeneration left the fixtures and schema unchanged. The test client emits one Starlette deprecation warning about httpx.

## Observed behavior

| Case | Local evidence |
| --- | --- |
| Claim race | Two browser contexts released together, HTTP 201 and 409, one event, P1 F10 R20 and loser sees a fresh 10-unit option |
| Changed destination | V4 picked 30. S1 changed to 10. Van kept 30 with 20 unassigned. Consent added S2 and 13 minutes. Confirmed D30 C0 and S2 G5 |
| Decline | Python API flow confirmed D10 F20 after S1 receipt and P1 return. Volunteer lock cleared |
| Lost response | Browser aborted a committed pickup response, recovered through the original command receipt and completed both deliveries |
| No-show | Explicit coordinator expiry restored P2 F12. Repeated expiry rejected. No scheduler claim |
| Pooling | P2 held 12 and P3 held 13. Both arrivals confirmed, S2 Y25 |
| Coverage | Central had 20/55 committed and zero received. V3 saw the unserved East alternative in the same band |
| Failure cases | Invalid quantities, overcapacity, missing travel edge, stale confirmation, closed window, empty and frozen stock, off-duty profile, role violations, wrong shift, partial refusal, damaged return, stale detour, expired pickup, incident and injected last-write failure |
| Sessions | New private coordinator invited a second profile as V1. V1 claimed 20. Coordinator saw the reservation after sign-out and sign-in. Duplicate registration, wrong password, expired session, origin rejection, reused invite, and cross-role reads tested |
| UI | Keyboard skip link, carousel pause and arrow controls, credits, responsive routes, both themes, reduced motion, tab navigation, offline banner and reconnection. Browser widths 360, 390, 768 and 1280. Additional screenshots at 1366 and 360 |
| Hosted boundary | Stand-in ES module and intercepted HTTPS responses. Verified /me, volunteer read, Bearer and shift headers, 401 and absence of demo calls. ZIP scan excluded local headers, identity chooser, demo routes and loopback URLs |

[Python tests](../tests/domain) · [API examples](../tests/integration/ui_contract_test.py) · [UI tests](../frontend/tests) · [Scenario driver](../frontend/scenarios.mjs) · [Intercepted adapter](../frontend/hosted-check.mjs)

## Local performance

[Measurements](lab.json) cover six unthrottled fresh Chrome contexts, three per width. Chrome 159.0.8154.108 recorded LCP 88–128 ms at 360 and 100–328 ms at 1280. Largest layout shift was 0.00253. The two-frame theme toggle took 23–34 ms. Main production JS was 133.5 KB gzip. Local /me took 27.4 ms initially and 2.31 ms warm p95 across 20 samples. These lab figures do not measure field INP, real mobile networks or cloud performance.

## Remaining evidence

R17 requires an independent new tester. No physical phone, screen-reader audit, AWS transaction, hosted callback, actual hosted denial, real token renewal, real scheduler or dual-owner sign-off was observed. Automated cases cover representative inputs and interleavings. They do not establish exhaustive correctness.

## AWS foundation started

The user has taken over AWS integration. Local persistence, handler, infrastructure template and browser adapter now exist. 87 Python tests pass, and 30 AWS tests pass against DynamoDB Local including the competing-claim race. No live identity, hosting or deployment has been verified. Next: billing eligibility, hosting resources, deploy. See [runbook](AWS_RUNBOOK.md). See [AWS setup](AWS_SETUP.md) for account checks, tooling and remaining implementation.

## AWS local verification · 20 December 2026 IST

Full suite: 87 passed, 1 skipped (Moto is not thread safe). With DynamoDB Local on loopback port 8098: 30 AWS tests passed, including concurrent claims, rollback, lost-response recovery and partial delivery with return. cfn-lint passed on infrastructure/template.yaml. Adapter smoke test passed against a synthetic provider. release/lambda.zip builds locally. No AWS account call was made.


## Hosted acceptance review · 20 December 2026 IST

The Ember demo stack in ap-south-1 is deployed and reports CREATE_COMPLETE. The hosted site and deep links respond successfully. All 32 deployed API routes match the contract and returned 401 without a token. This verifies route coverage and unauthenticated access only.

A signed-in volunteer claimed 20 blankets. The shelter reduced its request to 10 before the point confirmed pickup of 10. The shelter confirmed receipt of 10. DynamoDB showed 20 free, zero reserved and zero on board. The point reported a count of 19, submitted the recount and the coordinator approved it. The final ledger showed 19 free, 10 delivered and one loss against 30 initial units. Seven events were present. The old shift was preserved and a fresh synthetic shift used.

Local verification passed 87 Python tests with one skipped and 30 AWS tests against DynamoDB Local. The hosted map preview opened, but registration was not submitted. Hosted returns, authenticated denial cases, lost-response retries, concurrent claims and map registration still need verification. Self-service team invitations, coordinator MFA and scheduled expiry are not implemented. Operator role assignment and manual expiry remain available. Record teardown ownership and timing and complete the independent phone review before release.

No deployment, deletion or GitHub push was performed during this review. Keep credentials and personal identifiers out of evidence.

See [hosted acceptance evidence](HOSTED_ACCEPTANCE.md).


The production frontend build and 21 local browser tests passed. The billing console showed no budget configured. Set up a budget alert with the account owner. See [hosted acceptance](HOSTED_ACCEPTANCE.md).


## Delhi region and new pages · 20 December 2026 IST

Delhi locality names, static road routes, a local cold-night forecast model, route cards, a mock scoreboard, pledge and partner pages and a refreshed landing page were added without AWS or contract changes. See [Delhi region](DELHI.md). The 87 Python tests and 22 browser tests pass locally. Hosted deployment of this build is pending. Hosted returns, denial checks and retry checks still need to run against the final build.

## 20 December 2026 IST, hero and wording

Animated hero, role tiles, wording cleanup and 22 passing browser tests. Hosted redeploy done; see NEXT_STEPS.md.

Hosted claim, pickup and receipt on the rotated shift T-c5c7bf passed with the ledger balanced; see HOSTED_ACCEPTANCE.md.

Hosted denial script added: scripts/hosted_denial_check.py. Run without sign-in, all 36 unauthenticated and bad-token checks passed against the live API. The signed-in role checks are not yet run.
