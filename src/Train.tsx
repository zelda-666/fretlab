import { listenAttacks } from "./attack";
import { useEffect, useState, useRef, useContext } from "react";
import {
  Play,
  Minimize,
  Maximize,
  SlidersHorizontal,
  Square,
  Plus,
  Minus,
  ChevronLeft,
  ChevronRight,
  Pause,
  RotateCcw,
  Volume2,
  Mic,
  ArrowRight,
} from "lucide-react";
import {
  audio,
  cue,
  describe,
  dictionary,
  play,
  chords,
  chord,
  range,
  scales,
  strum,
  names,
  note,
  pitch,
  locate,
  tuning,
  silence,
  useLocal,
} from "./engine";
import { Board, Select } from "./Guitar";
import { usePitch, useGuide } from "./Tools";
import { go } from "./navigation";
import { CheckIn, drills, Four, Diary } from "./Journey";
const random = <T,>(a: T[]) => a[Math.floor(Math.random() * a.length)];
const levels = ["开放三和弦", "封闭与横按", "七和弦", "挂留与扩展"];
const pools = [
  chords.slice(0, 9).filter((c) => c !== "F"),
  ["F", "Bm", "Cm", "Gm", "Fm", "B"],
  chords.filter((c) => c.endsWith("7")),
  ["Dsus4", "Asus2", "Cadd9", "D9", "A9", "G13", "Cmaj9", "Am9"],
];
const sequences = [
  "C Am F G",
  "G D Em C",
  "Am F C G",
  "D A Bm G",
  "E A B7 E",
  "Cmaj7 Am7 Dm7 G7",
];
const patterns = ["↓", "↓ ↑", "· ↑", "↓　↓ ↑", "↓ ↑ ↓ ↑", "↓ ↑ ↓", "·"];
const offsets = [
  [0],
  [0, 0.5],
  [0.5],
  [0, 0.5, 0.75],
  [0, 0.25, 0.5, 0.75],
  [0, 1 / 3, 2 / 3],
  [],
];
const rhythmSets = [
  [0, 1],
  [0, 1, 2, 6],
  [0, 1, 2, 3, 4, 6],
  [0, 1, 5],
];
const difficulties = ["基础八分", "反拍与休止", "十六分", "三连音"];
function choose(arr: string[], avoid?: string) {
  return random(arr.filter((s) => s !== avoid));
}
function diagram(c: string) {
  const pos = chord(c).pos.toReversed(),
    base = Math.max(0, Math.max(...pos) - 5),
    fingers = chord(c).fingers.toReversed();
  return (
    <svg className="shape" viewBox="-11 0 124 114" aria-label={c + " 指法图"}>
      {range(6).map((i) => (
        <g key={i}>
          <path
            d={"M" + (11 + i * 18) + " 20v90M11 " + (20 + i * 18) + "h90"}
            stroke="currentColor"
            strokeOpacity=".5"
          />
          {pos[i] <= 0 ? (
            <text
              x={11 + i * 18}
              y={14}
              fill="currentColor"
              textAnchor="middle"
              fontSize="13"
            >
              {pos[i] === 0 ? "○" : "×"}
            </text>
          ) : (
            <>
              <circle
                cx={11 + i * 18}
                cy={11 + (pos[i] - base) * 18}
                r="8"
                fill="currentColor"
              />
              <text
                x={11 + i * 18}
                y={15 + (pos[i] - base) * 18}
                fill="#19191d"
                fontSize="11"
                textAnchor="middle"
              >
                {fingers[i]}
              </text>
            </>
          )}
        </g>
      ))}
      {base ? (
        <text x="-10" y="33" fill="currentColor" fontSize="10">
          {base + 1}
        </text>
      ) : (
        <path d="M10 20h92" stroke="currentColor" strokeWidth="3" />
      )}
    </svg>
  );
}
function SymbolBeat({ p }: { p: number }) {
  if (p === 6)
    return (
      <svg viewBox="0 0 82 48" className="pattern" aria-label="四分休止符">
        <path
          d="M37 5l9 10-8 10 7 8q-15-6-6 9"
          stroke="currentColor"
          strokeWidth="4"
          fill="none"
        />
      </svg>
    );
  const xs = [
    [41],
    [25, 55],
    [58],
    [17, 45, 65],
    [13, 31, 49, 67],
    [18, 41, 64],
  ][p];
  const y = p === 5 ? 14 : 6;
  return (
    <svg
      viewBox="0 0 82 48"
      className="pattern"
      aria-label={
        [
          "四分音符",
          "两个八分",
          "八分休止加八分",
          "八分加两个十六分",
          "四个十六分",
          "三连音",
        ][p]
      }
      fill="currentColor"
    >
      {xs.map((x) => (
        <g key={x}>
          <ellipse
            cx={x - 4}
            cy="36"
            rx="7"
            ry="5"
            transform={"rotate(-22 " + (x - 4) + " 36)"}
          />
          <path
            d={"M" + (x + 2) + " 35V" + y}
            stroke="currentColor"
            strokeWidth="2"
          />
        </g>
      ))}
      {xs.length > 1 && (
        <rect x={xs[0] + 1} y={y} width={xs.at(-1)! - xs[0] + 2} height="4" />
      )}
      {(p === 3 || p === 4) && (
        <rect
          x={xs[p === 3 ? 1 : 0] + 1}
          y="13"
          width={xs.at(-1)! - xs[p === 3 ? 1 : 0] + 2}
          height="4"
        />
      )}
      {p === 2 && (
        <path d="M60 6q18 12 3 22q7-10-3-12M23 15a4 4 0 1 0 4 5l6-3-7 20h-3l6-17q-10 4-6-5" />
      )}
      {p === 5 && (
        <text x="41" y="12" fontSize="12" textAnchor="middle">
          3
        </text>
      )}
    </svg>
  );
}
type Bar = { c: string; beats: number[] };
type Round = {
  bars: Bar[];
  bpm: number;
  from: number;
  hits: number[];
  scheduled: number;
};
function evaluate(round: Round, single: boolean, until = 16) {
  const { bars, bpm, hits } = round,
    step = 60 / bpm;
  const goals = bars
    .flatMap((bar, i) =>
      single
        ? [4 * i]
        : bar.beats.flatMap((pattern, j) =>
            offsets[pattern].map((t) => 4 * i + j + t),
          ),
    )
    .filter((t) => t < until);
  const left = new Set(goals),
    errors: number[] = [];
  const issues: {
    at: number;
    kind: "early" | "late" | "extra" | "missing";
    ms: number;
  }[] = [];
  for (const h of hits) {
    const nearest = [...left].reduce(
      (a, b) => (Math.abs(b - h) < Math.abs(a - h) ? b : a),
      Infinity,
    );
    if (Math.abs(h - nearest) > Math.min(0.24, 0.145 / step)) {
      issues.push({ at: Math.max(0, h), kind: "extra", ms: 0 });
      continue;
    }
    const delta = (h - nearest) * step * 1000;
    errors.push(delta);
    if (Math.abs(delta) > 35)
      issues.push({
        at: nearest,
        kind: delta < 0 ? "early" : "late",
        ms: Math.round(Math.abs(delta)),
      });
    left.delete(nearest);
  }
  for (const at of left) issues.push({ at, kind: "missing", ms: 0 });
  const bad = range(4).map((i) =>
    issues.filter((v) => Math.floor(v.at / 4) === i),
  );
  const weights = bad.map((row) =>
    row.reduce((a, x) => a + (x.ms ? x.ms / 145 : 1), 0),
  );
  const worst = Math.max(...weights),
    index = weights.indexOf(worst);
  const issue = bad[index].sort(
    (a, b) => (b.ms || 150) - (a.ms || 150) || a.at - b.at,
  )[0];
  return {
    total: goals.length,
    taps: hits.length,
    matched: errors.length,
    early: errors.filter((n) => n < -35).length,
    late: errors.filter((n) => n > 35).length,
    error: errors.reduce((sum, x) => sum + Math.abs(x), 0),
    weak:
      hits.length && issue
        ? { bar: bars[index], index, worst, issue, bpm }
        : null,
  };
}
type Result = ReturnType<typeof evaluate>;
function assessment(
  reports: Result[],
  mic: boolean,
  rhythm: boolean,
  single: boolean,
) {
  const weak = reports
    .map((r, i) => r.weak && { ...r.weak, round: i + 1 })
    .filter((x) => !!x)
    .sort((a, b) => b.worst - a.worst)[0];
  const label = mic ? "起音" : "敲击";
  const sum = (k: Exclude<keyof Result, "weak">) =>
    reports.reduce((a, r) => a + r[k], 0);
  const n = sum("matched"),
    total = sum("total"),
    extra = sum("taps") - n;
  if (!sum("taps"))
    return {
      weak: null,
      score: "",
      title: mic ? "没检测到清晰的起音" : "本轮未记录敲击",
      advice: mic
        ? "把琴靠近麦克风，拨一根空弦，确认音量条有反应再跟练。"
        : "想检查节奏，可以打开麦克风跟练，或在每次发声时点「跟拍」。",
    };
  const score =
    (mic ? "起音命中 " : "敲中 ") +
    n +
    " / " +
    total +
    " 次，多出 " +
    extra +
    " 次。" +
    (n
      ? "平均偏差 " +
        Math.round(sum("error") / n) +
        " 毫秒，抢拍 " +
        sum("early") +
        " 次，拖拍 " +
        sum("late") +
        " 次。"
      : "");
  if (!weak)
    return {
      weak: null,
      score,
      title: n < 4 ? "已记录的拍点都对齐了" : "这组节奏很稳",
      advice:
        n < 4
          ? "再完成一整组，看看换小节时能否保持稳定。"
          : "每次" +
            label +
            "都在拍点前后 35 毫秒以内。再稳两轮，可以把速度提高 4 BPM。",
    };
  const { issue, index, bar, round } = weak,
    beat = Math.floor(issue.at % 4),
    p = bar.beats[beat];
  const part = offsets[p].indexOf(issue.at % 1);
  const where =
    (reports.length > 1 ? "第 " + round + " 组" : "") +
    "第 " +
    (index + 1) +
    " 小节" +
    (rhythm ? "" : " " + bar.c) +
    " 第 " +
    (beat + 1) +
    " 拍" +
    (issue.at % 1 === 0.5
      ? "后半拍"
      : part > 0
        ? "第 " + (part + 1) + " 下"
        : "");
  const what = {
    early: "早了 " + issue.ms + " 毫秒",
    late: "晚了 " + issue.ms + " 毫秒",
    extra: "多了一次" + label,
    missing: "没检测到" + label,
  }[issue.kind];
  let advice =
    issue.kind === "early"
      ? "把前一拍数满，等节拍落下再出手。"
      : issue.kind === "late"
        ? "在前一拍就准备好手指，跟拍点同时出手。"
        : issue.kind === "extra"
          ? "先只做有声音的动作，休止处让右手继续摆动但不碰弦。"
          : single
            ? "提前摆好指法，数到「一」时扫一次，其余三拍保持。"
            : p === 5
              ? "把这一拍平均分成三份，先念「哒哒哒」，再跟着弹。"
              : p === 4 || p === 3
                ? "把这一拍拆成四等份，先慢数再按谱补回每一下。"
                : p === 1 || p === 2
                  ? "慢数「一、和」，把后半拍落在「和」上。"
                  : "先跟着数拍，只练这个小节，稳定后再接回整组。";
  if (mic && extra > n)
    advice =
      "环境声和一次扫过多根弦都可能造成重复触发。先戴耳机，用单根空弦再试。";
  if (sum("taps") < total * 0.25)
    advice =
      "这轮只收到少量" +
      label +
      "，还不足以判断整体稳定性。" +
      (mic ? "先靠近麦克风试弹一小节。" : "跟着每个发声点都敲一次。");
  return { weak, score, title: where + "，" + what, advice };
}

