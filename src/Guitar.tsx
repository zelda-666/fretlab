import { lazy, Suspense, useEffect, useRef, useState } from "react";
import {
  Guitar as Icon,
  Volume2,
  VolumeX,
  Maximize2,
  Minimize2,
  ChevronDown,
  Plus,
  ArrowDown,
  ArrowUp,
  AudioLines,
  Music2,
  RotateCcw,
} from "lucide-react";
import {
  chord,
  chords,
  tuning,
  note,
  pitch,
  range,
  play,
  warm,
  instruments,
  setVolume,
  config,
  useLocal,
  locate,
} from "./engine";

const Model = lazy(() => import("./Model"));
export function Select({
  value,
  items,
  change,
  label,
}: {
  value: number;
  items: string[];
  change: (x: number) => void;
  label: string;
}) {
  return (
    <label className="select">
      {items[value]} <ChevronDown size={14} />
      <select
        aria-label={label}
        value={value}
        onChange={(e) => change(+e.target.value)}
      >
        {items.map((a, i) => (
          <option key={i} value={i}>
            {a}
          </option>
        ))}
      </select>
    </label>
  );
}
function wood(canvas: HTMLCanvasElement) {
  const w = 1800,
    h = 340;
  canvas.width = w;
  canvas.height = h;
  const c = canvas.getContext("2d")!;
  let seed = 22;
  const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const gr = c.createLinearGradient(0, 0, 0, h);
  [
    "#251414",
    "#533023",
    "#39221a",
    "#4a2c20",
    "#2f1d17",
    "#47291e",
    "#271914",
  ].forEach((x, i) => gr.addColorStop(i / 6, x));
  c.fillStyle = gr;
  c.fillRect(0, 0, w, h);
  for (let i = 0; i < 6800; i++) {
    let y = rand() * h,
      x = rand() * w,
      r = rand() ** 3 * 720 + 4;
    c.beginPath();
    c.moveTo(x, y);
    c.bezierCurveTo(
      x + r * 0.26,
      y - 3,
      x + r * 0.66,
      y + 4,
      x + r,
      y + rand() * 4,
    );
    c.lineWidth = rand() * 1.7;
    c.strokeStyle =
      rand() < 0.46
        ? "rgba(11,2,1," + rand() * 0.56 + ")"
        : "rgba(223,157,98," + rand() * 0.26 + ")";
    c.stroke();
  }
  const pat = c.getImageData(0, 0, w, h);
  for (let i = 0; i < pat.data.length; i += 4) {
    const a = rand() * 14 - 7;
    for (let k = 0; k < 3; k++) pat.data[i + k] += a;
  }
  c.putImageData(pat, 0, 0);
}
const ends = range(13).map((f) => 200 * (1 - 2 ** (-f / 12)));
type BoardProps = {
  voicing?: number;
  name?: string;
  capo?: number;
  scale?: number[];
  onPick?: (m: number, s: number, f: number) => void;
  lit?: number[];
  litString?: number;
  flash?: number;
  all?: boolean;
  mirror?: boolean;
  offset?: number;
};
export function Board({
  voicing = 0,
  name,
  capo = 0,
  scale,
  onPick,
  lit = [],
  litString,
  flash = 0,
  all,
  mirror,
  offset = 0,
}: BoardProps) {
  const mat = useRef<HTMLCanvasElement>(null);
  const [recent, set] = useState(-1);
  const timer = useRef(0),
    last = useRef(-1);
  useEffect(() => {
    if (mat.current) wood(mat.current);
    return () => clearTimeout(timer.current);
  }, []);
  const { pos, fingers } = chord(name || "C", voicing);
  const hit = (s: number, f: number) => {
    const id = s * 100 + f;
    if (last.current === id) return;
    last.current = id;
    set(id);
    clearTimeout(timer.current);
    timer.current = window.setTimeout(() => set(-1), 470);
    if (onPick) onPick(tuning[s] + f + capo, s, f);
    else play(tuning[s] + f + capo);
  };
  const off = offset;
  return (
    <div
      className={"plank " + (mirror ? "mirror" : "")}
      onPointerDown={(e) => {
        if (
          e.target instanceof Element &&
          e.target.hasPointerCapture(e.pointerId)
        )
          e.target.releasePointerCapture(e.pointerId);
        last.current = -1;
        const t = (e.target as HTMLElement).closest<HTMLElement>("[data-s]");
        if (t) hit(+t.dataset.s!, +t.dataset.f!);
      }}
      onPointerMove={(e) => {
        if (e.buttons !== 1) return;
        const t = document
          .elementFromPoint(e.clientX, e.clientY)
          ?.closest<HTMLElement>("[data-s]");
        if (t && e.currentTarget.contains(t)) hit(+t.dataset.s!, +t.dataset.f!);
      }}
      onPointerUp={() => (last.current = -1)}
      onPointerCancel={() => (last.current = -1)}
    >
      <div className="bodywood">
        <div className="rosette" />
      </div>
      <div className="neck">
        <canvas ref={mat} />
        <div className="nut" />
        {ends.slice(1).map((right, j) => {
          const f = j + 1 + off;
          return (
            <div
              key={f}
              className="fret"
              style={{ left: ends[j] + "%", width: right - ends[j] + "%" }}
            >
              <span>{f}</span>
              {[3, 5, 7, 9, 15, 17, 19, 21].includes(f) && <i />}
              {f % 12 === 0 && (
                <>
                  <i style={{ top: "32%" }} />
                  <i style={{ top: "68%" }} />
                </>
              )}
            </div>
          );
        })}
        {tuning.map((n, s) => {
          const fLit = lit.find((m) =>
            name
              ? pos[s] >= 0 && m === n + pos[s] + capo
              : (litString ?? locate(m - capo).s) === s,
          );
          const shaking = Math.floor(recent / 100) === s || fLit !== undefined;
          return (
            <div
              className="stringrow"
              style={{ top: (s * 100) / 6 + "%" }}
              key={s}
            >
              <div
                key={shaking ? flash + ":" + recent : "z"}
                className={"wire " + (shaking ? "vib" : "")}
                style={{ height: [1.2, 1.6, 2, 2.65, 3.2, 3.8][s] }}
              />
              <button
                className={"openNote " + (shaking ? "struck" : "")}
                title={s + 1 + " 弦空弦"}
                data-s={s}
                data-f={0}
                onClick={(e) => {
                  if (!e.detail) hit(s, 0);
                  last.current = -1;
                }}
              >
                <b>{note(n + capo)}</b>
                {name && (
                  <small>{pos[s] === 0 ? "○" : pos[s] < 0 ? "×" : ""}</small>
                )}
              </button>
              {ends.slice(1).map((r, j) => {
                const f = j + 1 + off,
                  m = n + f + capo,
                  active = recent === s * 100 + f || m === fLit,
                  pressed = name && pos[s] === f,
                  ins = scale?.includes(m % 12);
                return (
                  <button
                    key={f}
                    aria-label={s + 1 + " 弦 " + f + " 品 " + pitch(m)}
                    data-s={s}
                    data-f={f}
                    className="cell"
                    style={{ left: ends[j] + "%", width: r - ends[j] + "%" }}
                    onClick={(e) => {
                      if (!e.detail) hit(s, f);
                      last.current = -1;
                    }}
                  >
                    {(active || pressed || ins || all) && (
                      <b
                        className={
                          active
                            ? "lit "
                            : pressed || scale?.[0] === m % 12
                              ? "held "
                              : ins
                                ? "inside "
                                : ""
                        }
                      >
                        {pressed && !all && !active ? fingers[s] : note(m)}
                      </b>
                    )}
                  </button>
                );
              })}
              <button
                className="pickzone"
                data-s={s}
                data-f={name ? Math.max(0, pos[s]) : 0}
                aria-label={"拨第" + (s + 1) + "弦"}
                onClick={(e) => {
                  if (!e.detail) hit(s, name ? Math.max(0, pos[s]) : 0);
                  last.current = -1;
                }}
              />
            </div>
          );
        })}
      </div>
    </div>
  );
}
export function Guitar({
  full = false,
  initial = "C",
  onRecord,
}: {
  full?: boolean;
  initial?: string;
  onRecord?: (m: number) => void;
}) {
  const [name, choose] = useState(initial),
    [inst, setInst] = useLocal("guitar", 0),
    [vol, sv] = useState(config.volume),
    [big, expand] = useState(false),
    [more, open] = useState(false),
    [all, labels] = useState(false),
    [left, flip] = useLocal("left", false),
    [capo, setCapo] = useState(0),
    [last, setLast] = useState(""),
    [lit, light] = useState<number[]>([]),
    [flash, setFlash] = useState(0),
    [step, speed] = useState(0),
    [off, move] = useState(0);
  const timers = useRef<number[]>([]);
  const show = full || big;
  const [focus, view] = useState(0),
    [action, point] = useState({ s: -1, f: -1, seq: 0 });
  function volume(v: number) {
    setVolume(v);
    sv(v);
    localStorage.setItem("fl:volume", String(v));
  }
  useEffect(() => {
    if (show) {
      warm(inst);
    }
    return () => timers.current.forEach(clearTimeout);
  }, [show, inst]);
  function pick(m: number, s: number, f: number) {
    point((o) => ({ s, f, seq: o.seq + 1 }));
    play(m, inst);
    setLast(s + 1 + " 弦 · " + f + " 品　" + pitch(m));
    onRecord?.(m);
  }
  function sweep(c: string, up = false, arpeggio = false) {
    const { pos } = chord(c);
    timers.current.forEach(clearTimeout);
    timers.current = [];
    const order = range(6).filter((s) => pos[s] >= 0);
    if (!up) order.reverse();
    const delay = arpeggio ? [250, 420, 660][step] : [32, 78, 160][step];
    order.forEach((s, j) => {
      let m = tuning[s] + pos[s] + capo;
      play(m, inst, (j * delay) / 1000, 2, 0.65);
      timers.current.push(
        window.setTimeout(() => {
          point((o) => ({ s, f: -1, seq: o.seq + 1 }));
          light([m]);
          setFlash((x) => x + 1);
          setLast(s + 1 + " 弦 · " + pos[s] + " 品　" + pitch(m));
          onRecord?.(m);
        }, j * delay),
      );
    });
    timers.current.push(
      window.setTimeout(() => light([]), order.length * delay + 340),
    );
  }
  function select(c: string) {
    point((o) => ({ s: -1, f: -1, seq: o.seq + 1 }));
    choose(c);
    move(0);
    open(false);
    sweep(c);
  }
  useEffect(() => {
    function key(e: KeyboardEvent) {
      if (
        e.metaKey ||
        e.altKey ||
        e.ctrlKey ||
        /INPUT|SELECT|TEXTAREA/.test((e.target as HTMLElement).tagName) ||
        document.querySelector("dialog[open]")
      )
        return;
      if (e.key === "Escape") {
        expand(false);
        open(false);
      }
      if (e.code === "Space" && name) {
        e.preventDefault();
        if (!e.repeat) sweep(name, e.shiftKey);
      }
      let i = "asdfgh".indexOf(e.key.toLowerCase());
      if (i >= 0 && e.key.length === 1) {
        let s = 5 - i,
          f = name ? chord(name).pos[s] : 0;
        if (f >= 0) {
          const m = tuning[s] + f + capo;
          pick(m, s, f);
          light([m]);
          setFlash((x) => x + 1);
          timers.current.push(window.setTimeout(() => light([]), 340));
        }
      }
    }
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  });
  useEffect(() => {
    if (big) {
      document.body.style.overflow = "hidden";
      return () => {
        document.body.style.overflow = "";
      };
    }
  }, [big]);
  const fav = chords.slice(0, 7);
  if (name && !fav.includes(name)) fav[6] = name;
  return (
    <section className={"panel instrument " + (big ? "big" : "")}>
      <div className="bar">
        <h2>
          <Icon className="gold" />
          模拟吉他
        </h2>
        <div className="spacer" />
        <Select
          label="吉他音色"
          value={inst}
          items={instruments.slice(0, 3)}
          change={(x) => {
            setInst(x);
            warm(x);
            play(52, x);
          }}
        />
        <div className="volume">
          <button
            title="静音 / 恢复声音"
            onClick={() => volume(vol ? 0 : 0.75)}
          >
            {vol ? <Volume2 /> : <VolumeX />}
          </button>
          <input
            type="range"
            min={0}
            max={1}
            step={0.01}
            value={vol}
            aria-label="音量"
            onChange={(e) => volume(+e.target.value)}
            style={{
              background:
                "linear-gradient(to right,var(--gold) " +
                100 * vol +
                "%,#404145 0)",
            }}
          />
        </div>
        <button
          className="expand"
          title={big ? "退出大屏" : "展开指板"}
          onClick={() => expand(!big)}
        >
          {big ? <Minimize2 /> : <Maximize2 />}
        </button>
      </div>
      {full && !big && (
        <>
          <div className="row inset">
            {["整琴", "按弦特写", "拨弦特写"].map((x, i) => (
              <button
                key={i}
                className={focus === i ? "on" : ""}
                onClick={() => view(i)}
              >
                {x}
              </button>
            ))}
            <small>拖动旋转，滚轮缩放 · 金色标记显示按弦位置</small>
          </div>
          <Suspense fallback={<p>正在载入琴身…</p>}>
            <Model
              name={name}
              capo={capo}
              focus={focus}
              lastS={action.s}
              lastF={action.f}
              flash={action.seq}
            />
          </Suspense>
        </>
      )}
      {show && (
        <div className="row inset">
          <button
            className={!name ? "on" : ""}
            onClick={() => {
              choose("");
              point((o) => ({ s: -1, f: -1, seq: o.seq + 1 }));
            }}
          >
            自由弹奏
          </button>
          <button className={all ? "on" : ""} onClick={() => labels(!all)}>
            音名
          </button>
          <button className={left ? "on" : ""} onClick={() => flip(!left)}>
            左手模式
          </button>
          <Select
            label="变调夹"
            items={range(8).map((i) =>
              i ? "变调夹 " + i + " 品" : "无变调夹",
            )}
            value={capo}
            change={setCapo}
          />
          <Select
            label="品位"
            items={["1 – 12 品", "10 – 21 品"]}
            value={off ? 1 : 0}
            change={(x) => {
              move(x * 9);
              if (x) choose("");
            }}
          />
          <Select
            label="示范速度"
            items={["原速", "慢速", "逐弦"]}
            value={step}
            change={speed}
          />
        </div>
      )}
      <div className="boardwrap">
        <Board
          name={name}
          capo={capo}
          all={all}
          offset={off}
          mirror={left}
          onPick={pick}
          lit={lit}
          flash={flash}
        />
      </div>
      <div className="chordrow">
        <span>常用和弦</span>
        {fav.map((c) => (
          <button
            key={c}
            onClick={() => select(c)}
            className={name === c ? "chosen" : ""}
          >
            {c}
          </button>
        ))}
        <button
          aria-label="更多和弦"
          className={more ? "chosen" : ""}
          onClick={() => open(!more)}
        >
          <Plus size={16} />
        </button>
        <div className="spacer" />
        <button
          className="sweep"
          onClick={() => sweep(name || "C")}
          disabled={!name}
        >
          <AudioLines size={17} />
          扫弦 <kbd>Space</kbd>
        </button>
      </div>
      {more && (
        <div className="row inset">
          {chords.map((c) => (
            <button
              className={name === c ? "on" : ""}
              key={c}
              onClick={() => select(c)}
            >
              {c}
            </button>
          ))}
        </div>
      )}
      {show && (
        <div className="detail">
          <div className="row">
            <strong>{name || "自由弹奏"}</strong>
            {name && (
              <span>
                {[
                  ...new Set(chord(name).notes.map((m) => note(m + capo))),
                ].join(" · ")}
              </span>
            )}
            <div className="spacer" />
            <strong className="gold">{last}</strong>
          </div>
          <div className="row">
            {name && (
              <>
                <button onClick={() => sweep(name)}>
                  <ArrowDown />
                  下扫
                </button>
                <button onClick={() => sweep(name, true)}>
                  <ArrowUp />
                  上扫
                </button>
                <button onClick={() => sweep(name, false, true)}>
                  <Music2 />
                  分解示范
                </button>
              </>
            )}
            <button
              onClick={() => {
                move(0);
                choose("C");
                setCapo(0);
                labels(false);
                setLast("");
              }}
            >
              <RotateCcw />
              复位
            </button>
          </div>
          {name && (
            <HandGuide
              name={name}
              action={action}
              hear={(s, f) => {
                pick(tuning[s] + f + capo, s, f);
                light([tuning[s] + f + capo]);
                timers.current.push(window.setTimeout(() => light([]), 450));
              }}
            />
          )}
          <p>
            从粗弦到细弦按 A S D F G H 拨弦，也可直接滑过琴弦。数字 1 至 4
            代表食指到小指，○ 为空弦，× 表示扫弦时跳过。
          </p>
        </div>
      )}
    </section>
  );
}
function HandGuide({
  name,
  action,
  hear,
}: {
  name: string;
  action: { s: number; f: number; seq: number };
  hear: (s: number, f: number) => void;
}) {
  const { pos, fingers } = chord(name);
  const active = fingers[action.s];
  const rows = range(4).map((i) =>
    fingers.flatMap((v, j) => (v === i + 1 ? [j] : [])),
  );
  return (
    <div className="handGuide">
      <svg
        width="143"
        height="150"
        role="img"
        aria-label="左手指法示范"
        viewBox="0 0 165 174"
      >
        <defs>
          <linearGradient id="palm">
            <stop stopColor="#b77c4a" />
            <stop offset="1" stopColor="#795539" />
          </linearGradient>
        </defs>
        <path
          d="M61 171C58 145 40 143 32 122L13 90C8 81 17 75 25 80L47 100 44 65Q90 52 139 79L135 124Q133 138 121 150L117 171"
          fill="url(#palm)"
          stroke="#edb573"
          strokeWidth="1.2"
        />
        {[
          [55, 26, 51, 77],
          [82, 14, 80, 71],
          [109, 22, 105, 73],
          [138, 45, 129, 88],
        ].map(([x, y, b, c], i) => (
          <g key={i} className={active === i + 1 ? "bend" : ""}>
            <path
              d={
                "M" +
                (b - 10) +
                " " +
                c +
                "L" +
                (x - 10) +
                " " +
                y +
                "a10 10 0 1 1 20 0L" +
                (b + 10) +
                " " +
                c
              }
              fill={active === i + 1 ? "#efad65" : "#a06d41"}
              stroke="#edb573"
            />
            <path
              d={"M" + (x - 6) + " " + (y + 20) + "l10 1"}
              stroke="#754127"
              fill="none"
            />
            <circle
              cx={x}
              cy={y}
              r="9"
              fill={rows[i].length ? "#ffb659" : "#423226"}
            />
            <text
              x={x}
              y={y + 4}
              fontSize="12"
              textAnchor="middle"
              fontWeight="bold"
              fill={rows[i].length ? "#331908" : "#fff"}
            >
              {i + 1}
            </text>
          </g>
        ))}
        <path
          d="M46 97q30 12 30 43m-8-35q35-17 58-6"
          stroke="#633419"
          strokeOpacity=".6"
          fill="none"
          strokeWidth="2"
        />
      </svg>
      <div>
        <h3>{name} 和弦 · 左手按法</h3>
        <p>点击每一步，听对应琴弦。指尖靠近品丝，拇指在琴颈背面支撑。</p>
        <div className="row">
          {rows.map((r, i) =>
            r.length ? (
              <button
                key={i}
                className={active === i + 1 ? "on" : ""}
                onClick={() => hear(r[0], pos[r[0]])}
              >
                {i + 1} {["食指", "中指", "无名指", "小指"][i]}　
                {r.length > 1
                  ? r.at(-1)! + 1 + " 至 " + (r[0] + 1) + " 弦横按"
                  : r[0] + 1 + " 弦"}{" "}
                {pos[r[0]]} 品
              </button>
            ) : null,
          )}
        </div>
      </div>
    </div>
  );
}
