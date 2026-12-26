// /ui/wallpaperClassicCards.js — Projector Mode (The Director): the cards about the class, its
// heroes, the school, the clock and the small daily games. Each builder reads what the app already
// has in memory and returns { sigil, title, html, timedBlurAnswer? }, or null when there is
// nothing true to say. Written with the shared .sc-* pieces (styles/wallpaper_sky.css) and the
// drawings of ui/wallpaperCardArt.mjs. The Director itself lives in ui/wallpaper.js.
import { heroFaceAttr } from './core/heroFace.mjs';
import * as state from '../state.js';
import * as utils from '../utils.js';
import { liveMonthlyStars } from '../features/monthlyStarsCore.mjs';
import { renderFamiliarSprite, familiarStageName } from '../features/familiars.js';
import { getEggAlertState } from '../features/familiarProgression.mjs';
import { rankForLevel } from '../features/questRanksCore.mjs';
import { getNextAssessmentOccurrenceForToday, getUpcomingScheduledAssessment } from '../features/assessmentConfig.js';
import { QUEST_MAP_ZONES, getClassQuestProgressData, getQuestMapZoneForProgressPercent } from '../features/worldMap.js';
import { PATHFINDER_AWARD_REASON, PATHFINDER_CLASS_QUEST_BONUS_STARS, getAwardLogMonthlyStarCredit, getAwardReasonLabel } from '../features/awardLogReasonMeta.js';
import { getLiveYearGoldFromAppState, sumLiveYearGoldFromAppState } from '../utils/yearGold.js';
import { getGuildLeaderboardData } from '../features/guildScoring.js';
import { getGuildById } from '../features/guilds.js';
import { namedaysOn, orthodoxSeasonOn } from '../features/namedayCalendar.mjs';
import { GOLD_COIN_HTML, goldCoinHtml } from '../utils/goldCoin.js';
import { bountyAudienceTagHtml } from './bountyAudienceTag.js';
import { reasonLabel } from './wallpaperAtlas.mjs';
import { escapeCardText as esc, getSeasonInfo } from './wallpaperDeck.mjs';
import { timeInWords } from './wallpaperTimer.mjs';
import { LAUREL, balloonsArt, cakeArt, chestArt, cloudArt, flameArt, roadArt, sceneArt, testArt, treeArt } from './wallpaperCardArt.mjs';
import { powerIconHtml } from './powerIcons.mjs';
import { starTierHtml } from './starTiers.mjs';
import { charmPicture } from './dayCharms.mjs';

const COIN_CREST = goldCoinHtml('gq-gold--xl');

// ─── Shared pieces ──────────────────────────────────────────────────────────

const pick = (list) => list[Math.floor(Math.random() * list.length)];
const tierOf = (questLevel) => (questLevel ? utils.getAgeTierForLeague(questLevel) : 'mid');
const byTier = (bank, questLevel) => bank[tierOf(questLevel)] || bank.mid;
const plural = (n, one, many = `${one}s`) => `${n} ${Math.abs(n) === 1 ? one : many}`;
const firstName = (student) => String(student?.name || 'Hero').trim().split(/\s+/)[0];
const stars = (value) => (Number(value) % 1 ? Number(value).toFixed(1) : String(Number(value) || 0));
const countUp = (value) => `<span class="js-count-up" data-target="${Math.round(value)}">0</span>`;
const quoted = (text) => `“${esc(text)}”`;

const classById = (classId) => (state.get('allSchoolClasses') || []).find((c) => c.id === classId) || null;
const heroesOf = (classId) => (state.get('allStudents') || []).filter((s) => s.classId === classId);
const studentById = (id) => (state.get('allStudents') || []).find((s) => s.id === id) || null;
const scoreMap = () => new Map((state.get('allStudentScores') || []).map((score) => [score.id, score]));

function avatar(student, size = 'md') {
    if (student?.avatar) return `<img src="${esc(student.avatar)}" alt="" class="sc-avatar sc-avatar--${size}">`;
    return `<span${heroFaceAttr(student?.id)} class="sc-avatar sc-avatar--${size} sc-avatar--letter">${esc((student?.name || '?').charAt(0))}</span>`;
}
const portrait = (student) => `<div class="sc-portrait">${LAUREL}${avatar(student, 'lg')}</div>`;
const answer = (text, label = 'Answer') => `<div class="wallpaper-card-answer-blur sc-reveal"><small>${esc(label)}</small><p class="sc-answer">${esc(text)}</p></div>`;
const chips = (items) => `<div class="sc-chips">${items.filter(Boolean).map((item) => `<span class="sc-chip">${item}</span>`).join('')}</div>`;

/** Every class with a total built from its heroes, best first. */
function rankClasses(valueOf) {
    const scores = scoreMap();
    return (state.get('allSchoolClasses') || []).map((c) => ({
        id: c.id,
        name: c.name,
        logo: c.logo || '🛡️',
        total: heroesOf(c.id).reduce((sum, s) => sum + (Number(valueOf(scores.get(s.id))) || 0), 0)
    })).sort((a, b) => b.total - a.total);
}
const yearGold = (score) => (score ? getLiveYearGoldFromAppState(score, state) : 0);

function podium(entries) {
    return `<div class="sc-podium">${entries.map((entry, i) => `<div class="sc-podium__step sc-podium__step--${i + 1}">${entry.face}<b>${esc(entry.name)}</b><span>${entry.value}</span></div>`).join('')}</div>`;
}

// ─── Heroes ─────────────────────────────────────────────────────────────────

/** What this hero is most often praised for, from the stars they were really given. */
function strengthOf(studentId) {
    const counts = {};
    for (const log of state.get('allAwardLogs') || []) {
        if (log.studentId === studentId && ['teamwork', 'creativity', 'respect', 'focus'].includes(log.reason)) counts[log.reason] = (counts[log.reason] || 0) + 1;
    }
    const best = Object.entries(counts).sort((a, b) => b[1] - a[1])[0];
    return best ? [powerIconHtml(best[0]), reasonLabel(best[0])[1]] : null;
}

/** '07-10-2026' as a class would say it: 'Wednesday 7 October'. */
const longDate = (date) => utils.parseDDMMYYYY(date)?.toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' }) || date;

