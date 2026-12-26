// /features/trainingGrounds.js — the Training Grounds tab: four equal games, one per hero skill.
// This file runs what all four share (gates, knots, painted places, How to play, full screen) and
// the rounds of The Torn Map, The Round Table and The Vanishing Hoard. Story Weavers' pages are
// written in storyWeaver.js, which reports its knots here like every other game.
// Rounds are saved on the class document (trainingGrounds.<game>), so the class listener
// already carries them live to every screen; pages are saved with the story. The games' content (treasures, map
// adventures, council questions) is per Quest League and loads lazily from
// features/trainingGrounds/content/.

import '../styles/story.css';
import { quietly } from '../utils/runtimeMetrics.js';
import '../styles/quest_header.css';
import '../styles/training_grounds.css';
import { db, doc, runTransaction } from '../firebase.js';
import * as state from '../state.js';
import { showToast } from '../ui/effects.js';
import { playSound } from '../audio.js';
import { getTodayDateString } from '../utils.js';
import { detectLowPowerTier } from '../utils/devicePerformance.mjs';
import {
    TRAINING_GAME_KEYS, gameOfTheDay, trainingProgress,
    getLeagueKey, normalizeGameState, recordRound, keepsakeName, canCountRound,
    hoardLevel, hoardSettings, hoardModesFor, hoardThemesFor, buildHoard, parseLessonWords,
    mapAdventure, mapAdventureName, mapRiddleForStep, scrapCount, hintScrapIndex, MAP_TRIES,
    councilSettings, councilKindsFor, pickCouncilQuestion, councilVerdict, voteSummary
} from './trainingGroundsCore.mjs';
import {
    knotsHtml, milestoneHtml, noClassHtml, loadingStageHtml, loadFailedHtml, hoardStageHtml, mapStageHtml, councilStageHtml,
    controlsHtml, controlsNoClassHtml, logHtml, shelfHtml, printableScrapsHtml, howToHtml, placeHtml, emblemSvg
} from './trainingGroundsView.mjs';
import { milestoneHtml as storyMilestoneHtml } from './storyWeaverView.js';
import { startClock, clockSeconds, clockIsUp, clockNextIn } from './trainingGrounds/roundClock.mjs';
import { passTo, settlePassage } from './trainingGrounds/passage.js';
import { morphInto } from '../utils/domMorph.mjs';
import { restWhenCovered } from '../utils/restWhenCovered.mjs';
import { milestoneReceipt, firstPending, pendingPath } from './trainingGrounds/milestones.mjs';
import { dataPath } from '../utils/tenant.mjs';

const TAB_KEY = 'tg-active-game';
const LITE = (() => { try { return detectLowPowerTier(); } catch { return false; } })();

const tg = {
    bound: false,
    classId: '',
    active: readActiveGame(),
    views: {},
    saved: {},
    timers: new Set(),
    saving: false,
    content: null,
    loading: null
};

function readActiveGame() {
    try {
        const v = localStorage.getItem(TAB_KEY);
        return TRAINING_GAME_KEYS.includes(v) ? v : gameOfTheDay();
    } catch {
        return gameOfTheDay();
    }
}

function writeActiveGame(key) {
    try { localStorage.setItem(TAB_KEY, key); } catch { /* private mode */ }
}

/** Loads every league's content once; the stages show a short loading card until then. */
function loadContent() {
    if (tg.content) return Promise.resolve(tg.content);
    if (!tg.loading) {
        tg.loading = Promise.all([
            import('./trainingGrounds/content/hoardContent.mjs'),
            import('./trainingGrounds/content/mapContent.mjs'),
            import('./trainingGrounds/content/councilContent.mjs'),
            import('./trainingGrounds/content/storyContent.mjs')
        ]).then(([h, m, c, s]) => {
            tg.content = {
                hoard: { themes: h.HOARD_THEMES, rules: h.HOARD_RULES, modes: h.HOARD_MODES, frames: h.HOARD_FRAMES },
                map: { adventures: m.MAP_ADVENTURES, reserve: m.MAP_RESERVE, frames: m.MAP_FRAMES },
                council: { questions: c.COUNCIL_QUESTIONS, frames: c.COUNCIL_FRAMES, rules: c.COUNCIL_RULES, kinds: c.COUNCIL_KINDS, voteOptions: c.voteOptions },
                story: { words: s.STORY_WORDS, starters: s.getLeagueStarters, structures: s.getLeagueStructures }
            };
            return tg.content;
        }).catch((error) => {
            tg.loading = null;
            throw error;
        });
    }
    return tg.loading;
}

function currentClassId() {
    return state.get('globalSelectedClassId') || '';
}

function classData(classId = tg.classId) {
    return (state.get('allTeachersClasses') || []).find((c) => c.id === classId)
        || (state.get('allSchoolClasses') || []).find((c) => c.id === classId)
        || null;
}

function leagueFor(classId = tg.classId) {
    return getLeagueKey(classData(classId)?.questLevel);
}

/** The newest of what the class document says and what this screen just saved. */
function gameState(gameKey, classId = tg.classId) {
    const fromDoc = classData(classId)?.trainingGrounds?.[gameKey] || null;
    const local = tg.saved[`${classId}:${gameKey}`] || null;
    const pick = local && (!fromDoc || (Number(local.savedAt) || 0) >= (Number(fromDoc.savedAt) || 0)) ? local : fromDoc;
    return normalizeGameState(gameKey, pick);
}

function panel(gameKey) {
    return document.querySelector(`#reward-ideas-tab [data-tg-panel="${gameKey}"]`);
}

function slot(gameKey, name) {
    return panel(gameKey)?.querySelector(`[data-tg-slot="${name}"]`) || null;
}

function clearTimers() {
    for (const t of tg.timers) { clearTimeout(t); clearInterval(t); }
    tg.timers.clear();
}

