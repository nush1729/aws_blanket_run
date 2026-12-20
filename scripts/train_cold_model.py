"""Train a small ridge-regression forecaster for Delhi's next-day minimum temperature.
Inputs: release/delhi/weather.json (Open-Meteo archive, daily min/max, 2016-2026; local file, not committed).
Output: frontend/src/data/coldmodel.json (coefficients + validation + latest 7-day snapshot).
The model forecasts temperature only. The blanket-need multiplier is a transparent planning rule, not learned."""
import json, math
from datetime import date
from pathlib import Path
import numpy as np

d = json.load(open("release/delhi/weather.json"))["daily"]
days = d["time"]; tmin = np.array(d["temperature_2m_min"], float); tmax = np.array(d["temperature_2m_max"], float)
ok = ~(np.isnan(tmin) | np.isnan(tmax))
LAG = 7
def feats(i):
    doy = date.fromisoformat(days[i]).timetuple().tm_yday
    w = 2 * math.pi * (doy + 1) / 365.25  # seasonal phase of the last observed day
    return [1.0, *tmin[i - LAG + 1:i + 1][::-1], *tmax[i - LAG + 1:i + 1][::-1], math.sin(w), math.cos(w)]
X, y, when = [], [], []
for i in range(LAG, len(days) - 1):
    if ok[i - LAG + 1:i + 2].all():
        X.append(feats(i)); y.append(tmin[i + 1]); when.append(days[i + 1])
X, y = np.array(X), np.array(y)
# winter only (Nov-Feb) because blanket demand is a winter question
mask = np.array([int(w[5:7]) in (11, 12, 1, 2) for w in when])
split = np.array([w < "2025-06-01" for w in when])
tr, te = mask & split, mask & ~split
mu, sd = X[tr, 1:].mean(0), X[tr, 1:].std(0) + 1e-9
def z(A): return np.hstack([A[:, :1], (A[:, 1:] - mu) / sd])
lam = 3.0
A = z(X[tr]); I = np.eye(A.shape[1]); I[0, 0] = 0
w = np.linalg.solve(A.T @ A + lam * I, A.T @ y[tr])
pred = z(X[te]) @ w
mae = float(np.abs(pred - y[te]).mean())
persist = float(np.abs(X[te][:, 1] - y[te]).mean())  # tomorrow = today
print(f"train n={tr.sum()} test n={te.sum()} MAE {mae:.2f}C persistence {persist:.2f}C")
i = len(days) - 1  # forecast the day after the last observed day
fc = float((z(np.array([feats(i)])) @ w)[0])
out = dict(
    note="Ridge regression forecast of next-day minimum temperature, Delhi (28.61N 77.21E). Trained on Open-Meteo archive data. Planning aid, not a validated forecast.",
    source="Open-Meteo historical weather API (CC BY 4.0)",
    trainedRange=[days[0], "2025-05-31"], testRange=["2025-06-01", days[-1]], season="Nov-Feb",
    lag=LAG, lambda_=lam, mean=mu.tolist(), std=sd.tolist(), weights=[round(float(v), 5) for v in w],
    maeC=round(mae, 2), persistenceMaeC=round(persist, 2), nTrain=int(tr.sum()), nTest=int(te.sum()),
    lastObserved=days[-1],
    recent=[dict(date=days[j], min=float(tmin[j]), max=float(tmax[j])) for j in range(len(days) - LAG, len(days))],
    forecastForDate="the day after " + days[-1], forecastMinC=round(fc, 1),
)
Path("frontend/src/data/coldmodel.json").write_text(json.dumps(out, indent=1))
print("forecast min", out["forecastMinC"], "from", days[-1])
