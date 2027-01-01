import { audio } from "./engine";
let installed: Promise<void> | undefined;
export async function listenAttacks(
  signal: AbortSignal,
  hit: (at: number) => void,
  level: (v: number) => void,
  lost: () => void,
) {
  const ctx = audio();
  if (!ctx.audioWorklet || !navigator.mediaDevices?.getUserMedia)
    throw Error("此浏览器无法使用麦克风跟练，请用 HTTPS 或本机地址打开。");
  installed ??= ctx.audioWorklet.addModule("./attack.js").catch((e) => {
    installed = undefined;
    throw e;
  });
  await installed;
  if (signal.aborted) return;
  const stream = await navigator.mediaDevices.getUserMedia({
    audio: {
      channelCount: 1,
      autoGainControl: false,
      noiseSuppression: false,
      echoCancellation: false,
    },
  });
  const tracks = stream.getTracks();
  let input: MediaStreamAudioSourceNode | undefined,
    node: AudioWorkletNode | undefined;
  function release() {
    for (const t of tracks) {
      t.onended = null;
      t.stop();
    }
    input?.disconnect();
    if (node) {
      node.disconnect();
      node.port.close();
    }
  }
  if (signal.aborted) {
    release();
    return;
  }
  signal.addEventListener("abort", release, { once: true });
  try {
    input = ctx.createMediaStreamSource(stream);
    node = new AudioWorkletNode(ctx, "guitar-attack", { numberOfOutputs: 0 });
    node.port.onmessage = (e) => {
      if (signal.aborted) return;
      if (e.data.time !== undefined) hit(e.data.time);
      else level(Math.min(1, e.data.level * 10));
    };
    for (const t of tracks) t.onended = lost;
    node.onprocessorerror = lost;
    input.connect(node);
  } catch (e) {
    release();
    throw e;
  }
}
