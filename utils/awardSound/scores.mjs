// The music of Award Stars, written for the little orchestra in synth.mjs. Pure.
//
// One star is a spark: two notes and a glint. Two stars are a shine: a lift, a warm chord, bells.
// Three are a supernova: a drum, a brass "ta-da-DAAA", a whole hall singing, a cymbal and falling stars.
// The virtue colours all three without changing their size. Each has a key, a little tune and an
// instrument of its own, and tapping a virtue plays the tune's first notes: the stars answer it.
//
// Names: award_1 … award_3, award_2_respect, virtue_focus, boon_launch, welcome_back_2 (all of them: cues.mjs).

import { MOMENT_BEATS, isAwardSound } from './cues.mjs';

const C4 = 60;

/** key: semitones from C. tune: four notes above middle C (semitones). beat: how the tune swings. */
export const VIRTUE_VOICES = {
    // Wooden bars played by two friends, always in pairs, and hands that clap together.
    teamwork: { key: 0, tune: [[7, 12], [12, 16], [16, 19], [19, 24]], lead: 'marimba', ring: 1.3, beat: [0, 1, 2, 3], glint: 31 },
    // A playful xylophone that hops off the beat, over a surprising bright fourth.
    creativity: { key: 3, tune: [[7], [18], [14], [24]], lead: 'xylo', ring: 1.5, beat: [0, 0.7, 2, 2.7], glint: 30 },
    // A noble horn on open fifths, with a chapel bell far away.
    respect: { key: -2, tune: [[0], [7], [12], [19]], lead: 'horn', ring: 1, beat: [0, 1, 2, 3], glint: 24 },
    // Clear glass, step by step towards one point.
    focus: { key: 2, tune: [[16], [19], [23], [24]], lead: 'glass', ring: 1, beat: [0, 1, 2, 3], glint: 36 }
};
const PLAIN = { key: 0, tune: [[7], [12], [16], [19]], lead: 'harp', ring: 1.2, beat: [0, 1, 2, 3], glint: 28 };

const LEVEL = { marimba: 1, xylo: 0.9, horn: 0.95, glass: 0.95, harp: 1, bell: 1 };

const each = (list, make) => list.flatMap((m, j) => make(m, j));
const chord = (i, notes, t, d, v, more = {}) => notes.map((m, j) => ({ i, m, t, d, v, p: notes.length > 1 ? (j / (notes.length - 1)) * 1.6 - 0.8 : 0, ...more }));
const sweep = (i, notes, t, step, v, more = {}) => notes.map((m, j) => ({ i, m, t: t + j * step, d: 0.2, v: v * (0.7 + 0.3 * j / notes.length), p: (j % 3 - 1) * 0.7, ...more }));

/** The virtue's tune on its own instrument. */
function sing(voice, root, t, beat, v, count = 4) {
    return voice.tune.slice(0, count).flatMap((notes, j) => notes.map((n, k) => ({
        i: voice.lead, m: root + n, t: t + voice.beat[j] * beat, d: beat * 1.5, ring: voice.ring, v: v * LEVEL[voice.lead] * (k ? 0.8 : 1), p: k ? 0.6 : notes.length > 1 ? -0.6 : 0
    })));
}

// ───────────── The stars. The flying stars land in the tally 0.64 s after the tap. ─────────────

function spark(voice) {
    const root = C4 + voice.key;
    return {
        seconds: 1.5, peak: 0.2, drive: 0.35, hall: { size: 0.25, mix: 0.24 },
        notes: [
            ...sing(voice, root + 12, 0, 0.085, 0.75, 2),
            { i: 'bell', m: root + 24, t: 0.02, v: 0.34 },
            { i: 'glass', m: root + voice.glint, t: 0.66, v: 0.42 }
        ]
    };
}

