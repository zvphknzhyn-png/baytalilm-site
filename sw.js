/* BAYT AL-ILM — Service Worker léger.
   - HTML (navigations) : network-first, repli cache puis page hors ligne minimale.
   - API (api.baytalilm.info, api.aladhan.com) : network-first, repli cache (GET uniquement).
   - Assets statiques same-origin (css/js/img/fonts/data) : cache-first + mise à jour en arrière-plan.
   - Flux audio, requêtes non-GET, autres domaines : jamais interceptés.
   Changer VERSION purge les anciens caches ; skipWaiting + clients.claim => aucune version bloquée. */
const VERSION = 'bt-pwa-20261201i';
const STATIC = VERSION + '-static';
const PAGES = VERSION + '-pages';
const API = VERSION + '-api';
const PRECACHE = [
  '/accueil.html', '/widgets.html', '/widget-horaires.html', '/widget-qibla.html', '/widget-radio.html',
  '/assets/css/site.css', '/assets/css/widgets.css', '/assets/js/widgets-common.js', '/assets/js/pwa-install.js',
  '/assets/img/icon-512.png', '/assets/img/apple-touch-icon.png', '/assets/img/logo-128.png', '/assets/img/favicon-32.png',
  '/manifest.webmanifest'
];
const OFFLINE_HTML = '<!doctype html><html lang="fr"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Hors ligne — BAYT AL-ILM</title><body style="margin:0;min-height:100vh;display:grid;place-items:center;background:#0B1E36;color:#E8EEF2;font:16px system-ui,sans-serif;text-align:center;padding:24px"><div><p style="color:#C9A45C;font-size:28px;margin:0 0 8px">بيت العلم</p><p>Vous êtes hors ligne.<br>Reconnectez-vous puis rechargez la page.</p><button onclick="location.reload()" style="margin-top:14px;background:#C9A45C;color:#0B1E36;border:0;border-radius:999px;padding:12px 22px;font-weight:600">Réessayer</button></div></body></html>';

self.addEventListener('install', e => {
  e.waitUntil(caches.open(STATIC).then(c => Promise.all(PRECACHE.map(u => c.add(new Request(u, { cache: 'reload' })).catch(() => null)))).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => !k.startsWith(VERSION)).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('message', e => { if (e.data === 'skipWaiting') self.skipWaiting(); });

const PRIVATE = /\/(?:auth|me|account|compte|admin|user|users|stripe|pay|paiement|checkout|billing|webhook|tokens?|keys?)(?:\/|$)/i;
const isApi = u => u.hostname === 'api.baytalilm.info' || u.hostname === 'api.aladhan.com';
const isStatic = u => u.origin === self.location.origin && /\.(?:css|js|png|jpe?g|webp|gif|svg|ico|woff2?|ttf|json|webmanifest)$/i.test(u.pathname);

async function networkFirst(req, cacheName, timeoutMs) {
  const cache = await caches.open(cacheName);
  try {
    const ctrl = new AbortController();
    const t = setTimeout(() => ctrl.abort(), timeoutMs);
    const res = await fetch(req, { signal: ctrl.signal });
    clearTimeout(t);
    if (res && res.ok && res.type !== 'opaque') cache.put(req, res.clone()).catch(() => {});
    return res;
  } catch (err) {
    const hit = await cache.match(req, { ignoreSearch: req.mode === 'navigate' });
    if (hit) return hit;
    if (req.mode === 'navigate') return new Response(OFFLINE_HTML, { headers: { 'Content-Type': 'text/html; charset=utf-8' } });
    throw err;
  }
}
async function cacheFirst(e, req) {
  const cache = await caches.open(STATIC);
  const hit = await cache.match(req);
  const refresh = fetch(req).then(res => { if (res && res.ok) cache.put(req, res.clone()).catch(() => {}); return res; }).catch(() => null);
  if (hit) { e.waitUntil(refresh); return hit; }
  const res = await refresh;
  return res || Response.error();
}

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET' || req.headers.has('range')) return;
  const u = new URL(req.url);
  if (u.protocol !== 'https:' && u.protocol !== 'http:') return;
  if (req.mode === 'navigate' || (u.origin === self.location.origin && /\.html?$/.test(u.pathname))) {
    if (u.origin !== self.location.origin) return;
    e.respondWith(networkFirst(req, PAGES, 6000));
    return;
  }
  if (isApi(u)) {
    /* données privées / paiement : jamais mises en cache */
    if (req.credentials === 'include' || req.headers.has('authorization') || PRIVATE.test(u.pathname)) return;
    e.respondWith(networkFirst(req, API, 8000));
    return;
  }
  if (isStatic(u)) { e.respondWith(cacheFirst(e, req)); return; }
});
