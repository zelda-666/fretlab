import { chromium } from "playwright";
import { readFile } from "node:fs/promises";
import assert from "node:assert/strict";
import midi from "@tonejs/midi";
const b = await chromium.launch({ channel: "msedge" });
try {
  const p = await b.newPage();
  p.setDefaultTimeout(6500);
  p.on("pageerror", (e) => console.log(e));
  p.on("console", (e) => {
    if (e.type() === "error") console.log(e.text());
  });
  await p.goto((process.env.URL || "http://127.0.0.1:5186/") + "#10/");
  const btn = (name) => p.getByRole("button", { name, exact: true }).first();
  await btn("开启扩展工具").click();
  const get = async (name) => {
    const [d] = await Promise.all([
      p.waitForEvent("download"),
      btn(name).click(),
    ]);
    return readFile(await d.path());
  };
  const notes = [40, 45, 50, 55, 59, 64];
  const sample = Buffer.alloc(44 + notes.length * 24000);
  sample.write("RIFF");
  sample.writeUInt32LE(sample.length - 8, 4);
  sample.write("WAVEfmt ", 8);
  sample.writeUInt32LE(16, 16);
  sample.writeUInt16LE(1, 20);
  sample.writeUInt16LE(1, 22);
  sample.writeUInt32LE(24000, 24);
  sample.writeUInt32LE(48000, 28);
  sample.writeUInt16LE(2, 32);
  sample.writeUInt16LE(16, 34);
  sample.write("data", 36);
  sample.writeUInt32LE(sample.length - 44, 40);
  notes.forEach((m, i) => {
    for (let k = 0; k < 9800; k++)
      sample.writeInt16LE(
        Math.round(
          17000 *
            Math.sin((2 * Math.PI * k * 440 * 2 ** ((m - 69) / 12)) / 24000) *
            Math.exp(-k / 6000),
        ),
        44 + i * 24000 + 2 * k,
      );
  });
  await p.locator("[type=file]").setInputFiles({
    name: "tuning.wav",
    mimeType: "audio/wav",
    buffer: sample,
  });
  await p.locator("input[type=number]").last().fill("120");
  await btn("识别并生成六线谱").click();
  await p.waitForFunction(() => document.body.innerText.includes("识别到"));
  const tab = (await get("六线谱 TXT")).toString();
  console.log(tab);
  const song = new midi.Midi(await get("MIDI"));
  assert.deepEqual(
    song.tracks[0].notes.map((x) => x.midi),
    notes,
  );
  await btn("升半音").click();
  await p.reload();
  await btn("降半音").click();
  await btn("存到我的作品").click();
  await p.getByText("tuning · 扒谱").waitFor();
  console.log("edited draft, reload, save OK");
} finally {
  await b.close();
}
