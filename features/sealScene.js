// features/sealScene.js — the full-screen Hero Seals scene: the pressing of new seals, one hero at a time, and
// the class's own page (this month's road, who is one step away, every Seal Book).
// Markup: sealSceneView.mjs. Loaded only when opened. The pressing is one short run of transforms per seal;
// a press on the sheet (or a weak computer, or reduced motion) shows every seal at once.
import '../styles/hero_seals.css';
import '../styles/seal_scene.css';
import * as state from '../state.js';
import * as utils from '../utils.js';
import { takeStage } from '../ui/awardStage.mjs';
import { detectLowPowerTier } from '../utils/devicePerformance.mjs';
import { quietly } from '../utils/runtimeMetrics.js';
import { PERSONAL_SLOTS, SHARED_SEALS, buildSealBookView } from './heroSealsCore.mjs';
import { sealsWithinReach } from './sealProgressCore.mjs';
import { sealStones, sealsOnRoad, starsByDay } from './sealRoadCore.mjs';
import { classSheetHtml, pressingSheetHtml, sealSceneHtml } from './sealSceneView.mjs';

const LITE = (() => { try { return detectLowPowerTier(); } catch { return false; } })();
const reduced = () => Boolean(window.matchMedia?.('(prefers-reduced-motion: reduce)').matches);
/** The longest a scene may keep others waiting. */
const STAGE_MS = 10 * 60 * 1000;

/** Every book holds this many, also one that has not been laid out yet. */
const FULL_BOOK = SHARED_SEALS.length + PERSONAL_SLOTS.length;

let scene = null;

function sound(name) {
    import('../audio.js').then(({ playSound }) => playSound(name)).catch(quietly('features/sealScene.js'));
}

function close({ restore = true } = {}) {
    if (!scene) return;
    const { host, leave, trigger, onKey } = scene;
    scene.run += 1;
    scene = null;
    document.removeEventListener('keydown', onKey, true);
    host.classList.remove('is-in');
    host.inert = true;
    leave();
    if (restore && trigger?.isConnected) trigger.focus({ preventScroll: true });
    setTimeout(() => host.remove(), 320);
}

function openBook(studentId, seal = '') {
    close({ restore: false });
    import('../ui/modals/studentAnalytics.js').then((m) => m.openStudentAnalyticsModal(studentId, null, { tab: 'seals', seal })).catch(quietly('features/sealScene.js'));
}

/** Lays the desk with one sheet on it. `onClick` gets every press that is not a close. */
function open(body, { label, onClick, onStep = null }) {
    close({ restore: false });
    const host = document.createElement('div');
    host.className = `ssc${LITE ? ' ssc--lite' : ''}`;
    host.innerHTML = sealSceneHtml(body, { label });
    const onKey = (event) => {
        if (event.key === 'Escape') { event.preventDefault(); event.stopPropagation(); close(); return; }
        const step = { ArrowLeft: -1, ArrowRight: 1 }[event.key];
        if (step && onStep) { event.preventDefault(); event.stopPropagation(); onStep(step); return; }
        if (event.key !== 'Tab') return;
        const stops = [...host.querySelectorAll('button:not([disabled])')].filter((el) => el.offsetParent !== null);
        const at = stops.indexOf(document.activeElement);
        const next = event.shiftKey ? (at <= 0 ? stops.length - 1 : at - 1) : (at === stops.length - 1 ? 0 : at + 1);
        event.preventDefault();
        stops[next]?.focus();
    };
    host.addEventListener('click', (event) => {
        if (event.target.closest('[data-ssc-close]')) { close(); return; }
        const book = event.target.closest('[data-ssc-book]');
        if (book) { openBook(book.dataset.sscBook, book.dataset.sscSeal); return; }
        onClick?.(event);
    });
    scene = { host, leave: takeStage(STAGE_MS), trigger: document.activeElement, onKey, run: 0 };
    document.addEventListener('keydown', onKey, true);
    document.body.appendChild(host);
    requestAnimationFrame(() => requestAnimationFrame(() => host.classList.add('is-in')));
    return host;
}

