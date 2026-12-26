import '../styles/office_wizards.css';
import '../styles/secretary_office.css';
import '../styles/secretary_office_pages.css';
import '../styles/secretary_office_phone.css';
import * as state from '../state.js';
import * as modals from '../ui/modals/index.js';
import { db, doc, setDoc, writeBatch } from '../firebase.js';
import { showToast } from '../ui/effects.js';
import { postCommunicationMessage, backfillRoleAccessData, updateSecretaryCredentials } from '../utils/adminRuntime.js';
import { canUseFeature } from '../utils/subscription.js';
import {
    initializeSchoolLocationOptionsUi,
    handleSearchSchoolLocationFromOptions,
    handleSchoolLocationResultChange,
    handleSaveSchoolLocationFromOptions
} from '../db/actions/school.js';
import { handleAddHolidayRange, handleDeleteHolidayRange, handleSetSchoolCalendarRule, handleAddOpenSchoolDay } from '../db/actions/log.js';
import { handleSchoolCalendarPanelClick, handleSchoolCalendarPanelChange, updateOwnBreakPreview } from './secretary/schoolCalendarPanel.js';
import { renderHolidayList } from '../ui/core/misc.js';
import { auth, EmailAuthProvider, reauthenticateWithCredential } from '../firebaseAuth.js';
import { isOnlineBillingAvailable, requestBillingPortal } from '../utils/billingCheckout.js';
import {
    readAssessmentCardValue,
    readAssessmentDefaultsFromContainer,
    wireAssessmentEditor
} from '../ui/assessmentEditor.js';
import {
    ASSESSMENT_NONE_MIGRATION_KEY,
    applyNoneToMatchingClassAssessment,
    isEarlyQuestLeague,
    normalizeAssessmentDefaultsByLeague,
    normalizeClassAssessmentConfig
} from './assessmentConfig.js';
import {
    wireSchoolYearConsoleHandlers,
    handleSchoolYearConsoleClick
} from './schoolYearConsole.js';
import { activateSecretaryTab as activateRoleSecretaryTab } from '../ui/roles/navigation.js';
import { setBusyState } from './roles/shared.js';
import { renderSecretaryHome } from './secretary/home.js';
import { renderSecretarySchool } from './secretary/school.js';
import { renderSecretaryGrades, GRADES_PAGE_SIZE } from './secretary/grades.js';
import { renderSecretaryMessages } from './secretary/messages.js';
import { renderSecretaryAdmin } from './secretary/admin.js';
import { getActiveThread } from './secretary/helpers.js';
import {
    confirmDeleteFormer,
    loadFormerStudents,
    openLeaveDialog,
    openReturnDialog,
    setFormerStudentsListener
} from './secretary/formerStudents.js';
import { handleFamilyLoginsClick, setFamilyLoginsListener } from './secretary/familyLogins.js';
import { wireOfficeFinder } from './secretary/finder.js';
import { openStudentCard } from './secretary/studentCard.js';
import { PUBLIC_DATA_PATH } from '../utils/tenant.mjs';
import { createMessageDrafts } from './parent/messageDrafts.mjs';

const officeDrafts = createMessageDrafts();
const officeFields = new WeakMap();
function activeOfficeDraft() {
    const thread = getActiveThread();
    const user = state.get('currentUserId');
    return officeDrafts.select(user && JSON.stringify([user, state.getSessionRevision()]), 'office', 'thread',
        thread?.id && JSON.stringify([thread.studentId, thread.id]));
}
function wireOfficeDraft(section) {
    const field = section.querySelector('#secretary-message-text');
    if (!field) return;
    const entry = activeOfficeDraft();
    officeFields.set(field, entry);
    field.value = entry?.text || '';
    setBusyState(field.form.querySelector('button[type="submit"]'), !!entry?.pending, 'Sending...');
}


let listenersWired = false;
let secretaryCallbacks = {
    onLogout: null,
    onSelectThread: null
};

// The school calendar panel saves through these; the settings listener re-renders it.
const SCHOOL_CALENDAR_ACTIONS = {
    setRule: async (key, mode) => { await handleSetSchoolCalendarRule(key, mode); renderHolidayList(); },
    openDay: async (iso) => { if (await handleAddOpenSchoolDay(iso)) renderHolidayList(); },
};

const TAB_RENDERERS = {
    home: renderSecretaryHome,
    school: renderSecretarySchool,
    grades: renderSecretaryGrades,
    messages: renderSecretaryMessages,
    admin: renderSecretaryAdmin
};

const LEGACY_TAB_MAP = {
    overview: 'home',
    classes: 'school',
    students: 'school',
    academics: 'grades',
    communications: 'messages',
    'school-year': 'admin',
    settings: 'admin'
};

function resolveTabKey(tabKey) {
    return LEGACY_TAB_MAP[tabKey] || tabKey || 'home';
}

function getActiveTabKey() {
    const panel = document.querySelector('[data-secretary-section]:not(.hidden)');
    return panel?.dataset.secretarySection || state.get('secretaryView')?.activeTab || 'home';
}