export function getStudentSpotlightCard(studentId) {
    const hero = studentById(studentId);
    const score = scoreMap().get(studentId);
    if (!hero || !score) return null;
    const month = liveMonthlyStars(score);
    const strength = strengthOf(studentId);
    const guild = hero.guildId ? getGuildById(hero.guildId) : null;
    return {
        title: 'Hero in the spotlight',
        html: `${portrait(hero)}
            <p class="sc-big">${esc(hero.name)}</p>
            ${chips([hero.heroClass ? esc(hero.heroClass) : '', guild ? `${guild.emoji} ${esc(guild.name)}` : ''])}
            <p class="sc-sub">${month > 0 ? `⭐ ${plural(stars(month), 'star')} this month` : `⭐ ${plural(stars(score.totalStars || 0), 'star')} so far`}</p>
            ${strength ? `<p class="sc-text">Shines brightest in <b>${strength[0]} ${esc(strength[1])}</b></p>` : ''}`
    };
}

export function getStudentFunFactCard(studentId, classId, questLevel) {
    const hero = studentById(studentId);
    if (!hero) return null;
    const scores = scoreMap();
    const month = liveMonthlyStars(scores.get(studentId));
    const total = scores.get(studentId)?.totalStars || 0;
    const ahead = heroesOf(classId).filter((s) => liveMonthlyStars(scores.get(s.id)) > month).length;
    const strength = strengthOf(studentId);
    const facts = [
        { when: month > 0 && ahead === 0, big: 'Leading the way!', sub: `${plural(stars(month), 'star')} this month` },
        { when: month > 0 && ahead < 3, big: 'On the podium!', sub: `${plural(stars(month), 'star')} this month` },
        { when: total >= 100, big: 'In the Hundred Club!', sub: tierOf(questLevel) === 'junior' ? 'More than 100 stars. Wow!' : `${stars(total)} stars earned in all` },
        { when: month >= 20, big: 'On fire!', sub: `${stars(month)} stars this month` },
        { when: Boolean(strength), art: strength?.[0], big: strength?.[1] || '', sub: 'is what this hero is praised for most' },
        { when: true, big: 'A true quest hero', sub: `${plural(stars(total), 'star')} earned so far` }
    ];
    const fact = facts.find((f) => f.when);
    return {
        title: 'Did you know?',
        html: `${portrait(hero)}
            <p class="sc-big">${esc(hero.name)}</p>
            <p class="sc-big sc-big--sm"><b>${fact.art ? `${fact.art} ` : ''}${esc(fact.big)}</b></p>
            <p class="sc-sub">${esc(fact.sub)}</p>`
    };
}

export function getTopMonthlyStudentCard(classId, studentId) {
    const hero = classId ? studentById(studentId) : null;
    if (!hero) return null;
    const scores = scoreMap();
    const month = liveMonthlyStars(scores.get(studentId));
    const ahead = heroesOf(classId).filter((s) => liveMonthlyStars(scores.get(s.id)) > month).length;
    const title = ahead === 0 ? 'Leading this month' : ahead < 3 ? 'On the podium' : 'Rising star';
    return {
        sigil: ahead === 0 ? '👑' : ahead < 3 ? '🏅' : '🌟',
        title,
        html: `${portrait(hero)}
            <p class="sc-big">${esc(hero.name)}</p>
            <p class="sc-sub">⭐ ${plural(stars(month), 'star')} this month</p>`
    };
}

export function getTopDailyStudentCard(classId, studentId) {
    const hero = classId ? studentById(studentId) : null;
    if (!hero) return null;
    const today = state.get('todaysStars')?.[studentId]?.stars || 0;
    return {
        sigil: '🌞',
        title: 'Brightest today',
        html: `${portrait(hero)}
            <p class="sc-big">${esc(hero.name)}</p>
            <p class="sc-sub">⭐ ${today > 0 ? `${plural(stars(today), 'star')} today` : 'Shining today'}</p>`
    };
}

export function getRecentAwardCard(classId, logId) {
    const log = classId ? (state.get('allAwardLogs') || []).find((l) => l.id === logId) : null;
    const hero = log ? studentById(log.studentId) : null;
    if (!hero) return null;
    const credit = getAwardLogMonthlyStarCredit(log);
    const [icon, known] = reasonLabel(log.reason);
    return {
        sigil: icon,
        title: 'Just rewarded',
        html: `${portrait(hero)}
            <p class="sc-big">${esc(hero.name)}</p>
            <p class="sc-big sc-big--sm"><b>${log.reason === PATHFINDER_AWARD_REASON ? `+${PATHFINDER_CLASS_QUEST_BONUS_STARS} for the Team Quest` : `${credit > 0 ? '+' : ''}${plural(stars(credit), 'star')}`}</b>${log.reason === PATHFINDER_AWARD_REASON ? '' : ` ${starTierHtml(credit)}`}</p>
            <p class="sc-sub">for ${powerIconHtml(log.reason)} ${esc(getAwardReasonLabel(log.reason, known))}</p>`
    };
}

export function getReigningHeroCard(classId) {
    const hero = state.get('reigningHero');
    if (!hero) return null;
    const entry = (state.get('allAdventureLogs') || [])
        .filter((l) => l.classId === classId && (l.heroStudentId && hero.id ? l.heroStudentId === hero.id : l.hero === hero.name))
        .sort((a, b) => (b.createdAt?.toMillis?.() || 0) - (a.createdAt?.toMillis?.() || 0))[0];
    if (!entry) return null;
    const text = String(entry.text || '').trim();
    return {
        sigil: '👑',
        title: 'Hero of the Day',
        html: `${portrait(hero)}
            <p class="sc-big">${esc(hero.name)}</p>
            ${text ? `<p class="sc-quote sc-quote--sm">${quoted(text.length > 110 ? `${text.slice(0, 108).replace(/\s+\S*$/, '')}…` : text)}</p>` : ''}
            <p class="sc-by">Chosen in our adventure of ${esc(longDate(entry.date))}</p>`
    };
}

export function getBirthdayCard(studentId) {
    const hero = studentById(studentId);
    if (!hero) return null;
    return {
        sigil: charmPicture('cake'),
        title: 'Happy birthday!',
        html: `${cakeArt()}
            <p class="sc-big">${esc(hero.name)}</p>
            <p class="sc-text">Shall we all sing?</p>`
    };
}

