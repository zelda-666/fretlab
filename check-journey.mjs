import { chromium } from "playwright";
import assert from "node:assert/strict";
const url = process.env.URL || "http://127.0.0.1:5196/";
const browser = await chromium.launch({
  channel: "msedge",
  args: [
    "--use-fake-device-for-media-stream",
    "--use-fake-ui-for-media-stream",
  ],
});
const p = await browser.newPage({ viewport: { width: 1366, height: 896 } });
const errors = [];
p.on("pageerror", (e) => errors.push(e.message));
p.setDefaultTimeout(10000);
const btn = (name, page = p) =>
  page.getByRole("button", { name, exact: true }).first();
const open = async (s, page = p) => {
  await page.goto(url + "#" + s, { waitUntil: "domcontentloaded" });
  await page.waitForTimeout(170);
};
const check = async (s, page = p) =>
  page.getByText(s, { exact: false }).first().waitFor();
try {
  await open("0/");
  await p.getByRole("button", { name: "知道了", exact: true }).click();
  await p.screenshot({ path: "/tmp/new-fretlab.png" });
  assert.equal(await p.locator(".drillTile").count(), 9);
  for (const [i, path] of [
    "11/0",
    "11/1",
    "11/2",
    "11/3",
    "6/0",
    "6/1",
    "3/",
    "11/4",
    "11/5",
  ].entries()) {
    await p.locator(".drillTile").nth(i).click();
    await p.waitForURL("**/#" + path);
    await btn("弦境首页").click();
  }
  await btn("开始练习").click();
  await btn("听 A").click();
  await btn("我选 B").click();
  for (let i = 0; i < 4; i++) {
    await p.locator(".tapPad").click();
    await p.waitForTimeout(220);
  }
  await btn("回听我的四拍").click();
  await btn("写心得").click();
  await btn("还有些生疏，明天再练").click();
  await btn("完成打卡").click();
  await check("今日已打卡");
  await p.reload();
  await open("9/");
  await btn("回听那四拍").click();
  console.log("card + history OK");
  await open("11/3");
  await btn("练习设置").click();
  await p.locator("[aria-label=训练速度]").press("End");
  await btn("开始跟练").click();
  await p.waitForTimeout(1640);
  await p.keyboard.press("Space");
  await check("敲中");
  await open("11/0");
  await p.screenshot({ path: "/tmp/new-training.png" });
  await open("11/2");
  for (const s of [
    "5 弦 3 品 C3",
    "4 弦空弦",
    "4 弦 2 品 E3",
    "4 弦 3 品 F3",
    "3 弦空弦",
    "3 弦 2 品 A3",
    "2 弦空弦",
    "2 弦 1 品 C4",
  ]) {
    if (s.endsWith("空弦")) await p.locator('[title="' + s + '"]').click();
    else await btn(s).click();
  }
  await check("这一组完成了");
  console.log("tempo, pitch and fretboard OK");
  await open("10/");
  await btn("开启扩展工具").click();
  await btn("试用空弦示例").click();
  await btn("识别并生成六线谱").click();
  await check("识别到 6 个音");
  console.log((await p.locator("main").innerText()).match(/识别到.*/)?.[0]);
  await open("12/");
  await btn("允许并开启摄像头").click();
  await check("关键点看不清");
  await btn("停止分析").click();
  if (process.env.POSE_CLIP) {
    await p.locator("input[type=file]").setInputFiles(process.env.POSE_CLIP);
    await p
      .getByText(/正在校准|肩线与开始|双肩与头部可见/)
      .first()
      .waitFor({ timeout: 10000 });
    await btn("停止分析").click();
  }
  console.log("pose OK");
  await open("13/");
  await check("练习室 ·");
  await p.locator("input[type=file]").setInputFiles("public/tones/0-64.mp3");
  await p.locator(".journalInput").first().fill("测试音高");
  await btn("发布到练习室").click();
  await btn("撤下我的片段").waitFor();
  const q = await browser.newPage();
  await open("13/", q);
  await btn("开启扩展工具", q).click();
  await check("测试音高", q);
  assert.equal(await btn("撤下我的片段", q).count(), 0);
  await q.locator(".journalInput").fill("再弹一次");
  await btn("在当前时间留言", q).click();
  await check("再弹一次", q);
  await btn("刷新").click();
  await check("再弹一次");
  p.on("dialog", (d) => d.accept());
  await btn("撤下我的片段").click();
  await check("练习室 · 0");
  console.log("two guests and comments OK");
  await p.setViewportSize({ width: 375, height: 790 });
  for (const route of [
    "0",
    "9",
    "11",
    "12",
    "13",
    "1/0",
    ...Array.from({ length: 9 }, (_, i) => "11/" + i),
  ]) {
    await open(route);
    if (route === "0") await p.screenshot({ path: "/tmp/new-mobile.png" });
    if (
      await p.evaluate(() => document.documentElement.scrollWidth > innerWidth)
    )
      errors.push("mobile overflow " + route);
  }
  assert.deepEqual(errors, []);
  console.log("mobile OK");
} catch (e) {
  console.log(errors, (await p.locator("main").innerText()).slice(0, 700));
  throw e;
} finally {
  await browser.close();
}
