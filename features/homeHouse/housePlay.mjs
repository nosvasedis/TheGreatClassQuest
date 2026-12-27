// features/homeHouse/housePlay.mjs: the life of a class at home. Several small things happen at the same time: two tell
// each other the news, three keep a balloon up, somebody reads aloud, one falls asleep. Now and then the whole class
// does something together. The children walk to each other first, and stand somewhere else afterwards, so the room never
// looks the same twice. How a body moves is poseCamp (features/questWorld/travel/campPose.mjs); where the floor lies is
// rooms.mjs; what they say is classTalk.mjs. Pure: nothing here draws.
//
// Places: x = steps across the room, d = steps from the wall. Heights in the same steps. A hero is TALL steps tall.
import { CLASS_WAYS, faceFor } from '../questWorld/travel/campPlay.mjs';
import { readingTime } from './classTalk.mjs';
import { acrossAt } from './rooms.mjs';

export const TALL = 1.72;
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const arc = (k) => Math.sin(clamp(k) * Math.PI);
const TAU = Math.PI * 2;
const WALK = 1.9;

/** One stretch of a role: from, to (seconds), what the body does, the face, and more: talk, gaze ('other', 'front', 'up', 'thing' or [x, y]), side. */
const p = (from, to, act, face, more) => ({ from, to, act, face: face || faceFor(act), ...more });
const say = (at, role, key) => ({ at, role, key });
const all = (track) => () => track;
const loop = (long, every, act, face, late = 0) => Array.from({ length: Math.ceil((long - late) / every) }, (_, i) => p(late + i * every, Math.min(long, late + (i + 1) * every), act, face));

/**
 * What can happen. n = how many take part; w = how often; long = seconds; gap = how close they stand; roles(i, n) = the
 * track of the i-th; things(s, at) = what is in the air or in a hand (`at(i)` = { x, d } of the i-th); move(s, i, n) =
 * steps away from the own place; says = who calls what; fx = [when, what, role]. `calm` ones suit the evening.
 */
