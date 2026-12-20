# Delhi region (local, no AWS)

Added 20 December 2026. The training shift now uses Delhi localities and the web app shows them on a map. Nothing here uses or changes AWS, the API contract (v1.2.0) or the domain engine.

## What changed

* **Names.** Collection points: Paharganj (P1), Kashmere Gate (P2), Anand Vihar (P3), Nizamuddin (P4), Karol Bagh (P5). Shelters: Daryaganj (S1), Yamuna Pushta (S2), Dilshad Garden (S3), Green Park (S4), Janakpuri (S5). Updated in the seed, fixtures, examples, display maps, scenarios and docs. IDs, stock and the synthetic travel matrix are unchanged, so all Python tests still pass.
* **Sites are illustrative.** They are locality centres, not verified shelter addresses and not endorsed organisations. Only 8 OpenStreetMap features in Delhi carry a homeless-shelter tag, and most are unnamed, so they cannot supply a full demo on their own.
* **Routes.** `scripts/delhi_routes.py` fetched 35 road legs once from the public OSRM demo server (OpenStreetMap data, ODbL) and saved them to `frontend/src/data/delhi.json`. The app reads that static file. No routing server runs anywhere.
* **Pages.** Everything is on the landing page or two other pages. Home has a "Delhi nights" band, the next blanket run (route cards, OpenStreetMap map, blanket-load strip, crew list with a helper sign-up). `/donate` has the situation panel and pledge form. Partner enquiries use the existing "Partner with us" topic on the Contact page. `/delhi`, `/give` and `/partner` redirect to those places. The main menu is Home, Donate, About and Contact us.
* **Forecast model.** `scripts/train_cold_model.py` trains a ridge regression on Open-Meteo daily temperatures (CC BY 4.0) for Delhi, 2016 to May 2025, winter months only. On held-out data to 18 Dec 2026 the mean error is 0.87 °C against 0.96 °C for "tomorrow equals today". Coefficients are in `frontend/src/data/coldmodel.json`. The blanket multiplier (1.0, 1.25, 1.5, 2.0 by cold band) is a planning rule, not learned.

## Limits

* Route-card minutes combine road time with 4 minutes per stop. The engine's own offers still use the synthetic matrix, so the two can differ. Verify road access before travel.
* Pledges are saved in the browser and prepared as an email draft to the demo inbox. No server stores them and no money is handled.
* The crew names on the next-run section are fictional.
* The forecast date is the day after the last data point (18 Dec) and is a static snapshot. Retrain to refresh it.
* Map tiles come from tile.openstreetmap.org in the browser. Heavy public use would need another provider.

Data credits: © OpenStreetMap contributors (ODbL), OSRM routing, Open-Meteo (CC BY 4.0).