function shine(voice) {
    const root = C4 + voice.key;
    const land = 0.34;
    return {
        seconds: 2.7, peak: 0.44, drive: 0.55, hall: { size: 0.5, mix: 0.3 },
        notes: [
            { i: 'whoosh', t: 0, d: 0.44, v: 0.34 },
            ...sing(voice, root + 12, 0, 0.085, 0.85),
            ...chord('harp', [root - 5, root + 2, root + 7], 0, 0.3, 0.5),
            // The lift opens into a warm chord.
            { i: 'timpani', m: root - 24, t: land, v: 0.6 },
            ...chord('brass', [root, root + 7, root + 12, root + 16], land, 0.34, 0.5),
            ...chord('strings', [root + 12, root + 16, root + 19], land, 0.8, 0.5),
            ...chord('bell', [root + 24, root + 28, root + 31], land, 0.5, 0.6),
            ...(voice.lead === 'marimba' ? [{ i: 'clap', t: land, v: 0.4 }] : []),
            ...(voice.lead === 'horn' ? [{ i: 'chapel', m: root + 12, t: land, v: 0.6 }] : []),
            { i: 'dust', notes: [36, 40, 43, 48].map((n) => root + n), t: land, d: 0.8, v: 0.7, dense: 20 },
            ...sweep('glass', [root + 31, root + 36], 0.66, 0.1, 0.6)
        ]
    };
}

function supernova(voice) {
    const root = C4 + voice.key;
    // The old "victory" cadence: two great steps up and home, landing as the stars do.
    const [first, second, land] = [0, 0.32, 0.64];
    const flat6 = root - 4;
    const flat7 = root - 2;
    const triad = (r) => [r, r + 4, r + 7, r + 12];
    const echo = land + 0.52;
    return {
        seconds: 5, peak: 0.88, drive: 1.35, hall: { size: 0.95, mix: 0.36, damp: 0.28 },
        notes: [
            { i: 'boom', m: flat6 - 24, t: first, d: 0.16, v: 0.7 },
            { i: 'timpani', m: flat6 - 12, t: first, v: 0.7 },
            ...chord('brass', triad(flat6), first, 0.22, 0.6),
            { i: 'timpani', m: flat7 - 12, t: second, v: 0.8 },
            ...chord('brass', triad(flat7), second, 0.22, 0.72),
            { i: 'riser', t: 0.04, d: land - 0.02, v: 0.42 },
            ...sweep('harp', [0, 4, 7, 12, 16, 19, 24, 28, 31, 36].map((n) => root + n), 0.14, 0.05, 0.55),
            ...sweep('timpani', [0, 0, 0, 0].map((n) => root - 17 + n), 0.42, 0.055, 0.42),
            // Home. Everyone at once.
            { i: 'boom', m: root - 24, t: land, d: 0.42, v: 1 },
            { i: 'timpani', m: root - 24, t: land, v: 1, ring: 1.5 },
            { i: 'crash', t: land, d: 2.6, v: 0.85 },
            // The wave that runs over the other clouds (features/awardWavePlan.mjs leaves with this chord).
            { i: 'whoosh', t: land + 0.05, d: 0.95, v: 0.6, p: -0.5 },
            { i: 'whoosh', t: land + 0.2, d: 0.95, v: 0.5, p: 0.6 },
            ...chord('brass', [root - 12, root, root + 7, root + 12, root + 16, root + 19], land, 1.05, 0.95),
            ...chord('strings', [root, root + 12, root + 16, root + 24, root + 28], land, 1.9, 0.9),
            ...chord('choir', [root + 7, root + 12, root + 16, root + 19], land, 1.9, 0.85),
            ...chord('bell', [root + 12, root + 24, root + 28, root + 31], land, 1, 0.8, { ring: 1.6 }),
            ...(voice.lead === 'marimba' ? [land, echo + 0.12, echo + 0.36].map((t) => ({ i: 'clap', t, v: 0.8 })) : []),
            ...(voice.lead === 'horn' ? [land, echo + 0.48].map((t) => ({ i: 'chapel', m: root, t, v: 1 })) : []),
            // The virtue's own tune rings out over the hall.
            ...sing(voice, root + 12, echo, 0.12, 1),
            ...sing({ ...voice, lead: 'bell', ring: 1 }, root + 12, echo, 0.12, 0.6),
            { i: 'boom', m: root - 24, t: echo + 0.4, d: 0.24, v: 0.5 },
            { i: 'timpani', m: root - 24, t: echo + 0.4, v: 0.7 },
            // And the stars come down.
            { i: 'dust', notes: [24, 28, 31, 36, 40, 43].map((n) => root + n), t: land, d: 2.6, v: 1, dense: 30 },
            ...sweep('glass', [48, 43, 40, 36, 31, 28, 24].map((n) => root + n), echo + 0.62, 0.1, 0.5)
        ]
    };
}

