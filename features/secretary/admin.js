import * as state from '../../state.js';
import { escapeHtml } from '../roles/shared.js';
import { renderSchoolYearSection } from '../schoolYearConsole.js';
import {
    getAssessmentDefaultsEditorHtml,
    getAssessmentConfigCardHtml
} from '../../ui/assessmentEditor.js';
import {
    describeAssessmentScheme,
    getSchoolAssessmentDefaults,
    normalizeClassAssessmentConfig
} from '../assessmentConfig.js';
import { canUseFeature, getTier } from '../../utils/subscription.js';
import { renderRegistry } from './registry.js';
import { byName } from './helpers.js';
import { cardTitle, classEmblem, emptyNote, glyph, leagueTag, officeObject, pageHead, pane, paneTabs } from './parts.js';
import { renderFamilyLogins } from './familyLogins.js';
import { renderBreakLookPicker } from './schoolCalendarPanel.js';

// The same areas stand on the shelf at the left (templates/roles.js); a phone gets them as a strip.
const ADMIN_AREAS = [
    { key: 'registry', label: 'Students & Classes', object: 'cabinet' },
    { key: 'families', label: 'Family Logins', object: 'key' },
    { key: 'year', label: 'School Year', object: 'calendar' },
    { key: 'settings', label: 'School Details', object: 'home' },
    { key: 'grading', label: 'Grading', object: 'pencil' }
];

function getAdminAreas() {
    return ADMIN_AREAS.filter((area) => {
        if (area.key === 'grading') return canUseFeature('secretaryAccess');
        if (area.key === 'families') return canUseFeature('parentAccess');
        return true;
    });
}

function renderAdminNav(activeKey) {
    return `
        <nav class="so-areas" aria-label="Admin sections" role="tablist">
            ${getAdminAreas().map((area) => `
                <button type="button" class="so-area${activeKey === area.key ? ' is-active' : ''}" data-secretary-admin-subtab="${area.key}"
                    role="tab" aria-selected="${activeKey === area.key}" aria-controls="secretary-admin-panel-${area.key}">
                    ${officeObject(area.object)}<span>${escapeHtml(area.label)}</span>
                </button>`).join('')}
        </nav>`;
}

// ── School Details ─────────────────────────────────────────────────────────

const DETAIL_PANES = [
    { key: 'school', label: 'School', object: 'home' },
    { key: 'holidays', label: 'Holidays and breaks', object: 'weather' },
    { key: 'account', label: 'Account and plan', object: 'lock' }
];

function renderSchoolPane(schoolName, hasFullConsole) {
    return `
        <div class="so-pair">
            <article class="so-sheet">
                ${cardTitle('school', 'School name', 'Teachers, families and students see this name everywhere.')}
                <form id="secretary-school-name-form" class="so-form">
                    <label class="so-field"><span>School name</span>
                        <input type="text" id="secretary-school-name-input" class="so-input" value="${escapeHtml(schoolName)}" placeholder="School name" autocomplete="organization">
                    </label>
                    <button type="submit" id="secretary-school-name-save-btn" class="so-btn so-btn--blue">Save school name</button>
                </form>
            </article>
            <article class="so-sheet">
                ${cardTitle('weather', 'Weather location', 'The city whose sky the whole app shows. It also finds your town’s own holiday.')}
                <div class="office-weather so-form">
                    <p id="options-school-location-status" class="office-weather__status">Using the Athens area until you choose a city.</p>
                    <label class="so-field"><span>Find a city or area</span>
                        <span class="so-inline">
                            <input type="text" id="options-school-location-search" class="so-input" autocomplete="off" placeholder="e.g. Thessaloniki, Heraklion">
                            <button type="button" id="search-school-location-btn" class="so-btn so-btn--quiet">${glyph('search')}Search</button>
                        </span>
                    </label>
                    <select id="options-school-location-results" class="hidden so-input" aria-label="Search results"></select>
                    <button type="button" id="save-school-location-btn" class="so-btn so-btn--blue">Save weather location</button>
                </div>
            </article>
            ${hasFullConsole ? `
                <article class="so-sheet so-pair__wide so-line-card">
                    ${cardTitle('family', 'Refresh family information', 'Updates what parents see for every student. Use it if a family sees something old.')}
                    <button type="button" id="secretary-run-backfill-btn" class="so-btn so-btn--quiet">${glyph('renew')}Refresh now</button>
                </article>` : ''}
        </div>`;
}

