import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import vm from 'node:vm';
import { leaveUpdateNote, takeUpdateNote } from '../utils/updateArrival.mjs';
import { readFileSync, readSource, ROOT } from './helpers/source.mjs';

// Real worker/update module source; deterministic window/clock, no network or private data.
describe('Deploy continuity', () => {
const source = readSource;
const flush = () => new Promise(resolve => setImmediate(resolve));

test('pages and settings come from the school site first, and from this version\'s copy when offline', async () => {
    const origin = 'https://school.test', scope = origin + '/demo/';
    const shelf = new Map(), asked = [], events = {};
    let online = true, skipped = 0;
    const activation = Promise.resolve();
    const keyOf = (x) => (typeof x === 'string' ? x : x.url);
    const cache = { put: async (req, res) => { shelf.set(keyOf(req), res); }, keys: async () => [] };
    vm.runInNewContext(source('service-worker.js').replace('__GCQ_PRECACHE_MANIFEST__', '[]'), {
        Request, Response, URL, AbortController, setTimeout, clearTimeout,
        caches: { open: async () => cache, keys: async () => [], match: async (req) => shelf.get(keyOf(req))?.clone() },
        fetch: async (req) => { asked.push(req); if (!online) throw new TypeError('offline'); return new Response('fresh'); },
        self: { registration: { scope }, location: { origin }, skipWaiting: () => { skipped++; return activation; }, addEventListener: (k, h) => { events[k] = h; } },
    });
    const get = async (url, { navigate = false, method = 'GET' } = {}) => {
        const request = new Request(url, { method }), tasks = [];
        if (navigate) Object.defineProperty(request, 'mode', { value: 'navigate' });
        let answer;
        events.fetch({ request, respondWith: (r) => { answer = r; }, waitUntil: (p) => tasks.push(p) });
        const text = answer && await (await answer).text();
        await Promise.all(tasks);
        return text;
    };
    shelf.set(scope + 'index.html', new Response('kept page'));
    shelf.set(scope + 'config.json', new Response('old settings'));

    assert.equal(await get(scope, { navigate: true }), 'fresh');
    assert.equal(await get(scope + 'config.json'), 'fresh');
    assert.equal(asked.at(-1).cache, 'no-store', 'settings never come from the browser\'s own store');
    online = false;
    assert.equal(await get(scope + 'config.json'), 'fresh', 'the last settings seen are kept');
    assert.equal(await get(scope + 'somewhere', { navigate: true }), 'kept page');

    const before = asked.length;
    for (const url of ['https://firestore.googleapis.com/v1/x', scope + 'version.json']) assert.equal(await get(url), undefined, url);
    assert.equal(await get(scope + 'save', { method: 'POST' }), undefined);
    assert.equal(asked.length, before, 'left to the browser');

    assert.equal(skipped, 0, 'a new version waits to be asked');
    let held;
    events.message({ data: { type: 'SKIP_WAITING' }, waitUntil: p => { held = p; } });
    assert.equal(held, activation, 'the waiting worker stays alive through activation');
    assert.equal(skipped, 1);
});

test('old and unknown windows retain their files across a third deploy, then caches are collected', async () => {
    const origin = 'https://school.test', scope = origin + '/demo/';
    const keys = new Map(), writes = [], clients = [];
    const keyOf = x => typeof x === 'string' ? x : x.url;
    const stores = {
        keys: async () => [...keys.keys()], delete: async n => keys.delete(n),
        open: async n => {
            if (!keys.has(n)) keys.set(n, new Map());
            const cache = keys.get(n);
            return { put: async (req, res) => cache.set(keyOf(req), res.clone()), match: async req => cache.get(keyOf(req))?.clone(),
                keys: async () => [...cache.keys()].map(url => new Request(url)), delete: async req => cache.delete(keyOf(req)) };
        },
        match: async (req, o) => {
            for (const [k, c] of keys) if ((!o?.cacheName || o.cacheName === k) && c.has(keyOf(req))) return c.get(keyOf(req)).clone();
        }
    };
    const chunk = scope + 'assets/pdf-12345678.js';
    async function add(id) {
        const cache = await stores.open('gcq-static-' + id);
        await stores.open('gcq-runtime-' + id);
        if (id === 'v1') await cache.put(chunk, new Response('export default 1', { headers: { 'Content-Type': 'text/javascript' } }));
    }
    function worker(id) {
        const events = {};
        vm.runInNewContext(source('service-worker.js').replaceAll('__GCQ_BUILD_ID__', id).replace('__GCQ_PRECACHE_MANIFEST__', '[]'), {
            Request, Response, URL, AbortController, setTimeout, clearTimeout, caches: stores,
            fetch: async () => new Response('<html>host fallback</html>', { headers: { 'Content-Type': 'text/html' } }),
            self: { registration: { scope }, location: { origin }, addEventListener: (k, h) => { events[k] = h; },
                clients: { claim: async () => {}, matchAll: async () => [...clients] } }
        });
        return async (kind, args = {}) => {
            let response; const tasks = [];
            events[kind]({ ...args, waitUntil: p => tasks.push(p), respondWith: r => { response = r; } });
            const out = await response; await Promise.all(tasks); return out;
        };
    }
    function page(id) { return { id, url: scope, postMessage: m => writes.push([id, m.type]) }; }
    const a = page('old'), b = page('new'), legacy = page('legacy');
    clients.push(a, b, legacy);
    await add('v1'); await add('v2'); let run = worker('v2');
    await run('activate');
    await run('message', { source: a, data: { type: 'SETTLED', build: 'v1' } });
    await run('message', { source: b, data: { type: 'PAGE_BUILD', build: 'v2' } });
    await add('v3'); run = worker('v3'); await run('activate');
    assert.equal(await (await run('fetch', { request: new Request(chunk) })).text(), 'export default 1');
    assert.equal((await run('fetch', { request: new Request(scope + 'assets/missing-12345678.js') })).status, 404);
    await run('message', { source: b, data: { type: 'PAGE_BUILD', build: 'v3' } });
    clients.splice(clients.indexOf(a), 1); await run('message', { source: b, data: { type: 'SETTLED', build: 'v3' } });
    assert.ok(keys.has('gcq-static-v1'), 'unresponsive legacy tab is still protected');
    assert.ok(writes.some(([id, type]) => id === 'legacy' && type === 'WHICH_BUILD'));
    clients.splice(clients.indexOf(legacy), 1);
    // Future waiting caches belong to a different worker and must survive cleanup.
    await add('v4'); await run('message', { source: b, data: { type: 'SETTLED', build: 'v3' } });
    assert.deepEqual([...keys.keys()].filter(k => /gcq-(static|runtime)-/.test(k)).sort(),
        ['gcq-runtime-v3', 'gcq-runtime-v4', 'gcq-static-v3', 'gcq-static-v4']);
});

function bus() {
    const events = new Map();
    return { addEventListener(k, h) { if (!events.has(k)) events.set(k, new Set()); events.get(k).add(h); },
        removeEventListener(k, h) { events.get(k)?.delete(h); }, fire(k, v) { [...events.get(k) || []].forEach(h => h(v)); } };
}
function world(family) {
    let now = 1000, clock = 0, visible = true, live = 'v1', user = 'one', loads = 0, gift, asks = 0;
    let pendingUpdate = null, scene = null;
    const timers = new Map();
    const env = bus(), sw = bus(); const queue = (fn, delay) => { timers.set(++clock, { fn, at: now + delay }); return clock; };
    const field = { value: '', defaultValue: '', getClientRects: () => [1], matches: () => true };
    const doc = Object.assign(bus(), { get visibilityState() { return visible ? 'visible' : 'hidden'; },
        querySelectorAll: sel => (sel.includes('textarea') ? [field] : []), querySelector: () => null,
        getElementById: id => {
            if (id === 'parent-screen' || id === 'app-screen') return { classList: { contains: () => family !== (id === 'parent-screen') } };
            return null;
        } });
    // Object.assign snapshots a getter: keep visibility live through all tab switches.
    Object.defineProperty(doc, 'visibilityState', { get: () => visible ? 'visible' : 'hidden' });
    Object.assign(env, { __GCQ_BUILD_ID__: 'v1', __GCQ_SAVES_IN_FLIGHT__: 0, setTimeout: queue,
        setInterval: () => 0, localStorage: { getItem: () => '' }, location: { search: '', hash: '', reload: () => ++loads } });
    const registration = Object.assign(bus(), { update: () => pendingUpdate || Promise.resolve(), waiting: null, active: { postMessage() {} } });
    Object.assign(sw, { controller: { postMessage() {} }, register: async () => registration });
    const sandbox = { document: doc, window: env, navigator: { serviceWorker: sw }, Date: class extends Date { static now() { return now; } },
        AbortController, URL, fetch: async () => { asks++; return { ok: !!live, json: async () => ({ build: live }) }; },
        showUpdateBadge: opts => { gift = opts; }, nudgeUpdateBadge() {}, leaveUpdateNote() {}, readyToRetry() {} };
    vm.runInNewContext(source('ui/appUpdate.js').replace(/^import .*?;\n/gm, '').replace(/^export /gm, '') +
        '\nthis.start = startAppUpdates; this.hooks = setUpdateHooks;', sandbox);
    sandbox.hooks({ scene: (...arg) => scene?.(...arg), session: () => user });
    return { env, sw, doc, field, registration, start: sandbox.start, setLive: v => { live = v; }, setFamily: v => { family = v; },
        setUser: v => { user = v; }, setScene: v => { scene = v; }, setPending: p => { pendingUpdate = p; },
        get loads() { return loads; }, get asks() { return asks; }, get gift() { return gift; },
        hide() { visible = false; doc.fire('visibilitychange'); }, show() { visible = true; doc.fire('visibilitychange'); },
        async time(ms) { const end = now + ms; for (;;) {
            const item = [...timers].filter(([,t]) => t.at <= end).sort((a,b) => a[1].at-b[1].at)[0];
            if (!item) break;
            timers.delete(item[0]); now = item[1].at; item[1].fn(); await flush();
        } now = end; await flush(); }
    };
}

test('a refresh joins an update already installing even if updatefound was missed', async () => {
    const w = world(false), worker = Object.assign(bus(), { state: 'installing' });
    // The browser started the update before this page attached listeners.
    w.registration.installing = worker;
    w.registration.active = null;
    await w.start();
    w.registration.installing = null;
    let invited = 0;
    worker.state = 'installed';
    worker.postMessage = ({ type }) => { assert.equal(type, 'SKIP_WAITING'); invited++; worker.state = 'activating'; };
    w.registration.waiting = worker;
    worker.fire('statechange');
    await flush();
    assert.equal(invited, 1, 'same build: hand off immediately, without a poll');
    assert.equal(w.loads, 0);
    assert.equal(w.gift, undefined);
});

test('family queue rechecks hidden audience, account, and drafts before requesting a reload', async () => {
    for (const change of ['teacher', 'account', 'draft', 'pending-save']) {
        const w = world(true); await w.start(); await w.time(46000);
        w.setLive('v2'); w.sw.fire('controllerchange'); await flush();
        if (change === 'teacher') { w.setFamily(false); w.env.__GCQ_SAVES_IN_FLIGHT__ = 1; }
        if (change === 'account') w.setUser('two');
        if (change === 'draft') w.field.value = 'unsent synthetic draft';
        if (change === 'pending-save') w.env.__GCQ_SAVES_IN_FLIGHT__ = 1;
        w.hide(); await flush(); await w.time(20000);
        assert.equal(w.loads, 0, change);
    }
    const w = world(true); await w.start(); await w.time(46000);
    w.setLive('v2'); w.sw.fire('controllerchange'); await flush();
    w.hide(); await flush(); assert.equal(w.loads, 1, 'quiet family hide still updates');
});

test('audience is checked again after worker takeover, not just before it', async () => {
    const w = world(true); await w.start();
    let done; w.setPending(new Promise(r => { done = r; }));
    w.setLive('v2'); w.sw.fire('controllerchange'); await flush();
    w.setFamily(false); w.setUser('teacher'); w.env.__GCQ_SAVES_IN_FLIGHT__ = 1;
    done(); await flush(); assert.equal(w.loads, 0);
});

test('manual update on timeout or a draft appearing during the valley is recoverable', async () => {
    const w = world(false); await w.start(); w.setLive('v2'); w.sw.fire('controllerchange'); await flush();
    const take = () => w.gift.onPress({}, w.gift.session());
    w.env.__GCQ_SAVES_IN_FLIGHT__ = 1;
    let attempt = take(); await w.time(22000);
    assert.equal(await attempt, false); assert.equal(w.loads, 0);
    w.env.__GCQ_SAVES_IN_FLIGHT__ = 0;
    let aborted = false; w.setScene((_, signal) => {
        signal.addEventListener('abort', () => { aborted = true; });
        w.field.value = 'typed'; w.doc.fire('input', { target: w.field });
    });
    assert.equal(await take(), false); assert.equal(w.loads, 0); assert.ok(aborted);
    w.setScene(null); w.field.value = ''; w.field.defaultValue = 'pre-existing';
    assert.equal(await take(), false, 'deleting all the text is also an edit');
    w.field.defaultValue = '';
    assert.equal(await take(), true); assert.equal(w.loads, 1);
    w.env.__GCQ_SAVES_IN_FLIGHT__ = 1; await w.time(7000);
    assert.equal(w.loads, 1, 'even the stuck-navigation retry must check again');
});

test('an autofilled teacher login and active submit cannot be lost to a manual refresh', async () => {
    const w = world(false); await w.start(); w.setLive('v2'); w.sw.fire('controllerchange'); await flush();
    let pass = 'mock-password', busy = false;
    w.doc.getElementById = (id) => id === 'auth-screen' ? { classList: { contains: () => false }, dataset: { authRole: 'teacher' } }
        : id === 'login-password' ? { value: pass } : null;
    w.doc.querySelector = () => busy ? {} : null;
    const take = () => w.gift.onPress({}, w.gift.session());
    assert.equal(await take(), false);
    pass = ''; busy = true;
    assert.equal(await take(), false); assert.equal(w.loads, 0);
});

test('the gift never forces a reload after a save timeout or failed manual update', async () => {
    const button = { classList: { add() {}, remove() {} }, setAttribute() {}, removeAttribute() {} };
    const env = bus(); let now = 0, reloads = 0, attempts = 0; const jobs = [];
    Object.assign(env, { __GCQ_SAVES_IN_FLIGHT__: 1,
        setTimeout: (f, delay) => jobs.push({ f, at: now + delay }),
        location: { reload() { reloads++; } }, matchMedia: () => ({ matches: true }) });
    const ctx = { window: env, document: { querySelectorAll: q => q.endsWith('.gcq-ur-gem') ? [] : [button] },
        Date: class extends Date { static now() { return now; } }, playUpdateSound() {} };
    vm.runInNewContext(source('ui/updateBadge.js').replace(/^import .*?;\n/gm, '').replace(/^export /gm, '') +
        '\nthis.arm = (f) => {updateBadge = {pressed:false, session:()=>1,onPress:f};}; this.click=pressUpdateBadge;', ctx);
    ctx.arm(() => { attempts++; throw new Error('test interruption'); });
    async function time(ms) { const end = now + ms; for (;;) { jobs.sort((a,b) => a.at-b.at); if (!jobs.length || jobs[0].at > end) break;
        const t = jobs.shift(); now = t.at; t.f(); await flush(); } now = end; }
    ctx.click(); await time(50000); assert.equal(attempts, 0); assert.equal(reloads, 0); assert.equal(button.disabled, false);
    env.__GCQ_SAVES_IN_FLIGHT__ = 0;
    ctx.click(); await time(50000); assert.equal(attempts, 1); assert.equal(reloads, 0); assert.equal(button.disabled, false);
});

test('a failed controllerchange check recovers with no waiting worker; related checks coalesce', async () => {
    const w = world(false); await w.start();
    w.setLive(''); w.sw.fire('controllerchange'); await flush(); assert.equal(w.gift, undefined);
    w.setLive('v2'); w.env.fire('online'); w.env.fire('focus'); await flush();
    assert.ok(w.gift); assert.equal(w.asks, 2); assert.equal(w.loads, 0);
});
});

