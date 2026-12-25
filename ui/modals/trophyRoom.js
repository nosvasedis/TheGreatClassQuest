// /ui/modals/trophyRoom.js — the Satchel modal (a class's satchels; code name "trophy room").
// Shown to teachers as "Satchels" / "<Name>'s Satchel". Opened from Hero's Challenge,
// the Hero Stage and the Mystic Market counter.
// Model: features/trophyRoomCore.mjs. Markup: ui/modals/trophyRoomView.js.
import { quietly } from '../../utils/runtimeMetrics.js';
import * as state from '../../state.js';
import * as utils from '../../utils.js';
import { showToast } from '../effects.js';
import { showAnimatedModal } from './base.js';
import { currentArtifactFor, handleUseItem, isItemUsable } from '../../features/powerUps.js';
import { loadLandNow, showInventoryItemDetail } from '../core/avatar.js';
import { getLiveYearGoldFromAppState } from '../../utils/yearGold.js';
import { buildTrophySatchel, summarizeSatchel, buildActiveEffects } from '../../features/trophyRoomCore.mjs';
import { escTrophy, renderTrophyRosterHtml, renderTrophyIdleHtml, renderTrophySatchelHtml, SATCHEL_TABS } from './trophyRoomView.js';
import { satchelIcon } from './satchelArt.mjs';
import '../../styles/hero_seals.css';
import { buildSealBookView } from '../../features/heroSealsCore.mjs';
import { ensureHeroSealsForClass } from '../../features/heroSeals.js';

const MODAL_ID = 'trophy-room-modal';
const CONTENT_ID = 'trophy-room-content';
const ROSTER_ID = 'trophy-room-roster';
const SWITCH_CLASS = 'tr-satchel--enter';

let currentClassId = '';
let currentStudentId = '';
let currentTab = '';      // the pocket showing ('' = let the satchel choose)
let tabPicked = false;    // once the teacher picks a pocket, it stays open across heroes
let listenersBound = false;
let stylesReady = null;

/** The satchel's own look loads with it, not with the first paint. */
function loadSatchelStyles() {
    stylesReady ||= import('../../styles/satchel.css').catch(quietly('ui/modals/trophyRoom.js'));
    return stylesReady;
}

/** The village of this month and hour behind the bag, the same picture the Hero Stage shows. */
async function paintLand() {
    const landEl = document.querySelector(`#${MODAL_ID} .sat-land`);
    if (!landEl) return;
    try {
        const land = await loadLandNow();
        landEl.dataset.light = land.light || 'day';
        if (landEl.dataset.src === land.src) return;
        landEl.dataset.src = land.src || '';
        landEl.innerHTML = land.src ? `<img src="${escTrophy(land.src)}" alt="" draggable="false" decoding="async">` : '';
    } catch (error) {
        quietly('ui/modals/trophyRoom.js')(error); // the painted sky behind it stays
    }
}

const usable = { isUsable: isItemUsable, present: currentArtifactFor };

function findStudent(studentId) {
    return (state.get('allStudents') || []).find((s) => s.id === studentId) || null;
}

function findScore(studentId) {
    return (state.get('allStudentScores') || []).find((s) => s.id === studentId) || null;
}

function findClass(classId) {
    return (state.get('allTeachersClasses') || []).find((c) => c.id === classId)
        || (state.get('allSchoolClasses') || []).find((c) => c.id === classId)
        || null;
}

function classLabel(cls) {
    return [cls?.logo, cls?.name].filter(Boolean).join(' ');
}

function classStudents(classId) {
    return (state.get('allStudents') || [])
        .filter((s) => s.classId === classId)
        .sort((a, b) => String(a.name).localeCompare(String(b.name)));
}

function rosterEntries(classId) {
    return classStudents(classId).map((s) => ({
        id: s.id,
        name: s.name,
        avatar: s.avatar || '',
        ...summarizeSatchel(findScore(s.id)?.inventory, usable),
    }));
}

function isOpen() {
    const modal = document.getElementById(MODAL_ID);
    return !!modal && !modal.classList.contains('hidden');
}

function renderRoster() {
    const rosterEl = document.getElementById(ROSTER_ID);
    if (!rosterEl) return [];
    const entries = rosterEntries(currentClassId);
    const keepScroll = rosterEl.scrollTop;
    rosterEl.innerHTML = renderTrophyRosterHtml(entries, currentStudentId);
    rosterEl.scrollTop = keepScroll;

    const cls = findClass(currentClassId);
    const subtitle = document.getElementById('trophy-room-subtitle');
    if (subtitle) {
        const heroes = `${entries.length} hero${entries.length === 1 ? '' : 'es'}`;
        subtitle.textContent = cls ? `${classLabel(cls)} · ${heroes}` : heroes;
    }
    return entries;
}