function wireAssessmentEditorsForTab(tabKey) {
    if (tabKey !== 'admin' || state.get('secretaryView')?.adminSubTab !== 'grading') return;
    const defaultsEditor = document.getElementById('secretary-assessment-defaults-editor');
    const classEditor = document.getElementById('secretary-class-assessment-editor');
    if (defaultsEditor) wireAssessmentEditor(defaultsEditor);
    if (classEditor) wireAssessmentEditor(classEditor);
}

function hasFullSecretaryConsole() {
    return canUseFeature('secretaryAccess');
}

function applySecretaryTierUi() {
    const hasFullAccess = hasFullSecretaryConsole();
    document.querySelector('[data-secretary-book="grading"]')?.classList.toggle('hidden', !hasFullAccess);
    document.querySelector('[data-secretary-book="families"]')?.classList.toggle('hidden', !canUseFeature('parentAccess'));
    document.querySelectorAll('[data-secretary-tab="grades"], [data-secretary-tab="messages"]')
        .forEach((button) => button.classList.toggle('hidden', !hasFullAccess));
    document.querySelectorAll('[data-secretary-edit-student]')
        .forEach((button) => button.classList.toggle('hidden', !hasFullAccess));
}

export function activateSecretaryTab(tabKey, options) {
    let resolved = resolveTabKey(tabKey);
    if (!hasFullSecretaryConsole() && (resolved === 'grades' || resolved === 'messages')) {
        resolved = 'admin';
        state.setSecretaryView({ adminSubTab: 'settings' });
        showToast('School-wide editing and family messaging require the Elite Secretary Console.', 'info');
    }
    void import('../db/listeners.js').then(({ activateDataFeature, deactivateDataFeature }) => {
        if (resolved === 'school' || resolved === 'grades') {
            activateDataFeature('assessments');
            activateDataFeature('attendance');
        } else {
            deactivateDataFeature('assessments');
            deactivateDataFeature('attendance');
        }
    });
    if (resolved === 'school' && tabKey === 'students') {
        state.setSecretaryView({ schoolSubTab: 'students' });
    } else if (resolved === 'school' && tabKey === 'classes') {
        state.setSecretaryView({ schoolSubTab: 'classes' });
    } else if (resolved === 'admin' && (tabKey === 'settings' || tabKey === 'school-year')) {
        state.setSecretaryView({ adminSubTab: tabKey === 'settings' ? 'settings' : 'year' });
    }
    state.setSecretaryView({ activeTab: resolved });
    pageSettledAt = performance.now() + PAGE_TURN_MS;
    activateRoleSecretaryTab(resolved, options);
    renderSecretaryTab(resolved);
    markShelf(resolved);
}

export function renderSecretaryTab(tabKey) {
    let resolved = resolveTabKey(tabKey);
    if (!hasFullSecretaryConsole() && (resolved === 'grades' || resolved === 'messages')) resolved = 'admin';
    const renderer = TAB_RENDERERS[resolved];
    const section = document.querySelector(`[data-secretary-section="${resolved}"]`);
    if (!renderer || !section) return;
    // A full re-render keeps focus and the caret where they were.
    const active = document.activeElement;
    const focusId = active?.id && section.contains(active) ? active.id : '';
    const caret = focusId && typeof active.selectionStart === 'number' ? [active.selectionStart, active.selectionEnd] : null;
    const oldReply = section.querySelector('#secretary-message-text');
    if (oldReply) officeDrafts.write(officeFields.get(oldReply), oldReply.value);
    const before = readPlace(section);
    try {
        section.innerHTML = renderer();
    } catch (error) {
        console.error('Could not render School Office tab:', error);
        showToast('Could not open that view.', 'error');
        return;
    }
    restorePlace(section, before);
    if (resolved === 'messages') wireOfficeDraft(section);
    if (resolved === getActiveTabKey()) markShelf(resolved);
    wireAssessmentEditorsForTab(resolved);
    revealActiveChips(section);
    if (resolved === 'admin' && document.getElementById('secretary-school-name-form')) {
        initializeSchoolLocationOptionsUi();
        renderHolidayList();
    }
    applySecretaryTierUi();
    if (focusId) {
        const target = document.getElementById(focusId);
        if (oldReply === active && officeFields.get(oldReply) !== officeFields.get(target)) return;
        target?.focus({ preventScroll: true });
        if (caret && typeof target?.setSelectionRange === 'function') target.setSelectionRange(caret[0], caret[1]);
    }
}

// Lists keep their scroll over a re-render; a newly opened drawer or area starts at the top and turns in like a page.
const pageKey = (section) => [section.querySelector('[data-secretary-file]')?.dataset.secretaryFile, section.querySelector('[data-secretary-area]')?.dataset.secretaryArea];

function readPlace(section) {
    return {
        keys: pageKey(section),
        lists: new Map([...section.querySelectorAll('[data-keep-scroll]')].map((el) => [el.dataset.keepScroll, el.scrollTop])),
        // A new letter arriving must not wipe a half-written answer.
        drafts: new Map([...section.querySelectorAll('[data-draft]')].map((el) => [el.dataset.draft, el.value]))
    };
}

