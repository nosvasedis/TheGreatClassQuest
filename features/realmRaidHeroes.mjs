/**
 * Realm Raid heroes: each student stands on the field as their own avatar dressed in their hero
 * class's look (helmet, hat, goggles, hood...), and in the battle each hero who earned stars that day
 * steps to the front of the class and attacks Eldhorn's shield.
 *
 * Every hero class has three attacks, picked by the stars that hero earned that day (1, 2, 3), and an
 * ultimate for more than 3 (bonus stars, big days). Pure; no DOM. The player is
 * ui/modals/realmRaidCombo.js; tests in tests/realm-raid-heroes.test.mjs.
 * Words stay gentle: attacks are light, the shield "loses light", nobody is hurt.
 */
import { heroArt, wordTier, STAR_ART } from './realmRaidBattle.mjs';
import { dayKey, addDays } from './realmRaidCore.mjs';
import { escapeHtml as esc } from '../utils/html.mjs';

const half = (n) => Math.round((Number(n) || 0) * 2) / 2;

/** The moves of each hero class (by art sprite): three attacks, then the ultimate. */
export const HERO_MOVES = Object.freeze({
    guardian: ['Shield Bash', 'Bulwark Wave', 'Fortress Slam', 'Aegis of Dawn'],
    sage: ['Spark Bolt', 'Arcane Orbs', 'Starfall Spell', 'Wish of a Thousand Stars'],
    paladin: ['Bright Slash', 'Twin Blades', 'Oath Strike', 'Battle Bond Blade'],
    artificer: ['Gear Toss', 'Spark Drill', 'Clockwork Cannon', 'Grand Machine'],
    scholar: ['Rune Shot', 'Word Beam', 'Book of Light', 'The Great Library'],
    vanguard: ['Quick Thrust', 'Four Winds', 'Banner Charge', 'Storm of Four Arts'],
    nomad: ['Wind Step', 'Comet Dash', 'Road Runner', 'The Endless Road'],
    patron: ['Kind Heart', 'Heart Rain', 'Helping Hands', 'Gift of Light'],
    adventurer: ['Star Strike', 'Shooting Stars', 'Star Burst', 'Supernova']
});

/** The attack for a day's stars: 1 (up to 1 star), 2 (up to 2), 3 (up to 3), 4 = the ultimate. */
export function attackTier(stars) {
    const n = Number(stars) || 0;
    if (n > 3) return 4;
    if (n > 2) return 3;
    if (n > 1) return 2;
    return 1;
}

export function moveFor(sprite, tier) {
    const moves = HERO_MOVES[sprite] || HERO_MOVES.adventurer;
    return moves[Math.min(4, Math.max(1, tier)) - 1];
}

/** How long each turn lasts (ms) at normal speed: the bigger the attack, the more time to enjoy it. */
export function turnMs(tier) {
    return [0, 2400, 2900, 3500, 6200][tier] || 2400;
}

/**
 * The projector run: the heroes march in small groups so a whole class fits in about 15-20 seconds
 * (1-3 heroes: one at a time; up to 8: pairs; up to 15: threes; more: fours). Order is kept, so the
 * ultimates still come last.
 */
export function paradeGroups(turns = []) {
    const n = turns.length;
    const size = n <= 3 ? 1 : n <= 8 ? 2 : n <= 15 ? 3 : 4;
    const groups = [];
    for (let i = 0; i < n; i += size) groups.push(turns.slice(i, i + size));
    // A lonely last hero joins the group before (no group of one after pairs).
    if (size > 1 && groups.length > 1 && groups[groups.length - 1].length === 1) groups[groups.length - 2].push(...groups.pop());
    return groups;
}

/** How long one projector group lasts (ms): a beat more when it holds an ultimate. */
export function groupMs(group = []) {
    return 2300 + Math.max(0, group.length - 1) * 260 + (group.some((t) => t.tier === 4) ? 900 : 0);
}

const WEEKDAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

/**
 * The battle for one class: the heroes who earned stars on the day shown (today, else the latest raid
 * day with stars), weakest attack first so the ultimates close the show.
 * `heroes` maps studentId → { name, avatar, heroClass } (the class's roster).
 * `seen` maps studentId → stars already watched for that day (only the rest play unless `all`).
 * Returns null when no hero of the class struck on any day so far.
 */
