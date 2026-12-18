import { chromium } from "playwright";
import { writeFileSync } from "node:fs";
const browser = await chromium.launch({ channel: "chrome" });
const entries = [];
try {
  for (const width of [360, 1280]) {
    for (let i = 0; i < 3; i++) {
      const p = await browser.newPage({
        viewport: { width, height: 900 },
        serviceWorkers: "block",
      });
      await p.addInitScript(() => {
        window.lab = { lcp: 0, cls: 0 };
        new PerformanceObserver((l) => {
          for (const e of l.getEntries()) window.lab.lcp = e.startTime;
        }).observe({ type: "largest-contentful-paint", buffered: true });
        new PerformanceObserver((l) => {
          for (const e of l.getEntries())
            if (!e.hadRecentInput) window.lab.cls += e.value;
        }).observe({ type: "layout-shift", buffered: true });
      });
      await p.goto("http://127.0.0.1:4174/");
      await p.getByText("Open dashboards").waitFor();
      await p.evaluate(() => document.fonts.ready);
      await p.waitForTimeout(800);
      const result = await p.evaluate(() => window.lab);
      const toggleMs = await p.evaluate(async () => {
        const start = performance.now();
        document.querySelector('[aria-label="Use dark theme"]').click();
        await new Promise((resolve) =>
          requestAnimationFrame(() => requestAnimationFrame(resolve)),
        );
        if (document.documentElement.dataset.theme !== "dark")
          throw Error("Theme did not change");
        return performance.now() - start;
      });
      entries.push({ width, ...result, toggleMs });
      await p.context().close();
    }
  }
  const api = [];
  for (let i = 0; i < 21; i++) {
    const start = performance.now();
    const response = await fetch("http://127.0.0.1:8000/v1/me", {
      headers: { "X-Demo-Actor": "C1" },
    });
    if (!response.ok) throw Error("Local API needed");
    await response.json();
    api.push(performance.now() - start);
  }
  writeFileSync(
    "../docs/lab-ember.json",
    JSON.stringify(
      {
        chrome: browser.version(),
        environment:
          "Headless Chrome on local macOS, unthrottled static production build, fresh contexts. LCP and two-frame theme toggle in milliseconds.",
        entries,
        api: {
          path: "/me",
          firstMs: api[0],
          warmN: 20,
          warmP95Ms: api.slice(1).sort((a, b) => a - b)[18],
        },
      },
      null,
      2,
    ) + "\n",
  );
} finally {
  await browser.close();
}
