// /ui/modals/planner.js
import { charmPicture, dayCharmHtml } from '../dayCharms.mjs';
import { classLogoHtml } from '../classLogoRender.js';
import { paintDayScene, turnDayPages, dayCardHtml, specialDayFor, dayLook } from '../daySceneHeader.js';
import { rescueDayBannerHtml, wireRescueClicks } from '../tabs/rescueCalendar.js';
import * as constants from '../../constants.js';
import { treasureNameFor } from '../../features/dayTreasureCore.mjs';
import { treasureDayNear, treasureForSpecial, lessonClassIdsOn, eventWindow, isTreasureOpened, shortDay } from '../../features/dayTreasureDays.js';
import * as state from '../../state.js';
import * as utils from '../../utils.js';
import { showToast } from '../effects.js';
import { showModal, showAnimatedModal, hideModal, setCurrentlySelectedDayCell, getCurrentlySelectedDayCell } from './base.js';
import { describeLessonChange, isLessonAhead, lessonDayLabel } from '../../features/lessonChangesCore.mjs';
import { lessonReasonHtml, lessonRouteHtml, noLessonStampHtml, makeupTagHtml, extraTagHtml } from '../lessonChangeMarks.js';
import { QUEST_DEFINITIONS, normalizeQuestType, isSchoolWideModifierType } from '../../features/specialQuestEngine.js';
import { getDayAgenda } from '../../utils/calendarDay.js';
import { resolveCalendarTestForClass } from '../../features/scheduledTestsCore.mjs';
import { filterDocsForActiveYear } from '../../utils/schoolYear.js';
import { powerIconHtml } from '../powerIcons.mjs';

const QUEST_EVENT_INSIGHTS = {
    'Day Treasure': "The special day's own chest, for the whole school. Every class with a lesson on the day (or, when the day has no lessons, on the closest lesson days before it) opens it once, in its own lesson, from the day's chip on Home. Every hero finds a random pile of Gold: 10 to 45, and one lucky hero may find the Hoard (60 to 80). No stars.",
    '2x Star Day': 'Every positive star award that day is doubled. The app applies this on Award Stars automatically.',
    'Reason Bonus Day': 'Pick Teamwork, Creativity, Respect, or Focus. Matching awards get +1 extra star. The app applies this on Award Stars automatically.',
    'Vocabulary Vault': 'Students spend the Word / target words in real English. Count toward the vault. You set the goal (valid uses) and the completion bonus Stars.',
    'Grammar Guardians': 'Find and mend errors; rescue sentences. You set the goal and the completion bonus Stars.',
    'The Unbroken Chain': 'Fluency: keep a spoken chain going without collapse. You set the completion bonus Stars.',
    "The Scribe's Sketch": 'Listen and draw what you hear. You set the completion bonus Stars. The optional listening prompt is at most 160 characters.',
    'Five-Sentence Saga': 'A tiny constrained story of five sentences. You set the completion bonus Stars.'
};

const VIRTUE_OPTIONS = [
    { value: 'teamwork', label: 'Teamwork' },
    { value: 'creativity', label: 'Creativity' },
    { value: 'respect', label: 'Respect' },
    { value: 'focus', label: 'Focus' }
];

const STAR_BONUSES = [0.5, 1, 1.5, 2];

function plannerModal() {
    return document.getElementById('day-planner-modal');
}

function escapeHtml(value) {
    return String(value || '').replace(/[&<>"']/g, (char) => ({
        '&': '&amp;',
        '<': '&lt;',
        '>': '&gt;',
        '"': '&quot;',
        "'": '&#39;'
    }[char]));
}

// --- DAY HEADER HELPERS (shared look with the Quest Log) ---

function startOfDay(date) {
    const d = new Date(date);
    d.setHours(0, 0, 0, 0);
    return d;
}

/** "Today", "Tomorrow", "In 5 days", "3 days ago"… */
export function describeRelativeDay(dateString) {
    const day = startOfDay(utils.parseDDMMYYYY(dateString));
    const today = startOfDay(new Date());
    const diff = Math.round((day - today) / 86400000);
    if (diff === 0) return { label: 'Today', tone: 'today' };
    if (diff === 1) return { label: 'Tomorrow', tone: 'future' };
    if (diff === -1) return { label: 'Yesterday', tone: 'past' };
    if (diff > 1) return { label: diff < 14 ? `In ${diff} days` : `In ${Math.round(diff / 7)} weeks`, tone: 'future' };
    const ago = -diff;
    return { label: ago < 14 ? `${ago} days ago` : `${Math.round(ago / 7)} weeks ago`, tone: 'past' };
}

/** Fill a modal header's calendar leaf + title + relative chip. `prefix` is the id prefix. */
export function paintDayHeader(prefix, dateString) {
    const day = utils.parseDDMMYYYY(dateString);
    const set = (id, text) => {
        const el = document.getElementById(`${prefix}-${id}`);
        if (el) el.textContent = text;
    };
    set('leaf-month', day.toLocaleDateString('en-GB', { month: 'short' }));
    set('leaf-day', String(day.getDate()));
    set('leaf-weekday', day.toLocaleDateString('en-GB', { weekday: 'short' }));
    const when = document.getElementById(`${prefix}-when`);
    if (when) {
        const rel = describeRelativeDay(dateString);
        when.textContent = rel.label;
        when.dataset.tone = rel.tone;
    }
    paintDayScene(document.getElementById(`${prefix}-leaf-day`)?.closest('.qc-mhead'), dateString);
    return day;
}

function isPastDate(dateString) {
    return startOfDay(utils.parseDDMMYYYY(dateString)) < startOfDay(new Date());
}

