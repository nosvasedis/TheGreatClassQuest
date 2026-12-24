// ui/modals/realmRaid.js — the Raid Hall (Realm Raid). Opens over any screen, the projector included,
// and only when someone presses for it (features/realmRaid.js#openRealmRaid). Nothing in it starts on
// its own: the heroes strike when the teacher presses "Strike the shield!", the film plays from its
// button. While it is open it follows the live raid: new stars fly into their class's pane of glass.
// Markup is in realmRaidView.mjs; rules in features/realmRaidCore.mjs; the strikes in realmRaidStrikes.js.
import '../../styles/realm_raid_world.css';
import '../../styles/realm_raid.css';
import * as state from '../../state.js';
import { playSound } from '../../audio.js';
import { detectLowPowerTier } from '../../utils/devicePerformance.mjs';
import { getRaidView, subscribeRaid, revealRaidHero, currentRaid, buildRaidView, ensureRaidLogs, raidViewById, raidOptions } from '../../features/realmRaid.js';
import { owedRaidRewards, raidsOfYear, raidOn, raidOutcome } from '../../features/realmRaidCore.mjs';
import { hallHtml, hallWorldHtml, hudHtml, dockHtml, howItWorksHtml, menuSheetHtml, raidClasses, worldKey } from './realmRaidView.mjs';
import { paneScale, crackStage } from '../../features/realmRaidArt.mjs';
import { classArt, strikeArts } from '../../features/realmRaidBattle.mjs';
import { startRaidMusic, stopRaidMusic, setRaidMusicMode, raidMusicOn, setRaidMusicOn, playRaidSfx } from '../../features/realmRaidAudio.js';
import { heroBattle } from '../../features/realmRaidHeroes.mjs';
import { faceHtml } from './classTools.js';
import { fadeIn, fadeOut, picturesReady } from './raidMotion.js';
import { borrowPictures } from './raidBake.js';

const HALL_ID = 'realm-raid-hall';
const BATTLE_SEEN = 'gcq.raidBattle.v1';

let hall = null;

function reducedMotion() {
    try { return window.matchMedia('(prefers-reduced-motion: reduce)').matches; } catch { return false; }
}

const warn = (what) => (error) => console.warn(`Realm Raid ${what} failed:`, error);
const toast = (...args) => import('../effects.js').then(({ showToast }) => showToast(...args));

// ─── What the hall shows ─────────────────────────────────────────────────────

function readBattleSeen(view, classId, day) {
    try { return JSON.parse(localStorage.getItem(`${BATTLE_SEEN}.${view.raid.raidId}.${classId}.${day}`) || '{}') || {}; } catch { return {}; }
}

function saveBattleSeen(view, classId, day, turn) {
    const seen = readBattleSeen(view, classId, day);
    seen[turn.studentId] = Math.max(Number(seen[turn.studentId]) || 0, turn.stars);
    try { localStorage.setItem(`${BATTLE_SEEN}.${view.raid.raidId}.${classId}.${day}`, JSON.stringify(seen)); } catch { /* private mode */ }
}

/** Short names that stay unique inside one class: "Maria", or "Maria P." when two share it. */
export function shortNames(students = []) {
    const first = (s) => String(s?.name || '').trim().split(/\s+/)[0] || 'Hero';
    const counts = {};
    students.forEach((s) => { counts[first(s)] = (counts[first(s)] || 0) + 1; });
    return students.map((s) => {
        const parts = String(s?.name || '').trim().split(/\s+/);
        const name = counts[first(s)] > 1 && parts[1] ? `${first(s)} ${parts[1][0]}.` : first(s);
        return { id: s.id, name, fullName: s.name || name, avatar: s.avatar || '', heroClass: s.heroClass || '' };
    });
}

/** Every hero of a class, with the stars they sent at the shield this raid. */
function rosterFor(view, classId) {
    if (hall.roster) return hall.roster(view, classId);
    const byHero = view.tally?.byHero || {};
    const students = (state.get('allStudents') || []).filter((s) => s.classId === classId)
        .sort((a, b) => String(a.name || '').localeCompare(String(b.name || '')));
    return shortNames(students).map((h) => ({ ...h, stars: Number(byHero[h.id]?.stars) || 0 }));
}

