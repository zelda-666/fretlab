import { useState, useRef } from "react";
import { Expand, X, Download, NotebookPen, BookOpen } from "lucide-react";
import all from "./讲义.md?raw";
import { material } from "./course";
import { saveFile, useLocal, pad } from "./engine";
const chapters = all.trim().split(/^## /m).slice(1);
export function booklet() {
  saveFile(
    new Blob([all], { type: "text/markdown;charset=utf-8" }),
    "弦境 · 32 课吉他学习笔记.md",
  );
}
export function Handout({ n, clip }: { n: number; clip: (s: string) => void }) {
  const m = material[n],
    chapter = chapters[n],
    parts = chapter.trim().split(/^### /m);
  const [checks, update] = useLocal<string[]>("tasks" + n, []);
  const d = useRef<HTMLDialogElement>(null);
  const [wide, show] = useState(false);
  function content(large: boolean) {
    return (
      <article className="chapter">
        <div className="abstract">
          <b>{m[0]}</b>
          <p>{m[1]}</p>
        </div>
        {parts.slice(1).map((part, j) => {
          const [name, ...paragraphs] = part.trim().split(/\n+/);
          return (
            <div className="lessonPart" key={name}>
              <h4>
                <em>{pad(j + 1)}</em>
                {name}
              </h4>
              {paragraphs.map((p, k) => {
                const id = j + "-" + k;
                if (/^\d+\. /.test(p))
                  return (
                    <label className="task" key={k}>
                      <input
                        type="checkbox"
                        checked={checks.includes(id)}
                        onChange={() =>
                          update(
                            checks.includes(id)
                              ? checks.filter((x) => x !== id)
                              : [...checks, id],
                          )
                        }
                      />
                      <span>{p}</span>
                    </label>
                  );
                return <p key={k}>{p}</p>;
              })}
            </div>
          );
        })}
        <div className="activity">
          <b>课后任务</b>
          <p>{m[2]}</p>
        </div>
        <div className="row">
          <button
            onClick={() => {
              if (large) d.current?.close();
              clip(chapter.trim());
            }}
          >
            <NotebookPen size={15} />
            追加到笔记
          </button>
          <button
            onClick={() =>
              saveFile(
                new Blob(["# " + chapter], {
                  type: "text/markdown;charset=utf-8",
                }),
                chapter.split("\n")[0] + ".md",
              )
            }
          >
            <Download size={15} />
            本课
          </button>
        </div>
        <small>弦境原创配套讲义 · 练习勾选自动保存在本机</small>
      </article>
    );
  }
  return (
    <>
      <div className="readerTools">
        <strong>详细讲义</strong>
        <small>{parts.length - 1} 节</small>
        <div className="spacer" />
        <button
          onClick={() => {
            show(true);
            d.current?.showModal();
          }}
        >
          <Expand size={15} />
          展开精读
        </button>
      </div>
      <div className="readPane" tabIndex={0}>
        {content(false)}
      </div>
      <dialog
        className="book"
        ref={d}
        onClose={() => show(false)}
        onClick={(e) => {
          if (e.target === d.current) d.current.close();
        }}
      >
        <div className="bookHead">
          <BookOpen className="gold" />
          <strong>{parts[0].trim()}</strong>
          <div className="spacer" />
          <button onClick={booklet}>
            <Download size={16} />
            整册
          </button>
          <button aria-label="关闭精读" onClick={() => d.current?.close()}>
            <X />
          </button>
        </div>
        {wide && content(true)}
      </dialog>
    </>
  );
}
