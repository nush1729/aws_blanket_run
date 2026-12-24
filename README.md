<div align="center">
  <img src="frontend/public/logo.svg" width="88" alt="Ember flame and stitched blanket">
  <h1>Ember</h1>
  <strong>Keep the warmth going.</strong>
  <p>Winter relief coordination for India, starting in Delhi. Every blanket is matched to a need, followed on the road and accounted for at the end of the night.</p>

  <a href="https://d1sutx2ctjn8oe.cloudfront.net">Live site</a> ·
  <a href="https://youtu.be/X117qEMaCis">Video walkthrough</a> ·
  <a href="#on-aws">AWS</a> ·
  <a href="docs/HOSTED_ACCEPTANCE.md">Hosted evidence</a>

  <br><br>
  <a href="https://youtu.be/X117qEMaCis"><img src="docs/thumbnail.jpg" width="720" alt="Watch the Ember video on YouTube: Delhi is cold, Ember knows it"></a>
</div>

## Screenshots

<p align="center">
  <img src="docs/screens/coordinator.jpg" width="49%" alt="Coordinator shift overview with stock totals and route planner">
  <img src="docs/screens/planner.jpg" width="49%" alt="Next blanket run cards beside a Delhi road route">
</p>
<p align="center">
  <img src="docs/screens/volunteer.jpg" width="32%" alt="Volunteer route offer on a phone">
  <img src="docs/screens/collection-point.jpg" width="32%" alt="Collection point inventory on a phone">
  <img src="docs/screens/shelter.jpg" width="32%" alt="Shelter request on a phone">
</p>

Captured from the local build with synthetic data.

## The problem

Winter donation drives fail in the last mile. Blankets pile up at one collection point while a shelter across the city runs out, requests change after a van has left, and nobody can say where the remaining units ended up.

Ember connects donors, volunteers, collection points and shelters on one live ledger, so a change of plan never loses a blanket.

## Features

| | |
| --- | --- |
| **Four roles, one shift** | Coordinator, collection point, volunteer and shelter each see only what their part of the night needs. |
| **Route offers and holds** | The engine proposes runs by urgency and distance. Stock is reserved only when a volunteer confirms the claim. |
| **Changing needs** | If a shelter lowers its request mid-run, the surplus stays on the volunteer's load until a second stop or a confirmed return. |
| **Ledger you can audit** | Available, reserved, on board, received, returned, carried and lost are tracked as one identity. Nothing disappears. |
| **Independent recounts** | A count at a collection point is approved by a different coordinator, with held units included. |
| **Delhi planner** | Next-run cards with OpenStreetMap road routes, ETAs, blanket load along the run and who is on board. |
| **Cold-night forecast** | A small regression model trained on Delhi weather estimates tomorrow's minimum temperature and the blanket demand it implies. |
| **Donate and partner** | Donors pledge blankets, clothes or money. NGOs and shelters ask for a run in their area through Contact us. |
| **Safe retries** | Every command carries an idempotency key, so a lost response never double-books stock. |

## Follow a delivery

A volunteer leaves Paharganj with **30 blankets**. On the way, Daryaganj shelter lowers its request to **10**. Where do the other **20** go?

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

Both outcomes close the ledger to zero carried units.

## How it fits together

```mermaid
flowchart LR
    U["Browser or phone"] -->|HTTPS| CF["CloudFront"]
    CF --> S3["S3 · React app"]
    U -->|Sign in · PKCE| CG["Cognito"]
    U -->|Bearer token| API["API Gateway · HTTP API"]
    API --> L["Lambda · Python 3.14"]
    L --> E["Domain engine"]
    L --> DB[("DynamoDB")]
```

- **Domain engine** is pure Python: `decide(snapshot, command, actor, now)` returns events or a refusal. The same code runs in the local simulator and in Lambda.
- **Contract** is [OpenAPI v1.2.0](shared/openapi.yaml). The frontend, the local API and the cloud handler are all checked against it.
- **Ledger identity** held by every state: `I + J = F + R + C + D + Q + L`.

