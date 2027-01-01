import { useEffect, useRef, useState } from "react";
import { ExternalLink, Download, CheckCircle2 } from "lucide-react";
import lessons from "./lessons.json";
import { duration, useLocal } from "./engine";
export function Player({ n }: { n: number }) {
  const l = lessons[n];
  const [mark, setMark] = useLocal("mark" + n, 0);
  const [start, restart] = useState({ t: mark });
  const [time, setTime] = useState(duration(mark));
  const [linked, link] = useState(false);
  const frame = useRef<HTMLIFrameElement>(null);
  const [mode, status] = useState("");
  const origin = "https://player.bilibili.com";
  function connect() {
    frame.current?.contentWindow?.postMessage(
      { channel: "fretlab-connect-v1", id: l.b },
      origin,
    );
  }
  useEffect(() => {
    const poll = setInterval(connect, 1500);
    let played = false;
    function receive(e: MessageEvent) {
      const x = e.data;
      if (
        e.source !== frame.current?.contentWindow ||
        e.origin !== origin ||
        x?.channel !== "fretlab-time-v1" ||
        x.id !== l.b ||
        !Number.isInteger(x.t) ||
        x.t < 0 ||
        x.t > l.time + 2
      )
        return;
      link(true);
      clearInterval(poll);
      if (x.kind === "ready") return;
      if (!["tick", "playing", "seeked", "pause", "ended"].includes(x.kind))
        return;
      if (x.t > 1 || (x.kind === "tick" && start.t === 0)) played = true;
      if (!played && x.t < 2 && start.t > 2 && x.kind !== "seeked") return;
      const v = x.kind === "ended" ? 0 : Math.min(x.t, l.time - 1);
      try {
        localStorage.setItem("fl:mark" + n, String(v));
      } catch {
        status("存储空间不足");
        return;
      }
      setMark(v);
      setTime(duration(v));
      status(x.kind === "ended" ? "已看完，下次从头播放" : "已自动保存");
    }
    window.addEventListener("message", receive);
    connect();
    return () => {
      clearInterval(poll);
      window.removeEventListener("message", receive);
    };
  }, [n, start]);
  function from(t: number) {
    setMark(t);
    setTime(duration(t));
    restart({ t });
    status("");
    link(false);
  }
  return (
    <div className="videoColumn">
      <iframe
        ref={frame}
        key={start.t}
        onLoad={connect}
        title={l.title}
        allow="fullscreen; picture-in-picture; encrypted-media"
        allowFullScreen
        src={
          origin +
          "/player.html?bvid=" +
          l.b +
          "&cid=" +
          l.c +
          "&autoplay=0&danmaku=0&poster=1&fretlab=1&t=" +
          start.t
        }
      />
      <div className="row source">
        <span>Scotty West · 中文版 HankShirley</span>
        <a
          target="_blank"
          rel="noreferrer"
          href={"https://www.bilibili.com/video/" + l.b + "/?t=" + mark}
        >
          在 B 站观看 <ExternalLink size={14} />
        </a>
      </div>
      <div className="row markers">
        {linked ? (
          <>
            <span className="linked">
              <CheckCircle2 size={16} />
              {mode || "自动续播已连接"}
            </span>
            <strong>{duration(mark)}</strong>
          </>
        ) : (
          <>
            <input
              aria-label="续播时间"
              value={time}
              onChange={(e) => setTime(e.target.value)}
              placeholder="0:00:00"
            />
            <button
              onClick={() => {
                if (!/^([0-9]+:)?[0-5]?[0-9]:[0-5][0-9]$/.test(time))
                  return alert("请输入 分:秒 或 时:分:秒");
                const t = time.split(":").reduce((sum, d) => sum * 60 + +d, 0);
                if (t >= l.time) return alert("时间超出本课长度");
                setMark(t);
                setTime(duration(t));
                status("已保存");
              }}
            >
              保存续播点
            </button>
            {mark > 0 && (
              <button
                onClick={() => {
                  if (start.t === mark && frame.current)
                    frame.current.src = frame.current.src;
                  else from(mark);
                }}
              >
                从 {duration(mark)} 播放
              </button>
            )}
            <small>{mode}</small>
          </>
        )}
        {mark > 0 && (
          <button
            onClick={() => {
              if (start.t === 0 && frame.current)
                frame.current.src = frame.current.src;
              from(0);
            }}
          >
            从头播放
          </button>
        )}
      </div>
      {!linked && (
        <details className="help">
          <summary>如何开启自动续播？</summary>
          <p>
            本机双击「自动续播课堂.command」，在专用 Edge
            窗口学习。它使用独立的本机档案，旧笔记可在设置里用备份迁移。
          </p>
          <p>
            要用当前 Edge 档案，下载并解压扩展，在 edge://extensions
            打开开发人员模式，选择「加载解压缩的扩展」并选中解压目录，再刷新本页。看到绿色连接提示后，播放、暂停和拖动都会记录实际秒数。未连接时可手动保存。
          </p>
          <a href="./fretlab-resume.zip" download>
            <Download size={15} />
            下载弦境续播扩展
          </a>
        </details>
      )}
    </div>
  );
}
