import { test, expect } from "@playwright/test";
test("warm theme stays legible and persists on the phone layout", async ({
  page,
}) => {
  await page.setViewportSize({ width: 360, height: 840 });
  await page.goto("/");
  await expect(page).toHaveTitle("Ember · Keep the warmth going.");
  await expect(page.locator(".story h1")).toContainText("warmth going.");
  const luminance = (color: string) => {
    const [r, g, b] = color
      .match(/\d+/g)!
      .slice(0, 3)
      .map((v) => Number(v) / 255)
      .map((x) =>
        x <= 0.04045 ? x / 12.92 : Math.pow((x + 0.055) / 1.055, 2.4),
      );
    return r * 0.2126 + g * 0.7152 + b * 0.0722;
  };
  for (const theme of ["light", "dark"]) {
    if (theme === "dark") await page.getByLabel("Use dark theme").click();
    await page.reload();
    await expect(page.locator("html")).toHaveAttribute("data-theme", theme);
    for (const selector of [
      "html",
      "header nav .active",
      "header .btn",
      "header",
      ".story .btn.shimmer",
    ]) {
      const [text, bg] = await page
        .locator(selector)
        .first()
        .evaluate((node) => {
          const css = getComputedStyle(node);
          return [css.color, css.backgroundColor];
        });
      if (bg === "rgba(0, 0, 0, 0)") continue;
      const values = [luminance(text), luminance(bg)].sort((a, b) => a - b);
      expect(
        (values[1] + 0.05) / (values[0] + 0.05),
        selector,
      ).toBeGreaterThanOrEqual(4.5);
    }
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth),
    ).toBeLessThanOrEqual(360);
  }
});
