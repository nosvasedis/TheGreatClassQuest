/**
 * Realm Raid cutscenes: which short film a class sees, and what it says. Pure; no DOM, no state.
 * The director is features/raidCutscenes.js, the player ui/modals/raidCutscene.js.
 * Covered by tests/raid-cutscene-core.test.mjs.
 *
 * Each class sees each moment of a raid once (its "occasions"), on the device it is taught on:
 * - herald     the week before: a guardian is coming (the date, the shard, the party)
 * - opening    the first time the class is chosen during the raid week: the whole story
 * - turnN      each new raid day after the first (the last playing day is the "final" turn)
 * - brace      the school has broken 40% of the shield (Eldhorn braces)
 * - strain     75% (Eldhorn strains)
 * - valor      the class broke its own shard
 * - victory    the shield broke (during the week or, for a class first seen after, in the aftermath)
 * - legendary  the school reached 120%
 * - held       the raid ended and the shield held: Eldhorn bows and says when he returns
 * Only the most important moment plays; everything else that was due is marked seen with it,
 * so a class never sits through two films in a row. Words follow the class's league (young, mid,
 * senior), like the Raid Hall's.
 */
import { RAID_LENGTH_DAYS, RAID_REWARDS, LEGENDARY_AT, dayKey, guardianMood, raidDayPlan, readDate } from './realmRaidCore.mjs';
import { classBand, wordTier, bossLine } from './realmRaidBattle.mjs';
import { heroBattle } from './realmRaidHeroes.mjs';

export const SEEN_PREFIX = 'gcq.raidScene.v1';

export function seenKey(raidId, classId) {
    return `${SEEN_PREFIX}.${raidId}.${classId}`;
}

const fmt = (n) => {
    const v = Math.round((Number(n) || 0) * 2) / 2;
    return v.toLocaleString('en-GB', { maximumFractionDigits: 1 });
};
const pctOf = (n) => Math.floor((Number(n) || 0) * 100);
/** "Star Foxes'" / "Little Owl's". */
const poss = (name) => (/s$/i.test(String(name)) ? `${name}'` : `${name}'s`);

/** The raid's rounds (one per weekday), from a raid view. */
function roundsOf(view) {
    return raidDayPlan(view.raid, view.rows.filter((r) => r.share > 0), view.tally?.byDay || {});
}

/** The number of the last raid day that has lessons (the "final turn"). */
export function lastPlayingTurn(view) {
    const playing = roundsOf(view).filter((r) => !r.rest);
    return playing.length ? playing[playing.length - 1].n : RAID_LENGTH_DAYS;
}

/**
 * Every film due for a class right now, most important first: [{ key, kind }].
 * `view` is features/realmRaid.js#buildRaidView. Returns [] when the class is not in the raid or
 * the raid is long over.
 */
export function dueCutscenes(view, classId) {
    if (!view?.raid || !classId) return [];
    const row = view.rows.find((r) => r.classId === classId);
    if (!row) return [];
    const { raid, status } = view;
    const due = [];
    if (raid.phase === 'herald') {
        due.push({ key: 'herald', kind: 'herald' });
        return due;
    }
    if (raid.phase === 'active') {
        if (status.legendary) due.push({ key: 'legendary', kind: 'legendary' });
        if (status.broken) due.push({ key: 'victory', kind: 'victory' });
        due.push({ key: 'opening', kind: 'opening' });
        if (row.valor) due.push({ key: 'valor', kind: 'valor' });
        const mood = guardianMood(status);
        if (!status.broken && mood === 'strain') due.push({ key: 'strain', kind: 'strain' });
        if (!status.broken && (mood === 'strain' || mood === 'brace')) due.push({ key: 'brace', kind: 'brace' });
        const n = raid.dayNumber;
        const today = roundsOf(view)[n - 1];
        if (n >= 2 && today && !today.rest) due.push({ key: `turn${n}`, kind: n === lastPlayingTurn(view) ? 'final' : 'turn' });
        return due;
    }
    if (raid.phase === 'aftermath') {
        if (status.legendary) due.push({ key: 'legendary', kind: 'legendary' });
        if (status.broken) due.push({ key: 'victory', kind: 'victory' });
        else due.push({ key: 'held', kind: 'held' });
    }
    return due;
}

/**
 * The film to play for a class: { key, kind, covers, fresh } or null. `seen` is the set of keys
 * the class has already seen. `covers` are every due key (all marked seen together); `fresh`
 * says the class never saw the opening (so a victory film tells the story from the start).
 */
