import { listenAttacks } from "./attack";
import {
  useRef,
  useEffect,
  useState,
  createContext,
  useContext,
  useId,
  type CSSProperties,
} from "react";
import {
  ArrowRight,
  CalendarCheck,
  Mic,
  BookOpen,
  Check,
  ChevronRight,
  Flame,
  Play,
  Square,
  Lock,
  AudioLines,
  Headphones,
  Music2,
  Drum,
  Guitar,
  Grid2X2,
  Layers,
  Route,
  Timer,
  Mic2,
  Disc3,
} from "lucide-react";
import { go } from "./navigation";
import { audio, pad, range, play, silence } from "./engine";

export const date = (ago = 0) => {
  const d = new Date();
  d.setDate(d.getDate() - ago);
  return [d.getFullYear(), pad(d.getMonth() + 1), pad(d.getDate())].join("-");
};
export const drills = [
  {
    title: "跟拍换和弦",
    hint: "看下一和弦，按拍切换",
    icon: Layers,
    tone: "#ffb266",
  },
  {
    title: "单和弦训练",
    hint: "看指法，每四拍换一次",
    icon: Guitar,
    tone: "#ae9afa",
  },
  {
    title: "音阶训练",
    hint: "按顺序找出每个音",
    icon: AudioLines,
    tone: "#83d4be",
  },
  {
    title: "节奏训练",
    hint: "读节奏卡，跟着敲拍",
    icon: Drum,
    tone: "#f99b95",
  },
  {
    title: "找和弦音",
    hint: "在指板寻找指定和弦音",
    icon: Grid2X2,
    tone: "#8abff2",
  },
  {
    title: "自选和弦练习",
    hint: "选好四个和弦，循环跟弹",
    icon: Route,
    tone: "#e6ca79",
  },
  {
    title: "指板记忆",
    hint: "从指定弦找出目标音",
    icon: Music2,
    tone: "#9db8fc",
  },
  {
    title: "单音听辨",
    hint: "听一个音，再从指板找出",
    icon: Headphones,
    tone: "#8bd9b4",
  },
  { title: "四拍实验", hint: "区分重音和抢拍", icon: Disc3, tone: "#f7af70" },
];
export type Take = {
  day: string;
  mode: number;
  note: string;
  summary: string;
  beats?: number[];
  review?: boolean;
  focus?: string;
};
export const Diary = createContext<{
  music: ReturnType<typeof usePickMusic>;
  days: string[];
  sign: () => void;
  log: Take[];
  add: (a: Take) => void;
}>({
  music: { start: async () => {}, stop: () => {}, playing: false, error: false },
  days: [],
  sign: () => {},
  log: [],
  add: () => {},
});
export const daysOf = (log: Take[]) =>
  Array.from(new Set(log.map((r) => r.day)));
