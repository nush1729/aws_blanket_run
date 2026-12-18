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
  let expired = false;
  await p.route("**/*", async (r) => {
    const u = new URL(r.request().url());
    if (u.hostname === "app.example.invalid") {
      if (u.pathname === "/public-config.json")
        return r.fulfill({ json: config });
      if (u.pathname === "/auth-adapter.js")
        return r.fulfill({
          contentType: "text/javascript",
          body: 'export async function createSession(){return {getAccessToken:async()=>"synthetic",signIn:async()=>{},signOut:async()=>location.assign("/")}}',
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
    if (expired)
      return r.fulfill({
        status: 401,
        headers: cors,
        json: { error: { code: "EXPIRED", message: "Session expired" } },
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
  expired = true;
  await p.getByLabel("Refresh").click();
  await p
    .getByRole("alert")
    .getByText("Session expired", { exact: false })
    .or(p.getByText(/Session expired/))
    .first()
    .waitFor();
  assert.deepEqual(unexpected, []);
  console.log(
    "PASS intercepted HTTPS adapter, /me, role routing, Bearer, shift, expiry and no simulator calls",
  );
} finally {
  await browser.close();
}
