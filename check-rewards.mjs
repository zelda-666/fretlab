import { chromium } from "playwright";
import assert from "node:assert/strict";
const browser = await chromium.launch({ channel: "msedge" });
const url = process.env.URL || "http://127.0.0.1:5187/";
try {
  for (const [day, level] of [
    [1, 1],
    [2, 1],
    [3, 3],
    [6, 3],
    [7, 7],
    [14, 14],
    [29, 14],
    [30, 30],
    [31, 30],
  ]) {
    const p = await browser.newPage({
      viewport: { width: day === 30 ? 320 : 390, height: 844 },
      serviceWorkers: "block",
      reducedMotion: day === 6 ? "reduce" : "no-preference",
    });
    p.setDefaultTimeout(4000);
    await p.addInitScript(
      ({ day }) => {
        window.played = [];
        localStorage.setItem("fl:guideSeen", "true");
        if (!localStorage.getItem("fl:signs"))
          localStorage.setItem(
            "fl:signs",
            JSON.stringify(
              Array.from(
                { length: day - 1 },
                (_, i) => "2020-01-" + String(i + 1).padStart(2, "0"),
              ),
            ),
          );
      },
      { day },
    );
    const btn = (name) => p.getByRole("button", { name, exact: true }).first();
    await p.goto(url);
    await p.evaluate(() => {
      const raw = window.Audio;
      window.Audio = class extends raw {
        constructor(src) {
          super(src);
          this.addEventListener("playing", () => window.played.push(this));
        }
      };
    });
    await btn("今日签到").click();
    const card = p.locator(".checkCelebration");
    await card.waitFor();
    assert.equal((await card.innerText()).includes("解锁"), day === level);
    assert.ok(
      await card.evaluate((x) => x.getBoundingClientRect().right <= innerWidth),
    );
    if (day === 6)
      assert.equal(
        await card.evaluate((el) => el.getAnimations({ subtree: true }).length),
        0,
      );
    await p.waitForFunction(() => window.played.length);
    const [path, duration] = await p.evaluate(() => [
      window.played[0].src,
      window.played[0].duration,
    ]);
    assert(path.endsWith("/rewards/" + level + ".mp3"));
    assert(duration > 4 && duration < 6.1);
    if (process.env.PREVIEW && [1, 7, 30].includes(day)) {
      await p.waitForTimeout(615);
      await p.screenshot({
        path: process.env.PREVIEW + "/签到-" + day + ".png",
      });
    }
    if (day === 1) {
      await btn("停止播放").click();
      assert(await p.evaluate(() => window.played[0].paused));
      await btn("重听签到曲").click();
      await p.waitForFunction(() => window.played.length === 2);
    }
    await btn("我的成长").click();
    assert(await p.evaluate(() => window.played[0].paused));
    await btn("重听片段").click();
    await btn("停止").click();
    await btn("训练").click();
    assert(await btn("今日已签到").isDisabled());
    await p.reload();
    assert(await btn("今日已签到").isDisabled());
    assert.equal(await card.count(), 0);
    await btn("重听签到曲").click();
    await btn("停止播放").click();
    assert.equal(
      await p.evaluate(() => JSON.parse(localStorage["fl:signs"]).length),
      day,
    );
    console.log("day", day, "level", level, duration);
    await p.close();
  }
  {
    const p = await browser.newPage({ serviceWorkers: "block" });
    p.setDefaultTimeout(6000);
    const btn = (name) => p.getByRole("button", { name, exact: true }).first();
    await p.route("**/rewards/*.mp3", (route) => route.abort());
    await p.goto(url + "start.html");
    await btn("知道了").click();
    await p.evaluate(() => {
      const original = AudioBufferSourceNode.prototype.start;
      AudioBufferSourceNode.prototype.start = function (...args) {
        if (
          this.buffer?.duration > 4 &&
          this.buffer.getChannelData(0).some((x) => Math.abs(x) > 0.1)
        )
          window.fallback = this;
        return original.apply(this, args);
      };
    });
    await btn("今日签到").click();
    await p.waitForFunction(() => window.fallback?.context.state === "running");
    await btn("停止播放").click();
    await p.route("**/rewards/*.wav", (route) => route.abort());
    await btn("重听签到曲").click();
    await btn("播放失败，重试").waitFor();
    await p.unroute("**/rewards/*.mp3");
    await btn("播放失败，重试").click();
    await btn("停止播放").click();
    await btn("我的成长").click();
    await p
      .getByText(/欢乐颂/)
      .first()
      .waitFor();
    assert(await btn("重听片段").isVisible());
    await p.close();
    console.log("same-origin start, fallback, retry and growth OK");
  }
  for (const mute of [false, true]) {
    const p = await browser.newPage({ serviceWorkers: "block" });
    const btn = (name) => p.getByRole("button", { name, exact: true }).first();
    await p.goto(url);
    await btn("知道了").click();
    await p.evaluate(() => {
      const AudioBase = window.Audio;
      window.songs = [];
      window.Audio = class extends AudioBase {
        constructor(src) {
          super(src);
          window.songs.push(this);
        }
      };
    });
    if (mute) {
      await btn("设置").click();
      await p.getByLabel("签到音乐").uncheck();
      await p.keyboard.press("Escape");
    }
    const card = p.locator(".checkCelebration");
    for (let i = 0; i < 2; i++) {
      await p.goto(url + "#11/8");
      for (let j = 0; j < 4; j++) {
        await p.locator(".tapPad").click();
        await p.waitForTimeout(250);
      }
      await btn(i === 0 ? "完成打卡" : "保存本次练习").click();
      if (i === 0) await card.waitFor();
      else assert.equal(await card.count(), 0);
      assert.equal(await p.evaluate(() => window.songs.length), mute ? 0 : 1);
      await btn("回首页").click();
      assert(await btn("今日已签到").isDisabled());
    }
    await p.close();
  }
  console.log("practice first, repeat and mute OK");
} finally {
  await browser.close();
}
