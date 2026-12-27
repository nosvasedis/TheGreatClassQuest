const BUILD_ID = '__GCQ_BUILD_ID__';
const STATIC_CACHE = `gcq-static-${BUILD_ID}`;
const RUNTIME_CACHE = `gcq-runtime-${BUILD_ID}`;
// Pictures never change under their address, so they outlive the versions of the app.
const MEDIA_CACHE = 'gcq-pictures-1';
const PRECACHE_URLS = __GCQ_PRECACHE_MANIFEST__;
const BUILD_FILES_URL = './build-files.json';

// Firebase Storage download URLs are immutable per token, so student portraits
// (and other Storage images) can be served cache-first. Without this they are
// re-fetched on every render because the responses are `private, max-age=0`.
const STORAGE_MEDIA_HOSTS = new Set(['firebasestorage.googleapis.com']);

function isStorageMediaRequest(url) {
  return url.protocol === 'https:' && STORAGE_MEDIA_HOSTS.has(url.hostname)
    && url.pathname.startsWith('/v0/b/') && url.searchParams.get('alt') === 'media'
    && Boolean(url.searchParams.get('token'));
}

// Storage is small in some browsers (Incognito Chrome allows only a few dozen MB),
// so caching is always best-effort: a full cache must never fail the response.
const MEDIA_CACHE_LIMIT = 250;

function isQuotaError(error) {
  return error?.name === 'QuotaExceededError' || /quota/i.test(String(error?.message || ''));
}

async function putSafely(cacheName, request, response) {
  try {
    const cache = await caches.open(cacheName);
    await cache.put(request, response);
  } catch (error) {
    if (!isQuotaError(error)) return;
    // Out of room: drop the portrait cache, which is the bulk and refetches freely.
    try { await caches.delete(MEDIA_CACHE); } catch { /* ignore */ }
  }
}

async function trimMediaCache() {
  try {
    const cache = await caches.open(MEDIA_CACHE);
    const keys = await cache.keys();
    const extra = keys.length - MEDIA_CACHE_LIMIT;
    for (let i = 0; i < extra; i += 1) await cache.delete(keys[i]);
  } catch { /* ignore */ }
}

// --- A new version moves in ---
// The page shows its gift once this worker has installed, so by then the version must really be here: the page and
// its first files (from a site that serves this very version), and today's edition of everything the device used
// from the last one. Pressing the gift then waits for nothing.

const isPage = (url) => url === './' || url === './index.html';
const absolute = (url) => new URL(url, self.registration.scope).href;
const HASHED = /^(.*)-[A-Za-z0-9_-]{8}(\.[a-z0-9]+)$/;
const stemOf = (file) => file.split('/').pop().replace(HASHED, '$1$2');
const CARRY_MAX_MS = 60 * 1000;

async function fetchFresh(url) {
  const response = await fetch(url, { cache: 'reload' });
  if (!response.ok) throw new Error(`${url}: ${response.status}`);
  return response;
}

/** Runs `work` over `items`, a few at a time; stops early when `work` answers false. */
async function inTurns(items, lanes, work) {
  const queue = [...items];
  await Promise.all(Array.from({ length: lanes }, async () => {
    while (queue.length) if (await work(queue.shift()) === false) queue.length = 0;
  }));
}

async function installVersion() {
  // Some hosts answer index.html with a redirect, which a page load may not be given: keep the words alone.
  const page = await (await fetchFresh('./')).text();
  // Mid-deploy the site may still hand out the last version. Fail: the browser tries again at the next look.
  if (!page.includes(BUILD_ID)) throw new Error('The site does not serve this version yet');
  await Promise.all(PRECACHE_URLS.map(async (url) => {
    const response = isPage(url)
      ? new Response(page, { headers: { 'Content-Type': 'text/html; charset=utf-8' } })
      : await fetchFresh(url);
    if (!isPage(url) && isHtmlResponse(response)) throw new Error(`${url} is not on the site`);
    await putSafely(STATIC_CACHE, absolute(url), response);
  }));
  // The rest is a kindness, not a condition.
  let timer;
  await Promise.race([
    carryOver().catch(() => {}),
    new Promise((resolve) => { timer = setTimeout(resolve, CARRY_MAX_MS); }),
  ]);
  clearTimeout(timer);
}