describe('Service worker storage', () => {
function worker({ full = false } = {}) {
  const handlers = {}, saved = new Map(), sent = [], dropped = [];
  const source = readSource('service-worker.js')
    .replace('__GCQ_PRECACHE_MANIFEST__', '[]');
  const fetch = async (input, init) => {
    const request = new Request(input, init);
    sent.push(request);
    const allowed = request.headers.has('Authorization') || new URL(request.url).searchParams.has('token');
    return new Response(allowed ? 'picture' : 'denied', { status: allowed ? 200 : 403 });
  };
  vm.runInNewContext(source, {
    URL, Request, Response, AbortController, Set, Promise, fetch,
    self: { location: { origin: 'https://app.example' }, addEventListener: (name, fn) => { handlers[name] = fn; } },
    caches: {
      match: async request => saved.get(request.url)?.clone(),
      delete: async name => dropped.push(name),
      open: async () => ({
        put: async (request, response) => {
          if (full) throw new DOMException('Quota exceeded.', 'QuotaExceededError');
          saved.set(request.url, response);
        },
        keys: async () => []
      })
    }
  });
  return { sent, saved, dropped, async get(url, headers = {}) {
    const request = new Request(url, { headers }), tasks = [];
    let response;
    handlers.fetch({ request, respondWith: value => { response = value; }, waitUntil: task => tasks.push(task) });
    const intercepted = Boolean(response);
    response = await (response || fetch(request));
    await Promise.all(tasks);
    return { response, intercepted };
  } };
}
const object = 'https://firebasestorage.googleapis.com/v0/b/bucket/o/story_images%2Fclass%2Fteacher%2Fpage.jpg';

test('Firebase getDownloadURL metadata requests retain login and App Check and are never cached', async () => {
  const w = worker();
  const result = await w.get(object, { Authorization: 'Firebase synthetic', 'X-Firebase-AppCheck': 'synthetic' });
  assert.equal(result.intercepted, false);
  assert.equal(result.response.status, 200);
  assert.equal(w.sent[0].headers.get('Authorization'), 'Firebase synthetic');
  assert.equal(w.sent[0].headers.get('X-Firebase-AppCheck'), 'synthetic');
  assert.equal(w.saved.size, 0);
});

test('only token media URLs use the image cache; protected reads bypass it', async () => {
  const w = worker(), media = object + '?alt=media&token=synthetic';
  assert.equal((await w.get(media)).intercepted, true);
  assert.equal((await w.get(media)).response.status, 200);
  assert.equal(w.sent.length, 1, 'the second token image uses the cache');
  for (const headers of [{ Authorization: 'Firebase synthetic' }, { 'X-Firebase-AppCheck': 'synthetic' }]) {
    assert.equal((await w.get(media, headers)).intercepted, false);
  }
  for (const url of [object, object + '?alt=media', object + '?alt=media&token=']) {
    assert.equal((await w.get(url)).intercepted, false);
  }
});

test('a device with no room left still shows every picture, and gives up the kept ones', async () => {
  const w = worker({ full: true });
  const { response, intercepted } = await w.get(object + '?alt=media&token=synthetic');
  assert.equal(intercepted, true);
  assert.equal(await response.text(), 'picture');
  assert.deepEqual(w.dropped, ['gcq-pictures-1']);
});
});

