// ui/classSky.js
// The Class Sky: the header's class picker (loaded on first use by ui/headerClassSelector.js).
// The header is a cloth of sky on a gold cord; pressing the class pill lets a piece of that same
// sky down from behind the cord. In it: the class in view as a medal, the day's lessons on a cord
// with the follow-the-schedule switch, and every class as a tile. Picking one sends its crest up
// into the pill while the sky rolls back.
//
// The panel lives in <body> while open: during the Award sky the header sits *under* the page.
// Motion is transform / opacity only, written out as keyframes, and the app changes class only after
// everything has come to rest (see `waiting`), so no tab, however heavy, can make it stutter. Rules: features/classSkyCore.mjs,
// markup: ui/classSkyView.mjs.
import '../styles/class_sky.css';
import * as state from '../state.js';
import * as utils from '../utils.js';
import { playSound } from '../audio.js';
import { getEffectiveHolidayRanges } from '../utils/schoolCalendar.mjs';
import { getSchoolYearOpeningDay } from '../utils/schoolYearOpening.mjs';
import { escapeHtml } from '../utils/html.mjs';
import { morphChildNodes } from '../utils/domMorph.mjs';
import { getQuestLeagueDefinition } from '../constants.js';
import {
    clockLabel, columnsFor, dayRoad, foldName, gridStep, lessonNow, matchesName, nextLessonDays,
    nextLessonLabel, typeAhead, unfurlFrames
} from '../features/classSkyCore.mjs';
import { contentHtml, shellHtml } from './classSkyView.mjs';

const OPEN_MS = 760;
const CLOSE_MS = 300;
const FLY_MS = 400;
const LAND_MS = 220;
const SEARCH_FROM = 9;
const HEM = 24;
const MARGIN = 14;

let isOpen = false;
let opening = 0;
let running = [];
/** The pill's width as a part of the sheet's: how narrow the sky is when it starts to come down. */
let fromX = 0.3;
let ticker = null;
let query = '';
let typed = { text: '', at: 0 };
let nextDays = { key: '', map: new Map() };
/** Redraws the header pill; with { id } it shows that class ahead of the app. Set by open(). */
let syncPill = () => {};
/**
 * The class change itself, kept back while anything here moves. Redrawing a tab keeps both the page
 * and the graphics chip busy (50-400 ms on any tab), and even compositor animations freeze meanwhile.
 * So: fly, land, and only then let the tab redraw.
 */
let waiting = null;
let wired = false;

const reduced = () => !!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
const lite = () => document.documentElement.dataset.wxLite === '1';
const el = (id) => document.getElementById(id);
const panelEl = () => el('header-class-selector-panel');
const pillEl = () => el('header-class-selector-btn');

// ---------------------------------------------------------------------------
// What to show
// ---------------------------------------------------------------------------

const leagueWord = (c, league) => {
    if (!league) return c?.questLevel || 'Quest';
    return league.name.length <= 2 ? `League ${league.name}` : league.name;
};

function lessonsOn(dateString) {
    try {
        return utils.getClassesOnDay(
            dateString,
            state.get('allSchoolClasses') || [],
            state.get('allScheduleOverrides') || [],
            state.get('teacherSettings')?.schoolYearSettings?.classEndDates || {}
        );
    } catch {
        return [];
    }
}

/** Looked up once per opening (and again if classes or the calendar changed meanwhile). */
function nextLessons(classes) {
    const key = JSON.stringify([
        utils.getTodayDateString(),
        (state.get('allScheduleOverrides') || []).map(({ classId, date, type, timeStart, timeEnd }) => [classId, date, type, timeStart, timeEnd]),
        state.get('teacherSettings')?.schoolYearSettings?.classEndDates || {},
        getEffectiveHolidayRanges(),
        getSchoolYearOpeningDay(),
        classes.map((c) => c.id),
        (state.get('allSchoolClasses') || []).map(({ id, scheduleDays, timeStart, timeEnd }) => [id, scheduleDays, timeStart, timeEnd])
    ]);
    if (nextDays.key !== key) {
        nextDays = { key, map: nextLessonDays(classes.map((c) => c.id), (d) => lessonsOn(utils.getDDMMYYYY(d))) };
    }
    return nextDays.map;
}

