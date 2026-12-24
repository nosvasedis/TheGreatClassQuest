// ui/tabs/calendarAlmanac.js: the moving parts of the Quest Calendar's month (called by
// ui/tabs/selectors.js#renderCalendarTab): the month's picture over the page, the sheet of paper
// that bends over the rings when the month changes, the days settling in on the first visit, and
// the stars landing on their days once they are loaded. Nothing here ever makes the teacher wait
// behind a splash: the month is drawn at once from what the app already knows.
// Styles for the whole tab: styles/quest_almanac.css.
import '../../styles/quest_almanac.css';
import { monthSceneSvg, SCENE_DRIFT } from '../../features/calendarScene.mjs';
import { detectLowPowerTier } from '../../utils/devicePerformance.mjs';
import { bendFrames, TURN_MS } from '../../features/calendarTurn.mjs';

let shown = null;
let held = null;
let settled = Promise.resolve();

const calm = () => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
const pageOf = () => document.querySelector('#calendar-tab .qc-page');

/** The page's paper as it looks now: specials and days, copied without ids. */
function copySheet() {
    const sheet = document.createElement('div');
    sheet.className = 'qa-sheet';
    ['qc-month-specials', 'calendar-grid'].forEach((id) => {
        const copy = document.getElementById(id).cloneNode(true);
        copy.removeAttribute('id');
        copy.querySelectorAll('.qc-special-tip').forEach((tip) => tip.remove());
        sheet.appendChild(copy);
    });
    return sheet;
}

/** Call before the days are redrawn: keeps the old month's sheet if another month is coming. */
export function holdAlmanacPage({ year, month }) {
    const now = year * 12 + month;
    const page = pageOf();
    held = null;
    if (shown === null || shown === now || calm() || !page?.offsetParent) return;
    page.querySelectorAll('.qa-leaf, .qa-under').forEach((old) => old.remove());
    held = { sheet: copySheet(), forward: now > shown };
}

function stripOf(sheet, index, height) {
    const strip = document.createElement('div');
    strip.className = 'qa-bend';
    strip.style.height = `${height}px`;
    strip.style.top = index ? `${height}px` : '0';
    strip.innerHTML = '<div class="qa-face"><i class="qa-shade"></i></div><div class="qa-back"></div>';
    sheet.style.top = `${-index * height}px`;
    strip.firstChild.prepend(sheet);
    return strip;
}

/** Call after the days are redrawn: turns the sheet over the rings (back a month: it comes down). */
export function turnAlmanacPage() {
    const page = pageOf();
    if (!held || !page) return;
    const { sheet: old, forward } = held;
    held = null;
    const view = page.closest('main')?.getBoundingClientRect().bottom || window.innerHeight;
    const height = Math.max(240, Math.min(page.clientHeight, view - page.getBoundingClientRect().top + 60));
    const count = detectLowPowerTier() ? 4 : 6;
    const strip = Math.ceil(height / count);
    const paper = forward ? old : copySheet();
    const leaf = document.createElement('div');
    leaf.className = 'qa-leaf';
    leaf.inert = true;
    leaf.setAttribute('aria-hidden', 'true');
    let under = null;
    if (!forward) { // the old month stays below until the earlier one has come down over it
        under = document.createElement('div');
        under.className = 'qa-under';
        under.inert = true;
        under.appendChild(old);
        page.appendChild(under);
    }
    const cast = document.createElement('i');
    cast.className = 'qa-cast';
    page.appendChild(cast);
    const options = { duration: TURN_MS, easing: 'linear', fill: 'both', direction: forward ? 'normal' : 'reverse' };
    const running = [];
    let parent = leaf;
    for (let i = 0; i < count; i += 1) {
        const bend = stripOf(i === count - 1 ? paper : paper.cloneNode(true), i, strip);
        const frames = bendFrames(i, count);
        running.push(bend.animate(frames.turn, options));
        running.push(bend.querySelector('.qa-shade').animate(frames.shade, options));
        [...bend.children].forEach((side) => running.push(side.animate(frames.fade, options)));
        parent.appendChild(bend);
        parent = bend;
    }
    running.push(cast.animate([
        { opacity: 0, transform: 'scaleY(1)' }, { opacity: 0.34, transform: 'scaleY(.92)', offset: 0.4 }, { opacity: 0, transform: 'scaleY(.05)' },
    ], options));
    page.appendChild(leaf);
    settled = Promise.allSettled(running.map((a) => a.finished)).then(() => { leaf.remove(); under?.remove(); cast.remove(); });
}

