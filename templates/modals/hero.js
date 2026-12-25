// templates/modals/hero.js
// Hero celebration, hero stats, hero chronicle, prodigy
import { PRODIGY_HALL_DEFS_SVG, PRODIGY_ROSE_WINDOW_SVG } from '../../ui/modals/prodigyHallView.js';

export const heroModalsHTML = `
    <div id="hero-celebration-modal" class="hdd fixed inset-0 z-[95] hidden" role="dialog" aria-modal="true" aria-label="Hero of the Day" tabindex="-1" data-own-sound>
        <div class="hdd-stage"></div>
        <div class="hdd-landing">
            <h2 class="hdd-ribbon"><span id="hero-celebration-name"></span></h2>
            <div class="hdd-story">
                <p class="hdd-story__line"></p>
                <p class="hdd-story__small">Everyone’s day comes.</p>
            </div>
            <button id="hero-celebration-close-btn" type="button" class="hdd-huzzah gcq-btn gcq-btn--gold">Huzzah!</button>
        </div>
        <button type="button" class="hdd-skip">Skip</button>
    </div>

    <!-- The hero level-up moment: filled by ui/modals/heroLevelUp.js -->
    <div id="hero-level-up-modal" class="hlu hidden" role="dialog" aria-modal="true" aria-labelledby="hlu-title"></div>

    <div id="hero-chronicle-modal"
        class="hc-overlay fixed inset-0 z-[72] flex items-center justify-center p-3 sm:p-5 hidden"
        role="dialog" aria-modal="true" aria-labelledby="hero-chronicle-title" data-chronicle-tab="notes">
        <div class="hc-book pop-in">
            <span class="hc-book__corner hc-book__corner--tl" aria-hidden="true"></span>
            <span class="hc-book__corner hc-book__corner--tr" aria-hidden="true"></span>
            <span class="hc-book__bookmark" aria-hidden="true"></span>

            <!-- Cover: the hero's portrait, the book's title and the bookmark tabs -->
            <header class="hc-cover">
                <div class="hc-cover__hero">
                    <div class="hc-medallion" aria-hidden="true">
                        <div id="hero-chronicle-avatar" class="hc-medallion__portrait">
                            <!-- Avatar injected here -->
                        </div>
                    </div>
                    <div class="hc-cover__titles">
                        <h2 id="hero-chronicle-title" class="hc-cover__title font-title">Hero's Chronicle</h2>
                        <p id="hero-chronicle-student-name" class="hc-cover__name"></p>
                        <button type="button" id="hero-chronicle-greenhouse-btn" class="hc-greenhouse-link" title="See this hero among the whole class">
                            <span class="hc-greenhouse-link__seed" aria-hidden="true"><i class="fas fa-seedling"></i></span><span data-ribbon-label>In the class</span><i class="fas fa-arrow-right hc-greenhouse-link__go" aria-hidden="true"></i>
                        </button>
                    </div>
                </div>

                <div class="hc-tabs" role="tablist" aria-label="Chronicle sections">
                    <button type="button" id="chronicle-tab-notes" role="tab" aria-selected="true" aria-controls="hero-chronicle-content-notes"
                        class="hero-chronicle-tab-btn hc-tab hc-tab--notes active">
                        <span class="hc-tab__icon" aria-hidden="true"><i class="fas fa-feather-pointed"></i></span>
                        <span class="hc-tab__text"><span class="hc-tab__label">Notes</span><span class="hc-tab__hint">Deeds you record</span></span>
                    </button>
                    <button type="button" id="chronicle-tab-oaths" role="tab" aria-selected="false" aria-controls="hero-chronicle-content-oaths"
                        class="hero-chronicle-tab-btn hc-tab hc-tab--oaths">
                        <span class="hc-tab__icon" aria-hidden="true"><i class="fas fa-fire-flame-curved"></i></span>
                        <span class="hc-tab__text"><span class="hc-tab__label">Oaths</span><span class="hc-tab__hint">Promises they keep</span></span>
                    </button>
                    <button type="button" id="chronicle-tab-oracle" role="tab" aria-selected="false" aria-controls="hero-chronicle-content-oracle"
                        class="hero-chronicle-tab-btn hc-tab hc-tab--oracle">
                        <span class="hc-tab__icon" aria-hidden="true"><i class="fas fa-wand-sparkles"></i></span>
                        <span class="hc-tab__text"><span class="hc-tab__label">The Oracle</span><span class="hc-tab__hint">AI counsel</span></span>
                    </button>
                </div>

                <button type="button" id="hero-chronicle-close-btn" class="gcq-close gcq-close--dark hc-close" aria-label="Close Hero's Chronicle">
                    <i class="fas fa-times" aria-hidden="true"></i>
                </button>
            </header>

            <!-- Pages -->
            <div class="hc-pages">

                <!-- Notes: history of deeds on the left page, the quill on the right -->
                <div id="hero-chronicle-content-notes" role="tabpanel" aria-labelledby="chronicle-tab-notes" class="hc-panel hc-panel--notes">
                    <section class="hc-page hc-page--history" aria-label="History of deeds">
                        <div class="hc-page__head">
                            <h3 class="hc-page__title"><i class="fas fa-scroll" aria-hidden="true"></i> History of Deeds</h3>
                            <span id="chronicle-note-count" class="hc-tally">0 Notes</span>
                        </div>
                        <div id="hero-chronicle-notes-feed" class="hc-feed">
                            <!-- Notes injected here -->
                        </div>
                    </section>

                    <section class="hc-page hc-page--quill" aria-labelledby="hc-quill-title">
                        <form id="hero-chronicle-note-form" class="hc-quill">
                            <input type="hidden" id="hero-chronicle-note-id">
                            <div class="hc-quill__head">
                                <span class="hc-quill__nib" aria-hidden="true"><i class="fas fa-pen-nib"></i></span>
                                <div>
                                    <h3 id="hc-quill-title" class="hc-quill__title font-title">
                                        <span class="hc-quill__title-new">Write an entry</span>
                                        <span class="hc-quill__title-edit">Editing an entry</span>
                                    </h3>
                                    <p class="hc-quill__sub">Private to you. Parents never see these notes.</p>
                                </div>
                            </div>

                            <div class="hc-field">
                                <label for="hero-chronicle-note-category" class="hc-field__label">What is it about?</label>
                                <div class="hc-cats" role="radiogroup" aria-label="Focus category">
                                    <button type="button" class="hc-cat hc-cat--general" data-category="General" role="radio" aria-checked="true"><i class="fas fa-bookmark" aria-hidden="true"></i>General</button>
                                    <button type="button" class="hc-cat hc-cat--academic" data-category="Academic" role="radio" aria-checked="false"><i class="fas fa-graduation-cap" aria-hidden="true"></i>Academic</button>
                                    <button type="button" class="hc-cat hc-cat--behavior" data-category="Behavior" role="radio" aria-checked="false"><i class="fas fa-masks-theater" aria-hidden="true"></i>Behavior</button>
                                    <button type="button" class="hc-cat hc-cat--social" data-category="Social" role="radio" aria-checked="false"><i class="fas fa-comments" aria-hidden="true"></i>Social</button>
                                    <button type="button" class="hc-cat hc-cat--goals" data-category="Goals" role="radio" aria-checked="false"><i class="fas fa-bullseye" aria-hidden="true"></i>Goals</button>
                                </div>
                                <select id="hero-chronicle-note-category" class="hc-visually-hidden" tabindex="-1" aria-hidden="true">
                                    <option value="General">📓 General</option>
                                    <option value="Academic">🎓 Academic</option>
                                    <option value="Behavior">🎭 Behavior</option>
                                    <option value="Social">💬 Social</option>
                                    <option value="Goals">🎯 Goals</option>
                                </select>
                            </div>

                            <div class="hc-field hc-field--grow">
                                <label for="hero-chronicle-note-text" class="hc-field__label">What happened?</label>
                                <textarea id="hero-chronicle-note-text" rows="5" class="hc-lined"
                                    placeholder="What happened on today's quest?"></textarea>
                                <p id="hc-quill-hears" class="hc-hears" aria-live="polite"></p>
                            </div>

                            <div class="hc-quill__actions">
                                <button type="submit" class="hc-seal-btn font-title">Save Note</button>
                                <button type="button" id="hero-chronicle-cancel-edit-btn" class="hc-ghost-btn hidden">Cancel Editing</button>
                            </div>
                        </form>
                    </section>
                </div>

                <!-- Oaths: rendered by ui/modals/emberOaths.js -->
                <div id="hero-chronicle-content-oaths" role="tabpanel" aria-labelledby="chronicle-tab-oaths" class="hc-panel hc-panel--oaths hidden"></div>

                <!-- The Oracle: choose a counsel, read the answer -->
                <div id="hero-chronicle-content-oracle" role="tabpanel" aria-labelledby="chronicle-tab-oracle" class="hc-panel hc-panel--oracle hidden">
                    <aside class="hc-oracle-side">
                        <div class="hc-oracle-ask">
                            <span class="hc-orb hc-orb--small" aria-hidden="true"></span>
                            <div>
                                <h3 class="hc-oracle-ask__title font-title">Ask the Oracle</h3>
                                <p class="hc-oracle-ask__sub">It reads what you wrote, then the papers and stars.</p>
                            </div>
                        </div>

                        <div class="hc-counsels">
                            <button type="button" data-type="teacher" class="ai-insight-btn hc-counsel">
                                <span class="hc-counsel__glyph" aria-hidden="true">🧑‍🏫</span>
                                <span class="hc-counsel__text"><span class="hc-counsel__name">Teaching Plan</span><span class="hc-counsel__hint">Moves that answer your notes</span></span>
                            </button>
                            <button type="button" data-type="analysis" class="ai-insight-btn hc-counsel">
                                <span class="hc-counsel__glyph" aria-hidden="true">🔍</span>
                                <span class="hc-counsel__text"><span class="hc-counsel__name">Deep Reading</span><span class="hc-counsel__hint">Patterns, causes, blind spots</span></span>
                            </button>
                            <button type="button" data-type="goal" class="ai-insight-btn hc-counsel">
                                <span class="hc-counsel__glyph" aria-hidden="true">🎯</span>
                                <span class="hc-counsel__text"><span class="hc-counsel__name">Hero's Goal</span><span class="hc-counsel__hint">A four-week target and an oath</span></span>
                            </button>
                            <button type="button" data-type="parent" class="ai-insight-btn hc-counsel">
                                <span class="hc-counsel__glyph" aria-hidden="true">👪</span>
                                <span class="hc-counsel__text"><span class="hc-counsel__name">Parent Summary</span><span class="hc-counsel__hint">Warm, honest, with home tips</span></span>
                            </button>
                        </div>

                        <form id="hero-chronicle-ask-form" class="hc-ask" autocomplete="off">
                            <label for="hero-chronicle-ask-input" class="hc-ask__label">Ask about this hero</label>
                            <div class="hc-ask__row">
                                <input id="hero-chronicle-ask-input" class="hc-ask__input" type="text" maxlength="300" placeholder="Why is she quiet in pair work?">
                                <button type="submit" class="hc-ask__btn" aria-label="Ask the Oracle"><i class="fas fa-paper-plane" aria-hidden="true"></i></button>
                            </div>
                        </form>

                        <button type="button" id="hero-chronicle-publish-parent-btn" class="hc-publish">
                            <span class="hc-publish__icon" aria-hidden="true"><i class="fas fa-paper-plane"></i></span>
                            <span class="hc-publish__text"><span class="hc-publish__name">Publish to Parent Portal</span><span class="hc-publish__hint">Writes a parent-safe summary families can read</span></span>
                        </button>
                    </aside>

                    <section class="hc-oracle-main" aria-label="The Oracle's response">
                        <div class="hc-oracle-main__head">
                            <h3 class="hc-page__title"><i class="fas fa-eye" aria-hidden="true"></i> The Oracle's Page</h3>
                            <div id="oracle-status-badge" class="hc-oracle-badge">
                                <span aria-hidden="true"></span>
                                Elite AI Active
                            </div>
                        </div>
                        <div id="hero-chronicle-ai-output" class="hc-oracle-sheet rich-text" aria-live="polite">
                            <div class="hc-oracle-empty">
                                <span class="hc-orb" aria-hidden="true"></span>
                                <p>The Oracle is opening the notes…</p>
                            </div>
                        </div>
                    </section>
                </div>

            </div>
        </div>
    </div>

    <div id="prodigy-modal" class="ph-backdrop fixed inset-0 z-[95] flex items-center justify-center p-2 sm:p-4 hidden">
        <div class="prodigy-hall-shell ph-hall pop-in" role="dialog" aria-modal="true" aria-labelledby="prodigy-hall-title">
            ${PRODIGY_HALL_DEFS_SVG}
            <!-- The hall itself: marble wall, arches, columns, banners and the rose window's light -->
            <div class="ph-architecture" aria-hidden="true">
                <span class="ph-arch ph-arch--l"></span>
                <span class="ph-arch ph-arch--c"></span>
                <span class="ph-arch ph-arch--r"></span>
                <div class="ph-rose">${PRODIGY_ROSE_WINDOW_SVG}</div>
                <span class="ph-ray ph-ray--1"></span>
                <span class="ph-ray ph-ray--2"></span>
                <span class="ph-ray ph-ray--3"></span>
                <span class="ph-banner ph-banner--l"><span class="ph-banner__emblem"><i class="fas fa-crown"></i></span></span>
                <span class="ph-banner ph-banner--r"><span class="ph-banner__emblem"><i class="fas fa-crown"></i></span></span>
                <span class="ph-column ph-column--l"></span>
                <span class="ph-column ph-column--r"></span>
                <div class="ph-motes">
                    <span></span><span></span><span></span><span></span><span></span><span></span>
                    <span></span><span></span><span></span><span></span><span></span><span></span>
                </div>
                <span class="ph-floor"></span>
            </div>

            <header class="ph-frieze">
                <span class="ph-frieze__crest" aria-hidden="true"><i class="fas fa-landmark"></i></span>
                <div class="ph-frieze__titles">
                    <h2 id="prodigy-hall-title" class="ph-frieze__title">Hall of Prodigies</h2>
                    <p class="ph-frieze__sub">One crown for every month this school year</p>
                </div>
                <div id="prodigy-nav-container" class="ph-nav"></div>
                <button type="button" id="prodigy-close-btn" class="gcq-close ph-close" aria-label="Close Hall of Prodigies">
                    <i class="fas fa-xmark" aria-hidden="true"></i>
                </button>
            </header>

            <div id="prodigy-content" class="ph-content custom-scrollbar">
                <!-- Content injected here -->
            </div>

            <nav id="prodigy-year-strip" class="ph-year" aria-label="This year's Prodigies by month"></nav>
        </div>
    </div>
`;