export function pickCutscene(view, classId, seen = new Set()) {
    const due = dueCutscenes(view, classId).filter((d) => !seen.has(d.key));
    if (!due.length) return null;
    const first = due[0];
    const fresh = !seen.has('opening') && !seen.has('herald') && first.kind !== 'opening' && first.kind !== 'herald';
    return { key: first.key, kind: first.kind, covers: due.map((d) => d.key), fresh };
}

/** Reads a seen list kept as JSON ("[\"opening\",\"turn2\"]"); bad data reads as nothing seen. */
export function parseSeen(text) {
    try {
        const list = JSON.parse(text || '[]');
        return new Set(Array.isArray(list) ? list.filter((k) => typeof k === 'string') : []);
    } catch {
        return new Set();
    }
}

const WEEKDAY = (d) => readDate(d)?.toLocaleDateString('en-GB', { weekday: 'long' }) || '';
const SHORT_DATE = (d) => readDate(d)?.toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' }) || '';

/** How many heroes stand in the class's band on the field (the names card shows every one). */
export const BAND_SIZE = 5;

/**
 * The heroes at the front of the class's band: most raid stars first, then A to Z. They stand as
 * their own avatars with their class's tool, like in the Raid Hall.
 */
export function frontHeroes(names = [], max = BAND_SIZE) {
    return [...names]
        .sort((a, b) => (Number(b.stars) || 0) - (Number(a.stars) || 0) || String(a.name).localeCompare(String(b.name)))
        .slice(0, max);
}

/**
 * The class's last raid day of strikes, hero by hero (weakest first, like the Raid Hall's
 * spotlight), for the films' "strikes" card: { when, total, heroes: [{ id, name, avatar,
 * heroClass, stars, move, ultimate }] }, or null before anyone struck.
 */
export function lastStrikes(view, classId, names = [], now = new Date()) {
    const byId = Object.fromEntries(names.filter((n) => n.id).map((n) => [n.id, n]));
    const battle = heroBattle(view, classId, { today: now, heroes: byId });
    if (!battle?.allTurns?.length) return null;
    return {
        when: battle.when,
        isToday: battle.isToday,
        total: battle.total,
        heroes: battle.allTurns.map((t) => ({ id: t.studentId, name: t.name, avatar: t.avatar, heroClass: t.heroClass, stars: t.stars, move: t.move, icon: t.art?.icon || '⭐', ultimate: t.ultimate }))
    };
}

/**
 * Everything a film needs to know about the class and the school. `names` are every hero of the
 * class ({ id, name, avatar, heroClass, stars }), all of them shown; `next` the raid after this one.
 */
export function cutsceneContext(view, classId, { names = [], now = new Date(), next = null, fresh = false } = {}) {
    const { raid, status } = view;
    const row = view.rows.find((r) => r.classId === classId) || {};
    const season = raid.season;
    const rounds = roundsOf(view);
    const today = dayKey(now);
    const inRaid = view.rows.filter((r) => r.share > 0 || r.stars > 0);
    const band = classBand(row).map(({ art, count }) => ({ icon: art.icon, art: art.art, heroClass: art.heroClass || 'Adventurer', color: art.color, deep: art.deep, sprite: art.sprite, count }));
    return {
        tier: wordTier(row.league),
        season: { id: season.id, name: season.name, guardian: season.guardian, title: season.title, emoji: season.emoji, arrives: season.arrives, returns: season.returns, coat: season.coat },
        phase: raid.phase,
        today: now,
        day: raid.dayNumber || 0,
        turns: RAID_LENGTH_DAYS,
        lastTurn: lastPlayingTurn(view),
        daysToStart: raid.daysToStart || 0,
        start: raid.start,
        end: raid.end,
        week: rounds.map((r) => ({ n: r.n, label: r.date.toLocaleDateString('en-GB', { weekday: 'short' }), date: r.date, rest: r.rest, when: r.key < today ? 'past' : r.key === today ? 'now' : 'next', cleared: r.cleared })),
        cls: {
            id: classId,
            name: row.name || 'Our class',
            logo: row.logo || '📚',
            league: row.league || '',
            share: Number(row.share) || 0,
            stars: Number(row.stars) || 0,
            valor: Boolean(row.valor),
            pct: Number(row.pct) || 0,
            heroes: Number(row.heroes) || names.length,
            lessonToday: (row.lessonDates || []).includes(today),
            nextLesson: row.nextLesson || null,
            band,
            front: frontHeroes(names).map((n) => ({ id: n.id || '', name: n.name, avatar: n.avatar || '', heroClass: n.heroClass || '', stars: Number(n.stars) || 0 }))
        },
        strikes: lastStrikes(view, classId, names, now),
        school: {
            classes: inRaid.length,
            heroes: inRaid.reduce((sum, r) => sum + (Number(r.heroes) || 0), 0),
            pct: status.hp ? status.dealt / status.hp : 0,
            dealt: status.dealt,
            hp: status.hp,
            broken: Boolean(status.broken),
            legendary: Boolean(status.legendary),
            mood: guardianMood(status)
        },
        names: names.map((n) => ({ id: n.id || '', name: n.name, avatar: n.avatar || '', heroClass: n.heroClass || '', stars: Number(n.stars) || 0 })),
        next: next ? { name: next.season?.name || '', start: next.start } : null,
        fresh
    };
}

