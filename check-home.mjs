import { chromium } from "playwright";
import assert from "node:assert/strict";

const browser = await chromium.launch({ channel: "msedge" });
try {
  const p = await browser.newPage({ serviceWorkers: "block" });
  const base = process.env.URL || "http://127.0.0.1:5187/";
  const sizes = [
    [320, 568],
    [360, 800],
    [375, 667],
    [390, 844],
    [412, 915],
    [430, 932],
    [550, 740],
    [651, 860],
    [768, 1024],
    [820, 1180],
    [844, 390],
    [901, 1080],
    [960, 720],
    [1024, 768],
    [1180, 820],
    [1280, 720],
    [1366, 768],
    [1440, 900],
    [1536, 864],
    [1920, 1080],
    [2560, 1440],
  ];
  await p.goto(base);
  await p.getByRole("button", { name: "知道了", exact: true }).click();
  await p.waitForSelector(".signAction");
  for (const returning of [false, true]) {
    if (returning) {
      await p.locator(".signAction").click();
      await p.evaluate(() => localStorage.setItem("fl:showExtras", "true"));
      await p.reload();
      await p.waitForSelector(".signed");
    }
    for (const [width, height] of sizes) {
      await p.setViewportSize({ width, height });
      const state = await p.evaluate(() => {
        const rect = (sel) =>
          document.querySelector(sel).getBoundingClientRect();
        const collides = (a, b) =>
          a.left < b.right &&
          b.left < a.right &&
          a.top < b.bottom &&
          b.top < a.bottom;
        const tiles = [...document.querySelectorAll(".drillTile")];
        const buttons = [
          ...document.querySelectorAll(
            "header button,.mission button,.mission h1,.mission .tag",
          ),
        ]
          .map((el) => el.getBoundingClientRect())
          .filter((r) => r.width > 0);
        return {
          overflow: document.documentElement.scrollWidth > innerWidth,
          overlap: buttons.some((r, i) =>
            buttons.slice(i + 1).some((b) => collides(r, b)),
          ),
          cropped: [
            ...document.querySelectorAll(
              "header button,.mission button,.drillTile,.drillTile h3,.mission h1",
            ),
          ].some((el) => el.scrollWidth > el.clientWidth + 1),
          rows: new Set(tiles.map((el) => el.getBoundingClientRect().top)).size,
          count: tiles.length,
          bottom: Math.ceil(rect(".drillGrid").bottom),
          hero: Math.ceil(rect(".mission").height),
        };
      });
      const context = JSON.stringify({ width, height, returning, ...state });
      if (state.bottom > height + 1) console.log(context);
      assert.ok(
        !state.overflow &&
          !state.overlap &&
          !state.cropped &&
          state.rows === 3 &&
          state.count === 9,
        context,
      );
    }
  }
  console.log(sizes.length + " viewports, new and signed-in layouts OK");
} finally {
  await browser.close();
}
