// /ui/tabs/log.js
import { heroFaceAttr } from '../core/heroFace.mjs';
import * as state from '../../state.js';
import * as utils from '../../utils.js';
import { quietly } from '../../utils/runtimeMetrics.js';
import { canUseFeature } from '../../utils/subscription.js';
import { getLogTabCopy } from '../../config/tiers/features.js';
import { syncHeaderClassSelector } from '../headerClassSelector.js';
import { getLeaderboardEffectiveLeague } from '../../state.js';
import { getQuestLeagueDefinition } from '../../constants.js';
import '../../styles/quest_header.css';
import { chevron, setQuestHeaderLeague } from './questHeader.mjs';
import { renderLearnedTodayHtml } from '../../features/learnedToday.js';
import { pageTurn, patchList, trailPath, trailStops } from './diaryBook.mjs';
import { restWhenCovered } from '../../utils/restWhenCovered.mjs';
import { alsoToday, diaryEvidence, WORD_KINDS } from '../../features/diaryWords.mjs';
import { classNames, diaryTextHtml } from '../../features/diaryPageText.mjs';
import { bindDiaryText, wakeDiaryText } from '../diaryPageLive.js';
import { mountCampfireEntry } from '../../features/campfireEntry.js';
import { getCrownControlState, isAwaitingAdventurePage } from '../../features/adventurePageCore.mjs';

function classHasAwardedStarsToday(classId) {
    if (!classId) return false;
    const studentsInClass = state.get('allStudents').filter(s => s.classId === classId);
    if (studentsInClass.length === 0) return false;
    const todaysStars = state.get('todaysStars') || {};
    return studentsInClass.some(s => (Number(todaysStars[s.id]?.stars) || 0) > 0);
}

function inferAdventureLogEntryMode(log) {
    const explicitMode = String(log?.entryMode || '').toLowerCase();
    if (explicitMode === 'manual' || explicitMode === 'ai') return explicitMode;
    return (log?.imageUrl || log?.imageBase64) ? 'ai' : 'manual';
}

function canEditAdventureLog(log) {
    const entryMode = inferAdventureLogEntryMode(log);
    return log?.createdBy?.uid === state.get('currentUserId') && log.schoolYearKey === state.getActiveSchoolYearKey()
        && (canUseFeature('eliteAI') || (entryMode === 'manual' && canUseFeature('adventureLog')));
}

function escapeDiaryHtml(value) {
    return String(value ?? '')
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;');
}

function getAdventureLogGenerationBadge(log) {
    const status = String(log?.generationStatus || '').toLowerCase();
    if (!status || status === 'ready') return '';

    const statusMap = {
        generating: { label: 'Being written', icon: 'fa-feather-alt', tone: 'ink' },
        retrying: { label: 'Rewriting', icon: 'fa-rotate', tone: 'amber' },
        pending: { label: 'Waiting for the Chronicler', icon: 'fa-hourglass-half', tone: 'violet' },
        failed: { label: 'Needs a retry', icon: 'fa-triangle-exclamation', tone: 'rose' }
    };
    const meta = statusMap[status] || statusMap.pending;
    return `<span class="diary-stamp diary-stamp--${meta.tone}"><i class="fas ${meta.icon}" aria-hidden="true"></i>${meta.label}</span>`;
}

function shouldShowAdventureLogRetry(log) {
    const entryMode = inferAdventureLogEntryMode(log);
    if (entryMode !== 'ai') return false;
    const status = String(log?.generationStatus || '').toLowerCase();
    return status === 'pending' || status === 'failed';
}

function findHeroStudent(log) {
    const students = state.get('allStudents') || [];
    if (log?.heroStudentId) {
        const byId = students.find((s) => s.id === log.heroStudentId);
        if (byId) return byId;
    }
    const heroName = String(log?.hero || '').trim().toLowerCase();
    if (!heroName) return null;
    return students.find((s) => s.classId === log.classId && String(s.name || '').trim().toLowerCase() === heroName) || null;
}

function heroFaceHtml(student) {
    return student?.avatar
        ? `<img src="${escapeDiaryHtml(student.avatar)}" alt="" class="diary-hero__img" loading="lazy" decoding="async">`
        : `<span${heroFaceAttr(student?.id)} class="diary-hero__initial">${student ? escapeDiaryHtml(String(student.name || '?').trim().charAt(0).toUpperCase()) : '<i class="fas fa-users"></i>'}</span>`;
}

/** Under the day's picture: the hero's face in a laurel wreath, a ribbon and the name. */
function renderHeroMedal(log) {
    const heroLabel = escapeDiaryHtml(log.hero || 'The Class Team');
    return `
        <div class="diary-hero">
            <span class="diary-hero__medal"><span class="diary-hero__face">${heroFaceHtml(findHeroStudent(log))}</span><i class="fas fa-crown diary-hero__crown" aria-hidden="true"></i></span>
            <span class="diary-hero__text">
                <span class="diary-hero__ribbon">Hero of the Day</span>
                <span class="diary-hero__name">${heroLabel}</span>
            </span>
        </div>`;
}

