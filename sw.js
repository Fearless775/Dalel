const C = 'daleel-v6';
const FILES = ['./','index.html','style.css','app.js','ads.js','ads.json','data.json','manifest.webmanifest','icon-192.png','icon-512.png'];
self.addEventListener('install', e => e.waitUntil(caches.open(C).then(c => Promise.allSettled(FILES.map(f => c.add(f))))));
// الشبكة أولاً لتظهر التحديثات، والنسخة المخزنة عند انقطاع الإنترنت
self.addEventListener('fetch', e => {
  const r = e.request;
  if (r.method !== 'GET' || new URL(r.url).origin !== location.origin || r.headers.has('range')) return;
  e.respondWith(fetch(r).then(res => {
    if (res.ok) { const copy = res.clone(); caches.open(C).then(c => c.put(r, copy)); }
    return res;
  }).catch(() => caches.match(r, { ignoreSearch: true })));
});
