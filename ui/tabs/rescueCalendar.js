// ui/tabs/rescueCalendar.js — The Great Rescue on the Quest Calendar and in the Planner.
// The Rescue week marks its days, the month strip carries a chip, the phone day view and the Planner show a
// banner; every one opens that Rescue's place (features/rescue/rescue.js#openRescue).
import { quietly } from '../../utils/runtimeMetrics.js';
import * as state from '../../state.js';
import { escapeHtml as esc } from '../../utils/html.mjs';
import { RESCUE_NAME, WEEK_DAYS, NEWS_DAYS, rescueDayOf, rescuesInMonth, rescueOn, daysBetween } from '../../features/rescue/rescueDates.mjs';
import { rescueOptions } from '../../features/rescue/rescue.js';
import { daysWords } from '../../features/rescue/rescueCore.mjs';
import { dayTipHtml } from '../dayTip.mjs';
import { dayCharmHtml } from '../dayCharms.mjs';
import '../../styles/rescue_calendar.css';

export const rescueCalendarOptions = rescueOptions;

const dayMonth = (date) => date.toLocaleDateString('en-GB', { day: 'numeric', month: 'short' });
const shortName = (rescue) => rescue.season.name.replace(/^The /, '');

/** What a Rescue looks like from today, for the chip: { word, tone, blurb }. */
function rescueState(rescue, now = new Date()) {
    const seen = rescueOn(rescue, now);
    const { season } = rescue;
    if (seen.phase === 'news') return { word: seen.daysToStart <= NEWS_DAYS ? daysWords(seen.daysToStart) : 'Coming', tone: 'soon', blurb: `${season.task}. Every class makes one part, and the school needs 8 of every 10.` };
    if (seen.phase === 'active') return { word: seen.daysLeft ? 'On now' : 'Last day', tone: 'live', blurb: `${season.task}. One mission in a lesson, about seven minutes.` };
    const outcome = (state.get('allSchoolClasses') || []).map((c) => c.rescues?.[rescue.rescueId]?.outcome).find(Boolean) || '';
    return { word: outcome === 'won' ? 'We did it!' : outcome === 'lost' ? 'Not this time' : 'Over', tone: outcome || 'over', blurb: outcome ? `${season[outcome]}.` : `The week at ${season.place} is over.` };
}

/** The ribbon on a Rescue day. */
export function rescueRibbonHtml(rescueDay) {
    if (!rescueDay) return '';
    const { rescue, dayNumber, first, last } = rescueDay;
    const label = first ? shortName(rescue) : last ? 'Last day' : 'Rescue';
    const words = `${rescue.season.name}, day ${dayNumber} of ${WEEK_DAYS}. Open ${rescue.season.place}`;
    return `<button type="button" class="qc-day__rescue" data-rescue-open="${esc(rescue.rescueId)}" title="${esc(words)}" aria-label="${esc(words)}">
        <span class="qc-day__rescue-icon" aria-hidden="true">${dayCharmHtml(rescue.season.emoji)}</span><span class="qc-day__rescue-name">${esc(label)}</span>
    </button>`;
}

export function rescueDayClasses(rescueDay) {
    if (!rescueDay) return [];
    return ['qc-day--rescue', `qc-day--rescue-${rescueDay.rescue.season.id}`, rescueDay.first ? 'qc-day--rescue-first' : '', rescueDay.last ? 'qc-day--rescue-last' : ''].filter(Boolean);
}

/** Chips for the Rescues that touch this month, for the month strip. */
export function rescueChipsHtml(year, month) {
    return rescuesInMonth(year, month, rescueCalendarOptions()).map((rescue) => {
        const look = rescueState(rescue);
        const range = `${dayMonth(rescue.start)} – ${dayMonth(rescue.end)}`;
        const charm = dayCharmHtml(rescue.season.emoji);
        return `<li class="qc-rescue-chip qc-rescue-chip--${esc(rescue.season.id)} is-${esc(look.tone)}">
            <button type="button" class="qc-rescue-chip__btn" data-rescue-open="${esc(rescue.rescueId)}" aria-label="${esc(`${rescue.season.name}, ${range}: ${look.word}. Open ${rescue.season.place}`)}">
                <span class="qc-rescue-chip__date"><b>${rescue.start.getDate()}–${rescue.end.getDate()}</b><small>${esc(rescue.end.toLocaleDateString('en-GB', { month: 'short' }))}</small></span>
                <span class="qc-rescue-chip__icon" aria-hidden="true">${charm}</span>
                <span class="qc-rescue-chip__name">${esc(shortName(rescue))}</span>
                <span class="qc-rescue-chip__tag">${look.tone === 'live' ? '<span class="qc-rescue-chip__pulse" aria-hidden="true"></span>' : ''}${esc(look.word)}</span>
            </button>
            ${dayTipHtml({ picture: charm, title: rescue.season.name, when: `${range} · ${WEEK_DAYS} days`, blurb: look.blurb, hint: `Press to open ${rescue.season.place}`, extraClass: 'qc-rescue-tip' })}
        </li>`;
    }).join('');
}

/** The banner on the phone day view and in the Planner: a Rescue day, or one of the seven days before it. */
export function rescueDayBannerHtml(date, { compact = false } = {}) {
    const options = rescueCalendarOptions();
    const rescueDay = rescueDayOf(date, options);
    let rescue = rescueDay?.rescue || null;
    let line = '';
    if (rescueDay) line = rescueDay.first ? `It starts today. ${rescue.season.task}.` : rescueDay.last ? 'The last day. After the last lesson we see how it ends.' : `Day ${rescueDay.dayNumber} of ${WEEK_DAYS}. One mission in this lesson.`;
    else {
        rescue = [0, 1].flatMap((n) => rescuesInMonth(date.getFullYear(), date.getMonth() + n, options))
            .find((r) => { const gap = daysBetween(date, r.start); return gap > 0 && gap <= NEWS_DAYS; });
        if (!rescue) return '';
        line = `${rescue.season.news}. It starts ${daysWords(daysBetween(date, rescue.start))}, ${dayMonth(rescue.start)} to ${dayMonth(rescue.end)}.`;
    }
    return `<button type="button" class="qc-rescue-banner qc-rescue-banner--${esc(rescue.season.id)}${rescueDay ? '' : ' is-news'}${compact ? ' is-compact' : ''}" data-rescue-open="${esc(rescue.rescueId)}" aria-label="${esc(`${RESCUE_NAME}. ${line}`)}">
        <span class="qc-rescue-banner__icon" aria-hidden="true">${dayCharmHtml(rescue.season.emoji)}</span>
        <span class="qc-rescue-banner__body"><span class="qc-rescue-banner__kicker">${esc(rescue.season.name)}</span><span class="qc-rescue-banner__line">${esc(line)}</span></span>
        <span class="qc-rescue-banner__go">Open</span>
    </button>`;
}

let clicksWired = false;
/** One capture listener: a ribbon, chip or banner opens the Rescue, never the day under it. */
export function wireRescueClicks() {
    if (clicksWired || typeof document === 'undefined') return;
    clicksWired = true;
    document.addEventListener('click', (event) => {
        const btn = event.target.closest?.('[data-rescue-open]');
        if (!btn) return;
        event.preventDefault();
        event.stopPropagation();
        import('../../features/rescue/rescue.js').then(({ openRescue }) => openRescue({ rescueId: btn.dataset.rescueOpen })).catch(quietly('ui/tabs/rescueCalendar.js'));
    }, true);
}
