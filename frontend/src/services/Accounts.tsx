import { useState, useRef } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, Users, Eye, EyeOff } from "lucide-react";
import { auth } from "./local";
export default function Accounts({
  mode,
  points = [],
}: {
  mode: string;
  points?: string[];
}) {
  const [busy, wait] = useState(false),
    [error, fail] = useState(""),
    [invite, set] = useState(""),
    [show, toggle] = useState(false);
  const dialog = useRef<HTMLDialogElement>(null);
  const [kind, choose] = useState("volunteer");
  if (mode === "join")
    return (
      <form
        className="panel accountForm"
        onSubmit={async (e) => {
          e.preventDefault();
          wait(true);
          fail("");
          try {
            await auth("join", {
              invite: String(new FormData(e.currentTarget).get("invite")),
            });
            sessionStorage.clear();
            location.replace("/jobs");
          } catch (err) {
            fail((err as Error).message);
            wait(false);
          }
        }}
      >
        <h3>Join a volunteer team</h3>
        <p>
          This replaces your practice shift with the team’s shift. Finish or
          cancel any open run first.
        </p>
        <label>
          Volunteer invite code
          <input required name="invite" autoComplete="off" />
        </label>
        {error && <p role="alert">{error}</p>}
        <button className="btn" disabled={busy}>
          Join team
        </button>
      </form>
    );
  const signup = mode === "sign-up";
  if (mode === "invite")
    return (
      <>
        <button
          className="btn small"
          onClick={() => dialog.current?.showModal()}
        >
          <Users /> Invite team
        </button>
        <dialog ref={dialog} aria-label="Invite a team member">
          <h3>Invite a team member</h3>
          <p>
            Choose an assignment. The code works once for 30 minutes. Send it
            privately.
          </p>
          <form
            className="accountForm"
            onSubmit={async (e) => {
              e.preventDefault();
              wait(true);
              fail("");
              set("");
              try {
                set(
                  (
                    await auth("invite", {
                      alias: String(new FormData(e.currentTarget).get("alias")),
                    })
                  ).invite,
                );
              } catch (e) {
                fail((e as Error).message);
              } finally {
                wait(false);
              }
            }}
          >
            <label>
              Assignment
              <select name="alias" onChange={() => set("")}>
                {[
                  "P1",
                  "P2",
                  "P3",
                  "P4",
                  "P5",
                  ...points,
                  "S1",
                  "S2",
                  "S3",
                  "S4",
                  "S5",
                  "V1",
                  "V2",
                  "V3",
                  "V4",
                  "V5",
                  "V6",
                ].map((a) => (
                  <option key={a} value={a}>
                    {a} ·{" "}
                    {a[0] === "P"
                      ? "Collection point"
                      : a[0] === "S"
                        ? "Shelter"
                        : "Volunteer"}
                  </option>
                ))}
              </select>
            </label>
            {invite && (
              <label>
                Invite code
                <input
                  value={invite}
                  readOnly
                  onClick={(e) => e.currentTarget.select()}
                />
              </label>
            )}
            {error && <p role="alert">{error}</p>}
            <button className="btn" disabled={busy}>
              Generate code
            </button>
            <button
              type="button"
              onClick={() => {
                dialog.current?.close();
                set("");
                fail("");
              }}
            >
              Close
            </button>
          </form>
        </dialog>
      </>
    );
  return (
    <div className="accountPage wrap">
      <img
        src="/stories/6.jpg"
        alt="Delhi winter blanket drive by Pushti Foundation"
      />
      <section>
        <div className="kicker">Blanket Run · Local training</div>
        <h2>{signup ? "Create an account" : "Welcome back"}</h2>
        <p>
          {signup
            ? "Choose how you want to help. Use a training username and a unique passphrase."
            : "Sign in to your team’s workspace. Accounts are local to this computer."}
        </p>
        <form
          className="accountForm"
          onSubmit={async (e) => {
            e.preventDefault();
            const form = new FormData(e.currentTarget);
            fail("");
            if (signup && form.get("password") !== form.get("repeat")) {
              fail("Passwords do not match.");
              return;
            }
            wait(true);
            try {
              await auth(signup ? "signup" : "login", {
                username: String(form.get("username")),
                password: String(form.get("password")),
                ...(signup
                  ? { kind, invite: String(form.get("invite") || "").trim() }
                  : {}),
              });
              sessionStorage.clear();
              location.replace("/workspace");
            } catch (e) {
              fail((e as Error).message);
              wait(false);
            }
          }}
        >
          {signup && (
            <fieldset>
              <legend>How will you take part?</legend>
              <div className="roleChoice">
                {[
                  ["volunteer", "Volunteer"],
                  ["coordinator", "Coordinator"],
                  ["team", "Team invite"],
                ].map(([value, label]) => (
                  <button
                    type="button"
                    key={value}
                    aria-pressed={kind === value}
                    onClick={() => {
                      choose(value);
                      fail("");
                    }}
                  >
                    {label}
                  </button>
                ))}
              </div>
              <p>
                {kind === "volunteer"
                  ? "Use a volunteer code to join a team, or start solo and join later from My shift. Solo practice stops at pickup until you join a staffed team."
                  : kind === "team"
                    ? "Your coordinator’s code assigns a collection point, shelter or volunteer slot."
                    : "Create a separate training workspace. Invite volunteers, collection points and shelters from Overview."}
              </p>
              {kind !== "coordinator" && (
                <label>
                  Team invite code {kind === "volunteer" ? "(optional)" : ""}
                  <input
                    key={kind}
                    required={kind === "team"}
                    name="invite"
                    autoComplete="off"
                    placeholder="Code from your coordinator"
                  />
                </label>
              )}
            </fieldset>
          )}
          <label>
            Username
            <input
              autoComplete="username"
              name="username"
              required
              minLength={3}
              maxLength={40}
              pattern="[a-zA-Z0-9][a-zA-Z0-9_.\-]{2,39}"
              placeholder="e.g. rani_27"
            />
          </label>
          <label>
            Password
            <div className="pass">
              <input
                type={show ? "text" : "password"}
                name="password"
                autoComplete={signup ? "new-password" : "current-password"}
                minLength={signup ? 12 : 1}
                maxLength={128}
                required
                placeholder="At least 12 characters"
              />
              <button
                type="button"
                aria-label={show ? "Hide password" : "Show password"}
                onClick={() => toggle(!show)}
              >
                {show ? <EyeOff /> : <Eye />}
              </button>
            </div>
          </label>
          {signup && (
            <>
              <label>
                Confirm password
                <input
                  type="password"
                  name="repeat"
                  autoComplete="new-password"
                  required
                />
              </label>
            </>
          )}
          {error && <p role="alert">{error}</p>}
          <button className="btn" disabled={busy}>
            {busy ? "Checking…" : signup ? "Create account" : "Sign in"}{" "}
            <ArrowRight />
          </button>
          <Link to={signup ? "/sign-in" : "/sign-up"}>
            {signup
              ? "Already registered? Sign in"
              : "New here? Create an account"}
          </Link>
          <Link to="/demo-roles">Explore demo roles without an account →</Link>
          <small>
            Photo by Pushti Foundation ·{" "}
            <Link to="/about#credits">Credits</Link>
          </small>
        </form>
      </section>
    </div>
  );
}
