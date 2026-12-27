// /ui/tabs/classes.js
import { heroEmblemHtml } from '../heroEmblems.mjs';
import '../../styles/desk.css';
import '../../styles/student_roster.css';
import * as state from '../../state.js';
import { deskIcon, fillDeskIcons, ensureDeskIcons } from '../deskIcons.mjs';
import { filterAlbum, nextRowIndex, openStudentOf, waitingFor } from './studentAlbum.mjs';
import { liveMonthlyStars } from '../../features/monthlyStarsCore.mjs';
import { getLiveYearGoldFromAppState } from '../../utils/yearGold.js';
import { heroFaceAttr } from '../core/heroFace.mjs';
import { emptyStateHtml } from '../emptyStateView.mjs';
import { morphInto } from '../../utils/domMorph.mjs';
import * as modals from '../modals/index.js';
import { deleteClass, deleteStudent } from '../../db/actions/index.js';
import { showTab, showOptionsSubtab } from './navigation.js';
import * as avatar from '../../features/avatar.js';
import { getGuildBadgeHtml, getGuildById } from '../../features/guilds.js';
import { quietly } from '../../utils/runtimeMetrics.js';
// The Skill Tree (its pictures, icons and sheet) loads with the first press.
const openSkillTreeModal = (studentId) => import('../modals/skillTree.js').then((m) => m.openSkillTreeModal(studentId)).catch(quietly('open skill tree'));
import { getHeroTitle, HERO_SKILL_TREE } from '../../features/heroSkillTree.js';
import { classLogoHtml } from '../classLogoRender.js';
import { heroClassChangesRemaining, heroClassLockApplies } from '../../features/heroClasses.js';
import { canUseFeature } from '../../utils/subscription.js';
import { showUpgradePrompt } from '../../utils/upgradePrompt.js';
import { getUpgradeMessage } from '../../config/tiers/features.js';
import { openAccessCenterForStudent } from '../../features/accessManagement.js';
import { handlePlaceReturningStudents } from '../../db/actions/students.js';
import { showToast } from '../effects.js';
import * as utils from '../../utils.js';
import {
    buildReturningStudentGroups,
    filterStudentsBySearch,
    getUnplacedStudents
} from '../../utils/returningStudents.js';

let returningStudentSearchQuery = '';
let returningStudentsPanelExpanded = false;
const returningStudentCheckedIds = new Set();

function escapeHtml(value) {
    return String(value || '')
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;');
}

function renderReturningStudentCard(entry, options = {}) {
    const { student, reason, prevLeague, previousClassName } = entry;
    const badge = options.suggested
        ? '<span class="returning-student-badge returning-student-badge--suggested">Good match</span>'
        : '';
    const oldClass = previousClassName || student.previousClassName || 'Previous class unknown';
    return `
        <label class="returning-student-card${options.suggested ? ' is-suggested' : ''}">
            <input type="checkbox" class="returning-student-check" value="${escapeHtml(student.id)}"${returningStudentCheckedIds.has(student.id) ? ' checked' : ''}>
            <span class="returning-student-card__tick" aria-hidden="true"><i class="fas fa-check"></i></span>
            <span class="returning-student-card__initial" aria-hidden="true">${escapeHtml(String(student.name || '?').trim().charAt(0).toUpperCase())}</span>
            <div class="returning-student-card__body">
                <div class="returning-student-card__title">
                    <strong>${escapeHtml(student.name)}</strong>
                    ${badge}
                </div>
                <p class="returning-student-card__meta">
                    <span class="returning-student-chip">${student.releasedYearKey ? 'Left ' : ''}${escapeHtml(oldClass)}${student.releasedYearKey ? ' this year' : ''}</span>
                    ${prevLeague ? `<span class="returning-student-chip returning-student-chip--league">League ${escapeHtml(prevLeague)}</span>` : ''}
                </p>
                ${reason ? `<p class="returning-student-card__reason">${escapeHtml(reason)}</p>` : ''}
            </div>
        </label>
    `;
}

function captureReturningStudentChecks(panel) {
    panel?.querySelectorAll('.returning-student-check').forEach((el) => {
        if (el.checked) returningStudentCheckedIds.add(el.value);
        else returningStudentCheckedIds.delete(el.value);
    });
}

