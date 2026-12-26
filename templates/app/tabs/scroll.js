// templates/app/tabs/scroll.js
// Scholar's Scroll: the scholar's study. Header, what waits, the wall of marked papers, the Honour Roll.
import { headerCharm, headerPlateHtml, questHeaderHtml } from '../../../ui/tabs/questHeader.mjs';
import { owlSvg } from '../../../features/scholarStudyArt.mjs';

const header = questHeaderHtml({
    theme: 'study',
    tab: 'scholars-scroll-tab',
    title: "Scholar's Scroll",
    kicker: 'Tests, dictations and proud results',
    when: headerPlateHtml({
        attrs: ' id="scroll-head-class" aria-live="polite"',
        art: '<span class="qh__seat" data-ss-head="logo" aria-hidden="true">📜</span>',
        label: '<span class="qh__label" data-ss-head="note">Choose one above</span>',
        value: '<span class="qh__value" data-ss-head="name">No class yet</span>'
    }),
    who: `<button type="button" class="qh__quiet bubbly-button" data-ss-action="history" title="Browse every logged test and dictation" disabled>${headerCharm('book')}<span>History</span></button>
            <button type="button" class="qh__pick bubbly-button" data-ss-action="log-trial" disabled>
                <span class="qh__league" aria-hidden="true">${headerCharm('quill')}</span><span class="qh__word">Log New Trial</span>
            </button>`
});

export const scrollTabHTML = `
            <div id="scholars-scroll-tab" class="app-tab hidden">
                <div class="sdy-room">
                    ${header}

                    <div class="scroll-main-panels relative w-full">
                        <div id="scroll-dashboard-content"
                            class="scroll-panel scroll-panel--bg"
                            aria-hidden="true">
                            <div id="scroll-dashboard-inner" class="scroll-dashboard-inner">
                                <!-- What waits for the teacher: Starfall call, tests to mark, makeups -->
                                <div id="scroll-dashboard-queues" class="sdy-queues"></div>
                                <!-- The wall: the class's marked papers on their line, and how the class is doing -->
                                <section id="scroll-stats-cards" class="sdy-wall" aria-label="The class and its papers"></section>
                                <!-- The Honour Roll: everyone, or everyone on one paper -->
                                <section id="scroll-chart-section" class="sdy-roll" aria-labelledby="ss-roll-title">
                                    <header class="sdy-roll__head">
                                        <h3 id="ss-roll-title" class="sdy-roll__title">Honour Roll</h3>
                                        <div id="scroll-chart-legend" class="sdy-roll__bands"></div>
                                        <div id="scroll-chart-toolbar" class="sdy-roll__tools"></div>
                                    </header>
                                    <div id="scroll-performance-chart" class="sdy-roll__body"></div>
                                </section>
                            </div>
                        </div>
                        <div id="scroll-placeholder"
                            class="scroll-panel scroll-panel--fg sdy-quiet"
                            aria-hidden="false">
                            <span class="sdy-empty__owl" aria-hidden="true">${owlSvg('sleep')}</span>
                            <p class="sdy-empty__title">The study is quiet</p>
                            <p class="sdy-empty__text">Choose a class at the top and its tests, dictations and Honour Roll unroll here.</p>
                        </div>
                    </div>
                </div>
            </div>
`;
