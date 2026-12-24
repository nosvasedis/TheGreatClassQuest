// /ui/modals/hallOfHeroes.js
// The Hall of Heroes: the inside of the castle at the end of the diary's trail. This file counts the
// year's crowns, opens the doors and answers presses; the drawing is ui/modals/hallOfHeroesView.mjs.
import '../../styles/hall_of_heroes.css';
import * as state from '../../state.js';
import * as utils from '../../utils.js';
import { db, doc, writeBatch } from '../../firebase.js';
import { HERO_CLASSES } from '../../features/heroClasses.js';
import { getYearLegendContextFromState, getYearScopedHeroOfDayWins } from '../../utils/yearLegend.js';
import { getSchoolYearStartMonthDate, withActiveScoreYear } from '../../utils/schoolYear.js';
import { canUseFeature } from '../../utils/subscription.js';
import { PUBLIC_DATA_PATH } from '../../utils/tenant.mjs';
import { detectLowPowerTier } from '../../utils/devicePerformance.mjs';
import { showToast } from '../effects.js';
import { showAnimatedModal, hideModal } from './base.js';
import { buildHallOfHeroesHtml, heroNearHtml, sortHallRows, tallyCrowns } from './hallOfHeroesView.mjs';

const tierOf = (wins) => utils.getHeroLegendTierInfo(wins);
const calm = () => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
const el = (id) => document.getElementById(id);

let visit = 0;            // a later opening (or another class) makes an earlier, slower one step aside
let hall = null;          // { rows, order, options } of the hall on screen
let near = '';            // the hero whose window is up close
let doorTimer = 0;

export async function openHallOfHeroes() {
    const classId = state.get('globalSelectedClassId');
    if (!classId) { showToast('Choose a class from the header first!', 'info'); return; }
    const modal = el('history-modal');
    if (!modal) return;
    bind(modal);
    modal.classList.add('is-hoh');
    modal.classList.toggle('is-lite', detectLowPowerTier());
    leaveNear(false);
    showAnimatedModal('history-modal');
    el('history-modal-close-btn')?.focus({ preventScroll: true });
    await fillHall(modal, classId);
}

/* ─── counting the crowns ──────────────────────────────────────────────────── */

async function loadYearPages(classId) {
    const { fetchAdventureLogsForMonth } = await import('../../db/queries.js');
    const now = new Date();
    const month = getSchoolYearStartMonthDate(state.getActiveSchoolYearStartDate(), state.getActiveSchoolYearKey())
        || new Date(now.getFullYear(), now.getMonth(), 1);
    const wanted = [];
    for (; month <= now; month.setMonth(month.getMonth() + 1)) wanted.push([month.getFullYear(), month.getMonth() + 1]);
    return (await Promise.all(wanted.map(([y, m]) => fetchAdventureLogsForMonth(classId, y, m, { throwOnError: true })))).flat();
}

async function countHall(classId) {
    const students = (state.get('allStudents') || []).filter((s) => s.classId === classId);
    const logs = await loadYearPages(classId);
    const { byId, elsewhere } = tallyCrowns(logs, students, (log) => utils.parseDDMMYYYY(log.date));
    const scores = new Map((state.get('allStudentScores') || []).map((score) => [score.id, score]));
    const year = getYearLegendContextFromState(state);
    const rows = sortHallRows(students.map((student) => {
        const crowns = byId.get(student.id);
        const tier = tierOf(crowns.length);
        return {
            student, crowns, tier,
            wins: crowns.length,
            storedWins: getYearScopedHeroOfDayWins(scores.get(student.id), year),
            latestDate: crowns[0]?.date || null,
            nextThreshold: tier.nextThreshold
        };
    }));
    return { rows, elsewhere, crownCount: logs.length };
}

