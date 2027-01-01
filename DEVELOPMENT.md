# 弦境开发与部署

[返回使用说明](README.md) · [在线版](https://zelda-666.github.io/fretlab/)

## 本地运行

使用 Node.js 24 和 npm，在项目根目录执行以下命令。

```sh
npm ci --legacy-peer-deps
npm run dev
```

打开终端打印的开发地址。项目基于 React、TypeScript、Vite、Three.js 和 Web Audio。训练、课程、姿态和个人创作均可由静态文件提供，开发模式默认不注册离线缓存。

要在本机使用正式构建并保持与默认启动脚本相同的档案地址，请安装 Python 3 并执行以下命令。

```sh
npm run build
python3 -m http.server 5187 --bind 127.0.0.1 --directory dist
```

访问 [127.0.0.1:5187](http://127.0.0.1:5187/)。不要直接双击 index.html，麦克风、Worker 和离线缓存需要浏览器支持的网页环境。修改源码后要重新构建 dist。若仍显示旧版，等待缓存更新后重新加载。

## 可选本机练习室

在构建后运行 `npm run room`，访问 [127.0.0.1:5196](http://127.0.0.1:5196/)。打开「设置 → 显示扩展工具 → 更多 → 同学圈」。独立浏览器会话可在同一台电脑上互评，刷新页面获取新留言。服务只监听本机地址，临时保留最多 8 个不超过 12 MB 的片段，24 小时后或进程停止后清空。使用同一浏览器的会话 Cookie 撤下自己的发布。静态版只支持本地回听、时间标注和导出。该服务用于本机测试，没有公网账号或内容审核，勿直接对公网开放。

可在练习室运行时另开终端执行 `node check-journey.mjs`，测试训练、打卡、跟拍、麦克风以外的姿态输入模拟、两个浏览器会话互评和小屏布局。

另运行 `node check-continuous.mjs` 可核对和弦音、首次提示、一键打卡、自选走向、离线数拍、暂停、提速、慢练与全屏布局。

练习室启动后运行 `URL=http://127.0.0.1:5196/ node check-attacks.mjs`，用模拟输入核对起音、漏拍、麦克风释放、签到去重和跨组随机。

## Mac 上的两个启动入口

在已安装 Node.js、Python 3 和 Microsoft Edge 的 Mac 上，可从终端运行脚本。首次启动前先在项目根目录执行上述安装和构建命令。GitHub 下载的 ZIP 可能不保留可执行权限，以下调用方式无需更改权限。

```sh
zsh 打开弦境.command
```

普通窗口使用原有的 Edge 用户资料。若需自动记录视频秒数，可选下面的专用窗口。

```sh
zsh 自动续播课堂.command
```

专用窗口由 Playwright 启动。它在独立的 Edge 档案中使用与续播扩展相同的脚本。档案路径为 ~/Library/Application Support/FretLab/Classroom。不要同时启动两个专用窗口。由此窗口导出的文件保存到系统下载目录。若需迁移到普通浏览器，使用设置中的 JSON 备份功能。

## 构建与检查

构建会检查 TypeScript，生成相对路径的静态资源，并为 dist 写入带版本号的 Service Worker。课程目录在 src/lessons.json，配套讲义在 [src/讲义.md](src/讲义.md)，音频识别在 [src/listen.worker.ts](src/listen.worker.ts)。修改续播脚本后，在项目根目录执行以下命令同步下载包。

```sh
zip -j public/fretlab-resume.zip resume-extension/manifest.json resume-extension/clock.js
```

在本机启动正式版后，另开一个终端运行以下测试。浏览器测试使用 Edge 独立的临时资料。视频续播测试需要连接 B 站，录音流程使用模拟输入。

```sh
export URL=http://127.0.0.1:5187/
npm test
node check-book.mjs
node check-transcribe.mjs
node check-resume.mjs
node offline-check.mjs
```

## GitHub Pages

本仓库通过 [Pages 工作流](.github/workflows/pages.yml)部署。复用本项目时，在仓库 Settings → Pages → Build and deployment 中将 Source 选为 GitHub Actions。推送到 main，或在 Actions 里选择 Deploy FretLab to GitHub Pages 手动运行。检查 build 和 deploy 两个任务均成功，再访问部署页面给出的地址。

部署路径由仓库名决定。复制到其他账号或修改仓库名后请同步更新 README 中的在线链接。续播扩展只接受 localhost、127.0.0.1、https://stillnew.pages.dev 和 https://zelda-666.github.io 四种来源。若使用自有域名，需单独检查扩展来源限制。部署内容只取 dist，浏览器里的资料、备份和练习录音不会随代码上传。


## 始知主线路

[始知](https://stillnew.pages.dev/tools/fretlab/) 内置完整静态版本。[备用线路](https://zelda-666.github.io/fretlab/) 由现有 GitHub Actions 在 main 更新后自动构建。构建最后生成 release.json，列出各文件的 SHA-256，供始知检查发布版本。该文件不含用户信息。始知的更新检查由访问触发，可能受边缘缓存延迟影响。离线缓存完成后，关闭旧标签页再打开即可使用新版。

若更新续播扩展，同步修改版本号并按上方命令重新打包 public/fretlab-resume.zip。扩展只在带有弦境标识的 B 站嵌入播放器里向匹配的父窗口返回播放进度。