function restorePlace(section, { keys, lists, drafts }) {
    section.querySelectorAll('[data-draft]').forEach((el) => { el.value = drafts.get(el.dataset.draft) || ''; });
    section.querySelectorAll('[data-scroll-end]').forEach((el) => { el.scrollTop = el.scrollHeight; });
    section.querySelectorAll('[data-keep-scroll]').forEach((el) => { el.scrollTop = lists.get(el.dataset.keepScroll) || 0; });
    const [file, area] = pageKey(section);
    if (area && keys[1] && area !== keys[1]) {
        section.closest('.role-main')?.scrollTo({ top: 0 });
        section.querySelector('[data-secretary-area]')?.classList.add('is-turning');
    } else if (file && keys[0] && file !== keys[0]) section.querySelector('[data-secretary-file]')?.classList.add('is-turning');
}

function showPane(group, key) {
    document.querySelectorAll(`[data-pane^="${group}:"]`).forEach((panel) => { panel.hidden = panel.dataset.pane !== `${group}:${key}`; });
    document.querySelectorAll(`.so-tab[data-secretary-pane^="${group}:"]`).forEach((tab) => {
        const on = tab.dataset.secretaryPane === `${group}:${key}`;
        tab.classList.toggle('is-active', on);
        tab.setAttribute('aria-selected', String(on));
    });
}

/** The shelf shows one open book: a page, or the Admin area that is open. */
function markShelf(tabKey) {
    const open = tabKey === 'admin' ? document.querySelector('[data-secretary-section="admin"] [data-secretary-area]')?.dataset.secretaryArea : tabKey;
    document.querySelectorAll('[data-secretary-book]').forEach((book) => {
        const on = book.dataset.secretaryBook === open;
        book.classList.toggle('is-open', on);
        book.setAttribute('aria-current', on ? 'page' : 'false');
    });
}

// On a phone the class views and Admin sections are a sideways chip strip: bring the open
// one into sight after a render, and drop the edge fade once the strip is scrolled to its end.
const CHIP_STRIPS = '.so-views, .so-areas';
function markStripEnd(strip) {
    strip.classList.toggle('is-scrolled', strip.scrollLeft > 4);
    strip.classList.toggle('is-scrolled-end', strip.scrollLeft + strip.clientWidth >= strip.scrollWidth - 4);
}
function revealActiveChips(section) {
    section.querySelectorAll(CHIP_STRIPS).forEach((strip) => {
        const active = strip.querySelector('.is-active');
        if (active && strip.scrollWidth > strip.clientWidth) {
            const offset = active.getBoundingClientRect().left - strip.getBoundingClientRect().left;
            strip.scrollLeft = Math.max(0, strip.scrollLeft + offset - (strip.clientWidth - active.offsetWidth) / 2);
        }
        markStripEnd(strip);
    });
}
if (typeof document !== 'undefined') {
    document.addEventListener('scroll', (event) => {
        const strip = event.target;
        if (strip instanceof Element && strip.matches(CHIP_STRIPS) && strip.closest('#secretary-screen')) markStripEnd(strip);
    }, { capture: true, passive: true });
}

// Typing in a search box must not rebuild the whole tab: that replays the panel's
// entrance animation and makes the entire office flash on every keystroke. Render
// the tab off-screen and swap only the regions a search changes
// ([data-secretary-live]); the search box, header and nav stay untouched.
let pendingLiveRefresh = null;
function refreshSecretarySearch(tabKey) {
    if (pendingLiveRefresh) cancelAnimationFrame(pendingLiveRefresh);
    pendingLiveRefresh = requestAnimationFrame(() => {
        pendingLiveRefresh = null;
        let resolved = resolveTabKey(tabKey);
        if (!hasFullSecretaryConsole() && (resolved === 'grades' || resolved === 'messages')) resolved = 'admin';
        const renderer = TAB_RENDERERS[resolved];
        const section = document.querySelector(`[data-secretary-section="${resolved}"]`);
        const liveRegions = section ? [...section.querySelectorAll('[data-secretary-live]')] : [];
        if (!renderer || !liveRegions.length) {
            renderSecretaryTab(resolved);
            return;
        }
        const next = document.createElement('template');
        try {
            next.innerHTML = renderer();
        } catch (error) {
            console.error('Could not refresh School Office search:', error);
            return;
        }
        const fresh = [...next.content.querySelectorAll('[data-secretary-live]')];
        if (fresh.length !== liveRegions.length
            || fresh.some((region, index) => region.dataset.secretaryLive !== liveRegions[index].dataset.secretaryLive)) {
            renderSecretaryTab(resolved);
            return;
        }
        liveRegions.forEach((region, index) => {
            if (region.innerHTML !== fresh[index].innerHTML) region.innerHTML = fresh[index].innerHTML;
        });
        applySecretaryTierUi();
    });
}

// Desks load on first use. If loading or opening one fails (a stale tab after a deploy, a
// dropped connection), say so instead of leaving the button doing nothing.
function openOfficeDesk(load, open) {
    Promise.resolve()
        .then(load)
        .then(open)
        .catch((error) => {
            console.error('Secretary Office: a desk could not open:', error);
            showToast('That window could not open. Check the connection, reload the page and try again.', 'error');
        });
}

