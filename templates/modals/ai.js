// templates/modals/ai.js
// App info, story reveal, story archive, storybook reader, story input

export const aiModalsHTML = `
    <div id="app-info-modal" class="ag-overlay fixed inset-0 z-[95] hidden" role="dialog" aria-modal="true" aria-labelledby="ag-title">
        <div class="ag-book pop-in">
            <header class="ag-cover">
                <svg class="ag-compass" viewBox="0 0 64 64" aria-hidden="true">
                    <circle cx="32" cy="32" r="29" class="ag-compass__rim"/>
                    <circle cx="32" cy="32" r="24.5" class="ag-compass__face"/>
                    <path class="ag-compass__rose" d="M32 9 35 29 55 32 35 35 32 55 29 35 9 32 29 29Z"/>
                    <path class="ag-compass__rose ag-compass__rose--small" d="M32 20 33.6 30.4 44 32 33.6 33.6 32 44 30.4 33.6 20 32 30.4 30.4Z" transform="rotate(45 32 32)"/>
                    <g class="ag-compass__needle">
                        <path d="M32 12 36 32H28Z" class="ag-compass__north"/>
                        <path d="M32 52 28 32H36Z" class="ag-compass__south"/>
                        <circle cx="32" cy="32" r="2.6" class="ag-compass__pin"/>
                    </g>
                </svg>
                <div class="ag-cover__text">
                    <h2 id="ag-title" class="ag-cover__title">The Adventurer's Guide</h2>
                    <p id="ag-cover-sub" class="ag-cover__sub">A field guide to The Great Class Quest</p>
                </div>
                <div id="ag-plan-stamp" class="ag-stamp"></div>
                <button type="button" id="app-info-close-btn" class="ag-close" aria-label="Close the guide">
                    <i class="fas fa-xmark" aria-hidden="true"></i>
                </button>
            </header>

            <div class="ag-toolbar">
                <div class="ag-audience" role="group" aria-label="Who is reading">
                    <button type="button" class="ag-audience__btn is-active" data-ag-audience="teacher" aria-pressed="true">
                        <i class="fas fa-chalkboard-user" aria-hidden="true"></i> Quest Master
                    </button>
                    <button type="button" class="ag-audience__btn" data-ag-audience="class" aria-pressed="false">
                        <i class="fas fa-children" aria-hidden="true"></i> For the class
                    </button>
                </div>
                <div class="ag-search">
                    <i class="fas fa-magnifying-glass" aria-hidden="true"></i>
                    <input type="search" id="ag-search-input" placeholder="Search the guide" aria-label="Search the guide" autocomplete="off" enterkeyhint="search">
                    <button type="button" id="ag-search-clear" class="ag-search__clear" aria-label="Clear the search" hidden>
                        <i class="fas fa-xmark" aria-hidden="true"></i>
                    </button>
                </div>
            </div>

            <div class="ag-body">
                <nav id="ag-index" class="ag-index" aria-label="Chapters"></nav>
                <div id="ag-page" class="ag-page" tabindex="-1"></div>
            </div>
        </div>
    </div>

    <!-- Reveal to class: a little theatre; the curtains part and the page is on stage -->
    <div id="story-reveal-modal" class="sw-overlay fixed inset-0 z-[71] flex items-center justify-center hidden">
        <div class="sw-theatre pop-in" role="dialog" aria-modal="true" aria-labelledby="story-reveal-page" data-tg-look="story">
            <div class="sw-theatre__stage">
                <div class="sw-theatre__top">
                    <p id="story-reveal-page" class="sw-theatre__page"></p>
                    <div class="sw-theatre__tools">
                        <button type="button" id="story-reveal-read-btn" class="tg-tool tg-tool--gold" title="Read the page aloud"><i class="fas fa-volume-high" aria-hidden="true"></i><span>Read aloud</span></button>
                        <button type="button" id="story-reveal-close-btn" class="gcq-close" aria-label="Close"><i class="fas fa-xmark" aria-hidden="true"></i></button>
                    </div>
                </div>
                <div class="sw-theatre__show">
                    <div id="story-reveal-art" class="sw-theatre__art hidden"><img id="story-reveal-image" src="" alt="Story illustration" decoding="async"></div>
                    <div class="sw-theatre__words">
                        <p id="story-reveal-text" class="sw-reveal-text" data-selectable></p>
                        <p id="story-reveal-word" class="sw-word-tag hidden"></p>
                    </div>
                </div>
                <div id="story-reveal-prompts" class="sw-talk hidden" aria-live="polite">
                    <div class="sw-talk__head"><p>Let's talk about it</p><button type="button" id="story-reveal-prompts-shuffle" class="tg-ghost" title="Show different questions"><i class="fas fa-shuffle" aria-hidden="true"></i><span>New questions</span></button></div>
                    <div id="story-reveal-prompts-list" class="sw-talk__list"></div>
                </div>
            </div>
            <span class="sw-curtain sw-curtain--left" aria-hidden="true"></span><span class="sw-curtain sw-curtain--right" aria-hidden="true"></span><span class="sw-valance" aria-hidden="true"></span>
        </div>
    </div>

    <!-- The Storybook Library: a wooden bookcase, covers facing out -->
    <div id="story-archive-modal" class="sw-overlay fixed inset-0 z-[71] flex items-center justify-center hidden">
        <div class="sw-bookcase pop-in" role="dialog" aria-modal="true" aria-labelledby="story-archive-title" data-tg-look="story">
            <header class="sw-bookcase__top">
                <span class="sw-bookcase__owl" aria-hidden="true"><svg viewBox="0 0 64 64" focusable="false"><defs><radialGradient id="sw-owl-b" cx=".36" cy=".24" r=".85"><stop offset="0" stop-color="#f0b878"/><stop offset=".5" stop-color="#b36c33"/><stop offset="1" stop-color="#5c2c10"/></radialGradient><radialGradient id="sw-owl-t" cx=".4" cy=".2" r=".9"><stop offset="0" stop-color="#fffaf0"/><stop offset="1" stop-color="#e2b987"/></radialGradient><radialGradient id="sw-owl-e" cx=".4" cy=".32" r=".75"><stop offset="0" stop-color="#fff"/><stop offset=".7" stop-color="#f7f0e6"/><stop offset="1" stop-color="#c9b098"/></radialGradient></defs><path d="M12 10L22 16H42L52 10C56 30 56 58 32 58S8 30 12 10Z" fill="url(#sw-owl-b)"/><path d="M12 12C9 30 10 48 22 55C15 44 14 30 17 15ZM52 12C55 30 54 48 42 55C49 44 50 30 47 15Z" fill="#4a210b" opacity=".32"/><path d="M20 40C24 34 40 34 44 40C44 52 38 56 32 56S20 52 20 40Z" fill="url(#sw-owl-t)"/><path d="M26 44q2 2 4 0M34 44q2 2 4 0M30 49q2 2 4 0" fill="none" stroke="#b98250" stroke-width="1.200" stroke-linecap="round"/><circle cx="23" cy="28" r="9.500" fill="#5c2c10" opacity=".4"/><circle cx="41" cy="28" r="9.500" fill="#5c2c10" opacity=".4"/><circle cx="23" cy="27" r="9" fill="url(#sw-owl-e)"/><circle cx="41" cy="27" r="9" fill="url(#sw-owl-e)"/><path d="M28 33L32 41L36 33Z" fill="#f0a01e"/><path d="M28 33L32 41V33Z" fill="#ffe08a"/><circle cx="24" cy="28" r="4.500" fill="#33203f"/><circle cx="40" cy="28" r="4.500" fill="#33203f"/><circle cx="22.500" cy="26.500" r="1.500" fill="#fff"/><circle cx="38.500" cy="26.500" r="1.500" fill="#fff"/></svg></span>
                <div class="min-w-0"><h2 id="story-archive-title">The Storybook Library</h2><p>Every tale your classes have finished, bound and kept.</p></div>
                <button type="button" id="story-archive-close-btn" class="gcq-close" aria-label="Close"><i class="fas fa-xmark" aria-hidden="true"></i></button>
            </header>
            <div class="sw-bookcase__plate">
                <label class="sw-search"><i class="fas fa-magnifying-glass" aria-hidden="true"></i><input id="story-archive-search" type="search" placeholder="Search by title or class" autocomplete="off" aria-label="Search storybooks"></label>
                <select id="story-archive-sort" class="sw-select" aria-label="Sort storybooks"><option value="newest">Newest first</option><option value="oldest">Oldest first</option><option value="title">Title A–Z</option></select>
            </div>
            <div id="story-archive-list" class="sw-bookcase__shelves"></div>
        </div>
    </div>

    <!-- The reader: the bound book on the weaver's table, by lamplight -->
    <div id="storybook-viewer-modal" class="sw-overlay fixed inset-0 z-[72] flex items-center justify-center hidden">
        <div class="sw-reader pop-in" role="dialog" aria-modal="true" aria-labelledby="storybook-viewer-title" data-tg-look="story">
            <header class="sw-reader__head">
                <div class="sw-reader__names"><p id="storybook-viewer-eyebrow" class="sw-reader__eyebrow">Storybook</p><h2 id="storybook-viewer-title" class="sw-reader__title"></h2><p id="storybook-viewer-subtitle" class="sw-reader__sub"></p></div>
                <div class="sw-reader__views" role="group" aria-label="How to read">
                    <button type="button" class="sw-reader__view is-active" data-reader-view="book" aria-pressed="true"><i class="fas fa-book-open" aria-hidden="true"></i><span>Book</span></button>
                    <button type="button" class="sw-reader__view" data-reader-view="grid" aria-pressed="false"><i class="fas fa-table-cells-large" aria-hidden="true"></i><span>All pages</span></button>
                </div>
                <button type="button" id="storybook-viewer-close-btn" class="gcq-close" aria-label="Close"><i class="fas fa-xmark" aria-hidden="true"></i></button>
            </header>
            <div id="storybook-viewer-content" class="sw-reader__body" data-selectable></div>
            <footer class="sw-reader__foot">
                <div class="sw-reader__nav">
                    <button type="button" id="storybook-viewer-prev" class="sw-turn" aria-label="Previous page"><i class="fas fa-chevron-left" aria-hidden="true"></i></button>
                    <span id="storybook-viewer-pos" class="sw-reader__pos"></span>
                    <button type="button" id="storybook-viewer-next" class="sw-turn" aria-label="Next page"><i class="fas fa-chevron-right" aria-hidden="true"></i></button>
                </div>
                <div class="sw-reader__actions">
                    <button type="button" id="storybook-viewer-play-btn" class="tg-tool tg-tool--gold sw-reader__narrate"><i class="fas fa-play-circle mr-2"></i> Narrate Story</button>
                    <button type="button" id="storybook-viewer-print-btn" class="tg-tool"><i class="fas fa-print mr-2"></i> Print Storybook</button>
                    <button type="button" id="storybook-viewer-delete-btn" class="tg-tool sw-reader__delete" aria-label="Delete storybook" title="Delete storybook"><i class="fas fa-trash-alt"></i></button>
                </div>
            </footer>
        </div>
    </div>

    <!-- Add a sentence: the last page on the left, a fresh sheet and a quill on the right -->
    <div id="story-input-modal" class="sw-overlay fixed inset-0 z-[1200] flex items-center justify-center hidden">
        <div class="sw-writing pop-in" role="dialog" aria-modal="true" aria-labelledby="story-input-title" data-tg-look="story">
            <header class="sw-writing__head">
                <p id="story-input-eyebrow" class="sw-writing__eyebrow">The next page</p>
                <h2 id="story-input-title">What happens next?</h2>
            </header>
            <aside id="story-input-previous" class="sw-writing__last" data-selectable></aside>
            <div class="sw-writing__sheet">
                <label for="story-input-textarea" class="sw-writing__label">The next sentence</label>
                <span id="story-input-word-check" class="sw-word-check hidden"></span>
                <textarea id="story-input-textarea" rows="4" class="sw-writing__textarea" placeholder="Once upon a time..."></textarea>
                <span id="story-input-count" class="sw-writing__count">0 words</span>
                <svg class="sw-writing__quill" viewBox="0 0 120 190" aria-hidden="true" focusable="false"><defs><linearGradient id="sw-quill-a" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff"/><stop offset=".6" stop-color="#ffe6ef"/><stop offset="1" stop-color="#e79ab8"/></linearGradient><linearGradient id="sw-quill-b" x1="1" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffd3e2"/><stop offset="1" stop-color="#c25883"/></linearGradient></defs><path d="M22 168C24 96 48 34 108 8C80 44 50 96 28 150Z" fill="url(#sw-quill-a)"/><path d="M108 8C112 66 86 128 34 144L28 150C50 96 80 44 108 8Z" fill="url(#sw-quill-b)"/><path d="M44 116l30 -6M54 94l32 -8M66 72l28 -8M40 106l-8 -8M52 82l-9 -9" fill="none" stroke="#a83c68" stroke-opacity=".4" stroke-width="1.500" stroke-linecap="round"/><path d="M12 186C26 126 56 66 104 14L106 16C60 68 32 126 17 187Z" fill="#a8602a"/><path d="M12 186L16 170L20 171L17 187Z" fill="#4a210b"/></svg>
            </div>
            <div id="story-input-helpers" class="sw-input-helpers"></div>
            <div class="sw-writing__foot">
                <button type="button" id="story-input-cancel-btn" class="tg-ghost">Cancel</button>
                <button type="button" id="story-input-confirm-btn" class="tg-cta"><i class="fas fa-feather-pointed" aria-hidden="true"></i><span>Add this page</span></button>
            </div>
        </div>
    </div>
`;
