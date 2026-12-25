// templates/modals/sortingQuiz.js — The Guild Sorting Ceremony (one full-screen stage: the Guild Hall by night)
// The hero stands before the orb, under the four guild windows. Answers feed the orb; at the reveal the light
// runs from window to window until one stays lit, and the hero's cloak takes its colour.
// Stages (data-stage on #sorting-quiz-modal): intro → question → seal → reveal → result.
// Behaviour: ui/modals/sortingQuiz.js. Styles: styles/sorting_ceremony.css.

import { charmHtml } from '../../features/homeCharms.mjs';
import { orbStandSrc } from '../../ui/starHeroArt.js';

export const sortingQuizModalsHTML = `
    <div id="sorting-quiz-modal"
        class="sq fixed inset-0 z-[72] hidden"
        data-stage="intro"
        role="dialog"
        aria-labelledby="sorting-quiz-title"
        aria-modal="true">

        <div class="sq-hall" aria-hidden="true">
            <div class="sq-hall__cam">
                <div class="sq-hall__floor"></div>
                <div class="sq-windows" id="sq-ring"></div>
            </div>
            <div class="sq-hall__dusk"></div>
            <div class="sq-hall__candles">${Array.from({ length: 9 }, (_, i) => `<i style="--c:${i}"></i>`).join('')}</div>
            <div class="sq-hall__motes"></div>
        </div>
        <div class="sq-scene" id="sq-sigil" aria-hidden="true">
            <span class="sq-scene__pool"></span>
            <div class="sq-orb" id="sq-orb">
                <div class="sq-orb__swirl"></div>
                <span class="sq-orb__glyph" id="sorting-quiz-question-emoji">${charmHtml('star')}</span>
                <div class="sq-orb__glass"></div>
            </div>
            <img class="sq-scene__stand" src="${orbStandSrc()}" alt="" draggable="false">
            <div class="sq-scene__hero" id="sq-figure"></div>
        </div>
        <div class="sq-portal" aria-hidden="true"></div>
        <canvas id="sq-sparks" class="sq-sparks" aria-hidden="true"></canvas>
        <div class="sq-flash" aria-hidden="true"></div>

        <button id="sorting-quiz-cancel-btn" type="button" class="sq-close" aria-label="Leave the Sorting Ceremony">
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>
        </button>

        <div class="sq-stage">
            <!-- Intro -->
            <section class="sq-panel sq-panel--intro" data-panel="intro">
                <div class="sq-hero" id="sq-hero"></div>
                <p class="sq-kicker">The Guild Hall has opened its doors</p>
                <h2 id="sorting-quiz-title" class="sq-title">The Sorting Ceremony</h2>
                <p class="sq-lede" id="sq-intro-lede">Four guilds are waiting. Tell the orb what you like: there are no wrong answers.</p>
                <p class="sq-chip-row">
                    <span class="sq-chip" id="sq-intro-count">7 questions, just for you</span>
                    <span class="sq-chip">One tap per answer</span>
                </p>
                <button id="sq-begin-btn" type="button" class="sq-btn sq-btn--gold">
                    <span>Begin the Sorting</span>
                </button>
            </section>

            <!-- Question -->
            <section class="sq-panel sq-panel--question" data-panel="question">
                <div class="sq-runes" id="sorting-quiz-dots" aria-hidden="true"></div>
                <p id="sorting-quiz-progress" class="sq-progress" aria-live="polite">Question 1 of 7</p>
                <div id="sorting-quiz-question" class="sq-question">
                    <p id="sorting-quiz-question-text" class="sq-question__text"></p>
                    <div id="sorting-quiz-options" class="sq-options"></div>
                </div>
                <div class="sq-footer">
                    <button id="sq-back-btn" type="button" class="sq-btn sq-btn--ghost">
                        <svg class="sq-arrow" viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7"/></svg> <span>Back</span>
                    </button>
                </div>
            </section>

            <!-- Seal: all answers given, the teacher builds the moment -->
            <section class="sq-panel sq-panel--seal" data-panel="seal">
                <p class="sq-kicker">Every answer has been heard</p>
                <h2 class="sq-title sq-title--small">The orb is ready…</h2>
                <p class="sq-lede">When the whole class is watching, reveal the guild.</p>
                <div class="sq-footer sq-footer--center">
                    <button id="sq-seal-back-btn" type="button" class="sq-btn sq-btn--ghost">
                        <svg class="sq-arrow" viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7"/></svg> <span>Change an answer</span>
                    </button>
                    <button id="sorting-quiz-next-btn" type="button" class="sq-btn sq-btn--gold sq-btn--big">
                        <span>Reveal my Guild</span>
                    </button>
                </div>
            </section>

            <!-- Reveal: the light runs from window to window -->
            <section class="sq-panel sq-panel--reveal" data-panel="reveal" aria-live="polite">
                <p class="sq-reveal-line" id="sq-reveal-line">The windows are deciding…</p>
            </section>

            <!-- Result -->
            <!-- The guild's own banner unrolls beside the hero -->
            <section id="sorting-quiz-result-card" class="sq-panel sq-panel--result" data-panel="result" aria-labelledby="sorting-quiz-result-name">
                <span class="sq-silk" aria-hidden="true"></span>
                <span class="sq-rod" aria-hidden="true"></span>
                <p class="sq-result-who" id="sq-result-who"></p>
                <h2 id="sorting-quiz-result-name" class="sq-result-name"></h2>
                <p id="sorting-quiz-result-motto" class="sq-result-motto"></p>
                <ul class="sq-traits" id="sq-result-traits"></ul>
                <p class="sq-result-why" id="sq-result-why"></p>
                <div class="sq-echo" id="sq-result-echo"></div>
                <button id="sorting-quiz-result-done-btn" type="button" class="sq-plaque">
                    <span class="sq-plaque__crest" id="sq-plaque-crest" aria-hidden="true"></span>
                    <span class="sq-plaque__words">Take my place!</span>
                </button>
            </section>

            <!-- Error (save failed) -->
            <section class="sq-panel sq-panel--error" data-panel="error" role="alert">
                <p class="sq-kicker">The magic flickered</p>
                <h2 class="sq-title sq-title--small">We couldn't save the guild</h2>
                <p class="sq-lede">Check the connection and try the reveal again. The answers are kept.</p>
                <div class="sq-footer sq-footer--center">
                    <button id="sq-retry-btn" type="button" class="sq-btn sq-btn--gold"><span>Try again</span></button>
                </div>
            </section>
        </div>
    </div>
`;