export function getNamedayCard(studentId) {
    const hero = studentById(studentId);
    if (!hero) return null;
    return {
        sigil: charmPicture('balloon'),
        title: 'Happy name day!',
        html: `${balloonsArt()}
            <p class="sc-big">${esc(hero.name)}</p>
            <p class="sc-sub">Χρόνια πολλά!</p>`
    };
}

export function getClassGoldTopTrioCard(classId) {
    const scores = scoreMap();
    const ranked = heroesOf(classId).map((s) => ({ ...s, gold: yearGold(scores.get(s.id)) }))
        .filter((s) => s.gold > 0).sort((a, b) => b.gold - a.gold).slice(0, 3);
    if (!ranked.length) return null;
    return {
        sigil: COIN_CREST,
        title: 'The fullest purses',
        html: podium(ranked.map((s) => ({ face: avatar(s, 'md'), name: firstName(s), value: `${s.gold.toLocaleString('en-GB')} ${GOLD_COIN_HTML}` })))
    };
}

export function getAbsentHeroesCard(classId) {
    const today = utils.getTodayDateString();
    const names = (state.get('allAttendanceRecords') || [])
        .filter((r) => r.classId === classId && r.date === today)
        .map((r) => studentById(r.studentId)).filter(Boolean).map(firstName);
    if (!names.length) return null;
    return {
        sigil: '💌',
        title: 'We miss you!',
        html: `<div class="sc-chips sc-chips--big">${names.map((name) => `<span class="sc-chip">${esc(name)}</span>`).join('')}</div>
            <p class="sc-text">See you at the next adventure.</p>`
    };
}

// ─── Our class ──────────────────────────────────────────────────────────────

export function getClassQuestCard(classId) {
    const cls = classById(classId);
    if (!cls) return null;
    const { pct, classQuestBonus, starsDisplay, goal } = getClassQuestProgressData(cls);
    const rank = rankForLevel(utils.getHistoricalDifficultyForMonth(cls, new Date()) + 1);
    return {
        title: 'Our Team Quest',
        html: `${roadArt(pct, esc(cls.logo || '🛡️'))}
            <p class="sc-big">${countUp(pct)}% of the way</p>
            <p class="sc-sub">⭐ ${starsDisplay} of ${stars(goal)} this month · ${esc(rank.title)}</p>
            ${classQuestBonus > 0 ? `<p class="sc-text">with +${stars(classQuestBonus)} from our Pathfinder</p>` : ''}`
    };
}

export function getQuestMapPositionCard(classId) {
    const cls = classById(classId);
    if (!cls) return null;
    const { pct, goal, liveMonthlyStars: earned } = getClassQuestProgressData(cls);
    const zone = getQuestMapZoneForProgressPercent(pct);
    const next = QUEST_MAP_ZONES[QUEST_MAP_ZONES.findIndex((z) => z.id === zone.id) + 1];
    const needed = next ? Math.max(1, Math.ceil((next.minPercent / 100) * goal - earned)) : Math.max(0, Math.ceil(goal - earned));
    return {
        sigil: zone.icon,
        title: 'Where are we now?',
        html: `<p class="sc-big">${esc(zone.label)}</p>
            <p class="sc-sub">${esc(zone.desc)}</p>
            <div class="sc-stops">${QUEST_MAP_ZONES.map((z) => `<span class="${z.id === zone.id ? 'is-now' : z.minPercent < zone.minPercent ? 'is-done' : ''}">${z.icon}</span>`).join('<i></i>')}</div>
            <p class="sc-text">${next ? `<b>${plural(needed, 'more star')}</b> to reach the ${esc(next.label)}!` : needed ? `<b>${plural(needed, 'more star')}</b> to finish the quest!` : 'The quest is complete!'}</p>`
    };
}

export function getTreasuryCard(classId) {
    const scores = state.get('allStudentScores') || [];
    const map = scoreMap();
    const total = classId ? heroesOf(classId).reduce((sum, s) => sum + yearGold(map.get(s.id)), 0) : sumLiveYearGoldFromAppState(scores, state);
    return {
        sigil: COIN_CREST,
        title: classId ? 'Our class treasure' : 'The school treasure',
        html: `${chestArt()}
            <p class="sc-big sc-big--xl">${countUp(total)}</p>
            <p class="sc-sub">Gold in ${classId ? 'our purses' : 'every hero’s purse'}</p>`
    };
}

export function getAttendanceStreakCard(classId) {
    const byDate = {};
    for (const log of state.get('allAwardLogs') || []) {
        if (log.classId === classId) byDate[log.date] = (byDate[log.date] || 0) + getAwardLogMonthlyStarCredit(log);
    }
    const dates = Object.keys(byDate).sort((a, b) => utils.parseDDMMYYYY(b) - utils.parseDDMMYYYY(a));
    const broken = dates.findIndex((date) => byDate[date] < 5);
    const streak = broken < 0 ? dates.length : broken;
    if (streak < 2) return null;
    return {
        sigil: '🔥',
        title: 'We’re on fire!',
        html: `${flameArt(countUp(streak))}
            <p class="sc-big sc-big--sm">bright lessons in a row</p>
            <p class="sc-sub">5 stars or more in every one</p>`
    };
}

export function getClassAttendanceCard(classId) {
    const total = heroesOf(classId).length;
    if (!total) return null;
    const today = utils.getTodayDateString();
    const away = Math.min(total, new Set((state.get('allAttendanceRecords') || []).filter((r) => r.classId === classId && r.date === today).map((r) => r.studentId)).size);
    const here = total - away;
    return {
        sigil: '🎒',
        title: 'Heroes assembled',
        html: `<p class="sc-big sc-big--xl">${countUp(here)}</p>
            <p class="sc-sub">${away ? `of ${total} heroes are here today` : 'heroes, and nobody is missing!'}</p>
            <div class="sc-dots" aria-hidden="true">${Array.from({ length: total }, (_, i) => `<i class="${i < here ? 'is-on' : ''}"></i>`).join('')}</div>`
    };
}

