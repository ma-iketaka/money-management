// 圏外でも開けるように、画面のファイルを端末に控えておく。登録データはここでは扱わない。
const CACHE = 'subsc-1';
const FILES = ['./', 'manifest.webmanifest', 'icon-180.png', 'icon-192.png', 'icon-512.png'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE)
    .then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'reload' }))))
    .then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(ks => Promise.all(ks.filter(k => k.startsWith('subsc-') && k !== CACHE).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});

// まずネットから最新版を取り、3秒で取れなければ控えを使う。
async function answer(req) {
  const cache = await caches.open(CACHE);
  const key = req.mode === 'navigate' ? './' : req;
  const saved = await cache.match(key);
  const net = fetch(req.url, { cache: 'no-cache' }).then(async res => {
    if (res.ok) await cache.put(key, res.clone());
    return res.ok || !saved ? res : saved;
  });
  if (!saved) return net;
  const wait = new Promise(done => setTimeout(() => done(saved), 3000));
  return Promise.race([net.catch(() => saved), wait]);
}

self.addEventListener('fetch', e => {
  if (e.request.method === 'GET' && e.request.url.startsWith(self.registration.scope)) e.respondWith(answer(e.request));
});