function renderDiaryArtwork(log, entryMode) {
    const imageSrc = log.imageUrl || log.imageBase64 || '';
    if (imageSrc) {
        return `
            <figure class="diary-image-container diary-polaroid">
                <span class="diary-tape diary-tape--tl" aria-hidden="true"></span>
                <span class="diary-tape diary-tape--br" aria-hidden="true"></span>
                <img src="${escapeDiaryHtml(imageSrc)}" alt="Picture for ${escapeDiaryHtml((log.keywords || []).join(', ') || log.title || 'this day')}" class="diary-image" loading="lazy" decoding="async">
                <figcaption class="diary-polaroid__caption">${escapeDiaryHtml(log.title || 'Our day')}</figcaption>
            </figure>
            ${renderHeroMedal(log)}`;
    }

    const status = String(log?.generationStatus || '').toLowerCase();
    const isWaitingOnAi = entryMode === 'ai' && status && status !== 'ready' && status !== 'failed';
    const icon = entryMode === 'manual'
        ? 'fa-pen-fancy'
        : isWaitingOnAi
            ? 'fa-feather-alt diary-doodle__icon--writing'
            : status === 'failed'
                ? 'fa-hourglass-end'
                : 'fa-paintbrush';
    const artworkStatus = String(log.artworkStatus || '');
    const helperCopy = artworkStatus === 'removed'
        ? 'This page has no picture. Add one in Edit.'
        : artworkStatus === 'failed'
            ? 'The picture did not finish. Retry it or upload your own in Edit.'
        : artworkStatus === 'generating'
            ? 'A picture is being painted for this page.'
        : entryMode === 'manual'
        ? 'Written by hand by the teacher.'
        : status === 'retrying'
            ? 'The Chronicler is trying another route now.'
            : status === 'pending'
                ? 'Saved safely. The Chronicler will retry on its own.'
                : status === 'failed'
                    ? 'The picture did not finish. Use Retry below.'
                    : isWaitingOnAi
                        ? 'The Chronicler is writing and painting this page.'
                        : '';
    // A page without a picture shows its hero, framed like the other photographs: the frame is the hero's badge.
    if (!isWaitingOnAi && artworkStatus !== 'generating') {
        const news = entryMode === 'manual' && !['removed', 'failed'].includes(artworkStatus) ? '' : helperCopy;
        return `
        <figure class="diary-image-container diary-polaroid diary-polaroid--hero">
            <span class="diary-tape diary-tape--tl" aria-hidden="true"></span>
            <span class="diary-tape diary-tape--br" aria-hidden="true"></span>
            <div class="diary-portrait" aria-hidden="true">
                <span class="diary-portrait__face">${heroFaceHtml(findHeroStudent(log))}</span>
                <i class="fas fa-crown diary-portrait__crown"></i>
            </div>
            <figcaption class="diary-portrait__plate">
                <span class="diary-hero__ribbon">Hero of the Day</span>
                <span class="diary-hero__name">${escapeDiaryHtml(log.hero || 'The Class Team')}</span>
            </figcaption>
            ${news ? `<p class="diary-portrait__news">${news}</p>` : ''}
        </figure>`;
    }
    return `
        <figure class="diary-image-container diary-doodle ${isWaitingOnAi ? 'is-waiting' : ''}">
            <span class="diary-tape diary-tape--tl" aria-hidden="true"></span>
            <div class="diary-doodle__art" aria-hidden="true">
                <i class="fas ${icon}"></i>
            </div>
            <figcaption class="diary-doodle__caption">${helperCopy}</figcaption>
        </figure>
        ${renderHeroMedal(log)}`;
}

/** The header's two plates: whose diary this is, and how many pages the open month has. */
function paintDiaryHead(pages) {
    const cls = (state.get('allSchoolClasses') || []).find((c) => c.id === state.get('globalSelectedClassId'));
    const put = (id, text) => {
        const el = document.getElementById(id);
        if (el && el.textContent !== text) el.textContent = text;
    };
    put('diary-head-logo', cls?.logo || '📖');
    put('diary-head-class', cls?.name || 'No class yet');
    put('diary-head-month-name', formatMonthKey(document.getElementById('adventure-log-month-filter')?.value) || 'This month');
    put('diary-head-pages', pages ? `${pages} ${pages === 1 ? 'page' : 'pages'}` : 'No pages yet');
    // Plans without the diary have no pages to count.
    document.getElementById('diary-head-month')?.classList.toggle('hidden', !canUseFeature('adventureLog'));
}

function renderDiaryMonthStats(logs) {
    const statsEl = document.getElementById('adventure-log-month-stats');
    if (!statsEl) return;
    const list = Array.isArray(logs) ? logs : [];
    const heroes = new Set(list.map((log) => String(log.hero || '').trim()).filter((name) => name && name !== 'The Class Team'));
    const words = new Set(list.flatMap((log) => log.learnedToday?.words || []).map((w) => String(w).trim().toLowerCase()).filter(Boolean));
    const notes = list.filter((log) => String(log.note || '').trim()).length;
    const stat = (value, label, icon) => `<span class="al-desk-stat"><i class="fas ${icon}" aria-hidden="true"></i><strong>${value}</strong> ${label}</span>`;
    paintDiaryHead(list.length);
    statsEl.innerHTML = [
        stat(heroes.size, heroes.size === 1 ? 'hero crowned' : 'heroes crowned', 'fa-crown'),
        stat(words.size, words.size === 1 ? 'new word' : 'new words', 'fa-spell-check'),
        stat(notes, notes === 1 ? 'teacher note' : 'teacher notes', 'fa-sticky-note')
    ].join('');
}

