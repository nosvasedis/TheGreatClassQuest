// ui/modals/adventurersGuide.js
// The Adventurer's Guide (the (i) button in the header, and Game Guide on the phone): an open
// storybook in Home's painted village, with search, suggestions for the moment, and
// "Take me there" jumps into the app. Content: config/guide/adventurersGuide.js.

import '../../styles/adventurers_guide.css';
import * as state from '../../state.js';
import { getTier, canUseFeature } from '../../utils/subscription.js';
import { isTeacherBoonWindow, getLocalMonthKey } from '../../utils/teacherBoonWindow.mjs';
import { getLastLessonOfWeek } from '../../utils/fortuneWheelEligibility.mjs';
import { detectLowPowerTier } from '../../utils/devicePerformance.mjs';
import { findRaid, raidCountdown } from '../../features/realmRaidCore.mjs';
import { resolvePendingCeremonyMonth } from '../../features/ceremonyDomain.js';
import { getCeremonyStarVerdict } from '../../features/ceremonyStarCheck.js';
import { villagePicture } from '../../features/homeVillage.mjs';
import { villageSrc } from '../../features/homeVillageArt.js';
import { VILLAGE_GROUND } from '../../features/homeVillageGround.mjs';
import { showAnimatedModal, hideModal } from './base.js';
import { guideArtSrc } from './guideArt.mjs';
import { guideMoments } from './guideMoments.mjs';
import {
    buildGuideChapterHtml, buildGuideEntryHtml, buildGuideHeadHtml, buildGuideIndexHtml, buildGuidePlanHtml,
    buildGuideSearchHtml, findGuideChapter, findGuideEntry, guideAccess, guideChapters, indexGuideChapters, searchGuide
} from './adventurersGuideView.js';

const MODAL_ID = 'app-info-modal';
const PLACE_KEY = 'gcq-guide-place';
const TURN_MS = 520;
const FOCUSABLE = 'button:not([disabled]):not([hidden]), input, a[href], [tabindex="0"]';

const view = {
    audience: 'teacher',
    chapter: { teacher: 'start', class: 'welcome' },
    entry: null,
    query: '',
    // Refreshed at every opening:
    planTier: 'starter',
    isOpen: () => true,
    chapters: [],
    index: [],
    tabId: '',
    moments: [],
    calm: false
};
let wired = false;
let opener = null;
let drawnIndex = '';

const byId = (id) => document.getElementById(id);

function readPlace() {
    try {
        const saved = JSON.parse(localStorage.getItem(PLACE_KEY) || 'null');
        if (!saved || typeof saved !== 'object') return;
        if (saved.audience === 'teacher' || saved.audience === 'class') view.audience = saved.audience;
        for (const audience of ['teacher', 'class']) {
            if (typeof saved.chapter?.[audience] === 'string') view.chapter[audience] = saved.chapter[audience];
        }
    } catch (_) { /* private mode: start at the beginning */ }
}

function savePlace() {
    try {
        localStorage.setItem(PLACE_KEY, JSON.stringify({ audience: view.audience, chapter: view.chapter }));
    } catch (_) { /* ignore */ }
}

/** The plan's name. Feature flags are the ground truth: older subscription docs may carry no 'tier'. */
function resolvePlanTier() {
    if (canUseFeature('eliteAI')) return 'elite';
    if (['guilds', 'scholarScroll', 'calendar', 'heroProgression', 'adventureLog'].some((flag) => canUseFeature(flag))) return 'pro';
    const tier = getTier();
    return tier === 'elite' || tier === 'pro' ? tier : 'starter';
}

// ── What matters right now ───────────────────────────────────────────────────

function readMoments(now = new Date()) {
    const classId = state.get('globalSelectedClassId');
    const cls = (state.get('allSchoolClasses') || []).find((item) => item.id === classId) || null;
    const holidays = state.get('schoolHolidayRanges') || [];
    const raid = findRaid(now, { holidays, closeDate: state.get('schoolYearState')?.closeDate || null });
    const pending = cls ? resolvePendingCeremonyMonth(now) : null;
    const ceremonyDue = pending && !cls.ceremonyHistory?.[pending.monthKey]?.complete
        && getCeremonyStarVerdict(classId, pending.monthKey) === true;
    const lastLesson = cls ? getLastLessonOfWeek(classId, state.get('allSchoolClasses') || [], state.get('allScheduleOverrides') || [],
        holidays, now, state.get('teacherSettings')?.schoolYearSettings?.classEndDates || {}) : null;
    return guideMoments({
        tabId: view.tabId,
        raid: raid && { phase: raid.phase, countdown: raidCountdown(raid) },
        ceremonyMonth: ceremonyDue ? pending.monthName : '',
        boonOpen: Boolean(cls) && isTeacherBoonWindow(now) && !cls.teacherBoons?.[getLocalMonthKey(now)],
        wheelToday: lastLesson?.toDateString() === now.toDateString()
    }, (entryId) => {
        const found = findGuideEntry(view.chapters, entryId);
        return Boolean(found && view.isOpen(found.entry));
    });
}