export function heroBattle(view, classId, { today = new Date(), heroes = {}, seen = {}, all = true } = {}) {
    const row = view?.rows?.find((r) => r.classId === classId);
    if (!row || !view.raid) return null;
    // Only stars logged in this class count, whether or not its roster has loaded yet.
    const byDay = view.tally?.byDayClassHero || {};
    const mine = (key) => Object.entries(byDay[key]?.[classId] || {}).filter(([, n]) => n > 0);
    // Today, else the latest earlier raid day this class struck on.
    let day = new Date(today);
    let key = dayKey(day);
    let list = mine(key);
    for (let back = 1; !list.length && back <= 7; back++) {
        const d = addDays(today, -back);
        if (view.raid.start && d < new Date(view.raid.start).setHours(0, 0, 0, 0)) break;
        if (mine(dayKey(d)).length) { day = d; key = dayKey(d); list = mine(key); }
    }
    if (!list.length) return null;
    const tier = wordTier(row.league);
    const turns = list.map(([id, n]) => {
        const who = heroes[id] || {};
        const art = heroArt(who.heroClass);
        const stars = half(n);
        const t = attackTier(stars);
        return { studentId: id, name: who.name || 'Hero', avatar: who.avatar || '', heroClass: who.heroClass || '', art, stars, tier: t, move: moveFor(art.sprite, t), ultimate: t === 4 };
    }).sort((a, b) => a.stars - b.stars || a.name.localeCompare(b.name));
    const fresh = all ? turns : turns.filter((t) => (Number(seen[t.studentId]) || 0) < t.stars);
    const isToday = key === dayKey(today);
    const yesterday = key === dayKey(addDays(today, -1));
    const when = isToday ? 'today' : yesterday ? 'yesterday' : `on ${WEEKDAYS[day.getDay()]}`;
    const total = half(turns.reduce((sum, t) => sum + t.stars, 0));
    return {
        day: key,
        isToday,
        when,
        tier,
        turns: fresh,
        allTurns: turns,
        total,
        title: { young: `${row.name}, attack!`, mid: `${row.name}, battle!`, senior: `${row.name} take the field` }[tier],
        sub: heroesLine(turns.length, when, tier),
        totalLine: { young: `${fmtStars(total)} ⭐ WOW!`, mid: `${fmtStars(total)} stars of light!`, senior: `${fmtStars(total)} light to the shield` }[tier]
    };
}

function fmtStars(n) {
    return half(n).toLocaleString('en-GB', { maximumFractionDigits: 1 });
}

function heroesLine(n, when, tier) {
    const heroes = `${n} ${n === 1 ? 'hero' : 'heroes'}`;
    if (tier === 'young') return `${heroes} ${when === 'today' ? 'today' : when}!`;
    if (tier === 'senior') return `${heroes} struck ${when}`;
    return `${heroes} strike ${when === 'today' ? 'today' : when}`;
}

/** What a hero shouts as they attack, in the class's words. */
export function attackCall(turn, tier = 'mid') {
    if (turn.ultimate) return tier === 'young' ? 'ULTIMATE!' : tier === 'senior' ? 'Ultimate art' : 'ULTIMATE MOVE!';
    return `${turn.move}!`;
}

/** Eldhorn's gentle reaction to a hit of this strength. */
export function bossReaction(tier, wordsTier = 'mid', k = 0) {
    const pick = (list) => list[k % list.length];
    if (tier === 4) return pick(wordsTier === 'young' ? ['WOW! So bright!', 'What a light!'] : wordsTier === 'senior' ? ['Remarkable…', 'Such power!'] : ['Incredible!', 'What power!']);
    if (tier === 3) return pick(wordsTier === 'young' ? ['Whoa!', 'Oh my!'] : ['Impressive!', 'Strong one!']);
    if (tier === 2) return pick(wordsTier === 'young' ? ['Ooh!', 'Nice!'] : ['Not bad!', 'Good hit!']);
    return pick(wordsTier === 'young' ? ['Hee hee!', 'Boop!'] : ['Hmm!', 'I felt that.']);
}

