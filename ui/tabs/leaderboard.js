// /ui/tabs/leaderboard.js
import { isTabCloudCovering, whenCloudOpens } from '../tabCloud.js';
import '../../styles/team_quest_cards.css';
import * as state from '../../state.js';
import { quietly } from '../../utils/runtimeMetrics.js';
import { getLeaderboardEffectiveLeague } from '../../state.js';
import * as utils from '../../utils.js';
import { HERO_CLASSES } from '../../features/heroClasses.js';
import { getGuildLeaderboardData, getGuildChampionsForMonth } from '../../features/guildScoring.js';
import { getGuildById, getGuildBadgeHtml } from '../../features/guilds.js';
import { getHeroTitle, HERO_SKILL_TREE } from '../../features/heroSkillTree.js';
import { isLegendHero, getLegendQuest } from '../../features/legendQuestCore.mjs';
import { renderFamiliarSprite } from '../../features/familiars.js';
import { getEggAlertState } from '../../features/familiarProgression.mjs';
import { hasLivingHero } from '../../features/heroForge/heroFacts.mjs';
import { canUseFeature } from '../../utils/subscription.js';
import { getNormalizedPercentForScore } from '../../features/assessmentConfig.js';
import { monthSprigSvg } from '../../features/questArt/mapTitle.mjs';
import { IDLE_MAP_NOTE } from '../../features/questArt/mapIcons.mjs';
import { setQuestHeaderMonth } from './questHeader.mjs';
import { challengeIcon } from '../challengeIcons.mjs';
import { playPlaceSound } from '../../features/questWorld/placeSounds.js';
import { getQuestRaceShowing, initializeLivingQuestMap, renderLeagueMapInto, renderSealedLeagueMapInto, rollUpLivingQuestMap } from '../../features/worldMap.js';
import { getLiveYearGoldFromAppState } from '../../utils/yearGold.js';
import {
    getAwardLogMonthlyStarCredit
} from '../../features/awardLogReasonMeta.js';
import { isTrainingAwardLog } from '../../features/trainingGroundsCore.mjs';
import {
    buildHeroTieStats,
    currentMonthStarsFromScore,
    rankHeroes
} from '../../features/heroRanking.js';
import { getReigningProdigies, heroMonthRecords, heroMonthStars } from '../../features/heroMonthStandings.js';
import { getRisingStars } from '../../features/risingStars.js';
import {
    annotateStandingsChanges,
    buildStandingsSnapshot,
    earlierStandings,
    emptyStageHtml,
    preloadPortraits,
    reducedMotion,
    playReseal,
    easeListHeight,
    withReadyPortraits,
    orderClasses,
    keepShownOrder,
    classHalls,
    morphStandingsList,
    playUnseal,
    readStandingsSnapshot,
    renderHeroRoleBadgesHtml,
    renderHeroTraitsHtml,
    renderStandingsHeraldHtml,
    renderStandingsSectionHtml,
    formatStandingsStars,
    writeStandingsSnapshot
} from './heroStandings.js';
import { getMonthFinaleClassIds, monthFinaleContextFrom } from '../../features/monthFinale.js';
import { playSound } from '../../audio.js';
import { detectLowPowerTier } from '../../utils/devicePerformance.mjs';
import { classPortalStatus } from '../../features/questPortal.js';
import { sealStones, sealsOnRoad, starsByDay } from '../../features/sealRoadCore.mjs';

const TEACHER_QUEST_COMPACT_MEDIA = '(max-width: 1023px)';
let teacherQuestCompactMediaListenerBound = false;

function escapeLeaderboardHtml(value) {
    return String(value ?? '')
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#039;');
}

function isCompactTeacherQuestViewport() {
    return state.get('currentUserRole') === 'teacher'
        && (
            (typeof document !== 'undefined' && document.body?.classList.contains('gcq-mobile'))
            || (
                typeof window !== 'undefined'
                && typeof window.matchMedia === 'function'
                && window.matchMedia(TEACHER_QUEST_COMPACT_MEDIA).matches
            )
        );
}

function bindTeacherQuestCompactViewportListener() {
    if (teacherQuestCompactMediaListenerBound || typeof window === 'undefined' || typeof window.matchMedia !== 'function') return;

    const mediaQuery = window.matchMedia(TEACHER_QUEST_COMPACT_MEDIA);
    let wasCompact = mediaQuery.matches;
    const handleViewportChange = (event) => {
        if (event.matches === wasCompact) return;
        wasCompact = event.matches;

        const tab = document.getElementById('class-leaderboard-tab');
        if (!tab || tab.classList.contains('hidden') || state.get('currentUserRole') !== 'teacher') return;
        renderClassLeaderboardTab();
    };

    if (typeof mediaQuery.addEventListener === 'function') mediaQuery.addEventListener('change', handleViewportChange);
    else mediaQuery.addListener?.(handleViewportChange);
    teacherQuestCompactMediaListenerBound = true;
}

/** Whether the class halls may open on the board as it is now, and if not, why (see classHalls). */
export function heroHallsState() {
    const id = state.get('globalSelectedClassId');
    const pickedClass = id ? (state.get('allSchoolClasses') || []).find((c) => c.id === id)
        || (state.get('allTeachersClasses') || []).find((c) => c.id === id) : null;
    return { pickedClass, ...classHalls({ pickedClass, league: getLeaderboardEffectiveLeague() }) };
}

/** Hall of Prodigies + Satchels: open for the header's class; shut ones say why when pressed. */
function syncHeroChallengeHalls() {
    const { open, why, pickedClass } = heroHallsState();
    [['open-prodigy-btn', 'a crown for every month'], ['open-trophy-room-btn', "every hero's relics and treasures"]].forEach(([id, what]) => {
        const btn = document.getElementById(id);
        if (!btn) return;
        btn.disabled = false;
        btn.setAttribute('aria-disabled', String(!open));
        btn.title = open ? `${pickedClass.name}: ${what}` : why;
        btn.setAttribute('aria-description', btn.title);
    });
}

// --- TAB CONTENT RENDERERS ---

// Each render takes a ticket; a render that waited (the map rolling up) stops if a newer one began.
let teamQuestRenderTicket = 0;
const IDLE_PICKERS = { class: 'header-class-selector-btn', league: 'leaderboard-league-picker-btn' };

/**
 * Peeking: the map shows a league that is not the teacher's own. With a class
 * chosen that is any other league; in the general view, one without a class of theirs.
 */
function isPeekingAtLeague(league) {
    if (!state.get('leaderboardLeagueOverride')) return false;
    const mine = state.get('allTeachersClasses') || [];
    const classId = state.get('globalSelectedClassId');
    const own = classId ? mine.filter((c) => c.id === classId) : mine;
    return !own.some((c) => c.questLevel === league);
}

let raceWaitedFor = null;