/** The heroes who struck today (else on the class's latest raid day), and who is still to be watched. */
function battleFor(view, classId, roster) {
    if (view.raid.phase !== 'active' || !classId) return null;
    const heroes = Object.fromEntries(roster.map((h) => [h.id, h]));
    const today = hall.now ? hall.now() : new Date();
    const all = heroBattle(view, classId, { today, heroes, all: true });
    if (!all) return null;
    const fresh = heroBattle(view, classId, { today, heroes, all: false, seen: readBattleSeen(view, classId, all.day) });
    return { all, fresh, when: all.when };
}

/** The class the hall features: the header's class, else the teacher's first class in the raid. */
function pickFocus(view) {
    const selected = state.get('globalSelectedClassId');
    if (selected && view.rows.some((r) => r.classId === selected)) return selected;
    return view.rows.find((r) => r.own && r.share > 0)?.classId || view.rows.find((r) => r.share > 0)?.classId || '';
}

function heroCardFor(view, classId) {
    const hero = view.rows.find((r) => r.classId === classId)?.receipt?.hero;
    if (!hero) return null;
    if (hero.none) return { none: true };
    const student = (state.get('allStudents') || []).find((s) => s.id === hero.studentId);
    return { ...hero, name: student?.name || 'Our hero', faceHtml: faceHtml({ id: hero.studentId, name: student?.name, avatar: student?.avatar }, 'ct-face rr-champ__face') };
}

function canRevealFor(view, classId) {
    const row = view.rows.find((r) => r.classId === classId);
    if (!row?.own || state.get('currentUserRole') !== 'teacher') return false;
    return owedRaidRewards({ status: view.status, classRow: row, receipt: row.receipt, raid: view.raid, today: new Date() }).heroReady;
}

/** The year's three raids for the side sheet: won, held, now, or still to come. */
function yearFor(view) {
    if (hall.year) return hall.year(view);
    const classes = state.get('allSchoolClasses') || [];
    const now = new Date();
    return raidsOfYear(view.raid.start, raidOptions()).map((window) => {
        const raid = raidOn(window, now);
        let word = 'soon';
        if (window.raidId === view.raid.raidId && raid.phase !== 'herald') word = raid.phase === 'active' ? 'live' : raidOutcome({ status: view.status });
        else if (raid.phase === 'active') word = 'live';
        else if (raid.phase !== 'herald') word = raidOutcome({ receipts: classes.map((c) => c.realmRaids?.[window.raidId]) });
        return { raidId: window.raidId, season: window.season, start: window.start, state: word };
    });
}

// ─── Drawing ─────────────────────────────────────────────────────────────────

/** Writes a part of the hall only when it really changed, so pictures and focus stay put. */
function setPart(selector, html) {
    if (hall.parts[selector] === html) return;
    hall.parts[selector] = html;
    const el = hall.root.querySelector(selector);
    // A press rebuilds the part it is in: keep the keyboard on the same button.
    const held = el.contains(document.activeElement) ? document.activeElement : null;
    const attr = held && [...held.attributes].find((a) => a.name.startsWith('data-rr-'));
    el.innerHTML = html;
    if (attr) el.querySelector(attr.value ? `[${attr.name}="${CSS.escape(attr.value)}"]` : `[${attr.name}]`)?.focus({ preventScroll: true });
}