function renderPlannerGlance(dateString) {
    const host = document.getElementById('day-planner-glance');
    if (!host) return;
    const agenda = getDayAgenda({
        dateString,
        allSchoolClasses: state.get('allSchoolClasses'),
        allTeachersClasses: state.get('allTeachersClasses'),
        allScheduleOverrides: state.get('allScheduleOverrides'),
        schoolHolidayRanges: state.get('schoolHolidayRanges'),
        allQuestEvents: state.get('allQuestEvents'),
        allQuestAssignments: state.get('allQuestAssignments'),
        allWrittenScores: state.get('allWrittenScores'),
        awardLogs: filterDocsForActiveYear(state.get('allAwardLogs'), state.get('schoolYearState')),
        classEndDates: state.get('teacherSettings')?.schoolYearSettings?.classEndDates || {},
    });
    const myIds = new Set((state.get('allTeachersClasses') || []).map(c => c.id));
    const mine = agenda.classes.filter(c => myIds.has(c.id)).length;
    const lessonIds = new Set(agenda.classes.map(c => c.id));
    const events = agenda.questEvents.filter(e => !e.classId || lessonIds.has(e.classId));
    const tests = agenda.classes.filter(c => c.testAssignment);
    const classById = new Map((state.get('allSchoolClasses') || []).map(c => [c.id, c]));

    const stat = (tone, icon, value, label) => `
        <span class="qc-glance__stat qc-glance__stat--${tone}">
            <span class="qc-glance__stat-icon" aria-hidden="true">${icon}</span>
            <span><strong>${value}</strong> ${escapeHtml(label)}</span>
        </span>`;

    const special = agenda.special;
    // The day's own card (ui/daySceneHeader.js): holidays, breaks and celebrations alike.
    const holidayStory = agenda.isNoSchool && agenda.holiday
        ? dayCardHtml({ ...(special || { name: agenda.holidayLabel || 'Holiday', icon: agenda.holidayIcon || '📅', theme: agenda.theme || 'break' }), closed: true }, {
            date: agenda.day,
            grand: !agenda.classes.length,
            tip: agenda.holiday.official
                ? 'The school calendar closes this day. Teaching anyway? Add a one-time lesson, or the School Office can open the school for the day.'
                : 'A School Office break. Teaching anyway? Add a one-time lesson.',
        })
        : (!agenda.isNoSchool && special?.key
            ? dayCardHtml({ ...special, closed: false }, { date: agenda.day, ...(special.kind === 'closure' || special.kind === 'local'
                ? { eyebrow: 'Holiday, but your school is open', tip: 'Lessons as normal today.' }
                : (agenda.classes.length ? {} : { grand: true, eyebrow: 'No lessons on this day' })) })
            : '');
    const statsHtml = agenda.isNoSchool
        ? (holidayStory ? '' : `<span class="qc-glance__holiday">${dayCharmHtml(agenda.holidayIcon || '📅')} ${escapeHtml(agenda.holidayLabel || 'No School')}: no regular lessons</span>`)
        : [
            stat('lessons', charmPicture('school'), agenda.classes.length, agenda.classes.length === 1 ? 'lesson' : 'lessons'),
            agenda.classes.length && mine !== agenda.classes.length ? stat('mine', '<i class="fas fa-user"></i>', mine, 'yours') : '',
            tests.length ? stat('tests', charmPicture('scroll'), tests.length, tests.length === 1 ? 'test' : 'tests') : '',
            agenda.starTotal > 0 ? stat('stars', charmPicture('star'), Math.round(agenda.starTotal * 4) / 4, agenda.isToday ? 'stars so far' : 'stars earned') : '',
        ].join('');

    const eventsHtml = events.length
        ? `<div class="qc-glance__events">
                ${events.map(e => {
                    const cls = e.classId ? classById.get(e.classId) : null;
                    const glyph = String(e.icon || '📅').split(' ')[0];
                    return `<span class="qc-glance__event">
                        <span class="qc-glance__event-icon" aria-hidden="true">${dayCharmHtml(glyph)}</span>
                        <span class="qc-glance__event-name">${escapeHtml(e.title)}</span>
                        <span class="qc-glance__event-scope">${cls ? `${classLogoHtml(cls.logo || '🏫')} ${escapeHtml(cls.name)}` : (e.type === 'day_treasure' ? escapeHtml(treasureScopeLabel(e)) : 'All classes')}</span>
                        <button type="button" class="qc-glance__event-del delete-event-btn" data-id="${escapeHtml(e.id)}" data-name="${escapeHtml(e.title)}" aria-label="Remove ${escapeHtml(e.title)}"><i class="fas fa-times" aria-hidden="true"></i></button>
                    </span>`;
                }).join('')}
           </div>`
        : '';

    wireRescueClicks();
    host.innerHTML = `
        ${holidayStory}
        ${rescueDayBannerHtml(agenda.day, { compact: true })}
        ${statsHtml ? `<div class="qc-glance__stats">${statsHtml}</div>` : ''}
        ${eventsHtml}`;

    // Only one school-wide standard event fits on a day: rest those cards when it's taken.
    const standardTaken = agenda.questEvents.some(e => isSchoolWideModifierType(e.type) && !e.classId && e.status !== 'cancelled');
    document.querySelectorAll('.quest-event-type-grid--standard .quest-event-type-card').forEach((card) => {
        card.disabled = standardTaken;
        card.classList.toggle('quest-event-type-card--taken', standardTaken);
        card.title = standardTaken ? 'A standard event is already scheduled for this day' : '';
    });
}

