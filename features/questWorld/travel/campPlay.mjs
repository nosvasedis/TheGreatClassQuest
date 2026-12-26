/**
 * What the children of a class do together round their fire. One little happening follows another: two chat, somebody
 * tells a story and the others gasp, a hero shows what its class can do, a guild cheers, all sing and sway. Who takes
 * part and how depends on who is there: Hero Class, guild, mood, the hero's own power, the hour and the weather.
 * Everything follows from the clock and the camp's seed, so nothing has to be remembered. Pure.
 *
 * `kids` = [{ id, seed, x, calling, guild, mood, power, colour, holds }] from left to right (x: place across, fire = 0).
 * `at(t)` → { beat, kids: [{ acts, face, gaze, talk, sign, dx, dy }], fire: { flare, ember }, bits: [{ kind, … }] }.
 */
import { seeded } from '../land/meshKit.mjs';

const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const during = (s, from, to) => s >= from && s < to;
export const GUILD_COLOURS = Object.freeze({ dragon_flame: '#ff6a4a', grizzly_might: '#ffa24a', owl_wisdom: '#6aa6ff', phoenix_rising: '#ff7ab8' });

/** What a hero of each class shows the others, and how it is while nothing happens. */
export const CLASS_WAYS = Object.freeze({
    guardian: { show: ['stomp', 'proud'], face: 'fierce', bit: 'shield', colour: '#6fe09a', sign: 'shield', idle: ['proud', 'look', 'nod'] },
    sage: { show: ['raise', 'power'], face: 'wow', bit: 'orbit', colour: '#c79bff', sign: 'moon', idle: ['look', 'nod', 'explain'] },
    paladin: { show: ['proud', 'raise'], face: 'fierce', bit: 'beam', colour: '#ffe08a', sign: 'sun', idle: ['proud', 'wave', 'nod'] },
    artificer: { show: ['explain', 'cheer'], face: 'rest', bit: 'sparks', colour: '#ffb45a', sign: 'gear', idle: ['explain', 'hop', 'nod'] },
    scholar: { show: ['explain', 'bow'], face: 'rest', bit: 'pages', colour: '#8fe0ff', sign: 'book', idle: ['nod', 'look', 'explain'] },
    vanguard: { show: ['roar', 'spin'], face: 'fierce', bit: 'whirl', colour: '#5fe0cf', sign: 'flag', idle: ['hop', 'stomp', 'proud'] },
    nomad: { show: ['point', 'dance'], face: 'joy', bit: 'leaves', colour: '#e8c078', sign: 'compass', idle: ['look', 'point', 'warm'] },
    patron: { show: ['bow', 'raise'], face: 'joy', bit: 'hearts', colour: '#ff9ab8', sign: 'heart', idle: ['wave', 'nod', 'lean'] }
});
/** How a mood colours the quiet moments. */
const MOOD_WAYS = { happy: ['wave', 'hop'], excited: ['hop', 'cheer'], laughing: ['giggle', 'laugh'], brave: ['proud'], proud: ['proud'], calm: ['warm', 'nod'], kind: ['lean', 'wave'], curious: ['look', 'point'], thoughtful: ['nod', 'look'], cheeky: ['whisper', 'giggle'], silly: ['dance', 'giggle'], surprised: ['startle', 'look'], shy: ['warm', 'nod'], sleepy: ['sleep', 'warm'], grumpy: ['stomp', 'warm'], touched: ['warm', 'lean'] };
const MOOD_FACE = { shy: 'tender', touched: 'tender' };
const MERRY = new Set(['wave', 'cheer', 'hop', 'giggle', 'laugh', 'dance', 'spin', 'five', 'raise', 'sway']);
export const faceFor = (act) => (MERRY.has(act) || act === 'power' || act === 'clap' ? 'joy' : act === 'roar' || act === 'stomp' ? 'fierce' : act === 'startle' ? 'wow' : act === 'sleep' ? 'blink' : 'rest');
const TALES = ['dragon', 'castle', 'moon', 'star', 'tree', 'crown'];
const TOPICS = ['star', 'sun', 'moon', 'heart', 'note', 'castle', 'cake', 'dragon', 'tent', 'book', 'crown', 'tree'];

const toward = (from, x) => clamp((x - from) / 2.6, -1, 1);
const act = (name, s, long, side = 1) => ({ act: name, s, long, side });