/** Who is looking at the map: the class in the header, and whether it is in its lesson (a quarter of an hour either side counts). */
function questMapViewer() {
    const id = state.get('globalSelectedClassId') || '';
    if (!id) return { id: '', lesson: false };
    const today = utils.getClassesOnDay(utils.getTodayDateString(), state.get('allSchoolClasses') || [], state.get('allScheduleOverrides') || []);
    const mine = today.find((c) => c.id === id);
    const near = (minutes) => utils.isClassWindowActiveAt(mine?.timeStart, mine?.timeEnd, new Date(Date.now() + minutes * 60000));
    return { id, lesson: Boolean(mine) && (near(0) || near(15) || near(-15)) };
}

export async function renderClassLeaderboardTab({ freshVisit = false } = {}) {
    const list = document.getElementById('class-leaderboard-list');
    if (!list) return;
    const ticket = ++teamQuestRenderTicket;
    bindTeacherQuestCompactViewportListener();
    const useCompactTeacherRaceView = isCompactTeacherQuestViewport();

    // Update the month name in the title
    setQuestHeaderMonth(document.getElementById('quest-month-name'), new Date().toLocaleString('en-US', { month: 'long' }), monthSprigSvg());

    const league = getLeaderboardEffectiveLeague();
    const existingBoard = list.querySelector(':scope > [data-tq-board]');
    // A star that lands while the race is on waits for the finish.
    const racing = freshVisit ? null : getQuestRaceShowing();
    if (racing && racing.league === league && racing.viewer === (state.get('globalSelectedClassId') || '')) {
        if (raceWaitedFor !== racing) {
            raceWaitedFor = racing;
            racing.finished.then(() => { raceWaitedFor = null; if (list.isConnected && list.offsetParent) renderClassLeaderboardTab(); });
        }
        return;
    }
    if (!league && !freshVisit && existingBoard?.dataset.mode === 'map' && existingBoard.querySelector('[data-living-quest-map]')) {
        // The header went to the general view: the map rolls itself up and waits, sealed.
        list.__tqSignature = null;
        if (existingBoard.dataset.idle !== 'true') {
            existingBoard.dataset.idle = 'true';
            await rollUpLivingQuestMap({ note: IDLE_MAP_NOTE });
        }
        return;
    }
    if (!league && !useCompactTeacherRaceView) {
        // No map yet: the sealed scroll waits on the page, so picking a class
        // breaks this seal and unrolls it rather than popping a map in.
        list.__tqSignature = null;
        initializeLivingQuestMap(null);
        let board = list.querySelector(':scope > [data-tq-board]');
        if (!board || board.dataset.mode !== 'map') {
            list.innerHTML = renderTeamQuestBoardShell('map');
            board = list.querySelector(':scope > [data-tq-board]');
            bindTeamQuestBoard(board);
        }
        board.dataset.idle = 'true';
        board.dataset.league = '';
        renderSealedLeagueMapInto(board.querySelector('[data-tq-map-slot]'), IDLE_MAP_NOTE);
        return;
    }
    if (!league) {
        list.__tqSignature = null;
        list.innerHTML = renderTeamQuestEmptyState('fa-compass', 'Choose a Quest League', 'Pick a league above to unroll its Team Quest race.');
        initializeLivingQuestMap(null);
        return;
    }

    const classesInLeague = state.get('allSchoolClasses').filter(c => c.questLevel === league);

    if (classesInLeague.length === 0) {
        list.__tqSignature = null;
        list.innerHTML = renderTeamQuestEmptyState('fa-flag', 'The road is quiet', 'No classes have joined this Quest League yet.');
        initializeLivingQuestMap(null);
        return;
    }

    // Yield so the UI can paint (e.g. league picker closing) before heavy string/DOM work.
    await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));

    // --- CALCULATIONS ---
    const allStudentScores = state.get('allStudentScores') || [];
    const allStudents = state.get('allStudents') || [];
    const allAwardLogs = state.get('allAwardLogs') || [];
    const allAdventureLogs = state.get('allAdventureLogs') || [];

    const now = new Date();
    const currentMonth = now.getMonth();
    const dayOfWeek = now.getDay();
    const daysToMonday = dayOfWeek === 0 ? 6 : dayOfWeek - 1;
    const startOfWeek = new Date(now);
    startOfWeek.setDate(now.getDate() - daysToMonday);
    startOfWeek.setHours(0, 0, 0, 0);

    const scoresByStudentId = new Map(allStudentScores.map(sc => [sc.id, sc]));

    const studentsByClassId = new Map();
    for (const s of allStudents) {
        if (!s.classId) continue;
        let bucket = studentsByClassId.get(s.classId);
        if (!bucket) {
            bucket = [];
            studentsByClassId.set(s.classId, bucket);
        }
        bucket.push(s);
    }

    const awardLogsByClassId = new Map();
    const weeklyStarsByClassId = new Map();
    for (const log of allAwardLogs) {
        if (!log.classId) continue;
        let bucket = awardLogsByClassId.get(log.classId);
        if (!bucket) {
            bucket = [];
            awardLogsByClassId.set(log.classId, bucket);
        }
        bucket.push(log);

        const logDate = utils.parseDDMMYYYY(log.date);
        if (logDate && logDate >= startOfWeek) {
            weeklyStarsByClassId.set(
                log.classId,
                (weeklyStarsByClassId.get(log.classId) || 0) + getAwardLogMonthlyStarCredit(log)
            );
        }
    }

    const adventureCountByClassId = new Map();
    for (const l of allAdventureLogs) {
        if (!l.classId) continue;
        const advDate = utils.parseDDMMYYYY(l.date);
        if (!advDate || advDate.getMonth() !== currentMonth) continue;
        adventureCountByClassId.set(l.classId, (adventureCountByClassId.get(l.classId) || 0) + 1);
    }

    const classScores = utils.assignUniqueTeamQuestRanks(classesInLeague.map(c => {
        const studentsInClass = studentsByClassId.get(c.id) || [];
        const studentCount = studentsInClass.length;

        const goalValue = utils.calculateMonthlyClassGoal(
            c,
            studentCount,
            state.get('schoolHolidayRanges'),
            state.get('allScheduleOverrides')
        );

        const goals = { diamond: goalValue };

        const dbDifficulty = c.difficultyLevel || 0;
        let isCompletedThisMonth = false;
        let goalDifference = 0;

        if (studentCount > 0) {
            if (c.questCompletedAt) {
                const completedDate = typeof c.questCompletedAt.toDate === 'function' ? c.questCompletedAt.toDate() : new Date(c.questCompletedAt);
                if (completedDate.getMonth() === now.getMonth() && completedDate.getFullYear() === now.getFullYear()) {
                    isCompletedThisMonth = true;
                }
            }
            const effectiveDiff = isCompletedThisMonth ? Math.max(0, dbDifficulty - 1) : dbDifficulty;
            const originalGoalTotal = Math.round(studentCount * (18 + (effectiveDiff * 2.5)));
            goalDifference = goalValue - originalGoalTotal;
        }

        const { totalStars: teamQuestStars, classBonus: classTeamBonus } = utils.getClassMonthlyQuestStars(
            c,
            studentsInClass,
            allStudentScores,
            now,
            scoresByStudentId
        );

        const classLogs = awardLogsByClassId.get(c.id) || [];
        const weeklyStars = weeklyStarsByClassId.get(c.id) || 0;

        const totalGold = studentsInClass.reduce((sum, s) => {
            const scoreData = scoresByStudentId.get(s.id);
            const gold = getLiveYearGoldFromAppState(scoreData, state);
            return sum + (Number(gold) || 0);
        }, 0);

        const adventureCount = adventureCountByClassId.get(c.id) || 0;

        const heroes = studentsInClass
            .map(s => {
                const scoreData = scoresByStudentId.get(s.id);
                return {
                    id: s.id,
                    name: s.name,
                    avatar: s.avatar,
                    living: hasLivingHero(s),
                    stars: currentMonthStarsFromScore(scoreData, utils.getStartOfMonthString())
                };
            })
            .sort((a, b) => b.stars - a.stars);
        const topHeroes = heroes.slice(0, 3);

        const hasPathfinder = classTeamBonus >= 10;

        const reasons = {};
        classLogs.forEach(l => {
            if (l.reason) {
                reasons[l.reason] = (reasons[l.reason] || 0) + getAwardLogMonthlyStarCredit(l);
            }
        });
        const topSkill = Object.entries(reasons).sort((a, b) => b[1] - a[1])[0]?.[0] || 'None';

        let progress = goals.diamond > 0 ? (teamQuestStars / goals.diamond) * 100 : 0;
        // Removed: Don't force progress to 100% - show actual progress for accuracy

        return {
            ...c,
            studentCount,
            goals,
            goalDifference,
            currentMonthlyStars: teamQuestStars,
            classQuestBonus: classTeamBonus,
            weeklyStars,
            totalGold,
            adventureCount,
            topHeroes,
            heroes,
            hasPathfinder,
            topSkill,
            progress,
            difficulty: dbDifficulty,
            // This month's Hero Seals, on the stretch of road where each was pressed.
            seals: sealStones(sealsOnRoad({
                students: studentsInClass,
                scoreOf: (id) => scoresByStudentId.get(id),
                days: starsByDay(classLogs),
                reach: progress,
                monthKey: utils.getLocalIsoDateString(now).slice(0, 7)
            })),
            portal: classPortalStatus(c, { students: studentsInClass, scores: scoresByStudentId, now })
        };
    }));

    const activeClassId = state.get('globalSelectedClassId') || null;
    const monthName = now.toLocaleString('en-US', { month: 'long' });
    const mode = useCompactTeacherRaceView ? 'compact' : 'map';

    // Live listeners call this often; leave the board (and any journey in
    // progress) alone when nothing on it changed.
    const signature = JSON.stringify([
        league, mode, activeClassId, monthName,
        classScores.map((c) => [
            c.id, c.name, c.logo, c.rank, Math.round((Number(c.progress) || 0) * 100),
            c.currentMonthlyStars, c.goals?.diamond, c.goalDifference, c.classQuestBonus,
            c.weeklyStars, c.totalGold, c.adventureCount, c.topSkill, c.studentCount, c.difficulty,
            c.portal?.state, c.portal?.level, c.portal?.runes.map((r) => `${r.id}${r.met ? 1 : 0}${r.have}`).join(','), c.portal?.guardian?.triedToday,
            c.seals.map((stone) => stone.seals.map((s) => `${s.studentId}.${s.sealId}`)),
            c.topHeroes.map((h) => [h.name, h.stars]),
            c.heroes.map((h) => `${h.name}${h.living ? '*' : ''}${String(h.avatar || '').slice(-24)}`).sort()
        ])
    ]);

    let board = list.querySelector(':scope > [data-tq-board]');
    if (!freshVisit && board && board.dataset.mode === mode && list.__tqSignature === signature && board.dataset.idle !== 'true') return;
    list.__tqSignature = signature;

    // Coming back from the general view, or moving to another league: the map
    // unrolls afresh (after rolling the old league up, when one is showing).
    const wasIdle = board?.dataset.idle === 'true';
    const leagueChanged = Boolean(board?.dataset.league) && board.dataset.league !== league;
    if (mode === 'map' && board?.dataset.mode === 'map' && leagueChanged && !wasIdle && !freshVisit) {
        await rollUpLivingQuestMap();
        if (ticket !== teamQuestRenderTicket) return;
    }
    if (board) delete board.dataset.idle;

    if (freshVisit) openRaceCards.clear();

    if (!board || board.dataset.mode !== mode) {
        list.innerHTML = renderTeamQuestBoardShell(mode);
        board = list.querySelector(':scope > [data-tq-board]');
        bindTeamQuestBoard(board);
    }
    board.dataset.league = league;

    const mapSlot = board.querySelector('[data-tq-map-slot]');
    if (mode === 'map') {
        renderLeagueMapInto(mapSlot, classScores, { activeClassId });
        // Peeking at another league: only the parties answer (the milestones stay dark and shut, no road pin).
        initializeLivingQuestMap(mapSlot, { leagueKey: league, replay: freshVisit || wasIdle || leagueChanged, peeking: isPeekingAtLeague(league), viewer: questMapViewer() });
    } else {
        initializeLivingQuestMap(null);
        // The phone race view and its styles load on demand (off the startup bundle).
        const { renderTeamQuestPhoneHtml } = await loadTeamQuestPhone();
        if (ticket !== teamQuestRenderTicket) return;
        mapSlot.innerHTML = renderTeamQuestPhoneHtml(classScores, {
            activeClassId,
            currentUserId: state.get('currentUserId') || null,
            monthName,
            leagueName: league,
            openIds: openRaceCards,
            animate: freshVisit || !mapSlot.firstElementChild
        });
    }

}