/** The month's trail on the left page: one stop per page, the hero's face on it; a tap opens the page. */
function renderDiaryTrail(logs) {
    const trailEl = document.getElementById('adventure-log-trail');
    if (!trailEl) return;
    const stops = trailStops(canUseFeature('adventureLog') ? logs : [], (log) => Number(utils.parseFlexibleDate(log.date)) || 0);
    const today = utils.getTodayDateString();
    const html = `<svg class="al-trail__line" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><path d="${trailPath()}" vector-effect="non-scaling-stroke"/></svg>` +
        stops.map(({ log, x, y }, i) => {
            const date = utils.parseFlexibleDate(log.date);
            const day = date && !Number.isNaN(date.getTime()) ? date.toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' }) : log.date;
            const label = escapeDiaryHtml(`${day} · ${log.hero || 'The Class Team'}${isAwaitingAdventurePage(log) ? ' · blank page' : ''}`);
            return `<button type="button" class="al-stop${log.date === today ? ' is-today' : ''}${isAwaitingAdventurePage(log) ? ' is-blank' : ''}" data-trail-log="${escapeDiaryHtml(log.id)}" style="--x:${x}%;--y:${y}%;--i:${i}" title="${label}" aria-label="${label}"><span class="al-stop__face">${heroFaceHtml(findHeroStudent(log))}</span><b class="al-stop__day">${date?.getDate?.() || ''}</b></button>`;
        }).join('');
    if (trailEl.__html !== html) {
        trailEl.classList.toggle('is-long', stops.length > 7);
        trailEl.innerHTML = html;
        trailEl.__html = html;
    }
    if (!trailEl.dataset.bound) {
        trailEl.dataset.bound = '1';
        trailEl.addEventListener('click', (event) => {
            const stop = event.target.closest('[data-trail-log]');
            if (stop) focusDiaryPage(stop.dataset.trailLog);
        });
    }
}

/** One leaf turns when another month is opened: forward for a later month, back for an earlier one. */
let shownMonth = '';
function turnDiaryLeaf(month) {
    const way = pageTurn(shownMonth, month);
    shownMonth = month;
    const page = document.querySelector('#adventure-log-tab .al-desk-page');
    if (!way || !page) return;
    page.classList.remove('is-turning', 'is-turning-back');
    void page.offsetWidth;
    page.classList.add(way > 0 ? 'is-turning' : 'is-turning-back');
}

function dateStampHtml(date) {
    return `<span class="diary-datestamp__wd">${date ? date.toLocaleDateString('en-GB', { weekday: 'short' }) : ''}</span>
                    <span class="diary-datestamp__day">${date ? date.getDate() : '?'}</span>
                    <span class="diary-datestamp__mon">${date ? date.toLocaleDateString('en-GB', { month: 'short' }) : ''}</span>`;
}

function formatMonthKey(monthKey, style = 'long') {
    const [m, y] = String(monthKey || '').split('-').map(Number);
    if (!m || !y) return '';
    const d = new Date(y, m - 1, 1);
    return style === 'long'
        ? d.toLocaleString('en-GB', { month: 'long', year: 'numeric' })
        : d.toLocaleString('en-GB', { month: 'short' });
}

function syncDiaryMonthTabs() {
    const monthFilter = document.getElementById('adventure-log-month-filter');
    const tabsEl = document.getElementById('adventure-log-month-tabs');
    const nameEl = document.getElementById('adventure-log-month-name');
    if (!monthFilter) return;
    const current = monthFilter.value;
    turnDiaryLeaf(current);
    if (nameEl) nameEl.textContent = formatMonthKey(current, 'long') || ' ';
    if (!tabsEl) return;
    tabsEl.querySelectorAll('.al-month-tab').forEach((tab) => {
        const active = tab.dataset.month === current;
        tab.classList.toggle('is-active', active);
        tab.setAttribute('aria-selected', active ? 'true' : 'false');
        tab.tabIndex = active ? 0 : -1;
        // Slide only the row of tabs: scrollIntoView would also pull the whole page back up on every refresh.
        if (!active) return;
        const row = tabsEl.getBoundingClientRect(), at = tab.getBoundingClientRect();
        if (at.left < row.left) tabsEl.scrollLeft -= row.left - at.left;
        else if (at.right > row.right) tabsEl.scrollLeft += at.right - row.right;
    });
}

function renderDiaryMonthTabs(monthKeys, currentMonth) {
    const tabsEl = document.getElementById('adventure-log-month-tabs');
    const monthFilter = document.getElementById('adventure-log-month-filter');
    if (!tabsEl || !monthFilter) return;
    // Oldest on the left, like divider tabs along the edge of the diary.
    const ordered = [...monthKeys].reverse();
    const tabsHtml = ordered.map((monthKey, index) => {
        const [m, y] = monthKey.split('-').map(Number);
        const prevYear = index > 0 ? Number(ordered[index - 1].split('-')[1]) : null;
        const showYear = index === 0 || prevYear !== y || m === 1;
        const isNow = monthKey === currentMonth;
        return `<button type="button" role="tab" class="al-month-tab al-month-tab--c${index % 5}" data-month="${monthKey}" aria-selected="false" title="${formatMonthKey(monthKey, 'long')}">
                <span class="al-month-tab__name">${formatMonthKey(monthKey, 'short')}</span>
                ${showYear ? `<span class="al-month-tab__year">${y}</span>` : ''}
                ${isNow ? '<span class="al-month-tab__now">now</span>' : ''}
            </button>`;
    }).join('');
    if (tabsEl.__html !== tabsHtml) { tabsEl.innerHTML = tabsHtml; tabsEl.__html = tabsHtml; }
    if (!tabsEl.dataset.bound) {
        tabsEl.dataset.bound = '1';
        tabsEl.addEventListener('click', (event) => {
            const tab = event.target.closest('.al-month-tab');
            if (!tab || tab.dataset.month === monthFilter.value) return;
            monthFilter.value = tab.dataset.month;
            monthFilter.dispatchEvent(new Event('change', { bubbles: true }));
            syncDiaryMonthTabs();
        });
        tabsEl.addEventListener('keydown', (event) => {
            if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
            const tabs = [...tabsEl.querySelectorAll('.al-month-tab')];
            const index = tabs.findIndex((tab) => tab.classList.contains('is-active'));
            const next = tabs[index + (event.key === 'ArrowRight' ? 1 : -1)];
            if (!next) return;
            event.preventDefault();
            next.click();
            next.focus();
        });
    }
}

