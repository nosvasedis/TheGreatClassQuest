// templates/modals/trophyRoom.js
// Trophy room, shop, avatar maker

export const trophyRoomModalsHTML = `
    <!-- The Satchel (code name: trophy room): a leather satchel for the class. The flap holds the title,
         name tags down the side pick the hero, and four pocket tabs inside hold Relics, Charms, Treasures
         and Seals. Markup inside: ui/modals/trophyRoomView.js. Styles: styles/satchel.css (lazy). -->
    <div id="trophy-room-modal"
        class="sat-overlay fixed inset-0 z-[80] flex items-center justify-center p-4 hidden">
        <div class="trophy-room-shell sat-shell pop-in" role="dialog" aria-modal="true" aria-labelledby="trophy-room-title">
            <header class="trophy-room-head sat-flap">
                <span class="sat-flap__ring sat-flap__ring--l" aria-hidden="true"></span>
                <span class="sat-flap__ring sat-flap__ring--r" aria-hidden="true"></span>
                <span class="trophy-room-emblem sat-emblem" aria-hidden="true">
                    <svg viewBox="0 0 120 110" focusable="false">
                        <path class="sat-art-strap" d="M30 44 C30 6 90 6 90 44" />
                        <rect class="sat-art-body" x="12" y="38" width="96" height="64" rx="16" />
                        <path class="sat-art-flap-leather" d="M12 54 Q12 38 28 38 H92 Q108 38 108 54 V70 Q60 90 12 70 Z" />
                        <path class="sat-art-stitch" d="M20 53 Q20 45 29 45 H91 Q100 45 100 53 V66 Q60 82 20 66 Z" />
                        <rect class="sat-art-buckle" x="50" y="64" width="20" height="18" rx="4" />
                    </svg>
                </span>
                <div class="trophy-room-heading">
                    <h2 id="trophy-room-title" class="font-title">Satchels</h2>
                    <p id="trophy-room-subtitle">Every hero's satchel</p>
                </div>
                <button id="trophy-room-close-btn" type="button" class="gcq-close gcq-close--dark trophy-room-close" aria-label="Close the Satchel">
                    <i class="fas fa-times" aria-hidden="true"></i>
                </button>
                <span class="sat-buckle" aria-hidden="true"><span class="sat-buckle__frame"></span><span class="sat-buckle__tongue"></span></span>
            </header>
            <div class="trophy-room-body">
                <nav class="trophy-room-roster sat-tags" aria-label="Heroes">
                    <p class="trophy-room-roster-label">Name tags</p>
                    <div id="trophy-room-roster" class="trophy-room-roster-list custom-scrollbar"></div>
                </nav>
                <section id="trophy-room-content" class="trophy-room-content sat-lining custom-scrollbar" aria-live="polite"></section>
            </div>
        </div>
    </div>



    <!-- Purchase complete: the Keeper's Parcel. Filled by ui/core/marketParcel.js; z-[100] sits above the market (z-[80]). -->
    <div id="shop-purchase-modal" class="mmp-overlay fixed inset-0 z-[100] hidden"></div>

    <div id="avatar-maker-modal" class="af-overlay dk-veil fixed inset-0 z-[72] flex items-center justify-center p-3 hidden" role="dialog" aria-modal="true" aria-labelledby="avatar-maker-title">
        <div class="af-card pop-in">
            <header class="dk-win__head">
                <div class="dk-win__copy">
                    <h2 id="avatar-maker-title" class="dk-win__title">Avatar Forge</h2>
                    <p id="avatar-maker-student-name" class="dk-win__sub"></p>
                </div>
                <button id="avatar-maker-close-btn" type="button" class="dk-win__close" aria-label="Close the Avatar Forge">&times;</button>
            </header>

            <div class="af-body">
                <!-- The hearth: the portrait, what is being made, and the buttons -->
                <section class="af-hearth" aria-label="The portrait">
                    <div id="forge-particles-container" class="af-embers" aria-hidden="true"></div>
                    <div id="avatar-display-area" class="af-portrait">
                        <div id="avatar-maker-placeholder" class="af-portrait__empty"><p>Their new portrait appears here</p></div>
                        <div id="avatar-maker-loader" class="af-portrait__loader hidden" aria-live="polite">
                            <span class="af-swirl" aria-hidden="true"></span>
                            <p id="avatar-maker-loader-text">Heating the metal…</p>
                        </div>
                        <img id="avatar-maker-img" class="af-portrait__img hidden" src="" alt="Portrait of the student">
                    </div>
                    <div class="af-heat" aria-hidden="true"><i id="step-creature-dot"></i><i id="step-color-dot"></i><i id="step-accessory-dot"></i></div>
                    <p id="avatar-recipe-summary" class="af-recipe" aria-live="polite"></p>

                    <div class="af-actions">
                        <button id="avatar-generate-btn" type="button" class="dk-btn dk-btn--gold af-strike" disabled>Make the portrait</button>
                        <button id="avatar-surprise-btn" type="button" class="dk-btn dk-btn--quiet">Surprise me</button>
                        <div id="avatar-post-generation-btns" class="af-post hidden">
                            <button id="avatar-save-btn" type="button" class="dk-btn dk-btn--gold">Keep this portrait</button>
                            <button id="avatar-retry-btn" type="button" class="dk-btn dk-btn--quiet">Try again</button>
                        </div>
                    </div>
                    <div id="avatar-forge-gallery-wrap" class="af-gallery hidden">
                        <p>Made just now. Press one to choose it.</p>
                        <div id="avatar-forge-gallery" class="af-gallery__row"></div>
                    </div>
                    <button id="avatar-delete-btn" type="button" class="dk-btn dk-btn--text af-melt hidden">Remove the portrait they have</button>
                </section>

                <!-- One choice at a time -->
                <div class="af-bench">
                    <div class="af-tabs" role="tablist" aria-label="What to choose">
                        <button type="button" class="af-tab" role="tab" id="af-tab-creature" aria-controls="af-panel-creature" aria-selected="true" tabindex="0" data-forge-step="creature">
                            <span class="af-tab__name">Creature</span><span class="af-tab__pick" data-forge-pick="creature">Choose</span><span id="step-creature-check" class="af-tab__tick" aria-hidden="true"></span>
                        </button>
                        <button type="button" class="af-tab" role="tab" id="af-tab-color" aria-controls="af-panel-color" aria-selected="false" tabindex="-1" data-forge-step="color">
                            <span class="af-tab__name">Colour</span><span class="af-tab__pick" data-forge-pick="color">Choose</span><span id="step-color-check" class="af-tab__tick" aria-hidden="true"></span>
                        </button>
                        <button type="button" class="af-tab" role="tab" id="af-tab-accessory" aria-controls="af-panel-accessory" aria-selected="false" tabindex="-1" data-forge-step="accessory">
                            <span class="af-tab__name">Relic</span><span class="af-tab__pick" data-forge-pick="accessory">Choose</span><span id="step-accessory-check" class="af-tab__tick" aria-hidden="true"></span>
                        </button>
                        <button type="button" class="af-tab" role="tab" id="af-tab-style" aria-controls="af-panel-style" aria-selected="false" tabindex="-1" data-forge-step="style">
                            <span class="af-tab__name">Style</span><span class="af-tab__pick" data-forge-pick="style">Choose</span>
                        </button>
                        <button type="button" class="af-tab" role="tab" id="af-tab-mood" aria-controls="af-panel-mood" aria-selected="false" tabindex="-1" data-forge-step="mood">
                            <span class="af-tab__name">Mood</span><span class="af-tab__pick" data-forge-pick="mood">Choose</span>
                        </button>
                        <button type="button" class="af-tab" role="tab" id="af-tab-backdrop" aria-controls="af-panel-backdrop" aria-selected="false" tabindex="-1" data-forge-step="backdrop">
                            <span class="af-tab__name">Background</span><span class="af-tab__pick" data-forge-pick="backdrop">Choose</span>
                        </button>
                        <button type="button" class="af-tab" role="tab" id="af-tab-framing" aria-controls="af-panel-framing" aria-selected="false" tabindex="-1" data-forge-step="framing">
                            <span class="af-tab__name">Framing</span><span class="af-tab__pick" data-forge-pick="framing">Choose</span>
                        </button>
                        <button type="button" class="af-tab" role="tab" id="af-tab-special" aria-controls="af-panel-special" aria-selected="false" tabindex="-1" data-forge-step="special">
                            <span class="af-tab__name">Extra</span><span class="af-tab__pick" data-forge-pick="special">Nothing</span>
                        </button>
                    </div>
                    <div id="avatar-maker-options-wrapper" class="af-panels">
                        <section class="af-panel" role="tabpanel" id="af-panel-creature" aria-labelledby="af-tab-creature">
                            <h3 class="af-panel__title">Who will they be?</h3>
                            <div id="avatar-creature-pool" class="af-pool" role="group" aria-label="Creature"></div>
                        </section>
                        <section class="af-panel hidden" role="tabpanel" id="af-panel-color" aria-labelledby="af-tab-color">
                            <h3 class="af-panel__title">Their main colour</h3>
                            <div id="avatar-color-pool" class="af-pool af-pool--colors" role="group" aria-label="Colour"></div>
                        </section>
                        <section class="af-panel hidden" role="tabpanel" id="af-panel-accessory" aria-labelledby="af-tab-accessory">
                            <h3 class="af-panel__title">Something to hold or wear</h3>
                            <div id="avatar-accessory-pool" class="af-pool" role="group" aria-label="Relic"></div>
                        </section>
                        <section class="af-panel hidden" role="tabpanel" id="af-panel-style" aria-labelledby="af-tab-style">
                            <h3 class="af-panel__title">How is it drawn?</h3>
                            <div id="avatar-style-pool" class="af-pool" role="group" aria-label="Style"></div>
                        </section>
                        <section class="af-panel hidden" role="tabpanel" id="af-panel-mood" aria-labelledby="af-tab-mood">
                            <h3 class="af-panel__title">How do they feel?</h3>
                            <div id="avatar-mood-pool" class="af-pool" role="group" aria-label="Mood"></div>
                        </section>
                        <section class="af-panel hidden" role="tabpanel" id="af-panel-backdrop" aria-labelledby="af-tab-backdrop">
                            <h3 class="af-panel__title">Where are they?</h3>
                            <div id="avatar-backdrop-pool" class="af-pool" role="group" aria-label="Background"></div>
                        </section>
                        <section class="af-panel hidden" role="tabpanel" id="af-panel-framing" aria-labelledby="af-tab-framing">
                            <h3 class="af-panel__title">How much do we see?</h3>
                            <div id="avatar-framing-pool" class="af-pool" role="group" aria-label="Framing"></div>
                        </section>
                        <section class="af-panel hidden" role="tabpanel" id="af-panel-special" aria-labelledby="af-tab-special">
                            <h3 class="af-panel__title">One more wish, if you like</h3>
                            <label for="avatar-special-input" class="dk-label">In a few English words <span id="avatar-special-count">0/60</span></label>
                            <input id="avatar-special-input" type="text" class="dk-field" maxlength="60" autocomplete="off" spellcheck="true"
                                placeholder="For example freckles and a star-shaped badge">
                        </section>
                    </div>
                </div>
            </div>
        </div>
    </div>

`;
