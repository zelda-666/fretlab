# 弦境 FretLab

**[始知主线路](https://stillnew.pages.dev/tools/fretlab/)**　·　[GitHub Pages 备用线路](https://zelda-666.github.io/fretlab/)　·　[从第 1 课开始](https://stillnew.pages.dev/tools/fretlab/#1/0)　·　[阅读 32 课讲义](src/讲义.md)　·　[导入音频扒谱](https://stillnew.pages.dev/tools/fretlab/#10/)

弦境是一个中文吉他学习与创作网站。打开浏览器就能看课、点指板听音、练习换和弦，也可以把自己哼唱的旋律整理成六线谱，用多条音轨做出一段伴奏。无需注册，电脑和手机都能用。

[![夕阳下的吉他手，点击进入弦境](public/dusk.png)](https://stillnew.pages.dev/tools/fretlab/)

## 第一次练琴，从这 10 分钟开始

1. **听两分钟。** 打开[第一课](https://stillnew.pages.dev/tools/fretlab/#1/0)，在「讲义」里点「展开精读」。对照第一节找到最细的一弦、最粗的六弦和第一品。
2. **弹三分钟。** 在[模拟吉他](https://stillnew.pages.dev/tools/fretlab/#2/)点一弦左边的 E，再点同一根弦的第一品。听 E 到 F 的半音差。选 C 和弦，点「分解示范」，逐根对照按弦位置。
3. **跟拍三分钟。** 打开[和弦转换](https://stillnew.pages.dev/tools/fretlab/#6/3)，选 C 和 Am，设为 60 BPM、4/4 拍。每四拍换一次。食指和中指留在原位，听第一拍有没有迟到。
4. **复盘两分钟。** 回到课程做随堂测验。把不顺手的动作写入「笔记」，或将讲义追加到笔记再批注。完成后点「标记完成」。

没有实体吉他也可以先用指板练习。第一次点击或按键会启用浏览器声音。若听不到声音，检查页面音量、标签页静音和系统输出设备。

## 功能入口

| 我想做什么 | 打开哪里 | 使用方法 |
| --- | --- | --- |
| 由浅入深学吉他 | [系统课程](https://stillnew.pages.dev/tools/fretlab/#1/) | 32 课，包含视频、中文讲义、勾选练习、随堂测验和个人笔记。可下载单课或整册。 |
| 观察按弦和拨弦 | [模拟吉他](https://stillnew.pages.dev/tools/fretlab/#2/) | 拖动旋转 3D 琴身，滚轮缩放，切换按弦或拨弦特写。点下方指板发声。 |
| 查和弦、找构成音 | [和弦百科](https://stillnew.pages.dev/tools/fretlab/#3/) | 点击和弦试听，再逐个听根音、三音和五音。常用指法可以收藏。 |
| 看懂音阶与调式 | [乐理实验室](https://stillnew.pages.dev/tools/fretlab/#4/) | 切换主音与音阶，比较高亮位置，试用五度圈和和弦滑尺。 |
| 读谱和跟弹 | [曲谱中心](https://stillnew.pages.dev/tools/fretlab/#5/) | 导入 MIDI、MusicXML 或 Guitar Pro，切换六线谱、简谱和五线谱，选 A、B 两点循环练习。 |
| 给真琴调音 | [练习中心](https://stillnew.pages.dev/tools/fretlab/#6/0) | 启用麦克风，逐根拨响空弦。也可以用节拍器、听音训练、指板记忆和录音回放。 |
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

## 怎样把录音变成吉他谱

1. 在「音频扒谱」选择自己的录音，建议先用清晰的单音吉他或清唱。浏览器能解码的 WAV、MP3 等文件均可尝试。
2. 点波形定位，分别设为起点和终点。起点尽量对齐第一拍。可选 0.5 倍或 0.75 倍慢放，勾选循环反复听。
3. 输入原音频的 BPM，或随节拍连续点「跟拍测速」至少四次。点「识别并生成六线谱」。
4. 对照原音试听谱面。选中错误的格子，调整音高、位置和长度，或直接在指板上改弦位。每格半拍，波浪线表示上一音仍在延续。
5. 想保留弦位就导出六线谱 TXT，想继续编曲就选 MIDI 或「存到我的作品」。在作品库点「编辑」，添加其他音轨，最后导出 WAV。

**适用范围**　每次选段最多 90 秒、64 小节。算法按单音旋律识别，按 4/4 拍和八分音符网格近似记谱。复杂和弦、混合伴奏、环境噪声和快速装饰音容易产生误判。曲谱导入也会简化原有节拍和排版。跟弹模式检查每个格子的第一个音。

## 视频续播与个人数据

两条线路的学习档案都留在当前设备的浏览器里。切换线路前可以先导出备份，在另一条线路恢复。练习录音需要单独下载。

**桌面续播扩展 1.1.0** 支持始知和 GitHub Pages 两个地址。已安装旧版的用户请用新版文件替换原目录的内容，在浏览器扩展管理页重新加载扩展，再刷新课程页。[主线路下载](https://stillnew.pages.dev/tools/fretlab/fretlab-resume.zip) · [备用下载](https://zelda-666.github.io/fretlab/fretlab-resume.zip)

| 使用方式 | 如何保存播放位置 |
| --- | --- |
| 普通网页 | 自动记住最近打开的课。具体秒数请在播放器下方输入，例如 02:56，再点「保存续播点」。 |
| 桌面 Edge 或 Chrome 加载扩展 | 下载[续播扩展](https://stillnew.pages.dev/tools/fretlab/fretlab-resume.zip)并解压。在扩展管理页打开开发人员模式，选「加载已解压的扩展程序」，选择含 manifest.json 的目录，刷新课程页。 |
| Mac 本地专用窗口 | 按[本地运行说明](DEVELOPMENT.md)启动「自动续播课堂.command」。专用窗口使用独立的 Edge 档案。 |

看到绿色「自动续播已连接」后，播放、暂停和拖动都会记录实际秒数。B 站外链播放器未向普通网页提供实时进度，未连接时使用手动续播。在 B 站原网页观看不会同步到弦境。可以在[扩展源码](resume-extension/clock.js)里查看它读取和传递的内容。

**从本地版迁移到在线版**　先在旧窗口点右上角齿轮 →「导出备份」，然后在[在线版](https://stillnew.pages.dev/tools/fretlab/)打开齿轮 →「恢复备份」，选择刚才的 JSON。恢复会覆盖同名记录，若两边都有作品，先分别导出。麦克风录音请单独下载。

- 游客档案按浏览器资料和站点保存。不同浏览器、不同设备、本地地址和 GitHub Pages 各自独立。清除站点数据或关闭无痕窗口可能丢失记录。
- 备份含最近课程、完成状态、续播点、笔记、收藏、勾选练习、扒谱草稿和作品。音频原文件不包含在备份里。练习录音只保留最近一条。
- 音频在浏览器内处理，弦境没有上传录音的服务器。首次使用调音、跟弹或录音时需要允许麦克风。主线路由始知托管，备用线路由 GitHub Pages 托管，进入视频课还会连接 B 站。
- 首次联网打开并完成缓存后，可以离线使用讲义、指板和练习工具。视频需要联网。若播放器空白，请点「在 B 站观看」。

## 课程与素材

课程来自 Scotty West 的 *Absolutely Understand Guitar*，中文视频由 HankShirley 在 [B 站](https://www.bilibili.com/video/BV1udgmeTEsW/)发布。网站用 B 站外链播放器展示，仓库不包含视频文件。讲义、练习和测验按课程主题独立编写，未逐句转写或对齐时间轴。

单音采样选自 Frank Wen 的 FluidR3 GM，由 [MIDI.js Soundfonts](https://github.com/gleitz/midi-js-soundfonts) 渲染，按 [CC BY 3.0](https://creativecommons.org/licenses/by/3.0/) 署名使用。曲谱解析使用 [alphaTab](https://github.com/CoderLine/alphaTab)。详见[素材说明](public/credits.txt)。

[本地运行、测试与部署](DEVELOPMENT.md)　·　[反馈问题](https://github.com/zelda-666/fretlab/issues)