async function buildFiles() {
  const cached = await caches.match(absolute(BUILD_FILES_URL), { cacheName: STATIC_CACHE }).catch(() => undefined);
  const response = cached || await fetchFresh(BUILD_FILES_URL);
  const list = await response.clone().json();
  if (list?.build !== BUILD_ID) return [];
  if (!cached) await putSafely(STATIC_CACHE, absolute(BUILD_FILES_URL), response);
  return list.files;
}

/** Everything used from the last version, in this one: unchanged files are copied over, changed ones fetched. */
async function carryOver() {
  const files = await buildFiles();
  const used = new Map();
  for (const key of await caches.keys()) {
    if (!/^gcq-(static|runtime)-/.test(key) || key === STATIC_CACHE || key === RUNTIME_CACHE) continue;
    for (const request of await (await caches.open(key)).keys()) used.set(request.url, key);
  }
  const stems = new Set([...used.keys()].map((url) => stemOf(new URL(url).pathname)));
  await inTurns(files.filter((file) => stems.has(stemOf(file))), 4, async (file) => {
    const url = absolute(file);
    if (await caches.match(url, { cacheName: STATIC_CACHE })) return true;
    const cacheName = used.get(url);
    const old = cacheName && await caches.match(url, { cacheName });
    return keepFile(STATIC_CACHE, url, old);
  });
}

/** Puts one file away. False: no use going on (the site has moved on, there is no more room, or `signal` says stop). */
async function keepFile(cacheName, url, ready, signal) {
  let response = ready;
  try {
    response ||= await fetch(url, { signal });
  } catch {
    return !signal?.aborted;
  }
  if (!response.ok || isHtmlResponse(response)) return false;
  try {
    await (await caches.open(cacheName)).put(url, response);
    return true;
  } catch {
    return false;
  }
}

self.addEventListener('install', (event) => {
  event.waitUntil(installVersion());
});

/** Caches of versions before this one, oldest first. (Later ones belong to a worker that is just moving in.) */
async function olderCaches() {
  // Others (the travelling map's painted land) are the app's own to look after.
  const keys = (await caches.keys()).filter((key) => /^gcq-(?:static|runtime|media)-/.test(key));
  const own = keys.indexOf(STATIC_CACHE);
  return keys.slice(0, own < 0 ? 0 : own).filter((key) => key !== RUNTIME_CACHE);
}

const versionOf = (key) => key.replace(/^gcq-[a-z]+-/, '');

self.addEventListener('activate', (event) => {
  // Pages of the last version may still be open in other tabs: it stays until they have gone (SETTLED). The last one
  // in charge has a runtime cache; one that only ever waited, and was overtaken by this one, has none.
  event.waitUntil(olderCaches().then((keys) => {
    const last = versionOf(keys.filter((key) => key.startsWith('gcq-runtime-')).pop() || '');
    return Promise.all(keys.filter((key) => versionOf(key) !== last || key.startsWith('gcq-media-')).map((key) => caches.delete(key)));
  }));
  event.waitUntil(self.clients.claim());
});

// The browser lets the next version in only once this worker has nothing left to do, so what it was fetching for
// later is dropped the moment the gift is pressed (STEP_ASIDE).
const keeping = new AbortController();

/** The page is open and quiet: older versions can go, and this one's remaining files come in for a staff device. */
async function settle({ build, keep }) {
  if (build !== BUILD_ID || keeping.signal.aborted) return;
  const pages = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
  if (pages.length <= 1) await Promise.all((await olderCaches()).map((key) => caches.delete(key)));
  if (!keep) return;
  // Incognito windows get very little room: leave it to the portraits.
  const { quota = 0, usage = 0 } = await self.navigator?.storage?.estimate?.().catch(() => ({})) || {};
  if (quota - usage < 300 * 1024 * 1024) return;
  const code = (await buildFiles()).filter((file) => /\.(?:js|css)$/.test(file));
  await inTurns(code, 2, async (file) => {
    const url = absolute(file);
    if (keeping.signal.aborted) return false;
    return await caches.match(url) ? true : keepFile(RUNTIME_CACHE, url, undefined, keeping.signal);
  });
}

