// templates/modals/attendance.js
// Log New Trial marking board, attendance chronicle, trial history, hidden print templates
import { DICTATION_ART, TEST_ART, owlSvg } from '../../features/scholarStudyArt.mjs';

export const attendanceModalsHTML = `
    <div id="bulk-trial-modal"
        class="tl-overlay fixed inset-0 z-[73] flex items-center justify-center p-2 sm:p-4 hidden"
        role="dialog" aria-modal="true" aria-labelledby="bulk-trial-title">
        <div id="bulk-trial-shell" class="tl-board pop-in" data-mode="sheet">
            <button type="button" class="tl-x" data-tl-close aria-label="Close"><i class="fas fa-xmark" aria-hidden="true"></i></button>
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
                            <i class="fas fa-calendar-day" aria-hidden="true"></i>
                            <span id="bulk-trial-date-display" class="tl-date__text">--/--/----</span>
                            <i class="fas fa-chevron-down dp-chevron" aria-hidden="true"></i>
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
                        <i class="fas fa-stamp" aria-hidden="true"></i> Save results
                    </button>
                </div>
                <span class="tl-saved" aria-hidden="true"><i class="fas fa-check"></i>Marked!</span>
            </div>
        </div>
    </div>

    <div id="attendance-chronicle-modal"
        class="fixed inset-0 bg-black/60 backdrop-blur-sm z-[71] flex items-center justify-center p-3 sm:p-4 hidden"
        role="dialog" aria-modal="true" aria-labelledby="attendance-chronicle-title">
        <div class="attendance-chronicle-modal-panel ac-register pop-in">
            <div class="ac-register__cover">
                <div class="ac-register__label">
                    <p class="ac-register__kicker">Class register</p>
                    <h2 id="attendance-chronicle-title" class="ac-register__title">Attendance Chronicle</h2>
                </div>
                <p class="ac-register__subtitle">Who was there, lesson by lesson. Breaks and cancelled days are marked on the month strip.</p>
                <button id="attendance-chronicle-close-btn" type="button" class="ac-register__close"
                    aria-label="Close attendance chronicle"><i class="fas fa-times" aria-hidden="true"></i></button>
            </div>
            <div id="attendance-chronicle-content" class="ac-register__page scrollbar-custom">
            </div>
        </div>
    </div>

    <div id="trial-history-modal"
        class="th-overlay fixed inset-0 z-[71] flex items-center justify-center p-2 sm:p-4 hidden"
        role="dialog" aria-modal="true" aria-labelledby="trial-history-title">
        <div class="th-book pop-in">
            <button id="trial-history-close-btn" type="button" class="th-x" aria-label="Close trial history"><i class="fas fa-xmark" aria-hidden="true"></i></button>
            <!-- The filing cabinet: pull a drawer, choose how the papers lie -->
            <aside class="th-cabinet">
                <h2 id="trial-history-title" class="th-title">Trial History</h2>
                <div id="trial-history-view-toggle" class="th-drawers" role="tablist" aria-label="Kind of trial"></div>
                <div id="trial-history-controls-container" class="th-tray">
                    <div id="trial-history-mode-toggle" class="th-seg" role="group" aria-label="Arrange records"></div>
                    <div id="trial-history-sort-row" class="th-sortbar"></div>
                </div>
                <div id="trial-history-actions" class="th-cabinet__actions"></div>
            </aside>
            <!-- The papers from that drawer -->
            <div class="th-page">
                <header class="th-page__head">
                    <p id="trial-history-summary" class="th-summary"></p>
                    <label class="th-search">
                        <i class="fas fa-search" aria-hidden="true"></i>
                        <input id="trial-history-search" type="search" autocomplete="off" spellcheck="false"
                            placeholder="Find a scholar or trial" aria-label="Find a scholar or trial">
                    </label>
                </header>
                <div id="trial-history-content" class="th-pages scrollbar-custom"></div>
                <p id="trial-history-range" class="th-range"></p>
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
