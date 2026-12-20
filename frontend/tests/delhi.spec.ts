import { test, expect } from "@playwright/test";

test("landing next run, donate and partner redirect", async ({ page }) => {
  await page.goto("/");
  await expect(
    page.getByRole("heading", { name: /Pick a run and join it/ }),
  ).toBeVisible();
  const tip = page.getByRole("button", { name: "Got it" });
  if (await tip.isVisible()) await tip.click();
  const cards = page.getByRole("radio");
  await expect(cards).toHaveCount(3);
  await cards.nth(2).click();
  await expect(cards.nth(2)).toHaveAttribute("aria-checked", "true");
  await cards.nth(1).click();
  await expect(page.getByText("Needed ·")).toBeVisible();
  await page.getByRole("button", { name: "Join as a helper" }).click();
  await expect(
    page.getByRole("button", { name: "Leave this run" }),
  ).toBeVisible();

  const nav = page.getByRole("navigation", { name: "Main navigation" });
  for (const gone of [
    "Delhi",
    "Dashboards",
    "Partner",
    "How it works",
    "Create account",
  ])
    await expect(nav.getByRole("link", { name: gone })).toHaveCount(0);
  await expect(nav.getByRole("link", { name: "Donate" })).toBeVisible();

  await page.goto("/donate");
  await expect(page.getByText(/Ember does not take payments/)).toBeVisible();
  await page.getByRole("button", { name: /Record pledge/ }).click();
  await expect(page.getByRole("status")).toContainText("Saved on this device");
  await page.getByRole("tab", { name: /Money/ }).click();
  await expect(page.getByText(/never collects or holds money/)).toBeVisible();

  await page.goto("/partner");
  await expect(page).toHaveURL(/\/contact$/);
  await expect(page.getByText("Does it fit?")).toHaveCount(0);
});
