// /ui/tabs/heroStandings.js
// Hero's Challenge standings: the podium, the hero rows below it, and the
// rank-change show that plays when the board has moved since this device last
// looked (stars counting up, heroes gliding to their new places).
//
// Everything here is pure markup + DOM motion: no app state, so the guidebook
// capture stage renders the same markup the app does.

const SNAPSHOT_KEY = 'gcq.heroStandings.v1';
const SNAPSHOT_LIMIT = 16;
const PODIUM_SIZE = 3;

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
        section.previousLeaderId = prev?.order?.[0] || null;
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

// --- Markup -----------------------------------------------------------------

function moveChipHtml(e) {
    if (e.climb > 0) {
        return `<span class="hcs-move hcs-move--up" data-hcs-badge="move-up" title="Up ${e.climb} place${e.climb === 1 ? '' : 's'} since your last look"><i class="fas fa-caret-up" aria-hidden="true"></i>${e.climb}</span>`;
    }
    if (e.climb < 0) {
        return `<span class="hcs-move hcs-move--down" data-hcs-badge="move-down" title="Down ${-e.climb} place${e.climb === -1 ? '' : 's'} since your last look"><i class="fas fa-caret-down" aria-hidden="true"></i>${-e.climb}</span>`;
    }
    return '';
}

function gainChipHtml(e) {
    if (!(e.gain > 0)) return '';
    return `<span class="hcs-gain" data-hcs-badge="gain" title="${formatStandingsStars(e.gain)} new ${starWord(e.gain)} since your last look">+${formatStandingsStars(e.gain)}</span>`;
}

function countHtml(e) {
    return `<span class="hcs-count" data-hcs-count data-from="${e.fromScore ?? e.score}" data-to="${e.score}">${formatStandingsStars(e.score)}</span>`;
}

/**
 * The hero class emblem left of a name: a round badge in the class's aura
 * colour, with a card on hover or focus naming the rank, level and perk.
 * heroClass: { cls, icon, aura, title, level, maxLevel, perk, next }
 */
export function heroEmblemHtml(hc) {
    if (!hc?.icon) return '';
    const level = Number(hc.level) || 0;
    const levelLine = level > 0
        ? `${escapeStandingsHtml(hc.cls)} · Level ${level}${hc.maxLevel >= level ? ` of ${hc.maxLevel}` : ''}`
        : `${escapeStandingsHtml(hc.cls)} · Not ranked up yet`;
    const next = hc.legend
        ? `<span class="hcs-emblem__next hcs-emblem__legend"><i class="fas fa-crown" aria-hidden="true"></i> <b>${escapeStandingsHtml(hc.legend)}</b></span>`
        : hc.next ? `<span class="hcs-emblem__next">Next rank: <b>${escapeStandingsHtml(hc.next)}</b></span>` : '';
    const perk = hc.perk ? `<span class="hcs-emblem__perk"><i class="fas fa-coins" aria-hidden="true"></i>${escapeStandingsHtml(hc.perk)}</span>` : '';
    const label = `${hc.title || hc.cls}, ${hc.cls}${level > 0 ? ` level ${level}` : ''}`;
    return `<span class="hcs-emblem${hc.legend ? ' is-legend' : ''}" style="--aura:${escapeStandingsHtml(hc.aura || '#7c3aed')}" tabindex="0" role="img" aria-label="${escapeStandingsHtml(label)}">
            <span class="hcs-emblem__icon" aria-hidden="true">${hc.icon}</span>
            ${level > 0 ? `<span class="hcs-emblem__lvl" aria-hidden="true">${level}</span>` : ''}
            <span class="hcs-emblem__tip" aria-hidden="true">
                <span class="hcs-emblem__head"><span class="hcs-emblem__tip-icon">${hc.icon}</span><b>${escapeStandingsHtml(hc.title || hc.cls)}</b></span>
                <span class="hcs-emblem__lvlline">${levelLine}</span>
                ${perk}${next}
            </span>
        </span>`;
}

function nameHtml(e) {
    return `<span class="hcs-name__text">${escapeStandingsHtml(e.name)}</span>`;
}

/**
 * The hero's portrait with everything that belongs to the hero pinned to its
 * rim: the hero class emblem (top left, with its level), the guild crest
 * (bottom left) and the familiar (bottom right). Rows and the podium share it,
 * so a hero looks the same wherever they stand.
 */
