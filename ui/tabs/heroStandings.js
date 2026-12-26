// /ui/tabs/heroStandings.js
// Hero's Challenge standings: the podium and the hero rows below it, what
// changed since this device last looked, and laying fresh data over the board.
// The motion (entrance, travel, badges) lives in heroStandingsMotion.js.
//
// Everything here is pure markup + DOM motion: no app state, so the guidebook
// capture stage renders the same markup the app does.

import { isPower, powerIconHtml } from '../powerIcons.mjs';
import { challengeIcon } from '../challengeIcons.mjs';
import { heroRankBadgeHtml, rankWords } from '../heroRankBadge.mjs';
import { GOLD_COIN_HTML } from '../../utils/goldCoin.js';
import { heroFaceAttr } from '../core/heroFace.mjs';

const SNAPSHOT_KEY = 'gcq.heroStandings.v1';
const SNAPSHOT_LIMIT = 16;
const PODIUM_SIZE = 3;
import { classLogoHtml } from '../classLogoRender.js';

export function escapeStandingsHtml(value) {
    return String(value ?? '')
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;');
}

/**
 * A star count as the board shows it. Bonus awards (birthday +2½, name day
 * +1½...) leave half stars, so 19.5 must read 19.5, never 20. Float noise is
 * trimmed to two decimals.
 */
export function formatStandingsStars(value) {
    const n = Math.round((Number(value) || 0) * 100) / 100;
    return String(n);
}

function starWord(n) {
    return Number(n) === 1 ? 'star' : 'stars';
}

// Ranks come from the shared hero ranking rules (same as the Ceremony).
export { assignHeroRanks } from '../../features/heroRanking.js';

// --- Snapshots (what this device last showed, per board) ---------------------

function readAllSnapshots() {
    try {
        const raw = localStorage.getItem(SNAPSHOT_KEY);
        const parsed = raw ? JSON.parse(raw) : null;
        return parsed && typeof parsed === 'object' ? parsed : {};
    } catch {
        return {};
    }
}

export function readStandingsSnapshot(boardKey) {
    return readAllSnapshots()[boardKey] || null;
}

export function writeStandingsSnapshot(boardKey, snapshot) {
    try {
        const all = readAllSnapshots();
        all[boardKey] = { ...snapshot, at: Date.now() };
        const keys = Object.keys(all).sort((a, b) => (all[b].at || 0) - (all[a].at || 0));
        keys.slice(SNAPSHOT_LIMIT).forEach((k) => delete all[k]);
        localStorage.setItem(SNAPSHOT_KEY, JSON.stringify(all));
    } catch {
        /* storage full or blocked: the board still works, it just can't replay changes */
    }
}

/** The lasting badges a hero wears (not the per-visit ▲/+N chips). */
export function entryBadgeKinds(e) {
    const html = `${e.roleBadgesHtml || ''}${e.titleBadgeHtml || ''}${e.pillsHtml || ''}`;
    const kinds = [...html.matchAll(/data-hcs-badge="([^"]+)"/g)].map((m) => m[1]);
    if (e.heroClass?.legend) kinds.push('legend');
    return kinds;
}

/** { sections: { [sectionId]: { order: [id], scores: { id: n }, ranks: { id: n }, badges: { id: 'a,b' } } } } */
export function buildStandingsSnapshot(sections) {
    const out = { sections: {} };
    sections.forEach((section) => {
        const scores = {};
        const ranks = {};
        const badges = {};
        section.entries.forEach((e) => {
            scores[e.id] = e.score;
            ranks[e.id] = e.rank;
            const kinds = entryBadgeKinds(e);
            if (kinds.length) badges[e.id] = kinds.join(',');
        });
        out.sections[section.id] = { order: section.entries.map((e) => e.id), scores, ranks, badges };
    });
    return out;
}

/**
 * Annotates entries with how they moved against two earlier looks:
 * `baseline` (start of this visit) drives the ▲/▼ and +N chips, `previous`
 * (the last thing drawn) drives the motion.
 */
export function annotateStandingsChanges(sections, baseline, previous) {
    let anyMotion = false;
    sections.forEach((section) => {
        const base = baseline?.sections?.[section.id] || null;
        const prev = previous?.sections?.[section.id] || null;
        const ids = new Set(section.entries.map((e) => e.id));
        const prevOrder = prev ? prev.order.filter((id) => ids.has(id)) : null;
        section.entries.forEach((e, slot) => {
            e.slot = slot;
            if (base && base.scores[e.id] !== undefined) {
                e.gain = e.score - base.scores[e.id];
                e.climb = (base.ranks[e.id] || e.rank) - e.rank;
            } else {
                e.gain = 0;
                e.climb = 0;
            }
            if (prevOrder) {
                const from = prevOrder.indexOf(e.id);
                e.fromSlot = from;
                e.fromScore = prev.scores[e.id] !== undefined ? prev.scores[e.id] : e.score;
                e.fromRank = prev.ranks[e.id] || e.rank;
                if (from !== slot || e.fromScore !== e.score) anyMotion = true;
                // Badges earned since the last look arrive with their own effect.
                if (prev.badges) {
                    const had = new Set(String(prev.badges[e.id] || '').split(',').filter(Boolean));
                    e.newBadges = entryBadgeKinds(e).filter((k) => !had.has(k));
                    if (e.newBadges.length) anyMotion = true;
                }
            } else {
                e.fromSlot = slot;
                e.fromScore = e.score;
                e.fromRank = e.rank;
            }
        });
    });
    return anyMotion;
}

/**
 * Which class stands where on the By Class board: the class picked in the
 * header, then the teacher's class in its lesson, then the rest of their own
 * classes, then everyone else's; by name within each.
 */
export function orderClasses(classes, { pickedId = '', liveId = '', mineIds = new Set() } = {}) {
    const place = ({ id }) => (id === pickedId ? 0 : id === liveId ? 1 : mineIds.has(id) ? 2 : 3);
    return [...classes].sort((a, b) => place(a) - place(b) || String(a.name).localeCompare(String(b.name)));
}

/** Live news never shuffles the classes while someone is reading: those on screen keep their order. */
export function keepShownOrder(classes, shownIds) {
    const at = new Map(shownIds.map((id, i) => [id, i]));
    return [...classes].sort((a, b) => (at.get(a.id) ?? Infinity) - (at.get(b.id) ?? Infinity) || 0);
}

/**
 * The Hall of Prodigies and the Satchels belong to the class picked in the
 * app header, and only while the board shows that class's league. Otherwise
 * `why` says what to do.
 */
export function classHalls({ pickedClass, league }) {
    if (!pickedClass) return { open: false, why: 'Choose a class from the header first.' };
    if (league && pickedClass.questLevel !== league) {
        return { open: false, why: `You are looking at the ${league} League. Choose one of its classes from the header, or go back to ${pickedClass.name}.` };
    }
    return { open: true, why: '' };
}

/**
 * The same sections as they stood at the last look (after
 * annotateStandingsChanges): old order, places and stars, no ▲/+N chips. The
 * board opens like this, then everything that changed since happens in view.
 * A hero who was not on the board yet is left out; a sealed board stays as is.
 */