// ─── The films ───────────────────────────────────────────────────────────────
// A film is a list of beats: { shot, who, text, card, fx, sting, bed, end }.
// shot   where the camera looks: sky | far | wide | guardian | shield | shard | party | clash | farewell
// who    narrator | guardian | class (the subtitle's speaker)
// card   an overlay: { type: title | shard | names | road | stakes | meter | spoils, ... }
// fx     actor cues: arrive, silhouette, shards, focus, march, crack1, crack2, shatter, bow, crown,
//        flash, shake, cheer, leave, clash
// sting  a one-off sound; bed  the music under the beat (both from ui/modals/raidCutscene.js)

const OPENERS = {
    winter: {
        young: 'Look! Snow on the mountains… Something is coming!',
        mid: 'Snow falls on the Realm. Something stirs on the frozen peaks…',
        senior: 'A hush falls over the Realm. High on the frozen peaks, an old guardian wakes.'
    },
    carnival: {
        young: 'Listen! Drums and music… Something is coming!',
        mid: 'Lanterns glow and drums beat. Someone is dancing towards the Realm…',
        senior: 'Lanterns sway and drums roll. Behind the masks, a guardian draws near.'
    },
    summer: {
        young: 'Look! The sun is so bright… Something is coming!',
        mid: 'The fields shine gold in the summer sun. Someone walks out of the light…',
        senior: 'The last days of the year glow gold. Out of the fields walks an old friend.'
    }
};

const PLACES = { winter: 'the frozen peaks', carnival: 'the lantern road', summer: 'the golden fields' };

function sayer(tier) {
    return (young, mid, senior = mid) => (tier === 'young' ? young : tier === 'senior' ? senior : mid);
}

function guardianSays(ctx, extra = {}) {
    const said = bossLine({
        phase: extra.phase || ctx.phase,
        mood: extra.mood || ctx.school.mood,
        broken: extra.broken ?? ctx.school.broken,
        legendary: extra.legendary ?? ctx.school.legendary,
        guardian: ctx.season.guardian,
        tier: ctx.tier
    });
    return said.replace(/^[^:]+:\s*/, '').replace(/^“|”$/g, '');
}

function namesCard(ctx, { lit = false } = {}) {
    return { type: 'names', logo: ctx.cls.logo, title: ctx.cls.name, names: ctx.names, lit };
}

/** The class's last day of strikes: every hero who struck, one by one, with their class move. */
function strikesCard(ctx) {
    const st = ctx.strikes;
    return { type: 'strikes', logo: ctx.cls.logo, title: ctx.cls.name, when: st.when, total: st.total, heroes: st.heroes };
}

/** The beat that shows the class's last strikes (null when nobody has struck yet). */
function strikesBeat(ctx, fx = ['march']) {
    const st = ctx.strikes;
    if (!st?.heroes?.length) return null;
    const say = sayer(ctx.tier);
    const n = st.heroes.length;
    const heroes = `${n} ${n === 1 ? 'hero' : 'heroes'}`;
    const top = st.heroes.at(-1);
    const ult = st.heroes.filter((h) => h.ultimate).length;
    const star = (v) => `${fmt(v)} ${v === 1 ? 'star' : 'stars'}`;
    const extra = ult > 1
        ? say(` ${ult} super moves!`, ` ${ult} heroes even used their ultimate!`, ` ${ult} of them closed with an ultimate.`)
        : ult
        ? say(` ${top.name} used a super move!`, ` ${top.name} even used an ultimate: ${top.move}!`, ` ${top.name} closed with an ultimate: ${top.move}.`)
        : '';
    return {
        shot: 'party',
        who: 'narrator',
        fx: [...fx, 'spot'],
        card: strikesCard(ctx),
        text: say(`${heroes} hit the shield ${st.when}! ${star(st.total)}!`, `${heroes} stepped into the spotlight ${st.when}: ${star(st.total)} of light!`, `${heroes} struck ${st.when}, each with their own move: ${star(st.total)}.`) + extra
    };
}

function titleCard(kicker, big, sub = '') {
    return { type: 'title', kicker, big, sub };
}