function bindReturningStudentsPanel(panel, currentClassId) {
    panel.querySelector('[data-returning-students-toggle]')?.addEventListener('click', () => {
        captureReturningStudentChecks(panel);
        returningStudentsPanelExpanded = !returningStudentsPanelExpanded;
        renderReturningStudentsPanel(currentClassId);
    });

    const searchInput = panel.querySelector('#returning-students-search-input');
    searchInput?.addEventListener('input', (event) => {
        captureReturningStudentChecks(panel);
        returningStudentSearchQuery = event.target.value;
        renderReturningStudentsPanel(currentClassId, {
            searchCaret: event.target.selectionStart,
            focusSearch: true
        });
    });

    const updateSelectedCount = () => {
        const counter = panel.querySelector('[data-returning-selected]');
        if (!counter) return;
        const n = returningStudentCheckedIds.size;
        counter.textContent = n === 1 ? '1 ticked' : `${n} ticked`;
        counter.classList.toggle('is-empty', n === 0);
    };
    panel.querySelectorAll('.returning-student-check').forEach((el) => {
        el.addEventListener('change', () => {
            captureReturningStudentChecks(panel);
            updateSelectedCount();
        });
    });
    updateSelectedCount();

    panel.querySelector('#returning-students-place-btn')?.addEventListener('click', async () => {
        captureReturningStudentChecks(panel);
        const btn = panel.querySelector('#returning-students-place-btn');
        const studentIds = [...returningStudentCheckedIds];
        if (!studentIds.length) {
            showToast('Tick at least one returning student.', 'info');
            return;
        }
        btn.disabled = true;
        btn.setAttribute('aria-busy', 'true');
        btn.textContent = 'Adding them…';
        try {
            await handlePlaceReturningStudents(currentClassId, studentIds);
            returningStudentSearchQuery = '';
            returningStudentCheckedIds.clear();
            renderManageStudentsTab();
        } catch {
            // toast already shown
        } finally {
            if (btn.isConnected) {
                btn.disabled = false;
                btn.removeAttribute('aria-busy');
                btn.textContent = 'Add to the class';
            }
        }
    });
}

function renderReturningStudentsPanel(currentClassId, options = {}) {
    const panel = document.getElementById('returning-students-panel');
    if (!panel) return;

    const allStudents = state.get('allStudents') || [];
    const unplaced = getUnplacedStudents(allStudents);
    const unplacedCount = unplaced.length;
    if (!unplacedCount) {
        returningStudentSearchQuery = '';
        returningStudentsPanelExpanded = false;
        returningStudentCheckedIds.clear();
        panel.classList.add('hidden');
        panel.innerHTML = '';
        return;
    }

    const currentClass = (state.get('allSchoolClasses') || []).find((c) => c.id === currentClassId)
        || (state.get('allTeachersClasses') || []).find((c) => c.id === currentClassId);
    if (!currentClass) {
        panel.classList.add('hidden');
        panel.innerHTML = '';
        return;
    }

    const existingSearch = panel.querySelector('#returning-students-search-input');
    const searchWasFocused = options.focusSearch || document.activeElement === existingSearch;
    const searchCaret = Number.isInteger(options.searchCaret)
        ? options.searchCaret
        : (searchWasFocused && existingSearch ? existingSearch.selectionStart : null);
    captureReturningStudentChecks(panel);

    const liveIds = new Set(unplaced.map((student) => student.id));
    for (const id of [...returningStudentCheckedIds]) {
        if (!liveIds.has(id)) returningStudentCheckedIds.delete(id);
    }

    const { suggested, others } = buildReturningStudentGroups(allStudents, currentClass);
    const filterEntries = (entries) => filterStudentsBySearch(entries, returningStudentSearchQuery);
    const filteredSuggested = filterEntries(suggested);
    const filteredOthers = filterEntries(others);
    const waitingLabel = unplacedCount === 1 ? '1 student still needs a class' : `${unplacedCount} students still need a class`;
    const leagueLabel = currentClass.questLevel || 'this class';

    panel.classList.remove('hidden');
    panel.innerHTML = `
        <div class="returning-students-shell${returningStudentsPanelExpanded ? ' is-open' : ' is-collapsed'}">
            <div class="returning-students-shell__header">
                <button type="button"
                    class="returning-students-shell__toggle"
                    data-returning-students-toggle
                    aria-expanded="${returningStudentsPanelExpanded ? 'true' : 'false'}"
                    aria-controls="returning-students-body">
                    <span class="returning-students-shell__crest" aria-hidden="true">${deskIcon('waiting')}</span>
                    <span class="returning-students-shell__copy">
                        <h3 class="returning-students-shell__title">${escapeHtml(waitingLabel)}</h3>
                        <p class="returning-students-shell__meta">
                            ${returningStudentsPanelExpanded
                                ? `Tick the ones who belong in ${escapeHtml(currentClass.name)}. The best matches for league ${escapeHtml(leagueLabel)} come first.`
                                : `Student setup: open this to seat them in ${escapeHtml(currentClass.name)}.`}
                        </p>
                    </span>
                    <span class="returning-students-shell__chevron" aria-hidden="true">
                        
                    </span>
                </button>
                ${returningStudentsPanelExpanded ? `
                    <div class="returning-students-shell__actions">
                        <span class="returning-students-selected is-empty" data-returning-selected>0 ticked</span>
                        <button type="button" id="returning-students-place-btn"
                            class="returning-students-place-btn dk-btn dk-btn--gold">
                            Add to ${escapeHtml(currentClass.name)}
                        </button>
                    </div>
                ` : ''}
            </div>
            ${returningStudentsPanelExpanded ? `
                <div class="returning-students-body" id="returning-students-body">
                    <div class="returning-students-search">
                        <input type="search" class="dk-field" aria-label="Find a waiting student" id="returning-students-search-input"
                            placeholder="Find by name, old class or league"
                            value="${escapeHtml(returningStudentSearchQuery)}"
                            autocomplete="off">
                    </div>
                    ${filteredSuggested.length ? `
                        <div class="returning-students-group">
                            <h4 class="returning-students-group__title">Good match for this class</h4>
                            <div class="returning-students-grid">
                                ${filteredSuggested.map((entry) => renderReturningStudentCard(entry, { suggested: true, score: entry.score })).join('')}
                            </div>
                        </div>
                    ` : (returningStudentSearchQuery && suggested.length
                        ? '<p class="returning-students-empty">No suggested matches for that search.</p>'
                        : '<p class="returning-students-empty">Nobody from this league last year. Everyone who is waiting is below.</p>'
                    )}
                    ${filteredOthers.length ? `
                        <div class="returning-students-group">
                            <h4 class="returning-students-group__title">${suggested.length ? 'Everyone else waiting' : 'Everyone who is waiting'}</h4>
                            <div class="returning-students-grid">
                                ${filteredOthers.map((entry) =>
                                    renderReturningStudentCard(entry, { suggested: false, score: entry.score })
                                ).join('')}
                            </div>
                        </div>
                    ` : (returningStudentSearchQuery
                        ? '<p class="returning-students-empty">No other students match that search.</p>'
                        : ''
                    )}
                </div>
            ` : ''}
        </div>
    `;

    bindReturningStudentsPanel(panel, currentClassId);

    if (searchWasFocused) {
        const input = panel.querySelector('#returning-students-search-input');
        if (input) {
            input.focus();
            const caret = Math.min(
                typeof searchCaret === 'number' ? searchCaret : input.value.length,
                input.value.length
            );
            input.setSelectionRange(caret, caret);
        }
    }
}