function syncPlannerMode(dateString) {
    const past = isPastDate(dateString);
    const eventTab = document.getElementById('day-planner-event-tab-btn');
    if (eventTab) {
        eventTab.disabled = past;
        eventTab.setAttribute('aria-disabled', past ? 'true' : 'false');
        eventTab.title = past ? 'Quest Events can only be summoned for today or later' : '';
    }
    document.getElementById('day-planner-past-note')?.classList.toggle('hidden', !past);
    const logBtn = document.getElementById('day-planner-open-log-btn');
    if (logBtn) {
        const rel = describeRelativeDay(dateString);
        const showLog = past || rel.tone === 'today';
        logBtn.classList.toggle('hidden', !showLog);
        const label = logBtn.querySelector('span');
        if (label) label.textContent = rel.tone === 'today' ? "Today's Log" : 'Quest Log';
    }
    return past;
}

/** Re-render the open Planner from live state (called whenever the calendar re-renders). */
export function refreshOpenDayPlanner() {
    const modal = plannerModal();
    if (!modal || modal.classList.contains('hidden')) return;
    const dateString = modal.dataset.date;
    if (!dateString) return;
    renderScheduleManagerList(dateString);
    renderPlannerGlance(dateString);
    renderTreasureOffer(dateString);
}

// --- MAIN FEATURE MODALS ---

export function openDayPlannerModal(dateString, dayCell, options = {}) {
    const prev = getCurrentlySelectedDayCell();
    if (prev) {
        prev.classList.remove('day-selected');
    }
    const cell = dayCell?.classList?.contains('calendar-day-cell') ? dayCell : null;
    setCurrentlySelectedDayCell(cell);
    if (cell) {
        cell.classList.add('day-selected');
    }

    const modal = plannerModal();
    const wasOpen = modal && !modal.classList.contains('hidden');
    const previousTab = modal?.classList.contains('day-planner--event') ? 'event' : 'schedule';
    const day = paintDayHeader('day-planner', dateString);
    document.getElementById('day-planner-title').innerText = day.toLocaleDateString('en-GB', { weekday: 'long', month: 'long', day: 'numeric' });
    const previousDate = wasOpen ? modal.dataset.date : '';
    modal.dataset.date = dateString;
    modal.querySelector('.qd-seal')?.remove();

    document.getElementById('quest-event-form').reset();
    document.getElementById('quest-event-date').value = dateString;

    populateQuestEventClasses();
    renderTreasureOffer(dateString);
    renderQuestEventDetails();
    renderScheduleManagerList(dateString);
    renderPlannerGlance(dateString);
    const past = syncPlannerMode(dateString);

    const wantedTab = options.tab || (wasOpen ? previousTab : 'schedule');
    switchDayPlannerTab(past ? 'schedule' : wantedTab);
    if (!wasOpen) showAnimatedModal('day-planner-modal');
    else turnDayPages(modal, previousDate, dateString);
}

/** Saved: a seal lands on the page, and then the book closes. */
export function sealDayPlanner(text = 'On the calendar!') {
    const shell = document.querySelector('#day-planner-modal .qd');
    if (!shell || shell.closest('.hidden')) return;
    shell.querySelector('.qd-seal')?.remove();
    shell.insertAdjacentHTML('beforeend', `<div class="qd-seal" role="status"><i class="fas fa-circle-check" aria-hidden="true"></i>${escapeHtml(text)}</div>`);
    setTimeout(() => {
        shell.querySelector('.qd-seal')?.remove();
        hideModal('day-planner-modal');
    }, 950);
}

export function switchDayPlannerTab(tabName) {
    const modal = plannerModal();
    if (tabName === 'event' && modal?.dataset.date && isPastDate(modal.dataset.date)) tabName = 'schedule';
    modal?.classList.toggle('day-planner--event', tabName === 'event');

    document.querySelectorAll('.day-planner-tab-btn').forEach(btn => {
        const isSelected = btn.dataset.tab === tabName;
        btn.classList.toggle('day-planner-tab-btn--active', isSelected);
        btn.setAttribute('aria-selected', isSelected ? 'true' : 'false');
    });
    document.querySelectorAll('.day-planner-tab-content').forEach(content => {
        content.classList.add('hidden');
        content.classList.remove('animate-fade-in');
    });
    const activeContent = document.getElementById(`day-planner-${tabName}-content`);
    activeContent.classList.remove('hidden');
    activeContent.classList.add('animate-fade-in');
}

/** "Classes on Thu 29 & Fri 30 Oct" for a school-wide treasure. */
function treasureScopeLabel(event) {
    const days = eventWindow(event);
    return days.length ? `Classes on ${days.map(shortDay).join(' & ')}` : 'All classes';
}

const relativeDays = (fromIso, toIso) => {
    const gap = Math.round((new Date(`${toIso}T12:00:00`) - new Date(`${fromIso}T12:00:00`)) / 86400000);
    if (gap === 0) return 'today';
    if (gap === 1) return 'tomorrow';
    if (gap === -1) return 'yesterday';
    return gap > 0 ? `in ${gap} days` : `${-gap} days ago`;
};

/**
 * On a special day, and on the lesson days closest to it, the Quest Event pane opens with that
 * day's own event: its treasure chest, shared by every class with a lesson on those days.
 */
