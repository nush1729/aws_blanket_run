// Run against five disposable loopback workers. No deployed endpoint is contacted.
import { chromium } from "playwright";
import { spawn, execFileSync } from "node:child_process";
import { readFileSync, writeFileSync, mkdtempSync, existsSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, extname } from "node:path";
import { once } from "node:events";
import assert from "node:assert/strict";
const browser = await chromium.launch({ channel: "chrome" });
const tmp = mkdtempSync(join(tmpdir(), "br-"));
const base = "http://127.0.0.1:8099/v1",
  origin = "http://127.0.0.1:4173";
const pause = (ms) => new Promise((r) => setTimeout(r, ms));
const frames = [];
const film = process.argv.includes("--film");
let worker,
  pages = [],
  lost = false,
  receipt = false;
async function stop() {
  for (const p of pages) await p.context().close();
  pages = [];
  if (worker && worker.exitCode === null) {
    const exit = once(worker, "exit");
    worker.kill();
    await exit;
  }
}
async function reset(name) {
  await stop();
  worker = spawn(
    ".venv/bin/python",
    [
      "-m",
      "uvicorn",
      "backend.local.mock_api:app",
      "--port",
      "8099",
      "--log-level",
      "error",
    ],
    {
      cwd: "..",
      env: { ...process.env, BLANKET_CASE: name },
      stdio: "inherit",
    },
  );
  for (let i = 0; i < 100; i++) {
    await pause(90);
    assert.equal(worker.exitCode, null);
    if (await fetch(base + "/me").catch(() => null)) return;
  }
  throw Error("Worker unavailable");
}
async function read(path) {
  const headers = { "X-Demo-Actor": "C1" };
  const { data } = await (await fetch(base + "/me", { headers })).json();
  headers["X-Shift-Id"] = data.shift;
  return (await (await fetch(base + "/" + path, { headers })).json()).data;
}
async function view(actor, path, width = 1280) {
  const p = await browser.newPage({
    serviceWorkers: "block",
    viewport: { width, height: 780 },
    reducedMotion: "reduce",
  });
  pages.push(p);
  p.setDefaultTimeout(6500);
  await p.addInitScript((a) => {
    sessionStorage.actor = a;
  }, actor);
  await p.route("**/*", async (route) => {
    const url = new URL(route.request().url());
    if (url.pathname.startsWith("/v1/")) {
      const response = await route.fetch({
        url: base + url.pathname.slice(3) + url.search,
      });
      if (lost && url.pathname.endsWith("/pickup")) {
        lost = false;
        return route.abort();
      }
      if (url.pathname.includes("/commands/") && response.ok()) receipt = true;
      return route.fulfill({ response });
    }
    if (url.origin !== origin) return route.abort();
    const f = "dist" + url.pathname;
    return route.fulfill({
      path: extname(f) && existsSync(f) ? f : "dist/index.html",
    });
  });
  await p.goto(origin + "/" + path);
  await p.getByText(/Synced/).waitFor();
  return p;
}
async function shot(p, caption, duration, other) {
  if (!film) return;
  await pause(300);
  const src = async (page) =>
    "data:image/png;base64," + (await page.screenshot()).toString("base64");
  const frame = await browser.newPage({
    viewport: { width: 1280, height: 900 },
  });
  await frame.setContent(
    '<style>body{margin:0;background:#342015;color:white;font:24px system-ui}main{display:flex;height:780px}img{min-width:0;flex:1}footer{padding:14px 38px}small{display:block;color:#ffdf83;letter-spacing:2px;font-size:15px;margin-bottom:6px}</style><main><img src="' +
      (await src(p)) +
      '">' +
      (other ? '<img src="' + (await src(other)) + '">' : "") +
      "</main><footer><small>EMBER  /  LOCAL SIMULATION  /  18 DEC 2026</small>" +
      caption +
      "</footer>",
  );
  const file = join(tmp, frames.length + ".png");
  await frame.screenshot({ path: file });
  await frame.close();
  frames.push({ file, duration });
}
const confirm = (p) =>
  p.getByRole("dialog").getByRole("button", { name: "Confirm", exact: true });
