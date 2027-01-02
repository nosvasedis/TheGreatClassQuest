// ui/appUpdate.js
// How a new version reaches a page that is open. The rules, each one learnt from a real lesson:
//
//   * The page never reloads by itself under a teacher. A new version is a gift in the header (ui/updateBadge.js)
//     and waits until it is pressed. Families are never asked: theirs is put in while they look away.
//   * The gift shows only while the site really serves another version than the one on screen (`siteBuild`).
//     A page that a plain refresh has already brought up to date lets the waiting worker in without a word.
//   * Pressing it swaps the worker first and reloads once, with Lumi's valley over the screen from the press until
//     the new version's own loading film goes on in that same valley (templates/loading.js#openUpdateScene).
//   * The worker keeps the running version's files on the device (service-worker.js), so an open page goes on
//     working after a deploy has taken them off the site.
import { showUpdateBadge, nudgeUpdateBadge, readyToRetry } from './updateBadge.js';
import { leaveUpdateNote } from '../utils/updateArrival.mjs';

const buildId = () => window.__GCQ_BUILD_ID__;
const UPDATE_POLL_MS = 60 * 1000;
const TAKEOVER_MAX_MS = 8000;
const OLD_WORKER_MAX_MS = 2500;
const INVITE_AGAIN_MS = 1000;
const RELOAD_STUCK_MS = 6000;
const SAVES_MAX_MS = 15 * 1000;
const KEEP_AFTER_MS = 25 * 1000;

let registration = null;
let pressed = false;
let reloading = false;
/** What the app itself adds once it runs (app.js): the scene over the screen, and where the teacher is. */
let hooks = { scene: null, place: null };

export function setUpdateHooks(next) { hooks = { ...hooks, ...next }; }

const wait = (ms) => new Promise((resolve) => { window.setTimeout(resolve, ms); });
const within = (promise, ms) => Promise.race([Promise.resolve(promise).catch(() => {}), wait(ms)]);

function reloadOnce(safe = () => true, deferred = () => {}) {
    if (reloading || !safe()) return false;
    reloading = true;
    const reload = () => window.location.reload();
    reload();
    // Asked for in the very moment two workers change places, a reload can hang in Chrome. A second one goes through.
    window.setTimeout(() => {
        if (safe()) reload();
        else { reloading = false; deferred(); }
    }, RELOAD_STUCK_MS);
    return true;
}

// Star and attendance saves still running (features/awardPending.mjs keeps the count).
export function savesInFlight() {
    return Number(window.__GCQ_SAVES_IN_FLIGHT__) || 0;
}

async function savesDone(maxMs) {
    const until = Date.now() + maxMs;
    while (savesInFlight() > 0 && Date.now() < until) await wait(120);
    return savesInFlight() <= 0;
}

/** The version the site serves right now, or '' when it cannot be asked. */
async function siteBuild() {
    try {
        const response = await fetch(`./version.json?t=${Date.now()}`, { cache: 'no-store' });
        if (!response.ok) return '';
        return String((await response.json())?.build || '');
    } catch {
        return ''; // offline, or a site from before version.json
    }
}

// --- Taking the new version ---

/**
 * Tells the running worker to drop what it was fetching, and waits until it has answered. It is usually asleep, and any
 * request of the page wakes it. Chrome loses a SKIP_WAITING that comes while it is still waking up: the new version
 * then stood at the door until the old one had been idle for half a minute, with the valley on screen.
 */
function oldWorkerAside() {
    const old = registration.active;
    if (!old) return Promise.resolve();
    const { port1, port2 } = new MessageChannel();
    const answered = new Promise((resolve) => { port1.onmessage = resolve; });
    old.postMessage({ type: 'STEP_ASIDE' }, [port2]);
    return within(answered, OLD_WORKER_MAX_MS); // a worker from before the answer existed is awake by then
}

/** The one way a waiting worker is asked in: again each second until it moves, for a picture may wake the old one anew. */
async function inviteIn(next) {
    const until = Date.now() + TAKEOVER_MAX_MS;
    while (next.state === 'installed' && Date.now() < until) {
        await oldWorkerAside();
        next.postMessage({ type: 'SKIP_WAITING' });
        await wait(INVITE_AGAIN_MS);
    }
}