function openRegistry(lane = 'students') {
    state.setSecretaryView({ activeTab: 'admin', adminSubTab: 'registry', registryLane: lane, registrySearch: '' });
    if (lane === 'former') void loadFormerStudents();
    if (getActiveTabKey() === 'admin') renderSecretaryTab('admin');
    else activateSecretaryTab('admin');
}

// New data never lands in the middle of a page turn, and several answers at once make one redraw.
const PAGE_TURN_MS = 500; // so-page-out and so-page-in together, with the stagger
let pageSettledAt = 0;
let liveRender = 0;

export function renderSecretaryConsole(tabKey) {
    const titleEl = document.querySelector('[data-secretary-title]');
    if (titleEl) {
        titleEl.textContent = 'Secretary Office';
        titleEl.dataset.text = 'Secretary Office';
    }

    if (tabKey) {
        const resolved = resolveTabKey(tabKey);
        // A page out of sight is drawn when it is opened (activateSecretaryTab), not each time data lands.
        // The state knows the new page from the first moment of the turn, before its section shows.
        const openTab = () => state.get('secretaryView')?.activeTab || getActiveTabKey();
        if (resolved !== openTab()) return;
        clearTimeout(liveRender);
        liveRender = setTimeout(() => {
            if (resolved === openTab()) renderSecretaryTab(resolved);
        }, Math.max(30, pageSettledAt - performance.now()));
        return;
    }

    const activeTab = getActiveTabKey();
    renderSecretaryTab(activeTab);
}

async function openSecretaryBillingPortal(button) {
    if (!isOnlineBillingAvailable()) {
        modals.showModal('Subscription', 'This school’s plan is managed directly, not through online payment.', null, 'OK', 'Close');
        return;
    }
    try {
        setBusyState(button, true, 'Opening Stripe...');
        const data = await requestBillingPortal({ returnUrl: window.location.href });
        window.location.href = data.url;
    } catch (error) {
        console.error('Could not open Secretary billing portal:', error);
        modals.showModal('Subscription', error?.message || 'Could not open subscription management.', null, 'OK', 'Close');
    } finally {
        setBusyState(button, false);
    }
}

async function saveSecretarySchoolName(button) {
    const input = document.getElementById('secretary-school-name-input');
    const newName = input?.value?.trim() || '';
    if (!newName) {
        showToast('School name cannot be empty.', 'error');
        return;
    }

    try {
        setBusyState(button, true, 'Saving...');
        await setDoc(doc(db, `${PUBLIC_DATA_PATH}/school_settings`, 'holidays'), { schoolName: newName }, { merge: true });
        state.setSchoolName(newName);
        document.querySelectorAll('[data-school-name]').forEach((el) => {
            el.textContent = newName;
        });
        showToast('School name updated.', 'success');
    } catch (error) {
        console.error('Could not save school name:', error);
        showToast('Could not save the school name.', 'error');
    } finally {
        setBusyState(button, false);
    }
}

async function saveSecretaryAssessmentSettings(button) {
    const defaultsContainer = document.getElementById('secretary-assessment-defaults-editor');
    const classCard = document.querySelector('#secretary-class-assessment-editor [data-assessment-card]');
    if (!defaultsContainer) return;

    try {
        setBusyState(button, true, 'Saving...');
        const schoolDefaults = normalizeAssessmentDefaultsByLeague(readAssessmentDefaultsFromContainer(defaultsContainer));
        const batch = writeBatch(db);
        batch.set(doc(db, `${PUBLIC_DATA_PATH}/school_settings`, 'holidays'), {
            assessmentDefaultsByLeague: schoolDefaults,
            [ASSESSMENT_NONE_MIGRATION_KEY]: true
        }, { merge: true });

        const updatedSchoolClasses = (state.get('allSchoolClasses') || []).map((classData) => ({ ...classData }));

        updatedSchoolClasses.forEach((classData) => {
            if (!isEarlyQuestLeague(classData.questLevel)) return;
            if (classData.assessmentConfig?.inheritSchoolDefaults !== false) return;
            const nextConfig = applyNoneToMatchingClassAssessment(
                classData.assessmentConfig,
                schoolDefaults[classData.questLevel],
                classData.questLevel
            );
            const testsChanged = nextConfig.tests?.mode !== classData.assessmentConfig?.tests?.mode;
            const dictationsChanged = nextConfig.dictations?.mode !== classData.assessmentConfig?.dictations?.mode;
            if (!testsChanged && !dictationsChanged) return;
            classData.assessmentConfig = nextConfig;
            batch.set(doc(db, `${PUBLIC_DATA_PATH}/classes`, classData.id), { assessmentConfig: nextConfig }, { merge: true });
        });

        if (classCard) {
            const classId = (classCard.dataset.cardKey || '').replace('secretary-class-', '');
            const classData = updatedSchoolClasses.find((item) => item.id === classId);
            if (classData) {
                const assessmentConfig = normalizeClassAssessmentConfig(
                    readAssessmentCardValue(classCard, { allowInherit: true }),
                    classData.questLevel
                );
                classData.assessmentConfig = assessmentConfig;
                batch.set(doc(db, `${PUBLIC_DATA_PATH}/classes`, classId), { assessmentConfig }, { merge: true });
            }
        }

        await batch.commit();
        state.setSchoolAssessmentDefaults(schoolDefaults);
        state.setSchoolAssessmentNoneMigrated(true);
        state.setAllSchoolClasses(updatedSchoolClasses);
        state.setAllTeachersClasses(updatedSchoolClasses);
        showToast('Grading settings updated.', 'success');
        renderSecretaryTab('admin');
    } catch (error) {
        console.error('Could not save assessment settings:', error);
        showToast('Could not save grading settings.', 'error');
    } finally {
        setBusyState(button, false);
    }
}

