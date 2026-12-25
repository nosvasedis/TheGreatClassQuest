// /ui/modals/rankings.js
import { heroFaceAttr } from '../core/heroFace.mjs';
import '../../styles/hero_logs.css';
import * as state from '../../state.js';
import * as utils from '../../utils.js';
import { getNormalizedPercentForScore } from '../../features/assessmentConfig.js';
import { buildHeroTieStats, rankHeroes } from '../../features/heroRanking.js';
import { classHeroBoonEligibility } from '../../features/heroMonthStandings.js';
import { showAnimatedModal } from './base.js';
import { showToast } from '../effects.js';
import { renderBoonSponsorPicker } from '../boonSponsorPicker.js';
import { absentIdsOn } from '../../features/attendancePending.mjs';
import { isMonthFinaleLesson, monthFinaleContextFrom } from '../../features/monthFinale.js';
import {
    PEER_BOON_BASE_STARS,
    PEER_BOON_COST,
    PEER_BOON_DAILY_CAP,
    calculatePatronGiftEffects
} from '../../features/heroClasses.js';
import { canUseFeature } from '../../utils/subscription.js';
import {
    mergeMonthlyStarsFromArchivedHistoryAndAwardLogs,
    sumMonthlyStarCreditsByStudentFromAwardLogs
} from '../../features/awardLogReasonMeta.js';
import { getLiveYearGoldFromAppState } from '../../utils/yearGold.js';

import { getSchoolYearStartMonthDate, getViewableCompletedMonthStart } from '../../utils/schoolYear.js';

let rankingsViewDate = new Date();

function getArchiveStartMonth() {
    return getSchoolYearStartMonthDate(
        state.getActiveSchoolYearStartDate(),
        state.getActiveSchoolYearKey()
    ) || new Date(new Date().getFullYear(), new Date().getMonth(), 1);
}

function getLatestViewableArchiveMonth(ref = new Date()) {
    return getViewableCompletedMonthStart({
        startsAt: state.getActiveSchoolYearStartDate(),
        yearKey: state.getActiveSchoolYearKey(),
        now: ref
    });
}

// --- STUDENT RANKINGS MODAL (HERO LOGS: MONTHLY RANKS ARCHIVE) ---

// What the teacher is looking at; kept while stepping through months.
const heroLogsView = { view: 'global', league: null, classId: null, query: '' };
let heroLogsData = null; // { monthKey, logs, scores }
let heroLogsToken = 0;
// Loaded lazily from constants.js the first time the modal opens.
let heroLogsLeagues = [];
const heroLogsLeagueHelpers = {};

function escapeHl(value) {
    return String(value ?? '')
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;');
}

function formatHlStars(value) {
    return String(Math.round((Number(value) || 0) * 4) / 4);
}

/** Every sealed month of this school year, oldest first. */
function listSealedMonths() {
    const start = getArchiveStartMonth();
    const ceiling = getLatestViewableArchiveMonth(new Date());
    if (!start || !ceiling) return [];
    const months = [];
    const cursor = new Date(start.getFullYear(), start.getMonth(), 1);
    while (cursor <= ceiling && months.length < 24) {
        months.push(new Date(cursor));
        cursor.setMonth(cursor.getMonth() + 1);
    }
    return months;
}

function getMyClassesSorted() {
    return [...(state.get('allTeachersClasses') || [])].sort((a, b) => (a.name || '').localeCompare(b.name || ''));
}

function getLeaguesWithClasses(allLeagues) {
    const used = new Set((state.get('allSchoolClasses') || []).map((c) => c.questLevel).filter(Boolean));
    const withClasses = allLeagues.filter((league) => used.has(league));
    return withClasses.length ? withClasses : allLeagues;
}

