// templates/modals/attendance.js
// Log New Trial marking board, attendance chronicle, trial history, hidden print templates
import { folioIcon } from '../../features/scholarFolioArt.mjs';
import { DICTATION_ART, TEST_ART, owlSvg, studySign } from '../../features/scholarStudyArt.mjs';

export const attendanceModalsHTML = `
    <div id="bulk-trial-modal"
        class="tl-overlay fixed inset-0 z-[73] flex items-center justify-center p-2 sm:p-4 hidden"
        role="dialog" aria-modal="true" aria-labelledby="bulk-trial-title">
        <div id="bulk-trial-shell" class="tl-board pop-in" data-mode="sheet">
            <button type="button" class="tl-x" data-tl-close aria-label="Close">${studySign('close')}</button>
            <!-- The cover: which trial this is -->
            <aside class="tl-cover">
                <span class="tl-cover__owl" aria-hidden="true">${owlSvg('calm')}</span>
                <h2 id="bulk-trial-title" class="tl-title">Log Results</h2>
                <p id="bulk-trial-subtitle" class="tl-subtitle"></p>

                <div id="bulk-trial-type-switch" class="tl-tabs hidden" role="tablist" aria-label="Kind of trial">
                    <button type="button" class="tl-tab tl-tab--dictation" data-trial-type="dictation" role="tab" aria-selected="false">${DICTATION_ART}<span>Dictation</span></button>
                    <button type="button" class="tl-tab tl-tab--test" data-trial-type="test" role="tab" aria-selected="false">${TEST_ART}<span>Test</span></button>
                </div>

                <div class="tl-fields">
                    <div class="tl-field tl-field--date">
                        <span class="tl-field__label">Date</span>
                        <button id="bulk-trial-date-chip" type="button" class="tl-date" aria-haspopup="dialog" aria-expanded="false">
                            ${folioIcon('calendar')}
                            <span id="bulk-trial-date-display" class="tl-date__text">--/--/----</span>
                            <span class="dp-chevron" aria-hidden="true">${studySign('down')}</span>
                        </button>
                        <input type="date" id="bulk-trial-date" class="sr-only" tabindex="-1" aria-hidden="true">
                    </div>
                    <div id="bulk-trial-title-wrapper" class="tl-field tl-field--title hidden">
                        <label for="bulk-trial-name" class="tl-field__label">Title</label>
                        <input type="text" id="bulk-trial-name" class="tl-title-input" placeholder="e.g. Unit 5 Quiz" autocomplete="off">
                    </div>
                </div>

                <div class="tl-tally" aria-live="polite">
                    <span class="tl-pot" aria-hidden="true"><span id="bulk-trial-tally-fill" class="tl-pot__ink"></span></span>
                    <span class="tl-tally__words">
                        <span id="bulk-trial-tally" class="tl-tally__text"></span>
                        <span id="bulk-trial-average" class="tl-average hidden"></span>
                    </span>
                </div>
            </aside>

            <!-- The page: the scholars and their marks -->
            <div class="tl-sheet">
                <div class="tl-sheet__meta">
                    <div id="bulk-trial-legend" class="tl-legend"></div>
                    <p id="bulk-trial-tip-default" class="tl-tip"></p>
                </div>
                <div class="tl-sheet__lines scrollbar-custom">
                    <div id="bulk-student-list" class="tl-list"></div>
                </div>
                <div class="tl-sheet__foot">
                    <button id="bulk-trial-close-btn" type="button" class="tl-btn tl-btn--ghost">Cancel</button>
                    <button id="bulk-trial-save-btn" type="button" class="tl-btn tl-btn--save">
                        ${studySign('check')} Save results
                    </button>
                </div>
                <span class="tl-saved" aria-hidden="true">${studySign('check')}Marked!</span>
            </div>
        </div>
    </div>

    <!-- The lantern wall: one lantern per hero per lesson. Drawn by ui/modals/attendanceView.mjs -->
    <div id="attendance-chronicle-modal"
        class="ar-overlay fixed inset-0 z-[71] flex items-center justify-center p-3 sm:p-4 hidden"
        role="dialog" aria-modal="true" aria-labelledby="attendance-chronicle-title">
        <div class="attendance-chronicle-modal-panel ar-house pop-in">
            <button id="attendance-chronicle-close-btn" type="button" class="ar-close"
                aria-label="Close attendance">${studySign('close')}</button>
            <div id="attendance-chronicle-scene" class="ar-sky" aria-hidden="true"></div>
            <header class="ar-plaque">
                <h2 id="attendance-chronicle-title" class="ar-plaque__title">Attendance</h2>
                <p id="attendance-chronicle-class" class="ar-plaque__class"></p>
            </header>
            <div id="attendance-chronicle-content" class="ar-content"></div>
        </div>
    </div>

    <div id="trial-history-modal"
        class="th-overlay fixed inset-0 z-[71] flex items-center justify-center p-2 sm:p-4 hidden"
        role="dialog" aria-modal="true" aria-labelledby="trial-history-title">
        <div class="th-book pop-in">
            <button id="trial-history-close-btn" type="button" class="th-x" aria-label="Close trial history">${studySign('close')}</button>
            <header class="th-head">
                <h2 id="trial-history-title" class="th-title">Trial History<small id="trial-history-class"></small></h2>
                <div id="trial-history-view-toggle" class="th-kinds" role="tablist" aria-label="Kind of trial"></div>
                <label class="th-search">
                    ${studySign('search')}
                    <input id="trial-history-search" type="search" autocomplete="off" spellcheck="false"
                        placeholder="Find a scholar or trial" aria-label="Find a scholar or trial">
                </label>
                <div id="trial-history-actions" class="th-head__actions"></div>
            </header>
            <!-- The road of months: a closed month opens in its own place when the teacher reaches it -->
            <nav class="th-side" aria-label="Months"><ol id="trial-history-road" class="th-road"></ol></nav>
            <div class="th-page">
                <div id="trial-history-controls-container" class="th-tray">
                    <p id="trial-history-summary" class="th-summary" aria-live="polite"></p>
                    <div id="trial-history-mode-toggle"></div>
                    <div id="trial-history-sort-row"></div>
                </div>
                <div id="trial-history-content" class="th-pages scrollbar-custom" tabindex="0" aria-label="Marked papers"></div>
            </div>
        </div>
    </div>

    <div style="position: fixed; left: -9999px; top: -9999px;">
        <!-- Hero Certificate page: filled by features/certificateCore.mjs via ui/modals/reports.js -->
        <div id="certificate-template" class="gcq-cert"></div>
        <div id="storybook-print-container" style="width: 800px;"></div>
        <div id="storybook-signature-page-template"
            style="width: 800px; height: 600px; display: flex; flex-direction: column; justify-content: center; align-items: center; padding: 40px; background-color: #F3E8FF; border: 10px solid #A855F7; box-sizing: border-box;">
            <div id="signature-class-logo" style="font-size: 100px; margin-bottom: 20px;"></div>
            <h2 id="signature-created-by"
                style="font-family: 'Fredoka One', 'Fredoka', sans-serif; font-size: 40px; color: #5B21B6; text-align: center;">
                Created By The Adventurers Of</h2>
            <h1 id="signature-class-name"
                style="font-family: 'Fredoka One', 'Fredoka', sans-serif; font-size: 50px; color: #3730A3; text-align: center; margin-bottom: 20px;">
            </h1>
            <div id="signature-student-list"
                style="display: flex; flex-wrap: wrap; justify-content: center; gap: 5px 15px; font-family: var(--gcq-font-book); font-size: 18px; color: #4C1D95;">
            </div>
            <p id="signature-school-name" style="font-size: 14px; color: #6D28D9; margin-top: auto;">Prodigies Language
                School</p>
        </div>
    </div>
`;
