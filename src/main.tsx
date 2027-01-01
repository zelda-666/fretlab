import { Handout, booklet } from "./Handout";
import { Transcribe } from "./Transcribe";
import { Player } from "./Player";
import React, { useEffect, useState, useRef } from "react";
import { createRoot } from "react-dom/client";
import {
  House,
  BookOpen,
  Guitar as GuitarIcon,
  AudioLines,
  FlaskConical,
  Library,
  FolderOpen,
  PanelLeft,
  Settings,
  Search,
  Flame,
  Clock3,
  ChevronRight,
  Play,
  ListMusic,
  CheckCircle2,
  ChevronLeft,
  X,
  Target,
  SquarePen,
  Bookmark,
  Download,
  Upload,
  ChartNoAxesColumn,
  FileAudio,
} from "lucide-react";
import lessons from "./lessons.json";
import { material, stages, stage } from "./course";
import {
  useLocal,
  chords,
  pad,
  duration,
  range,
  config,
  warm,
  silence,
  saveFile,
} from "./engine";
import { Guitar, Select } from "./Guitar";
import { Practice, Theory, Dictionary } from "./Tools";
import { Studio, LibraryPage, Score } from "./Studio";
import "./style.css";
const links = [
  "学习首页",
  "系统课程",
  "模拟吉他",
  "和弦百科",
  "乐理实验室",
  "曲谱中心",
  "练习中心",
  "创作工作室",
  "我的作品",
  "学习档案",
  "音频扒谱",
];
const icons = [
  House,
  BookOpen,
  GuitarIcon,
  Library,
  FlaskConical,
  ListMusic,
  Target,
  AudioLines,
  FolderOpen,
  ChartNoAxesColumn,
  FileAudio,
];
const groups: Record<number, string> = {
  0: "学习",
  3: "练习与工具",
  7: "创作",
};
const date = (ago = 0) => {
  let d = new Date();
  d.setDate(d.getDate() - ago);
  return [d.getFullYear(), pad(d.getMonth() + 1), pad(d.getDate())].join("-");
};
const getPage = () => {
  const [id, arg] = decodeURI(location.hash.slice(1)).split("/");
  return { id: links[+id] ? +id : 0, arg: arg || "" };
};
import { go } from "./navigation";
function Dialog({
  children,
  close,
}: {
  children: React.ReactNode;
  close: () => void;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const d = ref.current!;
    d.showModal();
    return () => d.close();
  }, []);
  return (
    <dialog
      ref={ref}
      onCancel={close}
      onClick={(e) => {
        if (e.target === ref.current) close();
      }}
    >
      <article>
        <button className="close" aria-label="关闭" onClick={close}>
          <X />
        </button>
        {children}
      </article>
    </dialog>
  );
}
function Finder() {
  const [q, set] = useState("");
  const match = (s: string) => s.toLowerCase().includes(q.trim().toLowerCase());
  const items = [
    ...links.map((s, i) => ({ s, open: () => go(i), type: "页面" })),
    ...lessons.map((l, i) => ({
      s: pad(i + 1) + "　" + l.title,
      open: () => go(1, i),
      type: "课程",
    })),
    ...chords.map((s) => ({ s, open: () => go(3, s), type: "和弦" })),
  ].filter((x) => match(x.s));
  return (
    <>
      <h2>
        <Search />
        <input
          autoFocus
          placeholder="搜索课程、和弦、页面"
          value={q}
          onChange={(e) => set(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") items[0]?.open();
          }}
        />
      </h2>
      <div className="results">
        {items.map(({ s, open, type }) => (
          <button key={s} onClick={open}>
            <small>{type}</small>
            {s}
            <ChevronRight />
          </button>
        ))}
        {!items.length && <p>试试输入「音程」或「Am」。</p>}
      </div>
    </>
  );
}
function Lesson({
  n,
  done,
  toggle,
}: {
  n: number;
  done: boolean;
  toggle: () => void;
}) {
  const l = lessons[n],
    m = material[n],
    [tab, set] = useState(0),
    [memo, write] = useLocal("memo" + n, ""),
    [choice, answer] = useLocal("quiz" + n, -1),
    [star, fav] = useLocal("fav" + n, false);
  const options = range(3).map((x) => (x + n * 7 + 1) % 3);
  return (
    <>
      <div className="row">
        <button onClick={() => go(1)}>
          <ChevronLeft />
          全部课程
        </button>
        <span>第 {pad(n + 1)} / 32 课</span>
        <div className="spacer" />
        <button className={star ? "on" : ""} onClick={() => fav(!star)}>
          <Bookmark />
          {star ? "已收藏" : "收藏"}
        </button>
        <button onClick={toggle} className={done ? "on" : "primary"}>
          <CheckCircle2 />
          {done ? "已完成" : "标记完成"}
        </button>
      </div>
      <h1>{l.title}</h1>
      <div className="lesson">
        <Player n={n} />
        <section className="panel pad lessonReader">
          <div className="tabs">
            {["讲义", "随堂测验", "笔记"].map((x, i) => (
              <button
                key={x}
                className={tab === i ? "on" : ""}
                onClick={() => set(i)}
              >
                {x}
              </button>
            ))}
          </div>
          {tab === 0 ? (
            <Handout
              n={n}
              clip={(text) => {
                if (!memo.includes(text))
                  write((memo ? memo + "\n\n" : "") + text + "\n");
                set(2);
              }}
            />
          ) : tab === 1 ? (
            <>
              <h3>{m[3]}</h3>
              {options.map((x) => (
                <button
                  key={x}
                  className={
                    "answer " + (choice === x ? (x ? "wrong" : "right") : "")
                  }
                  onClick={() => answer(x)}
                >
                  {m[4 + x]}
                </button>
              ))}
              {choice >= 0 && (
                <p>
                  {choice === 0
                    ? "答对了！试着在琴上验证。"
                    : "再想一想，可以回到讲义查看提示。"}
                </p>
              )}
            </>
          ) : (
            <>
              <textarea
                placeholder="记下时间点和练习心得…"
                value={memo}
                onChange={(e) => write(e.target.value)}
              />
              <div className="row">
                <small>自动保存到本机</small>
                <div className="spacer" />
                <button
                  disabled={!memo}
                  onClick={() =>
                    saveFile(
                      new Blob([memo], { type: "text/plain;charset=utf-8" }),
                      l.title + " · 我的笔记.txt",
                    )
                  }
                >
                  导出笔记
                </button>
              </div>
            </>
          )}
        </section>
      </div>
      <div className="row">
        <button disabled={!n} onClick={() => go(1, n - 1)}>
          <ChevronLeft />
          上一课
        </button>
        <div className="spacer" />
        <button onClick={() => (n === 31 ? go(7) : go(1, n + 1))}>
          {n === 31 ? "开始创作" : "下一课"}
          <ChevronRight />
        </button>
      </div>
      <Guitar initial={n === 4 ? "E" : n === 5 ? "Am" : "C"} />
    </>
  );
}
function CourseList({ done, current }: { done: number[]; current: number }) {
  const [filter, set] = useState(-1);
  return (
    <>
      <h1>彻底搞懂吉他</h1>
      <div className="row">
        <span>Scotty West · 32 课　已完成 {done.length} 课</span>
        <div className="spacer" />
        <button onClick={booklet}>
          <Download />
          下载整册讲义
        </button>
        <button className="primary" onClick={() => go(1, current)}>
          <Play fill="currentColor" />
          进入第 {pad(current + 1)} 课
        </button>
      </div>
      <div className="tabs">
        <button className={filter === -1 ? "on" : ""} onClick={() => set(-1)}>
          全部
        </button>
        {stages.map((s, i) => (
          <button
            key={s}
            className={filter === i ? "on" : ""}
            onClick={() => set(i)}
          >
            {s}
          </button>
        ))}
      </div>
      {stages.map((s, i) =>
        filter < 0 || i === filter ? (
          <section key={s} className="panel list">
            <h3>
              {pad(i + 1)}　{s}
            </h3>
            {lessons.map((l, n) =>
              stage(n) === i ? (
                <button key={n} onClick={() => go(1, n)}>
                  <small>{pad(n + 1)}</small>
                  {done.includes(n) ? (
                    <CheckCircle2 className="gold" />
                  ) : (
                    <Play />
                  )}
                  {l.title}
                  <div className="spacer" />
                  <small>{duration(l.time)}</small>
                  <ChevronRight />
                </button>
              ) : null,
            )}
          </section>
        ) : null,
      )}
    </>
  );
}
function Home({ n, started }: { n: number; started: boolean }) {
  const l = lessons[n];
  return (
    <>
      <section className="hero">
        <div className="tag">
          <BookOpen size={15} /> 彻底搞懂吉他 <em /> 第 {pad(n + 1)} 课
        </div>
        <h1>{l.title}</h1>
        <div className="meta">
          Scotty West <i />
          <Clock3 size={15} />
          {duration(l.time)}
          <i />共 32 课
        </div>
        <div className="actions">
          <button className="primary" onClick={() => go(1, n)}>
            <Play fill="currentColor" size={17} />
            {started ? "继续学习" : "开始学习"}
          </button>
          <button onClick={() => go(1)}>
            <ListMusic />
            课程目录
          </button>
        </div>
      </section>
      <Guitar />
      <section>
        <div className="bar line">
          <h2>快捷练习</h2>
          <button onClick={() => go(6)}>
            全部练习 <ChevronRight size={15} />
          </button>
        </div>
        <div className="quick">
          {["调音器", "节拍器", "听音训练", "和弦转换"].map((x, i) => (
            <button key={x} className={"quick" + i} onClick={() => go(6, i)}>
              <div className="pic">
                <QuickArt i={i} />
              </div>
              <div>
                <h3>{x}</h3>
                <small>
                  {
                    [
                      "校准六弦音高",
                      "保持节奏稳定",
                      "听辨音程差异",
                      "练习切换指法",
                    ][i]
                  }
                </small>
              </div>
              <ChevronRight size={16} />
            </button>
          ))}
        </div>
      </section>
    </>
  );
}
function QuickArt({ i }: { i: number }) {
  return (
    <svg
      viewBox="0 0 60 60"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.8"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      {
        [
          <g>
            {[8, 18, 28, 14, 40, 25, 13, 21, 8].map((h, j) => (
              <path
                key={j}
                d={"M" + (6 + j * 6) + " " + (30 - h / 2) + "v" + h}
              />
            ))}
          </g>,
          <g>
            <path d="M25 8h10l12 44H13zM21 40h18M28 38l18-25M39 17l9 6" />
            <path strokeWidth="1.6" d="M30 14v15" />
          </g>,
          <g>
            <path d="M9 36v-6a21 21 0 0 1 42 0v7" />
            <rect x="9" y="29" width="11" height="21" rx="5" />
            <rect x="40" y="29" width="11" height="21" rx="5" />
          </g>,
          <g strokeWidth="1.8">
            <path d="M11 11h38v39H11zM11 24h38M11 37h38M24 11v39M36 11v39" />
            {[
              [24, 17],
              [36, 30],
              [11, 44],
            ].map(([x, y]) => (
              <circle key={x} cx={x} cy={y} r="4" fill="currentColor" />
            ))}
          </g>,
        ][i]
      }
    </svg>
  );
}
function App() {
  const [{ id, arg }, nav] = useState(getPage),
    [dialog, setD] = useState(""),
    [menu, toggle] = useState(false),
    [shrink, collapse] = useState(false);
  const [done, finish] = useLocal<number[]>("done", []),
    [cur, current] = useLocal("current", -1),
    [goal, setGoal] = useLocal("goal", 30),
    [log, logTime] = useLocal<Record<string, number>>("log", {});
  const [visits, visit] = useLocal<{ n: number; when: number }[]>("visits", []);
  const today = log[date()] || 0;
  let streak = 0;
  for (let d = today ? 0 : 1; log[date(d)] > 0; d++) streak++;
  const n = cur < 0 ? 0 : cur;
  useEffect(() => {
    const close = () => {
      toggle(false);
      setD("");
    };
    const hash = () => {
      silence();
      nav(getPage());
      close();
      window.scrollTo(0, 0);
    };
    const search = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key === "k") {
        e.preventDefault();
        setD("search");
      }
      if (e.key === "Escape") toggle(false);
    };
    const init = () => warm(Number(localStorage.getItem("fl:guitar")) || 0);
    window.addEventListener("pointerdown", init, { once: true });
    window.addEventListener("keydown", search);
    window.addEventListener("hashchange", hash);
    window.addEventListener("closeNav", close);
    return () => {
      window.removeEventListener("keydown", search);
      window.removeEventListener("hashchange", hash);
      window.removeEventListener("closeNav", close);
      window.removeEventListener("pointerdown", init);
    };
  }, []);
  useEffect(() => {
    document.title = links[id] + " · 弦境 FretLab";
    if (id === 1 && arg && lessons[+arg]) {
      current(+arg);
      visit((prev) => [
        { n: +arg, when: Date.now() },
        ...prev.filter((x) => x.n !== +arg),
      ]);
    }
    let lastAction = id === 0 ? 0 : Date.now();
    const action = () => {
      lastAction = Date.now();
    };
    const timer = setInterval(() => {
      if (
        !document.hidden &&
        (Date.now() - lastAction < 90000 ||
          (id === 1 && arg && document.activeElement?.tagName === "IFRAME")) &&
        id !== 9
      ) {
        const d = date();
        logTime((o) => ({ ...o, [d]: (o[d] || 0) + 5 }));
      }
    }, 5000);
    window.addEventListener("pointerdown", action);
    window.addEventListener("keydown", action);
    return () => {
      clearInterval(timer);
      window.removeEventListener("pointerdown", action);
      window.removeEventListener("keydown", action);
    };
  }, [id, arg]);
  const dayM = Math.floor(today / 60);
  const quizzes = lessons.filter(
    (_, i) => localStorage.getItem("fl:quiz" + i) === "0",
  ).length;
  const bookmarks = lessons
    .map((l, i) => ({
      i,
      l,
      m: JSON.parse(localStorage.getItem("fl:memo" + i) || '""'),
      s: localStorage.getItem("fl:fav" + i) === "true",
    }))
    .filter((a) => a.m || a.s);
  const page = () => {
    switch (id) {
      case 1:
        return arg && lessons[+arg] ? (
          <Lesson
            key={arg}
            n={+arg}
            done={done.includes(+arg)}
            toggle={() =>
              finish(
                done.includes(+arg)
                  ? done.filter((x) => x !== +arg)
                  : [...done, +arg],
              )
            }
          />
        ) : (
          <CourseList done={done} current={n} />
        );
      case 2:
        return <Guitar full initial={chords.includes(arg) ? arg : "C"} />;
      case 3:
        return (
          <Dictionary key={arg} initial={chords.includes(arg) ? arg : "C"} />
        );
      case 4:
        return <Theory />;
      case 5:
        return <Score />;
      case 6:
        return (
          <Practice key={arg} initial={range(7).includes(+arg) ? +arg : 0} />
        );
      case 7:
        return <Studio key={arg} projectId={arg} />;
      case 8:
        return <LibraryPage />;
      case 10:
        return <Transcribe />;
      case 9:
        return (
          <>
            <div className="row">
              <h1>学习档案</h1>
              <span>本机游客</span>
              <div className="spacer" />
              <button onClick={() => setD("settings")}>
                <Settings />
                设置与备份
              </button>
            </div>
            <section className="panel pad">
              <div className="row">
                <h2>最近七天</h2>
                <div className="spacer" />
                <span>
                  累计{" "}
                  {Math.floor(
                    Object.values(log).reduce((a, b) => a + b, 0) / 60,
                  )}{" "}
                  分钟 · 已完成 {done.length} / 32 课 · 答对 {quizzes} 题
                </span>
              </div>
              <div className="graph">
                {range(7)
                  .reverse()
                  .map((i) => {
                    const t = log[date(i)] || 0;
                    return (
                      <div key={i}>
                        <small>{Math.floor(t / 60)} 分</small>
                        <i
                          style={{
                            height: Math.max(
                              3,
                              Math.min(120, (120 * t) / (goal * 60)),
                            ),
                          }}
                        />
                        {date(i).slice(5)}
                      </div>
                    );
                  })}
              </div>
              <small>
                统计前台活动和课程观看的估计时间，单日目标 {goal} 分钟。
              </small>
            </section>
            <section className="panel list">
              <h3>最近学习</h3>
              {visits.length ? (
                visits.map(({ n, when }) => {
                  const point = Number(localStorage.getItem("fl:mark" + n));
                  return (
                    <button key={n} onClick={() => go(1, n)}>
                      <small>{pad(n + 1)}</small>
                      {lessons[n].title}
                      {done.includes(n) && <CheckCircle2 className="gold" />}
                      <div className="spacer" />
                      <small>
                        {point ? duration(point) + " · " : ""}
                        {new Date(when).toLocaleDateString()}
                      </small>
                      <ChevronRight />
                    </button>
                  );
                })
              ) : (
                <button onClick={() => go(1)}>
                  浏览课程目录 <ChevronRight />
                </button>
              )}
            </section>
            <section className="panel list">
              <h3>收藏与笔记</h3>
              {bookmarks.length ? (
                bookmarks.map(({ i, l, m, s }) => (
                  <button key={i} onClick={() => go(1, i)}>
                    {s ? <Bookmark /> : <SquarePen />}
                    {l.title}
                    <small>{m}</small>
                  </button>
                ))
              ) : (
                <button onClick={() => go(1, n)}>
                  进入课程，记录第一条笔记 <ChevronRight />
                </button>
              )}
            </section>
          </>
        );
      default:
        return <Home n={n} started={cur >= 0} />;
    }
  };
  return (
    <div
      className={"layout " + (menu ? "menu " : "") + (shrink ? "shrink" : "")}
    >
      {menu && <div className="scrim" onClick={() => toggle(false)} />}
      <aside>
        <button className="logo" onClick={() => go(0)}>
          <img src="./pick.svg" alt="" />
          <strong>弦境</strong>
          <b>FretLab</b>
        </button>
        <nav>
          {[0, 1, 2, 3, 4, 5, 6, 10, 7, 8, 9].map((i) => {
            const s = links[i];
            const Icon = icons[i];
            return (
              <React.Fragment key={i}>
                {groups[i] && <small>{groups[i]}</small>}
                <button
                  className={id === i ? "active" : ""}
                  onClick={() => go(i)}
                >
                  <Icon />
                  {s}
                </button>
              </React.Fragment>
            );
          })}
        </nav>
        <button className="daily" onClick={() => go(9)}>
          <div>
            <Target />
            今日目标 <ChevronRight size={14} />
          </div>
          <p>
            <strong>{dayM}</strong> / {goal} 分钟
          </p>
          <div className="progress">
            <i style={{ width: Math.min(100, today / (goal * 0.6)) + "%" }} />
          </div>
        </button>
      </aside>
      <main>
        <header>
          <button
            aria-label="菜单"
            onClick={() =>
              matchMedia("(max-width: 960px)").matches
                ? toggle(!menu)
                : collapse(!shrink)
            }
          >
            <PanelLeft />
          </button>
          <span>{links[id]}</span>
          <div className="spacer" />
          <button
            className="search"
            onClick={() => setD("search")}
            aria-label="搜索"
          >
            <Search size={16} />
            <span>搜索课程、和弦…</span>
            <kbd>⌘ K</kbd>
          </button>
          <button className="streak" title="连续学习天数" onClick={() => go(9)}>
            <Flame />
            {streak} 天
          </button>
          <button title="设置" onClick={() => setD("settings")}>
            <Settings />
          </button>
          <button
            className="avatar"
            title="学习档案"
            aria-label="学习档案"
            onClick={() => go(9)}
          />
        </header>
        <div className="content" key={id + "-" + arg}>
          {page()}
        </div>
      </main>
      {dialog && (
        <Dialog close={() => setD("")}>
          {dialog === "search" ? (
            <Finder />
          ) : (
            <>
              <h2>偏好设置</h2>
              <div className="row">
                <span>每日目标</span>
                <Select
                  label="目标"
                  items={[10, 15, 20, 30, 45, 60, 90].map((n) => n + " 分钟")}
                  value={[10, 15, 20, 30, 45, 60, 90].indexOf(goal)}
                  change={(i) => setGoal([10, 15, 20, 30, 45, 60, 90][i])}
                />
              </div>
              <p>
                本机游客 ·
                最近课程、续播点、笔记和作品保存在当前浏览器，换设备可用备份迁移。录音请在练习中心单独下载。
              </p>
              <div className="row">
                <button
                  onClick={() =>
                    saveFile(
                      new Blob(
                        [
                          JSON.stringify(
                            Object.fromEntries(
                              Object.keys(localStorage)
                                .filter((k) => k.startsWith("fl:"))
                                .map((k) => [k, localStorage[k]]),
                            ),
                          ),
                        ],
                        { type: "application/json" },
                      ),
                      "FretLab.json",
                    )
                  }
                >
                  <Download />
                  导出备份
                </button>
                <label className="btn">
                  <Upload />
                  恢复备份
                  <input
                    type="file"
                    hidden
                    accept=".json"
                    onChange={async (e) => {
                      const file = e.target.files?.[0];
                      if (!file) return;
                      try {
                        const obj = JSON.parse(await file.text());
                        if (!("fl:done" in obj)) throw Error();
                        for (const [k, v] of Object.entries(obj)) {
                          if (!k.startsWith("fl:") || typeof v !== "string")
                            throw Error();
                          JSON.parse(v);
                        }
                        if (confirm("用备份覆盖同名的本地记录？")) {
                          Object.entries(obj).forEach(([k, v]) =>
                            localStorage.setItem(k, v as string),
                          );
                          location.reload();
                        }
                      } catch {
                        alert("无法读取此备份，请选择弦境导出的 JSON 文件。");
                      }
                    }}
                  />
                </label>
              </div>
              <h3>关于弦境</h3>
              <p>
                Scotty West 课程由 B 站 HankShirley 发布。配套练习为独立编写。
                <br />
                单音采样来自{" "}
                <a
                  href="https://github.com/gleitz/midi-js-soundfonts"
                  target="_blank"
                >
                  FluidR3 GM · Frank Wen / MIDI.js
                </a>
                ，按{" "}
                <a
                  href="https://creativecommons.org/licenses/by/3.0/"
                  target="_blank"
                >
                  CC BY 3.0
                </a>{" "}
                使用。
              </p>
            </>
          )}
        </Dialog>
      )}
    </div>
  );
}
config.volume = Number(localStorage.getItem("fl:volume") ?? 0.75);
createRoot(document.getElementById("root")!).render(<App />);
if (import.meta.env.PROD && "serviceWorker" in navigator)
  navigator.serviceWorker.register("./sw.js");