export function wireSecretaryConsoleListeners({ onLogout, onSelectThread }) {
    secretaryCallbacks = { onLogout, onSelectThread };
    wireSchoolYearConsoleHandlers({ onRerender: () => renderSecretaryTab('admin') });
    setFormerStudentsListener(() => {
        const tab = getActiveTabKey();
        if (tab === 'admin' || tab === 'school' || tab === 'home') renderSecretaryTab(tab);
        import('./placementWizard.js').then(({ refreshPlacementWizardIfOpen }) => refreshPlacementWizardIfOpen()).catch(() => { /* refresh only; the desk reloads on next open */ });
    });
    setFamilyLoginsListener(() => {
        const view = state.get('secretaryView') || {};
        if (getActiveTabKey() === 'admin' && view.adminSubTab === 'families') renderSecretaryTab('admin');
    });
    if (listenersWired) return;
    listenersWired = true;

    document.getElementById('secretary-logout-btn')?.addEventListener('click', () => secretaryCallbacks.onLogout?.());

    wireOfficeFinder();

    const onOfficeClick = async (event) => {
        if (handleSchoolYearConsoleClick(event)) return;
        if (handleFamilyLoginsClick(event)) return;
        if (await handleSchoolCalendarPanelClick(event, SCHOOL_CALENDAR_ACTIONS)) return;

        const navBtn = event.target.closest('.nav-button[data-secretary-tab]');
        if (navBtn) {
            state.setSecretaryView({ messageView: 'inbox' });
            activateSecretaryTab(navBtn.dataset.secretaryTab || 'home');
            return;
        }

        // Views of one page that are all drawn: only what shows changes, so half-typed fields stay.
        const paneBtn = event.target.closest('[data-secretary-pane]');
        if (paneBtn) {
            const [group, key] = paneBtn.dataset.secretaryPane.split(':');
            state.setSecretaryView({ [`${group}Pane`]: key });
            if (!paneBtn.dataset.secretaryTabLink) {
                showPane(group, key);
                return;
            }
        }

        const drawerBtn = event.target.closest('[data-secretary-drawer]');
        if (drawerBtn) {
            state.setSecretaryView({ [`${drawerBtn.dataset.secretaryCabinet}Drawer`]: drawerBtn.dataset.secretaryDrawer });
            renderSecretaryTab(getActiveTabKey());
            return;
        }

        // The child's own card; its choices carry the same hooks as the buttons on the pages.
        const cardBtn = event.target.closest('[data-secretary-card]');
        if (cardBtn) {
            openStudentCard(cardBtn.dataset.secretaryCard, (choice) => onOfficeClick({ target: choice }));
            return;
        }

        const moveBtn = event.target.closest('[data-secretary-move-student]');
        if (moveBtn) {
            openOfficeDesk(() => import('./secretary/studentDesk.js'), ({ openStudentMove }) => openStudentMove(moveBtn.dataset.secretaryMoveStudent));
            return;
        }

        // A class found by the search: its drawer in Students & Classes.
        const classDrawerBtn = event.target.closest('[data-secretary-view-drawer]');
        if (classDrawerBtn) {
            state.setSecretaryView({ registryDrawer: classDrawerBtn.dataset.secretaryViewDrawer });
            openRegistry('students');
            return;
        }

        const tabLinkBtn = event.target.closest('[data-secretary-tab-link]');
        if (tabLinkBtn) {
            const tab = tabLinkBtn.dataset.secretaryTabLink;
            if (tabLinkBtn.dataset.secretaryAdminSubtab) {
                state.setSecretaryView({ adminSubTab: tabLinkBtn.dataset.secretaryAdminSubtab, activeTab: 'admin' });
            }
            if (tabLinkBtn.dataset.secretarySchoolSubtab) {
                state.setSecretaryView({ schoolSubTab: tabLinkBtn.dataset.secretarySchoolSubtab, activeTab: 'school' });
            }
            activateSecretaryTab(tab);
            return;
        }

        const schoolSubTabBtn = event.target.closest('[data-secretary-school-subtab]');
        if (schoolSubTabBtn) {
            state.setSecretaryView({
                schoolSubTab: schoolSubTabBtn.dataset.secretarySchoolSubtab,
                selectedClassId: ''
            });
            renderSecretaryTab('school');
            return;
        }

        const openClassBtn = event.target.closest('[data-secretary-open-class]');
        if (openClassBtn) {
            state.setSecretaryView({
                schoolSubTab: 'classes',
                selectedClassId: openClassBtn.dataset.secretaryOpenClass,
                classPulseSubTab: 'overview'
            });
            renderSecretaryTab('school');
            return;
        }

        const classBackBtn = event.target.closest('[data-secretary-class-back]');
        if (classBackBtn) {
            state.setSecretaryView({ selectedClassId: '' });
            renderSecretaryTab('school');
            return;
        }

        const pulseBtn = event.target.closest('[data-secretary-class-pulse]');
        if (pulseBtn) {
            state.setSecretaryView({ classPulseSubTab: pulseBtn.dataset.secretaryClassPulse });
            renderSecretaryTab('school');
            return;
        }

        const gradesBoardBtn = event.target.closest('[data-secretary-grades-board]');
        if (gradesBoardBtn) {
            state.setSecretaryView({ gradesBoardSubTab: gradesBoardBtn.dataset.secretaryGradesBoard, gradesPage: 0 });
            renderSecretaryTab(getActiveTabKey());
            return;
        }

        const openDeskBtn = event.target.closest('[data-secretary-open-class-desk]');
        if (openDeskBtn) {
            if (!hasFullSecretaryConsole()) {
                showToast('Creating and editing classes needs the Elite School Office.', 'info');
                return;
            }
            const classId = openDeskBtn.dataset.secretaryOpenClassDesk;
            if (getActiveTabKey() !== 'admin') openRegistry('classes');
            openOfficeDesk(() => import('./classWizard.js'), ({ openClassWizard }) => openClassWizard({
                classId,
                onRerender: () => renderSecretaryTab('admin')
            }));
            return;
        }

        const registryLinkBtn = event.target.closest('[data-secretary-registry-link]');
        if (registryLinkBtn) {
            openRegistry(registryLinkBtn.dataset.secretaryRegistryLink);
            return;
        }

        const laneBtn = event.target.closest('[data-secretary-registry-lane]');
        if (laneBtn) {
            const lane = laneBtn.dataset.secretaryRegistryLane;
            state.setSecretaryView({ registryLane: lane, registrySearch: '' });
            if (lane === 'former') void loadFormerStudents();
            renderSecretaryTab('admin');
            return;
        }

        if (event.target.closest('[data-secretary-registry-seat]')) {
            openOfficeDesk(() => import('./placementWizard.js'), ({ openPlacementWizard }) => (
                openPlacementWizard({ onRerender: () => renderSecretaryTab(getActiveTabKey()) })
            ));
            return;
        }

        if (event.target.closest('[data-secretary-new-class]')) {
            if (!hasFullSecretaryConsole()) {
                showToast('Creating and editing classes needs the Elite School Office.', 'info');
                return;
            }
            openOfficeDesk(() => import('./classWizard.js'), ({ openClassWizard }) => (
                openClassWizard({ create: true, onRerender: () => renderSecretaryTab('admin') })
            ));
            return;
        }

        const enrolBtn = event.target.closest('[data-secretary-enrol-in]');
        if (enrolBtn) {
            openOfficeDesk(() => import('./studentWizard.js'), ({ openStudentWizard }) => openStudentWizard({
                classId: enrolBtn.dataset.secretaryEnrolIn || '',
                onRerender: () => renderSecretaryTab(getActiveTabKey())
            }));
            return;
        }

        const viewClassBtn = event.target.closest('[data-secretary-view-class]');
        if (viewClassBtn) {
            state.setSecretaryView({
                schoolSubTab: 'classes',
                selectedClassId: viewClassBtn.dataset.secretaryViewClass,
                classPulseSubTab: 'overview'
            });
            activateSecretaryTab('school');
            return;
        }

        const leaveBtn = event.target.closest('[data-secretary-leave-student]');
        if (leaveBtn) {
            openLeaveDialog(leaveBtn.dataset.secretaryLeaveStudent);
            return;
        }

        const returnBtn = event.target.closest('[data-secretary-return-student]');
        if (returnBtn) {
            openReturnDialog(returnBtn.dataset.secretaryReturnStudent);
            return;
        }

        const deleteFormerBtn = event.target.closest('[data-secretary-delete-former]');
        if (deleteFormerBtn) {
            confirmDeleteFormer(deleteFormerBtn.dataset.secretaryDeleteFormer);
            return;
        }

        const formerFilterBtn = event.target.closest('[data-secretary-former-filter]');
        if (formerFilterBtn) {
            state.setSecretaryView({ formerFilter: formerFilterBtn.dataset.secretaryFormerFilter });
            renderSecretaryTab('admin');
            return;
        }

        if (event.target.closest('[data-secretary-former-reload]')) {
            void loadFormerStudents({ force: true });
            renderSecretaryTab('admin');
            return;
        }

        const adminSubTabBtn = event.target.closest('[data-secretary-admin-subtab]');
        if (adminSubTabBtn) {
            if (adminSubTabBtn.dataset.secretaryAdminSubtab === 'grading' && !hasFullSecretaryConsole()) {
                showToast('Grading administration requires the Elite Secretary Console.', 'info');
                return;
            }
            state.setSecretaryView({ adminSubTab: adminSubTabBtn.dataset.secretaryAdminSubtab });
            if (adminSubTabBtn.dataset.secretaryAdminSubtab === 'year') void loadFormerStudents();
            renderSecretaryTab('admin');
            return;
        }

        const assessmentDetailsBtn = event.target.closest('[data-secretary-assessment-details-action]');
        if (assessmentDetailsBtn) {
            const shouldOpen = assessmentDetailsBtn.dataset.secretaryAssessmentDetailsAction === 'open';
            document.querySelectorAll('#secretary-assessment-defaults-editor details[data-assessment-card]')
                .forEach((details) => { details.open = shouldOpen; });
            return;
        }

        const gradingClassBtn = event.target.closest('[data-secretary-grading-class]');
        if (gradingClassBtn) {
            state.setSecretaryView({ selectedGradingClassId: gradingClassBtn.dataset.secretaryGradingClass, adminSubTab: 'grading' });
            renderSecretaryTab('admin');
            return;
        }

        const gradesPageBtn = event.target.closest('[data-secretary-grades-page]');
        if (gradesPageBtn && !gradesPageBtn.disabled) {
            state.setSecretaryView({ gradesPage: Number(gradesPageBtn.dataset.secretaryGradesPage) });
            renderSecretaryTab(getActiveTabKey());
            return;
        }

        const messageViewBtn = event.target.closest('[data-secretary-message-view]');
        if (messageViewBtn) {
            state.setSecretaryView({ messageView: messageViewBtn.dataset.secretaryMessageView });
            renderSecretaryTab('messages');
            return;
        }

        const editStudentBtn = event.target.closest('[data-secretary-edit-student]');
        if (editStudentBtn) {
            if (!hasFullSecretaryConsole()) {
                showToast('School-wide student editing requires the Elite Secretary Console.', 'info');
                return;
            }
            modals.openEditStudentModal(editStudentBtn.dataset.secretaryEditStudent);
            return;
        }

        // The office keeps its own notes on a student's file, and reads the teachers' notes there too.
        const notesBtn = event.target.closest('[data-secretary-notes]');
        if (notesBtn) {
            openOfficeDesk(() => import('./secretary/studentDesk.js'), ({ openStudentNotes }) => openStudentNotes(notesBtn.dataset.secretaryNotes));
            return;
        }

        const threadBtn = event.target.closest('[data-secretary-thread]');
        if (threadBtn) {
            const threadId = threadBtn.dataset.secretaryThread;
            secretaryCallbacks.onSelectThread?.(threadId);
            state.setSecretaryView({ messageView: 'thread', activeTab: 'messages' });
            if (threadBtn.dataset.secretaryOpenMessages) {
                activateSecretaryTab('messages', { animate: false });
            } else {
                renderSecretaryTab('messages');
            }
            return;
        }

        const saveAssessmentBtn = event.target.closest('#secretary-save-assessment-btn');
        if (saveAssessmentBtn) {
            if (!hasFullSecretaryConsole()) return;
            await saveSecretaryAssessmentSettings(saveAssessmentBtn);
            return;
        }

        const backfillBtn = event.target.closest('#secretary-run-backfill-btn');
        if (backfillBtn) {
            if (!hasFullSecretaryConsole()) return;
            try {
                setBusyState(backfillBtn, true, 'Refreshing...');
                const result = await backfillRoleAccessData({});
                showToast(`Parent summaries refreshed for ${result?.parentSnapshotsUpdated || 0} students.`, 'success');
            } catch (error) {
                console.error('Could not refresh parent summaries:', error);
                showToast(error?.message || 'Could not refresh parent summaries.', 'error');
            } finally {
                setBusyState(backfillBtn, false);
            }
            return;
        }

        const searchLocationBtn = event.target.closest('#search-school-location-btn');
        if (searchLocationBtn) {
            await handleSearchSchoolLocationFromOptions();
            return;
        }

        const saveLocationBtn = event.target.closest('#save-school-location-btn');
        if (saveLocationBtn) {
            await handleSaveSchoolLocationFromOptions();
            return;
        }

        const addHolidayBtn = event.target.closest('#add-holiday-btn');
        if (addHolidayBtn) {
            await handleAddHolidayRange();
            renderHolidayList();
            return;
        }

        const deleteHolidayBtn = event.target.closest('.delete-holiday-btn');
        if (deleteHolidayBtn) {
            await handleDeleteHolidayRange(deleteHolidayBtn.dataset.id);
            renderHolidayList();
            return;
        }

        const billingBtn = event.target.closest('#secretary-manage-subscription-btn');
        if (billingBtn) {
            await openSecretaryBillingPortal(billingBtn);
        }
    };
    document.getElementById('secretary-screen')?.addEventListener('click', onOfficeClick);

    document.getElementById('secretary-screen')?.addEventListener('submit', async (event) => {
        if (event.target.id === 'secretary-message-form') {
            event.preventDefault();
            const activeThread = getActiveThread();
            const field = event.target.querySelector('#secretary-message-text');
            const body = field?.value?.trim();
            const messageType = document.getElementById('secretary-message-type')?.value || 'school-message';
            const sendBtn = document.getElementById('secretary-message-send-btn');
            if (!activeThread || !body) {
                showToast('Write a message first.', 'info');
                return;
            }
            const entry = officeFields.get(field);
            if (!entry || entry !== activeOfficeDraft()) return;
            officeDrafts.write(entry, field.value);
            const session = state.getSessionRevision();
            const ticket = officeDrafts.begin(entry);
            if (!ticket) return;
            let sent = false;
            try {
                setBusyState(sendBtn, true, 'Sending...');
                await postCommunicationMessage({
                    threadId: activeThread.id,
                    studentId: activeThread.studentId,
                    body,
                    messageType
                });
                sent = true;
                if (state.getSessionRevision() === session) showToast('Message sent.', 'success');
            } catch (error) {
                console.error('Could not send secretary message:', error);
                if (state.getSessionRevision() === session) showToast(error?.message || 'Could not send the message right now.', 'error');
            } finally {
                const live = document.getElementById('secretary-message-text');
                const same = live && officeFields.get(live) === entry;
                if (same) officeDrafts.write(entry, live.value);
                if (officeDrafts.finish(ticket, sent) && same) live.value = '';
                if (same) setBusyState(live.form.querySelector('button[type="submit"]'), false);
            }
            return;
        }

        if (event.target.id === 'secretary-school-name-form') {
            event.preventDefault();
            await saveSecretarySchoolName(document.getElementById('secretary-school-name-save-btn'));
            return;
        }

        if (event.target.id === 'secretary-credentials-form') {
            event.preventDefault();
            const currentPassword = document.getElementById('secretary-current-password')?.value || '';
            const username = document.getElementById('secretary-new-username')?.value?.trim() || '';
            const password = document.getElementById('secretary-new-password')?.value || '';
            const button = document.getElementById('secretary-credentials-save-btn');
            if (!currentPassword || (!username && !password)) {
                showToast('Confirm the current password and enter a new username or password.', 'error');
                return;
            }
            try {
                setBusyState(button, true, 'Updating...');
                const user = auth.currentUser;
                if (!user?.email) throw new Error('Sign in again before changing credentials.');
                const credential = EmailAuthProvider.credential(user.email, currentPassword);
                await reauthenticateWithCredential(user, credential);
                await user.getIdToken(true);
                const payload = {};
                if (username) payload.username = username;
                if (password) payload.password = password;
                const result = await updateSecretaryCredentials(payload);
                showToast(`Secretary credentials updated${result?.username ? ` for ${result.username}` : ''}.`, 'success');
                event.target.reset();
            } catch (error) {
                console.error('Could not update Secretary credentials:', error);
                showToast(error?.message || 'Could not update Secretary credentials.', 'error');
            } finally {
                setBusyState(button, false);
            }
        }
    });

    document.getElementById('secretary-screen')?.addEventListener('change', (event) => {
        if (event.target.closest('.office-holiday-form')) {
            // Picking a first day fills the last day too, so a one-day break is one pick.
            const end = document.getElementById('holiday-end');
            if (event.target.id === 'holiday-start' && end && (!end.value || end.value < event.target.value)) end.value = event.target.value;
            updateOwnBreakPreview();
            return;
        }
        handleSchoolCalendarPanelChange(event, SCHOOL_CALENDAR_ACTIONS);
    });

    document.getElementById('secretary-screen')?.addEventListener('input', (event) => {
        if (event.target.id === 'secretary-message-text') {
            officeDrafts.write(officeFields.get(event.target), event.target.value);
            return;
        }
        if (event.target.id === 'holiday-name') {
            updateOwnBreakPreview();
            return;
        }
        if (event.target.id === 'secretary-class-filter') {
            state.setSecretaryView({ classFilter: event.target.value, schoolSubTab: 'classes' });
            refreshSecretarySearch('school');
            return;
        }
        if (event.target.id === 'secretary-student-filter') {
            state.setSecretaryView({ studentFilter: event.target.value, schoolSubTab: 'students' });
            refreshSecretarySearch('school');
            return;
        }
        if (event.target.id === 'secretary-family-search') {
            state.setSecretaryView({ familySearch: event.target.value });
            refreshSecretarySearch('admin');
            return;
        }
        if (event.target.id === 'secretary-registry-search') {
            state.setSecretaryView({ registrySearch: event.target.value });
            refreshSecretarySearch('admin');
            return;
        }
        if (event.target.id === 'secretary-grades-search') {
            state.setSecretaryView({ gradesSearch: event.target.value, gradesPage: 0 });
            refreshSecretarySearch(getActiveTabKey());
            return;
        }
        if (event.target.id === 'options-school-location-results') {
            handleSchoolLocationResultChange();
        }
    });
}

export { GRADES_PAGE_SIZE };