function later(fn, ms) {
    const t = setTimeout(() => { tg.timers.delete(t); fn(); }, ms);
    tg.timers.add(t);
    return t;
}

// ─── Views (the in-progress round lives only on this screen) ─────────────────

/** Teacher choices that survive going back to the home screen. */
const KEEP = ['useWords', 'wordsText', 'themeId', 'mode', 'kind'];

function keepChoices(v) {
    return Object.fromEntries(KEEP.filter((k) => v?.[k] !== undefined).map((k) => [k, v[k]]));
}

function hoardMenus(league) {
    const c = tg.content.hoard;
    return {
        themes: hoardThemesFor(c, league).map((t) => ({ id: t.id, name: t.name, icon: t.icon })),
        modes: hoardModesFor(c.modes, league).map((k) => c.modes[k])
    };
}

const clockNow = () => performance.now();

function homeView(gameKey, keep = {}) {
    const s = gameState(gameKey);
    const league = leagueFor();
    if (gameKey === 'hoard') {
        const menus = hoardMenus(league);
        const mode = menus.modes.some((m) => m.id === keep.mode) ? keep.mode : 'auto';
        const themeId = menus.themes.some((t) => t.id === keep.themeId) ? keep.themeId : '';
        return {
            ...keep, phase: 'vault', league, mode, themeId, ...menus,
            lit: s.pieces, vaultNo: s.keepsakeIndex + 1, vaultName: keepsakeName('hoard', s.keepsakeIndex),
            settings: hoardSettings(tg.content.hoard.rules, league, hoardLevel(s), mode === 'auto' ? 'vanish' : mode)
        };
    }
    if (gameKey === 'map') {
        const adventure = mapAdventure(tg.content.map, league, s.keepsakeIndex);
        return {
            ...keep, phase: 'map', league, restored: s.pieces, mapNo: s.keepsakeIndex + 1,
            mapName: mapAdventureName(tg.content.map, league, s.keepsakeIndex),
            adventureIntro: adventure?.intro || '', scraps: scrapCount(tg.content.map, league)
        };
    }
    return { ...keep, phase: 'table', league, lit: s.pieces, bannerNo: s.keepsakeIndex + 1, bannerName: keepsakeName('council', s.keepsakeIndex) };
}

function view(gameKey) {
    if (!tg.views[gameKey]) tg.views[gameKey] = homeView(gameKey);
    return tg.views[gameKey];
}

function isIdle(v) {
    return ['vault', 'map', 'table'].includes(v.phase);
}

function goHome(gameKey) {
    clearTimers();
    tg.views[gameKey] = homeView(gameKey, keepChoices(tg.views[gameKey]));
    renderGame(gameKey);
}

// ─── Render ──────────────────────────────────────────────────────────────────

export function renderTrainingGrounds() {
    const root = document.getElementById('reward-ideas-tab');
    if (!root) return;
    bindOnce(root);
    root.querySelectorAll('.tg-layout').forEach((el) => el.classList.toggle('sw--lite', LITE));
    addScenery(root);
    const classId = currentClassId();
    // With General chosen in the header there is no class to play, so no full screen either.
    root.classList.toggle('tg-no-class', !classId);
    if (!classId && activeBoard()) exitBoard();
    if (classId !== tg.classId) {
        clearTimers();
        tg.classId = classId;
        tg.views = {};
    }
    showActiveTab();
    resumeMilestone();
    renderKnots();
    for (const key of ROUND_GAMES) renderGame(key, { keepStage: true });
}

/** Each board gets its painted place once, and every gate its emblem. */
function addScenery(root) {
    root.querySelectorAll('[data-tg-stage]').forEach((stage) => {
        if (!stage.querySelector(':scope > .tg-place')) stage.insertAdjacentHTML('afterbegin', placeHtml(stage.dataset.tgStage));
    });
    root.querySelectorAll('[data-tg-emblem]:empty').forEach((el) => { el.innerHTML = emblemSvg(el.dataset.tgEmblem); });
    restWhenCovered(root);
}

/** The header's two plates: how much this class has trained, and which class it is. */
function renderHeader() {
    const cls = classData();
    const total = cls ? TRAINING_GAME_KEYS.reduce((n, key) => n + roundsOf(key), 0) : 0;
    const wins = document.getElementById('tg-head-wins');
    if (wins) wins.textContent = cls ? `${total} ${total === 1 ? 'win' : 'wins'}` : 'Four games';
    const winsLabel = document.getElementById('tg-head-wins-label');
    if (winsLabel) winsLabel.textContent = cls ? 'Trained so far' : 'Pick a class first';
    const name = document.getElementById('tg-head-class');
    if (name) name.textContent = cls ? (cls.name || 'Your class') : 'No class yet';
    const logo = document.getElementById('tg-head-logo');
    if (logo) logo.textContent = cls ? (cls.logo || '🏰') : '🏰';
}

function showActiveTab() {
    document.querySelectorAll('#tg-tabs [data-tg-game]').forEach((btn) => {
        const on = btn.dataset.tgGame === tg.active;
        btn.classList.toggle('is-active', on);
        btn.setAttribute('aria-selected', String(on));
        btn.tabIndex = on ? 0 : -1;
    });
    document.querySelectorAll('#reward-ideas-tab [data-tg-panel]').forEach((p) => {
        // A game on its way out leaves by itself (trainingGrounds/passage.js).
        if (!p.classList.contains('is-leaving')) p.classList.toggle('hidden', p.dataset.tgPanel !== tg.active);
    });
}

/** Won rounds of any of the four games, wherever they are saved. */
function roundsOf(gameKey) {
    if (!tg.classId) return 0;
    const games = gameKey === 'story' ? classData()?.trainingGrounds : { [gameKey]: gameState(gameKey) };
    return trainingProgress(gameKey, { games, story: state.get('currentStoryData')?.[tg.classId] }).rounds;
}