function renderTreasureOffer(dateString) {
    const host = document.getElementById('quest-event-treasure');
    if (!host) return;
    const near = treasureDayNear(dateString);
    const option = document.querySelector('#quest-event-type option[value="Day Treasure"]');
    if (option) option.disabled = !near || !near.window.length;
    if (!near) {
        host.classList.add('hidden');
        host.innerHTML = '';
        return;
    }
    const { special, specialIso, window: days, isSpecialDay } = near;
    const look = dayLook(special);
    const name = treasureNameFor(special);
    const myIds = new Set((state.get('allTeachersClasses') || []).map(c => c.id));
    const classById = new Map((state.get('allSchoolClasses') || []).map(c => [c.id, c]));
    const todayIso = utils.getTodayDateString().split('-').reverse().join('-');
    const viewIso = String(dateString).split('-').reverse().join('-');
    const planned = treasureForSpecial(specialIso);

    // The lesson days and who opens it on each.
    const dayRows = days.map((iso) => {
        const ids = lessonClassIdsOn(iso);
        const chips = ids.map((id) => {
            const cls = classById.get(id) || {};
            const opened = planned && isTreasureOpened(planned, id);
            const mine = myIds.has(id);
            return `<span class="qe-treasure__class${opened ? ' is-opened' : ''}${mine ? ' is-mine' : ''}">${escapeHtml(`${cls.logo || '🏫'} ${cls.name || 'Class'}`)}${opened ? '<small>opened</small>' : ''}</span>`;
        }).join('');
        return `<li class="qe-treasure__day${iso === viewIso ? ' is-viewed' : ''}${iso === todayIso ? ' is-today' : ''}">
            <span class="qe-treasure__when"><strong>${escapeHtml(shortDay(iso))}</strong><small>${escapeHtml(relativeDays(todayIso, iso))} · ${ids.length} ${ids.length === 1 ? 'class' : 'classes'}</small></span>
            <span class="qe-treasure__classes">${chips || '<em>No lessons</em>'}</span>
        </li>`;
    }).join('');
    const whyDays = !days.length
        ? `No lessons fall close enough to ${special.name} to open a treasure.`
        : (days.length === 1 && days[0] === specialIso
            ? 'Every class with a lesson on the day opens it once.'
            : `${special.name} has no lessons, so the classes on the closest lesson days share it. Each class opens it once.`);

    host.classList.remove('hidden');
    host.setAttribute('style', `--day-a:${look.a};--day-b:${look.b};--day-ink:${look.ink}`);
    host.innerHTML = `
        <span class="qe-treasure__bits" aria-hidden="true">${look.particles.slice(0, 4).map((p, i) => `<span style="--x:${66 + i * 8}%;--y:${4 + (i % 2) * 6}%;--d:${i * 0.9}s">${dayCharmHtml(p)}</span>`).join('')}</span>
        <header class="quest-event-section__head">
            <span class="quest-event-section__badge" aria-hidden="true">${dayCharmHtml(special.icon, { key: special.key })}</span>
            <p class="quest-event-kicker">${escapeHtml(special.name)}${isSpecialDay ? ", this day's own event" : `, ${escapeHtml(shortDay(specialIso))}, ${escapeHtml(relativeDays(viewIso, specialIso))}`}</p>
            <h3>${escapeHtml(name)}</h3>
            <p>A chest of Gold for each class, opened together on the projector. Every hero finds something, and one may find the Hoard. ${escapeHtml(whyDays)}</p>
        </header>
        ${planned ? `
            <p class="qe-treasure__ready"><i class="fas fa-check-circle" aria-hidden="true"></i> Planned for the whole school. Each class opens it in its own lesson, from the ${escapeHtml(special.name)} chip on Home.
                <button type="button" class="qe-treasure__remove delete-event-btn" data-id="${escapeHtml(planned.id)}" data-name="${escapeHtml(name)}">Remove</button></p>`
        : `
            <button type="button" class="quest-event-type-card quest-event-type-card--treasure" data-quest-type="Day Treasure" aria-pressed="false"${days.length ? '' : ' disabled'}>
                <span class="quest-event-type-card__glyph" aria-hidden="true">${charmPicture('chest')}</span>
                <span class="quest-event-type-card__name">Plan the ${escapeHtml(special.name)} treasure for the school</span>
                <span class="quest-event-type-card__hint">10–45 Gold for each hero · the Hoard: 60–80 · no stars</span>
            </button>`}
        ${days.length ? `<ol class="qe-treasure__days">${dayRows}</ol>` : ''}
        `;
}

function populateQuestEventClasses() {
    const scope = document.getElementById('quest-event-scope');
    if (!scope) return;
    const classes = state.get('currentUserRole') === 'secretary' ? (state.get('allSchoolClasses') || []) : (state.get('allTeachersClasses') || []);
    const selected = state.get('globalSelectedClassId');
    scope.innerHTML = classes.map((item) => `<option value="${escapeHtml(item.id)}" data-logo="${escapeHtml(item.logo || '🏫')}" ${item.id === selected ? 'selected' : ''}>${escapeHtml(item.name)}</option>`).join('');
    if (!selected && scope.options.length) scope.options[0].selected = true;
    renderQuestEventClassChips();
}

function renderQuestEventClassChips() {
    const scope = document.getElementById('quest-event-scope');
    const host = document.getElementById('quest-event-class-chips');
    if (!scope || !host) return;
    const chips = [...scope.options].map((option) => `
        <button type="button" class="quest-event-class-chip${option.selected ? ' quest-event-class-chip--selected' : ''}" data-quest-class="${escapeHtml(option.value)}" aria-pressed="${option.selected ? 'true' : 'false'}">
            <span class="quest-event-class-chip__logo" aria-hidden="true">${classLogoHtml(option.dataset.logo || '🏫')}</span>
            <span>${escapeHtml(option.textContent.trim())}</span>
        </button>`).join('');
    host.innerHTML = chips || '<p class="quest-event-footnote">No classes available.</p>';
}

