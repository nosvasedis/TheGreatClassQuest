// ui/modals/rescueStage.js — The Great Rescue on the screen: the place, the mission, the two films.
// One stage, always opened by a press. The painted place never leaves: the camera (one transform on .grc-cam)
// goes to a corner, a mission's own set comes over it, and the class's colour melts in when it comes back.
// Markup: rescueView.mjs. Rules: features/rescue/*. Live data and saving: features/rescue/rescue.js (or a preview's `api`).
// Only transform and opacity move. Every button has data-remote, so the phone Wand's pad drives all of it.
import '../../styles/great_rescue.css';
import * as live from '../../features/rescue/rescue.js';
import * as state from '../../state.js';
import { classLogoHtml, loadClassIcons } from '../classLogoRender.js';
import { morphInto } from '../../utils/domMorph.mjs';
import { detectLowPowerTier } from '../../utils/devicePerformance.mjs';
import { getLeagueKey } from '../../features/trainingGrounds/leagueKey.mjs';
import { nextMission, playedBy, missionKind, lanternSparks } from '../../features/rescue/rescueCore.mjs';
import { createMission, play, speakingOrder, currentTask } from '../../features/rescue/missions.mjs';
import { pickItems, quizWordsFirst } from '../../features/rescue/bank/index.mjs';
import { starHeroSrc } from '../starHeroArt.js';
import { rescueSound, warmRescueSounds, rescueMusic, stopRescueSounds } from '../../features/rescue/rescueSounds.js';
import { rescueIcon } from './rescueIcons.mjs';
import * as V from './rescueView.mjs';

const RATIO = 1920 / 914;
let el = null;       // the stage
let api = live;      // where data comes from (a preview brings its own)
let v = null;        // the view of this Rescue
let mode = 'place';  // place | brief | mission | result | film
let m = null;        // the mission being played
let plan = null;     // { classId, target, kind, helping, league, sparks, stars, heroes }
let film = null;     // { shots, i, what, timer }
let shown = null;    // the lights on screen now, so a new corner melts in instead of jumping
let help = 0;
let focus = [50, 50, 1];
let unsub = [];
let opener = null;
let slipTimer = null;
let saving = null;

const $ = (sel) => el?.querySelector(sel);
const calm = () => Boolean(window.matchMedia?.('(prefers-reduced-motion: reduce)').matches);
const today = () => api.now?.() || new Date();
const logo = (row) => (row.logo ? classLogoHtml(row.logo) : '');

// ─── Open and close ──────────────────────────────────────────────────────────

/** @param view features/rescue/rescue.js#buildRescueView. `options.api` replaces the live module (preview page). */
export function openRescueStage(view, options = {}) {
    if (el || !view) return;
    api = options.api || live; v = view; mode = 'place'; m = plan = film = saving = null; help = 0; shown = null; focus = [50, 50, 1];
    opener = document.activeElement;
    el = document.createElement('div');
    el.id = 'great-rescue';
    el.className = `grc${detectLowPowerTier() ? ' is-lite' : ''}${calm() ? ' is-still' : ''}`;
    el.dataset.season = v.rescue.season.id;
    el.dataset.ownSound = '';
    el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true'); el.setAttribute('aria-label', v.rescue.season.name);
    const lights = V.lightsOf(v);
    el.innerHTML = `<div class="grc-view"><div class="grc-cam">${V.worldHtml(v.rescue.season.id, lights.light, lights)}<div class="grc-cast"></div><div class="grc-names"></div></div></div>
        <div class="grc-stage"></div><div class="grc-air" aria-hidden="true"></div><div class="grc-ui" aria-live="polite"></div>
        <button type="button" class="gcq-close gcq-close--dark grc-close" data-grc="close" data-remote="Close" aria-label="Close"><i class="fas fa-xmark" aria-hidden="true"></i></button>`;
    document.body.appendChild(el);
    document.documentElement.classList.add('is-great-rescue');
    shown = lights;
    el.addEventListener('click', onClick);
    document.addEventListener('keydown', onKey, true);
    window.addEventListener('resize', frame);
    const opening = el;
    unsub = [api.subscribeRescue?.((next) => { if (el === opening && next && next.rescue.rescueId === v.rescue.rescueId) { v = next; if (mode === 'place') draw(); } }), state.subscribe('globalSelectedClassId', () => { if (mode === 'place' && el === opening) { draw(); goHome(); } })].filter(Boolean);
    loadClassIcons?.();
    warmRescueSounds();
    // The place is shown once its pictures can be painted, never half empty.
    const first = [...el.querySelectorAll('.grc-land__lost, .grc-land__saved')].map((i) => i.decode().catch(() => {}));
    Promise.race([Promise.all(first), new Promise((r) => { setTimeout(r, 2500); })]).then(() => {
        if (el !== opening) return;
        el.classList.add('is-open'); draw(); goHome(0);
        const story = waiting();
        if (story) startFilm(story); else { rescueMusic('place', v.rescue.season.id); }
        el.querySelector('.grc-btn--main, .grc-close')?.focus({ preventScroll: true });
    });
}