function hintFor(beads) {
    const live = beads.find((b) => b.status === 'live');
    if (live) return `<b>${escapeHtml(live.name)}</b> is in session`;
    const next = beads.find((b) => b.status === 'soon');
    if (next) return `Next: <b>${escapeHtml(next.name)}</b> at ${clockLabel(next.start)}`;
    if (beads.length) return 'Today’s lessons are done, so General view stays on';
    return 'No lessons today, so General view stays on';
}

function buildModel() {
    const classes = (state.get('allTeachersClasses') || []).slice()
        .sort((a, b) => String(a.name || '').localeCompare(String(b.name || '')));
    const currentId = state.get('globalSelectedClassId') || '';
    const follow = !!state.get('classFollowSchedule');
    const clock = new Date();
    const minute = clock.getHours() * 60 + clock.getMinutes();

    const heroes = new Map();
    for (const s of state.get('allStudents') || []) {
        if (s?.classId) heroes.set(s.classId, (heroes.get(s.classId) || 0) + 1);
    }

    const mine = new Set(classes.map((c) => c.id));
    const today = new Map(lessonsOn(utils.getTodayDateString()).filter((l) => mine.has(l.id)).map((l) => [l.id, {
        id: l.id, start: utils.parseClockToMinutes(l.timeStart), end: utils.parseClockToMinutes(l.timeEnd)
    }]));
    const later = nextLessons(classes.filter((c) => !today.has(c.id)));

    const looks = new Map(classes.map((c) => {
        const league = getQuestLeagueDefinition(c.questLevel);
        return [c.id, {
            name: c.name || 'Class',
            logo: c.logo || '📚',
            theme: league ? `league-picker-option--${league.pickerTheme}` : 'csky-plain',
            icon: league?.pickerIcon || 'fa-flag',
            league: leagueWord(c, league)
        }];
    }));

    const tagFor = (id) => {
        const lesson = today.get(id);
        if (lesson) {
            const at = lessonNow(lesson.start, lesson.end, minute);
            if (at.status === 'live') return { kind: 'live', text: at.left > 0 ? `Now · ${at.left} min left` : 'Now · the bell!' };
            if (at.status === 'done') return { kind: 'done', text: 'Done for today' };
            if (at.status === 'soon') return { kind: 'today', text: at.left <= 60 ? `In ${at.left} min` : `Today ${clockLabel(lesson.start)}` };
            return { kind: 'today', text: 'Today' };
        }
        const next = later.get(id);
        return next ? { kind: 'next', text: nextLessonLabel(next.date, utils.parseClockToMinutes(next.lesson.timeStart), clock) } : null;
    };

    const byTime = [...today.values()].sort((a, b) => (a.start ?? 9999) - (b.start ?? 9999));
    const road = dayRoad(byTime.map((l) => ({ ...l, ...looks.get(l.id) })), minute);

    // Today's classes first, in order of time; then the rest by name.
    const order = new Map(byTime.map((l, i) => [l.id, i]));
    const sorted = classes.slice().sort((a, b) => (order.get(a.id) ?? 999) - (order.get(b.id) ?? 999));
    const tiles = [{
        id: '', name: 'General view', logo: '🏫', theme: 'csky-general', icon: 'fa-globe', meta: 'Every class at once', tag: null, find: 'general view whole school all'
    }, ...sorted.map((c) => {
        const look = looks.get(c.id);
        const n = heroes.get(c.id) || 0;
        return {
            id: c.id, ...look, tag: tagFor(c.id),
            meta: `${look.league}${n ? ` · ${n} ${n === 1 ? 'hero' : 'heroes'}` : ''}`,
            find: foldName(`${look.name} ${look.league}`)
        };
    })];

    const chosen = tiles.find((t) => t.id === currentId) || tiles[0];
    const inClass = today.get(chosen.id);
    const at = inClass ? lessonNow(inClass.start, inClass.end, minute) : null;
    const isLive = at?.status === 'live';
    return {
        now: { ...chosen, live: isLive ? `${at.left} min left` : '', progress: isLive ? at.progress : 0 },
        follow, hint: hintFor(road.beads), road, tiles, currentId: chosen.id,
        search: classes.length >= SEARCH_FROM, query, hasClasses: classes.length > 0
    };
}

