// ui/modals/prodigyHall.js: the Hall of Prodigies. Reads the year once, then walks from month to month without
// waiting. The drawing is ui/modals/prodigyHallView.js; who wins is features/heroRanking.js.
import '../../styles/prodigy_hall.css';
import * as state from '../../state.js';
import { playSound } from '../../audio.js';
import { prodigyYearSpan, readProdigyYear } from '../../features/prodigyYear.js';
import { monthKeyOf, yearMonths } from '../../features/prodigyYearCore.mjs';
import { showToast } from '../effects.js';
import { hideModal, showAnimatedModal } from './base.js';
import { prodigyAnnouncement, prodigyBayHtml, prodigyPictures, prodigyYearHtml } from './prodigyHallView.js';

const el = (id) => document.getElementById(id);
const calm = () => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
const lite = () => document.documentElement.dataset.wxLite === '1';
const pause = (ms) => new Promise((done) => setTimeout(done, ms));

let visit = 0;        // closing the hall, or opening it again, makes slower work of an earlier visit step aside
let hall = null;      // { classData, light, months, outcomes, at } of the hall on screen
let stride = null;    // the walk under way: { finish }
let steps = 0;        // the newest walk asked for
let opener = null;
let held = [];        // endless movements behind the hall, resting while it is open

/* ── pictures ────────────────────────────────────────────────────────────── */

const pictures = new Map(); // address -> { image, ready }; holding the image keeps it unpacked
function picture(src) {
    if (!src) return Promise.resolve();
    if (!pictures.has(src)) {
        const image = new Image();
        image.src = src;
        const ready = image.decode().catch(() => { pictures.delete(src); });
        pictures.set(src, { image, ready });
    }
    return pictures.get(src).ready;
}

/** Waits for pictures, but never longer than `ms`: a slow line must not hold the hall shut. */
const arrive = (srcs, ms) => Promise.race([Promise.all(srcs.map(picture)), pause(ms)]);

function bayPictures(month, withFaces = true) {
    const { land, bay, garland, stand, pillar, months } = prodigyPictures(month.month, hall.light);
    return [land, bay, garland, stand, pillar, months, ...(withFaces ? month.winners.map((w) => w.avatar).filter(Boolean) : [])];
}

/** The two months next door, once the hall is at rest. */
function readyNeighbours() {
    const mine = visit;
    const idle = window.requestIdleCallback || ((run) => setTimeout(run, 400));
    idle(() => {
        if (mine !== visit || !hall) return;
        const at = hall.months.findIndex((m) => m.key === hall.at);
        [hall.months[at - 1], hall.months[at + 1]].filter((m) => m && canVisit(m)).forEach((m) => bayPictures(m).forEach(picture));
    });
}

/* ── what one month shows ────────────────────────────────────────────────── */

const canVisit = (month) => ['crowned', 'empty', 'unread'].includes(month?.state);

// The app keeps the last three months of written work; about an older month it cannot say there was none.
function trialsKnown(month) {
    const from = new Date();
    from.setMonth(from.getMonth() - 3);
    return new Date(Number(month.key.slice(0, 4)), month.month, 1) >= from;
}

function sceneOf(month) {
    const outcome = hall.outcomes.get(month.key);
    const crownsById = new Map();
    const inventoryById = new Map();
    const scores = state.get('allStudentScores') || [];
    month.winners.forEach((winner) => {
        crownsById.set(winner.id, hall.months.filter((m) => m.winners.some((w) => w.id === winner.id)).map((m) => ({ name: m.name, isHere: m.key === month.key })));
        inventoryById.set(winner.id, scores.find((score) => score.id === winner.id)?.inventory || []);
    });
    let variant = 'crowned';
    if (month.state === 'live') variant = 'new-year';
    else if (month.state === 'unread') variant = 'unread';
    else if (month.state === 'empty') variant = outcome?.quiet ? 'quiet' : 'no-stars';
    return {
        month, variant, light: hall.light, winners: month.winners, ranked: outcome?.ranked || [], logs: outcome?.logs || [],
        crownsById, inventoryById, growth: hall.classData?.questLevel === 'Pre-Junior', trialsKnown: trialsKnown(month)
    };
}

function bayElement(scene) {
    const box = document.createElement('div');
    box.innerHTML = prodigyBayHtml(scene);
    return box.firstElementChild;
}

