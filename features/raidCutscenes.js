// /features/raidCutscenes.js — Realm Raid cutscene director.
// Watches the live raid (features/realmRaid.js) and the class chosen in the header. When the chosen
// class has a raid moment it has not seen on this device (the opening, a new turn, the shield
// cracking, its own shard, the victory...), it plays that one short film once the screen is quiet:
// no other window open, the loading screen gone, and nobody clicking for a moment. Seen moments are
// kept per raid and class in localStorage, so a class sees each one once on the laptop it is taught
// on. Rules are in raidCutsceneCore.mjs; the player (ui/modals/raidCutscene.js) loads only to play.
import * as state from '../state.js';
import { getRaidView, subscribeRaid, raidOptions, openRealmRaid } from './realmRaid.js';
import { pickCutscene, parseSeen, seenKey, cutsceneContext, cutsceneScript } from './raidCutsceneCore.mjs';
import { nextRaid, addDays } from './realmRaidCore.mjs';

/** Let the app settle after sign-in before the first film. */
const SETTLE_MS = 5000;
/** Wait this long after the last click or key, so a film never cuts into an award. */
const QUIET_MS = 3500;

let started = false;
let startedAt = 0;
let timer = null;
let playing = false;
let lastInput = 0;
let retryAt = 0; // after a failed load, wait before trying again

function readSeen(raidId, classId) {
    try { return parseSeen(localStorage.getItem(seenKey(raidId, classId))); } catch { return new Set(); }
}

function markSeen(raidId, classId, keys) {
    const seen = readSeen(raidId, classId);
    keys.forEach((k) => seen.add(k));
    try { localStorage.setItem(seenKey(raidId, classId), JSON.stringify([...seen])); } catch { /* private mode: this visit only */ }
    sessionSeen.set(`${raidId}|${classId}`, seen);
}

// Also remembered for the visit, in case storage is blocked.
const sessionSeen = new Map();
function seenFor(raidId, classId) {
    const stored = readSeen(raidId, classId);
    (sessionSeen.get(`${raidId}|${classId}`) || []).forEach((k) => stored.add(k));
    return stored;
}

function visible(el) {
    if (!el || el.classList.contains('hidden')) return false;
    const box = el.getBoundingClientRect();
    if (!box.width || !box.height) return false;
    const style = getComputedStyle(el);
    return style.display !== 'none' && style.visibility !== 'hidden' && Number(style.opacity) > 0.05;
}

/** Something else has the screen: the loading screen, a window, the Raid Hall, a ceremony. */
function screenBusy() {
    if (document.hidden) return true;
    const loading = document.getElementById('loading-screen');
    if (loading && visible(loading)) return true;
    if (document.querySelector('.rr-host, #raid-cutscene')) return true;
    const dialogs = document.querySelectorAll('[aria-modal="true"], [role="dialog"], [id$="-modal"]');
    for (const el of dialogs) if (visible(el)) return true;
    return false;
}

function rosterNames(classId, view) {
    const byHero = view.tally?.byHero || {};
    const students = (state.get('allStudents') || []).filter((s) => s.classId === classId)
        .sort((a, b) => String(a.name || '').localeCompare(String(b.name || '')));
    const first = (s) => String(s?.name || '').trim().split(/\s+/)[0] || 'Hero';
    const counts = {};
    students.forEach((s) => { counts[first(s)] = (counts[first(s)] || 0) + 1; });
    return students.map((s) => {
        const parts = String(s.name || '').trim().split(/\s+/);
        const name = counts[first(s)] > 1 && parts[1] ? `${first(s)} ${parts[1][0]}.` : first(s);
        return { id: s.id, name, avatar: s.avatar || '', heroClass: s.heroClass || '', stars: Number(byHero[s.id]?.stars) || 0 };
    });
}

/**
 * Builds the film for a class and plays it. Resolves with how it closed ('done', 'skipped', 'hall'),
 * or 'cancelled' when `ready()` says no once the player has loaded (the class changed, a window
 * opened). `onOpen` runs only once the film is really on screen.
 */
export async function playCutsceneFor(view, classId, pick, { onOpenHall = () => openRealmRaid(), ready = () => true, onOpen = () => {} } = {}) {
    const { playRaidCutscene } = await import('../ui/modals/raidCutscene.js');
    // Loading took a moment: check again, and build the film from what is true now.
    const live = ready();
    if (!live) return 'cancelled';
    if (live !== true) ({ view, pick } = live);
    const ctx = cutsceneContext(view, classId, {
        names: rosterNames(classId, view),
        now: new Date(),
        next: nextRaid(addDays(view.raid.end, 1), raidOptions()),
        fresh: Boolean(pick.fresh)
    });
    ctx.shardRows = view.rows;
    const script = cutsceneScript(pick.kind, ctx, pick);
    const done = playRaidCutscene(script, ctx, { onOpenHall });
    if (document.getElementById('raid-cutscene')) onOpen();
    return done;
}

