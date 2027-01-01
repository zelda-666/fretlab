import {
  copyFileSync,
  readdirSync,
  writeFileSync,
  statSync,
  readFileSync,
} from "node:fs";
import { createHash } from "node:crypto";
// A separate entry point works even with an older cache-first worker installed.
copyFileSync("dist/index.html", "dist/start.html");
const files = readdirSync("dist", { recursive: true }).filter(
  (n) =>
    statSync("dist/" + n).isFile() && !["sw.js", "release.json"].includes(n),
);
const hash = createHash("sha256");
files.forEach((n) => hash.update(readFileSync("dist/" + n)));
writeFileSync(
  "dist/sw.js",
  `
const prefix='fretlab:'+self.registration.scope+':',cache=prefix+'${hash.digest("hex").slice(0, 16)}'
const files=${JSON.stringify(files)}
self.addEventListener('install',event=>event.waitUntil(caches.open(cache).then(async c=>{
 const request=f=>new Request('./'+f,{cache:'reload'})
 const core=files.filter(f=>['index.html','start.html'].includes(f)||f.startsWith('assets/index-'))
 await c.addAll(core.map(request))
 // An unavailable optional sample or model must not keep everyone on an old app.
 const extra=files.filter(f=>!core.includes(f))
 for(let i=0;i<extra.length;i+=10)await Promise.allSettled(extra.slice(i,i+10).map(f=>c.add(request(f))))
 await self.skipWaiting()
})))
self.addEventListener('activate',e=>e.waitUntil((async()=>{
 for(const key of await caches.keys())if(key.startsWith(prefix)&&key!==cache)await caches.delete(key)
 await self.clients.claim()
})()))
self.addEventListener('fetch',e=>{
 if(e.request.method!=='GET'||!e.request.url.startsWith(self.registration.scope))return
 const path=new URL(e.request.url).pathname.slice(new URL(self.registration.scope).pathname.length)||'index.html'
 if(path==='index.html'||path==='start.html'){
   e.respondWith((async()=>{
     try {
       const response=await fetch(e.request,{cache:'no-cache'})
       if(response.ok)return response
     }catch{}
     return (await (await caches.open(cache)).match('./index.html'))||Response.error()
   })())
   return
 }
 if(files.includes(path))e.respondWith(caches.open(cache).then(async c=>(await c.match('./'+path))||fetch(e.request)))
})
`,
);

// Only publish checksums of files already shipped in the Pages artifact.
// This manifest is not part of the offline cache and contains no user data.
const release = Object.fromEntries(
  [...files, "sw.js"].map((file) => [
    file,
    createHash("sha256")
      .update(readFileSync("dist/" + file))
      .digest("hex"),
  ]),
);
writeFileSync("dist/release.json", JSON.stringify({ files: release }));