// School-wide standard events apply to every class, so the picker collapses to a
// single fixed "All classes" chip and the per-class chips are hidden.
function applyQuestEventClassScope(type) {
    const chips = document.getElementById('quest-event-class-chips');
    const allClasses = document.getElementById('quest-event-all-classes');
    const footnote = document.getElementById('quest-event-class-footnote');
    if (!chips || !allClasses) return;
    const schoolWide = isSchoolWideModifierType(type);
    chips.classList.toggle('hidden', schoolWide);
    allClasses.classList.toggle('hidden', !schoolWide);
    if (footnote) {
        footnote.textContent = schoolWide
            ? 'It counts for every class on this day.'
            : 'Pick one class or more.';
    }
}

export function selectQuestEventType(type) {
    const select = document.getElementById('quest-event-type');
    if (!select) return;
    select.value = type || '';
    select.dispatchEvent(new Event('change', { bubbles: true }));
    // Next thing to decide: bring it into view, the choice itself stays marked above it.
    if (type) document.querySelector('.quest-event-section--who')?.scrollIntoView?.({ block: 'start', behavior: 'smooth' });
}

export function toggleQuestEventClass(classId) {
    const scope = document.getElementById('quest-event-scope');
    if (!scope) return;
    const option = [...scope.options].find((item) => item.value === classId);
    if (!option) return;
    option.selected = !option.selected;
    if (![...scope.selectedOptions].length && scope.options.length) {
        option.selected = true;
    }
    renderQuestEventClassChips();
}

function renderOnetimeLessonChips() {
    const select = document.getElementById('add-onetime-lesson-select');
    const host = document.getElementById('schedule-onetime-chips');
    const empty = document.getElementById('schedule-onetime-empty');
    if (!select || !host) return;
    const chips = [...select.options].map((option) => `
        <button type="button" class="quest-event-class-chip${option.selected ? ' quest-event-class-chip--selected' : ''}" data-onetime-class="${escapeHtml(option.value)}" aria-pressed="${option.selected ? 'true' : 'false'}">
            <span class="quest-event-class-chip__logo" aria-hidden="true">${classLogoHtml(option.dataset.logo || '🏫')}</span>
            <span>${escapeHtml(option.textContent.trim())}</span>
        </button>`).join('');
    host.innerHTML = chips;
    empty?.classList.toggle('hidden', select.options.length > 0);
}

export function selectOnetimeClass(classId) {
    const select = document.getElementById('add-onetime-lesson-select');
    if (!select) return;
    select.value = classId;
    renderOnetimeLessonChips();
}

export function setQuestEventStarBonus(value) {
    const input = document.getElementById('quest-completion-bonus');
    if (!input) return;
    input.value = value;
    document.querySelectorAll('.quest-event-star-pick').forEach((btn) => {
        const on = Number(btn.dataset.starBonus) === Number(value);
        btn.classList.toggle('quest-event-star-pick--selected', on);
        btn.setAttribute('aria-pressed', on ? 'true' : 'false');
    });
}

export function setQuestEventVirtue(value) {
    const input = document.getElementById('quest-event-reason');
    if (!input) return;
    input.value = value;
    document.querySelectorAll('.quest-event-virtue-pick').forEach((btn) => {
        const on = btn.dataset.virtue === value;
        btn.classList.toggle('quest-event-virtue-pick--selected', on);
        btn.setAttribute('aria-pressed', on ? 'true' : 'false');
    });
}