function portraitHtml(e, { large = false } = {}) {
    const emblem = e.heroClass
        ? heroEmblemHtml(e.heroClass)
        : (e.heroIcon ? `<span class="hcs-emblem hcs-emblem--plain" aria-hidden="true"><span class="hcs-emblem__icon">${e.heroIcon}</span></span>` : '');
    // One guild tooltip: the crest's. The badge inside keeps its picture but
    // drops its own title, so hovering never shows two different cards.
    const crest = e.guildBadgeHtml
        ? `<span class="hcs-crest" title="${escapeStandingsHtml(e.guildName ? `Guild: ${e.guildName}` : 'Guild')}">${String(e.guildBadgeHtml).replace(/\stitle="[^"]*"/g, '')}</span>`
        : '';
    // The familiar's nest is its own button: a tap opens the Den, a hover shows
    // the familiar's card (features/familiars.js).
    const familiar = e.familiarHtml ? `<span class="hcs-pet">${e.familiarHtml}</span>` : '';
    const ring = large
        ? '<span class="hcs-figure__ring" aria-hidden="true"></span>'
        : '<span class="hcs-halo" aria-hidden="true"></span>';
    return `${ring}${large ? e.avatarLargeHtml : e.avatarHtml}${emblem}${crest}${familiar}`;
}

/**
 * The line under a name: the hero's rank title (gold for a Legend), the class
 * on the league board, and their Gold. The emblem's card tells the rest.
 */
