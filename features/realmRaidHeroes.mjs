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
    return [0, 2300, 2700, 3200, 5200][tier] || 2300;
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
    const byDayHero = view.tally?.byDayHero || {};
    const mine = (key) => Object.entries(byDayHero[key] || {})
        .filter(([id, n]) => n > 0 && (heroes[id] || !Object.keys(heroes).length));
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
// A standee: the student's own avatar as the face, on a little body in the hero class's colours,
// with the class's headgear and weapon. Drawn in SVG with one ink outline, like the field's art.

const INK = '#1b1630';
const L = `stroke="${INK}" stroke-width="3.2" stroke-linejoin="round" stroke-linecap="round"`;

/** The body under the face (viewBox 0 0 100 120; the face sits at 50,40, r 24). */
function bodySvg(sprite, c, d) {
    const cape = `<path d="M24,58 C18,80 16,100 20,114 L80,114 C84,100 82,80 76,58 Z" fill="${d}" ${L}/>`;
    const tunic = (fill = c) => `<path d="M32,60 C28,74 28,92 31,108 L69,108 C72,92 72,74 68,60 C60,56 40,56 32,60 Z" fill="${fill}" ${L}/>`;
    const belt = '<rect x="31" y="86" width="38" height="6" rx="2" fill="#7c4a1e" stroke="#1b1630" stroke-width="2.4"/><rect x="46" y="85" width="8" height="8" rx="1.5" fill="#fde68a" stroke="#1b1630" stroke-width="2"/>';
    const boots = `<path d="M35,108 L35,116 L46,116 L46,108 Z M54,108 L54,116 L65,116 L65,108 Z" fill="#3b2a1a" ${L}/>`;
    const arm = (x, flip = 1) => `<path d="M${x},64 C${x + flip * 8},72 ${x + flip * 10},80 ${x + flip * 8},88" stroke="${INK}" stroke-width="9" fill="none" stroke-linecap="round"/><path d="M${x},64 C${x + flip * 8},72 ${x + flip * 10},80 ${x + flip * 8},88" stroke="${c}" stroke-width="5.6" fill="none" stroke-linecap="round"/><circle cx="${x + flip * 8}" cy="89" r="4.2" fill="#f6c9a6" ${L}/>`;
    const weapons = {
        guardian: `<g class="rr-u__weapon"><path d="M80,62 L80,96" stroke="#cbd5e1" stroke-width="5" ${L}/></g><g><path d="M6,70 C6,62 30,62 30,70 L30,86 C30,98 18,104 18,104 C18,104 6,98 6,86 Z" fill="${c}" ${L}/><path d="M18,70 L18,98 M9,82 L27,82" stroke="#f8fafc" stroke-width="4" stroke-linecap="round"/></g>`,
        sage: `<g class="rr-u__weapon"><path d="M84,40 L78,110" stroke="#7c4a1e" stroke-width="5" ${L}/><circle cx="84" cy="38" r="7" fill="#e9d5ff" ${L}/><circle cx="82" cy="36" r="2.4" fill="#fff"/></g>`,
        paladin: `<g class="rr-u__weapon"><path d="M82,30 L86,34 L82,90 L78,90 L76,34 Z" fill="#e2e8f0" ${L}/><path d="M70,88 L92,88" stroke="#fbbf24" stroke-width="5" ${L}/><path d="M80,90 L80,102" stroke="#7c2d12" stroke-width="5" ${L}/></g>`,
        artificer: `<g class="rr-u__weapon"><path d="M80,58 L80,100" stroke="#78716c" stroke-width="5" ${L}/><path d="M72,52 C72,44 88,44 88,52 L84,58 L76,58 Z" fill="#a8a29e" ${L}/></g>`,
        scholar: `<g class="rr-u__weapon"><rect x="72" y="74" width="20" height="24" rx="2" fill="${d}" ${L}/><path d="M75,79 L89,79 M75,85 L89,85 M75,91 L86,91" stroke="#e0f2fe" stroke-width="2"/></g>`,
        vanguard: `<g class="rr-u__weapon"><path d="M82,24 L82,110" stroke="#7c4a1e" stroke-width="4.5" ${L}/><path d="M82,24 L88,34 L76,34 Z" fill="#e2e8f0" ${L}/><path d="M82,38 L98,42 L82,50 Z" fill="${c}" ${L}/></g>`,
        nomad: `<g class="rr-u__weapon"><path d="M84,46 C86,42 90,42 88,48 L80,112" stroke="#8b5a2b" stroke-width="4.5" fill="none" ${L}/></g><rect x="22" y="82" width="14" height="14" rx="3" fill="#a16207" ${L}/>`,
        patron: `<g class="rr-u__weapon"><path d="M82,50 L80,106" stroke="#fbbf24" stroke-width="4.5" ${L}/><path d="M82,50 C74,42 74,34 80,34 C82,34 83,36 83,37 C83,36 84,34 86,34 C92,34 92,42 84,50 Z" fill="#fb7185" ${L}/></g>`,
        adventurer: `<g class="rr-u__weapon"><path d="M80,56 L84,60 L80,96 L76,96 L76,60 Z" fill="#e2e8f0" ${L}/><path d="M70,94 L88,94" stroke="#a16207" stroke-width="4.5" ${L}/></g>`
    };
    const trims = {
        guardian: `<path d="M30,60 C26,56 26,52 32,52 L40,56 Z M70,60 C74,56 74,52 68,52 L60,56 Z" fill="#cbd5e1" ${L}/>`,
        sage: '<path d="M40,66 l2,4 4,0 -3,3 1,4 -4,-2 -4,2 1,-4 -3,-3 4,0 Z M58,80 l1.5,3 3,0 -2.4,2 1,3 -3,-1.6 -3,1.6 1,-3 -2.4,-2 3,0 Z" fill="#fde68a"/>',
        paladin: `<path d="M44,60 L56,60 L56,96 L50,102 L44,96 Z" fill="#f8fafc" ${L}/><path d="M50,68 L50,90 M44,76 L56,76" stroke="${c}" stroke-width="3.4" stroke-linecap="round"/>`,
        artificer: `<path d="M38,64 L62,64 L64,104 L36,104 Z" fill="#a16207" ${L}/><circle cx="50" cy="78" r="5" fill="none" stroke="#fde68a" stroke-width="2.6"/>`,
        scholar: `<path d="M40,58 L50,70 L60,58" fill="#f8fafc" ${L}/>`,
        vanguard: '<path d="M50,66 c-3,0 -5,4 -3,8 c-4,-1 -6,3 -3,5 l6,0 l6,0 c3,-2 1,-6 -3,-5 c2,-4 0,-8 -3,-8 Z" fill="#fde68a"/>',
        nomad: `<path d="M30,60 C40,70 60,70 70,60 L72,66 C60,76 40,76 28,66 Z" fill="${d}" ${L}/>`,
        patron: '<path d="M50,82 C44,76 44,70 48,70 C49.5,70 50,71 50,72 C50,71 50.5,70 52,70 C56,70 56,76 50,82 Z" fill="#fff1f2"/>',
        adventurer: '<path d="M36,62 L64,96" stroke="#7c4a1e" stroke-width="4"/>'
    };
    return `${cape}${tunic()}${trims[sprite] || ''}${belt}${boots}${arm(33, -1)}${arm(67, 1)}${weapons[sprite] || weapons.adventurer}`;
}