export function getClassRankVsSchoolCard(classId) {
    const ranked = rankClasses((score) => (score ? liveMonthlyStars(score) : 0));
    const index = ranked.findIndex((c) => c.id === classId);
    if (ranked.length < 2 || index < 0 || !ranked[0].total) return null;
    const me = ranked[index];
    const ahead = ranked[index - 1];
    const gap = ahead ? Math.floor(ahead.total - me.total) + 1 : 0;
    const from = Math.max(0, Math.min(index - 1, ranked.length - 3));
    return {
        sigil: ['🥇', '🥈', '🥉'][index] || '🏁',
        title: 'The school race',
        html: `<div class="sc-list">${ranked.slice(from, from + 3).map((c, i) => `<div class="sc-list__row${c.id === classId ? ' is-now' : ''}"><i class="sc-place">${from + i + 1}</i><span>${esc(c.logo)}</span><b>${esc(c.name)}</b><em>⭐ ${stars(c.total)}</em></div>`).join('')}</div>
            <p class="sc-text">${ahead ? `<b>${plural(gap, 'more star')}</b> and we pass ${esc(ahead.name)}!` : 'We are in front. Can we stay there?'}</p>`
    };
}

export function getClassGoldRankingCard(classId) {
    const ranked = rankClasses(yearGold);
    const index = ranked.findIndex((c) => c.id === classId);
    if (ranked.length < 2 || index < 0 || !ranked[index].total) return null;
    return {
        sigil: COIN_CREST,
        title: index === 0 ? 'The richest class' : 'Our place in Gold',
        html: `${chestArt()}
            <p class="sc-big">${countUp(ranked[index].total)} Gold</p>
            <p class="sc-sub">${index === 0 ? 'More than any class in the school!' : `Number ${index + 1} of ${ranked.length}. ${esc(ranked[0].logo)} ${esc(ranked[0].name)} leads with ${ranked[0].total.toLocaleString('en-GB')}.`}</p>`
    };
}

export function getClassFamiliarParadeCard(classId) {
    const scores = scoreMap();
    const familiars = heroesOf(classId).map((s) => ({ s, familiar: scores.get(s.id)?.familiar })).filter((x) => x.familiar);
    if (!familiars.length) return null;
    const shown = familiars.slice(0, 8);
    return {
        sigil: '🐾',
        title: 'Familiar parade',
        html: `<div class="sc-parade">${shown.map(({ s, familiar }) => `<span title="${esc(familiar.state === 'egg' ? 'Egg' : familiarStageName(familiar.typeId, familiar.level) || '')}">${renderFamiliarSprite(familiar, 'medium', s.id)}${esc(firstName(s))}</span>`).join('')}</div>
            ${familiars.length > shown.length ? `<p class="sc-text">and ${familiars.length - shown.length} more companions</p>` : ''}`
    };
}

export function getClassFamiliarHatchWatchCard(classId) {
    const scores = scoreMap();
    const eggs = heroesOf(classId).map((s) => {
        const score = scores.get(s.id);
        const alert = score?.familiar ? getEggAlertState(score.familiar, score.totalStars || 0) : null;
        return alert ? { s, familiar: score.familiar, ready: alert.kind === 'ready', remaining: alert.remaining } : null;
    }).filter(Boolean).sort((a, b) => a.remaining - b.remaining);
    if (!eggs.length) return null;
    return {
        sigil: '🥚',
        title: 'Hatch watch',
        html: `<div class="sc-list">${eggs.slice(0, 4).map((egg) => `<div class="sc-list__row${egg.ready ? ' is-now' : ''}">${renderFamiliarSprite(egg.familiar, 'small', egg.s.id)}<b>${esc(firstName(egg.s))}</b><em>${egg.ready ? 'Ready to hatch!' : `${plural(stars(egg.remaining), 'star')} to go`}</em></div>`).join('')}</div>
            ${eggs.length > 4 ? `<p class="sc-text">and ${eggs.length - 4} more eggs are stirring</p>` : ''}`
    };
}

export function getLessonMilestoneCard(classId) {
    const lessons = new Set((state.get('allAwardLogs') || []).filter((l) => l.classId === classId).map((l) => l.date)).size;
    const hit = [5, 10, 15, 20, 25, 30, 40, 50].filter((m) => lessons >= m).pop();
    if (!hit) return null;
    return {
        sigil: '🌳',
        title: 'Growing together',
        html: `${treeArt(hit >= 40 ? 3 : hit >= 20 ? 2 : hit >= 10 ? 1 : 0)}
            <p class="sc-big">${hit} lessons</p>
            <p class="sc-sub">of adventure, side by side</p>`
    };
}

export function getClassSeasonSnapshotCard(classId) {
    const scores = scoreMap();
    const total = heroesOf(classId).reduce((sum, s) => sum + liveMonthlyStars(scores.get(s.id)), 0);
    if (!total) return null;
    const month = new Date().toLocaleDateString('en-GB', { month: 'long' });
    return {
        sigil: '⭐',
        title: `Our ${month} so far`,
        html: `<p class="sc-big sc-big--xl">${countUp(total)}</p>
            <p class="sc-sub">stars earned together</p>`
    };
}

export function getClassBountyCard(classId) {
    const bounty = (state.get('allQuestBounties') || []).find((b) => b.classId === classId && b.status === 'active' && b.type === 'standard');
    if (!bounty) return null;
    const now = Number(bounty.currentProgress) || 0;
    const target = Number(bounty.target) || 1;
    return {
        sigil: '🎯',
        title: 'Our bounty',
        html: `<p class="sc-big">${esc(bounty.title)}</p>
            ${bountyAudienceTagHtml(bounty)}
            <div class="sc-meter sc-meter--big" aria-hidden="true"><i style="width:${Math.min(100, Math.round((now / target) * 100))}%"></i></div>
            <p class="sc-sub">⭐ ${stars(now)} of ${stars(target)}</p>
            ${bounty.reward ? `<p class="sc-text">The prize: <b>${esc(bounty.reward)}</b></p>` : ''}`
    };
}

export function getActiveSpecialQuestCard(classId) {
    const event = classId ? (state.get('allQuestEvents') || []).find((e) => e.classId === classId && e.type !== 'day_treasure' && (e.status === 'active' || e.status === 'scheduled')) : null;
    if (!event) return null;
    return {
        sigil: '✨',
        title: 'Special quest',
        html: `<p class="sc-big">${esc(event.details?.title || 'Special class quest')}</p>
            <p class="sc-text">${esc(event.presentation?.prompt || event.presentation?.instructions || event.details?.instructions || 'Join forces to reach our goal!')}</p>`
    };
}