function paint() {
    const panel = panelEl();
    const content = panel?.querySelector('.csky-content');
    if (!content) return;
    const model = buildModel();
    panel.style.setProperty('--cs-cols', columnsFor(model.tiles.length, window.innerWidth));
    panel.classList.toggle('is-wide', columnsFor(model.tiles.length, window.innerWidth) === 3);
    const next = document.createElement('template');
    next.innerHTML = contentHtml(model);
    morphChildNodes(content, next.content);
    filterTiles();
}

function filterTiles() {
    const tiles = [...panelEl().querySelectorAll('.csky-tile')];
    let shown = 0;
    for (const t of tiles) {
        t.hidden = !!query.trim() && !matchesName(t.dataset.csFind, query);
        if (!t.hidden) shown++;
    }
    const none = panelEl().querySelector('.csky-none');
    if (none && tiles.length > 1) none.hidden = shown > 0;
}

// ---------------------------------------------------------------------------
// Where it hangs
// ---------------------------------------------------------------------------

/** Every position is read here, before anything is written: one page layout per opening, not three. */
function measure() {
    const pill = pillEl()?.getBoundingClientRect();
    const header = el('award-header-atmosphere')?.getBoundingClientRect();
    if (!pill || !header || pill.width < 2) return null;
    // While the Award sky is open there is no cord to come out of: it hangs on its own, a little lower.
    const free = !!el('app-screen')?.matches('.award-sky-active:not(.award-sky-leaving)');
    return {
        free,
        rem: parseFloat(getComputedStyle(document.documentElement).fontSize) || 16,
        centre: pill.left + pill.width / 2,
        pillWidth: pill.width,
        pillBottom: pill.bottom,
        top: Math.round(header.bottom + (free ? 8 : 0)),
        headWidth: Math.round(header.width),
        headHeight: Math.round(header.height)
    };
}

function place(at) {
    const panel = panelEl();
    const vw = window.innerWidth;
    const width = Math.round(Math.min((panel.classList.contains('is-wide') ? 48 : 32.5) * at.rem, vw - 2 * MARGIN));
    const left = Math.round(Math.max(MARGIN, Math.min(at.centre - width / 2, vw - width - MARGIN)));
    panel.classList.toggle('is-free', at.free);
    panel.style.width = `${width}px`;
    panel.style.left = `${left}px`;
    panel.style.top = `${at.top}px`;
    panel.style.setProperty('--cs-max', `${Math.max(260, window.innerHeight - at.top - HEM - MARGIN)}px`);
    panel.style.setProperty('--cs-x', `${Math.round(at.centre - left)}px`);
    // The strip of the header's own cloth that hides where the sheet comes from (same paint, same place).
    panel.style.setProperty('--cs-left', `${left}px`);
    panel.style.setProperty('--cs-head-w', `${at.headWidth}px`);
    panel.style.setProperty('--cs-head-h', `${at.headHeight}px`);
    fromX = at.pillWidth / width;
}

/** The header's gold cord, stars and all, copied once into the strip. */
function borrowCord() {
    const strip = panelEl().querySelector('.csky-cloth__strip');
    if (strip.querySelector('.gcq-header-trim')) return;
    const trim = document.querySelector('#award-header-atmosphere .gcq-header-trim');
    if (trim) strip.append(trim.cloneNode(true));
}

