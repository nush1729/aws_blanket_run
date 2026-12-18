import { lazy, Suspense, useEffect, useState } from "react";
import { createRoot } from "react-dom/client";
import {
  BrowserRouter,
  Link,
  NavLink,
  Route,
  Routes,
  useLocation,
} from "react-router-dom";
import {
  AnimatePresence,
  motion,
  MotionConfig,
  useScroll,
  useSpring,
  useReducedMotion,
} from "motion/react";
import {
  ArrowRight,
  ArrowUpRight,
  ArrowLeft,
  Moon,
  Sun,
  Menu,
  X,
  Layers,
  HouseHeart,
  Truck,
  PackageCheck,
  Route as Path,
  HandHeart,
  Warehouse,
  Users,
  RotateCcw,
  Check,
  Minus,
  Plus,
} from "lucide-react";
import "@fontsource-variable/dm-sans/wght.css";
import "@fontsource-variable/manrope/wght.css";
import "@fontsource-variable/fraunces/wght-italic.css";
import "./style.css";
import "./winter.css";
import "./brand.css";
const Contact = lazy(() => import("./Contact"));
import { Story, About } from "./Story";
const Workspace = lazy(() => import("./Workspace"));
function Brand() {
  return (
    <Link className="brand" to="/" aria-label="Ember home">
      <img src="/logo.svg" alt="" width="48" height="48" />
      <em>Ember</em>
    </Link>
  );
}
function Header() {
  const [dark, setDark] = useState(() =>
    localStorage.theme ? localStorage.theme === "dark" : false,
  );
  const [menu, setMenu] = useState(false);
  const reduced = useReducedMotion();
  useEffect(() => {
    if (!menu) return;
    const close = (event: Event) => {
      if (!(event.target as Element)?.closest?.("header")) setMenu(false);
    };
    document.addEventListener("pointerdown", close);
    document.addEventListener("focusin", close);
    return () => {
      document.removeEventListener("pointerdown", close);
      document.removeEventListener("focusin", close);
    };
  }, [menu]);
  const [signed, setSigned] = useState(false);
  useEffect(() => {
    const change = (event: Event) =>
      setSigned((event as CustomEvent<boolean>).detail);
    window.addEventListener("account", change);
    return () => window.removeEventListener("account", change);
  }, []);
  const location = useLocation();
  useEffect(() => {
    document.documentElement.dataset.theme = dark ? "dark" : "light";
    document
      .querySelector('meta[name="theme-color"]')
      ?.setAttribute("content", dark ? "#211912" : "#f5e4bf");
  }, [dark]);
  useEffect(() => {
    setMenu(false);
    if (!location.hash) window.scrollTo(0, 0);
    else {
      const t = setTimeout(
        () => document.getElementById(location.hash.slice(1))?.scrollIntoView(),
        250,
      );
      return () => clearTimeout(t);
    }
  }, [location]);
  return (
    <header
      onKeyDown={(e) => {
        if (menu && e.key === "Escape") {
          setMenu(false);
          e.currentTarget
            .querySelector<HTMLButtonElement>(".hamburger")
            ?.focus();
        }
      }}
    >
      <div className="wrap flex items-center justify-between">
        <Brand />
        <motion.nav
          id="primary"
          aria-label="Main navigation"
          initial={false}
          animate={
            menu && !reduced
              ? { opacity: [0, 1], y: [-8, 0] }
              : { opacity: 1, y: 0 }
          }
          className={menu ? "open" : ""}
        >
          <NavLink
            end
            to="/"
            className={() =>
              location.pathname === "/" && !location.hash ? "active" : ""
            }
          >
            Home
          </NavLink>
          <Link
            className={
              location.pathname === "/" && location.hash === "#how"
                ? "active"
                : ""
            }
            to="/#how"
          >
            How it works
          </Link>
          <NavLink to="/dashboards">Dashboards</NavLink>
          <NavLink to="/about">About</NavLink>
          <NavLink to="/contact">Contact us</NavLink>
          {!signed && (
            <Link className="mobileJoin" to="/sign-up">
              Create account
            </Link>
          )}
        </motion.nav>
        <div className="flex items-center gap-3">
          <button
            aria-label={dark ? "Use light theme" : "Use dark theme"}
            className="icon"
            onClick={() => {
              localStorage.theme = dark ? "light" : "dark";
              setDark(!dark);
            }}
          >
            {dark ? <Sun /> : <Moon />}
          </button>
          {signed ? (
            <Link className="btn small" to="/dashboards">
              My shift <ArrowRight />
            </Link>
          ) : (
            <>
              <Link className="signupLink" to="/sign-up">
                Sign up
              </Link>
              <Link className="btn small" to="/sign-in">
                Sign in <ArrowUpRight />
              </Link>
            </>
          )}
          <button
            aria-label="Navigation"
            aria-controls="primary"
            aria-expanded={menu}
            className="hamburger icon"
            onClick={(e) => {
              if (!menu && e.detail === 0)
                requestAnimationFrame(() =>
                  document
                    .querySelector<HTMLAnchorElement>("#primary.open a")
                    ?.focus(),
                );
              setMenu(!menu);
            }}
          >
            {menu ? <X /> : <Menu />}
          </button>
        </div>
      </div>
    </header>
  );
}
function Scene() {
  const reduced = useReducedMotion();
  return (
    <div
      className="scene"
      onPointerMove={(e) => {
        if (reduced || e.pointerType !== "mouse") return;
        const box = e.currentTarget.getBoundingClientRect();
        e.currentTarget.style.setProperty(
          "--x",
          ((e.clientX - box.x) / box.width - 0.5) * 8 + "deg",
        );
        e.currentTarget.style.setProperty(
          "--y",
          ((e.clientY - box.y) / box.height - 0.5) * -7 + "deg",
        );
      }}
      onPointerLeave={(e) => e.currentTarget.removeAttribute("style")}
    >
      <div className="tilt">
        <img
          width="1402"
          height="1122"
          loading="lazy"
          src="/warmth.jpg"
          alt="A stack of knitted blankets and a delivery van on the road to a shelter"
        />
        <svg viewBox="0 0 1402 1122" aria-hidden="true">
          <path
            id="journey"
            d="M102 737 C-30 998 440 1084 828 1002 M1264 875 Q1345 814 1267 730 T1168 516"
            fill="none"
            stroke="transparent"
          />
          <circle r="10" fill="#c55320" stroke="white" strokeWidth="4">
            <animateMotion dur="6s" repeatCount="indefinite">
              <mpath href="#journey" />
            </animateMotion>
          </circle>
        </svg>
      </div>
    </div>
  );
}
function Home() {
  const { scrollYProgress } = useScroll();
  const progress = useSpring(scrollYProgress, { stiffness: 145, damping: 27 });
  const reduced = useReducedMotion();
  return (
    <>
      {!reduced && (
        <motion.div className="reading" style={{ scaleX: progress }} />
      )}
      <Story />
      <div className="wrap">
        <div className="stats panel">
          {(
            [
              [Layers, 82, "Blankets available"],
              [Warehouse, 5, "Collection points"],
              [HouseHeart, 5, "Shelters"],
              [Users, 6, "Volunteers"],
            ] as const
          ).map(([Icon, value, label], i) => (
            <div key={label}>
              <span className={"tile c" + i}>
                <Icon />
              </span>
              <div>
                <strong>{value}</strong>
                <small>{label}</small>
              </div>
            </div>
          ))}
        </div>
        <div className="caption">
          <i /> Demo shift · Synthetic data
        </div>
        <motion.div
          className="join"
          initial={reduced ? false : { y: 26, opacity: 0 }}
          whileInView={{ y: 0, opacity: 1 }}
          viewport={{ once: true, amount: 0.14 }}
          transition={{ duration: 0.5 }}
        >
          <div>
            <div className="kicker">Start a shift</div>
            <h2>
              Bring your <em>team.</em>
            </h2>
            <p>
              Start as a volunteer, join a team or coordinate a shift. Practice
              a night of deliveries using synthetic stock and requests.
            </p>
            <div className="actions">
              <Link className="btn" to="/sign-up">
                Create account <ArrowRight />
              </Link>
              <Link to="/about">Our story →</Link>
            </div>
          </div>
          <Scene />
        </motion.div>
        <section id="how">
          <div className="kicker">How it works</div>
          <h2>
            From pickup to <em>delivery.</em>
          </h2>
          <div className="grid3">
            {(
              [
                [
                  PackageCheck,
                  "Count the blankets",
                  "Collection points record sorted stock. Shelters share their current needs.",
                ],
                [
                  Path,
                  "Claim a route",
                  "Volunteers choose a trip that fits their vehicle and time. Staff confirm the pickup.",
                ],
                [
                  HandHeart,
                  "Confirm each handoff",
                  "If a request changes, volunteers can review a new stop. Shelters confirm what arrives.",
                ],
              ] as const
            ).map(([Icon, title, body], i) => (
              <motion.article
                initial={{ opacity: 0, y: 14 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                whileHover={reduced ? {} : { y: -7 }}
                transition={{ duration: 0.32, delay: reduced ? 0 : i * 0.06 }}
                className="panel"
                key={title}
              >
                <span className={"tile c" + i}>
                  <Icon />
                </span>
                <b>0{i + 1}</b>
                <h3>{title}</h3>
                <p>{body}</p>
              </motion.article>
            ))}
          </div>
          <Link className="btn" to="/demo">
            Route demo <ArrowRight />
          </Link>
        </section>
      </div>
      <footer>
        <div className="wrap flex justify-between items-center flex-wrap gap-4">
          <Brand />
          <Link to="/about#credits">Photo credits</Link>
          <Link to="/contact">Contact us</Link>
          <small>Winter relief simulation · Synthetic data only</small>
        </div>
      </footer>
    </>
  );
}
function Bundle({ delivered }: { delivered: boolean }) {
  const [turn, rotate] = useState(false);
  return (
    <button
      type="button"
      className="bundle"
      onClick={() => rotate(!turn)}
      aria-label="Rotate blanket stack"
      aria-pressed={turn}
    >
      <span
        className="pile"
        style={{
          transform: "rotateX(-23deg) rotateY(" + (turn ? 145 : -35) + "deg)",
        }}
      >
        {["#ff855c", "#ffe4b0", "#733820"].map((color, i) => (
          <span
            key={color}
            style={{
              color,
              transform:
                "translateY(" + (1 - i) * (delivered ? 29 : 20) + "px)",
            }}
          >
            {[
              "translateZ(36px)",
              "rotateY(180deg) translateZ(36px)",
              "rotateY(90deg) translateZ(58px)",
              "rotateY(-90deg) translateZ(58px)",
              "rotateX(90deg) translateZ(10px)",
            ].map((t) => (
              <span key={t} style={{ transform: t }} />
            ))}
          </span>
        ))}
      </span>
    </button>
  );
}
function Demo() {
  const [step, set] = useState(0),
    [qty, change] = useState(10);
  const extra = 30 - qty,
    accept = step === 2,
    done = step > 1;
  return (
    <section className="wrap page">
      <Link className="back" to="/dashboards">
        <ArrowLeft /> Open dashboards
      </Link>
      <div className="kicker">Interactive demo · Synthetic data</div>
      <h2>
        One van, <em>changing needs.</em>
      </h2>
      <div className="grid2">
        <article className="panel">
          <span className="tile c0">
            <Truck />
          </span>
          <h3>
            {
              [
                "Dawn Shelter updates its request",
                "Review the new route",
                "Both shelters confirmed delivery",
                "The point confirmed the return",
              ][step]
            }
          </h3>
          {step === 0 ? (
            <>
              <p>
                A van has picked up 30 blankets. Another donor just reached
                Dawn. Set the new total Dawn needs from this van.
              </p>
              <Stepper value={qty} min={5} max={29} onChange={change} />
              <button
                className="btn"
                disabled={!Number.isInteger(qty) || qty < 5 || qty > 29}
                onClick={() => set(1)}
              >
                Update request <ArrowRight />
              </button>
            </>
          ) : step === 1 ? (
            <>
              <p>
                Lake Shelter can take the remaining {extra} blankets. The extra
                stop adds 13 minutes. As the volunteer, choose what happens
                next.
              </p>
              <div className="actions">
                <button className="btn" onClick={() => set(2)}>
                  Accept extra stop
                </button>
                <button className="btn outline" onClick={() => set(3)}>
                  Return surplus
                </button>
              </div>
            </>
          ) : (
            <>
              <p>
                {accept
                  ? "Dawn and Lake received 30 blankets between them."
                  : qty +
                    " blankets reached Dawn. The other " +
                    extra +
                    " are available again at Lotus."}{" "}
                This walkthrough leaves your workspace unchanged.
              </p>
              <div className="actions">
                <button
                  className="btn outline"
                  onClick={() => {
                    set(0);
                    change(10);
                  }}
                >
                  <RotateCcw />
                  Restart
                </button>
                <Link className="btn" to="/sign-in">
                  Try a role <ArrowRight />
                </Link>
              </div>
            </>
          )}
        </article>
        <article className="panel">
          <div className="kicker">Run preview · V4</div>
          <Bundle delivered={done} />
          <h3>{done ? "Run closed" : "30 blankets on board"}</h3>
          {[
            "Lotus collection point",
            "Dawn Shelter",
            step === 3 ? "Return to Lotus" : "Lake Shelter",
          ].map((name, i) => (
            <div key={name} className="row">
              <span className={"tile c" + i}>{done || !i ? <Check /> : i}</span>
              {name}
              <motion.strong
                key={step}
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
              >
                {i === 0 ? 30 : i === 1 ? (step ? qty : 30) : step ? extra : 0}
              </motion.strong>
            </div>
          ))}
          <p role="status">
            {step === 1
              ? extra + " unassigned · Lake is proposed only"
              : done
                ? (accept ? 30 : qty) +
                  " received · " +
                  (accept ? 0 : extra) +
                  " returned"
                : "Pickup confirmed · 0 received"}
          </p>
        </article>
      </div>
    </section>
  );
}
export function Stepper({
  min = 1,
  max = 500,
  value,
  onChange,
}: {
  min?: number;
  max?: number;
  value: number;
  onChange: (n: number) => void;
}) {
  return (
    <div className="stepper">
      <button
        aria-label="Decrease quantity"
        disabled={value <= min}
        onClick={() => onChange(value - 1)}
      >
        <Minus />
      </button>
      <input
        type="number"
        aria-label="Quantity"
        min={min}
        max={max}
        value={Number.isNaN(value) ? "" : value}
        onChange={(e) => onChange(e.target.valueAsNumber)}
        onBlur={() =>
          onChange(Math.max(min, Math.min(max, Math.round(value || min))))
        }
      />
      <button
        disabled={value >= max}
        aria-label="Increase quantity"
        onClick={() => onChange(value + 1)}
      >
        <Plus />
      </button>
    </div>
  );
}
function App() {
  const loc = useLocation(),
    reduced = useReducedMotion();
  return (
    <MotionConfig reducedMotion="user" transition={{ duration: 0.2 }}>
      <a className="skip" href="#main">
        Skip to content
      </a>
      <Header />
      <AnimatePresence mode="wait">
        <motion.main
          id="main"
          tabIndex={-1}
          key={loc.pathname}
          initial={reduced ? false : { opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          exit={reduced ? {} : { opacity: 0, y: -6 }}
        >
          <Suspense fallback={<p className="page wrap">Loading shift…</p>}>
            <Routes location={loc}>
              <Route path="/" element={<Home />} />
              <Route path="/about" element={<About />} />
              <Route path="/contact" element={<Contact />} />
              <Route path="/demo" element={<Demo />} />
              <Route path="*" element={<Workspace />} />
            </Routes>
          </Suspense>
        </motion.main>
      </AnimatePresence>
    </MotionConfig>
  );
}
createRoot(document.getElementById("root")!).render(
  <BrowserRouter>
    <App />
  </BrowserRouter>,
);

if (import.meta.env.PROD && "serviceWorker" in navigator) {
  window.addEventListener("load", () => {
    navigator.serviceWorker.register("/sw.js").catch(() => {});
  });
}