/** Choosing a virtue: the first notes of its tune, quick and quiet. */
function pick(voice) {
    const root = C4 + voice.key + 12;
    return { seconds: 0.9, peak: 0.13, drive: 0.3, hall: { size: 0.2, mix: 0.2 }, notes: sing(voice, root, 0, 0.075, 0.8, 2) };
}

// ───────────── Small answers to a tap ─────────────

const SMALL = {
    // A soft wooden tick: the ordinary tap inside Award Stars.
    award_tap: { seconds: 0.35, peak: 0.1, drive: 0.3, hall: { size: 0.1, mix: 0.12 }, notes: [{ i: 'marimba', m: 79, v: 0.6 }, { i: 'glass', m: 91, t: 0.01, v: 0.16, ring: 0.3 }] },
    virtue_off: { seconds: 0.5, peak: 0.08, drive: 0.3, hall: { size: 0.1, mix: 0.12 }, notes: [{ i: 'marimba', m: 74, v: 0.5 }, { i: 'marimba', m: 69, t: 0.07, v: 0.45 }] },
    // Taking stars back: they fold up and slip away. Never a scolding.
    award_undo: {
        seconds: 1.1, peak: 0.15, drive: 0.3, hall: { size: 0.3, mix: 0.24 },
        notes: [...sweep('harp', [79, 74, 71, 67], 0, 0.065, 0.6), { i: 'breath', t: 0.02, d: 0.4, v: 0.35 }]
    },
    // The cloud turns grey: a sigh and a few drops.
    award_away: {
        seconds: 1.5, peak: 0.14, drive: 0.3, hall: { size: 0.4, mix: 0.3 },
        notes: [{ i: 'breath', t: 0, d: 0.7, v: 0.3 }, ...sweep('glass', [76, 72, 69], 0.02, 0.14, 0.4), { i: 'patter', t: 0.2, d: 0.8, v: 0.7 }]
    },
    // The sun is out again: two steps up.
    award_here: {
        seconds: 1.5, peak: 0.2, drive: 0.35, hall: { size: 0.4, mix: 0.28 },
        notes: [...sweep('harp', [67, 72, 76, 79], 0, 0.06, 0.7), ...chord('bell', [84, 88], 0.26, 0.4, 0.5), { i: 'dust', notes: [96, 100, 103], t: 0.26, d: 0.5, v: 0.5, dense: 16 }]
    }
};

// ───────────── The whole class shines ─────────────