// ---------------------------------------------------------------------------
// Motion
// ---------------------------------------------------------------------------

function stopMotion() {
    running.forEach((a) => a.cancel());
    running = [];
}

function play(node, frames, options) {
    if (!node?.animate) return null;
    const a = node.animate(frames, options);
    running.push(a);
    return a;
}

/**
 * The sky comes down (or rolls up) by sliding alone: two nested windows slide over the sheet, one
 * uncovering its left and lower edge, the other its right, and the sheet slides back by as much, so it
 * stands still. Nothing with writing on it is ever scaled: that would have the browser paint the whole
 * sheet again, 100 ms and more, just as the crest sets off.
 */
function unfurl(closing) {
    const panel = panelEl();
    const win = panel.querySelector('.csky-window');
    const height = win.offsetHeight;
    const width = parseFloat(panel.style.width);
    const origin = parseFloat(panel.style.getPropertyValue('--cs-x'));
    const steps = unfurlFrames({ fromX, closing }).map((f) => ({ ...f, x: Math.min(1, f.x) })).map((f) => ({
        ...f, left: (1 - f.x) * origin, right: (1 - f.x) * (width - origin), up: Math.max(0, (1 - f.y) * height), drop: (f.y - 1) * height
    }));
    const time = { duration: closing ? CLOSE_MS : OPEN_MS, easing: 'linear', fill: 'both' };
    const slide = (node, x, y) => play(panel.querySelector(node), steps.map((f) => ({
        offset: f.offset, transform: `translate(${x(f).toFixed(2)}px, ${y(f).toFixed(2)}px)`
    })), time);
    const main = slide('.csky-window', (f) => f.left, (f) => -f.up);
    slide('.csky-pane', (f) => -f.left - f.right, () => 0);
    slide('.csky-sheet', (f) => f.right, (f) => f.up);
    // Past its place the hem swings on alone, with a strip of the same sky (the tail) behind it.
    for (const edge of ['.csky-hem', '.csky-tail']) {
        play(panel.querySelector(edge), steps.map((f) => ({ offset: f.offset, transform: `translateY(${f.drop.toFixed(2)}px) scaleX(${f.x})` })), time);
    }
    // The shadow shrinks with the sheet, or a grey box would be left hanging under it.
    play(panel.querySelector('.csky-shade'), steps.map((f) => ({ offset: f.offset, opacity: Math.min(1, f.y), transform: `scale(${f.x}, ${f.y})` })), time);
    return main;
}

/** A star falls from the pill to the cord: it is what lets the sky down. */
function dropStar(at) {
    const star = document.createElement('span');
    star.className = 'csky-drop';
    star.style.left = `${at.centre}px`;
    star.style.top = `${at.pillBottom}px`;
    document.body.append(star);
    const fall = Math.max(8, at.top - at.pillBottom + 4);
    star.animate([
        { transform: 'translateY(-10px) scale(.3) rotate(0deg)', opacity: 0 },
        { transform: `translateY(${fall * 0.35}px) scale(1.1) rotate(70deg)`, opacity: 1, offset: 0.4 },
        { transform: `translateY(${fall}px) scale(1.7) rotate(160deg)`, opacity: 1, offset: 0.72 },
        { transform: `translateY(${fall}px) scale(3) rotate(220deg)`, opacity: 0 }
    ], { duration: 420, easing: 'ease-in' }).finished.catch(() => {}).finally(() => star.remove());
}

/** Resolves when the animation ends, is cancelled, or the browser forgets it (a hidden window). */
const ended = (animation, ms) => Promise.race([
    animation.finished.catch(() => {}),
    new Promise((done) => setTimeout(done, ms + 400))
]);

/** The crest and its ring wait, unseen and already painted, while the sheet is down. */
function readyCrest() {
    if (el('csky-flyer')) return;
    const crest = document.createElement('span');
    crest.id = 'csky-flyer';
    crest.className = 'csky-flyer';
    const ring = document.createElement('span');
    ring.id = 'csky-ring';
    ring.className = 'csky-ring';
    document.body.append(crest, ring);
}

