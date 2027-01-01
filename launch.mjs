import { chromium } from "playwright";
import { homedir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { spawn } from "node:child_process";
const root = fileURLToPath(new URL(".", import.meta.url));
const base = "http://127.0.0.1:5187/";
const up = async () => {
  try {
    return (await (await fetch(base)).text()).includes("FretLab");
  } catch {
    return false;
  }
};
let server;
if (!(await up())) {
  server = spawn(
    "python3",
    ["-m", "http.server", "5187", "--bind", "127.0.0.1", "--directory", "dist"],
    { cwd: root, stdio: "ignore" },
  );
  for (let i = 0; i < 30 && !(await up()); i++)
    await new Promise((r) => setTimeout(r, 100));
  if (!(await up())) throw Error("5187 端口不可用。");
}
const profile = join(
  homedir(),
  "Library",
  "Application Support",
  "FretLab",
  "Classroom",
);
try {
  const ctx = await chromium.launchPersistentContext(profile, {
    channel: "msedge",
    headless: false,
    viewport: null,
    acceptDownloads: true,
  });
  await ctx.addInitScript({ path: join(root, "resume-extension", "clock.js") });
  function downloads(page) {
    page.on("download", async (d) => {
      if (
        !page.url().startsWith(base) ||
        (!d.url().startsWith("blob:" + base) && !d.url().startsWith(base))
      )
        return;
      try {
        const name = d.suggestedFilename().replaceAll("/", "_");
        await d.saveAs(join(homedir(), "Downloads", Date.now() + "-" + name));
      } catch (e) {
        console.error("下载失败", e.message);
      }
    });
  }
  ctx.on("page", downloads);
  ctx.pages().forEach(downloads);
  const p = ctx.pages()[0] || (await ctx.newPage());
  await p.goto(base + (process.argv.includes("--lesson") ? "#1/0" : ""));
  if (process.argv.includes("--lesson")) {
    await p
      .locator(".linked")
      .waitFor({ timeout: 30000 })
      .then(() => console.log("已连接课程播放器"))
      .catch(() => console.log("请在页面检查视频网络连接"));
  }
  await ctx.waitForEvent("close", { timeout: 0 });
} finally {
  server?.kill();
}