export function closeRescueStage() {
    if (!el) return;
    const old = el;
    clearTimeout(film?.timer); clearTimeout(slipTimer);
    unsub.forEach((f) => f()); unsub = [];
    document.removeEventListener('keydown', onKey, true); window.removeEventListener('resize', frame);
    old.removeEventListener('click', onClick);
    old.inert = true;
    stopRescueSounds();
    document.documentElement.classList.remove('is-great-rescue');
    el = null; m = null; plan = null; film = null; saving = null;
    old.classList.remove('is-open'); old.classList.add('is-leaving');
    setTimeout(() => old.remove(), calm() ? 0 : 320);
    opener?.focus?.({ preventScroll: true });
}

/** For the phone Wand: the secret of "Act and guess", seen only on the phone. */
export function getRescueSecret() {
    const t = m && mode === 'mission' ? currentTask(m) : null;
    return t?.type === 'act' && ['hide', 'peek', 'say'].includes(t.step) ? t.secret : '';
}

// ─── Who is here ─────────────────────────────────────────────────────────────

const classId = () => state.get('globalSelectedClassId') || api.classId?.() || '';
const waiting = () => api.waitingStory?.(v, classId()) || '';

function me() {
    const id = classId();
    const row = v.rows.find((r) => r.classId === id) || null;
    const own = row || v.others.find((r) => r.classId === id) || null;
    if (!id || !own) return { classId: '', row: null, next: { kind: 'none' }, story: waiting() };
    // The mission belongs to the class's own teacher; everybody else may look.
    if (!own.own) return { classId: id, row, next: { kind: 'look' }, story: waiting(), name: own.name };
    return { classId: id, row, next: row || v.status.total ? nameTarget(nextMission({ status: v.status, record: v.record, classId: id, now: today(), over: v.over || v.rescue.phase !== 'active' })) : { kind: 'none' }, story: waiting(), name: own.name, league: own.league };
}
function nameTarget(next) { return next.target ? { ...next, target: { ...next.target, name: v.rows.find((r) => r.classId === next.target.classId)?.name || 'a class' } } : next; }

// ─── Drawing ─────────────────────────────────────────────────────────────────

function ctx() {
    const known = new Map((plan?.heroes || []).map((h) => [h.id, h]));
    return { season: v.rescue.season.id, help, hero: (id) => known.get(id) || { name: 'Hero' }, walker: starHeroSrc('stand', plan?.guild || ''), wand: Boolean(api.wandIsNear ? api.wandIsNear() : document.querySelector('.is-wand-bound')) };
}

function draw() {
    if (!el) return;
    el.dataset.mode = mode;
    const ui = $('.grc-ui');
    if (mode === 'place') { morphInto(ui, V.placeUi(v, me())); morphInto($('.grc-names'), v.rescue.phase === 'news' ? '' : V.tagsHtml(v, { mine: classId(), logo })); setCast({}); setLights(V.lightsOf(v)); }
    if (mode === 'brief') morphInto(ui, V.briefUi(plan));
    if (mode === 'mission') { morphInto($('.grc-stage'), V.missionSet(m, ctx())); morphInto(ui, V.missionUi(m, ctx())); }
    if (mode !== 'mission') $('.grc-stage').replaceChildren();
    if (mode === 'film') { const shot = film.shots[film.i]; morphInto(ui, V.filmUi(shot, film.i, film.shots)); morphInto($('.grc-names'), shot.tags ? V.tagsHtml(v, { mine: classId(), logo }) : ''); }
    if (mode === 'brief' || mode === 'result') $('.grc-names').replaceChildren();
}

function setCast(cast) { morphInto($('.grc-cast'), V.actorsHtml(cast, v.rescue.season.id)); }