// ─── The pressing ────────────────────────────────────────────────────────────

const wait = (ms) => new Promise((resolve) => { setTimeout(resolve, ms); });

/** Presses every seal of the sheet in turn. Any newer run (another hero, a skip, closing) ends this one. */
async function press(host) {
    const mine = scene;
    const run = ++mine.run;
    const alive = () => scene === mine && mine.run === run;
    const marks = [...host.querySelectorAll('[data-press]')];
    const stamp = host.querySelector('[data-ssc-stamp]');
    if (reduced() || LITE) { finish(host); return; }
    // Every picture first: the wax must be there the moment the stamp lifts.
    await Promise.race([Promise.all([...host.querySelectorAll('.ssc-press img')].map((img) => img.decode().catch(() => {}))), wait(700)]);
    await wait(260);
    const beat = Math.max(330, Math.min(720, 3600 / marks.length));
    let from = null;
    for (const mark of marks) {
        if (!alive()) return;
        const sheet = host.querySelector('.ssc-press');
        mark.scrollIntoView({ block: 'nearest' });
        const box = sheet.getBoundingClientRect();
        const spot = mark.querySelector('.ssc-mark__spot').getBoundingClientRect();
        const size = spot.width * 0.92;
        stamp.style.width = `${size}px`;
        // The die's face lies near the foot of the stamp's picture.
        const x = spot.left + spot.width / 2 - box.left - size / 2;
        const y = spot.top + spot.height / 2 - box.top - size * (450 / 280) * 0.86;
        const at = (dx, dy, turn = 0, squash = 1) => `translate3d(${(x + dx).toFixed(1)}px, ${(y + dy).toFixed(1)}px, 0) rotate(${turn}deg) scaleY(${squash})`;
        const start = from || { transform: at(120, -260, 16), opacity: 0 };
        const move = stamp.animate([
            { ...start, easing: 'cubic-bezier(0.3, 0.6, 0.3, 1)' },
            { transform: at(8, -spot.height * 0.62, 5), opacity: 1, offset: 0.46, easing: 'cubic-bezier(0.7, 0, 0.9, 0.6)' },
            { transform: at(0, 0, 0, 0.97), opacity: 1, offset: 0.66 },
            { transform: at(0, 0, 0, 0.97), opacity: 1, offset: 0.78, easing: 'cubic-bezier(0.2, 0.7, 0.3, 1)' },
            { transform: at(10, -spot.height * 0.5, 5), opacity: 1 }
        ], { duration: beat, fill: 'forwards' });
        from = { transform: at(10, -spot.height * 0.5, 5), opacity: 1 };
        await wait(beat * 0.68);
        if (!alive()) { move.cancel(); return; }
        mark.classList.add('is-pressed');
        sheet.animate([{ transform: 'none' }, { transform: 'translateY(3px)' }, { transform: 'none' }], { duration: 170, easing: 'ease-out' });
        sound('click');
        await wait(beat * 0.34);
    }
    if (!alive()) return;
    stamp.animate([from, { transform: `${from.transform} translate(90px, -190px) rotate(14deg)`, opacity: 0 }], { duration: 420, easing: 'cubic-bezier(0.5, 0, 0.8, 0.5)', fill: 'forwards' });
    finish(host);
    sound('magic_chime');
}

function finish(host) {
    host.querySelectorAll('[data-press]').forEach((mark) => mark.classList.add('is-pressed'));
    host.querySelector('.ssc-press')?.classList.add('is-told');
}