/** Lets the waiting worker in and resolves once it is in charge. */
async function letNewWorkerIn() {
    if (!registration || !('serviceWorker' in navigator)) return;
    if (!registration.waiting && !registration.installing) await within(registration.update(), 2500);
    const coming = registration.installing;
    if (coming && !registration.waiting) {
        await within(new Promise((resolve) => {
            coming.addEventListener('statechange', () => { if (coming.state !== 'installing') resolve(); });
        }), TAKEOVER_MAX_MS);
    }
    const next = registration.waiting;
    if (!next) return;
    const inCharge = new Promise((resolve) => { navigator.serviceWorker.addEventListener('controllerchange', resolve, { once: true }); });
    void inviteIn(next);
    await within(inCharge, TAKEOVER_MAX_MS);
}

/** The gift was pressed. `from`: its middle on the screen, where the valley opens. */
function updateSession() {
    return JSON.stringify([isFamilyAudience(), hooks.session?.() ?? null,
        ['parent-screen', 'app-screen', 'secretary-screen', 'setup-screen', 'auth-screen'].find(isShown) || '',
        document.getElementById('auth-screen')?.dataset.authRole || '']);
}

// A half-written message/edited form stays on screen. Only watch fields actually
// edited by the visitor; controls filled by the app are not drafts.
const edited = new WeakSet();
const editableFields = 'textarea,input:not([type]),input[type="text"],input[type="password"],input[type="email"],input[type="number"],input[type="date"],input[type="time"],input[type="tel"],input[type="url"],input[type="datetime-local"],select,[contenteditable="true"]';
document.addEventListener('input', ({ target }) => {
    if (target?.matches?.(editableFields)) edited.add(target);
}, true);
function hasOpenDraft() {
    // The browser may have autofilled or pasted on the staff gate before our handler loaded.
    if (isShown('auth-screen') && (document.getElementById('login-password')?.value ||
        document.querySelector('#auth-screen button[type="submit"][disabled], #auth-screen [aria-busy="true"]'))) return true;
    return Array.from(document.querySelectorAll(editableFields)).some((el) => {
        if (!edited.has(el) || !el.getClientRects().length || el.closest?.('[role="search"]')) return false;
        if (el.isContentEditable) return Boolean(el.textContent.trim());
        if (el.tagName === 'SELECT') return Array.from(el.options).some((o) => o.selected !== o.defaultSelected);
        return el.value !== el.defaultValue;
    });
}

async function takeUpdate(from, session) {
    if (pressed || !session || session !== updateSession() || isFamilyAudience()) return false;
    pressed = true;
    const scene = new AbortController();
    const sameVisit = () => session === updateSession() && !isFamilyAudience();
    const safe = () => sameVisit() && !savesInFlight() && !hasOpenDraft();
    const deferred = () => { pressed = false; scene.abort(); };
    let requested = false;
    try {
        if (!await savesDone(SAVES_MAX_MS) || !safe()) return false;
        const place = hooks.place?.() || {};
        await letNewWorkerIn();
        if (!safe()) return false;
        await within(hooks.scene?.(from, scene.signal), 4000);
        if (!safe()) return false;
        leaveUpdateNote({ ...place, scene: Boolean(hooks.scene) });
        requested = reloadOnce(safe, () => { deferred(); readyToRetry(); });
        return requested;
    } finally { if (!requested) deferred(); }
}

// --- Families never see an update button ---
// Parents are not asked to update: a new version is simply there the next time the portal
// opens or reloads. If one arrives while the portal is open, it is applied the moment the
// family leaves the page (switches app, locks the phone), or right away while the page is
// still opening and nothing has been typed.
const BOOTED_AT = Date.now();
const ARRIVED_AS_FAMILY = /[?&](login|role)=parent\b|#parent\b/i.test(`${window.location.search}${window.location.hash}`);
const OPENING_WINDOW_MS = 45 * 1000;

function isShown(id) {
    const el = document.getElementById(id);
    return Boolean(el && !el.classList.contains('hidden'));
}

function isFamilyAudience() {
    if (isShown('parent-screen')) return true;
    if (isShown('app-screen') || isShown('secretary-screen') || isShown('setup-screen')) return false;
    const gate = document.getElementById('auth-screen');
    if (gate && !gate.classList.contains('hidden') && gate.dataset.authRole) return gate.dataset.authRole === 'parent';
    // Still loading: go by how this visit started, then by who used this device last.
    if (ARRIVED_AS_FAMILY) return true;
    try { return window.localStorage.getItem('gcq.lastAuthRole') === 'parent'; } catch { return false; }
}