// ── The painted village behind ───────────────────────────────────────────────

/** The same picture Home shows at this hour, in this month and this weather. */
function dressScene(modal) {
    const sky = document.documentElement.dataset;
    const name = villagePicture(new Date().getMonth(), sky.wxLight || 'day', sky.wxTone || 'fair');
    modal.dataset.light = name.split('-')[1];
    modal.style.setProperty('--ag-ground', VILLAGE_GROUND[name] || '#a9c62d');
    const phone = document.body.classList.contains('gcq-mobile');
    const hang = (img, src) => { if (img && img.getAttribute('src') !== src) img.src = src; };
    hang(byId('ag-land'), villageSrc(phone ? 'tall' : 'wide', name));
    if (!view.calm) hang(byId('ag-cloud'), villageSrc('cloud', '1'));
}

// ── Drawing ──────────────────────────────────────────────────────────────────

const currentChapter = () => findGuideChapter(view.chapters, view.chapter[view.audience]);

function loadChapters() {
    view.chapters = guideChapters(view.audience, view.isOpen);
    view.index = indexGuideChapters(view.chapters);
}

function drawIndex(chapterId) {
    const nav = byId('ag-index');
    const key = `${view.audience}/${view.chapters.map((chapter) => chapter.id).join()}`;
    if (drawnIndex !== key) {
        nav.innerHTML = buildGuideIndexHtml(view.chapters);
        drawnIndex = key;
    }
    let active = null;
    nav.querySelectorAll('[data-ag-chapter]').forEach((tab) => {
        const on = !view.query && tab.dataset.agChapter === chapterId;
        tab.classList.toggle('is-active', on);
        if (on) { tab.setAttribute('aria-current', 'page'); active = tab; } else tab.removeAttribute('aria-current');
    });
    if (active && nav.scrollWidth > nav.clientWidth) {
        nav.scrollTo({ left: Math.max(0, active.offsetLeft - (nav.clientWidth - active.offsetWidth) / 2), behavior: view.calm ? 'instant' : 'smooth' });
    }
}

function greeting(chapter) {
    const name = String(state.get('currentTeacherName') || '').trim();
    return name ? `Welcome, ${name}. ${chapter.intro}` : chapter.intro;
}

function drawHead(chapter, hits) {
    const head = view.query
        ? { art: 'search', title: 'Search', intro: hits.length === 1 ? '1 page found' : `${hits.length} pages found` }
        : { art: chapter.art, title: chapter.title, intro: chapter.id === 'start' ? greeting(chapter) : chapter.intro };
    const el = byId('ag-head');
    const key = `${head.art}/${head.title}`;
    if (el.dataset.shown === key) {
        el.querySelector('.ag-head__intro').textContent = head.intro;
        return;
    }
    el.dataset.shown = key;
    el.innerHTML = buildGuideHeadHtml(head);
}

/** The old pages, still on screen while the leaf turns over them. */
function pageFace(content, scrollTop, side, cls) {
    const face = document.createElement('div');
    face.className = `ag-flip__face ${cls} is-${side}`;
    content.style.transform = `translateY(${-scrollTop}px)`;
    face.append(content);
    return face;
}

/** One leaf turns about the spine: forward (1) from right to left, back (-1) from left to right. */
function turnLeaf(page, old, oldScroll, step) {
    const body = page.parentElement;
    body.querySelector('.ag-flip')?.remove();
    const [from, to] = step > 0 ? ['right', 'left'] : ['left', 'right'];
    const flip = document.createElement('div');
    flip.className = 'ag-flip';
    flip.inert = true;
    flip.setAttribute('aria-hidden', 'true');
    const leaf = document.createElement('div');
    leaf.className = 'ag-flip__leaf';
    leaf.append(
        pageFace(old.cloneNode(true), oldScroll, from, 'ag-flip__front'),
        pageFace(page.firstElementChild.cloneNode(true), 0, to, 'ag-flip__back')
    );
    flip.append(pageFace(old, oldScroll, to, 'ag-flip__under'), leaf);
    body.append(flip);
    const turning = leaf.animate(
        [{ transform: 'rotateY(0deg)' }, { transform: `rotateY(${step > 0 ? -180 : 180}deg)` }],
        { duration: TURN_MS, easing: 'cubic-bezier(0.45, 0.05, 0.25, 1)', fill: 'forwards' }
    );
    turning.finished.then(() => flip.remove(), () => flip.remove());
}