export function earlierStandings(sections) {
    return sections.map((section) => {
        if (section.seal === 'sealed') return section;
        const entries = section.entries
            .filter((e) => e.fromSlot >= 0)
            .sort((a, b) => a.fromSlot - b.fromSlot)
            .map((e, slot) => ({ ...e, slot, fromSlot: slot, rank: e.fromRank, score: e.fromScore, gain: 0, climb: 0 }));
        return { ...section, entries, facts: section.factsFor ? section.factsFor(entries) : section.facts };
    });
}

// --- Markup -----------------------------------------------------------------

/**
 * Every small mark a hero carries is one token: a bead that holds its picture and a plate that says it
 * (styles/hero_tokens.css). Honours wear silk, everyday news sits on pearl. `tip` is the sentence shown on hover.
 */
function tokenHtml({ cls, icon = '', gem = '', words, tip = '', kind = '', silk = false, style = '' }) {
    const picture = gem || (icon ? (isPower(icon) ? powerIconHtml(icon) : challengeIcon(icon)) : '');
    return `<span class="hcs-tok ${cls}${silk ? ' hcs-tok--silk' : ''}"${kind ? ` data-hcs-badge="${escapeStandingsHtml(kind)}"` : ''}${style ? ` style="${style}"` : ''}${tip ? ` data-tip="${escapeStandingsHtml(tip)}"` : ''}>`
        + (silk ? '<span class="hcs-tok__silk" aria-hidden="true"></span>' : '')
        + (picture ? `<span class="hcs-tok__gem" aria-hidden="true">${picture}</span>` : '')
        + `<span class="hcs-tok__words">${words}</span></span>`;
}

/** A small round face: the news scroll, and the hero to catch. */
function miniFaceHtml(e) {
    return e.face
        ? `<img class="hcs-mini" src="${escapeStandingsHtml(e.face)}" alt="" loading="lazy" decoding="async">`
        : `<span class="hcs-mini hcs-mini--letter"${heroFaceAttr(e.id)}>${escapeStandingsHtml(String(e.name || '?').charAt(0))}</span>`;
}

function firstName(e) {
    return escapeStandingsHtml(String(e.name || '').split(' ')[0]);
}

function starsHtml(n) {
    return `<b>${formatStandingsStars(n)}</b>${challengeIcon('star', 'hcs-tok__star')}`;
}

function moveChipHtml(e) {
    if (!e.climb) return '';
    const n = Math.abs(e.climb);
    const up = e.climb > 0;
    return tokenHtml({
        cls: `hcs-move hcs-move--${up ? 'up' : 'down'}`,
        icon: up ? 'climb' : 'fall',
        words: `${up ? 'Up' : 'Down'} <b>${n}</b>`,
        tip: `${up ? 'Up' : 'Down'} ${n} place${n === 1 ? '' : 's'} since your last look`,
        kind: up ? 'move-up' : 'move-down'
    });
}

function gainChipHtml(e) {
    if (!(e.gain > 0)) return '';
    const n = formatStandingsStars(e.gain);
    return `<span class="hcs-gain" data-hcs-badge="gain" data-tip="${n} new ${starWord(e.gain)} since your last look"><span class="hcs-gain__burst" aria-hidden="true"></span><b>+${n}</b></span>`;
}

function countHtml(e) {
    return `<span class="hcs-count" data-hcs-count data-to="${e.score}">${formatStandingsStars(e.score)}</span>`;
}

/**
 * The badge of the hero's class at its rank (ui/heroRankBadge.mjs), with a card on hover or focus that says
 * it in words: rank title, class, which rank it is, the perk and what comes next.
 * heroClass: { cls, title, level, maxLevel, perk, next, legend }
 */
export function heroEmblemHtml(hc) {
    const badge = hc ? heroRankBadgeHtml(hc) : '';
    if (!badge) return '';
    const level = Number(hc.level) || 0;
    const rankLine = level > 0
        ? `${escapeStandingsHtml(hc.cls)} · Rank ${level}${hc.maxLevel >= level ? ` of ${hc.maxLevel}` : ''}`
        : `${escapeStandingsHtml(hc.cls)} · No rank yet`;
    const next = hc.legend
        ? `<span class="hcs-emblem__next hcs-emblem__legend">${challengeIcon('crown')}<b>${escapeStandingsHtml(hc.legend)}</b></span>`
        : hc.next ? `<span class="hcs-emblem__next">Next rank: <b>${escapeStandingsHtml(hc.next)}</b></span>`
            : level > 0 ? '<span class="hcs-emblem__next">The highest rank</span>' : '';
    const perk = hc.perk ? `<span class="hcs-emblem__perk">${GOLD_COIN_HTML}${escapeStandingsHtml(hc.perk)}</span>` : '';
    return `<span class="hcs-emblem" data-gtip-off style="--aura:${escapeStandingsHtml(hc.aura || '#7c3aed')}" tabindex="0" role="img" aria-label="${escapeStandingsHtml(rankWords(hc))}">
            ${badge}
            <span class="hcs-emblem__tip" aria-hidden="true">
                ${badge}
                <span class="hcs-emblem__words">
                    <b class="hcs-emblem__title">${escapeStandingsHtml(hc.title || hc.cls)}</b>
                    <span class="hcs-emblem__lvlline">${rankLine}</span>
                    ${perk}${next}
                </span>
            </span>
        </span>`;
}

function nameHtml(e) {
    return `<span class="hcs-name__text">${escapeStandingsHtml(e.name)}</span>`;
}

/**
 * The hero's portrait with everything that belongs to the hero pinned to its
 * rim: the hero class badge (top left; its setting shows the rank), the guild
 * crest (bottom left) and the familiar on its cushion (bottom right). Rows and
 * the podium share it, so a hero looks the same wherever they stand.
 */
function portraitHtml(e, { large = false } = {}) {
    const emblem = heroEmblemHtml(e.heroClass);
    // One guild tooltip: the crest's. The badge inside keeps its picture but
    // drops its own title, so hovering never shows two different cards.
    const crest = e.guildBadgeHtml
        ? `<span class="hcs-crest" title="${escapeStandingsHtml(e.guildName ? `Guild: ${e.guildName}` : 'Guild')}">${String(e.guildBadgeHtml).replace(/\stitle="[^"]*"/g, '')}</span>`
        : '';
    // The familiar is its own button: a tap opens the Den, a hover shows
    // the familiar's card (features/familiars.js).
    const familiar = e.familiarHtml ? `<span class="hcs-pet">${e.familiarHtml}</span>` : '';
    const ring = large
        ? '<span class="hcs-figure__ring" aria-hidden="true"></span>'
        : '<span class="hcs-halo" aria-hidden="true"></span>';
    return `${ring}${!large ? e.avatarHtml : (e.rank === 1 && e.avatarGoldHtml) || e.avatarLargeHtml}${emblem}${crest}${familiar}`;
}

/**
 * The line under a name: the hero's rank title (gold for a Legend), the class
 * on the league board, and their Gold. The emblem's card tells the rest.
 */