describe('Update arrival', () => {
function storage(fails = false) {
    const map = new Map();
    const guard = (fn) => (...args) => { if (fails) throw new Error('blocked'); return fn(...args); };
    return { getItem: guard((k) => map.get(k) ?? null), setItem: guard((k, v) => map.set(k, String(v))), removeItem: guard((k) => map.delete(k)) };
}

test('the note crosses one reload, once', () => {
    globalThis.window = { sessionStorage: storage() };
    leaveUpdateNote({ tab: 'award-stars-tab', classId: null }, 1000);
    assert.deepEqual(takeUpdateNote(3000), { tab: 'award-stars-tab', classId: null, at: 1000 });
    assert.equal(takeUpdateNote(3000), null);
});

test('an old note, a broken one and blocked storage are an ordinary opening', () => {
    globalThis.window = { sessionStorage: storage() };
    leaveUpdateNote({ tab: 'x' }, 1000);
    assert.equal(takeUpdateNote(1000 + 61_000), null);
    globalThis.window.sessionStorage.setItem('gcq-update-arrival', '{');
    assert.equal(takeUpdateNote(), null);
    globalThis.window = { sessionStorage: storage(true) };
    leaveUpdateNote({ tab: 'x' });
    assert.equal(takeUpdateNote(), null);
});
});