/** The picked crest flies into the pill, which then shows the new class in a ring of light. */
async function flyCrest(gem, id) {
    const logo = el('header-class-selector-logo');
    const crest = el('csky-flyer');
    const ring = el('csky-ring');
    if (!gem || !logo || !crest || !ring) return;
    const a = gem.getBoundingClientRect();
    const b = logo.getBoundingClientRect();
    crest.textContent = gem.querySelector('span')?.textContent || gem.firstChild?.textContent || '';
    Object.assign(crest.style, { left: `${a.left}px`, top: `${a.top}px`, width: `${a.width}px`, height: `${a.height}px` });
    const dx = b.left + b.width / 2 - (a.left + a.width / 2);
    const dy = b.top + b.height / 2 - (a.top + a.height / 2);
    const end = Math.max(0.3, b.height / a.height);
    const steps = 24;
    const frames = Array.from({ length: steps + 1 }, (_, i) => {
        const t = i / steps;
        const e = t * t * (3 - 2 * t);
        const lift = Math.sin(Math.PI * t) * -26;
        const size = 1 + 0.35 * Math.sin(Math.PI * Math.min(1, t * 1.6)) * (1 - t) - (1 - end) * e;
        return { offset: t, transform: `translate(${(dx * e).toFixed(2)}px, ${(dy * e + lift).toFixed(2)}px) scale(${size.toFixed(3)}) rotate(${(Math.sin(Math.PI * t) * 14).toFixed(2)}deg)`, opacity: 1 };
    });
    const flight = crest.animate(frames, { duration: FLY_MS, easing: 'linear', fill: 'both' });
    await ended(flight, FLY_MS);
    syncPill({ id });
    flight.cancel();
    // The pill is as wide as the class name, so its logo has moved: the ring opens where it is now.
    const c = logo.getBoundingClientRect();
    ring.style.left = `${c.left + c.width / 2}px`;
    ring.style.top = `${c.top + c.height / 2}px`;
    const land = { duration: LAND_MS, easing: 'cubic-bezier(.22,1,.36,1)' };
    logo.animate([{ transform: 'scale(1.35)' }, { transform: 'none' }], land);
    await ended(ring.animate([{ transform: 'scale(.3)', opacity: 1 }, { transform: 'scale(1.9)', opacity: 0 }], land), LAND_MS);
}

// ---------------------------------------------------------------------------
// Open, close, choose
// ---------------------------------------------------------------------------

export const isClassSkyOpen = () => isOpen;

/** Lets the class change through (at the end of the motion, or at once if a hand comes first). */
function settle() {
    const change = waiting;
    waiting = null;
    change?.();
}

/** Live data or the header class changed while the sheet is down. */
export function refreshClassSky() {
    if (isOpen) paint();
}

