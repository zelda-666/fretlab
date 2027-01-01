import { chromium } from "playwright";
import assert from "node:assert/strict";
const b = await chromium.launch({ channel: "msedge" });
try {
  const p = await b.newPage();
  const root = process.env.URL || "http://127.0.0.1:5186/";
  await p.route("https://player.bilibili.com/**", (r) => r.abort());
  await p.goto(root + "#1/0");
  const button = (name) => p.getByRole("button", { name, exact: true }).first();
  p.setDefaultTimeout(4000);
  await button("笔记").click();
  await p.locator("textarea").fill("自己的心得");
  await button("讲义").click();
  await button("展开精读").click();
  await p.locator("dialog.book .task input").first().check();
  await p.locator("dialog.book").getByText("追加到笔记").click();
  assert((await p.locator("textarea").inputValue()).startsWith("自己的心得"));
  await p.reload();
  assert(await p.locator(".readPane .task input").first().isChecked());
  for (let i = 0; i < 32; i++) {
    await p.goto(root + "#1/" + i);
    await p
      .getByText("第 " + String(i + 1).padStart(2, "0") + " / 32 课")
      .waitFor();
    await button("展开精读").click();
    const h = p.locator("dialog.book");
    assert(
      (await h.locator(".bookHead").innerText()).startsWith(
        String(i + 1).padStart(2, "0"),
      ),
    );
    assert((await h.locator(".lessonPart").count()) >= 4);
    assert((await h.locator(".task").count()) >= 3);
    assert((await h.innerText()).length >= 450);
    await button("关闭精读").click();
  }
  console.log("32 handouts, task persistence and note append OK");
} finally {
  await b.close();
}
