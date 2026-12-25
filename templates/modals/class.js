// templates/modals/class.js
// Edit class, logbook, history

import { questLeagues } from '../../constants.js';

const createClassLeagueOptions = questLeagues
    .map((league) => `<option value="${league}">${league}</option>`)
    .join('');

export const classModalsHTML = `
    <div id="create-class-modal"
        class="cc-backdrop dk-veil fixed inset-0 z-[71] flex items-center justify-center p-4 hidden overflow-y-auto"
        role="dialog" aria-modal="true" aria-labelledby="create-class-title">
        <form id="add-class-form" class="cc-charter dk-win pop-in">
            <header class="dk-win__head">
                <span class="cc-emblem-seat">
                    <button type="button" id="logo-picker-btn" class="cc-emblem dk-seat" aria-label="Choose the class logo">📚</button>
                    <span class="cc-emblem__tag" aria-hidden="true">Logo</span>
                    <input type="hidden" id="class-logo" value="📚">
                </span>
                <div class="dk-win__copy">
                    <h2 id="create-class-title" class="dk-win__title">Add a class</h2>
                    <p class="dk-win__sub">Press the picture to choose a logo.</p>
                </div>
                <button type="button" id="create-class-close-btn" class="dk-win__close" aria-label="Close">&times;</button>
            </header>
            <div class="dk-win__body">
                <div class="cc-fields dk-rise">
                    <div class="cc-field">
                        <label for="class-level" class="dk-label">League</label>
                        <select id="class-level" class="dk-field" required>
                            <option value="" disabled selected>Choose the league</option>
                            ${createClassLeagueOptions}
                        </select>
                    </div>
                    <div class="cc-field">
                        <label for="class-name" class="dk-label">Class name</label>
                        <div class="cc-name-row">
                            <input type="text" id="class-name" class="dk-field" placeholder="For example Star Seekers" autocomplete="off" required>
                            <button type="button" id="generate-class-name-btn" class="dk-btn dk-btn--quiet cc-ideas"
                                title="Three name ideas for this league (choose the league first)">Ideas</button>
                        </div>
                    </div>
                    <div id="class-name-suggestions" class="cc-field cc-field--wide cc-suggestions" aria-live="polite"></div>
                    <fieldset class="cc-field cc-field--wide">
                        <legend class="dk-label">Lesson days</legend>
                        <div class="cc-days">
                            <label class="cc-day"><input type="checkbox" name="schedule-day" value="1"><span>Mon</span></label>
                            <label class="cc-day"><input type="checkbox" name="schedule-day" value="2"><span>Tue</span></label>
                            <label class="cc-day"><input type="checkbox" name="schedule-day" value="3"><span>Wed</span></label>
                            <label class="cc-day"><input type="checkbox" name="schedule-day" value="4"><span>Thu</span></label>
                            <label class="cc-day"><input type="checkbox" name="schedule-day" value="5"><span>Fri</span></label>
                            <label class="cc-day"><input type="checkbox" name="schedule-day" value="6"><span>Sat</span></label>
                            <label class="cc-day"><input type="checkbox" name="schedule-day" value="0"><span>Sun</span></label>
                        </div>
                    </fieldset>
                    <div class="cc-field">
                        <label for="class-time-start" class="dk-label">From</label>
                        <input type="time" id="class-time-start" class="dk-field">
                    </div>
                    <div class="cc-field">
                        <label for="class-time-end" class="dk-label">To</label>
                        <input type="time" id="class-time-end" class="dk-field">
                    </div>
                </div>
            </div>
            <footer class="dk-win__foot">
                <button type="button" id="create-class-cancel-btn" class="dk-btn dk-btn--text">Cancel</button>
                <button type="submit" class="dk-btn dk-btn--gold cc-save">Add the class</button>
            </footer>
        </form>
    </div>

    <div id="edit-class-modal"
        class="cc-backdrop dk-veil fixed inset-0 z-[70] flex items-center justify-center p-4 hidden overflow-y-auto"
        role="dialog" aria-modal="true" aria-labelledby="edit-class-title">
        <form id="edit-class-form" class="cc-charter cc-charter--edit dk-win pop-in" novalidate>
            <header class="dk-win__head">
                <span class="cc-emblem-seat">
                    <button type="button" id="edit-logo-picker-btn" class="cc-emblem dk-seat" aria-label="Change the class logo">📚</button>
                    <span class="cc-emblem__tag" aria-hidden="true">Logo</span>
                    <input type="hidden" id="edit-class-logo">
                </span>
                <div class="dk-win__copy">
                    <h2 id="edit-class-title" class="dk-win__title">Edit class</h2>
                    <p id="edit-class-facts" class="dk-win__sub"></p>
                </div>
                <button type="button" id="edit-class-close-btn" class="dk-win__close" aria-label="Close">&times;</button>
            </header>
            <div class="dk-win__body">
                <input type="hidden" id="edit-class-id">
                <div class="cc-fields dk-rise">
                    <div class="cc-field" data-cc-field="name">
                        <label for="edit-class-name" class="dk-label">Class name <span id="edit-class-name-count"></span></label>
                        <input type="text" id="edit-class-name" class="dk-field" maxlength="60" autocomplete="off" required
                            aria-describedby="edit-class-name-error">
                        <p id="edit-class-name-error" class="cc-error" role="alert"></p>
                    </div>
                    <div class="cc-field" data-cc-field="level">
                        <label for="edit-class-level" class="dk-label">League <span id="edit-class-level-age"></span></label>
                        <select id="edit-class-level" class="dk-field" required aria-describedby="edit-class-league-note"></select>
                        <p id="edit-class-level-error" class="cc-error" role="alert"></p>
                    </div>
                    <div id="edit-class-league-note" class="cc-field cc-field--wide cc-note hidden" role="status"><p></p></div>
                    <fieldset class="cc-field cc-field--wide">
                        <legend class="dk-label">Lesson days</legend>
                        <div id="edit-schedule-days" class="cc-days"></div>
                        <div class="cc-presets" id="edit-class-day-presets" role="group" aria-label="Quick day patterns"></div>
                    </fieldset>
                    <div class="cc-field cc-field--wide cc-times" data-cc-field="time">
                        <div>
                            <label for="edit-class-time-start" class="dk-label">From</label>
                            <input type="time" id="edit-class-time-start" class="dk-field">
                        </div>
                        <div>
                            <label for="edit-class-time-end" class="dk-label">To</label>
                            <input type="time" id="edit-class-time-end" class="dk-field">
                        </div>
                        <div class="cc-times__length">
                            <span class="dk-label" id="edit-class-length-label">Length</span>
                            <div class="cc-lengths" id="edit-class-length-presets" role="group" aria-labelledby="edit-class-length-label"></div>
                        </div>
                        <p id="edit-class-time-error" class="cc-error" role="alert"></p>
                    </div>
                    <p id="edit-class-summary" class="cc-field cc-field--wide cc-summary" aria-live="polite"></p>
                </div>
            </div>
            <footer class="dk-win__foot">
                <button type="button" id="edit-class-cancel-btn" class="dk-btn dk-btn--text">Cancel</button>
                <button type="submit" id="edit-class-save-btn" class="dk-btn dk-btn--gold cc-save"><span>Save class</span></button>
            </footer>
        </form>
    </div>

    <div id="logbook-modal"
        class="fixed inset-0 bg-slate-950/60 z-[71] flex items-center justify-center p-4 hidden">
        <div class="qd qd--log pop-in" role="dialog" aria-modal="true" aria-labelledby="logbook-modal-title">
            <button type="button" id="logbook-modal-close-btn" class="qd-close" aria-label="Close quest log"><i class="fas fa-times" aria-hidden="true"></i></button>
            <header class="qc-mhead qd-head">
                <span class="qd-sky" data-day-sky aria-hidden="true"></span>
                <div class="qd-leaf" aria-hidden="true">
                    <span id="logbook-modal-leaf-month" class="qd-leaf__month"></span>
                    <span id="logbook-modal-leaf-day" class="qd-leaf__day"></span>
                    <span id="logbook-modal-leaf-weekday" class="qd-leaf__weekday"></span>
                </div>
                <div class="qd-plaque">
                    <h2 id="logbook-modal-title" class="qd-plaque__title"></h2>
                    <span id="logbook-modal-when" class="qc-when"></span>
                </div>
                <div class="qd-tools">
                    <div class="qc-daynav flex gap-2" role="group" aria-label="Change day">
                        <button type="button" class="qd-step" data-day-step="-1" aria-label="Previous day" title="Previous day (←)"><i class="fas fa-chevron-left" aria-hidden="true"></i></button>
                        <button type="button" class="qd-step" data-day-step="1" aria-label="Next day" title="Next day (→)"><i class="fas fa-chevron-right" aria-hidden="true"></i></button>
                    </div>
                    <button type="button" id="logbook-open-planner-btn" class="qd-btn"><i class="fas fa-feather-pointed" aria-hidden="true"></i><span>Planner</span></button>
                </div>
            </header>
            <div id="logbook-modal-content" class="qd-spread qc-log">
                <!-- Two pages, filled by showLogbookModal -->
            </div>
        </div>
    </div>

    <!-- Hall of Heroes: the inside of the diary's castle (ui/modals/hallOfHeroes.js) -->
    <div id="history-modal" class="fixed inset-0 z-[71] hidden" role="dialog" aria-modal="true" aria-labelledby="history-modal-title">
        <div class="hoh-shell pop-in">
            <span class="hoh-pillar hoh-pillar--left" aria-hidden="true"></span>
            <span class="hoh-pillar hoh-pillar--right" aria-hidden="true"></span>
            <div id="history-modal-content" class="hoh-scroll custom-scrollbar"></div>
            <header class="hoh-head">
                <div class="hoh-banner">
                    <h2 id="history-modal-title">Hall of Heroes</h2>
                    <p id="history-modal-subtitle"></p>
                </div>
            </header>
            <div id="hoh-near" class="hoh-near" role="group" aria-labelledby="hoh-near-name" hidden></div>
            <div class="hoh-doors">
                <span class="hoh-door hoh-door--left" aria-hidden="true"></span>
                <span class="hoh-door hoh-door--right" aria-hidden="true"></span>
                <div class="hoh-doors__card">
                    <p class="hoh-doors__say" role="status"></p>
                    <button type="button" class="hoh-doors__retry" data-hoh-retry>Try again</button>
                </div>
            </div>
            <button id="history-modal-close-btn" type="button" class="gcq-close hoh-close" aria-label="Close the Hall of Heroes">
                <i class="fas fa-times"></i>
            </button>
        </div>
    </div>
`;