/** One beat: how long, who (indices into the kids; null = it cannot be now), and what each does `s` seconds into it. */
export const BEATS = Object.freeze({
    chat: {
        long: 9, weight: 3, cast(kids, r) { if (kids.length < 2) return null; const a = Math.floor(r() * (kids.length - 1)); return { pair: r() < 0.5 ? [a, a + 1] : [a + 1, a], topics: [TOPICS[Math.floor(r() * TOPICS.length)], TOPICS[Math.floor(r() * TOPICS.length)]], secret: r() < 0.3 }; },
        play(k, i, s, c, kids) {
            const [a, b] = c.pair; if (i !== a && i !== b) return; const other = kids[i === a ? b : a]; const side = Math.sign(other.x - k.me.x) || 1; k.gaze = [side * 0.85, 0.05];
            const first = i === a; const mine = first ? [0.2, 3.4] : [3.7, 6.5];
            if (during(s, ...mine)) { k.talk = true; k.acts = [act(c.secret && first ? 'whisper' : first ? 'talk' : 'explain', s - mine[0], mine[1] - mine[0], side)]; if (during(s, mine[0] + 0.3, mine[1] - 0.1)) k.sign = { name: c.topics[first ? 0 : 1], s: s - mine[0] - 0.3, long: mine[1] - mine[0] - 0.4 }; } else if (s >= 6.6 && s < 8.8) { k.acts = [act(first ? 'laugh' : 'giggle', s - 6.6, 2.2, side)]; k.face = 'joy'; } else if (during(s, mine[0] - 3.5, 6.6)) { const n = (first ? s - 3.7 : s - 0.2) % 2.8; if (during(n, 0, 1.5)) k.acts = [act('nod', n, 1.5, side)]; }
        }
    },
    tale: {
        long: 11, weight: 2, cast(kids, r) { return kids.length < 2 ? null : { who: Math.floor(r() * kids.length), tale: TALES[Math.floor(r() * TALES.length)] }; },
        play(k, i, s, c, kids, out) {
            const teller = kids[c.who]; const fire = Math.sign(-k.me.x) || 1;
            if (i === c.who) { out.ember = { name: c.tale, k: Math.min(clamp((s - 2.2) / 1.2), clamp((8.2 - s) / 1)) }; k.gaze = [fire * 0.5, 0]; if (s < 4.6) { k.talk = true; k.acts = [act('explain', s, 4.6, fire)]; } else if (s < 6.8) { k.face = 'fierce'; k.talk = true; k.acts = [act(c.tale === 'dragon' ? 'roar' : 'point', s - 4.6, 2.2, fire)]; } else if (during(s, 8, 10.2)) { k.acts = [act('bow', s - 8, 2.2, fire)]; k.face = 'joy'; } return; }
            const side = Math.sign(teller.x - k.me.x) || 1; k.gaze = [toward(k.me.x, s > 2.6 && s < 7 ? 0 : teller.x), s > 2.6 && s < 7 ? -0.5 : 0]; const late = k.me.seed * 0.35;
            if (during(s, 5 + late, 6.6 + late)) { k.acts = [act('startle', s - 5 - late, 1.6, side)]; k.face = 'wow'; } else if (during(s, 7.6 + late, 10.4)) { k.acts = [act('clap', s - 7.6 - late, 2.8 - late, side)]; k.face = 'joy'; } else if (s < 5) k.face = s > 3 ? 'wow' : 'rest'; }
    },
    five: {
        long: 4.6, weight: 2, cast(kids, r) { const near = kids.map((_, i) => i).filter((i) => i < kids.length - 1 && kids[i + 1].x - kids[i].x < 3); if (!near.length) return null; const a = near[Math.floor(r() * near.length)]; return { pair: [a, a + 1] }; },
        play(k, i, s, c, kids, out) {
            if (!c.pair.includes(i)) return; const other = kids[c.pair[0] === i ? c.pair[1] : c.pair[0]]; const side = Math.sign(other.x - k.me.x) || 1; const gap = Math.abs(other.x - k.me.x); const step = Math.max(0, gap - 2.05) / 2;
            k.gaze = [side, -0.2]; k.face = 'joy'; k.dx = side * step * Math.min(clamp(s / 0.7), clamp((3.4 - s) / 0.7)); k.steps = during(s, 0, 0.7) || during(s, 2.7, 3.4);
            if (during(s, 0.7, 2.5)) k.acts = [act('five', s - 0.7, 1.8, side)]; else if (s >= 2.5) k.acts = [act('giggle', s - 2.5, 1.9, side)];
            if (i === c.pair[0] && during(s, 1.4, 2.5)) out.bits.push({ kind: 'clash', x: (k.me.x + other.x) / 2, z: k.me.z, s: s - 1.4 });
        }
    },
    ripple: {
        long: 5.4, weight: 1.4, cast: (kids) => (kids.length > 3 ? {} : null),
        play(k, i, s, c, kids) { const n = kids.length; [[0.2, i / n], [2.7, 1 - i / n]].forEach(([from, share]) => { const at = from + share * 1.5; if (during(s, at, at + 0.95)) { k.acts = [act('cheer', s - at, 0.95)]; k.face = 'joy'; } }); const crest = s < 2.6 ? (s - 0.2) / 1.5 : 1 - (s - 2.7) / 1.5; k.gaze = [clamp((crest - i / n) * 4, -1, 1), 0]; }
    },
    song: {
        long: 10.6, weight: 2, cast(kids, r) { return kids.length > 1 ? { lead: Math.floor(r() * kids.length) } : null; },
        play(k, i, s, c, kids, out) { k.acts = [act('sway', s, 10.4)]; k.face = 'joy'; k.talk = true; k.sing = true; k.gaze = [Math.sin(s * 1.2 + i) * 0.3, -0.15]; if (i === c.lead || i % 3 === c.lead % 3) out.bits.push({ kind: 'notes', kid: i, s, seed: k.me.seed }); }
    },
    show: {
        long: 7, weight: 2.4, cast(kids, r) { const able = kids.map((_, i) => i).filter((i) => kids[i].calling); const from = able.length ? able : kids.map((_, i) => i); return { who: from[Math.floor(r() * from.length)] }; },
        play(k, i, s, c, kids, out) {
            const star = kids[c.who]; const way = CLASS_WAYS[star.calling];
            if (i === c.who) { const list = way?.show || ['proud', 'power']; k.gaze = [0, 0]; if (s < 2.6) { k.acts = [act(list[0], s, 2.6, Math.sign(-k.me.x) || 1)]; k.face = way?.face || 'rest'; } else if (s < 5) { k.acts = [act(list[1], s - 2.6, 2.4, Math.sign(-k.me.x) || 1)]; k.face = 'joy'; } else k.acts = [act('bow', s - 5, 1.8)];
                if (during(s, 1.1, 5)) out.bits.push({ kind: way?.bit || 'burst', kid: i, s: s - 1.1, long: 3.9, colour: way?.colour || star.colour || '#ffe08a', seed: star.seed }); if (way && during(s, 0.2, 2.4)) k.sign = { name: way.sign, s: s - 0.2, long: 2.2 }; return; }
            k.gaze = [toward(k.me.x, star.x), -0.1]; const late = k.me.seed * 0.5; if (during(s, 2.6 + late, 4)) k.face = 'wow'; else if (s >= 4.2 + late) { k.acts = [act('clap', s - 4.2 - late, 2.8 - late)]; k.face = 'joy'; }
        }
    },
    guild: {
        long: 5.6, weight: 1.6, cast(kids, r) { const groups = Object.entries(kids.reduce((all, k, i) => { if (k.guild) (all[k.guild] ||= []).push(i); return all; }, {})).filter(([, g]) => g.length > 1); if (!groups.length) return null; const [guild, who] = groups[Math.floor(r() * groups.length)]; return { guild, who }; },
        play(k, i, s, c, kids, out) { if (c.who.includes(i)) { k.face = 'joy'; k.acts = [act(s < 1.2 ? 'proud' : 'cheer', s < 1.2 ? s : s - 1.2, s < 1.2 ? 1.2 : 3.8)]; if (during(s, 1.2, 5)) out.bits.push({ kind: 'fountain', kid: i, s: s - 1.2, long: 3.8, colour: GUILD_COLOURS[c.guild] || '#ffe08a', seed: k.me.seed }); if (during(s, 0.1, 3)) k.sign = { name: c.guild, s: s - 0.1, long: 2.9 }; } else { k.gaze = [toward(k.me.x, kids[c.who[0]].x), 0]; if (s > 2.4) k.acts = [act('clap', s - 2.4, 3)]; k.face = s > 2.4 ? 'joy' : 'rest'; } }
    },
    roast: {
        long: 10, weight: 1.8, cast(kids, r) { const near = kids.map((_, i) => i).filter((i) => Math.abs(kids[i].x) < 2.6 && Math.abs(kids[i].x) > 1 && !kids[i].holds); if (!near.length) return null; const first = near[Math.floor(r() * near.length)]; const other = near.find((i) => Math.sign(kids[i].x) !== Math.sign(kids[first].x)); return { who: [first, ...(other === undefined ? [] : [other])] }; },
        play(k, i, s, c, kids, out) { const n = c.who.indexOf(i); if (n < 0) return; const side = Math.sign(-k.me.x) || 1; k.gaze = [side * 0.8, 0.3]; if (s < 6.6) { k.acts = [act('roast', s, 6.6, side)]; out.bits.push({ kind: 'stick', kid: i, side, k: Math.min(clamp(s / 0.6), clamp((6.7 - s) / 0.4)), done: clamp(s / 6) }); } else { k.acts = [act('munch', s - 6.6, 3.2, side)]; k.face = 'joy'; if (during(s, 7, 9.4)) k.sign = { name: n ? 'star' : 'heart', s: s - 7, long: 2.4 }; } }
    },
    sky: {
        long: 7, weight: 1.2, cast: (kids, r) => ({ who: Math.floor(r() * kids.length), way: r() < 0.5 ? 1 : -1 }),
        play(k, i, s, c, kids, out) { const x = c.way * (s * 2.4 - 7); if (i === c.who) { if (during(s, 0.3, 4.4)) k.acts = [act('point', s - 0.3, 4.1, Math.sign(x) || 1)]; out.bits.push({ kind: 'wonder', s, way: c.way }); } else if (during(s, 0.9 + k.me.seed * 0.6, 5.2)) k.acts = [act('look', s - 0.9 - k.me.seed * 0.6, 3.6, Math.sign(x) || 1)]; if (s > 0.7) k.gaze = [clamp((x - k.me.x) / 5, -1, 1), -0.95]; k.face = during(s, 1.6, 5) ? 'wow' : s >= 5 ? 'joy' : 'rest'; }
    },
    dance: {
        long: 8.6, weight: 1.5, cast(kids, r) { const n = Math.min(kids.length, 2 + Math.floor(r() * 3)); const from = Math.floor(r() * kids.length); return { who: Array.from({ length: n }, (_, i) => (from + i * 2) % kids.length) }; },
        play(k, i, s, c) { if (c.who.includes(i)) { k.face = 'joy'; k.acts = [act(during(s, 5.6, 7.2) ? 'spin' : 'dance', during(s, 5.6, 7.2) ? s - 5.6 : s < 5.6 ? s : s - 7.2, during(s, 5.6, 7.2) ? 1.6 : s < 5.6 ? 5.6 : 1.4)]; } else { k.face = 'joy'; k.acts = [act('clap', s, 8.4)]; } }
    },
    quiet: { long: 6, weight: 2, cast: () => ({}), play(k) { const side = Math.sign(-k.me.x) || 1; if (k.me.seed > 0.35) k.gaze = [side * 0.7, 0.35]; } }
});