export function openClassSky({ onPillSync } = {}) {
    const panel = panelEl();
    const pill = pillEl();
    if (!panel || !pill || isOpen) return;
    const owner = ++opening;
    settle();
    const at = measure();
    if (!at) {
        pill.setAttribute('aria-expanded', 'false');
        return;
    }
    if (onPillSync) syncPill = onPillSync;
    wire(panel);
    stopMotion();
    if (!panel.firstElementChild) panel.innerHTML = shellHtml();
    if (panel.parentElement !== document.body) document.body.append(panel);
    query = '';
    panel.classList.remove('hidden', 'is-leaving', 'is-picking');
    paint();
    place(at);
    borrowCord();
    readyCrest();
    const moving = !reduced();
    if (moving) panel.classList.add('is-arriving');
    if (moving && !lite()) dropStar(at);
    // No hover card may cover the open sheet (ui/questTips.js).
    pill.setAttribute('data-gtip-off', '');
    isOpen = true;
    pill.setAttribute('aria-expanded', 'true');
    const current = panel.querySelector('.csky-tile.is-current');
    const list = panel.querySelector('.csky-tiles');
    if (current && list) {
        const low = current.getBoundingClientRect().bottom - list.getBoundingClientRect().bottom;
        list.scrollTop = low > 0 ? low + 60 : 0;
    }

    playSound('cloud_3');
    if (!moving) {
        play(panel, [{ opacity: 0 }, { opacity: 1 }], { duration: 160 });
    } else {
        unfurl(false)?.finished.then(() => {
            // At rest nothing keeps a layer of its own.
            if (owner !== opening || !isOpen) return;
            stopMotion();
            panel.classList.remove('is-arriving');
        }).catch(() => {});
    }
    const coarse = window.matchMedia?.('(pointer: coarse)').matches;
    const find = panel.querySelector('.csky-find__input');
    (find && !coarse ? find : current || panel.querySelector('.csky-follow'))?.focus({ preventScroll: true });
    clearInterval(ticker);
    ticker = setInterval(refreshClassSky, 20000);
}

/** `after`: something still on its way (the crest); the page is left alone until it is home too. */
export function closeClassSky({ focusPill = false, after = null } = {}) {
    const panel = panelEl();
    const pill = pillEl();
    pill?.setAttribute('aria-expanded', 'false');
    pill?.removeAttribute('data-gtip-off');
    if (focusPill) pill?.focus({ preventScroll: true });
    if (!panel || !isOpen) return Promise.resolve();
    isOpen = false;
    const owner = ++opening;
    clearInterval(ticker);
    stopMotion();
    panel.classList.remove('is-arriving');
    panel.classList.add('is-leaving');
    const gone = reduced()
        ? play(panel, [{ opacity: 1 }, { opacity: 0 }], { duration: 130, fill: 'both' })
        : unfurl(true);
    return (gone ? ended(gone, CLOSE_MS) : Promise.resolve()).then(() => after).then(() => {
        if (isOpen || owner !== opening) return;
        panel.classList.add('hidden');
        panel.classList.remove('is-leaving', 'is-picking');
        stopMotion();
        settle();
    });
}

function pick(node) {
    const panel = panelEl();
    if (!isOpen || panel.classList.contains('is-picking')) return;
    const id = node.dataset.csId || null;
    panel.classList.add('is-picking');
    node.classList.add('is-picked');
    playSound('cloud_7');
    waiting = () => {
        state.setGlobalSelectedClass(id, true);
        syncPill();
    };
    const crest = reduced() ? null : flyCrest(node.querySelector('.csky-tile__gem, .csky-bead__gem'), id);
    closeClassSky({ focusPill: true, after: crest });
}

function toggleFollow() {
    const next = !state.get('classFollowSchedule');
    playSound('click');
    state.setClassFollowScheduleEnabled(next);
    waiting = null;
    syncPill();
    if (!next) return;
    waiting = async () => {
        try {
            const home = await import('../features/home.js');
            if (state.get('classFollowSchedule')) await home.runScheduleBasedClassSyncOnce();
        } finally {
            syncPill();
        }
    };
    // A beat to see the sun come out, then the sky goes home and the class follows.
    const owner = opening;
    setTimeout(() => { if (owner === opening && isOpen && state.get('classFollowSchedule')) closeClassSky({ focusPill: true }); }, reduced() ? 0 : 520);
}

// ---------------------------------------------------------------------------
// Hands and keys
// ---------------------------------------------------------------------------

const shownTiles = () => [...panelEl().querySelectorAll('.csky-tile:not([hidden])')];

function focusTile(tile) {
    tile?.focus({ preventScroll: true });
    tile?.scrollIntoView({ block: 'nearest' });
}

