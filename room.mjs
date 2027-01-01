// Optional temporary room. No user content is written to disk.
import { createServer } from "node:http";
import { randomUUID } from "node:crypto";
import { readFileSync, readdirSync, statSync } from "node:fs";
import { join, extname } from "node:path";
import { fileURLToPath } from "node:url";
const dir = fileURLToPath(new URL("./dist/", import.meta.url)),
  port = Number(process.env.PORT || 5196);
const listFiles = () =>
  new Set(
    readdirSync(dir, { recursive: true }).filter((p) =>
      statSync(join(dir, p)).isFile(),
    ),
  );
let files = listFiles();
const types = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript",
  ".css": "text/css",
  ".json": "application/json",
  ".webmanifest": "application/manifest+json",
  ".wasm": "application/wasm",
  ".png": "image/png",
  ".webp": "image/webp",
  ".svg": "image/svg+xml",
  ".wav": "audio/wav",
  ".mp3": "audio/mpeg",
  ".txt": "text/plain; charset=utf-8",
};
const records = new Map(),
  limit = 12 * 1024 * 1024;
const prune = () => {
  for (const [id, r] of records)
    if (Date.now() - r.ts >= 86400000) records.delete(id);
};
setInterval(prune, 60000).unref();
function comment(o) {
  if (
    !Number.isFinite(o.at) ||
    o.at < 0 ||
    o.at > 86400 ||
    !o.text?.trim() ||
    o.text.length > 160
  )
    throw Error();
  return { at: o.at, text: o.text.trim() };
}
const server = createServer(async (req, res) => {
  const reply = (code, payload = "", type = "text/plain") => {
    res.writeHead(code, {
      "Content-Type": type,
      "X-Content-Type-Options": "nosniff",
      "Cross-Origin-Resource-Policy": "same-origin",
    });
    res.end(payload);
  };
  try {
    const path =
      decodeURIComponent((req.url || "/").split("?")[0]).slice(1) ||
      "index.html";
    if (!path.startsWith("room-api/")) {
      if (path === "index.html") files = listFiles();
      if (!files.has(path)) return reply(404);
      return reply(
        200,
        readFileSync(join(dir, path)),
        types[extname(path)] || "application/octet-stream",
      );
    }
    prune();
    res.setHeader("Cache-Control", "no-store");
    const id = path.slice(9),
      item = records.get(id),
      user =
        req.headers.cookie?.match(
          /(?:^|; )fretroom=([a-f0-9-]{36})(?:;|$)/,
        )?.[1] || randomUUID();
    res.setHeader(
      "Set-Cookie",
      "fretroom=" + user + "; HttpOnly; Path=/room-api/; SameSite=Strict",
    );
    if (req.method === "GET") {
      if (!id)
        return reply(
          200,
          JSON.stringify(
            [...records]
              .reverse()
              .map(([id, { owner, type, comments, question }]) => ({
                id,
                question,
                type,
                comments,
                owner: owner === user,
              })),
          ),
          "application/json",
        );
      if (!item) return reply(404);
      return reply(200, item.bytes, item.type);
    }
    if (
      req.headers["x-fretlab"] !== "room" ||
      req.headers["sec-fetch-site"] !== "same-origin"
    )
      return reply(403);
    if (req.method === "DELETE" && item?.owner === user) {
      records.delete(id);
      return reply(204);
    }
    if (req.method !== "POST") return reply(403);
    let n = 0,
      parts = [];
    for await (const part of req) {
      n += part.length;
      if (n > (id ? 2048 : limit + 32768)) return reply(413);
      parts.push(part);
    }
    const b = Buffer.concat(parts);
    if (id) {
      if (!item || item.comments.length >= 100) return reply(409);
      item.comments.push(comment(JSON.parse(b.toString())));
    } else {
      if (records.size >= 8) return reply(409);
      const form = await new Response(b, {
        headers: { "content-type": req.headers["content-type"] },
      }).formData();
      const file = form.get("file"),
        question = form.get("question")?.trim(),
        comments = JSON.parse(form.get("comments") || "[]");
      if (
        !file?.size ||
        file.size > limit ||
        !question ||
        question.length > 100 ||
        !Array.isArray(comments) ||
        comments.length > 100 ||
        !/^(audio|video)\/(mp3|mpeg|wav|x-wav|webm|mp4|x-m4a|mp4a-latm|ogg|quicktime|flac|aac)$/.test(
          file.type,
        )
      )
        return reply(400);
      const bytes = Buffer.from(await file.arrayBuffer());
      records.set(randomUUID(), {
        type: file.type,
        bytes,
        question,
        comments: comments.map(comment),
        owner: user,
        ts: Date.now(),
      });
    }
    reply(204);
  } catch {
    reply(400);
  }
});
server.listen(port, "127.0.0.1", () =>
  console.log("FretLab http://127.0.0.1:" + port + "/"),
);