function heroLineHtml(e, { gold = true, title = true } = {}) {
    const bits = [];
    const hc = title ? e.heroClass : null;
    if (hc?.legend) {
        bits.push(`<span class="hcs-line__title hcs-line__title--legend" data-hcs-badge="legend" title="${escapeStandingsHtml(hc.legend)}"><i class="fas fa-crown" aria-hidden="true"></i>${escapeStandingsHtml(hc.title || hc.cls)}</span>`);
    } else if (hc && (hc.title || hc.cls)) {
        const tip = hc.title && hc.title !== hc.cls ? `${hc.title}, a ${hc.cls}` : hc.cls;
        bits.push(`<span class="hcs-line__title" style="--aura:${escapeStandingsHtml(hc.aura || '#7c3aed')}" title="${escapeStandingsHtml(tip)}">${escapeStandingsHtml(hc.title || hc.cls)}</span>`);
    }
    if (e.showClass) {
        bits.push(`<span class="hcs-line__class" title="Class: ${escapeStandingsHtml(e.className)}"><span class="hcs-line__class-logo" aria-hidden="true">${e.classLogo || ''}</span><span class="hcs-line__class-name">${escapeStandingsHtml(e.className)}</span></span>`);
    }
    if (gold && e.gold !== undefined && e.gold !== null && e.gold !== '') {
        bits.push(`<span class="hcs-line__gold" title="${escapeStandingsHtml(e.gold)} Gold"><i class="fas fa-coins" aria-hidden="true"></i>${escapeStandingsHtml(e.gold)}</span>`);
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
        ? `<span class="hcs-figure__lead">Leads by ${formatStandingsStars(leadBy)}</span>`
        : '<span class="hcs-figure__lead" title="Level on stars: more 3-star and 2-star awards, more kinds of awards, then the better test average decide">Wins the tie-break</span>';
}

/** Letters in the name's longest word: the podium shrinks a name to fit it whole. */
function longestWord(name) {
    return String(name || '').split(/[\s-]+/).reduce((n, w) => Math.max(n, w.length), 0);
}

function podiumFigureHtml(e, group, entries, k, packed) {
    const crown = e.rank === 1
        ? '<span class="hcs-figure__crown" data-hcs-badge="crown" aria-hidden="true"><i class="fas fa-crown"></i></span>'
        : '';
    const chips = `${moveChipHtml(e)}${podiumNoteHtml(e, group, entries)}`;
    const accent = e.accent ? `;--hcs-accent:${escapeStandingsHtml(e.accent)}` : '';
    return `
        <div class="hcs-figure${packed ? ' hcs-figure--packed' : ''}" data-hcs-mover data-hcs-id="${escapeStandingsHtml(e.id)}" data-hcs-slot="${e.slot}" data-hcs-from="${e.fromSlot}" style="--k:${k};--lw:${Math.max(4, longestWord(e.name))}${accent}">
            ${crown}
            <div class="hcs-figure__portrait hero-challenge-avatar-wrap">${portraitHtml(e, { large: true })}</div>
            <h3 class="hcs-figure__name font-title">${nameHtml(e)}</h3>
            ${heroLineHtml(e, { gold: false, title: !packed })}
            <div class="hcs-figure__stars">
                <i class="fas fa-star hcs-figure__star" aria-hidden="true"></i>
                ${countHtml(e)}
                ${gainChipHtml(e)}
            </div>
            ${chips ? `<div class="hcs-figure__chips">${chips}</div>` : ''}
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
            <i class="fas fa-crown" aria-hidden="true"></i>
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
                    <span class="hcs-pedestal__cap"><span class="hcs-pedestal__gem"></span></span>
                    <span class="hcs-pedestal__seal">
                        <span class="hcs-pedestal__wreath"></span>
                        <span class="hcs-pedestal__num font-title">${group.rank}</span>
                        ${pedestalTagHtml(group)}
                    </span>
                    <span class="hcs-pedestal__base"></span>
                </div>
            </div>`;
    }).join('');
    const motes = Array.from({ length: 10 }, (_, i) => `<i style="--m:${i}"></i>`).join('');
    return `
        <div class="hcs-podium hcs-podium--${layout}" data-spots="${spots.length}" style="--total:${spots.length}">
            <div class="hcs-podium__backdrop" aria-hidden="true">
                <div class="hcs-podium__aurora"></div>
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

function traitHtml(tone, icon, text, title, kind = tone) {
    return `<span class="hcs-trait hcs-trait--${tone}" data-hcs-badge="${kind}" title="${escapeStandingsHtml(title)}"><i class="fas ${icon}" aria-hidden="true"></i><span>${escapeStandingsHtml(text)}</span></span>`;
}

/**
 * The little trait chips a hero carries (rows and podium): reigning Prodigy, Rising Star,
 * stars this week, perfect-lesson streak, top skill this month, egg news.
 * skill: { key, icon, name } · egg: { kind: 'ready' | 'soon', remaining }
 */
export function renderHeroTraitsHtml({ prodigy = false, coProdigy = false, risingStar = false, weekStars = 0, streak = 0, skill = null, egg = null } = {}) {
    const out = [];
    if (prodigy) {
        out.push(coProdigy
            ? traitHtml('crown', 'fa-crown', 'Co-Prodigy', 'Reigning Co-Prodigy: shared Prodigy of the Month', 'prodigy')
            : traitHtml('crown', 'fa-crown', 'Prodigy', 'Reigning Prodigy of the Month', 'prodigy'));
    }
    if (risingStar) out.push(traitHtml('rising', 'fa-meteor', 'Rising Star', typeof risingStar === 'string' ? `${risingStar}'s Rising Star: the biggest climb of the month` : 'Rising Star: the biggest climb of the month', 'rising-star'));
    if (weekStars > 0) out.push(traitHtml('fire', 'fa-fire', `+${weekStars} this week`, `${weekStars} star${weekStars === 1 ? '' : 's'} this week`));
    if (streak > 1) out.push(traitHtml('bolt', 'fa-bolt', `${streak} perfect`, `${streak} perfect 3-star lessons in a row`));
    if (skill?.name) out.push(traitHtml(SKILL_TONES[skill.key] || 'sky', skill.icon || 'fa-star', skill.name, 'Top skill this month', 'skill'));
    if (egg?.kind === 'ready') out.push(traitHtml('egg', 'fa-egg', 'Ready to hatch', 'This egg is ready to hatch now'));
    else if (egg?.kind === 'soon') out.push(traitHtml('egg', 'fa-egg', `${egg.remaining} to hatch`, `${egg.remaining} more star${egg.remaining === 1 ? '' : 's'} until the egg hatches`));
    return out.join('');
}