function heroLineHtml(e, { gold = true, title = true } = {}) {
    const bits = [];
    const hc = title ? e.heroClass : null;
    if (hc?.legend) {
        bits.push(`<span class="hcs-line__title hcs-line__title--legend" data-hcs-badge="legend" title="${escapeStandingsHtml(hc.legend)}">${challengeIcon('crown')}${escapeStandingsHtml(hc.title || hc.cls)}</span>`);
    } else if (hc && (hc.title || hc.cls)) {
        const tip = hc.title && hc.title !== hc.cls ? `${hc.title}, a ${hc.cls}` : hc.cls;
        bits.push(`<span class="hcs-line__title" style="--aura:${escapeStandingsHtml(hc.aura || '#7c3aed')}" title="${escapeStandingsHtml(tip)}">${escapeStandingsHtml(hc.title || hc.cls)}</span>`);
    }
    if (e.showClass) {
        bits.push(`<span class="hcs-line__class" title="Class: ${escapeStandingsHtml(e.className)}"><span class="hcs-line__class-logo" aria-hidden="true">${e.classLogo ? classLogoHtml(e.classLogo) : ''}</span><span class="hcs-line__class-name">${escapeStandingsHtml(e.className)}</span></span>`);
    }
    if (gold && e.gold !== undefined && e.gold !== null && e.gold !== '') {
        bits.push(`<span class="hcs-line__gold" title="${escapeStandingsHtml(e.gold)} Gold">${GOLD_COIN_HTML}${escapeStandingsHtml(e.gold)}</span>`);
    }
    return bits.length ? `<div class="hcs-line">${bits.join('')}</div>` : '';
}

/** Honours and traits in one strip: guild roles first, then this month's story. */
function honoursHtml(e, cls) {
    // A Legend's title already shines on the hero line.
    const title = e.heroClass?.legend ? '' : (e.titleBadgeHtml || '');
    const html = `${e.roleBadgesHtml || ''}${title}${e.pillsHtml || ''}`;
    return html.trim() ? `<div class="${cls}">${html}</div>` : '';
}

const PLACE_NAMES = { 1: 'gold', 2: 'silver', 3: 'bronze' };

function ordinal(n) {
    const tens = n % 100;
    if (tens >= 11 && tens <= 13) return `${n}th`;
    return `${n}${{ 1: 'st', 2: 'nd', 3: 'rd' }[n % 10] || 'th'}`;
}

// --- The podium ----------------------------------------------------------------
//
// Everyone who holds a medal place (1st, 2nd or 3rd under the shared ranking
// rules) stands on the podium, so a tie never pushes a hero off it:
//   - 1, 2, 3        three heroes, one per pedestal
//   - 1, 1, 1, 1     four heroes share the gold, nobody else fits (next is 5th)
//   - 1, 2, 2, 2     gold plus three silvers
//   - 1, 1, 3, 3     two golds and two bronzes
// Up to five heroes keep the classic side-by-side stage (each pedestal widens
// for its group); a bigger crowd, or a group of four or more, stands on
// stacked tiers instead, gold on top. Phones stack from four heroes up.

const CLASSIC_MAX = 5;
const GROUP_CLASSIC_MAX = 3;
const PHONE_CLASSIC_MAX = 3;

/** The podium heroes: a medal place and at least one star. */
export function pickPodiumEntries(entries = []) {
    const out = [];
    for (const e of entries) {
        if (!(e.score > 0) || !(e.rank <= PODIUM_SIZE)) break;
        out.push(e);
    }
    return out;
}

/** 'classic', 'wide' (classic, but stacked on phones) or 'tiers'. */
export function choosePodiumLayout(groups) {
    const total = groups.reduce((n, g) => n + g.heroes.length, 0);
    const biggest = groups.reduce((n, g) => Math.max(n, g.heroes.length), 0);
    if (total > CLASSIC_MAX || biggest > GROUP_CLASSIC_MAX) return 'tiers';
    return total > PHONE_CLASSIC_MAX ? 'wide' : 'classic';
}

function heroCount(n) {
    return `${n} hero${n === 1 ? '' : 'es'}`;
}

/**
 * The note under a lone podium hero: how far 1st is ahead, or that equal
 * stars were split by the tie-breakers. A shared place is said once, on its
 * pedestal, instead of under every hero.
 */
function podiumNoteHtml(e, group, entries) {
    if (group.heroes.length > 1 || e.rank !== 1) return '';
    const next = entries.find((other) => other.rank > 1);
    if (!next) return '';
    const leadBy = e.score - next.score;
    return leadBy > 0
        ? tokenHtml({ cls: 'hcs-figure__lead', icon: 'lit', silk: true, words: `Leads by <b>${formatStandingsStars(leadBy)}</b>`, tip: `${formatStandingsStars(leadBy)} ${starWord(leadBy)} ahead of ${next.name}` })
        : tokenHtml({ cls: 'hcs-figure__lead', icon: 'scales', silk: true, words: 'Wins the tie-break', tip: 'Level on stars. More 3-star and 2-star awards decide, then more kinds of awards, then the better test average.' });
}

/** Letters in the name's longest word: the podium shrinks a name to fit it whole. */
function longestWord(name) {
    return String(name || '').split(/[\s-]+/).reduce((n, w) => Math.max(n, w.length), 0);
}

function podiumFigureHtml(e, group, entries, k, packed) {
    const crown = e.rank === 1
        ? '<span class="hcs-figure__crown" data-hcs-badge="crown" aria-hidden="true"></span>'
        : '';
    const chips = `${moveChipHtml(e)}${podiumNoteHtml(e, group, entries)}`;
    const accent = e.accent ? `;--hcs-accent:${escapeStandingsHtml(e.accent)}` : '';
    return `
        <div class="hcs-figure${packed ? ' hcs-figure--packed' : ''}" data-hcs-mover data-hcs-id="${escapeStandingsHtml(e.id)}" data-hcs-slot="${e.slot}" style="--k:${k};--lw:${Math.max(4, longestWord(e.name))}${accent}">
            ${crown}
            <div class="hcs-figure__portrait hero-challenge-avatar-wrap">${portraitHtml(e, { large: true })}</div>
            <h3 class="hcs-figure__name font-title">${nameHtml(e)}</h3>
            <div class="hcs-figure__tally">
                ${heroLineHtml(e, { gold: false, title: !packed })}
                <div class="hcs-figure__stars">
                    ${challengeIcon('star', 'hcs-figure__star')}
                    ${countHtml(e)}
                    ${gainChipHtml(e)}
                </div>
                ${chips ? `<div class="hcs-figure__chips">${chips}</div>` : ''}
            </div>
            ${packed ? '' : honoursHtml(e, 'hcs-figure__pills')}
        </div>`;
}

function pedestalTagHtml(group) {
    const n = group.heroes.length;
    if (n > 1) {
        return `<span class="hcs-pedestal__tag hcs-pedestal__tag--tie" title="Same stars and the same tie-breakers"><span class="hcs-pedestal__tag-text">Tied for ${ordinal(group.rank)}<b> · ${heroCount(n)}</b></span></span>`;
    }
    return `<span class="hcs-pedestal__tag hcs-pedestal__tag--solo">${ordinal(group.rank)} place</span>`;
}

/** The ribbon over a shared crown. */
function crownBannerHtml(gold, metric) {
    const n = gold.heroes.length;
    if (n < 2) return '';
    const sub = metric === 'monthly'
        ? '<span class="hcs-podium__banner-sub">Co-Prodigies if the month ended today</span>'
        : '<span class="hcs-podium__banner-sub">Level on every star</span>';
    return `
        <div class="hcs-podium__banner" data-hcs-badge="shared-crown" role="note">
            ${challengeIcon('crown')}
            <span class="hcs-podium__banner-main">${n === 2 ? 'Two heroes share' : `${n} heroes share`} the crown</span>
            ${sub}
        </div>`;
}

