import { useState } from "react";
import {
  BookOpen,
  CalendarCheck,
  ChevronRight,
  Mic,
  Play,
  SlidersHorizontal,
  type LucideIcon,
} from "lucide-react";
import { go } from "./navigation";

const sections = ["快速上手", "专项练习", "学习记录", "扩展工具"];
const intro: [LucideIcon, string, string][] = [
  [
    BookOpen,
    "先听一遍，再弹四拍",
    "点「先练四拍」，听两组示范。可以点屏幕、按空格，或选「用琴弹四拍」拨四下空弦。",
  ],
  [
    Mic,
    "用真琴跟练",
    "进入「跟拍换和弦」，勾选「麦克风跟练」再开始。预备四拍后跟着亮格弹。这里测起音时间，不能判断和弦对错。",
  ],
  [
    SlidersHorizontal,
    "按自己的速度练",
    "点 − 或 + 调速。勾选「连续随机」自动换题。「练习设置」里可以选中文数拍、定时和逐组提速。",
  ],
  [
    CalendarCheck,
    "签到和保存练习",
    "首页可以直接签到。练完点「完成打卡」也算签到，还会保存点评。每天只计一次，去「成长」看拨片。",
  ],
];
type Item = [string, string, number, number?];
const practice: Item[] = [
  [
    "跟拍换和弦",
    "看当前和下一和弦，按箭头扫弦。↓ 下扫，↑ 上扫，· 留空。",
    11,
    0,
  ],
  [
    "单和弦训练",
    "点「下一个」或右侧和弦手动切换，无需麦克风。开始跟练后每四拍自动换，第一拍扫一下。",
    11,
    1,
  ],
  ["音阶训练", "点指板或用麦克风逐个弹音。开节拍后可每两小节换题。", 11, 2],
  ["节奏训练", "照节奏谱跟拍，看看哪一下早了或晚了，再放慢重练。", 11, 3],
  ["调音器", "逐根拨空弦，按音高提示调弦，也可以先听标准音。", 6, 0],
  ["节拍器", "选择拍号、细分和音色。跟着心里的速度点几下就能测速。", 6, 1],
  ["查和弦", "按根音查指法，切换把位，分解试听或收藏。", 3],
  ["找和弦音", "从根音开始，依次在指板上点出和弦的组成音。", 11, 4],
  ["自选和弦练习", "选好四个和弦循环弹，也可以保留和弦、随机换节奏。", 11, 5],
  ["听音找音", "听示范，再点指板或弹出相同的音高。", 11, 7],
  ["指板记忆", "根据弦号和音名找品位，熟悉指板。", 11, 6],
  ["录音回放", "录下自己的演奏，回听并下载录音。", 6, 6],
];
const study: Item[] = [
  [
    "系统课程",
    "32 节视频配中文讲义、练习清单和测验。可下载讲义、收藏课程或写笔记。",
    1,
  ],
  [
    "续播与笔记",
    "在课程的「笔记」中保存续播时间。自动记录播放秒数需安装配套扩展。",
    1,
  ],
  [
    "姿态陪练",
    "打开摄像头或选视频，先校准再看头肩变化。画面在本机分析，不能判断手腕受力。",
    12,
  ],
  [
    "我的成长",
    "累计签到 1、3、7、14、30 天解锁拨片和吉他名曲。选择已收藏的拨片可以重听，设置里能关闭签到音乐。",
    9,
  ],
  ["复习提醒", "打卡时选「下次优先复习」，下次从首页接着练。", 9],
  [
    "设置与备份",
    "游客记录保存在当前浏览器。换设备或清理数据前，先在设置里导出备份。",
    -1,
  ],
];
const tools: Item[] = [
  ["模拟吉他", "转动 3D 琴身，看按弦、拨弦特写，点指板试听。", 2],
  ["乐理实验室", "切换音阶，对照五度圈和和弦滑尺理解调性。", 4],
  ["曲谱中心", "导入 MIDI、MusicXML 或 Guitar Pro，选一段循环跟弹。", 5],
  ["音频扒谱", "导入单音旋律生成六线谱草稿，再校对节奏和品位。", 10],
  ["创作工作室", "写旋律、配和弦，加贝斯和鼓，导出 MIDI 或 WAV。", 7],
  ["我的作品", "找回已保存的谱子和作品，继续编辑。", 8],
  ["同学圈", "回听片段，按时间留言或导出标注。多人互评需配套练习室服务。", 13],
];
export function Guide({
  close,
  settings,
  more,
  current,
}: {
  current: number;
  close: () => void;
  settings: () => void;
  more: boolean;
}) {
  const [section, change] = useState(0);
  const items = [[], practice, study, tools][section];
  return (
    <>
      <h2 id="guide-title">
        <img src="./pick.svg" alt="" />
        弦境使用指南
      </h2>
      <div className="guideTabs" role="group" aria-label="说明分类">
        {sections.map((s, i) => (
          <button
            key={s}
            aria-pressed={section === i}
            onClick={() => change(i)}
          >
            {s}
          </button>
        ))}
      </div>
      <div
        className="guidePage"
        key={section}
        tabIndex={0}
        aria-label={sections[section]}
        role="region"
      >
        {section === 0 ? (
          intro.map(([Icon, title, content]) => (
            <div className="guideStep" key={title}>
              <span>
                <Icon />
              </span>
              <div>
                <h3>{title}</h3>
                <p>{content}</p>
              </div>
            </div>
          ))
        ) : (
          <>
            {section === 3 && !more && (
              <button className="guideEnable" onClick={settings}>
                前往设置，勾选「显示扩展工具」
                <ChevronRight size={16} />
              </button>
            )}
            {items.map(([title, content, id, arg]) => {
              const text = (
                <div>
                  <h3>{title}</h3>
                  <p>{content}</p>
                </div>
              );
              return section === 3 && !more ? (
                <div key={title} className="guideItem">
                  {text}
                </div>
              ) : (
                <button
                  key={title}
                  aria-label={"打开" + title}
                  className="guideItem"
                  onClick={() =>
                    id === -1
                      ? settings()
                      : go(id, title === "续播与笔记" ? current : arg)
                  }
                >
                  {text}
                  <ChevronRight size={16} />
                </button>
              );
            })}
          </>
        )}
      </div>
      <div className="guideFoot row">
        <button onClick={close}>知道了</button>
        <button className="primary" onClick={() => go(11, 8)}>
          <Play size={16} fill="currentColor" />
          先练四拍
        </button>
      </div>
    </>
  );
}
