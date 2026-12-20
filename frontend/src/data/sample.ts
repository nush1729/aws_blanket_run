/* Sample shift used by the landing page and the Delhi run planner. */
export const stock: Record<string, number> = {
  P1: 30,
  P2: 12,
  P3: 15,
  P4: 18,
  P5: 7,
};
export const need: Record<string, { total: number; urgency: number }> = {
  S1: { total: 30, urgency: 1 },
  S2: { total: 25, urgency: 0.6 },
  S3: { total: 15, urgency: 0.6 },
  S4: { total: 18, urgency: 0 },
  S5: { total: 10, urgency: 1 },
};
export const openRuns = 3;
export const requested = Object.values(need).reduce((a, n) => a + n.total, 0);
