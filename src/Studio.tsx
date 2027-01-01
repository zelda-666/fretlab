import { useEffect, useState, useRef } from "react";
import { Midi } from "@tonejs/midi";
import {
  Play,
  Pause,
  Repeat,
  Square,
  Volume2,
  VolumeX,
  Plus,
  Minus,
  Download,
  Trash2,
  Undo2,
  Redo2,
  Save,
  Music2,
  Upload,
  Mic,
  Copy,
  ChevronRight,
  ChevronLeft,
} from "lucide-react";
import {
  audio,
  load,
  synth,
  saveFile,
  wav,
  range,
  play,
  note,
  pitch,
  tuning,
  chord,
  chords,
  useLocal,
  silence,
  instruments,
  pad,
  scales,
} from "./engine";
import { Board, Select } from "./Guitar";
import { usePitch } from "./Tools";
import { go } from "./navigation";
type Hit = { m: number[]; len: number; v: number; name?: string };
type Cell = Hit | null;
type Track = {
  inst: number;
  vol: number;
  pan: number;
  mute: boolean;
  fx: number;
  seq: Cell[];
};
type Project = {
  id: string;
  title: string;
  bpm: number;
  tracks: Track[];
  updated: number;
};
const make = (inst: number, len = 32): Track => ({
  inst,
  vol: 0.75,
  pan: 0,
  mute: false,
  fx: 0,
  seq: range(len).map(() => null),
});
const hit = (m: number | number[], len = 1, name?: string, v = 0.8): Hit => ({
  m: Array.isArray(m) ? m : [m],
  len,
  v,
  name,
});
function fresh(id: string): Project {
  return {
    id,
    title: "未命名作品",
    bpm: 90,
    tracks: [0, 3, 5].map((i) => make(i)),
    updated: Date.now(),
  };
}

