// templates/app/tabs/calendar.js
// Quest Calendar: a living almanac. The month's picture on top, its ring-bound page below.
import { questHeaderHtml } from '../../../ui/tabs/questHeader.mjs';
import { ALMANAC_CREST } from '../../../features/calendarScene.mjs';

const header = questHeaderHtml({
    theme: 'almanac',
    title: 'Quest Calendar',
    crest: ALMANAC_CREST,
    when: `<div class="qa-turn m-calendar-nav">
                <button id="prev-month-btn" type="button" aria-label="Previous month" class="qa-turn__btn"><i class="fas fa-chevron-left" aria-hidden="true"></i></button>
                <div class="qa-turn__name"><span id="calendar-month-year" class="qh__value" aria-live="polite"></span><span id="m-calendar-today-chip" class="m-calendar-today-chip hidden">Today</span></div>
                <button id="next-month-btn" type="button" aria-label="Next month" class="qa-turn__btn"><i class="fas fa-chevron-right" aria-hidden="true"></i></button>
            </div>`,
    who: `<button id="calendar-today-btn" type="button" class="qh__pick qa-today hidden"><span class="qh__league" aria-hidden="true"><i class="fas fa-rotate-left"></i></span><span>Back to today</span></button>`
});

const key = (mark, label) => `<li><span class="qa-key qa-key--${mark}" aria-hidden="true">${{ stars: '<i class="fas fa-star"></i>', test: '📝', raid: '<i class="fas fa-shield-halved"></i>', special: '🎃' }[mark] || ''}</span>${label}</li>`;

export const calendarTabHTML = `
            <div id="calendar-tab" class="app-tab hidden">
                <div class="qa-room">
                    ${header}
                    <div class="qa-wall">
                        <div class="qa-top">
                            <div id="qa-picture" class="qa-picture" aria-hidden="true"></div>
                            <div id="qc-month-stats" class="qa-stats" aria-live="polite"></div>
                        </div>
                        <div class="qc-page">
                            <div class="qa-rings" aria-hidden="true">${'<span></span>'.repeat(12)}</div>
                            <ul id="qc-month-specials" class="qc-specials" aria-label="Holidays and special days this month" hidden></ul>
                            <div id="calendar-grid" class="qc-grid" role="grid" aria-label="Quest Calendar month">
                                <div id="calendar-loader" class="qc-loader hidden">
                                    <i class="fas fa-star" aria-hidden="true"></i>
                                    <p class="font-title">Counting the stars…</p>
                                </div>
                            </div>
                        </div>
                        <ul class="qa-legend" aria-label="Calendar key">
                            ${key('today', 'Today')}${key('stars', 'Stars')}${key('event', 'Quest Event')}${key('test', 'Test')}${key('raid', 'Realm Raid')}${key('off', 'No lessons')}${key('special', 'Special day')}
                            <li class="qa-legend__hint">Past days open the log, the others open the planner.</li>
                        </ul>
                        <div id="m-calendar-day" class="m-calendar-day" hidden aria-live="polite"></div>
                    </div>
                </div>
            </div>
`;