function renderKnots() {
    for (const key of TRAINING_GAME_KEYS) {
        const el = document.querySelector(`#tg-tabs [data-tg-knots="${key}"]`);
        if (!el) continue;
        const rounds = roundsOf(key);
        el.innerHTML = knotsHtml(rounds);
        el.closest('.tg-gate')?.classList.toggle('is-star-next', tg.classId !== '' && rounds % 2 === 1);
    }
    const storyBar = document.getElementById('sw-milestone');
    if (storyBar) {
        const story = classData()?.trainingGrounds?.story;
        storyBar.innerHTML = tg.classId ? storyMilestoneHtml(roundsOf('story'), { countedToday: !canCountRound(story, getTodayDateString()) }) : '';
    }
    renderHeader();
}

/** Turning the cards happens in the picture the class is already looking at. */
const PICTURE = { reveal: 'recall' };
const STAGE_HTML = { map: mapStageHtml, council: councilStageHtml, hoard: hoardStageHtml };
/** The games whose board this file draws round by round. */
const ROUND_GAMES = Object.keys(STAGE_HTML);

/**
 * Draws the board. Inside a phase only what changed is touched, so nothing the class is looking at
 * starts its entrance again; a new phase is a new picture. A running clock keeps its own fuse.
 */
function drawStage(gameKey, v) {
    const slotEl = slot(gameKey, 'stage');
    const html = STAGE_HTML[gameKey]({ ...v, now: clockNow() });
    const picture = PICTURE[v.phase] || v.phase;
    const same = (PICTURE[slotEl.dataset.phase] || slotEl.dataset.phase) === picture && slotEl.dataset.classId === tg.classId && slotEl.childElementCount;
    if (same) {
        morphInto(slotEl, html, { keep: (from, to) => Boolean(from.dataset?.tgClock) && from.dataset.tgClock === to.dataset?.tgClock });
    } else {
        const hadFocus = slotEl.contains(document.activeElement);
        slotEl.innerHTML = html;
        const classId = tg.classId;
        if (slotEl.dataset.classId === classId && !isIdle(v)) requestAnimationFrame(() => {
            if (tg.classId === classId && tg.active === gameKey && slotEl.dataset.phase === v.phase) showWholeStage(slotEl.closest('[data-tg-stage]'));
        });
        if (hadFocus) (slotEl.querySelector('.tg-cta') || slotEl.querySelector('button:not(:disabled)'))?.focus({ preventScroll: true });
    }
    slotEl.dataset.phase = v.phase;
    slotEl.dataset.classId = tg.classId;
    const stage = slotEl.closest('[data-tg-stage]');
    stage.dataset.phase = v.phase;
    stage.dataset.outcome = v.result ? (v.result.success ? 'win' : 'lose') : '';
    stage.classList.toggle('is-picture-first', v.league === 'prejunior');
    // The ship sails on with every piece of the map.
    if (gameKey === 'map' && !same) stage.style.setProperty('--tg-voyage', String(Math.min(6, v.restored || 0) / 6));
}

/** A new picture has to be seen whole: the page moves up when part of the board is off the screen. */
function showWholeStage(stage) {
    if (!stage?.isConnected || activeBoard() || stage.closest('.hidden, [inert], .is-leaving')) return;
    const box = stage.closest('main')?.getBoundingClientRect() || { top: 0, bottom: window.innerHeight };
    const rect = stage.getBoundingClientRect();
    if (rect.top >= box.top && rect.bottom <= box.bottom) return;
    const still = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    stage.scrollIntoView({ block: 'start', behavior: still ? 'auto' : 'smooth' });
}

function blankStage(gameKey, html, mood) {
    const slotEl = slot(gameKey, 'stage');
    slotEl.innerHTML = html;
    slotEl.dataset.phase = mood;
    const stage = slotEl.closest('[data-tg-stage]');
    stage.dataset.phase = mood;
    stage.dataset.outcome = '';
}

function openContent(gameKey) {
    blankStage(gameKey, loadingStageHtml(gameKey), 'loading');
    slot(gameKey, 'controls').innerHTML = controlsNoClassHtml(true);
    loadContent()
        .then(() => { if (tg.classId) renderGame(gameKey); })
        .catch((error) => {
            console.error('Training Grounds content failed to load:', error);
            blankStage(gameKey, loadFailedHtml(gameKey), 'failed');
            slot(gameKey, 'controls').innerHTML = '';
        });
}

function renderGame(gameKey, { keepStage = false } = {}) {
    const stage = slot(gameKey, 'stage');
    if (!stage) return;
    if (!tg.classId) {
        blankStage(gameKey, noClassHtml(gameKey), 'empty');
        slot(gameKey, 'milestone').innerHTML = '';
        slot(gameKey, 'controls').innerHTML = controlsNoClassHtml();
        slot(gameKey, 'log').innerHTML = logHtml([], false);
        slot(gameKey, 'shelf').innerHTML = shelfHtml(gameKey, [], false);
        slot(gameKey, 'shelf').dataset.shown = '';
        return;
    }
    if (!tg.content) { openContent(gameKey); return; }
    const v = view(gameKey);
    // A round in progress keeps its stage (and its clock) when the class document refreshes.
    if (isIdle(v)) tg.views[gameKey] = homeView(gameKey, keepChoices(v));
    const current = tg.views[gameKey];
    if (!(keepStage && !isIdle(current) && stage.childElementCount && stage.dataset.phase === current.phase)) drawStage(gameKey, current);
    const s = gameState(gameKey);
    morphInto(slot(gameKey, 'milestone'), milestoneHtml(gameKey, s.rounds, { countedToday: !canCountRound(s, getTodayDateString()) }));
    morphInto(slot(gameKey, 'controls'), controlsHtml(gameKey, current));
    morphInto(slot(gameKey, 'log'), logHtml(s.log, true));
    const shelf = slot(gameKey, 'shelf');
    const shelfKey = `${tg.classId}:${s.shelf.length}`;
    if (shelf.dataset.shown !== shelfKey) {
        shelf.innerHTML = shelfHtml(gameKey, s.shelf, true);
        shelf.dataset.shown = shelfKey;
    }
    if (activeBoard()) fitBoard();
}

