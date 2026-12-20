# Developer 2 integration

The app branch is app/vertical-slice. Read [v1.2 Claude instructions](MAPPED_SITES.md) and [onboarding](SHIFT_UPDATE.md) first. The engine and contract are at 3df2e5a. Client 2af60e8 on the app branch follows the published 355c4c7 baseline. Review that client change before final packaging. Route /contact to the public SPA. No email delivery infrastructure is needed. Use the Ember revision on main as the integration baseline. Check the [theme assets](BRAND.md) and preserve existing resource names.

## 1. Compare the contract

Run from the project root after the README setup.

```sh
shasum -a 256 shared/openapi.yaml
.venv/bin/python -m pytest tests/domain tests/integration -q
.venv/bin/python -m scripts.contract
git diff --exit-code -- shared fixtures
```

Expected SHA-256 is `df67f2356dfbbdd0c7d56a15335c7bb5ce5577272b7e878c961b5c93cd2e0812`. [OpenAPI 3.1](../shared/openapi.yaml) uses JSON syntax. Review [wire examples](../shared/examples.json), [one exact guarded claim](../shared/claim-plan.json), and [five cases](../fixtures/manifest.json). The fixed T1 snapshots are for comparison. Regenerate timestamps relative to trusted server time using backend.local.seed.seed(now, case) in a seed tool. Give each real rehearsal its own partition. Do not expose reset to browsers.

## 2. Bind the domain

* The pure modules [engine](../backend/domain/engine.py) and [queries](../backend/domain/queries.py) have no web framework or AWS dependency. Use the verified member subject, enabled flag, role and scopeId. C1, P1–P5, S1–S5, registered P6–P999 and S6–S999 and V1–V6 are synthetic scopes. Map hosted identities server-side. Never accept X-Demo-Actor in cloud.
* Validate path, method and strict JSON fields with [shared validation](../shared/validation.py) or equivalent contract checks before calling decide. The validator requires Pydantic if imported. Keep FastAPI, local accounts and test dependencies out of Lambda. Normalize stored numbers into integer quantities, epochs and revisions, with numeric exposure and aggregate share for scoring. Convert numeric results for the storage serializer at the adapter boundary.
* Use the complete small shift for balance validation. Include all historical runs, current links and the time matrix. The current check_invariants implementation checks global totals. Supplying a partial set of linked rows can cause a false rejection. Never rely on map order. Use visited to order the keys still present in legs.
* Authenticate and reauthorize each request, including retries. Guard enabled membership, organization, active shift, policy and matrix versions in the adapter. Use a canonical intent digest under subject, shift and idempotency UUID. Supply the deterministic run ID and UTC seconds. Treat plan.expected as conditional versions and plan.writes as replacement rows. A zero expected version means absent. Apply the condition to the same write for changed rows. Persist the audit event and original successful command result in the same transaction. Store receipt results by subject. Network uncertainty must preserve the original key. Recover via GET /commands/{key}. A 404 UNKNOWN is inconclusive.
* Keep the read projections scoped. GET /me returns role, scope, opaque subject, active shift and volunteer profile when applicable. GET /dashboard supplies zones, fleet offers, pools and synthetic sites per SKU. The poolNeed query is a read-only preview. Additional client fields include visited, anchor, returnDue and expiry. The current shelter sees its own current leg only. Events include changes with before/after values. The client reads 20 recent records. Attach event id, path and sku to each plan event. See [adapter example](../backend/local/mock_api.py).
* Confirm support for CAP, SOCK-M, SOCK-L, AD-M, AD-L, CH-8Y and BLK, volunteer availability, scoped query parameters and dashboard projections before freezing. Each fixture unit currently consumes one slot. Rank bands and synthetic travel durations are advisory.

## 3. Supply the browser boundary

Provide a reviewed browser-native ES module at /auth-adapter.js and [public-config.json](../shared/public-config.example.json) at the web root. Complete the login callback during createSession. The exported function may be async.

```ts
export function createSession(config: PublicConfig): Promise<Session>
interface Session {
  getAccessToken(): Promise<string | null>
  signIn(): Promise<void>
  signOut(): Promise<void>
  signUp(): Promise<void>
}
```

