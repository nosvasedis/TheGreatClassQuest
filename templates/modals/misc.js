// templates/modals/misc.js
// Realm / Portal window (#milestone-details-modal), celebration bonus, quest assignment,
// starfall, overview, bounty, bestow boon
import { planPriceCopy } from '../../config/tiers/pricing.mjs';

// Pricing modal header price: the school-year price first, then the monthly option.
function pricingHeaderPrice(tier) {
    const year = planPriceCopy(tier, 'year');
    const month = planPriceCopy(tier, 'month');
    return `<div class="text-3xl font-bold">${year.amount}<span class="text-lg font-normal">${year.unit}</span></div>
                            <p class="text-sm font-semibold opacity-90 mb-2">or ${month.amount}/month, Sept–June · ${year.vat}</p>`;
}

// Starfall crest: a faceted gold star, each point split into a lit and a shaded half.
function starfallCrestStarSvg() {
    const cx = 50, cy = 52;
    const pts = Array.from({ length: 10 }, (_, k) => {
        const a = (-90 + k * 36) * Math.PI / 180;
        const r = k % 2 === 0 ? 46 : 19;
        return [+(cx + r * Math.cos(a)).toFixed(2), +(cy + r * Math.sin(a)).toFixed(2)];
    });
    const facets = pts.map((p, k) => {
        const q = pts[(k + 1) % 10];
        const fill = k % 2 === 0 ? '#ffe680' : '#f2a516';
        return `<polygon points="${cx},${cy} ${p[0]},${p[1]} ${q[0]},${q[1]}" fill="${fill}"/>`;
    }).join('');
    const outline = pts.map((p) => p.join(',')).join(' ');
    return `<svg class="sfl-crest__star" viewBox="0 0 100 100"><polygon points="${outline}" fill="url(#sfl-star-gold)"/>${facets}<polygon points="${outline}" fill="none" stroke="#fff7d1" stroke-opacity="0.85" stroke-width="2.2" stroke-linejoin="round"/><circle cx="${cx - 9}" cy="${cy - 12}" r="4" fill="#fffdf2" opacity="0.85"/></svg>`;
}