function wholeClass() {
    const root = 55;
    return {
        seconds: 4.2, peak: 0.6, drive: 0.8, hall: { size: 0.9, mix: 0.36 },
        notes: [
            ...sweep('harp', [0, 4, 7, 12, 16, 19, 24, 28, 31].map((n) => root + n), 0, 0.07, 0.7),
            ...sweep('bell', [12, 16, 19, 24].map((n) => root + n), 0.1, 0.14, 0.6),
            { i: 'riser', t: 0.1, d: 0.6, v: 0.25 },
            { i: 'timpani', m: root - 24, t: 0.7, v: 0.8 },
            { i: 'crash', t: 0.7, d: 1.8, v: 0.4 },
            ...chord('choir', [root + 7, root + 12, root + 16, root + 19], 0.55, 2.1, 0.95),
            ...chord('strings', [root, root + 7, root + 16, root + 24], 0.6, 2, 0.8),
            ...chord('brass', [root, root + 7, root + 12, root + 16], 0.7, 0.9, 0.5),
            ...chord('bell', [root + 24, root + 28, root + 31], 0.7, 1, 0.7, { ring: 1.4 }),
            { i: 'dust', notes: [24, 28, 31, 36].map((n) => root + 12 + n), t: 0.7, d: 2, v: 0.8, dense: 24 }
        ]
    };
}

// ───────────── The big moments (their pictures: ui/awardMoments.js, features/welcomeBack.js) ─────────────

// D major: heralds call, the crown falls and lands, the laurel grows, the bonus star flies home.
function heroCrown() {
    const { crown, laurel, gift, fly, home } = MOMENT_BEATS.hero;
    const D = 62;
    return {
        seconds: 6.8, peak: 0.86, drive: 1.2, hall: { size: 1, mix: 0.36, damp: 0.28 },
        notes: [
            // Ta, ta-ta taaa.
            ...each([[0, 0.12, D], [0.2, 0.08, D], [0.31, 0.08, D], [0.42, 0.42, D + 7]], ([t, d, m]) => chord('brass', [m, m + 7, m + 12], t, d, 1)),
            { i: 'timpani', m: D - 24, t: 0, v: 0.6 },
            { i: 'riser', t: 0.42, d: crown - 0.42, v: 0.36 },
            ...sweep('timpani', Array(8).fill(D - 17), 0.56, 0.055, 0.45),
            // The crown.
            { i: 'boom', m: D - 24, t: crown, d: 0.4, v: 1 },
            { i: 'timpani', m: D - 24, t: crown, v: 1, ring: 1.5 },
            { i: 'crash', t: crown, d: 2.4, v: 0.75 },
            ...chord('brass', [D - 12, D, D + 7, D + 12, D + 16], crown, 0.8, 0.95),
            ...chord('choir', [D + 4, D + 7, D + 12, D + 16], crown, 2, 0.9),
            ...chord('strings', [D, D + 7, D + 16, D + 24], crown, 2.2, 0.8),
            ...chord('bell', [D + 12, D + 24, D + 28], crown, 1, 0.8, { ring: 1.6 }),
            { i: 'chapel', m: D, t: crown, v: 0.8 },
            ...sweep('harp', [0, 4, 7, 12, 16, 19, 24, 28, 31, 36].map((n) => D + n), laurel, 0.06, 0.6),
            { i: 'dust', notes: [24, 28, 31, 36, 40].map((n) => D + n), t: crown, d: 1.8, v: 0.8, dense: 24 },
            // The bonus star: a step away and home again.
            ...chord('brass', [D + 5, D + 9, D + 12], gift, 0.3, 0.6),
            ...chord('bell', [D + 29, D + 33], gift, 0.5, 0.7),
            { i: 'whoosh', t: fly, d: home - fly + 0.1, v: 0.5 },
            ...sweep('glass', [24, 28, 31, 36, 40].map((n) => D + n), fly, (home - fly) / 5, 0.55),
            { i: 'timpani', m: D - 12, t: home, v: 0.8 },
            { i: 'boom', m: D - 24, t: home, d: 0.2, v: 0.5 },
            ...chord('brass', [D, D + 7, D + 12, D + 16], home, 0.6, 0.7),
            ...chord('strings', [D + 4, D + 12, D + 19], home, 0.9, 0.7),
            ...chord('bell', [D + 24, D + 31, D + 36], home, 1, 0.85, { ring: 1.4 }),
            { i: 'dust', notes: [36, 40, 43].map((n) => D + n), t: home, d: 1, v: 0.8, dense: 22 }
        ]
    };
}

