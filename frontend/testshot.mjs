import { chromium } from "playwright";
let b = await chromium.launch({ channel: "chrome" });
await Promise.all(
  [1366, 360].map(async (width) => {
    const p = await b.newPage({ viewport: { width, height: 910 } });
    p.on("pageerror", console.error);
    for (let path of [
      "/dashboards",
      "/inventory",
      "/demand",
      "/fleet",
      "/impact",
      "/dispatch",
      "/",
    ]) {
      await p.goto("http://127.0.0.1:5173" + path);
      await p.waitForTimeout(1650);
      console.log(
        width,
        path,
        p.url(),
        await p.evaluate(() => document.body.scrollWidth),
      );
      await p.screenshot({
        path: "../docs/" + (path.slice(1) || "home") + width + ".png",
      });
    }
  }),
);
await b.close();
