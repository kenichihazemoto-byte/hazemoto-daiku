/* ハゼモト建設 資材アプリ ― オフラインでも起動できるようにする */
const V = "daiku-v4";
const SHELL = ["./", "./index.html", "./labels.html", "./manifest.webmanifest",
               "./icon-192.png", "./icon-512.png", "./apple-touch-icon.png"];

self.addEventListener("install", e => {
  e.waitUntil(caches.open(V).then(c => c.addAll(SHELL)).then(() => self.skipWaiting()));
});
self.addEventListener("activate", e => {
  e.waitUntil(caches.keys()
    .then(ks => Promise.all(ks.filter(k => k !== V).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});
self.addEventListener("fetch", e => {
  const req = e.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);

  // Supabase のデータAPIは絶対にキャッシュしない（在庫が古くなるため）
  if (url.pathname.startsWith("/rest/v1/") || url.pathname.startsWith("/functions/v1/")) return;

  // 商品写真（Storage）は キャッシュ優先
  if (url.pathname.includes("/storage/v1/object/public/")) {
    e.respondWith(caches.match(req).then(hit => hit || fetch(req).then(r => {
      const cp = r.clone(); caches.open(V).then(c => c.put(req, cp)); return r;
    }).catch(() => hit)));
    return;
  }

  // アプリ本体は ネットワーク優先＋キャッシュ更新、ダメならキャッシュ
  e.respondWith(fetch(req).then(r => {
    const cp = r.clone(); caches.open(V).then(c => c.put(req, cp)); return r;
  }).catch(() => caches.match(req).then(hit => hit || caches.match("./index.html"))));
});