const A = 57; // The Hero's Boon, in A major.

const MOMENTS = {
    // Two heartbeats, and the harp lifts the heart out.
    boon_launch: () => ({
        seconds: 2.8, peak: 0.4, drive: 0.6, hall: { size: 0.7, mix: 0.32 },
        notes: [
            ...chord('strings', [A, A + 7], 0, 1.2, 0.5),
            ...each([[0.5, 0.9], [0.64, 0.6], [0.8, 0.95], [0.94, 0.6]], ([t, v]) => [{ i: 'boom', m: A - 24, t, d: 0.09, v }]),
            ...sweep('harp', [0, 4, 7, 12, 16, 19, 24].map((n) => A + n), 0.95, 0.065, 0.7),
            { i: 'glass', m: A + 28, t: 1.42, v: 0.5 }
        ]
    }),
    // The heart crosses the sky on strings, each trail light a glass note.
    boon_fly: () => ({
        seconds: 3, peak: 0.36, drive: 0.6, hall: { size: 0.9, mix: 0.4 },
        notes: [
            { i: 'whoosh', t: 0, d: 1.4, v: 0.4 },
            ...chord('strings', [A + 5, A + 9, A + 12], 0, 0.75, 0.75),
            ...chord('strings', [A + 7, A + 11, A + 14], 0.72, 0.75, 0.9),
            ...sweep('glass', [17, 21, 24, 26, 29, 31, 33, 35].map((n) => A + n), 0.05, 0.165, 0.6)
        ]
    }),
    // It opens: a hug of a chord, not a trumpet.
    boon_land: () => ({
        seconds: 4.6, peak: 0.72, drive: 1, hall: { size: 1, mix: 0.4 },
        notes: [
            { i: 'boom', m: A - 24, t: 0, d: 0.36, v: 0.9 },
            { i: 'timpani', m: A - 12, t: 0, v: 0.6 },
            { i: 'crash', t: 0, d: 2, v: 0.35 },
            ...chord('choir', [A + 4, A + 7, A + 12, A + 16], 0, 2.1, 1),
            ...chord('strings', [A, A + 7, A + 11, A + 16, A + 24], 0, 2.2, 0.95),
            ...chord('horn', [A, A + 7, A + 12], 0, 1.4, 0.8),
            ...chord('bell', [A + 24, A + 28, A + 31, A + 35], 0.01, 1, 0.8, { ring: 1.5 }),
            ...sweep('harp', [12, 16, 19, 24, 28, 31, 36].map((n) => A + n), 0.12, 0.07, 0.6),
            // The gift itself: "for you".
            ...sweep('bell', [31, 28, 36].map((n) => A + n), 0.75, 0.2, 0.7),
            { i: 'dust', notes: [24, 28, 31, 35, 36].map((n) => A + 12 + n), t: 0.05, d: 2.2, v: 0.9, dense: 24 }
        ]
    }),
    boon_fizzle: () => ({
        seconds: 1.6, peak: 0.15, drive: 0.3, hall: { size: 0.5, mix: 0.3 },
        notes: [...sweep('glass', [A + 19, A + 16, A + 12], 0, 0.16, 0.5), { i: 'breath', t: 0.05, d: 0.6, v: 0.3 }]
    }),
    hero_crown: heroCrown,
    // The month's gift from the teacher: a drum for the seal, then one star, then the second and the hall.
    teacher_boon: () => {
        const { first, second } = MOMENT_BEATS.teacher;
        const F = 65;
        return {
            seconds: 5, peak: 0.84, drive: 1.2, hall: { size: 0.95, mix: 0.36 },
            notes: [
                ...sweep('harp', [0, 4, 7, 12, 16, 19, 24].map((n) => F - 12 + n), 0.05, 0.06, 0.6),
                { i: 'riser', t: 0, d: first, v: 0.25 },
                { i: 'timpani', m: F - 24, t: first, v: 0.8 },
                ...chord('brass', [F - 7, F, F + 5], first, 0.26, 0.7),
                ...chord('bell', [F + 17, F + 21], first, 0.5, 0.8),
                { i: 'boom', m: F - 36, t: second, d: 0.42, v: 1 },
                { i: 'timpani', m: F - 24, t: second, v: 1, ring: 1.4 },
                { i: 'crash', t: second, d: 2.2, v: 0.7 },
                ...chord('brass', [F - 12, F - 5, F, F + 4, F + 7], second, 0.9, 0.95),
                ...chord('choir', [F, F + 4, F + 7, F + 12], second, 1.9, 0.9),
                ...chord('strings', [F - 12, F, F + 12, F + 16], second, 2, 0.8),
                ...chord('bell', [F + 19, F + 24, F + 28], second, 1, 0.9, { ring: 1.5 }),
                { i: 'dust', notes: [24, 28, 31, 36].map((n) => F + n), t: second, d: 2, v: 0.9, dense: 24 }
            ]
        };
    }
};