// A device that kept an offline copy of a database that has since been replaced lets go of it, once.
describe('Firestore cache epoch', () => {
const root = path.resolve(ROOT);
const read = (p) => readFileSync(path.join(root, p), 'utf8');

test('each device drops its offline copy once when the database is replaced', async () => {
  const { resetFirestoreCacheIfEpochChanged, firestoreCacheDbName, FIRESTORE_EPOCH_STORAGE_KEY } = await import('../utils/firestoreCacheEpoch.mjs');
  const store = new Map();
  const storage = { getItem: (k) => (store.has(k) ? store.get(k) : null), setItem: (k, v) => store.set(k, String(v)) };
  const deleted = [];
  const idb = { deleteDatabase: (name) => deleted.push(name) };
  assert.equal(firestoreCacheDbName('the-great-class-quest'), 'firestore/[DEFAULT]/the-great-class-quest/main');
  assert.equal(resetFirestoreCacheIfEpochChanged({ projectId: 'p', epoch: 'nam5', storage, idb }), true);
  assert.equal(resetFirestoreCacheIfEpochChanged({ projectId: 'p', epoch: 'nam5', storage, idb }), false);
  assert.equal(resetFirestoreCacheIfEpochChanged({ projectId: 'p', epoch: 'europe-west1', storage, idb }), true);
  assert.deepEqual(deleted, ['firestore/[DEFAULT]/p/main', 'firestore/[DEFAULT]/p/main']);
  assert.equal(store.get(FIRESTORE_EPOCH_STORAGE_KEY), 'europe-west1');
  const broken = { getItem: () => { throw new Error('blocked'); } };
  assert.equal(resetFirestoreCacheIfEpochChanged({ projectId: 'p', epoch: 'x', storage: broken, idb }), false);
  // firebase.js resets before Firestore opens its cache.
  const firebaseJs = read('firebase.js');
  assert.ok(firebaseJs.indexOf('resetFirestoreCacheIfEpochChanged({') < firebaseJs.indexOf('const db = initializeFirestore('));
  assert.match(read('constants.js'), /export const FIRESTORE_DATA_EPOCH = '[a-z0-9-]+';/);
});
});
