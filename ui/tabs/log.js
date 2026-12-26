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
import { learnedTodayHtml } from '../../features/learnedTodayView.mjs';
import { pageFile } from '../../features/livingPage/pictureFiles.js';
import { monthPages, openAt, pageTurn, patchList } from './diaryBook.mjs';
import { diarySign } from '../../features/diarySigns.mjs';
import { ensureDeskIcons } from '../deskIcons.mjs';
import { describePage } from '../../features/livingPage/director.mjs';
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
        generating: { label: 'Being written', icon: 'quill', tone: 'ink' },
        retrying: { label: 'Rewriting', icon: 'again', tone: 'amber' },
        pending: { label: 'Waiting for the Chronicler', icon: 'waiting', tone: 'violet' },
        failed: { label: 'Needs a retry', icon: 'alert', tone: 'rose' }
    };
    const meta = statusMap[status] || statusMap.pending;
    return `<span class="diary-stamp diary-stamp--${meta.tone}">${diarySign(meta.icon)}${meta.label}</span>`;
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
        : `<span${heroFaceAttr(student?.id)} class="diary-hero__initial">${student ? escapeDiaryHtml(String(student.name || '?').trim().charAt(0).toUpperCase()) : diarySign('team')}</span>`;
}

/** Under the day's picture: the hero's face in a laurel wreath, a ribbon and the name. */
function renderHeroMedal(log) {
    const heroLabel = escapeDiaryHtml(log.hero || 'The Class Team');
    return `
        <div class="diary-hero">
            <span class="diary-hero__medal"><span class="diary-hero__face">${heroFaceHtml(findHeroStudent(log))}</span><span class="diary-hero__crown" aria-hidden="true">${diarySign('crown')}</span></span>
            <span class="diary-hero__text">
                <span class="diary-hero__ribbon">Hero of the Day</span>
                <span class="diary-hero__name">${heroLabel}</span>
            </span>
        </div>`;
}

const namesOf = (id) => String((state.get('allStudents') || []).find((s) => s.id === id)?.name || '').trim().split(/\s+/)[0];

