// /features/raidCutscenes.js — Realm Raid films: which one the chosen class has not seen, and playing it.
// Films never start on their own. openRealmRaid (features/realmRaid.js: the Home pill, the projector
// remote, the Calendar) asks for the due film before the Raid Hall opens; the hall can replay it.
// Seen films are kept per raid and class in localStorage. Rules are in raidCutsceneCore.mjs; the
// player (ui/modals/raidCutscene.js) loads only to play.
import * as state from '../state.js';
import { getRaidView, raidOptions } from './realmRaid.js';
import { pickCutscene, parseSeen, seenKey, cutsceneContext, cutsceneScript } from './raidCutsceneCore.mjs';
import { nextRaid, addDays } from './realmRaidCore.mjs';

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
 * Builds the film for a class and plays it. Resolves with how it closed ('done' or 'skipped'), or
 * 'cancelled' when `ready()` says no once the player has loaded (the class changed). `onOpen`
 * runs only once the film is really on screen; `onLeave` puts the next screen behind it as it ends.
 */
async function playFilm(view, classId, pick, { students = null, ready = () => true, onOpen = () => {}, onLeave = null } = {}) {
    const { playRaidCutscene } = await import('../ui/modals/raidCutscene.js');
    if (!ready() || document.getElementById('raid-cutscene')) return 'cancelled';
    const ctx = cutsceneContext(view, classId, {
        names: students || rosterNames(classId, view),
        now: new Date(),
        next: nextRaid(addDays(view.raid.end, 1), raidOptions()),
        fresh: Boolean(pick.fresh)
    });
    ctx.shardRows = view.rows;
    const done = playRaidCutscene(cutsceneScript(pick.kind, ctx, pick), ctx, { onLeave });
    onOpen();
    return done;
}

/** The Raid Hall's "Watch the story" button: the opening (or the week's ending) again, over the hall. */
export async function replayCutscene(view, classId, { students = null } = {}) {
    if (!view?.raid || !classId) return false;
    const { status, raid } = view;
    let kind = 'opening';
    if (raid.phase === 'herald') kind = 'herald';
    else if (status.legendary) kind = 'legendary';
    else if (status.broken) kind = 'victory';
    else if (raid.phase !== 'active') kind = 'held';
    const pick = { kind, covers: ['victory'], fresh: kind === 'victory' || kind === 'legendary' };
    return (await playFilm(view, classId, pick, { students })) !== 'cancelled';
}

/** The film the class chosen in the header has not seen yet: { view, classId, pick }, or null. */
function dueFilm() {
    const view = getRaidView();
    const classId = state.get('globalSelectedClassId');
    if (state.get('currentUserRole') !== 'teacher' || !classId || !view || view.loading) return null;
    const pick = pickCutscene(view, classId, seenFor(view.raid.raidId, classId));
    return pick ? { view, classId, pick } : null;
}

/** True when the chosen class has a new film waiting (the Home badge wears a small sign for it). */
export function hasNewStory() {
    return Boolean(dueFilm());
}

/** Plays the chosen class's new film, if it has one. Resolves when it closes. Called by a press only. */
export async function playDueCutscene({ onLeave = null } = {}) {
    const due = dueFilm();
    if (!due) return false;
    const { view, classId, pick } = due;
    return playFilm(view, classId, pick, {
        ready: () => state.get('globalSelectedClassId') === classId,
        onOpen: () => markSeen(view.raid.raidId, classId, pick.covers),
        onLeave
    });
}