/**
 * Orders My Classes by the clock: the class in session first (or the one that just
 * ended, same grace as follow-schedule), then today's upcoming lessons, then today's
 * finished ones, then other days by their next weekday and start time. Unscheduled
 * classes go last. Returns [{ cls, slot }] where slot is 'now' | 'today' | 'done' | null.
 */
function sortClassesByTimeOfDay(classes, now = new Date()) {
    const classEndDates = state.get('teacherSettings')?.schoolYearSettings?.classEndDates || {};
    const todayClasses = utils.getClassesOnDay(
        utils.getTodayDateString(),
        state.get('allSchoolClasses') || [],
        state.get('allScheduleOverrides') || [],
        classEndDates
    ).filter(c => classes.some(mine => mine.id === c.id));
    const todayIds = new Set(todayClasses.map(c => c.id));
    const live = utils.findLessonClassWithGrace(todayClasses, now);
    const nowMin = now.getHours() * 60 + now.getMinutes();
    const today = now.getDay();

    const rank = (c) => {
        const start = utils.parseClockToMinutes(c.timeStart);
        const startKey = start == null ? 24 * 60 : start;
        if (live && c.id === live.id) return { group: 0, offset: 0, startKey, slot: 'now' };
        if (todayIds.has(c.id)) {
            const end = utils.parseClockToMinutes(c.timeEnd);
            const finished = end != null ? end < nowMin : (start != null && start < nowMin);
            return finished
                ? { group: 2, offset: 0, startKey, slot: 'done' }
                : { group: 1, offset: 0, startKey, slot: 'today' };
        }
        const offsets = (c.scheduleDays || [])
            .map(d => ((Number(d) - today + 7) % 7) || 7)
            .filter(n => Number.isFinite(n));
        if (offsets.length === 0) return { group: 4, offset: 0, startKey, slot: null };
        return { group: 3, offset: Math.min(...offsets), startKey, slot: null };
    };

    return classes
        .map(cls => ({ cls, ...rank(cls) }))
        .sort((a, b) => a.group - b.group
            || a.offset - b.offset
            || a.startKey - b.startKey
            || a.cls.name.localeCompare(b.cls.name))
        .map(({ cls, slot }) => ({ cls, slot }));
}

const CLASS_SLOT_CHIPS = {
    now: '<span class="mc-slot mc-slot--now"><span class="mc-slot__pulse" aria-hidden="true"></span>In lesson now</span>',
    today: '<span class="mc-slot mc-slot--today">Later today</span>',
    done: '<span class="mc-slot mc-slot--done">Done today</span>'
};

const WEEKDAY_SHORT = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

/**
 * One tool on a class card: a drawn icon with its name under it. `cls` keeps the old handler class
 * names (report-class-btn, …). `hint` is only for what the teacher must know (a plan, a count).
 */
function classTool({ cls, tone, icon, name, hint = '', title, id, attrs = '', locked = false }) {
    return `<button type="button" data-id="${id}" ${attrs}class="mc-tool mc-tool--${tone}${locked ? ' is-locked' : ''} ${cls}" title="${escapeHtml(title)}">
                <span class="mc-tool__icon" aria-hidden="true">${deskIcon(icon)}${locked ? deskIcon('lock', 'mc-tool__lock') : ''}</span>
                <span class="mc-tool__text"><span class="mc-tool__name">${name}</span>${hint ? `<span class="mc-tool__hint">${hint}</span>` : ''}</span>
            </button>`;
}