function resolveHeroLogsFilters(allLeagues) {
    const leagues = getLeaguesWithClasses(allLeagues);
    if (!leagues.includes(heroLogsView.league)) {
        const preferred = state.get('globalSelectedLeague');
        heroLogsView.league = leagues.includes(preferred) ? preferred : leagues[0] || null;
    }
    const mine = getMyClassesSorted();
    if (!mine.some((c) => c.id === heroLogsView.classId)) {
        const selected = state.get('globalSelectedClassId');
        heroLogsView.classId = mine.some((c) => c.id === selected) ? selected : (mine[0]?.id || null);
    }
    return { leagues, mine };
}

function heroLogsControlsHtml(allLeagues) {
    const months = listSealedMonths();
    const activeKey = utils.getMonthKey(rankingsViewDate);
    const index = months.findIndex((m) => utils.getMonthKey(m) === activeKey);
    const monthDisplay = rankingsViewDate.toLocaleString('en-GB', { month: 'long', year: 'numeric' });
    const { leagues, mine } = resolveHeroLogsFilters(allLeagues);
    const { getQuestLeagueDefinition } = heroLogsLeagueHelpers;

    const pips = months.map((m) => {
        const key = utils.getMonthKey(m);
        const on = key === activeKey;
        return `<button type="button" class="hl-pip${on ? ' is-active' : ''}" data-hl-month="${key}" aria-pressed="${on}" title="${escapeHl(m.toLocaleString('en-GB', { month: 'long', year: 'numeric' }))}">${escapeHl(m.toLocaleString('en-GB', { month: 'short' }))}</button>`;
    }).join('');

    const isGlobal = heroLogsView.view === 'global';
    const picks = isGlobal
        ? leagues.map((league) => {
            const icon = getQuestLeagueDefinition?.(league)?.pickerIcon || 'fa-shield-halved';
            const on = league === heroLogsView.league;
            return `<button type="button" class="hl-pick${on ? ' is-active' : ''}" data-hl-league="${escapeHl(league)}" aria-pressed="${on}"><i class="fas ${escapeHl(icon)}" aria-hidden="true"></i><span>${escapeHl(league)}</span></button>`;
        }).join('')
        : (mine.length
            ? mine.map((c) => {
                const on = c.id === heroLogsView.classId;
                return `<button type="button" class="hl-pick${on ? ' is-active' : ''}" data-hl-class="${escapeHl(c.id)}" aria-pressed="${on}"><span aria-hidden="true">${escapeHl(c.logo || '🏫')}</span><span>${escapeHl(c.name)}</span></button>`;
            }).join('')
            : '<span class="hl-picks__none">You have no classes yet.</span>');

    return `
        <div class="hl-rail">
            <button type="button" class="hl-rail__step" data-hl-step="-1" aria-label="Earlier month" ${index <= 0 ? 'disabled' : ''}><i class="fas fa-chevron-left" aria-hidden="true"></i></button>
            <div class="hl-rail__center">
                <span class="hl-rail__seal" aria-hidden="true"><i class="fas fa-stamp"></i></span>
                <div class="hl-rail__label">
                    <span class="hl-rail__kicker">Sealed month</span>
                    <span class="hl-rail__month font-title">${escapeHl(monthDisplay)}</span>
                </div>
            </div>
            <button type="button" class="hl-rail__step" data-hl-step="1" aria-label="Later month" ${index < 0 || index >= months.length - 1 ? 'disabled' : ''}><i class="fas fa-chevron-right" aria-hidden="true"></i></button>
            ${months.length > 1 ? `<div class="hl-pips" role="group" aria-label="Jump to a month">${pips}</div>` : ''}
        </div>
        <div class="hl-scope">
            <div class="hl-seg" role="group" aria-label="Which heroes" style="--seg-i:${isGlobal ? 0 : 1}">
                <span class="hl-seg__thumb" aria-hidden="true"></span>
                <button type="button" class="hl-seg__btn${isGlobal ? ' is-active' : ''}" data-hl-view="global" aria-pressed="${isGlobal}"><i class="fas fa-globe" aria-hidden="true"></i><span>Whole league</span></button>
                <button type="button" class="hl-seg__btn${isGlobal ? '' : ' is-active'}" data-hl-view="class" aria-pressed="${!isGlobal}"><i class="fas fa-chalkboard-user" aria-hidden="true"></i><span>My classes</span></button>
            </div>
            <label class="hl-search">
                <i class="fas fa-magnifying-glass" aria-hidden="true"></i>
                <input type="search" class="hl-search__input" placeholder="Find a hero…" aria-label="Find a hero" autocomplete="off" value="${escapeHl(heroLogsView.query)}">
            </label>
        </div>
        <div class="hl-picks" role="group" aria-label="${isGlobal ? 'League' : 'Class'}">${picks}</div>`;
}


