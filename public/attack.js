// Analyse 8 ms windows in the audio clock. Send times and levels, never samples.
class GuitarAttack extends AudioWorkletProcessor {
  constructor() {
    super();
    this.size = Math.round(sampleRate * 0.008);
    this.prev =
      this.power =
      this.edge =
      this.sum =
      this.change =
      this.n =
      this.frames =
        0;
    this.last = -1;
  }
  process(inputs) {
    const a = inputs[0][0];
    if (!a) return true;
    for (let j = 0; j < a.length; j++) {
      const x = a[j];
      this.sum += x * x;
      this.change += (x - this.prev) ** 2;
      this.prev = x;
      if (++this.n < this.size) continue;
      const rms = Math.sqrt(this.sum / this.n),
        edge = Math.sqrt(this.change / this.n);
      const time = currentTime + (j + 1 - this.n) / sampleRate;
      const rise =
        rms > this.power * 1.75 ||
        (edge > Math.max(0.00065, this.edge * 2.65) && rms > this.power * 1.08);
      if (rms > 0.005 && rise && time - this.last > 0.083 && this.frames > 12) {
        this.port.postMessage({ time });
        this.last = time;
      }
      if (this.frames++ % 8 === 0) this.port.postMessage({ level: rms });
      this.power = Math.max(rms, this.power * 0.9);
      this.edge = Math.max(edge, this.edge * 0.88);
      this.sum = this.change = this.n = 0;
    }
    return true;
  }
}
registerProcessor("guitar-attack", GuitarAttack);