/** Guild role badges: this month's Guild Champion and the guild's Top Hero. */
export function renderHeroRoleBadgesHtml({ champion = false, topHero = false, color = '' } = {}) {
    const style = color ? ` style="--badge:${escapeStandingsHtml(color)}"` : '';
    let html = '';
    if (champion) html += `<span class="hcs-badge hcs-badge--champion" data-hcs-badge="champion"${style} title="Guild Champion this month"><i class="fas fa-shield-alt" aria-hidden="true"></i>Champion</span>`;
    if (topHero) html += '<span class="hcs-badge hcs-badge--top" data-hcs-badge="top-hero" title="Top Hero for this guild"><i class="fas fa-medal" aria-hidden="true"></i>Top Hero</span>';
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
                ${flag}
            </span>
            <i class="fas fa-crown hcs-road__goal" aria-hidden="true"></i>
        </div>`;
}

function rowHtml(e, above, { firstBelowPodium = false, leaderScore = 0, podiumFloor = 0 } = {}) {
    let gapHtml = '';
    if (above) {
        const gap = above.score - e.score;
        if (gap > 0 && firstBelowPodium) {
            gapHtml = `<span class="hcs-row__gap hcs-row__gap--podium" title="Stars to draw level with ${escapeStandingsHtml(above.name)} on the podium"><i class="fas fa-flag" aria-hidden="true"></i>${formatStandingsStars(gap)} from the podium</span>`;
        } else if (gap > 0) {
            gapHtml = `<span class="hcs-row__gap" title="Stars to draw level with ${escapeStandingsHtml(above.name)}"><i class="fas fa-arrow-up" aria-hidden="true"></i>${formatStandingsStars(gap)} to catch ${escapeStandingsHtml(above.name)}</span>`;
        } else if (above.rank === e.rank) {
            gapHtml = `<span class="hcs-row__gap hcs-row__gap--tie" title="Same stars and the same tie-breakers"><i class="fas fa-equals" aria-hidden="true"></i>Tied for ${ordinal(e.rank)}</span>`;
        } else {
            gapHtml = `<span class="hcs-row__gap hcs-row__gap--tie" title="${escapeStandingsHtml(above.name)} has more 3-star or 2-star awards, more kinds of awards, or a better test average"><i class="fas fa-balance-scale" aria-hidden="true"></i>Behind on tie-break</span>`;
        }
    }
    const accent = e.accent ? `--hcs-accent:${escapeStandingsHtml(e.accent)};` : '';
    return `
        <li class="hcs-row${firstBelowPodium ? ' hcs-row--next' : ''}" data-hcs-mover data-hcs-id="${escapeStandingsHtml(e.id)}" data-hcs-slot="${e.slot}" data-hcs-from="${e.fromSlot}" style="${accent}--hcs-power:${e.power.toFixed(3)};--hcs-power-from:${(e.powerFrom ?? e.power).toFixed(3)};--hcs-i:${e.slot}">
            <div class="hcs-row__rank" aria-label="Rank ${e.rank}">
                <span class="hcs-shield"><span class="hcs-shield__num font-title" data-hcs-rank data-from="${e.fromRank ?? e.rank}" data-to="${e.rank}">${e.rank}</span></span>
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
                    <i class="fas fa-star" aria-hidden="true"></i>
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
            <span class="hcs-stat__value"><i class="fas ${escapeStandingsHtml(fact.icon || 'fa-star')}" aria-hidden="true"></i>${fact.value}</span>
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
        return `<div class="hcs-section__leader hcs-section__leader--open"><span class="hcs-section__leader-icon" aria-hidden="true"><i class="fas fa-crown"></i></span><span class="hcs-section__leader-copy"><span class="hcs-section__leader-kicker">The crown</span><span class="hcs-section__leader-name">Still up for grabs</span></span></div>`;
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
    return `<div class="hcs-section__leader"><span class="hcs-section__leader-icon" aria-hidden="true"><i class="fas fa-crown"></i></span><span class="hcs-section__leader-copy"><span class="hcs-section__leader-kicker">${kicker}</span><span class="hcs-section__leader-name">${who}</span><span class="hcs-section__leader-sub">${sub}</span></span></div>`;
}

