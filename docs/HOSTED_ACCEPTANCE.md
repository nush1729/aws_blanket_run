# Hosted acceptance evidence

## Hosted acceptance review · 20 December 2026 IST

The Ember demo stack in ap-south-1 is deployed and reports CREATE_COMPLETE. The hosted site and deep links respond successfully. All 32 deployed API routes match the contract and returned 401 without a token. This verifies route coverage and unauthenticated access only.

A signed-in volunteer claimed 20 blankets. The shelter reduced its request to 10 before the point confirmed pickup of 10. The shelter confirmed receipt of 10. DynamoDB showed 20 free, zero reserved and zero on board. The point reported a count of 19, submitted the recount and the coordinator approved it. The final ledger showed 19 free, 10 delivered and one loss against 30 initial units. Seven events were present. The old shift was preserved and a fresh synthetic shift used.

Local verification passed 87 Python tests with one skipped and 30 AWS tests against DynamoDB Local. The hosted map preview opened, but registration was not submitted. Hosted returns, authenticated denial cases, lost-response retries, concurrent claims and map registration still need verification. Self-service team invitations, coordinator MFA and scheduled expiry are not implemented. Operator role assignment and manual expiry remain available. Record teardown ownership and timing and complete the independent phone review before release.

No deployment, deletion or GitHub push was performed during this review. Keep credentials and personal identifiers out of evidence.

The production frontend build and 21 local Playwright tests also passed. The AWS billing console displayed no budget created during review. Configure a budget alert with the account owner.

## Second hosted run on the rotated shift · 20 December 2026 IST

The shift was rotated to T-c5c7bf and the site rebuilt and uploaded. A signed-in volunteer (V1) claimed a run of 20 blankets from P1 to S1. The point confirmed pickup and the shelter confirmed receipt. DynamoDB was read directly after each step.

After the claim the run was CLAIMED with 20 held, and P1 held 10 free and 20 reserved. After pickup and receipt the run was CLOSED with 20 picked, 20 received, and nothing held, returned or owed. P1 held 10 free and 20 delivered. The ledger identity held at every read: I + J = 30 = F + R + C + D + Q + L. The run version moved from 1 to 3 and the stock version from 1 to 4, one write per step. An unauthenticated claim returned 401.

The read was of state rows only; no separate event log was found under the shift key. Not covered by this run: returns, rerouting after a shrunk request, recount and approval, and denial checks on every endpoint.

## Fresh shift baseline · 20 December 2026 IST

Owner approved one rotation. The active shift T-9fc0f3 contained 62 rows and no runs. P1 blankets had I30 J0 F30 R0 C0 D0 Q0 L0 at version 1. S1 had T30 Y0 H0 B0 at version 1. The AWS session check succeeded with identity output suppressed. Section 3.1 awaits the owner's private terminal run.

## Section 3.1 · 2026-12-20T18:49:34.151026+05:30

36 missing or invalid token checks passed with 401. Script ran with all four role prompts skipped. Authenticated denials and unchanged dashboard comparison remain unverified.

## Section 3.2 · 2026-12-20T18:49:34.151026+05:30

Hosted claim of 20 moved P1 from F30 R0 to F10 R20. Pickup moved to F10 R0 C20. Return plan kept C20; point check-in closed the run with returned 20 and F30 R0 C0 D0. A separate cancellation restored F30 R0. Incident variant remains untested.

## Section 3.3 · 2026-12-20T18:49:34.151026+05:30

A fresh claim and pickup carried 20. S1 reduced its total from 30 to 10. The volunteer accepted S2 for the surplus, S1 received 10, then the remaining 10 were returned. Final P1 F20 R0 C0 D10, S1 Y10 and S2 Y0. S2 receipt requires a different shelter assignment. Full two-stop delivery, decline-before-consent and stale consent conflict remain unverified.

## Section 3.4 · 2026-12-20T18:58:45.588093+05:30

P1 froze stock, submitted 19 and C1 approved a loss of one. Ledger F19 R0 C0 D10 L1 I30. A subsequent 19-unit claim left F0 R19. Point froze and recounted 19 including the held units. Coordinator approved adjustment zero, preserving R19. Cancelling the hold restored F19 R0. Separate role accounts submitted and approved. A same-person identity denial was not independently tested.