function renderHolidaysPane() {
    return `
        <article class="so-sheet">
            ${cardTitle('weather', 'Holidays and breaks', 'These days count for every teacher, class calendar and lesson count. The app knows the Greek holidays by itself.')}
            <div id="school-calendar-panel" class="so-cal"></div>
        </article>
        <article class="so-sheet">
            ${cardTitle('suitcase', 'Your own breaks', 'Only what your school does differently. Your dates win where they overlap the calendar.')}
            <div class="office-holiday-form so-breakform">
                <label class="so-field so-breakform__name"><span>Break name</span><input type="text" id="holiday-name" class="so-input" placeholder="e.g. School break" maxlength="60"></label>
                <label class="so-field"><span>First day off</span><input type="date" id="holiday-start" class="so-input"></label>
                <label class="so-field"><span>Last day off</span><input type="date" id="holiday-end" class="so-input"></label>
                <fieldset class="so-breaklooks"><legend>Look</legend>${renderBreakLookPicker()}</fieldset>
                <p id="holiday-preview" class="office-break-preview" hidden aria-live="polite"></p>
                <button type="button" id="add-holiday-btn" class="so-btn so-btn--blue so-breakform__add">${glyph('plus')}Add school break</button>
            </div>
            <div id="holiday-list" class="so-ownbreaks"></div>
        </article>`;
}

function renderAccountPane(tier) {
    const profile = state.get('currentUserProfile');
    return `
        <div class="so-pair">
            <article class="so-sheet">
                ${cardTitle('lock', 'Username and password', 'Type your current password first. Then choose a new username, a new password, or both.')}
                <form id="secretary-credentials-form" class="so-form">
                    <label class="so-field"><span>Current password</span><input type="password" id="secretary-current-password" class="so-input" required autocomplete="current-password"></label>
                    <label class="so-field"><span>New username <em>optional</em></span><input type="text" id="secretary-new-username" class="so-input" autocomplete="username"></label>
                    <label class="so-field"><span>New password <em>optional</em></span><input type="password" id="secretary-new-password" class="so-input" minlength="6" autocomplete="new-password"></label>
                    <button type="submit" id="secretary-credentials-save-btn" class="so-btn so-btn--blue">Update sign-in details</button>
                </form>
            </article>
            <div class="so-stack">
                <article class="so-sheet">
                    ${cardTitle('gem', 'Plan and billing', 'The school plan, payment details and upgrades, in one secure place.')}
                    <p class="so-planline">Your plan <strong>${escapeHtml(tier.charAt(0).toUpperCase() + tier.slice(1))}</strong></p>
                    <button type="button" id="secretary-manage-subscription-btn" class="so-btn so-btn--gold">View plan and billing</button>
                </article>
                <article class="so-sheet">
                    ${cardTitle('person', escapeHtml(profile?.displayName || 'Secretary'), 'Signed in as the school Secretary.')}
                    <details class="so-more">
                        <summary>What can I do here?${glyph('down')}</summary>
                        <p>You can look after school details, classes, students, grading, and family messages. Classroom tools such as stars, lessons and quests belong to each teacher's own app.</p>
                    </details>
                </article>
            </div>
        </div>`;
}

function renderSchoolSettings() {
    const schoolName = state.get('schoolName') || 'Your School';
    const tier = String(getTier() || 'starter');
    const hasFullConsole = canUseFeature('secretaryAccess');
    const wanted = state.get('secretaryView')?.detailsPane;
    const active = DETAIL_PANES.some((item) => item.key === wanted) ? wanted : 'school';
    return `
        ${pageHead({ object: 'home', title: 'School Details', line: `What everyone at ${escapeHtml(schoolName)} shares.` })}
        ${paneTabs('details', DETAIL_PANES, active, 'School details')}
        ${pane('details', 'school', active, renderSchoolPane(schoolName, hasFullConsole))}
        ${pane('details', 'holidays', active, renderHolidaysPane())}
        ${pane('details', 'account', active, renderAccountPane(tier))}
        ${hasFullConsole ? '' : `<div class="so-sheet so-line-card so-elite">${cardTitle('gem', 'Unlock the complete School Office', `Your ${escapeHtml(tier)} plan has the essentials. Elite adds school-wide editing, grading tools and family messages.`)}</div>`}
    `;
}

// ── Grading ────────────────────────────────────────────────────────────────

// A friendly one-line reading of a grading scheme, for the league cards.
function schemeChip(scheme, kind) {
    const label = kind === 'tests' ? 'Tests' : 'Dictations';
    let tone = 'off';
    let value = 'Turned off';
    if (scheme && scheme.mode === 'qualitative') {
        const count = (scheme.scale || []).length;
        tone = 'words';
        value = `${count} word label${count === 1 ? '' : 's'}`;
    } else if (scheme && scheme.mode !== 'none') {
        tone = 'marks';
        value = `Out of ${scheme.maxScore || 100}`;
    }
    return `<span class="so-rule so-rule--${tone}" title="${escapeHtml(`${label}: ${describeAssessmentScheme(scheme)}`)}"><small>${label}</small><strong>${escapeHtml(value)}</strong></span>`;
}

function renderLeagueRules(schoolDefaults) {
    return `
        <section class="so-sheet">
            ${cardTitle('scroll', 'The usual rules, league by league', 'Every class follows its league by itself.')}
            <div class="so-rules">
                ${Object.entries(schoolDefaults).map(([league, config]) => `
                    <div class="so-rules__league">${leagueTag(league)}${schemeChip(config.tests, 'tests')}${schemeChip(config.dictations, 'dictations')}</div>`).join('')}
            </div>
        </section>
        <section class="so-sheet">
            <div class="so-splithead">
                <h3 class="so-h3">Change a league</h3>
                <button type="button" class="so-mini so-mini--text" data-secretary-assessment-details-action="open">Open all</button>
                <button type="button" class="so-mini so-mini--text" data-secretary-assessment-details-action="close">Close all</button>
            </div>
            <div id="secretary-assessment-defaults-editor" class="so-marking">${getAssessmentDefaultsEditorHtml(schoolDefaults)}</div>
        </section>`;
}

