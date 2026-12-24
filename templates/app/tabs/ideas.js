// templates/app/tabs/ideas.js
import { questHeaderHtml } from '../../../ui/tabs/questHeader.mjs';

const TG_GATES = [
    { key: 'story', name: 'Story Weavers', skill: 'Creativity', c1: '#ec4899', c2: '#be185d' },
    { key: 'hoard', name: 'The Vanishing Hoard', skill: 'Focus', c1: '#f59e0b', c2: '#c2410c' },
    { key: 'map', name: 'The Torn Map', skill: 'Teamwork', c1: '#6f7ff0', c2: '#33439c' },
    { key: 'council', name: 'The Round Table', skill: 'Respect', c1: '#10b981', c2: '#047857' }
];

/** Four gates, one per game, hanging from the header board. They are the tab list. */
const GATES = `<nav id="tg-tabs" class="tg-gates" role="tablist" aria-label="Training Grounds games">${TG_GATES.map((t, i) => `
                        <button type="button" id="tg-tab-${t.key}" class="tg-gate tg-gate--${t.key}${i === 0 ? ' is-active' : ''}" role="tab" data-tg-game="${t.key}" aria-selected="${i === 0}" aria-controls="tg-panel-${t.key}" style="--i:${i}" data-remote-label="${t.name}" data-remote-bg="${t.c1}" data-remote-bg2="${t.c2}" data-remote-fg="#ffffff">
                            <span class="tg-gate__emblem" data-tg-emblem="${t.key}" aria-hidden="true"></span>
                            <span class="tg-gate__text"><span class="tg-gate__name">${t.name}</span><span class="tg-gate__skill">${t.skill}</span></span>
                            <span class="tg-gate__knots" data-tg-knots="${t.key}" aria-hidden="true"><span class="sw-knot"></span><span class="sw-knot"></span></span>
                        </button>`).join('')}
                    </nav>`;

const CREST = '<svg viewBox="0 0 72 60" focusable="false"><g stroke="#23301a" stroke-width="4" stroke-linejoin="round" stroke-linecap="round"><path d="M10 8L46 44M62 8L26 44" stroke-width="11"/><path d="M10 8L46 44M62 8L26 44" stroke="#f1d9a4" stroke-width="5"/><path d="M34 52L52 34M38 52L20 34" stroke-width="10"/><path d="M34 52L52 34M38 52L20 34" stroke="#e0a13a" stroke-width="4"/><circle cx="36" cy="27" r="15" fill="#fff4d8"/><circle cx="36" cy="27" r="9" fill="#e2566c" stroke-width="3"/><circle cx="36" cy="27" r="3.500" fill="#fff4d8" stroke="none"/></g></svg>';

const HEADER = questHeaderHtml({
    theme: 'grounds',
    title: 'Training Grounds',
    kicker: 'Four class games, one for each hero skill',
    crest: CREST,
    when: `<div class="tg-plate"><span class="tg-plate__art" aria-hidden="true"><i class="fas fa-star"></i></span><span class="qh__copy"><span class="qh__label" id="tg-head-wins-label">Trained so far</span><span class="qh__value" id="tg-head-wins"></span></span></div>`,
    who: `<div class="tg-plate tg-plate--class"><span class="qh__copy"><span class="qh__label">Training now</span><span class="qh__value" id="tg-head-class"></span></span><span class="tg-plate__art" id="tg-head-logo" aria-hidden="true"></span></div>`,
    deck: GATES
});

const TG_GAME_PANELS = [
    { key: 'hoard', heading: 'The Vanishing Hoard', sub: 'A magpie loves shiny things. Watch the hoard: something is about to change.', shelf: 'Sealed vaults', shelfSub: 'Every vault the class seals is kept here.' },
    { key: 'map', heading: 'The Torn Map', sub: 'A sea chart lies torn in pieces. Each group holds one scrap of every riddle.', shelf: 'The map chest', shelfSub: 'Every map the class makes whole is kept here.' },
    { key: 'council', heading: 'The Round Table', sub: 'The council meets. Hold the Speaking Stone, echo, listen, and honour every voice.', shelf: 'Hall of banners', shelfSub: 'Every banner the council raises hangs here.' }
];