export function renderManageClassesTab() {
    const list = document.getElementById('class-list');
    if (!list) return;
    ensureDeskIcons();
    if (state.get('allTeachersClasses').length === 0) {
        list.innerHTML = emptyStateHtml({
            icon: 'fa-chess-rook',
            title: 'No classes here yet',
            line: 'Press Add a class to make your first one.'
        });
        return;
    }
    const studentCounts = new Map();
    (state.get('allStudents') || []).forEach(s => studentCounts.set(s.classId, (studentCounts.get(s.classId) || 0) + 1));
    const eliteAI = canUseFeature('eliteAI');
    const oaths = canUseFeature('heroCampfire');

    list.innerHTML = sortClassesByTimeOfDay(state.get('allTeachersClasses')).map(({ cls: c, slot }, index) => {
        const days = (c.scheduleDays || []).map(d => WEEKDAY_SHORT[d]).filter(Boolean);
        const hasTime = Boolean(c.timeStart && c.timeEnd);
        const unscheduled = days.length === 0 || !hasTime;
        const count = studentCounts.get(c.id) || 0;
        const name = escapeHtml(c.name);
        return `
            <article class="mc-card${slot === 'now' ? ' is-live' : ''}" data-class-id="${c.id}" style="--card-i:${Math.min(index, 8)}">
                <header class="mc-card__head">
                    <span class="mc-card__logo dk-seat" aria-hidden="true">${classLogoHtml(c.logo || '📚')}</span>
                    <div class="mc-card__id">
                        <h3 class="font-title mc-card__name">${name}</h3>
                        <p class="mc-card__league">${c.questLevel ? `League ${escapeHtml(c.questLevel)}` : 'No league yet'}</p>
                    </div>
                </header>
                <p class="mc-card__when">
                    <span class="mc-fact${unscheduled ? ' is-missing' : ''}">${days.length ? `<strong>${days.join(', ')}</strong>` : 'No days set'}${hasTime ? ` ${escapeHtml(c.timeStart)} to ${escapeHtml(c.timeEnd)}` : ', no time set'}</span>
                    ${slot ? CLASS_SLOT_CHIPS[slot] : ''}
                </p>
                <button type="button" data-id="${c.id}" data-name="${name}" class="dk-btn mc-open manage-students-btn" title="Open the students of ${name}: add, edit and move them">
                    ${deskIcon('students')}
                    <span class="mc-open__text"><span class="mc-open__name">Students</span><span class="mc-open__hint">${count ? `${count} in this class` : 'Add your first student'}</span></span>
                </button>
                <div class="mc-tray mc-oaths-host" role="group" aria-label="More for ${name}">
                    ${classTool({ id: c.id, cls: 'greenhouse-class-btn', tone: 'greenhouse', icon: 'greenhouse', name: 'Class Chronicle',
                        title: 'Class Chronicle: all your heroes side by side, and who needs you first' })}
                    ${classTool({ id: c.id, cls: 'report-class-btn', tone: 'report', icon: 'report', name: 'Weekly report',
                        hint: eliteAI ? '' : 'Elite plan', locked: !eliteAI,
                        title: 'Weekly report: what the class did this week, to read or save as a PDF' })}
                </div>
                <footer class="mc-setup" role="group" aria-label="Set up this class">
                    <button type="button" data-id="${c.id}" class="dk-btn dk-btn--sm ${unscheduled ? 'dk-btn--gold is-nudge' : 'dk-btn--text'} edit-class-btn" title="Change the class name, league, logo, days and times">${unscheduled ? 'Set days and times' : 'Edit class'}</button>
                    <button type="button" data-id="${c.id}" class="dk-btn dk-btn--text dk-btn--sm is-danger delete-class-btn" title="Delete ${name} and all its students" aria-label="Delete ${name}">Delete</button>
                </footer>
            </article>`;
    }).join('');

    list.querySelectorAll('.manage-students-btn').forEach(btn => btn.addEventListener('click', () => {
        openAlbum(btn.dataset.id);
        showTab('manage-students-tab');
    }));
    list.querySelectorAll('.delete-class-btn').forEach(btn => btn.addEventListener('click', () => {
        const c = state.get('allTeachersClasses').find(item => item.id === btn.dataset.id);
        const count = studentCounts.get(btn.dataset.id) || 0;
        const who = count ? `${count === 1 ? 'its 1 student' : `all its ${count} students`}` : 'it';
        modals.showModal(`Delete ${c?.name || 'this class'}?`,
            `This deletes <strong>${escapeHtml(c?.name || 'the class')}</strong> and ${count ? who : 'everything in it'} for good. It cannot be undone.`,
            () => deleteClass(btn.dataset.id), 'Delete the class', 'Keep it');
    }));
    list.querySelectorAll('.edit-class-btn').forEach(btn => btn.addEventListener('click', () => modals.openEditClassModal(btn.dataset.id)));
    // Ember Oaths joins Roster under "In class".
    if (oaths) import('../../features/campfireEntry.js').then(({ mountCampfireEntry }) => {
        list.querySelectorAll('.mc-oaths-host').forEach(host => mountCampfireEntry(host, host.closest('.mc-card').dataset.classId, { oathsOnly: true }));
    });
    list.querySelectorAll('.report-class-btn').forEach(btn => btn.addEventListener('click', () => modals.handleGenerateReport(btn.dataset.id)));
    list.querySelectorAll('.greenhouse-class-btn').forEach(btn => btn.addEventListener('click', () => openGreenhouse(btn.dataset.id)));
}

