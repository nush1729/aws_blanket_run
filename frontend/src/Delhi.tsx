import { useEffect, useMemo, useRef, useState } from "react";
import { Link } from "react-router-dom";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import "./geo.css";
import "./delhi.css";
import {
  ArrowRight,
  Check,
  Copy,
  HandHeart,
  HeartHandshake,
  MapPin,
  Shirt,
  Snowflake,
  Truck,
  Wallet,
  X,
} from "lucide-react";
import delhi from "./data/delhi.json";
import cold from "./data/coldmodel.json";

type Pt = [number, number];
type Leg = { km: number; min: number; line: Pt[] };
const sites = delhi.sites as Record<
  string,
  { name: string; lat: number; lng: number }
>;
const routes = delhi.routes as unknown as Record<string, Leg>;
const inbox = "hello@ember.example";

import { stock, need } from "./data/sample";
function leg(a: string, b: string): Leg {
  const direct = routes[a + "-" + b];
  if (direct) return direct;
  const back = routes[b + "-" + a];
  return { ...back, line: [...back.line].reverse() as Pt[] };
}
type Run = {
  id: string;
  stops: string[];
  drops: number[];
  note: string;
};
const RUNS: Run[] = [
  {
    id: "A",
    stops: ["P1", "S1"],
    drops: [30],
    note: "One drop. Covers the whole request.",
  },
  {
    id: "B",
    stops: ["P1", "S1", "S2"],
    drops: [10, 20],
    note: "Daryaganj trims its request to 10. The other 20 go on to Yamuna Pushta.",
  },
  {
    id: "C",
    stops: ["P4", "S4"],
    drops: [18],
    note: "Smaller load, routine priority.",
  },
];
const SERVICE_MIN = 4;
function summarize(r: Run) {
  const legs = r.stops.slice(1).map((s, i) => leg(r.stops[i], s));
  const km = legs.reduce((a, l) => a + l.km, 0);
  const road = legs.reduce((a, l) => a + l.min, 0);
  const eta = road + SERVICE_MIN * r.drops.length;
  const urgency = Math.max(...r.stops.slice(1).map((s) => need[s].urgency));
  return {
    legs,
    km: Math.round(km * 10) / 10,
    eta,
    load: r.drops.reduce((a, b) => a + b, 0),
    urgencyLabel: urgency >= 1 ? "Urgent" : urgency > 0 ? "High" : "Routine",
    urgency,
  };
}
const title = (r: Run) => r.stops.map((s) => sites[s].name).join(" → ");

function DelhiMap({
  selected,
  onSelect,
}: {
  selected: string;
  onSelect: (id: string) => void;
}) {
  const el = useRef<HTMLDivElement>(null);
  const map = useRef<L.Map | null>(null);
  const layer = useRef<L.LayerGroup | null>(null);
  const pick = useRef(onSelect);
  pick.current = onSelect;
  useEffect(() => {
    const m = L.map(el.current!, {
      scrollWheelZoom: false,
      preferCanvas: true,
    }).setView([28.6139, 77.209], 11);
    L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
      maxZoom: 19,
      attribution:
        '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
    }).addTo(m);
    map.current = m;
    layer.current = L.layerGroup().addTo(m);
    const ro = new ResizeObserver(() => m.invalidateSize());
    ro.observe(el.current!);
    return () => {
      ro.disconnect();
      m.remove();
    };
  }, []);
  useEffect(() => {
    const g = layer.current!;
    g.clearLayers();
    const bounds: Pt[] = [];
    for (const r of RUNS) {
      const on = r.id === selected;
      if (on) continue;
      r.stops.slice(1).forEach((s, i) =>
        L.polyline(leg(r.stops[i], s).line, {
          color: "#8a6a4a",
          weight: 3,
          opacity: 0.5,
          dashArray: "2 7",
        })
          .on("click", () => pick.current(r.id))
          .addTo(g),
      );
    }
    const run = RUNS.find((r) => r.id === selected)!;
    run.stops.slice(1).forEach((s, i) => {
      const l = leg(run.stops[i], s);
      L.polyline(l.line, { color: "#ff6a2b", weight: 6, opacity: 0.95 }).addTo(
        g,
      );
      bounds.push(...l.line);
    });
    for (const [id, s] of Object.entries(sites)) {
      const used = run.stops.includes(id);
      L.marker([s.lat, s.lng], {
        title: s.name,
        zIndexOffset: used ? 500 : 0,
        icon: L.divIcon({
          className:
            "siteTag " +
            (id[0] === "P" ? "pickup" : "drop") +
            (used ? "" : " dim"),
          html: id,
          iconSize: [40, 32],
          iconAnchor: [20, 32],
        }),
      })
        .bindTooltip(s.name)
        .addTo(g);
    }
    map.current!.fitBounds(bounds, {
      padding: [48, 48],
      maxZoom: 14,
      animate: false,
    });
  }, [selected]);
  return (
    <div
      className="delhiMap"
      ref={el}
      role="img"
      aria-label="Map of Delhi showing the selected delivery run"
    />
  );
}

