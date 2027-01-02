// templates/modals/planner.js
// Day planner modal

import { charmPicture } from '../../ui/dayCharms.mjs';

export const plannerModalHTML = `
    <div id="day-planner-modal"
        class="fixed inset-0 bg-slate-950/60 z-[70] flex items-center justify-center p-4 hidden">
        <div class="day-planner-shell qd qd--planner pop-in" role="dialog" aria-modal="true" aria-labelledby="day-planner-title">
            <button type="button" id="day-planner-close-btn" class="qd-close" aria-label="Close planner"><i class="fas fa-times" aria-hidden="true"></i></button>
            <header class="qc-mhead qd-head">
                <span class="qd-sky" data-day-sky aria-hidden="true"></span>
                <div class="qd-leaf" aria-hidden="true">
                    <span id="day-planner-leaf-month" class="qd-leaf__month"></span>
                    <span id="day-planner-leaf-day" class="qd-leaf__day"></span>
                    <span id="day-planner-leaf-weekday" class="qd-leaf__weekday"></span>
                </div>
                <div class="qd-plaque">
                    <h2 id="day-planner-title" class="qd-plaque__title"></h2>
                    <span id="day-planner-when" class="qc-when"></span>
                </div>
                <div class="qd-tools">
                    <div class="qc-daynav flex gap-2" role="group" aria-label="Change day">
                        <button type="button" class="qd-step" data-day-step="-1" aria-label="Previous day" title="Previous day (←)"><i class="fas fa-chevron-left" aria-hidden="true"></i></button>
                        <button type="button" class="qd-step" data-day-step="1" aria-label="Next day" title="Next day (→)"><i class="fas fa-chevron-right" aria-hidden="true"></i></button>
                    </div>
                    <button type="button" id="day-planner-open-log-btn" class="qd-btn hidden"><i class="fas fa-book-open" aria-hidden="true"></i><span>Quest Log</span></button>
                </div>
            </header>

            <div id="day-planner-content" class="qd-spread">
                <!-- Left page: the day as it stands -->
                <div class="qd-page qd-page--left">
                    <div id="day-planner-glance" class="qc-glance" aria-live="polite"></div>
                    <section class="schedule-day">
                        <header class="schedule-day__head">
                            <h3 class="qd-title">Lessons</h3>
                            <div id="schedule-day-summary" class="schedule-day__summary"></div>
                        </header>
                        <div id="schedule-manager-list" class="schedule-lesson-list"></div>
                    </section>
                </div>

                <!-- Right page: what you add to it -->
                <div class="qd-page qd-page--right">
                <nav id="day-planner-tabs" class="qd-marks" role="tablist">
                    <button type="button" data-tab="schedule" role="tab" class="day-planner-tab-btn qd-mark">
                        <i class="fas fa-calendar-plus" aria-hidden="true"></i><span>Schedule</span>
                    </button>
                    <button type="button" data-tab="event" role="tab" id="day-planner-event-tab-btn" class="day-planner-tab-btn qd-mark">
                        <i class="fas fa-wand-magic-sparkles" aria-hidden="true"></i><span>Quest Event</span>
                    </button>
                </nav>

                <!-- Schedule Tab -->
                <div id="day-planner-schedule-content" class="day-planner-tab-content schedule-tab">
                    <p id="day-planner-past-note" class="qd-note hidden"><i class="fas fa-hourglass-end" aria-hidden="true"></i> This day is over. Quest Events are for today or later.</p>
                    <section class="schedule-extra">
                        <h3 class="qd-title">Add a one-time lesson</h3>
                        <p class="qd-note">For this day only. It runs even on a holiday.</p>
                        <select id="add-onetime-lesson-select" class="quest-event-native" tabindex="-1" aria-hidden="true"></select>
                        <div id="schedule-onetime-chips" class="quest-event-class-chips"></div>
                        <p id="schedule-onetime-empty" class="quest-event-footnote hidden">Every class you teach is already on this day.</p>
                        <div class="schedule-add-row">
                            <button type="button" id="add-onetime-lesson-btn" class="schedule-add-btn qd-btn qd-btn--blue">
                                <i class="fas fa-plus" aria-hidden="true"></i>
                                <span>Extra lesson</span>
                            </button>
                            <button type="button" id="add-makeup-lesson-btn" class="schedule-add-btn qd-btn qd-btn--teal" title="This lesson replaces one that didn't, or won't, happen">
                                <i class="aw-charm aw-charm--makeup" aria-hidden="true"></i>
                                <span>It's a make-up</span>
                            </button>
                        </div>
                    </section>

                    <svg class="qd-doodle" viewBox="0 0 240 150" aria-hidden="true" focusable="false"><ellipse cx="120" cy="133" rx="98" ry="7" fill="#6b4a1c" opacity=".18"/><g stroke-linejoin="round" stroke-linecap="round"><path d="M78 130c-12-22-8-44 4-50h44c12 6 16 28 4 50z" fill="#4459cc" stroke="#22307f" stroke-width="1.2"/><path d="M110 80h16c12 6 16 28 4 50h-26c12-14 14-34 6-50z" fill="#121a56" opacity=".3"/><path d="M85 88c-5 10-5 24-1 34" fill="none" stroke="#b9c5ff" stroke-width="4" opacity=".8"/><path d="M80 66h48v15H80z" fill="#2f419c" stroke="#1b2768" stroke-width="1.2"/><path d="M82 68h44v3H82z" fill="#fff" opacity=".3"/><path d="M104 70C112 30 150 8 190 12c-6 38-34 58-74 60z" fill="#fffdf6" stroke="#b9a684" stroke-width="1.2"/><path d="M116 72c22-20 46-42 74-60-6 38-34 58-74 60z" fill="#8a7450" opacity=".2"/><path d="M104 74c18-26 42-42 72-54" fill="none" stroke="#c0a468" stroke-width="2.4"/><path d="M130 46l-4-14M146 34l-2-12M136 54l18 2M152 41l16 1" fill="none" stroke="#c9b68f" stroke-width="1.8"/><path d="M168 130v-20h34v20z" fill="#f8c93c" stroke="#b37a10" stroke-width="1.2"/><path d="M188 110h14v20h-14z" fill="#8a4a00" opacity=".22"/><path d="M169.500 111.500h31v3h-31z" fill="#fff" opacity=".6"/><path d="M168 118h34" fill="none" stroke="#b37a10" stroke-width="1.6"/></g></svg>
                    <details class="schedule-closure">
                        <summary>
                            <span class="schedule-closure__icon" aria-hidden="true"><i class="fas fa-umbrella-beach"></i></span>
                            <span><strong>The school is closed unexpectedly?</strong><small>Snow day, strike, a broken boiler…</small></span>
                            <i class="fas fa-chevron-down schedule-closure__chevron" aria-hidden="true"></i>
                        </summary>
                        <p>Every class is cancelled on this day and the monthly goals adjust. Planned breaks are already in the calendar.</p>
                        <button type="button" id="day-planner-mark-holiday-btn" class="schedule-holiday-btn qd-btn qd-btn--red">
                            <i class="fas fa-umbrella-beach" aria-hidden="true"></i>
                            <span>Mark as School Holiday</span>
                        </button>
                    </details>
                </div>

                <!-- Event Tab -->
                <div id="day-planner-event-content" class="day-planner-tab-content hidden">
                    <form id="quest-event-form" class="quest-event-form">
                        <input type="hidden" id="quest-event-date">
                        <select id="quest-event-type" class="quest-event-native" tabindex="-1" aria-hidden="true" required>
                            <option value="" disabled selected>Select an event type...</option>
                            <option value="Day Treasure">Day Treasure</option>
                            <optgroup label="Standard Events">
                                <option value="2x Star Day">2x Star Day</option>
                                <option value="Reason Bonus Day">Reason Bonus Day</option>
                            </optgroup>
                            <optgroup label="Special Quests">
                                <option value="Vocabulary Vault">Vocabulary Vault</option>
                                <option value="The Unbroken Chain">The Unbroken Chain</option>
                                <option value="Grammar Guardians">Grammar Guardians</option>
                                <option value="The Scribe's Sketch">The Scribe's Sketch</option>
                                <option value="Five-Sentence Saga">Five-Sentence Saga</option>
                            </optgroup>
                        </select>
                        <select id="quest-event-scope" multiple size="3" class="quest-event-native"></select>

                        <section id="quest-event-treasure" class="quest-event-section quest-event-section--treasure hidden" aria-label="This day's own event"></section>

                        <section class="quest-event-section quest-event-section--standard">
                            <header class="quest-event-section__head">
                                <h3>Standard events</h3>
                                <p>The app adds the stars for you on Award Stars.</p>
                            </header>
                            <div class="quest-event-type-grid quest-event-type-grid--standard" role="listbox" aria-label="Standard events">
                                <button type="button" class="quest-event-type-card quest-event-type-card--star" data-quest-type="2x Star Day" aria-pressed="false">
                                    <span class="quest-event-type-card__glyph" aria-hidden="true">${charmPicture('star')}<b>×2</b></span>
                                    <span class="quest-event-type-card__name">2x Star Day</span>
                                    <span class="quest-event-type-card__hint">Every positive award is doubled</span>
                                </button>
                                <button type="button" class="quest-event-type-card quest-event-type-card--reason" data-quest-type="Reason Bonus Day" aria-pressed="false">
                                    <span class="quest-event-type-card__glyph" aria-hidden="true">${charmPicture('target')}</span>
                                    <span class="quest-event-type-card__name">Reason Bonus Day</span>
                                    <span class="quest-event-type-card__hint">+1 star for one Award Stars virtue</span>
                                </button>
                            </div>
                        </section>

                        <section class="quest-event-section quest-event-section--quests">
                            <header class="quest-event-section__head">
                                <h3>Special Quests</h3>
                                <p>Played in the room, with a progress bar on the projector.</p>
                            </header>
                            <div class="quest-event-type-grid quest-event-type-grid--quests" role="listbox" aria-label="Special Quests">
                                <button type="button" class="quest-event-type-card quest-event-type-card--vault" data-quest-type="Vocabulary Vault" aria-pressed="false">
                                    <span class="quest-event-type-card__glyph" aria-hidden="true">${charmPicture('key')}</span>
                                    <span class="quest-event-type-card__name">Vocabulary Vault</span>
                                    <span class="quest-event-type-card__hint">Count valid word uses</span>
                                </button>
                                <button type="button" class="quest-event-type-card quest-event-type-card--grammar" data-quest-type="Grammar Guardians" aria-pressed="false">
                                    <span class="quest-event-type-card__glyph" aria-hidden="true">${charmPicture('shield')}</span>
                                    <span class="quest-event-type-card__name">Grammar Guardians</span>
                                    <span class="quest-event-type-card__hint">Rescue sentences</span>
                                </button>
                                <button type="button" class="quest-event-type-card quest-event-type-card--chain" data-quest-type="The Unbroken Chain" aria-pressed="false">
                                    <span class="quest-event-type-card__glyph" aria-hidden="true">${charmPicture('chain')}</span>
                                    <span class="quest-event-type-card__name">The Unbroken Chain</span>
                                    <span class="quest-event-type-card__hint">Keep a spoken chain going</span>
                                </button>
                                <button type="button" class="quest-event-type-card quest-event-type-card--scribe" data-quest-type="The Scribe's Sketch" aria-pressed="false">
                                    <span class="quest-event-type-card__glyph" aria-hidden="true">${charmPicture('pencil')}</span>
                                    <span class="quest-event-type-card__name">The Scribe's Sketch</span>
                                    <span class="quest-event-type-card__hint">Listen and draw</span>
                                </button>
                                <button type="button" class="quest-event-type-card quest-event-type-card--saga" data-quest-type="Five-Sentence Saga" aria-pressed="false">
                                    <span class="quest-event-type-card__glyph" aria-hidden="true">${charmPicture('scroll')}</span>
                                    <span class="quest-event-type-card__name">Five-Sentence Saga</span>
                                    <span class="quest-event-type-card__hint">Five given sentences</span>
                                </button>
                            </div>
                        </section>

                        <section class="quest-event-section quest-event-section--who">
                            <header class="quest-event-section__head">
                                <h3>Who joins?</h3>
                            </header>
                            <div id="quest-event-class-chips" class="quest-event-class-chips"></div>
                            <div id="quest-event-all-classes" class="quest-event-class-chips hidden">
                                <span class="quest-event-class-chip quest-event-class-chip--selected quest-event-class-chip--locked" role="note">
                                    <span class="quest-event-class-chip__logo" aria-hidden="true">${charmPicture('school')}</span>
                                    <span>All classes</span>
                                </span>
                            </div>
                            <p id="quest-event-class-footnote" class="quest-event-footnote">Pick one class or more.</p>
                        </section>

                        <div id="quest-event-description" class="quest-event-insight hidden"></div>
                        <div id="quest-event-details-container" class="quest-event-details"></div>

                        <button type="submit" class="quest-event-submit">
                            <i class="fas fa-magic" aria-hidden="true"></i>
                            <span>Summon Event</span>
                        </button>
                    </form>
                </div>
            </div>
            </div>
        </div>
    </div>
`;
