// Intercept all requests in memory. This checks the UI boundary without a cloud account.
import { chromium } from "playwright";
import { readFileSync } from "node:fs";
import { extname } from "node:path";
import assert from "node:assert/strict";
const config = JSON.parse(readFileSync("../shared/public-config.example.json"));
const examples = JSON.parse(readFileSync("../shared/examples.json"));
const browser = await chromium.launch({ channel: "chrome" });
try {
  const p = await browser.newPage({ serviceWorkers: "block" });
  const paths = [],
    unexpected = [];
  p.setDefaultTimeout(5000);
  let denied = 0,
    signedIn = true,
    registration = true;
  const origin = new URL(config.callbackUrl).origin;
  const calls = [];
  await p.exposeFunction("recordAction", (action) => calls.push(action));
  await p.route("**/*", async (r) => {
    const u = new URL(r.request().url());
    if (u.hostname === "app.example.invalid") {
      if (u.pathname === "/public-config.json")
        return r.fulfill({ json: config });
      if (u.pathname === "/auth-adapter.js")
        return r.fulfill({
          contentType: "text/javascript",
          body: `export async function createSession(){return {
          getAccessToken:async()=>${signedIn ? '"synthetic"' : "null"},
          signIn:()=>recordAction("login"),
          ${registration ? 'signUp:()=>recordAction("signup"),' : ""}
          signOut:async()=>{await recordAction("logout");location.assign("/")}
          }}`,
        });
      return r.fulfill({
        path: "dist-aws" + (extname(u.pathname) ? u.pathname : "/index.html"),
      });
    }
    if (u.hostname !== "api.example.invalid") {
      unexpected.push(u.hostname);
      return r.abort();
    }
    const headers = r.request().headers();
    const cors = {
      "Access-Control-Allow-Origin": "https://app.example.invalid",
      "Access-Control-Allow-Headers":
        "authorization,x-shift-id,content-type,idempotency-key",
    };
    if (r.request().method() === "OPTIONS")
      return r.fulfill({ status: 204, headers: cors });
    const path = u.pathname.slice(3);
    paths.push(path);
    if (
      headers.authorization !== "Bearer synthetic" ||
      headers["x-demo-actor"] ||
      (path !== "/me" && headers["x-shift-id"] !== "T1")
    )
      unexpected.push("headers");
    if (denied)
      return r.fulfill({
        status: denied,
        headers: cors,
        json:
          denied === 403
            ? { message: "Forbidden" }
            : { error: { code: "EXPIRED", message: "Session expired" } },
      });
    const ex = examples.find((x) => x.path === path);
    if (!ex) {
      unexpected.push(path);
      return r.abort();
    }
    return r.fulfill({ headers: cors, json: ex.response });
  });
  await p.goto(config.callbackUrl);
  await p
    .getByText(/20 blankets/)
    .first()
    .waitFor();
  assert(paths.includes("/me") && paths.includes("/volunteers/assignments"));
  await p
    .getByText(/100% planned load/)
    .first()
    .waitFor();
  for (const code of [401, 403]) {
    denied = code;
    await p.getByLabel("Refresh").click();
    await p
      .getByRole("alert")
      .filter({ hasText: code === 401 ? /Session expired/ : /Access denied/ })
      .waitFor();
    assert.equal(await p.getByText(/20 blankets/).count(), 0);
    denied = 0;
    await p.goto(origin + "/board");
    await p.waitForURL("**/jobs");
    await p
      .getByText(/20 blankets/)
      .first()
      .waitFor();
  }
  await p.getByRole("button", { name: "Sign out" }).click();
  await p.waitForURL(origin + "/");
  const before = paths.length;
  signedIn = false;
  for (const [url, label] of [
    ["/sign-up", "Create account"],
    ["/sign-in", "Sign in"],
  ]) {
    await p.goto(origin + url);
    await p.getByRole("button", { name: label, exact: true }).click();
  }
  registration = false;
  await p.goto(origin + "/sign-up");
  await p.getByText(/Registration is unavailable/).waitFor();
  assert.equal(
    await p.getByRole("button", { name: "Create account" }).count(),
    0,
  );
  assert.deepEqual(calls, ["logout", "signup", "login"]);
  config.callbackUrl = origin + "/wrong";
  await p.goto(origin + "/jobs");
  await p.getByText(/Unable to connect/).waitFor();
  assert.equal(paths.length, before);
  assert.deepEqual(unexpected, []);
  console.log(
    "PASS intercepted HTTPS adapter, /me, role routing, Bearer, shift, 401/403 data removal, signup, login, logout, bad callback, missing signup and no simulator calls",
  );
} finally {
  await browser.close();
}