export const BEATS = Object.freeze({
    five: { n: [2, 2], w: 3, long: 3.4, gap: 1.12, roles: all([p(0, 0.5, 'look', 'joy'), p(0.5, 2, 'five'), p(2, 3.4, 'giggle')]), fx: [[1.15, 'clash', 0]] },
    secret: { n: [2, 2], w: 2, long: 5, gap: 1, calm: true, roles: (i) => (i ? [p(0.3, 2.6, 'nod', 'wow'), p(2.8, 4.8, 'giggle')] : [p(0, 2.7, 'whisper', 'rest', { talk: true }), p(2.9, 4.8, 'giggle')]) },
    tickle: { n: [2, 2], w: 1.6, long: 4, gap: 0.95, roles: (i) => (i ? [p(0.5, 3.6, 'laugh')] : [p(0, 0.6, 'lean', 'joy'), p(0.6, 2.8, 'clap'), p(2.8, 4, 'giggle')]) },
    boo: { n: [2, 2], w: 1.6, long: 5, gap: 1.1, roles: (i) => (i ? [p(0, 1.9, 'nod', 'rest', { gaze: 'away' }), p(2, 3, 'startle'), p(3.1, 5, 'laugh')] : [p(0, 1.8, 'lean', 'joy'), p(1.8, 2.8, 'roar', 'fierce'), p(3, 5, 'laugh')]), says: [say(1.8, 0, 'boo')] },
    copycat: { n: [2, 2], w: 2, long: 7.4, gap: 1.3, roles: (i) => [p(0, 1.4, 'wave'), p(1.6, 3, 'hop'), p(3.2, 4.6, 'proud', 'fierce'), p(4.8, 6, 'spin'), p(6.1, 7.4, 'laugh')].map((q) => (i ? { ...q, from: q.from + 0.4, to: Math.min(7.4, q.to + 0.35) } : q)) },
    scissors: { n: [2, 2], w: 1.6, long: 6, gap: 1.2, roles: (i) => [p(0, 0.55, 'nod'), p(0.6, 1.15, 'nod'), p(1.2, 2.2, 'point', 'wow'), p(2.5, 3.05, 'nod'), p(3.1, 3.65, 'nod'), p(3.7, 4.4, 'point', 'wow'), i ? p(4.5, 6, 'giggle') : p(4.5, 6, 'cheer')] },
    stare: { n: [2, 2], w: 1.4, long: 6.2, gap: 1, roles: (i) => [p(0, 3.8, 'lean', 'fierce'), i ? p(3.9, 6.2, 'laugh') : p(4.1, 6.2, 'cheer')] },
    hug: { n: [2, 2], w: 1.4, long: 3.6, gap: 0.8, calm: true, roles: all([p(0, 2.7, 'lean', 'tender'), p(2.8, 3.6, 'nod', 'joy')]), fx: [[0.9, 'hearts', 0]] },
    twirl: { n: [2, 2], w: 1.6, long: 6, gap: 1.2, roles: all([p(0, 3, 'dance'), p(3, 4.4, 'spin'), p(4.5, 6, 'bow', 'joy')]), fx: [[0.4, 'notes', 0]] },
    taller: { n: [2, 2], w: 1.2, long: 5, gap: 0.85, roles: (i) => (i ? [p(0.4, 2.4, 'proud', 'fierce'), p(2.4, 3.8, 'hop'), p(3.9, 5, 'laugh')] : [p(0, 3.6, 'proud', 'joy'), p(3.7, 5, 'laugh')]) },
    practise: { n: [2, 3], w: 2, long: 7.5, gap: 1.05, calm: true, line: 'arc', roles: (i) => (i ? [p(0.8, 2.6, 'nod'), p(3.6, 5, 'raise'), p(5.4, 7.4, 'clap')] : [p(0, 3.2, 'explain', 'rest', { talk: true }), p(3.4, 5, 'look', 'joy'), p(5.2, 7.4, 'clap')]), things: (s, at) => [{ name: 'book', ...mid(at(0), at(1)), up: 0.62, size: 0.62, turn: 0 }] },
    story: { n: [3, 6], w: 2.4, long: 10, gap: 1.05, calm: true, line: 'arc', roles: (i) => (i ? [p(1.6 + i * 0.2, 3, 'nod'), p(4.1 + i * 0.1, 5.4, 'startle'), p(7.6, 9.8, 'clap')] : [p(0, 4, 'explain', 'rest', { talk: true, gaze: 'front' }), p(4, 5.4, 'roar', 'fierce', { talk: true }), p(5.6, 7.4, 'talk', 'joy', { talk: true }), p(7.8, 9.8, 'bow', 'joy')]), things: (s, at) => [{ name: 'book', x: at(0).x, d: at(0).d + 0.05, up: 0.55, size: 0.66, turn: 0 }], says: [say(0.3, 0, 'book')], fx: [[4.1, 'burst', 0]] },
    ball: { n: [2, 4], w: 2.6, long: 8.4, gap: 1.75, line: 'arc', roles: (i, n) => Array.from({ length: 7 }, (_, k) => k).filter((k) => k % n === i).map((k) => p(k * 1.2, k * 1.2 + 1.15, 'five', 'joy')).concat(p(8, 8.4, 'giggle')), things: (s, at, n) => { const k = Math.min(6, Math.floor(s / 1.2)); const q = clamp((s / 1.2 - k)); const a = at(k % n); const b = at((k + 1) % n); return s > 8.2 ? [] : [{ name: 'football', x: a.x + (b.x - a.x) * q, d: a.d + (b.d - a.d) * q + 0.02, up: 0.9 + arc(q) * 1.1, size: 0.42, turn: s * 300 }]; } },
    balloon: { n: [3, 4], w: 2.2, long: 10, gap: 1.2, line: 'arc', roles: (i, n) => [0, 1, 2, 3, 4, 5].filter((k) => k % n === i).map((k) => p(k * 1.6 + 0.9, k * 1.6 + 2, 'cheer', 'joy', { gaze: 'up' })).concat(p(9.2, 10, 'clap')), gazes: 'up', things: (s, at, n) => { const k = Math.floor(s / 1.6); const q = s / 1.6 - k; const a = at(k % n); const b = at((k + 1) % n); return [{ name: 'balloon', x: a.x + (b.x - a.x) * q, d: a.d + (b.d - a.d) * q, up: 1.95 + arc(q) * 0.85, size: 0.62, turn: Math.sin(s * 1.4) * 9 }]; } },
    plane: { n: [2, 3], w: 2, long: 6.4, gap: 1.6, roles: (i) => (i ? [p(1, 3.4, 'look', 'wow', { gaze: 'thing' }), p(3.6, 6, 'cheer')] : [p(0, 1, 'raise', 'rest'), p(1, 2, 'point', 'joy', { gaze: 'thing' }), p(3.4, 6, 'hop')]), things: (s, at) => { if (s < 0.3 || s > 5) return []; const q = clamp((s - 1) / 3.6); const a = at(0); const way = a.x > 0 ? -1 : 1; return [{ name: 'plane', x: a.x + way * (0.35 + q * 6.4), d: a.d - q * 1.2, up: 1.2 + arc(q * 0.9) * 1.5 + Math.sin(q * 11) * 0.12, size: 0.44, turn: -way * Math.cos(q * 5) * 12, flip: way < 0, alpha: clamp((5 - s) / 0.5) }]; } },
    read: { n: [1, 1], w: 1.6, long: 8, calm: true, roles: all([p(0, 7.6, 'nod', 'rest', { gaze: [0, 0.6] })]), things: (s, at) => [{ name: 'book', x: at(0).x, d: at(0).d + 0.05, up: 0.52, size: 0.52, turn: 0, alpha: Math.min(1, s * 3, (8 - s) * 3) }] },
    cookie: { n: [2, 2], w: 1.8, long: 6, gap: 1.05, calm: true, roles: (i) => (i ? [p(0.6, 1.6, 'hop'), p(2, 5.4, 'munch', 'joy'), p(5.4, 6, 'nod', 'joy')] : [p(0, 1.6, 'raise'), p(2, 5.4, 'munch', 'joy'), p(5.4, 6, 'nod', 'joy')]), things: (s, at) => { const q = clamp((s - 1) / 0.7); const a = at(0); const b = at(1); const side = Math.sign(b.x - a.x) || 1; return s > 4.6 ? [] : [{ name: 'cookie', x: a.x + side * 0.4 + (b.x - a.x - side * 0.8) * q, d: a.d + 0.05, up: 0.85 + arc(q) * 0.3, size: 0.36 * (1 - clamp((s - 2) / 2.8) * 0.6), turn: 0 }]; } },
    present: { n: [2, 2], w: 1.4, long: 6.4, gap: 1.2, roles: (i) => (i ? [p(0.8, 2.2, 'startle', 'wow'), p(2.8, 4.6, 'cheer'), p(4.8, 6.4, 'five')] : [p(0, 2.4, 'bow', 'joy'), p(2.8, 4.6, 'clap'), p(4.8, 6.4, 'five')]), things: (s, at) => { const a = at(0); const b = at(1); const q = clamp((s - 1.2) / 1.2); return s > 4.4 ? [] : [{ name: 'gift', x: a.x + (b.x - a.x) * (0.3 + q * 0.4), d: a.d + 0.06, up: 0.5 + arc(q) * 0.2, size: 0.56 * (1 + (s > 3 ? arc((s - 3) / 0.5) * 0.15 : 0)), turn: 0, alpha: clamp((4.4 - s) * 3) }]; }, fx: [[3, 'burst', 1]] },
    bug: { n: [2, 3], w: 1.4, long: 6.6, gap: 1.05, line: 'arc', roles: (i) => (i ? [p(0.4, 3.6, 'look', 'wow', { gaze: 'thing' }), p(3.8, 6.6, 'giggle')] : [p(0, 3.6, 'lean', 'wow', { gaze: 'thing' }), p(3.8, 6.6, 'hop')]), things: (s, at) => { const a = at(0); return [{ name: 'butterfly', x: a.x + 0.5 + Math.sin(s * 1.3) * 0.5, d: a.d + 0.1, up: 1.3 + s * 0.22 + Math.sin(s * 5) * 0.09, size: 0.34, turn: Math.sin(s * 2) * 14, squeeze: 0.45 + 0.55 * Math.abs(Math.sin(s * 9)), alpha: Math.min(1, s * 2, (6.6 - s) * 1.6) }]; } },
    guitar: { n: [2, 5], w: 2, long: 10, gap: 1.15, line: 'arc', roles: (i) => (i ? [p(0.6, 7.6, i % 2 ? 'sway' : 'dance', 'joy', { talk: i % 2 === 1 }), p(7.8, 10, 'clap')] : [p(0, 7.6, 'sway', 'joy', { talk: true }), p(7.8, 10, 'bow', 'joy')]), things: (s, at) => [{ name: 'guitar', x: at(0).x, d: at(0).d + 0.05, up: 0.6, size: 0.95, turn: 62 + Math.sin(s * 5) * 3, alpha: Math.min(1, s * 3, (10 - s) * 2) }], says: [say(0.8, 0, 'sing')], fx: [[0.5, 'notes', 0], [3.4, 'notes', 1], [5.6, 'notes', 0]] },
    drum: { n: [2, 5], w: 1.6, long: 8, gap: 1.15, line: 'arc', roles: (i) => (i ? loop(6.6, 1.1, 'hop', 'joy', 0.4).concat(p(6.8, 8, 'cheer')) : [p(0, 6.6, 'clap', 'joy'), p(6.8, 8, 'cheer')]), things: (s, at) => [{ name: 'drum', x: at(0).x, d: at(0).d + 0.08, up: 0.3 + Math.abs(Math.sin(s * 8.7)) * 0.02, size: 0.62, turn: 0, alpha: Math.min(1, s * 3, (8 - s) * 2) }], fx: [[0.6, 'notes', 0], [3, 'notes', 0]] },
    rocket: { n: [2, 4], w: 1.3, long: 7, gap: 1.2, line: 'arc', roles: (i) => (i ? [p(0, 2.3, 'nod', 'wow', { gaze: 'thing' }), p(2.4, 4.6, 'look', 'wow', { gaze: 'up' }), p(4.7, 7, 'cheer')] : [p(0, 2.2, 'explain', 'rest', { talk: true }), p(2.4, 4.6, 'point', 'joy', { gaze: 'up' }), p(4.7, 7, 'hop')]), things: (s, at) => { const q = clamp((s - 2.3) / 1.6); const a = at(0); return q >= 1 ? [] : [{ name: 'rocket', x: a.x + 0.62, d: a.d + 0.05, up: 0.42 + q * q * 5.2, size: 0.66, turn: s < 2.3 ? Math.sin(s * 40) * 2 * clamp(s - 1) : 0 }]; }, says: [say(0.2, 0, 'count1')], fx: [[2.3, 'burst', 0]] },
    teddy: { n: [1, 2], w: 1.2, long: 6, gap: 1.05, calm: true, roles: (i) => (i ? [p(0.6, 2.6, 'lean', 'tender', { gaze: 'thing' }), p(3, 5.6, 'wave')] : [p(0, 5.6, 'sway', 'tender')]), things: (s, at) => [{ name: 'teddy', x: at(0).x + 0.02, d: at(0).d + 0.06, up: 0.55, size: 0.6, turn: Math.sin(s * 2.4) * 6, alpha: Math.min(1, s * 3, (6 - s) * 2) }], fx: [[1.6, 'hearts', 0]] },
    kite: { n: [2, 3], w: 1, long: 7, gap: 1.2, roles: (i) => (i ? [p(0.4, 6.6, 'hop', 'joy', { gaze: 'up' })] : [p(0, 6.6, 'raise', 'joy', { gaze: 'up' })]), things: (s, at) => [{ name: 'kite', x: at(0).x + 0.5 + Math.sin(s * 1.1) * 0.5, d: at(0).d, up: 2.35 + Math.sin(s * 1.7) * 0.2, size: 0.7, turn: Math.sin(s * 1.3) * 12, alpha: Math.min(1, s * 2, (7 - s) * 2) }] },
    show: { n: [2, 5], w: 2.6, long: 6.6, gap: 1.3, line: 'arc', star: true, roles: (i, n, k) => { const way = CLASS_WAYS[k.calling]; return i ? [p(1.2 + i * 0.12, 3, 'look', 'wow'), p(3.8 + i * 0.1, 6.6, 'clap')] : [p(0, 1.7, way?.show[0] || 'proud', way?.face || 'fierce', { gaze: 'front' }), p(1.7, 4, way?.show[1] || 'power', 'joy', { gaze: 'front' }), p(4.2, 6.2, 'bow', 'joy')]; }, fx: [[0.8, 'own', 0]] },
    roars: { n: [2, 4], w: 1.4, long: 6.4, gap: 1.2, roles: (i, n) => [p(i * 1.3, i * 1.3 + 1.3, 'roar', 'fierce'), p(Math.max(i * 1.3 + 1.4, n * 1.3), 6.4, 'laugh')] },
    leap: { n: [3, 4], w: 1.5, long: 6.6, gap: 1.15, line: 'row', roles: (i, n) => [p(0, 5.2, i ? 'bow' : 'hop', 'joy', { long: 9 }), p(5.4, 6.6, 'cheer')], move: (s, i, n) => { if (i) return [0, 0, 0]; const whole = 1.15 * n; const q = clamp(s / 2.6); const back = clamp((s - 2.8) / 2.4); const x = q * whole - back * whole; return [x, 0, Math.abs(Math.sin((s < 2.7 ? q : back) * n * Math.PI)) * 0.85]; } },
    chase: { n: [2, 3], w: 1.8, long: 6.6, gap: 1.1, roles: (i) => [p(0, 5.4, 'hop', 'joy', { gaze: 'way' }), i ? p(5.5, 6.6, 'laugh') : p(5.5, 6.6, 'giggle')], move: (s, i) => { const q = clamp((s - i * 0.28) / 5) * TAU; return [Math.sin(q) * 1.5, (1 - Math.cos(q)) * -0.75, 0]; } },
    ring: { n: [4, 8], w: 1.8, long: 9.6, gap: 1.05, line: 'ring', roles: (i) => [p(0, 6.4, 'dance'), p(6.5, 7.9, 'spin'), p(8, 9.6, i % 2 ? 'cheer' : 'clap')], fx: [[0.6, 'notes', 0], [3.4, 'notes', 2]] },
    parade: { n: [3, 6], w: 1.4, long: 8.4, gap: 0.95, line: 'row', roles: all([p(0, 7.2, 'dance'), p(7.3, 8.4, 'cheer')]), move: (s) => { const q = clamp(s / 7.2) * TAU; return [Math.sin(q) * 1.2, -(1 - Math.cos(q)) * 0.45, 0]; }, fx: [[0.6, 'notes', 0]] },
    whispers: { n: [3, 5], w: 1.6, long: 8.6, gap: 0.98, line: 'row', roles: (i, n) => [p(i * 1.4, i * 1.4 + 1.35, i === n - 1 ? 'nod' : 'whisper', i === n - 1 ? 'wow' : 'rest', { side: 1, talk: i < n - 1 }), p(n * 1.4 + 0.1, 8.6, 'laugh')] },
    sneeze: { n: [2, 4], w: 1, long: 4.6, gap: 1.15, line: 'arc', roles: (i) => (i ? [p(1.3, 2, 'startle'), p(2.6 + i * 0.1, 4.6, 'giggle')] : [p(0, 1.1, 'look', 'wow', { gaze: 'up' }), p(1.1, 1.9, 'bow', 'blink'), p(2.4, 4.6, 'giggle')]), says: [say(1.1, 0, 'sneeze0'), say(2.3, 1, 'sneeze1')] },
    yawn: { n: [2, 4], w: 0.5, long: 6, gap: 1.1, calm: true, line: 'row', roles: (i) => [p(i * 1.1, i * 1.1 + 1.8, 'raise', 'blink'), p(4.6, 6, 'giggle')] },
    window: { n: [1, 3], w: 1.2, long: 7, gap: 1.05, calm: true, back: true, roles: (i) => [p(0.3 + i * 0.4, 3.4, 'look', 'wow', { gaze: 'up' }), i ? p(3.6, 6.4, 'nod', 'joy') : p(3.4, 6, 'point', 'joy', { gaze: 'up' })] },
    nap: { n: [1, 1], w: 0.7, long: 9, calm: true, roles: all([p(0, 8.2, 'sleep', 'blink'), p(8.3, 9, 'startle')]), fx: [[0.8, 'dream', 0], [3.4, 'dream', 0], [6, 'dream', 0]] },
    greet: { n: [1, 2], w: 1.8, long: 4, gap: 1.1, front: true, roles: all([p(0, 2.2, 'wave', 'joy', { gaze: 'front' }), p(2.4, 4, 'hop', 'joy', { gaze: 'front' })]) },
    statue: { n: [2, 4], w: 1.4, long: 6.4, gap: 1.2, roles: (i) => [p(0, 1.6, 'dance'), p(1.7, 4.3, i % 2 ? 'proud' : 'point', 'fierce', { frozen: true }), p(4.4, 6.4, i ? 'laugh' : 'giggle')], says: [say(1.7, 0, 'freeze0'), say(4.4, 1, 'freeze1')] },
    juggle: { n: [1, 3], w: 1.4, long: 6.4, gap: 1.2, roles: (i) => (i ? [p(0.5, 4.8, 'look', 'wow', { gaze: 'up' }), p(5, 6.4, 'clap')] : [p(0, 4.8, 'clap', 'joy', { gaze: 'up' }), p(5, 6.4, 'bow', 'joy')]), things: (s, at) => (s > 5 ? [] : ['apple', 'orange', 'strawberry'].map((name, k) => { const q = (s / 1.05 + k / 3) % 1; return { name, x: at(0).x - 0.42 + q * 0.84, d: at(0).d + 0.06, up: 0.95 + arc(q) * 1.25, size: 0.27, turn: s * 200 + k * 90, alpha: Math.min(1, s * 3, (5 - s) * 3) }; })) },
    trophy: { n: [2, 4], w: 0.8, long: 6, gap: 1.05, roles: (i) => (i ? [p(0.6, 5.6, 'cheer')] : [p(0, 5.6, 'raise', 'joy', { gaze: 'front' })]), things: (s, at) => [{ name: 'trophy', x: at(0).x, d: at(0).d + 0.03, up: 2.05 + Math.abs(Math.sin(s * 3)) * 0.06, size: 0.62, turn: Math.sin(s * 3) * 5, alpha: Math.min(1, s * 3, (6 - s) * 2) }], fx: [[0.8, 'burst', 0]] },
    paint: { n: [1, 2], w: 1.1, long: 7, gap: 1.15, calm: true, roles: (i) => (i ? [p(1, 4, 'look', 'wow', { gaze: 'thing' }), p(4.6, 7, 'clap')] : [p(0, 4.4, 'explain', 'rest', { gaze: 'thing' }), p(4.6, 7, 'proud', 'joy')]), things: (s, at) => [{ name: 'paints', x: at(0).x + 0.55, d: at(0).d + 0.06, up: 0.7, size: 0.55, turn: Math.sin(s * 3) * 6, alpha: Math.min(1, s * 3, (7 - s) * 2) }] },
    // The teacher looks in (the first of the cast is the teacher)
    lookin: { n: [2, 4], w: 0, long: 4.2, gap: 1.3, line: 'arc', roles: (i) => (i ? [p(0.2 + i * 0.2, 1.7 + i * 0.2, i % 2 ? 'hop' : 'wave', 'joy'), p(2.4, 4.1, i % 2 ? 'wave' : 'clap', 'joy')] : [p(0, 2.2, 'wave', 'joy'), p(2.6, 4, 'nod', 'joy')]), says: [say(0.15, 0, 'lookin'), say(1.9, 1, 'lookback')] },
    lookout: { n: [1, 3], w: 0, long: 3.2, gap: 1.3, line: 'arc', roles: all([p(0, 2.8, 'wave', 'joy')]), says: [say(0.1, 0, 'lookout')] },
    // The whole class
    hello: { big: true, w: 0, long: 4.4, roles: (i) => [p(0.1 + (i % 5) * 0.12, 2.6, i % 3 ? 'wave' : 'cheer', 'joy', { gaze: 'front' }), p(2.7, 4.2, i % 2 ? 'hop' : 'nod', 'joy', { gaze: 'front' })], says: [say(0.5, 0, 'hello')] },
    ripple: { big: true, w: 1.4, long: 5.6, roles: (i, n, k, share) => [p(0.2 + share * 1.6, 1.25 + share * 1.6, 'cheer'), p(4.4 - share * 1.6, 5.4 - share * 1.6, 'cheer')], gazes: 'front' },
    song: { big: true, w: 1.2, long: 9, roles: () => [p(0, 8.8, 'sway', 'joy', { talk: true, gaze: 'front' })], says: [say(0.8, 0, 'sing')], fx: [[0.5, 'notes', 0], [2.2, 'notes', 2], [4, 'notes', 4], [5.6, 'notes', 1]] },
    party: { big: true, w: 1, long: 8, roles: (i) => [p(0, 5, i % 3 === 2 ? 'hop' : 'dance'), p(5.1, 6.5, i % 2 ? 'spin' : 'cheer'), p(6.6, 8, 'clap')], fx: [[0.6, 'notes', 1], [3, 'notes', 3], [5.2, 'burst', 0]] },
    photo: { big: true, w: 1.2, long: 6.4, roles: (i) => [p(0.4, 1.9, i % 3 === 0 ? 'hop' : 'nod', 'joy', { gaze: 'front' }), p(2, 4.4, ['proud', 'raise', 'wave', 'cheer'][i % 4], 'joy', { gaze: 'front', frozen: true }), p(4.6, 6.4, 'giggle')], says: [say(0.4, 0, 'photo')], fx: [[3, 'flash', 0]] },
    rally: { big: true, w: 1.4, long: 5, roles: (i) => [p(0, 1.4, 'proud', 'fierce', { gaze: 'front' }), p(1.5 + (i % 4) * 0.05, 4.8, 'cheer', 'joy', { gaze: 'front' })], says: [say(1.4, 0, 'cheer')], fx: [[1.6, 'burst', 0]] }
});
function mid(a, b) { return { x: (a.x + b.x) / 2, d: Math.max(a.d, b.d) + 0.05 }; }