function setLights(next) {
    el.querySelectorAll('.grc-part[data-corner]').forEach((img) => img.style.setProperty('--on', next.light[Number(img.dataset.corner)] || 0));
    $('.grc-part--heart')?.style.setProperty('--on', next.heart);
    $('.grc-land__saved')?.style.setProperty('--on', next.saved);
    shown = next;
}

// ─── The camera ──────────────────────────────────────────────────────────────

function place([x, y, z]) {
    const W = window.innerWidth, H = window.innerHeight;
    const w = Math.max(W, H * RATIO), h = w / RATIO;
    const clamp = (px, size, screen) => Math.min(0, Math.max(screen - size, px));
    return `translate3d(${clamp(W / 2 - w * z * x / 100, w * z, W).toFixed(1)}px, ${clamp(H / 2 - h * z * y / 100, h * z, H).toFixed(1)}px, 0) scale(${z})`;
}
function frame() { const cam = $('.grc-cam'); if (cam) { cam.style.transition = 'none'; cam.style.transform = place(focus); } }
function goTo(next, ms = 1700) {
    focus = next;
    const cam = $('.grc-cam');
    if (!cam) return;
    cam.style.transition = ms && !calm() ? `transform ${ms}ms cubic-bezier(.45, .05, .2, 1)` : 'none';
    cam.style.transform = place(next);
}
/** The whole place; on a narrow phone the class's own corner stands in the middle. */
function goHome(ms = 1400) {
    const at = tall() ? V.placeOf(v.rescue.season.id, v.rows.map((r) => r.classId), classId()) : null;
    goTo([at?.x ?? 50, 50, 1], ms);
}

// ─── The mission ─────────────────────────────────────────────────────────────

function openBrief() {
    const mine = me();
    if (!['own', 'help'].includes(mine.next.kind)) return;
    const league = getLeagueKey(mine.league);
    const day = api.todayInClass(mine.classId);
    const mineSteps = playedBy(v.status, mine.classId);
    plan = {
        classId: mine.classId, name: mine.name, league, target: mine.next.target, helping: mine.next.kind === 'help' ? mine.next.target.name : '',
        kind: missionKind(v.rescue.season, { classId: mine.classId, played: mineSteps.length }), stars: day.stars, sparks: lanternSparks({ stars: day.stars, present: day.heroes.length }),
        heroes: day.heroes, order: speakingOrder({ present: day.heroes.map((h) => h.id), stars: day.byHero, spoke: mineSteps.flatMap((s) => s.spoke || []) }), guild: day.guild || '', words: []
    };
    // The class's own quiz words come along when they arrive in time; the bank never waits for them.
    const mission = plan;
    api.loadWords?.(mine.classId).then((met) => { if (met) mission.words = quizWordsFirst(met.words, met.quizzes); }).catch(() => {});
    mode = 'brief';
    const at = V.placeOf(v.rescue.season.id, v.rows.map((r) => r.classId), plan.target.classId);
    goTo([at.x, at.y + 14, 1.7]);
    draw();
}

function begin() {
    m = createMission({ kind: plan.kind, league: plan.league, sparks: plan.sparks, heroes: plan.order, items: pickItems({ kind: plan.kind, league: plan.league, season: v.rescue.season.id, words: plan.words }) });
    mode = 'mission'; help = 0;
    rescueMusic('mission', v.rescue.season.id);
    draw();
}

function step(action) {
    if (!m) return;
    const before = m;
    const next = play(m, action);
    if (next === before) return;
    m = next;
    if (action.type !== 'help') help = 0;
    if (m.sparks < before.sparks) slip();
    else if (m.last === 'done') rescueSound('found');
    else if (action.type === 'yes') rescueSound('good');
    else if (action.type === 'show') rescueSound('curtain');
    else rescueSound('tap');
    if (m.phase === 'done') { finish(); return; }
    draw();
    if (m.phase === 'out') {
        const opening = el, mission = m;
        setTimeout(() => { if (el === opening && m === mission) goneDark(); }, calm() ? 300 : 2100);
    }
}

const TEASES = ['Hee hee! This spark is mine!', 'Oops! I like that one!', 'Yum! Light!', 'Thank you, thank you!', 'Ha! Too slow!'];
/** A mistake is funny first: somebody steals a spark in front of everybody. */
function slip() {
    rescueSound('slip');
    const air = $('.grc-air');
    clearTimeout(slipTimer);
    const carnival = v.rescue.season.id === 'carnival';
    air.innerHTML = carnival
        ? `<div class="grc-tease"><img src="${V.pic('cast/thief')}" alt=""><p>${TEASES[m.mistakes % TEASES.length]}</p></div><span class="grc-flying-spark">${rescueIcon('spark')}</span>`
        : `<div class="grc-gust"></div><span class="grc-flying-spark is-puff">${rescueIcon('spark')}</span>`;
    slipTimer = setTimeout(() => air.replaceChildren(), 2300);
}

