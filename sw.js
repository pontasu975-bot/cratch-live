/* Cratch Live Service Worker
   ・画面(index.html)は「ネット優先」：常に最新版を取りに行き、オフラインの時だけ保存版を使う
   ・アイコン等の静的ファイルは保存版を先に出して裏で更新
   ・配信/ログイン/コメントなどの通信（別ドメイン・POST等）には一切触らない
   ★更新を確実に配りたいときは VERSION の数字を上げる */
const VERSION = "v3";
const CACHE = "cratch-" + VERSION;
const PRE = ["./", "index.html", "manifest.webmanifest", "icons/icon-192.png", "icons/icon-512.png", "icons/icon-maskable-512.png", "icons/apple-touch-icon.png"];

self.addEventListener("install", e => {
  e.waitUntil(caches.open(CACHE).then(c => Promise.allSettled(PRE.map(u => c.add(u)))).then(() => self.skipWaiting()));
});
self.addEventListener("activate", e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith("cratch-") && k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener("fetch", e => {
  const r = e.request;
  if (r.method !== "GET") return;
  const u = new URL(r.url);
  if (u.origin !== location.origin) return;
  if (u.pathname.endsWith("/sw.js")) return;
  if (r.mode === "navigate" || u.pathname.endsWith("/index.html") || u.pathname.endsWith("/")) {
    e.respondWith(fetch(r).then(res => { const cp = res.clone(); caches.open(CACHE).then(c => c.put("index.html", cp)); return res; })
      .catch(() => caches.match("index.html").then(m => m || caches.match("./"))));
    return;
  }
  e.respondWith(caches.match(r).then(m => {
    const net = fetch(r).then(res => { if (res.ok) { const cp = res.clone(); caches.open(CACHE).then(c => c.put(r, cp)); } return res; }).catch(() => m);
    return m || net;
  }));
});
