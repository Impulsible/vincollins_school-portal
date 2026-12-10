/* ============================================================
   Vincollins Schools — Production Service Worker
   Strategy:
   • /_next/static + precache : cache-first (content-hashed)
   • Pages (navigations)      : network-first → cache → offline page
   • Images / fonts / icons   : stale-while-revalidate
   • Supabase & /api          : network only (never cached)
   ⚠️ Bump SW_VERSION on every deploy to rotate old caches.
   ============================================================ */

const SW_VERSION   = '2.4.0'
const STATIC_CACHE = `vincollins-static-${SW_VERSION}`
const PAGE_CACHE   = `vincollins-pages-${SW_VERSION}`
const ASSET_CACHE  = `vincollins-assets-${SW_VERSION}`
const ALL_CACHES   = [STATIC_CACHE, PAGE_CACHE, ASSET_CACHE]
const MAX_ASSET_ITEMS = 100

const PRECACHE_URLS = [
  '/manifest.json',
  '/favicon.png',
  '/images/logo.png',
  '/images/icons/icon-192.png',
  '/images/icons/icon-512.png',
]

const NETWORK_ONLY = [
  /supabase\.co/,
  /\/api\//,
  /\/_next\/webpack-hmr/,
  /google-analytics\.com/,
  /googletagmanager\.com/,
]

// ── Branded Offline Fallback (Royal Midnight Navy & Imperial Gold) ───────────
const OFFLINE_HTML = [
  '<!DOCTYPE html>',
  '<html lang="en">',
  '<head>',
  '<meta charset="utf-8"/>',
  '<meta name="viewport" content="width=device-width,initial-scale=1"/>',
  '<title>Offline — Vincollins Schools</title>',
  '<style>',
  '*{box-sizing:border-box;margin:0;padding:0}',
  'body{min-height:100vh;display:flex;flex-direction:column;align-items:center;justify-content:center;',
  'font-family:system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;background:#061338;color:#FFFFFF;',
  'text-align:center;padding:24px;position:relative;overflow:hidden}',
  '.glow{position:absolute;width:280px;height:280px;border-radius:50%;background:radial-gradient(circle,rgba(201,168,76,0.25) 0%,transparent 70%);top:50%;left:50%;transform:translate(-50%,-60%);pointer-events:none}',
  '.card{position:relative;z-index:1;background:rgba(8,24,68,0.9);border:1px solid rgba(201,168,76,0.35);',
  'border-radius:28px;padding:36px 28px;max-width:380px;width:100%;box-shadow:0 25px 50px -12px rgba(0,0,0,0.7);backdrop-filter:blur(16px)}',
  '.badge{width:80px;height:80px;border-radius:22px;background:linear-gradient(135deg,#0A2472,#C9A84C,#B22234);',
  'display:inline-flex;align-items:center;justify-content:center;margin-bottom:20px;padding:2px;box-shadow:0 8px 24px rgba(0,0,0,0.4)}',
  '.badge-inner{width:100%;height:100%;background:#ffffff;border-radius:20px;display:flex;align-items:center;justify-content:center;font-size:36px}',
  'h1{font-size:22px;font-weight:900;margin-bottom:8px;color:#FFFFFF;letter-spacing:-0.02em}',
  '.school-tag{display:inline-block;padding:4px 12px;border-radius:20px;background:rgba(201,168,76,0.15);border:1px solid rgba(201,168,76,0.3);color:#F3D978;font-size:11px;font-weight:700;margin-bottom:16px}',
  'p{font-size:13px;color:rgba(224,242,254,0.75);line-height:1.6;margin-bottom:24px}',
  'button{background:linear-gradient(135deg,#F3D978 0%,#C9A84C 50%,#A68226 100%);color:#061338;border:0;border-radius:50px;padding:14px 32px;font-size:13px;',
  'font-weight:800;letter-spacing:.04em;cursor:pointer;box-shadow:0 8px 24px rgba(201,168,76,0.35);transition:transform .15s ease}',
  'button:active{transform:scale(.97)}',
  '</style>',
  '</head>',
  '<body>',
  '<div class="glow"></div>',
  '<div class="card">',
  '<div class="badge"><div class="badge-inner">🎒</div></div><br/>',
  '<span class="school-tag">Vincollins Schools</span>',
  '<h1>You&rsquo;re Offline</h1>',
  '<p>Unable to connect to the portal. Please check your internet connection and try again.</p>',
  '<button onclick="window.location.reload()">Try Again</button>',
  '</div>',
  '</body>',
  '</html>',
].join('')