function settingsLine(gameKey) {
    const league = leagueFor();
    if (!tg.content) return '';
    if (gameKey === 'hoard') {
        const st = hoardSettings(tg.content.hoard.rules, league, hoardLevel(gameState('hoard')));
        const modes = hoardModesFor(tg.content.hoard.modes, league).map((k) => tg.content.hoard.modes[k].label).join(', ');
        return `${st.count} treasures, ${st.watchSeconds} seconds to watch${st.shuffle ? ', and the hoard shuffles' : ''}. Round types: ${modes.replaceAll('?,', '?')}`;
    }
    if (gameKey === 'map') {
        const n = scrapCount(tg.content.map, league);
        return `${n} groups, one scrap each, and ${n + 1} answers to choose from. Fewer groups? Give one group two scraps.`;
    }
    if (gameKey === 'story') {
        const { words, starters, structures } = tg.content.story;
        return `a word bank of ${(words[league] || words.a).length} words, ${structures(league).length} sentence patterns and ${starters(league).length} sentence starters. Two or three children can share every page.`;
    }
    const cs = councilSettings(tg.content.council.rules, league);
    return `${cs.speakers} speakers, about ${cs.seconds} seconds each with the stone. Change the number of speakers before you begin.`;
}

// ─── How to play ─────────────────────────────────────────────────────────────

let howTo = null;

function openHowTo(gameKey, opener) {
    closeHowTo(false);
    const cls = tg.classId ? classData() : null;
    const line = cls ? settingsLine(gameKey) : '';
    const forClass = line ? `For ${cls.questLevel ? `this ${cls.questLevel} class` : 'this class'}: ${line}` : '';
    // Full screen shows only the stage, so the card has to live inside it.
    const host = document.fullscreenElement || document.body;
    const wrap = document.createElement('div');
    wrap.innerHTML = howToHtml(gameKey, { forClass });
    const el = wrap.firstElementChild;
    if (!el) return;
    if (LITE) el.classList.add('is-lite');
    host.appendChild(el);
    const onKey = (event) => {
        if (event.key === 'Escape') { event.preventDefault(); closeHowTo(); return; }
        if (event.key !== 'Tab') return;
        const focusable = [...el.querySelectorAll('button')];
        const first = focusable[0];
        const last = focusable[focusable.length - 1];
        if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus(); }
        else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus(); }
    };
    el.addEventListener('click', (event) => {
        if (event.target.closest('[data-tg-howto-close]')) closeHowTo();
    });
    document.addEventListener('keydown', onKey, true);
    howTo = { el, onKey, opener };
    playSound('click');
    requestAnimationFrame(() => {
        el.classList.add('is-open');
        el.querySelector('.tg-howto__foot .tg-cta')?.focus({ preventScroll: true });
    });
}

function closeHowTo(restoreFocus = true) {
    if (!howTo) return;
    const { el, onKey, opener } = howTo;
    howTo = null;
    document.removeEventListener('keydown', onKey, true);
    el.classList.remove('is-open');
    el.classList.add('is-closing');
    setTimeout(() => el.remove(), 260);
    if (restoreFocus) opener?.focus?.({ preventScroll: true });
}

// ─── Saving a round ──────────────────────────────────────────────────────────

async function saveRound(gameKey, payload) {
    const classId = tg.classId;
    const today = getTodayDateString();
    const before = gameState(gameKey, classId);
    let outcome = recordRound(gameKey, before, { today, ...payload });
    tg.saving = true;
    try {
        const classRef = doc(db, dataPath('classes'), classId);
        const roll = { today, classId, teacherId: state.get('currentUserId'), yearKey: state.getActiveSchoolYearKey(), students: state.get('allStudents'), attendance: state.get('allAttendanceRecords') };
        await runTransaction(db, async (transaction) => {
            const snap = await transaction.get(classRef);
            if (!snap.exists()) throw new Error('Class not found');
            const fresh = normalizeGameState(gameKey, snap.data()?.trainingGrounds?.[gameKey]);
            outcome = recordRound(gameKey, fresh, { today, ...payload });
            const pending = milestoneReceipt({ outcome, ...roll });
            transaction.update(classRef, { [`trainingGrounds.${gameKey}`]: { ...outcome.next, savedAt: Date.now() },
                ...(pending ? { [pendingPath(gameKey, pending.round)]: pending } : {}) });
            outcome.pending = pending;
        });
        tg.saved[`${classId}:${gameKey}`] = { ...outcome.next, savedAt: Date.now() };
    } catch (error) {
        console.error('Training Grounds round save failed:', error);
        showToast('This round could not be saved. Check the connection and try again.', 'error');
        return { ...outcome, counted: false, starMoment: false, failedToSave: true };
    } finally {
        tg.saving = false;
    }
    renderKnots();
    return outcome;
}