function stakesCard(ctx) {
    const r = RAID_REWARDS;
    const say = sayer(ctx.tier);
    return {
        type: 'stakes',
        items: [
            { icon: '✨', big: say('Our piece', 'Your shard', 'Your shard'), small: `+${r.valorGold} Gold each`, gold: true },
            { icon: '🛡️', big: say('The whole shield', 'The whole shield', 'Victory'), small: `+${r.victoryGold} Gold each · +5% map · a treasure`, gold: true },
            { icon: '👑', big: 'Legendary', small: `${Math.round(LEGENDARY_AT * 100)}% · +${r.legendaryGold} Gold more`, gold: true }
        ],
        foot: say('Nobody loses anything!', 'Nothing is ever taken away.', 'Nothing is ever taken away.')
    };
}

function spoilsCard(ctx, { victory = true, legendary = false } = {}) {
    const r = RAID_REWARDS;
    const items = [];
    if (victory) {
        items.push({ icon: 'gold', big: `+${r.victoryGold}`, small: 'Gold for every hero' });
        items.push({ icon: '🗺️', big: '+5%', small: 'on your Team Quest map' });
        items.push({ icon: '🎁', big: 'Treasure', small: 'for your Raid Hero' });
    }
    if (legendary) {
        items.push({ icon: 'gold', big: `+${r.legendaryGold}`, small: 'more Gold for every hero' });
        items.push({ icon: '👑', big: '+2.5%', small: 'another map step' });
    }
    if (ctx.cls.valor) items.push({ icon: '✨', big: `+${r.valorGold}`, small: `${poss(ctx.cls.name)} shard` });
    return { type: 'spoils', items };
}

function prologue(ctx) {
    const say = sayer(ctx.tier);
    const s = ctx.season;
    return {
        shot: 'sky',
        who: 'narrator',
        card: titleCard('Realm Raid', s.name, say('The whole school, one party', `${ctx.school.classes} classes · one party`)),
        text: say(`This week the whole school played a big game against ${s.guardian}!`,
            `This week, every class in the school fought ${s.guardian}, ${s.title.split(', ')[1] || 'the Realm Guardian'}.`,
            `This week the whole school stood against ${s.title}.`),
        bed: 'herald'
    };
}

function openingFilm(ctx) {
    const say = sayer(ctx.tier);
    const s = ctx.season;
    const c = ctx.cls;
    const n = ctx.school.classes;
    const pct = pctOf(ctx.school.pct);
    const beats = [];
    beats.push({
        shot: 'sky',
        who: 'narrator',
        bed: 'herald',
        card: titleCard('Realm Raid', s.name, say('Monday to Friday · the whole school!', 'Monday to Friday · the whole school', 'One week · the whole school')),
        text: OPENERS[s.id]?.[ctx.tier] || OPENERS.winter.mid
    });
    beats.push({
        shot: 'guardian',
        who: 'guardian',
        fx: ['arrive'],
        sting: 'appear',
        bed: 'theme',
        text: say(`Hello, heroes! I am ${s.guardian}!`, `I am ${s.title}!`, `I am ${s.title}. Once a term, I come to test this school.`)
    });
    beats.push({
        shot: 'shield',
        who: 'guardian',
        fx: ['shards'],
        text: say(`This is my magic shield. It has a piece for every class: ${n} classes!`,
            `My shield has ${n} shards: one for every class in your school. You are ONE party!`,
            `My shield is forged from ${n} shards, one for every class. ${n} classes, ${ctx.school.heroes} heroes, one party.`)
    });
    beats.push({
        shot: 'shard',
        who: 'narrator',
        fx: ['focus'],
        card: { type: 'shard', logo: c.logo, title: c.name, share: c.share, stars: c.stars },
        text: c.share > 0
            ? say(`This piece is ${poss(c.name)}! ${fmt(c.share)} stars will break it!`, `This shard belongs to ${c.name}. ${fmt(c.share)} stars will break it.`, `This shard is ${poss(c.name)}: ${fmt(c.share)} stars will shatter it.`)
            : say(`${c.name} has no lesson in the raid this week, but every star still helps!`, `${c.name} has no raid lessons this week, but every star you earn still helps the school.`, `${c.name} has no raid lessons this week; any star you earn still strikes.`)
    });
    beats.push({
        shot: 'party',
        who: 'narrator',
        fx: ['march'],
        card: namesCard(ctx),
        text: say('Every star you get this week is a magic hit! Good work, kind words, teamwork… everything!',
            'Every star you earn this week, in any lesson, strikes the shield: respect, teamwork, creativity, trials, games… In the Raid Hall, every hero gets their own turn!',
            `Every star you earn in any lesson strikes the shield. In the Raid Hall, each hero steps into the spotlight alone and strikes with their own hero class's move.`)
    });
    beats.push({
        shot: 'wide',
        who: 'narrator',
        card: { type: 'road', week: ctx.week, day: ctx.day },
        text: ctx.day <= 1
            ? say('Five days, five turns. Today is turn 1!', 'Five turns, Monday to Friday. Today is turn 1!', 'Five turns, Monday to Friday. Turn 1 begins today.')
            : ctx.day === ctx.lastTurn
                ? say(`The battle started on Monday! The school hit ${pct}% already. Today is the LAST turn!`, `The battle began on Monday and the school has struck ${pct}% of the shield. Today is the final turn!`, `The raid began on Monday; ${pct}% of the shield has already fallen. Today is the final turn.`)
                : say(`The battle started on Monday! The school hit ${pct}% already. Today is turn ${ctx.day}!`, `The battle began on Monday: the school has already struck ${pct}% of the shield. Today is turn ${ctx.day}.`, `The raid began on Monday; ${pct}% of the shield has already fallen. Turn ${ctx.day} of ${ctx.turns}.`)
    });
    beats.push({
        shot: 'wide',
        who: 'narrator',
        card: stakesCard(ctx),
        text: say('Break it together and everyone wins Gold and treasure!',
            `Break your shard: +${RAID_REWARDS.valorGold} Gold each. Break the whole shield together: +${RAID_REWARDS.victoryGold} Gold each, a Team Quest step and a treasure for your Raid Hero!`,
            `Your shard: +${RAID_REWARDS.valorGold} Gold each. The whole shield: +${RAID_REWARDS.victoryGold} Gold each, a step on your map and a festival treasure for your Raid Hero.`)
    });
    beats.push({
        shot: 'clash',
        who: 'guardian',
        fx: ['clash'],
        sting: 'fight',
        card: titleCard(ctx.day <= 1 ? 'Turn 1' : `Turn ${ctx.day}`, say("Let's go!", 'FIGHT!', 'Let the raid begin!')),
        text: guardianSays(ctx),
        end: true
    });
    return beats;
}