The [consumer](../frontend/src/services/cloud.ts) reads public settings at startup. The API URL must end in /v1. The callback and logout URLs must match the web origin. Use /sign-in for the callback and / for logout. Provide the issuer, region, client ID, auth domain, scope and initial shift. GET /me is authoritative after bootstrap. Use the access token for API calls. Sign-out must invalidate the provider session and redirect. Supply signUp for volunteer registration. A missing signUp now shows registration unavailable. Supply a nonempty opaque subject on /me. Use `openid profile blanket-run/access` in the public settings. The packaging check requires openid and blanket-run/access, exact callback and logout paths and a nonempty adapter. A rejected refresh removes the shift view on HTTP 401 or 403. Local training login, registration and invitations are excluded from hosted bundles.

```sh
npm --prefix frontend ci
npm --prefix frontend run test:hosted
.venv/bin/python scripts/package.py
# After receiving reviewed public inputs
.venv/bin/python scripts/package.py --config /path/to/public-config.json --adapter /path/to/auth-adapter.js
```

The first ZIP is deliberately incomplete. The second command produces release/web-configured.zip with index.html at its root. Use a standalone adapter with no unresolved imports. Do not put passwords, client secrets or identity tokens in either file. Review the archive before hosting. Use HTTPS, exact allowed origin, GET/POST/PATCH/OPTIONS and Authorization, Content-Type, X-Shift-Id and Idempotency-Key. Serve JS modules with the JavaScript MIME type. Route application deep links to index.html with status 200. Exclude static assets, public config, auth adapter and APIs from that rewrite.

## 4. Acceptance with Developer 1

After Developer 2 verifies cost eligibility and deploys, use separate authenticated browser profiles on disposable synthetic shifts. Verify callback, protected deep link, sign-out, expiry and disabled membership. Compare /me, one scoped read, a forbidden write, a repeated claim with one event and the original receipt after a simulated lost response. Race V1 and V6. Rehearse acceptance and decline independently, then no-show, pooling and zone review. Compare persisted rows against [local balances](TEST_RESULTS.md). Record masked evidence and the commit in the cloud checkpoint. Do not mark AWS verified based on the intercepted adapter test.

[Developer 1 release checklist](RELEASE_CHECKLIST.md) · Five stages remain open, including live integration and independent usability testing.

[Ember brand revision](BRAND.md) · The client branding and demo contact address have changed. Existing AWS configuration names and the v1.2 schema stay unchanged.

## AWS foundation started

The user has taken over AWS integration. The local transaction compiler has 13 passing tests against the existing claim fixture and invalid inputs. No DynamoDB execution, live identity or deployment has been verified. See [AWS setup](AWS_SETUP.md) for account checks, tooling and remaining implementation.


## Hosted acceptance review · 20 December 2026 IST

The Ember demo stack in ap-south-1 is deployed and reports CREATE_COMPLETE. The hosted site and deep links respond successfully. All 32 deployed API routes match the contract and returned 401 without a token. This verifies route coverage and unauthenticated access only.

A signed-in volunteer claimed 20 blankets. The shelter reduced its request to 10 before the point confirmed pickup of 10. The shelter confirmed receipt of 10. DynamoDB showed 20 free, zero reserved and zero on board. The point reported a count of 19, submitted the recount and the coordinator approved it. The final ledger showed 19 free, 10 delivered and one loss against 30 initial units. Seven events were present. The old shift was preserved and a fresh synthetic shift used.

Local verification passed 87 Python tests with one skipped and 30 AWS tests against DynamoDB Local. The hosted map preview opened, but registration was not submitted. Hosted returns, authenticated denial cases, lost-response retries, concurrent claims and map registration still need verification. Self-service team invitations, coordinator MFA and scheduled expiry are not implemented. Operator role assignment and manual expiry remain available. Record teardown ownership and timing and complete the independent phone review before release.

No deployment, deletion or GitHub push was performed during this review. Keep credentials and personal identifiers out of evidence.

See [hosted acceptance evidence](HOSTED_ACCEPTANCE.md).
