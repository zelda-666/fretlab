import { chromium } from "playwright";
import assert from "node:assert/strict";
import { dictionary, describe, voicings } from "./src/engine.ts";
for (const c of dictionary) {
  assert.ok(voicings(c).length >= 2, c);
  const expected = describe(c).pcs;
  for (const { notes, pos, fingers } of voicings(c)) {
    const pcs = notes.map((n) => n % 12);
    assert.ok(
      pcs.every((n) => expected.includes(n)),
      c,
    );
    expected.forEach((n, i) =>
      assert.ok(pcs.includes(n) || [2, 5].includes(i), c),
    );
    assert.ok(
      pos.every((f, i) => f <= 0 || fingers[i] > 0),
      c,
    );
  }
}
console.log(dictionary.length, "chords OK");
const url = process.env.URL || "http://127.0.0.1:5196/";
const b = await chromium.launch({ channel: "msedge" });
const p = await b.newPage({ viewport: { width: 1280, height: 840 } });
const errors = [];
p.on("pageerror", (err) => errors.push(err.message));
p.setDefaultTimeout(6000);
const btn = (name) => p.getByRole("button", { name, exact: true }).first();
const sel = (name) => p.getByLabel(name, { exact: true });
const visit = (s) => p.goto(url + "#" + s);
const snap = async (name) => {
  await p.waitForTimeout(180);
  await p.screenshot({ path: "/tmp/practice-" + name + ".png" });
};
try {
  await visit("0/");
  await btn("知道了").click();
  await p.reload();
  await btn("开始练习").waitFor();
  assert.equal(await p.locator("dialog.guide").count(), 0);
  await btn("开始练习").click();
  for (let n = 0; n < 4; n++) {
    await p.locator(".tapPad").click();
    await p.waitForTimeout(245);
  }
  await btn("完成打卡").click();
  await p.getByText("今日已打卡").waitFor();
  await visit("11/5");
  await sel("第 2 小节和弦").selectOption({ label: "Dm" });
  await btn("练习设置").click();
  await sel("节奏难度").selectOption("2");
  await p.reload();
  assert.equal(
    await sel("第 2 小节和弦").locator("option:checked").innerText(),
    "Dm",
  );
  await btn("练习设置").click();
  await sel("练习时长").selectOption({ label: "持续练习" });
  await sel("自动提速").selectOption("2");
  await sel("训练速度").press("End");
  await sel("训练速度").press("ArrowLeft");
  await sel("训练速度").press("ArrowLeft");
  await sel("节拍音色").selectOption("2");
  await p.waitForFunction(() => !!navigator.serviceWorker.controller);
  await p.context().setOffline(true);
  await p.reload();
  await btn("练习设置").click();
  await sel("节拍音色").waitFor({ state: "attached" });
  await p.getByText("加载数拍…").waitFor({ state: "hidden" });
  assert.equal(await p.getByText(/数拍加载失败/).count(), 0);
  await btn("收起").click();
  await snap("desk");
  assert.ok(!(await p.locator("main").innerText()).includes("加载失败"));
  await btn("全屏跟练").click();
  await btn("开始跟练").click();
  await p.waitForTimeout(1800);
  await p.keyboard.press("Space");
  await btn("暂停").click();
  await snap("pause");
  const before = await p.locator(".beatLine.current").innerText();
  await p.waitForTimeout(550);
  assert.equal(await p.locator(".beatLine.current").innerText(), before);
  await btn("继续跟练").click();
  await p.waitForTimeout(190);
  await p.keyboard.press("Space");
  await p.getByText(/第 2 组.*160 BPM/).waitFor({ timeout: 9500 });
  await p.keyboard.press("Space");
  await btn("结束").click();
  await p.getByText(/敲中/).first().waitFor();
  await btn("慢练这一节 × 4").click();
  assert.equal(
    new Set(await p.locator(".beatLine strong").allInnerTexts()).size,
    1,
  );
  await p.setViewportSize({ width: 390, height: 844 });
  await visit("11/0");
  await btn("全屏跟练").waitFor();
  await snap("mobile");
  await btn("全屏跟练").click();
  await snap("focus");
  assert.ok(
    await p
      .locator(".focused")
      .evaluate(
        (el) =>
          el.scrollWidth <= el.clientWidth &&
          el.scrollHeight <= el.clientHeight,
      ),
  );
  await btn("退出全屏").click();
  await visit("3/F♯maj9");
  await sel("和弦指法").selectOption("1");
  await btn("分解试听").click();
  await snap("lookup");
  assert.ok(
    await p
      .locator(".boardwrap")
      .evaluate((el) =>
        [...el.querySelectorAll(".held")].every(
          (x) =>
            x.getBoundingClientRect().right <= el.getBoundingClientRect().right,
        ),
      ),
  );
  await btn("练构成音 →").click();
  await p.getByText(/F♯maj9 · 第 1 个构成音/).waitFor();
  await btn("开节拍").click();
  await btn("停止节拍").click();
  await visit("6/1");
  await sel("每小节拍数").selectOption({ label: "6/8" });
  await btn("开始").click();
  await p.waitForTimeout(550);
  await btn("停止").click();
  assert.equal(await p.locator(".beats b").count(), 6);
  assert.deepEqual(errors, []);
  console.log(
    "custom progression, offline voice, pause, acceleration, retry, focus, dict and 6/8 OK",
  );
} finally {
  await b.close();
}
