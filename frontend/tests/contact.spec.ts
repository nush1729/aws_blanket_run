import { test, expect } from "@playwright/test";
test("mobile contact navigation, topic switch and local-only draft", async ({
  page: p,
  context,
}) => {
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  await p.setViewportSize({ width: 360, height: 820 });
  await p.goto("/");
  const menu = p.getByRole("button", { name: "Navigation" });
  await menu.focus();
  await p.keyboard.press("Enter");
  await expect(p.locator("#primary a").first()).toBeFocused();
  await p.keyboard.press("Escape");
  await expect(menu).toBeFocused();
  await expect(menu).toHaveAttribute("aria-expanded", "false");
  await menu.click();
  await p.locator("header").getByText("Contact us").click();
  await expect(p.getByRole("heading", { name: "Let’s talk." })).toBeVisible();
  const input = p.locator("textarea").first();
  await input.fill("  ");
  await expect(p.getByText("Open email app")).toBeDisabled();
  await p.getByRole("button", { name: /Partner with us/ }).click();
  await expect(input).toHaveAttribute("placeholder", /organisation/);
  await input.fill("Can we help this weekend?");
  await p.getByText("Copy draft").click();
  await expect(p.getByRole("status")).toContainText("Nothing was sent");
  const text = await p.evaluate(() => navigator.clipboard.readText());
  expect(text).toContain("hello@blanketrun.example");
  expect(text).toContain("Partner with us");
  expect(text).toContain("Can we help this weekend?");
  await p.getByRole("button", { name: /App support/ }).click();
  await expect(input).toHaveValue("Can we help this weekend?");
  await p.evaluate(() =>
    Object.defineProperty(navigator, "clipboard", { value: undefined }),
  );
  await p.getByText("Copy draft").click();
  await expect(p.getByLabel("Your draft")).toHaveValue(/App support/);
  await p.getByRole("button", { name: "Use dark theme" }).click();
  expect(
    await p.evaluate(() => document.documentElement.scrollWidth),
  ).toBeLessThanOrEqual(360);
  await p.getByRole("link", { name: "Blanket Run home" }).click();
  await expect(p).toHaveURL(/\/$/);
});