function render(view) {
    if (!hall || !view) return;
    // Heroes are striking: the hall catches up when they have finished.
    if (hall.battle) return;
    const { root } = hall;
    if (!view.rows.some((r) => r.classId === hall.focusId)) hall.focusId = pickFocus(view);
    const { focusId } = hall;
    const roster = focusId ? rosterFor(view, focusId) : [];
    const heroCard = hall.heroCard || heroCardFor(view, focusId);
    const battle = battleFor(view, focusId, roster);
    const options = {
        focusId, lite: hall.lite, roster, heroCard,
        canReveal: !heroCard && !hall.revealing && canRevealFor(view, focusId),
        battle: battle && { fresh: battle.fresh.turns.length, total: battle.all.turns.length, when: battle.when },
        now: hall.now ? hall.now() : new Date(), musicOn: raidMusicOn()
    };
    const key = worldKey(view);
    if (!root.querySelector('.rr-hall')) {
        root.innerHTML = hallHtml(view, options);
        hall.parts = { '.rr-hud': hudHtml(view, options), '.rr-dockbox': dockHtml(view, options) };
    } else {
        const breaks = hall.last && !hall.last.status.broken && view.status.broken;
        if (key !== hall.worldKey && !breaks) drawWorld(view);
        else updateGlass(view, focusId);
        if (breaks) breakShield(view);
        root.querySelector('.rr-hall').classList.toggle('is-broken', view.status.broken);
        setPart('.rr-hud', hudHtml(view, options));
        setPart('.rr-dockbox', dockHtml(view, options));
        if (hall.last) showNewStars(hall.last, view);
    }
    hall.worldKey = key;
    syncMusic(view);
    hall.last = view;
}

/** Paints the whole place again, as this view has it. The old picture stays on top and melts away. */
function drawWorld(view) {
    hall.worldDue = false;
    const box = hall.root.querySelector('.rr-worldbox');
    const old = document.createElement('div');
    old.className = 'rr-oldworld';
    old.setAttribute('aria-hidden', 'true');
    old.append(...box.childNodes);
    box.innerHTML = hallWorldHtml(view, { focusId: hall.focusId, lite: hall.lite });
    box.after(old);
    fadeOut(old, 800);
}

/** Lets the light in each pane move to where it is now, instead of drawing the picture again. */
function updateGlass(view, focusId) {
    const { root } = hall;
    const byId = new Map(view.rows.map((r) => [r.classId, r]));
    root.querySelectorAll('.rr-worldbox [data-shard]').forEach((pane) => {
        const row = byId.get(pane.dataset.shard);
        pane.classList.toggle('is-focus', pane.dataset.shard === focusId);
        pane.classList.toggle('is-full', Boolean(row?.valor));
        pane.querySelectorAll('.eld-pane__lit').forEach((lit) => lit.style.setProperty('--k', paneScale(Math.min(1, row?.pct || 0)).toFixed(4)));
    });
    const { hp, dealt, broken } = view.status;
    root.querySelector('.rr-worldbox .eld-shield')?.setAttribute('data-cracks', String(crackStage(hp ? dealt / hp : 0, broken)));
}

/** The shield breaks while the hall is open: the glass flies apart, then Eldhorn bows. */
function breakShield(view) {
    hall.worldDue = true;
    hall.root.querySelector('.rr-worldbox .eld-shield')?.classList.add('is-broken');
    playRaidSfx('shatter');
    strikesModule().then((mod) => mod.shatterFx(hall?.root, view, { lite: hall?.lite, still: reducedMotion() })).catch(warn('light'));
    const { root } = hall;
    setTimeout(() => {
        if (hall?.root === root && hall.worldDue) drawWorld(hall.view());
    }, 1900);
}

const strikesModule = () => import('./realmRaidStrikes.js');

/** Stars that arrived since the last look fly into their class's glass. */
function showNewStars(before, after) {
    const was = new Map(before.rows.map((r) => [r.classId, r.stars]));
    const gains = after.rows.map((row) => ({ row, gain: row.stars - (was.get(row.classId) || 0) })).filter((g) => g.gain > 0).slice(0, 8).map(({ row, gain }) => {
        const old = before.tally?.byClassReason?.[row.classId] || {};
        const now = after.tally?.byClassReason?.[row.classId] || {};
        const gained = Object.fromEntries(Object.entries(now).map(([r, n]) => [r, n - (Number(old[r]) || 0)]));
        return { classId: row.classId, gain, art: strikeArts(gained)[0]?.art || classArt(row) };
    });
    if (!gains.length) return;
    strikesModule().then((mod) => mod.liveStars(hall?.root, gains, { lite: hall?.lite, still: reducedMotion() })).catch(warn('light'));
}