function turnFilm(ctx, { final = false } = {}) {
    const say = sayer(ctx.tier);
    const c = ctx.cls;
    const pct = pctOf(ctx.school.pct);
    const weekday = WEEKDAY(ctx.today || new Date());
    const toGo = Math.max(0, c.share - c.stars);
    const beats = [];
    beats.push({
        shot: 'wide',
        who: 'narrator',
        sting: 'turn',
        bed: 'theme',
        card: titleCard(weekday, final ? say('Last turn!', 'Final turn!', 'The final turn') : `Turn ${ctx.day}`, final ? '' : `of ${ctx.turns}`),
        text: final
            ? say('Last turn! Today is the big day!', 'The final turn! Every star counts today.', 'The final turn. Everything comes down to today.')
            : say(`Turn ${ctx.day}! Good morning, heroes!`, `Turn ${ctx.day} of ${ctx.turns}. The battle goes on!`, `Turn ${ctx.day} of ${ctx.turns}. The raid continues.`)
    });
    beats.push({
        shot: 'shield',
        who: 'narrator',
        card: { type: 'meter', pct: ctx.school.pct, label: say('Shield broken', 'Shield broken', 'Shield fallen') },
        text: ctx.school.dealt > 0
            ? say(`The school hit the shield with ${fmt(ctx.school.dealt)} stars! That's ${pct}%!`, `So far the school has struck ${fmt(ctx.school.dealt)} stars: ${pct}% of the shield is gone.`, `${fmt(ctx.school.dealt)} stars so far: ${pct}% of the shield has fallen.`)
            : say('The shield is still strong. Time to hit it!', 'The shield is still whole. Time to strike!', 'The shield is untouched. Time to strike.')
    });
    let line;
    if (c.valor) line = say(`${poss(c.name)} piece is already broken! Now help the others!`, `${poss(c.name)} shard is already broken. Every extra star helps the whole school!`, `${poss(c.name)} shard has fallen. Every extra star now carries the school.`);
    else if (!c.share) line = say(`${c.name} has no raid lesson, but every star helps!`, `${c.name} has no raid lessons, but every star you earn still helps.`, `${c.name} has no raid lessons; every star still strikes.`);
    else if (c.lessonToday) line = say(`${c.name}, it's your turn! ${fmt(toGo)} more stars to break our piece!`, `${c.name} is in battle today: ${fmt(toGo)} more stars to break your shard!`, `${c.name} takes the field today: ${fmt(toGo)} stars stand between you and your shard.`);
    else line = say(`No raid lesson for ${c.name} today. The others fight on!`, `No raid lesson for ${c.name} today, but the school fights on.${c.nextLesson ? ` Your next turn: ${WEEKDAY(c.nextLesson)}.` : ''}`, `${c.name} rests today while the school fights on.${c.nextLesson ? ` Your next turn: ${WEEKDAY(c.nextLesson)}.` : ''}`);
    const struck = strikesBeat(ctx);
    if (struck) beats.push(struck);
    beats.push({ shot: 'party', who: 'narrator', fx: ['march'], card: namesCard(ctx), text: line });
    beats.push({ shot: 'guardian', who: 'guardian', fx: ['arrive'], text: guardianSays(ctx), end: true });
    return beats;
}

