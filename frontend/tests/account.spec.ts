import { test, expect } from "@playwright/test";
import { randomUUID } from "node:crypto";
test("account, join team, logout, login and role boundary", async ({
  browser,
  page,
}) => {
  const user = "training_" + randomUUID().slice(0, 8),
    password = randomUUID();
  async function form(
    p: typeof page,
    name: string,
    signup: boolean,
    invite?: string,
  ) {
    await p.goto(signup ? "/sign-up" : "/sign-in");
    await p.getByLabel("Username").fill(name);
    await p.getByLabel("Password", { exact: true }).fill(password);
    if (signup) await p.getByLabel("Confirm password").fill(password);
    if (signup && !invite)
      await p.getByRole("button", { name: "Coordinator", exact: true }).click();
    if (invite) await p.getByLabel(/Team invite code/).fill(invite);
    await p
      .getByRole("button", {
        name: signup ? "Create account" : "Sign in",
        exact: true,
      })
      .click();
  }
  await form(page, user, true);
  await page.getByText("Invite team", { exact: true }).click();
  await page.getByLabel("Assignment").selectOption("V1");
  await page.getByText("Generate code").click();
  const code = await page
    .getByLabel("Invite code", { exact: true })
    .inputValue();
  await page.getByText("Close", { exact: true }).click();
  const v = await browser.newPage({ viewport: { width: 360, height: 810 } });
  await form(v, user + "v", true, code);
  await v.getByText("Claim trip").first().click();
  await v.getByRole("dialog").getByRole("button", { name: "Confirm" }).click();
  await v.waitForURL("**/run");
  await page.getByLabel("Refresh").click();
  await expect(page.getByRole("link", { name: "Reserved 20" })).toBeVisible();
  await v.goto("/board");
  await expect(
    v.getByRole("heading", { name: "Offers", exact: true }),
  ).toBeVisible();
  await v.context().close();
  await page.getByText("Sign out", { exact: true }).click();
  await page.waitForURL("**/sign-in");
  await page.goto("/board");
  await expect(page.getByRole("alert")).toBeVisible();
  await form(page, user, false);
  await expect(page.getByRole("link", { name: "Reserved 20" })).toBeVisible();
});
test("home hero offers donate and volunteer actions", async ({ page: p }) => {
  await p.goto("/");
  await expect(
    p.getByRole("heading", { name: /Keep the\s*warmth going/ }),
  ).toBeVisible();
  await expect(
    p.getByRole("link", { name: "Donate blankets" }).first(),
  ).toHaveAttribute("href", "/donate");
  await expect(
    p.getByRole("link", { name: "Volunteer" }).first(),
  ).toHaveAttribute("href", "/sign-up");
  await expect(
    p.getByRole("img", { name: /Folded winter blankets/ }),
  ).toBeVisible();
});

test("solo volunteer can release a hold, join a staffed shift and change pickup", async ({
  page: p,
  browser,
}) => {
  test.setTimeout(65000);
  const uid = randomUUID().slice(0, 8),
    pass = randomUUID();
  async function register(page: typeof p, kind: string, code = "") {
    await page.goto("/sign-up");
    if (kind !== "Volunteer")
      await page.getByRole("button", { name: kind, exact: true }).click();
    await page.getByLabel("Username").fill(kind.split(" ")[0] + uid);
    await page.getByLabel("Password", { exact: true }).fill(pass);
    await page.getByLabel("Confirm password").fill(pass);
    if (code) await page.getByLabel(/Team invite code/).fill(code);
    await page.getByRole("button", { name: "Create account" }).click();
  }
  const confirm = async (page: typeof p) =>
    page
      .getByRole("dialog")
      .getByRole("button", { name: "Confirm", exact: true })
      .click();
  const c = await browser.newPage();
  await register(c, "Coordinator");
  await c.waitForURL("**/board");
  await c.goto("/inventory");
  await c.getByText("Register collection point").click();
  await c.getByLabel("Counter name").fill("West gate");
  await c.getByText("Register counter", { exact: true }).click();
  await confirm(c);
  await expect(c.getByText(/P6 · West gate/).first()).toBeVisible();
  async function invite(id: string) {
    await c.goto("/board");
    await c.getByText("Invite team", { exact: true }).click();
    await c.getByLabel("Assignment").selectOption(id);
    await c.getByText("Generate code").click();
    return c.getByLabel("Invite code", { exact: true }).inputValue();
  }
  const code = await invite("V2");
  await p.setViewportSize({ width: 360, height: 820 });
  await register(p, "Volunteer");
  await p.getByText("Claim trip").first().click();
  await confirm(p);
  await p
    .getByText(/Cancel hold/)
    .first()
    .click();
  await confirm(p);
  await expect(p.getByRole("status")).toContainText("Confirmed");
  await p.goto("/me");
  await p.getByLabel("Volunteer invite code").fill(code);
  await p.getByRole("button", { name: "Join team" }).click();
  await p.waitForURL("**/jobs");
  await p.goto("/me");
  await p.getByLabel("Pickup point").selectOption("P6");
  await p.getByText("Change pickup point", { exact: true }).click();
  await confirm(p);
  await expect(p.getByText(/P6 · Duty ends/)).toBeVisible();
  const point = await browser.newPage();
  await register(point, "Team invite", await invite("P6"));
  await point.getByText("Add stock", { exact: true }).click();
  await confirm(point);
  await point.getByText("Report shortage", { exact: true }).click();
  await confirm(point);
  await expect(point.getByText(/Counted 0 of 1/)).toBeVisible();
  await c.goto("/exceptions");
  await expect(c.getByText(/P6 frozen · Counted 0 of 1/)).toBeVisible();
  await c.goto("/fleet");
  await expect(c.getByText("volunteer" + uid, { exact: false })).toBeVisible();
  await point.context().close();
  await c.context().close();
});