const format = (h: Cell) => (h ? h.name || pitch(h.m[0]) : "·");
function sounds(t: Track, h: Hit, sec: number) {
  h.m.forEach((m, i) =>
    play(
      m,
      t.inst,
      i * 0.016,
      h.len * sec * 0.96,
      (h.v * t.vol) / Math.sqrt(h.m.length),
      t.pan,
      t.fx,
    ),
  );
}
export function useTransport(
  bpm: number,
  start: number,
  end: number,
  loop: boolean,
  onStep: (n: number) => void,
) {
  const [pos, seek] = useState(start),
    [running, set] = useState(false);
  const ref = useRef(onStep);
  ref.current = onStep;
  const place = useRef(pos);
  place.current = pos;
  useEffect(() => {
    if (!running) return;
    const sec = 30000 / bpm,
      origin = performance.now();
    let count = 0,
      timer = 0;
    let n =
      place.current < start || place.current > end ? start : place.current;
    function step() {
      if (n > end) {
        if (loop) n = start;
        else {
          set(false);
          seek(start);
          return;
        }
      }
      seek(n);
      ref.current(n++);
      count++;
      timer = window.setTimeout(
        step,
        Math.max(0, origin + count * sec - performance.now()),
      );
    }
    step();
    return () => clearTimeout(timer);
  }, [running, bpm, start, end, loop]);
  function toggle() {
    if (running) silence();
    else audio();
    set(!running);
  }
  function stop(n = start) {
    silence();
    set(false);
    seek(n);
  }
  return { running, toggle, pos, stop, seek };
}
async function exportTrack(p: Project, asMidi: boolean) {
  if (asMidi) {
    const midi = new Midi();
    midi.header.setTempo(p.bpm);
    midi.name = p.title;
    p.tracks.forEach((t, i) => {
      if (t.mute) return;
      const tr = midi.addTrack();
      tr.channel = t.inst === 5 ? 9 : i;
      tr.instrument.number = [25, 24, 27, 33, 0, 0][t.inst];
      tr.name = instruments[t.inst];
      t.seq.forEach((h, x) =>
        h?.m.forEach((m) =>
          tr.addNote({
            midi: m,
            velocity: Math.min(1, h.v * t.vol),
            ticks: (x * midi.header.ppq) / 2,
            durationTicks: (h.len * midi.header.ppq) / 2,
          }),
        ),
      );
    });
    saveFile(
      new Blob([new Uint8Array(midi.toArray())], { type: "audio/midi" }),
      p.title + ".mid",
    );
    return;
  }
  const sec = 30 / p.bpm,
    length = sec * (p.tracks[0].seq.length + 8) + 2;
  if (length > 480) throw Error("音频超过八分钟，请缩短后导出");
  const ctx = new OfflineAudioContext(2, Math.ceil(length * 44100), 44100),
    master = ctx.createDynamicsCompressor();
  master.connect(ctx.destination);
  await Promise.all(
    p.tracks.flatMap((t) =>
      t.seq.flatMap((h) => (h ? h.m.map((m) => load(m, t.inst)) : [])),
    ),
  );
  p.tracks.forEach((t) => {
    if (!t.mute)
      t.seq.forEach((h, x) =>
        h?.m.forEach((m, i) =>
          synth(
            ctx,
            master,
            m,
            t.inst,
            x * sec + i * 0.016,
            h.len * sec * 0.96,
            (h.v * t.vol) / Math.sqrt(h.m.length),
            t.pan,
            t.fx,
          ),
        ),
      );
  });
  saveFile(wav(await ctx.startRendering()), p.title + ".wav");
}
function Exporter({ project }: { project: Project }) {
  const [progress, set] = useState("");
  async function run(mid: boolean) {
    set("正在导出…");
    try {
      await exportTrack(project, mid);
      set("");
    } catch (e) {
      set("");
      alert("导出失败。" + e);
    }
  }
  return (
    <>
      {progress ? (
        <span>{progress}</span>
      ) : (
        <>
          <button onClick={() => run(true)}>
            <Download />
            MIDI
          </button>
          <button onClick={() => run(false)}>
            <Download />
            WAV
          </button>
        </>
      )}
    </>
  );
}
export function Studio({ projectId }: { projectId: string }) {
  const [library, save] = useLocal<Project[]>("projects", []);
  const [p, update] = useLocal<Project>("draft", fresh("draft"));
  const [idx, choose] = useState(0),
    [bar, show] = useState(0),
    [loop, repeat] = useState(false),
    [single, solo] = useState(-1),
    [reg, octave] = useState(4),
    [len, dur] = useState(2),
    [vel, loud] = useState(0.8),
    [auto, advance] = useState(true),
    [mode, change] = useState(0),
    [msg, notify] = useState("");
  const past = useRef<Project[]>([]),
    future = useRef<Project[]>([]);
  const track = p.tracks[idx],
    size = p.tracks[0].seq.length,
    bars = size / 8;
  const { running, toggle, pos, stop, seek } = useTransport(
    p.bpm,
    0,
    size - 1,
    loop,
    (n) => {
      show(Math.floor(n / 8));
      p.tracks.forEach((t, j) => {
        const h = t.seq[n];
        if (h && !t.mute && (single === -1 || single === j))
          sounds(t, h, 30 / p.bpm);
      });
    },
  );
  useEffect(() => {
    if (projectId === "new") update(fresh("draft"));
    else {
      const found = library.find((a) => a.id === projectId);
      if (found) update(found);
    }
    if (projectId) history.replaceState(null, "", "#7/");
  }, []);
  function drag(from: string, to: number) {
    const parts = from.match(/^fl-note-(\d+)-(\d+)$/);
    if (!parts) return;
    const j = Number(parts[1]),
      x = Number(parts[2]);
    const t = p.tracks[j];
    if (!t || !t.seq[x] || x === to) return;
    const seq = t.seq.slice();
    [seq[x], seq[to]] = [seq[to], seq[x]];
    work({
      ...p,
      tracks: p.tracks.map((v, i) => (i === j ? { ...v, seq } : v)),
    });
    choose(j);
    move(to);
  }
  const work = (q: Project) => {
    past.current.push(p);
    past.current = past.current.slice(-60);
    future.current = [];
    update(q);
    notify("");
  };
  function patch(part: Partial<Track>) {
    work({
      ...p,
      tracks: p.tracks.map((t, i) => (i === idx ? { ...t, ...part } : t)),
    });
  }
  function insert(h: Cell) {
    let seq = [...track.seq];
    seq[pos] = h;
    patch({ seq });
    if (h) {
      sounds(track, h, 30 / p.bpm);
      if (auto && !running) {
        const next = Math.min(pos + h.len, size - 1);
        seek(next);
        show(Math.floor(next / 8));
      }
    }
  }
  function move(n: number) {
    stop(n);
    show(Math.floor(n / 8));
  }
  function rollback(redo = false) {
    const a = redo ? future : past,
      b = redo ? past : future;
    const q = a.current.pop();
    if (q) {
      b.current.push(p);
      update(q);
      choose(0);
      solo(-1);
      move(0);
    }
  }
  function persist(copy = false) {
    const id = copy || p.id === "draft" ? Date.now().toString(36) : p.id;
    const obj = {
      ...p,
      id,
      updated: Date.now(),
      title: p.title.trim() || "未命名作品",
    };
    save([obj, ...library.filter((a) => a.id !== id)]);
    update(obj);
    notify("已保存到我的作品");
  }
  const drum = track.inst === 5,
    current = track.seq[pos];
  const selected = drum ? [] : current?.m || [];
  return (
    <>
      <div className="row">
        <input
          className="titleInput"
          aria-label="作品名称"
          value={p.title}
          maxLength={40}
          onChange={(e) => {
            update({ ...p, title: e.target.value });
            notify("");
          }}
        />
        <div className="spacer" />
        <small>{msg || "草稿自动保存"}</small>
        <button onClick={() => persist(true)}>另存为</button>
        <button className="primary" onClick={() => persist()}>
          <Save />
          保存作品
        </button>
      </div>
      <section className="panel pad">
        <div className="row">
          <button className="primary" onClick={toggle}>
            {running ? <Pause /> : <Play />}
            {running ? "暂停" : "播放"}
          </button>
          <button onClick={() => move(0)} aria-label="回到开头">
            <Square />
          </button>
          <button
            aria-label="循环"
            className={loop ? "on" : ""}
            onClick={() => repeat(!loop)}
          >
            <Repeat />
          </button>
          <label>
            BPM　
            <input
              type="number"
              min="30"
              max="240"
              key={p.bpm}
              defaultValue={p.bpm}
              onKeyDown={(e) => {
                if (e.key === "Enter") e.currentTarget.blur();
              }}
              onBlur={(e) => {
                const bpm = Math.min(
                  240,
                  Math.max(30, Math.round(+e.target.value)),
                );
                e.target.value = String(bpm);
                if (bpm !== p.bpm) work({ ...p, bpm });
              }}
            />
          </label>
          <button
            title="撤销"
            disabled={!past.current.length}
            onClick={() => rollback()}
          >
            <Undo2 />
          </button>
          <button
            title="重做"
            disabled={!future.current.length}
            onClick={() => rollback(true)}
          >
            <Redo2 />
          </button>
          <div className="spacer" />
          <Exporter project={p} />
        </div>
        <div className="row">
          <button disabled={!bar} onClick={() => move((bar - 1) * 8)}>
            <ChevronLeft />
          </button>
          <b>
            第 {bar + 1} / {bars} 小节
          </b>
          <button
            disabled={bar === bars - 1}
            onClick={() => move((bar + 1) * 8)}
          >
            <ChevronRight />
          </button>
          <button
            disabled={bars >= 64}
            onClick={() => {
              work({
                ...p,
                tracks: p.tracks.map((t) => ({
                  ...t,
                  seq: [...t.seq, ...t.seq.slice(bar * 8, bar * 8 + 8)],
                })),
              });
              move(size);
            }}
          >
            <Copy />
            复制到末尾
          </button>
          <button
            disabled={bars >= 64}
            onClick={() => {
              work({
                ...p,
                tracks: p.tracks.map((t) => ({
                  ...t,
                  seq: [...t.seq, ...make(0, 8).seq],
                })),
              });
              move(size);
            }}
          >
            <Plus />
            小节
          </button>
          <button
            disabled={bars === 1}
            onClick={() => {
              work({
                ...p,
                tracks: p.tracks.map((t) => ({
                  ...t,
                  seq: t.seq.filter((_, k) => Math.floor(k / 8) !== bar),
                })),
              });
              move(0);
            }}
          >
            <Minus />
            小节
          </button>
        </div>
        <div className="overflow">
          <div className="arranger">
            <span>4 / 4</span>
            {range(8).map((k) => (
              <small key={k}>{k % 2 ? "&" : 1 + k / 2}</small>
            ))}
            {p.tracks.map((t, j) => (
              <div key={j} className="track">
                <button
                  className={idx === j ? "on" : ""}
                  onClick={() => choose(j)}
                >
                  {pad(j + 1)}　{instruments[t.inst]}{" "}
                  {t.mute ? " · 静音" : single === j ? " · 独奏" : ""}
                </button>
                {range(8).map((k) => {
                  const x = bar * 8 + k,
                    h = t.seq[x];
                  return (
                    <button
                      key={k}
                      draggable={!!h}
                      onDragStart={(e) =>
                        e.dataTransfer.setData(
                          "text/plain",
                          "fl-note-" + j + "-" + x,
                        )
                      }
                      onDragOver={(e) => e.preventDefault()}
                      onDrop={(e) => {
                        e.preventDefault();
                        drag(e.dataTransfer.getData("text/plain"), x);
                      }}
                      className={
                        (idx === j && pos === x
                          ? "on "
                          : pos === x
                            ? "pointer "
                            : "") + (h ? "occupied" : "")
                      }
                      onClick={() => {
                        choose(j);
                        move(x);
                        if (h) sounds(t, h, 30 / p.bpm);
                      }}
                    >
                      {format(h)}
                    </button>
                  );
                })}
              </div>
            ))}
          </div>
        </div>
        <div className="row">
          <Select
            label="乐器"
            value={track.inst}
            change={(inst) => patch({ inst })}
            items={instruments}
          />
          <button
            className={track.mute ? "on" : ""}
            onClick={() => patch({ mute: !track.mute })}
          >
            {track.mute ? <VolumeX /> : <Volume2 />}静音
          </button>
          <button
            className={idx === single ? "on" : ""}
            onClick={() => solo(idx === single ? -1 : idx)}
          >
            独奏
          </button>
          {(["vol", "pan", "fx"] as const).map((k, i) => (
            <label key={k}>
              {["音量", "声像", "延迟"][i]}{" "}
              <input
                aria-label={k}
                type="range"
                min={i === 1 ? -1 : 0}
                max={1}
                step={0.05}
                value={track[k]}
                onChange={(e) => patch({ [k]: +e.target.value })}
              />
            </label>
          ))}
          <div className="spacer" />
          <button
            disabled={p.tracks.length >= 8}
            onClick={() => {
              choose(p.tracks.length);
              work({ ...p, tracks: [...p.tracks, make(4, size)] });
            }}
          >
            <Plus />
            音轨
          </button>
          <button
            aria-label="删除音轨"
            disabled={p.tracks.length === 1}
            onClick={() => {
              if (confirm("删除当前音轨？")) {
                choose(0);
                solo(-1);
                work({ ...p, tracks: p.tracks.filter((_, j) => j !== idx) });
              }
            }}
          >
            <Trash2 />
          </button>
        </div>
      </section>
      <section className="panel pad">
        <div className="row">
          <h2>写入第 {(pos % 8) + 1} 格</h2>
          <Select
            label="音长"
            value={len - 1}
            items={range(8).map((k) => k + 1 + " 格")}
            change={(x) => dur(x + 1)}
          />
          <label>
            力度{" "}
            <input
              type="range"
              min=".1"
              max="1"
              step=".1"
              value={vel}
              onChange={(e) => loud(+e.target.value)}
            />
          </label>
          <label>
            <input
              type="checkbox"
              checked={auto}
              onChange={() => advance(!auto)}
            />
            自动前进
          </label>
          <button onClick={() => insert(null)}>清除该格</button>
        </div>
        {drum ? (
          <div className="row">
            {["底鼓", "军鼓", "踩镲"].map((s, j) => (
              <button
                key={s}
                onClick={() => insert(hit([36, 38, 42][j], 1, s, vel))}
              >
                {s}
              </button>
            ))}
          </div>
        ) : (
          <>
            <div className="tabs">
              {["指板输入", "音名输入", "添加和弦"].map((x, j) => (
                <button
                  key={x}
                  className={mode === j ? "on" : ""}
                  onClick={() => change(j)}
                >
                  {x}
                </button>
              ))}
            </div>
            {mode === 0 ? (
              <div className="boardwrap">
                <Board
                  all
                  lit={selected}
                  onPick={(m) => insert(hit(m, len, undefined, vel))}
                />
              </div>
            ) : mode === 1 ? (
              <div className="row">
                <Select
                  label="八度"
                  value={reg - 1}
                  items={range(6).map((j) => "八度 " + (j + 1))}
                  change={(x) => octave(x + 1)}
                />
                {range(12).map((j) => (
                  <button
                    key={j}
                    onClick={() =>
                      insert(hit((reg + 1) * 12 + j, len, undefined, vel))
                    }
                  >
                    {note(j)}
                  </button>
                ))}
              </div>
            ) : (
              <div className="row">
                {chords.map((c) => (
                  <button
                    key={c}
                    onClick={() => insert(hit(chord(c).notes, len, c, vel))}
                  >
                    {c}
                  </button>
                ))}
              </div>
            )}
          </>
        )}
        <p>
          每格为半拍。先选音轨和起始格，再点音符写入。拖动音符可以交换位置。音长与力度作用于新写入的音。试听独奏仅在编辑时生效，导出会保留所有未静音音轨。
        </p>
      </section>
      {!drum && (
        <Notation seq={track.seq} pos={pos} move={move} start={bar * 8} />
      )}
    </>
  );
}
export function LibraryPage() {
  const [library, save] = useLocal<Project[]>("projects", []);
  return (
    <>
      <div className="row">
        <h1>我的作品</h1>
        <div className="spacer" />
        <button onClick={() => go(7)}>返回草稿</button>
        <button
          className="primary"
          onClick={() => {
            if (
              !localStorage.getItem("fl:draft") ||
              confirm("新建会替换当前草稿，请先保存需要保留的作品。")
            )
              go(7, "new");
          }}
        >
          <Plus />
          新建作品
        </button>
      </div>
      {library.length ? (
        library.map((p) => (
          <section key={p.id} className="panel pad">
            <div className="row">
              <h2>{p.title}</h2>
              <small>
                {p.bpm} BPM · {p.tracks.length} 轨 ·{" "}
                {new Date(p.updated).toLocaleString()}
              </small>
              <div className="spacer" />
              <button
                onClick={() => {
                  if (confirm("载入作品会替换当前草稿，继续吗？")) go(7, p.id);
                }}
              >
                编辑
              </button>
              <Exporter project={p} />
              <button
                title="删除作品"
                onClick={() => {
                  if (confirm("确定删除 " + p.title + "？"))
                    save(library.filter((a) => a.id !== p.id));
                }}
              >
                <Trash2 />
              </button>
            </div>
          </section>
        ))
      ) : (
        <section className="panel pad center">
          <Music2 />
          <h2>这里会收纳你保存的作品</h2>
          <button className="primary" onClick={() => go(7)}>
            打开创作工作室
          </button>
        </section>
      )}
    </>
  );
}
function Notation({
  seq,
  pos,
  move,
  start,
}: {
  seq: Cell[];
  pos: number;
  move: (n: number) => void;
  start: number;
}) {
  const [type, select] = useState(0);
  return (
    <section className="panel pad">
      <div className="row">
        <h2>第 {1 + Math.floor(start / 8)} 小节</h2>
        <div className="spacer" />
        <div className="tabs">
          {["六线谱", "简谱", "五线谱"].map((s, j) => (
            <button
              key={s}
              className={j === type ? "on" : ""}
              onClick={() => select(j)}
            >
              {s}
            </button>
          ))}
        </div>
      </div>
      <div className="overflow">
        <div className={"score score" + type}>
          <div>
            {type === 0
              ? tuning.map((m, i) => <span key={i}>{note(m)}</span>)
              : type === 1
                ? "1=C"
                : "𝄞"}
          </div>
          {seq.slice(start, start + 8).map((h, i) => {
            const ms = h?.m || [],
              tabs: Record<number, number> = {};
            ms.slice()
              .sort((a, b) => b - a)
              .forEach((m) => {
                const s = tuning.findIndex(
                  (n, s) => m >= n && m - n <= 21 && tabs[s] === undefined,
                );
                if (s !== -1) tabs[s] = m - tuning[s];
              });
            const m = ms.at(-1) ?? 60,
              degree = [0, 0, 1, 1, 2, 3, 3, 4, 4, 5, 5, 6][m % 12],
              sharp = note(m).includes("♯");
            const y = 92 - (degree + (Math.floor(m / 12) - 5) * 7 + 5) * 5;
            return (
              <button
                key={i}
                className={pos === start + i ? "cursor" : ""}
                onClick={() => move(start + i)}
                title={ms.map(pitch).join(" ")}
              >
                {type === 0 ? (
                  tuning.map((_, s) => (
                    <span key={s}>
                      {tabs[s] !== undefined && <b>{tabs[s]}</b>}
                    </span>
                  ))
                ) : type === 1 ? (
                  h ? (
                    <b>
                      {sharp ? "♯" : ""}
                      {degree + 1}
                      <sup>
                        {m >= 72 ? "•".repeat(Math.floor((m - 60) / 12)) : ""}
                      </sup>
                      <sub>
                        {m < 60 ? "•".repeat(Math.ceil((60 - m) / 12)) : ""}
                      </sub>
                    </b>
                  ) : (
                    "·"
                  )
                ) : (
                  <svg
                    viewBox="0 0 48 135"
                    width="100%"
                    height="135"
                    preserveAspectRatio="none"
                  >
                    {range(5).map((j) => (
                      <path
                        key={j}
                        d={"M0 " + (92 - 10 * j) + "h48"}
                        stroke="#777"
                      />
                    ))}
                    {h && (
                      <g fill="currentColor" stroke="currentColor">
                        {range(5).map((j) => {
                          const yy = y > 92 ? 102 + 10 * j : 42 - 10 * j;
                          return (
                            (y > 92 ? y >= yy : y <= yy) && (
                              <path key={j} d={"M13 " + yy + "h22"} />
                            )
                          );
                        })}
                        <ellipse cx="24" cy={y} rx="5" ry="4" />
                        <path
                          d={
                            "M" +
                            (y > 70 ? 29 : 19) +
                            " " +
                            y +
                            "v" +
                            (y > 70 ? -24 : 24)
                          }
                        />
                        {sharp && (
                          <text x="5" y={y + 5} stroke="none">
                            ♯
                          </text>
                        )}
                      </g>
                    )}
                  </svg>
                )}
                <small>{h ? h.len + " 格" : ""}</small>
              </button>
            );
          })}
        </div>
      </div>
      <small>
        {type === 0
          ? "标准调弦 · 按可用琴弦自动分配把位，超出音域的音不显示。"
          : type === 1
            ? "固定 1=C，和弦显示最后一个音。"
            : "吉他高音谱表，记谱比实音高八度，和弦显示最后一个音。"}{" "}
        每格半拍，格数为时值。
      </small>
    </section>
  );
}
const drills = [
  { title: "单弦相邻半音", ms: range(8).map((i) => 64 + i) },
  {
    title: "C 自然大调上行",
    ms: [...scales["自然大调"], 12].map((i) => 48 + i),
  },
  { title: "A 小调五声定位", ms: scales["小调五声"].map((i) => 57 + i) },
  { title: "C 和弦逐弦检查", ms: chord("C").notes },
];
function drill(n: number) {
  const d = drills[n];
  return {
    title: d.title,
    seq: range(16).map((i) =>
      i % 2 === 0 && i / 2 < d.ms.length ? hit(d.ms[i / 2], 2) : null,
    ),
    bpm: 72,
  };
}
type Sheet = ReturnType<typeof drill>;
async function readFile(file: File) {
  const bytes = await file.arrayBuffer(),
    notes: { at: number; m: number; len: number }[] = [];
  let bpm = 90;
  if (/\.midi?$/i.test(file.name)) {
    const parsed = new Midi(bytes);
    bpm = parsed.header.tempos[0]?.bpm || 90;
    parsed.tracks
      .filter((t) => t.channel !== 9)
      .forEach((t) =>
        t.notes.forEach((a) =>
          notes.push({
            at: (a.ticks * 2) / parsed.header.ppq,
            m: a.midi,
            len: (a.durationTicks * 2) / parsed.header.ppq,
          }),
        ),
      );
  } else {
    const { importer } = await import("@coderline/alphatab/core");
    const song = importer.ScoreLoader.loadScoreFromBytes(new Uint8Array(bytes));
    bpm = song.tempo || 90;
    const staff = song.tracks.find((t) => !t.staves[0]?.isPercussion)
      ?.staves[0];
    staff?.bars.forEach((b) =>
      b.voices.forEach((v) =>
        v.beats.forEach((bt) =>
          bt.notes.forEach((n) =>
            notes.push({
              at: bt.absolutePlaybackStart / 480,
              m: n.realValue,
              len: bt.playbackDuration / 480,
            }),
          ),
        ),
      ),
    );
  }
  if (
    !notes.length ||
    notes.some((a) => a.at > 12000 || !Number.isFinite(a.at))
  )
    throw Error();
  const seq: Cell[] = range(
    (Math.floor(Math.max(...notes.map((x) => Math.round(x.at))) / 8) + 1) * 8,
  ).map(() => null);
  for (const a of notes) {
    const x = Math.max(0, Math.round(a.at)),
      h = seq[x];
    if (h) {
      if (!h.m.includes(a.m)) h.m.push(a.m);
    } else seq[x] = hit(a.m, Math.max(1, Math.round(a.len)));
  }
  return {
    title: file.name,
    seq,
    bpm: Math.max(30, Math.min(240, Math.round(bpm))),
  };
}
export function Score() {
  const [sheet, change] = useState<Sheet>(drill(0)),
    [loop, repeat] = useState(false),
    [a, left] = useState(0),
    [b, right] = useState(sheet.seq.length - 1),
    [i, choose] = useState(0),
    [err, fail] = useState("");
  const { seq, bpm } = sheet;
  const { running, toggle, pos, stop } = useTransport(bpm, a, b, loop, (n) => {
    const h = seq[n];
    if (h) sounds(make(0, 0), h, 30 / bpm);
  });
  const { on, toggle: mic, m, state } = usePitch(),
    [count, add] = useState(0),
    [ended, done] = useState(false);
  function open(s: Sheet) {
    mic(false);
    stop(0);
    left(0);
    right(s.seq.length - 1);
    change(s);
    fail("");
    done(false);
  }
  function jump(n: number) {
    if (on) mic(false);
    stop(n);
    const h = seq[n];
    if (h && !on) sounds(make(0, 0), h, 30 / bpm);
  }
  const goal = seq[pos]?.m[0];
  useEffect(() => {
    if (!on || m !== goal) return;
    const id = setTimeout(() => {
      const next = seq.findIndex((h, j) => j > pos && j <= b && h);
      add((c) => c + 1);
      if (next < 0) {
        mic(false);
        done(true);
      } else stop(next);
    }, 180);
    return () => clearTimeout(id);
  }, [on, m, pos, goal, b]);
  return (
    <>
      <h1>曲谱中心</h1>
      <section className="panel pad">
        <div className="row">
          <Select
            label="练习曲"
            items={[
              ...drills.map((d) => d.title),
              ...(i === drills.length ? [sheet.title] : []),
            ]}
            value={i}
            change={(v) => {
              choose(v);
              open(drill(v));
            }}
          />
          <label className="btn">
            <Upload />
            导入曲谱
            <input
              hidden
              type="file"
              accept=".mid,.midi,.gp,.gp3,.gp4,.gp5,.gpx,.xml,.musicxml,.mxl"
              onChange={async (e) => {
                const file = e.target.files?.[0];
                if (!file) return;
                fail("读取中…");
                try {
                  const s = await readFile(file);
                  choose(drills.length);
                  open(s);
                } catch {
                  fail(
                    "无法解析，请使用有音符的 MIDI、Guitar Pro 或 MusicXML 文件。",
                  );
                }
                e.target.value = "";
              }}
            />
          </label>
          <div className="spacer" />
          <button
            className={on ? "on" : ""}
            onClick={() => {
              if (on) {
                mic(false);
                return;
              }
              const first = seq.findIndex((v, j) => j >= a && j <= b && v);
              if (first === -1) {
                fail("该区间没有音符");
                return;
              }
              add(0);
              done(false);
              stop(first);
              mic(true);
            }}
          >
            <Mic />
            {on ? "停止跟弹" : "单音跟弹"}
          </button>
        </div>
        <small>
          支持 MIDI、Guitar Pro 和 MusicXML，按八分音符近似对齐。MIDI
          合并非鼓轨，其他格式读取首条旋律谱表，统一按 4/4 展示。
        </small>
        {err && <p>{err}</p>}
        <div className="row">
          <button className="primary" disabled={on} onClick={toggle}>
            {running ? <Pause /> : <Play />}
            {running ? "暂停" : "播放"}
          </button>
          <button aria-label="停止" onClick={() => stop()}>
            <Square />
          </button>
          <input
            aria-label="曲谱速度"
            type="range"
            min="30"
            max="240"
            value={bpm}
            onChange={(e) => change({ ...sheet, bpm: +e.target.value })}
          />
          {bpm} BPM
          <button className={loop ? "on" : ""} onClick={() => repeat(!loop)}>
            <Repeat />
            循环
          </button>
          <button
            onClick={() => {
              left(pos);
              if (pos > b) right(seq.length - 1);
            }}
          >
            A · {a + 1}
          </button>
          <button
            onClick={() => {
              right(pos);
              if (pos < a) left(0);
            }}
          >
            B · {b + 1}
          </button>
          <button
            onClick={() => {
              left(0);
              right(seq.length - 1);
              repeat(false);
            }}
          >
            全曲
          </button>
        </div>
        <div className="row">
          <button disabled={!pos} onClick={() => jump(pos - 1)}>
            <ChevronLeft />
          </button>
          <input
            aria-label="曲谱位置"
            style={{ flex: 1 }}
            type="range"
            min={0}
            max={seq.length - 1}
            value={pos}
            onChange={(e) => jump(+e.target.value)}
          />
          {pos + 1} / {seq.length}
          <button
            disabled={pos === seq.length - 1}
            onClick={() => jump(pos + 1)}
          >
            <ChevronRight />
          </button>
        </div>
        {on ? (
          <p className="gold">
            请弹 {goal ? pitch(goal) : "—"}　检测 {m ? pitch(m) : "—"}　通过{" "}
            {count} 个音
          </p>
        ) : ended ? (
          <p>已完成，共 {count} 个音。</p>
        ) : state.includes("不可用") ? (
          <p>{state}</p>
        ) : (
          <small>
            选中起点后点 A，选中终点后点 B。跟弹只检查每格第一个音的音高。
          </small>
        )}
      </section>
      <Notation
        seq={seq}
        pos={pos}
        start={Math.floor(pos / 8) * 8}
        move={jump}
      />
      <section className="panel boardwrap">
        <Board lit={seq[pos]?.m || []} flash={pos} />
      </section>
    </>
  );
}
