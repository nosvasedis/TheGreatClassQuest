// features/ceremonyArenaView.js — pure markup for the Ceremony of the Month
// "Torchlit Arena" (Classic Arena mode). No state, no DOM access: the live
// ceremony (features/ceremony.js) and the guidebook capture stage both build
// their screens from these functions.

import { heroFaceAttr } from '../ui/core/heroFace.mjs';
import { tiedLayout } from '../utils/ceremonyArtCore.mjs';
import { rankForLevel } from './questRanksCore.mjs';
import { rankCrestSvg } from './questRankCrest.mjs';
import { ceremonyMonthTheme, ceremonyDriftHtml, ceremonyHorizonHtml, ceremonyLightsHtml } from './ceremonyMonthTheme.js';
import { powerIconHtml } from '../ui/powerIcons.mjs';
import { classIconHtml } from '../ui/classIcons/index.mjs';

export function escapeCeremonyHtml(value) {
    return String(value ?? '').replace(/[<&>"']/g, (ch) => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;', '"': '&quot;', "'": '&#39;' }[ch]));
}
const esc = escapeCeremonyHtml;
/** A class's drawn logo (an unknown one keeps its own sign). */
const logoHtml = (logo) => classIconHtml(logo || '📚', { className: 'cer-logo' });

export const ARENA_REASON_INFO = {
    teamwork: { icon: 'fa-users', tone: 'teamwork', name: 'Teamwork' },
    creativity: { icon: 'fa-lightbulb', tone: 'creativity', name: 'Creativity' },
    respect: { icon: 'fa-hands-helping', tone: 'respect', name: 'Respect' },
    focus: { icon: 'fa-brain', tone: 'focus', name: 'Focus' },
    welcome_back: { icon: 'fa-hand-sparkles', tone: 'welcome', name: 'Welcome back' },
    story_weaver: { icon: 'fa-feather-pointed', tone: 'creativity', name: 'Story' },
    vanishing_hoard: { icon: 'fa-eye', tone: 'focus', name: 'Hoard' },
    torn_map: { icon: 'fa-compass', tone: 'teamwork', name: 'Map' },
    round_table: { icon: 'fa-shield-heart', tone: 'respect', name: 'Council' },
    scholar_s_bonus: { icon: 'fa-graduation-cap', tone: 'scholar', name: 'Scholar' },
    teacher_boon: { icon: 'fa-wand-magic-sparkles', tone: 'boon', name: 'Teacher Boon' },
    pathfinder_map: { icon: 'fa-map', tone: 'pathfinder', name: 'Pathfinder' }
};


export function arenaMetalForRank(rank) {
    if (rank === 1) return 'gold';
    if (rank === 2) return 'silver';
    if (rank === 3) return 'bronze';
    return 'steel';
}

const METAL_LABEL = { gold: 'Gold', silver: 'Silver', bronze: 'Bronze', steel: 'Honour', mystery: 'Finalist' };

const MEDAL_METALS = ['gold', 'silver', 'bronze'];

/**
 * A hanging medal on its ribbon: drops in, spins on its edge and settles with a glint.
 * Only gold, silver and bronze get one; the rest of the field wears its honour plate.
 */
export function arenaMedalHtml(metal, rank) {
    if (!MEDAL_METALS.includes(metal)) return '';
    return `<span class="cer-medal cer-medal--${metal}" aria-hidden="true">
        <span class="cer-medal__ribbon"><span></span><span></span></span>
        <span class="cer-medal__coin"><span class="cer-medal__face"><b>${Number(rank) || ''}</b></span><span class="cer-medal__glint"></span></span>
    </span>`;
}

/** Slow light rays behind a medal card (gold, silver, bronze). */
export function arenaRaysHtml(metal) {
    if (!MEDAL_METALS.includes(metal)) return '';
    return `<span class="cer-rays cer-rays--${metal}" aria-hidden="true"></span>`;
}

// ---------------------------------------------------------------- sculpted pieces
// Pictures rendered once by tools/ceremony-art and shown by styles/ceremony_art.css.

const METALS = ['gold', 'silver', 'bronze', 'steel', 'mystery'];

export function arenaShieldSvg(metal = 'gold') {
    return `<span class="cer-shield cer-shield--${METALS.includes(metal) ? metal : 'gold'}" aria-hidden="true"></span>`;
}

/** A laurel wreath; `metal` 'silver' suits the violet scenes. */
export function arenaLaurelSvg(className = 'cer-laurel', metal = 'gold') {
    return `<span class="${className}${metal === 'silver' ? ' cer-laurel--silver' : ''}" aria-hidden="true"></span>`;
}

export function arenaCrownSvg() {
    return '<span class="cer-crown" aria-hidden="true"></span>';
}

function crossedSwordsSvg() {
    return '<span class="cer-swords" aria-hidden="true"></span>';
}

/** The wax seal is two halves of one picture, so it can crack open. */
function waxSealSvg() {
    return '<span class="cer-seal" aria-hidden="true"><i class="cer-seal__half cer-seal__half--l"></i><i class="cer-seal__half cer-seal__half--r"></i></span>';
}

function torchHtml(side) {
    return `<div class="cer-torch cer-torch--${side}" aria-hidden="true">
        <span class="cer-torch__glow cer-torch__glow--ember"></span><span class="cer-torch__glow cer-torch__glow--violet"></span>
        <span class="cer-torch__bowl"></span>
        <span class="cer-torch__fire cer-torch__fire--ember"><i></i></span><span class="cer-torch__fire cer-torch__fire--violet"><i></i></span>
    </div>`;
}

function starsFieldSvg() {
    // Deterministic scatter so screenshots stay stable.
    let s = 17;
    const rnd = () => (s = (s * 9301 + 49297) % 233280) / 233280;
    const groups = [[], [], []];
    for (let i = 0; i < 66; i += 1) {
        const x = (rnd() * 1600).toFixed(0);
        const y = (rnd() * 520).toFixed(0);
        const r = (0.6 + rnd() * 1.8).toFixed(2);
        groups[i % 3].push(`<circle cx="${x}" cy="${y}" r="${r}"/>`);
    }
    return `<svg class="cer-starsfield" viewBox="0 0 1600 900" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
        ${groups.map((g, i) => `<g class="cer-twinkle cer-twinkle--${i}">${g.join('')}</g>`).join('')}
    </svg>`;
}

/** Stands and crowd: painted onto canvases in the month's light by ui/ceremonyArt.js. */
function arenaStandsHtml() {
    return '<div class="cer-stands" aria-hidden="true"></div>';
}

function pennantsHtml(theme) {
    const colors = ['a', 'b', 'c', 'a', 'b', 'c', 'a', 'b', 'c'];
    return `<div class="cer-pennants" aria-hidden="true">
        <svg class="cer-pennants__rope" viewBox="0 0 1600 120" preserveAspectRatio="none"><path d="M0 18 Q400 70 800 40 T1600 18" fill="none"/></svg>
        ${colors.map((c, i) => `<span class="cer-pennant cer-pennant--${c}" style="--i:${i}"></span>`).join('')}
        ${ceremonyLightsHtml(theme)}
    </div>`;
}

/**
 * Scenery behind every Classic Arena scene (sky, stars, stands, torches, lights).
 * `monthKey` picks the month's own stage (ceremonyMonthTheme.js): its horizon, weather and lights;
 * the colours come from custom properties the ceremony sets on the screen.
 */
export function arenaBackdropHtml({ monthKey = '' } = {}) {
    const theme = ceremonyMonthTheme(monthKey);
    return `
        <div class="cer-world">
        <div class="cer-sky cer-sky--ember" aria-hidden="true"></div>
        <div class="cer-sky cer-sky--violet" aria-hidden="true"></div>
        ${starsFieldSvg()}
        <div class="cer-moon${theme.bigMoon ? ' cer-moon--big' : ''}" aria-hidden="true"></div>
        ${ceremonyHorizonHtml(theme)}
        ${pennantsHtml(theme)}
        <div class="cer-beams" aria-hidden="true">
            <span class="cer-beam cer-beam--l"></span>
            <span class="cer-beam cer-beam--r"></span>
        </div>
        ${arenaStandsHtml()}
        ${torchHtml('l')}
        ${torchHtml('r')}
        </div>
        ${ceremonyDriftHtml(theme)}
        <div class="cer-dim" aria-hidden="true"></div>
        <div class="cer-spots" aria-hidden="true">
            <span class="cer-spot cer-spot--l"></span>
            <span class="cer-spot cer-spot--r"></span>
        </div>
        <div class="cer-flash" aria-hidden="true"></div>`;
}

// ---------------------------------------------------------------- scenes

export function arenaIntroHtml({ monthName = '', league = '', className = '', classLogo = '📚', monthKey = '' } = {}) {
    const theme = monthKey ? ceremonyMonthTheme(monthKey) : null;
    return `
        <div class="cer-intro">
            <div class="cer-intro__crest">
                <div class="cer-intro__halo" aria-hidden="true"></div>
                ${arenaLaurelSvg('cer-laurel cer-intro__laurel')}
                <div class="cer-intro__shield">${arenaShieldSvg('gold')}<span class="cer-intro__emblem">${logoHtml(classLogo)}</span></div>
            </div>
            <p class="cer-intro__kicker">Ceremony of the Month</p>
            <h1 class="cer-intro__month">${esc(monthName)}</h1>
            ${theme ? `<p class="cer-intro__stage"><span aria-hidden="true">✦</span><b>${esc(theme.name)}</b><span aria-hidden="true">✦</span><small>${esc(theme.motto)}</small></p>` : ''}
            <div class="cer-intro__chips">
                <span class="cer-tag cer-tag--ember"><i class="fas fa-route" aria-hidden="true"></i>League ${esc(league)}</span>
                <span class="cer-tag cer-tag--violet"><i class="fas fa-school" aria-hidden="true"></i>${esc(className)}</span>
            </div>
            <div class="cer-intro__route" aria-label="Team Quest, then Hero's Challenge">
                <span class="cer-route-stop cer-route-stop--ember"><i class="fas fa-flag" aria-hidden="true"></i><b>Team Quest</b><small>League champions</small></span>
                <span class="cer-route-path" aria-hidden="true"><i></i><i></i><i></i></span>
                <span class="cer-route-stop cer-route-stop--violet">${arenaCrownSvg()}<b>Hero's Challenge</b><small>Prodigy of the Month</small></span>
            </div>
        </div>`;
}

export function arenaSummonHtml() {
    return `<div class="cer-summon" role="status">
        <div class="cer-summon__sigil" aria-hidden="true">${arenaLaurelSvg('cer-laurel cer-summon__laurel')}<i class="fas fa-scroll"></i></div>
        <p>Unrolling the month's scrolls…</p>
    </div>`;
}

/**
 * An enamel badge: a round gem with its icon, a bold value and a small label.
 * `gem` is ready markup (an icon or a crest); value and label are plain text.
 */
function chip(tone, { gem = '', value = '', label = '', title = '' } = {}) {
    const titleAttr = title ? ` title="${esc(title)}"` : '';
    return `<span class="cer-chip cer-chip--${tone}"${titleAttr}>`
        + `<span class="cer-chip__gem" aria-hidden="true">${gem}</span>`
        + (value !== '' ? `<span class="cer-chip__val">${esc(value)}</span>` : '')
        + (label ? `<span class="cer-chip__lbl">${esc(label)}</span>` : '')
        + '</span>';
}
const icon = (name) => `<i class="fas ${name}"></i>`;

export function arenaClassChipsHtml(entry, { compact = false } = {}) {
    const chips = [];
    const level = Math.max(1, Number(entry.level) || 1);
    const lvl = Math.min(6, level);
    const rank = rankForLevel(level);
    chips.push(chip(`lvl-${lvl}`, { gem: rankCrestSvg(level, { className: 'cer-chip__crest' }), value: compact ? `Lv ${level}` : rank.title, label: compact ? '' : `Lv ${level}`, title: `Quest Level ${level}: ${rank.title}` }));
    // Stepped through the Crystal Portal that month (the ceremony sets it when it loads).
    if (Number(entry.rankUp) > level) {
        const up = rankForLevel(entry.rankUp);
        chips.push(chip('rankup', { gem: rankCrestSvg(entry.rankUp, { className: 'cer-chip__crest' }), value: compact ? `Lv ${up.displayLevel}` : `Rose to ${up.title}`, label: compact ? '' : 'Portal', title: `Stepped through the Crystal Portal: now Quest Level ${up.displayLevel}, ${up.title}` }));
    }
    // The quest trail above the chips already names the zone; only the compact card needs it here.
    if (entry.zone && compact) chips.push(chip(`zone-${esc(entry.zone.id || 'bronze')}`, { gem: esc(entry.zone.icon || '⛰️'), value: compact ? '' : (entry.zone.label || ''), title: entry.zone.desc || entry.zone.label || '' }));
    if (!compact && Number(entry.avgPerHero) > 0) chips.push(chip('avg', { gem: icon('fa-user-group'), value: Number(entry.avgPerHero).toFixed(1), label: 'per hero', title: 'Average stars per hero' }));
    if (Number(entry.teamBonus) > 0) {
        // Stars given to the class itself: Pathfinder's Map, Realm Raid, Fortune's Wheel, Ember Oaths.
        chips.push(chip('bonus', { gem: icon('fa-gift'), value: `+${Number(entry.teamBonus)}★`, label: compact ? '' : 'team gifts', title: "Team Quest stars given to the whole class (Pathfinder's Map, Realm Raid, Fortune's Wheel, Ember Oaths)" }));
    }
    if (entry.topSkill) {
        const info = ARENA_REASON_INFO[entry.topSkill] || { icon: 'fa-star', tone: 'neutral', name: 'Strength' };
        chips.push(chip(info.tone, { gem: powerIconHtml(entry.topSkill, info.icon), value: info.name, label: compact ? '' : 'top strength', title: 'Top class strength this month' }));
    }
    return `<div class="cer-chips">${chips.join('')}</div>`;
}

export function arenaHeroChipsHtml(entry, { compact = false } = {}) {
    const stats = entry.stats || {};
    const chips = [];
    if (stats.count3 > 0) chips.push(chip('epic', { gem: icon('fa-bolt'), value: stats.count3, label: compact ? '' : '3★ lessons', title: 'Epic lessons (3-star)' }));
    if (stats.count2 > 0 && !compact) chips.push(chip('strong', { gem: icon('fa-star-half-alt'), value: stats.count2, label: '2★ lessons', title: 'Strong lessons (2-star)' }));
    if (stats.topSkill) {
        const info = ARENA_REASON_INFO[stats.topSkill] || { icon: 'fa-star', tone: 'neutral', name: 'Star' };
        chips.push(chip(info.tone, { gem: powerIconHtml(stats.topSkill, info.icon), value: info.name, label: compact ? '' : 'top strength', title: 'Top strength this month' }));
    }
    if (stats.uniqueReasons > 0 && !compact) chips.push(chip('variety', { gem: icon('fa-shapes'), value: stats.uniqueReasons, label: stats.uniqueReasons === 1 ? 'strength' : 'strengths', title: 'Different award reasons (tie-breaker)' }));
    if (stats.academicAvg > 0) chips.push(chip('scholar', { gem: icon('fa-graduation-cap'), value: `${Math.round(stats.academicAvg)}%`, label: compact ? '' : 'tests', title: 'Average written score this month' }));
    if (!chips.length) chips.push(chip('neutral', { gem: icon('fa-star'), value: Number(entry.score) || 0, label: 'this month', title: 'Monthly stars' }));
    return `<div class="cer-chips">${chips.join('')}</div>`;
}

const SKY_MARKS = [
    { at: 110, icon: 'fa-moon', label: 'Moonstep' },
    { at: 125, icon: 'fa-meteor', label: 'Comet’s Rest' },
    { at: 150, icon: 'fa-crown', label: 'The Star Crown' },
    { at: 175, icon: 'fa-rainbow', label: 'Aurora Bridge' },
    { at: 200, icon: 'fa-sun', label: 'The Celestial Palace' }
];

/**
 * The class's month on the quest road. Up to the goal: the road through the four realms.
 * Past it (a party that stepped through the Portal): the road shines full and a second,
 * starry track climbs the Starward Way to the Celestial Palace at 200%, with its stones.
 * A party that filled its goal while the Portal stayed sealed shows its real share, waiting at the gate.
 */
export function arenaQuestTrailHtml(entry) {
    const real = Math.max(0, Number(entry.progress) || 0);
    const p = Math.min(100, real);
    const zone = entry.zone || {};
    const score = Number(entry.score) || 0;
    const goal = Number(entry.goal) || 0;
    const fmt = (n) => (Number.isInteger(n) ? String(n) : n.toFixed(1));
    const sky = entry.sky || null;
    const over = real > 100.5;
    const label = sky
        ? `<span class="cer-trail__sky-label"><i class="fas ${esc(sky.mark?.icon || 'fa-star')}" aria-hidden="true"></i> ${esc(sky.palace ? 'The Celestial Palace' : (sky.mark?.label || 'The Starward Way'))}</span>`
        : (over && !entry.crossed
            ? `<span><i class="fas fa-lock" aria-hidden="true"></i> At the sealed Portal</span>`
            : `<span>${esc(zone.icon || '🌿')} ${esc(zone.label || 'Quest Path')}</span>`);
    const skyTrack = sky
        ? `<div class="cer-trail__sky" style="--q:${(Math.min(100, real - 100) / 100).toFixed(3)}" aria-hidden="true">
                <span class="cer-trail__sky-fill"></span>
                ${SKY_MARKS.map((m) => `<i class="${real >= m.at ? 'is-lit' : ''}" style="left:${m.at - 100}%" title="${esc(m.label)}"><b class="fas ${m.icon}"></b></i>`).join('')}
           </div>`
        : '';
    const note = sky
        ? `${fmt(score)} / ${fmt(goal)} goal · <b>+${Math.max(0, Math.round(real - 100))}%</b> into the Crystal Sky`
        : `${fmt(score)} / ${fmt(goal)} goal${over ? ` · <b>${Math.round(real)}%</b>` : ''}`;
    return `<div class="cer-trail${sky ? ' cer-trail--sky' : ''}${over ? ' is-over' : ''}" aria-label="Quest goal ${Math.round(real)} percent">
        <div class="cer-trail__row">${label}<b>${Math.round(real)}%</b></div>
        <div class="cer-trail__track">
            <span class="cer-trail__fill" style="--p:${(p / 100).toFixed(3)}"></span>
            <i style="left:30%"></i><i style="left:60%"></i><i style="left:85%"></i>
        </div>
        ${skyTrack}
        <div class="cer-trail__goal">${note}</div>
    </div>`;
}

/**
 * A ribbon of this month's milestones under a card: each one a small enamel medallion with
 * its name (Quiz Champion, Seal Bearer, new Legend, Best month yet, First through the Portal…).
 */
export function arenaMarksHtml(marks = [], { compact = false } = {}) {
    const list = (marks || []).filter((m) => m && m.label);
    if (!list.length) return '';
    return `<ul class="cer-marks${compact ? ' cer-marks--compact' : ''}" aria-label="Milestones this month">${list.map((m) => `<li class="cer-mark cer-mark--${esc(m.tone || 'gold')}"${m.title ? ` title="${esc(m.title)}"` : ''}><span class="cer-mark__gem" aria-hidden="true"><i class="fas ${esc(m.icon || 'fa-star')}"></i></span><span class="cer-mark__label">${esc(m.label)}</span></li>`).join('')}</ul>`;
}

/** The milestones a class reached in its month (Portal, the first through, the Starward Way). */
export function arenaClassMarks(entry = {}) {
    const marks = [];
    if (entry.firstThrough) marks.push({ icon: 'fa-flag-checkered', label: 'First through the Portal', tone: 'crystal', title: 'The first party of the league to step through the Crystal Portal this month' });
    else if (entry.crossed) marks.push({ icon: 'fa-dungeon', label: 'Through the Portal', tone: 'crystal' });
    if (entry.sky?.palace) marks.push({ icon: 'fa-sun', label: 'Reached the Celestial Palace', tone: 'gold' });
    else if (entry.sky?.mark && entry.sky.mark.at >= 150) marks.push({ icon: 'fa-crown', label: 'Reached the Star Crown', tone: 'gold' });
    return marks;
}

export function arenaBoonRibbonHtml(teacherBoon) {
    if (!teacherBoon) return '';
    const stars = Math.max(1, Number(teacherBoon.stars) || 0);
    return `<div class="cer-boon"><span class="cer-boon__kicker"><i class="fas fa-gift" aria-hidden="true"></i>Teacher Boon ${'★'.repeat(stars)}</span><span class="cer-boon__reason">${esc(teacherBoon.reasonText || '')}</span></div>`;
}

function avatarHtml(entry, className) {
    return entry.avatar
        ? `<img src="${esc(entry.avatar)}" class="${className}" alt="" loading="eager" decoding="async">`
        : `<span${heroFaceAttr(entry.id)} class="${className} ${className}--initial">${esc(String(entry.name || '?').charAt(0))}</span>`;
}

/**
 * Front face of a reveal card. `type` is 'class' or 'student'.
 * `hideScore` keeps the numbers veiled (duel finalists).
 */
export function arenaCardFaceHtml(entry, type, { isMyClass = false, compact = false, hideScore = false, metal = arenaMetalForRank(entry.rank) } = {}) {
    const isHero = type === 'student';
    const score = Number(entry.score) || 0;
    const emblem = isHero
        ? `<div class="cer-medallion">
                ${arenaLaurelSvg('cer-laurel cer-medallion__laurel')}
                <span class="cer-medallion__ring"></span>
                ${avatarHtml(entry, 'cer-medallion__face')}
                <span class="cer-medallion__crown">${arenaCrownSvg()}</span>
           </div>`
        : `<div class="cer-crest">${arenaShieldSvg(metal)}<span class="cer-crest__emblem">${logoHtml(entry.logo)}</span><span class="cer-crest__crown">${arenaCrownSvg()}</span></div>`;
    const classStrip = isHero && entry.className
        ? `<div class="cer-card__class"><span aria-hidden="true">${logoHtml(entry.classLogo)}</span>${esc(entry.className)}</div>`
        : '';
    // A class's hero count now sits in its quest dial ("a goal sized for its N heroes").
    const meta = '';
    const details = compact
        ? ''
        : `<div class="cer-card__details">
                ${isHero ? arenaHeroChipsHtml(entry) : `${arenaQuestTrailHtml(entry)}${arenaClassChipsHtml(entry)}`}
                ${arenaMarksHtml(isHero ? entry.marks : arenaClassMarks(entry))}
                ${isHero ? arenaBoonRibbonHtml(entry.teacherBoon) : ''}
           </div>`;
    return `<article class="cer-card cer-card--${isHero ? 'hero' : 'class'} cer-metal--${metal}${compact ? ' cer-card--compact' : ''}" data-rank="${Number(entry.rank) || 0}">
        <div class="cer-card__frame">
            ${isMyClass ? '<span class="cer-card__you">Your class</span>' : ''}
            <div class="cer-card__plate"><span>${METAL_LABEL[metal]}</span><b>${metal === 'mystery' ? '?' : `#${Number(entry.rank) || '?'}`}</b></div>
            ${compact ? '' : arenaMedalHtml(metal, entry.rank)}
            ${emblem}
            <h3 class="cer-card__name">${esc(entry.name)}</h3>${classStrip}
            ${isHero ? `<div class="cer-card__score${hideScore ? ' is-veiled' : ''}">
                <span class="cer-card__stars"><i class="fas fa-star" aria-hidden="true"></i><span class="cer-count" data-count="${score}">${hideScore ? '?' : score}</span></span>
                <small>stars this month</small>
            </div>` : arenaQuestScoreHtml(entry, { hideScore })}
            ${meta}
            ${details}
        </div>
    </article>`;
}

/**
 * A class's headline: how far it got towards its OWN quest goal, which is what the Team Quest
 * ranks by. Every class's goal is set by its number of heroes and lessons, so a small class with
 * 50 stars can beat a big one with 235. A ring fills to the share; under it, stars against goal.
 */
export function arenaQuestScoreHtml(entry, { hideScore = false } = {}) {
    const real = Math.max(0, Number(entry.progress) || 0);
    const pct = Math.round(real);
    const score = Number(entry.score) || 0;
    const goal = Number(entry.goal) || 0;
    const fmt = (n) => (Number.isInteger(n) ? String(n) : n.toFixed(1));
    const ring = Math.min(1, real / 100);
    const over = real > 100.5;
    const heroes = Number(entry.studentCount) || 0;
    return `<div class="cer-card__score cer-quest-score${hideScore ? ' is-veiled' : ''}${over ? ' is-over' : ''}" style="--q:${ring.toFixed(3)}">
        <span class="cer-quest-score__dial">
            <svg class="cer-quest-score__ring" viewBox="0 0 120 120" aria-hidden="true">
                <circle class="cer-quest-score__track" cx="60" cy="60" r="52" pathLength="100"></circle>
                <circle class="cer-quest-score__fill" cx="60" cy="60" r="52" pathLength="100"></circle>
            </svg>
            <span class="cer-card__stars cer-quest-score__pct"><span class="cer-count" data-count="${pct}">${hideScore ? '?' : pct}</span><em>%</em></span>
        </span>
        <small>of its quest goal</small>
        <span class="cer-quest-score__sum" aria-label="${fmt(score)} stars of a ${fmt(goal)} star goal">
            <span><i class="fas fa-star" aria-hidden="true"></i>${fmt(score)}</span>
            <span class="cer-quest-score__of">of</span>
            <span><i class="fas fa-flag-checkered" aria-hidden="true"></i>${fmt(goal)}</span>
        </span>
        ${heroes ? `<span class="cer-quest-score__why">A goal sized for its ${heroes} ${heroes === 1 ? 'hero' : 'heroes'} and their lessons</span>` : ''}
    </div>`;
}

/** The sealed card + herald banner used for every rank below the final duel. */
export function arenaRevealHtml(entry, type, options = {}) {
    const isHero = type === 'student';
    const metal = arenaMetalForRank(entry.rank);
    const { banner = true, ...faceOptions } = options;
    return `<div class="cer-reveal is-sealed" data-metal="${metal}">
        ${banner ? `<div class="cer-herald-banner cer-metal--${metal}">
            <span class="cer-herald-banner__kicker">${isHero ? "Hero's Challenge" : 'Team Quest'}</span>
            <span class="cer-herald-banner__rank">#${Number(entry.rank) || '?'}</span>
            <span class="cer-herald-banner__label">${metal === 'steel' ? 'Place' : `${METAL_LABEL[metal]} place`}</span>
        </div>` : ''}
        <div class="cer-flip">
            ${arenaRaysHtml(metal)}
            <div class="cer-flip__inner">
                <div class="cer-flip__back cer-metal--${metal}">
                    <div class="cer-flip__pattern" aria-hidden="true"></div>
                    ${waxSealSvg()}
                    <p class="cer-flip__whisper">${isHero ? 'Which hero?' : 'Which class?'}</p>
                </div>
                <div class="cer-flip__front">${arenaCardFaceHtml(entry, type, faceOptions)}</div>
            </div>
        </div>
    </div>`;
}

/**
 * Heroes (or classes) who share a place: one herald banner, their sealed cards side by side,
 * opened in the same breath, then a golden knot between them saying why they share it.
 */
export function arenaTiedRevealHtml(entries, type, { myClassId = null } = {}) {
    const isHero = type === 'student';
    const rank = Number(entries[0]?.rank) || 0;
    const metal = arenaMetalForRank(rank);
    const n = entries.length;
    const compact = n >= 3;
    const { cols, rows, dense } = tiedLayout(n);
    const why = isHero
        ? 'Same stars, same 3★ and 2★ lessons, same variety: a truly shared place'
        : 'Exactly the same share of their quest goals';
    const cards = entries.map((entry, i) => `<div class="cer-tied__slot" style="--i:${i}">
            ${arenaRevealHtml(entry, type, { isMyClass: type === 'class' && entry.id === myClassId, banner: false, compact })}
        </div>`).join('');
    return `<div class="cer-tied cer-metal--${metal}${compact ? ' is-compact' : ''}${dense ? ' is-dense' : ''}" data-count="${n}" data-metal="${metal}" style="--n:${n};--per-row:${cols};--rows:${rows}">
        <div class="cer-herald-banner cer-tied__banner cer-metal--${metal}">
            <span class="cer-herald-banner__kicker">${isHero ? "Hero's Challenge" : 'Team Quest'}</span>
            <span class="cer-herald-banner__rank">#${rank || '?'}</span>
            <span class="cer-herald-banner__label">${n === 2 ? 'Shared' : `${n} share`} ${metal === 'steel' ? 'place' : `${METAL_LABEL[metal]} place`}</span>
        </div>
        <div class="cer-tied__row">
            ${cards}
            <span class="cer-tied__ribbon" aria-hidden="true"></span>
        </div>
        <div class="cer-tied__knot">
            <span class="cer-tied__knot-icon" aria-hidden="true"><i class="fas fa-link"></i></span>
            <span class="cer-tied__knot-text"><b>Tied at #${rank || '?'}</b><small>${why}</small></span>
        </div>
    </div>`;
}

/** Two finalists, veiled scores, crossed swords between them. */
export function arenaDuelHtml(left, right, type, { myClassId = null } = {}) {
    const side = (entry, pos) => `<div class="cer-duelist cer-duelist--${pos}" data-rank="${Number(entry.rank)}" data-id="${esc(entry.id)}">
        <div class="cer-pedestal" aria-hidden="true"><span></span></div>
        ${arenaCardFaceHtml(entry, type, { hideScore: true, metal: 'mystery', isMyClass: type === 'class' && entry.id === myClassId })}
    </div>`;
    return `<div class="cer-duel" data-type="${type}">
        ${side(left, 'left')}
        <div class="cer-vs" aria-live="polite">
            <span class="cer-vs__ring" aria-hidden="true"></span>
            ${crossedSwordsSvg()}
            <span class="cer-vs__count">VS</span>
            <span class="cer-vs__label">${type === 'student' ? 'Hero Duel' : 'League Duel'}</span>
        </div>
        ${side(right, 'right')}
        <div class="cer-steps" aria-hidden="true">
            ${[2, 1, 3].map(podiumStepHtml).join('')}
        </div>
        <div class="cer-podium-base" aria-hidden="true"><span class="cer-podium-base__pool"></span></div>
    </div>`;
}

/**
 * One marble podium step: a metal top, an engraved numeral inside a laurel and a metal band.
 * Steps rise lowest first when the podium forms (styles/ceremony_arena.css).
 */
export function podiumStepHtml(place) {
    const metal = arenaMetalForRank(place);
    return `<span class="cer-step cer-step--${place} cer-metal--${metal}">
                <span class="cer-step__face">
            <b class="cer-step__num">${place}</b>
            <small class="cer-step__word">${METAL_LABEL[metal]}</small>
            <span class="cer-step__sheen"></span>
        </span>
    </span>`;
}

/** A light pillar that falls on the champion once the podium stands. */
export function arenaPillarHtml() {
    return '<span class="cer-pillar" aria-hidden="true"><i></i><i></i><i></i></span>';
}

export function arenaTransitionHtml() {
    return `<div class="cer-gate">
        <div class="cer-gate__sigil" aria-hidden="true">
            <span class="cer-gate__ring cer-gate__ring--a"></span>
            <span class="cer-gate__ring cer-gate__ring--b"></span>
            ${arenaLaurelSvg('cer-laurel cer-gate__laurel', 'silver')}
            ${arenaCrownSvg()}
        </div>
        <p class="cer-gate__kicker">The torches turn violet</p>
        <h2 class="cer-gate__title">Hero's Challenge</h2>
        <p class="cer-gate__text">The league has its champion. Now the heroes of this class step into the light.</p>
    </div>`;
}

export function arenaLadderTokenHtml(entry, type) {
    const metal = arenaMetalForRank(entry.rank);
    const face = type === 'student'
        ? avatarHtml(entry, 'cer-token__face')
        : `<span class="cer-token__face cer-token__face--emoji">${logoHtml(entry.logo)}</span>`;
    // What earned the place sits beside the name: a hero's stars, a class's share of its quest goal.
    const tally = type === 'student'
        ? `<span class="cer-token__tally" title="Stars this month"><i class="fas fa-star" aria-hidden="true"></i>${Number(entry.score) || 0}</span>`
        : `<span class="cer-token__tally cer-token__tally--quest" title="${Number(entry.score) || 0} of ${Number(entry.goal) || 0} goal stars"><i class="fas fa-flag-checkered" aria-hidden="true"></i>${Math.round(Number(entry.progress) || 0)}%</span>`;
    return `<li class="cer-token cer-metal--${metal}"><b>#${Number(entry.rank)}</b>${face}<span class="cer-token__name">${esc(entry.name)}</span>${tally}</li>`;
}

/**
 * The next place to be revealed, waiting on the ladder as a question mark.
 * `final` marks the last two places (the Final Duel).
 */
export function arenaLadderNextHtml(rank, type, { final = false } = {}) {
    const metal = arenaMetalForRank(rank);
    const label = final ? 'The Final Duel' : (type === 'student' ? 'Which hero?' : 'Which class?');
    return `<li class="cer-token cer-token--next cer-metal--${metal}${final ? ' is-final' : ''}" aria-label="${final ? 'Next: the Final Duel' : `Next: place ${Number(rank)}`}"><b>${final ? '#2·1' : `#${Number(rank)}`}</b><span class="cer-token__face cer-token__face--ask" aria-hidden="true">${final ? '<i class="fas fa-crown"></i>' : '?'}</span><span class="cer-token__name">${label}</span></li>`;
}

export function arenaStandingsHtml(queueBestFirst = [], { monthName = '', risingStarId = null } = {}) {
    const rows = queueBestFirst.map((s, index) => {
        const metal = arenaMetalForRank(s.rank);
        const rising = risingStarId && s.id === risingStarId;
        const title = s.rank === 1 ? (queueBestFirst.filter((x) => x.rank === 1).length > 1 ? 'Co-Prodigy' : 'Prodigy of the Month') : (rising ? '✦ Rising Star' : '');
        return `<li class="cer-roll__row cer-metal--${metal}${rising ? ' is-rising' : ''}" style="--i:${index}">
            <span class="cer-roll__rank">${s.rank <= 3 ? `<i class="fas fa-medal" aria-hidden="true"></i>` : ''}#${Number(s.rank)}</span>
            ${avatarHtml(s, 'cer-roll__face')}
            <span class="cer-roll__who"><b>${esc(s.name)}</b>${title ? `<small>${title}</small>` : ''}${(s.marks || []).length ? `<span class="cer-roll__marks">${s.marks.map((m) => `<span class="cer-mark__gem cer-mark--${esc(m.tone || 'gold')}" title="${esc(m.label)}"><i class="fas ${esc(m.icon || 'fa-star')}" aria-hidden="true"></i></span>`).join('')}</span>` : ''}</span>
            <span class="cer-roll__chips">${arenaHeroChipsHtml(s, { compact: true })}</span>
            <span class="cer-roll__stars"><i class="fas fa-star" aria-hidden="true"></i>${Number(s.score) || 0}</span>
            ${s.teacherBoon && s.rank <= 2 ? `<span class="cer-roll__boon" title="Teacher Boon"><i class="fas fa-gift" aria-hidden="true"></i></span>` : ''}
        </li>`;
    }).join('');
    return `<div class="cer-roll">
        <div class="cer-roll__head">
            <span class="cer-roll__kicker">${esc(monthName)} · Roll of Honour</span>
            <h2>Final Standings</h2>
        </div>
        <ol class="cer-roll__list">${rows}</ol>
    </div>`;
}

export function arenaCollectiveHtml() {
    return `<div class="cer-collective">
        ${arenaLaurelSvg('cer-laurel cer-collective__laurel')}
        <h2>Our Whole Class Quest</h2>
        <p>Every hero helped the class move forward this month.</p>
    </div>`;
}

export function arenaOutroHtml({ className = '', classLogo = '📚', monthName = '', champions = [], medallists = [] } = {}) {
    return `<div class="cer-outro">
        <div class="cer-intro__crest">
            <div class="cer-intro__halo" aria-hidden="true"></div>
            ${arenaLaurelSvg('cer-laurel cer-intro__laurel')}
            <div class="cer-intro__shield">${arenaShieldSvg('gold')}<span class="cer-intro__emblem">${logoHtml(classLogo)}</span></div>
        </div>
        <h2 class="cer-outro__title">Well fought, ${esc(className)}!</h2>
        <p class="cer-outro__text">${esc(monthName)} is written into the Hall. A new moon, a new quest.</p>
        ${medallists.length ? `<ul class="cer-outro__medals" aria-label="This month's medals">${medallists.map((m) => `<li class="cer-outro__medal cer-outro__medal--${m.metal}"><span class="cer-outro__coin" aria-hidden="true">${Number(m.rank)}</span><span>${esc(m.name)}</span></li>`).join('')}</ul>`
            : (champions.length ? `<p class="cer-outro__crowns">${arenaCrownSvg()}${champions.map(esc).join(' &amp; ')}</p>` : '')}
    </div>`;
}