function openGreenhouse(classId, options) {
    import('../modals/classGreenhouse.js').then(m => m.openClassGreenhouse(classId, options));
}

// --- Roster tools: one delegated click listener per list, bound once. The list is morphed on
// every data refresh (rows stay put), so per-button listeners would pile up.
const ROSTER_ACTIONS = {
    'delete-student-btn': (id) => {
        const name = (state.get('allStudents') || []).find((s) => s.id === id)?.name || 'this student';
        modals.showModal(`Delete ${name}?`,
            `This deletes <strong>${escapeHtml(name)}</strong> with their stars, gold and notes for good. It cannot be undone.`,
            () => deleteStudent(id), 'Delete the student', 'Keep them');
    },
    'album-move-btn': (id) => {
        const student = (state.get('allStudents') || []).find((s) => s.id === id);
        if (student) modals.openMoveStudentModal(id);
    },
    'certificate-student-btn': (id) => modals.handleGenerateCertificate(id),
    'edit-student-btn': (id) => modals.openEditStudentModal(id),
    'avatar-maker-btn': (id) => {
        if (!canUseFeature('eliteAI')) {
            showUpgradePrompt({ feature: 'Avatar Forge', tier: 'Elite', message: getUpgradeMessage('Elite') });
            return;
        }
        avatar.openAvatarMaker(id);
    },
    'hero-chronicle-btn': (id) => modals.openHeroChronicleModal(id),
    'parent-access-student-btn': async (id) => {
        if (!canUseFeature('parentAccess')) {
            showUpgradePrompt({ feature: 'Family Access', tier: 'Pro', message: getUpgradeMessage('Pro', 'parentAccess') });
            return;
        }
        openAccessCenterForStudent(id);
        await showOptionsSubtab('access');
    },
    'guild-quiz-btn': (id) => {
        if (!canUseFeature('guilds')) {
            showUpgradePrompt({ feature: 'Guild Sorting Quiz', tier: 'Pro', message: getUpgradeMessage('Pro', 'guilds') });
            return;
        }
        modals.openSortingQuizModal(id);
    },
    'hero-class-select-btn': (id) => {
        if (!canUseFeature('heroProgression')) {
            showUpgradePrompt({ feature: 'Hero Classes & Skill Tree', tier: 'Pro', message: getUpgradeMessage('Pro', 'heroProgression') });
            return;
        }
        modals.openHeroClassSelectModal(id);
    },
    'skill-tree-btn': (id) => {
        if (!canUseFeature('heroProgression')) {
            showUpgradePrompt({ feature: 'Hero Classes & Skill Tree', tier: 'Pro', message: getUpgradeMessage('Pro', 'heroProgression') });
            return;
        }
        openSkillTreeModal(id);
    },
};
const ROSTER_ACTION_SELECTOR = Object.keys(ROSTER_ACTIONS).map((cls) => `.${cls}`).join(', ');
const boundRosterLists = new WeakSet();

function bindRosterActions(list) {
    if (boundRosterLists.has(list)) return;
    boundRosterLists.add(list);
    list.addEventListener('click', (event) => {
        const btn = event.target.closest(ROSTER_ACTION_SELECTOR);
        if (!btn || !list.contains(btn)) return;
        const action = Object.keys(ROSTER_ACTIONS).find((cls) => btn.classList.contains(cls));
        if (action) ROSTER_ACTIONS[action](btn.dataset.id, btn);
    });
}

// --- The student album: the class's names on the left page, one child on the right page. ---
const album = { classId: null, openId: null, query: '', only: '' };
let albumWired = false;

/** Shows a class's album from the start: no search, no filter, the first child open. */
function openAlbum(classId) {
    state.set('currentManagingClassId', classId);
    if (album.classId === classId) { setAlbumView('list'); return; }
    Object.assign(album, { classId, openId: null, query: '', only: '' });
    const search = document.getElementById('student-search');
    if (search) search.value = '';
    setAlbumView('list');
}

// Phones show one page at a time; from 768px both pages are always in sight (styles/student_roster.css).
function setAlbumView(view) {
    const book = document.getElementById('student-album');
    if (book && book.dataset.view !== view) book.dataset.view = view;
}
const onePageAtATime = () => window.matchMedia('(max-width: 767px)').matches;

function openChild(id, { focus = false } = {}) {
    album.openId = id;
    renderManageStudentsTab();
    setAlbumView('page');
    if (onePageAtATime()) document.getElementById('student-album')?.scrollIntoView({ block: 'start' });
    if (focus || onePageAtATime()) document.querySelector('#student-page .sa-child__name')?.focus({ preventScroll: true });
}