/** Rank exactly like the Ceremony (features/heroRanking.js: stars, then 3★ / 2★ awards, variety, academic average). */
function rankHeroesForMonth(students, scores, logs, monthKey) {
    const allWrittenScores = state.get('allWrittenScores') || [];
    const allClasses = state.get('allSchoolClasses') || [];
    const [year, month] = monthKey.split('-').map(Number);

    const ranked = rankHeroes(students.map((s) => {
        const cls = allClasses.find((c) => c.id === s.classId);
        const sLogs = logs.filter((l) => l.studentId === s.id);
        const sScores = allWrittenScores.filter((sc) => {
            if (sc.studentId !== s.id || !sc.date) return false;
            const d = utils.parseFlexibleDate(sc.date);
            return d && d.getMonth() === (month - 1) && d.getFullYear() === year;
        });
        return {
            ...s,
            stars: scores[s.id] || 0,
            className: cls?.name,
            classLogo: cls?.logo,
            stats: { ...buildHeroTieStats(sLogs, sScores, getNormalizedPercentForScore), awards: sLogs.length }
        };
    }));

    return ranked.map((s, i) => ({
        ...s,
        ceremonyRank: s.rank,
        tiedWithPrev: i > 0 && ranked[i - 1].rank === s.rank
    }));
}

function hlPortrait(s, size = '') {
    return s.avatar
        ? `<img src="${escapeHl(s.avatar)}" alt="" loading="lazy" decoding="async" class="hl-portrait${size}">`
        : `<span${heroFaceAttr(s.id)} class="hl-portrait${size} hl-portrait--initial" aria-hidden="true">${escapeHl((s.name || '?').charAt(0))}</span>`;
}

function hlPodiumHtml(top, showClass) {
    const metal = ['gold', 'silver', 'bronze'];
    const order = [1, 0, 2].filter((i) => top[i]);
    return `
        <section class="hl-podium" aria-label="Top heroes">
            ${order.map((i) => {
                const s = top[i];
                const tone = metal[Math.min(s.ceremonyRank, 3) - 1] || 'bronze';
                return `
                <figure class="hl-spot hl-spot--${tone}">
                    ${tone === 'gold' ? '<span class="hl-spot__crown" aria-hidden="true"><i class="fas fa-crown"></i></span>' : ''}
                    <div class="hl-spot__frame">${hlPortrait(s, ' hl-portrait--lg')}</div>
                    <figcaption>
                        <span class="hl-spot__name">${escapeHl(s.name)}</span>
                        ${showClass ? `<span class="hl-spot__class">${escapeHl(s.classLogo || '')} ${escapeHl(s.className || '')}</span>` : ''}
                        <span class="hl-spot__stars"><i class="fas fa-star" aria-hidden="true"></i>${formatHlStars(s.stars)}</span>
                    </figcaption>
                    <div class="hl-spot__plinth"><span class="font-title">${s.ceremonyRank}</span></div>
                </figure>`;
            }).join('')}
        </section>`;
}