test("mobile mapped sites, offline tiles, matching and reconciliation", async ({
  page: p,
}) => {
  test.setTimeout(65000);
  await p.setViewportSize({ width: 390, height: 840 });
  await p.route("https://tile.openstreetmap.org/**", (r) => r.abort());
  const prefix = randomUUID().slice(0, 8),
    password = randomUUID();
  async function auth(action: string, data: Record<string, string>) {
    const response = await p.request.post(
      "http://127.0.0.1:8071/v1/auth/" + action,
      { headers: { origin: "http://127.0.0.1:4173" }, data },
    );
    expect(response.ok()).toBeTruthy();
    return (await response.json()).data;
  }
  const codes: Record<string, string> = {};
  const enter = async (id: string, path: string) => {
    if (!codes[id]) {
      await auth("signup", {
        username: prefix + id,
        password,
        kind: "coordinator",
      });
      codes[id] = "registered";
    } else if (codes[id] === "registered")
      await auth("login", { username: prefix + id, password });
    else {
      await auth("signup", {
        username: prefix + id,
        password,
        invite: codes[id],
        kind: "team",
      });
      codes[id] = "registered";
    }
    await p.goto("/" + path);
    await p.getByText(/Synced/).waitFor();
  };
  const confirm = async () => {
    await p
      .getByRole("dialog")
      .getByRole("button", { name: "Confirm", exact: true })
      .click();
    await expect(p.locator(".notice").first()).toContainText("Confirmed");
  };
  await enter("C1", "inventory");
  for (const [kind, n, lat] of [
    ["collection point", "North counter", "28.61"],
    ["shelter", "Night shelter", "28.62"],
  ]) {
    if (kind === "shelter") await p.goto("/demand");
    await p.getByText("Add " + kind + " on map").click();
    await p.getByLabel("Site name").fill(n);
    await p.getByLabel("Area or district").fill("Delhi");
    await p.locator(".geo").click({ position: { x: 121, y: 122 } });
    await expect(p.getByLabel("Latitude")).not.toHaveValue("");
    await p.getByLabel("Latitude").fill(lat);
    await p.getByLabel("Longitude").fill("77.21");
    await expect(p.getByText(/Some map tiles/)).toBeVisible();
    await p.getByText("Save " + kind).click();
    await confirm();
    await expect(p.locator(".registry").getByText(new RegExp(n))).toBeVisible();
  }
  for (const alias of ["S6", "P6", "V3"])
    codes[alias] = (await auth("invite", { alias })).invite;
  await enter("S6", "needs");
  await p.getByText("Request items").click();
  await confirm();
  await enter("P6", "point");
  await p.getByText("Add stock").click();
  await confirm();
  await p.getByText("Report shortage").click();
  await confirm();
  await p.getByText("Submit recount").click();
  await p.getByLabel("Increase quantity").click();
  await confirm();
  await enter("C1", "inventory");
  await p.getByText("Approve reconciliation").click();
  await confirm();
  await enter("V3", "me");
  await p.getByLabel("Pickup point").selectOption("P6");
  await p.getByText("Change pickup point").click();
  await confirm();
  await p.goto("/jobs");
  await p.getByText(/km direct/).click();
  await expect(p.locator(".siteTag")).toHaveCount(2);
  await expect(p.getByText(/Check directions/)).toHaveAttribute(
    "href",
    /28.61.*28.62/,
  );
  await enter("C1", "board");
  await expect(p.locator(".siteTag")).toHaveCount(2);
  expect(
    await p.evaluate(() => document.documentElement.scrollWidth),
  ).toBeLessThanOrEqual(390);
});
