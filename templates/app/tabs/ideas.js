// templates/app/tabs/ideas.js

const TG_TAB_DEFS = [
    { key: 'story', name: 'Story Weavers', skill: 'Creativity', icon: 'fa-feather-pointed', c1: '#ec4899', c2: '#be185d' },
    { key: 'hoard', name: 'The Vanishing Hoard', skill: 'Focus', icon: 'fa-eye', c1: '#f59e0b', c2: '#c2410c' },
    { key: 'map', name: 'The Torn Map', skill: 'Teamwork', icon: 'fa-compass', c1: '#8b5cf6', c2: '#4338ca' },
    { key: 'council', name: 'The Round Table', skill: 'Respect', icon: 'fa-shield-heart', c1: '#10b981', c2: '#047857' }
];

const TG_TABS = TG_TAB_DEFS.map((t, i) => `                        <button type="button" id="tg-tab-${t.key}" class="tg-tab tg-tab--${t.key}${i === 0 ? ' is-active' : ''}" role="tab" data-tg-game="${t.key}" aria-selected="${i === 0}" aria-controls="tg-panel-${t.key}" style="--i:${i}" data-remote-label="${t.name}" data-remote-bg="${t.c1}" data-remote-bg2="${t.c2}" data-remote-fg="#ffffff">
                            <span class="tg-tab__medal" aria-hidden="true"><i class="fas ${t.icon}"></i></span>
                            <span class="tg-tab__text"><span class="tg-tab__skill">${t.skill}</span><span class="tg-tab__name">${t.name}</span></span>
                            <span class="tg-tab__knots" data-tg-knots="${t.key}" aria-hidden="true"><span class="sw-knot"></span><span class="sw-knot"></span></span>
                        </button>`).join('\n');

const TG_GAME_PANELS = [
    { key: 'hoard', heading: 'The Vanishing Hoard', sub: 'A dragon guards a hoard of treasures. Watch closely: some of them are about to vanish.', icon: 'fa-dragon', shelf: 'Sealed Vaults', shelfSub: 'Every vault the class seals is kept here.' },
    { key: 'map', heading: 'The Torn Map', sub: 'A treasure map lies torn in pieces. Each group holds one scrap of every riddle.', icon: 'fa-compass', shelf: 'The Map Chest', shelfSub: 'Every map the class makes whole is kept here.' },
    { key: 'council', heading: 'The Round Table', sub: 'The kingdom’s council meets. Hold the Speaking Stone, echo, listen, and honour every voice.', icon: 'fa-shield-heart', shelf: 'Hall of Banners', shelfSub: 'Every banner the council raises hangs here.' }
];

/** The small ? beside each game's title; it opens How to play (features/trainingGrounds.js). */
const helpButton = (key, name) => `<button type="button" class="tg-help" data-tg-help="${key}" aria-label="How to play ${name}" title="How to play"><i class="fas fa-question" aria-hidden="true"></i></button>`;

const TG_PANELS = TG_GAME_PANELS.map((g) => `
                    <section id="tg-panel-${g.key}" class="tg-panel hidden" data-tg-panel="${g.key}" role="tabpanel" aria-labelledby="tg-tab-${g.key}">
                        <div class="sw-layout tg-layout tg-layout--${g.key}" data-tg-board="${g.key}">
                            <section class="sw-stage tg-stage tg-stage--${g.key}" aria-labelledby="tg-${g.key}-heading" data-tg-stage="${g.key}">
                                <div class="sw-stage__motes" aria-hidden="true">
                                    <span></span><span></span><span></span><span></span><span></span><span></span><span></span><span></span>
                                </div>
                                <div class="sw-stage__bar">
                                    <div class="sw-stage__title">
                                        <span class="sw-class-chip hidden" data-tg-class-chip></span>
                                        <div class="tg-heading-row">
                                            <h3 id="tg-${g.key}-heading" class="sw-stage__heading">${g.heading}</h3>
                                            ${helpButton(g.key, g.heading)}
                                        </div>
                                        <p class="sw-stage__sub">${g.sub}</p>
                                    </div>
                                    <div class="sw-stage__tools">
                                        <button type="button" class="sw-reveal-btn tg-board-btn" data-tg-action="fullscreen" aria-pressed="false" title="Show the game full screen on the board">
                                            <i class="fas fa-expand" aria-hidden="true"></i><span>Full screen</span>
                                        </button>
                                    </div>
                                </div>
                                <div class="tg-arena" data-tg-slot="stage" data-tg-fit aria-live="polite"></div>
                                <div class="sw-milestone" data-tg-slot="milestone"></div>
                            </section>

                            <section class="tg-gm" aria-label="Game Master controls" data-tg-slot="controls"></section>

                            <div class="tg-bottom">
                                <section class="sw-library tg-library" aria-labelledby="tg-${g.key}-shelf-heading">
                                    <header class="sw-library__head">
                                        <div>
                                            <h3 id="tg-${g.key}-shelf-heading" class="sw-card__title">${g.shelf}</h3>
                                            <p class="sw-card__sub">${g.shelfSub}</p>
                                        </div>
                                    </header>
                                    <div data-tg-slot="shelf"></div>
                                    <div class="sw-shelf__plank" aria-hidden="true"></div>
                                </section>
                                <section class="tg-recent" aria-labelledby="tg-${g.key}-log-heading">
                                    <header class="tg-recent__head">
                                        <span class="tg-recent__icon" aria-hidden="true"><i class="fas fa-clock-rotate-left"></i></span>
                                        <h3 id="tg-${g.key}-log-heading" class="sw-card__title">Recent rounds</h3>
                                    </header>
                                    <div data-tg-slot="log"></div>
                                </section>
                            </div>
                        </div>
                    </section>`).join('');