self.addEventListener('message', (event) => {
  if (event.data?.type === 'SKIP_WAITING') self.skipWaiting();
  if (event.data?.type === 'STEP_ASIDE') {
    keeping.abort();
    event.ports[0]?.postMessage('aside');
  }
  if (event.data?.type === 'SETTLED') event.waitUntil(settle(event.data).catch(() => {}));
});

/** This version's own copy first: the last version's may still lie beside it. */
async function matchOwn(request) {
  return (await caches.match(request, { cacheName: RUNTIME_CACHE }))
    || (await caches.match(request, { cacheName: STATIC_CACHE }))
    || caches.match(request);
}

async function networkFirst(event, request, fallbackUrl) {
  try {
    const response = await fetch(request);
    if (response.ok) event.waitUntil(putSafely(RUNTIME_CACHE, request, response.clone()));
    return response;
  } catch (error) {
    return (await matchOwn(request)) || (fallbackUrl ? await matchOwn(fallbackUrl) : undefined) || Promise.reject(error);
  }
}

// Pages hosts answer a missing hashed file (a chunk from an older deploy) with
// index.html and a 200. Never cache that page under a script or style URL.
function isHtmlResponse(response) {
  return String(response.headers.get('content-type') || '').includes('text/html');
}

async function cacheFirst(event, request) {
  const cached = await caches.match(request).catch(() => undefined);
  if (cached && !isHtmlResponse(cached)) return cached;
  const response = await fetch(request);
  if (response.ok && !isHtmlResponse(response)) {
    event.waitUntil(putSafely(RUNTIME_CACHE, request, response.clone()));
  }
  return response;
}

// A token URL never changes its contents. Fetch it with CORS (the bucket allows any
// origin) so the cached copy counts at its real size: Chrome charges every opaque
// <img> response several MB of quota, which filled Incognito storage in a few portraits.
async function cacheFirstMedia(event, request) {
  const cached = await caches.match(request, { cacheName: MEDIA_CACHE }).catch(() => undefined);
  if (cached) return cached;
  let response;
  try {
    response = await fetch(request.url, { mode: 'cors', credentials: 'omit' });
  } catch {
    return fetch(request);
  }
  if (response.ok) {
    event.waitUntil(putSafely(MEDIA_CACHE, request, response.clone()).then(trimMediaCache));
  }
  return response;
}

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;

  const url = new URL(request.url);
  if (url.origin !== self.location.origin) {
    // SDK metadata reads (getDownloadURL) and authenticated downloads must reach
    // Firebase unchanged. Re-fetching just their URL drops the login headers.
    if (!request.headers.has('Authorization') && !request.headers.has('X-Firebase-AppCheck')
      && isStorageMediaRequest(url)) event.respondWith(cacheFirstMedia(event, request));
    return;
  }

  // Which version the site serves: only the site can say.
  if (url.pathname.endsWith('/version.json')) return;

  if (url.pathname.endsWith('/config.json')) {
    event.respondWith(networkFirst(event, new Request(request, { cache: 'no-store' })));
    return;
  }

  if (request.mode === 'navigate') {
    const fallback = new URL('./index.html', self.registration.scope).toString();
    event.respondWith(networkFirst(event, request, fallback));
    return;
  }

  if (/\/assets\/.*-[A-Za-z0-9_-]{8,}\.(?:js|css|woff2?|ttf|svg|png|webp|avif)$/.test(url.pathname)) {
    event.respondWith(cacheFirst(event, request));
    return;
  }

  event.respondWith(networkFirst(event, request));
});