export function listen(times: number[], accent = true) {
  silence();
  times.forEach((t, i) =>
    play(
      64,
      0,
      t / 1000,
      Math.min(0.68, ((times[i + 1] ?? t + 700) - t) / 1200),
      accent && i === 2 ? 1 : 0.32,
    ),
  );
}
export function CheckIn({
  mode,
  summary,
  beats,
  focus,
}: {
  mode: number;
  summary: string;
  beats?: number[];
  focus?: string;
}) {
  const { log, add } = useContext(Diary),
    [note, set] = useState(""),
    [saved, done] = useState(false),
    [writing, write] = useState(false),
    [review, repeat] = useState(false);
  const card = useRef<HTMLElement>(null);
  useEffect(() => {
    const frame = requestAnimationFrame(() =>
      card.current?.scrollIntoView({
        block: "nearest",
        behavior: matchMedia("(prefers-reduced-motion: reduce)").matches
          ? "instant"
          : "smooth",
      }),
    );
    return () => cancelAnimationFrame(frame);
  }, []);
  const first = !log.some((l) => l.day === date());
  return (
    <section ref={card} className="panel pad reflection">
      {saved ? (
        <div className="row">
          <strong>
            <Check size={17} /> 今日已打卡
          </strong>
          <div className="spacer" />
          <button onClick={() => go(9)}>
            查看记录 <ArrowRight />
          </button>
          <button onClick={() => go(0)}>回首页</button>
        </div>
      ) : (
        <>
          <div className="row">
            <button
              className="primary"
              onClick={() => {
                add({
                  day: date(),
                  mode,
                  note: note.trim(),
                  summary,
                  beats,
                  review,
                  focus,
                });
                done(true);
              }}
            >
              <Check />
              {first ? "完成打卡" : "保存本次练习"}
            </button>
            <button aria-expanded={writing} onClick={() => write(!writing)}>
              <BookOpen />
              {writing ? "收起心得" : "写心得"}
            </button>
            <div className="spacer" />
            <label>
              <input
                type="checkbox"
                checked={review}
                onChange={(e) => repeat(e.target.checked)}
              />{" "}
              下次优先复习
            </label>
          </div>
          {writing && (
            <>
              <div className="row">
                {[
                  "这次很顺，再试快一点",
                  "还有些生疏，明天再练",
                  "放慢一点，先把节奏弹稳",
                ].map((s, i) => (
                  <button
                    key={s}
                    className={note === s ? "on" : ""}
                    onClick={() => {
                      set(s);
                      repeat(i > 0);
                    }}
                  >
                    {s}
                  </button>
                ))}
              </div>
              <input
                className="journalInput"
                value={note}
                onChange={(e) => set(e.target.value)}
                placeholder="或写一句练习心得…"
                maxLength={100}
              />
            </>
          )}
        </>
      )}
    </section>
  );
}
const prizes = [
  ["初响", "#ffb862", "欢乐颂", "贝多芬"],
  ["暮紫", "#b99afa", "致爱丽丝", "贝多芬"],
  ["松石", "#65d2be", "演艺人", "斯科特·乔普林"],
  ["落霞", "#fa8d81", "阿斯图里亚斯", "阿尔贝尼兹"],
  ["星夜", "#89baff", "阿尔罕布拉宫的回忆", "塔雷加"],
] as const;
const limits = [1, 3, 7, 14, 30];
const tier = (days: number) =>
  Math.max(
    0,
    limits.findLastIndex((n) => n <= days),
  );

// Start in the click handler so mobile browsers treat playback as user initiated.
function usePickMusic() {
  const player = useRef<AbortController | null>(null);
  const [playing, setPlaying] = useState(false);
  const [error, setError] = useState(false);
  function stop() {
    player.current?.abort();
    player.current = null;
    setPlaying(false);
    setError(false);
  }
  async function start(i: number) {
    stop();
    const controller = new AbortController();
    const { signal } = controller;
    player.current = controller;
    const path = "./rewards/" + limits[i];
    const volume = 0.65;
    setPlaying(true);
    const done = () => {
      if (!signal.aborted) stop();
    };
    const fail = () => {
      if (signal.aborted) return;
      stop();
      setError(true);
    };
    const timeout = window.setTimeout(fail, 10000);
    signal.addEventListener("abort", () => clearTimeout(timeout));
    try {
      const clip = new Audio(path + ".mp3");
      clip.volume = volume;
      clip.onended = done;
      signal.addEventListener("abort", () => clip.pause());
      let timer: number | undefined;
      try {
        await Promise.race([
          clip.play(),
          new Promise((_, reject) => {
            timer = window.setTimeout(reject, 3000);
          }),
        ]);
        if (signal.aborted) return;
        clip.onerror = fail;
        clearTimeout(timeout);
        return;
      } catch {
        clip.onended = null;
        clip.pause();
      } finally {
        clearTimeout(timer);
      }
    } catch {
      // Some embedded browsers lack a usable media element.
    }
    if (signal.aborted) return;
    // Decode the full PCM file without relying on MP3 or media range requests.
    try {
      const ctx = audio();
      const res = await fetch(path + ".wav", { signal });
      if (!res.ok) return fail();
      const buffer = await ctx.decodeAudioData(await res.arrayBuffer());
      if (signal.aborted) return;
      if (ctx.state !== "running") return fail();
      const source = ctx.createBufferSource();
      const gain = ctx.createGain();
      gain.gain.value = volume;
      source.buffer = buffer;
      source.connect(gain).connect(ctx.destination);
      source.onended = done;
      source.start();
      signal.addEventListener("abort", () => source.stop());
      clearTimeout(timeout);
    } catch {
      fail();
    }
  }
  useEffect(() => {
    window.addEventListener("hashchange", stop);
    document.addEventListener("visibilitychange", stop);
    return () => {
      window.removeEventListener("hashchange", stop);
      document.removeEventListener("visibilitychange", stop);
      player.current?.abort();
      player.current = null;
    };
  }, []);
  return { start, stop, playing, error };
}

