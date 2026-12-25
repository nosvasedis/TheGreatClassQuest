// templates/modals/hero.js
// Hero celebration, hero stats, hero chronicle, prodigy
import { PRODIGY_HALL_DEFS_SVG, PRODIGY_ROSE_WINDOW_SVG } from '../../ui/modals/prodigyHallView.js';

/** Two laurel branches around the Hero of the Day medallion. */
const HOD_LAUREL = (() => {
    const leaves = [];
    for (let i = 0; i < 8; i++) {
        for (const side of [-1, 1]) {
            // Left branch climbs from the bottom (112°) to the upper left; the right mirrors it.
            const deg = side < 0 ? 112 + i * 16 : 68 - i * 16;
            for (const [r, lean] of [[83, 24], [95, -24]]) {
                const rad = deg * Math.PI / 180;
                const x = (100 + Math.cos(rad) * r).toFixed(1);
                const y = (100 + Math.sin(rad) * r).toFixed(1);
                const tilt = (deg + lean * side * -1).toFixed(0);
                leaves.push(`<ellipse cx="${x}" cy="${y}" rx="5" ry="12" transform="rotate(${tilt} ${x} ${y})"/>`);
            }
        }
    }
    return `<g fill="#8cc06f" stroke="#3f6b2d" stroke-width="1.5">${leaves.join('')}</g>`;
})();

/** Gold petals that fall when the crown lands, and again on the final chord. */
const HOD_PETALS = Array.from({ length: 28 }, (_, i) =>
    `<i class="hod-petal" style="--i:${i % 14};--x:${(i * 37) % 96 + 2}%;--wave:${i < 14 ? 0 : 1}"></i>`).join('');

/** Sparks that burst out of the medallion as the crown lands. */
const HOD_SPARKS = Array.from({ length: 16 }, (_, i) =>
    `<i class="hod-spark" style="--a:${i * 22.5}deg;--d:${i % 2 ? 118 : 150}px"></i>`).join('');

/** Confetti that fires up from the banner on the anthem's final chord. */
const HOD_CONFETTI = Array.from({ length: 22 }, (_, i) =>
    `<i class="hod-confetti__bit" style="--a:${(i * 163) % 360}deg;--d:${150 + (i * 53) % 170}px;--r:${(i * 97) % 720}deg;--i:${i}"></i>`).join('');

/** Music notes that drift up beside the banner while the anthem plays. */
const HOD_NOTES = Array.from({ length: 10 }, (_, i) =>
    `<i class="hod-note" style="--n:${i};--side:${i % 2 ? 1 : -1}">${i % 3 ? '♪' : '♫'}</i>`).join('');