function hlRowHtml(s, topStars, showClass, myClassIds, index) {
    const width = topStars > 0 ? Math.max(4, Math.round((s.stars / topStars) * 100)) : 0;
    const tone = s.ceremonyRank <= 3 ? ` hl-row--top${s.ceremonyRank}` : '';
    const chips = [
        showClass && s.className ? `<span class="hl-chip hl-chip--class">${escapeHl(s.classLogo || '')} ${escapeHl(s.className)}</span>` : '',
        showClass && myClassIds.has(s.classId) ? '<span class="hl-chip hl-chip--mine">Your class</span>' : '',
        s.tiedWithPrev ? '<span class="hl-chip hl-chip--tie">Tied</span>' : '',
        s.stats.count3 > 0 ? `<span class="hl-chip hl-chip--big" title="Awards worth 3 stars or more">${s.stats.count3}× big award${s.stats.count3 === 1 ? '' : 's'}</span>` : '',
    ].filter(Boolean).join('');
    return `
        <li class="hl-row${tone}" style="--i:${Math.min(index, 14)}">
            <span class="hl-shield"><span class="hl-shield__num font-title">${s.ceremonyRank}</span></span>
            ${hlPortrait(s)}
            <div class="hl-row__body">
                <p class="hl-row__name">${escapeHl(s.name)}</p>
                ${chips ? `<div class="hl-row__chips">${chips}</div>` : ''}
                <span class="hl-row__bar" aria-hidden="true"><span style="width:${width}%"></span></span>
            </div>
            <span class="hl-row__stars"><span class="font-title">${formatHlStars(s.stars)}</span><i class="fas fa-star" aria-hidden="true"></i></span>
        </li>`;
}

function renderHeroLogsList() {
    const contentEl = document.getElementById('global-leaderboard-content');
    if (!contentEl || !heroLogsData) return;
    const { monthKey, logs, scores } = heroLogsData;
    const allStudents = state.get('allStudents') || [];
    const allClasses = state.get('allSchoolClasses') || [];
    const isGlobal = heroLogsView.view === 'global';
    const myClassIds = new Set((state.get('allTeachersClasses') || []).map((c) => c.id));

    let students;
    let scopeLabel;
    if (isGlobal) {
        const classIds = new Set(allClasses.filter((c) => c.questLevel === heroLogsView.league).map((c) => c.id));
        students = allStudents.filter((s) => classIds.has(s.classId));
        scopeLabel = `${heroLogsView.league || ''} League`;
    } else {
        students = allStudents.filter((s) => s.classId === heroLogsView.classId);
        const cls = allClasses.find((c) => c.id === heroLogsView.classId);
        scopeLabel = cls ? `${cls.logo || ''} ${cls.name}` : 'My class';
    }

    if (!students.length) {
        contentEl.innerHTML = `
            <div class="hl-empty">
                <span class="hl-empty__art" aria-hidden="true"><i class="fas fa-feather-pointed"></i></span>
                <p class="hl-empty__title font-title">No heroes here yet</p>
                <p class="hl-empty__text">${isGlobal ? 'No classes play in this league.' : 'This class has no students on its roll.'}</p>
            </div>`;
        return;
    }

    const ranked = rankHeroesForMonth(students, scores, logs, monthKey);
    const shining = ranked.filter((s) => s.stars > 0);
    const waiting = ranked.filter((s) => !(s.stars > 0));
    const totalStars = shining.reduce((sum, s) => sum + s.stars, 0);
    const topStars = shining[0]?.stars || 0;
    const query = heroLogsView.query.trim().toLowerCase();

    const summary = `
        <div class="hl-summary">
            <span class="hl-summary__scope">${escapeHl(scopeLabel)}</span>
            <span class="hl-summary__stat"><i class="fas fa-user-shield" aria-hidden="true"></i><strong>${shining.length}</strong> of ${ranked.length} heroes ranked</span>
            <span class="hl-summary__stat"><i class="fas fa-star" aria-hidden="true"></i><strong>${formatHlStars(totalStars)}</strong> stars</span>
        </div>`;

    if (query) {
        const hits = ranked.filter((s) => (s.name || '').toLowerCase().includes(query));
        contentEl.innerHTML = summary + (hits.length
            ? `<ol class="hl-ranks">${hits.map((s, i) => hlRowHtml(s, topStars, isGlobal, myClassIds, i)).join('')}</ol>`
            : `<p class="hl-noresults">No hero called “${escapeHl(heroLogsView.query.trim())}” in ${escapeHl(scopeLabel)}.</p>`);
        return;
    }

    if (!shining.length) {
        contentEl.innerHTML = summary + `
            <div class="hl-empty">
                <span class="hl-empty__art" aria-hidden="true"><i class="fas fa-moon"></i></span>
                <p class="hl-empty__title font-title">A quiet month</p>
                <p class="hl-empty__text">No stars were recorded for these heroes this month.</p>
            </div>`;
        return;
    }

    const podium = shining.slice(0, 3);
    const rest = shining.slice(3);
    const waitingHtml = waiting.length ? `
        <details class="hl-waiting">
            <summary><i class="fas fa-seedling" aria-hidden="true"></i> Still to shine <span>${waiting.length}</span><i class="fas fa-chevron-down hl-waiting__caret" aria-hidden="true"></i></summary>
            <ul class="hl-waiting__list">${waiting.map((s) => `<li>${hlPortrait(s, ' hl-portrait--sm')}<span>${escapeHl(s.name)}</span></li>`).join('')}</ul>
        </details>` : '';

    contentEl.innerHTML = summary
        + hlPodiumHtml(podium, isGlobal)
        + (rest.length ? `<ol class="hl-ranks">${rest.map((s, i) => hlRowHtml(s, topStars, isGlobal, myClassIds, i)).join('')}</ol>` : '')
        + waitingHtml;
}