/** Calm before and after, the battle theme during the week, a bright one once the shield is broken. */
function syncMusic({ raid, status }) {
    const mode = status.broken ? 'triumph' : raid.phase === 'active' ? 'battle' : 'calm';
    if (hall.musicSeason === raid.season.id) { setRaidMusicMode(mode); return; }
    hall.musicSeason = raid.season.id;
    startRaidMusic(raid.season.id, mode, { lite: hall.lite });
}

/** The picture has depth: with a mouse, each layer of the place moves a little by itself. */
function followPointer() {
    if (hall.lite || reducedMotion() || !window.matchMedia?.('(hover: hover) and (pointer: fine)').matches) return;
    const { root } = hall;
    let frame = 0;
    root.addEventListener('pointermove', (event) => {
        if (frame) return;
        frame = requestAnimationFrame(() => {
            frame = 0;
            const picture = root.querySelector('.rr-picture');
            picture?.style.setProperty('--px', ((event.clientX / window.innerWidth) * 2 - 1).toFixed(3));
            picture?.style.setProperty('--py', ((event.clientY / window.innerHeight) * 2 - 1).toFixed(3));
        });
    });
}

// ─── What a press does ───────────────────────────────────────────────────────

/** Every hero steps up and strikes, one after the other. Only ever from the button. */
async function strike(mode) {
    if (!hall?.view() || hall.battle || hall.starting) return;
    const mine = hall;
    const { focusId } = hall;
    hall.starting = true;
    try {
        const { playStrikes } = await strikesModule();
        if (hall !== mine || hall.focusId !== focusId) return;
        // Read the raid only now: the shield may have broken while the battle was loading.
        const view = hall.view();
        const found = view && battleFor(view, focusId, rosterFor(view, focusId));
        const battle = mode === 'fresh' && found?.fresh.turns.length ? found.fresh : found?.all;
        if (!battle?.turns.length) return;
        closeOver();
        // The shield broke a moment ago: the heroes step into the place as it is now, not behind the old glass.
        if (hall.worldDue) drawWorld(view);
        hall.battle = playStrikes({
            root: hall.root, view, classId: focusId, battle, lite: hall.lite, still: reducedMotion(),
            onSeen: (turn) => saveBattleSeen(view, focusId, battle.day, turn)
        });
        await hall.battle.done;
    } finally {
        mine.starting = false;
        mine.battle = null;
        if (hall === mine) {
            hall.parts = {};
            render(hall.view());
            hall.root.querySelector('[data-rr-battle]')?.focus({ preventScroll: true });
        }
    }
}

function focusClass(classId, dir = 0) {
    if (!classId || classId === hall.focusId || hall.battle) return;
    hall.focusId = classId;
    hall.heroCard = null;
    playRaidSfx('cursor');
    render(hall.view());
    // The next class slides in from the side it was called from.
    const x = reducedMotion() ? 0 : dir * 22;
    hall.root.querySelectorAll('.rr-who, .rr-heroes, .rr-do').forEach((el) => fadeIn(el, { x, ms: 380 }));
}

function stepClass(dir) {
    const list = raidClasses(hall.view()).map((r) => r.classId);
    if (!list.length) return;
    const at = list.indexOf(hall.focusId);
    focusClass(at < 0 ? list[0] : list[(at + dir + list.length) % list.length], dir);
}

function openOver(html) {
    hall.root.querySelector('.rr-over').innerHTML = html;
    playRaidSfx('open');
    hall.root.querySelector('[data-rr-over-close]')?.focus({ preventScroll: true });
}

function closeOver() {
    const over = hall?.root.querySelector('.rr-over');
    if (!over?.firstElementChild) return false;
    over.innerHTML = '';
    hall.root.querySelector('[data-rr-menu]')?.focus({ preventScroll: true });
    return true;
}