## On AWS

Region **ap-south-1 (Mumbai)**. One SAM stack, `ember-demo`, defined in [infrastructure/template.yaml](infrastructure/template.yaml).

| Layer | Service | Notes |
| --- | --- | --- |
| Hosting | S3 and CloudFront | Private bucket reached through origin access control. A CloudFront function serves deep links. |
| Identity | Cognito user pool | Authorization code flow with PKCE, a resource-server scope, no client secret. Roles are bound to accounts by an operator tool. |
| API | API Gateway HTTP API | Every route requires a bearer token. Unauthenticated calls return 401. |
| Compute | Lambda, Python 3.14 | One handler wraps the domain engine. |
| Data | DynamoDB, provisioned | Single table. Commands commit as one transaction with a conditional version check, so concurrent writers cannot overwrite each other. |
| Operations | CloudWatch Logs | API function logs with one-day retention to keep cost near zero. |

Design choices that keep it cheap and safe: a free-plan account, provisioned capacity kept small, no NAT or servers, and the whole stack removable with `sam delete`. The hosted acceptance run reports claim, pickup, request shrink, receipt, recount and approval passing; the evidence is in [docs/HOSTED_ACCEPTANCE.md](docs/HOSTED_ACCEPTANCE.md). The stack can be removed by emptying the site bucket and running `sam delete`.

## Delhi data and model

- **Sites** are locality centres across Central, North, East, South and West Delhi.
- **Road routes** between them come from OpenStreetMap through OSRM, fetched once and saved as static JSON. No routing or map service runs on AWS, and map tiles come from OpenStreetMap.
- **Forecast** is a ridge regression on Open-Meteo history (2016 to 2025, winter months). On held-out nights it misses by 0.87 °C on average, against 0.96 °C for repeating yesterday. The blanket multiplier by cold band is a stated planning rule, not something the model learned.

See [docs/DELHI.md](docs/DELHI.md).

## Run it locally

Needs Python 3.14, Node 22 or newer and Chrome (for the browser tests).

```bash
python3 -m venv .venv && .venv/bin/pip install -r requirements-aws-test.txt
.venv/bin/python -m uvicorn backend.local.mock_api:app --port 8071
```

In a second terminal:

```bash
cd frontend && npm ci && VITE_API_BASE_URL=http://127.0.0.1:8071/v1 npm run dev
```

Tests: `.venv/bin/python -m pytest -q` from the root, and `npm run test:e2e` in `frontend/`.

## Quality

| Check | Result |
| --- | --- |
| Python tests (engine, API, cloud handler) | 87 passed, 1 skipped |
| Browser tests (desktop and phone widths, themes, zoom) | 22 passed |
| Contract | OpenAPI v1.2.0, unchanged across the AWS and Delhi work |
| Hosted | Claim to approval reported passing by the hosted acceptance run ([evidence](docs/HOSTED_ACCEPTANCE.md), [test log](docs/TEST_RESULTS.md)) |

## Still open

Hosted returns and rerouting, saving mapped sites, authenticated denial checks on every endpoint, concurrency and lost-response retries, self-service invitations, coordinator MFA, automatic expiry, an AWS budget alert, teardown ownership and an independent phone review. Details are in [docs/KNOWN_ISSUES.md](docs/KNOWN_ISSUES.md).

## Documentation

[API contracts](docs/API_CONTRACTS.md) · [Database schema](docs/DATABASE_SCHEMA.md) · [Decision log](docs/DECISION_LOG.md) · [Delhi data](docs/DELHI.md) · [Test results](docs/TEST_RESULTS.md) · [Hosted evidence](docs/HOSTED_ACCEPTANCE.md) · [Known issues](docs/KNOWN_ISSUES.md) · [Photo credits](docs/PHOTOS.md)

## License

See [LICENSE](LICENSE).