function renderScheduleManagerList(dateString) {
    const listEl = document.getElementById('schedule-manager-list');
    const selectEl = document.getElementById('add-onetime-lesson-select');
    const classEndDates = state.get('teacherSettings')?.schoolYearSettings?.classEndDates || {};

    const classesOnDay = utils.getClassesOnDay(
        dateString,
        state.get('allSchoolClasses'),
        state.get('allScheduleOverrides'),
        classEndDates
    );
    const allTeacherClassIds = state.get('allTeachersClasses').map(c => c.id);

    const summaryEl = document.getElementById('schedule-day-summary');
    const cancelledHtml = cancelledLessonsHtml(dateString);
    if (classesOnDay.length === 0 && cancelledHtml) {
        listEl.innerHTML = cancelledHtml;
        if (summaryEl) summaryEl.innerHTML = '';
    } else if (classesOnDay.length === 0) {
        const special = specialDayFor(dateString);
        listEl.innerHTML = `
            <div class="schedule-empty">
                <div class="schedule-empty__icon">${special ? dayCharmHtml(special.icon, { key: special.key }) : '<i class="fas fa-feather-pointed"></i>'}</div>
                <p>${special?.closed ? `${escapeHtml(special.name)}: the hall is resting.` : 'The hall is quiet.'}</p>
                <span>No lessons on this day.</span>
            </div>`;
        if (summaryEl) summaryEl.innerHTML = '';
    } else {
        // A timeline: your classes first, then the rest of the school, each by start time.
        const toMin = (t) => {
            const [h, m] = String(t || '').split(':').map(Number);
            return Number.isFinite(h) ? h * 60 + (m || 0) : null;
        };
        const byTime = (a, b) => (toMin(a.timeStart) ?? 9999) - (toMin(b.timeStart) ?? 9999);
        const mine = classesOnDay.filter(c => allTeacherClassIds.includes(c.id)).sort(byTime);
        const others = classesOnDay.filter(c => !allTeacherClassIds.includes(c.id)).sort(byTime);
        const isToday = utils.datesMatch(dateString, utils.getTodayDateString());
        const now = new Date();
        const nowMin = now.getHours() * 60 + now.getMinutes();
        const nextMine = isToday ? mine.find(c => (toMin(c.timeStart) ?? -1) > nowMin) : null;
        const students = state.get('allStudents') || [];
        const dayEvents = (state.get('allQuestEvents') || []).filter(e => e.status !== 'cancelled' && utils.datesMatch(e.dateKey || e.date, dateString));
        const tests = state.get('allQuestAssignments') || [];
        const writtenScores = state.get('allWrittenScores') || [];
        const palette = constants.classColorPalettes;

        const card = (c, isMine) => {
            const start = toMin(c.timeStart);
            const end = toMin(c.timeEnd);
            const minutes = start != null && end != null && end > start ? end - start : null;
            const length = minutes ? (minutes % 60 ? `${Math.floor(minutes / 60) ? `${Math.floor(minutes / 60)}h ` : ''}${minutes % 60}m` : `${minutes / 60}h`) : '';
            let phase = '';
            if (isToday && start != null && end != null) {
                if (nowMin >= start && nowMin < end) phase = 'now';
                else if (nowMin >= end) phase = 'done';
                else if (nextMine?.id === c.id) phase = 'next';
            }
            const phaseTag = phase === 'now' ? '<span class="schedule-lesson-card__phase schedule-lesson-card__phase--now"><i class="fas fa-circle" aria-hidden="true"></i> In session</span>'
                : phase === 'next' ? '<span class="schedule-lesson-card__phase schedule-lesson-card__phase--next">Up next</span>'
                : phase === 'done' ? '<span class="schedule-lesson-card__phase schedule-lesson-card__phase--done"><i class="fas fa-check" aria-hidden="true"></i> Done</span>' : '';
            const heroes = students.filter(st => st.classId === c.id && st.enrollmentStatus !== 'inactive').length;
            const resolvedTest = resolveCalendarTestForClass({
                classId: c.id,
                dateString,
                allQuestAssignments: tests,
                allWrittenScores: writtenScores,
            });
            const events = dayEvents.filter(e => e.classId === c.id);
            // The same colour as the class's chip on the calendar tile.
            const color = c.color || palette[utils.simpleHashCode(c.id) % palette.length] || {};
            const extras = [
                c.questLevel ? `<span class="schedule-tag"><i class="fas fa-shield-halved" aria-hidden="true"></i> ${escapeHtml(c.questLevel)}</span>` : '',
                heroes ? `<span class="schedule-tag"><i class="fas fa-user-group" aria-hidden="true"></i> ${heroes} heroes</span>` : '',
                resolvedTest ? `<span class="schedule-tag schedule-tag--test">${charmPicture('scroll')} ${escapeHtml(resolvedTest.testTitle || 'Test')}${resolvedTest.testState === 'pending' ? ' · Pending' : (resolvedTest.testState === 'logged' ? ' · Logged' : '')}</span>` : '',
                lessonChangeTag(c.id, dateString),
                ...events.map(e => `<span class="schedule-tag schedule-tag--event">${dayCharmHtml(e.type === 'day_treasure' ? (e.details?.icon || '🎁') : '✨')} ${escapeHtml(e.details?.title || 'Quest Event')}</span>`),
            ].filter(Boolean).join('');
            const action = isMine
                ? lessonActionsHtml(c, dateString)
                : `<div class="schedule-lesson-foreign"><i class="fas fa-chalkboard-user" aria-hidden="true"></i> ${escapeHtml(c.createdBy?.name || 'Another teacher')}</div>`;
            return `
                <article data-tone="${escapeHtml(String(color.bg || '').replace(/^bg-|-100$/g, ''))}" class="schedule-lesson-card${isMine ? ' schedule-lesson-card--mine' : ''}${phase ? ` schedule-lesson-card--${phase}` : ''}${c.makeupFor ? ' schedule-lesson-card--makeup' : ''}">
                    <div class="schedule-lesson-card__time-col">
                        <strong>${escapeHtml(c.timeStart || '—')}</strong>
                        <span>${escapeHtml(c.timeEnd || '')}</span>
                        ${length ? `<em>${escapeHtml(length)}</em>` : ''}
                    </div>
                    <div class="schedule-lesson-card__main">
                        <div class="schedule-lesson-card__logo">${escapeHtml(c.logo || '🏫')}</div>
                        <div class="schedule-lesson-card__copy">
                            <h4 class="schedule-lesson-card__name">${escapeHtml(c.name)} ${phaseTag}</h4>
                            ${extras ? `<div class="schedule-lesson-card__tags">${extras}</div>` : ''}
                        </div>
                    </div>
                    ${action}
                </article>`;
        };
        listEl.innerHTML = `
            ${mine.length ? `<p class="schedule-group-label"><i class="fas fa-user" aria-hidden="true"></i> Your lessons</p>${mine.map(c => card(c, true)).join('')}` : ''}
            ${others.length ? `<p class="schedule-group-label schedule-group-label--others"><i class="fas fa-school" aria-hidden="true"></i> Elsewhere in the school</p>${others.map(c => card(c, false)).join('')}` : ''}
            ${cancelledHtml}`;

        const starts = classesOnDay.map(c => c.timeStart).filter(Boolean).sort();
        const ends = classesOnDay.map(c => c.timeEnd).filter(Boolean).sort();
        if (summaryEl) {
            summaryEl.innerHTML = `
                ${starts.length ? `<span><i class="fas fa-clock" aria-hidden="true"></i> ${escapeHtml(starts[0])}–${escapeHtml(ends[ends.length - 1] || '')}</span>` : ''}`;
        }
    }

    const scheduledIds = classesOnDay.map(c => c.id);
    const availableToAdd = state.get('allTeachersClasses').filter(c => !scheduledIds.includes(c.id));
    const previousChoice = selectEl.value;
    selectEl.innerHTML = availableToAdd.map(c => `<option value="${escapeHtml(c.id)}" data-logo="${escapeHtml(c.logo || '🏫')}">${escapeHtml(c.name)}</option>`).join('');
    if (previousChoice && availableToAdd.some(c => c.id === previousChoice)) selectEl.value = previousChoice;
    if (selectEl.options.length && !selectEl.value) selectEl.options[0].selected = true;
    document.getElementById('add-onetime-lesson-btn').disabled = availableToAdd.length === 0;
    const makeupBtn = document.getElementById('add-makeup-lesson-btn');
    if (makeupBtn) makeupBtn.disabled = availableToAdd.length === 0;
    renderOnetimeLessonChips();

    listEl.querySelectorAll('.cancel-lesson-btn, [data-lesson-change]').forEach(btn => {
        // Moving a make-up opens the lesson it makes up, so the link between the two stays.
        btn.onclick = () => openLessonChangeSlip({ classId: btn.dataset.classId, missedDate: btn.dataset.makeupFor || dateString });
    });
    listEl.querySelectorAll('[data-lesson-remove]').forEach(btn => {
        btn.onclick = () => cancelOneTimeLesson(btn, dateString);
    });
}

