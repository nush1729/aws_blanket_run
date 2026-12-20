import { test, expect } from "@playwright/test";
for (const width of [360, 390, 768, 1280])
  test("responsive " + width, async ({ page: p }) => {
    await p.setViewportSize({ width, height: 820 });
    await p.goto("/");
    await p.getByText("See how a run works").last().waitFor();
    await p.getByLabel("Use dark theme").click();
    await p.reload();
    await p.getByLabel("Use light theme").waitFor();
    await p.getByText("See how a run works").last().click();
    await p.getByText("Update request").click();
    await p.getByText("Accept extra stop").click();
    await expect(p.getByRole("status")).toContainText("30 received");
    expect(
      await p.evaluate(() => document.body.scrollWidth),
    ).toBeLessThanOrEqual(width);
  });
test("fresh shift replan", async ({ page: p }) => {
  await p.setViewportSize({ width: 390, height: 844 });
  async function enter(role: string, id: string, tab?: string) {
    await p.goto("/demo-roles");
    const select = p.getByLabel(role, { exact: true });
    await select.selectOption(id);
    await select.locator("..").getByRole("button").click();
    if (tab) await p.getByRole("link", { name: tab, exact: true }).click();
  }
  async function act(name: string, q?: string) {
    await p
      .getByRole("button", { name, exact: true })
      .first()
      .click({ timeout: 5000 });
    if (q) await p.getByLabel("Quantity", { exact: true }).fill(q);
    await p.getByRole("dialog").getByText("Confirm", { exact: true }).click();
    await p.getByRole("dialog").waitFor({ state: "hidden" });
  }
  await enter("Volunteer", "V4");
  await act("Claim trip");
  await p.waitForURL("**/run");
  await enter("Collection point", "P1", "Handoffs");
  await act("Confirm pickup");
  await enter("Shelter", "S1");
  await act("Update total", "10");
  await enter("Volunteer", "V4", "My run");
  await expect(p.getByText(/Adds 13 min/)).toBeVisible();
  await act("Accept extra stop");
  for (const id of ["S1", "S2"]) {
    await enter("Shelter", id, "Receipts");
    await act("Confirm receipt");
  }
  await enter("Coordinator", "C1");
  await expect(p.getByRole("link", { name: "Received 30" })).toBeVisible();
});