// ── Install: precache shell ──────────────────────────────────────────────────
self.addEventListener('install', (event) => {
  event.waitUntil(
    caches
      .open(STATIC_CACHE)
      .then((cache) =>
        Promise.allSettled(PRECACHE_URLS.map((url) => cache.add(url)))
      )
  )
})

// ── Activate: purge old caches, take control ────────────────────────────────
self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys.filter((k) => !ALL_CACHES.includes(k)).map((k) => caches.delete(k))
        )
      )
      .then(() => self.clients.claim())
  )
})

// ── Update flow: app tells us when to swap in the new worker ────────────────
self.addEventListener('message', (event) => {
  if (event.data && event.data.type === 'SKIP_WAITING') {
    self.skipWaiting()
  }
})

// ── Cache helpers ───────────────────────────────────────────────────────────
async function cacheFirst(request, cacheName) {
  const cached = await caches.match(request)
  if (cached) return cached
  try {
    const response = await fetch(request)
    if (response.ok) {
      const cache = await caches.open(cacheName)
      cache.put(request, response.clone())
    }
    return response
  } catch {
    return Response.error()
  }
}

async function staleWhileRevalidate(request, cacheName) {
  const cache = await caches.open(cacheName)
  const cached = await cache.match(request)
  const networkPromise = fetch(request)
    .then((response) => {
      if (response.ok) {
        cache.put(request, response.clone())
        trimCache(cacheName, MAX_ASSET_ITEMS)
      }
      return response
    })
    .catch(() => cached)
  return cached || networkPromise.then((r) => r || Response.error())
}

async function networkFirst(request, cacheName) {
  const cache = await caches.open(cacheName)
  try {
    const response = await fetch(request)
    if (response.ok) cache.put(request, response.clone())
    return response
  } catch {
    const cached = await cache.match(request)
    return cached || Response.error()
  }
}

async function navigationHandler(request) {
  const cache = await caches.open(PAGE_CACHE)
  try {
    const response = await fetch(request)
    if (response.ok) cache.put(request, response.clone())
    return response
  } catch {
    const cached = await cache.match(request, { ignoreSearch: true })
    if (cached) return cached
    const home = await cache.match('/')
    if (home) return home
    return new Response(OFFLINE_HTML, {
      status: 200,
      headers: { 'Content-Type': 'text/html; charset=utf-8' },
    })
  }
}

async function trimCache(cacheName, maxItems) {
  const cache = await caches.open(cacheName)
  const keys = await cache.keys()
  if (keys.length <= maxItems) return
  await Promise.all(
    keys.slice(0, keys.length - maxItems).map((k) => cache.delete(k))
  )
}

// ── Fetch router ────────────────────────────────────────────────────────────
self.addEventListener('fetch', (event) => {
  const { request } = event
  if (request.method !== 'GET') return

  const url = new URL(request.url)
  if (!url.protocol.startsWith('http')) return
  if (NETWORK_ONLY.some((re) => re.test(url.href))) return

  // Pages → network-first
  if (request.mode === 'navigate') {
    event.respondWith(navigationHandler(request))
    return
  }

  const sameOrigin = url.origin === self.location.origin

  // Hashed build assets → cache-first
  if (sameOrigin && url.pathname.startsWith('/_next/static/')) {
    event.respondWith(cacheFirst(request, STATIC_CACHE))
    return
  }

  // Images, fonts, icons → stale-while-revalidate
  const isFont =
    url.origin.includes('fonts.googleapis.com') ||
    url.origin.includes('fonts.gstatic.com')
  const isAsset = /\.(?:png|jpe?g|svg|webp|gif|ico|woff2?|ttf|otf|json)$/.test(
    url.pathname
  )
  if ((sameOrigin && isAsset) || isFont) {
    event.respondWith(staleWhileRevalidate(request, ASSET_CACHE))
    return
  }

  // Other same-origin GETs → network-first
  if (sameOrigin) {
    event.respondWith(networkFirst(request, PAGE_CACHE))
  }
})