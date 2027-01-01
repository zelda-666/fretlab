import { useState, useRef, useEffect } from "react";
import {
  FileAudio,
  Play,
  Pause,
  Repeat,
  Download,
  Save,
  AudioLines,
  Undo2,
  Square,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";
import { Midi } from "@tonejs/midi";
import {
  range,
  useLocal,
  pitch,
  tuning,
  note,
  play,
  saveFile,
  wav,
  audio,
} from "./engine";
import { go } from "./navigation";
import { Board } from "./Guitar";
import { useTransport } from "./Studio";
type Found = { at: number; m: number; len: number; s: number };
type Draft = { title: string; bpm: number; notes: Found[]; size: number };
function pickString(m: number) {
  return tuning.findIndex((t) => m >= t && m - t <= 21);
}
function asTab(d: Draft) {
  const head = [
    d.title,
    "标准调弦 E A D G B E · " + d.bpm + " BPM · 4/4",
    "每格为八分音符。数字为品位，~ 表示延续。",
    "",
  ];
  for (let a = 0; a < d.size; a += 32) {
    head.push("第 " + (1 + a / 8) + " 小节起");
    for (let s = 0; s < 6; s++) {
      let str = note(tuning[s]) + " |";
      for (let x = a; x < Math.min(d.size, a + 32); x++) {
        const n = d.notes.find(
          (v) => v.s === s && x >= v.at && x < v.at + v.len,
        );
        str +=
          (n ? (x === n.at ? String(n.m - tuning[s]) : "~") : "").padStart(
            2,
            "-",
          ) +
          "-" +
          (x % 8 === 7 ? "|" : "");
      }
      head.push(str);
    }
    head.push("");
  }
  return head.join("\n");
}
export function Transcribe() {
  const [d, save] = useLocal<Draft>("ear-draft", {
    title: "",
    bpm: 90,
    notes: [],
    size: 8,
  });
  const [bpm, speed] = useState(String(d.bpm)),
    [from, a] = useState(0),
    [to, b] = useState(0),
    [rate, slow] = useState(1),
    [loop, repeat] = useState(false),
    [url, show] = useState(""),
    [name, title] = useState(""),
    [err, msg] = useState(""),
    [busy, wait] = useState(false),
    [time, tick] = useState(0),
    [undo, remember] = useState<Draft[]>([]);
  const taps = useRef<number[]>([]),
    clip = useRef(false);
  function tap() {
    const now = performance.now(),
      prev = taps.current.at(-1);
    if (!prev || now - prev > 2500) taps.current = [];
    const t = (taps.current = [...taps.current.slice(-7), now]);
    if (t.length > 1) {
      let val = Math.round((60000 * (t.length - 1)) / (now - t[0]) / rate);
      if (val >= 30 && val <= 220) speed(String(val));
    }
  }
  const file = useRef<AudioBuffer | null>(null),
    el = useRef<HTMLAudioElement>(null),
    mat = useRef<HTMLCanvasElement>(null),
    worker = useRef<Worker | null>(null);
  const { running, toggle, pos, stop } = useTransport(
    d.bpm,
    0,
    d.size - 1,
    loop,
    (x) => {
      const n = d.notes.find((n) => n.at === x);
      if (n) play(n.m, 0, 0, (0.94 * n.len * 30) / d.bpm);
    },
  );
  const n = d.notes.find((n) => n.at === pos),
    bar = Math.floor(pos / 8) * 8,
    total = file.current?.duration || 0;
  const active = d.notes.find((n) => pos >= n.at && pos < n.at + n.len);
  useEffect(
    () => () => {
      worker.current?.terminate();
      if (url) URL.revokeObjectURL(url);
    },
    [url],
  );
  useEffect(() => {
    if (el.current) el.current.playbackRate = rate;
  }, [rate, url]);
  useEffect(() => {
    const element = el.current;
    if (!element) return;
    const id = setInterval(() => {
      if (element.paused) return;
      const now = element.currentTime;
      tick(now);
      if ((clip.current || loop) && now >= to) {
        if (loop) element.currentTime = from;
        else {
          clip.current = false;
          element.pause();
        }
      }
    }, 40);
    return () => clearInterval(id);
  }, [from, to, loop, url]);
  useEffect(() => {
    if (!url || !mat.current || !file.current) return;
    const canvas = mat.current,
      c = canvas.getContext("2d")!,
      data = file.current.getChannelData(0);
    c.clearRect(0, 0, 1200, 124);
    for (let i = 0; i < 1200; i++) {
      let h = 0;
      for (
        let j = Math.floor((i * data.length) / 1200);
        j < ((i + 1) * data.length) / 1200;
        j += Math.max(1, Math.floor(data.length / 200000))
      )
        h = Math.max(h, Math.abs(data[j] || 0));
      h = Math.min(60, 1 + h * 74);
      c.fillStyle =
        (i * total) / 1200 >= from && (i * total) / 1200 < to
          ? "#ffae56"
          : "#686970";
      c.fillRect(i, 62 - h, 1, h * 2);
    }
  }, [from, to, url]);
  async function read(f: File) {
    if (f.size > 120 * 1024 * 1024) {
      msg("请先裁剪到 120 MB 以内。");
      return;
    }
    wait(true);
    stop(0);
    msg("正在读取音频…");
    el.current?.pause();
    try {
      const ctx = audio(),
        data = await ctx.decodeAudioData(await f.arrayBuffer());
      file.current = data;
      title(f.name.replace(/\.[^.]+$/, ""));
      show(URL.createObjectURL(f));
      a(0);
      b(Math.min(30, data.duration));
      tick(0);
      msg("");
    } catch {
      msg("浏览器无法解码此文件，请尝试 WAV 或 MP3。");
    } finally {
      wait(false);
    }
  }
  function commit(next: Draft) {
    remember((items) => [...items.slice(-18), d]);
    save(next);
  }
  async function detect() {
    if (!file.current) return;
    if (to - from < 0.15 || to - from > 90 || from < 0 || to > total + 0.001) {
      msg("选段需要在录音范围内，长度 0.15 至 90 秒。");
      return;
    }
    const tempo = Number(bpm);
    if (tempo < 30 || tempo > 220 || !Number.isFinite(tempo)) {
      msg("请输入 30 到 220 之间的速度。");
      return;
    }
    const size = Math.ceil(((to - from) * tempo) / 240) * 8;
    if (size > 512) {
      msg("选段超过 64 小节，请缩短范围。");
      return;
    }
    if (
      d.notes.length &&
      !confirm("识别成功会替换当前扒谱草稿。可以用撤销恢复。")
    )
      return;
    stop(0);
    el.current?.pause();
    wait(true);
    msg("正在本机识别音高…");
    try {
      const out = new OfflineAudioContext(
          1,
          Math.ceil((to - from) * 12000),
          12000,
        ),
        src = out.createBufferSource();
      src.buffer = file.current;
      src.connect(out.destination);
      src.start(0, from, to - from);
      const wave = (await out.startRendering()).getChannelData(0);
      const w = new Worker(new URL("./listen.worker.ts", import.meta.url), {
        type: "module",
      });
      worker.current = w;
      const detected = await new Promise<Found[]>((resolve, reject) => {
        w.onmessage = (e) => resolve(e.data);
        w.onerror = reject;
        w.postMessage({ wave, bpm: tempo }, [wave.buffer]);
      });
      const notes = detected
        .filter((n) => n.at < size)
        .map(({ m, at, len }) => ({
          m,
          at,
          len: Math.min(len, size - at),
          s: pickString(m),
        }));
      if (!notes.length) {
        msg(
          "没有找到稳定的吉他音高。请试试更清晰的单旋律片段，或直接点下方指板录入。",
        );
        return;
      }
      commit({ title: name, bpm: tempo, size, notes });
      msg("识别到 " + notes.length + " 个音 · 请对照原音校正起拍和品位。");
    } catch {
      msg("未能完成识别，请换一个较短的片段。");
    } finally {
      worker.current?.terminate();
      wait(false);
    }
  }
  function jump(x: number) {
    stop(x);
    const f = d.notes.find((n) => n.at === x);
    if (f) play(f.m);
  }
  function shift(delta: number) {
    if (!n) return;
    const at = pos + delta;
    if (at < 0 || at >= d.size || d.notes.some((x) => x.at === at)) return;
    const list = d.notes
      .map((x) => (x === n ? { ...n, at } : x))
      .sort((a, b) => a.at - b.at);
    commit({
      ...d,
      notes: list.map((x, j) => ({
        ...x,
        len: Math.min(x.len, (list[j + 1]?.at ?? d.size) - x.at),
      })),
    });
    stop(at);
  }
  function edit(m: number, s = pickString(m), len = n?.len || 1) {
    if (s < 0 || !m) return;
    stop(pos);
    play(m);
    const list = d.notes.filter((x) => x.at !== pos);
    const end = list.find((x) => x.at > pos)?.at ?? d.size;
    const notes = [...list, { at: pos, m, s, len: Math.min(len, end - pos) }]
      .sort((a, b) => a.at - b.at)
      .map((x, j, l) => ({
        ...x,
        len: Math.min(x.len, (l[j + 1]?.at ?? d.size) - x.at),
      }));
    commit({ ...d, title: d.title || name || "听写练习", notes });
  }
  function midi() {
    const m = new Midi();
    m.header.setTempo(d.bpm);
    const t = m.addTrack();
    t.instrument.number = 25;
    d.notes.forEach((x) =>
      t.addNote({
        midi: x.m,
        ticks: (x.at * m.header.ppq) / 2,
        durationTicks: (x.len * m.header.ppq) / 2,
      }),
    );
    saveFile(
      new Blob([new Uint8Array(m.toArray())], { type: "audio/midi" }),
      d.title + ".mid",
    );
  }
  function store() {
    const seq = range(d.size).map((i) => {
      const x = d.notes.find((u) => u.at === i);
      return x ? { m: [x.m], v: 0.8, len: x.len } : null;
    });
    const list = JSON.parse(localStorage.getItem("fl:projects") || "[]");
    list.unshift({
      id: Date.now().toString(36),
      title: d.title + " · 扒谱",
      updated: Date.now(),
      bpm: d.bpm,
      tracks: [{ inst: 0, vol: 0.8, pan: 0, mute: false, fx: 0, seq }],
    });
    try {
      localStorage.setItem("fl:projects", JSON.stringify(list));
      go(8);
    } catch {
      msg("保存失败，请先导出谱面。");
    }
  }
  return (
    <>
      <div className="row">
        <h1>音频扒谱</h1>
        <div className="spacer" />
        <small>音频只在本机处理，自动保存最近一份谱稿</small>
      </div>
      <section className="panel pad">
        <div className="row">
          <h2>
            <FileAudio className="gold" />
            {name || "导入你的录音"}
          </h2>
          <div className="spacer" />
          <button
            disabled={busy}
            onClick={async () => {
              wait(true);
              try {
                const sample = new OfflineAudioContext(2, 44100 * 5, 44100);
                const notes = tuning.toReversed();
                notes.forEach((m, i) => {
                  const t = 0.04 + i * 0.8,
                    source = sample.createOscillator(),
                    gain = sample.createGain();
                  source.frequency.value = 440 * 2 ** ((m - 69) / 12);
                  gain.gain.setValueAtTime(0.001, t);
                  gain.gain.exponentialRampToValueAtTime(0.45, t + 0.008);
                  gain.gain.exponentialRampToValueAtTime(0.001, t + 0.58);
                  source.connect(gain).connect(sample.destination);
                  source.start(t);
                  source.stop(t + 0.6);
                });
                await read(
                  new File(
                    [wav(await sample.startRendering())],
                    "六根空弦 · 75 BPM.wav",
                    { type: "audio/wav" },
                  ),
                );
                speed("75");
              } catch {
                msg("示例载入失败，请重试。");
              } finally {
                wait(false);
              }
            }}
          >
            试用空弦示例
          </button>
          <label className="btn">
            选择音频
            <input
              type="file"
              hidden
              disabled={busy}
              accept="audio/*,.m4a,.wav,.mp3"
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (f) read(f);
                e.target.value = "";
              }}
            />
          </label>
        </div>
        <p>
          适合独奏、单音吉他或清唱。先把起点对准第一拍，输入原曲速度，再生成六线谱。复杂和弦与多人合奏容易误判，生成后可逐音校正。
        </p>
        {url && (
          <>
            <div
              className="wave"
              onClick={(e) => {
                const rect = e.currentTarget.getBoundingClientRect();
                clip.current = false;
                const t = ((e.clientX - rect.left) * total) / rect.width;
                el.current!.currentTime = t;
                tick(t);
              }}
            >
              <canvas width="1200" height="124" ref={mat} />
              <i style={{ left: (time * 100) / total + "%" }} />
            </div>
            <audio
              controls
              ref={el}
              src={url}
              onPlay={() => stop(pos)}
              onSeeked={(e) => tick(e.currentTarget.currentTime)}
              onEnded={() => {
                if (loop) {
                  el.current!.currentTime = from;
                  el.current!.play();
                }
              }}
            />
            <div className="row">
              <button onClick={() => a(+el.current!.currentTime.toFixed(2))}>
                设为起点
              </button>
              <button
                onClick={() =>
                  b(Math.min(total, +el.current!.currentTime.toFixed(2)))
                }
              >
                设为终点
              </button>
              {[0.5, 0.75, 1].map((x) => (
                <button
                  key={x}
                  className={x === rate ? "on" : ""}
                  onClick={() => {
                    slow(x);
                    taps.current = [];
                  }}
                >
                  {x}×
                </button>
              ))}
              <button
                className={loop ? "on" : ""}
                onClick={() => repeat(!loop)}
              >
                <Repeat />
                循环
              </button>
              <button
                onClick={() => {
                  clip.current = true;
                  el.current!.currentTime = from;
                  el.current!.play();
                }}
              >
                <Play />
                听选段
              </button>
            </div>
            <div className="row">
              <label>
                起点（秒）{" "}
                <input
                  type="number"
                  min={0}
                  step=".01"
                  value={from}
                  onChange={(e) => a(+e.target.value)}
                />
              </label>
              <label>
                终点（秒）{" "}
                <input
                  type="number"
                  step=".01"
                  value={+to.toFixed(3)}
                  onChange={(e) => b(+e.target.value)}
                />
              </label>
              <label>
                BPM{" "}
                <input
                  type="number"
                  value={bpm}
                  onChange={(e) => speed(e.target.value)}
                />
              </label>
              <button onClick={tap}>跟拍测速</button>
              <button className="primary" disabled={busy} onClick={detect}>
                <AudioLines />
                识别并生成六线谱
              </button>
            </div>
            <small>
              随音乐连续点按「跟拍测速」四次可估算原速。每次可选 90
              秒以内。慢放仅改变试听速度，不改变识别结果。
            </small>
          </>
        )}
        {err && (
          <span className="gold" role="status">
            {err}
          </span>
        )}
      </section>
      <section className="panel pad">
        <div className="row">
          <h2>{d.title || "六线谱草稿"}</h2>
          <span>
            {d.bpm} BPM · {d.notes.length} 个音
          </span>
          <div className="spacer" />
          <button
            disabled={!d.notes.length}
            onClick={() => {
              el.current?.pause();
              toggle();
            }}
          >
            {running ? <Pause /> : <Play />}试听谱面
          </button>
          <button aria-label="停止谱面" onClick={() => stop(0)}>
            <Square />
          </button>
          <button className={loop ? "on" : ""} onClick={() => repeat(!loop)}>
            循环
          </button>
        </div>
        <div className="row">
          <button disabled={bar === 0} onClick={() => jump(bar - 8)}>
            <ChevronLeft />
          </button>
          第 {bar / 8 + 1} / {d.size / 8} 小节
          <button disabled={bar + 8 >= d.size} onClick={() => jump(bar + 8)}>
            <ChevronRight />
          </button>
          <div className="spacer" />
          <button
            disabled={!undo.length}
            onClick={() => {
              stop(0);
              save(undo.at(-1)!);
              remember(undo.slice(0, -1));
            }}
          >
            <Undo2 />
            撤销
          </button>
        </div>
        <div className="overflow">
          <div className="score transcript">
            <div>
              {tuning.map((m, i) => (
                <span key={i}>{note(m)}</span>
              ))}
            </div>
            {range(8).map((j) => {
              const x = bar + j,
                f = d.notes.find((n) => n.at <= x && n.at + n.len > x);
              return (
                <button
                  className={x === pos ? "cursor" : ""}
                  key={j}
                  aria-label={"第 " + (x + 1) + " 格"}
                  onClick={() => jump(x)}
                >
                  {tuning.map((t, i) => (
                    <span key={i}>
                      {f?.s === i && <b>{f.at === x ? f.m - t : "~"}</b>}
                    </span>
                  ))}
                  <small>{f && f.at === x ? pitch(f.m) : "·"}</small>
                </button>
              );
            })}
          </div>
        </div>
        <div className="row">
          <strong>
            {n
              ? pitch(n.m) +
                " · " +
                (n.s + 1) +
                " 弦 " +
                (n.m - tuning[n.s]) +
                " 品"
              : "第 " + (pos + 1) + " 格"}
          </strong>
          {n && (
            <>
              <button
                disabled={!pos || d.notes.some((x) => x.at === pos - 1)}
                onClick={() => shift(-1)}
              >
                前移
              </button>
              <button
                disabled={
                  pos === d.size - 1 || d.notes.some((x) => x.at === pos + 1)
                }
                onClick={() => shift(1)}
              >
                后移
              </button>
              <button disabled={n.m <= 40} onClick={() => edit(n.m - 1)}>
                降半音
              </button>
              <button disabled={n.m >= 85} onClick={() => edit(n.m + 1)}>
                升半音
              </button>
              <button onClick={() => edit(n.m, n.s, Math.max(1, n.len - 1))}>
                缩短
              </button>
              {n.len} 格
              <button onClick={() => edit(n.m, n.s, n.len + 1)}>延长</button>
              <button
                onClick={() =>
                  commit({ ...d, notes: d.notes.filter((t) => t.at !== pos) })
                }
              >
                删音
              </button>
            </>
          )}
        </div>
        <div className="boardwrap">
          <Board
            all
            litString={active?.s}
            offset={active && active.m - tuning[active.s] > 12 ? 9 : 0}
            lit={active ? [active.m] : []}
            onPick={(m, s) => edit(m, s)}
          />
        </div>
        <small>
          每格半拍，~ 为前音延续。先选谱格，再点指板添加或替换音符。导出 TXT
          可保留选好的弦位，MIDI 与工作室保存音高及时值。
        </small>
        <div className="row">
          <button
            disabled={!d.notes.length}
            onClick={() =>
              saveFile(
                new Blob([asTab(d)], { type: "text/plain;charset=utf-8" }),
                d.title + ".txt",
              )
            }
          >
            <Download />
            六线谱 TXT
          </button>
          <button disabled={!d.notes.length} onClick={midi}>
            <Download />
            MIDI
          </button>
          <button
            disabled={!d.notes.length}
            className="primary"
            onClick={store}
          >
            <Save />
            存到我的作品
          </button>
        </div>
      </section>
    </>
  );
}
