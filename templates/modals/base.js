// templates/modals/base.js
// Confirmation, league picker, logo picker

export const baseModalsHTML = `
    <div id="confirmation-modal"
        class="fixed inset-0 bg-slate-950/60 z-[2000] flex items-center justify-center p-4 hidden backdrop-blur-sm">
        <!-- The herald's question: tone set by ui/modals/base.js#showModal (default, danger, milestone). -->
        <div class="gcq-confirm pop-in" data-tone="default" role="alertdialog" tabindex="-1" aria-modal="true" aria-labelledby="modal-title" aria-describedby="modal-message">
            <span class="gcq-confirm__glow" aria-hidden="true"></span>
            <div id="modal-icon-container" class="gcq-confirm__seal hidden" aria-hidden="true"></div>
            <h2 id="modal-title" class="gcq-confirm__title">Are you sure?</h2>
            <div id="modal-message" class="gcq-confirm__message">This action cannot be undone.</div>
            <div class="gcq-confirm__actions">
                <button id="modal-cancel-btn" type="button" class="gcq-confirm__btn gcq-confirm__btn--cancel bubbly-button">
                    Cancel
                </button>
                <button id="modal-confirm-btn" type="button" class="gcq-confirm__btn gcq-confirm__btn--ok bubbly-button">
                    Confirm
                </button>
            </div>
        </div>
    </div>

    <!-- The Quest League picker: a painted sheet on a rail, let down from the race header (ui/modals/leagueSheet.js) -->
    <div id="league-picker-modal" class="fixed inset-0 z-[70] hidden">
        <div class="lp-veil"></div>
        <div class="lp-window" role="dialog" aria-modal="true" aria-labelledby="league-picker-title" aria-describedby="league-picker-subtitle">
            <div class="lp-sheet">
                <img class="lp-land" alt="" aria-hidden="true" draggable="false">
                <header class="lp-head">
                    <div class="lp-head__words">
                        <h2 id="league-picker-title" class="lp-head__title">Choose a League</h2>
                        <p id="league-picker-subtitle" class="lp-head__sub">Classes race inside their own league. Whose race shall we watch?</p>
                    </div>
                    <div class="lp-head__follow"></div>
                    <button id="league-picker-close-btn" type="button" class="gcq-close lp-close" aria-label="Close the league picker">
                        <i class="fas fa-xmark" aria-hidden="true"></i>
                    </button>
                </header>
                <div id="league-picker-list" class="lp-stages"></div>
            </div>
        </div>
        <svg class="lp-defs" width="0" height="0" aria-hidden="true" focusable="false"><linearGradient id="lp-folds" x1="0" x2="1" y1="0" y2="0"><stop offset="0" stop-color="#1a0828" stop-opacity=".34"/><stop offset=".14" stop-color="#fff" stop-opacity=".1"/><stop offset=".3" stop-color="#fff" stop-opacity=".26"/><stop offset=".48" stop-color="#1a0828" stop-opacity=".1"/><stop offset=".66" stop-color="#fff" stop-opacity=".2"/><stop offset=".84" stop-color="#1a0828" stop-opacity=".06"/><stop offset="1" stop-color="#1a0828" stop-opacity=".36"/></linearGradient></svg>
        <span class="lp-rail" aria-hidden="true"></span>
    </div>

    <div id="logo-picker-modal"
        class="logo-picker-backdrop dk-veil fixed inset-0 z-[2400] flex items-center justify-center p-3 sm:p-4 hidden"
        role="dialog" aria-modal="true" aria-labelledby="logo-picker-title">
        <div class="logo-picker-shell dk-win pop-in">
            <header class="dk-win__head">
                <span id="logo-picker-preview" class="logo-picker-preview dk-seat" aria-hidden="true">📚</span>
                <div class="dk-win__copy">
                    <h2 id="logo-picker-title" class="dk-win__title">Choose a Class Logo</h2>
                    <p class="dk-win__sub">Press one and it is yours.</p>
                </div>
                <button type="button" id="logo-picker-close-btn" class="dk-win__close" aria-label="Close class logo picker">&times;</button>
            </header>
            <div class="logo-picker-tray">
                <div class="logo-picker-tools">
                    <input type="text" id="logo-picker-search" class="dk-field" placeholder="Find a logo: dragon, rocket, book"
                        aria-label="Find a logo" autocomplete="off" spellcheck="false" role="searchbox" enterkeyhint="search">
                    <div id="logo-picker-categories" class="logo-picker-chips" role="group" aria-label="Kinds of logo"></div>
                </div>
                <div id="logo-picker-list" class="logo-picker-list"></div>
                <div id="logo-picker-empty" class="logo-picker-empty hidden">
                    <p>No logo with that name.</p>
                    <p>Try another word, or press All.</p>
                </div>
            </div>
        </div>
    </div>
`;