const offersInFlight = new Set();
const settledOffers = new Set();
function resumeMilestone() {
    const pending = firstPending(classData(), tg.active);
    if (pending) queueOffer(tg.active, tg.classId, pending);
}
function queueOffer(gameKey, classId, pending, delay = 1400) {
    const school = dataPath('classes');
    const teacher = state.get('currentUserId');
    const year = state.getActiveSchoolYearKey();
    const owner = `${school}/${teacher}/${year}/${classId}/${gameKey}/${pending.round}/${pending.day}`;
    const inScope = () => school === dataPath('classes') && teacher === state.get('currentUserId') && year === state.getActiveSchoolYearKey()
        && currentClassId() === classId && tg.active === gameKey && document.getElementById('reward-ideas-tab')?.isConnected
        && !document.getElementById('reward-ideas-tab').closest('.hidden, [inert]');
    if (!teacher || pending.teacherId !== teacher || pending.yearKey !== year || !inScope() || offersInFlight.has(owner) || settledOffers.has(owner)) return;
    offersInFlight.add(owner);
    // Not a round animation: clearTimers() may safely stop the animation but not this entitlement.
    setTimeout(async () => {
        try {
            if (!inScope() || document.querySelector('.tgm:not(.is-leaving)')) return;
            const m = await import('../ui/modals/trainingMilestone.js');
            if (!inScope()) return;
            if (activeBoard()) await exitBoard();
            const settled = await m.presentPendingMilestone({ gameKey, classId, pending, inScope });
            if (settled) settledOffers.add(owner);
        } catch (error) {
            console.warn('Milestone remains available for the class.', error);
        } finally { offersInFlight.delete(owner); }
    }, delay);
}

async function finishRound(gameKey, payload, applyResult) {
    if (tg.saving) return;
    const classId = tg.classId;
    const outcome = await saveRound(gameKey, payload);
    if (tg.classId !== classId) return;
    applyResult(outcome);
    renderGame(gameKey);
    if (payload.success) {
        playSound('award_2');
        celebrate(gameKey);
    } else {
        playSound('award_undo');
    }
    if (outcome.pending) queueOffer(gameKey, classId, outcome.pending);
}

function celebrate(gameKey) {
    const stage = panel(gameKey)?.querySelector('[data-tg-stage]');
    if (!stage) return;
    stage.classList.remove('is-celebrating');
    void stage.offsetWidth;
    stage.classList.add('is-celebrating');
    later(() => stage.classList.remove('is-celebrating'), 2600);
}

// ─── The Vanishing Hoard ─────────────────────────────────────────────────────

function hoardStart() {
    if (!tg.content) return;
    clearTimers();
    const v = view('hoard');
    const league = leagueFor();
    const c = tg.content.hoard;
    const modes = hoardModesFor(c.modes, league);
    const mode = modes.includes(v.mode) ? v.mode : modes[Math.floor(Math.random() * modes.length)] || 'vanish';
    const lessonWords = v.useWords ? parseLessonWords(v.wordsText) : [];
    const hoard = buildHoard(c, league, hoardLevel(gameState('hoard')), { mode, themeId: v.themeId, lessonWords });
    tg.views.hoard = {
        ...homeView('hoard', keepChoices(v)),
        phase: 'watch', hoard, settings: hoard.settings, clock: startClock(hoard.settings.watchSeconds, clockNow()),
        frames: c.frames[league]?.[mode] || [], marks: {}, flipped: []
    };
    renderGame('hoard');
    playSound('click');
    runClock('hoard', hoardSweep);
}

/**
 * Follows a view's clock: wakes at each new second, writes it, and calls `done` when time is up.
 * The clock is a finish time, so a slow or sleeping computer catches up instead of drifting.
 */
function runClock(gameKey, done) {
    const clock = tg.views[gameKey]?.clock;
    if (!clock) return;
    const step = () => {
        if (tg.views[gameKey]?.clock !== clock) return;
        const now = clockNow();
        const el = slot(gameKey, 'stage')?.querySelector(`[data-tg-clock="${clock.id}"]`);
        const shown = el?.querySelector('[data-tg-countdown]');
        const text = String(clockSeconds(clock, now));
        if (shown && shown.textContent !== text) shown.textContent = text;
        el?.classList.toggle('is-low', clockSeconds(clock, now) <= 3);
        if (clockIsUp(clock, now)) { el?.classList.add('is-up'); done?.(); return; }
        later(step, clockNextIn(clock, now));
    };
    step();
}

function hoardSweep() {
    clearTimers();
    const v = tg.views.hoard;
    if (!v || v.phase !== 'watch') return;
    v.phase = 'sweep';
    v.clock = null;
    renderGame('hoard');
    playSound('writing');
    later(() => {
        if (tg.views.hoard?.phase !== 'sweep') return;
        tg.views.hoard.phase = 'recall';
        renderGame('hoard');
    }, 1700);
}

function hoardMark(id, mark) {
    const v = tg.views.hoard;
    if (!v || v.phase !== 'reveal') return;
    v.marks = { ...v.marks, [id]: mark };
    playSound(mark === 'found' ? 'star1' : 'click');
    const { answerIds, all, mode } = v.hoard;
    const allMarked = answerIds.every((aid) => v.marks[aid]);
    renderGame('hoard');
    if (!allMarked) return;
    const answers = all.filter((t) => answerIds.includes(t.id));
    const missed = answers.filter((t) => v.marks[t.id] === 'missed').map((t) => t.word);
    const success = missed.length === 0;
    const words = answers.map((t) => t.word).join(', ');
    const verb = { vanish: 'Named', intruder: 'Caught', moved: 'Spotted' }[mode] || 'Named';
    later(() => finishRound('hoard', {
        success,
        piece: success ? { emoji: answers[0]?.emoji || '', word: words, note: `${v.hoard.treasures.length} treasures · ${mode}` } : null,
        note: success ? `${verb} ${words}` : `Missed ${missed.join(', ')}`
    }, (outcome) => {
        const s = gameState('hoard');
        tg.views.hoard = { ...tg.views.hoard, phase: 'result', result: { ...outcome, success, missed }, lit: outcome.keepsakeDone ? 8 : s.pieces };
    }), 700);
}

// ─── The Torn Map ────────────────────────────────────────────────────────────

function mapStart(another = false) {
    if (!tg.content) return;
    const v = view('map');
    const league = leagueFor();
    const s = gameState('map');
    const pick = mapRiddleForStep(tg.content.map, league, s, {
        forceReserve: another,
        exclude: another && v.riddle ? [v.riddle.id] : []
    });
    tg.views.map = {
        ...homeView('map', keepChoices(v)),
        phase: 'riddle', riddle: pick.riddle, adventure: pick.adventure, fromReserve: pick.fromReserve,
        frames: tg.content.map.frames[league] || [],
        dealIndex: 0, dealShown: false, openScraps: [], ruled: [], out: [], attempts: 0
    };
    renderGame('map');
}