/** The headgear over the face (same viewBox; drawn on top of the face). */
function gearSvg(sprite, c, d) {
    const gear = {
        guardian: `<path d="M24,36 C24,14 76,14 76,36 L72,38 C70,24 30,24 28,38 Z" fill="#cbd5e1" ${L}/><path d="M48,14 C46,4 58,0 64,6 C58,6 54,10 54,16 Z" fill="${c}" ${L}/>`,
        sage: `<path d="M22,30 C36,24 64,24 78,30 C70,34 30,34 22,30 Z" fill="${d}" ${L}/><path d="M30,28 L56,-8 C60,-10 62,-6 60,-2 L70,28 Z" fill="${c}" ${L}/><path d="M52,10 l2,4 4.4,.4 -3.4,3 1,4.4 -4,-2.4 -4,2.4 1,-4.4 -3.4,-3 4.4,-.4 Z" fill="#fde68a"/>`,
        paladin: `<path d="M26,36 C26,12 74,12 74,36 L70,30 C66,20 34,20 30,30 Z" fill="#e2e8f0" ${L}/><path d="M24,24 C14,18 12,8 14,4 C20,10 24,14 30,18 Z M76,24 C86,18 88,8 86,4 C80,10 76,14 70,18 Z" fill="#f8fafc" ${L}/><rect x="46" y="10" width="8" height="10" rx="2" fill="${c}" ${L}/>`,
        artificer: `<path d="M24,30 C34,26 66,26 76,30 L76,36 C66,32 34,32 24,36 Z" fill="#7c4a1e" ${L}/><circle cx="40" cy="28" r="8" fill="#fde68a" ${L}/><circle cx="60" cy="28" r="8" fill="#fde68a" ${L}/><circle cx="40" cy="28" r="4" fill="#38bdf8"/><circle cx="60" cy="28" r="4" fill="#38bdf8"/>`,
        scholar: `<path d="M28,24 L50,14 L72,24 L50,32 Z" fill="${d}" ${L}/><path d="M36,26 L36,34 C44,38 56,38 64,34 L64,26" fill="${c}" ${L}/><path d="M70,24 L74,40" stroke="#fde68a" stroke-width="3"/><circle cx="74" cy="41" r="2.6" fill="#fde68a"/>`,
        vanguard: `<path d="M26,30 C36,24 64,24 74,30 L74,36 C64,30 36,30 26,36 Z" fill="${c}" ${L}/><path d="M74,32 C84,30 88,36 90,42 C84,40 80,38 74,36 Z" fill="${c}" ${L}/><path d="M50,22 c-2.4,0 -4,3 -2.4,6 c-3,-.6 -4.6,2.4 -2.4,4 l4.8,0 l4.8,0 c2.2,-1.6 .6,-4.6 -2.4,-4 c1.6,-3 0,-6 -2.4,-6 Z" fill="#fde68a" ${L}/>`,
        nomad: `<path d="M20,46 C16,18 34,6 50,6 C66,6 84,18 80,46 L74,44 C74,24 64,16 50,16 C36,16 26,24 26,44 Z" fill="${c}" ${L}/>`,
        patron: `<path d="M28,26 C36,20 64,20 72,26 L70,30 C62,26 38,26 30,30 Z" fill="#fbbf24" ${L}/><path d="M50,24 C44,18 44,12 48,12 C49.5,12 50,13 50,14 C50,13 50.5,12 52,12 C56,12 56,18 50,24 Z" fill="#fb7185" ${L}/>`,
        adventurer: `<path d="M24,32 C28,16 72,16 76,32 C64,28 36,28 24,32 Z" fill="${d}" ${L}/><path d="M62,22 C72,8 84,8 88,10 C80,14 72,20 66,26 Z" fill="${c}" ${L}/>`
    };
    return gear[sprite] || gear.adventurer;
}