async function goneDark() {
    if (!el || !m) return;
    const { classId: id } = plan;
    m = null; mode = 'result';
    el.classList.add('is-dark');
    draw();
    morphInto($('.grc-ui'), V.outMissionUi({ season: v.rescue.season.id }));
    rescueSound('out');
    try { await api.saveTry({ rescueId: v.rescue.rescueId, classId: id }); } catch (error) { console.warn('The Great Rescue: the try was not saved.', error); }
}

async function finish() {
    if (saving || !el || !plan || !m) return;
    const opening = el, missionPlan = plan;
    const alive = () => el === opening && plan === missionPlan;
    const spoke = plan.order.slice(0, Math.min(plan.order.length, m.turn + 1));
    const card = () => { m = null; mode = 'result'; draw(); };
    $('.grc-ui').querySelectorAll('button').forEach((b) => { b.disabled = true; });
    try {
        saving = api.saveMission({ rescueId: v.rescue.rescueId, targetId: plan.target.classId, classId: plan.classId, className: plan.name, missions: plan.target.missions, kind: plan.kind, spoke, now: today() });
        const saved = await saving;
        if (!alive()) return;
        saving = null;
        card();
        if (saved.late) { morphInto($('.grc-ui'), message('The week is already over', 'Another class’s app has closed the week. Your mission was still a good one!')); return; }
        if (saved.saved === false) { morphInto($('.grc-ui'), message('The road has moved on', 'Another mission has already been saved. Back to the rescue to see what is next.')); return; }
        // The colour melts back in front of the class, on the picture they will see all week.
        const id = v.rescue.season.id;
        const ids = v.rows.map((r) => r.classId);
        const at = V.placeOf(id, ids, plan.target.classId);
        goTo([at.x, at.y + 12, 1.75], 0);
        const target = v.status.parts.find((p) => p.classId === plan.target.classId);
        const light = [...shown.light];
        const share = saved.ready ? 1 : Math.min(1, ((target?.done || 0) + 1) / plan.target.missions);
        at.corners.forEach((c) => { light[c] = Math.max(light[c], share); });
        setTimeout(() => { if (alive() && mode === 'result') { setLights({ ...shown, light }); rescueSound(saved.ready ? 'part' : 'half'); rescueMusic('place', id); } }, calm() ? 0 : 500);
        setTimeout(() => { if (alive() && mode === 'result') morphInto($('.grc-ui'), V.wonMissionUi({ season: id, ready: saved.ready, helped: Boolean(missionPlan.helping), name: missionPlan.helping || missionPlan.name })); }, calm() ? 100 : 2600);
    } catch (error) {
        console.warn('The Great Rescue: the mission was not saved.', error);
        if (!alive()) return;
        saving = null;
        const ui = $('.grc-ui');
        mode = 'result';
        morphInto(ui, message('We could not save it yet', 'The mission is finished, but the internet did not answer.', 'retry', 'Save again'));
    }
}
function message(title, line, action = 'home', label = 'Back') {
    return `<section class="grc-card grc-result" data-morph-key="msg-${action}"><h2>${title}</h2><p>${line}</p><div class="grc-row"><button type="button" class="grc-btn grc-btn--main" data-grc="${action}" data-remote="${label}"><span>${label}</span></button></div></section>`;
}

// ─── The films ───────────────────────────────────────────────────────────────

function startFilm(what) {
    if (what === 'end' && !v.outcome) return;
    film = { what, shots: what === 'end' ? V.endingShots(v) : V.openingShots(v), i: -1, timer: null };
    mode = 'film';
    rescueMusic(what === 'end' ? v.outcome : 'open', v.rescue.season.id);
    nextShot();
}