export function getSpecificLogCard(logId) {
    const log = (state.get('allAdventureLogs') || []).find((l) => l.id === logId);
    const text = String(log?.text || '').trim();
    if (!log || (!text && !log.imageUrl)) return null;
    return {
        sigil: '📜',
        title: 'Remember this day?',
        html: `${log.imageUrl ? `<img class="sc-photo${log.livingPage ? ' is-living' : ''}" src="${esc(log.imageUrl)}" alt="">` : ''}
            <p class="sc-kicker">${esc(longDate(log.date))}</p>
            ${text ? `<p class="sc-quote sc-quote--sm">${quoted(text.length > 170 ? `${text.slice(0, 168).replace(/\s+\S*$/, '')}…` : text)}</p>` : ''}`
    };
}

// ─── The school ─────────────────────────────────────────────────────────────

export function getSchoolPulseCard() {
    const total = (state.get('allStudentScores') || []).reduce((sum, s) => sum + (Number(s.totalStars) || 0), 0);
    return {
        sigil: '⭐',
        title: 'All our stars',
        html: `<p class="sc-big sc-big--xl">${countUp(total)}</p>
            <p class="sc-sub">stars earned by the whole school</p>`
    };
}

export function getSchoolLeaderboardCard() {
    const top = rankClasses((score) => score?.totalStars || 0).filter((c) => c.total > 0).slice(0, 3);
    if (!top.length) return null;
    return {
        sigil: '🏆',
        title: 'Top classes',
        html: podium(top.map((c) => ({ face: `<i>${esc(c.logo)}</i>`, name: c.name, value: `⭐ ${stars(c.total)}` })))
    };
}

export function getRandomLeagueRaceCard() {
    const ranked = rankClasses((score) => (score ? liveMonthlyStars(score) : 0)).filter((c) => c.total > 0).slice(0, 4);
    if (ranked.length < 2) return null;
    const best = ranked[0].total;
    return {
        sigil: '🏁',
        title: 'This month’s race',
        html: `<div class="sc-bars">${ranked.map((c, i) => `<div class="sc-bars__row"><span class="sc-bars__logo">${esc(c.logo)}</span><span class="sc-bars__name">${esc(c.name)}</span><span class="sc-bars__track"><i style="--i:${i};width:${Math.max(6, Math.round((c.total / best) * 100))}%"></i></span><b>${stars(c.total)}</b></div>`).join('')}</div>
            <p class="sc-text">Who will take the lead?</p>`
    };
}

export function getSchoolActiveBountiesCard() {
    const count = (state.get('allQuestBounties') || []).filter((b) => b.status === 'active').length;
    if (!count) return null;
    return {
        sigil: '🎯',
        title: 'Bounties afoot',
        html: `<p class="sc-big sc-big--xl">${countUp(count)}</p>
            <p class="sc-sub">${count === 1 ? 'bounty is' : 'bounties are'} open in the school right now</p>`
    };
}

export function getSchoolAdventureCountCard() {
    const count = (state.get('allAdventureLogs') || []).length;
    if (!count) return null;
    return {
        sigil: '📚',
        title: 'Written in the logs',
        html: `<p class="sc-big sc-big--xl">${countUp(count)}</p>
            <p class="sc-sub">${count === 1 ? 'adventure' : 'adventures'} to remember</p>`
    };
}

export function getSchoolUpcomingEventCard() {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const next = (state.get('allQuestEvents') || [])
        .map((e) => ({ e, d: utils.parseFlexibleDate(e.dateKey || e.date) }))
        // A day treasure is a surprise: this card never gives it away.
        .filter(({ e, d }) => e.type !== 'day_treasure' && d && d >= today).sort((a, b) => a.d - b.d)[0];
    if (!next) return null;
    const days = Math.round((next.d - today) / 86400000);
    return {
        sigil: '📣',
        title: days ? 'Coming soon' : 'Happening today',
        html: `<div class="sc-datecard"><small>${next.d.toLocaleDateString('en-GB', { weekday: 'long' })}</small><b>${next.d.getDate()}</b><small>${next.d.toLocaleDateString('en-GB', { month: 'long' })}</small></div>
            <p class="sc-big">${esc(next.e.details?.title || getAwardReasonLabel(next.e.type, 'A special day'))}</p>
            <p class="sc-sub">${days === 0 ? 'Today!' : days === 1 ? 'Tomorrow!' : `In ${days} days`}</p>`
    };
}

export function getSchoolGoldLeaderCard() {
    const top = rankClasses(yearGold)[0];
    if (!top?.total) return null;
    return {
        sigil: COIN_CREST,
        title: 'The richest class',
        html: `${chestArt()}
            <p class="sc-big">${esc(top.logo)} ${esc(top.name)}</p>
            <p class="sc-sub">${countUp(top.total)} Gold</p>`
    };
}

export function getSchoolTopStudentCard() {
    const top = [...(state.get('allStudentScores') || [])].sort((a, b) => (b.totalStars || 0) - (a.totalStars || 0))[0];
    const hero = top?.totalStars ? studentById(top.id) : null;
    if (!hero) return null;
    return {
        sigil: '👑',
        title: 'School champion',
        html: `${portrait(hero)}
            <p class="sc-big">${esc(hero.name)}</p>
            <p class="sc-sub">⭐ ${countUp(top.totalStars)} stars in all</p>`
    };
}

export function getSchoolAttendanceCard() {
    const total = (state.get('allStudents') || []).length;
    const records = state.get('allAttendanceRecords') || [];
    const now = new Date();
    const tracked = records.some((r) => {
        const d = utils.parseFlexibleDate(r.date);
        return d && d.getMonth() === now.getMonth() && d.getFullYear() === now.getFullYear();
    });
    if (!total || !tracked) return null;
    const today = utils.getTodayDateString();
    const away = Math.min(total, new Set(records.filter((r) => r.date === today).map((r) => r.studentId)).size);
    const pct = Math.round(((total - away) / total) * 100);
    return {
        sigil: '🎒',
        title: 'The whole school today',
        html: `<p class="sc-big sc-big--xl">${countUp(pct)}%</p>
            <p class="sc-sub">of our heroes are here</p>
            <div class="sc-meter sc-meter--big" aria-hidden="true"><i style="width:${pct}%"></i></div>`
    };
}