// --- TEAM QUEST BOARD (the living map, or the race cards on phones) ---

let teamQuestPhonePending = null;
function loadTeamQuestPhone() {
    teamQuestPhonePending ||= import('./teamQuestPhone.js').catch((error) => {
        teamQuestPhonePending = null;
        throw error;
    });
    return teamQuestPhonePending;
}

// Race cards a teacher unfolded on the phone view; they stay open while live data redraws it.
const openRaceCards = new Set();

function renderTeamQuestEmptyState(icon, title, text) {
    return `
        <div class="tq-empty">
            <span class="tq-empty__icon" aria-hidden="true"><i class="fas ${icon}"></i></span>
            <strong>${title}</strong>
            <p>${text}</p>
        </div>`;
}

function renderTeamQuestBoardShell(mode) {
    return `
        <div class="tq-board tq-board--${mode}" data-tq-board data-mode="${mode}">
            <div class="tq-board__race ${mode === 'map' ? 'teacher-quest-map-view' : 'teacher-quest-compact-view'}" data-tq-map-slot></div>
        </div>`;
}

function scrollToElement(element, block = 'start') {
    if (!element) return;
    const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    element.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth', block });
}

function bindTeamQuestBoard(board) {
    board.addEventListener('click', (event) => {
        const target = event.target;
        const pick = target.closest('[data-idle-pick]');
        if (pick) {
            // After this press is over, or the picker would take it for a press outside itself.
            setTimeout(() => document.getElementById(IDLE_PICKERS[pick.dataset.idlePick])?.click(), 0);
            return;
        }
        if (target.closest('.portal-trigger')) {
            playPlaceSound('portal');
            import('../modals/questPlace.js').then((m) => m.openQuestPlace('portal')).catch(quietly('ui/tabs/leaderboard.js portal'));
            return;
        }
        const zone = target.closest('.zone-trigger');
        if (zone) {
            playPlaceSound(zone.dataset.zone);
            import('../modals/questPlace.js').then((m) => m.openQuestPlace(zone.dataset.zone)).catch(quietly('ui/tabs/leaderboard.js milestone'));
            return;
        }
        const jump = target.closest('[data-tqp-jump]');
        if (jump) {
            const card = board.querySelector(`#tqp-card-${CSS.escape(jump.dataset.tqpJump)}`);
            if (card) {
                scrollToElement(card, 'center');
                card.classList.remove('is-flash');
                void card.offsetWidth;
                card.classList.add('is-flash');
                setTimeout(() => card.classList.remove('is-flash'), 1500);
            }
            return;
        }
        const guardian = target.closest('[data-face-guardian]');
        if (guardian) {
            import('../../features/portalGuardian.js').then(({ openPortalGuardian }) => openPortalGuardian(guardian.dataset.faceGuardian)).catch(quietly('ui/tabs/leaderboard.js'));
            return;
        }
        const seals = target.closest('[data-class-seals]');
        if (seals) {
            import('../../features/sealScene.js').then((m) => m.openClassSeals(seals.dataset.classSeals)).catch(quietly('ui/tabs/leaderboard.js'));
            return;
        }
        const story = target.closest('[data-portal-story]');
        if (story) {
            const classData = (state.get('allSchoolClasses') || []).find((c) => c.id === story.dataset.portalStory);
            if (classData) import('../../features/portalMoments.js').then(({ openCrossingStory }) => openCrossingStory(classData)).catch(quietly('ui/tabs/leaderboard.js'));
            return;
        }
        const raceCard = target.closest('[data-chronicle-open]');
        if (raceCard) {
            const id = raceCard.dataset.chronicleOpen;
            const card = raceCard.closest('.tqp-card');
            const open = !openRaceCards.has(id);
            openRaceCards[open ? 'add' : 'delete'](id);
            card.classList.toggle('is-open', open);
            card.querySelector('.tqp-card__open')?.setAttribute('aria-expanded', String(open));
            card.querySelector('.tqp-more').inert = !open;
        }
    });
}

