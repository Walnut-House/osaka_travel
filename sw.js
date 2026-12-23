// 한 번 연 일정과 지도를 인터넷 없이도, 신호가 약해도 보여 준다. 앱 파일은 새것 먼저(2.5초까지), 지도 조각은 저장본 먼저.
const APP = 'osaka-app-v2', MAP = 'osaka-map-v2';
const SHELL = ['index.html', 'style.css', 'app.js', 'mapstyle.js', 'landmarks.js', 'data/trip.json', 'data/routes.json', 'manifest.webmanifest', 'icons/icon-192.png', 'vendor/maplibre-gl.mjs', 'vendor/maplibre-gl-worker.mjs', 'vendor/maplibre-gl.css', 'vendor/three.bundle.js'];
self.addEventListener('install', e => e.waitUntil(caches.open(APP).then(c => c.addAll(SHELL.map(u => new Request(u, { cache: 'reload' })))).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('osaka-') && k !== APP && k !== MAP).map(k => caches.delete(k)))).then(() => self.clients.claim())));

let slowUntil = 0;   // 한 번 느렸으면 30초 동안은 기다리지 않고 저장본을 바로 쓴다
async function fresh(e, name) {
  const req = e.request, nav = req.mode === 'navigate', key = nav ? 'index.html' : req, c = await caches.open(name), old = await c.match(key), own = new URL(req.url).origin === location.origin;
  let done = false;
  const net = fetch(own ? new Request(req.url, { cache: 'no-cache' }) : req).then(r => { if (r.ok) c.put(key, r.clone()); return r; });
  e.waitUntil(net.catch(() => {}).then(() => { done = true; }));
  if (!old) return net;
  if (Date.now() < slowUntil) return old;
  return Promise.race([net.then(r => r.ok ? r : old, () => old), new Promise(r => setTimeout(() => { if (!done) slowUntil = Date.now() + 30000; r(old); }, 2500))]);
}
// 지도 조각 주소에는 배포 날짜가 들어 있어 매주 바뀐다. 날짜를 뺀 이름으로 저장해야 미리 받은 지도가 계속 쓰인다.
async function saved(e, name) {
  const c = await caches.open(name), key = e.request.url.replace(/\/planet\/[^/]+\//, '/planet/any/'), hit = await c.match(key, { ignoreSearch: true });
  if (hit) return hit; const r = await fetch(e.request); if (r.ok) c.put(key, r.clone()); return r;
}
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url); if (e.request.method !== 'GET') return;
  if (u.origin === location.origin) return e.respondWith(u.pathname.includes('/vendor/') ? saved(e, APP) : fresh(e, APP));
  if (u.host === 'tiles.openfreemap.org') return e.respondWith(/\.(pbf|png)$/.test(u.pathname) ? saved(e, MAP) : fresh(e, MAP));
  if (u.host === 'fonts.gstatic.com') return e.respondWith(saved(e, APP));
  if (u.host === 'fonts.googleapis.com') return e.respondWith(fresh(e, APP));
});