function toggleMusic() {
    const on = !raidMusicOn();
    setRaidMusicOn(on);
    if (on) hall.musicSeason = '';
    render(hall.view());
}

/** "Watch the story": the class's film again; the hall comes back when it ends. */
async function watchStory() {
    const view = hall?.view();
    const classId = hall?.focusId;
    if (!view || !classId || hall.starting) return;
    const mine = hall;
    hall.starting = true;
    try {
        const { replayCutscene } = await import('../../features/raidCutscenes.js');
        if (hall !== mine) return;
        stopRaidMusic({ fade: 0.4 });
        await replayCutscene(view, classId, { students: hall.roster ? hall.roster(view, classId) : null });
    } catch (error) {
        warn('story')(error);
    } finally {
        mine.starting = false;
        if (hall === mine) {
            hall.musicSeason = '';
            render(hall.view());
            hall.root.querySelector('[data-rr-story]')?.focus({ preventScroll: true });
        }
    }
}

async function revealHero() {
    const mine = hall;
    const view = hall.view();
    const classId = hall.focusId;
    if (!view || hall.revealing) return;
    hall.revealing = true;
    render(view);
    try {
        await revealRaidHero(classId, view);
        if (hall !== mine) return;
        // The receipt arrives through the class listener; show it now from the saved one.
        const hero = (state.get('allSchoolClasses') || []).find((c) => c.id === classId)?.realmRaids?.[view.raid.raidId]?.hero;
        const row = view.rows.find((r) => r.classId === classId);
        if (hero && row) row.receipt = { ...(row.receipt || {}), hero };
        if (hall.focusId === classId) hall.heroCard = heroCardFor(view, classId);
        playRaidSfx('chest', { step: 2 });
        playSound('hero_fanfare');
    } catch (error) {
        warn('hero')(error);
        toast('The Raid Hero could not be chosen. Try again in a moment.', 'error');
    } finally {
        mine.revealing = false;
        if (hall === mine) render(hall.view());
    }
}

function onClick(event) {
    const hit = (selector) => event.target.closest(selector);
    if (hit('[data-rr-close]')) { closeRaidHall(); return; }
    if (hall.battle) {
        if (hit('[data-rr-battle-stop]')) hall.battle.stop();
        else if (hit('.rr-picture, .rr-dockbox')) hall.battle.next();
        return;
    }
    if (hit('[data-rr-over-close]') || event.target.matches('.rr-sheet, .rr-help')) { closeOver(); return; }
    if (hit('[data-rr-help]')) { openOver(howItWorksHtml(hall.view())); return; }
    if (hit('[data-rr-menu]')) { openOver(menuSheetHtml(hall.view(), { year: yearFor(hall.view()) })); return; }
    if (hit('[data-rr-music]')) { toggleMusic(); return; }
    if (hit('[data-rr-story]')) { watchStory(); return; }
    if (hit('[data-rr-reveal]')) { revealHero(); return; }
    const step = hit('[data-rr-step]');
    if (step) { stepClass(Number(step.dataset.rrStep) || 1); return; }
    const battle = hit('[data-rr-battle]');
    if (battle) { strike(battle.dataset.rrBattle).catch(warn('strikes')); return; }
    const other = hit('[data-rr-raid]');
    if (other) {
        if (other.dataset.rrRaid === hall.view()?.raid?.raidId) closeOver();
        else openRaidHall({ raidId: other.dataset.rrRaid, focusId: hall.focusId, keepSound: true });
        return;
    }
    const pane = hit('[data-shard]');
    if (pane) focusClass(pane.dataset.shard);
}