function bindHeroLogsControls(controlsEl) {
    if (!controlsEl || controlsEl.dataset.bound) return;
    controlsEl.dataset.bound = '1';
    controlsEl.addEventListener('click', (e) => {
        const step = e.target.closest('[data-hl-step]');
        if (step && !step.disabled) {
            const months = listSealedMonths();
            const index = months.findIndex((m) => utils.getMonthKey(m) === utils.getMonthKey(rankingsViewDate));
            const next = months[index + Number(step.dataset.hlStep)];
            if (next) {
                rankingsViewDate = new Date(next);
                openStudentRankingsModal(false);
            }
            return;
        }
        const pip = e.target.closest('[data-hl-month]');
        if (pip && !pip.classList.contains('is-active')) {
            const [y, m] = pip.dataset.hlMonth.split('-').map(Number);
            rankingsViewDate = new Date(y, m - 1, 1);
            openStudentRankingsModal(false);
            return;
        }
        const viewBtn = e.target.closest('[data-hl-view]');
        if (viewBtn && viewBtn.dataset.hlView !== heroLogsView.view) {
            heroLogsView.view = viewBtn.dataset.hlView;
            refreshHeroLogsControls();
            renderHeroLogsList();
            return;
        }
        const leagueBtn = e.target.closest('[data-hl-league]');
        if (leagueBtn) {
            heroLogsView.league = leagueBtn.dataset.hlLeague;
            state.setGlobalSelectedLeague(heroLogsView.league, false);
            refreshHeroLogsControls();
            renderHeroLogsList();
            return;
        }
        const classBtn = e.target.closest('[data-hl-class]');
        if (classBtn) {
            heroLogsView.classId = classBtn.dataset.hlClass;
            refreshHeroLogsControls();
            renderHeroLogsList();
        }
    });
    controlsEl.addEventListener('input', (e) => {
        if (!e.target.closest('.hl-search__input')) return;
        heroLogsView.query = e.target.value;
        renderHeroLogsList();
    });
}


function refreshHeroLogsControls() {
    const controlsEl = document.getElementById('global-leaderboard-controls');
    if (!controlsEl || !rankingsViewDate) return;
    const focusedSearch = document.activeElement?.classList?.contains('hl-search__input');
    controlsEl.innerHTML = heroLogsControlsHtml(heroLogsLeagues);
    controlsEl.querySelector('.hl-pip.is-active')?.scrollIntoView({ block: 'nearest', inline: 'center' });
    if (focusedSearch) controlsEl.querySelector('.hl-search__input')?.focus();
}