const IDLE = ['nod', 'look', 'hop', 'wave', 'sway', 'giggle', 'explain'];
const MOODS = { happy: 'wave', excited: 'hop', laughing: 'giggle', brave: 'proud', proud: 'proud', calm: 'nod', kind: 'lean', curious: 'look', thoughtful: 'nod', cheeky: 'giggle', silly: 'dance', surprised: 'look', shy: 'nod', sleepy: 'sleep', grumpy: 'stomp' };

/** Places for `many` children between two shares of the picture's width: [{ x, d }], a loose crowd in up to
 * three rows. `near` = the wider stretch the first row may use, below the cards at the sides. */
export function placesFor(many, tight = [0.3, 0.8], front = 7.7, near = tight) {
    const depths = [front, front - 1.35, front - 2.7]; const span = (d) => (d > front - 0.6 ? near : tight); const width = (d) => Math.max(1.5, acrossAt(span(d)[1], d) - acrossAt(span(d)[0], d) - 0.9); const rows = [];
    let step = 1.45; let rest = many;
    for (; ;) { rest = many; rows.length = 0; for (const d of depths) { const fit = Math.min(rest, Math.floor(width(d) / step) + 1); if (fit > 0) rows.push([d, fit]); rest -= fit; if (rest <= 0) break; } if (rest <= 0 || step < 0.45) break; step *= 0.93; }
    if (rows.length > 1) { const sum = rows.reduce((s, [, n]) => s + n, 0); const room = rows.reduce((s, [d]) => s + width(d), 0); let given = 0; rows.forEach((r, i) => { r[1] = i === rows.length - 1 ? sum - given : Math.min(sum - given, Math.round((sum * width(r[0])) / room)); given += r[1]; }); }
    const spots = rows.flatMap(([d, n], r) => { const from = acrossAt(span(d)[0], d) + 0.45; const w = width(d); return Array.from({ length: n }, (_, i) => ({ x: from + (n === 1 ? w * (r % 2 ? 0.62 : 0.5) : (w * (i + (r % 2 ? 0.5 : 0))) / Math.max(1, n - 1 + (r % 2 ? 0.5 : 0))), d: d - ((i * 7 + r) % 3) * 0.14, r })); });
    // Nobody stands right behind another: who is further back looks out between two in front.
    for (let n = 0; n < 24; n += 1) spots.forEach((a) => spots.forEach((b) => { if (a === b || b.r <= a.r) return; const k = (17 - b.d) / (17 - a.d); const off = b.x - a.x * k; if (Math.abs(off) >= 0.72) return; const [l, w] = [acrossAt(span(b.d)[0], b.d) + 0.3, width(b.d) + 0.3]; const way = b.x < l + 0.2 ? 1 : b.x > l + w - 0.2 ? -1 : Math.sign(off) || 1; b.x = Math.min(l + w, Math.max(l, b.x + way * 0.12)); }));
    return spots.map(({ x, d }) => ({ x, d }));
}

