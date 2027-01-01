import { chromium } from "playwright";
import assert from "node:assert/strict";
const b = await chromium.launch({ channel: "msedge" });
const url = process.env.URL || "http://127.0.0.1:5187/";
try {
  for (const width of [1440, 390, 320, 844]) {
    const p = await b.newPage({
      viewport: {
        width,
        height:
          width === 320 ? 568 : width === 844 ? 390 : width === 390 ? 844 : 900,
      },
    });
    p.setDefaultTimeout(5500);
    const btn = (name) => p.getByRole("button", { name, exact: true });
    const dialog = p.getByRole("dialog", { name: "弦境使用指南" });
    await p.goto(url);
    await dialog.waitFor();
    if (process.env.PREVIEW)
      await p.screenshot({
        path: process.env.PREVIEW + "/使用说明" + width + ".png",
      });
    for (const [title, n] of [
      ["快速上手", 4],
      ["专项练习", 12],
      ["学习记录", 6],
      ["扩展工具", 7],
    ]) {
      await btn(title).click();
      assert.equal(await dialog.locator(".guideItem,.guideStep").count(), n);
      assert.ok(
        await dialog.evaluate(
          (el) =>
            el.scrollWidth <= el.clientWidth + 1 &&
            el.querySelector(".guidePage").scrollWidth <=
              el.querySelector(".guidePage").clientWidth + 1,
        ),
      );
    }
    await btn("知道了").click();
    await p.reload();
    await btn("使用说明").waitFor();
    assert.equal(await dialog.count(), 0);
    await btn("使用说明").click();
    await dialog.waitFor();
    await p.keyboard.press("Escape");
    await dialog.waitFor({ state: "detached" });
    await btn("使用说明").click();
    await btn("专项练习").click();
    await btn("打开跟拍换和弦").click();
    await p.waitForURL("**/#11/0");
    await btn("弦境首页").click();
    await btn("使用说明").click();
    await btn("先练四拍").click();
    await p.waitForURL("**/#11/8");
    console.log(
      width,
      "guide open, pages, close, reload, reopen, navigation OK",
    );
    await p.close();
  }
} finally {
  await b.close();
}