export async function openStudentRankingsModal(resetDate = true) {
    const modalId = 'global-leaderboard-modal';
    const controlsEl = document.getElementById('global-leaderboard-controls');
    const contentEl = document.getElementById('global-leaderboard-content');
    const token = ++heroLogsToken;

    // Archives never include the in-progress month, and never last year's months.
    if (resetDate) {
        rankingsViewDate = getLatestViewableArchiveMonth();
        heroLogsView.query = '';
        heroLogsView.league = null;
        heroLogsView.classId = null;
    }

    if (!rankingsViewDate) {
        if (controlsEl) controlsEl.innerHTML = '';
        contentEl.innerHTML = `
            <div class="hl-empty hl-empty--year">
                <span class="hl-empty__art" aria-hidden="true"><i class="fas fa-hourglass-half"></i></span>
                <p class="hl-empty__title font-title">A new year of legends</p>
                <p class="hl-empty__text">This year's monthly ranks open after the first school month closes. Last year's logs stay in last year's archive.</p>
            </div>`;
        if (resetDate) showAnimatedModal(modalId);
        return;
    }

    if (!heroLogsLeagues.length) {
        const constants = await import('../../constants.js');
        heroLogsLeagues = constants.questLeagues;
        heroLogsLeagueHelpers.getQuestLeagueDefinition = constants.getQuestLeagueDefinition;
    }

    bindHeroLogsControls(controlsEl);
    refreshHeroLogsControls();

    const activeMonthKey = utils.getMonthKey(rankingsViewDate);
    contentEl.innerHTML = `
        <div class="hl-loading" aria-live="polite">
            <p><i class="fas fa-book-open" aria-hidden="true"></i> Opening the ${escapeHl(rankingsViewDate.toLocaleString('en-GB', { month: 'long' }))} pages…</p>
            ${'<div class="hl-skeleton"><span></span><span></span><span></span></div>'.repeat(4)}
        </div>`;

    if (resetDate) showAnimatedModal(modalId);

    // Fetch the month's logs (for tie-breakers) and its archived totals.
    let scores = {};
    let logs = [];
    try {
        const { fetchLogsForMonth } = await import('../../db/queries.js');
        const { fetchMonthlyHistory } = await import('../../state.js');
        const [year, month] = activeMonthKey.split('-').map(Number);
        const timeoutPromise = new Promise((_, reject) => setTimeout(() => reject(new Error('Timeout')), 5000));
        const [logsResult, archivedRows] = await Promise.all([
            Promise.race([fetchLogsForMonth(year, month), timeoutPromise]).catch(() => []),
            fetchMonthlyHistory(activeMonthKey).catch(() => ({}))
        ]);
        logs = logsResult || [];
        scores = mergeMonthlyStarsFromArchivedHistoryAndAwardLogs(sumMonthlyStarCreditsByStudentFromAwardLogs(logs), archivedRows || {});
    } catch (e) { console.error(e); }

    // A later month was chosen while this one loaded.
    if (token !== heroLogsToken) return;

    heroLogsData = { monthKey: activeMonthKey, logs, scores };
    renderHeroLogsList();
}

