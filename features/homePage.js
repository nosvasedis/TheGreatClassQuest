// The shape of the computer's Home. The first screen holds everything needed in a lesson: the village
// under the header's own sky, with the words, numbers and next step on the left, weather and notes on
// the right, the tools standing along both edges (`left`, `right`) above the cloud bar, and the
// lessons or the class on the green. The cards lie on the meadow below it, down to the treetops at
// the page's end (`earthHtml`).
// A class is at home in a house of the village: `houseHtml` is its place in the scene (features/homeHouse/).
// Used by features/home.js, by weather-preview.js and by the guidebook's photographs. Pure markup.
import { escapeHtml } from '../utils/html.mjs';
import { getGreetingSkyHtml } from './homeGreetingScene.js';
import { houseGroundHtml, housePlaceHtml } from './homeHouse/houseMark.mjs';
import { greetingTitleInnerHtml, greetingLineInnerHtml, greetingGlintHtml } from './homeGreeting.js';

/** `greeting` is a composeHomeGreeting() result; everything ending in Html is ready markup. */
export function homePageHtml({ kind, part = 'afternoon', greeting, ringHtml, landHtml, earthHtml = '', ribbonHtml = '', weatherHtml = '', notesHtml = '', words = '', life = '', stage = '', left = '', right = '', tray = '', cards = '', sceneAttrs = '', sideExtra = '', houseHtml = housePlaceHtml() }) {
    return `
    <div class="hv-page hv-page--${kind}${kind === 'class' && !houseHtml.includes('data-hh-room') ? ' is-hh-none' : ''}">
        ${earthHtml}
        ${houseGroundHtml()}
        <div class="horizons-grid">
            <section class="greeting-panel greeting-panel--${part} hv hv--${kind}" data-greeting-key="${escapeHtml(greeting.key)}"${sceneAttrs}>
                ${getGreetingSkyHtml({ landHtml })}
                <div class="hv-box hv-life" data-morph-key="life" aria-hidden="true">${life}</div>
                ${greetingGlintHtml()}
                ${stage}
                ${houseHtml}
                <div class="hv-words" data-morph-key="words">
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
                <div class="hv-side" data-morph-key="side">
                    ${weatherHtml}
                    <div id="home-reminders-container">${notesHtml}</div>
                    ${sideExtra}
                </div>
                <div class="hv-edge hv-edge--left" data-morph-key="edge-left">${left}</div>
                <div class="hv-edge hv-edge--right" data-morph-key="edge-right">${right}</div>
                <div class="hv-tray-place" data-morph-key="tray">${tray}</div>
            </section>
            <div class="hv-cards" data-morph-key="cards">${cards}</div>
        </div>
    </div>`;
}
