import { Guide } from "./Guide";
import { Handout, booklet } from "./Handout";
import { Transcribe } from "./Transcribe";
import { Player } from "./Player";
import React, { useEffect, useState, useRef } from "react";
import { createRoot } from "react-dom/client";
import {
  Settings,
  CircleHelp,
  Search,
  ChevronRight,
  Play,
  CheckCircle2,
  ChevronLeft,
  X,
  SquarePen,
  Bookmark,
  Download,
  Upload,
} from "lucide-react";
import lessons from "./lessons.json";
import { material, stages, stage } from "./course";
import {
  useLocal,
  chords,
  dictionary,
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
import {
  Home,
  daysOf,
  Diary,
  useDailyReward,
  date,
  Take,
  Collection,
  drills,
  lessonMode,
} from "./Journey";
import { Train } from "./Train";
import { Coach, CircleRoom } from "./Community";
import { Drum } from "lucide-react";
import "./style.css";
import "./journey.css";
const links = [
  "训练首页",
  "系统课程",
  "模拟吉他",
  "和弦查询",
  "乐理实验室",
  "曲谱中心",
  "调音与录音",
  "创作工作室",
  "我的作品",
  "我的成长",
  "音频扒谱",
  "专项训练馆",
  "姿态陪练",
  "同学圈",
];
const extras = [2, 4, 5, 7, 8, 10, 13];
const getPage = () => {
  const [id, arg, target] = decodeURI(location.hash.slice(1)).split("/");
  if (+id === 6) {
    if (!arg) return { id: 0, arg: "" };
    const redirect: Record<string, string> = {
      "2": "7",
      "3": "0",
      "4": "3",
      "5": "6",
    };
    if (Object.hasOwn(redirect, arg)) return { id: 11, arg: redirect[arg] };
  }
  if (+id === 11 && (!arg || !drills[+arg])) return { id: 0, arg: "" };
  return {
    target: dictionary.includes(target) ? target : undefined,
    id: links[+id] ? +id : 0,
    arg: arg || "",
  };
};
import { go } from "./navigation";
function Dialog({
  guide = false,
  children,
  close,
}: {
  guide?: boolean;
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
      className={guide ? "guide" : undefined}
      aria-labelledby={guide ? "guide-title" : undefined}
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
function Finder({ more }: { more: boolean }) {
  const [q, set] = useState("");
  const match = (s: string) => s.toLowerCase().includes(q.trim().toLowerCase());
  const items = [
    ...links.flatMap((s, i) =>
      i === 11 || i === 6 || (!more && extras.includes(i))
        ? []
        : [{ s, open: () => go(i), type: "页面" }],
    ),
    ...["调音器", "节拍器", "录音回放"].map((s, i) => ({
      s,
      open: () => go(6, [0, 1, 6][i]),
      type: "工具",
    })),
    ...drills.map((d, i) => ({
      s: d.title,
      open: () => go(11, i),
      type: "专项训练",
    })),
    ...lessons.map((l, i) => ({
      s: pad(i + 1) + "　" + l.title,
      open: () => go(1, i),
      type: "课程",
    })),
    ...dictionary.map((s) => ({ s, open: () => go(3, s), type: "和弦" })),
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
      <div className="row">
        <h1>{l.title}</h1>
        <div className="spacer" />
        {!n && (
          <a
            href="https://www.youtube.com/watch?v=Gg1L-sBIxnY"
            target="_blank"
            rel="noopener"
          >
            英文原课 ↗
          </a>
        )}
        <a
          href={"https://www.bilibili.com/video/" + l.b + "/"}
          target="_blank"
          rel="noopener"
        >
          B 站原视频 ↗
        </a>
      </div>
      <div className="row lessonTask">
        <div>
          <small>弦境配套导读 · 根据课程主题独立编写</small>
          <p>
            {n
              ? m[2]
              : "同一个音弹四下，试着把第三拍弹得更响，同时保持拍距不变。"}
          </p>
        </div>
        <button className="primary" onClick={() => go(11, lessonMode[n])}>
          <Drum />
          {drills[lessonMode[n]].title}
        </button>
      </div>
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
function App() {
  const [{ id, arg, target }, nav] = useState(getPage),
    [dialog, setD] = useState(""),
    [more, expand] = useLocal("showExtras", false);
  const [done, finish] = useLocal<number[]>("done", []),
    [cur, current] = useLocal("current", -1),
    [goal, setGoal] = useLocal("goal", 30),
    [log, logTime] = useLocal<Record<string, number>>("log", {});
  const [visits, visit] = useLocal<{ n: number; when: number }[]>("visits", []);
  const [hasSeenGuide, markGuideSeen] = useLocal("guideSeen", false);
  useEffect(() => {
    if (id === 0 && !hasSeenGuide) {
      setD("guide");
      markGuideSeen(true);
    }
  }, [id, hasSeenGuide]);
  const [signs, setSigns] = useLocal<string[]>("signs", []);
  const [rewardSound, setRewardSound] = useLocal("rewardSound", true);
  const [journal, setJournal] = useLocal<Take[]>("practiceJournal", []);

  const days = Array.from(new Set([...signs, ...daysOf(journal)]))
    .sort()
    .reverse();
  const { celebrate, toast, music } = useDailyReward(days, rewardSound);
  useEffect(() => {
    const sync = (event: StorageEvent) => {
      if (event.storageArea !== localStorage || !event.newValue) return;
      if (event.key === "fl:signs") setSigns(JSON.parse(event.newValue));
      if (event.key === "fl:practiceJournal")
        setJournal(JSON.parse(event.newValue));
      if (event.key === "fl:rewardSound")
        setRewardSound(JSON.parse(event.newValue));
    };
    window.addEventListener("storage", sync);
    return () => window.removeEventListener("storage", sync);
  }, []);
  const n = cur < 0 ? 0 : cur;
  useEffect(() => {
    const close = () => {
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
    if (!more && extras.includes(id))
      return (
        <section className="panel pad">
          <h2>{links[id]}已收起</h2>
          <div className="row">
            <button onClick={() => go(0)}>返回训练首页</button>
            <button className="primary" onClick={() => expand(true)}>
              开启扩展工具
            </button>
          </div>
        </section>
      );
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
          <Dictionary
            key={arg}
            initial={dictionary.includes(arg) ? arg : "C"}
          />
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
      case 11:
        return <Train key={target} initial={target} mode={+arg} />;
      case 12:
        return <Coach />;
      case 13:
        return <CircleRoom />;
      case 10:
        return <Transcribe />;
      case 9:
        return (
          <>
            <div className="row">
              <h1>我的成长</h1>
              <span>本机游客</span>
              <div className="spacer" />
              <button onClick={() => setD("settings")}>
                <Settings />
                设置与备份
              </button>
            </div>
            <Collection />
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
    <div className={id === 0 ? "layout clean home" : "layout clean"}>
      <main>
        <header>
          <button className="logo" aria-label="弦境首页" onClick={() => go(0)}>
            <img src="./pick.svg" alt="" />
            <strong>弦境</strong>
            <b>FretLab</b>
          </button>
          <div className="spacer" />
          {[
            [0, "训练"],
            [1, "课程"],
            [12, "姿态"],
            [9, "成长"],
          ].map(([i, label]) => (
            <button
              key={i}
              className={
                "topTab " +
                (id === +i || (!i && [3, 6, 11].includes(id)) ? "chosen" : "")
              }
              onClick={() => go(+i)}
            >
              {label}
            </button>
          ))}
          {more && (
            <button className="topTab moreTab" onClick={() => setD("more")}>
              更多
            </button>
          )}
          <button
            className="find"
            title="搜索"
            aria-label="搜索"
            onClick={() => setD("search")}
          >
            <Search size={17} />
          </button>
          {id === 0 && (
            <button
              className="guideLink"
              aria-label="使用说明"
              title="使用说明"
              onClick={() => setD("guide")}
            >
              <CircleHelp />
              <span>使用说明</span>
            </button>
          )}
          <button title="设置" onClick={() => setD("settings")}>
            <Settings />
          </button>
        </header>
        <div className="content" key={id + "-" + arg}>
          <Diary.Provider
            value={{
              days,
              music,
              sign: () => {
                const today = date();
                setSigns((prev) => [...new Set([today, ...prev])]);
                celebrate(today);
              },
              log: journal,
              add: (r) => {
                setJournal((a) => [r, ...a]);
                celebrate(r.day);
              },
            }}
          >
            {page()}
          </Diary.Provider>
        </div>
      </main>
      {toast}
      {dialog && (
        <Dialog key={dialog} guide={dialog === "guide"} close={() => setD("")}>
          {dialog === "guide" ? (
            <Guide
              current={n}
              more={more}
              close={() => setD("")}
              settings={() => setD("settings")}
            />
          ) : dialog === "search" ? (
            <Finder more={more} />
          ) : dialog === "more" ? (
            <>
              <h2>扩展工具</h2>
              <div className="row">
                {extras.map((i) => (
                  <button key={i} onClick={() => go(i)}>
                    {links[i]}
                  </button>
                ))}
              </div>
            </>
          ) : (
            <>
              <h2>偏好设置</h2>
              <div className="row">
                <label>
                  <input
                    type="checkbox"
                    checked={rewardSound}
                    onChange={(e) => setRewardSound(e.target.checked)}
                  />
                  签到音乐
                </label>
                <small>首次签到自动播放约 5 秒，可在首页手动重听</small>
              </div>
              <div className="row">
                <label>
                  <input
                    type="checkbox"
                    checked={more}
                    onChange={(e) => {
                      expand(e.target.checked);
                      if (!e.target.checked && extras.includes(id)) go(0);
                    }}
                  />{" "}
                  显示扩展工具
                </label>
              </div>
              <p>
                模拟吉他、乐理实验室、曲谱、创作、作品、扒谱和同学圈默认收起。关闭不删除已有作品与档案。
              </p>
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
                最近课程、续播点、笔记和作品保存在当前浏览器，换设备可用备份迁移。录音请在节拍器的录音回放中单独下载。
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
  navigator.serviceWorker.register("./sw.js", { updateViaCache: "none" });
