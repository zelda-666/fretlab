// Shared by the opt-in Edge window and the optional browser extension.
(() => {
  if (
    location.origin !== "https://player.bilibili.com" ||
    location.pathname !== "/player.html" ||
    window === parent
  )
    return;
  const args = new URL(location.href).searchParams;
  if (args.get("fretlab") !== "1") return;
  const id = args.get("bvid");
  let dest = "",
    video,
    previous = -1,
    started = false;
  function send(kind) {
    if (!dest) return;
    const t = Math.floor(video?.currentTime ?? 0);
    if (kind !== "ready") {
      if (
        !video ||
        video.readyState < 1 ||
        video.seeking ||
        !Number.isFinite(t)
      )
        return;
      if (kind === "tick" && (!started || video.paused || previous === t))
        return;
      if (!started && kind !== "seeked") return;
      previous = t;
    }
    parent.postMessage({ channel: "fretlab-time-v1", id, kind, t }, dest);
  }
  function event(e) {
    if (e.target !== video) return;
    if (e.type === "playing" || e.type === "seeked") started = true;
    send(e.type === "timeupdate" ? "tick" : e.type);
  }
  const events = ["playing", "timeupdate", "seeked", "pause", "ended"];
  function attach() {
    const next = document.querySelector("video");
    if (!next || next === video) return;
    if (video) events.forEach((k) => video.removeEventListener(k, event));
    video = next;
    started = !video.paused;
    previous = -1;
    events.forEach((k) => video.addEventListener(k, event));
    send("ready");
  }
  window.addEventListener("message", (e) => {
    if (
      e.source !== parent ||
      e.data?.channel !== "fretlab-connect-v1" ||
      e.data.id !== id
    )
      return;
    // postMessage exposes an origin, not a path. Accept only these two sites
    // and the local development server, never a wildcard hosting domain.
    if (
      e.origin !== "https://stillnew.pages.dev" &&
      e.origin !== "https://zelda-666.github.io" &&
      !/^https?:\/\/(?:localhost|127\.0\.0\.1)(?::\d+)?$/.test(e.origin)
    )
      return;
    dest = e.origin;
    attach();
    if (video) send("ready");
  });
  window.addEventListener("pagehide", () => send("pause"));
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) send("pause");
  });
  setInterval(attach, 950);
})();
