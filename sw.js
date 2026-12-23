// 한 번 연 일정과 지도를 인터넷 없이도 보여 준다. 앱 파일은 새것 먼저, 지도 조각은 저장본 먼저.
const APP = 'osaka-app-v1', MAP = 'osaka-map-v1';
const SHELL = ['./', 'index.html', 'style.css', 'app.js', 'mapstyle.js', 'landmarks.js', 'data/trip.json', 'data/routes.json', 'manifest.webmanifest', 'icons/icon-192.png', 'vendor/maplibre-gl.mjs', 'vendor/maplibre-gl-worker.mjs', 'vendor/maplibre-gl.css', 'vendor/three.bundle.js'];
self.addEventListener('install', e => e.waitUntil(caches.open(APP).then(c => c.addAll(SHELL)).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== APP && k !== MAP).map(k => caches.delete(k)))).then(() => self.clients.claim())));
const fresh = async (req, name) => { const c = await caches.open(name); try { const r = await fetch(req); if (r.ok) c.put(req, r.clone()); return r; } catch (err) { const hit = await c.match(req, { ignoreSearch: req.mode === 'navigate' }); if (hit) return hit; if (req.mode === 'navigate') { const home = await c.match('index.html'); if (home) return home; } throw err; } };
const saved = async (req, name) => { const c = await caches.open(name), hit = await c.match(req); if (hit) return hit; const r = await fetch(req); if (r.ok) c.put(req, r.clone()); return r; };
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url); if (e.request.method !== 'GET') return;
  if (u.origin === location.origin) return e.respondWith(u.pathname.includes('/vendor/') ? saved(e.request, APP) : fresh(e.request, APP));
  if (u.host === 'tiles.openfreemap.org') return e.respondWith(/\.(pbf|png)$/.test(u.pathname) ? saved(e.request, MAP) : fresh(e.request, MAP));
  if (u.host === 'fonts.gstatic.com') return e.respondWith(saved(e.request, APP));
  if (u.host === 'fonts.googleapis.com') return e.respondWith(fresh(e.request, APP));
});
