import { useEffect, useState } from "react";
export const range = (n: number) => Array.from({ length: n }, (_, i) => i);
export const pad = (n: number) => ("0" + n).slice(-2);
export const duration = (n: number) =>
  [Math.floor(n / 3600), pad(Math.floor((n % 3600) / 60)), pad(n % 60)].join(
    ":",
  );
export function useLocal<T>(key: string, initial: T) {
  const [v, set] = useState<T>(() => {
    try {
      return JSON.parse(localStorage.getItem("fl:" + key) ?? "null") ?? initial;
    } catch {
      return initial;
    }
  });
  useEffect(() => {
    try {
      localStorage.setItem("fl:" + key, JSON.stringify(v));
    } catch {
      alert("本地存储空间不足，请先导出作品。");
    }
  }, [key, v]);
  return [v, set] as const;
}
export function saveFile(blob: Blob, name: string) {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 3000);
}
export const tuning = [64, 59, 55, 50, 45, 40];
export const names = "C C♯ D D♯ E F F♯ G G♯ A A♯ B".split(" ");
export const note = (m: number) => names[(m + 120) % 12];
export const pitch = (m: number) => note(m) + (Math.floor(m / 12) - 1);
export const instruments = [
  "民谣吉他",
  "古典吉他",
  "电吉他",
  "贝斯",
  "钢琴",
  "鼓组",
];
const forms: Record<string, string> = {
  C: "x32010 032010",
  G: "320003 210003",
  Am: "x02210 002310",
  F: "133211 134211",
  Em: "022000 023000",
  Dm: "xx0231 000231",
  D: "xx0232 000132",
  A: "x02220 001230",
  E: "022100 023100",
  Bm: "x24432 013421",
  B: "x24442 012341",
  Cm: "x35543 013421",
  Gm: "355333 134111",
  Fm: "133111 134111",
  Cmaj7: "x32000 032000",
  G7: "320001 320001",
  Am7: "x02010 002010",
  Fmaj7: "xx3210 003210",
  Em7: "020000 020000",
  Dm7: "xx0211 000211",
  D7: "xx0212 000213",
  A7: "x02020 001020",
  E7: "020100 020100",
  B7: "x21202 021304",
  Dsus4: "xx0233 000134",
  Asus2: "x02200 001200",
  Cadd9: "x32033 032034",
  F7: "131211 131211",
  C7: "x32310 032410",
  Gmaj7: "320002 320001",
};
export const chords = Object.keys(forms);
export function chord(name: string) {
  const [pos, fingers] = (forms[name] || forms.C)
    .split(" ")
    .map((x) => [...x].reverse().map((y) => (y === "x" ? -1 : +y)));
  return {
    pos,
    fingers,
    notes: pos.flatMap((f, s) => (f < 0 ? [] : [tuning[s] + f])).reverse(),
  };
}
export function locate(m: number) {
  let s = tuning.findIndex((n) => m >= n);
  if (s < 0) s = 5;
  return { s, f: m - tuning[s] };
}
export const scales: Record<string, number[]> = {
  自然大调: [0, 2, 4, 5, 7, 9, 11],
  自然小调: [0, 2, 3, 5, 7, 8, 10],
  大调五声: [0, 2, 4, 7, 9],
  小调五声: [0, 3, 5, 7, 10],
  布鲁斯: [0, 3, 5, 6, 7, 10],
  多利亚: [0, 2, 3, 5, 7, 9, 10],
  弗里几亚: [0, 1, 3, 5, 7, 8, 10],
  利底亚: [0, 2, 4, 6, 7, 9, 11],
  混合利底亚: [0, 2, 4, 5, 7, 9, 10],
  洛克里亚: [0, 1, 3, 5, 6, 8, 10],
};
let context: AudioContext, master: GainNode;
export const config = { volume: 0.75 };
const cache = new Map<string, AudioBuffer>();
const loading = new Map<string, Promise<void>>();
const active = new Set<AudioScheduledSourceNode>();
export function audio() {
  if (!context) {
    context = new AudioContext();
    master = context.createGain();
    master.gain.value = config.volume;
    master
      .connect(context.createDynamicsCompressor())
      .connect(context.destination);
  }
  if (context.state === "suspended") context.resume();
  return context;
}
export function setVolume(v: number) {
  config.volume = v;
  if (master) master.gain.setTargetAtTime(v, context.currentTime, 0.01);
}
const key = (m: number, i: number) =>
  i + "-" + (28 + 3 * Math.max(0, Math.min(20, Math.round((m - 28) / 3))));