function drawChrome() {
    const at = hall.months.findIndex((m) => m.key === hall.at);
    const sides = [['prodigy-prev-btn', hall.months[at - 1], 'Earlier month'], ['prodigy-next-btn', hall.months[at + 1], 'Later month']];
    sides.forEach(([id, month, word]) => {
        const button = el(id);
        const open = canVisit(month);
        button.setAttribute('aria-disabled', String(!open));
        button.querySelector('span').textContent = open ? month.short : '';
        button.setAttribute('aria-label', open ? `${word}: ${month.label}` : `No ${word.toLowerCase()}`);
    });
}

function drawYear() {
    const strip = el('prodigy-year-strip');
    strip.innerHTML = prodigyYearHtml(hall.months, { currentKey: hall.at, light: hall.light });
    strip.classList.toggle('is-many', hall.months.length > 10);
    markHere(false);
}

/** Moves the glow along the year without drawing it again, so the pressed window keeps the keyboard's place. */
function markHere(smooth = true) {
    const strip = el('prodigy-year-strip');
    strip.querySelectorAll('.pgy-mini').forEach((mini) => {
        const here = mini.dataset.prodigyMonth === hall.at;
        mini.classList.toggle('is-here', here);
        if (here) mini.setAttribute('aria-current', 'true'); else mini.removeAttribute('aria-current');
        if (!here || strip.scrollWidth <= strip.clientWidth) return;
        strip.scrollTo({ left: mini.parentElement.offsetLeft - (strip.clientWidth - mini.offsetWidth) / 2, behavior: smooth && !calm() ? 'smooth' : 'auto' });
    });
}

/* ── walking ─────────────────────────────────────────────────────────────── */

async function walkTo(key) {
    const month = hall?.months.find((m) => m.key === key);
    if (!canVisit(month) || key === hall.at) return;
    const mine = visit;
    const step = ++steps;
    const forward = key > hall.at;
    hall.at = key;
    playSound('click');
    markHere();
    drawChrome();
    stride?.finish();
    await arrive(bayPictures(month), 1500);
    if (mine !== visit || step !== steps) return;

    const walk = el('prodigy-content');
    const from = walk.querySelector('.pgy-bay');
    const to = bayElement(sceneOf(month));
    to.classList.add('is-arriving');
    walk.append(to);
    el('prodigy-say').textContent = prodigyAnnouncement(sceneOf(month));
    const settle = () => { from?.remove(); to.classList.remove('is-arriving'); readyNeighbours(); };
    if (calm() || !to.animate) {
        to.animate?.([{ opacity: 0 }, { opacity: 1 }], { duration: 200 });
        settle();
        return;
    }
    const way = forward ? 1 : -1;
    const timing = { duration: lite() ? 720 : 1050, easing: 'cubic-bezier(0.6, 0.02, 0.2, 1)', fill: 'both' };
    const slide = (node, a, b) => node?.animate([{ transform: `translate3d(${a}%, 0, 0)` }, { transform: `translate3d(${b}%, 0, 0)` }], timing);
    const pillar = document.createElement('img');
    pillar.className = 'pgy-pillar';
    pillar.alt = '';
    pillar.src = prodigyPictures(month.month, hall.light).pillar;
    walk.append(pillar);
    el('prodigy-modal').classList.add('is-walking');
    // Both wait just outside while they are painted, so the walk itself is one smooth movement.
    pillar.style.transform = 'translate3d(-200%, 0, 0)';
    to.style.transform = `translate3d(${100 * way}%, 0, 0)`;
    let moves = [];
    let over = false;
    const finish = () => {
        if (over) return;
        over = true;
        stride = null;
        pillar.remove();
        el('prodigy-modal').classList.remove('is-walking');
        moves.forEach((move) => move?.cancel());
        to.style.transform = '';
        settle();
    };
    stride = { finish };
    await new Promise((painted) => requestAnimationFrame(() => requestAnimationFrame(painted)));
    if (over) return;
    const width = walk.clientWidth;
    moves = [
        slide(from, 0, -100 * way), slide(to, 100 * way, 0),
        // The pillar is nearer than the wall, so it crosses faster, and hides the place where the two bays meet.
        pillar.animate([{ transform: `translate3d(${way > 0 ? width : 0}px, 0, 0) translateX(-50%)` }, { transform: `translate3d(${way > 0 ? 0 : width}px, 0, 0) translateX(-50%)` }], timing)
    ];
    // The land is far away: it hardly moves while the arch passes in front of it.
    if (!lite()) moves.push(slide(from?.querySelector('.pgy-land'), 0, 16 * way), slide(to.querySelector('.pgy-land'), -16 * way, 0));
    moves[1].finished.then(finish, () => {});
}

