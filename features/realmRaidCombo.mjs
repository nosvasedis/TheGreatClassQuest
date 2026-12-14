/**
 * The Raid Hall's opening attack: when the hall opens (or a class is picked), the chosen class's band
 * steps up and strikes Eldhorn's shield with the hero arts its stars earned (today's, else the whole
 * raid's), one art after another, then the total. Before the raid the band gets ready; after it,
 * the band celebrates (shield broken) or salutes (shield held).
 *
 * Pure; no DOM. Played by ui/modals/realmRaidCombo.js. Covered by tests/realm-raid-combo.test.mjs.
 * Every word is gentle: stars are light, the shield "loses light", nobody is hurt.
 */
import { strikeArts, classArt, classBand, isBigHit, wordTier, STAR_ART } from './realmRaidBattle.mjs';
import { dayKey } from './realmRaidCore.mjs';

const half = (n) => Math.round((Number(n) || 0) * 2) / 2;
const fmt = (n) => half(n).toLocaleString('en-GB', { maximumFractionDigits: 1 });

/** Words for each moment, by tier (young: Pre-Junior/Junior, mid: A/B, senior: C/D). */
const WORDS = {
    title: {
        young: (c) => `${c.name}, attack!`,
        mid: (c) => `${c.name}, strike!`,
        senior: (c) => `${c.name} take the field`
    },
    sub: {
        today: { young: 'Your stars from today!', mid: "Today's stars become strikes!", senior: "Today's stars, cast as light" },
        raid: { young: 'All your stars this week!', mid: 'Every star of this raid!', senior: 'Every star of this raid so far' }
    },
    total: {
        young: (n) => `${fmt(n)} ⭐ WOW!`,
        mid: (n) => `${fmt(n)} stars of light!`,
        senior: (n) => `${fmt(n)} light to the shield`
    },
    finale: { young: 'All together!', mid: 'All together!', senior: 'Every other star' },
    ready: {
        young: (c) => `Get ready, ${c.name}!`,
        mid: (c) => `${c.name}, get ready!`,
        senior: (c) => `${c.name} stand ready`
    },
    readySub: {
        herald: { young: 'Eldhorn is coming. Stars are your power!', mid: 'Eldhorn is coming. Every star will be a strike.', senior: 'Eldhorn approaches. Every star you earn will strike.' },
        active: { young: 'Win a star to strike!', mid: 'Your first star is your first strike!', senior: 'Your first star will be your first strike.' }
    },
    victory: {
        young: (c) => `We did it, ${c.name}!`,
        mid: (c) => `Victory, ${c.name}!`,
        senior: (c) => `${c.name}: victory`
    },
    victorySub: { young: 'The shield broke! Hooray!', mid: 'The shield is broken. Well done!', senior: 'The shield is broken. Well fought.' },
    legendarySub: { young: 'LEGENDARY! The best ever!', mid: 'Legendary! What a week!', senior: 'A legendary victory.' },
    held: {
        young: (c) => `Good try, ${c.name}!`,
        mid: (c) => `Well played, ${c.name}!`,
        senior: (c) => `${c.name} salute the Guardian`
    },
    heldSub: { young: 'Eldhorn kept his shield. Next time!', mid: 'The shield held this time. Next raid!', senior: 'The shield held. We meet again next raid.' }
};

const pick = (table, tier) => table[tier] || table.mid;

/** Stars of one class by reason on one day (from the raid tally). */
function dayReasons(view, classId, today) {
    const key = dayKey(today);
    return view?.tally?.byDayClassReason?.[key]?.[classId] || null;
}

/**
 * The plan for one class: { mode, tier, title, sub, moves, total, band, cheer }.
 * mode: 'combo' (strikes), 'ready' (before the raid, or no stars yet), 'victory', 'held'.
 * Each move: { art, stars, big, finale }. At most `max` moves: past that, the rest strike together.
 * Returns null when the class isn't in the raid.
 */
export function comboPlan(view, classId, { today = new Date(), max = 4 } = {}) {
    const row = view?.rows?.find((r) => r.classId === classId);
    if (!row || !view.raid) return null;
    const tier = wordTier(row.league);
    const { phase } = view.raid;
    const status = view.status || {};
    const band = classBand(row).map((b) => b.art);
    const base = { tier, band, front: classArt(row), moves: [], total: 0, name: row.name || 'Heroes', logo: row.logo || '' };
    if (phase === 'herald') {
        return { ...base, mode: 'ready', title: pick(WORDS.ready, tier)(base), sub: pick(WORDS.readySub.herald, tier) };
    }
    if (phase !== 'active') {
        if (status.broken) {
            return { ...base, mode: 'victory', title: pick(WORDS.victory, tier)(base), sub: pick(status.legendary ? WORDS.legendarySub : WORDS.victorySub, tier), legendary: Boolean(status.legendary) };
        }
        return { ...base, mode: 'held', title: pick(WORDS.held, tier)(base), sub: pick(WORDS.heldSub, tier) };
    }
    const todays = dayReasons(view, classId, today);
    const hasToday = todays && Object.values(todays).some((n) => n > 0);
    const reasons = hasToday ? todays : (row.reasons || view.tally?.byClassReason?.[classId] || {});
    let arts = strikeArts(reasons);
    let total = arts.reduce((sum, a) => sum + a.stars, 0);
    // A class whose stars carry no reasons (old logs) still strikes: all as one Star Strike.
    if (!arts.length) {
        const stars = hasToday ? 0 : (Number(row.stars) || 0);
        if (stars > 0) { arts = [{ art: STAR_ART, stars }]; total = stars; }
    }
    if (!arts.length) {
        return { ...base, mode: 'ready', title: pick(WORDS.ready, tier)(base), sub: pick(WORDS.readySub.active, tier) };
    }
    const keep = Math.max(1, max);
    let moves = arts.slice(0, keep).map((a) => ({ art: a.art, stars: half(a.stars), finale: false }));
    if (arts.length > keep) {
        moves = arts.slice(0, keep - 1).map((a) => ({ art: a.art, stars: half(a.stars), finale: false }));
        const rest = arts.slice(keep - 1).reduce((sum, a) => sum + a.stars, 0);
        moves.push({ art: STAR_ART, stars: half(rest), finale: true, label: pick(WORDS.finale, tier) });
    }
    const share = Number(row.share) || 0;
    moves = moves.map((m) => ({ ...m, big: isBigHit(m.stars, share ? share / 2 : 0) || (share > 0 && m.stars >= share * 0.25 && m.stars >= 4) }));
    return {
        ...base,
        mode: 'combo',
        source: hasToday ? 'today' : 'raid',
        title: pick(WORDS.title, tier)(base),
        sub: pick(WORDS.sub[hasToday ? 'today' : 'raid'], tier),
        moves,
        total: half(total),
        totalLine: pick(WORDS.total, tier)(total),
        broken: Boolean(status.broken)
    };
}

/** Every word a plan shows (for tests and screen readers). */
export function comboWords(plan) {
    if (!plan) return '';
    return [plan.title, plan.sub, plan.totalLine, ...plan.moves.map((m) => `${m.label || m.art.art} ${m.stars}`)].filter(Boolean).join(' · ');
}
