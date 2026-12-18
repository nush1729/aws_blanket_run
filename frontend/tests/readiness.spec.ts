import { test, expect } from "@playwright/test";

test("offline navigation returns only a reconnect page and Retry recovers", async ({
  page,
  context,
}) => {
  await page.goto("/");
  await page.evaluate(async () => {
    await navigator.serviceWorker.ready;
  });
  await page.reload();
  await context.setOffline(true);
  try {
    await page.goto("/board");
    await expect(page.getByText(/You are offline/)).toBeVisible();
    await expect(page.getByText("Shift overview")).toHaveCount(0);
  } finally {
    await context.setOffline(false);
  }
  await page.getByRole("link", { name: "Retry" }).click();
  await expect(page.getByText(/You are offline/)).toHaveCount(0);
  await expect(
    page.getByRole("heading", { name: "Shift access" }),
  ).toBeVisible();
});

test("keyboard skip link and mobile shift access with reduced motion", async ({
  page,
}) => {
  await page.setViewportSize({ width: 360, height: 820 });
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");
  await page.keyboard.press("Tab");
  await expect(page.getByText("Skip to content")).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(page.locator("main")).toBeFocused();
});

for (const [before, after] of [
  [20, 200],
  [0, 20],
  [20, 199],
]) {
  test("request review " + before + " to " + after, async ({ page }) => {
    await page.addInitScript(() => {
      sessionStorage.actor = "S1";
    });
    await page.route("**/v1/needs?sku=BLK", async (route) => {
      const response = await route.fetch();
      const json = await response.json();
      const n = json.data.items[0];
      Object.assign(n, { T: before, Y: 0, H: 0, B: 0, G: before });
      await route.fulfill({ response, json });
    });
    await page.goto("/needs");
    await page.getByRole("button", { name: "Update total" }).first().click();
    await page.getByLabel("Quantity", { exact: true }).fill(String(after));
    const dialog = page.getByRole("dialog");
    await expect(dialog).toContainText("Total " + before + " → " + after);
    await expect(dialog.getByText(/at least ten times/)).toHaveCount(
      after === 200 ? 1 : 0,
    );
    await expect(dialog.getByText("Confirm", { exact: true })).toBeEnabled();
    await page.keyboard.press("Escape");
    await expect(dialog).not.toBeVisible();
  });
}