function LoadStrip({ run }: { run: Run }) {
  const s = summarize(run);
  const W = 640,
    H = 150,
    pad = 34;
  const total = s.km || 1;
  let x = 0,
    load = s.load;
  const pts: [number, number][] = [[0, load]];
  const labels: { x: number; y: number; text: string; drop?: number }[] = [
    { x: 0, y: load, text: sites[run.stops[0]].name },
  ];
  run.stops.slice(1).forEach((id, i) => {
    x += s.legs[i].km;
    pts.push([x, load]);
    load -= run.drops[i];
    pts.push([x, load]);
    labels.push({ x, y: load, text: sites[id].name, drop: run.drops[i] });
  });
  const sx = (v: number) => pad + (v / total) * (W - pad * 2);
  const sy = (v: number) => H - 30 - (v / (s.load || 1)) * (H - 66);
  const d = pts
    .map((p, i) => (i ? "L" : "M") + sx(p[0]) + " " + sy(p[1]))
    .join(" ");
  return (
    <figure className="loadStrip">
      <figcaption>
        <b>Blankets on board</b> · {s.load} leave the collection point and the
        ledger drops at each confirmed handoff
      </figcaption>
      <svg
        viewBox={`0 0 ${W} ${H}`}
        role="img"
        aria-label="Blanket load by distance"
      >
        <path
          d={d + ` L${sx(total)} ${H - 30} L${sx(0)} ${H - 30} Z`}
          className="area"
        />
        <path d={d} className="stroke" />
        {labels.map((l) => (
          <g key={l.text}>
            <circle cx={sx(l.x)} cy={sy(l.y)} r="5" />
            <text
              x={sx(l.x)}
              y={H - 10}
              textAnchor={l.x === 0 ? "start" : l.x >= total ? "end" : "middle"}
            >
              {l.text}
            </text>
            {l.drop != null && (
              <text
                x={sx(l.x)}
                y={sy(l.y) - 11}
                textAnchor="middle"
                className="dropLabel"
              >
                −{l.drop}
              </text>
            )}
          </g>
        ))}
        <text x={sx(0)} y={sy(s.load) - 11} className="dropLabel">
          {s.load}
        </text>
      </svg>
    </figure>
  );
}

/* ───────── Crew on a run ───────── */
const CREW: Record<
  string,
  { driver?: string; vehicle: string; helpers: string[]; slots: number }
