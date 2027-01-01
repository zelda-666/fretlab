import { go } from "./navigation";
import { useEffect, useRef, useState } from "react";
import { PitchDetector } from "pitchy";
import { get, set } from "idb-keyval";
import { Play, Square, Mic, Download, Plus, Minus } from "lucide-react";
import { Board, Select } from "./Guitar";
import {
  audio,
  cue,
  prepareCounts,
  guides,
  chord,
  dictionary as chords,
  rootName,
  describe,
  voicings,
  range,
  note,
  names,
  tuning,
  play,
  pitch,
  scales,
  strum,
  useLocal,
  silence,
} from "./engine";
export function Dictionary({ initial }: { initial: string }) {
  const [name, selectName] = useState(initial),
    [shape, move] = useState(0),
    [fav, save] = useLocal<string[]>("savedchords", []),
    [only, filter] = useState(false);
  const [filterRoot, changeRoot] = useState(
    names.indexOf(rootName(initial)) + 1,
  );
  const fretboard = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const board = fretboard.current;
    if (!board) return;
    function reveal() {
      const points = [...board!.querySelectorAll(".held")].map(
        (el) => el.getBoundingClientRect().x,
      );
      if (!points.length) return;
      const x =
        (Math.min(...points) + Math.max(...points)) / 2 -
        board!.getBoundingClientRect().left;
      board!.scrollLeft += x - board!.clientWidth / 2;
    }
    reveal();
    const observer = new ResizeObserver(reveal);
    observer.observe(board);
    return () => observer.disconnect();
  }, [name, shape]);
  const roots = ["全部根音", ...names];
  const set = (only ? fav : chords).filter(
    (c) => !filterRoot || rootName(c) === roots[filterRoot],
  );
  function pick(c: string) {
    silence();
    selectName(c);
    move(0);
  }
  const { pos, notes } = chord(name, shape),
    { label, degrees, pcs } = describe(name);
  const missing = pcs.flatMap((p, i) =>
    notes.some((n) => n % 12 === p) ? [] : [degrees[i]],
  );
  useEffect(() => () => silence(), []);
  return (
    <>
      <div className="row">
        <button onClick={() => go(0)}>‹ 首页</button>
        <h2>查和弦</h2>
      </div>
      <section className="panel pad">
        <div className="row">
          <Select
            label="选择根音"
            items={roots}
            value={filterRoot}
            change={(i) => {
              changeRoot(i);
              const first = (only ? fav : chords).find(
                (s) => rootName(s) === roots[i],
              );
              if (first) pick(first);
            }}
          />
          <button
            className={!only && !filterRoot ? "on" : ""}
            onClick={() => {
              filter(false);
              changeRoot(0);
            }}
          >
            全部 {chords.length}
          </button>
          <button
            className={only ? "on" : ""}
            onClick={() => {
              filter(true);
              changeRoot(0);
            }}
          >
            已收藏 {fav.length}
          </button>
        </div>
        <div key={filterRoot + "-" + only} className="row chordResults">
          {set.length ? (
            set.map((c) => (
              <button
                className={c === name ? "on" : ""}
                key={c}
                onClick={() => {
                  pick(c);
                  strum(c);
                }}
              >
                {c}
              </button>
            ))
          ) : (
            <p>此筛选下没有收藏，可以切到全部和弦。</p>
          )}
        </div>
      </section>
      <div className="panel pad">
        <div className="row">
          <h2>
            {name} · {label}
          </h2>
          <small>
            六 → 一弦　
            {[...pos]
              .reverse()
              .map((x) => (x < 0 ? "×" : x))
              .join(" ")}
          </small>
          <div className="spacer" />
          <Select
            label="和弦指法"
            value={shape}
            items={voicings(name).map((_, i) => "指法 " + (i + 1))}
            change={(i) => {
              silence();
              move(i);
              strum(name, 0, 0.034, 0, i);
            }}
          />
          <button
            onClick={() =>
              save(
                fav.includes(name)
                  ? fav.filter((c) => c !== name)
                  : [...fav, name],
              )
            }
          >
            {fav.includes(name) ? "取消收藏" : "收藏和弦"}
          </button>
          <button
            className="primary"
            onClick={() => {
              silence();
              strum(name, 0, 0.32, 0, shape);
            }}
          >
            <Play />
            分解试听
          </button>
        </div>
        <div className="row">
          {pcs.map((pc, i) => (
            <button
              key={pc}
              onClick={() => play(notes.find((n) => n % 12 === pc) ?? 48 + pc)}
            >
              {degrees[i]}　{note(pc)}
            </button>
          ))}
          <div className="spacer" />
          <button onClick={() => go(11, "4/" + name)}>练构成音 →</button>
        </div>
        <small>
          点音级试听，× 表示跳过该弦，0 为空弦。
          {missing.length > 0 &&
            "当前按法省略 " + missing.join("、") + " 度音。"}
        </small>
      </div>
      <div className="panel">
        <div className="boardwrap" ref={fretboard}>
          <Board
            name={name}
            voicing={shape}
            offset={Math.max(0, Math.max(...pos) - 12)}
          />
        </div>
      </div>
    </>
  );
}
export function Theory() {
  const [root, change] = useState(0),
    [mode, choose] = useState(0),
    [tab, set] = useState(0),
    [sel, select] = useState(0),
    [lit, light] = useState<number[]>([]);
  const intervals =
    tab === 1
      ? [
          [0, 4, 7],
          [0, 3, 7],
          [0, 3, 6],
          [0, 4, 8],
          [0, 4, 7, 10],
          [0, 4, 7, 11],
          [0, 3, 7, 10],
        ][sel]
      : Object.values(scales)[mode];
  const tones = intervals.map((n) => 48 + root + n);
  const timers = useRef<number[]>([]);
  function stop() {
    timers.current.forEach(clearTimeout);
    timers.current = [];
    silence();
  }
  useEffect(() => {
    light([]);
    return stop;
  }, [tab, mode, root, sel]);
  function run() {
    stop();
    [...tones, 48 + root + 12].forEach((m, i) => {
      play(m, 0, i * 0.42, 0.52);
      timers.current.push(window.setTimeout(() => light([m]), 420 * i));
    });
    timers.current.push(
      window.setTimeout(() => light([]), 420 * (tones.length + 1)),
    );
  }
  return (
    <>
      <h1>乐理实验室</h1>
      <div className="tabs">
        {["音阶指板", "和弦滑尺", "五度圈"].map((s, j) => (
          <button
            key={s}
            className={tab === j ? "on" : ""}
            onClick={() => set(j)}
          >
            {s}
          </button>
        ))}
      </div>
      <section className="panel pad">
        <div className="row">
          <Select label="主音" value={root} items={names} change={change} />
          {tab === 1 ? (
            <Select
              label="结构"
              value={sel}
              items={["大三", "小三", "减三", "增三", "属七", "大七", "小七"]}
              change={select}
            />
          ) : (
            <Select
              label="音阶"
              items={Object.keys(scales)}
              value={mode}
              change={choose}
            />
          )}
          <div className="spacer" />
          <button className="primary" onClick={run}>
            <Play />
            依次播放
          </button>
        </div>
        {tab === 2 ? (
          <div className="circle">
            {range(12).map((j) => {
              const r = (j * 7) % 12;
              return (
                <button
                  key={j}
                  className={r === root ? "on" : ""}
                  style={{
                    left: 50 + 42 * Math.sin((j * Math.PI) / 6) + "%",
                    top: 50 - 42 * Math.cos((j * Math.PI) / 6) + "%",
                  }}
                  onClick={() => {
                    change(r);
                    play(48 + r);
                  }}
                >
                  {note(r)}
                </button>
              );
            })}
            <h2>
              {note(root)}
              <small>顺时针上行纯五度</small>
            </h2>
          </div>
        ) : null}
        <div className="tones">
          {range(12).map((j) => (
            <button
              key={j}
              className={intervals.includes(j) ? "on" : ""}
              onClick={() => {
                play(48 + root + j);
                light([48 + root + j]);
              }}
            >
              {note(root + j)}
              <small>{j ? "+" + j : "根音"}</small>
            </button>
          ))}
        </div>
        <p>
          从 {note(root)} 出发，亮色音依次为 {tones.map(note).join("、")}
          。下方数字为距根音的半音数，切换根音可整体移调。升号与相邻降号按同音显示。
        </p>
      </section>
      <div className="panel boardwrap">
        <Board scale={tones.map((m) => m % 12)} lit={lit} />
      </div>
    </>
  );
}
export function usePitch() {
  const [freq, put] = useState(0),
    [state, status] = useState(""),
    [on, toggle] = useState(false);
  useEffect(() => {
    if (!on) return;
    let stream: MediaStream | undefined,
      frame = 0,
      closed = false,
      source: MediaStreamAudioSourceNode;
    async function start() {
      try {
        const ctx = audio(),
          an = ctx.createAnalyser();
        an.fftSize = 4096;
        stream = await navigator.mediaDevices.getUserMedia({
          audio: {
            autoGainControl: false,
            noiseSuppression: false,
            echoCancellation: false,
          },
        });
        if (closed) {
          stream.getTracks().forEach((t) => t.stop());
          return;
        }
        source = ctx.createMediaStreamSource(stream);
        source.connect(an);
        const detector = PitchDetector.forFloat32Array(an.fftSize),
          data = new Float32Array(an.fftSize);
        detector.minVolumeDecibels = -47;
        frame = window.setInterval(() => {
          an.getFloatTimeDomainData(data);
          const [f, c] = detector.findPitch(data, ctx.sampleRate);
          put(c > 0.91 && f > 55 && f < 1320 ? f : 0);
        }, 65);
        status("请单独拨响一根弦");
      } catch {
        if (!closed) {
          status("麦克风不可用，请检查系统权限及输入设备。");
          toggle(false);
        }
      }
    }
    start();
    return () => {
      closed = true;
      source?.disconnect();
      stream?.getTracks().forEach((t) => t.stop());
      clearInterval(frame);
      put(0);
    };
  }, [on]);
  const raw = freq ? 69 + 12 * Math.log2(freq / 440) : 0;
  return { on, toggle, state, raw, freq, m: Math.round(raw) };
}
function Tuner() {
  const { freq, raw, m, on, toggle, state } = usePitch(),
    [s, choose] = useState(-1);
  const target = s < 0 ? m : tuning[s],
    delta = Math.round((raw - target) * 100);
  return (
    <section className="panel pad center">
      <h2>标准调弦 · A4 = 440 Hz</h2>
      <div className="row">
        <button className={s < 0 ? "on" : ""} onClick={() => choose(-1)}>
          自动
        </button>
        {[...tuning].reverse().map((n, j) => (
          <button
            key={n}
            className={s === 5 - j ? "on" : ""}
            onClick={() => {
              choose(5 - j);
              play(n);
            }}
          >
            {6 - j} 弦 {pitch(n)}
          </button>
        ))}
      </div>
      <strong className="bigNote">
        {freq ? pitch(m) : s < 0 ? "—" : pitch(target)}
      </strong>
      <div className="meter">
        <i
          style={{
            left: Math.min(100, Math.max(0, 50 + delta)) + "%",
            opacity: freq ? 1 : 0,
          }}
        />
      </div>
      <p>
        {freq
          ? freq.toFixed(1) +
            " Hz · " +
            (Math.abs(delta) <= 5
              ? "音准稳定"
              : (delta > 0 ? "偏高 " : "偏低 ") + Math.abs(delta) + " 音分")
          : state || "点选琴弦听参考音，或打开麦克风实时校音。"}
      </p>
      <button className="primary" onClick={() => toggle(!on)}>
        <Mic />
        {on ? "关闭麦克风" : "启用麦克风"}
      </button>
    </section>
  );
}
export function useGuide() {
  const [style, choose] = useLocal("cueStyle", 2);
  const [status, set] = useState("");
  useEffect(() => {
    if (style !== 2) {
      set("");
      return;
    }
    let current = true;
    set("加载数拍…");
    prepareCounts().then((ok) => {
      if (current) set(ok ? "" : "数拍加载失败，暂用电子拍");
    });
    return () => {
      current = false;
    };
  }, [style]);
  return {
    style,
    selector: (
      <>
        <Select label="节拍音色" items={guides} value={style} change={choose} />
        {status && <small>{status}</small>}
      </>
    ),
  };
}
function Pulse() {
  const [bpm, speed] = useLocal("bpm", 76),
    [meter, change] = useState(3),
    [beat, set] = useState(-1),
    [run, start] = useState(false),
    [sub, divide] = useState(0);
  const taps = useRef<number[]>([]);
  const { style, selector } = useGuide();
  const beats = Math.min(6, meter + 1);
  const div = [1, 2, 3, 4][sub];
  useEffect(() => {
    if (!run) {
      set(-1);
      return;
    }
    const ctx = audio(),
      zero = ctx.currentTime + 0.09,
      step = 60 / bpm / div;
    let n = 0;
    const timer = setInterval(() => {
      const pos = (ctx.currentTime - zero) / step;
      set(Math.floor(pos / div));
      while (n <= pos + 0.1 / step) {
        if (n >= pos - 0.3) {
          const delay = Math.max(0, (n - pos) * step);
          if (n % div === 0)
            cue(
              style,
              (n / div) % beats,
              delay,
              step * div,
              meter === 6 && (n / div) % beats === 3,
            );
          else play(42, 5, delay, 0.08, 0.19);
        }
        n++;
      }
    }, 15);
    return () => {
      clearInterval(timer);
      silence();
    };
  }, [bpm, meter, run, sub, style]);
  function tap() {
    const now = performance.now(),
      a = taps.current;
    if (now - a.at(-1)! > 2000) a.length = 0;
    a.push(now);
    if (a.length > 6) a.shift();
    if (a.length > 1)
      speed(
        Math.max(
          30,
          Math.min(220, Math.round((60000 * (a.length - 1)) / (now - a[0]))),
        ),
      );
  }
  return (
    <section className="panel pad center">
      <div className="row">
        <button
          aria-label="慢一拍"
          onClick={() => speed(Math.max(30, bpm - 1))}
        >
          <Minus />
        </button>
        <strong className="bigNote">{bpm}</strong>BPM
        <button
          aria-label="快一拍"
          onClick={() => speed(Math.min(220, bpm + 1))}
        >
          <Plus />
        </button>
      </div>
      <input
        type="range"
        aria-label="每分钟拍数"
        min={30}
        max={220}
        value={bpm}
        onChange={(e) => speed(+e.target.value)}
      />
      <div className="row beats">
        {range(beats).map((j) => (
          <b key={j} className={beat % beats === j ? "pulse" : ""}>
            {j + 1}
          </b>
        ))}
      </div>
      <div className="row">
        <button onClick={tap}>点按测速</button>
        <button
          className="primary"
          onClick={() => {
            audio();
            start(!run);
          }}
        >
          {run ? <Square /> : <Play />}
          {run ? "停止" : "开始"}
        </button>
      </div>
      <div className="row">
        {" "}
        <Select
          label="每小节拍数"
          value={meter}
          items={["1/4", "2/4", "3/4", "4/4", "5/4", "6/4", "6/8"]}
          change={change}
        />
        <Select
          label="节拍细分"
          value={sub}
          items={
            meter === 6
              ? ["八分音符", "十六分音符", "三连音", "三十二分音符"]
              : ["四分音符", "八分音符", "三连音", "十六分音符"]
          }
          change={divide}
        />
        {selector}
        {meter === 6 && <small>按八分音符计速</small>}
      </div>
    </section>
  );
}
function Recorder() {
  const [url, show] = useState(""),
    [on, record] = useState(false),
    [err, fail] = useState("");
  const recorder = useRef<MediaRecorder | null>(null),
    alive = useRef(true);
  useEffect(() => {
    get<Blob>("recording")
      .then((b) => {
        if (b && alive.current) show(URL.createObjectURL(b));
      })
      .catch(() => {});
    return () => {
      alive.current = false;
      const r = recorder.current;
      if (r?.state === "recording") r.stop();
      r?.stream.getTracks().forEach((t) => t.stop());
    };
  }, []);
  useEffect(
    () => () => {
      if (url) URL.revokeObjectURL(url);
    },
    [url],
  );
  async function start() {
    if (on) {
      recorder.current?.stop();
      record(false);
      return;
    }
    let stream: MediaStream | undefined;
    try {
      stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      if (!alive.current) {
        stream.getTracks().forEach((t) => t.stop());
        return;
      }
      const r = new MediaRecorder(stream);
      recorder.current = r;
      const parts: Blob[] = [];
      r.ondataavailable = (e) => parts.push(e.data);
      r.onstop = () => {
        r.stream.getTracks().forEach((t) => t.stop());
        const blob = new Blob(parts, { type: r.mimeType });
        set("recording", blob).catch(() => fail("保存空间不足，请立即下载"));
        if (alive.current) show(URL.createObjectURL(blob));
      };
      r.start();
      record(true);
      fail("");
    } catch {
      stream?.getTracks().forEach((t) => t.stop());
      fail("录音失败，请确认麦克风权限。");
    }
  }
  return (
    <div className="panel pad center">
      <h2>练习录音</h2>
      <p>本地只保留最近一次录音。开始下一次录音前，可以先下载留存。</p>
      <button className="primary" onClick={start}>
        <Mic />
        {on ? "停止录音" : "开始录音"}
      </button>
      {err && <p>{err}</p>}
      {url && !on && (
        <>
          <audio src={url} controls />
          <a href={url} download="弦境练习录音">
            <Download />
            下载录音
          </a>
        </>
      )}
    </div>
  );
}
export function Practice({ initial }: { initial: number }) {
  return (
    <>
      <div className="row">
        <button onClick={() => go(0)}>‹ 首页</button>
        {[0, 1, 6].map((j, i) => (
          <button
            key={j}
            className={initial === j ? "on" : ""}
            onClick={() => go(6, j)}
          >
            {["调音器", "节拍器", "录音回放"][i]}
          </button>
        ))}
      </div>
      {initial === 0 ? <Tuner /> : initial === 6 ? <Recorder /> : <Pulse />}
    </>
  );
}