export function useDailyReward(days: string[], sound: boolean) {
  const [count, show] = useState(0);
  const music = usePickMusic();
  function celebrate(today: string) {
    if (days.includes(today)) return;
    const total = days.length + 1;
    show(total);
    if (sound) void music.start(tier(total));
  }
  useEffect(() => {
    if (!count) return;
    const dismiss = (e: Event) => {
      show(0);
      if (e.target instanceof Element && e.target.closest(".rewardReplay"))
        return;
      music.stop();
    };
    const timer = window.setTimeout(() => show(0), 6600);
    window.addEventListener("pointerdown", dismiss, true);
    window.addEventListener("keydown", dismiss, true);
    window.addEventListener("hashchange", dismiss);
    return () => {
      clearTimeout(timer);
      window.removeEventListener("pointerdown", dismiss, true);
      window.removeEventListener("keydown", dismiss, true);
      window.removeEventListener("hashchange", dismiss);
    };
  }, [count]);
  const i = tier(count),
    [name, color, title, composer] = prizes[i];
  const unlocked = count === limits[i];
  return {
    celebrate,
    music,
    toast: count > 0 && (
      <div
        className="checkCelebration"
        role="status"
        style={{ "--pick": color } as CSSProperties}
      >
        <div className="checkMedal" aria-hidden="true">
          {range(unlocked ? 16 : 8).map((k) => (
            <i
              key={k}
              style={
                {
                  "--angle": k * (unlocked ? 22.5 : 45) + "deg",
                } as CSSProperties
              }
            />
          ))}
          <Pick i={i} />
        </div>
        <div className="checkCopy">
          <span>
            <Check size={16} /> 签到成功 · 累计 {count} 天
          </span>
          <strong>
            {unlocked ? "解锁" : "当前"}「{name}」拨片
          </strong>
          <small>
            <Music2 size={14} />{" "}
            {!sound
              ? "签到音乐已关闭"
              : music.error
                ? "播放失败，可在首页重试"
                : title + " · " + composer}
          </small>
        </div>
      </div>
    ),
  };
}