function stepBy(way) {
    const at = hall?.months.findIndex((m) => m.key === hall.at) ?? -1;
    const next = at < 0 ? null : hall.months[at + way];
    if (canVisit(next)) walkTo(next.key);
}

/* ── opening and closing ─────────────────────────────────────────────────── */

const classNow = () => {
    const id = state.get('globalSelectedClassId');
    return id ? (state.get('allTeachersClasses') || []).find((c) => c.id === id) || null : null;
};

export async function openProdigyModal() {
    const classData = classNow();
    if (!classData) { showToast('Choose a class from the header first.', 'info'); return; }
    const modal = el('prodigy-modal');
    if (!modal) return;
    bind(modal);
    if (modal.classList.contains('hidden')) opener = document.activeElement;
    showAnimatedModal('prodigy-modal');
    rest(modal);
    el('prodigy-close-btn')?.focus({ preventScroll: true });
    await fillHall(modal, classData);
}

async function fillHall(modal, classData) {
    const mine = ++visit;
    stride?.finish();
    const { start, latest, end } = prodigyYearSpan();
    const months = yearMonths({ start, latest, end });
    const firstKey = monthKeyOf(latest || start);
    const first = months.find((m) => m.key === firstKey) || { key: firstKey, month: (latest || start).getMonth(), name: '', label: '', winners: [] };
    hall = { classData, light: document.documentElement.dataset.wxLight || 'day', months, outcomes: new Map(), at: firstKey };
    el('prodigy-class').textContent = classData.name || '';
    el('prodigy-say').textContent = '';
    modal.classList.remove('is-ready');
    modal.classList.toggle('is-growth', classData.questLevel === 'Pre-Junior');
    const walk = el('prodigy-content');
    walk.replaceChildren();
    el('prodigy-year-strip').replaceChildren();
    ['prodigy-prev-btn', 'prodigy-next-btn'].forEach((id) => el(id).setAttribute('aria-disabled', 'true'));

    // The arch of the newest month opens as soon as it is painted, while the year is still being read.
    const reading = latest ? readProdigyYear(classData.id) : Promise.resolve(new Map());
    reading.catch(() => {});
    await arrive(bayPictures(first, false), 2500);
    if (mine !== visit) return;
    walk.append(bayElement({ month: first, variant: 'loading', light: hall.light, winners: [] }));
    modal.classList.add('is-ready');

    const outcomes = await reading;
    if (mine !== visit) return;
    hall.outcomes = outcomes;
    hall.months = yearMonths({ start, latest, end, outcomes });
    const month = hall.months.find((m) => m.key === firstKey) || first;
    await arrive(month.winners.map((w) => w.avatar).filter(Boolean), 1200);
    if (mine !== visit) return;
    const scene = sceneOf(month);
    const bay = bayElement(scene);
    // The view and the arch stay as they stand; only the frame and the story are new.
    const shown = walk.querySelector('.pgy-bay');
    shown.dataset.variant = scene.variant;
    shown.querySelector('.pgy-stands').replaceWith(bay.querySelector('.pgy-stands'));
    shown.querySelector('.pgy-story').replaceWith(bay.querySelector('.pgy-story'));
    shown.classList.add('is-crowning');
    el('prodigy-say').textContent = prodigyAnnouncement(scene);
    drawYear();
    drawChrome();
    readyNeighbours();
}

async function readAgain(button) {
    const modal = el('prodigy-modal');
    const key = hall?.at;
    button.setAttribute('aria-busy', 'true');
    const mine = visit;
    const outcomes = await readProdigyYear(hall.classData.id).catch(() => null);
    if (mine !== visit || !outcomes) return;
    const { start, latest, end } = prodigyYearSpan();
    hall.outcomes = outcomes;
    hall.months = yearMonths({ start, latest, end, outcomes });
    const month = hall.months.find((m) => m.key === hall.at);
    drawYear();
    drawChrome();
    if (key !== hall.at) return;
    stride?.finish();
    el('prodigy-content').replaceChildren(bayElement(sceneOf(month)));
    el('prodigy-say').textContent = prodigyAnnouncement(sceneOf(month));
    if (!modal.contains(document.activeElement)) el('prodigy-close-btn').focus({ preventScroll: true });
}