/** Resolves when no sheet is turning, so slower work never lands in the middle of a turn. */
export const almanacSettled = () => settled;

/** First visit: the days are dealt onto the page, corner to corner. */
export function dealAlmanacDays(grid) {
    if (calm() || !grid?.offsetParent) return;
    [...grid.querySelectorAll('.qc-day')].forEach((cell, i) => cell.animate([
        { opacity: 0, transform: 'translateY(1.1rem) scale(.94)' }, { opacity: 1, transform: 'none' },
    ], { duration: 360, delay: 120 + ((i % 7) + Math.floor(i / 7)) * 38, easing: 'cubic-bezier(.2,.9,.3,1.15)', fill: 'backwards' }));
}

/** The loaded stars drop onto their days, one day after another. */
export function landAlmanacStars(grid) {
    if (calm() || !grid?.offsetParent) return;
    [...grid.querySelectorAll('.qc-day__stars')].forEach((badge, i) => badge.animate([
        { opacity: 0, transform: 'translateY(-1.6rem) rotate(-70deg) scale(.4)' },
        { opacity: 1, transform: 'translateY(.15rem) rotate(8deg) scale(1.25)', offset: 0.65 },
        { opacity: 1, transform: 'none' },
    ], { duration: 460, delay: i * 34, easing: 'ease-out', fill: 'backwards' }));
    document.querySelector('#qc-month-stats .qc-stat--stars')?.animate([
        { transform: 'none' }, { transform: 'scale(1.12)', offset: 0.4 }, { transform: 'none' },
    ], { duration: 420, delay: 120 });
}

/** Draws the month's picture (only when it changed); the old one melts into it. */
export function paintAlmanac({ year, month, today = new Date(), phone = false }) {
    const frame = document.getElementById('qa-picture');
    if (!pageOf() || !frame) return;
    const isNow = today.getFullYear() === year && today.getMonth() === month;
    const now = year * 12 + month;
    const stamp = `${now}:${isNow ? today.getDate() : ''}`;
    if (frame.dataset.stamp === stamp) return;
    const days = new Date(year, month + 1, 0).getDate();
    const before = frame.querySelector('.qa-scene:not(.is-leaving)');
    frame.innerHTML = monthSceneSvg(month, { progress: isNow ? (today.getDate() - 1) / (days - 1) : 0.5 });
    if (phone) frame.firstElementChild.setAttribute('preserveAspectRatio', 'xMinYMax slice'); // the left end holds the month's own things
    const drift = SCENE_DRIFT[frame.firstElementChild.dataset.look];
    if (drift) {
        const count = detectLowPowerTier() ? 5 : 11;
        frame.insertAdjacentHTML('beforeend', Array.from({ length: count }, (_, i) =>
            `<i class="qa-drift qa-drift--${drift}" style="--x:${((i * 61 + 13) % 97) + 1}%;--t:${7 + (i % 4) * 1.6}s;--d:-${(i * 1.7).toFixed(1)}s"></i>`).join(''));
    }
    frame.insertAdjacentHTML('beforeend', '<i class="qa-cloud"></i><i class="qa-cloud qa-cloud--far"></i>');
    frame.dataset.stamp = stamp;
    if (before && shown !== null && shown !== now && !calm()) {
        before.classList.add('is-leaving');
        before.addEventListener('animationend', (e) => { if (e.target === before) before.remove(); });
        frame.appendChild(before);
    }
    shown = now;
}