function renderDiaryArtwork(log, entryMode) {
    const imageSrc = log.imageUrl || log.imageBase64 || '';
    if (imageSrc) {
        const living = Boolean(log.livingPage);
        const label = living ? describePage(log.livingPage, namesOf) : `Picture for ${(log.keywords || []).join(', ') || log.title || 'this day'}`;
        return `
            <figure class="diary-image-container ${living ? 'lp' : 'diary-picture'}"${living ? ` data-lp="${escapeDiaryHtml(log.id)}"` : ''}>
                <img src="${escapeDiaryHtml(imageSrc)}" alt="${escapeDiaryHtml(label)}" class="diary-image${living ? ' lp__flat' : ''}" decoding="async">
            </figure>
            <div class="diary-under">
                ${renderHeroMedal(log)}
                <div class="diary-under__tools">
                    <button type="button" class="diary-show" data-al-show="${escapeDiaryHtml(log.id)}">${diarySign('show')}<span>Show the class</span></button>
                    ${living ? `<button type="button" class="diary-redraw" data-al-redraw="${escapeDiaryHtml(log.id)}" title="Watch the heroes draw this page again">${diarySign('draw')}<span>Draw it again</span></button>` : ''}
                </div>
            </div>`;
    }

    const status = String(log?.generationStatus || '').toLowerCase();
    const isWaitingOnAi = entryMode === 'ai' && status && status !== 'ready' && status !== 'failed';
    const artworkStatus = String(log.artworkStatus || '');
    const helperCopy = artworkStatus === 'removed'
        ? 'This page has no picture. Add one in Edit.'
        : artworkStatus === 'failed'
            ? 'The picture did not finish. Retry it or upload your own in Edit.'
        : artworkStatus === 'generating'
            ? 'The heroes are taking their places for this picture.'
        : entryMode === 'manual'
        ? 'Written by hand by the teacher.'
        : status === 'retrying'
            ? 'The Chronicler is trying another route now.'
            : status === 'pending'
                ? 'Saved safely. The Chronicler will retry on its own.'
                : status === 'failed'
                    ? 'The picture did not finish. Use Retry below.'
                    : isWaitingOnAi
                        ? 'The Chronicler is writing. The heroes draw the picture next.'
                        : '';
    // A page without a picture shows its hero, framed like the other photographs: the frame is the hero's badge.
    if (!isWaitingOnAi && artworkStatus !== 'generating') {
        const news = entryMode === 'manual' && !['removed', 'failed'].includes(artworkStatus) ? '' : helperCopy;
        return `
        <figure class="diary-image-container diary-polaroid diary-polaroid--hero">
            <div class="diary-portrait" aria-hidden="true">
                <span class="diary-portrait__face">${heroFaceHtml(findHeroStudent(log))}</span>
                <span class="diary-portrait__crown">${diarySign('crown')}</span>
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
            <div class="diary-doodle__art diary-doodle__icon--writing" aria-hidden="true">
                ${diarySign(isWaitingOnAi ? 'quill' : 'draw')}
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
    const stat = (value, label, icon) => `<span class="al-desk-stat">${diarySign(icon)}<strong>${value}</strong> ${label}</span>`;
    paintDiaryHead(list.length);
    statsEl.innerHTML = [
        stat(heroes.size, heroes.size === 1 ? 'hero crowned' : 'heroes crowned', 'crown'),
        stat(words.size, words.size === 1 ? 'new word' : 'new words', 'words'),
        stat(notes, notes === 1 ? 'teacher note' : 'teacher notes', 'note')
    ].join('');
}

// The month as the book has it now (oldest page first), and the page a teacher turned to.
let pages = [];
let wantedPage = '';
const timeOfLog = (log) => Number(utils.parseFlexibleDate(log.date)) || 0;
const openNow = () => openAt(pages, wantedPage, utils.getTodayDateString());

/** The month in pictures under the book: one small picture for every lesson; a tap opens the book there. */
function renderMonthWall() {
    const wall = document.getElementById('adventure-log-trail');
    if (!wall) return;
    const today = utils.getTodayDateString();
    const open = openNow().page?.id;
    patchList(wall, pages.map((log) => {
        const date = utils.parseFlexibleDate(log.date);
        const blank = isAwaitingAdventurePage(log);
        const image = blank ? '' : log.imageUrl || log.imageBase64 || '';
        const day = date && !Number.isNaN(date.getTime()) ? date.toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric' }) : log.date;
        const title = blank ? 'Waiting for its story' : log.title || 'Our day';
        const face = `<span class="al-shot__face">${heroFaceHtml(findHeroStudent(log))}</span>`;
        return { id: log.id, html: `<button type="button" class="al-shot${log.date === today ? ' is-today' : ''}${blank ? ' is-blank' : ''}${log.id === open ? ' is-open' : ''}" data-log-id="${escapeDiaryHtml(log.id)}" data-al-open="${escapeDiaryHtml(log.id)}"${log.id === open ? ' aria-current="page"' : ''} aria-label="${escapeDiaryHtml(`${day}, ${title}, ${log.hero || 'The Class Team'}`)}">
                <span class="al-shot__art">${image ? `<img src="${escapeDiaryHtml(image)}" alt="" loading="lazy" decoding="async">` : ''}${face}</span>
                <b class="al-shot__day">${escapeDiaryHtml(log.date === today ? 'Today' : day)}</b><span class="al-shot__title">${escapeDiaryHtml(title)}</span>
            </button>` };
    }), elementOf);
}
const elementOf = (html) => { const holder = document.createElement('template'); holder.innerHTML = html.trim(); return holder.content.firstElementChild; };

/** One leaf turns when another month is opened: forward for a later month, back for an earlier one. */
let shownMonth = '';
function turnDiaryLeaf(month) {
    const way = pageTurn(shownMonth, month);
    if (month !== shownMonth) wantedPage = '';
    shownMonth = month;
    turnLeaf(way);
}
function turnLeaf(way) {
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
        ? `<span class="al-tool__chip" title="${escapeDiaryHtml(latest.testData.title || 'Test')}">Test ${escapeDiaryHtml(testDate.toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' }))}</span>`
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
            logBtn.innerHTML = `${diarySign({ written: 'book', write: 'quill' }[control.mode] || 'crown')}<span>${control.label}</span>`;
        }
    }
    if (hintEl) hintEl.textContent = hasAdventureLog ? control.hint : '';
    if (hasAdventureLog && control.mode === 'crown' && !control.disabled) warmHeroShow(classVal);
    const now = new Date();
    const stamp = document.getElementById('adventure-log-today-stamp');
    const stampHtml = dateStampHtml(now);
    if (stamp && stamp.__html !== stampHtml) { stamp.innerHTML = stampHtml; stamp.__html = stampHtml; }
    const title = document.getElementById('adventure-log-today-title');
    if (title) title.textContent = now.toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' });
}

/** Turns the book to a page of the open month. Returns its element. */
function turnToPage(logId) {
    const from = openNow().index;
    const to = pages.findIndex((p) => p.id === logId);
    if (to < 0) return null;
    wantedPage = logId;
    if (to !== from) turnLeaf(to > from ? 1 : -1);
    layPage();
    return document.querySelector('#adventure-log-feed .diary-page');
}

/** Opens the book at a page and lets it glow for a moment (after crowning / writing, or from the month's pictures). */
export function focusDiaryPage(logId, { glow = true } = {}) {
    const page = logId ? turnToPage(logId) : null;
    if (!page) return;
    const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    document.querySelector('#adventure-log-tab .al-book')?.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' });
    if (!glow) return;
    page.classList.remove('is-spotlit');
    void page.offsetWidth;
    page.classList.add('is-spotlit');
    setTimeout(() => page.classList.remove('is-spotlit'), 2200);
}

/** The buttons of the book itself: the arrows, the month's pictures, "Draw it again" and "Show the class". */
function bindBook(tab) {
    if (tab.dataset.bookBound) return;
    tab.dataset.bookBound = '1';
    tab.addEventListener('click', (event) => {
        const el = event.target.closest('[data-al-flip], [data-al-open], [data-al-redraw], [data-al-show]');
        if (!el) return;
        const now = openNow();
        if (el.dataset.alFlip) { const next = el.dataset.alFlip === '1' ? now.after : now.before; if (next) turnToPage(next.id); return; }
        if (el.dataset.alOpen) { focusDiaryPage(el.dataset.alOpen, { glow: false }); return; }
        if (el.dataset.alRedraw) {
            const picture = tab.querySelector('[data-lp]');
            import('../../features/livingPage/stage.js').then((m) => { m.drawAgain(picture); picture.scrollIntoView({ behavior: 'smooth', block: 'nearest' }); }).catch(quietly('ui/tabs/log.js'));
            return;
        }
        import('../modals/pageTheatre.js').then((m) => m.openPageTheatre({ pages: pages.filter((p) => !isAwaitingAdventurePage(p) && (p.imageUrl || p.imageBase64)), id: el.dataset.alShow, names: namesOf, story: storyOf })).catch(quietly('ui/tabs/log.js'));
    });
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

    const tabEl = document.getElementById('adventure-log-tab');
    restWhenCovered(tabEl);
    ensureDeskIcons();
    bindBook(tabEl);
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
            ${canUseFeature('eliteAI') ? `<button type="button" class="log-write-btn diary-awaiting__btn diary-awaiting__btn--auto" data-log-id="${log.id}" data-write-mode="choose">${diarySign('wand')}<span>Auto or Manual</span></button>` : ''}
            <button type="button" class="log-write-btn diary-awaiting__btn diary-awaiting__btn--manual" data-log-id="${log.id}" data-write-mode="manual">${diarySign('quill')}<span>Write it myself</span></button>
        </div>` : '';
    return `
        <article class="diary-page diary-page--awaiting${isToday ? ' is-today' : ''}" data-log-id="${log.id}" data-entry-mode="awaiting">
            <div class="diary-side diary-side--left">
                ${renderDiaryArtwork({ ...log, imageUrl: '', imageBase64: '', artworkStatus: '', generationStatus: '' }, 'manual')}
            </div>
            <div class="diary-side diary-side--right">
                <header class="diary-header">
                    <div class="diary-datestamp" aria-hidden="true">${dateStampHtml(validDate ? dateObj : null)}</div>
                    <div class="diary-heading">
                        <p class="diary-date">${isToday ? 'Today · ' : ''}${displayDate}</p>
                        <h3 class="diary-title">${isToday ? 'A page waiting for its story' : 'This page was never written'}</h3>
                        <div class="diary-meta"><span class="diary-stamp diary-stamp--amber">${diarySign('quill')}Blank page</span></div>
                    </div>
                </header>
                <div class="diary-awaiting">
                    <span class="diary-awaiting__quill" aria-hidden="true">${diarySign('quill')}</span>
                    <p class="diary-awaiting__text">${hero} wears the crown${isToday ? ' today' : ''}. ${canWrite ? 'How shall this page be written?' : 'The story has not been written yet.'}</p>
                    ${writeButtons}
                </div>
                <footer class="diary-footer">
                    <div class="diary-actions">
                        <button type="button" class="log-delete-btn diary-action bubbly-button" data-log-id="${log.id}" title="Remove this page">${diarySign('bin')}<span>Remove</span></button>
                    </div>
                </footer>
            </div>
        </article>`;
}

/** A page's story with its living words (the book, and the big view for the class). */
function storyOf(log, { evidence = null, fold = false } = {}) {
    const early = (state.get('allTeachersClasses') || []).find((c) => c.id === log.classId)?.questLevel === 'Pre-Junior';
    return diaryTextHtml(log.text, { evidence: evidence || diaryEvidence(log, { early }), names: classNames(state.get('allStudents'), log.classId), tap: true, fold });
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
    const storyHtml = storyOf(log, { evidence, fold: entryMode === 'ai' });
    const isStory = !['generating', 'retrying', 'pending', 'failed'].includes(String(log.generationStatus || '').toLowerCase());
    const also = isStory ? alsoToday(log, evidence) : [];
    const toolsHtml = isStory && log.text ? `
                    ${also.length ? `<ul class="dt-also" aria-label="Also today"><li class="dt-also__label">Also today:</li>${also.map((a) => `<li style="--dw:${WORD_KINDS[a.kind].ink}"><i class="fas ${WORD_KINDS[a.kind].icon}" aria-hidden="true"></i>${escapeDiaryHtml(a.label)}</li>`).join('')}</ul>` : ''}
                    <div class="dt-tools">
                        ${storyHtml.includes('class="dt-rest"') ? `<button type="button" class="dt-btn dt-more">${diarySign('more')}<span>Read more</span></button>` : ''}
                        <button type="button" class="dt-btn dt-read" title="Lights one line at a time, so the class can read it aloud">${diarySign('book')}<span>Read together</span></button>
                    </div>` : '';

    const learnedHtml = learnedTodayHtml(log.learnedToday, { pictureUrl: pageFile });
    const noteHtml = log.note ? `
        <aside class="diary-note" aria-label="Teacher's note">
            <span class="diary-note__pin" aria-hidden="true"></span>
            <p>${escapeDiaryHtml(log.note)}</p>
            <span class="diary-note-author">${escapeDiaryHtml(log.noteBy || 'the Teacher')}</span>
        </aside>
    ` : '';

    const actionBtn = (cls, icon, label, title) => `<button type="button" class="${cls} diary-action bubbly-button" data-log-id="${log.id}" title="${title}">${diarySign(icon)}<span>${label}</span></button>`;

    return `
        <article class="diary-page${isToday ? ' is-today' : ''}" data-log-id="${log.id}" data-entry-mode="${entryMode}">
            <div class="diary-side diary-side--left">
                ${renderDiaryArtwork(log, entryMode)}
                ${learnedHtml || (keywordsHtml ? `<div class="diary-keywords">${keywordsHtml}</div>` : '')}
            </div>
            <div class="diary-side diary-side--right">
                <header class="diary-header">
                    <div class="diary-datestamp" aria-hidden="true">${dateStampHtml(validDate ? dateObj : null)}</div>
                    <div class="diary-heading">
                        <p class="diary-date">${isToday ? 'Today · ' : ''}${displayDate}</p>
                        <h3 class="diary-title">${title}</h3>
                        <div class="diary-meta">
                            ${getAdventureLogGenerationBadge(log)}
                            <span class="diary-meta__item">${diarySign(entryMode === 'ai' ? 'wand' : 'quill')}${entryMode === 'ai' ? 'Written by the Chronicler' : 'Written by hand'}</span>
                            ${totalStars ? `<span class="diary-meta__item">${diarySign('star')}${totalStars} stars earned</span>` : ''}
                        </div>
                    </div>
                </header>
                <div class="diary-text-content">
                    <p class="diary-text" data-dt="${log.id}:${String(log.text || '').length}">${storyHtml}</p>
                    ${toolsHtml}
                    ${highlightsHtml ? `<ul class="diary-highlights" aria-label="Highlights">${highlightsHtml}</ul>` : ''}
                    ${noteHtml}
                </div>
                <footer class="diary-footer">
                    <div class="diary-actions">
                        ${shouldShowAdventureLogRetry(log) ? actionBtn('log-retry-btn', 'again', 'Retry', 'Ask the Chronicler to try again') : ''}
                        ${canEditAdventureLog(log) ? actionBtn('log-edit-btn', 'pen', 'Edit', 'Edit this page') : ''}
                        ${actionBtn('log-note-btn', 'note', log.note ? 'Note' : 'Add note', log.note ? 'Edit your note' : 'Add a note')}
                        ${actionBtn('log-delete-btn', 'bin', 'Remove', 'Remove this page')}
                    </div>
                </footer>
            </div>
        </article>`;
}

function renderDiaryEmptyPage(icon, title, body) {
    return `
        <div class="diary-page empty">
            <div class="diary-empty">
                <span class="diary-empty__icon" aria-hidden="true">${diarySign(icon)}</span>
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
        showMonth([]);
        feed.innerHTML = renderDiaryEmptyPage('book', 'Choose a class', 'Pick a class from the header to open its diary.');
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
        feed.innerHTML = renderDiaryEmptyPage('waiting', `Turning back to ${formatMonthKey(currentLogFilter.month, 'long')}…`, '');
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
    showMonth(logsForClass);

    if (logsForClass.length === 0) {
        const selectedMonthDisplay = formatMonthKey(currentLogFilter.month, 'long');
        feed.innerHTML = renderDiaryEmptyPage('quill', `No pages yet for ${selectedMonthDisplay}`, 'Award some stars in a lesson, then press Crown Today\'s Hero to begin the first page.');
        return;
    }

    layPage();
}

/** Puts a month's pages under the book. */
function showMonth(logs) {
    pages = monthPages(canUseFeature('adventureLog') ? logs : [], timeOfLog);
    renderMonthWall();
    document.querySelector('#adventure-log-tab .al-month')?.classList.toggle('is-empty', !pages.length);
    if (!pages.length) showArrows(null, null);
}
function showArrows(before, after) {
    document.querySelectorAll('#adventure-log-tab [data-al-flip]').forEach((b) => { b.hidden = !(b.dataset.alFlip === '1' ? after : before); });
}

/** Lays the open page in the book. Drawn again only when it has changed, so its living picture is left in peace. */
function layPage() {
    const feed = document.getElementById('adventure-log-feed');
    const { page, before, after } = openNow();
    if (!feed || !page) return;
    const fresh = patchList(feed, [{ id: page.id, html: renderDiaryEntry(page) }], elementOf);
    renderMonthWall();
    showArrows(before, after);
    bindDiaryText(feed);
    wakeDiaryText(feed);
    if (page.livingPage) {
        import('../../features/livingPage/stage.js')
            .then((m) => m.watchLivingPages(feed, (id) => { const log = pages.find((p) => p.id === id); return log ? { log, names: namesOf, fresh: log.date === utils.getTodayDateString() } : null; }))
            .catch(quietly('ui/tabs/log.js'));
    }
    // Without motion the entrance never ends and the page would stay invisible, so it is not started.
    if (!fresh.length || window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return;
    const el = feed.firstElementChild;
    el.classList.add('pop-in-start');
    el.addEventListener('animationend', (event) => { if (event.target === el) el.classList.remove('pop-in-start'); });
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
