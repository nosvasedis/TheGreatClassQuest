// templates/app/tabs/guilds.js — Guild Hall

export const guildsTabHTML = `
            <div id="guilds-tab" class="app-tab hidden">

                <!-- The header, the four alcoves and the Crown Race, built by ui/tabs/guilds.js -->
                <div class="guild-hall-scene">
                    <div id="guilds-leaderboard-list" class="guild-hall-scene-content"></div>
                </div>

                <!-- Fortune Ledger: the year's Wheel finds, a closed book until opened (built by ui/tabs/guilds.js) -->
                <section id="fortunes-wheel-section" class="fl" data-ledger-expanded="false" aria-labelledby="fortune-ledger-heading">
                    <button type="button"
                            id="fortune-ledger-toggle"
                            class="fl-toggle"
                            aria-expanded="false"
                            aria-controls="fortune-ledger-panel"
                            aria-label="Open the Fortune Ledger">
                        <span class="fl-toggle__book" aria-hidden="true"><i class="fa-solid fa-book"></i><span class="fl-toggle__clasp"></span></span>
                        <span class="fl-toggle__text">
                            <span class="fl-toggle__kicker">Every fortune the Wheel brought this year</span>
                            <h3 id="fortune-ledger-heading" class="fl-toggle__title font-title">Fortune Ledger</h3>
                            <span id="fortune-ledger-summary" class="fl-toggle__summary">No spins yet this year</span>
                        </span>
                        <span id="fortune-ledger-peek" class="fl-peek" aria-hidden="true"></span>
                        <span class="fl-toggle__chev" aria-hidden="true"><i class="fa-solid fa-chevron-down"></i></span>
                    </button>

                    <div id="fortune-ledger-panel" class="fl-panel" role="region" aria-labelledby="fortune-ledger-heading" aria-hidden="true" inert>
                        <div class="fl-panel__clip">
                            <div class="fl-panel__body">
                                <div class="fl-status">
                                    <span class="fl-status__icon" aria-hidden="true"><i class="fa-solid fa-dharmachakra"></i></span>
                                    <span id="fortunes-wheel-class" class="fl-status__class">No class selected</span>
                                    <p id="fortunes-wheel-status" class="fl-status__text"></p>
                                </div>
                                <div id="fortune-ledger-tally" class="fl-tally"></div>
                                <div id="fortune-ledger-filter" class="fl-filter" role="group" aria-label="Show one guild"></div>
                                <div id="fortunes-log-section" class="fl-book">
                                    <ol id="fortunes-log-list" class="fl-list"></ol>
                                    <button type="button" id="fortune-ledger-more" class="fl-more" hidden><i class="fa-solid fa-angles-down" aria-hidden="true"></i><span>Show older spins</span></button>
                                </div>
                            </div>
                        </div>
                    </div>
                </section>

                <!-- Guild Lore Overlay (shown on emblem click): the guild's own hanging banner -->
                <div id="guild-lore-overlay" class="guild-lore-overlay hidden" role="dialog" aria-modal="true" aria-labelledby="guild-lore-name">
                    <div class="guild-lore-overlay-bg" id="guild-lore-overlay-bg"></div>
                    <div class="guild-lore-card" id="guild-lore-card">
                        <div class="guild-lore-cloth" aria-hidden="true"></div>
                        <div class="guild-lore-rod" aria-hidden="true">
                            <span class="guild-lore-tassel guild-lore-tassel--l"></span>
                            <span class="guild-lore-tassel guild-lore-tassel--r"></span>
                        </div>
                        <button class="guild-lore-close" id="guild-lore-close" aria-label="Close"><i class="fas fa-xmark" aria-hidden="true"></i></button>
                        <div class="guild-lore-sparkles" aria-hidden="true">
                            <span>✦</span><span>✧</span><span>✦</span><span>✧</span><span>✦</span>
                        </div>
                        <div class="guild-lore-emblem-wrap" id="guild-lore-emblem-wrap"></div>
                        <div class="guild-lore-emoji" id="guild-lore-emoji"></div>
                        <span class="guild-lore-kicker" aria-hidden="true">Banner of the Guild</span>
                        <h3 class="guild-lore-name font-title" id="guild-lore-name"></h3>
                        <p class="guild-lore-motto" id="guild-lore-motto"></p>
                        <div class="guild-lore-traits" id="guild-lore-traits"></div>
                        <div class="guild-lore-stats" id="guild-lore-stats"></div>
                    </div>
                </div>

            </div>
`;