/**
 * turn: 1 forward, -1 back, 0 the pages simply appear. `focusEntry` puts the keyboard on that
 * entry's tile, `keepFocus` leaves it where it is (typing in the search box).
 */
function render({ turn = 0, focusEntry = null, keepFocus = false, quiet = false } = {}) {
    const modal = byId(MODAL_ID);
    const page = byId('ag-page');
    if (!modal || !page) return;
    const chapter = currentChapter();
    const hits = view.query ? searchGuide(view.index, view.query) : [];
    const context = { chapters: view.chapters, isOpen: view.isOpen, planTier: view.planTier, moments: view.moments, tabId: view.tabId };

    modal.dataset.audience = view.audience;
    modal.dataset.place = view.query ? 'search' : chapter.id;
    modal.querySelectorAll('[data-ag-audience]').forEach((btn) => {
        btn.setAttribute('aria-pressed', String(btn.dataset.agAudience === view.audience));
    });
    byId('ag-search-clear').hidden = !view.query;
    drawIndex(chapter.id);
    drawHead(chapter, hits);

    const old = page.firstElementChild;
    const oldScroll = page.scrollTop;
    page.parentElement.querySelector('.ag-flip')?.remove();
    const html = view.entry
        ? buildGuideEntryHtml(view.entry, { ...context, backLabel: view.query ? 'Back to the results' : '' })
        : view.query ? buildGuideSearchHtml(hits, view.query, view.isOpen) : buildGuideChapterHtml(chapter, context);
    page.innerHTML = html;
    page.scrollTop = 0;
    const leafTurns = turn && old && !view.calm && page.clientWidth > 640;
    if (leafTurns) turnLeaf(page, old, oldScroll, turn);
    else if (!quiet) page.firstElementChild.classList.add('is-fresh');

    if (keepFocus) return;
    const tile = focusEntry && page.querySelector(`[data-ag-entry="${CSS.escape(focusEntry)}"]`);
    if (tile) tile.scrollIntoView({ block: 'nearest' });
    (tile || page).focus({ preventScroll: true });
}

// ── Moving around ────────────────────────────────────────────────────────────

function clearSearch() {
    view.query = '';
    const search = byId('ag-search-input');
    if (search) search.value = '';
}

function openChapter(chapterId) {
    const from = view.chapters.indexOf(currentChapter());
    const chapter = findGuideChapter(view.chapters, chapterId);
    const to = view.chapters.indexOf(chapter);
    const turn = view.query ? 1 : Math.sign(to - from) || (view.entry ? -1 : 0);
    view.chapter[view.audience] = chapter.id;
    view.entry = null;
    clearSearch();
    savePlace();
    render({ turn });
}

function openEntry(entryId, step = 1) {
    const found = findGuideEntry(view.chapters, entryId);
    if (!found) return;
    view.entry = entryId;
    // While searching, the way back leads to the results; otherwise the guide moves to the entry's chapter.
    if (!view.query) {
        view.chapter[view.audience] = found.chapter.id;
        savePlace();
    }
    render({ turn: step });
}

function closeEntry() {
    const from = view.entry;
    view.entry = null;
    render({ turn: -1, focusEntry: from });
}

function setAudience(audience) {
    if (audience === view.audience || (audience !== 'teacher' && audience !== 'class')) return;
    view.audience = audience;
    view.entry = null;
    clearSearch();
    loadChapters();
    savePlace();
    render({ turn: audience === 'class' ? 1 : -1 });
}

function close() {
    clearTimeout(searchTimer);
    hideModal(MODAL_ID);
    if (opener?.isConnected) opener.focus({ preventScroll: true });
    opener = null;
}

async function goTo(target) {
    const [kind, value] = String(target || '').split(':');
    if (!value) return;
    opener = null;
    close();
    if (kind === 'tab' && value === view.tabId) return;
    const tabs = await import('../tabs/index.js');
    if (kind === 'tab') await tabs.showTab(value);
    else if (kind === 'options') await tabs.showOptionsSubtab(value);
}

// ── Wiring ───────────────────────────────────────────────────────────────────

let searchTimer = null;

function onSearchInput(event) {
    clearTimeout(searchTimer);
    const value = event.target.value.trim();
    searchTimer = setTimeout(() => {
        const was = view.query;
        if (value === was) return;
        view.query = value;
        view.entry = null;
        render({ keepFocus: true, quiet: Boolean(was && value) });
    }, 110);
}

