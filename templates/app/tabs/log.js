// templates/app/tabs/log.js
import { diarySign } from '../../../features/diarySigns.mjs';
import { deskIcon } from '../../../ui/deskIcons.mjs';
import { headerCharm, headerPlateHtml, questHeaderHtml } from '../../../ui/tabs/questHeader.mjs';

// Which class's diary this is, and how far its month has come (ui/tabs/log.js#paintDiaryHead).
const header = questHeaderHtml({
    theme: 'diary',
    tab: 'adventure-log-tab',
    title: 'Adventure Log',
    kicker: '<span id="adventure-log-tagline">Every lesson, a page of its own</span>',
    when: headerPlateHtml({
        art: '<span class="qh__seat" id="diary-head-logo" aria-hidden="true">📖</span>',
        label: '<span class="qh__label">The diary of</span>',
        value: '<span class="qh__value" id="diary-head-class">No class yet</span>'
    }),
    who: headerPlateHtml({
        attrs: ' id="diary-head-month" aria-live="polite"',
        art: `<span class="qh__seat" aria-hidden="true">${headerCharm('book')}</span>`,
        label: '<span class="qh__label" id="diary-head-month-name">This month</span>',
        value: '<span class="qh__value" id="diary-head-pages">No pages yet</span>'
    })
});

export const logTabHTML = `
            <div id="adventure-log-tab" class="app-tab hidden">
                <div class="al-room">
                    ${header}
                    <section class="al-desk" aria-label="The class diary">

                        <!-- TODAY: one calm row. What the page needs now, and the class tools. The Campfire strip and the Ember Oaths
                             tool are added by features/campfireEntry.js. The tools stay usable when a plan has no diary. -->
                        <div class="al-today">
                            <div class="al-desk-today">
                                <div id="adventure-log-today-stamp" class="diary-datestamp" aria-hidden="true"></div>
                                <div class="al-today-words">
                                    <p id="adventure-log-today-title" class="al-today-title">Today's page</p>
                                    <p id="adventure-log-today-hint" class="al-today-hint" aria-live="polite"></p>
                                </div>
                            </div>
                            <div id="adventure-log-upsell" class="al-upsell hidden">
                                <span class="al-upsell__lock" aria-hidden="true">${diarySign('lock')}</span>
                                <div>
                                    <p id="adventure-log-upsell-title" class="al-upsell-title"></p>
                                    <p id="adventure-log-upsell-body" class="al-upsell-body"></p>
                                    <p class="al-upsell-footer">See Options for your plan and upgrade path.</p>
                                </div>
                            </div>
                            <div class="al-primary-actions">
                                <button id="log-adventure-btn" class="al-primary-btn al-primary-btn--log bubbly-button" disabled>
                                    ${diarySign('crown')}
                                    <span>Crown Today's Hero</span>
                                </button>
                                <nav class="al-tools" aria-label="Class tools">
                                    <button id="attendance-chronicle-btn" type="button" class="al-tool al-tool--register" disabled>
                                        <span class="al-tool__icon" aria-hidden="true">${deskIcon('students')}</span>
                                        <span class="al-tool__title">Attendance</span>
                                        <span id="attendance-chronicle-btn-status" class="al-tool__status">Who was there, lesson by lesson</span>
                                    </button>
                                    <button id="quest-assignment-btn" type="button" class="al-tool al-tool--board" disabled>
                                        <span class="al-tool__icon" aria-hidden="true">${deskIcon('planning')}</span>
                                        <span class="al-tool__title">Quest Board</span>
                                        <span id="quest-assignment-btn-status" class="al-tool__status">Homework and tests for the next lesson</span>
                                    </button>
                                </nav>
                            </div>
                        </div>

                        <!-- THE BOOK, open at one page: its picture on the left, its story on the right (styles/diary_book.css) -->
                        <div class="al-book">
                            <div class="al-month-tabs-wrap">
                                <div id="adventure-log-month-tabs" class="al-month-tabs" role="tablist" aria-label="Diary month"></div>
                                <!-- The select stays the source of truth (listeners read its change event); the tabs drive it. -->
                                <label for="adventure-log-month-filter" class="sr-only">Month</label>
                                <select id="adventure-log-month-filter" class="al-selector al-selector--hidden" tabindex="-1" aria-hidden="true"></select>
                            </div>
                            <div class="al-cover">
                                <span class="al-cover__corner al-cover__corner--tl" aria-hidden="true"></span>
                                <span class="al-cover__corner al-cover__corner--tr" aria-hidden="true"></span>
                                <span class="al-cover__corner al-cover__corner--bl" aria-hidden="true"></span>
                                <span class="al-cover__corner al-cover__corner--br" aria-hidden="true"></span>
                                <div class="al-desk-page">
                                    <div id="adventure-log-feed" class="al-log-feed"></div>
                                    <span class="al-leaf" aria-hidden="true"><i class="al-leaf__face"></i><i class="al-leaf__face al-leaf__face--back"></i></span>
                                </div>
                                <span class="al-ribbon" aria-hidden="true"></span>
                                <button type="button" class="al-flip al-flip--back" data-al-flip="-1" hidden>${diarySign('left')}<span class="sr-only">The page before</span></button>
                                <button type="button" class="al-flip al-flip--next" data-al-flip="1" hidden>${diarySign('right')}<span class="sr-only">The next page</span></button>
                            </div>
                        </div>

                        <!-- THE MONTH IN PICTURES: a tap opens the book at that day -->
                        <section class="al-month" aria-labelledby="adventure-log-month-name">
                            <header class="al-desk-month">
                                <h3 id="adventure-log-month-name" class="al-desk-month-name">&nbsp;</h3>
                                <div id="adventure-log-month-stats" class="al-desk-stats" aria-live="polite"></div>
                                <button id="hall-of-heroes-btn" type="button" class="al-hall" disabled>${diarySign('crown')}<span>Hall of Heroes</span></button>
                            </header>
                            <div id="adventure-log-trail" class="al-trail" aria-label="The month's pages"></div>
                        </section>
                    </section>
                </div>
            </div>
`;
