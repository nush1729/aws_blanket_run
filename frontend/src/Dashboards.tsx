import { useState, useEffect, lazy } from "react";
import { Link, NavLink } from "react-router-dom";
import { motion } from "motion/react";
import {
  LayoutGrid,
  MapPinned,
  Boxes,
  HouseHeart,
  Truck,
  ChartPie,
  TriangleAlert,
  History,
  ChevronsUpDown,
  ArrowUpRight,
  Layers,
  PackageCheck,
  HandHeart,
  Clock,
  Warehouse,
  MapPin,
  Plus,
  Minus,
  Ellipsis,
  ChevronRight,
  Download,
  Navigation,
  X,
} from "lucide-react";
import type { Data, Offer } from "./Workspace";
import { hosted } from "./services/client";
import "./dashboard.css";
const links = [
  ["board", "Overview", LayoutGrid],
  ["dispatch", "Dispatch", MapPinned],
  ["inventory", "Inventory", Boxes],
  ["demand", "Demand", HouseHeart],
  ["fleet", "Fleet", Truck],
  ["impact", "Impact", ChartPie],
  ["exceptions", "Exceptions", TriangleAlert],
  ["history", "Activity", History],
] as const;
export type Dashboard = {
  free: number;
  reserved: number;
  carried: number;
  received: number;
  unassigned: number;
  zones: Data["zones"];
  fleet: {
    id: string;
    point: string;
    registered?: boolean;
    username?: string;
    slots: number;
    vehicle: string;
    end: number;
    available: boolean;
    run: string | null;
    offers: Offer[];
    v: number;
  }[];
  pools: Record<
    string,
    {
      proposed: { point: string; volunteer: string; qty: number }[];
      remaining: number;
    }
  >;
  sites: {
    lat?: number;
    lng?: number;
    hub?: string;
    id: string;
    name: string;
    zone: string;
    closes: number;
  }[];
};
const fmt = (t: number) =>
  new Date(t * 1000).toLocaleTimeString("en-IN", {
    hour: "2-digit",
    minute: "2-digit",
    timeZone: "Asia/Kolkata",
  });
const pct = (n: number, d: number) =>
  d ? +((100 * n) / d).toFixed(1) + "%" : "—";