function familyIsMidTask() {
    if (savesInFlight() > 0) return true;
    // A password typed, a message being written, or a sign-in on its way. (A username the QR
    // card filled in does not count: it is carried over the reload below.)
    if (document.getElementById('login-password')?.value) return true;
    if (Array.from(document.querySelectorAll('#parent-screen textarea, #parent-screen input[type="text"]')).some((el) => el.value.trim())) return true;
    return Boolean(document.querySelector('#auth-screen button[type="submit"][disabled], #auth-screen [aria-busy="true"]'));
}

// The sign-in gate cleans ?login=parent&u= out of the address bar; put it back before an
// update reload so the family lands on the same door with the username still filled in.
function keepFamilyDoorOverReload() {
    const gate = document.getElementById('auth-screen');
    if (!gate || gate.classList.contains('hidden') || gate.dataset.authRole !== 'parent') return;
    try {
        const url = new URL(window.location.href);
        url.searchParams.set('login', 'parent');
        const username = String(document.getElementById('login-username')?.value || '').trim();
        if (username) url.searchParams.set('u', username);
        window.history.replaceState(window.history.state, '', `${url.pathname}${url.search}${url.hash}`);
    } catch { /* the gate opens on the remembered door instead */ }
}

let cancelFamilyQueue;
function applyUpdateForFamily() {
    if (!isFamilyAudience()) return;
    const session = updateSession();
    const sameVisit = () => isFamilyAudience() && updateSession() === session;
    const safe = () => sameVisit() && !familyIsMidTask() && !hasOpenDraft() &&
        (document.visibilityState === 'hidden' || Date.now() - BOOTED_AT < OPENING_WINDOW_MS);
    const apply = async () => {
        if (pressed || !safe()) return;
        pressed = true;
        let requested = false;
        try {
            await letNewWorkerIn();
            if (!safe()) return;
            keepFamilyDoorOverReload();
            requested = reloadOnce(safe, () => { pressed = false; });
        } catch { /* the next check retries */ }
        finally { if (!requested) pressed = false; }
    };
    cancelFamilyQueue?.();
    if (safe()) { void apply(); return; }
    const onHidden = () => {
        if (document.visibilityState !== 'hidden') return;
        cancelFamilyQueue();
        if (sameVisit()) void apply();
    };
    cancelFamilyQueue = () => { document.removeEventListener('visibilitychange', onHidden); cancelFamilyQueue = null; };
    document.addEventListener('visibilitychange', onHidden);
}

// --- Offering it ---

let asking = false;
/**
 * A new worker has arrived, taken over, or been waiting since before this page opened. Whether that is news for
 * this page is decided by what the site serves, never by the worker alone.
 */
async function offerUpdate() {
    if (pressed || asking) return;
    asking = true;
    try {
        const live = await siteBuild();
        if (!live || pressed) return; // the next look asks again
        if (live === buildId()) {
            // This page is the newest already: its worker steps in behind the scenes.
            cancelFamilyQueue?.();
            if (registration?.waiting) void inviteIn(registration.waiting);
            return;
        }
        if (isFamilyAudience()) applyUpdateForFamily();
        else showUpdateBadge({ title: 'A new version is ready', onPress: takeUpdate, session: updateSession });
    } finally {
        asking = false;
    }
}

// --- A page older than the site ---
// A deploy takes the old version's files off the site. The worker keeps them on the device, but a page can still
// ask for one it never got (a deploy in the first seconds, full storage): the host answers with index.html and the
// import fails.
const CHUNK_ERROR_PATTERN = /Failed to fetch dynamically imported module|Importing a module script failed|error loading dynamically imported module|Unable to preload CSS/i;
const STALE_RELOAD_KEY = 'gcq-stale-build-reload';
const BOOT_RETRY_MS = [0, 3000, 8000];

export function isChunkLoadError(error) {
    return CHUNK_ERROR_PATTERN.test(String(error?.message || error || ''));
}

/** Nothing of the app is on screen yet: only the loading film, which cannot go on without its files. */
const filmIsRunning = () => isShown('loading-screen') && document.getElementById('loading-screen').dataset.exiting !== 'true';
/** Not even the film: app.js itself never came. */
const isBlank = () => !document.getElementById('loading-screen');