export function getGuildLeaderboardCard() {
    // Same standings as the Guild Hall, so the projector never shows a different order.
    const guilds = getGuildLeaderboardData().map((row) => {
        const guild = getGuildById(row.guildId);
        return { name: guild?.name || row.guildName || row.guildId, emoji: guild?.emoji || '⚔️', c1: guild?.primary || '#7c6ab8', c2: guild?.secondary || '#40337d', crowns: Number(row.crowns) || 0, chapter: Number(row.live?.perMember) || 0 };
    });
    if (!guilds.length) return null;
    const best = Math.max(1, ...guilds.map((g) => g.chapter));
    return {
        sigil: '👑',
        title: 'The Crown Race',
        html: `<div class="sc-banners">${guilds.map((g) => `<div class="sc-banner"><div class="sc-banner__cloth" style="--h:${Math.round(58 + 40 * (g.chapter / best))}%;--g1:${g.c1};--g2:color-mix(in srgb, ${g.c1} 68%, #23123f)"><em>${g.emoji}</em><strong>👑 ${g.crowns}</strong></div><small>${esc(g.name)}</small></div>`).join('')}</div>
            <p class="sc-text">The longest banner has the best month so far.</p>`
    };
}

// ─── The clock and the calendar ─────────────────────────────────────────────

/** Shows the live time; ui/wallpaper.js keeps [data-live-time] and [data-live-words] current. */
export function getGiantClockCard() {
    const now = new Date();
    return {
        title: now.toLocaleDateString('en-GB', { weekday: 'long' }),
        html: `<p class="sc-clockface" data-live-time>${now.getHours()}:${String(now.getMinutes()).padStart(2, '0')}</p>
            <p class="sc-big sc-big--sm" data-live-words>${timeInWords(now.getHours(), now.getMinutes())}</p>
            <p class="sc-sub">${now.toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' })}</p>`
    };
}

export function getTimekeeperCard(classId) {
    const cls = classById(classId);
    if (!cls?.timeEnd) return null;
    const at = (time) => {
        const [h, m] = String(time).split(':').map(Number);
        const d = new Date();
        d.setHours(h, m, 0, 0);
        return d;
    };
    const end = at(cls.timeEnd);
    const minutes = Math.ceil((end - Date.now()) / 60000);
    if (!(minutes > 0 && minutes <= 120)) return null;
    const total = cls.timeStart ? Math.max(1, (end - at(cls.timeStart)) / 60000) : 60;
    return {
        title: 'Time still to play',
        html: `<div class="sc-left" style="--p:${Math.min(100, Math.round((minutes / total) * 100))}"><b>${countUp(minutes)}</b><small>${minutes === 1 ? 'minute' : 'minutes'}</small></div>
            <p class="sc-sub">until ${esc(cls.timeEnd)}, when today’s adventure ends</p>`
    };
}

const MOMENTS = {
    morning: {
        junior: ['Good morning!', 'Are you ready to learn something amazing?'],
        mid: ['Good morning, heroes!', 'Let’s make today legendary.'],
        senior: ['Rise and shine!', 'A good day starts with a good question.']
    },
    afternoon: {
        junior: ['Good afternoon!', 'You are doing great. Keep going!'],
        mid: ['Good afternoon, heroes!', 'The road is long and the company is good.'],
        senior: ['Good afternoon!', 'One focused hour is worth three sleepy ones.']
    },
    night: {
        junior: ['Good evening!', 'What will you dream about tonight?'],
        mid: ['Good evening, heroes!', 'You worked hard today. Rest well.'],
        senior: ['Good evening!', 'Rest is part of learning, too.']
    },
    monday: {
        junior: ['A brand new week!', 'New adventures are waiting for you.'],
        mid: ['A brand new week!', 'New goals, new quests. Let’s go!'],
        senior: ['A brand new week!', 'What do you want to be proud of on Friday?']
    },
    friday: {
        junior: ['It’s Friday!', 'You made it through the week!'],
        mid: ['It’s Friday!', 'One last push, then the weekend.'],
        senior: ['It’s Friday!', 'Finish the week with something you’re proud of.']
    }
};

export function getContextCard(moment, questLevel) {
    const key = MOMENTS[moment] ? moment : 'morning';
    const [title, line] = byTier(MOMENTS[key], questLevel);
    return {
        sigil: { morning: '🌤️', afternoon: '☀️', night: '🌙', monday: '🚀', friday: '🎉' }[key],
        title,
        html: `${sceneArt(key)}<p class="sc-big sc-big--sm">${esc(line)}</p>`
    };
}

export function getSeasonalCard() {
    const season = getSeasonInfo(new Date());
    return {
        sigil: season.emoji,
        title: 'The season outside',
        html: `<p class="sc-big sc-big--xl">${season.name}</p>
            <p class="sc-sub">Day ${season.dayOf} of ${season.name.toLowerCase()}</p>
            <div class="sc-meter" aria-hidden="true"><i style="width:${Math.round(season.progress * 100)}%"></i></div>
            <p class="sc-text">${season.note} ${season.next.emoji} ${season.next.name} begins in ${plural(season.daysToNext, 'day')}.</p>`
    };
}

/** When no live weather has arrived: an invitation to look, and a sentence to answer with. */
export function getWeatherCard() {
    return {
        sigil: '🌤️',
        title: 'Look outside!',
        html: `${cloudArt()}<p class="sc-big sc-big--sm">What’s the weather like?</p><p class="sc-text">“It’s <span class="sc-gap">sunny</span> today, so I’m going to <span class="sc-gap">play</span>.”</p>`
    };
}

export function getGreekNamedayCard() {
    const feasts = namedaysOn(new Date());
    if (!feasts.length) return null;
    const names = [...new Set(feasts.flatMap((f) => f.names))];
    const shown = names.slice(0, 8);
    return {
        sigil: charmPicture('balloon'),
        title: 'Name day today',
        html: `<div class="sc-chips sc-chips--big">${shown.map((name) => `<span class="sc-chip">${esc(name)}</span>`).join('')}${names.length > shown.length ? `<span class="sc-chip">+${names.length - shown.length}</span>` : ''}</div>
            <p class="sc-sub">${esc(feasts.map((f) => f.feast).join(' · '))}</p>
            <p class="sc-text">Do you know someone with one of these names? Say “Happy name day!”</p>`
    };
}