function podiumHtml(spots, metric) {
    const groups = [];
    spots.forEach((e) => {
        const last = groups[groups.length - 1];
        if (last && last.rank === e.rank) last.heroes.push(e);
        else groups.push({ rank: e.rank, heroes: [e] });
    });
    const layout = choosePodiumLayout(groups);
    const packedEverywhere = layout === 'tiers';
    // Classic stage order: silver, gold, bronze (tiers restack gold on top in
    // CSS). The metal follows the place, so a shared place shares one pedestal.
    const byRank = (r) => groups.find((g) => g.rank === r);
    const order = [byRank(2), byRank(1), byRank(3)].filter(Boolean);
    const spotsHtml = order.map((group) => {
        const metal = PLACE_NAMES[group.rank];
        const n = group.heroes.length;
        const packed = packedEverywhere || n > 1;
        const figures = group.heroes.map((e, k) => podiumFigureHtml(e, group, spots, k, packed)).join('');
        return `
            <div class="hcs-spot hcs-spot--${metal}${n > 1 ? ' hcs-spot--shared' : ''}" data-hcs-key="spot-${metal}" style="--n:${n}">
                <div class="hcs-spot__heroes">${figures}</div>
                <div class="hcs-pedestal" aria-hidden="true">
                    <span class="hcs-pedestal__drape"></span>
                    <span class="hcs-pedestal__medal"></span>
                    ${pedestalTagHtml(group)}
                </div>
            </div>`;
    }).join('');
    const motes = Array.from({ length: 10 }, (_, i) => `<i style="--m:${i}"></i>`).join('');
    return `
        <div class="hcs-podium hcs-podium--${layout}" data-spots="${spots.length}" style="--total:${spots.length}">
            <div class="hcs-podium__backdrop" aria-hidden="true">
                <div class="hcs-podium__arena"></div>
                <div class="hcs-podium__rays"></div>
                <div class="hcs-podium__curtain hcs-podium__curtain--l"></div>
                <div class="hcs-podium__curtain hcs-podium__curtain--r"></div>
                <div class="hcs-podium__motes">${motes}</div>
                <div class="hcs-podium__valance"></div>
            </div>
            ${crownBannerHtml(groups[0], metric)}
            <div class="hcs-podium__stage">${spotsHtml}</div>
        </div>`;
}

// --- Hero rows ----------------------------------------------------------------

const SKILL_TONES = {
    teamwork: 'violet',
    creativity: 'pink',
    respect: 'green',
    focus: 'amber',
    scholar_s_bonus: 'amber',
    teacher_boon: 'pink',
    pathfinder_map: 'indigo'
};

function traitHtml(tone, icon, words, tip, kind = tone, silk = false) {
    return tokenHtml({ cls: `hcs-trait hcs-trait--${tone}`, icon, words, tip, kind, silk });
}

/**
 * The little trait chips a hero carries (rows and podium): reigning Prodigy, Rising Star,
 * stars this week, perfect-lesson streak, top skill this month, egg news.
 * skill: { key, name } (its picture follows the key) · egg: { kind: 'ready' | 'soon', remaining }
 */
export function renderHeroTraitsHtml({ prodigy = false, coProdigy = false, risingStar = false, weekStars = 0, streak = 0, skill = null, egg = null } = {}) {
    const out = [];
    if (prodigy) {
        out.push(coProdigy
            ? traitHtml('crown', 'crown', 'Co-Prodigy', 'Shares the title Prodigy of the Month, won last month', 'prodigy', true)
            : traitHtml('crown', 'crown', 'Prodigy', 'Prodigy of the Month, won last month', 'prodigy', true));
    }
    if (risingStar) out.push(traitHtml('rising', 'rising', 'Rising Star', typeof risingStar === 'string' ? `${risingStar}'s Rising Star: the biggest climb of the month` : 'Rising Star: the biggest climb of the month', 'rising-star', true));
    if (weekStars > 0) out.push(traitHtml('fire', 'flame', `<b>+${weekStars}</b> this week`, `${weekStars} star${weekStars === 1 ? '' : 's'} earned this week`));
    if (streak > 1) out.push(traitHtml('bolt', 'spark', `<b>${streak}</b> perfect`, `${streak} lessons in a row with 3 stars`));
    if (skill?.name) out.push(traitHtml(SKILL_TONES[skill.key] || 'sky', skill.key || 'star', escapeStandingsHtml(skill.name), `Most stars this month came from ${skill.name}`, 'skill'));
    if (egg?.kind === 'ready') out.push(traitHtml('egg hcs-trait--ready', 'egg', 'Ready to hatch!', 'The egg can hatch now', 'egg'));
    else if (egg?.kind === 'soon') out.push(traitHtml('egg', 'egg', `${starsHtml(egg.remaining)} to hatch`, `${egg.remaining} more star${egg.remaining === 1 ? '' : 's'} and the egg hatches`));
    return out.join('');
}

/** Guild role badges: this month's Guild Champion and the guild's Top Hero. */
export function renderHeroRoleBadgesHtml({ champion = false, topHero = false, color = '' } = {}) {
    const style = color ? `--badge:${escapeStandingsHtml(color)}` : '';
    let html = '';
    if (champion) html += tokenHtml({ cls: 'hcs-badge hcs-badge--champion', icon: 'champion', words: 'Champion', tip: 'Guild Champion this month', kind: 'champion', silk: true, style });
    if (topHero) html += tokenHtml({ cls: 'hcs-badge hcs-badge--top', icon: 'top', words: 'Top Hero', tip: 'Top Hero of the guild', kind: 'top-hero', silk: true });
    return html;
}

/**
 * The bar under a hero's name: how far along the road to 1st they are (their
 * stars as a share of the leader's), with a flag where the podium starts.
 */
function roadHtml(e, { leaderScore, podiumFloor }) {
    const pct = leaderScore > 0 ? Math.round((e.score / leaderScore) * 100) : 0;
    const flag = podiumFloor > 0 && podiumFloor < leaderScore
        ? `<span class="hcs-road__flag" style="--at:${(podiumFloor / leaderScore).toFixed(3)}" title="The podium starts at ${formatStandingsStars(podiumFloor)} ${starWord(podiumFloor)}"></span>`
        : '';
    const tip = e.score > 0
        ? `${pct}% of the way to 1st: ${formatStandingsStars(e.score)} of the leader's ${formatStandingsStars(leaderScore)} stars`
        : 'No stars yet';
    return `
        <div class="hcs-road" title="${escapeStandingsHtml(tip)}">
            <span class="hcs-road__track" aria-hidden="true">
                <span class="hcs-road__fill"></span>
                <span class="hcs-road__me"></span>
                ${flag}
            </span>
            ${challengeIcon('crown', 'hcs-road__goal')}
        </div>`;
}