function renderSatchel({ animate = false, keepScroll = false } = {}) {
    const contentEl = document.getElementById(CONTENT_ID);
    if (!contentEl) return;
    const pocketTop = contentEl.querySelector('.sat-pockets')?.scrollTop || 0;
    const pageTop = contentEl.scrollTop;

    const student = currentStudentId ? findStudent(currentStudentId) : null;
    if (!student) {
        const entries = rosterEntries(currentClassId);
        contentEl.innerHTML = renderTrophyIdleHtml({
            heroCount: entries.length,
            itemCount: entries.reduce((sum, e) => sum + e.total, 0),
            readyCount: entries.reduce((sum, e) => sum + e.ready, 0),
        });
        contentEl.scrollTop = 0;
        return;
    }

    const scoreData = findScore(student.id);
    contentEl.innerHTML = renderTrophySatchelHtml({
        student: {
            id: student.id,
            name: student.name,
            avatar: student.avatar || '',
        },
        gold: getLiveYearGoldFromAppState(scoreData, state),
        satchel: buildTrophySatchel(scoreData?.inventory, usable),
        effects: buildActiveEffects(scoreData, utils.getLocalMonthKey()),
        seals: buildSealBookView({ student, heroSeals: scoreData?.heroSeals || null }),
        tab: tabPicked ? currentTab : '',
    });
    currentTab = contentEl.querySelector('.tr-satchel')?.dataset.tab || currentTab;
    // The pockets scroll on wide screens, the whole page on phones.
    contentEl.scrollTop = keepScroll ? pageTop : 0;
    if (keepScroll) contentEl.querySelector('.sat-pockets').scrollTop = pocketTop;

    if (animate && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
        const satchel = contentEl.querySelector('.tr-satchel');
        satchel?.classList.add(SWITCH_CLASS);
        satchel?.addEventListener('animationend', () => satchel.classList.remove(SWITCH_CLASS), { once: true });
    }
}

/** Open one pocket: the tab lifts, the pocket slides in from the side it was tapped on. */
function selectTab(tabId, { focus = false } = {}) {
    const satchel = document.querySelector(`#${CONTENT_ID} .tr-satchel`);
    if (!satchel || !SATCHEL_TABS.some((t) => t.id === tabId)) return;
    const before = SATCHEL_TABS.findIndex((t) => t.id === satchel.dataset.tab);
    const after = SATCHEL_TABS.findIndex((t) => t.id === tabId);
    currentTab = tabId;
    tabPicked = true;
    if (before === after) return;
    satchel.dataset.tab = tabId;
    satchel.querySelectorAll('[data-tr-tab]').forEach((tab) => {
        const on = tab.dataset.trTab === tabId;
        tab.classList.toggle('is-active', on);
        tab.setAttribute('aria-selected', on ? 'true' : 'false');
        tab.tabIndex = on ? 0 : -1;
        if (on && focus) tab.focus();
    });
    satchel.querySelectorAll('[data-tr-pocket]').forEach((pocket) => {
        const on = pocket.dataset.trPocket === tabId;
        pocket.hidden = !on;
        pocket.classList.toggle('is-active', on);
        pocket.classList.remove('is-from-left', 'is-from-right');
        if (on && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
            void pocket.offsetWidth;
            pocket.classList.add(after > before ? 'is-from-right' : 'is-from-left');
        }
    });
    satchel.querySelector('.sat-pockets').scrollTop = 0;
}

function selectStudent(studentId, { focus = false } = {}) {
    if (studentId === currentStudentId) return;
    currentStudentId = studentId || '';
    renderRoster();
    renderSatchel({ animate: true });
    if (focus) {
        document.querySelector(`#${ROSTER_ID} .tr-roster-item.is-selected`)?.focus();
    }
    document.querySelector(`#${ROSTER_ID} .tr-roster-item.is-selected`)?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
}

async function useRelic(btn) {
    const studentId = btn.dataset.studentId;
    const index = Number.parseInt(btn.dataset.itemIndex, 10);
    if (!studentId || Number.isNaN(index)) return;
    const original = btn.textContent;
    btn.disabled = true;
    btn.textContent = 'Using…';
    try {
        await handleUseItem(studentId, index);
    } finally {
        if (btn.isConnected) {
            btn.disabled = false;
            btn.textContent = original;
        }
        if (isOpen() && studentId === currentStudentId) {
            renderRoster();
            renderSatchel({ keepScroll: true });
        }
    }
}

