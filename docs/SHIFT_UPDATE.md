**Current update** · [v1.2 mapped locations and reconciliation](MAPPED_SITES.md) overrides the v1.1 site and stock limits below.

# Developer 1 change record · 18 December 2026 · proposed v1.1

This amendment supersedes earlier signup, fixed pickup site, theme and verification assumptions. It changes no AWS resources. Local support and hosted approval are separate. Keep the existing cost gate, scoped identity checks and joint contract review.

## Practical roles

[iVolunteer India](https://www.ivolunteer.in/volunteer-sign-up) uses a volunteer account to express interest. [Better Impact](https://support.betterimpact.com/en/articles/18325614-comprehensive-guide-to-recruitment) distinguishes applicants from accepted volunteers. Blanket Run uses a coordinator's private invitation as team approval for this training build. Practise alone without access to another team. Never accept a form field as proof of a role. Apply [OWASP authorization checks](https://cheatsheetseries.owasp.org/cheatsheets/Authorization_Cheat_Sheet.html) to each operation, including reads and command receipts.

| Role | Responsibility | Boundary |
| --- | --- | --- |
| Volunteer | Set duty and starting point when idle, review offers, claim one, collect, accept or decline changes, return or report a problem | Cannot attest pickup or receipt |
| Collection point | Add verified stock, count a shortage, confirm pickup and return | Own point only |
| Shelter | Verify needs and actual delivery or refusal | Own site only |
| Coordinator | Invite and assign, register a counter, monitor fleet, demand and exceptions, release holds | No self-confirmed handoffs or unverified write-offs |

Solo volunteer practice uses V1 in an isolated workspace. A volunteer code at signup or in My shift connects to a team. Reject switching while carrying or holding goods. Joining replaces practice access and revokes old sessions. Coordinator signup creates a separate synthetic workspace. Team invite uses a single-use 30-minute code bound to organisation and assignment. Staff roles require that code. Sign-in restores membership without a role selector. Local accounts are training-only. Never enter beneficiary information or reuse real passwords.

## Changes for Developer 2 using Claude Pro

1. Review shared/openapi.yaml, shared/validation.py, backend/domain and the tests before deploying. Compare the new checksum with Developer 1. The cloud adapter must implement signUp as well as signIn and signOut. Use hosted verified identity, PKCE, recovery, throttling and MFA for privileged users. Verify issuer, signature, token use, expiry and app client. [Cognito groups](https://docs.aws.amazon.com/cognito/latest/developerguide/amazon-cognito-user-pools-using-tokens-with-identity-providers.html) can express broad roles. Resolve current tenant, site, shift, enabled status and assignment server-side on each call. Never use demo headers, SQLite or the /auth training endpoints on AWS.
2. Treat signup as unassigned until approved. Agree a hosted onboarding screen and membership interface before implementing. Approval and invitation redemption must be atomic, expiring, single-use, auditable and protected against cross-team access. Provision coordinators separately for real NGOs. Revoke obsolete access, prevent switching during custody and omit unstaffed profiles from routing. No real onboarding or AWS integration has been verified.
3. POST /v1/collection-points accepts name and point (existing P1–P5 hub). Coordinator only. Allocate P6–P9 with independent zero balances for all seven SKUs, pinned hub hours and existing matrix edges. These are co-located counters, never invented routes to new addresses. Persist registration across shifts. Condition the ID and normalized name on uniqueness and transact all stock rows, audit, receipt and shift guards. Return 201. Include hub in dashboard sites. Support point invites only after registration.
4. PATCH /v1/volunteers/me accepts optional point with available and vv. Deny moves during a run. Return registered status and a scoped display handle for coordinators in dashboard fleet. Unfilled, off duty, assigned and available are distinct. Do not expose email or mobile numbers. Retain shift and role checks.
5. POST /v1/stock/freeze accepts optional counted for the owning point, from zero to less than free plus reserved. Preserve expected and counted, block claims and pickups, preserve custody. Do not automatically unfreeze or adjust balances. A coordinator reviews the discrepancy in Exceptions. Agree a supervised reconciliation process before a real deployment.
6. Before pickup, cancel releases reservations. After pickup, return-plan releases open demand and retains custody until point check-in. A breakdown can hold a run as INCIDENT even during return. Preserve reason, origin, versions and event history. Cross-item events for point and duty changes use ALL. Test concurrent claim versus freeze, duplicate registration, stale approval and restricted actor access. Keep demos and private data separate.

## Interface

Cream, butter yellow and espresso are the light defaults. The dark option is retained. Use [Motion for React](https://motion.dev/docs/react-scroll-animations) with reduced-motion support. The responsive browser app and installable web manifest share one codebase. See [test evidence](TEST_RESULTS.md), [limitations](KNOWN_ISSUES.md) and [handoff](DEVELOPER_2_HANDOFF.md).

UI update a342e1c · Public /contact prepares a local demo draft. No change to the v1.2 contract, site data or AWS storage.