export const miscModalsHTML = `
    <div id="milestone-details-modal"
        class="fixed inset-0 bg-black/50 z-[70] flex items-center justify-center p-4 hidden">
        <div id="milestone-details-panel" class="milestone-details-panel bg-white p-6 md:p-8 rounded-3xl shadow-2xl max-w-4xl w-full pop-in border-4 border-blue-300 max-h-[90vh] overflow-y-auto">
            <div class="milestone-details-header flex justify-between items-center mb-4 gap-3">
                <h2 id="milestone-modal-title" class="font-title text-2xl md:text-3xl text-blue-700">Realm</h2>
                <button id="milestone-modal-close-btn" type="button" class="gcq-close" aria-label="Close"><i class="fas fa-xmark" aria-hidden="true"></i></button>
            </div>
            <div id="milestone-modal-content" class="space-y-4 text-center">
            </div>
        </div>
    </div>

    <div id="celebration-bonus-modal"
        class="fixed inset-0 z-[90] flex items-center justify-center p-3 hidden"
        role="dialog" aria-modal="true" aria-labelledby="occ-title">
        <!-- Filled by ui/modals/occasionCelebration.js (birthday cake or name-day wreath). -->
        <div id="celebration-bonus-content" class="occ-card pop-in"></div>
    </div>

    <div id="quest-assignment-modal"
        class="fixed inset-0 z-[72] flex items-center justify-center p-4 hidden"
        role="dialog" aria-modal="true" aria-labelledby="quest-board-title">
        <div class="qb-board pop-in">
            <button id="quest-assignment-close-x-btn" type="button" class="qb-x" aria-label="Close the Quest Board"><i class="fas fa-times" aria-hidden="true"></i></button>
            <header class="qb-roof">
                <span class="qb-roof__tiles" aria-hidden="true"></span>
                <span class="qb-lantern" aria-hidden="true"><svg viewBox="0 0 40 74" focusable="false"><path d="M20 0v14" stroke="#2b0f14" stroke-width="4"/><path d="M8 24 20 12l12 12z" fill="#8b532b" stroke="#2b0f14" stroke-width="4" stroke-linejoin="round"/><path d="M9 25h22l3 32H6z" fill="#ffe08a" stroke="#2b0f14" stroke-width="4" stroke-linejoin="round"/><path d="M20 32c6 8 8 12 5 18-2 4-8 4-10 0-3-6-1-10 5-18z" fill="#ff9a2e"/><path d="M4 57h32v8H4z" fill="#8b532b" stroke="#2b0f14" stroke-width="4" stroke-linejoin="round"/></svg></span>
                <span class="qb-lantern qb-lantern--right" aria-hidden="true"><svg viewBox="0 0 40 74" focusable="false"><path d="M20 0v14" stroke="#2b0f14" stroke-width="4"/><path d="M8 24 20 12l12 12z" fill="#8b532b" stroke="#2b0f14" stroke-width="4" stroke-linejoin="round"/><path d="M9 25h22l3 32H6z" fill="#ffe08a" stroke="#2b0f14" stroke-width="4" stroke-linejoin="round"/><path d="M20 32c6 8 8 12 5 18-2 4-8 4-10 0-3-6-1-10 5-18z" fill="#ff9a2e"/><path d="M4 57h32v8H4z" fill="#8b532b" stroke="#2b0f14" stroke-width="4" stroke-linejoin="round"/></svg></span>
                <div class="qb-sign">
                    <h2 id="quest-board-title" class="qb-sign__title">Quest Board</h2>
                    <span id="quest-board-class" class="qb-sign__class"></span>
                </div>
            </header>

            <div class="qb-wall">
                <input type="hidden" id="quest-assignment-class-id">

                <!-- The homework already on the board -->
                <section class="qb-col qb-col--last" aria-labelledby="qb-previous-heading">
                    <div class="qb-card qb-hang" style="--h:0">
                        <span class="qb-pin" aria-hidden="true"></span>
                        <h3 id="qb-previous-heading" class="qb-sheet-title">Last homework</h3>
                        <div id="previous-assignment-text" class="qb-card__body"></div>
                    </div>
                </section>

                <!-- The new sheet for next lesson -->
                <section class="qb-col qb-col--next" aria-labelledby="qb-next-heading">
                    <div class="notebook-container qb-notepad qb-hang" style="--h:1">
                        <span class="qb-pin qb-pin--gold" aria-hidden="true"></span>
                        <div class="qb-notepad__head">
                            <div id="quest-assignment-date-chip" class="qb-notepad__date">
                                <span class="qb-notepad__weekday">Today</span>
                                <span class="qb-notepad__day">DD/MM/YYYY</span>
                            </div>
                            <h3 id="qb-next-heading" class="qb-sheet-title">For next lesson</h3>
                            <button id="qb-league-import-btn" type="button" class="qb-import-btn hidden"
                                aria-expanded="false" aria-controls="qb-league-import-panel" aria-label="Copy from league"
                                title="Copy the homework another class in this league has right now">
                                <i class="fas fa-copy" aria-hidden="true"></i><span>Copy from league</span>
                            </button>
                        </div>
                        <label for="quest-assignment-textarea" class="sr-only">Assignment for next lesson</label>
                        <textarea id="quest-assignment-textarea" rows="6"
                            class="notebook-textarea"
                            placeholder="1.&#10;2.&#10;3."></textarea>
                    </div>
                </section>

                <!-- What goes with it -->
                <div class="qb-col qb-col--side">
                    <!-- Photocopies for the families (features/photocopies/questBoardTray.js) -->
                    <section id="qb-photocopies" class="qbp is-empty qb-hang" style="--h:2" aria-label="Photocopies for the families"></section>

                    <button id="open-quest-test-modal-btn" type="button" class="qb-test-tag">
                        <i class="fas fa-calendar-check" aria-hidden="true"></i>
                        <strong>Schedule a test</strong>
                        <small>Families see it with the homework.</small>
                        <span id="quest-header-test-badge" class="qb-test-tag__badge hidden"></span>
                    </button>
                    <!-- The test that will be pinned with this homework -->
                    <div id="quest-test-summary-card" class="qb-notice hidden">
                        <span class="qb-pin qb-pin--blue" aria-hidden="true"></span>
                        <div>
                            <h3 id="quest-test-summary-title" class="qb-notice__title"></h3>
                            <p id="quest-test-summary-details" class="qb-notice__details"></p>
                        </div>
                        <button id="edit-quest-test-btn" type="button" class="qb-notice__edit" aria-label="Edit test">
                            <i class="fas fa-pen" aria-hidden="true"></i> Edit
                        </button>
                    </div>
                </div>

                <!-- The neighbours' boards (ui/modals/questBoardImport.js) -->
                <div id="qb-league-import-panel" class="qb-import hidden" role="region" aria-label="Homework from other classes in this league"></div>
            </div>

            <footer class="qb-ledge">
                <p class="qb-ledge__note">Families see it when you save.</p>
                <button id="quest-assignment-cancel-btn" type="button" class="qb-btn qb-btn--ghost">Cancel</button>
                <button id="quest-assignment-confirm-btn" type="button" class="qb-btn qb-btn--pin">Save Assignment</button>
            </footer>
        </div>
    </div>

    <!-- Schedule a test: the calendar lies open beside the notice (features/questDatePicker.js) -->
    <div id="quest-test-modal"
        class="fixed inset-0 z-[75] flex items-center justify-center p-4 hidden"
        role="dialog" aria-modal="true" aria-labelledby="quest-test-title-heading">
        <div class="qb-test-card pop-in">
            <button type="button" id="quest-test-close-x-btn" class="qb-x" aria-label="Back to the board"><i class="fas fa-times" aria-hidden="true"></i></button>
            <div class="qb-test-card__calendar"><div id="quest-test-calendar" class="qdp-inline"></div></div>
            <div class="qb-test-card__form">
                <div>
                    <h2 id="quest-test-title-heading" class="qb-test-card__title">Schedule a test</h2>
                    <p class="qb-test-card__subtitle">Saved with the homework, for families to see.</p>
                </div>
                <input type="hidden" id="quest-test-date">
                <div id="quest-test-day" class="qb-test-day is-empty" aria-live="polite">
                    <span class="qb-date-trigger__page" aria-hidden="true">
                        <span class="qb-date-trigger__month" id="quest-test-date-month"></span>
                        <span class="qb-date-trigger__day" id="quest-test-date-day"><i class="fas fa-calendar-plus"></i></span>
                    </span>
                    <span class="qb-date-trigger__text" id="quest-test-date-text">Pick the day on the calendar</span>
                </div>
                <div class="qb-field">
                    <label for="quest-test-title">Test title</label>
                    <input type="text" id="quest-test-title" placeholder="Unit 5 Review" autocomplete="off">
                </div>
                <div class="qb-field">
                    <label for="quest-test-curriculum">Topics</label>
                    <input type="text" id="quest-test-curriculum" placeholder="Past simple, words p. 40-45" autocomplete="off">
                </div>
                <div class="qb-test-card__actions">
                    <button id="quest-test-clear-btn" type="button" class="qb-btn qb-btn--ghost">Clear</button>
                    <button id="quest-test-done-btn" type="button" class="qb-btn qb-btn--test">Done</button>
                </div>
            </div>
        </div>
    </div>

    <div id="starfall-modal"
        class="sfl-overlay fixed inset-0 z-[80] flex items-center justify-center p-3 sm:p-6 hidden"
        role="dialog" aria-modal="true" aria-labelledby="starfall-title">
        <div id="starfall-modal-content" class="sfl-window pop-in" data-mode="batch">
            <svg class="sfl-defs" aria-hidden="true" focusable="false">
                <defs>
                    <linearGradient id="sfl-star-gold" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0" stop-color="#fff6c2"/>
                        <stop offset="0.45" stop-color="#ffd54f"/>
                        <stop offset="1" stop-color="#f59e0b"/>
                    </linearGradient>
                    <radialGradient id="sfl-jar-glow" cx="0.5" cy="0.5" r="0.5">
                        <stop offset="0" stop-color="#fffbe0" stop-opacity="1"/>
                        <stop offset="0.38" stop-color="#ffd760" stop-opacity="0.85"/>
                        <stop offset="1" stop-color="#f59e0b" stop-opacity="0"/>
                    </radialGradient>
                    <linearGradient id="sfl-jar-glass" x1="0" y1="0" x2="1" y2="1">
                        <stop offset="0" stop-color="#d6e2ff" stop-opacity="0.22"/>
                        <stop offset="1" stop-color="#7f95e0" stop-opacity="0.08"/>
                    </linearGradient>
                    <linearGradient id="sfl-jar-cork" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0" stop-color="#e2b47a"/>
                        <stop offset="1" stop-color="#a06a38"/>
                    </linearGradient>
                </defs>
            </svg>

            <!-- The night sky outside the window: painted once; only opacity and transform move. -->
            <div class="sfl-sky" aria-hidden="true">
                <div class="sfl-sky__stars sfl-sky__stars--far"></div>
                <div class="sfl-sky__stars sfl-sky__stars--near"></div>
                <svg class="sfl-moon" viewBox="0 0 120 120"><circle cx="60" cy="60" r="55" fill="#ffe9a8" stroke="#0c1033" stroke-width="5"/><g fill="#f3cf78"><circle cx="40" cy="42" r="11"/><circle cx="78" cy="34" r="7"/><circle cx="82" cy="74" r="14"/><circle cx="42" cy="82" r="7"/></g></svg>
                <span class="sfl-shooting sfl-shooting--1"></span>
                <span class="sfl-shooting sfl-shooting--2"></span>
                <svg class="sfl-scene" viewBox="0 -25 1200 445" preserveAspectRatio="xMidYMax slice" focusable="false">
                    <g fill="#2f3f9a"><path d="M0 250c130-110 270-90 390-20s230 60 360-30 300-70 450 40v180H0z"/></g>
                    <path d="M0 330c190-90 330-60 520-20s400 30 680-70v180H0z" fill="#1c2768"/>
                    <g stroke="#0c1033" stroke-width="6" stroke-linejoin="round">
                        <path d="M88 330V210h150v125z" fill="#4a5bc4"/><path d="M74 212a89 89 0 0 1 178 0z" fill="#e9a93a"/>
                        <path d="m150 160 104-74 22 30-104 74z" fill="#b9c8ff"/><path d="m248 82 14-10 30 41-14 10z" fill="#f0b94a"/>
                        <path d="M142 335v-52a21 21 0 0 1 42 0v52z" fill="#ffd977"/>
                        <path d="M1046 330v-60h24v60z" fill="#7b4520"/><path d="M1058 96 976 214h34l-50 70h196l-50-70h34z" fill="#23795f"/>
                    </g>
                </svg>
            </div>
            <span class="sfl-meteor" aria-hidden="true"></span>
            <div class="sfl-rain" aria-hidden="true"></div>
            <div class="sfl-sparkles" aria-hidden="true">${Array.from({ length: 16 }, (_, i) => `<i style="--k:${i}"></i>`).join('')}</div>

            <div class="sfl-body">
                <div class="sfl-crest" aria-hidden="true">
                    <span class="sfl-crest__rays"></span>
                    <span class="sfl-crest__halo"></span>
                    <span class="sfl-crest__burst"></span>
                    ${starfallCrestStarSvg()}
                </div>

                <h2 id="starfall-title" class="sfl-title">Stars are falling!</h2>
                <p id="starfall-waited" class="sfl-waited hidden"><i class="fas fa-hourglass-half" aria-hidden="true"></i> <span>Kept safe in the sky until this lesson</span></p>

                <div id="starfall-single-view" class="sfl-copy">
                    <p id="starfall-message" class="sfl-message starfall-message">The stars noticed <b
                            id="starfall-student-name" class="sfl-name">a scholar</b>'s brilliant work, and one slipped from the sky just for them.</p>
                </div>
                <div id="starfall-batch-view" class="sfl-copy hidden">
                    <p class="sfl-message starfall-message">These scholars shone so brightly that stars slipped from the sky.</p>
                </div>

                <div class="sfl-shelf">
                    <div id="starfall-batch-list" class="sfl-jars"></div>
                </div>

                <p id="starfall-prompt" class="sfl-prompt">Shall we catch them and bestow the bonus?</p>
                <p id="starfall-finale" class="sfl-finale" aria-live="polite"></p>

                <div class="sfl-actions">
                    <button id="starfall-confirm-btn" type="button" class="sfl-catch">
                        <span class="sfl-catch__shine" aria-hidden="true"></span>
                        <span class="sfl-catch__label">Bestow the Bonus Stars</span>
                    </button>
                    <button id="starfall-cancel-btn" type="button" class="sfl-later">Not this time</button>
                </div>
            </div>
        </div>
    </div>



    <div id="create-bounty-modal"
        class="bp-overlay fixed inset-0 z-[72] flex items-center justify-center p-3 sm:p-6 hidden"
        role="dialog" aria-modal="true" aria-labelledby="bp-title">
        <div class="bp-sheet pop-in" data-mode="standard">
            <span class="bp-tack bp-tack--left" aria-hidden="true"></span>
            <span class="bp-tack bp-tack--right" aria-hidden="true"></span>

            <form id="create-bounty-form" class="bp-paper" novalidate>
                <input type="hidden" id="bounty-class-id">
                <input type="hidden" id="bounty-type" value="standard">
                <input type="hidden" id="bounty-audience" value="">

                <header class="bp-head">
                    <button type="button" id="bounty-cancel-x-btn" class="gcq-close bp-close" aria-label="Close">
                        <i class="fas fa-times" aria-hidden="true"></i>
                    </button>
                    <p class="bp-posted-for">
                        <span>Posted for</span>
                        <span class="bp-class-chip"><span id="bp-class-logo" class="bp-class-chip__logo">📚</span><span id="bp-class-name">your class</span></span>
                    </p>
                    <h2 id="bp-title" class="bp-title">
                        <span class="bp-title__rule" aria-hidden="true"></span>
                        <span class="bp-title__word">Bounty</span>
                        <span class="bp-title__rule" aria-hidden="true"></span>
                    </h2>
                    <p id="bp-tagline" class="bp-tagline">The whole class takes it on together</p>
                </header>

                <div class="bp-body">
                    <fieldset class="bp-modes">
                        <legend class="sr-only">Kind of bounty</legend>
                        <button type="button" id="bounty-mode-stars" class="bp-mode is-active" aria-pressed="true">
                            <span class="bp-mode__icon" aria-hidden="true"><i class="fas fa-star"></i></span>
                            <span class="bp-mode__text">
                                <span class="bp-mode__name">Star Hunt</span>
                                <span class="bp-mode__hint">Earn stars together to win a reward</span>
                            </span>
                        </button>
                        <button type="button" id="bounty-mode-timer" class="bp-mode" aria-pressed="false">
                            <span class="bp-mode__icon" aria-hidden="true"><i class="fas fa-hourglass-half"></i></span>
                            <span class="bp-mode__text">
                                <span class="bp-mode__name">Race the Clock</span>
                                <span class="bp-mode__hint">Finish a task before time runs out</span>
                            </span>
                        </button>
                    </fieldset>

                    <div id="bp-on-board" class="bp-on-board hidden" role="note"></div>

                    <section class="bp-field bp-field--audience" data-bp-field="audience">
                        <span class="bp-label" id="bp-audience-label"><span class="bp-label__num"><i class="fas fa-users" aria-hidden="true"></i></span>Who takes it on?</span>
                        <div id="bp-audience-picks" class="bp-chips bp-chips--audience" role="group" aria-labelledby="bp-audience-label"></div>
                        <div id="bp-audience-heroes" class="bp-heroes hidden" role="group" aria-label="Choose the heroes"></div>
                        <p id="bp-audience-hint" class="bp-hint"></p>
                    </section>

                    <section class="bp-field" data-bp-field="title">
                        <label for="bounty-title" class="bp-label"><span class="bp-label__num">I</span><span id="bp-title-label">What's the quest?</span></label>
                        <input type="text" id="bounty-title" class="bp-ink-input" maxlength="48"
                            placeholder="Name the challenge" required autocomplete="off" enterkeyhint="next">
                        <div id="bp-title-ideas" class="bp-chips" aria-label="Quest ideas"></div>
                    </section>

                    <div id="bounty-inputs-stars" class="bp-group">
                        <section class="bp-field" data-bp-field="target">
                            <label for="bounty-target" class="bp-label"><span class="bp-label__num">II</span>Stars to earn</label>
                            <div class="bp-stepper">
                                <button type="button" class="bp-stepper__btn" data-bp-step="-1" aria-label="Fewer stars"><i class="fas fa-minus" aria-hidden="true"></i></button>
                                <div class="bp-stepper__value">
                                    <i class="fas fa-star" aria-hidden="true"></i>
                                    <input type="number" id="bounty-target" value="20" min="1" max="500" inputmode="numeric" aria-describedby="bp-target-hint">
                                </div>
                                <button type="button" class="bp-stepper__btn" data-bp-step="1" aria-label="More stars"><i class="fas fa-plus" aria-hidden="true"></i></button>
                            </div>
                            <div id="bp-target-picks" class="bp-chips bp-chips--tiers" aria-label="Suggested targets"></div>
                            <p id="bp-target-hint" class="bp-hint"></p>
                        </section>

                        <section class="bp-field" data-bp-field="reward">
                            <label for="bounty-reward" class="bp-label"><span class="bp-label__num">III</span>The reward</label>
                            <input type="text" id="bounty-reward" class="bp-ink-input" maxlength="40"
                                placeholder="What will they win?" autocomplete="off" enterkeyhint="done">
                            <div id="bp-reward-ideas" class="bp-chips" aria-label="Reward ideas"></div>
                        </section>
                    </div>

                    <div id="bounty-inputs-timer" class="bp-group hidden">
                        <section class="bp-field" data-bp-field="time">
                            <span class="bp-label" id="bp-time-label"><span class="bp-label__num">II</span>How long?</span>
                            <div id="bounty-smart-options" class="bp-chips bp-chips--time" role="group" aria-labelledby="bp-time-label"></div>
                            <div class="bp-time-custom">
                                <label class="bp-mini">
                                    <span>Minutes</span>
                                    <span class="bp-mini__box">
                                        <input type="number" id="bounty-timer-minutes" min="1" max="600" placeholder="20" inputmode="numeric">
                                        <small>min</small>
                                    </span>
                                </label>
                                <span class="bp-or" aria-hidden="true">or</span>
                                <label class="bp-mini">
                                    <span>Ends at</span>
                                    <span class="bp-mini__box"><input type="time" id="bounty-timer-end"></span>
                                </label>
                            </div>
                            <p id="bp-time-readout" class="bp-hourglass-readout">Pick a time and the hourglass is set.</p>
                        </section>
                    </div>

                </div>

                <footer class="bp-foot">
                    <p id="bp-proclamation" class="bp-proclamation" aria-live="polite"></p>
                    <button type="button" id="bounty-cancel-btn" class="bp-cancel">Not now</button>
                    <button type="submit" id="bounty-submit-btn" class="bp-submit">
                        <span class="bp-submit__seal" aria-hidden="true"><i class="fas fa-thumbtack"></i></span>
                        <span class="bp-submit__label">Pin it to the board</span>
                    </button>
                </footer>
            </form>
        </div>
    </div>

    <div id="bestow-boon-modal"
        class="hb-overlay fixed inset-0 z-[90] flex items-center justify-center p-4 hidden">
        <div id="bestow-boon-shell" class="hb-shell pop-in" role="dialog" aria-modal="true" aria-labelledby="bestow-boon-title">
            <div class="hb-sky" aria-hidden="true">
                <span class="hb-sky__glow"></span>
                <span class="hb-sky__puff hb-sky__puff--1"></span>
                <span class="hb-sky__puff hb-sky__puff--2"></span>
                <span class="hb-sky__puff hb-sky__puff--3"></span>
                <span class="hb-sky__twinkle hb-sky__twinkle--1"></span>
                <span class="hb-sky__twinkle hb-sky__twinkle--2"></span>
                <span class="hb-sky__twinkle hb-sky__twinkle--3"></span>
            </div>

            <header class="hb-header">
                <span class="hb-gem" aria-hidden="true"><i class="fas fa-heart"></i></span>
                <div class="hb-header__text">
                    <p class="hb-eyebrow">A gift between classmates</p>
                    <h2 id="bestow-boon-title" class="hb-title">Hero’s Boon</h2>
                </div>
                <button id="boon-close-btn" class="gcq-close hb-close" type="button" aria-label="Close">
                    <i class="fas fa-xmark" aria-hidden="true"></i>
                </button>
            </header>

            <section class="hb-bridge" aria-live="polite">
                <div id="boon-giver-slot" class="hb-end hb-end--giver"></div>
                <div class="hb-arc" aria-hidden="true">
                    <svg class="hb-arc__art" viewBox="0 0 200 64" preserveAspectRatio="none" focusable="false">
                        <path class="hb-arc__track" d="M8 58 Q100 -6 192 58"/>
                        <path class="hb-arc__lit" d="M8 58 Q100 -6 192 58" pathLength="100"/>
                    </svg>
                    <span class="hb-arc__heart"><i class="fas fa-heart"></i></span>
                    <span id="boon-deal" class="hb-deal"></span>
                </div>
                <div id="boon-receiver-slot" class="hb-end hb-end--receiver"></div>
            </section>

            <p class="hb-prompt">
                Who will share their Gold with <b id="boon-receiver-name" class="hb-prompt__name"></b>?
            </p>

            <div class="hb-picker-wrap">
                <span id="boon-sender-label" class="sr-only">Choose the sponsor</span>
                <select id="boon-sender-select" class="hb-native" tabindex="-1" aria-hidden="true"></select>
                <div id="boon-sponsor-picker" class="hb-picker"></div>
            </div>

            <footer class="hb-footer">
                <div id="boon-today" class="hb-today"></div>
                <div class="hb-footer__actions">
                    <button id="boon-cancel-btn" class="hb-btn hb-btn--ghost" type="button">Cancel</button>
                    <button id="boon-confirm-btn" class="hb-btn hb-btn--gift" type="button" disabled>
                        <i class="fas fa-heart" aria-hidden="true"></i>
                        <span id="boon-confirm-label">Choose a sponsor</span>
                    </button>
                </div>
            </footer>
        </div>
    </div>

    <div id="teacher-boon-modal"
        class="tb-overlay fixed inset-0 z-[95] flex items-center justify-center p-4 hidden">
        <div id="teacher-boon-shell" class="tb-shell pop-in" role="dialog" aria-modal="true" aria-labelledby="teacher-boon-title">
            <div class="tb-sky" aria-hidden="true">
                <span class="tb-sky__sun"></span>
                <span class="tb-sky__puff tb-sky__puff--1"></span>
                <span class="tb-sky__puff tb-sky__puff--2"></span>
                <span class="tb-sky__puff tb-sky__puff--3"></span>
            </div>

            <header class="tb-header">
                <div class="tb-crest" aria-hidden="true">
                    <span class="tb-crest__rays"></span>
                    <span class="tb-crest__gem"><i class="fas fa-wand-magic-sparkles"></i></span>
                </div>
                <div class="tb-header__text">
                    <p class="tb-eyebrow">Once a month, from you</p>
                    <h2 id="teacher-boon-title" class="tb-title">Teacher Boon</h2>
                    <p id="teacher-boon-class-name" class="tb-subtitle"></p>
                </div>
                <button id="teacher-boon-close-btn" class="gcq-close tb-close" type="button" aria-label="Close">
                    <i class="fas fa-xmark" aria-hidden="true"></i>
                </button>
            </header>

            <nav id="teacher-boon-stepper" class="tb-steps" aria-label="Teacher Boon steps"></nav>

            <div class="tb-body">
                <section class="tb-panel" data-teacher-boon-step-panel="1">
                    <p class="tb-prompt">Who shone brightest this month?</p>
                    <div id="teacher-boon-student-grid" class="tb-students"></div>
                </section>

                <section class="tb-panel" data-teacher-boon-step-panel="2">
                    <p class="tb-prompt">What are you celebrating?</p>
                    <div id="teacher-boon-presets" class="tb-reasons"></div>
                    <div class="tb-divider"><span>or in your own words</span></div>
                    <textarea id="teacher-boon-custom-reason" class="tb-note" rows="2" maxlength="160"
                        aria-label="Your own reason" placeholder="For always lending a hand…"></textarea>
                </section>

                <section class="tb-panel" data-teacher-boon-step-panel="3">
                    <div id="teacher-boon-selected-summary"></div>
                </section>
            </div>

            <footer class="tb-footer">
                <button id="teacher-boon-back-btn" class="tb-btn tb-btn--ghost hidden" type="button">
                    <i class="fas fa-arrow-left" aria-hidden="true"></i><span>Back</span>
                </button>
                <button id="teacher-boon-cancel-btn" class="tb-btn tb-btn--ghost" type="button">Cancel</button>
                <button id="teacher-boon-next-btn" class="tb-btn tb-btn--primary" type="button"></button>
                <button id="teacher-boon-confirm-btn" class="tb-btn tb-btn--bestow hidden" type="button"></button>
            </footer>

            <div id="teacher-boon-success-overlay" class="tb-success hidden" aria-live="polite">
                <span class="tb-success__rays" aria-hidden="true"></span>
                <div class="tb-success__burst" aria-hidden="true">
                    <span></span><span></span><span></span><span></span>
                    <span></span><span></span><span></span><span></span>
                </div>
                <div class="tb-success__stars" aria-hidden="true">
                    <i class="fas fa-star"></i><i class="fas fa-star"></i>
                </div>
                <p class="tb-success__title">Boon bestowed!</p>
                <p id="teacher-boon-success-copy" class="tb-success__copy"></p>
            </div>
        </div>
    </div>

    <!-- Pricing Comparison Modal -->
    <div id="pricing-modal" class="fixed inset-0 bg-slate-950/60 z-[2000] flex items-center justify-center p-4 hidden backdrop-blur-sm">
        <div class="pw-window pop-in" role="dialog" aria-modal="true" aria-labelledby="pricing-modal-title">
            <button id="pricing-modal-close-btn" aria-label="Close" class="premium-close-btn absolute top-4 right-4 bg-white/75 hover:bg-white text-slate-500 hover:text-rose-500 font-bold w-10 h-10 rounded-full bubbly-button z-50 transition-colors">&times;</button>
            
            <div class="pw-sky">
                <h2 id="pricing-modal-title" class="pw-sky__title">🏆 Choose Your Quest Plan</h2>
                <p class="pw-sky__line">Unlock powerful features to transform your English teaching adventure</p>
            </div>
            
            <div class="pw-body">
                <div class="pw-plans">
                    <!-- Starter Tier -->
                    <div class="pw-plan pw-plan--starter">
                        <div class="pw-plan__head">
                            <h3 class="pw-plan__name">Starter</h3>
                            ${pricingHeaderPrice('starter')}
                            <p class="pw-plan__line">Perfect for getting started</p>
                        </div>
                        <div class="pw-plan__list">
                            <h4>Core Features:</h4>
                            <ul class="space-y-2 text-sm">
                                <li class="flex items-start gap-2"><i class="fas fa-check mt-0.5" aria-hidden="true"></i><span>Award Stars (four virtues)</span></li>
                                <li class="flex items-start gap-2"><i class="fas fa-check text-green-500 mt-0.5"></i><span>Ceremony of the Month</span></li>
                                <li class="flex items-start gap-2"><i class="fas fa-check text-green-500 mt-0.5"></i><span>Quest Assignment & Attendance</span></li>
                                <li class="flex items-start gap-2"><i class="fas fa-check text-green-500 mt-0.5"></i><span>Quest Bounties</span></li>
                                <li class="flex items-start gap-2"><i class="fas fa-check text-green-500 mt-0.5"></i><span>Mystic Market artifacts</span></li>
                                <li class="flex items-start gap-2"><i class="fas fa-check text-green-500 mt-0.5"></i><span>Hero's Boon & Teacher Boon</span></li>
                                <li class="flex items-start gap-2"><i class="fas fa-check text-green-500 mt-0.5"></i><span>Team Quest map</span></li>
                                <li class="flex items-start gap-2"><i class="fas fa-check text-green-500 mt-0.5"></i><span>Hero's Challenge</span></li>
                                <li class="flex items-start gap-2"><i class="fas fa-check text-green-500 mt-0.5"></i><span>Projector Mode</span></li>
                                <li class="flex items-start gap-2"><i class="fas fa-check text-green-500 mt-0.5"></i><span>Hero's Chronicle (notes only)</span></li>
                            </ul>
                        </div>
                    </div>
                    
                    <!-- Pro Tier -->
                    <div class="pw-plan pw-plan--pro">
                        <div class="pw-plan__ribbon">MOST POPULAR</div>
                        <div class="pw-plan__head">
                            <h3 class="pw-plan__name">Pro</h3>
                            ${pricingHeaderPrice('pro')}
                            <p class="text-indigo-100 text-sm">Complete classroom management</p>
                        </div>
                        <div class="p-4">
                            <h4 class="font-semibold text-gray-700 mb-3">All Starter +:</h4>
                            <ul class="space-y-2 text-sm">
                                <li class="flex items-start gap-2"><i class="fas fa-check text-green-500 mt-0.5"></i><span>🏰 Guilds system & sorting quiz</span></li>
                                <li class="flex items-start gap-2"><i class="fas fa-check text-green-500 mt-0.5"></i><span>⚔️ Hero Classes & Skill Tree</span></li>
                                <li class="flex items-start gap-2"><i class="fas fa-check text-green-500 mt-0.5"></i><span>📅 Quest Calendar & Day Planner</span></li>
                                <li class="flex items-start gap-2"><i class="fas fa-check text-green-500 mt-0.5"></i><span>🗓️ My Planning (class end dates)</span></li>
                                <li class="flex items-start gap-2"><i class="fas fa-check text-green-500 mt-0.5"></i><span>📜 Scholar's Scroll (tests/dictations)</span></li>
                                <li class="flex items-start gap-2"><i class="fas fa-check text-green-500 mt-0.5"></i><span>📓 Adventure Log (manual entries and your own pictures)</span></li>
                                <li class="flex items-start gap-2"><i class="fas fa-check text-green-500 mt-0.5"></i><span>🔥 Hero Campfire & Ember Oaths</span></li>
                                <li class="flex items-start gap-2"><i class="fas fa-check text-green-500 mt-0.5"></i><span>🪄 Quest Remote (your phone runs the projector) & Showdown Arena</span></li>
                                <li class="flex items-start gap-2"><i class="fas fa-check text-green-500 mt-0.5"></i><span>📋 Attendance Chronicle</span></li>
                                <li class="flex items-start gap-2"><i class="fas fa-check text-green-500 mt-0.5"></i><span>🔄 Pending Makeups (missing test grades)</span></li>
                                <li class="flex items-start gap-2"><i class="fas fa-check text-green-500 mt-0.5"></i><span>🏆 Hall of Heroes (Hero of the Day)</span></li>
                                <li class="flex items-start gap-2"><i class="fas fa-check text-green-500 mt-0.5"></i><span>👨‍👩‍👧 Family Access / Family Portal</span></li>
                            </ul>
                        </div>
                    </div>
                    
                    <!-- Elite Tier -->
                    <div class="pw-plan pw-plan--elite">
                        <div class="pw-plan__head">
                            <h3 class="pw-plan__name">Elite</h3>
                            ${pricingHeaderPrice('elite')}
                            <p class="text-purple-100 text-sm">Ultimate AI-powered experience</p>
                        </div>
                        <div class="p-4">
                            <h4 class="font-semibold text-gray-700 mb-3">All Pro +:</h4>
                            <ul class="space-y-2 text-sm">
                                <li class="flex items-start gap-2"><i class="fas fa-check text-green-500 mt-0.5"></i><span>🏆 AI-powered Quiz of the Week</span></li>
                                <li class="flex items-start gap-2"><i class="fas fa-check text-green-500 mt-0.5"></i><span>🤖 Personalised Adventure Log from your class activity, with AI pictures</span></li>
                                <li class="flex items-start gap-2"><i class="fas fa-check text-green-500 mt-0.5"></i><span>✏️ Edit AI-generated entries</span></li>
                                <li class="flex items-start gap-2"><i class="fas fa-check text-green-500 mt-0.5"></i><span>🎯 Training Grounds (Story Weavers + 3 class games)</span></li>
                                <li class="flex items-start gap-2"><i class="fas fa-check text-green-500 mt-0.5"></i><span>🔤 Word of the Day</span></li>
                                <li class="flex items-start gap-2"><i class="fas fa-check text-green-500 mt-0.5"></i><span>🐉 Familiars (magical companions)</span></li>
                                <li class="flex items-start gap-2"><i class="fas fa-check text-green-500 mt-0.5"></i><span>🔮 Hero's Chronicle Oracle</span></li>
                                <li class="flex items-start gap-2"><i class="fas fa-check text-green-500 mt-0.5"></i><span>🎭 AI avatars</span></li>
                                <li class="flex items-start gap-2"><i class="fas fa-check text-green-500 mt-0.5"></i><span>📄 AI reports & certificates</span></li>
                                <li class="flex items-start gap-2"><i class="fas fa-check text-green-500 mt-0.5"></i><span>🎨 AI story images</span></li>
                                <li class="flex items-start gap-2"><i class="fas fa-check text-green-500 mt-0.5"></i><span>🛒 Market Restock & Festival Stall</span></li>
                                <li class="flex items-start gap-2"><i class="fas fa-check text-green-500 mt-0.5"></i><span>🏛️ School Office (Secretary)</span></li>
                                <li class="flex items-start gap-2"><i class="fas fa-check text-green-500 mt-0.5"></i><span>🌟 Priority support</span></li>
                            </ul>
                        </div>
                    </div>
                </div>
                
                <div class="pw-why">
                    <h4 class="mb-2">💡 Why upgrade?</h4>
                    <p class="text-sm text-gray-600 mb-3">Each tier builds upon the previous one, giving you more powerful tools to engage your students and save time. Summer is always free: monthly plans are charged September to June only; yearly covers the whole school year for about 20% less. Prices are before VAT (24%).</p>
                    <div class="grid grid-cols-1 md:grid-cols-3 gap-4 text-sm">
                        <div class="text-center">
                            <div class="text-2xl mb-1">🌱</div>
                            <strong>Starter:</strong> Perfect for testing the waters
                        </div>
                        <div class="text-center">
                            <div class="text-2xl mb-1">🚀</div>
                            <strong>Pro:</strong> Complete classroom ecosystem
                        </div>
                        <div class="text-center">
                            <div class="text-2xl mb-1">✨</div>
                            <strong>Elite:</strong> AI-powered magic that saves hours
                        </div>
                    </div>
                </div>
            </div>
        </div>
    </div>
`;