> = {
  A: {
    driver: "Aarav Sharma",
    vehicle: "Van · 30 slots",
    helpers: ["Gurpreet Kaur"],
    slots: 2,
  },
  B: {
    vehicle: "Van or car · 30 slots",
    helpers: ["Priya Nair", "Imran Qureshi"],
    slots: 3,
  },
  C: {
    driver: "Ananya Iyer",
    vehicle: "Compact · 18 slots",
    helpers: [],
    slots: 2,
  },
};
function Crew({ run }: { run: Run }) {
  const c = CREW[run.id];
  const [joined, setJoined] = useState<Record<string, boolean>>(() => {
    try {
      return JSON.parse(localStorage.emberJoined || "{}");
    } catch {
      return {};
    }
  });
  const me = !!joined[run.id];
  const count = c.helpers.length + (me ? 1 : 0);
  const full = !me && count >= c.slots;
  function toggle() {
    const next = { ...joined, [run.id]: !me };
    localStorage.emberJoined = JSON.stringify(next);
    setJoined(next);
  }
  return (
    <div className="crew">
      <h3>Who’s on this run</h3>
      <ul>
        <li>
          <b>Driver</b>
          {c.driver ? (
            <span>
              {c.driver} · {c.vehicle}
            </span>
          ) : (
            <span>
              Needed · {c.vehicle} ·{" "}
              <Link to="/sign-up">Sign up to drive →</Link>
            </span>
          )}
        </li>
        {c.helpers.map((h) => (
          <li key={h}>
            <b>Helper</b>
            <span>{h}</span>
          </li>
        ))}
        {me && (
          <li>
            <b>Helper</b>
            <span>You</span>
          </li>
        )}
      </ul>
      <div className="crewFoot">
        <small>
          {count} of {c.slots} helpers · helpers load and hand over blankets.
        </small>
        <button
          type="button"
          className={"btn small" + (me ? " outline" : "")}
          aria-pressed={me}
          disabled={full}
          onClick={toggle}
        >
          {me ? "Leave this run" : full ? "Run is full" : "Join as a helper"}
        </button>
      </div>
    </div>
  );
}

export function DelhiPlanner() {
  const [sel, setSel] = useState("B");
  const [tip, setTip] = useState(() => !localStorage.emberDelhiTip);
  const run = RUNS.find((r) => r.id === sel)!;
  return (
    <section id="next-run" className="delhiPage">
      <div className="kicker">Next blanket run</div>
      <h2>
        Pick a run and <em>join it.</em>
      </h2>
      <p className="lede">
        Three runs are open in Delhi tonight. Choose one to see its road route
        and who is on board. Road distances come from OpenStreetMap routing
        prepared in advance.
      </p>
      <div className="planner">
        <div className="runList" role="radiogroup" aria-label="Candidate runs">
          {RUNS.map((r) => {
            const s = summarize(r);
            return (
              <button
                key={r.id}
                role="radio"
                aria-checked={sel === r.id}
                className={"runCard" + (sel === r.id ? " on" : "")}
                onClick={() => setSel(r.id)}
              >
                <span className={"badge u" + s.urgencyLabel}>
                  {s.urgencyLabel}
                </span>
                <strong>{title(r)}</strong>
                <small>{r.note}</small>
                <span className="figs">
                  {(
                    [
                      [s.load, "blankets"],
                      [s.km, "km road"],
                      [s.eta, "min ETA"],
                      [
                        r.stops.length - 1,
                        r.stops.length === 2 ? "stop" : "stops",
                      ],
                    ] as const
                  ).map(([n, u]) => (
                    <span className="fig" key={u}>
                      <b>{n}</b>
                      <small>{u}</small>
                    </span>
                  ))}
                </span>
              </button>
            );
          })}
          <p className="fine">
            ETA = road time from the routing data plus {SERVICE_MIN} minutes per
            stop. Verify road access before travel.
          </p>
        </div>
        <div className="mapCol">
          <div className="mapBox">
            <DelhiMap selected={sel} onSelect={setSel} />
            {tip && (
              <aside className="tip" aria-label="Three things to know">
                <button
                  className="x"
                  aria-label="Close tips"
                  onClick={() => {
                    localStorage.emberDelhiTip = "1";
                    setTip(false);
                  }}
                >
                  <X size={16} />
                </button>
                <h3>Three things to know</h3>
                <ol>
                  <li>Pick a run card to see its road route.</li>
                  <li>Click a dotted line on the map to switch runs.</li>
                  <li>The strip below shows blankets leaving the van.</li>
                </ol>
                <button
                  className="btn small"
                  onClick={() => {
                    localStorage.emberDelhiTip = "1";
                    setTip(false);
                  }}
                >
                  Got it
                </button>
              </aside>
            )}
          </div>
          <LoadStrip run={run} />
          <Crew run={run} />
        </div>
      </div>
      <div className="actions">
        <Link className="btn" to="/sign-up">
          Sign up to volunteer <ArrowRight />
        </Link>
      </div>
    </section>
  );
}

