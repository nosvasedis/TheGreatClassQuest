// templates/modals/hero.js
// Hero celebration, hero stats, hero chronicle, prodigy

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
        class="hc-overlay fixed inset-0 z-[72] flex items-center justify-center hidden"
        role="dialog" aria-modal="true" aria-labelledby="hero-chronicle-student-name" data-chronicle-tab="notes">
        <div class="hc-book pop-in">

            <!-- Cover: whose book it is, and its three chapters. [data-gi] seats get their drawing from ui/growIcons.mjs -->
            <header class="hc-cover">
                <div id="hero-chronicle-avatar" class="hc-portrait dk-seat"><!-- portrait --></div>
                <div class="hc-cover__titles">
                    <p id="hero-chronicle-title" class="hc-cover__kicker">Hero's Chronicle</p>
                    <h2 id="hero-chronicle-student-name" class="hc-cover__name"></h2>
                </div>
                <button type="button" id="hero-chronicle-greenhouse-btn" class="hc-greenhouse-link" title="See this hero among the whole class">
                    <span class="hc-greenhouse-link__seed" data-gi="lantern"></span><span data-ribbon-label>In the class</span>
                </button>
                <div class="hc-tabs" role="tablist" aria-label="Chronicle sections">
                    <button type="button" id="chronicle-tab-notes" role="tab" aria-selected="true" aria-controls="hero-chronicle-content-notes" class="hero-chronicle-tab-btn hc-tab active"><span data-gi="quill"></span>Notes</button>
                    <button type="button" id="chronicle-tab-oaths" role="tab" aria-selected="false" aria-controls="hero-chronicle-content-oaths" class="hero-chronicle-tab-btn hc-tab"><span data-gi="fire"></span>Oaths</button>
                    <button type="button" id="chronicle-tab-oracle" role="tab" aria-selected="false" aria-controls="hero-chronicle-content-oracle" class="hero-chronicle-tab-btn hc-tab"><span data-gi="orb"></span>Oracle</button>
                </div>
                <button type="button" id="hero-chronicle-close-btn" class="hc-close" aria-label="Close Hero's Chronicle"><span aria-hidden="true">×</span></button>
            </header>

            <div class="hc-pages">

                <!-- Notes: the child's story on the left page, the quill on the right -->
                <div id="hero-chronicle-content-notes" role="tabpanel" aria-labelledby="chronicle-tab-notes" class="hc-panel hc-panel--notes">
                    <section class="hc-page hc-page--history" aria-label="The story so far">
                        <div class="hc-page__head">
                            <h3 class="hc-page__title">The story so far</h3>
                            <span id="chronicle-note-count" class="hc-tally">0 Notes</span>
                        </div>
                        <div id="hc-story" class="hc-story" hidden></div>
                        <div id="hero-chronicle-notes-feed" class="hc-feed"><!-- notes --></div>
                    </section>

                    <section class="hc-page hc-page--quill" aria-labelledby="hc-quill-title">
                        <form id="hero-chronicle-note-form" class="hc-quill">
                            <input type="hidden" id="hero-chronicle-note-id">
                            <div class="hc-quill__head">
                                <span data-gi="quill"></span>
                                <div>
                                    <h3 id="hc-quill-title" class="hc-page__title"><span class="hc-quill__title-new">Write a note</span><span class="hc-quill__title-edit">Change this note</span></h3>
                                    <p class="hc-quill__sub">Only for teachers. Parents never see it.</p>
                                </div>
                            </div>
                            <label for="hero-chronicle-note-text" class="hc-visually-hidden">What happened?</label>
                            <textarea id="hero-chronicle-note-text" rows="4" class="hc-lined" placeholder="What happened on today's quest?"></textarea>
                            <p id="hc-quill-hears" class="hc-hears" aria-live="polite"></p>
                            <div class="hc-cats" role="radiogroup" aria-label="What is it about?">
                                <button type="button" class="hc-cat" data-category="General" role="radio" aria-checked="true"><span data-gi="bookmark"></span>General</button>
                                <button type="button" class="hc-cat" data-category="Academic" role="radio" aria-checked="false"><span data-gi="cap"></span>Academic</button>
                                <button type="button" class="hc-cat" data-category="Behavior" role="radio" aria-checked="false"><span data-gi="mask"></span>Behavior</button>
                                <button type="button" class="hc-cat" data-category="Social" role="radio" aria-checked="false"><span data-gi="people"></span>Social</button>
                                <button type="button" class="hc-cat" data-category="Goals" role="radio" aria-checked="false"><span data-gi="target"></span>Goals</button>
                            </div>
                            <select id="hero-chronicle-note-category" class="hc-visually-hidden" tabindex="-1" aria-hidden="true">
                                <option value="General">General</option>
                                <option value="Academic">Academic</option>
                                <option value="Behavior">Behavior</option>
                                <option value="Social">Social</option>
                                <option value="Goals">Goals</option>
                            </select>
                            <div class="hc-quill__actions">
                                <button type="button" id="hero-chronicle-cancel-edit-btn" class="dk-btn dk-btn--quiet hidden">Cancel</button>
                                <button type="submit" class="dk-btn dk-btn--gold">Save Note</button>
                            </div>
                        </form>
                    </section>
                </div>

                <!-- Oaths: rendered by ui/modals/emberOaths.js -->
                <div id="hero-chronicle-content-oaths" role="tabpanel" aria-labelledby="chronicle-tab-oaths" class="hc-panel hc-panel--oaths hidden"></div>

                <!-- The Oracle: ask on the left, read on the right (ui/modals/heroOracle.js) -->
                <div id="hero-chronicle-content-oracle" role="tabpanel" aria-labelledby="chronicle-tab-oracle" class="hc-panel hc-panel--oracle hidden">
                    <aside class="hc-oracle-side">
                        <div class="hc-oracle-ask">
                            <span data-gi="orb"></span>
                            <div><h3 class="hc-page__title">Ask the Oracle</h3><p id="oracle-status-badge">From your notes, papers and stars</p></div>
                        </div>
                        <div data-advice-switch><!-- English or Greek: ui/adviceLanguageSwitch.js --></div>
                        <div class="hc-counsels">
                            <button type="button" data-type="teacher" class="ai-insight-btn hc-counsel"><span data-gi="board"></span><span class="hc-counsel__text"><b>Teaching Plan</b><small>What to do next</small></span></button>
                            <button type="button" data-type="analysis" class="ai-insight-btn hc-counsel"><span data-gi="glass"></span><span class="hc-counsel__text"><b>Deep Reading</b><small>Patterns and causes</small></span></button>
                            <button type="button" data-type="goal" class="ai-insight-btn hc-counsel"><span data-gi="target"></span><span class="hc-counsel__text"><b>Hero's Goal</b><small>One target, four weeks</small></span></button>
                            <button type="button" data-type="parent" class="ai-insight-btn hc-counsel"><span data-gi="envelope"></span><span class="hc-counsel__text"><b>Parent Summary</b><small>Warm, with tips for home</small></span></button>
                        </div>
                        <form id="hero-chronicle-ask-form" class="hc-ask" autocomplete="off">
                            <label for="hero-chronicle-ask-input">Your own question</label>
                            <div class="hc-ask__row">
                                <input id="hero-chronicle-ask-input" class="dk-field" type="text" maxlength="300" placeholder="Why so quiet in pair work?">
                                <button type="submit" class="dk-btn dk-btn--gold" aria-label="Ask the Oracle"><span data-gi="send"></span></button>
                            </div>
                        </form>
                        <button type="button" id="hero-chronicle-publish-parent-btn" class="hc-publish"><span class="hc-publish__icon" data-gi="house"></span><span class="hc-counsel__text"><b class="hc-publish__name">Publish to Parent Portal</b><small>Sends the Parent Summary</small></span></button>
                    </aside>
                    <section class="hc-oracle-main" aria-label="The Oracle's page">
                        <div id="hero-chronicle-ai-output" class="hc-oracle-sheet" aria-live="polite"></div>
                    </section>
                </div>

            </div>
        </div>
    </div>

    <div id="prodigy-modal" class="pgy-modal fixed inset-0 z-[95] hidden">
        <div class="pgy pop-in" role="dialog" aria-modal="true" aria-labelledby="prodigy-hall-title">
            <div class="pgy-veil" aria-hidden="true"><span></span></div>
            <!-- One month at a time: the arch, its Prodigy and the story (ui/modals/prodigyHallView.js) -->
            <div id="prodigy-content" class="pgy-walk"></div>
            <header class="pgy-title">
                <h2 id="prodigy-hall-title">Hall of Prodigies</h2>
                <p><b id="prodigy-class"></b><span>One crown for every month</span></p>
            </header>
            <button type="button" id="prodigy-prev-btn" class="pgy-step pgy-step--back" aria-disabled="true" aria-label="Earlier month">
                <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M14.500 5 8 12l6.500 7"/></svg><span></span>
            </button>
            <button type="button" id="prodigy-next-btn" class="pgy-step pgy-step--on" aria-disabled="true" aria-label="Later month">
                <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M9.500 5 16 12l-6.500 7"/></svg><span></span>
            </button>
            <nav id="prodigy-year-strip" class="pgy-year" aria-label="This year's Prodigies, month by month"></nav>
            <p id="prodigy-say" class="sr-only" aria-live="polite"></p>
            <button type="button" id="prodigy-close-btn" class="gcq-close pgy-close" aria-label="Close the Hall of Prodigies">
                <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M6.500 6.500l11 11M17.500 6.500l-11 11"/></svg>
            </button>
        </div>
    </div>
`;
