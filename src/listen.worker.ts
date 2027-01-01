import { PitchDetector } from "pitchy";
const sr = 12000,
  frame = 768,
  hop = 120;
const detector = PitchDetector.forFloat32Array(frame);
detector.minVolumeDecibels = -55;
self.onmessage = ({ data }: { data: { wave: Float32Array; bpm: number } }) => {
  const { wave, bpm } = data,
    step = 30 / bpm;
  let peak = 0;
  for (const x of wave) peak = Math.max(peak, Math.abs(x));
  const rows: { m: number; amp: number; c: number }[] = [];
  for (let i = 0; i + frame <= wave.length; i += hop) {
    const a = wave.subarray(i, i + frame);
    let sum = 0;
    for (const v of a) sum += v * v;
    const amp = Math.sqrt(sum / frame);
    const [hz, c] =
      amp > Math.max(0.001, peak * 0.018) ? detector.findPitch(a, sr) : [0, 0];
    const m = Math.round(69 + 12 * Math.log2(hz / 440));
    rows.push({ m: c > 0.82 && m >= 40 && m <= 85 ? m : 0, amp, c });
  }
  const notes: { at: number; m: number; len: number; score: number }[] = [];
  let i = 0;
  while (i < rows.length) {
    const m = rows[i].m;
    if (!m) {
      i++;
      continue;
    }
    let end = i + 1,
      count = 1,
      c = rows[i].c,
      hi = rows[i].amp;
    for (let j = i + 1; j < rows.length && j - end <= 2; j++) {
      const r = rows[j];
      if (r.m !== m) continue;
      if (j - i > 11 && r.amp > hi * 0.38 && r.amp > rows[j - 4].amp * 2.1)
        break;
      end = j + 1;
      count++;
      c += r.c;
      hi = Math.max(hi, r.amp);
    }
    if (count >= 5) {
      const at = Math.round((i * hop) / sr / step);
      const n = {
        at,
        m,
        len: Math.max(1, Math.round(((end - i) * hop + frame / 2) / sr / step)),
        score: c,
      };
      const last = notes.at(-1);
      if (!last || last.at !== at) notes.push(n);
      else if (n.score > last.score) notes[notes.length - 1] = n;
    }
    i = end;
  }
  for (let j = 1; j < notes.length; j++)
    notes[j - 1].len = Math.min(
      notes[j - 1].len,
      notes[j].at - notes[j - 1].at,
    );
  self.postMessage(notes);
};