function mapChoose(i) {
    const v = tg.views.map;
    if (!v || v.phase !== 'pool' || tg.saving) return;
    const r = v.riddle;
    const league = leagueFor();
    v.attempts = (v.attempts || 0) + 1;
    if (i === r.answer) {
        playSound('star2');
        finishRound('map', {
            success: true,
            usedId: r.id,
            keepsakeLabel: mapAdventureName(tg.content.map, league, gameState('map').keepsakeIndex),
            piece: { emoji: r.options[r.answer].emoji, word: r.options[r.answer].word, note: r.ask },
            note: `${r.ask} ${r.options[r.answer].word}${v.attempts > 1 ? ` (${v.attempts} tries)` : ''}`
        }, (outcome) => {
            const s = gameState('map');
            tg.views.map = {
                ...tg.views.map, phase: 'solved', result: { ...outcome, success: true },
                restored: outcome.keepsakeDone ? 6 : s.pieces,
                finale: outcome.keepsakeDone ? (v.adventure?.finale || '') : ''
            };
        });
        return;
    }
    v.out = [...new Set([...(v.out || []), i])];
    if (v.attempts >= MAP_TRIES) {
        finishRound('map', {
            success: false,
            usedId: v.fromReserve ? r.id : '',
            spoil: v.fromReserve ? '' : r.id,
            note: `${r.ask} Not solved (picked ${r.options[i].word})`
        }, (outcome) => {
            tg.views.map = { ...tg.views.map, phase: 'solved', result: { ...outcome, success: false, picked: r.options[i].word }, restored: gameState('map').pieces };
        });
        return;
    }
    playSound('click');
    const hint = hintScrapIndex(r, v.openScraps || []);
    if (hint >= 0) v.openScraps = [...(v.openScraps || []), hint];
    v.wrongNote = hint >= 0
        ? `Not the ${r.options[i].word}! One try left. Group ${hint + 1}’s scrap is now open to help.`
        : `Not the ${r.options[i].word}! One try left. Read every scrap again.`;
    renderGame('map');
}

function mapPrint() {
    const v = tg.views.map;
    if (!v?.riddle) return;
    const win = window.open('', '_blank', 'width=820,height=900');
    if (!win) {
        showToast('Allow pop-ups to print the scraps.', 'info');
        return;
    }
    win.document.write(printableScrapsHtml(v.riddle, classData()?.name || '', { mapName: v.fromReserve ? '' : v.mapName }));
    win.document.close();
}

// ─── The Round Table ─────────────────────────────────────────────────────────

function councilStart(another = false) {
    if (!tg.content) return;
    const prev = tg.views.council;
    const s = gameState('council');
    const exclude = another && prev?.question ? [...s.used, prev.question.id] : s.used;
    const league = leagueFor();
    const c = tg.content.council;
    const cs = councilSettings(c.rules, league);
    const kind = prev?.kind || 'any';
    const question = pickCouncilQuestion(c, league, exclude, Math.random, { kind });
    tg.views.council = {
        ...homeView('council', keepChoices(prev)), phase: 'question', question, kind,
        frames: c.frames[league], kinds: councilKindsFor(c, league), kindMeta: c.kinds,
        voteOptions: c.voteOptions(question), votes: {}, voteLine: '',
        speakers: prev?.phase === 'question' ? prev.speakers : cs.speakers, seconds: cs.seconds,
        speaker: 0, echoed: [], interruptions: 0
    };
    renderGame('council');
}

/** A fresh turn with the Speaking Stone. When its fuse is out nobody is cut off: the teacher passes it on. */
function councilTurn(speaker) {
    clearTimers();
    const v = tg.views.council;
    v.phase = 'speaking';
    v.speaker = speaker;
    v.clock = startClock(v.seconds, clockNow());
    playSound('click');
    renderGame('council');
    runClock('council');
}

function councilClose() {
    clearTimers();
    const v = tg.views.council;
    v.clock = null;
    v.echoes = (v.echoed || []).length;
    v.verdict = councilVerdict({ speakers: v.speakers, echoes: v.echoes, interruptions: v.interruptions });
    v.phase = 'verdict';
    renderGame('council');
}

function councilFinish(success) {
    const v = tg.views.council;
    if (!v || v.phase !== 'verdict') return;
    const vote = v.voteLine ? ` Vote: ${v.voteLine}` : '';
    finishRound('council', {
        success,
        usedId: success ? v.question.id : '',
        piece: success ? { word: v.question.text, note: `${v.speakers} voices, ${v.echoes} echoes${vote ? ` ·${vote}` : ''}` } : null,
        note: `${v.question.text} (${v.speakers} voices${v.interruptions ? `, ${v.interruptions} interruptions` : ''})${vote}`
    }, (outcome) => {
        const s = gameState('council');
        tg.views.council = { ...tg.views.council, phase: 'result', result: { ...outcome, success }, lit: outcome.keepsakeDone ? 6 : s.pieces };
    });
}

// ─── Events ──────────────────────────────────────────────────────────────────

function selectGame(key) {
    if (!TRAINING_GAME_KEYS.includes(key) || key === tg.active) return;
    const panelOf = (game) => document.querySelector(`#reward-ideas-tab [data-tg-panel="${game}"]`);
    const from = panelOf(tg.active); const way = TRAINING_GAME_KEYS.indexOf(key) > TRAINING_GAME_KEYS.indexOf(tg.active) ? 1 : -1;
    tg.active = key;
    writeActiveGame(key);
    passTo(from, panelOf(key), { way, lite: LITE, draw: () => {
        showActiveTab();
        resumeMilestone();
        if (STAGE_HTML[key]) renderGame(key, { keepStage: true });
    } });
}