function onKey(event) {
    // A film is playing over the hall: the keys are the film's.
    if (!hall || document.getElementById('raid-cutscene')) return;
    if (event.key === 'Escape') {
        if (hall.battle) hall.battle.stop();
        else if (!closeOver()) closeRaidHall();
        return;
    }
    if (/^(INPUT|TEXTAREA|SELECT)$/.test(event.target?.tagName || '') || hall.root.querySelector('.rr-over')?.firstElementChild) return;
    if (hall.battle) {
        if ([' ', 'Enter', 'ArrowRight'].includes(event.key) && !event.target?.closest?.('[data-rr-battle-stop], [data-rr-close]')) { event.preventDefault(); hall.battle.next(); }
        return;
    }
    if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
        event.preventDefault();
        stepClass(event.key === 'ArrowRight' ? 1 : -1);
    }
}

// ─── Opening and closing ─────────────────────────────────────────────────────

/**
 * Opens the Raid Hall. `raidId` opens another raid of the year as a still view; `view`, `focusId`,
 * `roster`, `year` and `now` let the preview page open it on a made-up raid. `behind` draws it whole
 * under a film that is about to fade. False when no raid is near.
 */
export async function openRaidHall({ view: given = null, focusId = '', raidId = '', keepSound = false, roster = null, year = null, now = null, behind = false, opener: from = null } = {}) {
    if (!given && raidId && raidId !== (getRaidView()?.raid?.raidId || currentRaid()?.raidId)) {
        given = await raidViewById(raidId);
        if (!given) return false;
    }
    let source = () => given || getRaidView();
    if (!source()) {
        const raid = currentRaid();
        if (!raid) {
            toast('No Realm Raid this week. Eldhorn visits three school weeks a year: mid-December, the week before Clean Monday, and the first week of June.', 'info', 6000);
            return false;
        }
        await ensureRaidLogs(raid);
        const built = buildRaidView(raid);
        source = () => getRaidView() || built;
    }
    const opener = hall?.opener || from || document.activeElement;
    closeRaidHall({ swap: keepSound });
    const root = document.createElement('div');
    root.id = HALL_ID;
    root.className = 'rr-host';
    root.tabIndex = -1;
    root.setAttribute('role', 'dialog');
    root.setAttribute('aria-modal', 'true');
    root.setAttribute('aria-labelledby', 'rr-hall-title');
    document.body.appendChild(root);
    hall = {
        root, focusId, opener, last: null, parts: {}, worldKey: '', worldDue: false, battle: null, starting: false, revealing: false, heroCard: null,
        lite: detectLowPowerTier() || reducedMotion(), view: source, given: Boolean(given), roster, year, now, musicSeason: ''
    };
    root.addEventListener('click', onClick);
    document.addEventListener('keydown', onKey);
    hall.unsub = given ? () => {} : subscribeRaid((view) => { if (view) render(view); });
    render(source());
    // After a film: the place it has just shown is already painted.
    if (behind) borrowPictures(root.querySelector('.rr-worldbox .eld-world'), source()?.raid.season.id);
    followPointer();
    root.focus({ preventScroll: true });
    if (behind) root.classList.add('is-open', 'is-behind');
    if (!behind && !keepSound) playRaidSfx('appear', { soft: true });
    // It appears only once its pictures are painted, never piece by piece.
    await picturesReady(root, 600);
    requestAnimationFrame(() => root.classList.add('is-open'));
    return true;
}

export function closeRaidHall({ swap = false } = {}) {
    if (!hall) return;
    const { root, unsub, battle, opener } = hall;
    hall = null;
    battle?.stop();
    unsub?.();
    document.removeEventListener('keydown', onKey);
    if (swap) {
        // Another raid opens over this one: it stays underneath until the new one covers it.
        root.removeAttribute('id');
        root.inert = true;
        setTimeout(() => root.remove(), 1200);
        return;
    }
    stopRaidMusic();
    root.classList.remove('is-open');
    setTimeout(() => root.remove(), 460);
    if (opener?.isConnected) opener.focus?.({ preventScroll: true });
}

/** Shows the open hall a new view (the preview page uses it to send in live stars). */
export function rerenderRaidHall(view) {
    if (!hall || !view) return;
    hall.view = () => view;
    render(view);
}

export function isRaidHallOpen() {
    return Boolean(hall);
}
