// Home's lower half on the computer and the phone: gathers the facts of its cards from the app's
// state and turns the pages of "A minute of wonder". Facts: features/homeCardFacts.mjs. Markup: features/homeCardsView.mjs.
// Which of them stand where: features/homeCardsPlan.mjs, by the director's choice.
import '../styles/home_cards.css';
import * as state from '../state.js';
import * as utils from '../utils.js';
import { quietly } from '../utils/runtimeMetrics.js';
import { canUseFeature } from '../utils/subscription.js';
import { describeSchoolDay, getEffectiveHolidayRanges } from '../utils/schoolCalendar.mjs';
import { sealPresses } from './homeChronicleContext.js';
import { goodNews, homeworkWaiting, nextClassOf, weekAhead } from './homeCardFacts.mjs';
import { wonderOf } from './homeWonderCore.mjs';
import { queueProjectorCard } from '../ui/wallpaperQueue.mjs';
import { wonderInnerHtml } from './homeCardsView.mjs';
import { schoolColumnsHtml, classUnderHtml, phoneListHtml } from './homeCardsPlan.mjs';

const list = (key) => state.get(key) || [];
const endDates = () => state.get('teacherSettings')?.schoolYearSettings?.classEndDates || {};
/** One bad record never costs Home its page. */
const safe = (fn) => { try { return fn(); } catch (error) { console.warn('Home card skipped:', error); return null; } };

// ── A minute of wonder ──
let library = null;
let asked = false;
const turns = new Map(); // class and day → { turn, shown }
let onScreen = null;

/** The Wonder Library arrives after Home is drawn; `whenReady` draws Home once more with it. */
function askLibrary(whenReady) {
    if (library || asked) return;
    asked = true;
    import('./wonderLibrary/index.mjs').then((m) => { library = m; whenReady?.(); }).catch((error) => { asked = false; quietly('features/homeCards.js')(error); });
}

function wonderFor(cls, now) {
    if (!library) return null;
    const key = `${utils.getLocalIsoDateString(now)}|${cls?.id || ''}`;
    const { turn = 0, shown = false } = turns.get(key) || {};
    const wonder = wonderOf(library, { league: cls?.questLevel, classId: cls?.id, date: now, turn });
    onScreen = { key, cls, now, turn, shown, wonder };
    return wonder && { wonder, cls, shown };
}

const calm = () => !!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

/** The class sees this very wonder on the wall, its answer hidden until they have had time to think. */
async function sendToWall({ wonder }) {
    queueProjectorCard(wonder.wall, null);
    const { toggleWallpaperMode } = await import('../ui/wallpaper.js');
    if (document.getElementById('dynamic-wallpaper-screen')?.classList.contains('hidden')) toggleWallpaperMode();
}

/** The buttons of the wonder: the answer rises into the page, the page turns to another one, or it goes to the projector. */
export function wakeCards(root) {
    if (root.dataset.wonderAwake) return;
    root.dataset.wonderAwake = '1';
    root.addEventListener('click', (event) => {
        const button = event.target.closest('[data-home-wonder]');
        if (!button || !onScreen) return;
        if (button.dataset.homeWonder === 'wall') { void sendToWall(onScreen).catch(quietly('features/homeCards.js')); return; }
        const page = button.closest('.hlc-wonder');
        const next = button.dataset.homeWonder === 'next';
        turns.set(onScreen.key, next ? { turn: onScreen.turn + 1, shown: false } : { turn: onScreen.turn, shown: true });
        const now = wonderFor(onScreen.cls, onScreen.now);
        if (!now) return;
        const from = page.getBoundingClientRect().height;
        page.dataset.wonder = now.wonder.id;
        page.innerHTML = wonderInnerHtml(now.wonder, now);
        page.querySelector(next ? '[data-home-wonder]' : '[data-home-wonder="next"]')?.focus({ preventScroll: true });
        if (calm() || typeof page.animate !== 'function') return;
        const to = page.getBoundingClientRect().height;
        page.animate([{ minHeight: `${from}px` }, { minHeight: `${to}px` }], { duration: 320, easing: 'ease-out' });
        const rise = (el, i) => el.animate([{ opacity: 0, transform: next ? 'translateX(26px)' : 'translateY(14px) scale(.97)' }, { opacity: 1, transform: 'none' }], { duration: 420, delay: i * 60, easing: 'cubic-bezier(.22, 1.1, .4, 1)', fill: 'backwards' });
        (next ? [...page.children] : [page.querySelector('.hlc-wonder__answer')]).filter(Boolean).forEach(rise);
    });
}

// ── The facts ──
const lessonsOn = (mineIds) => (date) => utils.getClassesOnDay(utils.getDDMMYYYY(date), list('allSchoolClasses'), list('allScheduleOverrides'), endDates()).filter((c) => mineIds.has(c.id));

function dayOf(date) {
    const { headline, closure } = describeSchoolDay(date);
    return headline ? { name: headline.name, icon: headline.icon, closed: Boolean(closure) } : null;
}

function newsOf(classes, now, { seals = true } = {}) {
    const ids = new Set(classes.map((c) => c.id));
    const students = list('allStudents').filter((s) => ids.has(s.classId));
    return goodNews({
        classes, students, now, awardLogs: list('allAwardLogs'), bounties: list('allQuestBounties'),
        pages: canUseFeature('adventureLog') ? list('allAdventureLogs') : [],
        presses: seals ? sealPresses(students, list('allStudentScores')) : [], parseDate: utils.parseDDMMYYYY
    });
}

/** What the lower cards of the whole-school view have to say. */
function schoolFacts(home, now, whenReady) {
    askLibrary(whenReady);
    const mine = list('allTeachersClasses'); const { mineIds } = home;
    const week = mine.length ? safe(() => weekAhead({ now, lessonsOn: lessonsOn(mineIds), dayOf })) : null;
    const meets = (classId, date) => utils.doesClassMeetOnDate(classId, date, list('allSchoolClasses'), list('allScheduleOverrides'), getEffectiveHolidayRanges(), endDates());
    return {
        week,
        news: safe(() => newsOf(mine, now)) || [],
        board: safe(() => homeworkWaiting({ assignments: list('allQuestAssignments'), classes: mine, meets, now })) || [],
        wonder: safe(() => wonderFor(nextClassOf({ rows: home.lessons, mineIds, week }), now))
    };
}

/** The two columns of the whole-school view. */
export function schoolCardsHtml(home, { now = new Date(), landHtml = '', storyOpen = false, whenReady } = {}) {
    const facts = schoolFacts(home, now, whenReady);
    return schoolColumnsHtml(home, facts, { now, landHtml, storyOpen });
}

/** The facts for one class: its good news (the seals have their own page in the Chronicle) and a wonder at its level. */
function classFacts(classData, now, whenReady) {
    askLibrary(whenReady);
    return { news: safe(() => newsOf([classData], now, { seals: false })) || [], wonder: safe(() => wonderFor(classData, now)) };
}

/** What stands under the Chronicle in one class's view. */
export function classCardsHtml(classData, stepKind, { now = new Date(), whenReady } = {}) {
    return classUnderHtml(classFacts(classData, now, whenReady), stepKind);
}

/** The phone's cards, one below the other. */
export function phoneCardsHtml({ home = null, classData = null, stepKind = '', now = new Date(), whenReady } = {}) {
    const facts = classData ? classFacts(classData, now, whenReady) : schoolFacts(home, now, whenReady);
    return phoneListHtml(facts, { stepKind, oneClass: Boolean(classData) });
}