/** The small ? beside each game's title; it opens How to play (features/trainingGrounds.js). */
const helpButton = (key, name) => `<button type="button" class="tg-help" data-tg-help="${key}" aria-label="How to play ${name}" title="How to play"><i class="fas fa-question" aria-hidden="true"></i></button>`;
const fullButton = (what) => `<button type="button" class="tg-tool tg-tool--full" data-tg-action="fullscreen" aria-pressed="false" title="Show ${what} full screen on the board"><i class="fas fa-expand" aria-hidden="true"></i><span>Full screen</span></button>`;

const TG_PANELS = TG_GAME_PANELS.map((g) => `
                    <section id="tg-panel-${g.key}" class="tg-panel hidden" data-tg-panel="${g.key}" role="tabpanel" aria-labelledby="tg-tab-${g.key}">
                        <div class="tg-layout" data-tg-look="${g.key}" data-tg-board="${g.key}">
                            <section class="tg-stage" aria-labelledby="tg-${g.key}-heading" data-tg-stage="${g.key}">
                                <header class="tg-bar">
                                    <div class="tg-bar__name"><h3 id="tg-${g.key}-heading">${g.heading}</h3>${helpButton(g.key, g.heading)}<p>${g.sub}</p></div>
                                    <div class="tg-bar__tools">${fullButton('the game')}</div>
                                </header>
                                <div class="tg-arena" data-tg-slot="stage" data-tg-fit aria-live="polite"></div>
                                <div class="tg-knotbar" data-tg-slot="milestone"></div>
                            </section>
                            <section class="tg-desk" aria-label="Game Master controls" data-tg-slot="controls"></section>
                            <div class="tg-below">
                                <section class="tg-shelf" aria-labelledby="tg-${g.key}-shelf-heading">
                                    <header class="tg-below__head"><h3 id="tg-${g.key}-shelf-heading">${g.shelf}</h3><p>${g.shelfSub}</p></header>
                                    <div data-tg-slot="shelf"></div>
                                </section>
                                <section class="tg-recent" aria-labelledby="tg-${g.key}-log-heading">
                                    <header class="tg-below__head"><h3 id="tg-${g.key}-log-heading">Last rounds</h3></header>
                                    <div data-tg-slot="log"></div>
                                </section>
                            </div>
                        </div>
                    </section>`).join('');

