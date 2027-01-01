import { chromium } from "playwright";
import assert from "node:assert/strict";
const b = await chromium.launch({ channel: "msedge" });
const p = await b.newPage();
const u = process.env.URL || "http://127.0.0.1:5187/";
p.setDefaultTimeout(10000);
try {
  await p.goto(u);
  await p.getByRole("button", { name: "知道了", exact: true }).click();
  await p.waitForFunction(() => !!navigator.serviceWorker.controller);
  console.log(
    "cached",
    await p.evaluate(async () => {
      const c = await caches.open((await caches.keys())[0]);
      return (await c.keys()).length;
    }),
  );
  await p.context().setOffline(true);
  await p.reload();
  await p.goto(u + "#2/");
  await p.getByText("开启扩展工具").click();
  await p.locator(".model canvas").waitFor();
  await p.getByText("按弦特写", { exact: true }).click();
  await p.getByText("分解示范", { exact: true }).click();
  await p.waitForTimeout(800);
  console.log("3D offline", await p.locator(".detail").innerText());
  await p.goto(u + "#3/");
  await p.getByRole("button", { name: /全部 [0-9]+/ }).click();
  await p
    .locator(".panel .row button")
    .filter({ hasText: "Fmaj7" })
    .first()
    .click();
  await p.getByText("收藏和弦", { exact: true }).click();
  await p.reload();
  await p.getByText("已收藏 1").waitFor();
  console.log("offline persistence OK");
} finally {
  await b.close();
}
