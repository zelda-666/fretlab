import { chromium } from "playwright";
const browser = await chromium.launch({ channel: "msedge" });
let p = await browser.newPage();
p.on("pageerror", (e) => console.error(e));
p.on("console", (msg) => {
  if (msg.type() === "error") console.log(msg.text().slice(0, 240));
});
for (let a of process.argv.slice(2)) {
  const [w, h, r = "0"] = a.split("-");
  await p.setViewportSize({ width: +w, height: +h });
  await p.goto((process.env.URL || "http://127.0.0.1:5186/") + "#" + r);
  await p.waitForTimeout(r === "2" ? 2800 : 850);
  await p.screenshot({ path: "/tmp/g" + a.replace("/", "_") + ".png" });
}
await browser.close();