function closeChild() {
    setAlbumView('list');
    document.querySelector('#student-list .roster-name[aria-current="true"]')?.focus();
}

function wireAlbum() {
    if (albumWired) return;
    albumWired = true;
    const list = document.getElementById('student-list');
    document.getElementById('student-search')?.addEventListener('input', (event) => {
        album.query = event.target.value;
        renderManageStudentsTab();
    });
    document.getElementById('roster-todo')?.addEventListener('click', (event) => {
        const chip = event.target.closest('[data-roster-only]');
        if (!chip) return;
        album.only = album.only === chip.dataset.rosterOnly ? '' : chip.dataset.rosterOnly;
        renderManageStudentsTab();
    });
    document.getElementById('student-list-back')?.addEventListener('click', closeChild);
    list.addEventListener('click', (event) => {
        const row = event.target.closest('.roster-name');
        if (row) openChild(row.dataset.id);
    });
    // The arrow keys walk down the names; Enter opens the page.
    list.addEventListener('keydown', (event) => {
        const rows = [...list.querySelectorAll('.roster-name')];
        const next = nextRowIndex(event.key, rows.indexOf(document.activeElement), rows.length);
        if (next < 0) return;
        event.preventDefault();
        rows[next].focus();
    });
    // A child who was just added opens on the right page.
    document.addEventListener('gcq:student-added', (event) => {
        album.openId = event.detail?.studentId || album.openId;
        album.query = '';
        album.only = '';
        const search = document.getElementById('student-search');
        if (search) search.value = '';
    });
}

export function renderManageStudentsTab() {
    const list = document.getElementById('student-list');
    if (!list) return;
    fillDeskIcons(document.getElementById('manage-students-tab'));
    wireAlbum();
    if (!state.get('currentManagingClassId')) {
        const first = state.get('globalSelectedClassId') || (state.get('allTeachersClasses') || [])[0]?.id;
        if (!first) return;
        openAlbum(first);
    }
    const currentManagingClassId = state.get('currentManagingClassId');
    if (album.classId !== currentManagingClassId) openAlbum(currentManagingClassId);

    const portraitBtn = document.getElementById('class-portrait-btn');
    if (portraitBtn) portraitBtn.onclick = () => avatar.openClassPortrait(currentManagingClassId);
    const greenhouseBtn = document.getElementById('class-greenhouse-roster-btn');
    if (greenhouseBtn) greenhouseBtn.onclick = () => openGreenhouse(currentManagingClassId);
    const managed = [...(state.get('allTeachersClasses') || []), ...(state.get('allSchoolClasses') || [])]
        .find(c => c.id === currentManagingClassId);
    if (managed) {
        document.getElementById('manage-class-name').textContent = managed.name || '';
        document.getElementById('manage-class-logo').innerHTML = classLogoHtml(managed.logo || '📚');
    }
    document.getElementById('manage-class-id').value = currentManagingClassId;

    renderReturningStudentsPanel(currentManagingClassId);

    const studentsInClass = state.get('allStudents')
        .filter(s => s.classId === currentManagingClassId)
        .sort((a, b) => a.name.localeCompare(b.name));
    const heroProgressionEnabled = canUseFeature('heroProgression');
    const guildsEnabled = canUseFeature('guilds');
    const scores = new Map((state.get('allStudentScores') || []).map(sc => [sc.id, sc]));
    const waits = new Map(studentsInClass.map(s => [s.id, waitingFor(s, scores.get(s.id), { guilds: guildsEnabled, heroes: heroProgressionEnabled })]));
    const waiting = [...waits.values()];
    const countOf = (kind) => waiting.filter(w => w[kind]).length;

    const countBadge = document.getElementById('student-count-badge');
    const countNumber = document.getElementById('student-count-number');
    if (countBadge && countNumber) {
        countNumber.textContent = studentsInClass.length;
        countBadge.classList.toggle('is-one', studentsInClass.length === 1);
    }
    const book = document.getElementById('student-album');
    book?.classList.toggle('is-empty', studentsInClass.length === 0);

    if (studentsInClass.length === 0) {
        renderRosterTodo([]);
        const unplacedCount = getUnplacedStudents(state.get('allStudents') || []).length;
        morphInto(list, '');
        morphInto(document.getElementById('student-page'), emptyStateHtml({
            icon: 'fa-users',
            title: 'No students here yet',
            line: unplacedCount
                ? 'Seat the students who are waiting, above, or press New student.'
                : 'Press New student and type a name. That is all it takes.',
            size: 'lg'
        }));
        return;
    }

    const todo = [
        { tone: 'skill', text: 'New skill', count: countOf('skill') },
        { tone: 'guild', text: 'No guild yet', count: countOf('guild') },
        { tone: 'heroClass', text: 'No hero class', count: countOf('heroClass') },
    ].filter((item) => item.count);
    if (album.only && !todo.some((item) => item.tone === album.only)) album.only = '';
    renderRosterTodo(todo);

    const shown = filterAlbum(studentsInClass, { query: album.query, only: album.only, waits });
    const open = openStudentOf(studentsInClass, shown, album.openId);
    if (album.openId && open?.id !== album.openId && onePageAtATime()) setAlbumView('list');
    album.openId = open?.id || null;

    morphInto(list, shown.length ? shown.map((s, index) => {
        const guild = s.guildId ? getGuildById(s.guildId) : null;
        const isOpen = s.id === album.openId;
        const face = s.avatar
            ? `<img src="${escapeHtml(s.avatar)}" alt="" loading="lazy" decoding="async">`
            : `<span${heroFaceAttr(s.id)}>${escapeHtml(s.name.charAt(0).toUpperCase())}</span>`;
        const line = [guild?.name, heroProgressionEnabled ? s.heroClass : ''].filter(Boolean).join(', ')
            || (guildsEnabled ? 'Not in a guild yet' : '');
        const waits1 = waits.get(s.id);
        return `
        <article class="roster-row" data-morph-key="${s.id}" style="--row-i:${Math.min(index, 12)}">
            <button type="button" class="roster-name" data-id="${s.id}" aria-current="${isOpen}">
                <span class="roster-name__face dk-seat" aria-hidden="true">${face}</span>
                <span class="roster-name__text">
                    <span class="roster-name__name">${escapeHtml(s.name)}</span>
                    ${line ? `<span class="roster-name__sub">${guild ? `<span class="roster-dot" style="--dot:${guild.primary}" aria-hidden="true"></span>` : ''}${escapeHtml(line)}</span>` : ''}
                </span>
                ${waits1.skill ? '<span class="roster-name__chip">New skill</span>' : ''}
            </button>
        </article>`;
    }).join('') : `<p class="roster-none">${album.query ? `No student called “${escapeHtml(album.query)}”.` : 'Nobody here is waiting.'}</p>`);

    renderStudentPage(open, scores.get(open?.id), waits.get(open?.id));
    bindRosterActions(document.getElementById('student-page'));
}