function crackFilm(ctx, { strain = false } = {}) {
    const say = sayer(ctx.tier);
    const pct = pctOf(ctx.school.pct);
    return [
        {
            shot: 'shield',
            who: 'narrator',
            fx: ['arrive', strain ? 'crack2' : 'crack1', 'shake'],
            sting: 'crack',
            bed: 'theme',
            card: titleCard('Realm Raid', strain ? say('Almost broken!', 'The shield is breaking!', 'The shield is failing') : say('Crack!', 'The shield is cracking!', 'The shield cracks'), `${pct}%`),
            text: strain
                ? say(`Look! Big cracks! ${pct}%! Almost there!`, `${pct}% of the shield is gone. It's breaking apart!`, `${pct}% of the shield has fallen. It will not hold for long.`)
                : say(`Look! The shield is cracking! ${pct}%!`, `${pct}% of the shield is gone. It's cracking!`, `${pct}% of the shield has fallen. Cracks are spreading.`)
        },
        { shot: 'guardian', who: 'guardian', fx: ['arrive'], text: guardianSays(ctx, { mood: strain ? 'strain' : 'brace' }) },
        strikesBeat(ctx),
        {
            shot: 'party',
            who: 'narrator',
            fx: ['march', 'cheer'],
            card: namesCard(ctx, { lit: true }),
            text: strain
                ? say(`Just a little more, ${ctx.cls.name}!`, `Just a little more, ${ctx.cls.name}! The whole school is nearly there.`, `One last push, ${ctx.cls.name}. The school is nearly through.`)
                : say(`Keep going, ${ctx.cls.name}!`, `Keep the stars coming, ${ctx.cls.name}!`, `Keep up the pressure, ${ctx.cls.name}.`),
            end: true
        }
    ].filter(Boolean);
}

function valorFilm(ctx) {
    const say = sayer(ctx.tier);
    const c = ctx.cls;
    return [
        {
            shot: 'shard',
            who: 'narrator',
            fx: ['arrive', 'shards', 'focus', 'flash'],
            sting: 'valor',
            bed: 'theme',
            card: titleCard(c.name, say('We did it!', 'Shard broken!', 'Shard shattered'), `${fmt(c.stars)} ★`),
            text: say(`${c.name} broke our piece of the shield! WOW!`, `${c.name} broke its own shard with ${fmt(c.stars)} stars!`, `${c.name} has shattered its own shard: ${fmt(c.stars)} stars.`)
        },
        {
            shot: 'party',
            who: 'narrator',
            fx: ['march', 'cheer'],
            card: namesCard(ctx, { lit: true }),
            text: say(`+${RAID_REWARDS.valorGold} Gold for every hero!`, `Valor! +${RAID_REWARDS.valorGold} Gold for every hero, whatever happens now!`, `Valor: +${RAID_REWARDS.valorGold} Gold for every hero, earned and kept.`)
        },
        {
            shot: 'guardian',
            who: 'guardian',
            fx: ['arrive'],
            text: ctx.school.broken ? guardianSays(ctx) : say('So strong! Now help the others!', 'Strong! But my shield still stands. Help your friends!', 'Impressive. But my shield still stands.'),
            end: true
        }
    ];
}

