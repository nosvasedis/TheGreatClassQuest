// templates/app/tabs/shop.js

export const shopTabHTML = `
            <div id="shop-tab" class="app-tab hidden">
                <div class="max-w-7xl mx-auto px-3 sm:px-4">
                    <!-- Storefront: the carved board (same family as the race header). Its board, the
                         month's sprig and the wall behind the counter are drawn by dressMarketFront(). -->
                    <header class="shop-tab-intro mm-facade qh qh--market">
                        <div class="qh__title">
                            <h2 id="shop-title" class="font-title qh__name mm-sign__title">Mystic Market</h2>
                        </div>
                        <div class="qh__when">
                            <div class="qh__month" id="shop-sign-month">
                                <span class="qh__emblem" id="shop-sign-emblem" aria-hidden="true"></span>
                                <span class="qh__copy"><span class="qh__label" id="shop-sign-label">This month</span><span class="qh__value" id="shop-sign-collection"></span></span>
                            </div>
                        </div>
                        <div class="qh__who">
                            <span class="mm-open" id="shop-open-sign"><i class="fas fa-door-open" aria-hidden="true"></i> Open for trade</span>
                        </div>
                    </header>

                    <!-- Unified shop shell: the shop itself -->
                    <div id="shop-window"
                        class="shop-window-shell mm-shop relative flex flex-col overflow-visible min-h-[420px]">

                        <!-- Striped awning + lanterns -->
                        <div class="mm-awning" aria-hidden="true">
                            <div class="mm-awning__canvas"></div>
                            <span class="mm-lantern mm-lantern--l"><span class="mm-lantern__glass"></span></span>
                            <span class="mm-lantern mm-lantern--r"><span class="mm-lantern__glass"></span></span>
                        </div>

                        <!-- Counter: shopkeeper · shopper · purse · restock -->
                        <div id="shop-command-deck" class="shop-command-deck mm-counter relative z-30 shrink-0">
                            <div class="mm-counter__scene" id="shop-scene" aria-hidden="true"></div>
                            <div class="mm-counter__inner">
                                <div class="mm-keeper" id="shop-keeper">
                                    <div class="mm-keeper__art" role="img" aria-label="The Market Keeper"></div>
                                    <div class="mm-keeper__bubble" id="shop-keeper-bubble" aria-live="polite">
                                        <span class="mm-keeper__name">The Market Keeper</span>
                                        <span class="mm-keeper__line" id="shop-keeper-line">Welcome, travellers! Choose a shopper and I'll open the till.</span>
                                    </div>
                                </div>
                            </div>

                            <!-- The wooden counter-front: restock on the left, the till (shopper + purse) and their Satchel on the right -->
                            <div class="mm-counter__bar">
                                <div class="mm-counter__controls" role="group" aria-label="Shopper, purse, satchel and restock">
                                    <button id="generate-shop-btn" type="button"
                                        class="hidden shop-restock-btn mm-restock-btn inline-flex items-center justify-center shrink-0"
                                        aria-label="Restock the shelves" data-tooltip="Restock the shelves">
                                        <i class="fas fa-sync-alt" aria-hidden="true"></i>
                                    </button>
                                    <!-- The till: who is shopping and what their purse holds, in one plaque.
                                         Tapping it unfolds the Shoppers' Ledger (ui/core/marketShopperLedger.js). -->
                                    <div class="mm-till" id="shop-till">
                                        <div class="shop-shopper mm-till__body" id="shop-shopper-root">
                                            <button type="button" id="shop-shopper-trigger" class="mm-till__shopper"
                                                aria-haspopup="listbox" aria-expanded="false" aria-controls="shop-shopper-listbox"
                                                aria-label="Choose a shopper">
                                                <span class="mm-till__face" id="shop-shopper-face"><span class="mm-face mm-face--empty" aria-hidden="true"><i class="fas fa-hat-wizard"></i></span></span>
                                                <span class="mm-till__who">
                                                    <span class="mm-till__label">Shopper</span>
                                                    <span class="mm-till__name" id="shop-shopper-display"><span class="mm-till__ph-long">Choose your adventurer…</span><span class="mm-till__ph-short">Tap to choose</span></span>
                                                </span>
                                                <span class="mm-till__chev" aria-hidden="true"><i class="fas fa-chevron-down"></i></span>
                                            </button>
                                            <span class="mm-till__seam" aria-hidden="true"><span></span><span></span></span>
                                            <div class="mm-till__purse" aria-live="polite">
                                                <span class="mm-till__pouch" aria-hidden="true"><i class="fas fa-coins"></i></span>
                                                <span class="mm-till__purse-body">
                                                    <span class="mm-till__label">Purse</span>
                                                    <span id="shop-student-gold" class="mm-till__gold">0 <i class="gq-gold" aria-hidden="true"></i></span>
                                                </span>
                                            </div>
                                            <div id="shop-shopper-listbox" class="mm-ledger" aria-hidden="true" inert></div>
                                        </div>
                                        <select id="shop-student-select" class="shop-shopper-native" tabindex="-1" aria-hidden="true">
                                            <option value="">Choose your adventurer…</option>
                                        </select>
                                    </div>
                                    <!-- The shopper's Satchel, hung beside the till: opens their relics and treasures.
                                         Without a shopper it unfolds the Shoppers' Ledger instead (ui/core/marketShopperLedger.js). -->
                                    <button type="button" id="shop-satchel-btn" class="mm-satchel"
                                        aria-label="Choose a shopper to open their Satchel" data-tooltip="Choose a shopper first">
                                        <span class="mm-satchel__art" aria-hidden="true">
                                            <svg viewBox="0 0 40 40" focusable="false">
                                                <path class="mm-satchel__strap" d="M11.5 16 C11.5 4.5 28.5 4.5 28.5 16" />
                                                <rect class="mm-satchel__bag" x="5.5" y="14" width="29" height="21" rx="5.5" />
                                                <path class="mm-satchel__seam" d="M8.5 31.5 H31.5" />
                                                <g class="mm-satchel__flap">
                                                    <path class="mm-satchel__flap-leather" d="M5.5 19 Q5.5 14 10.5 14 H29.5 Q34.5 14 34.5 19 V24.5 Q20 31 5.5 24.5 Z" />
                                                    <path class="mm-satchel__stitch" d="M8 18.5 Q8 16.4 10.6 16.4 H29.4 Q32 16.4 32 18.5 V23.2 Q20 28.6 8 23.2 Z" />
                                                    <rect class="mm-satchel__buckle" x="16.6" y="22.2" width="6.8" height="6.4" rx="1.4" />
                                                    <path class="mm-satchel__tongue" d="M20 22.2 V27" />
                                                </g>
                                                <circle class="mm-satchel__glint" cx="27" cy="9" r="1.6" />
                                            </svg>
                                        </span>
                                        <span class="mm-satchel__text">
                                            <span class="mm-satchel__label">Satchel</span>
                                            <span class="mm-satchel__count" id="shop-satchel-count">No shopper yet</span>
                                        </span>
                                        <span class="mm-satchel__badge" id="shop-satchel-badge" aria-hidden="true" hidden></span>
                                    </button>
                                </div>
                            </div>
                        </div>

                        <!-- Aisle signs: jump between departments, sort, filter by purse -->
                        <nav id="shop-aisles" class="mm-aisles relative z-20 hidden" aria-label="Market aisles">
                            <div class="mm-aisles__chips" id="shop-aisle-chips" role="toolbar" aria-label="Departments"></div>
                            <div class="mm-aisles__tools">
                                <label class="mm-aisles__sort">
                                    <i class="fas fa-sort-amount-down" aria-hidden="true"></i>
                                    <span class="sr-only">Sort wares</span>
                                    <select id="shop-sort-select">
                                        <option value="price-asc">Cheapest first</option>
                                        <option value="price-desc">Priciest first</option>
                                        <option value="name">A to Z</option>
                                    </select>
                                </label>
                                <button type="button" id="shop-afford-toggle" class="mm-aisles__afford" aria-pressed="false" disabled
                                    title="Choose a shopper first">
                                    <i class="fas fa-coins" aria-hidden="true"></i> <span>Can afford</span>
                                    <span class="mm-aisles__afford-count" id="shop-afford-count"></span>
                                </button>
                            </div>
                        </nav>

                        <!-- Catalog region (curtain / loader / shelves; the counter stays visible) -->
                        <div id="shop-catalog" class="shop-catalog relative flex-1 flex flex-col min-h-[340px] z-10">

                            <!-- Shop Curtain (shown when no class is selected, or the year is sealed) -->
                            <div id="shop-curtain" class="mm-quiet mm-quiet--night shop-catalog-overlay">
                                <div class="mm-drapes" aria-hidden="true"><span></span><span></span></div>
                                <div class="mm-quiet__body">
                                    <div id="shop-curtain-icon" class="mm-quiet__picture" aria-hidden="true"></div>
                                    <h3 id="shop-curtain-title" class="font-title mm-quiet__title">The Market Sleeps</h3>
                                    <p id="shop-curtain-message" class="mm-quiet__text">Pick a class at the top of the page and the stall opens.</p>
                                </div>
                            </div>

                            <!-- Shop Loader -->
                            <div id="shop-loader" class="hidden mm-quiet shop-catalog-overlay">
                                <p class="gcq-wait"><i class="fas fa-spinner fa-spin" aria-hidden="true"></i> The Keeper is setting out the wares…</p>
                            </div>

                            <!-- Empty State -->
                            <div id="shop-empty-state" class="hidden mm-quiet">
                                <div class="mm-quiet__body">
                                    <div id="shop-empty-icon" class="mm-quiet__picture" aria-hidden="true"></div>
                                    <h3 class="font-title mm-quiet__title">New treasures are on the way</h3>
                                    <p class="mm-quiet__text">The shelves are empty for now. Keep your Gold safe: it will still be here.</p>
                                </div>
                            </div>

                            <!-- Shelves (one .mm-aisle per department) -->
                            <div id="shop-items-container" class="mm-shelves relative z-10">
                            </div>
                        </div>
                    </div>
                </div>

                <!-- The Market Keeper follows shoppers down the shelves (ui/core/marketKeeperFloat.js) -->
                <div id="shop-keeper-float" class="mm-keeper-float" role="complementary" aria-label="The Market Keeper">
                    <div class="mm-keeper-float__bubble" aria-hidden="true" title="Hush the Market Keeper">
                        <span class="mm-keeper__name">The Market Keeper</span>
                        <span class="mm-keeper-float__line"></span>
                    </div>
                    <button type="button" class="mm-keeper-float__keeper" title="Choose a shopper" aria-label="Choose a shopper"
                        aria-haspopup="listbox" aria-expanded="false" aria-controls="shop-keeper-ledger">
                        <span class="mm-keeper-float__frame" aria-hidden="true"></span>
                        <span class="mm-keeper-float__portrait" aria-hidden="true"><span class="mm-keeper-float__art"></span></span>
                        <span class="mm-keeper-float__who">Who is shopping?</span>
                        <span class="mm-keeper-float__purse">
                            <span class="mm-keeper-float__name"><span class="mm-keeper-float__shopper"></span><i class="fas fa-chevron-up" aria-hidden="true"></i></span>
                            <span class="mm-keeper-float__amount"><i class="gq-gold" aria-hidden="true"></i><span class="mm-keeper-float__gold"></span></span>
                        </span>
                    </button>
                    <div id="shop-keeper-ledger" class="mm-ledger mm-ledger--keeper" aria-hidden="true" inert></div>
                    <button type="button" class="mm-keeper-float__back" aria-label="Back to the counter" title="Back to the counter">
                        <i class="fas fa-arrow-up" aria-hidden="true"></i>
                    </button>
                </div>
            </div>
`;
