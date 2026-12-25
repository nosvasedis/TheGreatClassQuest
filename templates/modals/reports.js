// templates/modals/reports.js
// Weekly Report window and Hero Certificate window. Their shared frame, painted sky and buttons:
// styles/honour_window.css. Icons and pictures are painted in by ui/modals/reports.js on opening,
// so this shell stays light in the start-up code.

export const reportsModalsHTML = `
    <div id="report-modal"
        class="hw-backdrop fixed inset-0 z-[70] flex items-center justify-center p-4 hidden"
        role="dialog" aria-modal="true" aria-labelledby="report-modal-title">
        <div class="hw-shell wr-shell pop-in" tabindex="-1">
            <header class="hw-head">
                <div class="hw-scene" aria-hidden="true"><img id="report-scene" alt="" decoding="async"></div>
                <span class="hw-medallion" aria-hidden="true"><span id="report-modal-logo">📚</span></span>
                <div class="hw-titles">
                    <h2 id="report-modal-title" class="hw-title">Weekly Report</h2>
                    <p id="report-modal-sub" class="hw-sub"></p>
                </div>
                <div class="wr-weeknav" role="group" aria-label="Choose the week">
                    <button type="button" id="report-week-prev" class="wr-weeknav__btn" aria-label="Week before" data-hw-icon="left"></button>
                    <div class="wr-weeknav__label" aria-live="polite">
                        <span id="report-week-name">This week</span>
                        <strong id="report-week-label"></strong>
                    </div>
                    <button type="button" id="report-week-next" class="wr-weeknav__btn" aria-label="Week after" data-hw-icon="right"></button>
                </div>
                <button type="button" id="report-modal-close-btn" class="hw-close" aria-label="Close"><i class="fas fa-xmark" aria-hidden="true"></i></button>
            </header>

            <div id="report-modal-content" class="wr-body custom-scrollbar"></div>

            <footer class="hw-foot">
                <p id="report-foot-hint" class="hw-foot__hint">Counted from your Quest Log: stars, Adventure Log, trials and attendance.</p>
                <button type="button" id="report-copy-btn" class="hw-btn hw-btn--ivory" disabled><span data-hw-icon="copy"></span>Copy text</button>
                <button type="button" id="report-pdf-btn" class="hw-btn hw-btn--green" disabled><span data-hw-icon="save"></span><span class="hw-btn__word">Save PDF</span></button>
            </footer>
        </div>
    </div>

    <div id="certificate-modal"
        class="hw-backdrop fixed inset-0 z-[70] flex items-center justify-center p-4 hidden"
        role="dialog" aria-modal="true" aria-labelledby="certificate-modal-title">
        <div class="hw-shell cert-folio pop-in" tabindex="-1">
            <header class="hw-head hw-head--slim">
                <div class="hw-scene" aria-hidden="true"><img id="certificate-scene" alt="" decoding="async"></div>
                <span class="hw-medallion" aria-hidden="true"><span data-hw-icon="🏅"></span></span>
                <div class="hw-titles">
                    <h2 id="certificate-modal-title" class="hw-title">Hero Certificate</h2>
                    <p id="certificate-modal-student" class="hw-sub"></p>
                </div>
                <div class="cert-periods" role="tablist" aria-label="Certificate period">
                    <button id="cert-tab-monthly" type="button" role="tab" class="cert-period is-active" aria-selected="true"><b>This month</b><span>Monthly Quest</span></button>
                    <button id="cert-tab-lastmonth" type="button" role="tab" class="cert-period" aria-selected="false"><b>Last month</b><span>Monthly Quest</span></button>
                    <button id="cert-tab-alltime" type="button" role="tab" class="cert-period" aria-selected="false"><b>The whole year</b><span>Legend's Journey</span></button>
                </div>
                <button id="certificate-modal-close-btn" type="button" class="hw-close" aria-label="Close"><i class="fas fa-xmark" aria-hidden="true"></i></button>
            </header>

            <div id="certificate-modal-content" class="cert-folio__body custom-scrollbar">
                <!-- The page on its easel and the words beside it are rendered here -->
            </div>

            <footer class="hw-foot">
                <p id="certificate-foot-hint" class="hw-foot__hint"></p>
                <button id="download-certificate-btn" type="button" class="hw-btn hw-btn--green hidden"><span data-hw-icon="save"></span><span class="hw-btn__word">Save PDF</span></button>
            </footer>
        </div>
    </div>
`;