const STORY = `
                    <section id="tg-panel-story" class="tg-panel" data-tg-panel="story" role="tabpanel" aria-labelledby="tg-tab-story">
                    <div id="sw-root" class="tg-layout sw-layout" data-tg-look="story">
                        <!-- The weaver's cottage: the class storybook lies open on the table -->
                        <section class="tg-stage sw-stage" aria-labelledby="sw-book-heading" data-tg-board="story" data-tg-stage="story">
                            <header class="tg-bar">
                                <div class="tg-bar__name"><h3 id="sw-book-heading">Story Weavers</h3>${helpButton('story', 'Story Weavers')}<span id="sw-class-chip" class="hidden"></span><p id="sw-stage-sub">The open book shows the latest page of your class story.</p></div>
                                <div class="tg-bar__tools">
                                    <button type="button" id="story-weavers-read-btn" class="tg-tool" disabled title="Read this page aloud"><i class="fas fa-volume-high" aria-hidden="true"></i><span>Read aloud</span></button>
                                    <button type="button" id="story-weavers-redraw-btn" class="tg-tool" disabled title="Paint a new picture for the latest page"><i class="fas fa-palette" aria-hidden="true"></i><span>Redraw</span></button>
                                    <button type="button" id="story-weavers-reveal-btn" class="tg-tool tg-tool--gold" aria-label="Reveal story to class"><i class="fas fa-masks-theater" aria-hidden="true"></i><span>Reveal to class</span></button>
                                    ${fullButton('the storybook')}
                                </div>
                            </header>

                            <div id="story-weavers-main-content" class="sw-table hidden" data-tg-fit>
                                <div id="sw-book" class="sw-book">
                                    <div class="sw-page sw-page--left">
                                        <div id="story-weavers-image-container" class="sw-illustration">
                                            <img id="story-weavers-image" src="" alt="Story illustration" class="hidden" decoding="async" width="520" height="390">
                                            <div id="story-weavers-image-loader" class="sw-loom hidden" role="status" aria-live="polite">
                                                <div class="sw-loom__threads" aria-hidden="true"><span></span><span></span><span></span><span></span><span></span><span></span></div>
                                                <span class="sw-loom__shuttle" aria-hidden="true"></span>
                                                <p id="sw-loom-step" class="sw-loom__step">The Chronicler is illustrating...</p>
                                            </div>
                                            <div id="story-weavers-image-placeholder" class="sw-illustration__empty"><i class="fas fa-palette" aria-hidden="true"></i><p>No picture on this page yet</p></div>
                                        </div>
                                        <span id="story-weavers-page-left-num" class="sw-page-number" aria-hidden="true"></span>
                                    </div>
                                    <div class="sw-page sw-page--right">
                                        <p id="story-weavers-chapter-label" class="sw-chapter-label">Latest page</p>
                                        <p id="story-weavers-text" class="story-weavers-story-text sw-story-text" aria-live="polite"></p>
                                        <div id="story-weavers-word-ribbon" class="sw-word-ribbon hidden"><span class="sw-word-ribbon-label">Word on this page</span><span id="story-weavers-word-ribbon-text" class="sw-word-ribbon-word"></span></div>
                                        <span id="story-weavers-page-right-num" class="sw-page-number" aria-hidden="true"></span>
                                    </div>
                                    <span class="sw-leaf" aria-hidden="true"></span>
                                    <span class="sw-bookmark" aria-hidden="true"></span>
                                </div>

                                <div id="sw-spark" class="sw-spark hidden" aria-live="polite"></div>
                                <div id="sw-browse-note" class="sw-browse-note hidden">
                                    <span id="sw-browse-text">Looking back at an earlier page</span>
                                    <button type="button" id="sw-back-latest" class="tg-ghost">Back to the latest page <i class="fas fa-arrow-right" aria-hidden="true"></i></button>
                                </div>
                                <div class="sw-thread-row">
                                    <button type="button" id="sw-prev-page" class="sw-turn" aria-label="Previous page"><i class="fas fa-chevron-left" aria-hidden="true"></i></button>
                                    <div id="sw-thread" class="sw-thread" role="list" aria-label="Pages of this story"></div>
                                    <button type="button" id="sw-next-page" class="sw-turn" aria-label="Next page"><i class="fas fa-chevron-right" aria-hidden="true"></i></button>
                                </div>
                            </div>

                            <div id="story-weavers-placeholder" class="tg-empty" data-tg-fit>
                                <span class="tg-empty__emblem" data-tg-emblem="story" aria-hidden="true"></span>
                                <p class="tg-empty__title">Choose a class to open its storybook</p>
                                <p class="tg-empty__sub">Use the class menu at the top of the page. You can still open every finished storybook on the shelf below.</p>
                            </div>
                            <div id="sw-milestone" class="tg-knotbar"></div>
                        </section>

                        <section class="tg-desk sw-desk" aria-label="Game Master controls">
                            <ol class="sw-steps">
                                <li id="sw-word-step" class="sw-step sw-step--word">
                                    <div class="sw-step__head">
                                        <span class="sw-step__num" aria-hidden="true">1</span>
                                        <label for="story-weavers-word-input" class="sw-step__title">Word of the Day</label>
                                        <div class="sw-step__actions">
                                            <button type="button" id="story-weavers-lucky-btn" class="tg-ghost" title="Pick three words from the word bank"><i class="fas fa-dice" aria-hidden="true"></i><span>Lucky dip</span></button>
                                            <button type="button" id="story-weavers-suggest-word-btn" class="tg-ghost" title="Suggest words with AI" aria-label="Suggest words with AI"><i class="fas fa-wand-magic-sparkles" aria-hidden="true"></i><span>Suggest</span></button>
                                        </div>
                                    </div>
                                    <div class="sw-word-field">
                                        <input type="text" id="story-weavers-word-input" class="sw-word-input" placeholder="Type a word, e.g. mysterious" autocomplete="off" inputmode="text" enterkeyhint="done" aria-label="Word of the Day">
                                        <button type="button" id="story-weavers-clear-word-btn" class="sw-word-btn sw-word-btn--clear hidden" title="Clear word" aria-label="Clear word"><i class="fas fa-xmark" aria-hidden="true"></i></button>
                                        <button type="button" id="story-weavers-confirm-word-btn" class="sw-word-btn sw-word-btn--lock hidden" title="Lock in word" aria-label="Lock in word"><i class="fas fa-lock" aria-hidden="true"></i><span>Lock in</span></button>
                                    </div>
                                    <div id="story-weavers-word-choices" class="sw-word-choices" aria-live="polite"></div>
                                    <div id="story-weavers-word-seal" class="sw-word-seal hidden" aria-live="polite">
                                        <span class="sw-word-seal__wax" aria-hidden="true"><i class="fas fa-lock"></i></span>
                                        <span class="sw-word-seal__text"><small>Today’s word is sealed</small><strong id="story-weavers-word-seal-text"></strong></span>
                                        <button type="button" id="story-weavers-change-word-btn" class="sw-word-seal__change">Change</button>
                                    </div>
                                </li>
                                <li id="sw-write-step" class="sw-step sw-step--write">
                                    <div class="sw-step__head"><span class="sw-step__num" aria-hidden="true">2</span><p class="sw-step__title">Weave the next page</p></div>
                                    <p id="sw-write-hint" class="sw-step__hint">Lock in a word first. Then the class decides what happens next.</p>
                                    <div id="sw-twist-row" class="sw-twist-row hidden">
                                        <button type="button" id="sw-twist-btn" class="sw-twist-btn" title="Draw a plot twist for the next page" data-remote="Twist!"><i class="fas fa-tornado" aria-hidden="true"></i><span>Twist!</span></button>
                                        <p id="sw-twist" class="sw-twist hidden" aria-live="polite"></p>
                                    </div>
                                    <button type="button" id="story-weavers-lock-in-btn" class="tg-cta sw-weave-btn" disabled><i class="fas fa-feather-pointed" aria-hidden="true"></i><span id="sw-weave-label">Start Story...</span></button>
                                </li>
                                <li class="sw-step sw-step--finish">
                                    <div class="sw-step__head"><span class="sw-step__num" aria-hidden="true">3</span><p class="sw-step__title">Close the book</p></div>
                                    <p class="sw-step__hint">The End binds the story into a storybook for the shelf.</p>
                                    <div class="sw-finish-row">
                                        <button type="button" id="story-weavers-end-btn" class="sw-end-btn" disabled><i class="fas fa-book-bookmark" aria-hidden="true"></i><span>The End</span></button>
                                        <button type="button" id="story-weavers-history-btn" class="tg-ghost"><i class="fas fa-book-open-reader" aria-hidden="true"></i><span>Read the whole story</span></button>
                                        <button type="button" id="story-weavers-reset-btn" class="tg-ghost"><i class="fas fa-rotate-left" aria-hidden="true"></i><span>Start New</span></button>
                                    </div>
                                </li>
                            </ol>
                            <section class="sw-helpers" aria-labelledby="sw-helpers-heading">
                                <header class="tg-below__head"><h3 id="sw-helpers-heading">Writing helpers</h3><p id="story-weavers-helpers-sub">Scaffolds matched to the class's Quest League.</p></header>
                                <div class="sw-helpers__cols">
                                    <div><p class="tg-desk__q">Structure focus <small>Tap to set the pattern for the next page</small></p><div id="story-weavers-structure-hints" class="sw-structure-list" role="radiogroup" aria-label="Structure focus"></div></div>
                                    <div><p class="tg-desk__q">Sentence starters <small>Tap one to begin the next page</small></p><div id="story-weavers-starters" class="sw-starter-chips"></div></div>
                                </div>
                            </section>
                        </section>

                        <!-- Finished storybooks, standing on the class shelf -->
                        <section class="tg-shelf sw-library" aria-labelledby="sw-shelf-heading">
                            <header class="tg-below__head"><h3 id="sw-shelf-heading">Storybook shelf</h3><p id="sw-shelf-sub">Every finished story is bound and kept here.</p>
                                <button type="button" id="story-weavers-archive-btn" class="tg-ghost"><i class="fas fa-book-open" aria-hidden="true"></i><span>Open the library</span></button>
                            </header>
                            <div id="sw-shelf" class="sw-shelf"></div>
                        </section>
                    </div>
                    </section>`;

export const ideasTabHTML = `
            <div id="reward-ideas-tab" class="app-tab hidden">
                <div class="tg-tab max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 pb-10">
                    ${HEADER}
${STORY}
${TG_PANELS}
                </div>
            </div>
`;