export function load(m: number, i = 0) {
  if (i === 5) return Promise.resolve();
  const k = key(m, i);
  if (!loading.has(k)) {
    const ctx = audio();
    loading.set(
      k,
      fetch("./tones/" + k + ".mp3")
        .then((r) => r.arrayBuffer())
        .then((data) => ctx.decodeAudioData(data))
        .then((b) => {
          cache.set(k, b);
        })
        .catch(() => {
          loading.delete(k);
        }),
    );
  }
  return loading.get(k)!;
}
export function warm(i = 0) {
  range(14).forEach((n) => load(40 + n * 3, i));
}
export function silence() {
  for (const a of active) {
    try {
      a.stop();
    } catch {}
  }
  active.clear();
}
export function synth(
  ctx: BaseAudioContext,
  out: AudioNode,
  m: number,
  i: number,
  t: number,
  d: number,
  v: number,
  pan = 0,
  fx = 0,
) {
  const g = ctx.createGain(),
    p = ctx.createStereoPanner();
  p.pan.value = pan;
  g.connect(p).connect(out);
  if (fx) {
    const delay = ctx.createDelay(),
      wet = ctx.createGain();
    delay.delayTime.value = 0.235;
    wet.gain.value = fx * 0.6;
    p.connect(delay).connect(wet).connect(out);
    wet.connect(delay);
  }
  let src: AudioScheduledSourceNode;
  const k = key(m, i),
    buffer = cache.get(k);
  if (i === 5 && m !== 36) {
    const h = m === 42,
      len = h ? 0.08 : 0.18,
      noise = ctx.createBuffer(
        1,
        Math.ceil(ctx.sampleRate * len),
        ctx.sampleRate,
      );
    const arr = noise.getChannelData(0);
    for (let j = 0; j < arr.length; j++) arr[j] = Math.random() * 2 - 1;
    const a = ctx.createBufferSource();
    a.buffer = noise;
    const f = ctx.createBiquadFilter();
    f.type = "highpass";
    f.frequency.value = h ? 7200 : 900;
    a.connect(f).connect(g);
    src = a;
    d = len;
  } else if (buffer) {
    const a = ctx.createBufferSource();
    a.buffer = buffer;
    a.playbackRate.value = 2 ** ((m - Number(k.split("-")[1])) / 12);
    a.connect(g);
    src = a;
  } else {
    const a = ctx.createOscillator();
    a.type = i === 5 ? "sine" : "triangle";
    a.frequency.setValueAtTime(i === 5 ? 152 : 440 * 2 ** ((m - 69) / 12), t);
    if (i === 5) {
      a.frequency.exponentialRampToValueAtTime(40, t + 0.15);
      d = 0.24;
    } else v *= 0.28;
    a.connect(g);
    src = a;
  }
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(Math.max(0.0001, v), t + 0.004);
  if (i === 5) g.gain.exponentialRampToValueAtTime(0.001, t + d);
  else g.gain.setTargetAtTime(0.0001, t + d, 0.032);
  src.start(t);
  src.stop(t + d + 0.17);
  if (ctx === context) {
    active.add(src);
    src.onended = () => active.delete(src);
  }
  if (fx && ctx === context)
    setTimeout(
      () => p.disconnect(),
      Math.max(0, t + d + 3 - ctx.currentTime) * 1000,
    );
}
export function play(
  m: number,
  i = 0,
  delay = 0,
  d = 2.25,
  v = 0.8,
  pan = 0,
  fx = 0,
) {
  const ctx = audio();
  load(m, i);
  synth(ctx, master, m, i, ctx.currentTime + delay, d, v, pan, fx);
}
export function strum(c: string, i = 0, step = 0.034, capo = 0) {
  chord(c).notes.forEach((m, n) => play(m + capo, i, step * n, 1.9, 0.56));
}
export function wav(b: AudioBuffer) {
  const data = new ArrayBuffer(44 + b.length * 4),
    view = new DataView(data);
  const str = (p: number, s: string) =>
    [...s].forEach((c, j) => view.setUint8(p + j, c.charCodeAt(0)));
  const u = (p: number, n: number) => view.setUint32(p, n, true);
  str(0, "RIFF");
  u(4, data.byteLength - 8);
  str(8, "WAVEfmt ");
  u(16, 16);
  u(20, 131073);
  u(24, b.sampleRate);
  u(28, b.sampleRate * 4);
  u(32, 1048580);
  str(36, "data");
  u(40, b.length * 4);
  for (let ch = 0; ch < 2; ch++) {
    let a = b.getChannelData(ch);
    a.forEach((v, i) =>
      view.setInt16(
        44 + i * 4 + 2 * ch,
        Math.max(-1, Math.min(1, v)) * 32767,
        true,
      ),
    );
  }
  return new Blob([data], { type: "audio/wav" });
}