function rowHtml(e, above, { firstBelowPodium = false, leaderScore = 0, podiumFloor = 0 } = {}) {
    let gapHtml = '';
    if (above) {
        const gap = above.score - e.score;
        const face = `<span class="hcs-tok__face">${miniFaceHtml(above)}</span>`;
        if (gap > 0) {
            const tip = `${formatStandingsStars(gap)} more ${starWord(gap)} to draw level with ${above.name}`;
            gapHtml = firstBelowPodium
                ? tokenHtml({ cls: 'hcs-row__gap hcs-row__gap--podium', gem: `${face}${challengeIcon('pennant', 'hcs-tok__flag')}`, words: `${starsHtml(gap)}<span>to the podium</span>`, tip })
                : tokenHtml({ cls: 'hcs-row__gap', gem: face, words: `${starsHtml(gap)}<span>to catch ${firstName(above)}</span>`, tip });
        } else if (above.rank === e.rank) {
            gapHtml = tokenHtml({ cls: 'hcs-row__gap hcs-row__gap--tie', icon: 'rings', words: `Tied for ${ordinal(e.rank)}`, tip: 'Same stars and the same tie-breakers' });
        } else {
            gapHtml = tokenHtml({ cls: 'hcs-row__gap hcs-row__gap--tie', icon: 'scales', words: 'Behind on tie-break', tip: `${above.name} has more 3-star or 2-star awards, more kinds of awards, or a better test average` });
        }
    }
    const accent = e.accent ? `--hcs-accent:${escapeStandingsHtml(e.accent)};` : '';
    return `
        <li class="hcs-row${firstBelowPodium ? ' hcs-row--next' : ''}" data-hcs-mover data-hcs-id="${escapeStandingsHtml(e.id)}" data-hcs-slot="${e.slot}" style="${accent}--hcs-power:${e.power.toFixed(3)};--hcs-i:${e.slot}">
            <div class="hcs-row__rank" aria-label="Rank ${e.rank}">
                <span class="hcs-shield"><span class="hcs-shield__num font-title" data-hcs-rank>${e.rank}</span></span>
            </div>
            <div class="hcs-row__portrait hero-challenge-avatar-wrap">${portraitHtml(e)}</div>
            <div class="hcs-row__body">
                <div class="hcs-row__head">
                    <h3 class="hcs-row__name font-title">${nameHtml(e)}</h3>
                    ${moveChipHtml(e)}
                </div>
                ${heroLineHtml(e)}
                ${honoursHtml(e, 'hcs-row__meta')}
                ${roadHtml(e, { leaderScore, podiumFloor })}
            </div>
            <div class="hcs-row__score">
                <div class="hcs-row__stars">
                    ${challengeIcon('star')}
                    ${countHtml(e)}
                    ${gainChipHtml(e)}
                </div>
                ${gapHtml}
            </div>
        </li>`;
}

/**
 * One figure on the class banner: a number over its label (heroes, stars,
 * classes, heroes shining). fact: { icon, value, label, tone, share, title }
 * (value may hold <small>); a plain HTML string still works.
 */
function sectionStatHtml(fact) {
    if (typeof fact === 'string') return `<span class="hcs-stat"><span class="hcs-stat__value">${fact}</span></span>`;
    const share = Number.isFinite(fact.share)
        ? `<span class="hcs-stat__bar" aria-hidden="true"><span style="--share:${Math.max(0, Math.min(1, fact.share)).toFixed(3)}"></span></span>`
        : '';
    const title = fact.title ? ` title="${escapeStandingsHtml(fact.title)}"` : '';
    return `<span class="hcs-stat hcs-stat--${escapeStandingsHtml(fact.tone || 'violet')}"${title}>
            <span class="hcs-stat__value">${challengeIcon(fact.icon || 'star')}${fact.value}</span>
            <span class="hcs-stat__label">${escapeStandingsHtml(fact.label || '')}</span>
            ${share}
        </span>`;
}

/**
 * The banner's right side: who wears the crown right now, by how much, or
 * that the race hasn't started. Never drawn on a sealed board.
 */
function sectionLeaderHtml(spots, entries, metric, monthName) {
    const golds = spots.filter((e) => e.rank === 1);
    if (!golds.length) {
        return `<div class="hcs-section__leader hcs-section__leader--open"><span class="hcs-section__leader-icon" aria-hidden="true"></span><span class="hcs-section__leader-copy"><span class="hcs-section__leader-kicker">The crown</span><span class="hcs-section__leader-name">Still up for grabs</span></span></div>`;
    }
    const names = golds.map((e) => escapeStandingsHtml(String(e.name).split(' ')[0]));
    const who = names.length === 1 ? names[0] : names.length === 2 ? `${names[0]} &amp; ${names[1]}` : `${names.length} heroes`;
    const next = entries.find((e) => e.rank > 1);
    const lead = next ? golds[0].score - next.score : 0;
    let sub;
    if (golds.length > 1) sub = `Share 1st on ${formatStandingsStars(golds[0].score)} ${starWord(golds[0].score)}`;
    else if (lead > 0) sub = `${formatStandingsStars(golds[0].score)} ${starWord(golds[0].score)} · ${formatStandingsStars(lead)} ahead`;
    else if (next) sub = `${formatStandingsStars(golds[0].score)} ${starWord(golds[0].score)} · wins the tie-break`;
    else sub = `${formatStandingsStars(golds[0].score)} ${starWord(golds[0].score)}`;
    const kicker = metric === 'monthly' ? `Leading ${escapeStandingsHtml(monthName)}` : 'Leading all-time';
    return `<div class="hcs-section__leader"><span class="hcs-section__leader-icon" aria-hidden="true"></span><span class="hcs-section__leader-copy"><span class="hcs-section__leader-kicker">${kicker}</span><span class="hcs-section__leader-name">${who}</span><span class="hcs-section__leader-sub">${sub}</span></span></div>`;
}

/** The bare stage: three steps wait under the crown. Whatever is missing, the board never leaves a blank page. */
export function emptyStageHtml(title, line = '') {
    const step = (n) => `<b class="hcs-open-race__step hcs-open-race__step--${n}"></b>`;
    return `
        <div class="hcs-open-race" role="status">
            <span class="hcs-open-race__stage" aria-hidden="true"><span class="hcs-open-race__crown"></span>${step(2)}${step(1)}${step(3)}</span>
            <p class="font-title">${escapeStandingsHtml(title)}</p>
            ${line ? `<p class="hcs-open-race__line">${escapeStandingsHtml(line)}</p>` : ''}
        </div>`;
}

function openRaceHtml(monthName, metric) {
    return emptyStageHtml(metric === 'monthly' ? `No stars yet in ${monthName}` : 'No stars yet', 'The first hero to shine takes the crown!');
}

/**
 * The curtain drawn over a class's standings on its last lesson of the month,
 * so the Ceremony at the next lesson keeps its surprise. The small eye lets
 * the teacher peek on their own.
 */