function onKey(e) {
    if (!isOpen) return;
    const panel = panelEl();
    if (e.key === 'Escape') {
        e.preventDefault();
        e.stopPropagation();
        closeClassSky({ focusPill: true });
        return;
    }
    if (!panel.contains(e.target)) return;
    const inFind = e.target.classList.contains('csky-find__input');
    const tiles = shownTiles();
    if (e.key === 'Enter' && inFind) {
        // Focus moves to the pill at once: this same Enter must not press it.
        e.preventDefault();
        if (query.trim() && tiles.length) pick(tiles[0]);
        return;
    }
    if (e.key === 'Tab') {
        // The sheet is the last thing in the page: Tab goes round inside it.
        const stops = [...panel.querySelectorAll('button:not([hidden]), input')];
        const edge = e.shiftKey ? stops[0] : stops.at(-1);
        if (e.target === edge) {
            e.preventDefault();
            (e.shiftKey ? stops.at(-1) : stops[0])?.focus();
        }
        return;
    }
    const arrows = ['ArrowDown', 'ArrowUp', 'ArrowLeft', 'ArrowRight', 'Home', 'End'];
    if (arrows.includes(e.key)) {
        if (inFind && !['ArrowDown', 'ArrowUp'].includes(e.key)) return;
        const at = tiles.indexOf(e.target);
        if (at < 0) {
            if (e.key === 'ArrowDown') { e.preventDefault(); focusTile(tiles[0]); }
            return;
        }
        e.preventDefault();
        const columns = +getComputedStyle(panel).getPropertyValue('--cs-cols') || 2;
        const to = gridStep(at, e.key, columns, tiles.length);
        if (to < 0) (panel.querySelector('.csky-find__input') || panel.querySelector('.csky-follow'))?.focus({ preventScroll: true });
        else focusTile(tiles[to]);
        return;
    }
    // Typing a few letters jumps to that class.
    if (!inFind && e.key.length === 1 && e.key !== ' ' && !e.ctrlKey && !e.metaKey && !e.altKey) {
        e.stopPropagation();
        const nowMs = Date.now();
        typed = { text: nowMs - typed.at < 900 ? typed.text + e.key : e.key, at: nowMs };
        const hit = typeAhead(tiles.map((t) => t.dataset.csFind), typed.text);
        if (hit >= 0) focusTile(tiles[hit]);
    }
}

function wire(panel) {
    if (wired) return;
    wired = true;
    panel.addEventListener('click', (e) => {
        if (e.target.closest('[data-cs-follow]')) { toggleFollow(); return; }
        const node = e.target.closest('[data-cs-id]');
        if (node) pick(node);
    });
    panel.addEventListener('input', (e) => {
        if (!e.target.classList.contains('csky-find__input')) return;
        query = e.target.value;
        filterTiles();
    });
    // Capture: the sheet answers its keys before the app's one-letter shortcuts (Q, W…) hear them.
    document.addEventListener('keydown', onKey, true);
    document.addEventListener('pointerdown', (e) => {
        // A hand on the page before the crest is home: what it touches must belong to the new class.
        if (!isOpen) { settle(); return; }
        if (panel.contains(e.target) || el('header-class-selector-wrap')?.contains(e.target)) return;
        closeClassSky();
    }, true);
    window.addEventListener('resize', () => {
        if (!isOpen) return;
        if (window.innerWidth < 1024) { closeClassSky(); return; }
        stopMotion();
        panel.classList.remove('is-arriving');
        const at = measure();
        paint();
        if (at) place(at);
    });
}

/** Laid out once out of sight while the browser is idle, so the first press pays for nothing. */
export function warmClassSky() {
    const panel = panelEl();
    if (!panel || isOpen || panel.firstElementChild || !panel.classList.contains('hidden')) return;
    panel.innerHTML = shellHtml();
    // Already in <body>, where it will open: moving it later would lay the whole page out again.
    document.body.append(panel);
    panel.style.visibility = 'hidden';
    panel.style.left = '-3000px';
    panel.classList.remove('hidden');
    paint();
    void panel.offsetHeight;
    panel.classList.add('hidden');
    panel.style.visibility = '';
}