/** While nothing asks for a hero it lives in its own way: now and then something of its class or its mood. */
function own(me, t, { cold, late }) {
    const every = 6.5 + me.seed * 6; const turn = t / every + me.seed * 7.3; const n = Math.floor(turn); const s = (turn % 1) * every; const r = seeded(n * 7919 + Math.floor(me.seed * 1e6)); const roll = r();
    const list = [...(CLASS_WAYS[me.calling]?.idle || ['wave', 'hop', 'nod']), ...(MOOD_WAYS[me.mood] || ['warm']), 'warm', ...(cold ? ['shiver', 'warm'] : []), ...(late ? ['sleep', 'warm'] : [])];
    const name = list[Math.floor(roll * list.length)]; const long = name === 'sleep' ? every : name === 'warm' ? 3.4 : 2.2; const side = Math.sign(-me.x) || 1; const wander = [Math.sin(t * 0.31 + me.seed * 20) * 0.9, Math.sin(t * 0.23 + me.seed * 9) * 0.3];
    if (s > long) return { acts: [], face: MOOD_FACE[me.mood] || 'rest', gaze: wander };
    const k = { acts: [act(name, s, long, side)], face: faceFor(name) === 'rest' ? MOOD_FACE[me.mood] || 'rest' : faceFor(name), gaze: ['warm', 'roast', 'shiver'].includes(name) ? [side * 0.7, 0.4] : [side * 0.3, 0] };
    if (name === 'sleep') k.sign = { name: 'sleep', s: s % 3, long: 3 };
    return k;
}