function sealHtml(monthName) {
    const month = escapeStandingsHtml(monthName);
    const motes = Array.from({ length: 9 }, (_, i) => `<i style="--m:${i}"></i>`).join('');
    return `
        <div class="hcs-seal" data-hcs-seal>
            <div class="hcs-seal__stage" aria-hidden="true">
                <span class="hcs-seal__glow"></span>
                <span class="hcs-seal__motes">${motes}</span>
            </div>
            <span class="hcs-seal__curtain hcs-seal__curtain--l" aria-hidden="true"></span>
            <span class="hcs-seal__curtain hcs-seal__curtain--r" aria-hidden="true"></span>
            <span class="hcs-seal__valance" aria-hidden="true"></span>
            <div class="hcs-seal__card" role="status">
                <span class="hcs-seal__wax" aria-hidden="true"></span>
                <span class="hcs-seal__kicker">Final lesson of ${month}</span>
                <h4 class="hcs-seal__title font-title">The standings are sealed</h4>
                <p class="hcs-seal__text">Who will wear the crown of ${month}? Every star is counted&hellip; all will be revealed at the <b>Ceremony</b> next lesson!</p>
                <span class="hcs-seal__hint" aria-hidden="true">
                    ${challengeIcon('star').repeat(3)}
                </span>
            </div>
            <button type="button" class="hcs-seal__peek" data-hcs-unseal title="Teacher peek: reveal the standings" aria-label="Reveal the sealed standings">
                ${challengeIcon('eye')}
            </button>
        </div>`;
}

function resealButtonHtml() {
    return `<button type="button" class="hcs-reseal" data-hcs-reseal title="Seal the standings again until the Ceremony" aria-label="Seal the standings again">
        ${challengeIcon('eyeShut')}<span>Seal again</span>
    </button>`;
}

/**
 * section: { id, title, logo, facts: [html], mine, live, entries, seal }
 * seal: null, or 'sealed' (curtain drawn) / 'open' (finale day, peeked at)
 * entry: { id, name, face (picture address), rank, score, gold, heroClass, accent, avatarHtml, avatarLargeHtml,
 *          familiarHtml, guildBadgeHtml, titleBadgeHtml, roleBadgesHtml, pillsHtml,
 *          className, classLogo, showClass, slot, fromSlot, fromScore, gain, climb }
 */
export function renderStandingsSectionHtml(section, { monthName = '', metric = 'monthly' } = {}) {
    const entries = section.entries;
    const leaderScore = entries.reduce((m, e) => Math.max(m, e.score), 0);
    entries.forEach((e) => {
        e.power = leaderScore > 0 ? e.score / leaderScore : 0;
    });
    // Every hero holding 1st, 2nd or 3rd stands on the podium, however many
    // share a place; a hero with no stars never does.
    const spots = pickPodiumEntries(entries);
    const podiumCount = spots.length;
    const podium = podiumCount > 0 ? podiumHtml(spots, metric) : openRaceHtml(monthName, metric);
    const rows = entries.slice(podiumCount)
        .map((e, i) => rowHtml(e, entries[podiumCount + i - 1] || null, {
            firstBelowPodium: i === 0 && podiumCount > 0,
            leaderScore,
            podiumFloor: podiumCount > 0 ? spots[podiumCount - 1].score : 0
        }))
        .join('');
    const mine = section.live
        ? '<span class="hcs-section__mine hcs-section__mine--live"><span class="hcs-section__live-dot" aria-hidden="true"></span>In session now</span>'
        : (section.mine ? `<span class="hcs-section__mine">${challengeIcon('home')}Your class</span>` : '');
    const facts = (section.facts || []).map(sectionStatHtml).join('');
    const logo = section.logo
        ? `<span class="hcs-section__crest" aria-hidden="true"><span class="hcs-section__wreath"></span><span class="hcs-section__logo">${classLogoHtml(section.logo)}</span></span>`
        : `<span class="hcs-section__crest hcs-section__crest--league" aria-hidden="true"><span class="hcs-section__wreath"></span>${challengeIcon('league')}</span>`;
    const sealed = section.seal === 'sealed';
    const shiningCount = entries.filter((e) => e.score > 0).length;
    const shining = metric === 'monthly' && entries.length
        ? sectionStatHtml({
            icon: 'lit',
            tone: 'sun',
            value: `${shiningCount}<small>/${entries.length}</small>`,
            label: 'shining',
            share: shiningCount / entries.length,
            title: `${shiningCount} of ${entries.length} heroes have stars in ${monthName}`
        })
        : '';
    const leader = section.seal ? '' : sectionLeaderHtml(spots, entries, metric, monthName);
    const sealNote = section.seal
        ? `<div class="hcs-section__leader hcs-section__leader--sealed"><span class="hcs-section__leader-icon hcs-section__leader-icon--seal" aria-hidden="true"></span><span class="hcs-section__leader-copy"><span class="hcs-section__leader-kicker">The crown</span><span class="hcs-section__leader-name">Sealed until the Ceremony</span></span></div>`
        : '';
    const sealClass = sealed ? ' hcs-section--sealed' : (section.seal === 'open' ? ' hcs-section--peeked' : '');
    const board = `${podium}${rows ? `<ol class="hcs-ranks">${rows}</ol>` : ''}`;
    return `
        <section class="hcs-section${section.mine ? ' hcs-section--mine' : ''}${section.live ? ' hcs-section--live' : ''}${sealClass}" data-hcs-section="${escapeStandingsHtml(section.id)}">
            <header class="hcs-section__head">
                <span class="hcs-section__tails" aria-hidden="true"></span>
                ${logo}
                <div class="hcs-section__copy">
                    ${mine ? `<div class="hcs-section__kicker">${mine}</div>` : ''}
                    <h3 class="hcs-section__name font-title">${escapeStandingsHtml(section.title)}</h3>
                    <div class="hcs-section__facts">${facts}${shining}</div>
                </div>
                ${leader || sealNote}
                ${section.seal === 'open' ? resealButtonHtml() : ''}
            </header>
            ${sealed ? `${sealHtml(monthName)}<div class="hcs-section__board" data-hcs-sealed-board hidden>${board}</div>` : board}
        </section>`;
}

/** When the teacher last looked, in words: "at 10:20", "yesterday", "on Friday", "on 3 December". */
export function lastLookWords(at, now = Date.now()) {
    const then = new Date(at);
    if (!at || Number.isNaN(then.getTime()) || at > now) return '';
    const day = (d) => Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 86400000;
    const days = day(new Date(now)) - day(then);
    if (days === 0) return `at ${then.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' })}`;
    if (days === 1) return 'yesterday';
    if (days < 7) return `on ${then.toLocaleDateString('en-GB', { weekday: 'long' })}`;
    return `on ${then.toLocaleDateString('en-GB', { day: 'numeric', month: 'long' })}`;
}

const NEWS_FACES = 4;

/**
 * The news scroll: what moved since the teacher last looked, told with the heroes' own faces. A face (or a whole
 * piece of news about one hero) is a button that goes to that hero on the board. Empty when nothing moved.
 * since: when that last look was (ms).
 */
