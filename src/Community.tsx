import { useEffect, useRef, useState } from "react";
import {
  Camera,
  Upload,
  Square,
  ScanLine,
  RefreshCw,
  Share2,
} from "lucide-react";
import { go } from "./navigation";
import { saveFile } from "./engine";

type Source = File | "live";
export function Coach() {
  const [source, choose] = useState<Source>(),
    [tip, tell] = useState(
      "让镜头与肩部平齐，正对镜头，保持双肩和头部完整入镜。",
    ),
    [marks, mark] = useState<{ at: number; text: string }[]>([]),
    [active, run] = useState(false);
  const video = useRef<HTMLVideoElement>(null),
    canvas = useRef<HTMLCanvasElement>(null),
    baseline = useRef<number[][]>([]);
  useEffect(() => {
    if (!source) return;
    let disposed = false,
      stream: MediaStream | undefined,
      url = "",
      frame = 0,
      detector: import("@mediapipe/tasks-vision").PoseLandmarker | undefined;
    const v = video.current!,
      c = canvas.current!,
      pen = c.getContext("2d")!;
    const close = () => {
      cancelAnimationFrame(frame);
      stream?.getTracks().forEach((t) => t.stop());
      detector?.close();
      detector = undefined;
    };
    const fail = () => {
      if (!disposed) {
        close();
        choose(undefined);
        tell("无法开启分析。请检查相机授权、视频格式或本地模型文件。");
      }
    };
    async function begin() {
      mark([]);
      baseline.current = [];
      run(false);
      tell("正在准备本机姿态模型…");
      if (source === "live") {
        stream = await navigator.mediaDevices.getUserMedia({
          video: { width: { ideal: 780 }, facingMode: "user" },
          audio: false,
        });
        if (disposed) {
          close();
          return;
        }
        v.srcObject = stream;
      } else if (source) {
        url = URL.createObjectURL(source);
        v.src = url;
      }
      v.onerror = fail;
      const { FilesetResolver, PoseLandmarker } =
        await import("@mediapipe/tasks-vision");
      const wasm = await FilesetResolver.forVisionTasks(
        new URL("./wasm", document.baseURI).href,
      );
      if (disposed) return;
      detector = await PoseLandmarker.createFromOptions(wasm, {
        baseOptions: {
          modelAssetPath: new URL("./models/pose.task", document.baseURI).href,
        },
        runningMode: "VIDEO",
      });
      if (disposed) {
        close();
        return;
      }
      v.muted = true;
      await v.play();
      if (disposed) return;
      run(true);
      let last = -150,
        flag = "",
        since = 0,
        lastTime = -10,
        seen = -1;
      function loop(t: number) {
        if (disposed || !detector) return;
        frame = requestAnimationFrame(loop);
        if (
          t - last < 125 ||
          v.readyState < 2 ||
          v.paused ||
          seen === v.currentTime
        )
          return;
        last = t;
        seen = v.currentTime;
        if (c.width !== v.videoWidth || c.height !== v.videoHeight) {
          c.width = v.videoWidth;
          c.height = v.videoHeight;
        }
        const w = c.width,
          h = c.height;
        pen.clearRect(0, 0, w, h);
        let pts;
        try {
          pts = detector.detectForVideo(v, t).landmarks[0];
        } catch {
          fail();
          return;
        }
        if (
          !pts ||
          [0, 11, 12].some(
            (i) =>
              pts[i].visibility < 0.7 ||
              pts[i].x < 0 ||
              pts[i].x > 1 ||
              pts[i].y < 0 ||
              pts[i].y > 1,
          ) ||
          Math.abs(pts[11].x - pts[12].x) < 0.12
        ) {
          flag = "";
          tell("关键点看不清。请调整距离，让鼻尖和双肩同时入镜。");
          return;
        }
        const [nose, a, b] = [0, 11, 12].map((i) => ({
          x: pts[i].x * w,
          y: pts[i].y * h,
        }));
        const span = Math.abs(a.x - b.x);
        const data = [(b.y - a.y) / span, ((a.y + b.y) / 2 - nose.y) / span];
        pen.strokeStyle = "#64efc6";
        pen.lineWidth = Math.max(3, w * 0.004);
        pen.beginPath();
        pen.moveTo(a.x, a.y);
        pen.lineTo(b.x, b.y);
        pen.stroke();
        for (const p of [a, b, nose]) {
          pen.fillStyle = "#ffbb60";
          pen.beginPath();
          pen.arc(p.x, p.y, w * 0.009, 0, Math.PI * 2);
          pen.fill();
        }
        const samples = baseline.current;
        if (samples.length < 12) {
          samples.push(data);
          tell("请保持自然持琴姿势，正在校准 " + samples.length + " / 12");
          return;
        }
        const [s, d] = data.map(
          (x, i) => x - samples.reduce((r, v) => r + v[i], 0) / samples.length,
        );
        const alert =
          Math.abs(s) > 0.13
            ? "肩线与开始时相比有明显倾斜。慢换一次和弦，看看肩膀能否放松。"
            : d < -0.14
              ? "头部比开始时更靠近肩膀。尝试把谱架抬高一点，再比较前后变化。"
              : "";
        if (flag !== alert) {
          flag = alert;
          since = t;
        }
        if (alert && t - since > 800) {
          tell(alert);
          if (t - lastTime > 5500 || lastTime < 0) {
            lastTime = t;
            mark((m) =>
              [{ at: Math.max(0, seen - 1.2), text: alert }, ...m].slice(0, 10),
            );
          }
        } else tell("双肩与头部可见，正在对照起始姿势。");
      }
      frame = requestAnimationFrame(loop);
    }
    begin().catch(fail);
    return () => {
      disposed = true;
      close();
      v.onerror = null;
      v.pause();
      v.srcObject = null;
      v.removeAttribute("src");
      v.load();
      if (url) URL.revokeObjectURL(url);
    };
  }, [source]);
  return (
    <>
      <h1>持琴姿态陪练</h1>
      <section className="panel pad">
        <h2>
          <ScanLine className="gold" />
          正面观察 · 本机 AI
        </h2>
        <p>
          先自然持琴两秒，再弹一段。模型比较你自己的肩线倾斜和头肩距离，变化持续时提示回看。指尖位置、手腕受力和演奏好坏不在检测范围内。
        </p>
        {source && (
          <div className="coachStage">
            <video
              ref={video}
              muted
              playsInline
              controls={source !== "live" && active}
              onEnded={() =>
                tell(
                  baseline.current.length < 12
                    ? "本段未完成校准。请正对镜头并保证双肩可见，再录一段。"
                    : "视频已结束，可回放或选择下方标记。",
                )
              }
            />
            <canvas ref={canvas} />
          </div>
        )}
        <p className="gold" role="status">
          {tip}
        </p>
        <div className="row">
          {source ? (
            <>
              <button
                onClick={() => {
                  choose(undefined);
                  run(false);
                  mark([]);
                  tell("分析已停止，本次画面与标记已清除。");
                }}
              >
                <Square />
                停止分析
              </button>
              <button
                disabled={!active}
                onClick={() => {
                  baseline.current = [];
                  mark([]);
                  tell("请保持自然持琴姿势，播放后重新校准。");
                }}
              >
                重新校准
              </button>
            </>
          ) : (
            <>
              <button className="primary" onClick={() => choose("live")}>
                <Camera />
                允许并开启摄像头
              </button>
              <label className="btn">
                <Upload />
                选择练习视频
                <input
                  hidden
                  type="file"
                  accept="video/*"
                  onChange={(e) => choose(e.target.files?.[0])}
                />
              </label>
            </>
          )}
        </div>
        <small>
          仅点击开启后请求相机，不打开麦克风。画面在浏览器内分析，不上传、不保存。移动镜头后请重新校准。
        </small>
      </section>
      {marks.length > 0 && (
        <section className="panel pad">
          <h2>本次观察</h2>
          {marks.map((m, i) => (
            <div className="row" key={i}>
              {source === "live" ? (
                <b>{m.at.toFixed(1)} 秒</b>
              ) : (
                <button
                  onClick={() => {
                    video.current!.currentTime = m.at;
                    video.current!.play();
                  }}
                >
                  回看 {m.at.toFixed(1)} 秒
                </button>
              )}
              <p>{m.text}</p>
            </div>
          ))}
        </section>
      )}
      <div className="row">
        <button onClick={() => go(11, 2)}>音阶单音检测</button>
        <button onClick={() => go(11, 3)}>节奏偏差检测</button>
      </div>
    </>
  );
}
type Post = {
  id: string;
  question: string;
  type: string;
  comments: { at: number; text: string }[];
  owner?: boolean;
};
function Clip({
  item,
  url,
  comment,
  remove,
}: {
  item: Post;
  url: string;
  comment: (at: number, text: string) => void;
  remove?: () => void;
}) {
  const media = useRef<HTMLVideoElement>(null),
    [value, set] = useState("");
  return (
    <div className="thread">
      <h3>{item.question}</h3>
      <video
        className="roomMedia"
        ref={media}
        controls
        playsInline
        style={{ height: item.type.startsWith("audio") ? 70 : undefined }}
        src={url}
        preload="metadata"
      />
      {item.comments.map((c, i) => (
        <p key={i}>
          <button
            className="gold"
            onClick={() => {
              media.current!.currentTime = c.at;
              media.current!.play();
            }}
          >
            {c.at.toFixed(1)} 秒　
          </button>
          {c.text}
        </p>
      ))}
      <input
        className="journalInput"
        placeholder="暂停在想讨论的位置，写下听到的差别…"
        maxLength={160}
        value={value}
        onChange={(e) => set(e.target.value)}
      />
      <div className="row">
        <button
          disabled={!value.trim()}
          onClick={() => {
            comment(media.current?.currentTime || 0, value.trim());
            set("");
          }}
        >
          在当前时间留言
        </button>
        {remove && <button onClick={remove}>撤下我的片段</button>}
      </div>
    </div>
  );
}
export function CircleRoom() {
  const [file, set] = useState<File>(),
    [url, link] = useState(""),
    [q, ask] = useState(""),
    [draft, note] = useState<Post["comments"]>([]);
  const [online, connect] = useState(false),
    [posts, list] = useState<Post[]>([]),
    [tip, tell] = useState(""),
    [busy, wait] = useState(false);
  const api = "./room-api/";
  async function refresh() {
    try {
      const r = await fetch(api, { cache: "no-store" });
      if (!r.ok) throw Error();
      const items = await r.json();
      if (!Array.isArray(items)) throw Error();
      list(items);
      connect(true);
    } catch {
      connect(false);
    }
  }
  useEffect(() => {
    refresh();
  }, []);
  useEffect(() => {
    if (!file) return;
    const u = URL.createObjectURL(file);
    link(u);
    note([]);
    return () => URL.revokeObjectURL(u);
  }, [file]);
  async function send(path: string, body: BodyInit, method = "POST") {
    wait(true);
    try {
      const r = await fetch(api + path, {
        body,
        method,
        headers: { "X-FretLab": "room" },
      });
      if (!r.ok) throw Error();
      if (path === "") {
        set(undefined);
        ask("");
        link("");
      }
      tell("已更新同学圈。");
      await refresh();
    } catch {
      tell("未能更新，请检查服务、文件大小或刷新后重试。");
    } finally {
      wait(false);
    }
  }
  return (
    <>
      <div className="row">
        <h1>同学圈</h1>
        <div className="spacer" />
        <button onClick={refresh}>
          <RefreshCw />
          刷新
        </button>
      </div>
      <section className="panel pad">
        <h2>
          <Share2 className="gold" />
          {online ? "练习室 · " + posts.length + " 个片段" : "本地互评"}
        </h2>
        <p>
          {online
            ? "上传后，访问本练习室的人都可以播放和留言。仅发布有权分享的片段，内容至多保留 24 小时，服务重启后清空。"
            : "当前为单机模式。和身边的同学一起回听，也可以把标注导出给对方。多人互评需启动配套的练习室服务。"}
        </p>
        <div className="row">
          <label className="btn">
            <Upload />
            选择音频或视频
            <input
              hidden
              type="file"
              accept="audio/*,video/*"
              onChange={(e) => {
                const f = e.target.files?.[0];
                e.target.value = "";
                if (!f) return;
                if (
                  f.size > 12 * 1024 * 1024 ||
                  !f.size ||
                  !/^(audio|video)\//.test(f.type)
                ) {
                  tell("请选择 12 MB 以内的音视频。");
                  return;
                }
                set(f);
                tell("仅在本机预览，尚未上传。");
              }}
            />
          </label>
          <small>最多 12 MB · 建议 10–30 秒</small>
        </div>
        {file && url && (
          <>
            <input
              className="journalInput"
              placeholder="想请同学听什么？例如，第二次换和弦有没有晚？"
              value={q}
              onChange={(e) => ask(e.target.value)}
              maxLength={100}
            />
            <Clip
              key={url}
              item={{
                id: "",
                type: file.type,
                question: q || file.name,
                comments: draft,
              }}
              url={url}
              comment={(at, text) => note((a) => [...a, { at, text }])}
            />
            <div className="row">
              {online && (
                <button
                  className="primary"
                  disabled={busy || !q.trim()}
                  onClick={() => {
                    const data = new FormData();
                    data.set("file", file);
                    data.set("question", q.trim());
                    data.set("comments", JSON.stringify(draft));
                    send("", data);
                  }}
                >
                  发布到练习室
                </button>
              )}
              <button
                onClick={() =>
                  saveFile(
                    new Blob([
                      [
                        q || file.name,
                        ...draft.map((c) => c.at.toFixed(1) + " 秒 " + c.text),
                      ].join("\n"),
                    ]),
                    "弦境互评.txt",
                  )
                }
              >
                导出标注
              </button>
              <button
                disabled={busy}
                onClick={() => {
                  set(undefined);
                  link("");
                  tell("");
                }}
              >
                取消预览
              </button>
            </div>
          </>
        )}
        <small role="status">{tip}</small>
      </section>
      {online &&
        posts.map((item) => (
          <section className="panel pad" key={item.id}>
            <Clip
              item={item}
              url={api + item.id}
              comment={(at, text) =>
                send(item.id, JSON.stringify({ at, text }))
              }
              remove={
                item.owner
                  ? () => {
                      if (confirm("撤下本片段及其留言？"))
                        send(item.id, "", "DELETE");
                    }
                  : undefined
              }
            />
          </section>
        ))}
    </>
  );
}
