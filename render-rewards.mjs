// Optional offline renderer. Run with Node and ffmpeg from the repo root.
// Public-domain sources and excerpt descriptions are in public/credits.txt.
import { execFileSync } from "node:child_process";
import { mkdirSync } from "node:fs";
const sr = 44100,
  samples = new Map();
mkdirSync("public/rewards", { recursive: true });
const ff = (args, input) =>
  execFileSync("ffmpeg", ["-loglevel", "error", ...args], { input });
function guitar(i, n) {
  const pitch = 28 + Math.round((n - 28) / 3) * 3,
    path = "public/tones/" + i + "-" + pitch + ".mp3";
  if (!samples.has(path)) {
    const buf = ff([
      "-i",
      path,
      "-ac",
      "1",
      "-ar",
      String(sr),
      "-f",
      "f32le",
      "-",
    ]);
    const raw = new Float32Array(buf.buffer, buf.byteOffset, buf.length / 4);
    const start = Math.max(0, raw.findIndex((v) => Math.abs(v) > 0.002) - 75);
    const data = raw.slice(start);
    let peak = 0;
    for (const x of data) peak = Math.max(peak, Math.abs(x));
    samples.set(
      path,
      data.map((v) => v / peak),
    );
  }
  return [samples.get(path), 2 ** ((n - pitch) / 12)];
}
function render(id, inst, unit, score) {
  const mix = new Float32Array(sr * 6);
  let end = 0;
  function pluck(pos, n, len = 1, level = 0.8) {
    const [sample, step] = guitar(inst, n);
    const at = Math.round(sr * (0.015 + pos * unit)),
      span = Math.min(
        Math.round(sr * (len * unit + 0.11)),
        Math.floor((sample.length - 1) / step),
      );
    for (let j = 0; j < span; j++) {
      const k = j * step,
        lo = Math.floor(k),
        v = sample[lo] + (k - lo) * (sample[lo + 1] - sample[lo]);
      mix[at + j] += level * v * Math.min(1, j / 40, (span - j) / (0.11 * sr));
    }
    end = Math.max(end, at + span);
  }
  score(pluck);
  if (end > mix.length) throw Error("Reward exceeds six seconds");
  const tail = Math.min(sr * 6, end + Math.floor(0.19 * sr));
  for (let j = tail - 1; j >= 0; j--)
    for (const [delay, gain] of [
      [1223, 0.115],
      [1970, 0.078],
      [3330, 0.053],
      [4891, 0.035],
      [6714, 0.025],
    ])
      if (j >= delay) mix[j] += mix[j - delay] * gain;
  let peak = 0;
  for (const v of mix) peak = Math.max(peak, Math.abs(v));
  const data = mix.slice(0, tail).map((v) => (v * 0.68) / peak);
  ff(
    [
      "-y",
      "-f",
      "f32le",
      "-ar",
      String(sr),
      "-ac",
      "1",
      "-i",
      "-",
      "-codec:a",
      "libmp3lame",
      "-q:a",
      "2",
      "public/rewards/" + id + ".mp3",
      "-ar",
      "24000",
      "-c:a",
      "pcm_s16le",
      "public/rewards/" + id + ".wav",
    ],
    Buffer.from(data.buffer),
  );
  console.log(id, (tail / sr).toFixed(2));
}
// Beethoven, Symphony IX, finale: second phrase of the Freude theme in D.
render(1, 0, 0.315, (p) => {
  [66, 66, 67, 69, 69, 67, 66, 64, 62, 62, 64, 66].forEach((n, i) =>
    p(i, n, 1.04, i % 4 === 0 ? 0.91 : 0.78),
  );
  p(12, 64, 1.46);
  p(13.5, 62, 0.48, 0.64);
  p(14, 62, 2.3, 0.76);
  [50, 45, 50].forEach((n, i) => p(i * 4, n, 3.45, 0.46));
  p(12, 45, 1.85, 0.46);
  p(14, 50, 2.3, 0.46);
});
// Beethoven WoO 59, upbeat and the two answering broken chords.
render(3, 1, 0.212, (p) => {
  [76, 75, 76, 75, 76, 71, 74, 72, 69].forEach((n, i) =>
    p(i, n, i === 8 ? 3 : 1.08, 0.84),
  );
  [45, 52, 57, 60, 64, 69, 71, 40, 52, 56, 64, 68, 71, 72].forEach((n, i) =>
    p(8 + i, n, i === 13 ? 3.2 : 2.25, i % 6 < 3 ? 0.53 : 0.78),
  );
  p(21, 45, 3.3, 0.43);
});
// Joplin, The Entertainer, first strain, syncopated treble over alternating bass.
render(7, 0, 0.162, (p) => {
  const phrase = [
    [0, 62],
    [1, 63],
    [2, 64],
    [4, 72],
    [6, 64],
    [8, 72],
    [10, 64],
    [12, 72],
    [18, 72],
    [19, 74],
    [20, 75],
    [21, 76],
    [22, 72],
    [23, 74],
    [24, 76],
    [26, 71],
    [28, 74],
    [30, 72],
  ];
  phrase.forEach(([t, n], i) =>
    p(t, n, (phrase[i + 1]?.[0] ?? 33.4) - t, 0.82),
  );
  [48, 43, 48, 43, 48, 43, 43, 48].forEach((n, i) =>
    p(2 + 4 * i, n, 2.75, 0.49),
  );
});
// Albéniz Op.47 No.5, opening ostinato, transposed from G minor to E minor.
render(14, 1, 0.124, (p) => {
  const line = [52, 59, 57, 55, 59, 57, 55, 54, 55, 57, 59, 55];
  for (let i = 0; i < 18; i++) {
    p(2 * i, line[i % 12], 1.91, i % 3 === 0 ? 0.9 : 0.75);
    p(2 * i + 1, 59, 1, 0.48);
  }
  p(36, 52, 4, 0.87);
  p(36.08, 59, 4, 0.58);
});
// Tárrega, Recuerdos de la Alhambra: A minor opening, flowing p-a-m-i tremolo.
render(30, 1, 0.108, (p) => {
  const bass = [45, 52, 57, 60, 57, 52, 45, 52, 57, 60, 57, 52];
  const melody = [76, 76, 76, 76, 76, 76, 76, 74, 72, 72, 71, 69];
  bass.forEach((n, i) => {
    p(4 * i, n, 5.8, i % 6 === 0 ? 0.72 : 0.46);
    for (let j = 1; j <= 3; j++)
      p(4 * i + j, melody[i], 1.14, [0, 0.66, 0.56, 0.61][j]);
  });
  p(48, 45, 4, 0.55);
  p(48.19, 69, 4, 0.7);
});
