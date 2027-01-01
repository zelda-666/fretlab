import { useEffect, useRef, useState } from "react";
import { PitchDetector } from "pitchy";
import { get, set } from "idb-keyval";
import {
  Play,
  Square,
  Mic,
  Download,
  Repeat,
  Plus,
  Minus,
  ChevronRight,
} from "lucide-react";
import { Board, Select } from "./Guitar";
import {
  audio,
  chord,
  chords,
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
  const [name, pick] = useState(initial),
    [fav, save] = useLocal<string[]>("savedchords", []),
    [only, filter] = useState(false);
  const set = only ? fav : chords;
  const { pos, notes } = chord(name),
    root = names.indexOf(name[0]);
  const intervals = [
    "根音",
    "小二度",
    "大二度",
    "小三度",
    "大三度",
    "纯四度",
    "减五度",
    "纯五度",
    "小六度",
    "大六度",
    "小七度",
    "大七度",
  ];
  return (
    <>
      <h1>和弦百科</h1>
      <section className="panel pad">
        <div className="row">
          <button className={!only ? "on" : ""} onClick={() => filter(false)}>
            全部 {chords.length}
          </button>
          <button className={only ? "on" : ""} onClick={() => filter(true)}>
            已收藏 {fav.length}
          </button>
        </div>
        <div className="row">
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
            <p>选择下方的收藏按钮，把常用指法放在这里。</p>
          )}
        </div>
      </section>
      <div className="panel pad">
        <div className="row">
          <h2>
            {name}　
            {[...pos]
              .reverse()
              .map((x) => (x < 0 ? "×" : x))
              .join(" ")}
          </h2>
          <div className="spacer" />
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
          <button className="primary" onClick={() => strum(name, 0, 0.38)}>
            <Play />
            分解试听
          </button>
        </div>
        <div className="row">
          {[...new Set(notes.map((n) => n % 12))].map((m) => (
            <button
              key={m}
              onClick={() => play(notes.find((n) => n % 12 === m)!)}
            >
              {note(m)}　{intervals[(m - root + 12) % 12]}
            </button>
          ))}
        </div>
        <p>指法数字从六弦排到一弦。点选上方的构成音，可以单独听到这个音。</p>
      </div>
      <div className="panel">
        <div className="boardwrap">
          <Board name={name} />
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
function Pulse({ type }: { type: number }) {
  const [bpm, speed] = useLocal("bpm", 76),
    [beats, change] = useState(4),
    [beat, set] = useState(-1),
    [run, start] = useState(false),
    [a, first] = useState(0),
    [b, second] = useState(2),
    [err, record] = useState<number[]>([]),
    last = useRef(0);
  const c = chords[Math.floor(Math.max(0, beat) / beats) % 2 ? b : a];
  useEffect(() => {
    if (!run) {
      set(-1);
      return;
    }
    let i = 0,
      ref = performance.now(),
      timer = 0;
    function tick() {
      last.current = performance.now();
      set(i);
      play(i % beats === 0 ? 36 : 42, 5, 0, 0.15, 0.66);
      if (type === 3 && i % beats === 0)
        strum(chords[Math.floor(i / beats) % 2 ? b : a]);
      i++;
      timer = window.setTimeout(
        tick,
        Math.max(5, ref + (i * 60000) / bpm - performance.now()),
      );
    }
    tick();
    return () => clearTimeout(timer);
  }, [run, bpm, beats, a, b, type]);
  function tap() {
    if (!run) return;
    let p = 60000 / bpm,
      d = (performance.now() - last.current) % p;
    record((es) => [...es.slice(-15), Math.round(d > p / 2 ? d - p : d)]);
  }
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (type === 4 && e.code === "Space") {
        e.preventDefault();
        if (!e.repeat) tap();
      }
    };
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  });
  return (
    <>
      <section className="panel pad center">
        {type === 3 && (
          <div className="row">
            <Select label="和弦一" items={chords} value={a} change={first} />
            <Repeat />
            <Select label="和弦二" items={chords} value={b} change={second} />
          </div>
        )}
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
          aria-label="每分钟拍数"
          type="range"
          value={bpm}
          min="30"
          max="220"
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
          <Select
            label="每小节拍数"
            value={beats - 2}
            items={["2/4", "3/4", "4/4", "5/4", "6/4"]}
            change={(x) => change(x + 2)}
          />
          <button
            className="primary"
            onClick={() => {
              audio();
              start(!run);
              if (!run) record([]);
            }}
          >
            {run ? <Square /> : <Play />}
            {run ? "停止" : "开始"}
          </button>
        </div>
        {type === 4 && (
          <>
            <button className="btn tap" disabled={!run} onPointerDown={tap}>
              跟拍 · 空格键
            </button>
            <p>
              {err.length
                ? "最近 " +
                  err.length +
                  " 次平均偏差 " +
                  Math.round(
                    err.reduce((a, v) => a + Math.abs(v), 0) / err.length,
                  ) +
                  " ms · 上一次 " +
                  (err.at(-1)! > 0 ? "晚" : "早") +
                  Math.abs(err.at(-1)!) +
                  " ms"
                : "跟着每一拍点按，结果会受设备音频延迟影响。"}
            </p>
          </>
        )}
      </section>
      {type === 3 && (
        <div className="panel">
          <div className="row inset">
            <h1>{c}</h1>
            <p>每小节换一次和弦</p>
          </div>
          <div className="boardwrap">
            <Board name={c} />
          </div>
        </div>
      )}
    </>
  );
}
function Quiz({ finger }: { finger: boolean }) {
  const [n, set] = useState(0),
    [answer, response] = useState(-1),
    [score, update] = useState([0, 0]);
  const steps = [0, 2, 3, 4, 5, 7, 12],
    opts = finger
      ? names
      : ["同度", "大二度", "小三度", "大三度", "纯四度", "纯五度", "八度"];
  function listen(x: number) {
    play(52, 0, 0, 0.56);
    play(52 + steps[x], 0, 0.65, 1);
  }
  function next() {
    let v =
      (n + 1 + Math.floor(Math.random() * (finger ? 35 : 6))) %
      (finger ? 36 : 7);
    set(v);
    response(-1);
    if (!finger) listen(v);
  }
  const target = finger ? (tuning[n % 6] + Math.floor(n / 6) + 1) % 12 : n;
  return (
    <section className="panel pad center">
      <p>
        答对 {score[0]} / {score[1]}
      </p>
      <h2>
        {finger
          ? "第 " +
            ((n % 6) + 1) +
            " 弦 · 第 " +
            (Math.floor(n / 6) + 1) +
            " 品的音名是？"
          : "这两个音相隔多远？"}
      </h2>
      {!finger && (
        <button className="btn" onClick={() => listen(n)}>
          <Play />
          播放题目
        </button>
      )}
      <div className="row">
        {opts.map((o, i) => (
          <button
            disabled={answer >= 0 && target !== i}
            className={answer >= 0 && i === target ? "on" : ""}
            key={i}
            onClick={() => {
              if (answer >= 0) return;
              response(i);
              update([score[0] + Number(target === i), score[1] + 1]);
              if (finger) play(tuning[n % 6] + Math.floor(n / 6) + 1);
            }}
          >
            {o}
          </button>
        ))}
      </div>
      {answer >= 0 && (
        <p>{answer === target ? "正确！" : "正确答案为 " + opts[target]}</p>
      )}
      <button className="btn" onClick={next}>
        下一题
        <ChevronRight />
      </button>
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
  const [i, pick] = useState(initial);
  return (
    <>
      <h1>练习中心</h1>
      <div className="tabs">
        {[
          "调音器",
          "节拍器",
          "听音训练",
          "和弦转换",
          "节奏跟拍",
          "指板记忆",
          "录音回放",
        ].map((s, j) => (
          <button
            key={j}
            className={i === j ? "on" : ""}
            onClick={() => {
              silence();
              pick(j);
            }}
          >
            {s}
          </button>
        ))}
      </div>
      {i === 0 ? (
        <Tuner />
      ) : i === 6 ? (
        <Recorder />
      ) : i === 2 || i === 5 ? (
        <Quiz key={i} finger={i === 5} />
      ) : (
        <Pulse type={i} key={i} />
      )}
    </>
  );
}
