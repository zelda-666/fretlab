import { chromium } from "playwright";
import assert from "node:assert/strict";
const browser = await chromium.launch({ channel: "msedge" });
const url = process.env.URL || "http://127.0.0.1:5187/";
try {
  const p = await browser.newPage({
    hasTouch: true,
    isMobile: true,
    viewport: { width: 360, height: 740 },
    serviceWorkers: "block",
  });
  p.setDefaultTimeout(5000);
  const errors = [];
  p.on("pageerror", (e) => errors.push(e.message));
  await p.addInitScript(() => {
    localStorage.setItem("fl:guideSeen", "true");
    localStorage.setItem("fl:trainBpm", "160");
    window.requests = 0;
    navigator.mediaDevices.getUserMedia = async () => {
      window.requests++;
      throw new DOMException("test", "NotAllowedError");
    };
  });
  await p.goto(url + "#11/1");
  const button = (name) => p.getByRole("button", { name, exact: true }).first();
  const cards = () => p.locator(".chordDuo b").allTextContents();
  const mic = p.getByLabel("麦克风跟练", { exact: true });
  await button("下一个").waitFor();
  assert(!(await mic.isChecked()));
  assert(await button("上一个").isDisabled());
  const history = [await cards()];
  for (let i = 0; i < 8; i++) {
    const prior = history.at(-1);
    await button(i % 2 === 0 ? "切换到 " + prior[1] : "下一个").tap();
    let pair = await cards();
    assert.equal(pair[0], prior[1]);
    assert.notEqual(pair[0], pair[1]);
    history.push(pair);
  }
  for (let i = 7; i >= 0; i--) {
    await button("上一个").tap();
    assert.deepEqual(await cards(), history[i]);
  }
  for (let i = 1; i <= 8; i++) {
    await button("下一个").tap();
    assert.deepEqual(await cards(), history[i]);
  }
  await button("试听").tap();
  assert.equal(await p.evaluate(() => window.requests), 0);
  for (const width of [320, 360, 390, 768, 1200]) {
    await p.setViewportSize({ width, height: 795 });
    assert(
      await p.evaluate(
        () =>
          document.documentElement.scrollWidth <= innerWidth &&
          [...document.querySelectorAll(".chordBrowse button")].every(
            (b) =>
              b.scrollWidth <= b.clientWidth + 1 &&
              b.getBoundingClientRect().height >= 44,
          ),
      ),
      String(width),
    );
    if (width === 360 && process.env.PREVIEW)
      await p.screenshot({ path: process.env.PREVIEW });
  }
  await p.setViewportSize({ width: 360, height: 740 });
  await mic.check();
  await button("开始跟练").tap();
  await p.getByText(/未获得麦克风权限/).waitFor();
  await button("下一个").tap();
  assert.equal((await cards())[0], history.at(-1)[1]);
  await mic.uncheck();
  await button("下一个").tap();
  const selected = await cards();
  await button("开始跟练").tap();
  await button("暂停").waitFor();
  assert.deepEqual(await cards(), selected);
  assert.equal(await p.locator(".chordBrowse").count(), 0);
  await p.waitForFunction(
    (name) => document.querySelector(".chordDuo b").textContent === name,
    selected[1],
    { timeout: 6000 },
  );
  assert.equal(await p.evaluate(() => window.requests), 1);
  await button("结束").tap();
  assert.deepEqual(errors, []);
  console.log(
    "touch, history, 5 sizes, permission denied and timed handoff OK",
  );
} finally {
  await browser.close();
}
