const C = 'geobio-v39', T = 'geobio-tuiles', TMAX = 8000;
self.addEventListener('install', e => { e.waitUntil(caches.open(C).then(c => c.addAll(['./', 'manifest.webmanifest', 'icon-192.png', 'icon-512.png'])).then(() => self.skipWaiting())); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== C && k !== T).map(k => caches.delete(k)))).then(() => self.clients.claim())); });
// fonds de carte : on garde les morceaux regardés pour s'en servir sans réseau
const TILE = /^https:\/\/(tile\.openstreetmap\.org|server\.arcgisonline\.com|wmts\.geo\.admin\.ch|data\.geopf\.fr\/wmts|mapsneu\.wien\.gv\.at)\//;
let puts = 0;
async function trim() { const c = await caches.open(T), ks = await c.keys(); for (let i = 0; i < ks.length - TMAX; i++) await c.delete(ks[i]); }
function tile(req) {
  const net = fetch(req).then(r => { if (r.ok && r.type === 'cors') { const copy = r.clone(); caches.open(T).then(c => c.put(req.url, copy)).then(() => { if (++puts % 200 === 0) trim(); }); } return r; });
  const slow = new Promise(ok => setTimeout(ok, 4000)).then(() => caches.match(req.url, {cacheName:T})).then(r => r || net);
  return Promise.race([net.catch(() => caches.match(req.url, {cacheName:T}).then(r => r || Response.error())), slow]);
}
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return;
  if (TILE.test(e.request.url)) { e.respondWith(tile(e.request)); return; }
  const u = new URL(e.request.url);
  if (u.origin !== location.origin) return;
  e.respondWith(fetch(e.request, {cache:'no-cache'}).then(r => { const copy = r.clone(); caches.open(C).then(c => c.put(e.request, copy)); return r; }).catch(() => caches.match(e.request, {ignoreSearch:true}).then(r => r || caches.match('./'))));
});