function bindListeners() {
    if (listenersBound) return;
    const rosterEl = document.getElementById(ROSTER_ID);
    const contentEl = document.getElementById(CONTENT_ID);
    if (!rosterEl || !contentEl) return;
    listenersBound = true;

    rosterEl.addEventListener('click', (e) => {
        const item = e.target.closest('.tr-roster-item');
        if (item) selectStudent(item.dataset.studentId);
    });

    // Arrow keys walk the hero list (up/down on desktop, left/right when it becomes a strip on phones).
    rosterEl.addEventListener('keydown', (e) => {
        const keys = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 };
        if (!(e.key in keys) && e.key !== 'Home' && e.key !== 'End') return;
        const items = [...rosterEl.querySelectorAll('.tr-roster-item')];
        if (!items.length) return;
        e.preventDefault();
        const at = items.findIndex((el) => el === document.activeElement);
        let next;
        if (e.key === 'Home') next = 0;
        else if (e.key === 'End') next = items.length - 1;
        else next = Math.min(items.length - 1, Math.max(0, (at < 0 ? -1 : at) + keys[e.key]));
        selectStudent(items[next].dataset.studentId, { focus: true });
    });

    contentEl.addEventListener('click', (e) => {
        const tabBtn = e.target.closest('[data-tr-tab]');
        if (tabBtn) {
            selectTab(tabBtn.dataset.trTab);
            return;
        }
        const bookBtn = e.target.closest('.tr-seal-book-btn');
        if (bookBtn) {
            import('./studentAnalytics.js').then((m) => m.openStudentAnalyticsModal(bookBtn.dataset.studentId, bookBtn, { tab: 'seals' })).catch(quietly('ui/modals/trophyRoom.js'));
            return;
        }
        const useBtn = e.target.closest('.tr-use-btn');
        if (useBtn) {
            if (!useBtn.disabled) useRelic(useBtn);
            return;
        }
        const zoom = e.target.closest('.tr-zoom');
        if (zoom) {
            const index = Number(zoom.dataset.itemIndex);
            const item = findScore(currentStudentId)?.inventory?.[index];
            if (item) showInventoryItemDetail(item, { studentId: currentStudentId, index, from: zoom });
        }
    });

    // Arrow keys walk the pocket tabs.
    contentEl.addEventListener('keydown', (e) => {
        const tab = e.target.closest?.('[data-tr-tab]');
        if (!tab) return;
        const ids = SATCHEL_TABS.map((t) => t.id);
        const at = ids.indexOf(tab.dataset.trTab);
        const step = { ArrowRight: 1, ArrowLeft: -1 }[e.key];
        let next = null;
        if (step) next = ids[(at + step + ids.length) % ids.length];
        if (e.key === 'Home') next = ids[0];
        if (e.key === 'End') next = ids[ids.length - 1];
        if (!next) return;
        e.preventDefault();
        selectTab(next, { focus: true });
    });

    // Keep the open satchel honest if a purchase or a use elsewhere changes the scores.
    state.subscribe(['allStudentScores'], () => {
        if (!isOpen()) return;
        renderRoster();
        if (currentStudentId) renderSatchel({ keepScroll: true });
    });
}

export function openTrophyRoomModal(preselectedStudentId = null) {
    const preselected = preselectedStudentId ? findStudent(preselectedStudentId) : null;
    const classId = preselected?.classId || state.get('globalSelectedClassId') || '';

    if (!classId) {
        showToast('Choose a class from the header first.', 'info');
        return;
    }

    currentClassId = classId;
    currentStudentId = preselected?.id || '';
    currentTab = '';
    tabPicked = false;
    bindListeners();
    const closeBtn = document.getElementById('trophy-room-close-btn');
    if (closeBtn && !closeBtn.firstElementChild) closeBtn.innerHTML = satchelIcon('cross');
    paintLand();
    ensureHeroSealsForClass(classId).catch(quietly('ui/modals/trophyRoom.js'));
    renderRoster();
    renderSatchel();
    // Show once the satchel's styles are in (instant after the first open), then the bag rises and opens.
    loadSatchelStyles().then(() => {
        const shell = document.querySelector(`#${MODAL_ID} .sat-shell`);
        showAnimatedModal(MODAL_ID);
        if (shell && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
            shell.classList.remove('is-opening');
            void shell.offsetWidth;
            shell.classList.add('is-opening');
            setTimeout(() => shell.classList.remove('is-opening'), 1300);
        }
        requestAnimationFrame(() => {
            document.querySelector(`#${ROSTER_ID} .tr-roster-item.is-selected`)?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
        });
    });
}

/** Re-render the Satchel modal for a student (kept for callers that refresh it directly). */
export function renderTrophyRoomContent(studentId) {
    currentStudentId = studentId || '';
    renderRoster();
    renderSatchel({ keepScroll: true });
}