/** Would the class meet on this day without its one-time lesson? */
function meetsAnyway(classId, dateString) {
    const overrides = (state.get('allScheduleOverrides') || []).filter((o) => !(o.classId === classId && o.date === dateString));
    return utils.getClassesOnDay(dateString, state.get('allSchoolClasses') || [], overrides,
        state.get('teacherSettings')?.schoolYearSettings?.classEndDates || {}).some((c) => c.id === classId);
}

/**
 * What you can do with one of your lessons. A lesson of the timetable still to come is moved or
 * called off; one whose time has come may not have happened. An extra lesson was added by hand,
 * so a small x takes it off; a make-up can also move to another day.
 */
function lessonActionsHtml(c, dateString) {
    const id = escapeHtml(c.id);
    const change = describeLessonChange(c.id, dateString, state.get('allScheduleOverrides') || []);
    const button = (icon, label, tip, data = '') => `<button type="button" class="cancel-lesson-btn schedule-lesson-cancel${data ? ' schedule-lesson-cancel--move' : ''}" data-class-id="${id}"${data} title="${escapeHtml(tip)}" aria-label="${escapeHtml(`${label}: ${c.name}`)}">
        <i class="fas ${icon}" aria-hidden="true"></i><span>${label}</span></button>`;
    const isMakeup = change?.kind === 'makeup';
    if (isMakeup || (change?.kind === 'extra' && !meetsAnyway(c.id, dateString))) {
        const what = isMakeup ? 'Cancel this make-up' : 'Cancel this extra lesson';
        return `<div class="schedule-lesson-actions">
            ${isMakeup ? button('fa-calendar-day', 'Move', 'Move this make-up to another day', ` data-makeup-for="${escapeHtml(change.makeupFor)}"`) : ''}
            <button type="button" class="schedule-lesson-x" data-lesson-remove="${isMakeup ? 'makeup' : 'extra'}" data-class-id="${id}" title="${what}" aria-label="${escapeHtml(`${what}: ${c.name}`)}"><i class="fas fa-xmark" aria-hidden="true"></i></button>
        </div>`;
    }
    return isLessonAhead(dateString, c.timeStart)
        ? button('fa-calendar-day', "Can't make it?", 'Move this lesson to another day, or call it off')
        : button('fa-calendar-xmark', "Didn't happen", "This lesson didn't happen: mark it and book a make-up");
}

/** The small x: off at once with an Undo, unless stars or absences are already written for that lesson. */
async function cancelOneTimeLesson(btn, dateString) {
    const classId = btn.dataset.classId;
    btn.disabled = true;
    try {
        const { marksOnLesson, removeOneTimeLesson } = await import('../../db/actions/lessonChanges.js');
        const remove = () => removeOneTimeLesson(classId, dateString).then((ok) => { if (!ok) btn.disabled = false; }).catch(failed);
        const { stars, absences } = marksOnLesson(classId, dateString);
        if (!stars && !absences) { await remove(); return; }
        btn.disabled = false;
        const written = [
            stars ? `${stars} star award${stars === 1 ? '' : 's'}, which will stay in the log` : '',
            absences ? `${absences} absence mark${absences === 1 ? '' : 's'}, which will be cleared` : '',
        ].filter(Boolean).join(', and ');
        showModal('Cancel this lesson?', `<p>${escapeHtml(lessonDayLabel(dateString))} already has ${escapeHtml(written)}.</p>`, remove, 'Cancel the lesson', 'Keep it');
    } catch (error) {
        failed(error);
    }
    function failed(error) {
        console.error('Cancelling the one-time lesson failed:', error);
        btn.disabled = false;
        showToast('Could not cancel the lesson. Try again.', 'error');
    }
}

/** Lazy: the Lesson Change slip (ui/modals/lessonChange.js). */
export function openLessonChangeSlip(options) {
    return import('./lessonChange.js').then((m) => m.openLessonChange(options)).catch((error) => {
        console.error('Lesson change slip failed to open', error);
    });
}

/** A small tag on a lesson card: a make-up, or an extra lesson. */
function lessonChangeTag(classId, dateString) {
    const change = describeLessonChange(classId, dateString, state.get('allScheduleOverrides') || []);
    if (change?.kind === 'makeup') return makeupTagHtml(change.makeupFor, { on: dateString });
    if (change?.kind === 'extra') return extraTagHtml();
    return '';
}