// G major: rain, the clouds part, the sun climbs, a rainbow, and the stars drop in one by one.
function welcomeBack(tokens) {
    const { part, sun, rainbow, star, starStep } = MOMENT_BEATS.welcome;
    const G = 55;
    const last = star + (tokens - 1) * starStep;
    return {
        seconds: last + 3, peak: 0.62, drive: 0.85, hall: { size: 0.85, mix: 0.36 },
        notes: [
            { i: 'patter', t: 0, d: part + 0.2, v: 1 },
            ...sweep('glass', [G + 16, G + 12], 0.15, 0.3, 0.3),
            { i: 'whoosh', t: part - 0.2, d: 0.9, v: 0.45 },
            // Sunrise: the whole band leans in.
            { i: 'riser', t: sun, d: rainbow - sun, v: 0.16 },
            ...chord('strings', [G, G + 7, G + 12], sun, rainbow - sun + 0.2, 0.7),
            ...chord('horn', [G + 7, G + 12], sun + 0.1, rainbow - sun, 0.8),
            ...chord('choir', [G + 5, G + 9, G + 12, G + 17], rainbow, star - rainbow, 0.8),
            // Seven colours, seven notes.
            ...sweep('harp', [12, 14, 16, 19, 21, 24, 28].map((n) => G + n), rainbow, 0.075, 0.7),
            // The stars.
            ...each(Array.from({ length: tokens }, (_, j) => j), (j) => chord('bell', [G + 24 + [0, 4, 7][j % 3], G + 31 + [0, 5, 5][j % 3]], star + j * starStep, 0.4, 0.8)),
            { i: 'timpani', m: G - 12, t: last, v: 0.8 },
            { i: 'crash', t: last, d: 1.8, v: 0.35 },
            ...chord('brass', [G, G + 7, G + 12, G + 16], last, 0.7, 0.6),
            ...chord('choir', [G + 7, G + 12, G + 16, G + 19], last, 1.4, 0.9),
            ...chord('strings', [G, G + 12, G + 16, G + 24], last, 1.5, 0.8),
            { i: 'dust', notes: [24, 28, 31, 36].map((n) => G + 12 + n), t: last, d: 1.4, v: 0.8, dense: 22 }
        ]
    };
}

const STARS = { 1: spark, 2: shine, 3: supernova };

/** The score behind a name, or null. */
export function awardScore(name) {
    if (!isAwardSound(name)) return null;
    if (Object.hasOwn(SMALL, name)) return SMALL[name];
    if (Object.hasOwn(MOMENTS, name)) return MOMENTS[name]();
    if (name === 'award_whole') return wholeClass();
    const [family, a, b] = name.split('_');
    if (family === 'virtue') return pick(VIRTUE_VOICES[a]);
    if (family === 'welcome') return welcomeBack(Number(b));
    return STARS[a](VIRTUE_VOICES[b] || PLAIN);
}