function victoryFilm(ctx, { legendary = false, alsoVictory = true } = {}) {
    const say = sayer(ctx.tier);
    const c = ctx.cls;
    const pct = pctOf(ctx.school.pct);
    const over = ctx.phase !== 'active';
    const beats = [];
    if (ctx.fresh) beats.push(prologue(ctx));
    if (alsoVictory) {
        beats.push({
            shot: 'shield',
            who: 'narrator',
            fx: ['arrive', 'crack2', 'shake'],
            sting: 'crack',
            bed: ctx.fresh ? undefined : 'theme',
            text: say('The shield is shaking… the last stars are coming!', 'The last stars fly at the shield…', 'The final strikes land…')
        });
        beats.push({
            shot: 'wide',
            who: 'narrator',
            fx: ['shatter', 'flash', 'shake'],
            sting: 'shatter',
            bed: 'farewell',
            card: titleCard(ctx.season.name, 'VICTORY!', say('The shield is broken!', 'The shield is broken!', 'The shield is shattered')),
            text: say(`CRASH! The shield is broken! ${ctx.school.classes} classes did it together!`, `The shield shatters! ${ctx.school.classes} classes, one party, one victory!`, `The shield shatters. ${ctx.school.classes} classes broke it together.`)
        });
        beats.push({ shot: 'guardian', who: 'guardian', fx: ['bow'], text: say('You won! Well done, heroes!', 'I bow to you, heroes!', 'Well fought. I bow to this school.') });
    } else {
        beats.push({ shot: 'wide', who: 'narrator', fx: ['shatter', 'bow'], bed: 'theme', text: say('The shield is broken… but the stars keep coming!', 'The shield is already broken, and the stars keep coming!', 'The shield is broken, yet the stars keep falling.') });
    }
    if (legendary) {
        beats.push({
            shot: 'clash',
            who: 'narrator',
            fx: ['shatter', 'bow', 'crown', 'flash'],
            sting: 'crown',
            bed: 'farewell',
            card: titleCard(ctx.season.name, 'LEGENDARY!', `${pct}%`),
            text: say(`LEGENDARY! The school hit ${pct}%! A golden crown!`, `${pct}%! The school went past the whole shield: LEGENDARY!`, `${pct}% of the shield. A Legendary victory.`)
        });
        beats.push({ shot: 'guardian', who: 'guardian', fx: ['bow', 'crown'], text: guardianSays(ctx, { legendary: true, broken: true }) });
    }
    beats.push({
        shot: 'wide',
        who: 'narrator',
        fx: ['shatter', 'bow', ...(legendary ? ['crown'] : [])],
        card: spoilsCard(ctx, { victory: alsoVictory, legendary }),
        text: legendary && !alsoVictory
            ? say(`${RAID_REWARDS.legendaryGold} more Gold for everyone! And another map step!`, `Legendary spoils: +${RAID_REWARDS.legendaryGold} Gold more for every hero and another 2.5% step on your map!`, `Legendary spoils: +${RAID_REWARDS.legendaryGold} Gold more for every hero and another step on your map.`)
            : say(`Everyone gets ${RAID_REWARDS.victoryGold} Gold! And a treasure for our Raid Hero!`, `Victory spoils: +${RAID_REWARDS.victoryGold} Gold for every hero, a 5% step on your map and a festival treasure for your Raid Hero!`, `The spoils: +${RAID_REWARDS.victoryGold} Gold for every hero, a 5% step on your map, and a festival treasure for your Raid Hero.`)
    });
    let thanks = say(`${c.name} hit the shield with ${fmt(c.stars)} stars. Thank you, heroes!`, `${c.name} struck ${fmt(c.stars)} stars. Thank you, heroes!`, `${c.name} struck ${fmt(c.stars)} stars. Well fought, every one of you.`);
    if (!over && !legendary) thanks += say(' Can we get to Legendary?', ` Can the school reach Legendary? ${Math.round(LEGENDARY_AT * 100)}%!`, ` Next: Legendary, at ${Math.round(LEGENDARY_AT * 100)}%.`);
    beats.push({ shot: 'party', who: 'narrator', fx: ['shatter', 'bow', 'march', 'cheer', ...(legendary ? ['crown'] : [])], card: namesCard(ctx, { lit: true }), text: thanks, end: true });
    return beats;
}

function heldFilm(ctx) {
    const say = sayer(ctx.tier);
    const c = ctx.cls;
    const s = ctx.season;
    const pct = pctOf(ctx.school.pct);
    const when = ctx.next?.start ? readDate(ctx.next.start)?.toLocaleDateString('en-GB', { day: 'numeric', month: 'long' }) : '';
    const back = when ? ` ${say(`See you on ${when}!`, `See you in the week of ${when}.`, `The week of ${when}.`)}` : '';
    return [
        {
            shot: 'wide',
            who: 'narrator',
            fx: ['arrive', 'bow'],
            bed: 'farewell',
            card: titleCard(s.name, say('Good try!', 'The shield held', 'The shield held'), `${pct}%`),
            text: say(`The shield did not break this time… but we hit ${pct}% of it!`, `The shield held this time, but the school struck ${pct}% of it!`, `The shield held, but ${pct}% of it fell to this school.`)
        },
        { shot: 'guardian', who: 'guardian', fx: ['arrive', 'bow'], text: say('Good try! You were great!', 'You fought well. Nothing is lost!', 'Well fought. Nothing is lost; only practised.') },
        {
            shot: 'party',
            who: 'narrator',
            fx: ['arrive', 'bow', 'march'],
            card: namesCard(ctx, { lit: true }),
            text: c.valor
                ? say(`${c.name} broke our own piece! +${RAID_REWARDS.valorGold} Gold for every hero!`, `${c.name} broke its own shard: +${RAID_REWARDS.valorGold} Gold for every hero!`, `${c.name} shattered its own shard: +${RAID_REWARDS.valorGold} Gold for every hero.`)
                : say(`${c.name} hit the shield with ${fmt(c.stars)} stars!`, `${c.name} struck ${fmt(c.stars)} stars. Thank you, heroes!`, `${c.name} struck ${fmt(c.stars)} stars.`)
        },
        {
            shot: 'farewell',
            who: 'narrator',
            fx: ['arrive', 'bow', 'leave'],
            text: say(`Bye bye, ${s.guardian}! He will come back ${s.returns}.${back}`, `${s.guardian} bows and goes home. He will return ${s.returns}.${back}`, `${s.guardian} bows and withdraws. He returns ${s.returns}.${back}`),
            end: true
        }
    ];
}