// ─── Full screen on the board ────────────────────────────────────────────────
// Every game fills the screen with its own board. Where the browser has no Fullscreen API for elements
// (iPhone Safari), the same layout is pinned over the page instead (.is-board). Either way the
// board is zoomed to fit the screen, so every button stays in view on a laptop, a projector or a phone.

const BOARD_CLASS = 'is-board';

function activeBoard() {
    const fs = document.fullscreenElement;
    if (fs?.matches?.('[data-tg-board]')) return fs;
    return document.querySelector(`#reward-ideas-tab [data-tg-board].${BOARD_CLASS}`);
}

function setBoardLabels() {
    const on = Boolean(activeBoard());
    document.querySelectorAll('#reward-ideas-tab [data-tg-action="fullscreen"]').forEach((btn) => {
        const span = btn.querySelector('span');
        if (span) span.textContent = on ? 'Exit full screen' : 'Full screen';
        btn.querySelector('i')?.classList.toggle('fa-expand', !on);
        btn.querySelector('i')?.classList.toggle('fa-compress', on);
        btn.setAttribute('aria-pressed', String(on));
    });
}

function leavePinnedBoard() {
    document.querySelectorAll(`#reward-ideas-tab [data-tg-board].${BOARD_CLASS}`).forEach((el) => el.classList.remove(BOARD_CLASS));
    document.documentElement.classList.remove('tg-board-open');
    document.removeEventListener('keydown', onPinnedKey, true);
}

function onPinnedKey(event) {
    if (event.key !== 'Escape' || howTo) return;
    event.preventDefault();
    exitBoard();
}

/** Leaves full screen (real or pinned). Resolves once the page is back. */
function exitBoard() {
    if (document.fullscreenElement) {
        return (document.exitFullscreen?.() || Promise.resolve()).catch(quietly('features/trainingGrounds.js'));
    }
    if (activeBoard()) {
        leavePinnedBoard();
        onBoardChange();
    }
    return Promise.resolve();
}

function enterBoard(board) {
    settlePassage();
    const pin = () => {
        board.classList.add(BOARD_CLASS);
        document.documentElement.classList.add('tg-board-open');
        document.addEventListener('keydown', onPinnedKey, true);
        onBoardChange();
    };
    if (typeof board.requestFullscreen === 'function' && document.fullscreenEnabled !== false) {
        board.requestFullscreen({ navigationUI: 'hide' }).catch(pin);
    } else {
        pin();
    }
}

function toggleFullscreen(btn) {
    const board = btn.closest('[data-tg-board]');
    if (!board) return;
    if (activeBoard()) exitBoard();
    else enterBoard(board);
}

let fitFrame = 0;
/** Zooms the board's play area so its whole content fits the screen. */
function fitBoard() {
    cancelAnimationFrame(fitFrame);
    fitFrame = requestAnimationFrame(() => {
        document.querySelectorAll('#reward-ideas-tab [data-tg-fit]').forEach((el) => {
            if (!el.closest(`[data-tg-board]:fullscreen, [data-tg-board].${BOARD_CLASS}`)) el.style.removeProperty('zoom');
        });
        const board = activeBoard();
        const area = board?.querySelector('[data-tg-fit]:not(.hidden)');
        if (!area) return;
        const fits = (z) => {
            area.style.zoom = String(z);
            return area.scrollHeight <= area.clientHeight + 1 && area.scrollWidth <= area.clientWidth + 1;
        };
        // Big screens may grow the board; small ones shrink it, but text stays readable.
        const roomy = Math.min(window.innerWidth / 1100, window.innerHeight / 700);
        const max = Math.max(1, Math.min(1.75, roomy));
        if (fits(max)) return;
        // Phones keep text readable and scroll a little instead (the buttons stay pinned).
        let lo = window.innerWidth < 600 ? 0.8 : 0.6;
        let hi = max;
        if (!fits(lo)) return;
        for (let i = 0; i < 7; i += 1) {
            const mid = (lo + hi) / 2;
            if (fits(mid)) lo = mid; else hi = mid;
        }
        area.style.zoom = String(Math.floor(lo * 100) / 100);
    });
}

function onBoardChange() {
    if (!document.fullscreenElement) document.documentElement.classList.toggle('tg-board-open', Boolean(activeBoard()));
    setBoardLabels();
    fitBoard();
}

function toggleIn(list, item) {
    const set = new Set(list || []);
    if (set.has(item)) set.delete(item); else set.add(item);
    return [...set];
}