export const ideasTabHTML = `
            <div id="reward-ideas-tab" class="app-tab hidden">
                <div class="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 pb-10">
                    <!-- Tab title: Training Grounds -->
                    <header class="tab-sign tab-sign--arena">
                        <div class="tab-sign__piece">
                            <span class="tg-sign__bunting" aria-hidden="true">
                                <span class="tg-sign__pennant tg-sign__pennant--story"><i class="fas fa-feather-pointed"></i></span>
                                <span class="tg-sign__pennant tg-sign__pennant--hoard"><i class="fas fa-eye"></i></span>
                                <span class="tg-sign__pennant tg-sign__pennant--map"><i class="fas fa-compass"></i></span>
                                <span class="tg-sign__pennant tg-sign__pennant--council"><i class="fas fa-shield-heart"></i></span>
                            </span>
                            <span class="tg-sign__post tg-sign__post--l" aria-hidden="true"></span>
                            <span class="tg-sign__post tg-sign__post--r" aria-hidden="true"></span>
                            <svg class="tg-sign__target" viewBox="0 0 64 64" aria-hidden="true">
                                <circle cx="32" cy="32" r="30" fill="#f4e4bc" stroke="#7a4a1e" stroke-width="3"/>
                                <circle cx="32" cy="32" r="23" fill="#dc2626"/>
                                <circle cx="32" cy="32" r="16" fill="#fff7ed"/>
                                <circle cx="32" cy="32" r="9" fill="#dc2626"/>
                                <circle cx="32" cy="32" r="4" fill="#fbbf24"/>
                                <path d="M33 31 L58 8" stroke="#5b3a1a" stroke-width="2.6" stroke-linecap="round"/>
                                <path d="M54 5 l6 -2 -2 6 M57 9 l6 -2 -2 6" stroke="#0e7490" stroke-width="2.4" stroke-linecap="round" fill="none"/>
                            </svg>
                            <svg class="tg-sign__swords" viewBox="0 0 64 64" aria-hidden="true">
                                <g stroke-linecap="round">
                                    <path d="M12 52 L50 10" stroke="#c99a5b" stroke-width="6"/>
                                    <path d="M12 52 L50 10" stroke="#e8c48c" stroke-width="2.2"/>
                                    <path d="M52 52 L14 10" stroke="#c99a5b" stroke-width="6"/>
                                    <path d="M52 52 L14 10" stroke="#e8c48c" stroke-width="2.2"/>
                                    <path d="M14 40 L24 50 M50 40 L40 50" stroke="#7a4a1e" stroke-width="4"/>
                                    <circle cx="10" cy="54" r="3.5" fill="#d9a84e"/>
                                    <circle cx="54" cy="54" r="3.5" fill="#d9a84e"/>
                                </g>
                            </svg>
                            <div class="tab-sign__board">
                                <span class="tg-sign__rivet tg-sign__rivet--tl" aria-hidden="true"></span>
                                <span class="tg-sign__rivet tg-sign__rivet--tr" aria-hidden="true"></span>
                                <span class="tg-sign__rivet tg-sign__rivet--bl" aria-hidden="true"></span>
                                <span class="tg-sign__rivet tg-sign__rivet--br" aria-hidden="true"></span>
                                <span class="tab-sign__kicker">Create · Focus · Unite · Honour</span>
                                <h2 class="font-title tab-sign__title">Training Grounds</h2>
                            </div>
                        </div>
                        <p class="tab-sign__tagline">Four class games, one for each hero skill. Win two rounds to earn a skill star.</p>
                    </header>

                    <!-- The four games, one banner each -->
                    <nav id="tg-tabs" class="tg-tabs" role="tablist" aria-label="Training Grounds games">
${TG_TABS}
                    </nav>

                    <section id="tg-panel-story" class="tg-panel" data-tg-panel="story" role="tabpanel" aria-labelledby="tg-tab-story">
                    <div id="sw-root" class="sw-layout">
                        <!-- The stage: the class storybook lying open on a woven tapestry -->
                        <section class="sw-stage sw-stage--story" aria-labelledby="sw-book-heading" data-tg-board="story">
                            <div class="sw-stage__motes" aria-hidden="true">
                                <span></span><span></span><span></span><span></span><span></span><span></span><span></span><span></span>
                            </div>
                            <div class="sw-stage__bar">
                                <div class="sw-stage__title">
                                    <span id="sw-class-chip" class="sw-class-chip hidden"></span>
                                    <div class="tg-heading-row">
                                        <h3 id="sw-book-heading" class="sw-stage__heading">Current Chronicle</h3>
                                        ${helpButton('story', 'Story Weavers')}
                                    </div>
                                    <p id="sw-stage-sub" class="sw-stage__sub">The open book shows the latest page of your class story.</p>
                                </div>
                                <div class="sw-stage__tools">
                                    <button type="button" id="story-weavers-read-btn" class="sw-tool" disabled title="Read this page aloud">
                                        <i class="fas fa-volume-high" aria-hidden="true"></i><span>Read aloud</span>
                                    </button>
                                    <button type="button" id="story-weavers-redraw-btn" class="sw-tool" disabled title="Paint a new picture for the latest page">
                                        <i class="fas fa-palette" aria-hidden="true"></i><span>Redraw</span>
                                    </button>
                                    <button type="button" id="story-weavers-reveal-btn" class="sw-reveal-btn sw-reveal-btn--soft" aria-label="Reveal story to class">
                                        <i class="fas fa-eye" aria-hidden="true"></i><span>Reveal to class</span>
                                    </button>
                                    <button type="button" class="sw-reveal-btn tg-board-btn" data-tg-action="fullscreen" aria-pressed="false" title="Show the storybook full screen on the board">
                                        <i class="fas fa-expand" aria-hidden="true"></i><span>Full screen</span>
                                    </button>
                                </div>
                            </div>

                            <div id="story-weavers-main-content" class="hidden" data-tg-fit>
                                <div id="sw-book" class="sw-book">
                                    <span class="sw-book__corner sw-book__corner--tl" aria-hidden="true"></span>
                                    <span class="sw-book__corner sw-book__corner--tr" aria-hidden="true"></span>
                                    <span class="sw-book__corner sw-book__corner--bl" aria-hidden="true"></span>
                                    <span class="sw-book__corner sw-book__corner--br" aria-hidden="true"></span>
                                    <div class="sw-page sw-page--left">
                                        <div id="story-weavers-image-container" class="sw-illustration">
                                            <img id="story-weavers-image" src="" alt="Story illustration" class="hidden" decoding="async" width="520" height="390">
                                            <div id="story-weavers-image-loader" class="sw-loom hidden" role="status" aria-live="polite">
                                                <div class="sw-loom__threads" aria-hidden="true"><span></span><span></span><span></span><span></span><span></span></div>
                                                <i class="fas fa-feather-pointed sw-loom__quill" aria-hidden="true"></i>
                                                <p id="sw-loom-step" class="sw-loom__step">The Chronicler is illustrating...</p>
                                            </div>
                                            <div id="story-weavers-image-placeholder" class="sw-illustration__empty">
                                                <i class="fas fa-wand-magic-sparkles" aria-hidden="true"></i>
                                                <p>The story awaits its illustration!</p>
                                            </div>
                                        </div>
                                        <span id="story-weavers-page-left-num" class="sw-page-number" aria-hidden="true"></span>
                                    </div>
                                    <div class="sw-spine" aria-hidden="true"></div>
                                    <div class="sw-page sw-page--right">
                                        <p id="story-weavers-chapter-label" class="sw-chapter-label">Latest page</p>
                                        <p id="story-weavers-text" class="story-weavers-story-text sw-story-text" aria-live="polite"></p>
                                        <div id="story-weavers-word-ribbon" class="sw-word-ribbon hidden">
                                            <span class="sw-word-ribbon-label">Word on this page</span>
                                            <span id="story-weavers-word-ribbon-text" class="sw-word-ribbon-word"></span>
                                        </div>
                                        <span id="story-weavers-page-right-num" class="sw-page-number" aria-hidden="true"></span>
                                    </div>
                                    <span class="sw-leaf" aria-hidden="true"></span>
                                    <span class="sw-bookmark" aria-hidden="true"></span>
                                </div>

                                <div id="sw-browse-note" class="sw-browse-note hidden">
                                    <i class="fas fa-clock-rotate-left" aria-hidden="true"></i>
                                    <span id="sw-browse-text">Looking back at an earlier page</span>
                                    <button type="button" id="sw-back-latest" class="sw-browse-note__btn">Back to the latest page <i class="fas fa-arrow-right" aria-hidden="true"></i></button>
                                </div>

                                <div class="sw-thread-row">
                                    <button type="button" id="sw-prev-page" class="sw-turn" aria-label="Previous page"><i class="fas fa-chevron-left" aria-hidden="true"></i></button>
                                    <div id="sw-thread" class="sw-thread" role="list" aria-label="Pages of this story"></div>
                                    <button type="button" id="sw-next-page" class="sw-turn" aria-label="Next page"><i class="fas fa-chevron-right" aria-hidden="true"></i></button>
                                </div>
                                <div id="sw-milestone" class="sw-milestone"></div>
                                <div id="sw-spark" class="sw-spark hidden" aria-live="polite"></div>
                            </div>

                            <div id="story-weavers-placeholder" class="sw-book-placeholder" data-tg-fit>
                                <div class="sw-closed-book" aria-hidden="true">
                                    <span class="sw-closed-book__clasp"></span>
                                    <i class="fas fa-feather-pointed"></i>
                                </div>
                                <div class="sw-book-placeholder__text">
                                    <p class="sw-book-placeholder__title">Choose a class from the header to open its storybook.</p>
                                    <p class="sw-book-placeholder__sub">You can still browse the storybook shelf below.</p>
                                </div>
                            </div>
                        </section>

                        <div class="sw-desk">
                            <!-- The Weaver's Desk: word, page, finish -->
                            <section class="sw-card sw-card--steps" aria-labelledby="sw-desk-heading">
                                <header class="sw-card__head">
                                    <span class="sw-card__icon" aria-hidden="true"><i class="fas fa-feather-pointed"></i></span>
                                    <div>
                                        <h3 id="sw-desk-heading" class="sw-card__title">Game Master Controls</h3>
                                        <p class="sw-card__sub">Pick the Word of the Day, then weave the next page together.</p>
                                    </div>
                                </header>

                                <ol class="sw-steps">
                                    <li id="sw-word-step" class="sw-step">
                                        <span class="sw-step__num" aria-hidden="true">1</span>
                                        <div class="sw-step__body">
                                            <div class="sw-step__head">
                                                <label for="story-weavers-word-input" class="sw-step__title">Word of the Day</label>
                                                <div class="sw-step__actions">
                                                    <button type="button" id="story-weavers-lucky-btn" class="sw-chip-btn" title="Pick three words from the word bank">
                                                        <i class="fas fa-dice" aria-hidden="true"></i><span>Lucky dip</span>
                                                    </button>
                                                    <button type="button" id="story-weavers-suggest-word-btn" class="sw-chip-btn sw-chip-btn--magic" title="Suggest words with AI" aria-label="Suggest words with AI">
                                                        <i class="fas fa-wand-magic-sparkles" aria-hidden="true"></i><span>Suggest</span>
                                                    </button>
                                                </div>
                                            </div>
                                            <div class="sw-word-field">
                                                <i class="fas fa-gem sw-word-field__gem" aria-hidden="true"></i>
                                                <input type="text" id="story-weavers-word-input" class="sw-word-input"
                                                    placeholder="Type a word, e.g. mysterious" autocomplete="off" inputmode="text" enterkeyhint="done" aria-label="Word of the Day">
                                                <button type="button" id="story-weavers-confirm-word-btn" class="sw-word-btn sw-word-btn--lock hidden" title="Lock in word" aria-label="Lock in word">
                                                    <i class="fas fa-lock" aria-hidden="true"></i><span>Lock in</span>
                                                </button>
                                                <button type="button" id="story-weavers-clear-word-btn" class="sw-word-btn sw-word-btn--clear hidden" title="Clear word" aria-label="Clear word">
                                                    <i class="fas fa-xmark" aria-hidden="true"></i>
                                                </button>
                                            </div>
                                            <div id="story-weavers-word-choices" class="sw-word-choices" aria-live="polite"></div>
                                            <div id="story-weavers-word-seal" class="sw-word-seal hidden" aria-live="polite">
                                                <span class="sw-word-seal__wax" aria-hidden="true"><i class="fas fa-gem"></i></span>
                                                <span class="sw-word-seal__text"><small>Today's word is sealed</small><strong id="story-weavers-word-seal-text"></strong></span>
                                                <button type="button" id="story-weavers-change-word-btn" class="sw-word-seal__change">Change</button>
                                            </div>
                                        </div>
                                    </li>
                                    <li id="sw-write-step" class="sw-step">
                                        <span class="sw-step__num" aria-hidden="true">2</span>
                                        <div class="sw-step__body">
                                            <p class="sw-step__title">Weave the next page</p>
                                            <p id="sw-write-hint" class="sw-step__hint">Lock in a word first. Then the class decides what happens next.</p>
                                            <div id="sw-twist-row" class="sw-twist-row hidden">
                                                <button type="button" id="sw-twist-btn" class="sw-chip-btn sw-chip-btn--twist" title="Draw a plot twist for the next page" data-remote="Twist!">
                                                    <i class="fas fa-tornado" aria-hidden="true"></i><span>Twist!</span>
                                                </button>
                                                <p id="sw-twist" class="sw-twist hidden" aria-live="polite"></p>
                                            </div>
                                            <button type="button" id="story-weavers-lock-in-btn" class="sw-weave-btn" disabled>
                                                <i class="fas fa-feather-pointed" aria-hidden="true"></i>
                                                <span id="sw-weave-label">Start Story...</span>
                                            </button>
                                        </div>
                                    </li>
                                    <li class="sw-step sw-step--finish">
                                        <span class="sw-step__num" aria-hidden="true">3</span>
                                        <div class="sw-step__body">
                                            <p class="sw-step__title">Close the book</p>
                                            <p class="sw-step__hint">The End binds the story into a storybook for the shelf.</p>
                                            <div class="sw-finish-row">
                                                <button type="button" id="story-weavers-end-btn" class="sw-end-btn" disabled>
                                                    <i class="fas fa-book-bookmark" aria-hidden="true"></i><span>The End</span>
                                                </button>
                                                <button type="button" id="story-weavers-history-btn" class="sw-ghost-btn">
                                                    <i class="fas fa-book-open-reader" aria-hidden="true"></i><span>Read the whole story</span>
                                                </button>
                                                <button type="button" id="story-weavers-reset-btn" class="sw-ghost-btn sw-ghost-btn--quiet">
                                                    <i class="fas fa-rotate-left" aria-hidden="true"></i><span>Start New</span>
                                                </button>
                                            </div>
                                        </div>
                                    </li>
                                </ol>
                            </section>

                            <section class="sw-card sw-helpers-card" aria-labelledby="sw-helpers-heading">
                                <header class="sw-card__head">
                                    <span class="sw-card__icon sw-card__icon--gold" aria-hidden="true"><i class="fas fa-lightbulb"></i></span>
                                    <div>
                                        <h3 id="sw-helpers-heading" class="sw-card__title">Writing Helpers</h3>
                                        <p id="story-weavers-helpers-sub" class="sw-card__sub">Scaffolds matched to the class's Quest League.</p>
                                    </div>
                                </header>
                                <p class="sw-helper-label"><i class="fas fa-shapes" aria-hidden="true"></i> Structure focus <span class="sw-helper-hint">Tap to set the pattern for the next page</span></p>
                                <div id="story-weavers-structure-hints" class="sw-structure-list" role="radiogroup" aria-label="Structure focus"></div>
                                <p class="sw-helper-label"><i class="fas fa-quote-left" aria-hidden="true"></i> Sentence starters <span class="sw-helper-hint">Tap one to begin the next page</span></p>
                                <div id="story-weavers-starters" class="sw-starter-chips"></div>
                            </section>
                        </div>

                        <!-- Finished storybooks, standing on the class shelf -->
                        <section class="sw-library" aria-labelledby="sw-shelf-heading">
                            <header class="sw-library__head">
                                <div>
                                    <h3 id="sw-shelf-heading" class="sw-card__title">Storybook Shelf</h3>
                                    <p id="sw-shelf-sub" class="sw-card__sub">Every finished story is bound and kept here.</p>
                                </div>
                                <button type="button" id="story-weavers-archive-btn" class="sw-ghost-btn sw-ghost-btn--library">
                                    <i class="fas fa-book-open" aria-hidden="true"></i><span>Open the library</span>
                                </button>
                            </header>
                            <div id="sw-shelf" class="sw-shelf"></div>
                        </section>
                    </div>
                    </section>
${TG_PANELS}
                </div>
            </div>
`;