export function Timer({ now, expiry }: { now: number; expiry: number }) {
  const [left, set] = useState(expiry - now);
  useEffect(() => {
    const base = Date.now();
    const tick = () =>
      set(expiry - now - Math.floor((Date.now() - base) / 1000));
    tick();
    let id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, [now, expiry]);
  return (
    <span className="chip amber">
      <Clock size={15} />
      {left > 0
        ? Math.floor(left / 60) +
          ":" +
          String(left % 60).padStart(2, "0") +
          " left"
        : "Overdue"}
    </span>
  );
}
export function DashboardNav({
  demo,
  page,
  alerts,
  logout,
}: {
  page: string;
  demo: boolean;
  alerts: number;
  logout: () => void;
}) {
  const [more, toggle] = useState(false);
  return (
    <aside className={more ? "expanded" : ""}>
      <div className="operator">
        <span>
          <img src="/logo.svg" width="32" height="32" alt="Ember" />
        </span>
        <div>
          Coordinator<small>{demo ? "Demo shift" : "Team workspace"}</small>
        </div>
      </div>
      <div className="dock">
        {links.map(([path, name, Icon]) => (
          <NavLink key={path} to={"/" + path}>
            <Icon />
            {name}
            {path === "exceptions" && alerts > 0 && <span>{alerts}</span>}
          </NavLink>
        ))}
        <button
          className={
            "extras " +
            (links.slice(4).some(([key]) => key === page) ? "active" : "")
          }
          onClick={() => toggle(!more)}
          aria-expanded={more}
        >
          {more ? <X /> : <Ellipsis />}More
        </button>
        <button
          className="identity"
          onClick={() =>
            hosted || !demo ? logout() : location.assign("/demo-roles")
          }
        >
          <ChevronsUpDown />
          {hosted || !demo ? "Sign out" : "Switch role"}
        </button>
      </div>
    </aside>
  );
}
const GeoMap = lazy(() => import("./Geo").then((m) => ({ default: m.GeoMap })));
const points: Record<string, number[]> = {
  P1: [225, 195],
  S1: [355, 113],
  P2: [286, 53],
  S2: [462, 173],
  P3: [549, 259],
  S3: [602, 86],
  P4: [295, 313],
  S4: [430, 286],
  P5: [78, 246],
  S5: [104, 100],
};
function City({
  origin,
  target,
  names,
  choose,
}: {
  origin: string;
  target: string;
  names: Record<string, string>;
  choose: (id: string) => void;
}) {
  const [scale, zoom] = useState(1);
  const [x, y] = points[origin] || points.P1,
    [u, v] = points[target] || points.S1;
  const line = "M" + x + " " + y + " H" + (x + u) / 2 + " V" + v + " H" + u;
  return (
    <div className="city">
      <svg
        viewBox="0 0 680 370"
        role="img"
        aria-label={"Synthetic route from " + origin + " to " + target}
      >
        <defs>
          <pattern
            id="city-grid"
            width="102"
            height="72"
            patternUnits="userSpaceOnUse"
            patternTransform="rotate(-14)"
          >
            <rect width="102" height="72" fill="var(--map)" />
            <path
              d="M0 0H102V72H0Z M0 30H102 M32 0V72 M74 0V30"
              stroke="var(--road)"
              strokeWidth="4"
              fill="none"
            />
          </pattern>
        </defs>
        <g
          transform={
            "translate(340 185) scale(" + scale + ") translate(-340 -185)"
          }
        >
          <rect width="680" height="370" fill="url(#city-grid)" />
          <path
            d="M0 170L153 139L178 225L30 258Z M510 0H670L549 79L495 72Z M330 290L387 271L418 350L340 361Z"
            fill="var(--park)"
          />
          <path
            d="M-20 330 Q100 267 262 278 T490 108 Q527 37 705 24"
            fill="none"
            stroke="var(--river)"
            strokeWidth="27"
          />
          <path
            d="M-20 100L130 63L275 126L451 97L665 337 M30 357L115 279L470 223L706 150 M157 -15L225 198L263 395 M421 -25L548 375"
            fill="none"
            stroke="var(--road)"
            strokeWidth="10"
          />
          {[
            [55, 50, "WEST"],
            [300, 25, "NORTH"],
            [279, 228, "CENTRAL"],
            [592, 206, "EAST"],
            [460, 345, "SOUTH"],
          ].map(([x, y, name]) => (
            <text
              key={name}
              x={x}
              y={y}
              fontSize="13"
              fill="var(--muted)"
              letterSpacing="2"
            >
              {name}
            </text>
          ))}
          {origin && target && (
            <>
              <path
                d={line}
                fill="none"
                stroke="var(--road)"
                strokeWidth={13}
                strokeLinejoin="round"
              />
              <motion.path
                key={line}
                d={line}
                fill="none"
                stroke="var(--route)"
                strokeWidth={8}
                strokeLinecap="round"
                strokeLinejoin="round"
                initial={{ pathLength: 0.1 }}
                animate={{ pathLength: 1 }}
                transition={{ duration: 0.24 }}
              />
            </>
          )}
          {Object.entries(points).map(([id, [a, b]]) => {
            const selected = origin === id || target === id;
            return (
              <g
                key={id}
                transform={"translate(" + a + " " + b + ")"}
                onClick={() => choose(id)}
                style={{ cursor: "pointer" }}
              >
                <title>{names[id]}</title>
                <circle
                  r={selected ? 23 : 17}
                  fill={id.startsWith("P") ? "#54311e" : "#b94a19"}
                  stroke="white"
                  strokeWidth="3"
                />
                <text
                  textAnchor="middle"
                  y="5"
                  fill="white"
                  fontWeight="bold"
                  fontSize={selected ? 17 : 14}
                >
                  {id}
                </text>
                {selected && (
                  <>
                    <rect
                      y="-53"
                      x="-43"
                      width="86"
                      height="26"
                      rx="8"
                      fill="#332016"
                    />
                    <text
                      y="-35"
                      textAnchor="middle"
                      fill="white"
                      fontSize="15"
                    >
                      {names[id]}
                    </text>
                  </>
                )}
              </g>
            );
          })}
        </g>
      </svg>
      <div className="magnify">
        <button
          aria-label="Zoom in"
          onClick={() => zoom(Math.min(1.8, scale + 0.2))}
        >
          <Plus />
        </button>
        <button
          aria-label="Zoom out"
          onClick={() => zoom(Math.max(1, scale - 0.2))}
        >
          <Minus />
        </button>
      </div>
      <div className="mapLegend">
        <i />
        Point <i />
        Shelter · Synthetic map
      </div>
    </div>
  );
}
export function Dashboards({
  demo,
  data: d,
  board: b,
  page,
  sku,
  names,
}: {
  demo: boolean;
  data: Data;
  board: Dashboard;
  page: string;
  sku: string;
  names: Record<string, string>;
}) {
  const [selected, select] = useState(
      new URLSearchParams(location.search).get("route") || "",
    ),
    [filter, change] = useState("All"),
    [search, find] = useState(""),
    [focus, inspect] = useState(
      new URLSearchParams(location.search).get("site") || "",
    );
  const total = d.needs.reduce((sum, n) => sum + n.T, 0);
  const open = d.needs.reduce((sum, n) => sum + n.G, 0);
  const fleet = b.fleet || [];
  const routes = fleet.flatMap((driver) =>
    driver.offers.map((o) => ({ ...o, driver })),
  );
  const [view, switchView] = useState<"mapped" | "demo" | undefined>();
  const mapped = b.sites?.some((s) => s.lat != null);
  const selectedRoute = routes.find((o) => o.driver.id + o.need === selected);
  const real =
    mapped &&
    (view
      ? view === "mapped"
      : !selectedRoute || selectedRoute.distanceKm != null);
  const choices = routes.filter((o) => (o.distanceKm != null) === !!real);
  const offer = choices.find((o) => o === selectedRoute) || choices[0];
  const low = d.stock.filter((s) => s.F < 10 || s.frozen);

  const active = d.runs.filter((r) =>
    ["CLAIMED", "IN_TRANSIT", "RETURNING", "INCIDENT"].includes(r.state),
  );
  const summary = [
    [Layers, "Available", b.free, "inventory"],
    [Clock, "Reserved", b.reserved, "dispatch"],
    [Truck, "On board", b.carried, "fleet"],
    [PackageCheck, "Received", b.received, "impact"],
    [HouseHeart, "Open need", open, "demand"],
  ] as const;
  function filterBar(options: string[]) {
    return (
      <div className="filters">
        {options.map((k) => (
          <button key={k} aria-pressed={filter === k} onClick={() => change(k)}>
            {k}
          </button>
        ))}
        <input
          type="search"
          aria-label="Search"
          placeholder="Search by name or ID"
          value={search}
          onChange={(e) => find(e.target.value)}
        />
      </div>
    );
  }
  function launch(id: string, path: string, label: string) {
    if (hosted || !demo) return null;
    return (
      <button
        className="goRole"
        onClick={() => {
          sessionStorage.actor = id;
          location.assign("/" + path);
        }}
      >
        {label} <ArrowUpRight />
      </button>
    );
  }
  function choose(site: string) {
    inspect(site);
    const match = routes.find(
      (r) =>
        b.sites?.find((s) => s.id === r.point)?.hub === site ||
        r.point === site ||
        r.need.split("~")[0] === site,
    );
    if (match) select(match.driver.id + match.need);
  }
  const need = offer && d.needs.find((n) => n.id === offer.need);
  function status(v: Dashboard["fleet"][number]) {
    if (v.registered === false) return "Unfilled";
    if (v.run) return "Assigned";
    return v.available && v.end > d.time ? "Available" : "Off duty";
  }
  const drivers = fleet.filter(
    (v) =>
      (filter === "All" || status(v) === filter) &&
      [v.id, v.username, v.vehicle, names[v.point]]
        .join(" ")
        .toLowerCase()
        .includes(search.toLowerCase()),
  );
  const needs = d.needs.filter(
    (n) =>
      (filter === "All" ||
        (filter === "High priority"
          ? n.U >= 70
          : filter === "Open"
            ? n.G > 0
            : n.stale)) &&
      [n.site, names[n.site], n.zone]
        .join(" ")
        .toLowerCase()
        .includes(search.toLowerCase()),
  );
  const current = needs.find((n) => n.site === focus) || needs[0];
  const overview = page === "board";
  const dispatch = page === "dispatch";
  return (
    <>
      {page !== "history" && (
        <div className="summary">
          {summary.map(([Icon, title, value, to], i) => (
            <Link key={title} to={"/" + to}>
              <span className={"tile c" + i}>
                <Icon />
              </span>
              <div>
                <small>{title}</small>
                <motion.strong
                  key={value}
                  initial={{ opacity: 0.4 }}
                  animate={{ opacity: 1 }}
                >
                  {value}
                </motion.strong>
              </div>
            </Link>
          ))}
        </div>
      )}
      {(overview || dispatch) && (
        <>
          <div className="dashboardPair">
            <div className="box">
              <div className="boxTitle">
                <h3>Route planner</h3>
                <span className="chip">
                  {choices.length} {choices.length === 1 ? "option" : "options"}
                </span>
              </div>
              {mapped && (
                <div className="filters">
                  {(["mapped", "demo"] as const).map((k) => (
                    <button
                      key={k}
                      aria-pressed={(k === "mapped") === !!real}
                      onClick={() => {
                        switchView(k);
                        inspect("");
                        select("");
                      }}
                    >
                      {k === "mapped" ? "Registered sites" : "Demo routes"}
                    </button>
                  ))}
                </div>
              )}
              {real ? (
                <>
                  <GeoMap
                    sites={b.sites}
                    route={offer ? [offer.point, offer.need.split("~")[0]] : []}
                    onSelect={choose}
                  />
                  {!offer && (
                    <p>
                      Set a volunteer’s pickup point in My shift, add stock and
                      request the same item at a mapped shelter.
                    </p>
                  )}
                </>
              ) : (
                <City
                  origin={
                    b.sites?.find((s) => s.id === offer?.point)?.hub ||
                    offer?.point
                  }
                  target={offer?.need.split("~")[0]}
                  choose={choose}
                  names={names}
                />
              )}
              <div className="mapSelector">
                <MapPin />
                <select
                  aria-label="Choose route"
                  value={offer ? offer.driver.id + offer.need : ""}
                  onChange={(e) => select(e.target.value)}
                >
                  {!offer && <option>No feasible routes</option>}
                  {choices.map((o) => (
                    <option
                      key={o.driver.id + o.need}
                      value={o.driver.id + o.need}
                    >
                      {o.driver.id} · {names[o.point]} →{" "}
                      {names[o.need.split("~")[0]]} · {o.max}{" "}
                      {o.max === 1 ? "unit" : "units"}
                    </option>
                  ))}
                </select>
              </div>
              {focus && (
                <small>
                  {names[focus]} · {b.sites?.find((s) => s.id === focus)?.zone}{" "}
                  ·{" "}
                  {d.stock.find((s) => s.point === focus)?.frozen
                    ? "Frozen"
                    : (d.stock.find((s) => s.point === focus)?.F ??
                      d.needs.find((n) => n.site === focus)?.G ??
                      0)}{" "}
                  {focus.startsWith("P")
                    ? d.stock.find((s) => s.point === focus)?.frozen
                      ? ""
                      : "free"
                    : "open"}
                </small>
              )}
            </div>
            <div className="box">
              <div className="boxTitle">
                <h3>Trip details</h3>
                <span className="chip amber">Proposed</span>
              </div>
              {offer && need ? (
                <motion.div
                  key={offer.driver.id + offer.need}
                  initial={{ opacity: 0.3, x: 6 }}
                  animate={{ opacity: 1, x: 0 }}
                >
                  <div className="tripDriver">
                    <span className="tile c0">
                      <Truck />
                    </span>
                    <div>
                      <strong>
                        {offer.driver.id} · {offer.driver.vehicle}
                      </strong>
                      <small>
                        {offer.plannedSlots}/{offer.approvedSlots} slots ·{" "}
                        {offer.minutes} min{" "}
                        {offer.distanceKm != null &&
                          "estimated · " + offer.distanceKm + " km direct"}
                      </small>
                    </div>
                  </div>
                  <div className="stops">
                    <div>
                      <Warehouse />
                      <div>
                        {names[offer.point]} · {offer.point}
                        <small>
                          Pick up {offer.max} {sku.toLowerCase()}
                        </small>
                      </div>
                    </div>
                    <div>
                      <HouseHeart />
                      <div>
                        {names[need.site]} · {need.site}
                        <small>
                          {offer.distanceKm != null
                            ? "Estimated finish"
                            : "Arrive and unload by"}{" "}
                          {fmt(offer.finishAt)} IST
                        </small>
                      </div>
                    </div>
                  </div>
                  <small>{offer.reasons.join(" · ")}</small>
                  {overview ? (
                    <Link
                      className="btn"
                      to={
                        "/dispatch?route=" +
                        encodeURIComponent(offer.driver.id + offer.need)
                      }
                    >
                      View dispatch <ArrowUpRight />
                    </Link>
                  ) : (
                    launch(
                      offer.driver.id,
                      "jobs",
                      "Review as " + offer.driver.id,
                    )
                  )}
                </motion.div>
              ) : (
                <p>
                  No trip fits this item. Check stock, vehicle capacity and site
                  hours.
                </p>
              )}
            </div>
          </div>
          {overview && (
            <div className="dashboardPair">
              <div className="box">
                <div className="boxTitle">
                  <h3>Priority requests</h3>
                  <Link to="/demand">View all →</Link>
                </div>
                {d.needs.slice(0, 4).map((n) => (
                  <Link
                    to={"/demand?site=" + n.site}
                    className="line"
                    key={n.id}
                  >
                    <HouseHeart />
                    <div>
                      {names[n.site]}
                      <small>
                        {n.zone} · {n.G} open
                      </small>
                    </div>
                    <span className={"chip " + (n.U >= 70 ? "rose" : "amber")}>
                      {n.U.toFixed(1)} urgency
                    </span>
                    <ChevronRight />
                  </Link>
                ))}
                {!d.needs.length && <p>No requests yet.</p>}
              </div>
              <div className="box">
                <h3>Shift coverage</h3>
                <div
                  className="donut"
                  style={{
                    background:
                      "conic-gradient(var(--received) " +
                      (pct(b.received, total) === "—"
                        ? "0%"
                        : pct(b.received, total)) +
                      ",#f7aa52 0 " +
                      (total ? pct(total - open, total) : "0%") +
                      ",var(--line) 0)",
                  }}
                >
                  <span>
                    {pct(b.received, total)}
                    <small>received</small>
                  </span>
                </div>
                <p>
                  {total - open} committed of {total} requested
                </p>
                <Link to="/impact">Review impact →</Link>
              </div>
            </div>
          )}
          {dispatch && (
            <div className="box">
              <h3>Feasible assignments</h3>
              <p>
                Each offer is independent. Only a volunteer can reserve an
                offer.
              </p>
              <div className="optionList">
                {choices.map((o) => (
                  <button
                    key={o.driver.id + o.need}
                    aria-pressed={offer === o}
                    onClick={() => {
                      select(o.driver.id + o.need);
                      window.scrollTo(0, 0);
                    }}
                  >
                    {o.driver.id} · {o.point} → {o.need.split("~")[0]}
                    <small>
                      {o.max} {o.max === 1 ? "unit" : "units"} · {o.minutes} min
                      · Band {Math.floor(o.U / 10)}
                    </small>
                  </button>
                ))}
              </div>
            </div>
          )}
        </>
      )}
      {page === "inventory" && (
        <div className="dashboardPair">
          <div className="box">
            <h3>Stock by point</h3>
            {d.stock.map((s) => (
              <div key={s.point} className="balance">
                <div className="boxTitle">
                  <strong>
                    {names[s.point]} · {s.point}
                  </strong>
                  <small>
                    {s.frozen ? "Frozen" : s.F + " free"} / {s.I + s.J - s.L}{" "}
                    recorded
                  </small>
                </div>
                <div className="bars">
                  {[s.F, s.R, s.C, s.D, s.Q].map((v, i) => (
                    <span
                      key={i}
                      style={{ width: pct(v, s.I + s.J - s.L || 1) }}
                    />
                  ))}
                </div>
                <small>
                  {s.frozen
                    ? (s.counted == null
                        ? "Count pending"
                        : "Counted " + s.counted + " of " + s.expected) +
                      " · Recount required"
                    : s.F +
                      s.R +
                      s.Q +
                      " on site · " +
                      (s.I + s.J === s.F + s.R + s.C + s.D + s.Q + s.L
                        ? "Balanced"
                        : "Check count")}
                </small>
                {launch(s.point, "point", "Manage " + s.point)}
              </div>
            ))}
          </div>
          <div className="box">
            <h3>Stock alerts</h3>
            <p>Frozen or fewer than 10 free</p>
            {low.map((s) => (
              <div className="line" key={s.point}>
                {names[s.point]}
                <span className="chip rose">
                  {s.frozen ? "Frozen" : s.F + " left"}
                </span>
              </div>
            ))}
            {!low.length && <p>All points above threshold.</p>}
            <h3>Inventory ledger</h3>
            {[
              "Available",
              "Reserved",
              "On board",
              "Received",
              "Quarantined",
            ].map((v, i) => (
              <div className="line" key={v}>
                <i className={"swatch s" + i} />
                {v}
                <strong>
                  {
                    [
                      b.free,
                      b.reserved,
                      b.carried,
                      b.received,
                      d.stock.reduce((a, s) => a + s.Q, 0),
                    ][i]
                  }
                </strong>
              </div>
            ))}
            <p>{b.unassigned} unassigned on board</p>
          </div>
        </div>
      )}
      {page === "demand" && (
        <>
          {filterBar(["All", "High priority", "Open", "Stale"])}
          <div className="cards">
            {needs.map((n) => (
              <button
                className="box"
                key={n.id}
                aria-pressed={current === n}
                onClick={() => {
                  inspect(n.site);
                  requestAnimationFrame(() =>
                    document
                      .getElementById("need-details")
                      ?.scrollIntoView({ block: "center" }),
                  );
                }}
              >
                <div className="boxTitle">
                  <span className="tile c1">
                    <HouseHeart />
                  </span>
                  <span className={"chip " + (n.U >= 70 ? "rose" : "amber")}>
                    {n.stale ? "Reconfirm" : n.U.toFixed(1) + " urgency"}
                  </span>
                </div>
                <h3>
                  {names[n.site]} · {n.site}
                </h3>
                <p>
                  {n.zone} · {n.G} open of {n.T}
                </p>
                <small>
                  {n.E === 1 ? "Outdoors" : n.E ? "Partly open" : "Indoors"} ·{" "}
                  {Math.floor((d.time - n.opened) / 3600)} h waiting
                </small>
                <progress aria-label="Received" value={n.Y} max={n.T || 1} />
                <small>
                  {n.Y} received · {n.H} held · {n.B} on board
                </small>
              </button>
            ))}
          </div>
          {!needs.length && <p>No matching needs.</p>}
          {current && needs.includes(current) && (
            <div id="need-details" className="box">
              <div className="boxTitle">
                <h3>{names[current.site]} · Demand history</h3>
                {launch(current.site, "needs", "Edit as shelter")}
              </div>
              <p>
                Confirmed {fmt(current.confirmedAt)} IST ·{" "}
                {current.totalEditCount} changes · Previous total{" "}
                {current.previousTotal ?? "—"}
              </p>
              <p>
                Prototype priority · {pct(current.T - current.Y, current.T)}{" "}
                unmet · {pct(current.V, 1)} priority share · Band{" "}
                {Math.floor(current.U / 10)}
              </p>
              <h3>Pool supply</h3>
              {b.pools?.[current.id]?.proposed.map((o) => (
                <div className="line" key={o.point}>
                  {names[o.point]} · {o.volunteer}
                  <strong>{o.qty} suggested</strong>
                </div>
              ))}
              <p>
                {b.pools?.[current.id]?.remaining ?? current.G} would remain
                open. Preview reserves nothing.
              </p>
              {d.runs
                .filter((r) => r.legs[current.id])
                .map((r) => (
                  <p key={r.id}>
                    {r.owner} · {r.point} · {r.legs[current.id]} {r.state}
                  </p>
                ))}
            </div>
          )}
        </>
      )}
      {page === "fleet" && (
        <>
          <div className="fleetStats">
            {["Available", "Assigned", "Off duty", "Unfilled"].map((k) => (
              <button
                aria-pressed={filter === k}
                key={k}
                onClick={() => change(filter === k ? "All" : k)}
              >
                <strong>{fleet.filter((v) => status(v) === k).length}</strong>
                {k}
              </button>
            ))}
          </div>
          {filterBar(["All", "Available", "Assigned", "Off duty", "Unfilled"])}
          <div className="cards">
            {drivers.map((v) => (
              <div className="box" key={v.id}>
                <div className="boxTitle">
                  <span className="tile c3">
                    <Truck />
                  </span>
                  <span className="chip">{status(v)}</span>
                </div>
                <h3>
                  {v.username && v.username + " · "}
                  {v.id} · {v.vehicle}
                </h3>
                <p>
                  {names[v.point]} · {v.slots} slots
                </p>
                <small>Duty ends {fmt(v.end)} IST</small>
                <div className="capacity">
                  {Array.from({ length: v.slots }, (_, i) => (
                    <i
                      key={i}
                      className={
                        i <
                        (active.find((r) => r.owner === v.id)?.c ||
                          active.find((r) => r.owner === v.id)?.held ||
                          0)
                          ? "loaded"
                          : ""
                      }
                    />
                  ))}
                </div>
                <p>
                  {v.run
                    ? "Run " + v.run.slice(0, 9)
                    : v.offers.length + " feasible offers"}
                </p>
                {launch(v.id, v.run ? "run" : "jobs", "Open volunteer view")}
              </div>
            ))}
          </div>
          {!drivers.length && <p>No matching vehicles.</p>}
        </>
      )}
      {page === "impact" && (
        <div className="dashboardPair">
          <div className="box">
            <div className="boxTitle">
              <h3>Geographic coverage</h3>
              <a
                download="coverage.csv"
                href={
                  "data:text/csv;charset=utf-8," +
                  encodeURIComponent(
                    [
                      "Zone,Requested,Received,Held,Assigned",
                      ...b.zones.map((z) =>
                        [
                          z.zone,
                          z.target,
                          z.received,
                          z.held,
                          z.onboardAssigned,
                        ].join(","),
                      ),
                    ].join("\n"),
                  )
                }
              >
                <Download /> CSV
              </a>
            </div>
            <p>
              Teal shows receipts. Amber shows commitments still in progress.
            </p>
            {b.zones.map((z) => (
              <div className="balance" key={z.zone}>
                <div className="boxTitle">
                  {z.zone}
                  <small>
                    {z.target
                      ? z.received + " / " + z.target + " received"
                      : "No reports"}
                  </small>
                </div>
                <div className="bars">
                  <span style={{ width: pct(z.received, z.target || 1) }} />
                  <span
                    style={{
                      width: pct(z.held + z.onboardAssigned, z.target || 1),
                    }}
                  />
                </div>
                <small>
                  {pct(z.received, z.target)} received ·{" "}
                  {pct(z.received + z.held + z.onboardAssigned, z.target)}{" "}
                  committed
                </small>
              </div>
            ))}
          </div>
          <div className="box">
            <h3>Verified outcomes</h3>
            <div
              className="donut"
              style={{
                background:
                  "conic-gradient(var(--received) " +
                  pct(b.received, total || 1) +
                  ",var(--line) 0)",
              }}
            >
              <span>
                {b.received}
                <small>received</small>
              </span>
            </div>
            <p>{d.needs.filter((n) => n.Y > 0).length} shelters served</p>
            <p>{total - b.received} still needed physically</p>
            <p>
              {active.length} active runs · {b.unassigned} unassigned
            </p>
            <Link to="/history">See receipts →</Link>
          </div>
        </div>
      )}
      {page === "exceptions" && (
        <div className="box">
          <h3>Needs requiring review</h3>
          {d.needs
            .filter(
              (n) => n.stale || (!n.Y && n.G && d.time - n.opened >= 21600),
            )
            .map((n) => (
              <div className="line" key={n.id}>
                {names[n.site]} ·{" "}
                {n.stale ? "Reconfirm" : "6+ h without receipt"}
                {launch(n.site, "needs", "Review")}
              </div>
            ))}
          {d.stock
            .filter((s) => s.frozen)
            .map((s) => (
              <p key={s.point}>
                {s.point} frozen ·{" "}
                {s.counted != null &&
                  "Counted " + s.counted + " of " + s.expected + " · "}
                {s.recountVersion === s.v
                  ? "Recount submitted"
                  : "Recount required"}{" "}
                · <Link to="/inventory">Review inventory →</Link>
              </p>
            ))}
        </div>
      )}
    </>
  );
}
