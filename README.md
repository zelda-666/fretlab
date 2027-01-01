# 弦境 FretLab · 在线吉他自学与和弦练习

**[打开弦境，开始练琴](https://stillnew.pages.dev/tools/fretlab/)**　·　[GitHub Pages 备用入口](https://zelda-666.github.io/fretlab/)　·　[32 课中文讲义](src/讲义.md)　·　[功能图解](docs/fretlab-guide.png)　·　[本地运行与部署](DEVELOPMENT.md)

单个和弦按得准，两个和弦一换就跟不上拍？在 **[单和弦训练](https://stillnew.pages.dev/tools/fretlab/#11/1)** 里，左边看当前指法，右边预习下一个和弦。先按自己的速度点图切换，熟悉后再跟着中文数拍弹。**无需注册，手动换和弦无需麦克风。**

弦境是一个免费的中文吉他学习网站。手机和电脑浏览器都能用，提供 32 课吉他入门讲义、216 个和弦的指法图与试听、节奏训练、在线调音器和节拍器。练习记录保存在当前浏览器，完成缓存后可以离线练琴。

**English** · FretLab is a free, browser-based guitar practice app with a Chinese interface. Practise chord changes at your own pace, check your timing with a microphone, or explore the fretboard with interactive chord diagrams. It also includes a guitar tuner, metronome and single-note audio-to-tab transcription.

[![弦境训练首页截图，包含跟拍换和弦、音阶训练、调音器、节拍器和和弦查询等九个入口](docs/fretlab-home.jpg)](https://stillnew.pages.dev/tools/fretlab/)

## 第一次用弦境，从哪里开始？

| 你想练什么 | 打开练习 | 第一步 |
| --- | --- | --- |
| 零基础学吉他 | [第 1 课](https://stillnew.pages.dev/tools/fretlab/#1/0) | 跟着讲义找出一弦，听听空弦和第一品有什么区别。 |
| 手边没有琴 | [先练四拍](https://stillnew.pages.dev/tools/fretlab/#11/8) | 听一遍示范，再跟着节拍点四下。 |
| 换和弦不断拍 | [自选和弦练习](https://stillnew.pages.dev/tools/fretlab/#11/5) | 把四小节设成 E、Am、E、Am，放慢速度来回练。 |
| 看看哪里抢拍、拖拍 | [节奏训练](https://stillnew.pages.dev/tools/fretlab/#11/3) | 点「跟拍」、按空格或用麦克风弹奏，练完查看偏差，挑出一小节慢练。 |
| 给吉他调音 | [在线调音器](https://stillnew.pages.dev/tools/fretlab/#6/0) | 先听参考音，或开启麦克风，逐根拨响空弦。 |
| 把自己哼的旋律写成谱 | [音频扒谱](https://stillnew.pages.dev/tools/fretlab/#10/) | 开启扩展工具，导入清唱或单音吉他录音，生成六线谱后逐音校对。 |

**跟练能听出什么？** 换和弦和节奏练习检测的是扫弦或拨弦的时机，可以提示抢拍、拖拍、漏拍和多弹。它无法判断整个和弦是否按对。想核对指法，可以打开[和弦查询](https://stillnew.pages.dev/tools/fretlab/#3/)，逐弦对照试听。

## 吉他练习工具

| 想练什么 | 使用方法 |
| --- | --- |
| [跟拍换和弦](https://stillnew.pages.dev/tools/fretlab/#11/0) | 看当前和下一和弦，预备四拍后照箭头扫弦。支持切换节奏谱、关闭指法、关闭跟弹示范。 |
| [单和弦训练](https://stillnew.pages.dev/tools/fretlab/#11/1) | 无需麦克风，点「上一个」「下一个」或右侧和弦图手动换和弦，点「试听」听当前和弦。开始跟练后从当前和弦起，每四拍自动换，第一拍扫弦。也可切到「看图认和弦」。 |
| [音阶训练](https://stillnew.pages.dev/tools/fretlab/#11/2) | 选主音和音阶，按顺序点指板或开启单音检测。按弦后一次只拨一个音，换音前止音。 |
| [节奏训练](https://stillnew.pages.dev/tools/fretlab/#11/3) | 一格一拍，按音符敲空格或点跟拍按钮，四小节后查看偏差。可选麦克风跟练，识别结果受设备延迟和环境噪声影响。 |
| [调音器](https://stillnew.pages.dev/tools/fretlab/#6/0) | 选弦听参考音，或授权麦克风实时校音。 |
| [节拍器](https://stillnew.pages.dev/tools/fretlab/#6/1) | 选择拍号和细分，拖动速度或连续点按测速。录音回放在同页。 |
| [查和弦](https://stillnew.pages.dev/tools/fretlab/#3/) | 选根音，从 216 个和弦中查看音级、切换指法、分解试听或直接练构成音。 |
| [找和弦音](https://stillnew.pages.dev/tools/fretlab/#11/4) | 按音级寻找和弦音，也可切到指板记忆。 |
| [自选和弦练习](https://stillnew.pages.dev/tools/fretlab/#11/5) | 选择四小节进行，或逐个替换和弦，按节拍衔接。 |

<details>
<summary>跟练设置、随机换题和自动提速</summary>

点「开始跟练」，听到预备四拍后开始弹。点 − / + 可调整速度。按空格或点「跟拍」可以测节奏。切到后台会暂停，继续时从当前拍重来。练完可把失误较多的一小节放慢重复四遍。选择「麦克风跟练」后点开始，预备四拍后按亮格弹琴。默认关闭跟弹示范和后续外放，戴耳机可保留节拍声。浏览器在本机检测起音，不保存跟练音频。

勾选「连续随机」可持续生成新的四小节练习，自选和弦默认保留走向、只换节奏。音阶和找和弦音练习中，点「开节拍」可以选择「每两小节随机换题」。

「练习设置」里可以切换难度、显示指法、关闭示范，也能选择中文数拍、电子拍或鼓点。中文人声随网站离线缓存，无需外部 API。选定时或持续练习后，可重复本组或随机换题，每组自动加速 2、4 或 6 BPM，最高 160 BPM。定时练习会弹完最后一组再结束。「自选和弦练习」会在当前浏览器记住最后一套自选和弦，换节奏不会清除。

</details>

[姿态陪练](https://stillnew.pages.dev/tools/fretlab/#12/)在浏览器内运行 MediaPipe 模型。正面入镜，露出头和双肩，先静止校准，再试换和弦。头肩距离和肩线的变化只供自查，不能据此判断手腕受力。不会上传姿态视频，也不需要配置大模型密钥。

## 练琴打卡与学习记录

在首页点「今日签到」，或练完点「完成打卡」，同一天只计一次。练后打卡可写心得，勾选「下次优先复习」后，首页会优先推荐这次的练习。单独签到不生成练习日记。在[我的成长](https://stillnew.pages.dev/tools/fretlab/#9/)里可以回看练习、查看学习时长和收藏的拨片。累计天数不会因漏签清零。

每天首次签到或练后打卡，拨片会亮起并奏响当前等级的吉他片段，约 5～6 秒。等级按累计签到天数计算。开始练习或轻触页面可提前停止。设置里能关闭「签到音乐」的自动播放。已签到时，首页点「重听签到曲」可以随时播放当日曲目，点「我的成长」可以查看拨片、重听已解锁的片段。手动重听不会重复签到。

<details>
<summary>第 1、3、7、14、30 天解锁的拨片、曲目试听与公版谱源</summary>

| 累计天数 | 拨片 | 曲目与试听 | 作曲家 | 公版谱源 |
| --- | --- | --- | --- | --- |
| 1 天 | 初响 | [欢乐颂](public/rewards/1.mp3) | 贝多芬 | [Symphony No. 9, Op. 125, IV. Breitkopf und Härtel, 1864, B.9](https://imslp.org/wiki/Symphony_No.9%2C_Op.125_%28Beethoven%2C_Ludwig_van%29) |
| 3 天 | 暮紫 | [致爱丽丝](public/rewards/3.mp3) | 贝多芬 | [Für Elise, WoO 59. Nohl, Neue Briefe Beethovens, J.G. Cotta, 1867](https://imslp.org/wiki/Fur_elise) |
| 7 天 | 松石 | [演艺人](public/rewards/7.mp3) | 斯科特·乔普林 | [The Entertainer. John Stark & Son, 1902, 10-4](https://imslp.org/wiki/The_Entertainer_%28Joplin%2C_Scott%29) |
| 14 天 | 落霞 | [阿斯图里亚斯](public/rewards/14.mp3) | 阿尔贝尼兹 | [Asturias, Suite española No. 1, Op. 47, No. 5. Friedrich Hofmeister, 1914, 8878–85](https://imslp.org/wiki/Suite_Espa%C3%B1ola_No.1%2C_Op._47_%28Alb%C3%A9niz%2C_Isaac%29) |
| 30 天 | 星夜 | [阿尔罕布拉宫的回忆](public/rewards/30.mp3) | 塔雷加 | [Recuerdos de la Alhambra. Ildefonso Alier, 1908, 1102](https://imslp.org/wiki/Recuerdos_de_la_Alhambra_%28T%C3%A1rrega%2C_Francisco%29) |

片段由 `render-rewards.mjs` 使用站内单音采样重新编配和渲染，适当移调、简化伴奏并收尾。重新生成时需要 Node.js 和 FFmpeg。

</details>

## 吉他课程、乐理与音乐创作

在设置中勾选「显示扩展工具」后，通过顶部「更多」打开创作、模拟吉他、乐理、曲谱、作品、扒谱和同学圈。关闭开关会隐藏这些入口，保留现有存档。

| 我想做什么 | 打开哪里 | 使用方法 |
| --- | --- | --- |
| 由浅入深学吉他 | [系统课程](https://stillnew.pages.dev/tools/fretlab/#1/) | 32 课，包含视频、中文讲义、勾选练习、随堂测验和个人笔记。可下载单课或整册。 |
| 观察按弦和拨弦 | [模拟吉他](https://stillnew.pages.dev/tools/fretlab/#2/) | 拖动旋转 3D 琴身，滚轮缩放，切换按弦或拨弦特写。点下方指板发声。 |
| 查和弦、找构成音 | [和弦百科](https://stillnew.pages.dev/tools/fretlab/#3/) | 点击和弦试听，再逐个听根音、三音和五音。常用指法可以收藏。 |
| 看懂音阶与调式 | [乐理实验室](https://stillnew.pages.dev/tools/fretlab/#4/) | 切换主音与音阶，比较高亮位置，试用五度圈和和弦滑尺。 |
| 读谱和跟弹 | [曲谱中心](https://stillnew.pages.dev/tools/fretlab/#5/) | 导入 MIDI、MusicXML 或 Guitar Pro，切换六线谱、简谱和五线谱，选 A、B 两点循环练习。 |
| 给真琴调音 | [调音器](https://stillnew.pages.dev/tools/fretlab/#6/0) | 启用麦克风，逐根拨响空弦。也可以用节拍器、听音训练、指板记忆和录音回放。 |
| 把自己的旋律写成谱 | [音频扒谱](https://stillnew.pages.dev/tools/fretlab/#10/) | 选段、慢放、估算速度、生成六线谱，修正后导出或存到作品库。 |
| 作曲、配器和导出 | [创作工作室](https://stillnew.pages.dev/tools/fretlab/#7/) | 输入音符与和弦，加入贝斯和鼓组，调配音量、声像与延迟，导出 MIDI 或 WAV。 |
| 找回之前的内容 | [我的作品](https://stillnew.pages.dev/tools/fretlab/#8/) · [学习档案](https://stillnew.pages.dev/tools/fretlab/#9/) | 回到草稿、编辑已保存作品，查看最近课程、笔记、收藏和练习时长。 |

### 指板怎么读

六线谱最上方是一弦。标准调弦从六弦到一弦为 E2、A2、D3、G3、B3、E4。和弦图中金色数字 1 到 4 依次代表食指、中指、无名指和小指。○ 代表空弦，× 表示扫弦时跳过。六线谱上的数字表示品数，0 表示空弦。

| 按键 | 操作 |
| --- | --- |
| A、S、D、F、G、H | 从六弦到一弦分别拨弦 |
| 空格 / Shift + 空格 | 在和弦模式下向下 / 向上扫弦 |
| ⌘ K / Ctrl K | 搜索课程、和弦和工具 |

## 音频扒谱 · 怎样把录音变成吉他六线谱

1. 在「音频扒谱」选择自己的录音，建议先用清晰的单音吉他或清唱。浏览器能解码的 WAV、MP3 等文件均可尝试。
2. 点波形定位，分别设为起点和终点。起点尽量对齐第一拍。可选 0.5 倍或 0.75 倍慢放，勾选循环反复听。
3. 输入原音频的 BPM，或随节拍连续点「跟拍测速」至少四次。点「识别并生成六线谱」。
4. 对照原音试听谱面。选中错误的格子，调整音高、位置和长度，或直接在指板上改弦位。每格半拍，波浪线表示上一音仍在延续。
5. 想保留弦位就导出六线谱 TXT，想继续编曲就选 MIDI 或「存到我的作品」。在作品库点「编辑」，添加其他音轨，最后导出 WAV。

**适用范围**　每次选段最多 90 秒、64 小节。算法按单音旋律识别，按 4/4 拍和八分音符网格近似记谱。复杂和弦、混合伴奏、环境噪声和快速装饰音容易产生误判。曲谱导入也会简化原有节拍和排版。跟弹模式检查每个格子的第一个音。

## 视频续播与个人数据

首次打开首页会显示使用指南，点右上角的问号可重新查看。两条线路的学习档案都留在当前设备的浏览器里。切换线路前可以先导出备份，在另一条线路恢复。练习录音需要单独下载。

**桌面续播扩展 1.1.0** 支持始知和 GitHub Pages 两个地址。已安装旧版的用户请用新版文件替换原目录的内容，在浏览器扩展管理页重新加载扩展，再刷新课程页。[主线路下载](https://stillnew.pages.dev/tools/fretlab/fretlab-resume.zip) · [备用下载](https://zelda-666.github.io/fretlab/fretlab-resume.zip)

| 使用方式 | 如何保存播放位置 |
| --- | --- |
| 普通网页 | 自动记住最近打开的课。具体秒数请在播放器下方输入，例如 02:56，再点「保存续播点」。 |
| 桌面 Edge 或 Chrome 加载扩展 | 下载[续播扩展](https://stillnew.pages.dev/tools/fretlab/fretlab-resume.zip)并解压。在扩展管理页打开开发人员模式，选「加载已解压的扩展程序」，选择含 manifest.json 的目录，刷新课程页。 |
| Mac 本地专用窗口 | 按[本地运行说明](DEVELOPMENT.md)启动「自动续播课堂.command」。专用窗口使用独立的 Edge 档案。 |

看到绿色「自动续播已连接」后，播放、暂停和拖动都会记录实际秒数。B 站外链播放器未向普通网页提供实时进度，未连接时使用手动续播。在 B 站原网页观看不会同步到弦境。可以在[扩展源码](resume-extension/clock.js)里查看它读取和传递的内容。

**从本地版迁移到在线版**　先在旧窗口点右上角齿轮 →「导出备份」，然后在[在线版](https://stillnew.pages.dev/tools/fretlab/)打开齿轮 →「恢复备份」，选择刚才的 JSON。恢复会覆盖同名记录，若两边都有作品，先分别导出。麦克风录音请单独下载。

- 游客档案按浏览器资料和站点保存。不同浏览器、不同设备、本地地址和 GitHub Pages 各自独立。清除站点数据或关闭无痕窗口可能丢失记录。
- 备份含打卡日记、最近课程、完成状态、续播点、笔记、收藏、勾选练习、扒谱草稿和作品。音频原文件不包含在备份里。练习录音只保留最近一条。
- 调音、录音和扒谱在浏览器内处理。只有另外启动本机练习室并主动发布时，同学圈才会传送选定片段。使用实时调音、单音检测、麦克风跟练或录音时需要允许麦克风。主线路由始知托管，备用线路由 GitHub Pages 托管，进入视频课还会连接 B 站。
- 首次联网打开并完成缓存后，可以离线使用讲义、指板和练习工具。视频需要联网。若播放器空白，请点「在 B 站观看」。

## 本地运行

项目使用 React、TypeScript、Vite、Web Audio 和 Three.js。使用 Node.js 24 和 npm，在终端执行以下命令。

```sh
git clone https://github.com/zelda-666/fretlab.git
cd fretlab
npm ci --legacy-peer-deps
npm run dev
```

打开终端显示的本地地址。运行 `npm run build` 生成静态站点，输出目录为 `dist/`。详见[测试、离线缓存与 GitHub Pages 部署说明](DEVELOPMENT.md)。

## 课程与素材

课程来自 Scotty West 的 *Absolutely Understand Guitar*，中文视频由 HankShirley 在 [B 站](https://www.bilibili.com/video/BV1udgmeTEsW/)发布。网站用 B 站外链播放器展示，仓库不包含视频文件。讲义、练习和测验按课程主题独立编写，未逐句转写或对齐时间轴。

单音采样选自 Frank Wen 的 FluidR3 GM，由 [MIDI.js Soundfonts](https://github.com/gleitz/midi-js-soundfonts) 渲染，按 [CC BY 3.0](https://creativecommons.org/licenses/by/3.0/) 署名使用。曲谱解析使用 [alphaTab](https://github.com/CoderLine/alphaTab)。详见[素材说明](public/credits.txt)。

[本地运行、测试与部署](DEVELOPMENT.md)　·　[反馈问题](https://github.com/zelda-666/fretlab/issues)