export const heroModalsHTML = `
    <div id="hero-celebration-modal" class="hod-modal fixed inset-0 z-[95] hidden" role="dialog" aria-modal="true" aria-labelledby="hero-celebration-name">
        <!-- Tournament pavilion: striped canvas, scalloped valance, bunting -->
        <div class="hod-pavilion" aria-hidden="true">
            <div class="hod-pavilion__stripes"></div>
            <div class="hod-pavilion__light"></div>
            <div class="hod-pavilion__valance"></div>
            <div class="hod-pavilion__bunting"></div>
            <div class="hod-pavilion__dim"></div>
        </div>
        <div class="hod-petals" aria-hidden="true">${HOD_PETALS}</div>
        <div class="hod-flash" aria-hidden="true"></div>

        <div class="hod-stage pop-in">
            <!-- The herald's banner hangs from a gilded rod -->
            <div class="hod-rod" aria-hidden="true">
                <span class="hod-rod__finial hod-rod__finial--l"></span>
                <span class="hod-rod__bar"></span>
                <span class="hod-rod__finial hod-rod__finial--r"></span>
                <span class="hod-rod__tassel hod-rod__tassel--l"></span>
                <span class="hod-rod__tassel hod-rod__tassel--r"></span>
            </div>
            <div class="hod-banner">
                <div class="hod-banner__cloth">
                    <p class="hod-kicker"><span class="hod-kicker__line"></span><span id="hero-celebration-kicker">Hear ye, hear ye!</span><span class="hod-kicker__line"></span></p>
                    <p class="hod-title">Hero of the Day</p>

                    <div class="hod-crest">
                        <!-- Drawing of lots: the class's shields in a ring -->
                        <div id="hero-celebration-draw" class="hod-draw" aria-hidden="true"></div>
                        <div class="hod-rays" aria-hidden="true"></div>
                        <div class="hod-shock" aria-hidden="true"></div>
                        <div class="hod-sparks" aria-hidden="true">${HOD_SPARKS}</div>
                        <div class="hod-medallion">
                            <svg class="hod-crown" viewBox="0 0 120 84" aria-hidden="true">
                                <defs>
                                    <linearGradient id="hod-crown-gold" x1="0" y1="0" x2="0" y2="1">
                                        <stop offset="0" stop-color="#fff2b8"/><stop offset=".45" stop-color="#f2c14e"/><stop offset="1" stop-color="#b9781f"/>
                                    </linearGradient>
                                </defs>
                                <path d="M10 70 L6 22 L32 44 L60 8 L88 44 L114 22 L110 70 Z" fill="url(#hod-crown-gold)" stroke="#8a5512" stroke-width="3" stroke-linejoin="round"/>
                                <rect x="9" y="64" width="102" height="14" rx="4" fill="url(#hod-crown-gold)" stroke="#8a5512" stroke-width="3"/>
                                <circle cx="6" cy="20" r="6" fill="#fff2b8" stroke="#8a5512" stroke-width="2.5"/>
                                <circle cx="60" cy="7" r="7" fill="#fff2b8" stroke="#8a5512" stroke-width="2.5"/>
                                <circle cx="114" cy="20" r="6" fill="#fff2b8" stroke="#8a5512" stroke-width="2.5"/>
                                <circle cx="60" cy="71" r="5" fill="#d23a4a" stroke="#7a1724" stroke-width="2"/>
                                <circle cx="34" cy="71" r="4" fill="#2f7fd6" stroke="#173f7a" stroke-width="2"/>
                                <circle cx="86" cy="71" r="4" fill="#2f9a6a" stroke="#14553a" stroke-width="2"/>
                                <path d="M60 30 L66 44 L60 52 L54 44 Z" fill="#d23a4a" stroke="#7a1724" stroke-width="2"/>
                            </svg>
                            <svg class="hod-laurel" viewBox="0 0 200 200" aria-hidden="true">${HOD_LAUREL}</svg>
                            <div id="hero-celebration-avatar" class="hod-avatar"></div>
                        </div>
                    </div>

                    <div class="hod-ribbon">
                        <svg class="hod-ribbon__tails" viewBox="0 0 320 60" preserveAspectRatio="none" aria-hidden="true">
                            <path d="M0 18 H44 V54 H0 L14 36 Z" fill="#a8242f"/>
                            <path d="M320 18 H276 V54 H320 L306 36 Z" fill="#a8242f"/>
                            <path d="M44 54 L58 44 V54 Z M276 54 L262 44 V54 Z" fill="#6e1219"/>
                        </svg>
                        <h2 id="hero-celebration-name" class="hod-name">Student Name</h2>
                    </div>
                    <p id="hero-celebration-reason" class="hod-reason">The Class Hero!</p>
                    <p id="hero-celebration-date" class="hod-date"></p>

                    <button id="hero-celebration-close-btn" type="button" class="hod-btn bubbly-button">
                        <svg class="hod-btn__horn" viewBox="0 0 48 24" aria-hidden="true"><path d="M2 9 H18 L40 2 V22 L18 15 H2 Z" fill="currentColor"/><rect x="40" y="0" width="5" height="24" rx="2" fill="currentColor"/></svg>
                        <span>Huzzah!</span>
                    </button>
                </div>
            </div>
            <p class="hod-skip" id="hero-celebration-skip">Tap to reveal now</p>
            <div class="hod-notes" aria-hidden="true">${HOD_NOTES}</div>
            <div class="hod-confetti" aria-hidden="true">${HOD_CONFETTI}</div>
        </div>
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
                    <span class="hc-greenhouse-link__seed" data-gi="sprout"></span><span data-ribbon-label>In the class</span>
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