// Low-power machines get a still podium stage (no looping glints or motes).
const _heroLite = (() => { try { return detectLowPowerTier(); } catch { return false; } })();

// What each Hero's Challenge board looked like when this visit to the tab began
// (drives the ▲/+N chips), and what was last drawn (drives the motion).
const _heroVisitBaselines = new Map();
const _heroLastShown = new Map();
// Boards the teacher peeked behind on a class's month finale ("day|section").
// Cleared on every fresh visit, so the seal is back when the tab reopens.
const _heroPeeked = new Set();

function heroPeekKey(sectionId) {
    return `${utils.getTodayDateString()}|${sectionId}`;
}

/** A face on the news scroll was pressed: the board moves to that hero, who glows for a moment. */
function showHeroOnBoard(list, sectionId, heroId) {
    const hero = list.querySelector(`[data-hcs-section="${CSS.escape(sectionId)}"] [data-hcs-id="${CSS.escape(heroId)}"]`);
    if (!hero) return;
    hero.scrollIntoView({ block: 'center', behavior: reducedMotion() ? 'auto' : 'smooth' });
    hero.classList.remove('hcs-found');
    void hero.offsetWidth;
    hero.classList.add('hcs-found');
    setTimeout(() => hero.classList.remove('hcs-found'), 2400);
}

function bindHeroSealControls(list) {
    if (list.__hcsSealBound) return;
    list.__hcsSealBound = true;
    list.addEventListener('click', (event) => {
        const go = event.target.closest('[data-hcs-go]');
        if (go) {
            showHeroOnBoard(list, go.dataset.hcsIn, go.dataset.hcsGo);
            return;
        }
        const unseal = event.target.closest('[data-hcs-unseal]');
        const reseal = event.target.closest('[data-hcs-reseal]');
        const sectionEl = (unseal || reseal)?.closest('[data-hcs-section]');
        if (!sectionEl || !list.contains(sectionEl)) return;
        // The DOM now differs from the last render: let the next one redraw.
        // An update still waiting its turn was worked out before this tap, so
        // it is dropped and asked for again afterwards.
        list.__hcsHtml = '';
        const waiting = Boolean(list.__hcsPending);
        list.__hcsPending = null;
        const onDone = waiting ? () => renderStudentLeaderboardTab() : undefined;
        if (unseal) {
            _heroPeeked.add(heroPeekKey(sectionEl.dataset.hcsSection));
            playSound('star3');
            playUnseal(sectionEl, { onDone });
        } else {
            _heroPeeked.delete(heroPeekKey(sectionEl.dataset.hcsSection));
            playSound('click');
            playReseal(sectionEl, new Date().toLocaleString('en-US', { month: 'long' }), { onDone });
        }
    });
}

function syncHeroStandingsSwitches() {
    const view = state.get('studentLeaderboardView') === 'league' ? 'league' : 'class';
    const metric = state.get('studentStarMetric') === 'total' ? 'total' : 'monthly';
    const setGroup = (ids, activeIndex) => {
        ids.forEach((id, i) => {
            const btn = document.getElementById(id);
            if (!btn) return;
            btn.classList.toggle('is-active', i === activeIndex);
            btn.setAttribute('aria-pressed', i === activeIndex ? 'true' : 'false');
            btn.parentElement?.style.setProperty('--seg-i', String(activeIndex));
        });
    };
    setGroup(['view-by-class', 'view-by-league'], view === 'league' ? 1 : 0);
    setGroup(['metric-monthly', 'metric-total'], metric === 'total' ? 1 : 0);
}

let _heroRenderSeq = 0;

// The board's styles load with the tab, not at startup.
let _heroBoardStyles = null;
let _heroBoardStylesReady = false;
// The board's motion (glides, hops, badge effects) also loads with the tab.
// Without it the board still updates, just without the motion.
let _heroMotion = null;
function ensureHeroBoardStyles() {
    if (!_heroBoardStyles) {
        const motion = import('./heroStandingsMotion.js')
            .then((m) => { _heroMotion = m; })
            .catch((err) => console.warn('Hero board motion failed to load:', err));
        _heroBoardStyles = Promise.all([import('../../styles/hero_board.css'), import('../../styles/hero_ranks.css'), motion])
            .then(() => { _heroBoardStylesReady = true; })
            .catch((err) => {
                _heroBoardStyles = null;
                console.warn('Hero board styles failed to load:', err);
            });
    }
    return _heroBoardStyles;
}

// --- Coming in and going out ---
//
// Every visit has one entrance. Leaving the tab puts the board out of sight
// (.hcs-list--away), so coming back never shows the last visit's board first.
// The new board is drawn while the previous tab fades, and its curtain goes up
// the moment this tab shows.

let _heroVisitDrawn = false;
let _heroCurtain = null;
// The order the classes stand in on screen, and the header class it was made for.
let _heroShownIds = [];
let _heroShownPick = null;

