// templates/app/tabs/log.js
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

                    <!-- ═══════════════════════════════════════════════════════════════
                         THE OPEN BOOK (styles/diary_book.css): month tabs on the edge of the pages,
                         the month and its trail on the left page, today on the right page.
                         ═══════════════════════════════════════════════════════════════ -->
                    <section class="al-desk" aria-label="Diary controls">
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
                                <div class="al-side al-side--month">
                                    <div class="al-desk-month">
                                        <h3 id="adventure-log-month-name" class="al-desk-month-name">&nbsp;</h3>
                                        <div id="adventure-log-month-stats" class="al-desk-stats" aria-live="polite"></div>
                                    </div>
                                    <div class="al-land">
                                        <div id="adventure-log-trail" class="al-trail" aria-label="The month's pages"></div>
                                        <!-- The heroes' trail ends at their castle: its sign opens the Hall of Heroes -->
                                        <button id="hall-of-heroes-btn" type="button" class="al-hall" disabled>
                                            <span class="al-hall__sign"><i class="fas fa-crown" aria-hidden="true"></i><span>Hall of Heroes</span></span>
                                        </button>
                                    </div>
                                </div>
                                <div class="al-side al-side--today">
                                    <span class="al-quill" aria-hidden="true"></span>
                                    <div class="al-desk-today">
                                        <div class="al-today-head">
                                            <div id="adventure-log-today-stamp" class="diary-datestamp" aria-hidden="true"></div>
                                            <div class="al-today-words">
                                                <p id="adventure-log-today-title" class="al-today-title">Today's page</p>
                                                <p id="adventure-log-today-hint" class="al-today-hint" aria-live="polite"></p>
                                            </div>
                                        </div>
                                    </div>
                                    <!-- One big step for today. The Campfire strip and the Ember Oaths card are added by
                                         features/campfireEntry.js. The three cards stay the same size and place all year,
                                         and stay usable when the diary itself is locked by plan. -->
                                    <div class="al-primary-actions">
                                        <button id="log-adventure-btn"
                                            class="al-primary-btn al-primary-btn--log bubbly-button"
                                            disabled>
                                            <i class="fas fa-crown" aria-hidden="true"></i>
                                            <span>Crown Today's Hero</span>
                                        </button>
                                        <nav class="al-tools" aria-label="Class tools">
                                            <button id="attendance-chronicle-btn" type="button" class="al-tool al-tool--register" disabled>
                                                <span class="al-tool__icon" aria-hidden="true"><i class="fas fa-user-check"></i></span>
                                                <span class="al-tool__title">Attendance</span>
                                                <span id="attendance-chronicle-btn-status" class="al-tool__status">Who was there, lesson by lesson</span>
                                            </button>
                                            <button id="quest-assignment-btn" type="button" class="al-tool al-tool--board" disabled>
                                                <span class="al-tool__icon" aria-hidden="true"><i class="fas fa-clipboard-list"></i></span>
                                                <span class="al-tool__title">Quest Assignment</span>
                                                <span id="quest-assignment-btn-status" class="al-tool__status">Homework and tests for the next lesson</span>
                                            </button>
                                        </nav>
                                    </div>
                                    <!-- Plans without the diary read about it here, on the right page -->
                                    <div id="adventure-log-upsell" class="al-upsell hidden">
                                        <span class="al-upsell__lock" aria-hidden="true"><i class="fas fa-lock"></i></span>
                                        <p id="adventure-log-upsell-title" class="al-upsell-title"></p>
                                        <p id="adventure-log-upsell-body" class="al-upsell-body"></p>
                                        <p class="al-upsell-footer">See Options for your plan and upgrade path.</p>
                                    </div>
                                </div>
                                <span class="al-leaf" aria-hidden="true"><i class="al-leaf__face"></i><i class="al-leaf__face al-leaf__face--back"></i></span>
                            </div>
                            <span class="al-ribbon" aria-hidden="true"></span>
                        </div>
                    </section>

                    <!-- ═══════════════════════════════════════════════════════════════
                         DIARY PAGES (newest first)
                         ═══════════════════════════════════════════════════════════════ -->
                    <div id="adventure-log-feed" class="al-log-feed"></div>
                </div>
            </div>
`;
