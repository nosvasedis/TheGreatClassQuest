// templates/app/tabs/scroll.js
// Scholar's Scroll: the scholar's study. Board, shelf (class results), desk (tests and makeups), Honour Roll.
import { questHeaderHtml } from '../../../ui/tabs/questHeader.mjs';
import { STUDY_CREST, SHELF_LEFT, SHELF_RIGHT, owlSvg } from '../../../features/scholarStudyArt.mjs';

const header = questHeaderHtml({
    theme: 'study',
    title: "Scholar's Scroll",
    kicker: 'Tests, dictations and proud results',
    crest: STUDY_CREST,
    when: `<div class="ss-head__class" id="scroll-head-class" aria-live="polite">
                <span class="ss-head__logo" data-ss-head="logo" aria-hidden="true">📜</span>
                <span class="qh__copy"><span class="qh__value" data-ss-head="name">No class yet</span><span class="qh__label" data-ss-head="note">Choose one above</span></span>
            </div>`,
    who: `<button type="button" class="qh__quiet bubbly-button" data-ss-action="history" title="Browse every logged test and dictation" disabled><i class="fas fa-book-open" aria-hidden="true"></i><span>History</span></button>
            <button type="button" class="qh__pick ss-head__log bubbly-button" data-ss-action="log-trial" disabled>
                <span class="qh__league" aria-hidden="true"><i class="fas fa-feather-pointed"></i></span><span>Log New Trial</span>
            </button>`
});

export const scrollTabHTML = `
            <div id="scholars-scroll-tab" class="app-tab hidden">
                <div class="ss-room">
                    ${header}

                    <div class="scroll-main-panels relative w-full">
                        <div id="scroll-dashboard-content"
                            class="scroll-panel scroll-panel--bg ss-desk"
                            aria-hidden="true">
                            <div id="scroll-dashboard-inner" class="scroll-dashboard-inner">
                                <!-- The shelf: the class's results as things that stand on it -->
                                <div class="ss-shelf">
                                    <span class="ss-shelf__art ss-shelf__art--l">${SHELF_LEFT}</span>
                                    <section id="scroll-stats-cards" class="ss-ledger" aria-label="Class summary"></section>
                                    <span class="ss-shelf__art ss-shelf__art--r">${SHELF_RIGHT}</span>
                                </div>
                                <!-- The desk: Starfall call, tests to mark, makeups -->
                                <div id="scroll-dashboard-queues" class="ss-notices"></div>

                                <section id="scroll-chart-section" class="ss-roll" aria-labelledby="ss-roll-title">
                                    <span class="ss-roll__rod ss-roll__rod--top" aria-hidden="true"></span>
                                    <div class="ss-roll__paper">
                                        <header class="ss-roll__head">
                                            <h3 id="ss-roll-title" class="ss-roll__title">The Honour Roll</h3>
                                            <div id="scroll-chart-toolbar" class="ss-roll__tools"></div>
                                        </header>
                                        <div id="scroll-chart-legend" class="ss-roll__legend"></div>
                                        <div id="scroll-performance-chart" class="ss-roll__body"></div>
                                    </div>
                                    <span class="ss-roll__rod ss-roll__rod--end" aria-hidden="true"></span>
                                </section>
                            </div>
                        </div>
                        <div id="scroll-placeholder"
                            class="scroll-panel scroll-panel--fg ss-empty ss-empty--page"
                            aria-hidden="false">
                            <span class="ss-empty__owl" aria-hidden="true">${owlSvg('sleep')}</span>
                            <p class="ss-empty__title">The study is quiet</p>
                            <p class="ss-empty__text">Choose a class at the top and its tests, dictations and Honour Roll unroll here.</p>
                        </div>
                    </div>
                </div>
            </div>
`;