// ─── The hero's look ─────────────────────────────────────────────────────────
// A standee: the student's own avatar picture exactly as it is (portrait or full body, never cropped
// into a drawn body), framed in the hero class's colours, with the class's tool leaning beside it.

const INK = '#1b1630';
const L = `stroke="${INK}" stroke-width="2.6" stroke-linejoin="round" stroke-linecap="round"`;

/** The hero class's tool (viewBox 0 0 40 100), leaning beside the picture. */
export function toolSvg(sprite, c = '#fbbf24', d = '#92400e') {
    const tools = {
        guardian: `<path d="M3,46 C3,40 37,40 37,46 L37,66 C37,84 20,96 20,96 C20,96 3,84 3,66 Z" fill="${c}" ${L}/><path d="M20,47 L20,88 M8,62 L32,62" stroke="#f8fafc" stroke-width="4.4" stroke-linecap="round"/><circle cx="20" cy="62" r="4" fill="#fde68a" ${L}/>`,
        sage: `<path d="M22,22 L16,98" stroke="#7c4a1e" stroke-width="5" ${L}/><path d="M22,22 L16,98" stroke="#a16207" stroke-width="2.4" stroke-linecap="round"/><circle cx="22" cy="15" r="10" fill="#ede9fe" ${L}/><circle cx="22" cy="15" r="6" fill="${c}" opacity=".85"/><circle cx="19" cy="12" r="2.6" fill="#fff"/><path d="M33,4 l1.4,3 3.2,.3 -2.4,2.1 .8,3.2 -3,-1.7 -3,1.7 .8,-3.2 -2.4,-2.1 3.2,-.3 Z" fill="#fde68a"/>`,
        paladin: `<path d="M20,3 L25,10 L25,68 L15,68 L15,10 Z" fill="#e2e8f0" ${L}/><path d="M20,8 L20,64" stroke="#fff" stroke-width="2"/><path d="M5,68 L35,68 L35,74 L5,74 Z" fill="#fbbf24" ${L}/><rect x="16.5" y="74" width="7" height="16" rx="2" fill="${d}" ${L}/><circle cx="20" cy="94" r="4.4" fill="${c}" ${L}/>`,
        artificer: `<path d="M23,30 L15,96" stroke="#78716c" stroke-width="7" ${L}/><path d="M23,30 L15,96" stroke="#a8a29e" stroke-width="3" stroke-linecap="round"/><path d="M12,6 C6,14 8,28 18,32 L28,32 C38,28 38,14 32,6 L30,18 L24,22 L18,18 Z" fill="#d6d3d1" ${L}/><circle cx="16" cy="64" r="7" fill="none" stroke="${c}" stroke-width="3.4"/><circle cx="16" cy="64" r="2.4" fill="${c}"/>`,
        scholar: `<path d="M30,6 C40,18 34,40 18,62 L14,60 C24,40 26,20 30,6 Z" fill="#f8fafc" ${L}/><path d="M28,14 C24,28 20,42 16,60" stroke="${c}" stroke-width="1.8" fill="none"/><path d="M2,70 L20,74 L38,70 L38,96 L20,99 L2,96 Z" fill="${d}" ${L}/><path d="M20,74 L20,99" stroke="${INK}" stroke-width="2.2"/><path d="M6,78 L16,80 M6,84 L16,86 M24,80 L34,78 M24,86 L34,84" stroke="#e0f2fe" stroke-width="1.8" stroke-linecap="round"/>`,
        vanguard: `<path d="M18,14 L18,99" stroke="#7c4a1e" stroke-width="4.6" ${L}/><path d="M18,2 L25,16 L11,16 Z" fill="#e2e8f0" ${L}/><path d="M18,20 L38,25 L32,31 L38,37 L18,40 Z" fill="${c}" ${L}/><path d="M24,27 c-1.6,0 -2.4,1.8 -1.4,3.4 c-1.8,-.4 -2.8,1.4 -1.4,2.4 l2.8,0 l2.8,0 c1.4,-1 .4,-2.8 -1.4,-2.4 c1,-1.6 .2,-3.4 -1.4,-3.4 Z" fill="#fde68a"/>`,
        nomad: `<path d="M20,22 L20,99" stroke="#8b5a2b" stroke-width="5" ${L}/><path d="M20,22 C20,8 34,6 34,16 C34,22 28,22 28,18" fill="none" stroke="#8b5a2b" stroke-width="5" ${L}/><path d="M28,20 L28,30" stroke="${INK}" stroke-width="1.6"/><path d="M23,30 L33,30 L35,44 L21,44 Z" fill="#fde68a" ${L}/><path d="M25,33 L31,33 L32,41 L24,41 Z" fill="${c}" opacity=".85"/>`,
        patron: `<path d="M20,34 L18,99" stroke="#fbbf24" stroke-width="5" ${L}/><path d="M20,34 C4,22 4,6 13,6 C16.5,6 19,8.5 20,11 C21,8.5 23.5,6 27,6 C36,6 36,22 20,34 Z" fill="#fb7185" ${L}/><path d="M12,12 C11,15 12,18 14,20" stroke="#fff" stroke-width="2.4" fill="none" stroke-linecap="round"/><circle cx="34" cy="40" r="2.4" fill="#fde68a"/><circle cx="6" cy="34" r="1.8" fill="#fde68a"/>`,
        adventurer: `<path d="M20,14 L24,20 L24,70 L16,70 L16,20 Z" fill="#e2e8f0" ${L}/><path d="M8,70 L32,70" stroke="#a16207" stroke-width="5" ${L}/><rect x="17" y="73" width="6" height="15" rx="2" fill="#7c4a1e" ${L}/><path d="M20,88 l2.6,5 5.4,.6 -4,3.6 1.2,5.4 -5.2,-2.8 -5.2,2.8 1.2,-5.4 -4,-3.6 5.4,-.6 Z" fill="#fde047" ${L}/>`
    };
    return tools[sprite] || tools.adventurer;
}

