import { test, expect } from "@playwright/test";
for (const width of [360, 390, 768, 1280])
  test("dashboards " + width, async ({ page: p }) => {
    await p.setViewportSize({ width, height: 850 });
    await p.emulateMedia({ reducedMotion: "reduce" });
    await p.goto("/");
    await p.keyboard.press("Tab");
    await expect(p.getByText("Skip to content")).toBeFocused();
    await p.getByText("Open dashboards").click();
    await expect(
      p.getByRole("heading", { name: "Route planner" }),
    ).toBeVisible();
    await p.getByLabel("Choose route").selectOption({ index: 1 });
    for (const tab of [
      "Dispatch",
      "Inventory",
      "Demand",
      "Fleet",
      "Impact",
      "Exceptions",
      "Activity",
    ]) {
      if (
        width <= 1000 &&
        ["Fleet", "Impact", "Exceptions", "Activity"].includes(tab)
      )
        await p.getByText("More", { exact: true }).click();
      await p
        .locator(".dock")
        .getByRole("link", { name: tab, exact: true })
        .click();
      await p
        .getByRole("heading", {
          level: 2,
          name: tab === "Demand" ? "Shelter needs" : tab,
          exact: true,
        })
        .waitFor();
      await p.getByText(/Synced/).waitFor();
      expect(
        await p.evaluate(() => document.body.scrollWidth),
      ).toBeLessThanOrEqual(width);
    }
    await p.context().setOffline(true);
    await expect(p.getByRole("alert")).toContainText("Offline");
    await p.context().setOffline(false);
    await expect(p.getByRole("alert")).toHaveCount(0);
  });

test("200 percent CSS zoom keeps header and shift in view", async ({
  page: p,
}) => {
  await p.setViewportSize({ width: 1280, height: 960 });
  await p.addInitScript(() =>
    document.addEventListener(
      "DOMContentLoaded",
      () => (document.documentElement.style.zoom = "2"),
    ),
  );
  await p.goto("/dashboards");
  for (const path of [
    "/board",
    "/dispatch",
    "/inventory",
    "/demand",
    "/fleet",
    "/impact",
    "/exceptions",
    "/history",
    "/",
    "/about",
    "/contact",
    "/sign-in",
    "/sign-up",
  ]) {
    if (path === "/board") await p.waitForURL("**/board");
    else await p.goto(path);
    await p.locator("h1,h2").first().waitFor();
    await p.evaluate(() => document.fonts.ready);
    expect(
      await p.evaluate(() => document.documentElement.scrollWidth),
      path,
    ).toBeLessThanOrEqual(1280);
  }
});
