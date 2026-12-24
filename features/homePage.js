// The shape of the computer's Home: the village under the header's own sky (words left, weather
// and notes right, the lessons or the class on the green), the shelf below it, then the paper cards.
// Used by features/home.js, by weather-preview.js and by the guidebook's photographs. Pure markup.
import { escapeHtml } from '../utils/html.mjs';
import { getGreetingSkyHtml } from './homeGreetingScene.js';
import { greetingTitleInnerHtml, greetingLineInnerHtml, greetingGlintHtml } from './homeGreeting.js';

/** `greeting` is a composeHomeGreeting() result; everything ending in Html is ready markup. */
export function homePageHtml({ kind, part = 'afternoon', greeting, ringHtml, landHtml, ribbonHtml = '', weatherHtml = '', notesHtml = '', words = '', life = '', stage = '', shelf = '', cards = '' }) {
    return `
    <div class="hv-page hv-page--${kind}">
        <div class="horizons-grid">
            <section class="greeting-panel greeting-panel--${part} hv hv--${kind}" data-greeting-key="${escapeHtml(greeting.key)}">
                ${getGreetingSkyHtml({ landHtml })}
                <div class="hv-box hv-life" aria-hidden="true">${life}</div>
                ${greetingGlintHtml()}
                ${stage}
                <div class="hv-words">
                    <div class="hv-hello">
                        ${ringHtml}
                        <div class="greeting-main">
                            <h1 class="greeting-title font-title" data-greeting-title data-text="${escapeHtml(`${greeting.hello}|${greeting.name}`)}">${greetingTitleInnerHtml(greeting)}</h1>
                            <p class="greeting-line" data-greeting-line data-text="${escapeHtml(greeting.line)}">${greetingLineInnerHtml(greeting)}</p>
                            ${ribbonHtml}
                        </div>
                    </div>
                    ${words}
                </div>
                <div class="hv-side">
                    ${weatherHtml}
                    <div id="home-reminders-container">${notesHtml}</div>
                </div>
            </section>
            <div class="hv-shelf">${shelf}</div>
            <div class="hv-cards">${cards}</div>
        </div>
    </div>`;
}
