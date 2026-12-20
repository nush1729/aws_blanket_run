import { useNavigate } from "react-router-dom";
import {
  Truck,
  Warehouse,
  HouseHeart,
  LayoutDashboard,
  ArrowRight,
} from "lucide-react";
import type { Transport } from "./client";
function localBase() {
  const base = import.meta.env.VITE_API_BASE_URL || "http://127.0.0.1:8000/v1";
  if (
    !["localhost", "127.0.0.1"].includes(location.hostname) ||
    new URL(base).hostname !== "127.0.0.1"
  )
    throw Error("Loopback only");
  return base;
}
export async function auth(action: string, body: Record<string, string> = {}) {
  const res = await fetch(localBase() + "/auth/" + action, {
    method: "POST",
    credentials: "include",
    redirect: "error",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(8000),
  });
  const json = await res.json();
  if (!res.ok) throw Error(json.error?.message || "Try again");
  return json.data;
}
export async function connect(): Promise<Transport> {
  const base = localBase();
  if (location.pathname === "/dashboards") {
    const res = await fetch(base + "/me", {
      credentials: "include",
      cache: "no-store",
      signal: AbortSignal.timeout(6000),
    });
    if (res.status === 401) sessionStorage.actor = "C1";
    else if (res.ok) sessionStorage.removeItem("actor");
    else throw Error("Access unavailable");
  }
  const actor = sessionStorage.actor;
  return {
    base,
    local: true,
    demo: !!actor,
    headers: async () =>
      actor
        ? { "X-Demo-Actor": String(actor) }
        : ({} as Record<string, string>),
    session: {
      async getAccessToken() {
        return actor || "cookie";
      },
      async signIn() {
        location.assign("/sign-in");
      },
      async signOut() {
        if (!actor) await auth("logout");
        sessionStorage.clear();
        location.replace("/sign-in");
      },
    },
  };
}
const roles = [
  {
    title: "Coordinator",
    icon: LayoutDashboard,
    ids: ["C1"],
    tabs: ["board", "exceptions", "history"],
    description: "Monitor supply, demand and runs.",
  },
  {
    title: "Collection point",
    icon: Warehouse,
    ids: ["P1", "P2", "P3", "P4", "P5"],
    tabs: ["point", "point/handoff"],
    description: "Count stock and verify handoffs.",
  },
  {
    title: "Shelter",
    icon: HouseHeart,
    ids: ["S1", "S2", "S3", "S4", "S5"],
    tabs: ["needs", "receipts"],
    description: "Update requests and confirm arrivals.",
  },
  {
    title: "Volunteer",
    icon: Truck,
    ids: ["V1", "V2", "V3", "V4", "V5", "V6"],
    tabs: ["jobs", "run", "me"],
    description: "Choose a trip and review route changes.",
  },
];
const names: Record<string, string> = {
  C1: "Shift lead",
  P1: "Paharganj",
  P2: "Kashmere Gate",
  P3: "Anand Vihar",
  P4: "Nizamuddin",
  P5: "Karol Bagh",
  S1: "Daryaganj",
  S2: "Yamuna Pushta",
  S3: "Dilshad Garden",
  S4: "Green Park",
  S5: "Janakpuri",
  V1: "20 slots",
  V2: "12 slots",
  V3: "15 slots",
  V4: "30 slots",
  V5: "3 slots",
  V6: "20 slots",
};
export default function SignIn() {
  const go = useNavigate();
  return (
    <section className="page wrap">
      <div className="kicker">Sign in</div>
      <h2>
        Choose your <em>role.</em>
      </h2>
      <div className="grid2">
        {roles.map(({ title, icon: Icon, ids, tabs, description }, i) => (
          <article className="panel" key={title}>
            <span className={"tile c" + i}>
              <Icon />
            </span>
            <h3>{title}</h3>
            <p>{description}</p>
            <form
              className="actions"
              onSubmit={(e) => {
                e.preventDefault();
                sessionStorage.removeItem("sku");
                sessionStorage.actor = new FormData(e.currentTarget).get(
                  "actor",
                );
                go("/" + tabs[0]);
              }}
            >
              <select name="actor" aria-label={title}>
                {ids.map((id) => (
                  <option key={id} value={id}>
                    {id} · {names[id]}
                  </option>
                ))}
              </select>
              <button className="btn">
                Enter <ArrowRight />
              </button>
            </form>
          </article>
        ))}
      </div>
      <p>
        Use separate tabs for different roles. For the 30-blanket scenario,
        start with volunteer V4, then switch to Paharganj P1 and Daryaganj S1.
      </p>
    </section>
  );
}
