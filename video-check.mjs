import { chromium } from "playwright";
const b = await chromium.launch({ channel: "msedge" });
const p = await b.newPage({ viewport: { width: 1360, height: 840 } });
p.on("pageerror", (e) => console.log(e.message.slice(0, 100)));
p.on("requestfailed", (r) =>
  console.log(r.url().split("?")[0].slice(0, 90), r.failure()),
);
p.on("response", (r) => {
  if (r.status() >= 400) console.log(r.url().split("?")[0], r.status());
});
await p.goto((process.env.URL || "http://127.0.0.1:5186/") + "#1/0");
await p.waitForTimeout(6800);
const f = p.frames()[1];
console.log(
  f.url(),
  await f
    .locator("body")
    .innerText({ timeout: 2500 })
    .catch(() => "-"),
);
await p.screenshot({ path: "/tmp/gvideo.png" });
await p.mouse.click(545, 402);
await p.waitForTimeout(4800);
console.log(
  await f
    .locator("video")
    .evaluateAll((v) =>
      v.map((n) => [
        n.currentTime,
        n.readyState,
        n.duration,
        n.paused,
        n.error?.message,
      ]),
    ),
);
await b.close();