/** A tone for a hero without an avatar picture (stable per student). */
function toneFor(key) {
    const tones = ['#f97316', '#ec4899', '#8b5cf6', '#0ea5e9', '#10b981', '#eab308', '#ef4444', '#14b8a6'];
    let h = 0;
    for (const ch of String(key || '')) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
    return tones[h % tones.length];
}

/**
 * One hero standee: { id, name, avatar, heroClass }. The face is the student's own avatar (or their
 * initial on a coloured disc), dressed in the hero class's look. Fills its box (aspect 100:120).
 */
export function heroStandeeHtml(hero = {}) {
    const art = heroArt(hero.heroClass);
    const sprite = art === STAR_ART ? 'adventurer' : art.sprite;
    const c = art.color;
    const d = art.deep;
    const face = hero.avatar
        ? `<img src="${esc(hero.avatar)}" alt="" loading="lazy" decoding="async" draggable="false">`
        : `<b style="--tone:${toneFor(hero.id || hero.name)}">${esc(String(hero.name || '?').trim().charAt(0).toUpperCase())}</b>`;
    return `<span class="rrh rrh--${sprite}" style="--art:${c};--art-deep:${d}" data-hero="${esc(hero.id || '')}">
        <svg class="rrh__body" viewBox="0 0 100 120" aria-hidden="true" focusable="false"><ellipse cx="50" cy="116" rx="30" ry="4.4" fill="#0b0716" opacity=".3"/><g class="rr-u__body">${bodySvg(sprite, c, d)}</g></svg>
        <span class="rrh__face">${face}</span>
        <svg class="rrh__gear" viewBox="0 0 100 120" aria-hidden="true" focusable="false">${gearSvg(sprite, c, d)}</svg>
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