/** The Raid Hall's "Watch the story" button: the opening (or the week's ending) again, on demand. */
export async function replayCutscene(view, classId, { selected = state.get('globalSelectedClassId') } = {}) {
    if (!view?.raid || !classId) return false;
    if (state.get('globalSelectedClassId') !== selected || document.getElementById('raid-cutscene')) return false;
    const { status, raid } = view;
    let kind = 'opening';
    if (raid.phase === 'herald') kind = 'herald';
    else if (status.legendary) kind = 'legendary';
    else if (status.broken && raid.phase !== 'active') kind = 'victory';
    else if (raid.phase !== 'active') kind = 'held';
    const pick = { kind, covers: ['victory'], fresh: kind === 'victory' || kind === 'legendary' };
    // Like the automatic films: if the class on the header changed (or another film opened) while
    // the replay module or player loaded, this story is no longer the one asked for. (The Raid Hall
    // is still fading out here, so not the full screenBusy check.)
    const ready = () => {
        if (state.get('globalSelectedClassId') !== selected || document.getElementById('raid-cutscene')) return null;
        const fresh = getRaidView();
        return { view: fresh?.raid?.raidId === raid.raidId ? fresh : view, pick };
    };
    const how = await playCutsceneFor(view, classId, pick, { ready });
    return how !== 'cancelled';
}

function evaluate() {
    timer = null;
    if (playing) return;
    if (state.get('currentUserRole') !== 'teacher') return;
    const view = getRaidView();
    const classId = state.get('globalSelectedClassId');
    if (!view || !classId || view.loading) return;
    const pick = pickCutscene(view, classId, seenFor(view.raid.raidId, classId));
    if (!pick) return;
    const now = Date.now();
    if (now - startedAt < SETTLE_MS) { schedule(SETTLE_MS - (now - startedAt) + 50); return; }
    if (now - lastInput < QUIET_MS) { schedule(QUIET_MS - (now - lastInput) + 50); return; }
    if (screenBusy()) { schedule(4000); return; }
    if (now < retryAt) { schedule(retryAt - now + 50); return; }
    playing = true;
    const raidId = view.raid.raidId;
    // Right before it plays: still the same class, same raid, and nothing else on screen.
    // Gives back the live view and the film due now, or null to cancel.
    let livePick = pick;
    const ready = () => {
        const fresh = getRaidView();
        if (state.get('globalSelectedClassId') !== classId || fresh?.raid?.raidId !== raidId || screenBusy()) return null;
        livePick = pickCutscene(fresh, classId, seenFor(raidId, classId));
        return livePick ? { view: fresh, pick: livePick } : null;
    };
    let opened = false;
    // Marked seen only once the film is on screen (a skipped film counts as seen; a failed load does not).
    playCutsceneFor(getRaidView() || view, classId, pick, { ready, onOpen: () => { opened = true; markSeen(raidId, classId, livePick.covers); } })
        .then((how) => { playing = false; schedule(how === 'cancelled' ? 1000 : 1500); })
        .catch((error) => {
            console.warn('Realm Raid cutscene failed:', error);
            playing = false;
            if (!opened) { retryAt = Date.now() + 60000; schedule(60050); } // try again later, not in a tight loop
        });
}

function schedule(ms = 800) {
    clearTimeout(timer);
    timer = setTimeout(evaluate, ms);
}

/** A moment worth a film just happened (the shield broke): look now rather than at the next tick. */
export function nudgeRaidCutscenes() {
    schedule(300);
}

/**
 * True when the chosen class will see this moment as a film (so the old one-device victory
 * window can stand aside).
 */
export function cutsceneWillCover(view, key) {
    const classId = state.get('globalSelectedClassId');
    if (!view?.raid || !classId || state.get('currentUserRole') !== 'teacher') return false;
    if (!view.rows.some((r) => r.classId === classId)) return false;
    return !seenFor(view.raid.raidId, classId).has(key);
}

/** Starts directing (once per page). Called by the raid watcher when a raid is near. */
export function startRaidCutscenes() {
    if (started || typeof document === 'undefined') return;
    started = true;
    startedAt = Date.now();
    const touch = () => { lastInput = Date.now(); };
    document.addEventListener('pointerdown', touch, { capture: true, passive: true });
    document.addEventListener('keydown', touch, { capture: true, passive: true });
    subscribeRaid(() => schedule());
    state.subscribe(['globalSelectedClassId', 'currentUserRole'], () => schedule(600));
    document.addEventListener('visibilitychange', () => { if (!document.hidden) schedule(1500); });
    schedule(SETTLE_MS);
}