/** The Market reads its discount from the child's score record: keep that count true to the diary. */
async function syncHeroLegendWins(rows) {
    const updates = rows.filter((row) => row.wins !== row.storedWins);
    // Without a connection the pages come from this computer's copy, which may be missing some.
    if (!updates.length || navigator.onLine === false) return;
    const yearKey = state.getActiveSchoolYearKey();
    const fields = (row) => ({ heroOfDayWins: row.wins, ...(yearKey ? { heroOfDayWinsYearKey: yearKey } : {}) });
    const batch = writeBatch(db);
    updates.forEach((row) => {
        batch.set(doc(db, `${PUBLIC_DATA_PATH}/student_scores`, row.student.id), yearKey ? withActiveScoreYear(fields(row), yearKey) : fields(row), { merge: true });
    });
    await batch.commit();

    const changed = new Map(updates.map((row) => [row.student.id, fields(row)]));
    const scores = (state.get('allStudentScores') || []).map((score) => {
        const next = changed.get(score.id);
        changed.delete(score.id);
        return next ? { ...score, ...next } : score;
    });
    changed.forEach((next, id) => scores.push({ id, ...next }));
    state.setAllStudentScores(scores);
}

/* ─── the doors and the hall ───────────────────────────────────────────────── */

async function fillHall(modal, classId) {
    const mine = ++visit;
    clearTimeout(doorTimer);
    const classData = (state.get('allSchoolClasses') || []).find((c) => c.id === classId)
        || (state.get('allTeachersClasses') || []).find((c) => c.id === classId);
    const content = el('history-modal-content');
    const say = modal.querySelector('.hoh-doors__say');
    modal.classList.remove('is-open', 'is-ajar', 'is-stuck');
    el('history-modal-title').textContent = 'Hall of Heroes';
    el('history-modal-subtitle').textContent = `${classData?.name || 'Class'} · Heroes of the Day, this school year`;
    content.innerHTML = '';
    content.setAttribute('aria-busy', 'true');
    say.textContent = 'Opening the Hall…';
    hall = null;

    const entered = new Promise((done) => setTimeout(done, calm() ? 0 : 380));
    let counted;
    try {
        counted = await countHall(classId);
    } catch (error) {
        if (mine !== visit) return;
        console.error('Hall of Heroes could not be read:', error);
        content.removeAttribute('aria-busy');
        say.textContent = 'The doors are stuck. The crowns could not be read.';
        modal.classList.add('is-stuck');
        modal.querySelector('[data-hoh-retry]')?.focus({ preventScroll: true });
        return;
    }
    if (mine !== visit) return;

    const options = { early: classData?.questLevel === 'Pre-Junior', elsewhere: counted.elsewhere, icons: HERO_CLASSES, tierOf };
    content.innerHTML = buildHallOfHeroesHtml(counted.rows, counted.crownCount, options);
    content.scrollTop = 0;
    content.removeAttribute('aria-busy');
    const order = [...content.querySelectorAll('.hoh-hero')].map((b) => b.dataset.hohHero);
    hall = { rows: new Map(counted.rows.map((r) => [r.student.id, r])), order, options };
    syncHeroLegendWins(counted.rows).catch((error) => console.warn('Hall of Heroes: the crown count was not saved.', error));

    // The first pictures are ready before the doors move, so no face pops in behind them.
    const faces = [...content.querySelectorAll('.hoh-face img')].slice(0, 8);
    await Promise.all([entered, Promise.race([Promise.all(faces.map((img) => img.decode?.().catch(() => {}))), new Promise((done) => setTimeout(done, 700))])]);
    if (mine !== visit) return;
    modal.classList.add('is-ajar');
    doorTimer = setTimeout(() => modal.classList.add('is-open'), calm() ? 0 : 950);
}

function closeHall() {
    visit += 1;
    clearTimeout(doorTimer);
    hideModal('history-modal');
    el('hall-of-heroes-btn')?.focus({ preventScroll: true });
}

/* ─── one hero, up close ───────────────────────────────────────────────────── */

const heroButton = (id) => el('history-modal-content')?.querySelector(`.hoh-hero[data-hoh-hero="${CSS.escape(id)}"]`);