function Pick({ i, locked = false }: { i: number; locked?: boolean }) {
  const glow = useId();
  const c = locked ? "#4b4c54" : prizes[i][1];
  return (
    <svg className="pickArt" viewBox="0 0 94 98" aria-hidden="true">
      <defs>
        <linearGradient id={glow} x2="0.75" y2="1">
          <stop stopColor={c} />
          <stop offset=".45" stopColor={c} />
          <stop offset="1" stopColor={locked ? "#292931" : "#68432f"} />
        </linearGradient>
      </defs>
      <path
        d="M4 27C3 -3 91 -3 90 27Q88 56 56 89Q47 99 38 89Q6 56 4 27"
        fill={"url(#" + glow + ")"}
        stroke={c}
        strokeWidth="2"
      />
      <path
        d="M10 28C8 5 86 5 84 28Q79 55 52 84Q47 89 42 84Q15 55 10 28"
        fill="none"
        stroke="#13151a"
        strokeOpacity=".5"
        strokeDasharray="2 2"
      />
      {range(9).map((j) => {
        const h = [5, 10, 16, 9, 23, 13, 6, 11, 4][(j + i) % 9];
        return (
          <path
            key={j}
            stroke="#25232a"
            strokeWidth="3.6"
            strokeLinecap="round"
            d={"M" + (23 + j * 6) + " " + (38 - h / 2) + "v" + h}
          />
        );
      })}
      <text
        x="47"
        y="67"
        fontSize="10"
        textAnchor="middle"
        fill="#211f25"
        fontWeight="700"
      >
        {pad(i + 1)}
      </text>
    </svg>
  );
}
export function Collection() {
  const { log, days, music } = useContext(Diary),
    [which, pick] = useState(() => tier(days.length)),
    [page, change] = useState(0);
  const earned = days.toReversed()[limits[which] - 1];
  const r = log.findLast((l) => l.day === earned);
  return (
    <>
      <section className="panel pad">
        <div className="row">
          <h2>我的拨片</h2>
          <div className="spacer" />
          <strong>累计签到 {days.length} 天</strong>
        </div>
        <div className="weekdays">
          {range(7).map((i) => {
            const d = date(6 - i);
            return (
              <div key={d} className={i === 6 ? "now" : ""}>
                <small>{d.slice(5)}</small>
                <b className={days.includes(d) ? "hit" : ""}>
                  {days.includes(d) ? <Check size={16} /> : "·"}
                </b>
              </div>
            );
          })}
        </div>
        <div className="cabinet">
          {prizes.map(([n], i) => (
            <button
              key={i}
              className={i === which ? "selected" : ""}
              onClick={() => {
                music.stop();
                pick(i);
              }}
            >
              <Pick i={i} locked={limits[i] > days.length} />
              <b>{n}</b>
              <small>
                {days.length < limits[i] ? (
                  <Lock size={12} />
                ) : (
                  <Check size={12} />
                )}{" "}
                {limits[i]} 天
              </small>
            </button>
          ))}
        </div>
        <div className="row pickMusic">
          <span>
            《{prizes[which][2]}》 · {prizes[which][3]}
          </span>
          <div className="spacer" />
          {earned && (
            <button
              className="rewardReplay"
              onClick={() =>
                music.playing ? music.stop() : music.start(which)
              }
            >
              {music.playing ? <Square /> : <Play />}
              {music.error
                ? "播放失败，重试"
                : music.playing
                  ? "停止"
                  : "重听片段"}
            </button>
          )}
        </div>
        {r ? (
          <div className="row">
            <span>
              {r.day} · {drills[r.mode].title}　{r.note}
            </span>
            {r.beats && (
              <button
                onClick={() => {
                  music.stop();
                  listen(r.beats!);
                }}
              >
                回听那四拍
              </button>
            )}
          </div>
        ) : earned ? (
          <p>
            {earned} · 签到解锁「{prizes[which][0]}」
          </p>
        ) : (
          <p>
            再签到 {limits[which] - days.length} 天，收藏「{prizes[which][0]}
            」。中间休息也不会丢失进度。
          </p>
        )}
      </section>
      <section className="panel pad">
        <div className="row">
          <h2>练习日记</h2>
          <div className="spacer" />
          <button disabled={!page} onClick={() => change(page - 1)}>
            较新
          </button>
          <button
            disabled={(page + 1) * 5 >= log.length}
            onClick={() => change(page + 1)}
          >
            更早
          </button>
        </div>
        {log.slice(page * 5, page * 5 + 5).map((r, i) => (
          <div key={i} className="row entry">
            <div>
              <b>
                {r.day} · {drills[r.mode].title}
              </b>
              {r.note && <p>{r.note}</p>}
              <small>{r.summary}</small>
            </div>
            <div className="spacer" />
            {r.beats && <button onClick={() => listen(r.beats!)}>回听</button>}
            <button onClick={() => go(11, r.mode)}>再练一次</button>
          </div>
        ))}
        {!log.length && (
          <div className="row">
            <p>练完一轮后可以在这里查看记录。</p>
            <button onClick={() => go(11, 8)}>四拍实验</button>
          </div>
        )}
      </section>
    </>
  );
}
const entries = [
  ...drills.slice(0, 4).map((d, i) => ({ ...d, open: () => go(11, i) })),
  {
    title: "调音器",
    hint: "逐弦校音，听标准音",
    tone: "#69d3b4",
    icon: Mic2,
    open: () => go(6, 0),
  },
  {
    title: "节拍器",
    hint: "调节速度、拍号与细分",
    tone: "#78bcff",
    icon: Timer,
    open: () => go(6, 1),
  },
  {
    title: "查和弦",
    hint: "按根音查指法与构成音",
    tone: "#b69aff",
    icon: BookOpen,
    open: () => go(3),
  },
  ...drills.slice(4, 6).map((d, i) => ({ ...d, open: () => go(11, i + 4) })),
];
export const lessonMode = [
  8, 6, 6, 1, 4, 0, 4, 7, 6, 3, 7, 7, 7, 2, 2, 2, 2, 2, 5, 2, 2, 2, 2, 2, 5, 4,
  1, 4, 1, 5, 5, 0,
];
export function Home({ n, started }: { n: number; started: boolean }) {
  const { log, days, sign, music } = useContext(Diary);
  const last = log[0],
    m = last?.review
      ? last.mode
      : [8, 0, 6, 3, 1, 2, 5, 7, 4][daysOf(log).length % 9];
  const signed = days.includes(date()),
    practiced = log.some((l) => l.day === date());
  const track = prizes[tier(days.length)][2];
  return (
    <>
      <section className="hero mission">
        <div className="missionHead">
          <div className="tag">
            <Flame size={16} />
            <span>今日练习</span> <em /> 累计签到 {days.length} 天
          </div>
          <button
            className={"signAction" + (signed ? " signed" : "")}
            onClick={sign}
            disabled={signed}
          >
            {signed ? <Check size={16} /> : <CalendarCheck size={16} />}
            {signed ? "今日已签到" : "今日签到"}
          </button>
        </div>
        <h1>{m === 8 ? "把四拍弹稳" : drills[m].title}</h1>
        <div className="welcomeTip">
          {signed && (
            <button
              className="rewardReplay"
              title={"《" + track + "》"}
              onClick={() =>
                music.playing ? music.stop() : music.start(tier(days.length))
              }
            >
              {music.playing ? (
                <Square size={14} />
              ) : (
                <Play size={14} fill="currentColor" />
              )}
              {music.error
                ? "播放失败，重试"
                : music.playing
                  ? "停止播放"
                  : "重听签到曲"}
            </button>
          )}
          <button onClick={() => go(9)}>
            我的成长 <ChevronRight size={14} />
          </button>
        </div>
        <div className="actions">
          <button className="primary" onClick={() => go(11, m)}>
            <Play size={16} fill="currentColor" />
            {last?.review ? "继续复习" : practiced ? "再练一轮" : "开始练习"}
          </button>
          <button onClick={() => go(1, n)}>
            <BookOpen />
            {started ? "继续看课" : "看第一课"}
          </button>
        </div>
      </section>
      <div className="drillGrid">
        {entries.map(({ title, hint, icon: Icon, tone, open }) => (
          <button
            key={title}
            aria-label={title}
            className="drillTile panel"
            onClick={open}
          >
            <span style={{ background: tone + "1a", color: tone }}>
              <Icon />
            </span>
            <div>
              <h3>{title}</h3>
              <small>{hint}</small>
            </div>
            <ChevronRight size={16} />
          </button>
        ))}
      </div>
    </>
  );
}
export function Four() {
  const [hint, answer] = useState(""),
    [taps, set] = useState<number[]>([]),
    [prev, last] = useState<number>(),
    [round, next] = useState(0);
  const times = taps.map((t) => Math.round(t - taps[0])),
    gaps = times.slice(1).map((t, i) => t - times[i]),
    diff = Math.max(...gaps) - Math.min(...gaps),
    i = gaps.indexOf(Math.min(...gaps)) + 1;
  const finished = times.length === 4;
  const input = useRef<AbortController | null>(null);
  const [state, listenState] = useState<"off" | "pending" | "listening">("off"),
    [error, problem] = useState("");
  const listening = state !== "off";
  const meter = useRef<HTMLMeterElement>(null);
  function cancel() {
    input.current?.abort();
    input.current = null;
    listenState("off");
  }
  useEffect(() => {
    function hidden() {
      if (document.hidden && input.current) {
        cancel();
        set([]);
      }
    }
    document.addEventListener("visibilitychange", hidden);
    return () => {
      input.current?.abort();
      document.removeEventListener("visibilitychange", hidden);
    };
  }, []);
  async function playFour() {
    if (input.current) {
      cancel();
      set([]);
      return;
    }
    silence();
    problem("");
    const controller = new AbortController();
    input.current = controller;
    listenState("pending");
    let arrivals: number[] = [];
    function failed() {
      if (!controller.signal.aborted) {
        cancel();
        set([]);
        problem("未能使用麦克风，请检查权限或改用点按。");
      }
    }
    try {
      await listenAttacks(
        controller.signal,
        (time) => {
          const at = time * 1000,
            gap = at - (arrivals.at(-1) ?? -Infinity);
          if (gap < 150) return;
          arrivals = gap > 3000 ? [at] : [...arrivals, at];
          set(arrivals);
          if (arrivals.length === 4) cancel();
        },
        (x) => {
          if (meter.current) meter.current.value = x;
        },
        failed,
      );
      if (controller.signal.aborted) return;
      if (finished) {
        last(diff);
        next(round + 1);
      }
      set([]);
      listenState("listening");
    } catch {
      failed();
    }
  }
  function tap() {
    if (input.current) return;
    let now = performance.now();
    if (taps.length && now - taps.at(-1)! < 120) return;
    silence();
    if (finished) {
      last(diff);
      next(round + 1);
    }
    set(finished || now - taps.at(-1)! > 3000 ? [now] : [...taps, now]);
  }
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (
        e.code === "Space" &&
        !e.repeat &&
        !(e.target as Element).closest(
          "button:not(.tapPad),input,textarea,select,dialog,a",
        )
      ) {
        e.preventDefault();
        tap();
      }
    };
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  });
  const longest = gaps.indexOf(Math.max(...gaps)) + 1;
  const feedback =
    diff <= times[3] * 0.05
      ? "四拍间隔比较均匀。再试一次，只把第三下弹响，保持速度不变。"
      : gaps[0] > gaps[1] && gaps[1] > gaps[2]
        ? "越弹越快了。第三、四拍之间多留一点时间，边数边弹。"
        : gaps[0] < gaps[1] && gaps[1] < gaps[2]
          ? "越弹越慢了。听均匀版，跟着它把最后两拍连起来。"
          : "第 " +
            i +
            " 到第 " +
            (i + 1) +
            " 拍最短，第 " +
            longest +
            " 到第 " +
            (longest + 1) +
            " 拍最长。先听均匀版，跟着重来一次。";
  const summary = feedback + " 三段间隔为 " + gaps.join("、") + " 毫秒。";
  return (
    <>
      <section className="panel pad">
        <h2>先听一听</h2>
        <p>
          听同一根空弦，轻声数一、二、三、四。哪一组的第三声更响，同时仍然落在拍子上？
        </p>
        <div className="row">
          {["A", "B"].map((v, i) => (
            <button
              key={v}
              disabled={listening}
              onClick={() => listen([0, 800, i ? 1600 : 1370, 2400], !!i)}
            >
              <Play />听 {v}
            </button>
          ))}
          <div className="spacer" />
          <button
            onClick={() =>
              answer(
                "A 的第三声提前了 230 毫秒。再听 B，第三下和你的手指一起落下了吗？",
              )
            }
          >
            我选 A
          </button>
          <button
            onClick={() =>
              answer("答对了。B 每隔 800 毫秒响一次，第三下只改变了响度。")
            }
          >
            我选 B
          </button>
        </div>
        {hint && <p className="gold">{hint}</p>}
      </section>
      <section className="panel pad">
        <div className="row">
          <h2>跟练四拍</h2>
          <div className="spacer" />
          <button onClick={playFour}>
            <Mic />
            {state === "pending"
              ? "取消授权"
              : listening
                ? "停止识别"
                : "用琴弹四拍"}
          </button>
        </div>
        <p>
          {state === "pending"
            ? "请允许浏览器使用麦克风。"
            : listening
              ? "请均匀拨四下空弦，识别完成后自动关闭麦克风。"
              : "点下方按钮、按空格或用麦克风弹四下，保持间隔均匀。"}
        </p>
        {error && <small role="alert">{error}</small>}
        <div className="steps">
          {range(4).map((j) => (
            <b key={j} className={taps.length > j ? "lit" : ""}>
              {j + 1}
            </b>
          ))}
        </div>
        {listening ? (
          <span className="micMeter">
            <meter ref={meter} min={0} max={1} value={0} />
            已识别 {taps.length} / 4
          </span>
        ) : (
          <button className="tapPad" onClick={tap}>
            {finished
              ? "再来一轮"
              : taps.length
                ? "继续 · 第 " + (taps.length + 1) + " 拍"
                : "点这里敲第一拍"}
          </button>
        )}
        {finished && !listening && (
          <>
            <p>
              {summary}
              {prev !== undefined &&
                " 间隔相差从 " + prev + " 变成 " + diff + " 毫秒。"}
            </p>
            <div className="row">
              <button onClick={() => listen(times)}>
                <Play />
                回听我的四拍
              </button>
              <button
                onClick={() => listen(times.map((_, i) => (times[3] * i) / 3))}
              >
                <Play />
                听均匀版
              </button>
            </div>
          </>
        )}
      </section>
      {finished && (
        <CheckIn key={round} mode={8} summary={summary} beats={times} />
      )}
    </>
  );
}