function openRaceHtml(monthName, metric) {
    const line = metric === 'monthly'
        ? `No stars yet in ${escapeStandingsHtml(monthName)}. The first hero to shine takes the crown!`
        : 'No stars yet. The first hero to shine takes the crown!';
    return `
        <div class="hcs-open-race">
            <span class="hcs-open-race__crown" aria-hidden="true"><i class="fas fa-crown"></i></span>
            <p>${line}</p>
        </div>`;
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
                <span class="hcs-seal__wax" aria-hidden="true">
                    <span class="hcs-seal__wax-drip"></span>
                    <i class="fas fa-crown"></i>
                </span>
                <span class="hcs-seal__kicker">Final lesson of ${month}</span>
                <h4 class="hcs-seal__title font-title">The standings are sealed</h4>
                <p class="hcs-seal__text">Who will wear the crown of ${month}? Every star is counted&hellip; all will be revealed at the <b>Ceremony</b> next lesson!</p>
                <span class="hcs-seal__hint" aria-hidden="true">
                    <i class="fas fa-star"></i><i class="fas fa-star"></i><i class="fas fa-star"></i>
                </span>
            </div>
            <button type="button" class="hcs-seal__peek" data-hcs-unseal title="Teacher peek: reveal the standings" aria-label="Reveal the sealed standings">
                <i class="fas fa-eye" aria-hidden="true"></i>
            </button>
        </div>`;
}

function resealButtonHtml() {
    return `<button type="button" class="hcs-reseal" data-hcs-reseal title="Seal the standings again until the Ceremony" aria-label="Seal the standings again">
        <i class="fas fa-eye-slash" aria-hidden="true"></i><span>Seal again</span>
    </button>`;
}

/**
 * section: { id, title, logo, facts: [html], mine, live, entries, seal }
 * seal: null, or 'sealed' (curtain drawn) / 'open' (finale day, peeked at)
 * entry: { id, name, rank, score, gold, heroIcon, heroClass, accent, avatarHtml, avatarLargeHtml,
 *          familiarHtml, guildBadgeHtml, titleBadgeHtml, roleBadgesHtml, pillsHtml,
 *          className, classLogo, showClass, slot, fromSlot, fromScore, gain, climb }
 */
export function renderStandingsSectionHtml(section, { monthName = '', metric = 'monthly', delayIndex = 0 } = {}) {
    const entries = section.entries;
    const leaderScore = entries.reduce((m, e) => Math.max(m, e.score), 0);
    const prevLeaderScore = entries.reduce((m, e) => Math.max(m, e.fromScore ?? e.score), 0);
    entries.forEach((e) => {
        e.power = leaderScore > 0 ? e.score / leaderScore : 0;
        e.powerFrom = prevLeaderScore > 0 ? (e.fromScore ?? e.score) / prevLeaderScore : 0;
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
        : (section.mine ? '<span class="hcs-section__mine"><i class="fas fa-chalkboard-teacher" aria-hidden="true"></i>Your class</span>' : '');
    const facts = (section.facts || []).map(sectionStatHtml).join('');
    const logo = section.logo
        ? `<span class="hcs-section__crest" aria-hidden="true"><span class="hcs-section__wreath"></span><span class="hcs-section__logo">${section.logo}</span></span>`
        : '<span class="hcs-section__crest hcs-section__crest--league" aria-hidden="true"><span class="hcs-section__wreath"></span><i class="fas fa-globe"></i></span>';
    const sealed = section.seal === 'sealed';
    const shiningCount = entries.filter((e) => e.score > 0).length;
    const shining = metric === 'monthly' && entries.length
        ? sectionStatHtml({
            icon: 'fa-sun',
            tone: 'sun',
            value: `${shiningCount}<small>/${entries.length}</small>`,
            label: 'shining',
            share: shiningCount / entries.length,
            title: `${shiningCount} of ${entries.length} heroes have stars in ${monthName}`
        })
        : '';
    const leader = section.seal ? '' : sectionLeaderHtml(spots, entries, metric, monthName);
    const sealNote = section.seal
        ? `<div class="hcs-section__leader hcs-section__leader--sealed"><span class="hcs-section__leader-icon" aria-hidden="true"><i class="fas fa-lock"></i></span><span class="hcs-section__leader-copy"><span class="hcs-section__leader-kicker">The crown</span><span class="hcs-section__leader-name">Sealed until the Ceremony</span></span></div>`
        : '';
    const sealClass = sealed ? ' hcs-section--sealed' : (section.seal === 'open' ? ' hcs-section--peeked' : '');
    const board = `${podium}${rows ? `<ol class="hcs-ranks">${rows}</ol>` : ''}`;
    return `
        <section class="hcs-section${section.mine ? ' hcs-section--mine' : ''}${section.live ? ' hcs-section--live' : ''}${sealClass}" data-hcs-section="${escapeStandingsHtml(section.id)}" style="--hcs-d:${delayIndex}">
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

/** One line on what moved since the teacher last looked; empty when nothing did. */
export function renderStandingsHeraldHtml(sections, { byClass = true } = {}) {
    let gainers = 0;
    let starsGained = 0;
    let bestClimb = null;
    const newLeaders = [];
    sections.forEach((section) => {
        if (section.seal === 'sealed') return;
        section.entries.forEach((e) => {
            if (e.gain > 0) {
                gainers += 1;
                starsGained += e.gain;
            }
            if (e.climb > 0 && (!bestClimb || e.climb > bestClimb.entry.climb)) {
                bestClimb = { entry: e, section };
            }
        });
        const top = section.entries[0];
        if (top && top.score > 0 && top.climb > 0 && top.rank === 1) newLeaders.push({ entry: top, section });
    });
    if (!gainers && !bestClimb) return '';
    const bits = [];
    if (gainers) {
        bits.push(`<b>${gainers} hero${gainers === 1 ? '' : 'es'}</b> earned <b>${formatStandingsStars(starsGained)} ${starWord(starsGained)}</b>`);
    }
    const where = (section) => (byClass ? ` in ${escapeStandingsHtml(section.title)}` : '');
    if (newLeaders.length) {
        const { entry, section } = newLeaders[0];
        bits.push(`<b>${escapeStandingsHtml(entry.name)}</b> took the crown${where(section)}`);
    } else if (bestClimb) {
        const { entry, section } = bestClimb;
        bits.push(`<b>${escapeStandingsHtml(entry.name)}</b> climbed ${entry.climb} place${entry.climb === 1 ? '' : 's'}${where(section)}`);
    }
    return `
        <div class="hcs-herald" role="status">
            <span class="hcs-herald__horn" aria-hidden="true"><i class="fas fa-bullhorn"></i></span>
            <p class="hcs-herald__text"><span class="hcs-herald__lead">Since your last look</span> ${bits.join(' · ')}</p>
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

function burst(host) {
    const wrap = document.createElement('span');
    wrap.className = 'hcs-burst';
    wrap.setAttribute('aria-hidden', 'true');
    for (let i = 0; i < 12; i++) {
        const s = document.createElement('i');
        s.style.setProperty('--a', `${i * 30}deg`);
        s.style.setProperty('--d', `${48 + (i % 3) * 14}px`);
        wrap.appendChild(s);
    }
    host.appendChild(wrap);
    setTimeout(() => wrap.remove(), 1400);
}

/** How long the entrance runs before every piece has landed. */
const ENTRANCE_MS = 2600;

/** Plain entrance: rows and podium figures rise in, staggered. */
export function playStandingsEntrance(list) {
    list.style.removeProperty('--hcs-skip');
    list.classList.remove('hcs-list--enter');
    void list.offsetWidth;
    list.classList.add('hcs-list--enter');
    list.__hcsEnterAt = performance.now();
}

/**
 * A live refresh landed while the entrance is still playing: the fresh markup
 * picks the entrance up where it was instead of snapping into place (each
 * animation starts that far in, through a negative delay).
 * Returns true when an entrance was resumed.
 */
export function resumeStandingsEntrance(list) {
    const at = list.__hcsEnterAt;
    if (!at) return false;
    const elapsed = performance.now() - at;
    if (elapsed >= ENTRANCE_MS) {
        list.classList.remove('hcs-list--enter');
        list.__hcsEnterAt = 0;
        return false;
    }
    list.style.setProperty('--hcs-skip', `${Math.round(elapsed)}ms`);
    list.classList.add('hcs-list--enter');
    return true;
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
        // Classes the motion adds while it plays (a crown that dropped, a hero
        // mid-hop) stay on until the motion itself takes them off.
        if (name === 'class') {
            const keep = [...from.classList].filter((c) => KEEP_CLASSES.test(c) && !to.classList.contains(c));
            if (keep.length) next = `${value} ${keep.join(' ')}`;
        }
        // Where a moved piece's entrance stands (set by the motion) stays too.
        if (name === 'style') {
            const skip = from.style.getPropertyValue('--hcs-skip');
            if (skip && !/--hcs-skip/.test(value)) next = `${value}${value.trim().endsWith(';') || !value.trim() ? '' : ';'}--hcs-skip:${skip}`;
        }
        if (from.getAttribute(name) !== next) from.setAttribute(name, next);
    }
    for (const { name } of [...from.attributes]) {
        if (!to.hasAttribute(name)) from.removeAttribute(name);
    }
    morphChildren(from, to);
    return from;
}

const KEEP_CLASSES = /^(?:hcs-crowned|hcs-fx-[\w-]+)$/;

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

/** Lays fresh board markup over the list, keyed by section. */
export function morphStandingsList(list, html) {
    const tpl = document.createElement('template');
    tpl.innerHTML = html;
    morphChildren(list, tpl.content);
}

// --- Switching boards (another league, class/league view, month/all-time) -----
//
// The old board fades away the moment the teacher taps, while the new one is
// worked out and its portraits load; then the new board rises in. The list
// keeps its height through the swap and eases to the new one, so the page
// never jumps.

const LEAVE_MS = 190;
const PRELOAD_MAX_MS = 420;

/** Starts the old board's exit. Safe to call again while it runs. */
export function beginStandingsLeave(list) {
    if (!list || list.classList.contains('hcs-list--leaving')) return;
    if (!list.firstElementChild || reducedMotion()) return;
    list.__hcsToken = null;
    list.style.minHeight = `${list.offsetHeight}px`;
    list.style.removeProperty('transition');
    list.classList.add('hcs-list--leaving');
    list.__hcsLeaveAt = performance.now();
}

function preloadPortraits(html) {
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
        new Promise((resolve) => setTimeout(resolve, PRELOAD_MAX_MS))
    ]);
}

/**
 * Waits until the old board has faded out and the new board's portraits are
 * ready (capped, so a slow connection never holds the board back).
 */
export async function awaitStandingsLeave(list, html) {
    const leaving = list?.classList.contains('hcs-list--leaving');
    const fade = leaving
        ? new Promise((resolve) => setTimeout(resolve, Math.max(0, LEAVE_MS - (performance.now() - (list.__hcsLeaveAt || 0)))))
        : Promise.resolve();
    await Promise.all([fade, leaving ? preloadPortraits(html) : Promise.resolve()]);
}

/** After the new board is in: drop the exit and ease the held height away. */
export function finishStandingsLeave(list) {
    if (!list) return;
    const wasLeaving = list.classList.contains('hcs-list--leaving');
    list.classList.remove('hcs-list--leaving');
    if (!wasLeaving || !list.style.minHeight) return;
    const held = parseFloat(list.style.minHeight) || 0;
    list.style.minHeight = '';
    const now = list.offsetHeight;
    if (now >= held) return;
    list.style.minHeight = `${held}px`;
    void list.offsetHeight;
    list.style.transition = 'min-height 0.5s cubic-bezier(0.22, 1, 0.36, 1)';
    requestAnimationFrame(() => {
        list.style.minHeight = `${now}px`;
        setTimeout(() => {
            list.style.minHeight = '';
            list.style.removeProperty('transition');
        }, 560);
    });
}

/**
 * The rank-change show. Every mover is first drawn where it stood before
 * (FLIP), stars count up, then everyone glides to their new place.
 */
export function playStandingsChanges(list, sections) {
    const token = Symbol('hs');
    list.__hcsToken = token;
    const alive = () => list.__hcsToken === token && list.isConnected;

    const counters = [...list.querySelectorAll('[data-hcs-count]')];
    if (reducedMotion()) {
        list.classList.add('hcs-list--settled');
        return;
    }

    list.classList.add('hcs-list--replay');
    const moving = [];
    list.querySelectorAll('[data-hcs-section]').forEach((sectionEl) => {
        if (sectionEl.classList.contains('hcs-section--sealed')) return;
        const movers = [...sectionEl.querySelectorAll('[data-hcs-mover]')];
        const bySlot = [];
        movers.forEach((m) => { bySlot[Number(m.dataset.hcsSlot)] = m; });
        const rects = bySlot.map((m) => m?.getBoundingClientRect());
        movers.forEach((m) => {
            const slot = Number(m.dataset.hcsSlot);
            const from = Number(m.dataset.hcsFrom);
            if (from === slot) return;
            const to = rects[slot];
            let fromRect = from >= 0 ? rects[from] : null;
            if (!to) return;
            if (!fromRect) {
                // New to this board: rise in from just below.
                m.classList.add('hcs-newcomer');
                return;
            }
            const dx = (fromRect.left + fromRect.width / 2) - (to.left + to.width / 2);
            const dy = (fromRect.top + fromRect.height / 2) - (to.top + to.height / 2);
            m.style.transform = `translate(${dx.toFixed(1)}px, ${dy.toFixed(1)}px)`;
            m.classList.add(from > slot ? 'hcs-climbing' : 'hcs-falling');
            moving.push(m);
        });
    });
    counters.forEach((c) => { c.textContent = c.dataset.from; });
    const rankNums = [...list.querySelectorAll('[data-hcs-rank]')];
    rankNums.forEach((r) => { r.textContent = r.dataset.from; });
    void list.offsetWidth;

    // 1. Stars tick up where the heroes stood.
    setTimeout(() => {
        if (!alive()) return;
        list.classList.add('hcs-list--counting');
        counters.forEach((c) => {
            const from = Number(c.dataset.from);
            const to = Number(c.dataset.to);
            if (from !== to) {
                c.closest('.hcs-figure__stars, .hcs-row__stars')?.classList.add('hcs-ticking');
                countUp(c, from, to, 900);
            }
        });
    }, 450);

    // 2. Everyone glides to their new place.
    setTimeout(() => {
        if (!alive()) return;
        moving.forEach((m) => {
            m.classList.add('hcs-gliding');
            m.style.transform = '';
        });
    }, 1350);

    // 3. Landing: flashes for climbers, the crown for a new leader.
    setTimeout(() => {
        if (!alive()) return;
        moving.forEach((m) => m.classList.remove('hcs-gliding', 'hcs-falling'));
        rankNums.forEach((r) => { r.textContent = r.dataset.to; });
        list.querySelectorAll('.hcs-climbing').forEach((m) => {
            m.classList.remove('hcs-climbing');
            m.classList.add('hcs-landed');
        });
        sections.forEach((section) => {
            const top = section.entries[0];
            if (!top || !(top.score > 0) || !section.previousLeaderId || section.previousLeaderId === top.id) return;
            const sectionEl = [...list.querySelectorAll('[data-hcs-section]')].find((el) => el.dataset.hcsSection === section.id);
            if (!sectionEl || sectionEl.classList.contains('hcs-section--sealed')) return;
            const fig = sectionEl?.querySelector(`.hcs-spot--gold .hcs-figure[data-hcs-id="${CSS.escape(top.id)}"]`);
            if (fig) {
                fig.classList.add('hcs-crowned');
                burst(fig.querySelector('.hcs-figure__portrait') || fig);
            }
        });
        list.classList.add('hcs-list--settled');
        list.classList.remove('hcs-list--replay', 'hcs-list--counting');
    }, 2500);
}

// --- The month-finale seal --------------------------------------------------

const UNSEAL_REVEAL_MS = 650;
const UNSEAL_DONE_MS = 1500;
const RESEAL_DONE_MS = 1100;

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
    seal.querySelector('[data-hcs-unseal]')?.setAttribute('disabled', '');
    setTimeout(() => {
        if (!sectionEl.isConnected) return;
        // The seal lifts off the page and floats over the stage while its
        // curtains finish parting, so the standings rise in right behind them.
        seal.style.top = `${seal.offsetTop}px`;
        seal.style.height = `${seal.offsetHeight}px`;
        seal.classList.add('hcs-seal--floating');
        board.hidden = false;
        sectionEl.classList.add('hcs-section--reveal');
    }, UNSEAL_REVEAL_MS);
    setTimeout(() => {
        if (sectionEl.isConnected) finish();
    }, UNSEAL_DONE_MS);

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
    setTimeout(() => {
        if (!sectionEl.isConnected) return;
        close();
        setTimeout(() => {
            seal.classList.remove('hcs-seal--closing');
            onDone?.();
        }, RESEAL_DONE_MS);
    }, 320);
}