export function openBestowBoonModal(receiverId) {
    const receiver = state.get('allStudents').find(s => s.id === receiverId);
    if (!receiver) return;

    // --- RULE 1: DAILY LIMIT CHECK (Max 4 per class per day) ---
    const today = utils.getTodayDateString();
    const classBoonsToday = state.get('allAwardLogs').filter(l =>
        l.classId === receiver.classId &&
        l.date === today &&
        l.reason === 'peer_boon'
    ).length;

    if (classBoonsToday >= PEER_BOON_DAILY_CAP) {
        showToast("Daily limit reached: The class has already bestowed 4 Boons today!", "error");
        return;
    }

    // --- RULE 2: ELIGIBILITY CHECK ---
    // The bottom three places on the Hero's Challenge board, or level on stars
    // with a classmate (features/heroBoonEligibility.js).
    const scores = state.get('allStudentScores');
    const studentsInClass = state.get('allStudents').filter(s => s.classId === receiver.classId);
    const { eligibleIds, starsById } = classHeroBoonEligibility(receiver.classId);

    if (!eligibleIds.has(receiverId)) {
        showToast("Boons are for the Bottom 3 or Tied students only!", "error");
        return;
    }

    // --- PROCEED TO OPEN MODAL ---
    const modal = document.getElementById('bestow-boon-modal');
    document.getElementById('boon-receiver-name').innerText = receiver.name;
    modal.dataset.receiverId = receiverId;

    // Get all other students in the same class (Potential Senders)
    const classmates = studentsInClass.filter(s => s.id !== receiverId);
    const select = document.getElementById('boon-sender-select');

    const pickerOptions = [];
    const heroProgressionEnabled = canUseFeature('heroProgression');
    if (classmates.length === 0) {
        select.innerHTML = `<option value="">No other students in class</option>`;
    } else {
        const monthKey = utils.getLocalMonthKey();
        const placeholder = '<option value="" disabled selected>-- Select a Sponsor --</option>';
        // A hero who is away today is not in the room, so they cannot sponsor a boon.
        const awayIds = absentIdsOn(state.get('allAttendanceRecords') || [], today);
        const optionsHtml = classmates.map(s => {
            const scoreData = scores.find(sc => sc.id === s.id);
            const gold = getLiveYearGoldFromAppState(scoreData, state);
            const freeBoonUses = Number(scoreData?.peerBoonFreeUses) || 0;
            const isMonthFree = scoreData?.peerBoonFreeMonthKey === monthKey;
            const hasFreeBoon = isMonthFree || freeBoonUses > 0;
            const hasEnoughGold = gold >= PEER_BOON_COST;
            const isConsecutiveLimit = scoreData?.lastPeerBoonRecipientId === receiverId;
            const isAway = awayIds.has(String(s.id));
            const isDisabled = isAway || isConsecutiveLimit || (!hasFreeBoon && !hasEnoughGold);
            const patronGift = heroProgressionEnabled ? calculatePatronGiftEffects(s, scoreData) : null;

            pickerOptions.push({
                id: s.id,
                name: s.name,
                avatar: s.avatar || '',
                gold,
                status: isAway ? 'away' : (isDisabled ? 'locked' : (hasFreeBoon ? 'free' : 'ready')),
                why: isConsecutiveLimit ? 'last' : 'gold',
                patronGoldBack: patronGift?.applies ? (hasFreeBoon ? patronGift.giverGoldBonus : Math.min(patronGift.giverGoldBonus, PEER_BOON_COST)) : 0,
                extraStars: patronGift?.applies ? patronGift.extraStarsForReceiver : 0
            });

            return `<option value="${s.id}"${isDisabled ? ' disabled' : ''}>${String(s.name).replace(/[&<>"]/g, (c) => `&#${c.charCodeAt(0)};`)}</option>`;
        }).join('');

        select.innerHTML = placeholder + optionsHtml;
    }
    document.getElementById('boon-confirm-btn').disabled = true;
    renderBoonSponsorPicker(pickerOptions, {
        receiver: {
            id: receiver.id,
            name: receiver.name,
            avatar: receiver.avatar || '',
            monthlyStars: starsById.get(receiverId) ?? 0,
            // The class's last lesson of the month: month stars stay sealed until the Ceremony.
            monthSealed: isMonthFinaleLesson(receiver.classId, monthFinaleContextFrom((key) => state.get(key)))
        },
        boonsToday: classBoonsToday,
        dailyCap: PEER_BOON_DAILY_CAP,
        cost: PEER_BOON_COST,
        baseStars: PEER_BOON_BASE_STARS
    });

    showAnimatedModal('bestow-boon-modal');
}

// The Team Quest realm overview lives in its own module.
export { openZoneOverviewModal } from './realmOverview.js';
