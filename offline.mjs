import { readdirSync, writeFileSync, statSync, readFileSync } from "node:fs";
import { createHash } from "node:crypto";
const files = readdirSync("dist", { recursive: true }).filter(
  (n) => statSync("dist/" + n).isFile() && n !== "sw.js",
);
const hash = createHash("sha256");
files.forEach((n) => hash.update(readFileSync("dist/" + n)));
writeFileSync(
  "dist/sw.js",
  `
const prefix='fretlab:'+self.registration.scope+':',cache=prefix+'${hash.digest("hex").slice(0, 16)}'
const files=${JSON.stringify(files)}
self.addEventListener('install',event=>event.waitUntil(caches.open(cache).then(async c=>{
 for(let i=0;i<files.length;i+=10)await c.addAll(files.slice(i,i+10).map(f=>new Request('./'+f,{cache:'reload'})))
 await self.skipWaiting()
})))
self.addEventListener('activate',e=>e.waitUntil((async()=>{
 for(const key of await caches.keys())if(key.startsWith(prefix)&&key!==cache)await caches.delete(key)
 await self.clients.claim()
})()))
self.addEventListener('fetch',e=>{
 if(e.request.method!=='GET'||!e.request.url.startsWith(self.registration.scope))return
 const path=new URL(e.request.url).pathname.slice(new URL(self.registration.scope).pathname.length)||'index.html'
 if(files.includes(path))e.respondWith(caches.open(cache).then(async c=>(await c.match('./'+path))||fetch(e.request)))
})
`,
);

// Only publish checksums of files already shipped in the Pages artifact.
// This manifest is not part of the offline cache and contains no user data.
const release = Object.fromEntries(
  [...files, "sw.js"].map((file) => [
    file,
    createHash("sha256").update(readFileSync("dist/" + file)).digest("hex"),
  ]),
);
writeFileSync("dist/release.json", JSON.stringify({ files: release }));