function startOfLocalDay(date) {
    const d = new Date(date);
    d.setHours(0, 0, 0, 0);
    return d;
}

function describeDaysAgo(date) {
    const days = Math.round((startOfLocalDay(new Date()) - startOfLocalDay(date)) / 86400000);
    if (days <= 0) return 'today';
    if (days === 1) return 'yesterday';
    if (days < 7) return `${days} days ago`;
    return date.toLocaleDateString('en-GB', { day: 'numeric', month: 'short' });
}

/** Latest Quest Board entry this teacher set for the class (same pick as the Quest Board modal). */
function getLatestQuestAssignment(classId) {
    const me = state.get('currentUserId');
    return (state.get('allQuestAssignments') || [])
        .filter((item) => item.classId === classId && (!item.createdBy?.uid || item.createdBy.uid === me))
        .sort((a, b) => (b.createdAt?.seconds || 0) - (a.createdAt?.seconds || 0))[0] || null;
}

function questBoardStatusHtml(classId) {
    if (!classId) return 'Homework and tests';
    const latest = getLatestQuestAssignment(classId);
    if (!latest) return 'Nothing set for the next lesson yet';

    const parts = [];
    const setAt = latest.createdAt?.seconds ? new Date(latest.createdAt.seconds * 1000) : null;
    if (setAt) parts.push(`Set ${escapeDiaryHtml(describeDaysAgo(setAt))}`);

    const testDate = latest.testData?.date ? utils.parseFlexibleDate(latest.testData.date) : null;
    const chip = testDate instanceof Date && !Number.isNaN(testDate.getTime()) && startOfLocalDay(testDate) >= startOfLocalDay(new Date())
        ? `<span class="al-tool__chip" title="${escapeDiaryHtml(latest.testData.title || 'Test')}">📝 Test ${escapeDiaryHtml(testDate.toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' }))}</span>`
        : '';
    return `${chip}${parts.join(' · ') || 'Homework and tests for the next lesson'}`;
}

function attendanceStatusText(classId) {
    if (!classId) return 'Who was there';
    const today = utils.getTodayDateString();
    const away = (state.get('allAttendanceRecords') || []).filter((record) => record.classId === classId && utils.datesMatch(record.date, today)).length;
    if (away > 0) return `${away} ${away === 1 ? 'hero is' : 'heroes are'} away today`;
    return 'No one marked away today';
}

/** Refresh just the class tools (live Quest Board / attendance changes) without re-rendering the diary. */
export function refreshAdventureLogClassTools() {
    const tab = document.getElementById('adventure-log-tab');
    if (!tab || tab.classList.contains('hidden')) return;
    renderClassTools(state.get('globalSelectedClassId'), canUseFeature('advancedAttendance'));
}

/** Quest Board + Attendance: in-page class tools, two of the three cards on the right page. */
function renderClassTools(classId, hasAdvancedAttendance) {
    const toolsEl = document.querySelector('#adventure-log-tab .al-tools');
    const boardBtn = document.getElementById('quest-assignment-btn');
    const registerBtn = document.getElementById('attendance-chronicle-btn');
    if (!toolsEl) return;

    if (boardBtn) {
        boardBtn.disabled = !classId;
        const status = document.getElementById('quest-assignment-btn-status');
        // The card says when it was set; the words themselves are one hover (or one tap) away.
        boardBtn.title = String((classId && getLatestQuestAssignment(classId)?.text) || '').replace(/\s+/g, ' ').trim();
        if (status) status.innerHTML = questBoardStatusHtml(classId);
    }
    if (registerBtn) {
        registerBtn.hidden = !hasAdvancedAttendance;
        registerBtn.disabled = !classId;
        const status = document.getElementById('attendance-chronicle-btn-status');
        if (status) status.textContent = attendanceStatusText(classId);
    }
}

function isOwnActiveLog(log) {
    return log?.createdBy?.uid === state.get('currentUserId') && log.schoolYearKey === state.getActiveSchoolYearKey();
}

let warmedShowFor = '';
/** The crown can be pressed any moment now: its show gets ready in a quiet one, so that it opens complete. */
function warmHeroShow(classId) {
    if (warmedShowFor === classId || document.getElementById('adventure-log-tab')?.classList.contains('hidden')) return;
    warmedShowFor = classId;
    const count = (state.get('allStudents') || []).filter((s) => s.classId === classId).length;
    const warm = () => import('../modals/heroOfDayReveal.js')
        .then((m) => m.warmHeroOfDayShow({ classId, count }))
        .catch(quietly('ui/tabs/log.js'));
    if (window.requestIdleCallback) requestIdleCallback(warm, { timeout: 4000 });
    else setTimeout(warm, 1200);
}