let bootRetry = false;
function retryOpening() {
    if (bootRetry) return;
    let tries;
    try {
        const [build, count] = String(sessionStorage.getItem(STALE_RELOAD_KEY) || '').split('|');
        tries = build === buildId() ? Number(count) || 0 : 0;
        if (tries >= BOOT_RETRY_MS.length) return;
        sessionStorage.setItem(STALE_RELOAD_KEY, `${buildId()}|${tries + 1}`);
    } catch { return; /* storage blocked: without a count this could go round for ever */ }
    bootRetry = true;
    window.setTimeout(() => { if (isBlank() || filmIsRunning()) reloadOnce(() => (isBlank() || filmIsRunning()) && !savesInFlight() && !hasOpenDraft()); }, BOOT_RETRY_MS[tries]);
}

let recovering = false;
export async function recoverFromStaleBuild() {
    if (recovering || pressed) return;
    if (isBlank()) { retryOpening(); return; }
    recovering = true;
    try {
        const live = await siteBuild();
        // The same version is still there: the network stumbled, and the feature's own message says so.
        // Or the gift was pressed meanwhile: its own reload is on the way, and the valley on screen is no stuck film.
        if (!live || live === buildId() || pressed) return;
        if (filmIsRunning()) { retryOpening(); return; }
        if (isFamilyAudience()) { applyUpdateForFamily(); return; }
        showUpdateBadge({ title: 'A new version is ready', onPress: takeUpdate, session: updateSession });
        nudgeUpdateBadge();
    } finally {
        recovering = false;
    }
}

// --- Watching for it ---

function watchForServiceWorkerUpdates() {
    let lastPoll = -Infinity;
    const checkForUpdate = () => {
        if (document.visibilityState === 'hidden' || Date.now() - lastPoll < 5000) return;
        lastPoll = Date.now();
        // Browsers do not push SW updates; we must poll. Failures are expected offline.
        registration.update().catch(() => {});
        // One that came in while the site could not be asked.
        void offerUpdate();
    };

    // Recheck when the teacher returns to the tab after a deploy.
    document.addEventListener('visibilitychange', () => {
        if (document.visibilityState === 'visible') checkForUpdate();
    });
    window.addEventListener('focus', checkForUpdate);
    window.addEventListener('online', checkForUpdate);

    // Keep open sessions current without waiting for a full reload.
    window.setInterval(checkForUpdate, UPDATE_POLL_MS);

    // First live check shortly after boot (idle registration is delayed).
    window.setTimeout(checkForUpdate, 15 * 1000);
}

/** Once the app is open and quiet: keep all of this version's files here, and clear away older versions'. */
function keepThisVersion() {
    if (pressed) return; // work for the old worker now would hold up the new one
    const saving = Boolean(navigator.connection?.saveData) || /2g|3g/.test(navigator.connection?.effectiveType || '');
    const staff = isShown('app-screen') || isShown('secretary-screen');
    if (!staff && !isShown('parent-screen')) { window.setTimeout(keepThisVersion, KEEP_AFTER_MS); return; }
    // Only for the worker of this very version: another one would keep the wrong files.
    registration.active?.postMessage({ type: 'SETTLED', build: buildId(), keep: staff && !saving });
}

export async function startAppUpdates() {
    if (!('serviceWorker' in navigator)) return;
    registration = await navigator.serviceWorker.register('./service-worker.js', { scope: './' });
    const reportBuild = (worker) => worker?.postMessage({ type: 'PAGE_BUILD', build: buildId() });
    navigator.serviceWorker.addEventListener('message', (event) => {
        if (event.data?.type === 'WHICH_BUILD') reportBuild(event.source);
    });
    reportBuild(navigator.serviceWorker.controller);
    // Navigation itself can start an update. register() may resolve after updatefound
    // but before installed: subscribe first, then inspect the worker already in flight.
    const watched = new WeakSet();
    const watchInstalling = () => {
        const worker = registration.installing;
        if (!worker || watched.has(worker)) return;
        watched.add(worker);
        worker.addEventListener('statechange', () => {
            if (worker.state === 'installed' && navigator.serviceWorker.controller) void offerUpdate();
        });
    };
    registration.addEventListener('updatefound', watchInstalling);
    watchInstalling();
    if (registration.waiting) void offerUpdate();
    // Another tab took the update, or this is the first worker this browser has had. Neither may reload this page.
    navigator.serviceWorker.addEventListener('controllerchange', () => {
        reportBuild(navigator.serviceWorker.controller);
        if (pressed) return;
        void offerUpdate();
        window.setTimeout(keepThisVersion, KEEP_AFTER_MS);
    });

    watchForServiceWorkerUpdates();
    window.setTimeout(keepThisVersion, KEEP_AFTER_MS);
}