function nextShot() {
    clearTimeout(film.timer);
    if (film.i + 1 >= film.shots.length) { endFilm(); return; }
    film.i += 1;
    const shot = film.shots[film.i];
    const real = V.lightsOf(v);
    const lights = { saved: { light: Array(12).fill(1), heart: 1, saved: 1 }, lost: { light: Array(12).fill(0), heart: 0, saved: 0 }, live: { ...real, saved: 0 } }[shot.light] || real;
    el.classList.toggle('is-draining', Boolean(shot.drain));
    el.classList.toggle('is-dim', Boolean(shot.dim));
    draw();
    setLights(lights);
    setCast(shot.cast || {});
    goTo(tall() ? onlooker(shot) : shot.cam, film.i ? 2200 : 0);
    if (shot.burst || shot.party) confetti();
    rescueSound(shot.drain ? 'drain' : shot.burst ? 'win' : shot.who === 'thief' ? 'thief' : 'page');
    if (film.i + 1 < film.shots.length) film.timer = setTimeout(nextShot, V.readingMs(shot.say) + (film.i ? 1200 : 0));
}

const tall = () => window.innerWidth < window.innerHeight;
/** A phone held upright sees a fifth of the place: the camera stands before whoever speaks. */
function onlooker({ cam, cast = {}, who }) { const actor = cast[who] || Object.values(cast).pop(); return [actor?.[0] ?? cam[0], 55, actor ? 1 : Math.min(1.2, cam[2])]; }

function endFilm() {
    const { what } = film;
    clearTimeout(film.timer);
    api.markSeen?.(v.rescue.rescueId, classId(), what);
    film = null; mode = 'place';
    el.classList.remove('is-draining', 'is-dim');
    $('.grc-air').replaceChildren();
    draw(); goHome();
    rescueMusic('place', v.rescue.season.id);
}

function confetti() {
    if (calm()) return;
    const colours = ['#e2306c', '#f5b52e', '#1ba3a3', '#7a3fd0', '#f07a2a', '#3b6be0'];
    const n = el.classList.contains('is-lite') ? 26 : 70;
    $('.grc-air').innerHTML = `<div class="grc-confetti">${Array.from({ length: n }, (_, i) => `<i style="--x:${(i * 61.8) % 100}%;--c:${colours[i % 6]};--t:${(3.4 + (i % 7) * .45).toFixed(2)}s;--w:${(i % 11) * -.35}s;--r:${(i * 97) % 360}deg;--s:${(i % 2 ? 1 : -1) * (2 + (i % 5))}vw"></i>`).join('')}</div>`;
}

// ─── Presses ─────────────────────────────────────────────────────────────────

const ACTIONS = {
    close: () => closeRescueStage(),
    home: () => { m = plan = null; mode = 'place'; el.classList.remove('is-dark'); draw(); goHome(); rescueMusic('place', v.rescue.season.id); },
    mission: () => { rescueSound('open'); openBrief(); },
    begin: () => { rescueSound('open'); begin(); },
    retry: () => { mode = 'mission'; finish(); },
    help: () => { help += 1; rescueSound('tap'); draw(); },
    'film-open': () => startFilm('open'),
    'film-end': () => startFilm('end'),
    'film-next': () => nextShot(),
    'film-done': () => endFilm(),
    clue: (b) => step({ type: 'clue', clue: b.dataset.clue }),
    guess: (b) => step({ type: 'guess', id: b.dataset.id }),
    way: (b) => step({ type: 'way', index: Number(b.dataset.index) })
};

function onClick(event) {
    const b = event.target.closest('[data-grc]');
    if (!b || b.disabled) return;
    const name = b.dataset.grc;
    if (ACTIONS[name]) ACTIONS[name](b); else step({ type: name });
}

function onKey(event) {
    if (!el || event.ctrlKey || event.metaKey || event.altKey) return;
    const press = (sel) => { const b = $(sel); if (b && !b.disabled) { event.preventDefault(); event.stopPropagation(); b.click(); return true; } return false; };
    if (event.key === 'Escape') {
        event.preventDefault(); event.stopPropagation();
        if (mode === 'film') ACTIONS['film-done'](); else if (mode === 'brief') ACTIONS.home(); else closeRescueStage();
        return;
    }
    if (event.key === 'Tab') { trap(event); return; }
    if (event.key === 'ArrowRight' && (press('[data-grc="film-next"]') || press('[data-grc="next"]'))) return;
    const k = event.key.toLowerCase();
    if (k === 'y') press('[data-grc="yes"]'); else if (k === 'n') press('[data-grc="no"]'); else if (k === 'h') press('[data-grc="help"]');
}
function trap(event) {
    const all = [...el.querySelectorAll('button:not(:disabled)')].filter((b) => b.offsetParent);
    if (!all.length) return;
    const i = all.indexOf(document.activeElement);
    if (event.shiftKey ? i <= 0 : i === all.length - 1 || i < 0) { event.preventDefault(); all[event.shiftKey ? all.length - 1 : 0].focus(); }
}