export function getOrthodoxCalendarCard() {
    // Fixed feasts plus the ones that move with Orthodox Easter, worked out for this year.
    const season = orthodoxSeasonOn(new Date());
    if (!season) return null;
    return {
        sigil: season.icon,
        title: 'In the Greek calendar',
        html: `<p class="sc-big">${esc(season.name)}</p><p class="sc-text">${esc(season.info)}</p>`
    };
}

export function getUpcomingTestCountdownCard(classId, questLevel) {
    const upcoming = getUpcomingScheduledAssessment(classId);
    if (!upcoming || upcoming.dayDiff < 1) return null;
    const days = upcoming.dayDiff;
    const tip = pick(byTier({
        junior: ['A little practice every day is magic.', 'Read your words out loud tonight.'],
        mid: ['Look at your notes for ten minutes tonight.', 'Cover the page and say what you remember.'],
        senior: ['Close the book and write down what you remember.', 'Short sessions on different days beat one long night.']
    }, questLevel));
    return {
        sigil: '📝',
        title: days === 1 ? 'The test is tomorrow' : `${days} days until our test`,
        html: `${testArt(days)}
            <p class="sc-big sc-big--sm">${esc(upcoming.testData.title)}</p>
            <p class="sc-sub">${esc(upcoming.detailLabel)}</p>
            <p class="sc-text">${esc(tip)}</p>`
    };
}

export function getTestLuckCard(classId, questLevel) {
    const test = getUpcomingScheduledAssessment(classId) || getNextAssessmentOccurrenceForToday(classId)[0] || null;
    if (!test || !test.isToday || test.phase === 'completed_today' || test.phase === 'window_passed') return null;
    // Attendance records are absences: good luck goes to the heroes who are here.
    const today = utils.getTodayDateString();
    const away = new Set((state.get('allAttendanceRecords') || []).filter((r) => r.classId === classId && r.date === today).map((r) => r.studentId));
    const here = heroesOf(classId).filter((s) => !away.has(s.id)).map(firstName);
    const line = pick(byTier({
        junior: ['Take a big breath and show what you know.', 'Just do your best!'],
        mid: ['You’ve prepared. Now show what you know.', 'Take a deep breath. You’ve got this.'],
        senior: ['Trust your preparation. Read each question twice.', 'Breathe, begin, and take your time.']
    }, questLevel));
    return {
        sigil: '🍀',
        title: 'Good luck, heroes!',
        html: `${testArt(0)}
            <p class="sc-big sc-big--sm">${esc(test.testData.title || 'Our test')}</p>
            <p class="sc-sub">${esc(line)}</p>
            ${here.length && here.length <= 8 ? `<div class="sc-chips">${here.map((name) => `<span class="sc-chip">${esc(name)}</span>`).join('')}</div>` : ''}`
    };
}

// ─── Puzzles, talk and good words ───────────────────────────────────────────

export function getMathChallengeCard(questLevel) {
    const int = (from, to) => from + Math.floor(Math.random() * (to - from + 1));
    const tier = tierOf(questLevel);
    let sum;
    let result;
    if (tier === 'junior') {
        const [a, b] = [int(1, 10), int(1, 10)].sort((x, y) => y - x);
        const plus = Math.random() < 0.5;
        sum = [a, plus ? '+' : '−', b];
        result = plus ? a + b : a - b;
    } else if (tier === 'senior') {
        const kind = int(0, 2);
        const [a, b, c] = [int(2, 10), int(2, 10), int(2, 5)];
        const [p, whole, root] = [pick([10, 20, 25, 50]), pick([40, 80, 120, 200]), int(5, 19)];
        [sum, result] = [
            [[`${p}%`, 'of', whole], (p * whole) / 100],
            [[`${root}²`], root * root],
            [[`(${a} + ${b})`, '×', c], (a + b) * c]
        ][kind];
    } else {
        const [a, b] = [int(2, 13), int(2, 11)];
        [sum, result] = pick([[[a * 10, '+', b], a * 10 + b], [[a, '×', b], a * b], [[a * 10, '−', b], a * 10 - b]]);
    }
    return {
        sigil: '⚡',
        title: 'Quick maths, in English',
        html: `<div class="sc-equation sc-equation--big">${sum.map((part) => (/^[+×−]$|^of$/.test(part) ? `<b>${part}</b>` : `<span>${part}</span>`)).join('')}</div>
            <p class="sc-text">Say the whole sum out loud.</p>
            ${answer(result)}`,
        timedBlurAnswer: true
    };
}

export function getMathMagicCard() {
    const trick = pick([
        { title: 'The nine trick', text: 'Multiply any number by 9. Add the digits, and keep adding until one digit is left. It is always 9! 9 × 37 = 333, and 3 + 3 + 3 = 9.' },
        { title: 'The eleven mirror', text: '36 × 11? Split the 3 and the 6 and put their sum in the middle: 3, 9, 6. It’s 396! (If the sum is 10 or more, carry the 1.)' },
        { title: 'Always 37', text: 'Think of a number with three equal digits, like 777. Divide it by the sum of its digits. You always get 37!' },
        { title: 'Nines on your fingers', text: 'For 9 × 4, hold up ten fingers and bend the fourth. Three on the left, six on the right: 36!' },
        { title: 'The 1089 trick', text: 'Take 532. Turn it round and subtract: 532 − 235 = 297. Turn that round and add: 297 + 792 = 1089. Try 841!' }
    ]);
    return { sigil: '🎩', title: 'Number magic', html: `<p class="sc-big">${trick.title}</p><p class="sc-text">${trick.text}</p>` };
}

const PUZZLES = {
    junior: [
        ['I have hands but I cannot clap. What am I?', 'A clock!'],
        ['What has keys but can’t open locks?', 'A piano!'],
        ['The more you take, the more you leave behind. What are they?', 'Footsteps!']
    ],
    mid: [
        ['I speak without a mouth and hear without ears. What am I?', 'An echo!'],
        ['What gets wetter the more it dries?', 'A towel!'],
        ['What comes once in a minute, twice in a moment, but never in a thousand years?', 'The letter M!']
    ],
    senior: [
        ['I am not alive, but I grow. I have no lungs, but I need air. Water kills me. What am I?', 'Fire!'],
        ['The more of this there is, the less you see. What is it?', 'Darkness!'],
        ['What has cities but no houses, forests but no trees, and water but no fish?', 'A map!']
    ]
};