async function open(p, name, q, card) {
  await (card || p).getByRole("button", { name, exact: true }).first().click();
  if (q) await p.getByLabel("Quantity", { exact: true }).fill(String(q));
}
async function done(p) {
  await confirm(p).click();
  await p.getByRole("dialog").waitFor({ state: "hidden" });
}
async function act(p, ...args) {
  await open(p, ...args);
  await done(p);
}
try {
  await reset("standard");
  const c = await view("C1", "board");
  await shot(
    c,
    "Five collection points hold 82 blankets. Shelters have requested 98.",
    7,
  );
  const stock = await view("C1", "inventory");
  await shot(
    stock,
    "Paharganj has 30. What happens when two volunteers each ask for 20?",
    8,
  );
  const planner = await view("C1", "dispatch");
  await shot(
    planner,
    "The planner checks capacity, exposure, waiting time and site hours.",
    10,
  );
  const a = await view("V1", "jobs", 640),
    b = await view("V6", "jobs", 640);
  await shot(
    a,
    "V1 and V6 each have 20 slots. The same trip takes 18 minutes including handling.",
    10,
    b,
  );
  await Promise.all([open(a, "Claim trip"), open(b, "Claim trip")]);
  await shot(a, "Separate browser sessions review the same 20 blankets.", 9, b);
  let resolve;
  const gate = new Promise((r) => (resolve = r));
  let waiting = 0;
  for (const p of [a, b])
    await p.route("**/runs/claim", async (r) => {
      if (++waiting === 2) resolve();
      await gate;
      await r.fallback();
    });
  const responses = [a, b].map((p) =>
    p.waitForResponse(
      (r) => r.url().endsWith("runs/claim") && r.request().method() === "POST",
    ),
  );
  await Promise.all([done(a), done(b)]);
  const codes = (await Promise.all(responses)).map((r) => r.status());
  assert.deepEqual([...codes].sort(), [201, 409]);
  const winner = codes[0] === 201 ? a : b,
    loser = winner === a ? b : a;
  await winner.getByText(/reserved · pickup/).waitFor();
  await loser
    .getByText(/10 blankets/)
    .first()
    .waitFor();
  await shot(
    winner,
    "Only one hold committed. The other volunteer can review a smaller offer.",
    12,
    loser,
  );
  const after = await read("events");
  assert.equal(after.items.length, 1);
  const st = (await read("stock?point=P1&sku=BLK")).items[0];
  assert.deepEqual([st.F, st.R], [10, 20]);
  await stock.getByLabel("Refresh").click();
  await stock.getByText("10 free / 30 recorded").waitFor();
  await shot(
    stock,
    "Ten remain available. Twenty are held at Paharganj. No blankets have left yet.",
    9,
  );
  console.log("RACE 201 + 409, one event, F10 R20");
  await reset("standard");
  const van = await view("V4", "jobs");
  await shot(
    van,
    "NEW SCENARIO · Fresh shift. V4 chooses a van trip with all 30 blankets.",
    6,
  );
  await act(van, "Claim trip");
  await van.waitForURL("**/run");
  const point = await view("P1", "point/handoff");
  await open(point, "Confirm pickup");
  await shot(point, "Paharganj staff count the load and confirm the pickup.", 7);
  lost = true;
  await done(point);
  assert(receipt);
  const dawn = await view("S1", "needs");
  await shot(
    dawn,
    "Daryaganj has 30 incoming. Another donor reaches the shelter.",
    8,
  );
  await open(dawn, "Update total", 10);
  await shot(
    dawn,
    "The shelter changes its total to 10. Twenty blankets need a new destination.",
    9,
  );
  await done(dawn);
  const run = await view("V4", "run");
  await run.getByText(/Adds 13 min/).waitFor();
  await shot(
    run,
    "All 30 are still on board. Yamuna Pushta can take 20 with a 13-minute detour.",
    11,
  );
  await open(run, "Accept extra stop");
  await shot(
    run,
    "The volunteer reviews and accepts the change while stopped.",
    9,
  );
  await done(run);
  for (const [site, n] of [
    ["S1", 10],
    ["S2", 20],
  ]) {
    const r = await view(site, "receipts");
    await open(r, "Confirm receipt");
    assert.equal(
      await r.getByLabel("Quantity", { exact: true }).inputValue(),
      String(n),
    );
    await shot(
      r,
      site === "S1"
        ? "Daryaganj staff confirm 10. Twenty stay on board for Yamuna Pushta."
        : "Yamuna Pushta staff confirm 20. Only these two receipts count as deliveries.",
      11,
    );
    await done(r);
  }
  const totals = await read("dashboard");
  assert.deepEqual([totals.received, totals.carried], [30, 0]);
  assert.equal((await read("needs?site=S2&sku=BLK")).items[0].G, 5);
  console.log("REPLAN D30 C0 S2 gap 5, pickup lost response recovered");
  const history = await view("C1", "history");
  await shot(
    history,
    "The audit trail links the pickup, edit, route consent and both receipts.",
    9,
  );
  const ledger = await view("C1", "inventory");
  await shot(
    ledger,
    "Paharganj balances. All 30 units are accounted for and none have reappeared.",
    9,
  );
  const impact = await view("C1", "impact");
  await shot(
    impact,
    "Yamuna Pushta still needs five. Coverage separates confirmed aid from open requests.",
    10,
  );
  if (film) {
    const list = join(tmp, "frames.txt");
    writeFileSync(
      list,
      frames
        .map((f) => "file '" + f.file + "'\nduration " + f.duration)
        .join("\n") +
        "\nfile '" +
        frames.at(-1).file +
        "'\n",
    );
    execFileSync("ffmpeg", [
      "-v",
      "error",
      "-y",
      "-f",
      "concat",
      "-safe",
      "0",
      "-i",
      list,
      "-t",
      "165",
      "-vf",
      "fps=12",
      "-pix_fmt",
      "yuv420p",
      "-preset",
      "veryfast",
      "-c:v",
      "libx264",
      "-movflags",
      "+faststart",
      "../demo/ember.mp4",
    ]);
  }
  await reset("expired");
  const exp = await view("C1", "exceptions");
  await act(exp, "Release overdue");
  assert.equal((await read("stock?point=P2&sku=BLK")).items[0].F, 12);
  console.log("NO SHOW manual release F12");
  await reset("standard");
  for (const [id, q] of [
    ["V2", 12],
    ["V3", 13],
  ]) {
    const vol = await view(id, "jobs");
    await act(
      vol,
      "Claim trip",
      q,
      vol.locator("article").filter({ hasText: "→ S2" }),
    );
    await vol.waitForURL("**/run");
  }
  assert.equal((await read("needs?site=S2&sku=BLK")).items[0].H, 25);
  for (const id of ["P2", "P3"]) {
    await act(await view(id, "point/handoff"), "Confirm pickup");
    await act(await view("S2", "receipts"), "Confirm receipt");
  }
  assert.equal((await read("needs?site=S2&sku=BLK")).items[0].Y, 25);
  console.log("POOL 12 + 13, Y25");
  await reset("area");
  const driver = await view("V1", "jobs");
  await act(driver, "Claim trip");
  await driver.waitForURL("**/run");
  const east = await view("V3", "jobs");
  await east.getByText(/Unserved zone also available/).waitFor();
  const area = await view("C1", "impact");
  await area.getByText(/36.4% committed/).waitFor();
  console.log("AREA Central 36.4% committed, East alternative shown");
} finally {
  await stop();
  await browser.close();
}