/**
 * The diary's main button + hint: Crown Today's Hero → Write Today's Page → Open Today's Page.
 * Runs on every tab render and every adventure_logs snapshot.
 */
export function syncAdventureLogTodayControls() {
    const logBtn = document.getElementById('log-adventure-btn');
    const hintEl = document.getElementById('adventure-log-today-hint');
    const hasAdventureLog = canUseFeature('adventureLog');
    const classVal = state.get('globalSelectedClassId');
    const todayLog = classVal
        ? (state.get('allAdventureLogs') || []).find((log) => log.classId === classVal && log.date === utils.getTodayDateString()) || null
        : null;
    const control = getCrownControlState({
        classId: classVal,
        hasStarsToday: classHasAwardedStarsToday(classVal),
        todayLog,
        canWrite: !todayLog || isOwnActiveLog(todayLog)
    });
    if (logBtn) {
        logBtn.style.display = hasAdventureLog ? '' : 'none';
        if (logBtn.dataset.busy !== '1') {
            logBtn.disabled = control.disabled;
            logBtn.dataset.mode = control.mode;
            logBtn.innerHTML = `<i class="fas ${control.icon}" aria-hidden="true"></i><span>${control.label}</span>`;
        }
    }
    if (hintEl) hintEl.textContent = hasAdventureLog ? control.hint : '';
    if (hasAdventureLog && control.mode === 'crown' && !control.disabled) warmHeroShow(classVal);
    const now = new Date();
    const stamp = document.getElementById('adventure-log-today-stamp');
    const stampHtml = dateStampHtml(now);
    if (stamp && stamp.__html !== stampHtml) { stamp.innerHTML = stampHtml; stamp.__html = stampHtml; }
    const title = document.getElementById('adventure-log-today-title');
    if (title) title.textContent = `Today, ${now.toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' })}`;
}

/** Scrolls the diary to a page and lets it glow for a moment (used after crowning / writing). */
export function focusDiaryPage(logId) {
    const page = logId ? document.querySelector(`#adventure-log-feed .diary-page[data-log-id="${CSS.escape(logId)}"]`) : null;
    if (!page) return;
    const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    page.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' });
    page.classList.remove('is-spotlit');
    void page.offsetWidth;
    page.classList.add('is-spotlit');
    setTimeout(() => page.classList.remove('is-spotlit'), 2200);
}

/** Opens the month of a page and goes to it (from the Hall of Heroes, which reads the whole year). */
export async function openDiaryPage(logId, month) {
    const monthFilter = document.getElementById('adventure-log-month-filter');
    if (monthFilter && month && monthFilter.value !== month && [...monthFilter.options].some((o) => o.value === month)) {
        monthFilter.value = month;
        state.get('currentLogFilter').month = month;
        await renderAdventureLog();
    }
    focusDiaryPage(logId);
}

export async function renderAdventureLogTab() {
    const monthFilter = document.getElementById('adventure-log-month-filter');

    if (!monthFilter) return;

    restWhenCovered(document.getElementById('adventure-log-tab'));
    const classVal = state.get('globalSelectedClassId');
    mountCampfireEntry(document.querySelector('.al-primary-actions'), classVal);
    state.get('currentLogFilter').classId = classVal;
    const hasAdventureLog = canUseFeature('adventureLog');
    const logCopy = getLogTabCopy(hasAdventureLog);
    const taglineEl = document.getElementById('adventure-log-tagline');
    const upsellEl = document.getElementById('adventure-log-upsell');
    if (taglineEl) taglineEl.textContent = logCopy.tagline;
    if (upsellEl) {
        upsellEl.classList.toggle('hidden', hasAdventureLog);
        const upsellTitle = document.getElementById('adventure-log-upsell-title');
        const upsellBody = document.getElementById('adventure-log-upsell-body');
        if (upsellTitle) upsellTitle.textContent = logCopy.upsellTitle;
        if (upsellBody) upsellBody.textContent = logCopy.upsellBody;
    }
    const hallBtn = document.getElementById('hall-of-heroes-btn');
    const feedEl = document.getElementById('adventure-log-feed');
    const deskEl = document.querySelector('#adventure-log-tab .al-desk');
    const hasAdvancedAttendance = canUseFeature('advancedAttendance');
    
    if (hallBtn) {
        hallBtn.style.display = hasAdventureLog ? '' : 'none';
        hallBtn.disabled = !classVal;
    }
    if (feedEl) feedEl.style.display = hasAdventureLog ? '' : 'none';
    if (deskEl) deskEl.classList.toggle('is-locked', !hasAdventureLog);
    if (monthFilter) monthFilter.style.display = hasAdventureLog ? '' : 'none';
    syncAdventureLogTodayControls();
    
    renderClassTools(classVal, hasAdvancedAttendance);

    const monthVal = monthFilter.value;

    // --- FIX: Generate month list from competition start instead of memory ---
    const availableMonths = [];
    const now = new Date();
    // Start from the first day of the competition start month
    const activeYearStart = state.getActiveSchoolYearStartDate() || now;
    let loopDate = new Date(activeYearStart.getFullYear(), activeYearStart.getMonth(), 1);

    while (loopDate <= now) {
        const month = (loopDate.getMonth() + 1).toString().padStart(2, '0');
        const year = loopDate.getFullYear();
        availableMonths.unshift(`${month}-${year}`); // Newest months first
        loopDate.setMonth(loopDate.getMonth() + 1);
    }

    const currentMonth = utils.getDDMMYYYY(new Date()).substring(3);

    const optionsHtml = availableMonths.map(monthKey => {
        return `<option value="${monthKey}">${formatMonthKey(monthKey, 'long')}</option>`;
    }).join('');
    if (monthFilter.__html !== optionsHtml) { monthFilter.innerHTML = optionsHtml; monthFilter.__html = optionsHtml; }

    monthFilter.value = monthVal || currentMonth;
    state.get('currentLogFilter').month = monthFilter.value;
    renderDiaryMonthTabs(availableMonths, currentMonth);
    syncDiaryMonthTabs();

    await renderAdventureLog();
}