/* ───────── Give ───────── */
type Kind = "blankets" | "clothes" | "money";
type Pledge = { id: number; kind: Kind; what: string; where: string };
const fcDate = (() => {
  const d = new Date(cold.lastObserved + "T00:00:00");
  d.setDate(d.getDate() + 1);
  return d.toLocaleDateString("en-IN", { day: "numeric", month: "short" });
})();
function band(t: number) {
  if (t >= 12) return { label: "Cool", mult: 1 };
  if (t >= 8) return { label: "Cold", mult: 1.25 };
  if (t >= 4) return { label: "Very cold", mult: 1.5 };
  return { label: "Severe", mult: 2 };
}
export function Give() {
  const [kind, setKind] = useState<Kind>("blankets");
  const [qty, setQty] = useState("10");
  const [item, setItem] = useState("Jackets and sweaters");
  const [amount, setAmount] = useState("500");
  const [where, setWhere] = useState("P1");
  const [name, setName] = useState("");
  const [done, setDone] = useState<Pledge | null>(null);
  const [list, setList] = useState<Pledge[]>(() => {
    try {
      return JSON.parse(localStorage.emberPledges || "[]");
    } catch {
      return [];
    }
  });
  const f = band(cold.forecastMinC);
  const open = Object.values(need).reduce((a, n) => a + n.total, 0);
  const asked = Math.round(open * f.mult);
  const covered = 82;
  function submit(e: React.FormEvent) {
    e.preventDefault();
    const what =
      kind === "blankets"
        ? qty + " blankets"
        : kind === "clothes"
          ? item + " · " + qty + " items"
          : "₹" + amount + " pledge";
    const p: Pledge = {
      id: Date.now(),
      kind,
      what,
      where: kind === "money" ? "Verified NGO partner" : sites[where].name,
    };
    const next = [p, ...list].slice(0, 5);
    localStorage.emberPledges = JSON.stringify(next);
    setList(next);
    setDone(p);
  }
  const body = done
    ? `Pledge: ${done.what}\nDrop-off / destination: ${done.where}${name.trim() ? "\n\n" + name.trim() : ""}`
    : "";
  return (
    <section className="delhiPage wrap">
      <div className="kicker">Donate · Delhi</div>
      <h1>
        Donate <em>where it’s needed.</em>
      </h1>
      <p className="lede">
        See the situation, then pledge blankets, clothes or money. This build
        records your pledge on this device and prepares a message. Ember does
        not take payments.
      </p>
      <div className="giveGrid">
        <div className="panel situation">
          <h2>
            <Snowflake size={20} /> Cold nights in Delhi
          </h2>
          <div className="temp">
            <strong>{cold.forecastMinC.toFixed(1)}°C</strong>
            <span>
              forecast low for {fcDate} · {f.label}
            </span>
          </div>
          <p>
            Planning figure: <b>{asked}</b> blankets for open requests ({open}{" "}
            requested × {f.mult}). {covered} are in stock at collection points.
          </p>
          <svg
            viewBox="0 0 220 56"
            className="spark"
            aria-label="Last seven nights, minimum temperature"
          >
            {cold.recent.map((d, i) => (
              <g key={d.date}>
                <rect
                  x={i * 31 + 4}
                  y={56 - (d.min - 4) * 3.2}
                  width="22"
                  height={(d.min - 4) * 3.2}
                  rx="3"
                />
              </g>
            ))}
          </svg>
          <small className="fine">
            Last 7 nights to {cold.lastObserved}. Forecast: ridge regression
            trained on Delhi weather 2016–2025. Mean error {cold.maeC}°C on
            held-out winters (copying today’s low: {cold.persistenceMaeC}°C).
            The blanket multiplier is a planning rule, not a learned value.
          </small>
          <h3>Open requests</h3>
          {Object.entries(need).map(([id, n]) => (
            <div className="cov" key={id}>
              <div>
                <strong>{sites[id].name}</strong>
                <small>{n.total} blankets requested</small>
              </div>
              <span
                className={
                  "badge u" +
                  (n.urgency >= 1 ? "Urgent" : n.urgency ? "High" : "Routine")
                }
              >
                {n.urgency >= 1 ? "Urgent" : n.urgency ? "High" : "Routine"}
              </span>
            </div>
          ))}
        </div>
        <form className="panel pledge" onSubmit={submit}>
          <h2>
            <HandHeart size={20} /> Make a pledge
          </h2>
          <div className="tabs" role="tablist">
            {(
              [
                ["blankets", HandHeart, "Blankets"],
                ["clothes", Shirt, "Clothes"],
                ["money", Wallet, "Money"],
              ] as const
            ).map(([k, Icon, label]) => (
              <button
                type="button"
                role="tab"
                aria-selected={kind === k}
                key={k}
                onClick={() => {
                  setKind(k);
                  setDone(null);
                }}
              >
                <Icon size={16} /> {label}
              </button>
            ))}
          </div>
          {kind === "clothes" && (
            <label>
              What are you giving?
              <select value={item} onChange={(e) => setItem(e.target.value)}>
                <option>Jackets and sweaters</option>
                <option>Socks and caps</option>
                <option>Children’s winter clothes</option>
                <option>Shawls and mufflers</option>
              </select>
            </label>
          )}
          {kind !== "money" ? (
            <>
              <label>
                {kind === "blankets" ? "How many blankets?" : "How many items?"}
                <input
                  inputMode="numeric"
                  pattern="[0-9]*"
                  value={qty}
                  onChange={(e) => setQty(e.target.value.replace(/\D/g, ""))}
                  required
                />
              </label>
              <label>
                Drop off at
                <select
                  value={where}
                  onChange={(e) => setWhere(e.target.value)}
                >
                  {Object.keys(stock).map((id) => (
                    <option key={id} value={id}>
                      {sites[id].name} collection point
                    </option>
                  ))}
                </select>
              </label>
              <p className="fine">
                Only new or clean, dry items. Collection points confirm counts
                when stock is checked in.
              </p>
            </>
          ) : (
            <>
              <label>
                Amount (₹)
                <input
                  inputMode="numeric"
                  pattern="[0-9]*"
                  value={amount}
                  onChange={(e) => setAmount(e.target.value.replace(/\D/g, ""))}
                  required
                />
              </label>
              <p className="fine">
                Ember never collects or holds money. A coordinator would share
                the payment details of a verified partner NGO. Do not send money
                to anyone you cannot verify.
              </p>
            </>
          )}
          <label>
            Your name (optional)
            <input value={name} onChange={(e) => setName(e.target.value)} />
          </label>
          <button
            className="btn"
            type="submit"
            disabled={kind !== "money" ? !qty : !amount}
          >
            Record pledge <HeartHandshake />
          </button>
          {done && (
            <div className="ok" role="status">
              <Check size={18} /> Saved on this device: {done.what} ·{" "}
              {done.where}.{" "}
              <a
                href={
                  "mailto:" +
                  inbox +
                  "?subject=" +
                  encodeURIComponent("Ember pledge · " + done.kind) +
                  "&body=" +
                  encodeURIComponent(body)
                }
              >
                Draft an email →
              </a>
            </div>
          )}
          {list.length > 0 && (
            <div className="mine">
              <h3>Your recent pledges</h3>
              {list.map((p) => (
                <small key={p.id}>
                  {p.what} · {p.where}
                </small>
              ))}
            </div>
          )}
        </form>
      </div>
    </section>
  );
}