/** What the teacher does with a few children while there: [beat, how many children, weight]. The talks come on top. */
const TOGETHER = [['story', 4, 2], ['copycat', 1, 1.4], ['five', 1, 1.6], ['juggle', 2, 1], ['ring', 5, 1.2], ['guitar', 3, 1.2], ['show', 2, 1.6], ['boo', 1, 1.4], ['practise', 2, 1.4], ['plane', 2, 1]];
/** In these the child begins and the teacher is the other one. */
const CHILD_FIRST = new Set(['show', 'boo']);

/** `kids` = who may come; one of them may be `grown`: the teacher's own figure, who only looks in now and then. `teacherSays` = its talks (classTalk.mjs#teacherTalks), asked for anew at every visit. */
export function createHousePlay({ kids, teacherSays = () => [], span = [0.3, 0.8], front = 7.7, near = span, talker = null, shouts = {}, random = Math.random, night = false, hello = true }) {
    const pick = (list) => list[Math.floor(random() * list.length)];
    let spots = []; let limits = [-4, 4]; const folk = kids.map((me, i) => ({ me, i, x: 0, d: 6, tx: 0, td: 6, beat: null, role: 0, born: null, idle: null, idleAt: 1 + random() * 4, spin: 0 }));
    const running = []; let bubbles = []; const bits = []; let last = 0; let nextBeat = 0; let nextBig = 34 + random() * 14; let used = []; let greeted = !hello; let key = 0; const touched = new Map();
    const pupils = folk.filter((f) => !f.me.grown); const guest = folk.find((f) => f.me.grown) || null; const visit = { stage: 'away', next: Infinity, plan: [], at: 0, waits: 0, side: random() < 0.5 ? -1 : 1, said: new Set() };
    // A steady shuffle, so the class does not stand in the order of the register.
    const order = pupils.map((_, i) => i); for (let i = order.length - 1; i > 0; i -= 1) { const j = Math.floor(random() * (i + 1)); [order[i], order[j]] = [order[j], order[i]]; }
    let elbow = 0.95;
    const settle = (now = false) => { spots = placesFor(pupils.length, span, front, near); elbow = spots.reduce((s, a, i) => spots.slice(i + 1).reduce((m, b) => (Math.abs(a.d - b.d) < 0.5 ? Math.min(m, Math.abs(a.x - b.x) * 0.95) : m), s), 0.95); limits = [acrossAt((span[0] + near[0]) / 2, 6), acrossAt((span[1] + near[1]) / 2, 6)]; pupils.forEach((f, n) => { const i = order[n]; const s = spots[i % Math.max(1, spots.length)] || { x: 0, d: 6 }; f.spot = i; f.tx = s.x; f.td = s.d; if (now) { f.x = s.x; f.d = s.d; } }); };
    const keepIn = (x) => clamp(x, limits[0] + 0.35, limits[1] - 0.35);
    settle(true);

    const call = (f, words, t, long = readingTime(words)) => { bubbles = bubbles.filter((b) => b.kid !== f.i); if (bubbles.length > 1) bubbles.shift(); bubbles.push({ key: key += 1, kid: f.i, words, from: t, until: t + long }); return long; };
    const words = (name) => { const list = shouts[name.replace(/\d$/, '')]; const n = name.match(/\d$/)?.[0]; if (name === 'boo') return 'Boo!'; if (!list?.length) return ''; return n === undefined ? pick(list) : list[Number(n)] || list[0]; };

    function begin(name, cast, t, more = {}) {
        const def = BEATS[name] || (cast.length > 2 ? CIRCLE : TALK); const n = cast.length; const c = { x: cast.reduce((s, f) => s + f.x, 0) / n, d: cast.reduce((s, f) => s + f.d, 0) / n };
        if (def.back) c.d = 3.9; if (def.front) c.d = front;
        const gap = Math.max(def.gap || 1.1, cast.some((f) => f === guest) && !def.big ? 1.34 : 0); const half = ((n - 1) * gap) / 2; const within = (x) => clamp(x, limits[0] + half + 0.4, Math.max(limits[0] + half + 0.4, limits[1] - half - 0.4));
        // Where there is room for them: near where they are, but not in the middle of another game.
        const others = folk.filter((f) => !cast.includes(f) && f.born !== null && (f !== guest || visit.stage !== 'away')); const full = (x) => others.reduce((s, f) => s + (Math.abs(f.td - c.d) < 1.7 ? Math.max(0, half + 0.95 - Math.abs(f.tx - x)) * (f.beat || f === guest ? 1.6 : 0.35) : 0), 0);
        const centre = def.big ? 0 : [0, -0.5, 0.5, -1, 1, -1.6, 1.6, -2.3, 2.3, -3, 3].map((k) => within(c.x + k)).map((x) => [Math.abs(x - c.x) * 0.3 + full(x), x]).reduce((a, b) => (b[0] < a[0] - 0.01 ? b : a))[1];
        const order = def.star || def.line === 'row' || more.first !== undefined ? cast : [...cast].sort((a, b) => a.x - b.x);
        order.forEach((f, i) => {
            f.beat = null; let x = centre - half + i * gap; let d = clamp(c.d, 3.9, front);
            if (def.line === 'arc' && n > 2) { const at = i === 0 ? 0 : (i % 2 ? 1 : -1) * Math.ceil(i / 2); x = centre + at * gap; d += Math.abs(at) * 0.28 - 0.25; }
            if (def.line === 'ring') { const a = (i / n) * TAU; const R = Math.max(1.1, (n * gap) / TAU); x = centre + Math.cos(a) * R * 1.25; d = clamp(c.d, 5, front - 0.8) + Math.sin(a) * R * 0.6; }
            if (def.big) { x = f.x; d = f.d; }
            f.tx = def.big ? f.tx : keepIn(x); f.td = def.big ? f.td : clamp(d, 3.8, front + 0.15);
        });
        const beat = { name, def, cast: order, from: null, called: t, long: def.long, said: new Set(), ...more };
        beat.tracks = order.map((f, i) => def.roles?.(i, n, f.me, (f.x - limits[0]) / Math.max(1, limits[1] - limits[0])) || []); order.forEach((f, i) => { f.beat = beat; f.role = i; f.idle = null; }); running.push(beat); return beat;
    }
    const TALK = { long: 9, gap: 1.18, talk: true }; const CIRCLE = { ...TALK, line: 'arc', gap: 1.22 };
    const timed = (said) => { let at = 0.25; const lines = said.map(([who, w, act, face]) => { const long = readingTime(w); const line = { who, w, act, face, from: at, to: at + long }; at += long + 0.18; return line; }); return [lines, at]; };
    function startTalk(a, b, t) {
        const got = talker?.next(a.me.id, b.me.id); if (!got) return false;
        const first = got.first === b.me.id ? b : a; const second = first === a ? b : a; const [lines, at] = timed(got.talk.lines);
        const beat = begin('talk', first.x <= second.x ? [first, second] : [second, first], t, { lines, real: got.talk.real, teller: first }); beat.long = at + 0.9; return true;
    }
    const close = (f, list) => [...list].sort((a, b) => Math.hypot(a.x - f.x, (a.d - f.d) * 1.3) - Math.hypot(b.x - f.x, (b.d - f.d) * 1.3));
    /** The teacher's next small thing: something to say to a child or to a few, or a game. False when no child is free. */
    function guestDoes(what, t) {
        const free = pupils.filter((f) => !f.beat && f.born !== null && t > f.born + 0.9 && !touched.has(f.i)); if (!free.length && what !== 'lookout') return false; const by = close(guest, free);
        if (what === 'lookin' || what === 'lookout') { begin(what, [guest, ...by.slice(0, what === 'lookin' ? 3 : 2)], t, { first: 0 }); return true; }
        if (what === 'talk') {
            const list = teacherSays().filter((k) => !visit.said.has(k.id) && (!k.by || free.some((f) => f.me.id === k.by))); if (!list.length) { visit.said.clear(); return true; }
            const real = list.filter((k) => k.real); const said = pick(real.length && random() < 0.75 ? real : list); visit.said.add(said.id); const child = said.by && free.find((f) => f.me.id === said.by); const [lines, at] = timed(said.lines);
            const beat = begin('talk', [guest, ...(child ? [child] : by.slice(0, said.crowd ? 4 : 1))], t, { lines, real: said.real, teller: guest, first: 0 }); beat.long = at + 0.9; return true;
        }
        const [name, many] = TOGETHER.find(([n]) => n === what); if (free.length < Math.min(2, many)) return true; const own = name === 'show' ? by.find((f) => f.me.calling) || by[0] : by[0]; const cast = CHILD_FIRST.has(name) ? [own, guest, ...by.filter((f) => f !== own).slice(0, many - 1)] : [guest, ...by.slice(0, many)]; begin(name, cast, t, { first: 0 }); return true;
    }
    /** The teacher looks in: walks in at the side, says hello, does three or four things with the children, waves and goes. */
    function look(t) {
        if (!guest || guest.born === null) return; const big = running.some((b) => b.def.big); const off = () => acrossAt(visit.side > 0 ? 1.09 : -0.09, front - 0.7);
        if (visit.stage === 'away') {
            if (visit.next === Infinity) { if (greeted) visit.next = t + 5; return; } if (t < visit.next || big) return;
            visit.stage = 'coming'; guest.x = off(); guest.d = front - 0.7; guest.td = front - 0.7; guest.tx = clamp(guest.x, limits[0] + 1.6 + random() * 1.6, limits[1] - 1.6 - random() * 1.6); guest.walks = true;
            const open = TOGETHER.filter(([n, many]) => many <= pupils.length && !(guest.me.holds && ['guitar', 'juggle', 'story', 'plane'].includes(n))); const games = []; while (games.length < 2 && open.length > games.length) { let roll = random() * open.reduce((s, [, , w]) => s + w, 0); const one = open.find(([, , w]) => { roll -= w; return roll <= 0; }) || open[0]; if (!games.includes(one[0]) && one[0] !== visit.last) games.push(one[0]); else if (open.length < 3) break; }
            visit.last = games.at(-1); visit.plan = ['lookin', 'talk', games[0], 'talk', games[1], 'lookout'].filter(Boolean); visit.at = 0; return;
        }
        if (visit.stage === 'coming') { if (!guest.walks && !big) visit.stage = 'here'; return; }
        if (visit.stage === 'leaving') { if (!guest.walks) { visit.stage = 'away'; visit.next = t + 46 + random() * 34; visit.side = random() < 0.5 ? -1 : 1; } return; }
        if (guest.beat || big || t < visit.at) return;
        if (!visit.plan.length) { visit.stage = 'leaving'; visit.side = guest.x > (limits[0] + limits[1]) / 2 ? 1 : -1; guest.tx = off(); guest.td = front - 0.7; guest.idle = null; return; }
        if (guestDoes(visit.plan[0], t)) { visit.plan.shift(); visit.at = t + 0.5; visit.waits = 0; } else { visit.at = t + 0.4; if ((visit.waits += 1) > 14) { visit.plan.shift(); visit.waits = 0; } }
    }
    function invent(t) {
        const free = pupils.filter((f) => !f.beat && f.born !== null && t > f.born + 0.9 && !touched.has(f.i)); if (!free.length) return;
        const talking = running.some((b) => b.lines); const wanted = talker?.wants?.(); const newsman = free.find((f) => f.me.id === wanted);
        if (free.length > 1 && !talking && random() < 0.8) { const a = newsman && random() < 0.75 ? newsman : pick(free); const b = close(a, free.filter((f) => f !== a))[Math.floor(random() * Math.min(2, free.length - 1))]; if (b && startTalk(a, b, t)) return; }
        const open = Object.entries(BEATS).filter(([name, b]) => !b.big && b.w > 0 && b.n[0] <= free.length && !used.includes(name) && !(night && ['chase', 'ball', 'kite'].includes(name))).map(([name, b]) => [name, b, b.w * (night && b.calm ? 2 : 1)]); if (!open.length) { used = []; return; }
        let roll = random() * open.reduce((s, [, , w]) => s + w, 0); const [name, def] = open.find(([, , w]) => { roll -= w; return roll <= 0; }) || open[0];
        const lead = def.star ? free.find((f) => f.me.calling) || pick(free) : pick(free); const most = Math.min(def.n[1], free.length, def.n[0] + Math.floor(random() * (def.n[1] - def.n[0] + 1)));
        used = [...used, name].slice(-14); begin(name, [lead, ...close(lead, free.filter((f) => f !== lead)).slice(0, most - 1)], t);
    }
    function together(t, name) {
        const open = Object.entries(BEATS).filter(([n, b]) => b.big && b.w > 0 && n !== together.last); const chosen = name || pick(open)[0]; together.last = chosen;
        running.forEach(rest); running.length = 0; bubbles = []; folk.forEach((f) => { f.beat = null; }); begin(chosen, folk.filter((f) => f.born !== null && (f !== guest || visit.stage === 'here')), t);
    }
    /** Who was running about stands where it is now. */
    const rest = (beat) => { if (beat.def.move && beat.from !== null) beat.cast.forEach((f) => { if (f.shown) [f.x, f.d] = f.shown; }); };
    function end(beat) {
        rest(beat);
        running.splice(running.indexOf(beat), 1);
        beat.cast.forEach((f) => {
            if (f.beat !== beat) return; f.beat = null; f.idleAt = last + 0.6 + random() * 3; if (beat.def.big || f === guest) return;
            // Back to a free place, often another one than before.
            const taken = new Set(pupils.filter((o) => o !== f && !o.beat).map((o) => o.spot)); const free = spots.map((_, i) => i).filter((i) => !taken.has(i)); free.sort((a, b) => Math.abs(spots[a].x - f.x) - Math.abs(spots[b].x - f.x)); const to = free[Math.floor(random() * Math.min(3, free.length))] ?? f.spot; f.spot = to; f.tx = spots[to].x + (random() - 0.5) * 0.3; f.td = spots[to].d;
        });
    }
    const gazeTo = (f, o) => [clamp((o.x - f.x) / 1.6, -1, 1), clamp((o.d - f.d) * 0.18, -0.5, 0.5)];

    return {
        folk, get running() { return running.map((b) => b.name); },
        /** The teacher's figure is in the room, or on its way in or out. */
        get visiting() { return visit.stage !== 'away'; },
        /** Where everybody is: Map(id → { x, d }); and one that stays there when the class is counted anew. */
        where() { return new Map(folk.filter((f) => f.born !== null && (f !== guest || visit.stage === 'here')).map((f) => [f.me.id, { x: f.x, d: f.d }])); },
        stay(id, { x, d }) { const f = folk.find((k) => k.me.id === id); if (!f) return; f.x = x; f.d = d; f.born = -9; if (f === guest) { f.tx = x; f.td = d; visit.stage = 'here'; visit.plan = ['talk', 'lookout']; } },
        /** The teacher looks in at once (a new figure was made, a preview). */
        invite() { if (visit.stage === 'away') visit.next = 0; },
        /** A child comes in (its pictures are ready). */
        arrive(id, t) { const f = folk.find((k) => k.me.id === id); if (f && f.born === null) f.born = t; },
        /** The free stretch of the floor, as shares of the picture's width, and how near the eye one may stand (steps from the wall). */
        room(next, deep = front, wide = next, now = false) { if (Math.abs(next[0] - span[0]) + Math.abs(next[1] - span[1]) + Math.abs(wide[0] - near[0]) + Math.abs(wide[1] - near[1]) + Math.abs(deep - front) < 0.01) return; span = next; front = deep; near = wide; settle(now); },
        /** A hand on a child, or a new star for it: it shows what it can, its neighbours are glad. */
        press(id, t, what = '') { const f = folk.find((k) => k.me.id === id); if (!f || f.born === null) return; if (f === guest && visit.stage !== 'here') return; touched.set(f.i, t); const w = what || words(f === guest ? 'teacher' : 'tap'); if (w) call(f, w, t); bits.push({ kind: 'own', kid: f.i, from: t + 0.3, long: 2 }); },
        together: (name, t) => together(t, name),
        tick(t) {
            const dt = clamp(t - last, 0, 0.1); last = t;
            const here = pupils.filter((f) => f.born !== null);
            if (!greeted && here.length && (here.length === pupils.length || t - Math.min(...here.map((f) => f.born)) > 1.6)) { greeted = true; together(t, 'hello'); nextBeat = t + 4.6; }
            if (greeted && t > nextBig && here.length > 2) { together(t); nextBig = t + 38 + random() * 22; nextBeat = t + 6; }
            const most = clamp(Math.floor(here.length / 3), 1, 5);
            if (greeted && t > nextBeat && running.length < most && !running.some((b) => b.def.big)) { invent(t); nextBeat = t + 0.5 + random() * 1.3; }
            look(t);
            // Who only stands about makes room for a game, and for the teacher.
            pupils.forEach((f) => { if (f.beat || f.born === null) return; let push = 0; folk.forEach((o) => { if (o === f || o.born === null || (o === guest && visit.stage !== 'here') || Math.abs(o.td - f.td) > 0.95) return; const off = f.tx - o.tx || (f.i > o.i ? 0.01 : -0.01); const need = o === guest ? Math.max(elbow, 1) : elbow; if (Math.abs(off) < need) push += Math.sign(off) * (need - Math.abs(off)) * (o.beat || o === guest ? 1 : 0.5); }); if (Math.abs(push) > 0.03) f.tx = keepIn(f.tx + clamp(push, -1, 1) * dt * 2.4); });
            // Everybody walks to where they want to be.
            folk.forEach((f) => { const dx = f.tx - f.x; const dd = f.td - f.d; const far = Math.hypot(dx, dd); f.walks = far > 0.04; if (!f.walks) { f.x = f.tx; f.d = f.td; return; } const step = Math.min(far, WALK * dt * clamp(far * 2.2, 0.35, 1.25)); f.x += (dx / far) * step; f.d += (dd / far) * step; f.way = Math.sign(dx) || 1; });
            [...running].forEach((b) => { if (b.from === null) { if (b.cast.every((f) => !f.walks) || t - b.called > 3.4) b.from = t; } else if (t - b.from > b.long) end(b); });
            const things = [];
            running.forEach((b) => {
                if (b.from === null) return; const s = t - b.from; const at = (i) => { const f = b.cast[i % b.cast.length]; return { x: f.x, d: f.d }; };
                b.def.things?.(s, at, b.cast.length).forEach((th) => { things.push({ alpha: 1, ...th }); b.thing = th; });
                (b.def.says || []).forEach((q, i) => { if (s >= q.at && !b.said.has(`s${i}`)) { b.said.add(`s${i}`); const w = words(q.key); const f = b.cast[q.role % b.cast.length]; if (w && (bubbles.length < 2 || b.def.big)) call(f, w, t); } });
                (b.def.fx || []).forEach(([when, kind, role], i) => { if (s >= when && !b.said.has(`f${i}`)) { b.said.add(`f${i}`); bits.push({ kind, kid: b.cast[role % b.cast.length].i, from: t, long: kind === 'notes' || kind === 'dream' ? 3 : kind === 'own' ? 3.2 : 1.3 }); } });
                (b.lines || []).forEach((l, i) => { if (s >= l.from && !b.said.has(`l${i}`)) { b.said.add(`l${i}`); const f = l.who ? b.cast.find((k) => k !== b.teller) : b.teller; call(f, l.w, t, l.to - l.from); if (/^High five|^Friends first|All together!$|Where is the cake/.test(l.w)) b.cast.forEach((k) => { k.five = t; }); } });
            });
            bubbles = bubbles.filter((b) => b.until > t); for (let i = bits.length - 1; i >= 0; i -= 1) if (t > bits[i].from + bits[i].long) bits.splice(i, 1);
            const poses = folk.map((f) => {
                const k = { me: f.me, x: f.x, d: f.d, up: 0, acts: [], face: 'rest', gaze: [0, 0], talk: false, frozen: 0, born: f.born, speaks: bubbles.some((b) => b.kid === f.i) };
                if (f === guest) { k.grown = true; if (visit.stage === 'away') k.born = null; else if (k.born !== null) k.born = -9; }
                if (k.born === null) return k; const b = f.beat; const s = b?.from == null ? -1 : t - b.from;
                if (f.walks) { k.up = f === guest ? Math.abs(Math.sin(t * 5.6)) * 0.05 : Math.abs(Math.sin(t * 8.2 + f.i)) * 0.1; k.gaze = [f.way * 0.7, 0]; k.acts = [{ act: 'lean', s: 1, long: 9, side: f.way }]; k.face = f.me.seed > 0.6 ? 'joy' : 'rest'; }
                const other = b && b.cast.length > 1 ? b.cast[f.role === 0 ? 1 : 0] : null; const side = other ? Math.sign(other.x - f.x) || 1 : f.me.seed > 0.5 ? 1 : -1;
                if (b?.lines && s >= 0) {
                    k.gaze = gazeTo(f, other); const now = b.lines.find((l) => s >= l.from && s < l.to + 0.15); const mine = now && (now.who ? f !== b.teller : f === b.teller);
                    if (mine) { k.acts = [{ act: now.act, s: s - now.from, long: Math.max(1.4, now.to - now.from + 0.1), side }]; k.face = now.face; k.talk = true; }
                    else if (now) { const q = (s - now.from) % 2.6; if (q < 1.3) k.acts = [{ act: 'nod', s: q, long: 1.3, side }]; k.face = now.face === 'joy' && s - now.from > 0.7 ? 'joy' : 'rest'; }
                    else { k.acts = [{ act: 'giggle', s: Math.max(0, s - b.long + 1), long: 1, side }]; k.face = 'joy'; }
                    if (f.five && t - f.five < 1.5) { k.acts = [{ act: 'five', s: t - f.five, long: 1.5, side }]; k.face = 'joy'; }
                } else if (b && s >= 0) {
                    k.gaze = other ? gazeTo(f, other) : [0, 0]; const now = b.tracks[f.role].find((q) => s >= q.from && s < q.to);
                    if (now) { const at = now.frozen ? Math.min(s - now.from, 0.75) : s - now.from; k.acts = [{ act: now.act, s: at, long: now.long || now.to - now.from, side: now.side || side }]; k.face = now.face; k.talk = Boolean(now.talk); k.frozen = now.frozen && s - now.from > 0.75 ? b.from + now.from + 0.75 : 0; }
                    const g = now?.gaze || b.def.gazes; if (g === 'front') k.gaze = [Math.sin(f.i) * 0.12, 0.1]; else if (g === 'up') k.gaze = [side * 0.3, -0.95]; else if (g === 'away') k.gaze = [-side * 0.8, -0.2]; else if (g === 'thing' && b.thing) k.gaze = [clamp((b.thing.x - f.x) / 1.4, -1, 1), clamp((1.1 - b.thing.up) * 0.6, -0.95, 0.5)]; else if (Array.isArray(g)) k.gaze = g;
                    if (b.def.move) { const [mx, md, up] = b.def.move(s, f.role, b.cast.length); const was = b.def.move(Math.max(0, s - 0.05), f.role, b.cast.length); k.x = keepIn(f.x + mx); k.d = clamp(f.d + md, 3.7, front + 0.2); k.up += up; if (g === 'way') k.gaze = [Math.sign(mx - was[0]) * 0.8, 0]; if (Math.abs(mx - was[0]) > 0.02 && !up) k.up += Math.abs(Math.sin(t * 9 + f.i)) * 0.09; f.shown = [k.x, k.d]; }
                } else if (!f.walks) {
                    // Nothing asks for it: it looks about, at a friend, at the teacher, and does something of its own now and then.
                    if (t > f.idleAt && (!f.idle || t > f.idle.to)) { const act = pick(f === guest ? ['nod', 'look', 'nod', 'clap', 'explain'] : [...IDLE, ...(CLASS_WAYS[f.me.calling]?.idle || []), MOODS[f.me.mood] || 'nod', ...(night ? ['sleep'] : [])]); const long = act === 'sleep' ? 5 : 1.6 + random() * 1.2; f.idle = { act, from: t, to: t + long, side: random() < 0.5 ? -1 : 1 }; f.idleAt = t + long + 1.6 + random() * 4.5; f.eyes = random() < 0.4 ? null : pick(guest && visit.stage === 'here' ? folk : pupils); }
                    if (f.idle && t < f.idle.to) { k.acts = [{ act: f.idle.act, s: t - f.idle.from, long: f.idle.to - f.idle.from, side: f.idle.side }]; k.face = f.idle.act === 'sleep' ? 'blink' : faceFor(f.idle.act); }
                    k.gaze = f.eyes && f.eyes !== f ? gazeTo(f, f.eyes) : [Math.sin(t * 0.33 + f.i * 2.1) * 0.7, Math.sin(t * 0.21 + f.i) * 0.2];
                }
                return k;
            });
            touched.forEach((from, i) => { const n = t - from; if (n > 3.2) { touched.delete(i); return; } poses.forEach((k, j) => { const f = folk[j]; if (j === i) { k.acts = n < 1.7 ? [{ act: f === guest ? 'cheer' : 'power', s: n, long: 1.7, side: 1 }] : [{ act: 'wave', s: n - 1.7, long: 1.5, side: 1 }]; k.face = 'joy'; k.gaze = [0, 0]; k.talk = n < 1.4; } else if (n > 0.3 && !f.beat && Math.abs(f.x - folk[i].x) < 2.4) { k.gaze = gazeTo(f, folk[i]); k.face = n < 1.1 ? 'wow' : 'joy'; if (n > 1) k.acts = [{ act: 'clap', s: n - 1, long: 2.1, side: 1 }]; } }); });
            return { kids: poses, bubbles, things, bits };
        }
    };
}
