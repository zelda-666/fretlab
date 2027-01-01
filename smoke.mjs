import { chromium } from "playwright";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
const b = await chromium.launch({
  channel: "msedge",
  args: [
    "--use-fake-device-for-media-stream",
    "--use-fake-ui-for-media-stream",
  ],
});
const u = process.env.URL || "http://127.0.0.1:5186/";
const p = await b.newPage();
const errors = [];
p.on("pageerror", (e) => errors.push(String(e)));
p.setDefaultTimeout(5500);
const btn = (name) => p.getByRole("button", { name, exact: true }).first();
const open = async (route) => {
  await p.goto(u + "#" + route, { waitUntil: "domcontentloaded" });
  await p.waitForTimeout(230);
};
const check = async (t) => p.getByText(t, { exact: false }).first().waitFor();
const download = async (name) => {
  const [d] = await Promise.all([
    p.waitForEvent("download"),
    btn(name).click(),
  ]);
  return d.path();
};
try {
  await open("2");
  await btn("开启扩展工具").click();
  await btn("G").click();
  await p.keyboard.press("Space");
  await btn("1 弦 2 品 F♯4").click();
  await open("0");
  await p.getByRole("button", { name: "知道了", exact: true }).click();
  await btn("看第一课").click();
  await check("先听变化");
  await btn("笔记").click();
  await p.locator("textarea").fill("test note");
  await p.locator("[aria-label=续播时间]").fill("02:56");
  await btn("保存续播点").click();
  await btn("标记完成").click();
  await btn("下一课").click();
  await check("从四个角度");
  await open("9");
  await check("test note");
  await check("0:02:56");
  await p.reload({ waitUntil: "domcontentloaded" });
  await check("test note");
  await p.locator("[title=设置]").click();
  const path = await download("导出备份");
  const db = JSON.parse(await readFile(path));
  assert.equal(db["fl:mark0"], "176");
  assert.equal(db["fl:done"], "[0]");
  await p.keyboard.press("Escape");
  console.log("lesson, guest, backup OK");
  await open("6/0");
  await btn("启用麦克风").click();
  await check("关闭麦克风");
  await btn("关闭麦克风").click();
  await btn("节拍器").click();
  await btn("开始").click();
  await btn("停止").click();
  await btn("录音回放").click();
  await btn("开始录音").click();
  await p.waitForTimeout(570);
  await btn("停止录音").click();
  await check("下载录音");
  console.log("fake mic and recording OK");
  await open("7");
  await p.locator("[aria-label=作品名称]").fill("测试");
  await btn("添加和弦").click();
  await btn("Am").click();
  await btn("音名输入").click();
  await btn("G").click();
  await btn("播放").click();
  await p.waitForTimeout(850);
  await btn("暂停").click();
  await btn("保存作品").click();
  await check("已保存到我的作品");
  const midi = await download("MIDI"),
    wave = await download("WAV");
  const w = await readFile(wave);
  assert.equal(w.toString("ascii", 0, 4), "RIFF");
  assert(w.slice(44, 150000).some((n) => n > 10));
  assert.equal((await readFile(midi)).toString("ascii", 0, 4), "MThd");
  console.log("WAV and MIDI OK");
  await open("8");
  await check("测试");
  await open("5");
  await p.locator("[type=file]").setInputFiles({
    name: "roundtrip.mid",
    mimeType: "audio/midi",
    buffer: await readFile(midi),
  });
  await p
    .locator("label.select")
    .filter({ hasText: "roundtrip.mid" })
    .waitFor();
  await btn("播放").click();
  await btn("暂停").click();
  await p.locator("[type=file]").setInputFiles({
    name: "one.musicxml",
    mimeType: "application/xml",
    buffer: Buffer.from(
      '<?xml version="1.0" encoding="UTF-8"?><score-partwise version="3.1"><part-list><score-part id="P1"><part-name>Guitar</part-name></score-part></part-list><part id="P1"><measure number="1"><attributes><divisions>1</divisions><time><beats>4</beats><beat-type>4</beat-type></time></attributes><note><pitch><step>C</step><octave>4</octave></pitch><duration>1</duration><type>quarter</type></note></measure></part></score-partwise>',
    ),
  });
  await p.locator("label.select").filter({ hasText: "one.musicxml" }).waitFor();
  console.log("MIDI & MusicXML import OK");
  for (const width of [390, 1024, 1440]) {
    await p.setViewportSize({ width, height: 860 });
    for (let i = 0; i <= 10; i++) {
      await open(i);
      const extra = await p.evaluate(
        () => document.documentElement.scrollWidth - innerWidth,
      );
      if (extra) errors.push(width + " route " + i + " overflow " + extra);
    }
  }
  assert.deepEqual(errors, []);
  console.log("all routes OK");
} catch (e) {
  console.log(errors, await p.locator("main").innerText());
  throw e;
} finally {
  await b.close();
}