function onClick(event) {
    const pressed = (selector) => event.target.closest(selector);
    if (pressed('#app-info-close-btn')) return close();
    if (pressed('#ag-search-clear')) {
        clearSearch();
        view.entry = null;
        render({ keepFocus: true });
        return byId('ag-search-input').focus();
    }
    if (pressed('[data-ag-back]')) return closeEntry();
    const go = pressed('[data-ag-go]');
    if (go) return goTo(go.dataset.agGo);
    const audience = pressed('[data-ag-audience]');
    if (audience) return setAudience(audience.dataset.agAudience);
    const entry = pressed('[data-ag-entry]');
    if (entry) return openEntry(entry.dataset.agEntry, Number(entry.dataset.agTurn) || 1);
    const chapter = pressed('[data-ag-chapter]');
    if (chapter) return openChapter(chapter.dataset.agChapter);
    return undefined;
}

/** The guide listens to the keyboard only while it is open and nothing lies over it. */
function isOnTop(modal) {
    if (modal.classList.contains('hidden') || modal.querySelector('.ag-book.is-modal-exiting')) return false;
    return modal.contains(document.elementFromPoint(window.innerWidth / 2, window.innerHeight / 2));
}

function onKeydown(event) {
    const modal = byId(MODAL_ID);
    if (!modal || event.defaultPrevented || event.isComposing || !isOnTop(modal)) return;
    const search = byId('ag-search-input');
    const typing = event.target === search;
    if (event.key === 'Escape') {
        event.preventDefault();
        event.stopPropagation();
        if (typing && search.value) {
            clearTimeout(searchTimer);
            clearSearch();
            view.entry = null;
            render({ keepFocus: true });
        } else close();
        return;
    }
    if (event.key === 'Tab') {
        const stops = [...modal.querySelectorAll(FOCUSABLE)].filter((el) => !el.closest('[inert]') && el.getClientRects().length);
        const at = stops.indexOf(document.activeElement);
        const edge = event.shiftKey ? at === 0 : at === stops.length - 1;
        if (edge || !modal.contains(document.activeElement)) {
            event.preventDefault();
            stops[event.shiftKey ? stops.length - 1 : 0]?.focus();
        }
        return;
    }
    if (typing || event.ctrlKey || event.metaKey || event.altKey) return;
    if (event.key === '/') {
        event.preventDefault();
        search.focus();
    } else if (view.entry && (event.key === 'ArrowRight' || event.key === 'ArrowLeft')) {
        const step = event.key === 'ArrowRight' ? 1 : -1;
        const next = modal.querySelector(`#ag-page [data-ag-turn="${step}"]`);
        if (next) {
            event.preventDefault();
            openEntry(next.dataset.agEntry, step);
        }
    }
}

function wire(modal) {
    if (wired) return;
    wired = true;
    modal.querySelectorAll('[data-ag-art]').forEach((img) => { img.src = guideArtSrc(img.dataset.agArt); });
    // Outside the book closes it, but only when the press began there too (not a text selection let go outside).
    let pressedOutside = false;
    modal.addEventListener('pointerdown', (event) => { pressedOutside = event.target === modal; });
    modal.addEventListener('click', (event) => {
        if (event.target === modal) { if (pressedOutside) close(); } else onClick(event);
    });
    byId('ag-search-input').addEventListener('input', onSearchInput);
    document.addEventListener('keydown', onKeydown);
}

/**
 * Open the guide. Optional: { audience: 'teacher' | 'class', chapter, entry } to open on a topic;
 * an entry alone is enough, its chapter is found.
 */
export function openAdventurersGuide(options = {}) {
    const modal = byId(MODAL_ID);
    if (!modal) return;
    const wanted = options && typeof options === 'object' && !(options instanceof Event) ? options : {};
    wire(modal);
    readPlace();
    clearTimeout(searchTimer);
    clearSearch();
    opener = document.activeElement instanceof HTMLElement && document.activeElement !== document.body ? document.activeElement : null;

    view.calm = document.body.classList.contains('gcq-lite') || detectLowPowerTier();
    view.planTier = resolvePlanTier();
    view.isOpen = guideAccess(canUseFeature, view.planTier);
    view.tabId = document.querySelector('.app-tab:not(.hidden)')?.id || '';
    if (wanted.audience === 'teacher' || wanted.audience === 'class') view.audience = wanted.audience;
    loadChapters();
    if (wanted.chapter) view.chapter[view.audience] = findGuideChapter(view.chapters, wanted.chapter).id;
    const found = wanted.entry ? findGuideEntry(view.chapters, wanted.entry) : null;
    view.entry = found ? wanted.entry : null;
    if (found) view.chapter[view.audience] = found.chapter.id;
    view.moments = readMoments();
    savePlace();

    byId('ag-plan-stamp').innerHTML = buildGuidePlanHtml(view.planTier);
    modal.classList.toggle('is-calm', view.calm);
    dressScene(modal);
    showAnimatedModal(MODAL_ID);
    render({ quiet: true });
}