function renderClassRules(classes, selectedClass) {
    return `
        <div class="so-cab so-cab--rules${selectedClass ? ' is-picked' : ''}">
            <nav class="so-cab__drawers" aria-label="Classes" data-keep-scroll="grading">
                ${classes.map((classData) => {
                    const isOpen = selectedClass?.id === classData.id;
                    const own = classData.assessmentConfig?.inheritSchoolDefaults === false;
                    return `
                        <button type="button" class="so-drawer${isOpen ? ' is-open' : ''}" data-secretary-grading-class="${escapeHtml(classData.id)}" aria-pressed="${isOpen}">
                            ${classEmblem(classData)}
                            <span class="so-drawer__copy"><strong>${escapeHtml(classData.name)}</strong><small>${own ? 'Its own rules' : escapeHtml(classData.questLevel || 'Level')}</small></span>
                        </button>`;
                }).join('') || emptyNote({ object: 'desk', title: 'No classes yet' })}
            </nav>
            <div class="so-cab__file" data-secretary-file="${escapeHtml(selectedClass?.id || 'none')}">
                ${selectedClass ? `
                    <button type="button" class="so-back so-cab__back" data-secretary-grading-class="">${glyph('back')} All classes</button>
                    <header class="so-file__head">${classEmblem(selectedClass)}<div class="so-file__copy"><h3>${escapeHtml(selectedClass.name)} ${leagueTag(selectedClass.questLevel)}</h3><p>One class can be different from its league.</p></div></header>
                    <div id="secretary-class-assessment-editor" class="so-marking">
                                ${getAssessmentConfigCardHtml(
                                    selectedClass.assessmentConfig || normalizeClassAssessmentConfig(null, selectedClass.questLevel),
                                    `secretary-class-${selectedClass.id}`,
                                    {
                                        allowInherit: true,
                                        questLevel: selectedClass.questLevel,
                                        title: 'Grading for this class',
                                        description: 'Keep the usual school style, or choose a different one just for this class.'
                                    }
                                )}
                    </div>` : emptyNote({ object: 'pencil', title: 'Choose a class', line: 'Only when its grading should be different from the rest of its league.' })}
            </div>
        </div>`;
}

function renderGradingSetup() {
    const view = state.get('secretaryView') || {};
    const classes = (state.get('allSchoolClasses') || []).slice().sort(byName);
    const selectedClass = classes.find((item) => item.id === view.selectedGradingClassId);
    const active = view.gradingPane === 'class' ? 'class' : 'leagues';
    return `
        ${pageHead({
            object: 'pencil',
            title: 'Grading',
            line: 'How tests and dictations are marked. You can also turn them off.',
            actions: '<button type="button" id="secretary-save-assessment-btn" class="so-btn so-btn--blue">Save grading setup</button>'
        })}
        <div class="so-bar">
            ${paneTabs('grading', [
                { key: 'leagues', label: 'Every league', object: 'scroll' },
                { key: 'class', label: 'One class can be different', object: 'desk' }
            ], active, 'Grading')}
            <span class="so-total">Remember to save your changes.</span>
        </div>
        ${pane('grading', 'leagues', active, renderLeagueRules(getSchoolAssessmentDefaults()))}
        ${pane('grading', 'class', active, renderClassRules(classes, selectedClass))}
    `;
}

const ADMIN_KEYS = new Set(ADMIN_AREAS.map((area) => area.key));

export function renderSecretaryAdmin() {
    const requested = state.get('secretaryView')?.adminSubTab;
    const requestedSubTab = ADMIN_KEYS.has(requested) ? requested : 'registry';
    const subTab = (requestedSubTab === 'grading' && !canUseFeature('secretaryAccess'))
        || (requestedSubTab === 'families' && !canUseFeature('parentAccess'))
        ? 'settings'
        : requestedSubTab;
    const panel = (key, render) => `<div id="secretary-admin-panel-${key}" data-secretary-admin-panel="${key}" class="so-page${subTab === key ? '' : ' hidden'}" role="tabpanel">${subTab === key ? render() : ''}</div>`;

    return `
        <div class="so-admin" data-secretary-area="${subTab}">
            ${renderAdminNav(subTab)}
            ${panel('registry', renderRegistry)}
            ${canUseFeature('parentAccess') ? panel('families', renderFamilyLogins) : ''}
            ${panel('year', renderSchoolYearSection)}
            ${panel('settings', renderSchoolSettings)}
            ${canUseFeature('secretaryAccess') ? panel('grading', renderGradingSetup) : ''}
        </div>
    `;
}