/** A crowned page with no story yet: the hero's portrait, a blank page and the ways to write it. */
function renderAwaitingDiaryEntry(log) {
    const dateObj = utils.parseFlexibleDate(log.date);
    const validDate = dateObj && !isNaN(dateObj.getTime());
    const displayDate = validDate ? dateObj.toLocaleDateString('en-GB', { weekday: 'long', month: 'long', day: 'numeric' }) : escapeDiaryHtml(log.date);
    const isToday = log.date === utils.getTodayDateString();
    const hero = escapeDiaryHtml(log.hero || 'The Class Team');
    const canWrite = isOwnActiveLog(log) && canUseFeature('adventureLog');
    const writeButtons = canWrite ? `
        <div class="diary-awaiting__actions">
            ${canUseFeature('eliteAI') ? `<button type="button" class="log-write-btn diary-awaiting__btn diary-awaiting__btn--auto" data-log-id="${log.id}" data-write-mode="choose"><i class="fas fa-wand-magic-sparkles" aria-hidden="true"></i><span>Auto or Manual</span></button>` : ''}
            <button type="button" class="log-write-btn diary-awaiting__btn diary-awaiting__btn--manual" data-log-id="${log.id}" data-write-mode="manual"><i class="fas fa-feather-alt" aria-hidden="true"></i><span>Write it myself</span></button>
        </div>` : '';
    return `
        <article class="diary-page diary-page--awaiting${isToday ? ' is-today' : ''}" data-log-id="${log.id}" data-entry-mode="awaiting">
            <div class="diary-side diary-side--left">
                <header class="diary-header">
                    <div class="diary-datestamp" aria-hidden="true">${dateStampHtml(validDate ? dateObj : null)}</div>
                    <div class="diary-heading">
                        <p class="diary-date">${isToday ? 'Today · ' : ''}${displayDate}</p>
                        <h3 class="diary-title">${isToday ? 'A page waiting for its story' : 'This page was never written'}</h3>
                        <div class="diary-meta"><span class="diary-stamp diary-stamp--amber"><i class="fas fa-bookmark" aria-hidden="true"></i>Blank page</span></div>
                    </div>
                </header>
                ${renderDiaryArtwork({ ...log, imageUrl: '', imageBase64: '', artworkStatus: '', generationStatus: '' }, 'manual')}
            </div>
            <div class="diary-side diary-side--right">
                <div class="diary-awaiting">
                    <span class="diary-awaiting__quill" aria-hidden="true"><i class="fas fa-feather-alt"></i></span>
                    <p class="diary-awaiting__text">${hero} wears the crown${isToday ? ' today' : ''}. ${canWrite ? 'How shall this page be written?' : 'The story has not been written yet.'}</p>
                    ${writeButtons}
                </div>
                <footer class="diary-footer">
                    <div class="diary-actions">
                        <button type="button" class="log-delete-btn diary-action bubbly-button" data-log-id="${log.id}" title="Remove this page"><i class="fas fa-trash-alt" aria-hidden="true"></i><span>Remove</span></button>
                    </div>
                </footer>
            </div>
        </article>`;
}

