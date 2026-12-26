// templates/app/tabs/options.js
// Teacher Settings: a shelf of books (the pages, always in sight) and the open page beside it.
// The books are the real buttons; on a phone the same buttons are driven from a sheet (mobile/teacher.js).
// Icons with data-dk-icon are drawn by ui/deskIcons.mjs#fillDeskIcons when the tab first opens.

export const optionsTabHTML = `
            <div id="options-tab" class="app-tab hidden">
                <div class="ts-room">

                    <nav class="options-subtab-bar" aria-label="Settings pages">
                        <div class="ts-rail">
                            <div class="ts-shelf" role="group" aria-label="My classes">
                                <p class="ts-shelf__name">My classes</p>
                                <button type="button" class="options-subtab-btn options-subtab-active" data-options-tab="classes" data-hint="Your classes and their students"><span class="ts-book__icon" data-dk-icon="classes" aria-hidden="true"></span><span class="ts-book__name">Classes</span></button>
                                <button type="button" class="options-subtab-btn" data-options-tab="planning" data-hint="The last lesson day of a class"><span class="ts-book__icon" data-dk-icon="planning" aria-hidden="true"></span><span class="ts-book__name">Planning</span></button>
                                <button type="button" class="options-subtab-btn" data-options-tab="assessments" data-hint="How tests and dictations are marked"><span class="ts-book__icon" data-dk-icon="grading" aria-hidden="true"></span><span class="ts-book__name">Grading</span></button>
                            </div>
                            <div class="ts-shelf" role="group" aria-label="Students">
                                <p class="ts-shelf__name">Students</p>
                                <button type="button" class="options-subtab-btn" data-options-tab="manage" data-hint="Put right stars, gold or a Familiar"><span class="ts-book__icon" data-dk-icon="manage" aria-hidden="true"></span><span class="ts-book__name">Star and gold fixes</span></button>
                                <button type="button" class="options-subtab-btn" data-options-tab="access" data-hint="Parent logins for each student"><span class="ts-book__icon" data-dk-icon="access" aria-hidden="true"></span><span class="ts-book__name">Family logins</span></button>
                            </div>
                            <div class="ts-shelf" role="group" aria-label="Extras">
                                <p class="ts-shelf__name">Extras</p>
                                <button type="button" class="options-subtab-btn" data-options-tab="quiz" data-hint="A quiz from this week’s lessons"><span class="ts-book__icon" data-dk-icon="quiz" aria-hidden="true"></span><span class="ts-book__name">Quiz of the Week</span></button>
                                <button type="button" class="options-subtab-btn" data-options-tab="market" data-hint="Put this month’s stall right"><span class="ts-book__icon" data-dk-icon="market" aria-hidden="true"></span><span class="ts-book__name">Market stall</span></button>
                            </div>
                            <div class="ts-shelf" role="group" aria-label="Me">
                                <p class="ts-shelf__name">Me</p>
                                <button type="button" class="options-subtab-btn" data-options-tab="profile" data-hint="Your name, cursor and plan"><span class="ts-book__icon" data-dk-icon="profile" aria-hidden="true"></span><span class="ts-book__name">My profile</span></button>
                            </div>
                        </div>
                    </nav>

                    <div class="ts-desk">

                            <!-- ── CLASSES ── -->
                            <section class="ts-page" data-options-section="classes" data-ts-accent="classes">
                                <header class="ts-page__head">
                                    <span class="ts-page__icon" data-dk-icon="classes" aria-hidden="true"></span>
                                    <div class="ts-page__heading">
                                        <h2 class="font-title ts-page__title">My Classes</h2>
                                        <p class="ts-page__lede">Open a class to see its students, or change its name, days and times.</p>
                                    </div>
                                    <button id="open-create-class-modal-btn" type="button" class="dk-btn dk-btn--gold ts-page__action bubbly-button">
                                        <i class="fas fa-plus" aria-hidden="true"></i>
                                        <span>Add a class</span>
                                    </button>
                                </header>
                                <div id="class-list" class="mc-grid"></div>
                            </section>

                            <!-- ── PLANNING ── -->
                            <section class="ts-page-wrap hidden" data-options-section="planning">
                                <button type="button" id="options-planning-locked" class="options-tier-locked hidden">
                                    <span class="options-tier-locked-icon" data-dk-icon="planning" aria-hidden="true"></span>
                                    <span class="options-tier-locked-title">Planning tools</span>
                                    <span class="options-tier-locked-text">Set the last lesson day of each class. School-wide dates are kept by the School Office.</span>
                                    <span class="options-tier-locked-badge">See the Pro plan</span>
                                </button>
                                <div id="options-planning-content" class="ts-page" data-ts-accent="planning">
                                <header class="ts-page__head">
                                    <span class="ts-page__icon" data-dk-icon="planning" aria-hidden="true"></span>
                                    <div class="ts-page__heading">
                                        <h2 class="font-title ts-page__title">Last lesson day</h2>
                                        <p class="ts-page__lede">When does this class finish for the year? After that day it leaves your day-by-day schedule.</p>
                                    </div>
                                </header>
                                    <div class="ts-classbar" data-ts-classbar></div>
                                    <div id="class-end-dates-list" class="ts-planning__list">
                                        <!-- Filled by renderClassEndDatesList() -->
                                    </div>
                                    <div class="ts-savebar">
                                        <p class="ts-savebar__note">Holidays for the whole school are set by the School Office. They already show in your calendar.</p>
                                        <button type="button" id="save-class-end-dates-btn" disabled class="dk-btn dk-btn--gold bubbly-button">
                                            <i class="fas fa-check" aria-hidden="true"></i> Save this day
                                        </button>
                                    </div>
                                </div>
                            </section>

                            <!-- ── GRADING ── -->
                            <section class="ts-page hidden" data-options-section="assessments" data-ts-accent="assessments" data-grading-tab="classes" data-grading-kind="tests">
                                <header class="ts-page__head">
                                    <span class="ts-page__icon" data-dk-icon="grading" aria-hidden="true"></span>
                                    <div class="ts-page__heading">
                                        <h2 class="font-title ts-page__title">Class Grading</h2>
                                        <p class="ts-page__lede">Choose how tests and dictations are marked in each class you teach.</p>
                                    </div>
                                    <div class="class-grading-switch ts-switch" role="tablist" aria-label="Class Grading sections">
                                        <button type="button" class="class-grading-switch__btn is-active" data-grading-tab="classes" role="tab" aria-selected="true">My classes</button>
                                        <button type="button" class="class-grading-switch__btn" data-grading-tab="school" role="tab" aria-selected="false">School rules</button>
                                    </div>
                                </header>
                                <div class="class-grading-panel hidden" data-grading-panel="school">
                                    <p class="class-grading-panel__lead">These are the school’s rules for each league. Only the School Office can change them.</p>
                                    <div id="options-assessment-defaults-editor"></div>
                                </div>
                                <div class="class-grading-panel" data-grading-panel="classes">
                                    <div class="class-grading-toolbar">
                                        <label class="class-grading-class-picker">
                                            <span class="dk-label">Class</span>
                                            <select id="class-grading-class-select" class="dk-field"></select>
                                        </label>
                                        <div class="class-grading-kind ts-switch" role="tablist" aria-label="Tests or dictations">
                                            <button type="button" class="class-grading-kind__btn is-active" data-grading-kind="tests" role="tab" aria-selected="true">Tests</button>
                                            <button type="button" class="class-grading-kind__btn" data-grading-kind="dictations" role="tab" aria-selected="false">Dictations</button>
                                        </div>
                                    </div>
                                    <div id="options-class-assessment-editor"></div>
                                    <div class="ts-savebar">
                                        <p class="ts-savebar__note">Saves the grading of all your classes together.</p>
                                        <button type="button" id="save-assessment-settings-btn" class="dk-btn dk-btn--gold bubbly-button">
                                            <i class="fas fa-check" aria-hidden="true"></i> Save grading
                                        </button>
                                    </div>
                                </div>
                            </section>

                            <!-- ── STAR AND GOLD FIXES (Student Tools) ── -->
                            <section class="ts-page hidden" data-options-section="manage" data-ts-accent="manage">
                                <header class="ts-page__head">
                                    <span class="ts-page__icon" data-dk-icon="manage" aria-hidden="true"></span>
                                    <div class="ts-page__heading">
                                        <h2 class="font-title ts-page__title">Star and gold fixes</h2>
                                        <p class="ts-page__lede">Something went wrong in a lesson? Put it right here. What would you like to mend?</p>
                                    </div>
                                    <div class="ts-switch ts-mend" role="tablist" aria-label="What to mend">
                                        <button type="button" class="ts-mend__btn is-active" data-ts-mend="stars" role="tab" aria-selected="true" aria-controls="star-manager-root">Stars</button>
                                        <button type="button" class="ts-mend__btn" data-ts-mend="gold" role="tab" aria-selected="false" aria-controls="ts-mend-gold">Gold</button>
                                        <button type="button" class="ts-mend__btn" data-ts-mend="forge" role="tab" aria-selected="false" aria-controls="ts-mend-forge">Familiar</button>
                                    </div>
                                </header>
                                <div class="ts-tools" data-ts-mend="stars">
                                    <article class="sm" id="star-manager-root" data-ts-card="stars" role="tabpanel" aria-label="Student Star Manager">
                                        <p class="gcq-wait"><i class="fas fa-star fa-spin" aria-hidden="true"></i> Opening the star chart…</p>
                                    </article>

                                    <article class="ts-card" id="ts-mend-gold" data-ts-card="gold" role="tabpanel" aria-labelledby="ts-gold-title">
                                        <header class="ts-card__head">
                                            <span class="ts-card__icon" data-dk-icon="gold" aria-hidden="true"></span>
                                            <div>
                                                <h3 id="ts-gold-title" class="font-title ts-card__title">Set a student’s gold</h3>
                                                <p class="ts-card__hint">Choose the student, type how much gold they should have, and save.</p>
                                            </div>
                                        </header>
                                        <div class="ts-card__body">
                                            <label class="ts-field" for="economy-student-select">
                                                <span class="dk-label">Student</span>
                                                <select id="economy-student-select" class="dk-field">
                                                    <option value="">Loading...</option>
                                                </select>
                                            </label>
                                            <label class="ts-field" for="economy-gold-input">
                                                <span class="dk-label">Gold in the purse</span>
                                                <span class="ts-coin-input">
                                                    <input type="number" id="economy-gold-input" class="dk-field ts-input--gold" placeholder="0">
                                                    <span class="ts-coin-input__coin" aria-hidden="true"><i class="gq-gold" aria-hidden="true"></i></span>
                                                </span>
                                            </label>
                                            <button type="button" id="save-gold-btn" class="dk-btn dk-btn--gold bubbly-button" disabled>
                                                <i class="fas fa-check" aria-hidden="true"></i> Save the gold
                                            </button>
                                        </div>
                                    </article>

                                    <article class="ts-card" id="ts-mend-forge" data-ts-card="forge" role="tabpanel" aria-labelledby="ts-forge-title">
                                        <header class="ts-card__head">
                                            <span class="ts-card__icon" data-dk-icon="familiar" aria-hidden="true"></span>
                                            <div>
                                                <h3 id="ts-forge-title" class="font-title ts-card__title">Give a Familiar a new look</h3>
                                                <p class="ts-card__hint">The look is a surprise. Its stage, stars and name stay the same.</p>
                                            </div>
                                        </header>
                                        <div class="ts-card__body">
                                            <label class="ts-field" for="familiar-maintenance-student-select">
                                                <span class="dk-label">Student</span>
                                                <select id="familiar-maintenance-student-select" class="dk-field">
                                                    <option value="">Loading familiars...</option>
                                                </select>
                                            </label>
                                            <div id="familiar-maintenance-status" class="ts-note" aria-live="polite">
                                                Choose a student to see their Familiar and give it a new look.
                                            </div>
                                            <button type="button" id="familiar-regenerate-btn" class="dk-btn bubbly-button" disabled>
                                                <i class="fas fa-wand-sparkles" aria-hidden="true"></i> Give it a new look
                                            </button>
                                        </div>
                                    </article>
                                </div>
                            </section>

                            <!-- ── FAMILY LOGINS (Family Access) ── -->
                            <section class="ts-page hidden" data-options-section="access" data-ts-accent="access">
                                <header class="ts-page__head">
                                    <span class="ts-page__icon" data-dk-icon="access" aria-hidden="true"></span>
                                    <div class="ts-page__heading">
                                        <h2 class="font-title ts-page__title">Family Access</h2>
                                        <p class="ts-page__lede">Give each family a login. They can follow progress, homework and school messages at home.</p>
                                    </div>
                                </header>
                                <div id="options-access-content"><p class="gcq-wait"><i class="fas fa-spinner fa-spin" aria-hidden="true"></i> Looking up the family logins…</p></div>
                            </section>

                            <!-- Quiz of the Week section -->
                            <section class="ts-page-wrap hidden" data-options-section="quiz">
                                <button type="button" id="options-quiz-locked" class="options-tier-locked hidden">
                                    <span class="options-tier-locked-icon" data-dk-icon="quiz" aria-hidden="true"></span>
                                    <span class="options-tier-locked-title">Quiz of the Week</span>
                                    <span class="options-tier-locked-text">A weekly quiz written from your own lessons.</span>
                                    <span class="options-tier-locked-badge">See the Elite plan</span>
                                </button>
                                <div id="options-quiz-content" class="qwk ts-page hidden" data-ts-accent="quiz">
                                <header class="ts-page__head qwk-head">
                                    <span class="ts-page__icon" data-dk-icon="quiz" aria-hidden="true"></span>
                                    <div class="ts-page__heading">
                                        <h2 class="font-title ts-page__title">Quiz of the Week</h2>
                                        <p class="ts-page__lede">A quiz show about what your class is learning. Plan it here; the class plays it from Home during a lesson.</p>
                                    </div>
                                        <div id="qwk-class-chip" class="qwk-class hidden">
                                            <span id="qwk-class-logo" class="qwk-class__logo" aria-hidden="true"></span>
                                            <span class="qwk-class__copy">
                                                <span id="qwk-class-name" class="qwk-class__name"></span>
                                                <span id="qwk-class-meta" class="qwk-class__meta"></span>
                                            </span>
                                        </div>
                                </header>
                                    <div class="ts-classbar" data-ts-classbar></div>

                                    <div id="qwk-no-class" class="qwk-empty">
                                        <span class="qwk-empty__icon" aria-hidden="true">🎟️</span>
                                        <p class="qwk-empty__title">Choose a class first</p>
                                        <p class="qwk-empty__text">Pick a class in the header and its quiz for this week appears here.</p>
                                    </div>

                                    <div id="qwk-body" class="qwk-body hidden">
                                        <!-- ── THIS WEEK ── -->
                                        <article id="qwk-week" class="qwk-week" data-tone="idle" aria-live="polite">
                                            <div class="qwk-week__top">
                                                <span id="qwk-week-icon" class="qwk-week__icon" aria-hidden="true">✨</span>
                                                <div class="qwk-week__copy">
                                                    <p id="qwk-week-eyebrow" class="qwk-week__eyebrow">This week</p>
                                                    <h3 id="qwk-week-title" class="qwk-week__title">No quiz for this week yet</h3>
                                                    <p id="qwk-week-sub" class="qwk-week__sub"></p>
                                                </div>
                                            </div>
                                            <ol id="qwk-track" class="qwk-track" aria-label="Quiz steps"></ol>
                                            <div id="qwk-week-facts" class="qwk-facts"></div>
                                            <div id="qwk-gen" class="qwk-gen hidden">
                                                <div class="qwk-gen__track"><div class="qwk-gen__fill"></div></div>
                                                <div class="qwk-gen__steps">
                                                    <span data-gen-step="1" class="qwk-gen__step">Writing questions</span>
                                                    <span data-gen-step="2" class="qwk-gen__step">Drawing pictures</span>
                                                    <span data-gen-step="3" class="qwk-gen__step">Saving to the class</span>
                                                </div>
                                            </div>
                                            <div id="qwk-week-actions" class="qwk-week__actions">
                                                <button type="button" id="qwk-play-btn" class="gcq-btn gcq-btn--gold hidden"><i class="fas fa-play"></i> Open the quiz show</button>
                                                <button type="button" id="quiz-review-btn" class="gcq-btn hidden"><i class="fas fa-eye"></i> <span id="quiz-review-btn-label">Check &amp; approve</span></button>
                                                <button type="button" id="qwk-results-btn" class="gcq-btn gcq-btn--gold hidden"><i class="fas fa-trophy"></i> See the results</button>
                                                <button type="button" id="quiz-reset-btn" class="qwk-link qwk-link--danger hidden"><i class="fas fa-trash-can"></i> Delete this week's quiz</button>
                                            </div>
                                        </article>

                                        <!-- ── THE PLAN ── -->
                                        <article id="qwk-plan" class="qwk-plan" data-mode="open">
                                            <header class="qwk-plan__head">
                                                <div>
                                                    <h3 class="qwk-plan__title"><i class="fas fa-pen-ruler"></i> <span id="qwk-plan-title">Plan the quiz</span></h3>
                                                    <p id="qwk-plan-summary" class="qwk-plan__summary hidden"></p>
                                                </div>
                                                <button type="button" id="qwk-plan-toggle" class="gcq-btn gcq-btn--quiet gcq-btn--sm qwk-plan__toggle hidden"><i class="fas fa-sliders"></i> <span>Change the plan</span></button>
                                            </header>
                                            <p id="qwk-plan-locked" class="qwk-plan__locked hidden"><i class="fas fa-lock"></i> This week's quiz has been played, so its plan is closed. Next week's opens on Saturday.</p>

                                            <div id="qwk-plan-form" class="qwk-desk">
                                                <div class="qwk-shelves">
                                                    <section class="qwk-shelf">
                                                        <h4 class="qwk-shelf__title">What has the class been learning? <small>Tap one or more topics</small></h4>
                                                        <div id="qwk-topics" class="qwk-topics"></div>
                                                    </section>
                                                    <section class="qwk-shelf" id="qwk-met-shelf">
                                                        <h4 class="qwk-shelf__title">Words you met together <small>From your stories, Words of the Day and quizzes</small>
                                                            <button type="button" id="qwk-met-all" class="qwk-link">Take all</button></h4>
                                                        <div id="qwk-met" class="qwk-picks"></div>
                                                    </section>
                                                    <section class="qwk-shelf">
                                                        <h4 class="qwk-shelf__title">Grammar <small>Only if you want it</small></h4>
                                                        <div id="qwk-grammar" class="qwk-picks"></div>
                                                        <button type="button" id="qwk-grammar-more" class="qwk-link" aria-expanded="false" aria-controls="qwk-grammar-earlier"><i class="fas fa-chevron-down" aria-hidden="true"></i> <span>Earlier grammar</span></button>
                                                        <div id="qwk-grammar-earlier" class="qwk-picks" hidden></div>
                                                    </section>
                                                    <section class="qwk-shelf qwk-shelf--write">
                                                        <label class="qwk-shelf__title" for="qwk-own">Your own words <small>Type or paste them, with commas between</small></label>
                                                        <textarea id="qwk-own" class="gcq-field" rows="2" maxlength="400" placeholder="wing, fur, claw, feather"></textarea>
                                                        <label class="qwk-shelf__title" for="qwk-note">A note for the quiz writer <small>If there is something to add</small></label>
                                                        <textarea id="qwk-note" class="gcq-field" rows="2" maxlength="240" placeholder="Keep the sentences short"></textarea>
                                                    </section>
                                                    <section class="qwk-shelf">
                                                        <label class="qwk-switch" for="quiz-carry-toggle">
                                                            <input type="checkbox" id="quiz-carry-toggle" class="qwk-switch__input" />
                                                            <span class="qwk-switch__track" aria-hidden="true"><span class="qwk-switch__knob"></span></span>
                                                            <span class="qwk-switch__copy">
                                                                <span class="qwk-switch__title">Bring back questions they missed</span>
                                                                <span class="qwk-switch__sub">You choose which ones return. They come first, with the answers shuffled.</span>
                                                            </span>
                                                        </label>
                                                        <div id="quiz-carry-panel" class="qwk-carry hidden" aria-live="polite">
                                                            <div class="qwk-carry__bar">
                                                                <span id="quiz-carry-summary" class="qwk-carry__summary">Looking for last week's quiz…</span>
                                                                <span class="qwk-words__tools">
                                                                    <button type="button" id="quiz-carry-all-btn" class="qwk-link">All</button>
                                                                    <button type="button" id="quiz-carry-none-btn" class="qwk-link">None</button>
                                                                </span>
                                                            </div>
                                                            <div id="quiz-carry-list" class="qwk-carry__list"></div>
                                                        </div>
                                                    </section>
                                                </div>
                                                <aside class="qwk-ticket" aria-label="What this quiz is about">
                                                    <p class="qwk-ticket__head">This quiz is about</p>
                                                    <div id="qwk-ticket-body" class="qwk-ticket__body" aria-live="polite"></div>
                                                    <div class="qwk-ticket__stub">
                                                        <div id="qwk-type" class="qwk-type" role="radiogroup" aria-label="Kind of questions"></div>
                                                        <label class="qwk-switch qwk-switch--slim" for="quiz-review-toggle">
                                                            <input type="checkbox" id="quiz-review-toggle" class="qwk-switch__input" />
                                                            <span class="qwk-switch__track" aria-hidden="true"><span class="qwk-switch__knob"></span></span>
                                                            <span class="qwk-switch__title">I check the questions first</span>
                                                        </label>
                                                        <p id="quiz-validation-msg" class="qwk-go__warn hidden" role="alert"></p>
                                                        <button type="button" id="quiz-generate-btn" class="gcq-btn gcq-btn--gold qwk-go__btn">
                                                            <i class="fas fa-wand-magic-sparkles" aria-hidden="true"></i>
                                                            <span id="quiz-generate-btn-label">Create the quiz</span>
                                                        </button>
                                                        <p id="qwk-replace-note" class="qwk-go__replace hidden"></p>
                                                    </div>
                                                </aside>
                                            </div>
                                        </article>

                                        <!-- ── PAST QUIZZES ── -->
                                        <article id="quiz-history-area" class="qwk-history hidden">
                                            <h3 class="qwk-history__title"><i class="fas fa-clock-rotate-left"></i> Past quizzes</h3>
                                            <ol id="quiz-history-list" class="qwk-history__list"></ol>
                                        </article>
                                    </div>
                                </div>
                            </section>

                            <!-- ── MARKET STALL (Market Manager) ── -->
                            <section class="ts-page-wrap hidden" data-options-section="market">
                                <button type="button" id="options-market-locked" class="options-tier-locked hidden">
                                    <span class="options-tier-locked-icon" data-dk-icon="market" aria-hidden="true"></span>
                                    <span class="options-tier-locked-title">Market Manager</span>
                                    <span class="options-tier-locked-text">Put right the pictures, words, prices and copies of this month’s treasures.</span>
                                    <span class="options-tier-locked-badge">See the Elite plan</span>
                                </button>
                                <div id="options-market-content" class="ts-page hidden" data-ts-accent="market">
                                <header class="ts-page__head">
                                    <span class="ts-page__icon" data-dk-icon="market" aria-hidden="true"></span>
                                    <div class="ts-page__heading">
                                        <h2 class="font-title ts-page__title">Market Manager</h2>
                                        <p class="ts-page__lede">This month’s treasures for one class’s stall. Press Change on a treasure to fix it.</p>
                                    </div>
                                </header>
                                    <div class="ts-classbar" data-ts-classbar></div>
                                    <div id="market-manager-class" class="ts-class-strip">Choose a class to open its stall.</div>
                                    <div id="market-manager-list" class="market-manager-list"></div>
                                </div>
                            </section>

                            <!-- ── PROFILE ── -->
                            <section class="ts-page hidden" data-options-section="profile" data-ts-accent="profile">
                                <header class="ts-page__head">
                                    <span class="ts-page__icon" data-dk-icon="profile" aria-hidden="true"></span>
                                    <div class="ts-page__heading">
                                        <h2 class="font-title ts-page__title">My profile</h2>
                                        <p class="ts-page__lede">The name and the figure your classes, families and colleagues see.</p>
                                    </div>
                                </header>
                                <div class="ts-profile">
                                    <div class="ts-profile__side">
                                        <div class="ts-badge">
                                            <span class="ts-badge__clip" aria-hidden="true"></span>
                                            <button type="button" class="ts-badge__figure qmr-arch" aria-label="Say hello to your figure"></button>
                                            <div class="ts-badge__photo" id="ts-badge-initials" aria-hidden="true">?</div>
                                            <div class="ts-badge__name font-title" id="ts-badge-name" aria-hidden="true">Your name</div>
                                            <div class="ts-badge__role" aria-hidden="true">Teacher</div>
                                        </div>
                                        <button type="button" id="teacher-hero-btn" class="dk-btn dk-btn--quiet"><b data-dk-icon="portrait" aria-hidden="true"></b><span>Make my figure</span></button>
                                    </div>
                                    <div class="ts-profile__form">
                                        <label class="ts-field" for="teacher-name-input">
                                            <span class="dk-label">Your display name</span>
                                            <input type="text" id="teacher-name-input" class="dk-field" autocomplete="off" placeholder="e.g. Ms. Papadaki">
                                        </label>
                                        <button type="button" id="save-teacher-name-btn" class="dk-btn dk-btn--gold bubbly-button">
                                            <i class="fas fa-check" aria-hidden="true"></i> Save my name
                                        </button>
                                        <label class="ts-option quest-cursor-preference" for="quest-cursor-toggle">
                                            <input type="checkbox" id="quest-cursor-toggle" class="ts-option__box" checked>
                                            <span class="ts-option__copy"><strong>Quest cursor</strong><small>Use the app’s own mouse pointer on this computer.</small></span>
                                        </label>
                                    </div>
                                </div>
                                <div id="options-tier-summary"></div>
                            </section>
                    </div>
                </div>
            </div>

`;
