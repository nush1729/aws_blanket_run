<div align="center">
  <img src="frontend/public/logo.svg" width="88" alt="Ember flame and stitched blanket">
  <h1>Ember</h1>
  <strong>Keep the warmth going.</strong>
  <p>Plan a winter relief run, adapt when needs change, and account for every blanket.</p>

  <a href="#start-locally">Quick start</a> ·
  <a href="demo/ember.mp4">Watch the 2m 45s demo</a> ·
  <a href="#follow-a-delivery">Delivery flow</a> ·
  <a href="docs/DEVELOPER_2_HANDOFF.md">AWS integration</a>
</div>

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/home-dark1366.png">
  <img src="docs/home1366.png" width="100%" alt="Ember winter relief homepage">
</picture>

## Follow a delivery

A volunteer leaves Paharganj with **30 blankets**. On the way, Daryaganj shelter updates its request. It can take **10**. Where do the other **20** go?

Ember keeps those 20 on the volunteer’s load while they decide whether to take a second stop. The shift ends with a receipt from Yamuna Pushta or a confirmed return to Paharganj. The coordinator can follow both outcomes in Inventory and Activity.

```mermaid
flowchart TD
    A["Paharganj verifies 30 blankets"] --> B["Volunteer reserves 30"]
    B -->|Cancel before pickup| C["Release the hold"]
    B -->|Pickup confirmed| D["Daryaganj revises its request to 10"]
    D --> E{"Accept a stop at Yamuna Pushta?"}
    E -->|Yes| F["Daryaganj receives 10 · Yamuna Pushta receives 20"]
    E -->|No| G["Daryaganj receives 10 · Paharganj checks in 20"]
    F --> H["30 delivered · 0 carried"]
    G --> I["10 delivered · 20 returned · 0 carried"]
    classDef warm fill:#ffefc7,stroke:#a05020,color:#26180f
    classDef outcome fill:#33261c,stroke:#ffd16a,color:#ffedc7
    class A,B,C,D,E,F,G warm
    class H,I outcome
```