/** The right page: who the child is, then everything the teacher can do for them, by name. */
function renderStudentPage(s, scoreData, waits) {
    const page = document.getElementById('student-page');
    if (!page || !s) return;
    const heroProgressionEnabled = canUseFeature('heroProgression');
    const guildsEnabled = canUseFeature('guilds');
    const eliteAiEnabled = canUseFeature('eliteAI');
    const guild = s.guildId ? getGuildById(s.guildId) : null;
    const heroLevel = heroProgressionEnabled ? (scoreData?.heroLevel || 0) : 0;
    const heroTitle = heroProgressionEnabled && s.heroClass && heroLevel > 0 ? getHeroTitle(s.heroClass, heroLevel) : null;
    const rank = heroTitle && heroTitle !== s.heroClass ? heroTitle : '';
    const auraColor = HERO_SKILL_TREE[s.heroClass]?.auraColor || '#7c3aed';

    // Every tool says its name and, under it, what it is for: nothing hides behind a tooltip.
    const tool = ({ cls = '', tone, icon, label, hint, locked = false, tag = 'button', wide = false }) => {
        const attrs = tag === 'button' ? `type="button" data-id="${s.id}"` : '';
        return `<${tag} ${attrs} class="roster-tool roster-tool--${tone}${wide ? ' is-wide' : ''}${locked ? ' is-locked' : ''}${cls ? ' ' + cls : ''}">
                <span class="roster-tool__icon" aria-hidden="true">${icon}${locked ? deskIcon('lock', 'roster-tool__lock') : ''}</span>
                <span class="roster-tool__text"><span class="roster-tool__label">${escapeHtml(label)}</span><span class="roster-tool__hint">${escapeHtml(hint)}</span></span>
            </${tag}>`;
    };

    const guildTool = s.guildId
        ? tool({ tag: 'div', tone: 'guild', cls: 'is-set', icon: `<span class="guild-badge-wrap">${getGuildBadgeHtml(s.guildId, 'w-10 h-10')}</span>`, label: guild?.name || 'Guild', hint: 'Their guild for life' })
        : tool({ cls: `guild-quiz-btn${guildsEnabled ? ' is-todo' : ''}`, tone: 'guild', icon: deskIcon('guild'), label: 'Guild', locked: !guildsEnabled,
            hint: guildsEnabled ? 'Take the Guild Quiz' : 'Pro plan' });

    const heroClassHint = () => {
        if (!heroProgressionEnabled) return 'Pro plan';
        const yearKey = state.getActiveSchoolYearKey();
        if (heroClassLockApplies(s, yearKey)) return 'Locked until next year';
        const left = heroClassChangesRemaining(s, yearKey);
        return `${left} change${left === 1 ? '' : 's'} left this year`;
    };
    const heroClassTool = s.heroClass
        ? tool({ tag: heroProgressionEnabled ? 'button' : 'div', tone: 'class', cls: `is-set${heroProgressionEnabled ? ' hero-class-select-btn' : ''}`,
            icon: heroEmblemHtml(s.heroClass) || deskIcon('hero'), label: s.heroClass, hint: heroClassHint() })
        : tool({ cls: `hero-class-select-btn${heroProgressionEnabled ? ' is-todo' : ''}`, tone: 'class', icon: deskIcon('hero'), label: 'Hero class', locked: !heroProgressionEnabled,
            hint: heroProgressionEnabled ? 'Choose their hero' : 'Pro plan' });

    const skillTool = tool({
        cls: `skill-tree-btn${heroProgressionEnabled ? '' : ' skill-tree-btn-locked'}${waits?.skill ? ' is-ready' : ''}`,
        tone: 'skills', icon: deskIcon('skills'), label: 'Skill tree', locked: !heroProgressionEnabled,
        hint: !heroProgressionEnabled ? 'Pro plan' : (waits?.skill ? 'A new skill to choose' : 'Skills they learned')
    });
    const avatarTool = tool({
        cls: `avatar-maker-btn${eliteAiEnabled ? '' : ' avatar-maker-btn-locked'}`,
        tone: 'avatar', icon: deskIcon('portrait'), label: s.avatar ? 'New portrait' : 'Portrait', locked: !eliteAiEnabled,
        hint: eliteAiEnabled ? 'Avatar Forge' : 'Elite plan'
    });

    const portrait = s.avatar
        ? `<img src="${escapeHtml(s.avatar)}" alt="${escapeHtml(s.name)}" data-student-id="${s.id}" decoding="async" class="sa-child__img enlargeable-avatar">`
        : `<span${heroFaceAttr(s.id)} class="sa-child__img sa-child__img--letter" aria-hidden="true">${escapeHtml(s.name.charAt(0).toUpperCase())}</span>`;
    const about = [guild ? `${guild.name} guild` : '', heroProgressionEnabled ? s.heroClass : ''].filter(Boolean).join(', ') || 'Not in a guild yet';
    const stars = liveMonthlyStars(scoreData || {});
    const gold = getLiveYearGoldFromAppState(scoreData || {}, state);

    morphInto(page, `
        <article class="sa-child" data-morph-key="${s.id}">
            <header class="sa-child__head">
                <span class="sa-child__frame">${portrait}</span>
                <div class="sa-child__who">
                    <h3 class="sa-child__name" tabindex="-1">${escapeHtml(s.name)}</h3>
                    <p class="sa-child__about">${guild ? `<span class="roster-dot" style="--dot:${guild.primary}" aria-hidden="true"></span>` : ''}${escapeHtml(about)}${rank ? ` <span class="sa-child__rank" style="--rank-color:${auraColor}">${escapeHtml(rank)}</span>` : ''}</p>
                    <p class="sa-child__facts"><span>${stars} star${stars === 1 ? '' : 's'} this month</span><span>${gold} gold</span></p>
                </div>
                <button type="button" data-id="${s.id}" class="dk-btn sa-child__edit edit-student-btn">${deskIcon('edit')}Edit details</button>
            </header>
            <section class="roster-group roster-group--records" aria-label="Notes and home">
                <h4 class="roster-group__caption">Notes and home</h4>
                <div class="roster-group__tools">
                    ${tool({ cls: 'hero-chronicle-btn', wide: true, tone: 'chronicle', icon: deskIcon('chronicle'), label: 'Chronicle', hint: 'Your private notes' })}
                    ${tool({ cls: 'certificate-student-btn', wide: true, tone: 'certificate', icon: deskIcon('certificate'), label: 'Certificate', hint: 'Print or save praise' })}
                    ${tool({ cls: 'parent-access-student-btn', wide: true, tone: 'parents', icon: deskIcon('parents'), label: 'Family login', locked: !canUseFeature('parentAccess'), hint: canUseFeature('parentAccess') ? 'So parents can follow' : 'Pro plan' })}
                </div>
            </section>
            <section class="roster-group roster-group--hero" aria-label="Hero">
                <h4 class="roster-group__caption">Hero</h4>
                <div class="roster-group__tools">
                    ${guildTool}
                    ${heroClassTool}
                    ${skillTool}
                    ${avatarTool}
                </div>
            </section>
            <footer class="sa-child__foot">
                <button type="button" data-id="${s.id}" class="dk-btn dk-btn--text album-move-btn">${deskIcon('move')}Move to another class</button>
                <button type="button" data-id="${s.id}" class="dk-btn dk-btn--text is-danger delete-student-btn">Delete student</button>
            </footer>
        </article>`);
}

// "Waiting for you": what still needs the teacher. A tap shows only those children.
function renderRosterTodo(items) {
    const line = document.getElementById('roster-todo');
    if (!line) return;
    line.classList.toggle('hidden', items.length === 0);
    morphInto(line, items.length
        ? `<span class="roster-todo__label">Waiting for you</span>${items.map((item) =>
            `<button type="button" class="dk-pick roster-todo__chip" data-roster-only="${item.tone}" data-morph-key="${item.tone}" aria-pressed="${album.only === item.tone}">${item.text}<b>${item.count}</b></button>`).join('')}`
        : '');
}