function goNear(id, { step = 0 } = {}) {
    const row = hall?.rows.get(id);
    const layer = el('hoh-near');
    if (!row || !layer) return;
    const from = step ? null : heroButton(id)?.querySelector('.hoh-window')?.getBoundingClientRect();
    near = id;
    layer.innerHTML = heroNearHtml(row, { ...hall.options, canOpenPages: canUseFeature('adventureLog'), many: hall.order.length > 1 });
    layer.hidden = false;
    layer.classList.remove('is-leaving', 'is-stepping', 'is-back');
    void layer.offsetWidth;
    layer.classList.toggle('is-stepping', step !== 0);
    layer.classList.toggle('is-back', step < 0);
    const big = layer.querySelector('.hoh-window');
    const to = big.getBoundingClientRect();
    if (from?.width && to.width) {
        big.style.setProperty('--from-x', `${Math.round(from.left + from.width / 2 - to.left - to.width / 2)}px`);
        big.style.setProperty('--from-y', `${Math.round(from.top + from.height / 2 - to.top - to.height / 2)}px`);
        big.style.setProperty('--from-s', (from.width / to.width).toFixed(3));
    }
    el('history-modal-content').setAttribute('aria-hidden', 'true'); // not inert: that restyles every window on the wall
    layer.querySelector(step ? `[data-hoh-step="${step}"]` : '[data-hoh-back]')?.focus({ preventScroll: true });
}

function leaveNear(animated = true) {
    const layer = el('hoh-near');
    const id = near;
    near = '';
    const content = el('history-modal-content');
    content?.removeAttribute('aria-hidden');
    if (!layer || layer.hidden) return;
    const done = () => { if (!near) { layer.hidden = true; layer.innerHTML = ''; layer.classList.remove('is-leaving'); } };
    if (!animated || calm()) { done(); return; }
    layer.classList.add('is-leaving');
    setTimeout(done, 200);
    const back = heroButton(id);
    back?.scrollIntoView({ block: 'nearest' });
    back?.focus({ preventScroll: true });
}

function stepNear(way) {
    const at = hall?.order.indexOf(near) ?? -1;
    if (at < 0) return;
    goNear(hall.order[(at + way + hall.order.length) % hall.order.length], { step: way });
}

async function openPage(button) {
    const { hohPage, month } = button.dataset;
    closeHall();
    const { openDiaryPage } = await import('../tabs/log.js');
    await openDiaryPage(hohPage, month);
}

function onKey(event) {
    const modal = el('history-modal');
    if (!modal || modal.classList.contains('hidden') || event.defaultPrevented) return;
    if (event.key === 'Escape') {
        event.preventDefault();
        event.stopPropagation();
        if (near) leaveNear(); else closeHall();
    } else if (near && (event.key === 'ArrowLeft' || event.key === 'ArrowRight')) {
        event.preventDefault();
        stepNear(event.key === 'ArrowRight' ? 1 : -1);
    } else if (event.key === 'Tab') {
        const stops = [...modal.querySelectorAll(near ? '#hoh-near button, #history-modal-close-btn' : 'button')].filter((b) => b.offsetParent);
        const end = event.shiftKey ? stops[0] : stops[stops.length - 1];
        if (stops.length && (document.activeElement === end || !modal.contains(document.activeElement))) {
            event.preventDefault();
            (event.shiftKey ? stops[stops.length - 1] : stops[0]).focus();
        }
    }
}

function bind(modal) {
    if (modal.dataset.hohBound) return;
    modal.dataset.hohBound = '1';
    modal.addEventListener('click', (event) => {
        const pressed = (selector) => event.target.closest(selector);
        if (pressed('#history-modal-close-btn')) { visit += 1; el('hall-of-heroes-btn')?.focus({ preventScroll: true }); return; }
        if (pressed('[data-hoh-retry]')) { fillHall(modal, state.get('globalSelectedClassId')); return; }
        if (pressed('[data-hoh-back]')) { leaveNear(); return; }
        const step = pressed('[data-hoh-step]');
        if (step) { stepNear(Number(step.dataset.hohStep)); return; }
        const page = pressed('[data-hoh-page]');
        if (page) { openPage(page); return; }
        const hero = pressed('[data-hoh-hero]');
        if (hero) { goNear(hero.dataset.hohHero); return; }
        if (event.target.id === 'hoh-near') leaveNear();
    });
    document.addEventListener('keydown', onKey);
}
