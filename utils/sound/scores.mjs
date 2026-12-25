// The everyday sounds, written for the instruments in ../awardSound/synth.mjs. Pure.
//
// One material: a thumb-piano tine over a touch of wood, with a breath of glass above it, in a small warm
// room. One scale: C pentatonic, where any two notes agree, so presses made in a hurry sound like a tune
// and never like a mistake. Things that open rise, things that close fall, and nothing scolds.
// Everything here stays under one Award star: these are the room, the stars are the show.
//
// How loud a press may be follows how often it happens. An ordinary button is pressed hundreds of times a
// lesson: a low, short, soft touch, felt more than heard. Going somewhere (tabs, clouds, windows) is a
// little clearer, and keeping something (send) clearer still. Only the moments below are meant to be noticed.

import { isEverydaySound } from './cues.mjs';

const ROOM = { size: 0.22, damp: 0.42, mix: 0.24 };
/** Close and dry, so a press is over as soon as it is felt. */
const NEAR = { size: 0.12, damp: 0.6, mix: 0.12 };
const HALL = { size: 0.55, damp: 0.32, mix: 0.3 };

/** C pentatonic, counted in steps from middle C. */
const step = (n) => 60 + 12 * Math.floor(n / 5) + [0, 2, 4, 7, 9][((n % 5) + 5) % 5];

/** One touch: wood under the finger, the tine's note, its glass shadow an octave up. */
function touch(m, t = 0, v = 1, { p = 0, ring = 1, wood = 0.5 } = {}) {
    return [
        ...(wood ? [{ i: 'wood', m: 88, t, v: wood * v, p }] : []),
        { i: 'kalimba', m, t, v: 0.85 * v, p, ring },
        { i: 'celesta', m: m + 12, t: t + 0.006, v: 0.2 * v, p: p || 0.4, ring },
        { i: 'glass', m: m + 24, t: t + 0.014, v: 0.07 * v, p: p || -0.4, ring: 0.5 }
    ];
}

const small = (seconds, peak, notes, hall = ROOM) => ({ seconds, peak, drive: 0.3, hall, notes: notes.flat() });
const run = (i, notes, t, gap, v, more = {}) => notes.map((m, j) => ({ i, m, t: t + j * gap, v: v * (0.75 + 0.25 * j / notes.length), p: (j % 3 - 1) * 0.6, ...more }));
const chord = (i, notes, t, d, v, more = {}) => notes.map((m, j) => ({ i, m, t, d, v, p: notes.length > 1 ? (j / (notes.length - 1)) * 1.4 - 0.7 : 0, ...more }));

// The tune that quick presses walk through: it wanders up, and comes home.
const TAP_TUNE = [5, 6, 7, 6, 8, 7, 6, 4];

const PRESS = {
    tap: (n) => small(0.6, 0.042, [touch(step(TAP_TUNE[n]), 0, 0.7, { ring: 0.6, wood: 0.25 })], NEAR),
    // A row of tabs is a row of tines: each keeps its own pitch, left to right.
    tab: (n) => small(0.8, 0.05, [touch(step(3 + n), 0, 0.7, { p: -0.5, ring: 0.8, wood: 0.25 }), touch(step(5 + n), 0.055, 0.85, { p: 0.5, ring: 0.8, wood: 0 })]),
    // The clouds of the bottom bar: softer, a puff of air and two bells far up in it.
    cloud: (n) => small(1.3, 0.062, [
        { i: 'breath', t: 0, d: 0.32, v: 0.13 },
        { i: 'kalimba', m: step(3 + n), v: 0.8, p: -0.5, ring: 1.3 }, { i: 'kalimba', m: step(5 + n), t: 0.07, v: 0.75, p: 0.5, ring: 1.3 },
        { i: 'celesta', m: step(8 + n), t: 0.14, v: 0.28, ring: 1.2 },
        { i: 'dust', notes: [step(13 + n), step(15 + n)], t: 0.1, d: 0.35, v: 0.22, dense: 18 }
    ], HALL)
};