/** `groups` is collectNewSeals(): one sheet for each hero, in that order. */
export function openSealPressing(groups) {
    if (!groups?.length) return;
    let at = 0;
    let host = null;
    const seen = new Set();
    const show = (next) => {
        if (next < 0 || next >= groups.length || !scene) return;
        at = next;
        const sheet = host.querySelector('[data-ssc-sheet]');
        sheet.innerHTML = pressingSheetHtml(groups, at);
        sheet.scrollTop = 0;
        sheet.querySelector('.ssc-rail [aria-current="true"]')?.scrollIntoView({ block: 'nearest', inline: 'center' });
        sheet.querySelector('.ssc-btn--wax')?.focus({ preventScroll: true });
        if (seen.has(at)) { scene.run += 1; finish(host); return; }
        seen.add(at);
        press(host);
    };
    host = open(pressingSheetHtml(groups, 0), {
        label: 'New Hero Seals',
        onStep: (step) => show(at + step),
        onClick: (event) => {
            const hero = event.target.closest('[data-ssc-hero]');
            if (hero) { show(Number(hero.dataset.sscHero)); return; }
            // A press anywhere on the sheet: no more waiting.
            if (!host.querySelector('.ssc-press.is-told')) {
                scene.run += 1;
                host.querySelector('[data-ssc-stamp]')?.getAnimations().forEach((a) => a.cancel());
                finish(host);
            }
        }
    });
    show(0);
}

// ─── The class ───────────────────────────────────────────────────────────────

/** Everything the class's page shows, from what the app already holds. */
async function classModel(classId) {
    const { getClassQuestProgressData } = await import('./worldMap.js');
    const { getSealOutlook } = await import('./heroSeals.js');
    const own = (state.get('allTeachersClasses') || []).some((c) => c.id === classId);
    const classData = (state.get('allSchoolClasses') || []).find((c) => c.id === classId)
        || (state.get('allTeachersClasses') || []).find((c) => c.id === classId);
    if (!classData) return null;
    const students = (state.get('allStudents') || []).filter((s) => s.classId === classId && s.enrollmentStatus !== 'inactive')
        .sort((a, b) => String(a.name).localeCompare(String(b.name)));
    const scores = new Map((state.get('allStudentScores') || []).map((s) => [s.id, s]));
    const { reach } = getClassQuestProgressData(classData, students, [...scores.values()]);
    const now = new Date();
    const onRoad = sealsOnRoad({
        students,
        scoreOf: (id) => scores.get(id),
        days: starsByDay((state.get('allAwardLogs') || []).filter((l) => l.classId === classId)),
        reach,
        monthKey: utils.getLocalIsoDateString(now).slice(0, 7)
    });
    const stones = sealStones(onRoad, window.innerWidth < 760 ? 15 : 5);
    return {
        name: classData.name || 'Class',
        logo: classData.logo || '',
        month: now.toLocaleString('en-GB', { month: 'long' }),
        reach,
        // A phone's road is short: seals share a stone sooner there.
        stones: own ? stones : stones.map(({ at, top, seals }) => ({ at, count: seals.length, top: { sealId: top.sealId } })),
        close: own ? sealsWithinReach(students.map((student) => ({ student, outlook: getSealOutlook(student.id) }))) : [],
        heroes: own ? students.map((student) => {
            const book = buildSealBookView({ student, heroSeals: scores.get(student.id)?.heroSeals });
            return { student, count: book.earnedCount, total: FULL_BOOK, latest: book.pressed.slice(0, 3) };
        }) : [],
        // Another teacher's class shows its road, never its children's books.
        canOpen: own
    };
}

/** The class's page. It opens at once and fills in who is close when the class's records have been read. */
export async function openClassSeals(classId) {
    const model = await classModel(classId);
    if (!model) return;
    const host = open(classSheetHtml(model), { label: `Hero Seals of ${model.name}` });
    host.querySelector('.ssc__close')?.focus({ preventScroll: true });
    sound('click');
    if (!model.canOpen) return;
    const { ensureHeroSealsForClass } = await import('./heroSeals.js');
    await ensureHeroSealsForClass(classId);
    if (scene?.host !== host) return;
    const fresh = await classModel(classId);
    if (!fresh || scene?.host !== host || JSON.stringify(fresh) === JSON.stringify(model)) return;
    const sheet = host.querySelector('[data-ssc-sheet]');
    const top = sheet.scrollTop;
    const held = sheet.contains(document.activeElement);
    sheet.innerHTML = classSheetHtml(fresh);
    sheet.classList.add('is-settled');
    sheet.scrollTop = top;
    if (held) host.querySelector('.ssc__close')?.focus({ preventScroll: true });
}
