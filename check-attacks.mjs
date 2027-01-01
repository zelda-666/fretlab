import { chromium } from "playwright";
import assert from "node:assert/strict";
const browser = await chromium.launch({ channel: "msedge" });
const url = process.env.URL || "http://127.0.0.1:5187/";
try {
  const p = await browser.newPage({ viewport: { width: 1280, height: 850 } });
  p.setDefaultTimeout(6500);
  const btn = (name) => p.getByRole("button", { name, exact: true }).first();
  const errors = [];
  p.on("pageerror", (e) => {
    errors.push(e.message);
    console.error(e.message);
  });
  // Test device: feed artificial isolated transients, with no physical mic access.
  await p.addInitScript(() => {
    navigator.mediaDevices.getUserMedia = async () => {
      if (window.refuse) throw new DOMException("No", "NotAllowedError");
      const a = (window.testCtx ??= new AudioContext()),
        dest = a.createMediaStreamDestination();
      await a.resume();
      window.mic = dest.stream;
      window.pulse = (delay) => {
        const t = a.currentTime + delay,
          osc = a.createOscillator(),
          g = a.createGain();
        osc.frequency.value = 220;
        g.gain.setValueAtTime(0.32, t);
        g.gain.exponentialRampToValueAtTime(0.0001, t + 0.28);
        osc.connect(g).connect(dest);
        osc.start(t);
        osc.stop(t + 0.3);
      };
      return window.mic;
    };
  });
  await p.goto(url);
  await p.getByRole("button", { name: "知道了", exact: true }).click();
  await btn("今日签到").click();
  await p.reload();
  assert.ok(await btn("今日已签到").isDisabled());
  assert.equal(await p.locator(".drillTile").count(), 9);
  assert.equal(await p.locator(".instrument").count(), 0);
  await btn("成长").click();
  await p.getByText(/累计签到 1 天/).waitFor();
  assert.equal(await p.locator(".entry").count(), 0);
  await p.goto(url + "#11/8");
  await btn("用琴弹四拍").click();
  await btn("停止识别").waitFor();
  await p.evaluate(() => {
    for (const t of [0.35, 0.8, 1.25, 1.7]) window.pulse(t);
  });
  await btn("回听我的四拍").waitFor();
  assert.ok(
    await p.evaluate(() => window.mic.getTracks()[0].readyState === "ended"),
  );
  console.log("four detected attacks, auto stop OK");
  await p.goto(url + "#11/1");
  await btn("练习设置").click();
  await p.getByLabel("训练速度").press("End");
  await btn("收起").click();
  await p.getByLabel("麦克风跟练").check();
  await p.evaluate(() => (window.refuse = true));
  await btn("开始跟练").click();
  await p.getByRole("alert").waitFor();
  await p.evaluate(() => (window.refuse = false));
  await btn("开始跟练").click();
  await p.locator(".micMeter").waitFor();
  await p.evaluate(() => {
    for (let t of [1.57, 3.15, 6.07]) window.pulse(t);
  });
  await p.keyboard.press("Space");
  await p
    .locator(".feedback")
    .waitFor({ timeout: 10000 })
    .catch(async (e) => {
      console.log(await p.locator("main").innerText());
      throw e;
    });
  const feedback = await p.locator(".feedback").innerText();
  console.log(feedback);
  await p
    .locator(".feedback")
    .screenshot({ path: "/tmp/feedback-example.png" });
  assert.match(feedback, /起音命中 3 \/ 4/);
  assert.match(feedback, /第 3 小节.*第 1 拍/);
  assert.ok(
    await p.evaluate(() => window.mic.getTracks()[0].readyState === "ended"),
  );
  await btn("完成打卡").click();
  await btn("查看记录").click();
  await p.getByText(/累计签到 1 天/).waitFor();
  assert.equal(await p.locator(".entry").count(), 1);
  await p.goto(url + "#11/0");
  await p.getByLabel("连续随机").check();
  const read = () => p.locator(".beatLine strong").allInnerTexts();
  const before = await read();
  await btn("开始跟练").click();
  await p.getByText(/第 2 组.*160 BPM/).waitFor({ timeout: 10000 });
  const after = await read();
  assert.notEqual(before[3], after[0]);
  assert.notDeepEqual(before, after);
  console.log("random progression", before, after);
  await btn("结束").click();
  await p.getByLabel("麦克风跟练").check();
  await btn("开始跟练").click();
  await btn("暂停").click();
  assert.ok(
    await p.evaluate(() => window.mic.getTracks()[0].readyState === "ended"),
  );
  await btn("继续跟练").click();
  await p.locator(".micMeter").waitFor();
  await btn("弦境首页").click();
  await p.locator(".drillTile").first().waitFor();
  assert.ok(
    await p.evaluate(() => window.mic.getTracks()[0].readyState === "ended"),
  );
  await p.goto(url + "#11/2");
  await btn("开节拍").click();
  await p.getByLabel("练习速度").press("End");
  await p.getByLabel("每两小节随机换题").check();
  await p.waitForFunction(
    () => document.querySelector('[aria-label="主音"]').value !== "0",
  );
  await btn("停止节拍").click();
  console.log("two bar random scale OK");
  assert.deepEqual(errors, []);
  console.log("sign in, feedback, permission denial and mic cleanup OK");
} finally {
  await browser.close();
}