function renderDiaryEntry(log) {
    if (isAwaitingAdventurePage(log)) return renderAwaitingDiaryEntry(log);
    const dateObj = utils.parseFlexibleDate(log.date);
    const validDate = dateObj && !isNaN(dateObj.getTime());
    const displayDate = validDate ? dateObj.toLocaleDateString('en-GB', { weekday: 'long', month: 'long', day: 'numeric' }) : escapeDiaryHtml(log.date);
    const isToday = log.date === utils.getTodayDateString();
    const title = escapeDiaryHtml(log.title || 'Daily Chronicle');
    const entryMode = inferAdventureLogEntryMode(log);
    const keywordsHtml = (log.keywords || []).map(kw => `<span class="diary-keyword">#${escapeDiaryHtml(kw)}</span>`).join('');
    const highlightsHtml = (log.highlights || []).slice(0, 4).map((h, i) => `<li class="diary-highlight-chip diary-highlight-chip--${i % 4}">${escapeDiaryHtml(h)}</li>`).join('');
    const league = (state.get('allTeachersClasses') || []).find(c => c.id === log.classId)?.questLevel;
    const totalStars = league === 'Pre-Junior' ? 0 : Number(log.totalStars) || 0;

    // The words that mean something today wear their colour; an old, long page opens with its first lines.
    const evidence = diaryEvidence(log, { early: league === 'Pre-Junior' });
    const storyHtml = diaryTextHtml(log.text, { evidence, names: classNames(state.get('allStudents'), log.classId), tap: true, fold: entryMode === 'ai' });
    const isStory = !['generating', 'retrying', 'pending', 'failed'].includes(String(log.generationStatus || '').toLowerCase());
    const also = isStory ? alsoToday(log, evidence) : [];
    const toolsHtml = isStory && log.text ? `
                    ${also.length ? `<ul class="dt-also" aria-label="Also today"><li class="dt-also__label">Also today:</li>${also.map((a) => `<li style="--dw:${WORD_KINDS[a.kind].ink}"><i class="fas ${WORD_KINDS[a.kind].icon}" aria-hidden="true"></i>${escapeDiaryHtml(a.label)}</li>`).join('')}</ul>` : ''}
                    <div class="dt-tools">
                        ${storyHtml.includes('class="dt-rest"') ? '<button type="button" class="dt-btn dt-more"><i class="fas fa-chevron-down" aria-hidden="true"></i><span>Read more</span></button>' : ''}
                        <button type="button" class="dt-btn dt-read" title="Lights one line at a time, so the class can read it aloud"><i class="fas fa-book-open-reader" aria-hidden="true"></i><span>Read together</span></button>
                    </div>` : '';

    const noteHtml = log.note ? `
        <aside class="diary-note" aria-label="Teacher's note">
            <span class="diary-note__pin" aria-hidden="true"></span>
            <p>${escapeDiaryHtml(log.note)}</p>
            <span class="diary-note-author">${escapeDiaryHtml(log.noteBy || 'the Teacher')}</span>
        </aside>
    ` : '';

    const actionBtn = (cls, icon, label, title) => `<button type="button" class="${cls} diary-action bubbly-button" data-log-id="${log.id}" title="${title}"><i class="fas ${icon}" aria-hidden="true"></i><span>${label}</span></button>`;

    return `
        <article class="diary-page${isToday ? ' is-today' : ''}" data-log-id="${log.id}" data-entry-mode="${entryMode}">
            <div class="diary-side diary-side--left">
                <header class="diary-header">
                    <div class="diary-datestamp" aria-hidden="true">${dateStampHtml(validDate ? dateObj : null)}</div>
                    <div class="diary-heading">
                        <p class="diary-date">${isToday ? 'Today · ' : ''}${displayDate}</p>
                        <h3 class="diary-title">${title}</h3>
                        <div class="diary-meta">
                            ${getAdventureLogGenerationBadge(log)}
                            <span class="diary-meta__item"><i class="fas ${entryMode === 'ai' ? 'fa-wand-magic-sparkles' : 'fa-pen-nib'}" aria-hidden="true"></i>${entryMode === 'ai' ? 'Written by the Chronicler' : 'Written by hand'}</span>
                            ${totalStars ? `<span class="diary-meta__item"><i class="fas fa-star" aria-hidden="true"></i>${totalStars} stars earned</span>` : ''}
                        </div>
                    </div>
                </header>
                ${renderDiaryArtwork(log, entryMode)}
                ${keywordsHtml ? `<div class="diary-keywords">${keywordsHtml}</div>` : ''}
            </div>
            <div class="diary-side diary-side--right">
                <div class="diary-text-content">
                    <p class="diary-text" data-dt="${log.id}:${String(log.text || '').length}">${storyHtml}</p>
                    ${toolsHtml}
                    ${highlightsHtml ? `<ul class="diary-highlights" aria-label="Highlights">${highlightsHtml}</ul>` : ''}
                    ${renderLearnedTodayHtml(log.learnedToday)}
                    ${noteHtml}
                </div>
                <footer class="diary-footer">
                    <div class="diary-actions">
                        ${shouldShowAdventureLogRetry(log) ? actionBtn('log-retry-btn', 'fa-rotate-right', 'Retry', 'Ask the Chronicler to try again') : ''}
                        ${canEditAdventureLog(log) ? actionBtn('log-edit-btn', 'fa-pen', 'Edit', 'Edit this page') : ''}
                        ${actionBtn('log-note-btn', 'fa-sticky-note', log.note ? 'Note' : 'Add note', log.note ? 'Edit your note' : 'Add a note')}
                        ${actionBtn('log-delete-btn', 'fa-trash-alt', 'Remove', 'Remove this page')}
                    </div>
                </footer>
            </div>
        </article>`;
}

function renderDiaryEmptyPage(icon, title, body) {
    return `
        <div class="diary-page empty">
            <div class="diary-empty">
                <span class="diary-empty__icon" aria-hidden="true"><i class="fas ${icon}"></i></span>
                <p class="diary-empty__title">${title}</p>
                ${body ? `<p class="diary-empty__body">${body}</p>` : ''}
            </div>
        </div>`;
}