[Try this scenario step by step](#try-a-route-change) · [Explore the map](docs/sites1366.png) · [See both themes](docs/BRAND.md)

## Four roles, one shift

| Role | What they do | Preview |
| --- | --- | --- |
| Coordinator | Register sites on the map, monitor availability and approve independent recounts | [Fleet](docs/fleet1366.png) |
| Collection point | Verify stock, confirm handoffs and report shortages | [Inventory](docs/inventory1366.png) |
| Volunteer | Set availability, claim an offer, accept a detour or arrange a return | [Dispatch](docs/dispatch1366.png) |
| Shelter | Revise requests and confirm actual quantities received | [Demand](docs/demand1366.png) |

<p align="center">
  <img src="docs/dashboards360.png" width="31%" alt="Mobile operations overview">
  <img src="docs/sites390.png" width="33%" alt="Mobile site registration map">
  <img src="docs/dashboards-dark360.png" width="31%" alt="Mobile operations in dark mode">
</p>

## Core objects

| Object | What it tracks | Rule |
| --- | --- | --- |
| Shift and membership | Who can act and where | A team assignment limits each member’s access |
| Site and stock | On-site units by item and location | A recount includes held units |
| Request | How much a shelter needs | A smaller request leaves excess cargo with the volunteer |
| Offer and hold | A suggested route and its reservation | Only a confirmed claim reserves stock |
| Receipt and return | Where the load ended up | A receiving team confirms each handoff |

The responsive React app talks to a local Python API through the [OpenAPI contract](shared/openapi.yaml). The [domain engine](backend/domain/engine.py) applies the same inventory rules across roles. The [local test record](docs/TEST_RESULTS.md) covers 57 Python tests, 21 browser tests and five scenarios.

> **Training release** · The demo uses fictional sites and illustrative travel times. AWS deployment and physical phone verification remain open. See the [release checklist](docs/RELEASE_CHECKLIST.md) and [phone review](docs/PHONE_REVIEW.md).

## Start locally

Open [Ember](http://127.0.0.1:5173/) once both servers are running.


Tested with Node 22.17.1, npm 10.9.2, Python 3.14.6 and Chrome on macOS. From the repository root run

```sh
python3 -m venv .venv
.venv/bin/python -m pip install -r requirements-local.txt
npm --prefix frontend ci
.venv/bin/python -m uvicorn backend.local.mock_api:app --host 127.0.0.1 --port 8000 --workers 1
```

In another terminal run

```sh
npm --prefix frontend run dev
```

Use 127.0.0.1 in the browser. Keep both servers on loopback. Desktop and mobile use the same React application. On a phone, localhost refers to the phone. A separate device needs a hosted HTTPS deployment with the real adapter. The service worker provides a reconnect page and never queues deliveries offline.

## Contact and release status

The [Contact Us page](http://127.0.0.1:5173/contact) prepares a local draft for hello@ember.example. This demo inbox does not receive mail. Use My run for operational incidents. See [what remains for Developer 1](docs/RELEASE_CHECKLIST.md).

## Choose how to enter

* [Open dashboards](http://127.0.0.1:5173/dashboards) goes to your signed-in role or starts the shared synthetic coordinator demo. The overview shows proposed routes. Only a volunteer can claim one. Use the side menu or the mobile bottom bar and More.
* [Demo roles](http://127.0.0.1:5173/demo-roles) lets you switch roles in the public simulation only. Use separate tabs for different roles. The [route walkthrough](http://127.0.0.1:5173/demo) is a standalone teaching example.
* [Create an account](http://127.0.0.1:5173/sign-up) with a training username and a unique passphrase of at least 12 characters. Volunteer is selected by default. Start solo or enter a volunteer code. Solo users can join later from My shift after releasing all holds. Select Coordinator explicitly for a new private shift or Team invite for an assigned staff role. In Overview choose Invite team to assign a point, shelter or volunteer. A new code supersedes any previous code for that assignment and works once within 30 minutes. Use separate browser profiles for signed-in users. [Sign in](http://127.0.0.1:5173/sign-in) restores your membership.
* Local accounts and role bindings persist in ignored SQLite storage under .local-state. Passwords use salted scrypt. Sessions use an eight-hour HttpOnly SameSite cookie. Restarting the API clears all in-memory shifts, sessions and unused invites, including private training work. An empty expired shift refreshes on /me. Use BLANKET_CASE=expired or BLANKET_CASE=area when starting the API for the two variant demos.

## Start a staffed training shift

1. As coordinator, choose Inventory → Add collection point on map and Demand → Add shelter on map. Register collection point also supports an extra counter at a fictional hub. In Overview issue separate invitations for the pickup point, a volunteer and a shelter. Use different browser profiles.
2. Staff add verified items. The volunteer checks the vehicle, duty end and pickup point in My shift, then reviews Offers. The coordinator sees the registered username, availability and assignment in Fleet. A proposal only becomes a reservation on the volunteer’s confirmation.
3. Before pickup, cancel a hold if unavailable. To stop receiving offers, go off duty in My shift. After pickup, choose a return plan if delivery fails. Point staff must check the load back in. Use Report incident for a breakdown, loss or unresolved discrepancy and contact the coordinator.
4. Report shortage at the point with the actual on-site count including holds. A zero count is valid. Point staff submit the recount. An independent coordinator approves it in Inventory after resolving any conflicting holds. Pending goods remain accounted for. See [operational limits](docs/KNOWN_ISSUES.md).

## Mapped locations

[Step-by-step instructions](docs/MAPPED_SITES.md) · [Mobile preview](docs/sites390.png). Route estimates use direct distance and assumed travel speed. A Google Maps link opens driving directions on request. The refreshed video demonstrates the five-scenario training workflow through selected synthetic examples.

![Mapped site example with illustrative Delhi coordinates](docs/sites1366.png)

## Try a route change

1. In the demo use V4 to claim 30 for Daryaganj from Paharganj. Confirm pickup under P1 → Handoffs.
2. In S1 → Requests change the total to 10. The other 20 remain on board.
3. In V4 → My run accept the extra stop. In S1 → Receipts confirm 10. Then in S2 → Receipts confirm 20.
4. Inspect Inventory, Activity and Impact as C1. P1 has delivered 30 and Yamuna Pushta still needs five. For the alternative ending, decline the detour on a fresh shift, receipt 10, arrange return and check 20 back in at Paharganj.

![Operations overview](docs/dashboards1366.png)

## Verify

```sh
.venv/bin/python -m pytest -q
npm --prefix frontend run build
npm --prefix frontend run test:e2e
npm --prefix frontend run test:scenarios
npm --prefix frontend run test:hosted
.venv/bin/python scripts/package.py
```

Playwright uses installed Chrome. The UI tests use ports 8071 and 4173. The five scenarios use disposable workers on 8099. Run from frontend with `node scenarios.mjs --film` to regenerate the [captioned local walkthrough](demo/ember.mp4) using ffmpeg. Keep the standard build available first. The hosted smoke test intercepts every URL and uses a synthetic identity provider.

## Handoff

Start with [v1.2 routing and reconciliation](docs/MAPPED_SITES.md) and [team onboarding](docs/SHIFT_UPDATE.md). See [Developer 2 integration](docs/DEVELOPER_2_HANDOFF.md), [test results](docs/TEST_RESULTS.md), [limitations](docs/KNOWN_ISSUES.md) and [project status](docs/PROJECT_STATUS.md). The hosted ZIP requires the public settings and identity adapter before deployment. No AWS changes have been made by Developer 1.

## Credits

The [About page](http://127.0.0.1:5173/about#credits) links each photograph. [Photo credits](docs/PHOTOS.md) apply independently of the software license. The folded blanket illustration was generated for this project. The main button adapts [Magic UI Shimmer Button on 21st.dev](https://21st.dev/community/components/magicui/shimmer-button/default) under the [Magic UI license](frontend/MAGICUI_LICENSE.md).

## Maintainer

[nush1729](https://github.com/nush1729) · [MIT License](LICENSE)

AWS integration is now being implemented locally on aws-integration. See [setup and progress](docs/AWS_SETUP.md). No live deployment is available.


## Hosted acceptance review · 20 December 2026 IST

The Ember demo stack in ap-south-1 is deployed and reports CREATE_COMPLETE. The hosted site and deep links respond successfully. All 32 deployed API routes match the contract and returned 401 without a token. This verifies route coverage and unauthenticated access only.

A signed-in volunteer claimed 20 blankets. The shelter reduced its request to 10 before the point confirmed pickup of 10. The shelter confirmed receipt of 10. DynamoDB showed 20 free, zero reserved and zero on board. The point reported a count of 19, submitted the recount and the coordinator approved it. The final ledger showed 19 free, 10 delivered and one loss against 30 initial units. Seven events were present. The old shift was preserved and a fresh synthetic shift used.

Local verification passed 87 Python tests with one skipped and 30 AWS tests against DynamoDB Local. The hosted map preview opened, but registration was not submitted. Hosted returns, authenticated denial cases, lost-response retries, concurrent claims and map registration still need verification. Self-service team invitations, coordinator MFA and scheduled expiry are not implemented. Operator role assignment and manual expiry remain available. Record teardown ownership and timing and complete the independent phone review before release.

No deployment, deletion or GitHub push was performed during this review. Keep credentials and personal identifiers out of evidence.

See [hosted acceptance evidence](docs/HOSTED_ACCEPTANCE.md).