function heroTabHidden() {
    return Boolean(document.getElementById('student-leaderboard-tab')?.classList.contains('hidden'));
}

function watchHeroTab(list) {
    if (list.__hcsTabWatched) return;
    list.__hcsTabWatched = true;
    const tab = document.getElementById('student-leaderboard-tab');
    if (!tab || typeof MutationObserver === 'undefined') return;
    let hidden = heroTabHidden();
    new MutationObserver(() => {
        if (heroTabHidden() === hidden) return;
        hidden = !hidden;
        if (hidden) {
            _heroVisitDrawn = false;
            _heroCurtain = null;
            _heroMotion?.restStandings(list);
            list.classList.add('hcs-list--away');
            return;
        }
        const curtain = _heroCurtain;
        _heroCurtain = null;
        if (curtain) curtain();
        // Whatever happens, the board never stays out of sight.
        setTimeout(() => {
            if (!hidden && !_heroVisitDrawn) renderStudentLeaderboardTab({ freshVisit: true });
        }, 2500);
    }).observe(tab, { attributes: true, attributeFilter: ['class'] });
}

/** Plays the entrance now, or as soon as the tab shows. */
function raiseHeroCurtain(list, { quick, next = '', still = false }) {
    const raise = () => {
        if (_heroMotion) _heroMotion.enterStandings(list, { quick, next, still });
        else list.classList.remove('hcs-list--away');
    };
    _heroCurtain = null;
    // Not behind the cloud that opens the tab: the entrance starts as the cloud parts.
    const whenSeen = () => { if (heroTabHidden()) _heroCurtain = raise; else raise(); };
    if (!heroTabHidden() && isTabCloudCovering()) whenCloudOpens().then(whenSeen);
    else whenSeen();
}

/**
 * Puts a new board in place and plays its one entrance. On a visit's first
 * drawing the list was out of sight; later on, the old board melts off the new.
 */
function showHeroBoard(list, html, { keep = false, next = '' } = {}) {
    const quick = _heroVisitDrawn;
    _heroVisitDrawn = true;
    _heroMotion?.restStandings(list);
    const held = quick ? list.offsetHeight : 0;
    const old = quick && _heroMotion ? _heroMotion.liftBoard(list, { copy: keep }) : [];
    const onStage = old.some(({ el }) => el.querySelector('.hcs-podium, .hcs-seal'));
    list.className = `hcs-list${_heroLite ? ' hcs-list--lite' : ''} hcs-list--away${onStage ? ' hcs-list--over' : ''}`;
    // The same classes keep their nodes, so portraits stay loaded.
    if (keep) morphStandingsList(list, withReadyPortraits(html));
    else list.innerHTML = withReadyPortraits(html);
    // The old board lies over the new one, so this jump is never seen.
    if (quick) returnToBoardTop(list);
    raiseHeroCurtain(list, { quick, next, still: quick && keep });
    if (old.length && !heroTabHidden()) _heroMotion.meltBoard(list, old, { still: keep });
    if (held) easeListHeight(list, held);
}

function clearHeroStandingsList(list, html) {
    if (_heroVisitDrawn && list.dataset.hcsBoard === '' && list.__hcsHtml === html) return;
    list.dataset.hcsBoard = '';
    list.__hcsHtml = html;
    showHeroBoard(list, html);
}

/** The board this render will draw: school year, league, view, metric and month. */
function heroBoardKey(league, now = new Date()) {
    const view = state.get('studentLeaderboardView') === 'league' ? 'league' : 'class';
    const starMetric = state.get('studentStarMetric') === 'monthly' ? 'monthly' : 'total';
    return [
        state.getActiveSchoolYearKey() || 'legacy',
        league,
        view,
        starMetric,
        starMetric === 'monthly' ? `${now.getFullYear()}-${now.getMonth() + 1}` : 'all'
    ].join('|');
}

// Last month's Prodigies come from a fetch the first time; the board never
// waits long for it. When it lands late, the board redraws with the crowns.
let _prodigyPending = null;
async function reigningProdigiesQuickly() {
    const fetch = getReigningProdigies();
    const late = Symbol('late');
    const first = await Promise.race([fetch, new Promise((resolve) => setTimeout(() => resolve(late), 140))]);
    if (first !== late) return first;
    if (!_prodigyPending) {
        _prodigyPending = fetch
            .then(() => {
                if (!heroTabHidden()) renderStudentLeaderboardTab();
            })
            .catch(() => {})
            .finally(() => { _prodigyPending = null; });
    }
    return {};
}

// Last month's Rising Stars (one finished-ceremony read per class, cached for the
// month). Same rule as the Prodigies: the board never waits long; late news redraws it.
let _risingPending = null;
async function reigningRisingStarsQuickly(classIds) {
    const fetch = getRisingStars(classIds);
    const late = Symbol('late');
    const first = await Promise.race([fetch, new Promise((resolve) => setTimeout(() => resolve(late), 140))]);
    if (first !== late) return first;
    if (!_risingPending) {
        _risingPending = fetch
            .then((stars) => {
                if (!Object.keys(stars || {}).length) return;
                if (!heroTabHidden()) renderStudentLeaderboardTab();
            })
            .catch(() => {})
            .finally(() => { _risingPending = null; });
    }
    return {};
}

/** The class just picked in the header stands on top: a soft glow says which one it is. */
function spotlightPickedClass(list, delay = 0) {
    const classId = state.get('globalSelectedClassId');
    setTimeout(() => {
        const sectionEl = classId && list.querySelector(`:scope > [data-hcs-section="${CSS.escape(classId)}"]`);
        if (!sectionEl || state.get('globalSelectedClassId') !== classId) return;
        sectionEl.classList.remove('hcs-section--picked');
        void sectionEl.offsetWidth;
        sectionEl.classList.add('hcs-section--picked');
        setTimeout(() => sectionEl.classList.remove('hcs-section--picked'), 1600);
    }, delay);
}

/** The box this list scrolls in. */
function scrollBoxOf(list) {
    for (let el = list.parentElement; el; el = el.parentElement) {
        if (/auto|scroll/.test(getComputedStyle(el).overflowY) && el.scrollHeight > el.clientHeight) return el;
    }
    return document.scrollingElement;
}

/** Scrolled far down the board: back to its first class. Already near the top: nothing moves. */
function returnToBoardTop(list, { smooth = false } = {}) {
    const box = scrollBoxOf(list);
    const edge = box === document.scrollingElement ? 0 : box.getBoundingClientRect().top;
    const by = list.getBoundingClientRect().top - edge - 12;
    if (by < 0) box.scrollBy({ top: by, behavior: smooth && !reducedMotion() ? 'smooth' : 'instant' });
}