export function renderStandingsHeraldHtml(sections, { byClass = true, since = 0 } = {}) {
    const gainers = [];
    const leaders = [];
    let climber = null;
    sections.forEach((section) => {
        if (section.seal === 'sealed') return;
        section.entries.forEach((entry) => {
            if (entry.gain > 0) gainers.push({ entry, section });
            if (entry.climb > 0 && entry.score > 0) {
                if (entry.rank === 1) leaders.push({ entry, section });
                else if (!climber || entry.climb > climber.entry.climb) climber = { entry, section };
            }
        });
    });
    if (!gainers.length && !leaders.length && !climber) return '';

    const several = byClass && sections.length > 1;
    const where = (section) => (several ? ` in ${escapeStandingsHtml(section.title)}` : '');
    const goTo = ({ entry, section }) => `data-hcs-go="${escapeStandingsHtml(entry.id)}" data-hcs-in="${escapeStandingsHtml(section.id)}"`;
    const face = (item) => `<button type="button" class="hcs-news__face" ${goTo(item)} data-tip="${escapeStandingsHtml(`${item.entry.name}: +${formatStandingsStars(item.entry.gain)}`)}" aria-label="Show ${escapeStandingsHtml(item.entry.name)} on the board">${miniFaceHtml(item.entry)}</button>`;
    const words = (main, sub) => `<span class="hcs-news__words"><b>${main}</b><span>${sub}</span></span>`;
    const news = [];

    if (gainers.length) {
        gainers.sort((a, b) => b.entry.gain - a.entry.gain);
        const total = gainers.reduce((n, { entry }) => n + entry.gain, 0);
        const more = gainers.length - NEWS_FACES;
        news.push(`<div class="hcs-news hcs-news--stars" data-hcs-key="news-stars">
            <span class="hcs-news__faces">${gainers.slice(0, NEWS_FACES).map(face).join('')}${more > 0 ? `<span class="hcs-news__more">+${more}</span>` : ''}</span>
            ${words(`+${formatStandingsStars(total)}${challengeIcon('star')}`, gainers.length === 1 ? `for ${firstName(gainers[0].entry)}` : `for ${gainers.length} heroes`)}
        </div>`);
    }
    if (leaders.length) {
        const shared = leaders.filter(({ section }) => section === leaders[0].section);
        const rest = leaders.length - 1;
        const main = rest === 0 ? escapeStandingsHtml(leaders[0].entry.name) : `${firstName(leaders[0].entry)} and ${rest} more`;
        const sub = rest === 0 ? `took the crown${where(leaders[0].section)}`
            : shared.length === leaders.length ? 'now share the crown' : 'took a crown';
        news.push(`<button type="button" class="hcs-news hcs-news--crown" data-hcs-key="news-crown" ${goTo(leaders[0])}>
            <span class="hcs-news__hero"><span class="hcs-news__crown" aria-hidden="true"></span>${miniFaceHtml(leaders[0].entry)}</span>
            ${words(main, sub)}
        </button>`);
    }
    if (climber) {
        const { entry, section } = climber;
        news.push(`<button type="button" class="hcs-news hcs-news--climb" data-hcs-key="news-climb" ${goTo(climber)}>
            <span class="hcs-news__hero">${miniFaceHtml(entry)}${challengeIcon('climb', 'hcs-news__up')}</span>
            ${words(escapeStandingsHtml(entry.name), `climbed ${entry.climb} place${entry.climb === 1 ? '' : 's'}${where(section)}`)}
        </button>`);
    }
    const when = lastLookWords(since);
    return `
        <div class="hcs-herald" role="status">
            <div class="hcs-herald__paper">
                <span class="hcs-herald__horn" aria-hidden="true">${challengeIcon('horn')}<i></i><i></i><i></i></span>
                <p class="hcs-herald__lead"><b>Since your last look</b>${when ? `<span>${when}</span>` : ''}</p>
                <div class="hcs-herald__news">${news.join('')}</div>
            </div>
            <span class="hcs-herald__rod hcs-herald__rod--l" aria-hidden="true"></span>
            <span class="hcs-herald__rod hcs-herald__rod--r" aria-hidden="true"></span>
        </div>`;
}

// --- Motion -----------------------------------------------------------------

export function reducedMotion() {
    try {
        return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    } catch {
        return false;
    }
}

export function countUp(el, from, to, duration) {
    if (from === to) {
        el.textContent = formatStandingsStars(to);
        return;
    }
    // Tick in half stars when either end has one, and always land on the exact count.
    const unit = Number.isInteger(from) && Number.isInteger(to) ? 1 : 0.5;
    const start = performance.now();
    const step = (now) => {
        if (!el.isConnected) return;
        const t = Math.min(1, (now - start) / duration);
        const eased = 1 - Math.pow(1 - t, 3);
        const value = t < 1 ? Math.round((from + (to - from) * eased) / unit) * unit : to;
        el.textContent = formatStandingsStars(value);
        if (t < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
}

// --- Quiet updates ------------------------------------------------------------
//
// Live data lands often (a star, last month's Prodigies, the first scores of
// the day). Instead of redrawing a section, the fresh markup is laid over the
// nodes already there: same-shaped elements keep their identity and only
// their changed attributes and text are written.

function morphNode(from, to) {
    if (from.nodeType !== to.nodeType || from.nodeName !== to.nodeName) {
        from.replaceWith(to);
        return to;
    }
    if (from.nodeType === 3 || from.nodeType === 8) {
        if (from.nodeValue !== to.nodeValue) from.nodeValue = to.nodeValue;
        return from;
    }
    if (from.nodeType !== 1) return from;
    for (const { name, value } of [...to.attributes]) {
        let next = value;
        // Classes the motion adds while it plays (a hero on the move, a landing
        // glow) stay on until the motion itself takes them off.
        if (name === 'class') {
            const keep = [...from.classList].filter((c) => KEEP_CLASSES.test(c) && !to.classList.contains(c));
            if (keep.length) next = `${value} ${keep.join(' ')}`;
        }
        if (from.getAttribute(name) !== next) from.setAttribute(name, next);
    }
    for (const { name } of [...from.attributes]) {
        if (!to.hasAttribute(name)) from.removeAttribute(name);
    }
    morphChildren(from, to);
    return from;
}

const KEEP_CLASSES = /^(?:hcs-landed|hcs-found|hcs-ticking|hcs-section--(?:enter|reveal|picked)|hcs-fx-[\w-]+)$/;

/**
 * Who a child is: a hero (by id), a badge (by kind), a keyed piece (a
 * pedestal), a section, or else its tag and first class (counted, so twins
 * keep their order). Keyed children are matched by who they are, not where
 * they stand, so a hero's node follows the hero when the order changes.
 */
function childKey(node, seen) {
    if (node.nodeType !== 1) return '';
    const d = node.dataset;
    if (d.hcsId) return `id:${d.hcsId}`;
    if (d.hcsBadge) return `b:${d.hcsBadge}`;
    if (d.hcsKey) return `k:${d.hcsKey}`;
    if (d.hcsSection) return `s:${d.hcsSection}`;
    const base = `${node.nodeName}.${node.classList[0] || ''}`;
    const n = seen.get(base) || 0;
    seen.set(base, n + 1);
    return `c:${base}#${n}`;
}

function morphChildren(from, to) {
    // The motion layer (ghosts and sparkles) is not part of the markup.
    const now = [...from.childNodes].filter((n) => !(n.nodeType === 1 && n.hasAttribute('data-hcs-fx-layer')));
    const next = [...to.childNodes];
    const oldSeen = new Map();
    const newSeen = new Map();
    const byKey = new Map();
    const loose = [];
    now.forEach((n) => {
        const key = childKey(n, oldSeen);
        if (!key) loose.push(n);
        else if (!byKey.has(key)) byKey.set(key, n);
    });
    let li = 0;
    const result = next.map((n) => {
        const key = childKey(n, newSeen);
        if (key) {
            const match = byKey.get(key);
            if (!match) return n;
            byKey.delete(key);
            return morphNode(match, n);
        }
        const match = loose[li++];
        return match ? morphNode(match, n) : n;
    });
    const keep = new Set(result);
    now.forEach((n) => { if (!keep.has(n) && n.parentNode === from) n.remove(); });
    let ref = from.firstChild;
    result.forEach((n) => {
        while (ref && ref.nodeType === 1 && ref.hasAttribute('data-hcs-fx-layer')) ref = ref.nextSibling;
        if (n === ref) {
            ref = ref.nextSibling;
            return;
        }
        from.insertBefore(n, ref || null);
    });
}

/** A portrait is there from the first frame, also in a class scrolled to later. */
export function withReadyPortraits(html) {
    return html.replace(/ loading="lazy"/g, '').replace(/ decoding="async"/g, ' decoding="sync"');
}

/** Lays fresh board markup over the list, keyed by section. */
export function morphStandingsList(list, html) {
    const tpl = document.createElement('template');
    tpl.innerHTML = html;
    morphChildren(list, tpl.content);
}

// --- Switching boards (another league, class/league view, month/all-time) -----
//
// The old board stays whole until the new one and its portraits are ready;
// then the new one takes its place and the old one melts off it
// (heroStandingsMotion.js). The list eases to the new height, so the page
// never jumps and is never empty.

const PRELOAD_MAX_MS = 420;

/** Loads and decodes a board's portraits first, so no face pops in late (capped). */
export function preloadPortraits(html, maxMs = PRELOAD_MAX_MS) {
    const urls = new Set();
    const re = /<img\b[^>]*?\ssrc="([^"]+)"/g;
    let m;
    while ((m = re.exec(html)) && urls.size < 40) urls.add(m[1].replace(/&amp;/g, '&'));
    if (!urls.size || typeof Image === 'undefined') return Promise.resolve();
    const loads = [...urls].map((src) => new Promise((resolve) => {
        const img = new Image();
        img.decoding = 'async';
        img.onload = () => (img.decode ? img.decode().catch(() => {}).then(resolve) : resolve());
        img.onerror = resolve;
        img.src = src;
    }));
    return Promise.race([
        Promise.all(loads),
        new Promise((resolve) => setTimeout(resolve, maxMs))
    ]);
}

