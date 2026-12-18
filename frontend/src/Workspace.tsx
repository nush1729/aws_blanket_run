import { useEffect, useState, useRef } from "react";
import {
  Link,
  NavLink,
  useLocation,
  useNavigate,
  Navigate,
} from "react-router-dom";
import {
  Truck,
  Warehouse,
  HouseHeart,
  LayoutDashboard,
  ArrowRight,
  RefreshCw,
} from "lucide-react";
import { Stepper } from "./main";
import {
  ApiClient,
  hosted,
  Rejection,
  type Member,
  type Role,
} from "./services/client";
import { Dashboards, DashboardNav, type Dashboard, Timer } from "./Dashboards";
import { lazy } from "react";
const SiteRegistry = lazy(() => import("./Geo"));
const GeoMap = lazy(() => import("./Geo").then((m) => ({ default: m.GeoMap })));
const Accounts =
  import.meta.env.MODE === "aws" || import.meta.env.VITE_API_MODE === "aws"
    ? null
    : lazy(() => import("./services/Accounts"));
const LocalPicker =
  import.meta.env.MODE === "aws" || import.meta.env.VITE_API_MODE === "aws"
    ? null
    : lazy(() => import("./services/local"));
const roles = {
  COORD: {
    title: "Coordinator",
    tabs: [
      "board",
      "dispatch",
      "inventory",
      "demand",
      "fleet",
      "impact",
      "exceptions",
      "history",
    ],
  },
  POINT: { title: "Collection point", tabs: ["point", "point/handoff"] },
  SHELTER: { title: "Shelter", tabs: ["needs", "receipts"] },
  VOL: { title: "Volunteer", tabs: ["jobs", "run", "me"] },
};
const baseNames: Record<string, string> = {
  P1: "Lotus",
  P2: "Pine",
  P3: "Cedar",
  P4: "Neem",
  P5: "Ash",
  S1: "Dawn",
  S2: "Lake",
  S3: "Hill",
  S4: "Reed",
  S5: "Kite",
};
const titles: Record<string, string> = {
  board: "Shift overview",
  dispatch: "Dispatch",
  inventory: "Inventory",
  demand: "Shelter needs",
  fleet: "Fleet",
  impact: "Impact",
  exceptions: "Exceptions",
  history: "Activity",
  point: "Inventory",
  "point/handoff": "Handoffs",
  needs: "Requests",
  receipts: "Receipts",
  jobs: "Offers",
  run: "My run",
  me: "My shift",
};
const items: Record<string, string> = {
  BLK: "Blankets",
  CAP: "Caps",
  "SOCK-M": "Socks M",
  "SOCK-L": "Socks L",
  "AD-M": "Adult jackets M",
  "AD-L": "Adult jackets L",
  "CH-8Y": "Child jackets 8Y",
};
type Change = {
  id: string;
  entity: string;
  v: number;
  before: Record<string, unknown>;
  after: Record<string, unknown>;
};
type Body = Record<string, string | number | boolean>;
type Run = {
  reason?: string;
  visited?: string[];
  id: string;
  state: string;
  owner: string;
  point: string;
  sku: string;
  legs: Record<string, number>;
  v: number;
  c: number;
  held: number;
  u: number;
  anchor: string;
  returnDue: number;
  expiry: number;
  received: number;
  returned: number;
};
export type Offer = {
  distanceKm?: number;
  finishAt: number;
  plannedSlots: number;
  zone: string;
  point: string;
  need: string;
  max: number;
  sv: number;
  nv: number;
  vv: number;
  minutes: number;
  approvedSlots: number;
  reasons: string[];
  U: number;
};
type Stock = {
  recount?: number;
  recountVersion?: number;
  counted?: number;
  expected?: number;
  I: number;
  J: number;
  L: number;
  F: number;
  R: number;
  D: number;
  C: number;
  Q: number;
  point: string;
  v: number;
  frozen: boolean;
};
type Need = {
  E: number;
  V: number;
  opened: number;
  confirmedAt: number;
  previousTotal: number | null;
  totalEditCount: number;
  zone: string;
  id: string;
  site: string;
  T: number;
  G: number;
  Y: number;
  H: number;
  B: number;
  v: number;
  U: number;
  stale: boolean;
};
export type Data = {
  otherSku?: string;
  points: import("./Geo").Site[];
  dashboard?: Dashboard;
  reasons?: Record<string, number>;
  profile?: Dashboard["fleet"][number];
  time: number;
  runs: Run[];
  stock: Stock[];
  needs: Need[];
  offers: Offer[];
  route?: {
    target: string;
    qty: number;
    rv: number;
    nv: number;
    routeRev: number;
    extraMin: number;
  };
  events: {
    changes?: Change[];
    id?: string;
    at: number;
    actor: string;
    type: string;
    path: string;
    body: Body;
    run: string;
  }[];
  zones: {
    zone: string;
    target: number;
    held: number;
    received: number;
    onboardAssigned: number;
  }[];
};
type Intent = {
  shift: string;
  label: string;
  path: string;
  body: Body;
  key: string;
  field?: string;
  min: number;
  max: number;
};
function time(t: number) {
  return new Date(t * 1000).toLocaleTimeString("en-IN", {
    timeZone: "Asia/Kolkata",
  });
}
export default function Workspace() {
  const page = useLocation().pathname.slice(1);
  const [state, set] = useState<{ me: Member; client: ApiClient }>();
  const [error, fail] = useState("");
  const [login, start] = useState<() => Promise<void>>();
  useEffect(() => {
    let live = true;
    async function init() {
      const t =
        import.meta.env.MODE === "aws" ||
        import.meta.env.VITE_API_MODE === "aws"
          ? await (await import("./services/cloud")).connect()
          : await (await import("./services/local")).connect();
      if (!live) return;
      if (page === "sign-up" && typeof t.session.signUp !== "function") {
        fail("Registration is unavailable. Please try again later.");
        return;
      }
      start(
        () => () =>
          (page === "sign-up" ? t.session.signUp!() : t.session.signIn()).catch(
            () => fail("Sign-in failed. Please retry."),
          ),
      );
      if (!(await t.session.getAccessToken())) {
        fail(
          page === "sign-up"
            ? "Create an account to volunteer."
            : "Sign in to access this shift.",
        );
        return;
      }
      const client = new ApiClient(t);
      const { data: me } = await client.request<Member>("me", "");
      if (
        !Object.hasOwn(roles, me.role) ||
        !me.scope ||
        !me.shift ||
        (hosted && !me.subject)
      )
        throw Error();
      if (live) {
        window.dispatchEvent(new CustomEvent("account", { detail: !t.demo }));
        set({ me, client });
      }
    }
    if (LocalPicker && ["sign-in", "sign-up", "demo-roles"].includes(page)) {
      window.dispatchEvent(new CustomEvent("account", { detail: false }));
      return;
    }
    init().catch((e) =>
      fail(
        e instanceof Rejection
          ? e.message
          : "Unable to connect. Check the service and public settings.",
      ),
    );
    return () => {
      live = false;
    };
  }, []);
  if (
    page === "demo-roles" &&
    LocalPicker &&
    ["localhost", "127.0.0.1"].includes(location.hostname)
  )
    return <LocalPicker />;
  if (Accounts && (page === "sign-up" || page === "sign-in"))
    return <Accounts mode={page} />;
  if (!state)
    return (
      <section className="page wrap">
        <h2>{error ? "Shift access" : "Connecting…"}</h2>
        <p role={error ? "alert" : "status"}>
          {navigator.onLine ? error : "Offline. Reconnect and retry."}
        </p>
        {error && (
          <div className="actions">
            {login && (
              <button className="btn" onClick={login}>
                {page === "sign-up" ? "Create account" : "Sign in"}
              </button>
            )}
            <button className="btn outline" onClick={() => location.reload()}>
              Retry
            </button>
          </div>
        )}
      </section>
    );
  const { me, client } = state;
  const role = roles[me.role];
  if (!role.tabs.includes(page))
    return <Navigate replace to={"/" + role.tabs[0]} />;
  return (
    <Shift
      deny={(message) => {
        window.dispatchEvent(new CustomEvent("account", { detail: false }));
        set(undefined);
        fail(message);
      }}
      actor={me.scope}
      member={me}
      client={client}
      page={page}
      role={role}
    />
  );
}
function Shift({
  deny,
  actor,
  member,
  client,
  page,
  role,
}: {
  deny: (message: string) => void;
  actor: string;
  member: Member;
  client: ApiClient;
  page: string;
  role: (typeof roles)[Role];
}) {
  const [sku, setSku] = useState(sessionStorage.sku || "BLK"),
    [data, set] = useState<Data>(),
    [error, fail] = useState(""),
    [msg, say] = useState(""),
    [busy, wait] = useState(false),
    [intent, ask] = useState<Intent>(),
    [qty, count] = useState(1);
  const names = {
    ...baseNames,
    ...Object.fromEntries(
      (data?.dashboard?.sites || data?.points || []).map((s) => [s.id, s.name]),
    ),
  };
  const [siteName, setSiteName] = useState(""),
    [registryRev, resetRegistry] = useState(0),
    [hub, setHub] = useState("P1"),
    [startPoint, setStartPoint] = useState("");
  const shift = useRef(""),
    reading = useRef(false),
    dialog = useRef<HTMLDialogElement>(null),
    go = useNavigate();
  const coord = member.role === "COORD",
    vol = member.role === "VOL",
    point = member.role === "POINT",
    shelter = member.role === "SHELTER";
  const pendingKey = [
    "pending",
    client.transport.base,
    member.shift,
    member.subject || member.role + "-" + actor,
  ].join(":");
  const api = <T,>(path: string, cmd?: Intent) =>
    client.request<T>(path, member.shift, cmd);
  const [pending, hold] = useState<Intent | undefined>(() =>
    JSON.parse(sessionStorage.getItem(pendingKey) || "null"),
  );
  function remember(value?: Intent) {
    if (value) sessionStorage.setItem(pendingKey, JSON.stringify(value));
    else sessionStorage.removeItem(pendingKey);
    hold(value);
  }
  async function resolved(cmd: Intent) {
    try {
      const receipt = await api<{ committed: boolean }>("commands/" + cmd.key);
      return receipt.data.committed;
    } catch {
      return false;
    }
  }
  async function refresh() {
    if (document.hidden) return;
    if (!navigator.onLine) {
      fail("Offline. Counts are stale. Reconnect to continue.");
      return;
    }
    if (reading.current) return;
    reading.current = true;
    try {
      const me = await api<Member & { profile: Data["profile"] }>("me");
      if (
        me.data.shift !== member.shift ||
        me.data.scope !== actor ||
        me.data.role !== member.role ||
        me.data.subject !== member.subject
      ) {
        location.reload();
        return;
      }
      shift.current = me.data.shift;
      const list = async <T,>(path: string) =>
        (await api<{ items: T[] }>(path + "?sku=" + sku)).data.items;
      const [runs, stock, needs, assignments, events, dashboard, points] =
        await Promise.all([
          list<Run>("runs"),
          coord || point ? list<Stock>("stock") : [],
          coord || (!vol && !point) ? list<Need>("needs") : [],
          vol
            ? (
                await api<{
                  offers: Offer[];
                  reasons?: Record<string, number>;
                }>("volunteers/assignments?sku=" + sku)
              ).data
            : { offers: [], reasons: {} },
          coord ? list<Data["events"][number]>("events") : [],
          coord
            ? (await api<Dashboard>("dashboard?sku=" + sku)).data
            : undefined,
          point || vol || shelter
            ? (
                await Promise.all(
                  (vol
                    ? ["collection-points", "shelters"]
                    : [point ? "collection-points" : "shelters"]
                  ).map(
                    async (path) =>
                      (await api<{ items: Data["points"] }>(path)).data.items,
                  ),
                )
              ).flat()
            : [],
        ]);
      const r = runs.find(
        (r) => r.state === "IN_TRANSIT" && r.u && !r.returnDue,
      );
      const route =
        vol && r
          ? (
              await api<{ offers: Data["route"][] }>(
                "runs/" + r.id + "/replan?from=" + r.anchor,
              )
            ).data.offers[0]
          : undefined;
      set({
        otherSku:
          vol &&
          me.data.profile?.run &&
          !runs.some((run) => run.id === me.data.profile?.run)
            ? (await api<Run>("runs/" + me.data.profile.run)).data.sku
            : undefined,
        time: me.time,
        points,
        runs,
        stock,
        needs,
        offers: assignments.offers,
        reasons: assignments.reasons,
        events,
        zones: dashboard?.zones || [],
        dashboard,
        route,
        profile: me.data.profile,
      });
      fail(navigator.onLine ? "" : "Offline. Displayed counts are stale.");
    } catch (e) {
      if (e instanceof Rejection && [401, 403].includes(e.status)) {
        deny(e.message);
        return;
      }
      fail(
        !navigator.onLine
          ? "Offline. Displayed counts are stale."
          : e instanceof Rejection
            ? e.message
            : "Shift unavailable. Reconnect before using displayed counts.",
      );
    } finally {
      reading.current = false;
    }
  }
  useEffect(() => {
    refresh();
    if (pending)
      resolved(pending).then((ok) => {
        if (ok) {
          remember();
          say("Previous request confirmed");
          refresh();
        }
      });
    window.addEventListener("online", refresh);
    window.addEventListener("offline", refresh);
    const id = setInterval(refresh, page === "run" ? 3000 : 10000);
    window.addEventListener("focus", refresh);
    document.addEventListener("visibilitychange", refresh);
    return () => {
      clearInterval(id);
      window.removeEventListener("online", refresh);
      window.removeEventListener("offline", refresh);
      window.removeEventListener("focus", refresh);
      document.removeEventListener("visibilitychange", refresh);
    };
  }, []);
  function action(
    label: string,
    path: string,
    body: Body,
    field?: string,
    min = 1,
    max = 500,
    secondary = false,
  ) {
    return (
      <button
        disabled={busy || !!error || !!pending}
        className={"btn " + (secondary ? "outline" : "")}
        onClick={() => {
          count(field ? Number(body[field]) : 1);
          ask({
            shift: member.shift,
            label,
            path,
            body,
            field,
            min,
            max,
            key: crypto.randomUUID(),
          });
          dialog.current?.showModal();
        }}
      >
        {label}
      </button>
    );
  }
  async function submit() {
    if (!intent || busy) return;
    if (!navigator.onLine) {
      fail("Offline. Reconnect to submit.");
      dialog.current?.close();
      return;
    }
    wait(true);
    const cmd = { ...intent, body: { ...intent.body } };
    if (cmd.field) cmd.body[cmd.field] = qty;
    if (
      cmd.field === "total" &&
      cmd.path.startsWith("needs/") &&
      cmd.body.total === data?.needs[0]?.T
    )
      cmd.body.reason = "RECONFIRM";
    if (intent.path === "needs" && intent.body.V === "") delete cmd.body.V;
    if (cmd.field === "actual" && !qty) cmd.body.reason = "REFUSED";
    remember(cmd);
    try {
      try {
        await api(cmd.path, cmd);
      } catch (e) {
        if (e instanceof Rejection) throw e;
        say("Checking server…");
        if (!(await resolved(cmd))) {
          say(
            "Response unknown. Check the original command before continuing.",
          );
          dialog.current?.close();
          return;
        }
      }
      remember();
      say(cmd.label + " · Confirmed");
      dialog.current?.close();
      if (["mapped-points", "shelters"].includes(cmd.path))
        resetRegistry((v) => v + 1);
      if (cmd.path === "collection-points") setSiteName("");
      if (cmd.path === "runs/claim") go("/run");
    } catch (e) {
      if (
        !pending ||
        !(e instanceof Rejection) ||
        ![401, 403].includes(e.status)
      )
        remember();
      if (e instanceof Rejection && e.status === 401) {
        deny(e.message);
        return;
      }
      say(
        (e as Error).message +
          ". Review the updated quantities." +
          (cmd.path.startsWith("needs/")
            ? " Your proposed total was " + cmd.body.total + "."
            : ""),
      );
      dialog.current?.close();
    } finally {
      wait(false);
      while (reading.current) await new Promise((r) => setTimeout(r, 100));
      await refresh();
    }
  }
  const active =
    data?.runs.filter((r) =>
      ["CLAIMED", "IN_TRANSIT", "RETURNING", "INCIDENT"].includes(r.state),
    ) || [];
  const shown =
    page === "exceptions"
      ? active.filter(
          (r) =>
            r.state === "INCIDENT" ||
            r.u ||
            (r.state === "CLAIMED" && r.expiry <= data!.time),
        )
      : page === "me"
        ? data?.runs
        : active;
  return (
    <div className={coord ? "shift operations" : "wrap shift"}>
      {coord ? (
        <DashboardNav
          page={page}
          alerts={
            active.filter(
              (r) =>
                r.u ||
                r.state === "INCIDENT" ||
                (r.state === "CLAIMED" && r.expiry <= data!.time),
            ).length + (data?.stock.filter((s) => s.frozen).length || 0)
          }
          demo={!!client.transport.demo}
          logout={() =>
            client.transport.session
              .signOut()
              .catch(() => fail("Sign-out failed"))
          }
        />
      ) : (
        <aside>
          <div className="kicker">{role.title}</div>
          <h3>
            {actor} {names[actor]}
          </h3>
          <div className="rail">
            {role.tabs.map((tab) => (
              <NavLink end key={tab} to={"/" + tab}>
                {titles[tab]}
              </NavLink>
            ))}
            {hosted || !client.transport.demo ? (
              <button
                onClick={() => {
                  sessionStorage.removeItem("sku");
                  client.transport.session
                    .signOut()
                    .catch(() => fail("Sign-out failed"));
                }}
              >
                Sign out
              </button>
            ) : (
              <Link to="/demo-roles">Switch role</Link>
            )}
          </div>
        </aside>
      )}
      <section>
        <div className="actions justify-between">
          <small>
            {client.transport.demo ? "Demo" : "Training"} · Synthetic ·{" "}
            {shift.current} ·{" "}
            {data && !error
              ? "Synced " + time(data.time) + " IST"
              : "Connecting"}
          </small>
          <div className="actions">
            <select
              aria-label="Item"
              value={sku}
              onChange={(e) => {
                sessionStorage.sku = e.target.value;
                setSku(e.target.value);
                location.reload();
              }}
            >
              {Object.entries(items).map(([k, v]) => (
                <option key={k} value={k}>
                  {v}
                </option>
              ))}
            </select>
            <button className="icon" aria-label="Refresh" onClick={refresh}>
              <RefreshCw />
            </button>
          </div>
        </div>
        <h2>{titles[page]}</h2>
        {Accounts && coord && !client.transport.demo && page === "board" && (
          <div className="privateTeam">
            <strong>Private training shift</strong>
            <Accounts
              mode="invite"
              points={data?.dashboard?.sites
                .filter((s) => /^[PS]([6-9]|[1-9][0-9]{1,2})$/.test(s.id))
                .map((s) => s.id)}
            />
          </div>
        )}
        {!data && !error && (
          <p className="loading" role="status">
            Loading shift…
          </p>
        )}
        {coord && data?.dashboard && ["inventory", "demand"].includes(page) && (
          <SiteRegistry
            key={registryRev}
            action={action}
            shelter={page === "demand"}
            demo={!!client.transport.demo}
            sites={data.dashboard.sites}
          />
        )}
        {coord && data?.dashboard && (
          <Dashboards
            page={page}
            demo={!!client.transport.demo}
            data={data}
            board={data.dashboard}
            sku={items[sku]}
            names={names}
          />
        )}
        {data?.otherSku && (
          <p className="notice">
            Your current run is for {items[data.otherSku]}.{" "}
            <button
              onClick={() => {
                sessionStorage.sku = data.otherSku;
                location.assign("/run");
              }}
            >
              Open current run →
            </button>
          </p>
        )}
        {vol && member.solo && (
          <div className="notice">
            Solo practice · You can reserve and cancel a pickup.{" "}
            <Link to="/me">Join a team</Link> for staff-confirmed handoffs.
          </div>
        )}
        {Accounts && member.solo && page === "me" && <Accounts mode="join" />}
        {vol && page === "me" && data?.profile && (
          <article className="panel">
            <h3>
              {data.profile.vehicle} · {data.profile.slots} slots
            </h3>
            <p>
              {data.profile.point} · Duty ends {time(data.profile.end)} IST
            </p>
            {!data.profile.run && (
              <div className="actions">
                <label>
                  Pickup point
                  <select
                    value={startPoint || data.profile.point}
                    onChange={(e) => setStartPoint(e.target.value)}
                  >
                    {data.points
                      .filter((p) => p.id.startsWith("P"))
                      .map((p) => (
                        <option key={p.id} value={p.id}>
                          {p.id} · {p.name}
                        </option>
                      ))}
                  </select>
                </label>
                {startPoint &&
                  startPoint !== data.profile.point &&
                  action("Change pickup point", "volunteers/me", {
                    point: startPoint,
                    vv: data.profile.v,
                    available: data.profile.available,
                  })}
              </div>
            )}
            {!data.profile.run &&
              action(
                data.profile.available ? "Go off duty" : "Go on duty",
                "volunteers/me",
                { vv: data.profile.v, available: !data.profile.available },
              )}
          </article>
        )}
        {error && (
          <p role="alert">
            {error} <Link to="/sign-in">Sign in</Link>{" "}
            <button onClick={refresh}>Retry</button>
          </p>
        )}
        {pending && !busy && (
          <p role="alert">
            Checking server · {pending.label}{" "}
            <button
              className="btn"
              onClick={() => {
                ask({
                  ...pending,
                  field: undefined,
                  label: "Retry original request",
                });
                dialog.current?.showModal();
              }}
            >
              Retry same request
            </button>
          </p>
        )}
        {msg && (
          <p className="notice" role="status">
            {msg}
          </p>
        )}
        {data && (
          <>
            {["inventory", "point"].includes(page) && (
              <>
                {coord && (
                  <details className="panel">
                    <summary>Register collection point</summary>
                    <p>
                      Open a new counter at an existing training hub. It shares
                      the hub’s hours and routes, with its own stock and staff.
                      Invite its operator from Overview.
                    </p>
                    <div className="actions">
                      <label>
                        Counter name
                        <input
                          maxLength={40}
                          placeholder="e.g. West gate"
                          value={siteName}
                          onChange={(e) => setSiteName(e.target.value)}
                        />
                      </label>
                      <label>
                        At hub
                        <select
                          value={hub}
                          onChange={(e) => setHub(e.target.value)}
                        >
                          {["P1", "P2", "P3", "P4", "P5"].map((id) => (
                            <option key={id} value={id}>
                              {names[id]}
                            </option>
                          ))}
                        </select>
                      </label>
                      {siteName.trim().length >= 2 &&
                        action("Register counter", "collection-points", {
                          name: siteName.trim(),
                          point: hub,
                        })}
                    </div>
                  </details>
                )}
                <div className="grid2">
                  {data.stock.map((s) => (
                    <article className="panel" key={s.point}>
                      <div className="kicker">
                        {s.point} · {names[s.point]}
                      </div>
                      {s.counted != null && (
                        <p>
                          Counted {s.counted} of {s.expected} · Recount required
                        </p>
                      )}
                      {(s.J > 0 || s.L > 0) && (
                        <p>
                          Reconciled this shift · {s.J} added · {s.L} removed
                        </p>
                      )}
                      <h3>{s.frozen ? "Frozen" : s.F + " available"}</h3>
                      <p>
                        {s.R} held · {s.C} on board · {s.D} received · {s.Q}{" "}
                        quarantined
                      </p>
                      <div className="actions">
                        {s.frozen && (
                          <div>
                            <p>
                              Count usable units on site, including holds.
                              Exclude damaged and in-transit units.
                            </p>
                            {s.recount != null && (
                              <p>
                                Recount · {s.recount} of {s.F + s.R} recorded{" "}
                                {s.recountVersion !== s.v
                                  ? "· Stock changed. Count again."
                                  : s.recount < s.R
                                    ? "· Release conflicting holds in Dispatch, then recount."
                                    : "· Awaiting coordinator approval."}
                              </p>
                            )}
                            {point &&
                              action(
                                "Submit recount",
                                "stock/recount",
                                {
                                  point: s.point,
                                  sku,
                                  sv: s.v,
                                  counted: s.counted ?? s.F + s.R,
                                },
                                "counted",
                                0,
                                1000000,
                              )}
                            {coord &&
                              (s.recountVersion === s.v &&
                              s.recount != null &&
                              s.recount >= s.R ? (
                                action(
                                  "Approve reconciliation",
                                  "stock/reconcile",
                                  {
                                    point: s.point,
                                    sku,
                                    sv: s.v,
                                    counted: s.recount,
                                    reason: "VERIFIED_RECOUNT",
                                  },
                                )
                              ) : (
                                <small>
                                  Waiting for a valid point recount.
                                </small>
                              ))}
                          </div>
                        )}
                        {!s.frozen &&
                          point &&
                          action(
                            "Add stock",
                            "stock",
                            { point: actor, sku, sv: s.v, qty: 1 },
                            "qty",
                          )}
                        {point &&
                          !s.frozen &&
                          s.F + s.R > 0 &&
                          action(
                            "Report shortage",
                            "stock/freeze",
                            {
                              point: s.point,
                              sku,
                              sv: s.v,
                              reason: "COUNT_MISMATCH",
                              counted: s.F + s.R - 1,
                            },
                            "counted",
                            0,
                            s.F + s.R - 1,
                          )}
                        {!s.frozen &&
                          action(
                            "Freeze for recount",
                            "stock/freeze",
                            {
                              point: s.point,
                              sku,
                              sv: s.v,
                              reason: "COUNT_MISMATCH",
                            },
                            undefined,
                            1,
                            1,
                            true,
                          )}
                      </div>
                    </article>
                  ))}
                </div>
                {coord && (
                  <article className="panel">
                    <div className="kicker">Zone coverage</div>
                    {data.zones.map((z) => (
                      <p className="row" key={z.zone}>
                        {z.zone} ·{" "}
                        {!z.target ? (
                          "No reported need"
                        ) : (
                          <>
                            {z.received}/{z.target} received ·{" "}
                            {
                              +(
                                ((z.received + z.held + z.onboardAssigned) *
                                  100) /
                                z.target
                              ).toFixed(1)
                            }
                            % committed
                          </>
                        )}
                      </p>
                    ))}
                  </article>
                )}
              </>
            )}
            {["needs"].includes(page) && (
              <>
                <h3>Shelter demand</h3>
                {!data.needs.length &&
                  !coord &&
                  action(
                    "Request items",
                    "needs",
                    { site: actor, sku, total: 1, E: 0, V: "" },
                    "total",
                  )}
                {data.needs.map((n) => (
                  <article className="panel" key={n.id}>
                    <div className="kicker">
                      {n.site} · {names[n.site]} ·{" "}
                      {n.stale ? "Needs review" : "Urgency " + n.U.toFixed(1)}
                    </div>
                    <h3>
                      {n.G} open of {n.T}
                    </h3>
                    <p>
                      {n.Y} received · {n.H} held · {n.B} incoming
                    </p>
                    <p>
                      Confirmed {time(n.confirmedAt)} IST · {n.totalEditCount}{" "}
                      changes · Previous {n.previousTotal ?? "—"}
                    </p>
                    <progress
                      aria-label="Received"
                      max={n.T || 1}
                      value={n.Y}
                    />
                    {!coord && (
                      <div>
                        {action(
                          "Update total",
                          "needs/" + n.id,
                          { total: n.T, nv: n.v, reason: "UPDATED_COUNT" },
                          "total",
                          n.Y,
                        )}
                      </div>
                    )}
                  </article>
                ))}
              </>
            )}
            {page === "jobs" && (
              <>
                {!data.offers.length && (
                  <p>
                    No available trips for this item. Check stock and duty, or
                    choose a different pickup point in My shift. Mapped
                    locations pair only with other mapped locations.{" "}
                    {Object.keys(data.reasons || {})
                      .map((k) => k.toLowerCase().replaceAll("_", " "))
                      .join(" · ")}{" "}
                    <Link to="/run">Check my run →</Link>
                  </p>
                )}
                {data.offers.map((o, i) => (
                  <article className="panel" key={o.need}>
                    <div className="kicker">
                      Offer {i + 1} · {o.zone ?? ""} Band {Math.floor(o.U / 10)}
                    </div>
                    <h3>
                      {o.max} {items[sku].toLowerCase()} · {o.point} →{" "}
                      {o.need.split("~")[0]}
                    </h3>
                    <p>
                      {o.minutes} min incl. handling · {o.plannedSlots}/
                      {o.approvedSlots} slots ·{" "}
                      {Math.round((100 * o.plannedSlots) / o.approvedSlots)}%
                      planned load · Finish {time(o.finishAt)} IST
                    </p>
                    {o.distanceKm != null && (
                      <details>
                        <summary>
                          {o.distanceKm} km direct · Estimated time · View map
                        </summary>
                        <GeoMap
                          sites={data.points.filter((s) =>
                            [o.point, o.need.split("~")[0]].includes(s.id),
                          )}
                          route={[o.point, o.need.split("~")[0]]}
                        />
                      </details>
                    )}
                    <progress
                      max={o.approvedSlots}
                      value={o.plannedSlots}
                      aria-label="Planned load"
                    />
                    <p>{o.reasons.join(" · ")}</p>
                    {action(
                      "Claim trip",
                      "runs/claim",
                      {
                        point: o.point,
                        need: o.need,
                        qty: o.max,
                        sv: o.sv,
                        nv: o.nv,
                        vv: o.vv,
                      },
                      "qty",
                      1,
                      o.max,
                    )}
                  </article>
                ))}
              </>
            )}
            {page === "history" && (
              <article className="panel">
                {!data.events.length && <p>No activity yet.</p>}
                {data.events.map((ev, i) => (
                  <details key={ev.id ?? i} className="audit">
                    <summary>
                      {time(ev.at)} IST · {ev.actor} · {ev.type}{" "}
                      {ev.run?.slice(0, 9)} ·{" "}
                      {ev.body.actual ??
                        ev.body.qty ??
                        ev.body.total ??
                        ev.body.counted ??
                        ev.body.name ??
                        ev.body.point ??
                        ev.body.reason}
                    </summary>
                    <small>
                      {ev.path} · Event {ev.id?.slice(0, 8)}
                    </small>
                    {ev.changes?.map((c) => (
                      <div className="line" key={c.entity + c.id}>
                        <strong>
                          {c.entity} · {c.id.slice(0, 9)} · v{c.v}
                        </strong>
                        <span>
                          {Object.keys(c.after)
                            .filter(
                              (k) =>
                                JSON.stringify(c.before[k]) !==
                                JSON.stringify(c.after[k]),
                            )
                            .map(
                              (k) =>
                                k +
                                " " +
                                JSON.stringify(c.before[k] ?? "—") +
                                " → " +
                                JSON.stringify(c.after[k]),
                            )
                            .join(" · ")}
                        </span>
                      </div>
                    ))}
                  </details>
                ))}
              </article>
            )}
            {[
              "dispatch",
              "run",
              "me",
              "point/handoff",
              "receipts",
              "exceptions",
            ].includes(page) && (
              <>
                <h3>{page === "me" ? "Trip history" : "Runs"}</h3>
                {!shown?.length && (
                  <p>No matching runs for {items[sku].toLowerCase()}.</p>
                )}
                {shown?.map((r) => {
                  const k =
                      (r.visited || Object.keys(r.legs)).find(
                        (key) => key in r.legs,
                      ) || "",
                    base = "runs/" + r.id + "/",
                    rv = r.v,
                    route = data.route,
                    held = r.state === "CLAIMED",
                    moving = r.state === "IN_TRANSIT";
                  return (
                    <article className="panel" key={r.id}>
                      {(vol || coord) &&
                        ["CLAIMED", "IN_TRANSIT", "RETURNING"].includes(
                          r.state,
                        ) &&
                        (data.dashboard?.sites || data.points).some(
                          (s) => s.id === r.point && s.lat != null,
                        ) && (
                          <GeoMap
                            sites={(
                              data.dashboard?.sites || data.points
                            ).filter(
                              (s) =>
                                s.id === r.point ||
                                s.id === r.anchor ||
                                s.id + "~" + sku in r.legs,
                            )}
                            route={
                              r.state === "RETURNING"
                                ? [r.anchor, r.point]
                                : [
                                    r.visited?.some(
                                      (k) =>
                                        k.split("~")[0] === r.anchor &&
                                        !(k in r.legs),
                                    )
                                      ? r.anchor
                                      : r.point,
                                    ...(r.visited || Object.keys(r.legs))
                                      .filter((k) => k in r.legs)
                                      .map((k) => k.split("~")[0]),
                                  ]
                            }
                          />
                        )}
                      {r.reason && (
                        <p>
                          Reason · {r.reason.replaceAll("_", " ").toLowerCase()}
                        </p>
                      )}
                      {vol && held && (
                        <p>
                          Can’t collect? Cancel the hold to release the items
                          back to the point.
                        </p>
                      )}
                      {vol && moving && (
                        <p>
                          Can’t deliver? Arrange a return if you can drive back.
                          For a breakdown, report an incident and contact your
                          coordinator.
                        </p>
                      )}
                      <div className="kicker">
                        {r.id.slice(0, 9)} · {r.owner} ·{" "}
                        {r.state.replace("_", " ")}
                      </div>
                      <h3>
                        {r.point}{" "}
                        {Object.entries(r.legs).map(
                          ([k, q]) => " → " + k.split("~")[0] + " (" + q + ")",
                        )}
                      </h3>
                      <p>
                        {shelter
                          ? k
                            ? (held
                                ? "Await pickup"
                                : "Expected at this stop") +
                              " · " +
                              r.legs[k]
                            : "Await previous stop or route update"
                          : held
                            ? r.held +
                              " reserved · pickup by " +
                              time(r.expiry) +
                              " IST"
                            : r.c +
                              " on board · " +
                              r.u +
                              " unassigned · " +
                              r.received +
                              " received · " +
                              r.returned +
                              " returned"}
                      </p>
                      {held && <Timer expiry={r.expiry} now={data.time} />}
                      {vol && moving && route && r.u > 0 && (
                        <>
                          <p>
                            Review while stopped. {route.target.split("~")[0]}{" "}
                            can take {route.qty}. Adds {route.extraMin} min.
                          </p>
                          <div className="actions">
                            {action(
                              "Accept extra stop",
                              base + "accept-route",
                              {
                                rv,
                                routeRev: route.routeRev,
                                nv: route.nv,
                                target: route.target,
                                qty: route.qty,
                                from: r.anchor,
                              },
                            )}
                            {action("Decline detour", base + "decline-route", {
                              rv,
                              routeRev: route.routeRev,
                              target: route.target,
                              reason: "SHIFT_END",
                            })}
                          </div>
                        </>
                      )}
                      {vol && (
                        <p>
                          {held
                            ? "Go to pickup and await point confirmation."
                            : moving && k
                              ? "Await shelter receipt."
                              : r.state === "RETURNING"
                                ? "Return to origin for check-in."
                                : r.state === "INCIDENT"
                                  ? "Contact the coordinator."
                                  : ""}
                        </p>
                      )}
                      <div className="actions">
                        {held &&
                          point &&
                          action(
                            "Confirm pickup",
                            base + "pickup",
                            { rv, actual: r.held },
                            "actual",
                            1,
                            r.held,
                          )}
                        {held &&
                          (vol || coord) &&
                          action(
                            vol ? "Can’t pick up · Cancel hold" : "Cancel hold",
                            base + "cancel",
                            {
                              rv,
                              reason: "UNAVAILABLE",
                            },
                          )}
                        {held &&
                          coord &&
                          r.expiry <= data.time &&
                          action("Release overdue", base + "expire", { rv })}
                        {moving &&
                          k === actor + "~" + sku &&
                          action(
                            "Confirm receipt",
                            base + "deliver",
                            { rv, need: k, actual: r.legs[k] },
                            "actual",
                            0,
                            r.legs[k],
                          )}
                        {moving &&
                          vol &&
                          action(
                            "Arrange return of all remaining items",
                            base + "return-plan",
                            { rv, reason: "RECEIVER_CLOSED" },
                            undefined,
                            1,
                            1,
                            true,
                          )}
                        {point &&
                          r.state === "RETURNING" &&
                          action(
                            "Check in good items",
                            base + "return",
                            { rv, qty: r.u, condition: "GOOD" },
                            "qty",
                            1,
                            r.u,
                          )}
                        {point &&
                          r.state === "RETURNING" &&
                          action(
                            "Quarantine damaged items",
                            base + "return",
                            { rv, qty: r.u, condition: "DAMAGED" },
                            "qty",
                            1,
                            r.u,
                            true,
                          )}
                        {(moving || held || r.state === "RETURNING") &&
                          (!shelter || actor + "~" + sku in r.legs) &&
                          action(
                            "Report incident",
                            base + "incident",
                            { rv, reason: "COUNT_MISMATCH" },
                            undefined,
                            1,
                            1,
                            true,
                          )}
                      </div>
                    </article>
                  );
                })}
              </>
            )}
          </>
        )}
      </section>
      <dialog
        aria-label="Review action"
        ref={dialog}
        onCancel={(e) => {
          if (busy) e.preventDefault();
        }}
      >
        {intent && (
          <>
            <div className="kicker">Review · {items[sku]}</div>
            <h3>{intent.label}</h3>
            {intent.path.endsWith("/accept-route") && (
              <p>
                {intent.body.qty} units ·{" "}
                {String(intent.body.target).split("~")[0]} · Revision{" "}
                {intent.body.routeRev}
              </p>
            )}
            {intent.path.endsWith("/return-plan") && (
              <p>
                This releases all open stops. Return the full remaining load to
                the original point.
              </p>
            )}
            {intent.path === "stock/freeze" && (
              <p>
                Block new claims and pickups until the point can reconcile its
                stock. Point staff submit a recount, then a coordinator approves
                it.
              </p>
            )}
            {intent.path.endsWith("/cancel") && (
              <p>
                Release this reservation and reopen the request. Go off duty in
                My shift if you need to stop volunteering.
              </p>
            )}
            {["mapped-points", "shelters"].includes(intent.path) && (
              <p>
                {intent.body.name} · {intent.body.zone} · {intent.body.lat},{" "}
                {intent.body.lng}. Confirm this public site. Staff must enter{" "}
                {intent.path === "shelters" ? "demand" : "stock"} before
                routing.
              </p>
            )}
            {intent.path === "stock/reconcile" &&
              data?.stock
                .filter((s) => s.point === intent.body.point)
                .map((s) => (
                  <p key={s.point}>
                    {s.point} · Recorded {s.F + s.R}, verified{" "}
                    {intent.body.counted}. Adjustment{" "}
                    {Number(intent.body.counted) - s.F - s.R}. Keep {s.R}{" "}
                    reserved and reopen {Number(intent.body.counted) - s.R}{" "}
                    free.
                  </p>
                ))}
            {intent.path === "collection-points" && (
              <p>
                {intent.body.name} · {names[String(intent.body.point)]} · Starts
                with zero stock.
              </p>
            )}
            {intent.path === "volunteers/me" && intent.body.point && (
              <p>New starting point · {names[String(intent.body.point)]}</p>
            )}
            {!pending &&
              ["/incident", "/return-plan", "/cancel"].some((s) =>
                intent.path.endsWith(s),
              ) && (
                <label>
                  Reason
                  <select
                    value={String(intent.body.reason)}
                    onChange={(e) =>
                      ask({
                        ...intent,
                        body: { ...intent.body, reason: e.target.value },
                      })
                    }
                  >
                    {Object.entries({
                      UNAVAILABLE: "Unavailable",
                      RECEIVER_CLOSED: "Receiver closed",
                      BREAKDOWN: "Vehicle breakdown",
                      COUNT_MISMATCH: "Count mismatch",
                      SHIFT_END: "Shift ending",
                    }).map(([key, title]) => (
                      <option value={key} key={key}>
                        {title}
                      </option>
                    ))}
                  </select>
                </label>
              )}
            {intent.path.endsWith("/incident") && (
              <p>
                Hold the current balances for investigation. This simulator
                cannot undo an incident.
              </p>
            )}
            {intent.path === "needs" && (
              <div className="intake">
                <label>
                  Exposure
                  <select
                    value={Number(intent.body.E)}
                    onChange={(e) =>
                      ask({
                        ...intent,
                        body: { ...intent.body, E: Number(e.target.value) },
                      })
                    }
                  >
                    <option value={0}>Indoors</option>
                    <option value={0.6}>Partly open</option>
                    <option value={1}>Outdoors</option>
                  </select>
                </label>
                <label>
                  Priority share
                  <select
                    value={String(intent.body.V)}
                    onChange={(e) =>
                      ask({
                        ...intent,
                        body: {
                          ...intent.body,
                          V:
                            e.target.value === "" ? "" : Number(e.target.value),
                        },
                      })
                    }
                  >
                    <option value="">Unknown · estimate 50%</option>
                    {Array.from({ length: 11 }, (_, i) => (
                      <option key={i} value={i / 10}>
                        {i * 10}%
                      </option>
                    ))}
                  </select>
                </label>
              </div>
            )}
            {intent.field && (
              <>
                <p>
                  {intent.field === "counted"
                    ? "Usable stock on site, including reservations. Exclude damaged items."
                    : intent.field === "total"
                      ? "Total required this shift, including received"
                      : intent.field === "actual"
                        ? "Actual count. Report an incident for missing items."
                        : "Quantity"}
                </p>
                <Stepper
                  value={qty}
                  min={intent.min}
                  max={intent.max}
                  onChange={count}
                />
              </>
            )}
            {intent.path.startsWith("needs/") &&
              data?.needs.map((n) => (
                <p key={n.id}>
                  {n.T > 0 && qty >= n.T * 10 && (
                    <strong role="status">
                      This request is at least ten times the previous total.
                      Check the quantity before confirming.
                      <br />
                    </strong>
                  )}
                  Total {n.T} → {qty} · {Math.max(0, n.Y + n.H + n.B - qty)} to
                  release or detach · {Math.max(0, qty - n.Y - n.H - n.B)} open
                </p>
              ))}
            {intent.path === "stock" && (
              <p>
                Verified, dry items only. Available {data?.stock[0]?.F} →{" "}
                {(data?.stock[0]?.F || 0) + qty}
              </p>
            )}
            {intent.path === "runs/claim" && (
              <p>
                {intent.body.point} → {String(intent.body.need).split("~")[0]} ·
                Hold {qty} for 30 minutes
              </p>
            )}
            <div className="actions">
              <button
                className="btn outline"
                disabled={busy}
                onClick={() => dialog.current?.close()}
              >
                Back
              </button>
              <button
                className="btn"
                disabled={
                  busy ||
                  (!!intent.field &&
                    (!Number.isInteger(qty) ||
                      qty < intent.min ||
                      qty > intent.max))
                }
                onClick={submit}
              >
                {busy ? "Checking server…" : "Confirm"}
              </button>
            </div>
          </>
        )}
      </dialog>
    </div>
  );
}