const lengths = ["练一组", "1 分钟", "3 分钟", "5 分钟", "10 分钟", "持续练习"];
function ClockDrill({ mode }: { mode: number }) {
  const rhythm = mode === 3,
    walk = mode === 5,
    single = mode === 1;
  const [bpm, speed] = useLocal("trainBpm", 72),
    [level, setLevel] = useState(0),
    [difficulty, setDiff] = useState(0);
  const [sound, guide] = useLocal("trainSound", true),
    [preview, display] = useLocal("trainDisplay", true),
    [symbols, notation] = useLocal("symbols" + mode, rhythm);
  const [custom, storeCustom] = useLocal<string[]>(
    "walkShapes",
    sequences[0].split(" "),
  );
  const [preset, setPreset] = useLocal("walkIndex", 0);
  const [length, setLength] = useLocal("trainLength" + mode, 0),
    [raise, setRaise] = useLocal("trainRaise", 0),
    [cycle, setCycle] = useLocal("trainCycle" + mode, walk ? 0 : 1);
  const { style, selector } = useGuide();
  const [microphone, selectMic] = useState(false),
    [headphones, listen] = useState(false),
    [waiting, wait] = useState(false),
    [problem, fail] = useState("");
  const controller = useRef<AbortController | null>(null),
    meter = useRef<HTMLMeterElement>(null);
  const [drilling, repeatBar] = useState(false);
  const [tick, show] = useState(-5),
    [state, status] = useState<"ready" | "running" | "paused" | "ended">(
      "ready",
    ),
    [noteText, tell] = useState("");
  const [options, configure] = useState(false);
  const [focus, expand] = useState(false),
    panel = useRef<HTMLElement>(null);
  const running = state === "running",
    paused = state === "paused",
    active = running || paused,
    ended = state === "ended";
  const [reports, report] = useState<Result[]>([]),
    [taps, setTaps] = useState(0),
    [seed, roll] = useState(0);
  const minutes = [0, 1, 3, 5, 10, Infinity][length];
  function make(l = level, d = difficulty, base?: string[], avoid?: string) {
    const list = base
      ? [...base]
      : walk
        ? preset === sequences.length
          ? custom
          : sequences[preset].split(" ")
        : [];
    if (!list.length)
      for (let i = 0; i < 4; i++)
        list.push(rhythm ? "Em" : choose(pools[l], list.at(-1) ?? avoid));
    const result = list.map((c) => ({
      c,
      beats: single
        ? [0, 0, 0, 0]
        : [0, ...range(3).map(() => random(rhythmSets[d]))],
    }));
    const feature = [1, 2, 4, 5][d];
    if (!single && !result.some((b) => b.beats.includes(feature)))
      random(result).beats[2] = feature;
    return result;
  }
  const [bars, set] = useState(() => make());
  // Keep a four-bar window so timed practice starts at the selected chord.
  const [past, setPast] = useState<Bar[]>([]);
  const [future, setFuture] = useState<Bar[]>([]);
  const manual = single && state === "ready" && !waiting;
  const repeatOne = manual && bars.every((bar) => bar.c === bars[0].c);
  function stepChord(direction: -1 | 1) {
    if (!manual || (direction === -1 && !past.length)) return;
    silence();
    if (direction === -1) {
      setPast(past.slice(0, -1));
      setFuture([bars[3], ...future]);
      set([past[past.length - 1], ...bars.slice(0, 3)]);
    } else {
      const tail = bars.slice(1);
      const extra = future[0] ?? {
        c: random(pools[level].filter((c) => !tail.some((b) => b.c === c))),
        beats: [0, 0, 0, 0],
      };
      setPast([...past.slice(-99), bars[0]]);
      setFuture(future.slice(1));
      set([...tail, extra]);
    }
  }
  function another(previous: Bar[], policy = cycle) {
    const first = previous[0],
      last = previous[3];
    let base: string[] | undefined;
    if (walk) {
      if (policy === 2) {
        // Pick a key, then choose a tonic, preparation and cadence in that key.
        const keys = [
          ["C", "Dm", "Em", "F", "G", "Am"],
          ["G", "Am", "Bm", "C", "D", "Em"],
          ["D", "Em", "F♯m", "G", "A", "Bm"],
        ];
        const [one, two, , four, five, six] = random(keys);
        const head = random(
          [one, six, four].filter((c) => c !== last.c && c !== first.c),
        );
        const mid = random([two, four, six, one].filter((c) => c !== head));
        base = [head, mid, random([four, two].filter((c) => c !== mid)), five];
      } else base = previous.map((b) => b.c);
    } else if (!rhythm) {
      base = [
        random(pools[level].filter((c) => c !== first.c && c !== last.c)),
      ];
      while (base.length < 4)
        base.push(random(pools[level].filter((c) => !base!.includes(c))));
    }
    const result = make(level, difficulty, base);
    if (
      !single &&
      result.every((b, i) => b.beats.join() === previous[i].beats.join())
    ) {
      const index =
        [1, 2, 3].find((i) => first.beats[i] !== [1, 2, 4, 5][difficulty]) ?? 1;
      result[0].beats[index] = random(
        rhythmSets[difficulty].filter((x) => x !== first.beats[index]),
      );
    }
    return result;
  }
  const session = useRef<
    | {
        current: Round;
        next?: Round;
        elapsed: number;
        results: Result[];
        frozen: number;
      }
    | undefined
  >(undefined);
  const data = session.current;
  const actual = active || ended ? data!.current.bpm : bpm;
  const index = Math.max(0, Math.min(3, Math.floor(tick / 4)));
  const current = bars[index],
    next =
      bars[index + 1] ??
      (active ? data?.next?.bars[0] : length ? bars[0] : undefined);
  function reset(newBars = bars) {
    if (single && (newBars !== bars || state !== "ready")) {
      setPast([]);
      setFuture([]);
    }
    silence();
    status("ready");
    show(-5);
    tell("");
    report([]);
    setTaps(0);
    set(newBars);
    session.current = undefined;
  }
  function pickPreset(l: number) {
    repeatBar(false);
    setPreset(l);
    if (l === sequences.length && cycle === 2) setCycle(1);
    reset(
      make(
        level,
        difficulty,
        l === sequences.length ? custom : sequences[l].split(" "),
      ),
    );
  }
  function changeBar(i: number, c: string) {
    const changed = bars.map((b, j) => (j === i ? { ...b, c } : b));
    repeatBar(false);
    if (cycle === 2) setCycle(1);
    storeCustom(changed.map((b) => b.c));
    setPreset(sequences.length);
    reset(changed);
  }
  function createRound(
    bars: Bar[],
    bpm: number,
    from: number,
    scheduled = 0,
  ): Round {
    return { bars, bpm, from, hits: [], scheduled };
  }
  function queue() {
    const s = session.current!,
      r = s.current,
      duration = (16 * 60) / r.bpm;
    s.next =
      s.elapsed + duration + 0.0001 >= minutes * 60
        ? undefined
        : createRound(
            cycle ? another(r.bars) : r.bars,
            Math.min(160, r.bpm + 2 * raise),
            r.from + duration,
          );
  }
  function start() {
    configure(false);
    if (single) {
      setPast([]);
      setFuture([]);
    }
    reset();
    panel.current?.scrollIntoView({ block: "nearest" });
    roll((n) => n + 1);
    const t = audio().currentTime;
    session.current = {
      current: createRound(bars, bpm, t + 0.1 + (4 * 60) / bpm, -4),
      elapsed: 0,
      results: [],
      frozen: 0,
    };
    queue();
    show(-4);
    status("running");
  }
  function release() {
    controller.current?.abort();
    controller.current = null;
  }
  async function begin() {
    if (!microphone) {
      if (paused) resume();
      else start();
      return;
    }
    if (controller.current) return;
    const ctrl = new AbortController();
    controller.current = ctrl;
    fail("");
    wait(true);
    try {
      await listenAttacks(
        ctrl.signal,
        (t) => {
          if (session.current && ctrl === controller.current) hit(t);
        },
        (x) => {
          if (meter.current) meter.current.value = x;
        },
        () => {
          if (ctrl === controller.current) {
            pause();
            fail("麦克风已断开，请重新连接。");
          }
        },
      );
      if (ctrl.signal.aborted) return;
      wait(false);
      if (document.hidden) {
        release();
        return;
      }
      if (paused) resume();
      else start();
    } catch (err) {
      if (ctrl.signal.aborted) return;
      release();
      wait(false);
      fail(
        err instanceof DOMException && err.name === "NotAllowedError"
          ? single && !paused
            ? "未获得麦克风权限。仍可手动换和弦，取消勾选「麦克风跟练」即可按节拍练习。"
            : "未获得麦克风权限。请允许浏览器访问，或关闭麦克风跟练后点按练习。"
          : "麦克风不可用，请检查输入设备或使用本机地址、HTTPS。",
      );
    }
  }
  function pause(hidden = false) {
    release();
    const s = session.current!;
    s.frozen = audio().currentTime;
    silence();
    status("paused");
    tell(hidden ? "切到后台，已自动暂停。" : "已暂停");
  }
  function resume() {
    const s = session.current!,
      r = s.current;
    // Restart the interrupted beat and remove only its taps.
    const beat = Math.max(
      -4,
      Math.min(15, Math.floor(((s.frozen - r.from) * r.bpm) / 60)),
    );
    r.hits = r.hits.filter((t) => t < beat - 0.001);
    setTaps(r.hits.length);
    r.scheduled = beat;
    r.from = audio().currentTime + 0.12 - (beat * 60) / r.bpm;
    if (s.next) {
      s.next.scheduled = 0;
      s.next.from = r.from + (16 * 60) / r.bpm;
    }
    show(beat);
    status("running");
    tell("");
  }
  function exitFocus() {
    if (document.fullscreenElement === panel.current)
      document.exitFullscreen().catch(() => {});
    expand(false);
  }
  function toggleFocus() {
    if (focus) return exitFocus();
    expand(true);
    panel.current?.requestFullscreen?.().catch(() => {});
  }
  useEffect(() => {
    function leave() {
      if (!document.fullscreenElement) expand(false);
    }
    function esc(e: KeyboardEvent) {
      if (e.key === "Escape") expand(false);
    }
    document.addEventListener("fullscreenchange", leave);
    window.addEventListener("keydown", esc);
    return () => {
      release();
      document.removeEventListener("fullscreenchange", leave);
      window.removeEventListener("keydown", esc);
      silence();
    };
  }, []);
  function finish(automatic = false) {
    wait(false);
    release();
    const s = session.current!,
      r = s.current;
    const until = automatic
      ? 16
      : Math.min(
          16,
          (((paused ? s.frozen : audio().currentTime) - r.from) * r.bpm) / 60,
        );
    if (until > 0) s.results.push(evaluate(r, single, until));
    exitFocus();
    silence();
    if (!s.results.length) {
      reset();
      return;
    }
    report([...s.results]);
    status("ended");
    tell("");
    show(16);
  }
  function hit(now = audio().currentTime) {
    const s = session.current!;
    const r = s.next && now >= s.next.from ? s.next : s.current;
    const beat = ((now - r.from) * r.bpm) / 60;
    if (beat < -0.16 || beat >= 16) return;
    r.hits.push(beat);
    setTaps(r.hits.length);
  }
  function schedule(r: Round, now: number) {
    const step = 60 / r.bpm;
    while (r.scheduled < 16 && r.from + r.scheduled * step <= now + 0.12) {
      const i = r.scheduled++,
        delay = r.from + i * step - now;
      if (delay < -0.08) continue;
      if (!microphone || headphones || i < 0)
        cue(style, (i + 4) % 4, Math.max(0, delay), step);
      if (microphone) continue;
      if (i < 0 || !sound || (single && i % 4 !== 0)) continue;
      const bar = r.bars[Math.floor(i / 4)],
        p = bar.beats[i % 4];
      offsets[p].forEach((off, j) => {
        const tones = rhythm ? [64] : [...chord(bar.c).notes];
        if (patterns[p].split(/\s+/).filter((x) => x !== "·")[j] === "↑")
          tones.reverse();
        tones.forEach((m, k) =>
          play(
            m,
            0,
            Math.max(0, delay + off * step + k * 0.009),
            step * (p === 0 ? 0.85 : 0.21),
            rhythm ? 0.62 : 0.27,
          ),
        );
      });
    }
  }
  useEffect(() => {
    if (!running) return;
    const s = session.current!,
      ctx = audio();
    let done = false;
    function pulse() {
      if (done) return;
      const now = ctx.currentTime;
      if (now >= s.current.from + (16 * 60) / s.current.bpm) {
        if (!s.next) {
          done = true;
          finish(true);
          return;
        }
        s.results.push(evaluate(s.current, single));
        s.elapsed += (16 * 60) / s.current.bpm;
        s.current = s.next;
        queue();
        if (walk && cycle === 2) repeatBar(true);
        set(s.current.bars);
        setTaps(s.current.hits.length);
        report([...s.results]);
      }
      schedule(s.current, now);
      if (s.next) schedule(s.next, now);
      show(
        Math.max(-4, Math.floor(((now - s.current.from) * s.current.bpm) / 60)),
      );
    }
    function hidden() {
      if (document.hidden && !done) pause(true);
    }
    function key(e: KeyboardEvent) {
      if (e.code === "Space" && !document.querySelector("dialog[open]")) {
        e.preventDefault();
        if (!microphone && !e.repeat && !done) hit();
      }
    }
    pulse();
    const id = setInterval(pulse, 18);
    window.addEventListener("keydown", key);
    document.addEventListener("visibilitychange", hidden);
    return () => {
      clearInterval(id);
      window.removeEventListener("keydown", key);
      document.removeEventListener("visibilitychange", hidden);
    };
  }, [running]);
  const {
    weak,
    score,
    title: verdict,
    advice,
  } = assessment(ended ? reports : [], microphone, rhythm, single);
  const visible = focus ? [current, next] : bars;
  const passed = (data?.elapsed ?? 0) + (Math.max(0, tick) * 60) / actual;
  return (
    <>
      <section
        ref={panel}
        className={"panel pad readBars" + (focus ? " focused" : "")}
      >
        <div className="row transport">
          <button
            className="primary"
            onClick={() =>
              waiting ? (release(), wait(false)) : running ? pause() : begin()
            }
          >
            {running ? <Pause /> : <Play />}
            {waiting
              ? "取消授权"
              : running
                ? "暂停"
                : paused
                  ? "继续跟练"
                  : ended
                    ? "再练同一组"
                    : "开始跟练"}
          </button>
          {active ? (
            <>
              <button onClick={() => finish()}>
                <Square />
                结束
              </button>
              {running && microphone ? (
                <span className="micMeter">
                  <Mic size={15} />
                  <meter ref={meter} min={0} max={1} value={0} />
                  {taps} 次
                </span>
              ) : running ? (
                <button
                  className="hitBtn"
                  onPointerDown={(e) => {
                    if (e.button === 0) hit();
                  }}
                  onClick={(e) => {
                    if (e.detail === 0) hit();
                  }}
                >
                  跟拍 · {taps}
                </button>
              ) : (
                <small>{noteText}　继续时从当前拍重来。</small>
              )}
            </>
          ) : !focus && !waiting ? (
            <>
              <div className="speedControl" aria-label="速度">
                <button
                  disabled={bpm <= 40}
                  aria-label="减速"
                  onClick={() => {
                    reset();
                    speed(Math.max(40, bpm - 4));
                  }}
                >
                  <Minus />
                </button>
                <span>{bpm} BPM</span>
                <button
                  disabled={bpm >= 160}
                  aria-label="加速"
                  onClick={() => {
                    reset();
                    speed(Math.min(160, bpm + 4));
                  }}
                >
                  <Plus />
                </button>
              </div>
              <div className="spacer" />
              <button
                className={options ? "on" : ""}
                aria-expanded={options}
                onClick={() => configure(!options)}
              >
                <SlidersHorizontal />
                {options ? "收起" : "练习设置"}
              </button>
            </>
          ) : null}
          {active && <div className="spacer" />}
          <button
            className="zoomBtn"
            aria-label={focus ? "退出全屏" : "全屏跟练"}
            title={focus ? "退出全屏" : "全屏跟练"}
            onClick={toggleFocus}
          >
            {focus ? <Minimize /> : <Maximize />}
            <span>{focus ? "退出全屏" : "全屏"}</span>
          </button>
        </div>
        {!focus && !active && !waiting && options && (
          <div className="trainOptions" id="trainOptions">
            <div className="row">
              <small>难度与速度</small>
              {!rhythm && (
                <Select
                  label={walk ? "和弦走向" : "和弦难度"}
                  items={walk ? [...sequences, "自选走向"] : levels}
                  value={walk ? (drilling ? sequences.length : preset) : level}
                  change={(l) => {
                    if (walk) pickPreset(l);
                    else {
                      setLevel(l);
                      reset(make(l));
                    }
                  }}
                />
              )}
              {!single && (
                <Select
                  label="节奏难度"
                  items={difficulties}
                  value={difficulty}
                  change={(d) => {
                    setDiff(d);
                    reset(
                      make(
                        level,
                        d,
                        bars.map((b) => b.c),
                      ),
                    );
                  }}
                />
              )}
              <label>
                <input
                  type="range"
                  aria-label="训练速度"
                  min={40}
                  max={160}
                  step={2}
                  value={bpm}
                  onChange={(e) => {
                    reset();
                    speed(+e.target.value);
                  }}
                />{" "}
                {bpm} BPM
              </label>
              <div className="spacer" />
              <button
                onClick={() =>
                  walk
                    ? pickPreset((preset + 1) % sequences.length)
                    : reset(another(bars))
                }
              >
                <RotateCcw />
                换一组
              </button>
            </div>
            <div className="row">
              <small>时长与声音</small>
              <Select
                label="练习时长"
                value={length}
                items={lengths}
                change={(v) => {
                  reset();
                  setLength(v);
                }}
              />
              {length > 0 && (
                <>
                  <Select
                    label="循环方式"
                    value={cycle}
                    items={
                      walk
                        ? ["重复本组", "只换节奏", "随机走向和节奏"]
                        : ["重复本组", "每组换题"]
                    }
                    change={setCycle}
                  />
                  <Select
                    label="自动提速"
                    value={raise}
                    items={[
                      "保持速度",
                      "每组 +2 BPM",
                      "每组 +4 BPM",
                      "每组 +6 BPM",
                    ]}
                    change={setRaise}
                  />
                </>
              )}
              {selector}
            </div>
            <div className="row">
              <small>跟练辅助</small>
              {!rhythm && (
                <label>
                  <input
                    type="checkbox"
                    checked={preview}
                    onChange={() => display(!preview)}
                  />
                  指法
                </label>
              )}
              {!single && (
                <label>
                  <input
                    type="checkbox"
                    checked={symbols}
                    onChange={() => notation(!symbols)}
                  />
                  节奏谱
                </label>
              )}
              <label>
                <input
                  type="checkbox"
                  checked={sound}
                  onChange={() => guide(!sound)}
                />
                跟弹示范
              </label>
              {length > 0 && (
                <small>
                  练完当前组结束{raise > 0 ? "，最高 160 BPM" : ""}。
                </small>
              )}
            </div>
          </div>
        )}
        {!focus && !active && !waiting && (
          <>
            {" "}
            {walk && (
              <div className="row customize">
                {bars.map((b, i) => (
                  <Select
                    key={i}
                    label={"第 " + (i + 1) + " 小节和弦"}
                    value={chords.indexOf(b.c)}
                    items={chords}
                    change={(n) => changeBar(i, chords[n])}
                  />
                ))}
              </div>
            )}
          </>
        )}{" "}
        <div className="row tracker">
          {!active && !focus && !waiting && (
            <>
              <label className="micChoice">
                <input
                  type="checkbox"
                  checked={microphone}
                  onChange={(e) => {
                    reset();
                    fail("");
                    selectMic(e.target.checked);
                  }}
                />
                <Mic size={15} />
                麦克风跟练
              </label>
              <label>
                <input
                  type="checkbox"
                  checked={length === 5 && cycle > 0}
                  onChange={(e) => {
                    reset();
                    setLength(e.target.checked ? 5 : 0);
                    setCycle(
                      e.target.checked
                        ? walk && preset !== sequences.length
                          ? 2
                          : 1
                        : 0,
                    );
                  }}
                />
                {walk && preset === sequences.length && cycle !== 2
                  ? "连续随机节奏"
                  : "连续随机"}
              </label>
            </>
          )}
          <strong>
            {ended
              ? "已结束"
              : paused
                ? "已暂停"
                : tick < 0 && running
                  ? "预备 · " + -tick
                  : active || focus
                    ? "第 " + (index + 1) + " / 4 小节"
                    : length === 5 && cycle > 0
                      ? ""
                      : lengths[length]}
          </strong>
          {(active || focus) && (
            <span>
              {length > 0 ? "第 " + (reports.length + 1) + " 组　" : ""}
              {actual} BPM
              {minutes && isFinite(minutes)
                ? " · 剩 " +
                  Math.max(0, Math.ceil(minutes * 60 - passed)) +
                  " 秒"
                : ""}
            </span>
          )}
          <div className="spacer" />
          {!focus && !active && !ended && (
            <small>
              {single
                ? repeatOne
                  ? "慢练同一和弦，连续四小节"
                  : "可手动换和弦，跟练时每四拍自动换"
                : symbols
                  ? "一格一拍，休止符留空"
                  : "↓ 下扫　↑ 上扫　· 留空"}
            </small>
          )}
          {ended && single && (
            <button onClick={() => strum(current.c)}>
              <Volume2 />
              试听
            </button>
          )}
        </div>
        {problem && <p role="alert">{problem}</p>}
        {waiting && <p role="status">请允许使用麦克风，授权后开始数四拍。</p>}
        {microphone && !active && !waiting && !ended && (
          <div className="row">
            <small>
              本机检测起音，不保存录音。预备四拍后默认静音，跟着亮格弹。
            </small>
            <label>
              <input
                type="checkbox"
                checked={headphones}
                onChange={(e) => listen(e.target.checked)}
              />
              已戴耳机，保留节拍声
            </label>
          </div>
        )}
        {!rhythm && (
          <div className="chordDuo" aria-live={manual ? "polite" : "off"}>
            {[current, next].map((bar, i) => (
              <div key={i}>
                <div>
                  <small>{i ? "下一和弦" : "当前和弦"}</small>
                  <b>{bar?.c || "结束"}</b>
                  {bar && (
                    <small>{describe(bar.c).pcs.map(note).join(" · ")}</small>
                  )}
                </div>
                {bar && preview && diagram(bar.c)}
                {manual && !repeatOne && i === 1 && bar && (
                  <button
                    className="nextChordCard"
                    aria-label={"切换到 " + bar.c}
                    onClick={() => stepChord(1)}
                  />
                )}
              </div>
            ))}
          </div>
        )}
        {manual ? (
          <div className="row chordBrowse">
            <button disabled={!past.length} onClick={() => stepChord(-1)}>
              <ChevronLeft /> 上一个
            </button>
            <button onClick={() => strum(current.c)}>
              <Volume2 /> 试听
            </button>
            {repeatOne ? (
              <button className="primary" onClick={() => reset(another(bars))}>
                换一组 <RotateCcw />
              </button>
            ) : (
              <button className="primary" onClick={() => stepChord(1)}>
                下一个 <ChevronRight />
              </button>
            )}
          </div>
        ) : single ? (
          <div className="steps">
            {range(4).map((i) => (
              <b
                key={i}
                className={
                  tick >= 0 && tick < 16 && tick % 4 === i ? "lit" : ""
                }
              >
                {i + 1}
              </b>
            ))}
          </div>
        ) : (
          visible.map(
            (b, i) =>
              b && (
                <div
                  key={i}
                  className={
                    "beatLine " +
                    ((focus ? i === 0 : index === i) ? "current" : "")
                  }
                >
                  <strong>
                    {rhythm ? (focus ? (i ? "下节" : "当前") : i + 1) : b.c}
                  </strong>
                  {b.beats.map((p, j) => (
                    <b
                      key={j}
                      className={
                        tick === 4 * (focus ? index + i : i) + j && tick < 16
                          ? "lit"
                          : ""
                      }
                    >
                      <small>{j + 1}</small>
                      {symbols ? <SymbolBeat p={p} /> : patterns[p]}
                    </b>
                  ))}
                </div>
              ),
          )
        )}
        {running && !focus && (
          <small className="tapHelp">
            {microphone
              ? "跟着亮格弹琴，音量条显示麦克风输入。"
              : "跟着弹，或按空格、点「跟拍」测节奏。"}
          </small>
        )}
        {ended && !waiting && (
          <div className="feedback">
            <strong>{verdict}</strong>
            <p>{advice}</p>
            <small>
              {score}{" "}
              {microphone
                ? "只测起音时间，环境声和设备延迟可能影响结果，未判断和弦对错。"
                : "仅统计敲击，偏差超过 35 毫秒记为抢拍或拖拍。"}
            </small>
            {weak && (
              <div className="row">
                <span>
                  建议重练第 {weak.round} 组第 {weak.index + 1} 小节
                  {!rhythm && " · " + weak.bar.c}
                </span>
                <button
                  onClick={() => {
                    repeatBar(true);
                    reset(Array(4).fill(weak.bar));
                    setLength(0);
                    speed(Math.max(40, weak.bpm - 10));
                  }}
                >
                  慢练这一节 × 4
                </button>
              </div>
            )}
          </div>
        )}
      </section>
      {ended && (
        <CheckIn
          key={seed}
          mode={mode}
          summary={
            actual +
            " BPM · " +
            (rhythm
              ? difficulties[difficulty]
              : bars.map((b) => b.c).join(" → ")) +
            " · " +
            verdict +
            "。" +
            advice +
            " " +
            score
          }
        />
      )}
    </>
  );
}
function Pace({
  bpm,
  stop,
  onBarPair,
}: {
  bpm: number;
  stop: () => void;
  onBarPair?: () => void;
}) {
  const advance = useRef(onBarPair);
  advance.current = onBarPair;
  const [beat, set] = useState(-1);
  useEffect(() => {
    const ctx = audio(),
      start = ctx.currentTime + 0.1,
      step = 60 / bpm;
    let n = 0,
      pair = 0;
    const id = setInterval(() => {
      const t = ctx.currentTime - start;
      if (n * step <= t + 0.1) {
        if (n * step >= t - 0.05)
          cue(0, n % 4, Math.max(0, n * step - t), step);
        n++;
      }
      if (t >= step * 8 * (pair + 1)) {
        pair++;
        advance.current?.();
      }
      set(Math.floor(t / step) % 4);
    }, 20);
    function pause() {
      if (document.hidden) stop();
    }
    document.addEventListener("visibilitychange", pause);
    return () => {
      clearInterval(id);
      document.removeEventListener("visibilitychange", pause);
    };
  }, [bpm]);
  return (
    <span className="pace">
      {range(4).map((i) => (
        <i key={i} className={i === beat ? "lit" : ""} />
      ))}
    </span>
  );
}
function QuizDrill({ mode, initial }: { mode: number; initial?: string }) {
  const { log } = useContext(Diary),
    review = log.find((r) => r.mode === mode),
    saved =
      (mode === 4 && initial) || (review?.review ? review.focus : undefined);
  const initLevel = Math.max(
    0,
    pools.findIndex((p) => p.includes(saved || "")),
  );
  const [auto, automatic] = useState(false);
  const [pacing, pace] = useState(false),
    [tempo, changeTempo] = useLocal("quizTempo", 60);
  const [level, levelSet] = useState(initLevel),
    [root, key] = useState(0),
    [scale, kind] = useState(0),
    [show, hint] = useState(false);
  const [c, set] = useState(() =>
      saved && (mode === 4 ? dictionary : pools[initLevel]).includes(saved)
        ? saved
        : random(pools[0]),
    ),
    [round, turn] = useState(0);
  const [mistake, remember] = useState("");
  const [miss, wrong] = useState(0),
    [info, msg] = useState(""),
    [progress, step] = useState(0),
    [weak, mark] = useState(""),
    [num, pick] = useState(() => Math.floor(Math.random() * 6)),
    [fret, pos] = useState(() => 1 + Math.floor(Math.random() * 4));
  const [lit, light] = useState<number[]>([]),
    mic = usePitch(),
    latch = useRef(false),
    timers = useRef<number[]>([]);
  const single = mode === 1,
    scaleRun = mode === 2,
    ear = mode === 7,
    finger = mode === 6,
    tones = chord(c).notes;
  const kinds = Object.keys(scales),
    pattern = scales[kinds[scale]],
    seq = [...pattern, 12].map((i) => 48 + root + i);
  const { pcs, degrees } = describe(c);
  const playTone = (pc: number) => tones.find((n) => n % 12 === pc) ?? 48 + pc;
  const target = scaleRun
    ? seq[progress]
    : finger || ear
      ? tuning[num] + fret
      : playTone(pcs[progress]);
  const count = scaleRun
    ? seq.length
    : single
      ? 1
      : finger || ear
        ? 5
        : pcs.length;
  const finished = progress >= count;
  const [options, choices] = useState(() => shuffle(c, initLevel));
  function shuffle(answer: string, l: number) {
    const arr = [answer];
    while (arr.length < Math.min(4, pools[l].length))
      arr.splice(
        Math.floor(Math.random() * (arr.length + 1)),
        0,
        random(pools[l].filter((a) => !arr.includes(a))),
      );
    return arr;
  }
  function stop() {
    pace(false);
    automatic(false);
    timers.current.forEach(clearTimeout);
    timers.current = [];
    silence();
    light([]);
  }
  useEffect(
    () => () => {
      timers.current.forEach(clearTimeout);
      silence();
    },
    [],
  );
  function advanceQuiz() {
    if (!auto || finished) return;
    if (scaleRun) {
      key((root + 1 + Math.floor(Math.random() * 11)) % 12);
      kind(Math.floor(Math.random() * kinds.length));
    } else set(choose(pools[level], c));
    turn((r) => r + 1);
    step(0);
    wrong(0);
    mark("");
    remember("");
    msg("");
    hint(false);
    light([]);
  }
  function nextQuiz() {
    fresh();
    if (scaleRun) {
      key((root + 1 + Math.floor(Math.random() * 11)) % 12);
      kind(Math.floor(Math.random() * kinds.length));
    }
  }
  function fresh(l = level) {
    stop();
    const next = choose(pools[l], c);
    set(next);
    choices(shuffle(next, l));
    levelSet(l);
    turn(round + 1);
    step(0);
    wrong(0);
    remember("");
    mark("");
    msg("");
    hint(false);
    mic.toggle(false);
    latch.current = false;
    pick(Math.floor(Math.random() * 6));
    pos(1 + Math.floor(Math.random() * 4));
  }
  function demo() {
    stop();
    if (single) {
      strum(c);
      return;
    }
    const list = scaleRun ? seq : mode === 4 ? pcs.map(playTone) : [target];
    list.forEach((m, j) => {
      play(m, 0, j * 0.48, 0.4);
      if (!ear)
        timers.current.push(window.setTimeout(() => light([m]), j * 480));
    });
    timers.current.push(window.setTimeout(() => light([]), list.length * 480));
  }
  function check(ok: boolean, heard: string) {
    if (finished) return;
    if (!ok) {
      wrong(miss + 1);
      const wanted = single ? c : mode === 4 ? note(target) : pitch(target);
      remember(
        "第 " +
          (progress + 1) +
          " 项，目标是 " +
          (finger ? num + 1 + " 弦 " : "") +
          wanted +
          "，" +
          (mic.on ? heard : "你选了 " + heard) +
          "。" +
          (single
            ? "先比较最低发声弦，再看按弦的位置。"
            : mode === 4
              ? "先从根音唱到 " +
                degrees[progress] +
                " 级，再找 " +
                wanted +
                "。"
              : finger
                ? "在指定弦从空弦开始，每升一个半音向右移一品。"
                : scaleRun
                  ? "把这个音和前后相邻音连起来慢弹三遍。"
                  : "先听目标音，再拨一根弦对比高低。"),
      );
      mark(single || mode === 4 ? c : pitch(target));
      msg(
        heard +
          "，再试一次。" +
          (scaleRun ? "注意八度。" : finger ? "请用指定琴弦。" : ""),
      );
      return;
    }
    step(progress + 1);
    msg(
      progress + 1 === count
        ? "这一组完成了！" +
            (mistake ||
              (single
                ? "一次认出了 " + c + "，试着不看图按出这个和弦。"
                : scaleRun
                  ? "每个音第一次就找对了，试着从高音倒着弹回来。"
                  : "这轮每一项都一次找对，换一组巩固。"))
        : "找对了，继续。",
    );
    hint(false);
    if ((ear || finger) && progress + 1 < count) {
      const s = (num + 1 + Math.floor(Math.random() * 5)) % 6,
        f = 1 + Math.floor(Math.random() * 4);
      pick(s);
      pos(f);
      if (ear && !mic.on) play(tuning[s] + f);
    }
    if (progress + 1 === count) {
      pace(false);
      mic.toggle(false);
    }
  }
  useEffect(() => {
    if (!mic.on || finished || single) return;
    if (!mic.freq) {
      latch.current = false;
      return;
    }
    if (latch.current) return;
    const id = setTimeout(() => {
      latch.current = true;
      check(mic.m === target, "听到 " + pitch(mic.m));
    }, 165);
    return () => clearTimeout(id);
  }, [mic.m, mic.on, finished, target]);
  const title = scaleRun
    ? names[root] + " " + kinds[scale]
    : single
      ? "认出这个指法"
      : finger
        ? "第 " + (num + 1) + " 弦 · " + note(target)
        : ear
          ? "听音找位置"
          : c + " · 第 " + (progress + 1) + " 个构成音";
  const prompt = single
    ? "读图后选出和弦名称。"
    : finger
      ? "在第 1 到 4 品内点击目标位置。"
      : ear
        ? "先试听，在指板上找出同一音高，注意八度。"
        : scaleRun
          ? "按顺序弹出一个八度，可点击指板或使用麦克风。"
          : "从根音开始，按音级顺序点出和弦音，任意八度均可。";
  return (
    <>
      <section className="panel pad">
        <div className="row">
          {(mode === 4 || single) && (
            <Select label="难度" items={levels} value={level} change={fresh} />
          )}
          {scaleRun && (
            <>
              <Select
                label="主音"
                items={names}
                value={root}
                change={(i) => {
                  fresh();
                  key(i);
                }}
              />
              <Select
                label="音阶"
                items={kinds}
                value={scale}
                change={(i) => {
                  fresh();
                  kind(i);
                }}
              />
            </>
          )}
          <div className="spacer" />
          <button onClick={nextQuiz}>
            <RotateCcw />
            {scaleRun ? "随机调式" : "换一题"}
          </button>
        </div>
        <div className="quizFocus">
          {single && diagram(c)}
          <div>
            <small>
              已完成 {progress} / {count}　·　重试 {miss} 次
            </small>
            <h1>{finished ? "本轮完成" : title}</h1>
            <p>{prompt}</p>
            {(single || mode === 4) && (
              <p className="gold">
                {degrees.join(" · ")}
                {show || finished ? "　" + pcs.map(note).join(" · ") : ""}
              </p>
            )}
            {scaleRun && <p className="gold">{seq.map(pitch).join("　")}</p>}
          </div>
        </div>
        {!finished && (
          <>
            <div className="row">
              {(scaleRun || mode === 4) && !mic.on && (
                <>
                  <button
                    onClick={() => {
                      stop();
                      audio();
                      pace(!pacing);
                    }}
                  >
                    {pacing ? "停止节拍" : "开节拍"}
                  </button>
                  {pacing && (
                    <>
                      <label>
                        <input
                          aria-label="练习速度"
                          type="range"
                          min={40}
                          max={160}
                          step={2}
                          value={tempo}
                          onChange={(e) => changeTempo(+e.target.value)}
                        />{" "}
                        {tempo} BPM
                      </label>
                      <Pace
                        bpm={tempo}
                        stop={() => pace(false)}
                        onBarPair={advanceQuiz}
                      />
                      <label>
                        <input
                          type="checkbox"
                          checked={auto}
                          onChange={(e) => automatic(e.target.checked)}
                        />
                        每两小节随机换题
                      </label>
                    </>
                  )}
                </>
              )}
              <button onClick={demo} disabled={mic.on}>
                <Volume2 />
                {ear ? "播放目标音" : "试听示范"}
              </button>
              <button onClick={() => hint(!show)}>
                {show ? "收起提示" : "查看提示"}
              </button>
              {(scaleRun || ear) && (
                <button
                  onClick={() => {
                    stop();
                    mic.toggle(!mic.on);
                  }}
                >
                  <Mic />
                  {mic.on ? "关闭麦克风" : "单音检测"}
                </button>
              )}
              {scaleRun && <strong>目标 {pitch(target)}</strong>}
              {show && (
                <strong>
                  {single
                    ? pcs.map(note).join(" · ")
                    : finger || ear
                      ? num + 1 + " 弦 " + fret + " 品 · " + pitch(target)
                      : scaleRun
                        ? locate(target).s +
                          1 +
                          " 弦 " +
                          locate(target).f +
                          " 品"
                        : pcs.map(note).join(" · ")}
                </strong>
              )}
            </div>
            {(scaleRun || ear) && (
              <small>
                {mic.on
                  ? "请单独拨音，换音前先止音。" +
                    (mic.freq ? " 正在听 " + pitch(mic.m) : "")
                  : mic.state || "单音检测只在本机处理，不保存录音。"}
              </small>
            )}
            {single ? (
              <div className="row">
                {options.map((s) => (
                  <button key={s} onClick={() => check(c === s, s)}>
                    {s}
                  </button>
                ))}
              </div>
            ) : (
              <div className="boardwrap">
                <Board
                  lit={lit}
                  scale={show ? [target % 12] : []}
                  onPick={(m, s, f) => {
                    if (!mic.on) play(m);
                    check(
                      finger
                        ? s === num && f === fret
                        : mode === 4
                          ? m % 12 === target % 12
                          : m === target,
                      pitch(m),
                    );
                  }}
                />
              </div>
            )}
          </>
        )}
        <p aria-live="polite" className="gold">
          {info}
        </p>
        {finished && (
          <div className="row">
            <button onClick={nextQuiz}>
              下一组 <ArrowRight />
            </button>
            {(single || mode === 4) && (
              <button onClick={() => go(3, c)}>查看 {c} 和弦</button>
            )}
          </div>
        )}
      </section>
      {finished && (
        <CheckIn
          key={round}
          mode={mode}
          focus={weak || (mode === 4 || single ? c : undefined)}
          summary={
            (scaleRun
              ? names[root] + kinds[scale]
              : single || mode === 4
                ? c
                : drills[mode].title) +
            " · 完成 " +
            count +
            " 项，重试 " +
            miss +
            " 次。" +
            mistake
          }
        />
      )}
    </>
  );
}
export function Train({ mode, initial }: { mode: number; initial?: string }) {
  const [quiz, switchQuiz] = useState(false);
  return (
    <>
      <div className="row">
        <button onClick={() => go(0)}>
          <ChevronLeft />
          首页
        </button>
        <h2>{drills[mode].title}</h2>
        <div className="spacer" />
        {mode === 1 && (
          <button
            onClick={() => {
              silence();
              switchQuiz(!quiz);
            }}
          >
            {quiz ? "返回跟练" : "看图认和弦"}
          </button>
        )}
        {mode === 2 && <button onClick={() => go(11, 7)}>听音找音</button>}
        {mode === 4 && <button onClick={() => go(11, 6)}>指板记忆</button>}
        {mode === 3 && <button onClick={() => go(11, 8)}>四拍实验</button>}
      </div>
      {mode === 8 ? (
        <Four />
      ) : [0, 3, 5].includes(mode) || (mode === 1 && !quiz) ? (
        <ClockDrill mode={mode} />
      ) : (
        <QuizDrill mode={mode} initial={initial} />
      )}
    </>
  );
}