function heraldFilm(ctx) {
    const say = sayer(ctx.tier);
    const s = ctx.season;
    const d = ctx.daysToStart;
    const days = `${d} ${d === 1 ? 'day' : 'days'}`;
    const start = SHORT_DATE(ctx.start);
    const end = SHORT_DATE(ctx.end);
    return [
        {
            shot: 'far',
            who: 'narrator',
            fx: ['silhouette'],
            bed: 'herald',
            card: titleCard('Realm Raid', say('A boss is coming!', 'A guardian approaches', 'A guardian approaches'), d === 1 ? 'tomorrow' : `in ${days}`),
            text: say('Shh… look at the mountains! Someone BIG is coming!', `Far away, on ${PLACES[s.id] || 'the horizon'}, a great shape is moving…`, `On ${PLACES[s.id] || 'the horizon'}, something old is stirring.`)
        },
        {
            shot: 'guardian',
            who: 'guardian',
            fx: ['silhouette'],
            text: say(`${d === 1 ? 'Tomorrow' : `In ${days}`} I will come! Get ready!`, `${d === 1 ? 'Tomorrow' : `In ${days}`} I arrive. Bring your stars!`, `${d === 1 ? 'Tomorrow' : `In ${days}`} I will test this school. Prove your English.`)
        },
        {
            shot: 'wide',
            who: 'narrator',
            fx: ['silhouette'],
            card: { type: 'road', week: ctx.week, day: 0 },
            text: say(`${start}: the boss battle starts! Five days!`, `The raid runs from ${start} to ${end}. Every star in every lesson will strike!`, `From ${start} to ${end}, every star earned in any lesson will strike.`)
        },
        {
            shot: 'party',
            who: 'narrator',
            fx: ['silhouette', 'march'],
            card: namesCard(ctx),
            text: say(`${ctx.cls.name}, get ready, heroes!`, `${ctx.cls.name} will march with ${Math.max(0, ctx.school.classes - 1)} other classes. Get ready, heroes!`, `${ctx.cls.name} will stand with ${Math.max(0, ctx.school.classes - 1)} other classes. Be ready.`),
            end: true
        }
    ];
}

/**
 * The film for a kind: { kind, title, beats }. `ctx` from cutsceneContext. `covers` (keys marked
 * seen with it) lets a legendary film also tell the victory when the class missed it.
 */
export function cutsceneScript(kind, ctx, { covers = [] } = {}) {
    let beats;
    if (kind === 'opening') beats = openingFilm(ctx);
    else if (kind === 'turn' || kind === 'final') beats = turnFilm(ctx, { final: kind === 'final' });
    else if (kind === 'brace' || kind === 'strain') beats = crackFilm(ctx, { strain: kind === 'strain' });
    else if (kind === 'valor') beats = valorFilm(ctx);
    else if (kind === 'victory') beats = victoryFilm(ctx);
    else if (kind === 'legendary') beats = victoryFilm(ctx, { legendary: true, alsoVictory: covers.includes('victory') });
    else if (kind === 'held') beats = heldFilm(ctx);
    else if (kind === 'herald') beats = heraldFilm(ctx);
    else beats = [];
    if (beats.length) beats[beats.length - 1].end = true;
    return { kind, title: `${ctx.season.name}: ${kind}`, beats };
}

/** Every word a film shows, for the gentle-words test. */
export function scriptWords(script) {
    return script.beats.flatMap((b) => [b.text, b.card?.big, b.card?.sub, b.card?.kicker, b.card?.foot, ...(b.card?.items || []).flatMap((i) => [i.big, i.small]), ...(b.card?.heroes || []).flatMap((h) => [h.name, h.move])]).filter(Boolean).join(' ');
}