const FIXED = {
    cloud_nope: () => small(0.7, 0.05, [
        { i: 'kalimba', m: 55, v: 0.7, ring: 0.7 }, { i: 'kalimba', m: 52, t: 0.1, v: 0.7, ring: 0.8 }, { i: 'wood', m: 72, v: 0.3 }
    ]),
    // A window opens: a page lifts, the notes go up. It closes: the same way down, softer.
    open: () => small(0.95, 0.052, [{ i: 'whoosh', t: 0, d: 0.24, v: 0.07 }, touch(step(5), 0, 0.75, { p: -0.5 }), touch(step(7), 0.05, 0.85, { wood: 0 }), touch(step(9), 0.1, 1, { p: 0.5, wood: 0 })]),
    close: () => small(0.75, 0.044, [touch(step(8), 0, 0.85, { p: 0.4 }), touch(step(5), 0.06, 0.9, { p: -0.4, wood: 0.15 })]),
    // A switch: a click of wood, then up for on, down for off.
    on: () => small(0.7, 0.048, [{ i: 'wood', m: 94, v: 0.8 }, touch(step(7), 0.01, 0.7, { wood: 0 }), touch(step(10), 0.065, 1, { wood: 0.3 })]),
    off: () => small(0.6, 0.042, [{ i: 'wood', m: 86, v: 0.8 }, touch(step(8), 0.01, 0.7, { wood: 0 }), touch(step(6), 0.065, 0.8, { wood: 0.3 })]),
    // One of several: a drop of water that lands on its note.
    pick: () => small(0.65, 0.046, [{ i: 'drop', m: step(8), d: 0.07, v: 0.7 }, touch(step(10), 0.045, 0.7, { wood: 0.2 })]),
    next: () => small(0.65, 0.044, [{ i: 'whoosh', t: 0, d: 0.18, v: 0.06, p: 0.5 }, touch(step(7), 0, 0.8, { p: -0.4 }), touch(step(8), 0.05, 0.9, { p: 0.6, wood: 0 })]),
    prev: () => small(0.65, 0.044, [{ i: 'whoosh', t: 0, d: 0.18, v: 0.06, p: -0.5 }, touch(step(8), 0, 0.8, { p: 0.4 }), touch(step(7), 0.05, 0.9, { p: -0.6, wood: 0 })]),
    // Done and kept: a full little chord.
    send: () => small(1.2, 0.075, [
        touch(step(5), 0, 0.8, { p: -0.5 }), touch(step(7), 0.045, 0.8, { wood: 0 }), touch(step(8), 0.09, 0.9, { p: 0.5, wood: 0 }),
        { i: 'celesta', m: step(15), t: 0.15, v: 0.5, ring: 1.3 }, { i: 'dust', notes: [96, 100, 103], t: 0.15, d: 0.3, v: 0.22, dense: 16 }
    ]),
    trash: () => small(0.75, 0.048, [touch(step(5), 0, 0.8), touch(step(3), 0.07, 0.8, { wood: 0.2 }), { i: 'breath', t: 0.05, d: 0.32, v: 0.16 }]),

    // ───────────── Moments ─────────────
    confirm: () => FIXED.send(),
    star1: () => small(1.1, 0.16, [{ i: 'celesta', m: 84, v: 0.9, ring: 1.2 }, { i: 'glass', m: 96, t: 0.01, v: 0.4 }, { i: 'harp', m: 72, v: 0.4 }], HALL),
    star2: () => small(1.5, 0.21, [
        run('celesta', [84, 88, 91], 0, 0.07, 0.95, { ring: 1.2 }), run('harp', [72, 76, 79], 0, 0.07, 0.5),
        { i: 'glass', m: 100, t: 0.16, v: 0.4 }, { i: 'dust', notes: [96, 100, 103], t: 0.14, d: 0.5, v: 0.4, dense: 18 }
    ], HALL),
    star3: () => small(2.4, 0.32, [
        run('harp', [60, 64, 67, 72, 76, 79], 0, 0.045, 0.7), run('celesta', [84, 88, 91, 96], 0.1, 0.06, 0.8, { ring: 1.2 }),
        chord('bell', [84, 88, 91], 0.32, 0.6, 0.6), chord('strings', [60, 67, 76], 0.24, 0.55, 0.45), { i: 'timpani', m: 48, t: 0.32, v: 0.4 },
        { i: 'dust', notes: [96, 100, 103, 108], t: 0.32, d: 1, v: 0.6, dense: 20 }
    ], HALL),
    // Something is taken back: it folds up and slips away.
    star_remove: () => small(1, 0.13, [run('kalimba', [79, 76, 72, 69], 0, 0.065, 0.8), { i: 'breath', t: 0.02, d: 0.4, v: 0.3 }]),
    // A quill: three strokes on paper and a dot.
    writing: () => small(1, 0.16, [
        { i: 'quill', t: 0, d: 0.15, v: 0.8, p: -0.4 }, { i: 'quill', t: 0.18, d: 0.11, v: 0.65 }, { i: 'quill', t: 0.33, d: 0.21, v: 0.8, p: 0.4 },
        { i: 'wood', m: 91, t: 0.59, v: 0.5, p: 0.4 }, { i: 'celesta', m: 91, t: 0.6, v: 0.22 }
    ]),
    magic_chime: () => small(2.2, 0.2, [
        run('celesta', [84, 88, 91, 96, 100], 0, 0.065, 0.8, { ring: 1.4 }), run('glass', [96, 103, 108], 0.2, 0.09, 0.35),
        chord('harp', [60, 67, 76], 0, 0.4, 0.4), { i: 'dust', notes: [96, 100, 103, 108], t: 0.2, d: 0.9, v: 0.5, dense: 20 }
    ], HALL),
    magic_chime_short: () => small(1.2, 0.14, [
        run('celesta', [91, 96], 0, 0.07, 0.9, { ring: 1.2 }), { i: 'glass', m: 103, t: 0.09, v: 0.3 }, { i: 'dust', notes: [100, 103, 108], t: 0.08, d: 0.4, v: 0.35, dense: 16 }
    ], HALL),
    // Real coins: three fall, one spins.
    cash: () => small(1.3, 0.2, [
        ...[[91, 0], [95, 0.07], [98, 0.13], [103, 0.21]].map(([m, t], j) => [{ i: 'coin', m, t, v: 0.65 + j * 0.1, p: (j % 3 - 1) * 0.6 }]),
        { i: 'wood', m: 84, v: 0.4 }, { i: 'coin', m: 103, t: 0.3, v: 0.3, p: 0.5 }, { i: 'coin', m: 103, t: 0.36, v: 0.2, p: 0.5 }
    ]),
    quiz_open: () => small(1.8, 0.24, [
        run('harp', [60, 64, 67, 72, 76, 79], 0, 0.05, 0.7), chord('bell', [84, 88], 0.3, 0.5, 0.5), chord('horn', [60, 67, 72], 0.28, 0.4, 0.4)
    ], HALL),
    quiz_question_in: () => small(0.9, 0.13, [{ i: 'whoosh', t: 0, d: 0.22, v: 0.08 }, touch(step(8), 0.04), touch(step(10), 0.11, 0.8, { wood: 0 })]),
    quiz_student_reveal: () => small(1.1, 0.16, [{ i: 'drop', m: 84, d: 0.08, v: 0.6 }, { i: 'celesta', m: 88, t: 0.05, v: 0.8, ring: 1.2 }, { i: 'celesta', m: 91, t: 0.12, v: 0.7, ring: 1.2 }], HALL),
    quiz_correct: () => small(1.6, 0.24, [run('marimba', [72, 76, 79, 84], 0, 0.065, 0.9, { ring: 1.3 }), chord('bell', [84, 88, 91], 0.24, 0.5, 0.5), { i: 'dust', notes: [96, 100, 103], t: 0.24, d: 0.6, v: 0.4, dense: 18 }], HALL),
    quiz_wrong: () => small(0.9, 0.13, [{ i: 'marimba', m: 60, v: 0.8 }, { i: 'marimba', m: 57, t: 0.12, v: 0.8, ring: 1.3 }]),
    quiz_tier_reveal: () => small(2.4, 0.3, [
        run('harp', [60, 64, 67, 72, 76], 0, 0.055, 0.7), { i: 'timpani', m: 48, t: 0.3, v: 0.5 }, chord('horn', [60, 64, 67, 72], 0.3, 0.6, 0.5),
        chord('bell', [79, 84, 88], 0.3, 0.7, 0.6), { i: 'dust', notes: [91, 96, 100, 103], t: 0.3, d: 1, v: 0.5, dense: 20 }
    ], HALL),
    quiz_confetti_pop: () => small(1.1, 0.17, [{ i: 'wood', m: 76, v: 1 }, { i: 'drop', m: 72, d: 0.06, v: 0.8 }, run('celesta', [84, 88, 91], 0.03, 0.04, 0.7), { i: 'patter', t: 0.08, d: 0.6, v: 0.5 }]),
    ceremony_gling: () => small(0.8, 0.07, [{ i: 'glass', m: 91, v: 0.7, ring: 0.7 }, { i: 'celesta', m: 103, t: 0.01, v: 0.2 }], HALL),
    // The egg taps, cracks, and somebody small says hello.
    familiar_hatch: () => small(2.3, 0.3, [
        { i: 'wood', m: 82, v: 0.7, p: -0.4 }, { i: 'wood', m: 86, t: 0.13, v: 0.9, p: 0.4 }, { i: 'patter', t: 0.24, d: 0.3, v: 0.6 },
        { i: 'drop', m: 84, t: 0.34, d: 0.09, v: 0.6 }, run('celesta', [79, 84, 88, 91, 96], 0.34, 0.06, 0.8, { ring: 1.3 }),
        chord('strings', [60, 67, 76], 0.36, 0.6, 0.45), { i: 'dust', notes: [96, 100, 103], t: 0.5, d: 0.9, v: 0.5, dense: 20 }
    ], HALL),
    familiar_levelup: () => small(2.6, 0.34, [
        chord('horn', [60, 64, 67], 0, 0.14, 0.5), chord('horn', [65, 69, 72], 0.17, 0.14, 0.6), chord('brass', [67, 72, 76, 79], 0.34, 0.5, 0.45),
        run('harp', [60, 67, 72, 76, 79, 84], 0, 0.055, 0.6), chord('bell', [84, 88, 91], 0.34, 0.7, 0.6), { i: 'timpani', m: 48, t: 0.34, v: 0.5 },
        { i: 'dust', notes: [96, 100, 103], t: 0.34, d: 1.1, v: 0.6, dense: 22 }
    ], HALL),
    // A short call for a hero. Three stars in Award Stars still tower over it.
    hero_fanfare: () => small(3.4, 0.46, [
        ...[[67, 0], [67, 0.14], [72, 0.28]].map(([m, t]) => chord('brass', [m - 7, m, m + 5], t, 0.09, 0.6)),
        { i: 'timpani', m: 48, t: 0.46, v: 0.8 }, { i: 'crash', t: 0.46, d: 1.6, v: 0.3 },
        chord('brass', [60, 67, 72, 76, 79], 0.46, 0.8, 0.8), chord('strings', [60, 72, 76, 84], 0.46, 1.1, 0.6), chord('bell', [84, 88, 91], 0.46, 0.9, 0.7),
        { i: 'dust', notes: [91, 96, 100, 103], t: 0.46, d: 1.6, v: 0.6, dense: 22 }
    ], HALL)
};

/** The score behind a name, or null. */
export function everydayScore(name) {
    if (!isEverydaySound(name)) return null;
    if (Object.hasOwn(FIXED, name)) return FIXED[name]();
    const [family, n] = name.split('_');
    return PRESS[family](Number(n));
}

/** Cut the silent end off a recording: it keeps a hundred small sounds light in memory. */
export function trimTail({ left, right }, rate, floor = 0.0004) {
    let end = left.length;
    while (end > 1 && Math.abs(left[end - 1]) < floor && Math.abs(right[end - 1]) < floor) end -= 1;
    const length = Math.min(left.length, end + Math.round(0.02 * rate));
    const fade = Math.min(length, Math.round(0.03 * rate));
    const cut = (samples) => {
        const out = samples.slice(0, length);
        for (let i = 0; i < fade; i += 1) out[length - 1 - i] *= i / fade;
        return out;
    };
    return { left: cut(left), right: cut(right) };
}
