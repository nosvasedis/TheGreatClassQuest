// ui/tabs/calendarAlmanac.js: the moving parts of the Quest Calendar's month (called by
// ui/tabs/selectors.js#renderCalendarTab): the month's picture over the page, and the paper leaf
// that turns when the month changes. Styles for the whole tab: styles/quest_almanac.css.
import '../../styles/quest_almanac.css';
import { monthSceneSvg, SCENE_DRIFT } from '../../features/calendarScene.mjs';
import { detectLowPowerTier } from '../../utils/devicePerformance.mjs';

let shown = null;

const calm = () => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

function turnLeaf(page, forward, label) {
    page.querySelector('.qa-leaf')?.remove();
    if (calm() || !page.offsetParent) return;
    const leaf = document.createElement('div');
    leaf.className = `qa-leaf qa-leaf--${forward ? 'next' : 'prev'}`;
    leaf.setAttribute('aria-hidden', 'true');
    leaf.innerHTML = '<b></b>';
    leaf.firstChild.textContent = label;
    leaf.addEventListener('animationend', () => leaf.remove());
    page.appendChild(leaf);
}

/** Draws the month's picture (only when it changed) and turns the page towards it. */
export function paintAlmanac({ year, month, today = new Date(), phone = false }) {
    const page = document.querySelector('#calendar-tab .qc-page');
    const frame = document.getElementById('qa-picture');
    if (!page || !frame) return;
    const isNow = today.getFullYear() === year && today.getMonth() === month;
    const now = year * 12 + month;
    const stamp = `${now}:${isNow ? today.getDate() : ''}`;
    if (frame.dataset.stamp === stamp) return;
    const days = new Date(year, month + 1, 0).getDate();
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
    if (!phone && shown !== null && shown !== now) {
        const from = new Date(Math.floor(shown / 12), shown % 12, 1);
        const label = (now > shown ? from : new Date(year, month, 1)).toLocaleDateString('en-GB', { month: 'long' });
        turnLeaf(page, now > shown, label);
    }
    shown = now;
}