function closeHall() {
    visit += 1;
    hideModal('prodigy-modal');
}

/** Whichever way the hall was closed: nothing goes on behind it, and the room outside wakes up. */
function leave() {
    visit += 1;
    stride?.finish();
    hall = null;
    pictures.clear();
    el('prodigy-content').replaceChildren();
    held.forEach((animation) => { if (animation.playState === 'paused') animation.play(); });
    held = [];
    if (opener?.isConnected && (!document.activeElement || document.activeElement === document.body || el('prodigy-modal').contains(document.activeElement))) opener.focus({ preventScroll: true });
    opener = null;
}

/** Endless movements behind the hall rest while it covers them (weak computers). */
function rest(modal) {
    if (held.length || typeof document.getAnimations !== 'function') return;
    const notices = el('toast-container');
    held = document.getAnimations().filter((animation) => {
        if (animation.playState !== 'running' || animation.effect?.getTiming?.().iterations !== Infinity) return false;
        const target = animation.effect.target;
        return target && !modal.contains(target) && !notices?.contains(target);
    });
    held.forEach((animation) => animation.pause());
}

/* ── presses, keys and swipes ────────────────────────────────────────────── */

function onKey(event) {
    const modal = el('prodigy-modal');
    if (!modal || modal.classList.contains('hidden') || event.defaultPrevented) return;
    // Something opened on top of the hall (a hero's own page, a question) answers for itself.
    if (document.activeElement && document.activeElement !== document.body && !modal.contains(document.activeElement)) return;
    if (event.key === 'Escape') {
        event.preventDefault();
        event.stopPropagation();
        closeHall();
    } else if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
        event.preventDefault();
        stepBy(event.key === 'ArrowRight' ? 1 : -1);
    } else if (event.key === 'Tab') {
        const stops = [...modal.querySelectorAll('button, .pgy-paper')].filter((b) => b.offsetParent && b.getAttribute('aria-disabled') !== 'true');
        const edge = event.shiftKey ? stops[0] : stops[stops.length - 1];
        if (stops.length && (document.activeElement === edge || !modal.contains(document.activeElement))) {
            event.preventDefault();
            (event.shiftKey ? stops[stops.length - 1] : stops[0]).focus();
        }
    }
}

function bind(modal) {
    if (modal.dataset.pgyBound) return;
    modal.dataset.pgyBound = '1';
    modal.addEventListener('click', (event) => {
        const pressed = (selector) => event.target.closest(selector);
        if (pressed('#prodigy-close-btn')) { closeHall(); return; }
        if (pressed('#prodigy-prev-btn')) { stepBy(-1); return; }
        if (pressed('#prodigy-next-btn')) { stepBy(1); return; }
        const retry = pressed('[data-prodigy-retry]');
        if (retry) { if (retry.getAttribute('aria-busy') !== 'true') readAgain(retry); return; }
        const mini = pressed('[data-prodigy-month]');
        if (mini) walkTo(mini.dataset.prodigyMonth);
    });
    let touch = null;
    const walk = el('prodigy-content');
    walk.addEventListener('touchstart', (event) => { touch = event.touches.length === 1 ? { x: event.touches[0].clientX, y: event.touches[0].clientY } : null; }, { passive: true });
    walk.addEventListener('touchend', (event) => {
        if (!touch) return;
        const dx = event.changedTouches[0].clientX - touch.x;
        const dy = event.changedTouches[0].clientY - touch.y;
        touch = null;
        if (Math.abs(dx) > 60 && Math.abs(dx) > Math.abs(dy) * 1.8) stepBy(dx < 0 ? 1 : -1);
    }, { passive: true });
    document.addEventListener('keydown', onKey);
    // The class can change while the hall is open (the Wand, the timetable): the hall follows it.
    window.addEventListener('gcq:class-selected', () => {
        if (modal.classList.contains('hidden') || !hall) return;
        const next = classNow();
        if (!next) closeHall();
        else if (next.id !== hall.classData.id) fillHall(modal, next);
    });
    new MutationObserver(() => { if (modal.classList.contains('hidden') && (hall || held.length)) leave(); })
        .observe(modal, { attributes: true, attributeFilter: ['class'] });
}
