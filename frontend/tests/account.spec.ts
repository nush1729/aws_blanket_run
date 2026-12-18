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
test("carousel, pause and source links", async ({ page: p }) => {
  await p.goto("/");
  await p.getByLabel("Pause stories").click();
  await p.getByLabel("Next story").click();
  await expect(p.getByText(/Outside AIIMS/)).toBeVisible();
  await p.keyboard.press("ArrowRight");
  await expect(p.getByText(/Street outreach/)).toBeVisible();
  await p.getByText(/Street outreach/).click();
  await expect(p.locator("#credits .row")).toHaveCount(4);
});