export async function renderStudentLeaderboardTab({ freshVisit = false } = {}) {
    const list = document.getElementById('student-leaderboard-list');
    if (!list) return;
    // Renders can overlap (a tap, then live data): only the newest one draws.
    const seq = ++_heroRenderSeq;
    watchHeroTab(list);

    syncHeroChallengeHalls();
    syncHeroStandingsSwitches();
    // Match Team Quest: always refresh ribbon month (static HTML placeholder e.g. "February"
    // would otherwise survive until after a league is chosen).
    setQuestHeaderMonth(document.getElementById('hero-month-name'), new Date().toLocaleString('en-US', { month: 'long' }), monthSprigSvg());

    if (!_heroBoardStylesReady) {
        await ensureHeroBoardStyles();
        if (seq !== _heroRenderSeq) return;
    }
    bindHeroSealControls(list);
    if (freshVisit) _heroPeeked.clear();

    const heroProgressionEnabled = canUseFeature('heroProgression');

    const league = getLeaderboardEffectiveLeague();
    if (!league) {
        clearHeroStandingsList(list, emptyStageHtml('Choose a Quest League', 'Pick a league above to see its heroes.'));
        return;
    }

    const classesInLeague = state.get('allSchoolClasses').filter(c => c.questLevel === league);
    if (classesInLeague.length === 0) {
        clearHeroStandingsList(list, emptyStageHtml('No classes here yet', 'Nobody plays in this Quest League. Pick another one above.'));
        return;
    }

    const boardKey = heroBoardKey(league);
    const leagueClassIds = new Set(classesInLeague.map((c) => c.id));
    if (!(state.get('allStudents') || []).some((s) => leagueClassIds.has(s.classId))) {
        clearHeroStandingsList(list, emptyStageHtml('No heroes here yet', 'Add students to a class in this league and they appear here.'));
        return;
    }

    // --- DATA PREPARATION ---
    const allLogs = state.get('allAwardLogs');
    const allScores = state.get('allWrittenScores');
    const allStudents = state.get('allStudents') || [];
    const allStudentScores = state.get('allStudentScores') || [];
    // This month's live stars only: the saved guild_champions docs were filed under the new month
    // from counters still holding last month's stars, so they named last month's top hero.
    const guildChampions = getGuildChampionsForMonth(allStudents, allStudentScores);
    const topHeroByGuild = {};
    getGuildLeaderboardData().forEach((guildRow) => {
        const topHero = guildRow.topContributors?.[0];
        if (topHero?.studentId) {
            topHeroByGuild[guildRow.guildId] = topHero.studentId;
        }
    });

    // 1. HELPER: Calculate Stats & Tie-Breakers
    // One pass over the logs instead of one per hero.
    const logsByStudent = new Map();
    (allLogs || []).forEach((log) => {
        const bucket = logsByStudent.get(log.studentId);
        if (bucket) bucket.push(log);
        else logsByStudent.set(log.studentId, [log]);
    });
    const scoresByStudent = new Map();
    (allScores || []).forEach((sc) => {
        const bucket = scoresByStudent.get(sc.studentId);
        if (bucket) bucket.push(sc);
        else scoresByStudent.set(sc.studentId, [sc]);
    });
    const getStudentStats = (studentId) => {
        const studentLogs = logsByStudent.get(studentId) || [];
        const now = new Date();
        const { logs: monthlyLogs, scores: monthlyScores } = heroMonthRecords(studentId, { allLogs: studentLogs, allScores: scoresByStudent.get(studentId) || [], now });

        // A. Weekly Stars (Monday to Friday)
        const dayOfWeek = now.getDay(); // 0 (Sun) to 6 (Sat)
        const daysToMonday = dayOfWeek === 0 ? 6 : dayOfWeek - 1; // Calculate days to go back to Monday
        const startOfWeek = new Date(now);
        startOfWeek.setDate(now.getDate() - daysToMonday);
        startOfWeek.setHours(0, 0, 0, 0);

        const weeklyStars = studentLogs
            .filter(log => utils.parseDDMMYYYY(log.date) >= startOfWeek)
            .reduce((sum, log) => sum + getAwardLogMonthlyStarCredit(log), 0);

        // B. 3-Star Streak Calculation (Consecutive lessons with 3+ stars)
        // We exclude small bonuses like 'welcome_back' so they don't break the streak
        const streakLogs = studentLogs
            .filter(l => !['welcome_back', 'scholar_s_bonus'].includes(l.reason) && !isTrainingAwardLog(l))
            .sort((a, b) => utils.parseDDMMYYYY(b.date) - utils.parseDDMMYYYY(a.date)); // Newest first

        let streak = 0;
        for (const log of streakLogs) {
            if (getAwardLogMonthlyStarCredit(log) >= 3) {
                streak++;
            } else {
                break; // Streak ends if a main lesson wasn't 3 stars
            }
        }

        // C. Top Reason of the Month
        const reasonCounts = {};
        monthlyLogs.forEach(log => {
            if (log.reason) {
                reasonCounts[log.reason] = (reasonCounts[log.reason] || 0) + getAwardLogMonthlyStarCredit(log);
            }
        });

        // Sort reasons by highest star count
        const topReasonEntry = Object.entries(reasonCounts).sort((a, b) => b[1] - a[1])[0];
        const topSkill = topReasonEntry ? topReasonEntry[0] : null;

        // D. Tie-breakers, by the same rules as the Ceremony (features/heroRanking.js)
        return {
            weeklyStars, topSkill, streak,
            ...buildHeroTieStats(monthlyLogs, monthlyScores, getNormalizedPercentForScore)
        };
    };

    const monthStart = utils.getStartOfMonthString();
    let studentsInLeague = allStudents
        .filter(s => classesInLeague.some(c => c.id === s.classId))
        .map(s => {
            const studentClass = state.get('allSchoolClasses').find(c => c.id === s.classId);
            const scoreData = allStudentScores.find(sc => sc.id === s.id) || {};
            // Kept to two decimals so half stars (19.5) rank and tie exactly.
            const score = state.get('studentStarMetric') === 'monthly'
                ? heroMonthStars(scoreData, monthStart)
                : Math.round((Number(scoreData.totalStars) || 0) * 100) / 100;
            const totalStars = scoreData.totalStars || 0;

            // NEW: Get Gold
            const gold = getLiveYearGoldFromAppState(scoreData, state);

            const stats = getStudentStats(s.id);

            return {
                ...s,
                score,
                totalStars,
                gold,
                stats,
                heroLevel: heroProgressionEnabled ? (scoreData.heroLevel || 0) : 0,
                pendingSkillChoice: heroProgressionEnabled ? !!scoreData.pendingSkillChoice : false,
                isLegend: heroProgressionEnabled && isLegendHero(s.heroClass, scoreData.legendQuest),
                familiar: scoreData.familiar || null,
                className: studentClass?.name || '?',
                classLogo: studentClass?.logo || '📚'
            };
        });
    // --- REIGNING PRODIGY (previous month's winners, with co-prodigy/tie support) ---
    const [prodigyByClass, risingByClass] = await Promise.all([
        reigningProdigiesQuickly(),
        reigningRisingStarsQuickly(classesInLeague.map((c) => c.id))
    ]);
    if (seq !== _heroRenderSeq) return;

    // --- RENDER HELPERS ---
    const skillNames = {
        teamwork: 'Teamwork',
        creativity: 'Creativity',
        respect: 'Respect',
        focus: 'Focus',
        welcome_back: 'Back!',
        story_weaver: 'Story',
        vanishing_hoard: 'Hoard',
        torn_map: 'Map',
        round_table: 'Council',
        scholar_s_bonus: 'Scholar',
        teacher_boon: 'Teacher Boon',
        pathfinder_map: 'Pathfinder'
    };

    const getAvatarHtml = (s, sizeClass = "w-12 h-12") => {
        const hoverEffects = "transform transition-transform duration-200 hover:scale-110 hover:rotate-3 cursor-pointer enlargeable-avatar";
        const heroLevel = s.heroLevel || 0;
        const auraColor = heroProgressionEnabled && heroLevel >= 3 && s.heroClass && HERO_SKILL_TREE[s.heroClass] ? HERO_SKILL_TREE[s.heroClass].auraColor : null;
        const auraStyle = auraColor ? `style="box-shadow: 0 0 0 3px ${auraColor}, 0 0 14px 4px ${auraColor}88; border-color: ${auraColor};"` : '';
        let inner;
        if (s.avatar) {
            inner = `<img src="${s.avatar}" alt="${escapeLeaderboardHtml(s.name)}" data-student-id="${s.id}" loading="lazy" decoding="async" class="${sizeClass} rounded-full object-cover border-4 border-white shadow-md ${hoverEffects}" ${auraStyle}>`;
        } else {
            inner = `<div data-student-id="${s.id}" class="${sizeClass} rounded-full bg-indigo-100 text-indigo-600 flex items-center justify-center font-bold text-lg border-4 border-white shadow-md ${hoverEffects}" ${auraStyle}>${escapeLeaderboardHtml((s.name || '').charAt(0))}</div>`;
        }
        if (!s.pendingSkillChoice) return inner;
        return `<div class="avatar-with-level-up-wrap"><span class="hcs-levelup" title="New rank! Choose a skill in the Skill Tree">${challengeIcon('climb')}</span>${inner}</div>`;
    };

    const getGuildRoleBadgesHtml = (s) => {
        if (!s.guildId) return '';
        return renderHeroRoleBadgesHtml({
            champion: guildChampions[s.guildId]?.studentId === s.id,
            topHero: topHeroByGuild[s.guildId] === s.id,
            color: getGuildById(s.guildId)?.primary || '#7c3aed'
        });
    };

    /** Hero class emblem data: rank title, level and perk for the tooltip. */
    const getHeroClassInfo = (s) => {
        if (!heroProgressionEnabled || !s.heroClass || !HERO_CLASSES[s.heroClass]) return null;
        const level = s.heroLevel || 0;
        const tree = HERO_SKILL_TREE[s.heroClass];
        const titles = tree?.titles || [];
        return {
            cls: s.heroClass,
            aura: tree?.auraColor || '#7c3aed',
            title: level > 0 ? getHeroTitle(s.heroClass, level) : s.heroClass,
            level,
            maxLevel: titles.length,
            perk: HERO_CLASSES[s.heroClass].desc || '',
            next: titles[level] || '',
            legend: s.isLegend ? getLegendQuest(s.heroClass)?.legend || '' : ''
        };
    };

    /** A fulfilled Legend Quest: the class title in gold beside the name. */
    const getLegendTitleHtml = (s) => {
        if (!s.isLegend) return '';
        const title = getHeroTitle(s.heroClass, s.heroLevel || 0) || s.heroClass;
        const legendName = getLegendQuest(s.heroClass)?.legend || 'Legend';
        return `<span class="hcs-legend-title" data-hcs-badge="legend-title" title="${escapeLeaderboardHtml(legendName)}">${challengeIcon('crown')}${escapeLeaderboardHtml(title)}</span>`;
    };

    const getPillsHtml = (s) => {
        const eggAlert = s.familiar ? getEggAlertState(s.familiar, s.totalStars) : null;
        const key = s.stats.topSkill;
        return renderHeroTraitsHtml({
            prodigy: Boolean(prodigyByClass[s.classId]?.has(s.id)),
            coProdigy: Boolean(prodigyByClass[s.classId]?.has(s.id)) && prodigyByClass[s.classId].size > 1,
            risingStar: risingByClass[s.classId]?.id === s.id ? risingByClass[s.classId].monthName || true : false,
            weekStars: s.stats.weeklyStars || 0,
            streak: s.stats.streak || 0,
            skill: key ? { key: skillNames[key] ? key : 'star', name: skillNames[key] || 'Star' } : null,
            egg: eggAlert
        });
    };

    const starMetric = state.get('studentStarMetric') === 'monthly' ? 'monthly' : 'total';
    const view = state.get('studentLeaderboardView') === 'league' ? 'league' : 'class';
    const now = new Date();
    const monthName = now.toLocaleString('en-US', { month: 'long' });
    const myClassIdSet = new Set((state.get('allTeachersClasses') || []).map((c) => c.id));

    const toEntry = (s, rank, { showClass }) => ({
        id: s.id,
        name: s.name || '',
        face: s.avatar || '',
        rank,
        score: s.score,
        gold: s.gold,
        heroClass: getHeroClassInfo(s),
        avatarHtml: getAvatarHtml(s, 'w-14 h-14 sm:w-16 sm:h-16'),
        avatarLargeHtml: getAvatarHtml(s, 'w-16 h-16 sm:w-20 sm:h-20'),
        avatarGoldHtml: getAvatarHtml(s, 'w-20 h-20 sm:w-24 sm:h-24'),
        familiarHtml: s.familiar
            ? `<div class="familiar-chip hero-challenge-familiar-chip">${renderFamiliarSprite(s.familiar, 'small', s.id)}</div>`
            : '',
        guildBadgeHtml: s.guildId ? `<span class="hcs-guild">${getGuildBadgeHtml(s.guildId, 'w-6 h-6')}</span>` : '',
        guildName: s.guildId ? getGuildById(s.guildId)?.name || '' : '',
        roleBadgesHtml: getGuildRoleBadgesHtml(s),
        titleBadgeHtml: getLegendTitleHtml(s),
        pillsHtml: getPillsHtml(s),
        accent: s.guildId ? getGuildById(s.guildId)?.primary || '' : '',
        className: s.className,
        classLogo: s.classLogo,
        showClass
    });

    // This month: the Ceremony's rules, so the board crowns whoever the
    // Ceremony will. All-time: only this month's awards are loaded, so they
    // can't fairly split a year of stars; equal stars share the place.
    const rankGroup = (students, opts) => rankHeroes(
        students.map((s) => ({ ...s, stars: s.score })),
        { starsOnly: starMetric !== 'monthly' }
    ).map((s) => toEntry(s, s.rank, opts));

    const sumStars = (students) => students.reduce((sum, s) => sum + (Number(s.score) || 0), 0);
    const starFact = (n) => ({
        icon: 'star',
        tone: 'gold',
        value: formatStandingsStars(n),
        label: starMetric === 'monthly' ? `star${n === 1 ? '' : 's'} in ${monthName}` : `star${n === 1 ? '' : 's'} all-time`
    });
    const heroFact = (n) => ({ icon: 'heroes', tone: 'violet', value: String(n), label: `hero${n === 1 ? '' : 'es'}` });

    // A class's last lesson of the month: its standings stay sealed so the
    // Ceremony at the next lesson keeps its surprise (the teacher can peek).
    const finaleClassIds = getMonthFinaleClassIds(classesInLeague.map((c) => c.id), monthFinaleContextFrom((key) => state.get(key), now));
    const sealFor = (sectionId, isFinale) => {
        if (!isFinale) return null;
        return _heroPeeked.has(heroPeekKey(sectionId)) ? 'open' : 'sealed';
    };

    const pickedId = state.get('globalSelectedClassId') || '';
    const sections = [];
    if (view === 'league') {
        // === GLOBAL VIEW === (top 50 across the league)
        const entries = rankGroup(studentsInLeague, { showClass: true }).slice(0, 50);
        // The whole league board names every class's leaders, so it seals when
        // one of the teacher's own classes (or, for a teacher with none here,
        // any class) is in its final lesson of the month.
        const myFinale = [...finaleClassIds].some((id) => myClassIdSet.has(id));
        const ownsNoneHere = !classesInLeague.some((c) => myClassIdSet.has(c.id));
        const leagueSectionId = `league:${league}`;
        sections.push({
            id: leagueSectionId,
            seal: sealFor(leagueSectionId, myFinale || (ownsNoneHere && finaleClassIds.size > 0)),
            title: `${league} League`,
            logo: '',
            facts: [heroFact(studentsInLeague.length), { icon: 'classes', tone: 'sky', value: String(classesInLeague.length), label: `class${classesInLeague.length === 1 ? '' : 'es'}` }, starFact(sumStars(studentsInLeague))],
            mine: false,
            entries
        });
    } else {
        // === BY CLASS VIEW === (the class picked in the header on top; see orderClasses)
        const myLessonsToday = utils.getClassesOnDay(
            utils.getTodayDateString(),
            state.get('allSchoolClasses') || [],
            state.get('allScheduleOverrides') || [],
            state.get('teacherSettings')?.schoolYearSettings?.classEndDates || {}
        ).filter((c) => myClassIdSet.has(c.id));
        const liveClassId = utils.findLessonClassWithGrace(myLessonsToday, now)?.id || null;
        const classesMap = studentsInLeague.reduce((acc, student) => {
            if (!acc[student.classId]) acc[student.classId] = { name: student.className, logo: student.classLogo, students: [] };
            acc[student.classId].students.push(student);
            return acc;
        }, {});
        const standing = _heroVisitDrawn && list.dataset.hcsBoard === boardKey && _heroShownPick === pickedId;
        const classes = orderClasses(
            Object.entries(classesMap).map(([id, c]) => ({ id, name: c.name })),
            { pickedId, liveId: liveClassId, mineIds: myClassIdSet }
        );
        (standing ? keepShownOrder(classes, _heroShownIds) : classes).forEach(({ id: classId }) => {
            const classData = classesMap[classId];
            sections.push({
                id: classId,
                title: classData.name,
                logo: classData.logo,
                facts: [heroFact(classData.students.length), starFact(sumStars(classData.students))],
                factsFor: (heroes) => [heroFact(heroes.length), starFact(sumStars(heroes))],
                mine: myClassIdSet.has(classId),
                live: classId === liveClassId,
                seal: sealFor(classId, finaleClassIds.has(classId)),
                entries: rankGroup(classData.students, { showClass: false })
            });
        });
    }

    // Everything from here to the drawing runs in one go, so a render that was
    // overtaken by a newer one leaves no trace.
    const portraits = sections.flatMap((section) => section.entries.map((e) => e.avatarHtml)).join('');
    const sameBoard = list.dataset.hcsBoard === boardKey;
    // Another class went on top: that is a new page, not heroes on the move.
    const shownIds = sections.map((section) => section.id);
    const reordered = _heroVisitDrawn && sameBoard && _heroShownPick !== pickedId
        && shownIds.some((id, i) => id !== _heroShownIds[i]);
    if (!_heroVisitDrawn) await preloadPortraits(portraits, 320);
    else if (!sameBoard || reordered) await preloadPortraits(portraits);
    if (seq !== _heroRenderSeq) return;
    // The first drawing of a visit, however many renders it took to get here.
    const fresh = !_heroVisitDrawn;
    const picked = !fresh && Boolean(pickedId) && _heroShownPick !== pickedId;
    _heroShownPick = pickedId;
    _heroShownIds = shownIds;

    // --- Rank changes since this device last looked ---
    const dataReady = allStudentScores.length > 0;
    if (fresh) _heroVisitBaselines.clear();
    if (dataReady && !_heroVisitBaselines.has(boardKey)) {
        _heroVisitBaselines.set(boardKey, readStandingsSnapshot(boardKey));
    }
    const baseline = dataReady ? _heroVisitBaselines.get(boardKey) : null;
    const previous = _heroLastShown.get(boardKey) || baseline;
    const moved = annotateStandingsChanges(sections, baseline, previous);

    const heraldHtml = renderStandingsHeraldHtml(sections, { byClass: view === 'class', since: baseline?.at || 0 });
    const boardHtml = (shown) => [heraldHtml, ...shown.map((section) => renderStandingsSectionHtml(section, { monthName, metric: starMetric }))]
        .map((part) => part.trim())
        .join('');
    const outputHtml = boardHtml(sections);

    if (dataReady) {
        const snap = buildStandingsSnapshot(sections);
        _heroLastShown.set(boardKey, snap);
        // First look at this board on this device: it becomes the baseline,
        // so stars awarded while the tab is open still earn their chips.
        if (!_heroVisitBaselines.get(boardKey)) _heroVisitBaselines.set(boardKey, snap);
        writeStandingsSnapshot(boardKey, snap);
    }

    // Live data re-renders often; leave the board alone (and any show in
    // progress) when nothing on it changed.
    const showPicked = () => {
        returnToBoardTop(list, { smooth: true });
        spotlightPickedClass(list);
    };
    if (!fresh && sameBoard && !reordered && list.__hcsHtml === outputHtml) {
        if (picked) showPicked();
        return;
    }
    list.dataset.hcsBoard = boardKey;
    list.__hcsHtml = outputHtml;

    // Same board, something changed (a star, a chip, a new order): the fresh
    // markup is laid over the nodes already on screen (keyed by hero, so a
    // hero's card follows the hero) and everyone travels to their new place.
    // An update landing mid-show waits for the show to finish.
    if (!fresh && sameBoard && !reordered) {
        if (_heroMotion) _heroMotion.updateStandings(list, outputHtml);
        else morphStandingsList(list, withReadyPortraits(outputHtml));
        if (picked) showPicked();
        return;
    }

    // A new visit or another board: one entrance. When something changed since
    // the last look, the board comes up the way it was left, and then the
    // changes happen in view.
    const replay = Boolean(moved && _heroMotion && !reducedMotion());
    showHeroBoard(list, replay ? _heroMotion.earlierBoardHtml(boardHtml(earlierStandings(sections)), sections) : outputHtml, { keep: sameBoard, next: replay ? outputHtml : '' });
    if (picked) spotlightPickedClass(list, 420);
}