/* ───────── Landing additions ───────── */
export function TonightBand() {
  const f = band(cold.forecastMinC);
  const open = Object.values(need).reduce((a, n) => a + n.total, 0);
  const have = Object.values(stock).reduce((a, n) => a + n, 0);
  return (
    <section className="tonight" aria-labelledby="tonightH">
      <div className="tonightCopy">
        <h2 id="tonightH">
          Delhi nights are down near {Math.round(cold.forecastMinC)}°C.
        </h2>
        <p>
          Shelters have asked for {open} blankets. Collection points hold {have}
          . Ember matches the two, one run at a time, so a blanket reaches
          Daryaganj or Yamuna Pushta before the coldest hours.
        </p>
        <dl className="mini">
          <div>
            <dt>Forecast low · {fcDate}</dt>
            <dd>
              {cold.forecastMinC.toFixed(1)}°C · {f.label}
            </dd>
          </div>
          <div>
            <dt>Still to cover</dt>
            <dd>{Math.max(0, Math.round(open * f.mult) - have)} blankets</dd>
          </div>
        </dl>
        <div className="actions">
          <Link className="btn" to="/donate">
            Donate blankets <ArrowRight />
          </Link>
          <Link to="/#next-run">See the next run →</Link>
        </div>
      </div>
      <aside
        className="tonightSide panel"
        aria-label="Cold nights and open requests"
      >
        <h3>Last 7 nights · minimum °C</h3>
        <svg
          viewBox="0 0 280 96"
          className="spark"
          role="img"
          aria-label="Minimum temperature, last seven nights"
        >
          {cold.recent.map((d, i) => (
            <g key={d.date}>
              <rect
                x={i * 40 + 6}
                y={74 - (d.min - 4) * 4}
                width="28"
                height={(d.min - 4) * 4}
                rx="4"
              />
              <text
                x={i * 40 + 20}
                y={70 - (d.min - 4) * 4}
                textAnchor="middle"
              >
                {Math.round(d.min)}
              </text>
              <text x={i * 40 + 20} y="90" textAnchor="middle" className="day">
                {d.date.slice(8)}
              </text>
            </g>
          ))}
        </svg>
        <h3>Open requests</h3>
        {Object.entries(need).map(([id, n]) => (
          <div className="cov" key={id}>
            <div>
              <strong>{sites[id].name}</strong>
              <small>{n.total} blankets</small>
            </div>
            <span
              className={
                "badge u" +
                (n.urgency >= 1 ? "Urgent" : n.urgency ? "High" : "Routine")
              }
            >
              {n.urgency >= 1 ? "Urgent" : n.urgency ? "High" : "Routine"}
            </span>
          </div>
        ))}
      </aside>
    </section>
  );
}
export function WaysToHelp() {
  const cards = [
    {
      Icon: HandHeart,
      h: "Donate",
      p: "Pledge blankets or warm clothes, and drop them at a nearby collection point.",
      to: "/donate",
      a: "Donate now",
    },
    {
      Icon: Truck,
      h: "Drive",
      p: "Take a run that fits your vehicle and time. Staff confirm every handoff.",
      to: "/#next-run",
      a: "See open runs",
    },
    {
      Icon: HeartHandshake,
      h: "Partner",
      p: "Run a shelter or a drive? Ask whether we can bring blankets to your area.",
      to: "/contact",
      a: "Ask Ember",
    },
  ];
  return (
    <section className="ways" aria-labelledby="waysH">
      <h2 id="waysH">Three ways to help tonight</h2>
      <div className="wayGrid">
        {cards.map(({ Icon, h, p, to, a }) => (
          <article key={h} className="panel way">
            <Icon size={26} />
            <h3>{h}</h3>
            <p>{p}</p>
            <Link to={to}>{a} →</Link>
          </article>
        ))}
      </div>
    </section>
  );
}