/** A shorter board took over: the list eases down from the height it had. */
export function easeListHeight(list, held) {
    const now = list.offsetHeight;
    if (now >= held || reducedMotion()) return;
    clearTimeout(list.__hcsHeightTimer);
    list.style.minHeight = `${held}px`;
    void list.offsetHeight;
    list.style.transition = 'min-height 0.5s cubic-bezier(0.22, 1, 0.36, 1)';
    requestAnimationFrame(() => {
        list.style.minHeight = `${now}px`;
        list.__hcsHeightTimer = setTimeout(() => {
            list.style.minHeight = '';
            list.style.removeProperty('transition');
        }, 560);
    });
}

// --- The month-finale seal --------------------------------------------------

const UNSEAL_REVEAL_MS = 650;
const UNSEAL_DONE_MS = 1500;
const RESEAL_DONE_MS = 1100;

/** Live updates wait until the seal has finished moving (heroStandingsMotion.js reads this). */
function holdUpdates(sectionEl, ms) {
    const list = sectionEl.closest('.hcs-list');
    if (list) list.__hcsShowUntil = Math.max(list.__hcsShowUntil || 0, performance.now() + ms);
}

/**
 * The teacher's peek: the wax seal breaks, the curtains part, and the
 * standings rise in behind them.
 */
export function playUnseal(sectionEl, { onDone } = {}) {
    const seal = sectionEl?.querySelector('[data-hcs-seal]');
    const board = sectionEl?.querySelector('[data-hcs-sealed-board]');
    if (!seal || !board || sectionEl.classList.contains('hcs-section--unsealing')) return;

    const finish = () => {
        seal.remove();
        board.hidden = false;
        sectionEl.classList.remove('hcs-section--sealed', 'hcs-section--unsealing');
        sectionEl.classList.add('hcs-section--peeked');
        const head = sectionEl.querySelector('.hcs-section__head');
        if (head && !head.querySelector('[data-hcs-reseal]')) {
            head.insertAdjacentHTML('beforeend', resealButtonHtml());
            head.querySelector('[data-hcs-reseal]')?.classList.add('hcs-reseal--arrive');
        }
        onDone?.();
    };

    if (reducedMotion()) {
        finish();
        return;
    }
    sectionEl.classList.add('hcs-section--unsealing');
    holdUpdates(sectionEl, UNSEAL_REVEAL_MS + 2050);
    seal.querySelector('[data-hcs-unseal]')?.setAttribute('disabled', '');
    setTimeout(() => {
        if (!sectionEl.isConnected) return;
        // The seal lifts off the page and floats over the stage while its
        // curtains finish parting, so the standings rise in right behind them.
        seal.style.top = `${seal.offsetTop}px`;
        seal.style.height = `${seal.offsetHeight}px`;
        seal.classList.add('hcs-seal--floating');
        board.hidden = false;
        sectionEl.classList.add('hcs-section--reveal', 'hcs-section--enter');
    }, UNSEAL_REVEAL_MS);
    setTimeout(() => {
        if (sectionEl.isConnected) finish();
    }, UNSEAL_DONE_MS);
    setTimeout(() => sectionEl.classList.remove('hcs-section--reveal', 'hcs-section--enter'), UNSEAL_REVEAL_MS + 2000);
}

/** The standings slip away, then the curtains draw shut and a fresh seal stamps down. */
export function playReseal(sectionEl, monthName, { onDone } = {}) {
    if (!sectionEl || sectionEl.querySelector('[data-hcs-seal]')) return;
    const head = sectionEl.querySelector('.hcs-section__head');
    head?.querySelector('[data-hcs-reseal]')?.remove();
    // After a peek the board is already wrapped; a board drawn open (peeked
    // before this render) gets its wrapper now.
    let board = sectionEl.querySelector(':scope > [data-hcs-sealed-board]');
    if (!board) {
        board = document.createElement('div');
        board.className = 'hcs-section__board';
        board.setAttribute('data-hcs-sealed-board', '');
        [...sectionEl.children].filter((el) => el !== head).forEach((el) => board.appendChild(el));
        sectionEl.appendChild(board);
    }
    board.insertAdjacentHTML('beforebegin', sealHtml(monthName));
    const seal = sectionEl.querySelector('[data-hcs-seal]');

    const close = () => {
        board.hidden = true;
        sectionEl.classList.remove('hcs-section--peeked', 'hcs-section--resealing');
        sectionEl.classList.add('hcs-section--sealed');
        if (seal) seal.hidden = false;
    };
    if (reducedMotion() || !seal) {
        close();
        onDone?.();
        return;
    }
    seal.hidden = true;
    seal.classList.add('hcs-seal--closing');
    sectionEl.classList.add('hcs-section--resealing');
    holdUpdates(sectionEl, 320 + RESEAL_DONE_MS + 50);
    setTimeout(() => {
        if (!sectionEl.isConnected) return;
        close();
        setTimeout(() => {
            seal.classList.remove('hcs-seal--closing');
            onDone?.();
        }, RESEAL_DONE_MS);
    }, 320);
}