export function createCampPlay({ kids, seed = 1, cold = false, late = false }) {
    const plan = []; let end = 0;
    /** The beats in turn, never the same one twice running, a breath between them. */
    const grow = (t) => {
        while (end <= t) {
            const r = seeded(seed * 131 + plan.length * 977 + 5); const last = plan.at(-1)?.name; const before = plan.at(-2)?.name;
            const open = Object.entries(BEATS).map(([name, b]) => [name, b, name === last || name === before ? null : b.cast(kids, r)]).filter(([, , c]) => c);
            let roll = r() * open.reduce((sum, [, b]) => sum + b.weight, 0); let chosen = open.find(([, b]) => { roll -= b.weight; return roll <= 0; }) || open[0];
            // The first thing one sees: something that all of them do.
            if (!plan.length) chosen = open.find(([name]) => name === (kids.length > 3 ? 'ripple' : 'dance')) || chosen;
            if (!chosen) chosen = ['quiet', BEATS.quiet, {}];
            plan.push({ name: chosen[0], from: end, long: chosen[1].long, cast: chosen[2] }); end += chosen[1].long + 0.5 + r() * 0.9;
        }
    };
    const pressed = new Map(); let fed = -99;
    return {
        /** A hand on a hero: it does its own great thing, and its neighbours answer. */
        press(id, t) { pressed.set(id, t); },
        feed(t) { fed = t; },
        at(t) {
            if (!kids.length) return { beat: 'quiet', kids: [], fire: { flare: 0, ember: null }, bits: [] };
            grow(t); const now = plan.findLast((b) => b.from <= t); const s = t - now.from; const out = { bits: [], ember: null };
            const all = kids.map((me, i) => {
                const k = { dx: 0, dy: 0, talk: false, sign: null, ...own(me, t, { cold, late }), me };
                if (s < now.long) { const quiet = { ...k }; k.acts = []; k.sign = null; k.face = 'rest'; BEATS[now.name].play(k, i, s, now.cast, kids, out); if (!k.acts.length && k.face === 'rest' && !k.talk && !k.dx) { k.acts = quiet.acts; k.face = quiet.face; k.sign = quiet.sign; } }
                return k;
            });
            const heat = t - fed; if (heat < 2.6) all.forEach((k) => { const late_ = k.me.seed * 0.3; if (heat > late_) { k.acts = [act(k.me.seed > 0.5 ? 'cheer' : 'clap', heat - late_, 2.3)]; k.face = heat < 0.5 ? 'wow' : 'joy'; k.talk = false; k.sign = null; k.gaze = [toward(k.me.x, 0), -0.3]; } });
            pressed.forEach((from, id) => {
                const n = t - from; const at = kids.findIndex((k) => k.id === id); if (n > 3.4 || at < 0) { pressed.delete(id); return; }
                all.forEach((k, i) => { if (i === at) { const way = CLASS_WAYS[k.me.calling]; k.acts = n < 1.9 ? [act('power', n, 1.9)] : [act('wave', n - 1.9, 1.5)]; k.face = 'joy'; k.talk = false; k.gaze = [0, 0]; k.dx = 0; k.sign = null; if (n > 0.4 && n < 2.8) out.bits.push({ kind: way?.bit || 'burst', kid: i, s: n - 0.4, long: 2.4, colour: way?.colour || k.me.colour || '#ffe08a', seed: k.me.seed }); } else if (Math.abs(i - at) <= 2 && n > 0.3) { k.gaze = [toward(k.me.x, kids[at].x), 0]; k.face = n < 1.2 ? 'wow' : 'joy'; k.talk = false; k.sign = null; k.acts = n > 1.1 ? [act(Math.abs(i - at) === 1 ? 'clap' : 'giggle', n - 1.1, 2.2)] : []; } });
            });
            return { beat: s < now.long ? now.name : 'pause', s, kids: all, fire: { flare: heat < 2.4 ? Math.sin(clamp(heat / 2.4) * Math.PI) : 0, ember: out.ember }, bits: out.bits };
        }
    };
}

/** Places round the fire for `many`, left ones first: [x, z] in the clearing's own units. Nobody stands behind the flames, and nobody further out than `room`; the `front` row fills first. */
export function seatsFor(many, room = 7.7, front = 8) {
    const inner = Math.min(many, front); const outer = many - inner; const first = Math.min(1.95, room * 0.32); const spots = [];
    const row = (count, back) => [-1, 1].forEach((side) => {
        const n = side < 0 ? Math.floor(count / 2) : Math.ceil(count / 2); const step = Math.min(2.25, (room - first) / Math.max(1, n - 1));
        for (let i = 0; i < n; i += 1) { const x = side * (first + step * (side < 0 ? n - 1 - i : i) + (back ? step * 0.45 : 0)); spots.push([x, (back ? -4.7 : -2.4) + (x / 8.2) ** 2 * (back ? 3 : 4.2)]); }
    });
    row(inner, false); row(outer, true); return spots;
}
