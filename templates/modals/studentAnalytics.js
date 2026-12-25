// /templates/modals/studentAnalytics.js
// The Scholar's Folio: one child's story, on a sheet of parchment above the lands of the quest.
// Opens from the Honour Roll (Scholar's Scroll), the class roster, Hero stats, the Trophy Room and the
// Hero Stage. Controller: ui/modals/studentAnalytics.js · markup: ui/modals/scholarFolioView.mjs ·
// styles: styles/student_analytics.css

const tab = (id, label, art, count = '') => `
                    <button type="button" class="sf-tab${id === 'overview' ? ' is-active' : ''}" role="tab" id="sf-tab-${id}" data-sf-tab="${id}" aria-selected="${id === 'overview'}" aria-controls="sf-panel-${id}"${id === 'overview' ? '' : ' tabindex="-1"'}>
                        <span class="sf-tab__art" ${art} aria-hidden="true"></span><span class="sf-tab__word">${label}</span>${count}
                    </button>`;
const panel = (id) => `<section id="sf-panel-${id}" class="sf-panel" role="tabpanel" aria-labelledby="sf-tab-${id}"${id === 'overview' ? '' : ' hidden'}></section>`;

export const studentAnalyticsModalHTML = `
    <div id="student-analytics-modal" class="sf-overlay hidden" role="dialog" aria-modal="true" aria-labelledby="sf-name">
        <div class="sf-overlay__bg" data-sf-close></div>
        <div class="sf-card pop-in" id="sf-card">
            <button type="button" class="sf-close" data-sf-close title="Close (Esc)" aria-label="Close"><svg class="sf-sign" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M6 6l12 12M18 6L6 18"/></svg></button>
            <header id="sf-head" class="sf-head"></header>
            <div class="sf-nav">
                <div class="sf-tabs" role="tablist" aria-label="Folio pages">${tab('overview', 'Overview', 'data-sf-art="route"')}${tab('trials', 'Trials', 'data-sf-art="scroll"', '<b class="sf-tab__count" id="sf-trial-count"></b>')}${tab('seals', 'Seals', 'id="sf-seal-mark"', '<b class="sf-tab__count" id="sf-seal-count"></b>')}${tab('oracle', 'Oracle', 'data-sf-art="orb"', '<span class="sf-tab__lock" id="sf-oracle-lock" hidden></span>')}
                </div>
                <div id="sf-range" class="sf-seg sf-range" role="group" aria-label="Period"></div>
            </div>
            <div class="sf-body" id="sf-body">
                ${['overview', 'trials', 'seals', 'oracle'].map(panel).join('\n                ')}
            </div>
        </div>
    </div>
`;
