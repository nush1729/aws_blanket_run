# Blanket Run

Coordinate donated winter supplies from pickup to confirmed receipt. The [web app](http://127.0.0.1:5173/) includes a mobile layout and installable web manifest. This is a local training release. The seeded demo uses fictional sites. Coordinators can register public facility coordinates separately. Training counts and travel times are illustrative.

![Blanket Run homepage](docs/home1366.png)

## Start locally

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

The [Contact Us page](http://127.0.0.1:5173/contact) prepares a local draft for hello@blanketrun.example. This demo inbox does not receive mail. Use My run for operational incidents. See [what remains for Developer 1](docs/RELEASE_CHECKLIST.md).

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

1. In the demo use V4 to claim 30 for Dawn from Lotus. Confirm pickup under P1 → Handoffs.
2. In S1 → Requests change the total to 10. The other 20 remain on board.
3. In V4 → My run accept the extra stop. In S1 → Receipts confirm 10. Then in S2 → Receipts confirm 20.
4. Inspect Inventory, Activity and Impact as C1. P1 has delivered 30 and Lake still needs five. For the alternative ending, decline the detour on a fresh shift, receipt 10, arrange return and check 20 back in at Lotus.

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

Playwright uses installed Chrome. The UI tests use ports 8071 and 4173. The five scenarios use disposable workers on 8099. Run from frontend with `node scenarios.mjs --film` to regenerate the [captioned local walkthrough](demo/blanket-run.mp4) using ffmpeg. Keep the standard build available first. The hosted smoke test intercepts every URL and uses a synthetic identity provider.

## Handoff

Start with [v1.2 routing and reconciliation](docs/MAPPED_SITES.md) and [team onboarding](docs/SHIFT_UPDATE.md). See [Developer 2 integration](docs/DEVELOPER_2_HANDOFF.md), [test results](docs/TEST_RESULTS.md), [limitations](docs/KNOWN_ISSUES.md) and [project status](docs/PROJECT_STATUS.md). The hosted ZIP requires the public settings and identity adapter before deployment. No AWS changes have been made by Developer 1.

## Credits

The [About page](http://127.0.0.1:5173/about#credits) links each photograph. [Photo credits](docs/PHOTOS.md) apply independently of the software license. The folded blanket illustration was generated for this project. The main button adapts [Magic UI Shimmer Button on 21st.dev](https://21st.dev/community/components/magicui/shimmer-button/default) under the [Magic UI license](frontend/MAGICUI_LICENSE.md).