/** Your lessons that didn't (or won't) happen on this day: torn tickets with their route to the make-up. */
function cancelledLessonsHtml(dateString) {
    const overrides = state.get('allScheduleOverrides') || [];
    const mine = state.get('allTeachersClasses') || [];
    const rows = mine.map((c) => ({ c, change: describeLessonChange(c.id, dateString, overrides) })).filter((r) => r.change?.kind === 'cancelled');
    if (!rows.length) return '';
    const ahead = ({ c }) => isLessonAhead(dateString, c.timeStart);
    return `<p class="schedule-group-label schedule-group-label--cancelled"><i class="fas fa-calendar-xmark" aria-hidden="true"></i> ${rows.every(ahead) ? 'Called off' : "Didn't happen"}</p>
        ${rows.map(({ c, change }) => {
            const time = change.makeup ? [change.makeup.timeStart || c.timeStart, change.makeup.timeEnd || c.timeEnd].filter(Boolean).join('–') : '';
            const school = change.reason === 'school';
            return `<article class="lcx-ticket">
                <div class="lcx-ticket__time"><strong>${escapeHtml(c.timeStart || '—')}</strong><span>${escapeHtml(c.timeEnd || '')}</span></div>
                <span class="lcx-ticket__logo" aria-hidden="true">${escapeHtml(c.logo || '🏫')}</span>
                <div class="lcx-ticket__body">
                    <h4 class="lcx-ticket__name">${escapeHtml(c.name)}</h4>
                    ${lessonReasonHtml(change.reason, { ahead: ahead({ c }) })}
                    ${lessonRouteHtml({ from: dateString, to: change.makeupDate, time, school })}
                </div>
                ${noLessonStampHtml('No lesson')}
                <button type="button" class="lcx-ticket__btn${change.makeupDate || school ? '' : ' lcx-ticket__btn--go'}" data-lesson-change="edit" data-class-id="${escapeHtml(c.id)}" title="Change the reason, book or move the make-up, or restore the lesson">
                    <i class="${change.makeupDate || school ? 'fas fa-pen' : 'aw-charm aw-charm--makeup'}" aria-hidden="true"></i><span>${change.makeupDate || school ? 'Edit' : 'Make it up'}</span>
                </button>
            </article>`;
        }).join('')}`;
}

function completionBonusField(value = 1) {
    return `
        <div class="quest-event-field">
            <span class="quest-event-field__label">Completion bonus (Stars per student)</span>
            <input type="hidden" id="quest-completion-bonus" value="${value}" min="0.5" max="2" step="0.5" required>
            <div class="quest-event-star-picks">
                ${STAR_BONUSES.map((bonus) => `
                    <button type="button" class="quest-event-star-pick${bonus === value ? ' quest-event-star-pick--selected' : ''}" data-star-bonus="${bonus}" aria-pressed="${bonus === value ? 'true' : 'false'}">${bonus} ⭐</button>
                `).join('')}
            </div>
        </div>
    `;
}

function goalTargetField(label, min = 1, max = 30, value = 10) {
    return `
        <div class="quest-event-field">
            <label for="quest-goal-target">${escapeHtml(label)}</label>
            <input type="number" id="quest-goal-target" value="${value}" min="${min}" max="${max}" required>
        </div>
    `;
}

function presentationFields() {
    return `
        <div class="quest-event-field">
            <label for="quest-instructions">Instructions</label>
            <textarea id="quest-instructions" maxlength="500" rows="2" placeholder="How the class will play this quest in the room"></textarea>
        </div>
        <div class="quest-event-field">
            <label for="quest-prompt">Projector prompt (optional)</label>
            <textarea id="quest-prompt" maxlength="160" rows="2" placeholder="At most 160 characters"></textarea>
            <label class="quest-event-toggle">
                <input id="quest-show-prompt" type="checkbox">
                Show prompt on projector
            </label>
        </div>
    `;
}

export function renderQuestEventDetails() {
    const type = document.getElementById('quest-event-type')?.value || '';
    const container = document.getElementById('quest-event-details-container');
    const insight = document.getElementById('quest-event-description');
    if (!container) return;

    applyQuestEventClassScope(type);

    document.querySelectorAll('.quest-event-type-card').forEach((card) => {
        const on = card.dataset.questType === type;
        card.classList.toggle('quest-event-type-card--selected', on);
        card.setAttribute('aria-pressed', on ? 'true' : 'false');
    });

    if (insight) {
        const copy = QUEST_EVENT_INSIGHTS[type];
        insight.classList.toggle('hidden', !copy);
        insight.innerHTML = copy
            ? `<span class="quest-event-insight__label">${escapeHtml(type)}</span><p>${escapeHtml(copy)}</p>`
            : '';
    }

    let html;
    switch(type) {
        case 'Vocabulary Vault':
        case 'Grammar Guardians': {
            const normalized = normalizeQuestType(type);
            const def = QUEST_DEFINITIONS[normalized];
            html = goalTargetField(`Goal target (${def.unit})`, def.minTarget, def.maxTarget, def.defaultTarget) + completionBonusField() + presentationFields();
            break;
        }
        case 'Day Treasure':
            html = '';
            break;
        case 'The Unbroken Chain':
        case 'The Scribe\'s Sketch':
        case 'Five-Sentence Saga':
            html = completionBonusField() + presentationFields();
            break;
        case 'Reason Bonus Day':
            html = `
                <div class="quest-event-field">
                    <span class="quest-event-field__label">Bonus virtue</span>
                    <select id="quest-event-reason" class="quest-event-native" required>
                        ${VIRTUE_OPTIONS.map((item) => `<option value="${item.value}">${item.label}</option>`).join('')}
                    </select>
                    <div class="quest-event-virtue-picks">
                        ${VIRTUE_OPTIONS.map((item, index) => `
                            <button type="button" class="quest-event-virtue-pick${index === 0 ? ' quest-event-virtue-pick--selected' : ''}" data-virtue="${item.value}" aria-pressed="${index === 0 ? 'true' : 'false'}">${powerIconHtml(item.value)}${item.label}</button>
                        `).join('')}
                    </div>
                </div>`;
            break;
        default:
            html = '';
            break;
    }
    container.innerHTML = html;
}
