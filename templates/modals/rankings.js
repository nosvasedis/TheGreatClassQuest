// templates/modals/rankings.js
// Global leaderboard modal

import { charmHtml } from '../../features/homeCharms.mjs';

export const rankingsModalsHTML = `
    <div id="global-leaderboard-modal"
        class="hl-overlay fixed inset-0 z-[95] flex items-center justify-center p-4 hidden">
        <div class="hl-shell max-w-4xl w-full pop-in flex flex-col max-h-[92vh] overflow-hidden" role="dialog" aria-modal="true" aria-labelledby="global-leaderboard-title">
            <!-- Header: the village of the month behind the book of ranks (painted by ui/heroLand.js) -->
            <header class="hl-head">
                <span id="hl-land" class="hl-head__land htr-land" aria-hidden="true"></span>
                <span class="hl-head__crest" aria-hidden="true">${charmHtml('book')}</span>
                <div class="hl-head__titles">
                    <p class="hl-head__kicker">Hero's Challenge</p>
                    <h2 id="global-leaderboard-title" class="hl-head__title font-title">Hero Logs</h2>
                    <p id="global-leaderboard-subtitle" class="hl-head__sub">Monthly ranks, sealed when each month closes</p>
                </div>
                <button id="global-leaderboard-close-btn" type="button" class="hl-close" aria-label="Close Hero Logs">
                    <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>
                </button>
            </header>
            <div id="global-leaderboard-controls" class="hl-controls"></div>
            <div id="global-leaderboard-content" class="hl-body flex-1 overflow-y-auto custom-scrollbar"></div>
        </div>
    </div>
`;