export function getPuzzleOfTheDayCard(questLevel) {
    const [question, reply] = pick(byTier(PUZZLES, questLevel));
    return { title: 'Puzzle of the day', html: `<p class="sc-quote">${question}</p>${answer(reply)}`, timedBlurAnswer: true };
}

const CHALLENGES = {
    junior: ['Find 3 blue things in the room and say their names in English!', 'Draw a monster and describe it with 5 adjectives.', 'Try to sing the alphabet song backwards!', 'Tell a partner about your favourite animal in 3 sentences.'],
    mid: ['Write a 5-sentence story with the words dragon, pencil and surprise.', 'Interview a classmate in English for 2 minutes.', 'Describe your breakfast with as many adjectives as you can.', 'Invent a new ending for your favourite fairy tale.'],
    senior: ['Debate with a partner for 3 minutes: is homework necessary?', 'Write one paragraph that makes someone want to read a book.', 'Sum up our last lesson in exactly 50 words.', 'Invent a new word, define it, and teach it to the class.']
};

export function getDailyChallengeCard(questLevel) {
    return { sigil: '🎯', title: 'Today’s challenge', html: `<p class="sc-big">${pick(byTier(CHALLENGES, questLevel))}</p><p class="sc-sub">Who dares?</p>` };
}

export function getClassMoodCheckCard() {
    const [emoji, question] = pick([
        ['🌈', 'If your energy today was the weather, what would it be?'],
        ['🎭', 'Which emoji are you right now? Say why in one sentence.'],
        ['🎵', 'If your mood was music, would it be pop, classical, rock or jazz?'],
        ['🌟', 'How confident are you today, from 1 to 5 stars? What would add one more?'],
        ['🚀', 'Are you a rocket ready to launch today, or a cosy blanket?']
    ]);
    return { sigil: emoji, title: 'How are you today?', html: `<p class="sc-big sc-big--sm">${question}</p><p class="sc-sub">Tell your partner.</p>` };
}

export function getTeacherShoutoutCard() {
    const [emoji, text] = pick([
        ['🌱', 'Great teachers plant seeds that grow for ever.'],
        ['🔥', 'You are not just teaching English. You are shaping futures.'],
        ['💡', 'The best classrooms have laughter, curiosity, and a teacher who cares.'],
        ['🏆', 'Every “aha!” in this room is a victory.'],
        ['🎓', 'Teaching is the profession that makes all the others.'],
        ['✨', 'Your patience today is a student’s confidence tomorrow.']
    ]);
    return { sigil: emoji, title: 'For our teacher', html: `<p class="sc-quote">${text}</p><p class="sc-sub">Thank you!</p>` };
}

export function getMindfulnessCard(questLevel) {
    const line = pick(byTier({
        junior: ['Breathe in as the bubble grows. Breathe out as it shrinks.', 'Close your eyes and count five slow breaths.'],
        mid: ['Breathe in for four as the bubble grows, and out for four.', 'Think of a place where you feel happy, and breathe.'],
        senior: ['Four counts in, four counts out. Let your shoulders drop.', 'Name five things you can see. Then breathe.']
    }, questLevel));
    return { sigil: '🍃', title: 'A quiet minute', html: `<div class="sc-breathe" aria-hidden="true"><i></i></div><p class="sc-big sc-big--sm">${line}</p>` };
}

const QUOTES = {
    junior: [['Every expert was once a beginner.'], ['Mistakes help you learn. Try again!'], ['You are braver than you think.'], ['One step at a time. You’ve got this!'], ['Ask questions. Curious minds go far!'], ['Your best is always good enough.']],
    mid: [['Mistakes are proof that you are trying.'], ['The expert in anything was once a beginner.'], ['Be curious.'], ['Every day is a fresh start.'], ['Hard work beats talent when talent doesn’t work hard.'], ['Well begun is half done.', 'an old Greek saying'], ['You don’t have to be great to start, but you have to start to be great.']],
    senior: [['I grow old always learning many things.', 'Solon of Athens'], ['An investment in knowledge pays the best interest.', 'Benjamin Franklin'], ['Education is the most powerful weapon which you can use to change the world.', 'Nelson Mandela'], ['The function of education is to teach one to think intensively and to think critically.', 'Martin Luther King Jr.'], ['It does not matter how slowly you go as long as you do not stop.', 'Confucius'], ['The unexamined life is not worth living.', 'Socrates'], ['Knowledge is power.', 'Francis Bacon']]
};

export function getMotivationCard(questLevel) {
    const [text, by] = pick(byTier(QUOTES, questLevel));
    return { title: 'Words to carry', html: `<p class="sc-quote sc-quote--big">“${text}”</p>${by ? `<p class="sc-by">${by}</p>` : ''}` };
}

const AI_LOOK = {
    fact_science: ['🧪', 'Science wonder'], fact_history: ['📜', 'History wonder'], fact_nature: ['🌿', 'Nature wonder'],
    fact_geography: ['🌍', 'Around the world'], fact_math: ['🔢', 'Number wonder'], did_you_know: ['💡', 'Did you know?'],
    brain_teaser: ['🤯', 'Brain teaser'], tongue_twister: ['👅', 'Tongue twister'], joke: ['🤣', 'A joke for the road'],
    riddle: ['🧩', 'Riddle me this'], word: ['📖', 'Word of the day'], idiom: ['💬', 'Phrase of the day']
};

/** Today's Elite item, written by the AI, as a card. */
export function getAiCard(item) {
    if (!item?.content) return null;
    const type = String(item.type || '');
    const [sigil, title] = AI_LOOK[type] || (type.includes('fact') ? ['🧠', 'Did you know?'] : ['✨', 'A spark of wisdom']);
    return { sigil, title, html: `<p class="sc-quote">${esc(item.content)}</p>${item.answer ? answer(item.answer) : ''}`, timedBlurAnswer: Boolean(item.answer) };
}

/** Keeps the clock card's face and words on the real time (called every second by the Director). */
export function refreshLiveClockCard(root, now = new Date()) {
    const face = root?.querySelector('[data-live-time]');
    if (!face) return;
    const text = `${now.getHours()}:${String(now.getMinutes()).padStart(2, '0')}`;
    if (face.textContent === text) return;
    face.textContent = text;
    const words = root.querySelector('[data-live-words]');
    if (words) words.textContent = timeInWords(now.getHours(), now.getMinutes());
}