export async function renderAdventureLog() {
    const feed = document.getElementById('adventure-log-feed');
    if (!feed) return;

    const currentLogFilter = state.get('currentLogFilter');
    syncDiaryMonthTabs();
    syncAdventureLogTodayControls();

    if (!currentLogFilter.classId) {
        renderDiaryMonthStats([]);
        renderDiaryTrail([]);
        feed.innerHTML = renderDiaryEmptyPage('fa-book', 'Choose a class', 'Pick a class from the header to open its diary.');
        return;
    }

    // --- FIX: ON-DEMAND FETCHING FOR HISTORICAL LOGS ---
    let logsForClass = [];
    const wanted = { classId: currentLogFilter.classId, month: currentLogFilter.month };
    const [month, year] = currentLogFilter.month.split('-').map(Number);
    const viewMonthStart = new Date(year, month - 1, 1);
    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

    if (viewMonthStart >= thirtyDaysAgo) {
        // Use real-time state for recent logs
        logsForClass = state.get('allAdventureLogs').filter(log => {
            if (log.classId !== currentLogFilter.classId) return false;
            const dateObj = utils.parseFlexibleDate(log.date);
            if (!dateObj || isNaN(dateObj.getTime())) return false;
            const m = (dateObj.getMonth() + 1).toString().padStart(2, '0');
            const y = dateObj.getFullYear();
            return `${m}-${y}` === currentLogFilter.month;
        });
    } else {
        // Fetch from Firestore on-demand for older months
        feed.innerHTML = renderDiaryEmptyPage('fa-spinner fa-spin', `Turning back to ${formatMonthKey(currentLogFilter.month, 'long')}…`, '');
        try {
            const { fetchAdventureLogsForMonth } = await import('../../db/queries.js');
            logsForClass = await fetchAdventureLogsForMonth(currentLogFilter.classId, year, month);
        } catch (error) {
            console.error("Historical log fetch failed:", error);
        }
    }

    // Another class or month was opened while this one was still being fetched.
    if (state.get('currentLogFilter').classId !== wanted.classId || state.get('currentLogFilter').month !== wanted.month) return;

    renderDiaryMonthStats(logsForClass);
    renderDiaryTrail(logsForClass);

    if (logsForClass.length === 0) {
        const selectedMonthDisplay = formatMonthKey(currentLogFilter.month, 'long');
        feed.innerHTML = renderDiaryEmptyPage('fa-feather-alt', `No pages yet for ${selectedMonthDisplay}`, 'Award some stars in a lesson, then press Crown Today\'s Hero to begin the first page.');
        return;
    }

    // Sort descending by date
    logsForClass.sort((a, b) => utils.parseFlexibleDate(b.date) - utils.parseFlexibleDate(a.date));

    // Only a page that is new or changed is drawn; the others keep their elements.
    const fresh = patchList(feed, logsForClass.map((log) => ({ id: log.id, html: renderDiaryEntry(log) })), (html) => {
        const holder = document.createElement('template');
        holder.innerHTML = html.trim();
        return holder.content.firstElementChild;
    });

    bindDiaryText(feed);
    wakeDiaryText(feed);

    // New pages are laid down one after the other; those further down are simply there.
    // Without motion the entrance never ends and the page would stay invisible, so it is not started.
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return;
    [...feed.children].filter((page) => fresh.includes(page.dataset.logId)).slice(0, 3).forEach((page, index) => {
        page.style.setProperty('--i', index);
        page.classList.add('pop-in-start');
        page.addEventListener('animationend', (event) => { if (event.target === page) page.classList.remove('pop-in-start'); });
    });
}

// --- GLOBAL UI SYNC FUNCTIONS ---
export function updateAllClassSelectors(isManual) {
    state.set('isProgrammaticSelection', true);
    syncHeaderClassSelector();

    if (document.querySelector('.app-tab:not(.hidden)')?.id === 'options-tab') {
        import('./navigation.js').then(m => m.renderQuizOptionsUi());
    }

    if (document.querySelector('.app-tab:not(.hidden)')?.id === 'scholars-scroll-tab') {
        import('../../features/scholarScroll.js').then(m => m.renderScholarsScrollTab());
    }

    state.set('isProgrammaticSelection', false);
}

export function updateAllLeagueSelectors() {
    state.set('isProgrammaticSelection', true);
    const effective = getLeaderboardEffectiveLeague();
    // Without a class in the header there is no league of one's own to peek away from.
    const peeking = Boolean(state.get('leaderboardLeagueOverride') && state.get('globalSelectedClassId'));
    ['leaderboard-league-picker-btn', 'student-leaderboard-league-picker-btn'].forEach(id => {
        const btn = document.getElementById(id);
        if (btn) {
            const label = effective || 'Select a League';
            const peekTag = peeking
                ? '<span class="league-bar__peek" title="Peeking at another league"><span class="league-bar__peek-lens" aria-hidden="true"><i class="fas fa-eye"></i></span><span class="league-bar__peek-word">Peeking</span></span>'
                : '';
            // The plate keeps its emblem and kicker; only the league line changes.
            const line = btn.querySelector('.league-bar__pick') || btn;
            const html = `<span class="league-bar__pick-name">${label}</span>${peekTag}${chevron('down', 'league-bar__pick-caret')}`;
            // Redrawn only on a real change, so the new league's arrival plays once.
            if (line.__leagueHtml !== html) { line.innerHTML = html; line.__leagueHtml = html; }
            setQuestHeaderLeague(btn, getQuestLeagueDefinition(effective)?.pickerIcon);
            btn.classList.toggle('is-unset', !effective);
            btn.classList.toggle('is-peeking', peeking);
        }
    });
    ['leaderboard-league-match-btn', 'student-leaderboard-league-match-btn'].forEach(mid => {
        const m = document.getElementById(mid);
        if (m) m.classList.toggle('hidden', !peeking);
    });
    state.set('isProgrammaticSelection', false);
}
