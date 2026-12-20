from uuid import uuid4
from backend.domain.engine import decide, check_invariants


def seed(now, case="standard"):
    s = dict(
        shift="T-" + uuid4().hex[:6],
        sites={},
        stocks={},
        needs={},
        runs={},
        volunteers={},
        matrix={},
        catalog=["BLK", "AD-M", "AD-L", "CH-8Y", "CAP", "SOCK-M", "SOCK-L"],
        events=[],
        receipts={},
    )
    for i, (name, zone, counts) in enumerate(
        zip(
            ["Paharganj","Kashmere Gate","Anand Vihar","Nizamuddin","Karol Bagh"],
            "Central North East South West".split(),
            [[30, 6, 2, 0], [12, 0, 4, 5], [15, 8, 0, 3], [18, 0, 9, 4], [7, 3, 0, 8]],
        ),
        1,
    ):
        p = f"P{i}"
        s["sites"][p] = dict(
            id=p, name=name, zone=zone, opens=now - 3600, closes=now + 5400, v=1
        )
        for sku, q in zip(s["catalog"], counts + [0, 0, 0]):
            k = p + "~" + sku
            s["stocks"][k] = dict(
                id=k,
                point=p,
                sku=sku,
                F=q,
                I=q,
                R=0,
                C=0,
                D=0,
                Q=0,
                J=0,
                L=0,
                frozen=False,
                v=1,
            )
    for i, (name, zone, count, other, qty, E, V, h) in enumerate(
        zip(
            ["Daryaganj","Yamuna Pushta","Dilshad Garden","Green Park","Janakpuri"],
            "Central Central East South West".split(),
            [30, 25, 15, 18, 10],
            [1, 3, 2, 1, 3],
            [5, 4, 3, 7, 6],
            [1, 0.6, 0.6, 0, 1],
            [0.4, 0.5, 0.5, 0.2, 0.6],
            [6, 4, 4 if case == "area" else 5, 2, 8],
        ),
        1,
    ):
        a = f"S{i}"
        s["sites"][a] = dict(
            id=a, name=name, zone=zone, opens=now - h * 3600, closes=now + 7200, v=1
        )
        for sku, q in [("BLK", count), (s["catalog"][other], qty)]:
            k = a + "~" + sku
            s["needs"][k] = dict(
                id=k,
                site=a,
                zone=zone,
                sku=sku,
                T=q,
                G=q,
                H=0,
                B=0,
                Y=0,
                E=E,
                V=V,
                opened=now - h * 3600,
                confirmedAt=now,
                links={},
                totalEditCount=0,
                previousTotal=None,
                v=1,
            )
    for i, (p, slots, end) in enumerate(
        zip([1, 2, 3, 1, 5, 1], [20, 12, 15, 30, 3, 20], [120, 90, 120, 180, 60, 120]),
        1,
    ):
        s["volunteers"][f"V{i}"] = dict(
            point=f"P{p}",
            available=True,
            vehicle=["Car", "Compact", "Car", "Van", "Bike", "Car"][i - 1],
            slots=slots,
            end=now + end * 60,
            v=1,
            run=None,
        )
    matrix = {"P4-S4": 8, "P5-S5": 7, "S1-S2": 9, "S1-S3": 18, "S2-S3": 12}
    for i, row in enumerate([[10, 16, 24], [14, 8, 19], [19, 12, 9]], 1):
        for j, m in enumerate(row, 1):
            matrix[f"P{i}-S{j}"] = m
    for k, t in matrix.items():
        s["matrix"][k] = t
        s["matrix"][k[3:] + "-" + k[:2]] = t + 2
    for k in s["sites"]:
        s["matrix"][k + "-" + k] = 0
    if case == "expired":
        cmd = dict(
            path="/runs/claim",
            method="POST",
            shift=s["shift"],
            runId="expired",
            body=dict(point="P2", need="S2~BLK", qty=8, sv=1, nv=1, vv=1),
        )
        plan = decide(s, cmd, dict(role="VOL", scopeId="V2", enabled=True), now - 1801)
        for w in plan["writes"]:
            s[w["entity"]][w["id"]] = w["row"]
        s["events"].append(plan["event"])
    check_invariants(s)
    return s
