import { chromium } from "playwright";
import assert from "node:assert/strict";
const b = await chromium.launch({ channel: "msedge" });
try {
  const p = await b.newPage();
  await p.addInitScript({ path: "resume-extension/clock.js" });
  await p.goto((process.env.URL || "http://127.0.0.1:5186/") + "#1/0");
  p.on("pageerror", (e) => console.log(e.message));
  const v = p.frameLocator("iframe").locator("video").first();
  await p.locator(".linked").waitFor();
  await v.evaluate((el) => {
    el.muted = true;
    return el.play();
  });
  await p.waitForTimeout(2500);
  await v.evaluate((el) => (el.currentTime = 147));
  await p.waitForTimeout(3100);
  const at = await v.evaluate((el) => {
    el.pause();
    return el.currentTime;
  });
  await p.waitForTimeout(1300);
  const saved = await p.evaluate(() => +localStorage["fl:mark0"]);
  console.log("paused and saved", at, saved);
  assert(Math.abs(at - saved) < 1.2 && saved >= 147);
  await p.reload();
  await p.locator(".linked").waitFor();
  await v.evaluate((el) => {
    el.muted = true;
    return el.play();
  });
  await p.waitForTimeout(3300);
  const next = await v.evaluate((el) => {
    el.pause();
    return el.currentTime;
  });
  console.log("reopened video", next);
  assert(Math.abs(saved - next) < 7);
  await v.evaluate((el) => (el.currentTime = 33));
  await p.waitForTimeout(2400);
  console.log("rewind", await p.evaluate(() => +localStorage["fl:mark0"]));
} finally {
  await b.close();
}