/** A tone for a hero without an avatar picture (stable per student). */
function toneFor(key) {
    const tones = ['#f97316', '#ec4899', '#8b5cf6', '#0ea5e9', '#10b981', '#eab308', '#ef4444', '#14b8a6'];
    let h = 0;
    for (const ch of String(key || '')) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
    return tones[h % tones.length];
}

/** The student's own avatar picture as it is, or their initial on a coloured tile. */
export function heroPicHtml(hero = {}) {
    return hero.avatar
        ? `<img src="${esc(hero.avatar)}" alt="" loading="lazy" decoding="async" draggable="false">`
        : `<b style="--tone:${toneFor(hero.id || hero.studentId || hero.name)}">${esc(String(hero.name || '?').trim().charAt(0).toUpperCase())}</b>`;
}

/**
 * One hero standee: { id, name, avatar, heroClass }. The student's own avatar, as it is, in a frame
 * of the hero class's colours, with the class's tool beside it and its sigil on the corner (no
 * avatar: their initial on a coloured tile). Fills its box (aspect 100:120).
 */
export function heroStandeeHtml(hero = {}) {
    const art = heroArt(hero.heroClass);
    const sprite = art === STAR_ART ? 'adventurer' : art.sprite;
    const face = heroPicHtml(hero);
    return `<span class="rrh rrh--${sprite}" style="--art:${art.color};--art-deep:${art.deep}" data-hero="${esc(hero.id || '')}">
        <span class="rrh__base"></span>
        <span class="rrh__card">${face}</span>
        <svg class="rrh__tool" viewBox="0 0 40 100" aria-hidden="true" focusable="false"><g class="rr-u__weapon">${toolSvg(sprite, art.color, art.deep)}</g></svg>
        <span class="rrh__sigil" aria-hidden="true">${esc(art.icon)}</span>
    </span>`;
}

/**
 * The heroes a class shows on the field: its students with the most stars this raid first (then
 * A to Z), up to `max`. `students` are { id, name, avatar, heroClass }; `byHero` the raid tally.
 */
export function bandHeroes(students = [], byHero = {}, max = 3) {
    return [...students]
        .map((s) => ({ ...s, stars: Number(byHero[s.id]?.stars) || 0 }))
        .sort((a, b) => b.stars - a.stars || String(a.name).localeCompare(String(b.name)))
        .slice(0, max);
}