function handleAction(action, btn) {
    const v = (key) => tg.views[key];
    switch (action) {
        case 'fullscreen': return toggleFullscreen(btn);
        case 'hoard-start': return hoardStart();
        case 'hoard-sweep': return hoardSweep();
        case 'hoard-mode':
            if (v('hoard')?.phase !== 'vault') return;
            v('hoard').mode = btn.dataset.mode || 'auto';
            playSound('click');
            return renderGame('hoard');
        case 'hoard-theme':
            if (v('hoard')?.phase !== 'vault') return;
            v('hoard').themeId = btn.dataset.theme || '';
            playSound('click');
            return renderGame('hoard');
        case 'reload': return renderGame(tg.active);
        case 'hoard-check':
            if (v('hoard')?.phase !== 'recall') return;
            v('hoard').phase = 'reveal';
            return renderGame('hoard');
        case 'hoard-flip':
            if (v('hoard')?.phase !== 'reveal') return;
            v('hoard').flipped = [...new Set([...(v('hoard').flipped || []), btn.dataset.id])];
            playSound('click');
            return renderGame('hoard');
        case 'hoard-mark': return hoardMark(btn.dataset.id, btn.dataset.mark);
        case 'hoard-home': return goHome('hoard');
        case 'hoard-abandon': return goHome('hoard');
        case 'map-start': return mapStart();
        case 'map-another': return mapStart(true);
        case 'map-deal':
            v('map').phase = 'deal';
            v('map').dealIndex = 0;
            v('map').dealShown = false;
            return renderGame('map');
        case 'map-show-scrap':
            v('map').dealShown = true;
            playSound('click');
            return renderGame('map');
        case 'map-next-scrap':
            v('map').dealIndex += 1;
            v('map').dealShown = false;
            return renderGame('map');
        case 'map-pool':
            v('map').phase = 'pool';
            return renderGame('map');
        case 'map-toggle-scrap':
            v('map').openScraps = toggleIn(v('map').openScraps, Number(btn.dataset.i));
            return renderGame('map');
        case 'map-ruleout':
            if (v('map')?.phase !== 'pool') return;
            v('map').ruled = toggleIn(v('map').ruled, Number(btn.dataset.i));
            playSound('click');
            return renderGame('map');
        case 'map-choose': return mapChoose(Number(btn.dataset.i));
        case 'map-print': return mapPrint();
        case 'map-home':
        case 'map-abandon': return goHome('map');
        case 'council-start': return councilStart();
        case 'council-another': return councilStart(true);
        case 'council-kind':
            if (v('council')?.phase !== 'question') return;
            v('council').kind = btn.dataset.kind || 'any';
            return councilStart(true);
        case 'council-speakers': {
            const c = v('council');
            c.speakers = Math.max(2, Math.min(12, c.speakers + Number(btn.dataset.d || 0)));
            return renderGame('council');
        }
        case 'council-begin':
            return councilTurn(1);
        case 'council-echo': {
            const c = v('council');
            const was = (c.echoed || []).includes(c.speaker);
            c.echoed = toggleIn(c.echoed, c.speaker);
            if (!was) playSound('star1');
            return renderGame('council');
        }
        case 'council-interrupt':
            v('council').interruptions += 1;
            return renderGame('council');
        case 'council-pass':
            return councilTurn(v('council').speaker + 1);
        case 'council-close': return councilClose();
        case 'council-vote':
            if (v('council')?.phase !== 'verdict') return;
            v('council').phase = 'vote';
            return renderGame('council');
        case 'council-vote-step': {
            const c = v('council');
            if (c?.phase !== 'vote') return;
            const i = Number(btn.dataset.i);
            c.votes = { ...c.votes, [i]: Math.max(0, Math.min(40, (c.votes?.[i] || 0) + Number(btn.dataset.d || 0))) };
            playSound('click');
            return renderGame('council');
        }
        case 'council-vote-done': {
            const c = v('council');
            if (c?.phase !== 'vote') return;
            c.voteLine = voteSummary(c.voteOptions, c.votes);
            c.phase = 'verdict';
            playSound('star1');
            return renderGame('council');
        }
        case 'council-honour': return councilFinish(true);
        case 'council-fail': return councilFinish(false);
        case 'council-home':
        case 'council-abandon': return goHome('council');
        default: return undefined;
    }
}

function bindOnce(root) {
    if (tg.bound) return;
    tg.bound = true;
    root.addEventListener('click', (event) => {
        const help = event.target.closest('[data-tg-help]');
        if (help && root.contains(help)) {
            openHowTo(help.dataset.tgHelp, help);
            return;
        }
        const tab = event.target.closest('#tg-tabs [data-tg-game]');
        if (tab) {
            selectGame(tab.dataset.tgGame);
            return;
        }
        const btn = event.target.closest('[data-tg-action]');
        if (!btn || btn.disabled || !root.contains(btn)) return;
        if (!tg.classId) return;
        handleAction(btn.dataset.tgAction, btn);
    });
    root.querySelector('#tg-tabs')?.addEventListener('keydown', (event) => {
        if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) return;
        const keys = TRAINING_GAME_KEYS;
        let i = keys.indexOf(tg.active);
        if (event.key === 'ArrowLeft') i = (i + keys.length - 1) % keys.length;
        if (event.key === 'ArrowRight') i = (i + 1) % keys.length;
        if (event.key === 'Home') i = 0;
        if (event.key === 'End') i = keys.length - 1;
        event.preventDefault();
        selectGame(keys[i]);
        document.getElementById(`tg-tab-${keys[i]}`)?.focus();
    });
    root.addEventListener('change', (event) => {
        const input = event.target.closest('[data-tg-input="hoard-use-words"]');
        if (!input) return;
        view('hoard').useWords = input.checked;
        renderGame('hoard');
        if (input.checked) slot('hoard', 'controls')?.querySelector('[data-tg-input="hoard-words"]')?.focus();
    });
    root.addEventListener('input', (event) => {
        const area = event.target.closest('[data-tg-input="hoard-words"]');
        if (area) view('hoard').wordsText = area.value;
    });
    document.addEventListener('fullscreenchange', onBoardChange);
    // storyWeaver.js reports a new page this way (it does not import this module).
    document.addEventListener('tg:earned-story-milestone', ({ detail }) => queueOffer('story', detail.classId, detail.pending, 0));
    document.addEventListener('tg:progress', () => {
        renderKnots();
        if (activeBoard()) fitBoard();
    });
    document.addEventListener('tg:leave-board', () => { if (activeBoard()) exitBoard(); });
    window.addEventListener('resize', () => { if (activeBoard()) fitBoard(); });
}

/** For training-grounds-preview.html only: put a game straight into a phase, no Firestore. */
export const trainingGroundsTestHooks = {
    loadContent,
    view: (gameKey) => view(gameKey),
    setView(gameKey, patch) {
        tg.views[gameKey] = { ...view(gameKey), ...patch };
        renderGame(gameKey);
    },
    act(action, data = {}) {
        const btn = document.createElement('button');
        Object.assign(btn.dataset, data);
        handleAction(action, btn);
    },
    select: selectGame
};
