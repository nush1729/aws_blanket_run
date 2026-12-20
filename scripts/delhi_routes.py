"""One-off: fetch road geometry for every collection point -> shelter pair from the public OSRM
demo server (25 requests) and write static JSON for the web app. No runtime service, no AWS."""
import json, time, urllib.request
from pathlib import Path

SITES = {  # id: (name, lat, lng) · illustrative locality centres, not verified shelter addresses
    "P1": ("Paharganj", 28.6430, 77.2130),
    "P2": ("Kashmere Gate", 28.6675, 77.2285),
    "P3": ("Anand Vihar", 28.6469, 77.3160),
    "P4": ("Nizamuddin", 28.5885, 77.2500),
    "P5": ("Karol Bagh", 28.6519, 77.1909),
    "S1": ("Daryaganj", 28.6440, 77.2400),
    "S2": ("Yamuna Pushta", 28.6667, 77.2354),
    "S3": ("Dilshad Garden", 28.6760, 77.3210),
    "S4": ("Green Park", 28.5594, 77.2063),
    "S5": ("Janakpuri", 28.6219, 77.0878),
}

def simplify(pts, n=120):
    step = max(1, len(pts) // n)
    out = pts[::step]
    if out[-1] != pts[-1]:
        out.append(pts[-1])
    return [[round(y, 5), round(x, 5)] for x, y in out]  # lat,lng

routes = {}
for p in [k for k in SITES if k[0] == "P"]:
    for s in [k for k in SITES if k[0] == "S"]:
        a, b = SITES[p], SITES[s]
        url = (f"https://router.project-osrm.org/route/v1/driving/{a[2]},{a[1]};{b[2]},{b[1]}"
               "?overview=full&geometries=geojson")
        req = urllib.request.Request(url, headers={"User-Agent": "ember-hackathon-one-off"})
        r = json.load(urllib.request.urlopen(req, timeout=30))["routes"][0]
        routes[f"{p}-{s}"] = dict(km=round(r["distance"] / 1000, 1), min=round(r["duration"] / 60),
                                  line=simplify(r["geometry"]["coordinates"]))
        print(p, s, routes[f"{p}-{s}"]["km"], "km")
        time.sleep(1.1)
shelters = [k for k in SITES if k[0] == "S"]
for i, s in enumerate(shelters):
    for u in shelters[i + 1:]:
        a, b = SITES[s], SITES[u]
        url = (f"https://router.project-osrm.org/route/v1/driving/{a[2]},{a[1]};{b[2]},{b[1]}"
               "?overview=full&geometries=geojson")
        req = urllib.request.Request(url, headers={"User-Agent": "ember-hackathon-one-off"})
        r = json.load(urllib.request.urlopen(req, timeout=30))["routes"][0]
        routes[f"{s}-{u}"] = dict(km=round(r["distance"] / 1000, 1), min=round(r["duration"] / 60),
                                  line=simplify(r["geometry"]["coordinates"]))
        print(s, u, routes[f"{s}-{u}"]["km"], "km")
        time.sleep(1.1)
out = dict(
    note="Illustrative Delhi locality centres. Road geometry from OSRM (OpenStreetMap data, ODbL). Not verified shelter addresses.",
    sites={k: dict(name=v[0], lat=v[1], lng=v[2]) for k, v in SITES.items()},
    routes=routes,
)
Path("frontend/src/data/delhi.json").write_text(json.dumps(out, separators=(",", ":")))
