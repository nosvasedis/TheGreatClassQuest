// The Familiars' sounds, written for the orchestra of utils/awardSound/synth.mjs and the throats of
// throat.mjs. Pure. Every species has a key, a little tune and an instrument of its own: the Den opens
// with it, an egg hums it before it cracks, and a new form steps out to it.
//
// Names: cues.mjs. Everything here is softer than one award star, except the moments.

import { renderScore } from '../awardSound/synth.mjs';
import { MOMENT, isFamiliarSound } from './cues.mjs';
import { THROATS } from './throat.mjs';
import { voiceNotes } from './voices.mjs';

const C4 = 60;

/** key: semitones from C. tune: five notes (semitones). third: 4 bright, 3 mysterious. */
export const THEMES = {
    emberfang: { key: -3, tune: [0, 7, 12, 16, 19], third: 4, lead: 'horn', beat: 0.17 },
    frostpaw: { key: 4, tune: [12, 19, 16, 23, 24], third: 4, lead: 'glass', beat: 0.15 },
    thornback: { key: -5, tune: [7, 9, 12, 16, 12], third: 4, lead: 'marimba', beat: 0.17 },
    veilshade: { key: 1, tune: [12, 15, 19, 22, 19], third: 3, lead: 'harp', beat: 0.17 },
    sparkling: { key: 2, tune: [7, 12, 16, 19, 24], third: 4, lead: 'bell', beat: 0.12 },
    tidefin: { key: 5, tune: [7, 12, 9, 16, 19], third: 4, lead: 'marimba', beat: 0.13 },
    stormwing: { key: -2, tune: [0, 7, 14, 12, 19], third: 4, lead: 'horn', beat: 0.16 },
    gemshell: { key: 0, tune: [7, 12, 14, 19, 24], third: 4, lead: 'glass', beat: 0.2 },
    starfoal: { key: 3, tune: [7, 12, 14, 18, 19], third: 4, lead: 'harp', beat: 0.15 },
    cloverhop: { key: -5, tune: [12, 7, 12, 16, 19], third: 4, lead: 'xylo', beat: 0.12 }
};

const triad = (r, third) => [r, r + third, r + 7, r + 12];
const chord = (i, notes, t, d, v, more = {}) => notes.map((m, j) => ({ i, m, t, d, v, p: notes.length > 1 ? (j / (notes.length - 1)) * 1.6 - 0.8 : 0, ...more }));
const run = (i, notes, t, step, v, more = {}) => notes.map((m, j) => ({ i, m, t: t + j * step, d: 0.2, v, p: (j % 3 - 1) * 0.6, ...more }));
const theme = ({ key, tune, lead, beat }, t, v, { up = 0, i = lead, slow = 1, count = 5 } = {}) => tune.slice(0, count).map((n, j) => ({ i, m: C4 + key + n + up, t: t + j * beat * slow, d: beat * slow * (j === count - 1 ? 3 : 1.2), v: v * (0.8 + 0.05 * j), p: (j % 2) * 0.6 - 0.3 }));

// ───────────── The feet, the food, the tricks, the air at home ─────────────

const STEPS = {
    emberfang: [{ i: 'thud', hz: 92, brush: 0.4, tone: 1300, d: 0.07 }, { i: 'crunch', hz: 3000, bits: 2, d: 0.03, t: 0.01, v: 0.25 }],
    frostpaw: [{ i: 'crunch', hz: 2600, bits: 5, d: 0.07, v: 0.8 }, { i: 'thud', hz: 150, brush: 0.1, d: 0.03, v: 0.4 }],
    thornback: [{ i: 'thud', hz: 72, brush: 0.5, tone: 700, d: 0.09 }, { i: 'crunch', hz: 1500, bits: 3, d: 0.06, t: 0.02, v: 0.3 }],
    veilshade: [{ i: 'thud', hz: 130, brush: 0.35, tone: 500, d: 0.03 }],
    sparkling: [{ i: 'wind', from: 900, to: 1600, d: 0.12, v: 0.8 }, { i: 'glass', m: 98, t: 0.03, v: 0.12 }],
    tidefin: [{ i: 'thud', hz: 140, brush: 0.4, tone: 1100, d: 0.03, v: 0.6 }, { i: 'bloop', from: 320, to: 640, t: 0.02, d: 0.05, v: 0.5 }],
    stormwing: [{ i: 'wind', from: 380, to: 800, d: 0.16, v: 1 }],
    gemshell: [{ i: 'thud', hz: 64, brush: 0.35, tone: 500, d: 0.1 }, { i: 'glass', m: 91, t: 0.02, v: 0.1, ring: 0.4 }],
    starfoal: [{ i: 'marimba', m: 74, v: 0.5, ring: 0.5 }, { i: 'marimba', m: 71, t: 0.075, v: 0.4, ring: 0.5 }, { i: 'glass', m: 103, t: 0.02, v: 0.08 }],
    cloverhop: [{ i: 'thud', hz: 105, brush: 0.4, tone: 1700, d: 0.04 }, { i: 'bloop', from: 170, to: 330, d: 0.06, v: 0.4 }]
};

const bite = (hz, bits, v = 1) => [{ i: 'crunch', hz, bits, d: 0.13, v }, { i: 'crunch', hz: hz * 0.8, bits: Math.ceil(bits / 2), d: 0.1, t: 0.2, v: v * 0.6 }, { i: 'bloop', from: 240, to: 150, t: 0.36, d: 0.06, v: 0.35 }];
const MUNCHES = {
    emberfang: [...bite(2300, 7), { i: 'wind', from: 1300, to: 400, t: 0.3, d: 0.25, v: 0.35 }],
    frostpaw: bite(1300, 4, 0.8),
    thornback: [...bite(1100, 4, 0.7), { i: 'bloop', from: 500, to: 260, d: 0.05, v: 0.5 }],
    veilshade: bite(2700, 9),
    sparkling: [0, 0.1, 0.2].map((t, j) => ({ i: 'bloop', from: 500 + j * 90, to: 850 + j * 120, t, d: 0.06, v: 0.6 })),
    tidefin: bite(1900, 6),
    stormwing: bite(3100, 5),
    gemshell: [...bite(3600, 6, 0.6), { i: 'glass', m: 96, v: 0.4 }, { i: 'glass', m: 100, t: 0.12, v: 0.3 }],
    starfoal: [...bite(2500, 7, 0.8), { i: 'glass', m: 99, t: 0.05, v: 0.25 }],
    cloverhop: [...bite(2900, 8), { i: 'crunch', hz: 2600, bits: 5, d: 0.1, t: 0.1, v: 0.6 }]
};

const TRICKS = {
    emberfang: [{ i: 'wind', from: 300, to: 2400, d: 0.7, v: 1, swell: 1.6 }, { i: 'crunch', hz: 3200, bits: 9, d: 0.5, t: 0.35, v: 0.4 }, { i: 'boom', m: 41, t: 0.42, d: 0.2, v: 0.5 }],
    frostpaw: [{ i: 'wind', from: 3000, to: 5200, d: 0.6, v: 0.5 }, { i: 'dust', notes: [88, 92, 95, 100], t: 0.2, d: 0.9, v: 0.8, dense: 26 }, { i: 'crunch', hz: 4200, bits: 8, d: 0.25, t: 0.45, v: 0.6 }],
    thornback: [0, 0.09, 0.17, 0.24, 0.3].map((t, j) => ({ i: 'crunch', hz: 1100 + j * 200, bits: 3, d: 0.06, t, v: 0.9 })).concat({ i: 'marimba', m: 55, t: 0.36, v: 0.8 }, { i: 'marimba', m: 62, t: 0.46, v: 0.8 }),
    veilshade: [{ i: 'wind', from: 1800, to: 220, d: 0.9, v: 0.9 }, ...chord('choir', [61, 64, 68], 0.1, 0.6, 0.35)],
    sparkling: [{ i: 'wind', from: 900, to: 4500, d: 0.5, v: 0.4 }, ...run('bell', [74, 78, 81, 86, 90, 93], 0.05, 0.06, 0.6)],
    tidefin: [...[0, 0.07, 0.15, 0.22].map((t, j) => ({ i: 'bloop', from: 300 + j * 90, to: 700 + j * 200, t, d: 0.08, v: 0.7 })), { i: 'bloop', from: 1500, to: 300, t: 0.46, d: 0.05, v: 1 }, { i: 'crunch', hz: 3500, bits: 4, d: 0.04, t: 0.46, v: 0.6 }],
    stormwing: [{ i: 'crunch', hz: 4500, bits: 10, d: 0.12, v: 0.9 }, { i: 'boom', m: 31, t: 0.08, d: 0.5, v: 1 }, { i: 'wind', from: 300, to: 120, t: 0.1, d: 1.1, v: 0.8 }],
    gemshell: [...run('glass', [72, 79, 84, 88, 91, 96], 0, 0.05, 0.7), { i: 'thud', hz: 70, d: 0.12, brush: 0.2, t: 0.36, v: 1 }, { i: 'bell', m: 84, t: 0.36, v: 0.6 }],
    starfoal: [...run('harp', [99, 94, 91, 87, 82, 79, 75], 0, 0.06, 0.6), { i: 'dust', notes: [87, 91, 94, 99], t: 0.1, d: 1, v: 0.7, dense: 22 }],
    cloverhop: [{ i: 'bloop', from: 160, to: 620, d: 0.14, v: 1 }, { i: 'thud', hz: 90, brush: 0.5, d: 0.07, t: 0.34, v: 1 }, ...run('xylo', [79, 83, 86, 91], 0.4, 0.06, 0.6)]
};

/** A breath of the place itself while the Den opens. */
const HOMES = {
    emberfang: [{ i: 'wind', from: 120, to: 260, d: 2.4, v: 0.7 }, ...[0.3, 0.8, 1.05, 1.6].map((t) => ({ i: 'bloop', from: 90, to: 170, t, d: 0.12, v: 0.5 })), { i: 'crunch', hz: 2800, bits: 12, d: 2, v: 0.2 }],
    frostpaw: [{ i: 'wind', from: 500, to: 1300, d: 2.6, v: 0.4, q: 0.25 }, { i: 'dust', notes: [88, 95, 100], t: 0.3, d: 1.8, v: 0.3, dense: 6 }],
    thornback: [{ i: 'wind', from: 2400, to: 1500, d: 2.4, v: 0.2 }, ...[0.4, 0.52, 1.5].map((t, j) => ({ i: 'beast', t, d: 0.09, v: 0.12, pure: 0.95, line: [[0, 2300 + j * 300], [1, 2900]], mouth: 'i', p: 0.7 }))],
    veilshade: [{ i: 'wind', from: 260, to: 180, d: 2.6, v: 0.6 }, ...chord('choir', [61, 68], 0.2, 1.4, 0.16)],
    sparkling: [{ i: 'wind', from: 1200, to: 2000, d: 2, v: 0.15 }, ...[0.3, 0.42, 0.54].map((t, j) => ({ i: 'beast', t, d: 0.07, v: 0.14, pure: 0.95, line: [[0, 2100], [1, 2600 + j * 200]], mouth: 'i', p: -0.7 }))],
    tidefin: [{ i: 'wind', from: 350, to: 1500, d: 1.5, v: 0.5 }, { i: 'wind', from: 1300, to: 350, t: 1, d: 1.6, v: 0.45, p: 0.6 }, { i: 'bloop', from: 400, to: 900, t: 0.7, d: 0.08, v: 0.25 }],
    stormwing: [{ i: 'wind', from: 200, to: 600, d: 2.6, v: 0.8 }, { i: 'boom', m: 29, t: 0.5, d: 0.6, v: 0.25 }],
    gemshell: [0.1, 0.7, 1.35].map((t, j) => ({ i: 'bloop', from: 900 - j * 120, to: 1500, t, d: 0.05, v: 0.3, p: j - 1 })).concat({ i: 'wind', from: 150, to: 220, d: 2.4, v: 0.5 }),
    starfoal: [{ i: 'dust', notes: [87, 91, 94, 97, 103], t: 0, d: 2.2, v: 0.35, dense: 9 }, ...chord('strings', [63, 70], 0.1, 1.4, 0.2)],
    cloverhop: [{ i: 'wind', from: 1700, to: 1100, d: 2, v: 0.18 }, ...[0.35, 0.5].map((t) => ({ i: 'beast', t, d: 0.06, v: 0.1, pure: 0.95, line: [[0, 2700], [1, 2200]], mouth: 'i', p: 0.7 }))]
};

// ───────────── The great moments. Times: MOMENT in cues.mjs. ─────────────

/** From the first tremble to the flash. size: 1 hatch, 2 grow, 3 the last form. */
function buildUp(kind, voice) {
    const size = { hatch: 1, grow: 2, mythic: 3 }[kind];
    const root = C4 + voice.key;
    const { morph, flash } = MOMENT;
    const notes = [];
    if (kind === 'hatch') {
        // Knock... knock. Somebody is in there, and somebody answers.
        [0, 0.45, 0.8, 1.1, 1.35].forEach((t, j) => notes.push({ i: 'thud', hz: 230 + j * 18, brush: 0.3, tone: 2600, d: 0.03, t, v: 0.45 + j * 0.08 }, { i: 'crunch', hz: 3000 + j * 200, bits: 2 + j, d: 0.05, t: t + 0.01, v: 0.35 + j * 0.08 }));
        notes.push(...theme(voice, 0.15, 0.32, { i: 'glass', up: 12, slow: 1.9 }));
    } else {
        // A heart that beats faster.
        [0, 0.22, 0.85, 1.05, 1.5].forEach((t, j) => notes.push({ i: 'boom', m: root - 24, t, d: 0.12, v: (j % 2 ? 0.28 : 0.42) + size * 0.06 }));
        notes.push(...theme(voice, 0.1, 0.45, { slow: 1.9 }));
    }
    notes.push(...chord('strings', [root - 12, root - 5], 0, morph, 0.3), ...chord('strings', [root, root + voice.third, root + 7], morph, 1.1, 0.34 + size * 0.05), ...chord('strings', [root + 2, root + 5, root + 9], morph + 1.1, 0.75, 0.42 + size * 0.05), ...chord('strings', [root + 7, root + 11, root + 14], morph + 1.8, 0.8, 0.5 + size * 0.06));
    // The shape flickers between old and new, faster and faster.
    let at = morph;
    let gap = 0.34;
    for (let j = 0; at < flash - 0.05; j += 1) {
        const up = Math.floor((at - morph) * 4.6);
        notes.push({ i: j % 2 ? 'glass' : 'harp', m: root + 12 + (j % 2 ? voice.third + 3 : 0) + up, t: at, d: 0.1, v: 0.32 + 0.3 * (at - morph) / (flash - morph), p: j % 2 ? 0.6 : -0.6 });
        if (size > 1) notes.push({ i: 'timpani', m: root - 17, t: at, v: 0.14 + 0.3 * (at - morph) / (flash - morph) });
        at += gap;
        gap = Math.max(0.075, gap * 0.87);
    }
    notes.push({ i: 'riser', t: flash - 1.7, d: 1.7, v: 0.26 + size * 0.08 });
    if (size === 3) notes.push(...chord('choir', [root, root + 7, root + 12], morph, 1.4, 0.35), ...chord('choir', [root + 7, root + 11, root + 14, root + 19], morph + 1.5, 1, 0.55));
    // The flash.
    notes.push({ i: 'boom', m: root - 24, t: flash, d: 0.3 + size * 0.06, v: 0.6 + size * 0.12 }, { i: 'crash', t: flash, d: 1.5, v: 0.22 + size * 0.14 }, { i: 'whoosh', t: flash, d: 0.6, v: 0.4 });
    if (kind === 'hatch') notes.push({ i: 'crunch', hz: 3400, bits: 14, d: 0.35, t: flash, v: 0.7 });
    return { seconds: flash + 1.7, peak: [0.4, 0.5, 0.62][size - 1], drive: 0.7 + size * 0.15, hall: { size: 0.4 + size * 0.17, mix: 0.3 }, notes };
}

/** The new form steps out. The page adds the creature's own first call at MOMENT.call. */
function reveal(kind, voice) {
    const size = { born: 1, grown: 2, crowned: 3 }[kind];
    const root = C4 + voice.key;
    const home = triad(root, voice.third);
    const second = MOMENT.call + 0.95;
    const notes = [
        { i: 'timpani', m: root - 24, t: 0, v: 0.45 + size * 0.15 },
        ...chord('strings', [root, root + 7, root + 12, root + 12 + voice.third], 0, 0.9 + size * 0.2, 0.4 + size * 0.12),
        ...chord('bell', [root + 24, root + 24 + voice.third, root + 31], 0, 0.5, 0.36 + size * 0.08),
        // Room for the call, then the species' tune, proud and complete.
        ...theme(voice, second, 0.7 + size * 0.08, { up: voice.lead === 'horn' ? 0 : 12 }),
        ...theme(voice, second, 0.3 + size * 0.05, { i: 'bell', up: 12 })
    ];
    const end = second + 5 * voice.beat;
    notes.push(...chord('strings', home.map((n) => n + 12), end, 0.8 + size * 0.35, 0.34 + size * 0.12), { i: 'timpani', m: root - 24, t: end, v: 0.35 + size * 0.15 }, ...chord('bell', [root + 24, root + 31, root + 36], end, 0.6, 0.4 + size * 0.06), { i: 'dust', notes: [24, 28, 31, 36, 40].map((n) => root + n - (voice.third === 3 && n % 12 === 4 ? 1 : 0)), t: 0, d: end + 0.9, v: 0.45 + size * 0.12, dense: 10 + size * 4 });
    if (size > 1) notes.push(...chord('brass', home, 0, 0.5, 0.2 + size * 0.14), ...chord('brass', [root - 12, ...home], end, 0.6 + size * 0.2, 0.2 + size * 0.16));
    if (size === 3) notes.push({ i: 'boom', m: root - 24, t: 0, d: 0.4, v: 0.9 }, { i: 'crash', t: 0, d: 2.2, v: 0.5 }, { i: 'crash', t: end, d: 2.4, v: 0.55 }, { i: 'boom', m: root - 24, t: end, d: 0.4, v: 0.8 }, ...chord('choir', [root + 7, root + 12, root + 12 + voice.third, root + 19], 0, 1.4, 0.6), ...chord('choir', [root + 12, root + 12 + voice.third, root + 19, root + 24], end, 1.7, 0.75));
    return { seconds: end + 1.7 + size * 0.7, peak: [0.4, 0.52, 0.72][size - 1], drive: 0.6 + size * 0.22, hall: { size: 0.4 + size * 0.18, mix: 0.32 }, notes };
}

// ───────────── What every familiar shares ─────────────

const ROOM = { size: 0.15, mix: 0.16 };
const shared = {
    egg_knock: () => ({ seconds: 0.9, peak: 0.2, hall: ROOM, notes: [0, 0.16].flatMap((t, j) => [{ i: 'thud', hz: 250 + j * 24, brush: 0.35, tone: 2600, d: 0.035, t, v: 1 - j * 0.25 }, { i: 'marimba', m: 79 + j * 3, t, v: 0.3, ring: 0.6 }]) }),
    egg_peep: () => ({ seconds: 0.8, peak: 0.13, hall: { size: 0.1, mix: 0.3, damp: 0.7 }, notes: [0, 0.14].map((t, j) => ({ i: 'beast', t, d: 0.09, v: 1, pure: 0.6, breath: 0.05, size: 1.1, mouth: 'mu', line: [[0, 900 + j * 160], [1, 1250 + j * 200]] })) }),
    egg_new: () => ({ seconds: 2.4, peak: 0.28, hall: { size: 0.5, mix: 0.32 }, notes: [...run('harp', [67, 71, 74, 79, 83], 0, 0.08, 0.7), ...chord('strings', [67, 74, 79], 0.35, 0.9, 0.4), { i: 'bell', m: 91, t: 0.42, v: 0.5 }, { i: 'thud', hz: 200, brush: 0.2, d: 0.05, t: 0, v: 0.7 }, { i: 'dust', notes: [86, 91, 95, 98], t: 0.4, d: 1.1, v: 0.5, dense: 14 }] }),
    ball_kick: () => ({ seconds: 0.6, peak: 0.2, hall: ROOM, notes: [{ i: 'thud', hz: 150, brush: 0.4, tone: 1200, d: 0.05, v: 1 }, { i: 'bloop', from: 190, to: 480, d: 0.1, v: 0.7 }] }),
    ball_bounce: () => ({ seconds: 0.45, peak: 0.12, hall: ROOM, notes: [{ i: 'bloop', from: 330, to: 190, d: 0.06, v: 1 }, { i: 'thud', hz: 120, brush: 0.15, d: 0.03, v: 0.5 }] }),
    ball_catch: () => ({ seconds: 1.1, peak: 0.2, hall: { size: 0.3, mix: 0.25 }, notes: [{ i: 'thud', hz: 170, brush: 0.3, d: 0.04, v: 0.8 }, ...run('xylo', [79, 84, 88], 0.02, 0.07, 0.7), { i: 'glass', m: 96, t: 0.22, v: 0.4 }] }),
    nest_in: () => ({ seconds: 1.5, peak: 0.16, hall: { size: 0.3, mix: 0.3 }, notes: [{ i: 'crunch', hz: 1300, bits: 7, d: 0.4, v: 0.5 }, ...run('harp', [79, 76, 72, 67], 0.1, 0.16, 0.5), { i: 'glass', m: 84, t: 0.75, v: 0.25 }] }),
    nest_out: () => ({ seconds: 1.3, peak: 0.16, hall: { size: 0.3, mix: 0.3 }, notes: [{ i: 'crunch', hz: 1500, bits: 5, d: 0.25, v: 0.5 }, ...run('harp', [67, 72, 76, 79], 0.05, 0.09, 0.5), { i: 'glass', m: 88, t: 0.42, v: 0.3 }] }),
    snack_done: () => ({ seconds: 1.1, peak: 0.17, hall: ROOM, notes: [{ i: 'bloop', from: 200, to: 120, d: 0.09, v: 0.7 }, ...run('marimba', [72, 76, 79, 84], 0.12, 0.08, 0.6)] }),
    snack_back: () => ({ seconds: 1.3, peak: 0.11, hall: { size: 0.4, mix: 0.35 }, notes: [...[0, 0.12, 0.24].map((t, j) => ({ i: 'bloop', from: 380 + j * 90, to: 620 + j * 140, t, d: 0.05, v: 0.6 })), { i: 'dust', notes: [84, 88, 91, 96], t: 0.1, d: 0.7, v: 0.6, dense: 16 }] }),
    den_close: () => ({ seconds: 1.2, peak: 0.13, hall: { size: 0.4, mix: 0.3 }, notes: [{ i: 'wind', from: 900, to: 300, d: 0.45, v: 0.4 }, ...run('harp', [76, 72, 67], 0.02, 0.09, 0.6)] }),
    den_page: () => ({ seconds: 0.55, peak: 0.1, hall: ROOM, notes: [{ i: 'wind', from: 1800, to: 3200, d: 0.16, v: 0.6 }, { i: 'marimba', m: 79, t: 0.06, v: 0.5, ring: 0.6 }] }),
    name_saved: () => ({ seconds: 2, peak: 0.24, hall: { size: 0.5, mix: 0.3 }, notes: [{ i: 'crunch', hz: 3600, bits: 6, d: 0.3, v: 0.25 }, ...run('harp', [67, 72, 76, 79], 0.2, 0.09, 0.6), ...chord('bell', [84, 88, 91], 0.58, 0.5, 0.45)] }),
    shiny: () => ({ seconds: 1.4, peak: 0.12, hall: { size: 0.6, mix: 0.4 }, notes: [...run('glass', [91, 95, 98, 103], 0, 0.06, 0.7), { i: 'dust', notes: [91, 95, 98, 103], t: 0.1, d: 0.9, v: 0.7, dense: 24 }] }),
    parade
};

/** Little feet in step: eight bars that join their own beginning. */
function parade() {
    const beat = 60 / 116;
    const bars = [[0, 4, 7], [0, 4, 7], [5, 9, 12], [0, 4, 7], [9, 12, 16], [2, 5, 9], [7, 11, 14], [0, 4, 7]];
    const tune = [[12, 0.5], [16, 0.5], [19, 1], [16, 1], [19, 1], [21, 0.5], [19, 0.5], [16, 1], [12, 2], [21, 0.5], [24, 0.5], [21, 1], [17, 1], [21, 1], [19, 1], [16, 1], [19, 2], [24, 0.5], [23, 0.5], [21, 1], [16, 1], [21, 1], [17, 0.5], [21, 0.5], [26, 1], [21, 2], [23, 0.5], [21, 0.5], [19, 1], [23, 1], [26, 1], [24, 1], [19, 0.5], [21, 0.5], [24, 2]];
    const loop = bars.length * 4 * beat;
    const once = [];
    bars.forEach((notes, bar) => [0, 1, 2, 3].forEach((q) => {
        const t = (bar * 4 + q) * beat;
        if (q % 2 === 0) once.push({ i: 'marimba', m: C4 - 17 + 5 + notes[q ? 2 : 0] - (q ? 12 : 0), t, v: 0.75, ring: 1.2 }, { i: 'thud', hz: 82, brush: 0.12, tone: 600, d: 0.08, t, v: 0.55 });
        else once.push(...notes.map((n, j) => ({ i: 'harp', m: C4 + n, t, v: 0.3, p: j - 1 })), { i: 'crunch', hz: 5200, bits: 2, d: 0.03, t, v: 0.3, p: 0.5 });
        once.push({ i: 'crunch', hz: 6000, bits: 1, d: 0.02, t: t + beat / 2, v: 0.16, p: -0.5 });
    }));
    let at = 0;
    for (const [n, length] of tune) {
        once.push({ i: 'xylo', m: C4 + 12 + n - 12, t: at * beat, v: 0.6, p: 0.3 }, { i: 'glass', m: C4 + 12 + n, t: at * beat, v: 0.18, p: -0.4 });
        at += length;
    }
    // Played twice and cut from the second time round, so the last echo runs into the first note.
    return { seconds: loop * 2 + 0.3, loop, peak: 0.2, drive: 0.7, hall: { size: 0.35, mix: 0.24 }, notes: [...once, ...once.map((note) => ({ ...note, t: note.t + loop }))] };
}

// ───────────── Finding a sound by name ─────────────

const LOUD = { hello: 0.24, happy: 0.24, curious: 0.2, sleepy: 0.1, wake: 0.17, tiny: 0.15, grand: 0.42 };

function speciesScore(kind, typeId) {
    const voice = THEMES[typeId];
    switch (kind) {
        case 'step': return { seconds: 0.42, peak: 0.075, hall: { size: 0.1, mix: 0.1 }, notes: STEPS[typeId] };
        case 'munch': return { seconds: 0.75, peak: 0.16, hall: { size: 0.1, mix: 0.1 }, notes: MUNCHES[typeId] };
        case 'trick': return { seconds: 1.9, peak: 0.34, hall: { size: 0.5, mix: 0.3 }, notes: TRICKS[typeId] };
        case 'home': return { seconds: 3.1, peak: 0.2, hall: { size: 0.6, mix: 0.34 }, notes: [...HOMES[typeId], ...theme(voice, 0.12, 0.75, { up: voice.lead === 'horn' ? 0 : 12 }), ...theme(voice, 0.12, 0.2, { i: 'glass', up: 12 })] };
        case 'notice': return { seconds: 1.8, peak: 0.22, hall: { size: 0.45, mix: 0.3 }, notes: [...theme(voice, 0, 0.7, { i: 'bell', up: 12, count: 3 }), { i: 'thud', hz: 240, brush: 0.3, tone: 2400, d: 0.03, t: 0.02, v: 0.5 }, { i: 'dust', notes: [84, 91, 96].map((m) => m + voice.key), t: 0.3, d: 0.8, v: 0.5, dense: 12 }] };
        case 'hatch': case 'grow': case 'mythic': return buildUp(kind, voice);
        default: return reveal(kind, voice);
    }
}

/** @returns {{ notes: object[], seconds: number, peak: number, loop?: number } | null} */
export function familiarScore(name) {
    if (!isFamiliarSound(name)) return null;
    if (Object.hasOwn(shared, name)) return shared[name]();
    if (name.startsWith('call_')) {
        const [, typeId, form, mood] = name.split('_');
        const notes = voiceNotes(typeId, Number(form), mood);
        const end = Math.max(...notes.map((n) => (n.t || 0) + (n.d || 0.2)));
        const big = Number(form) >= 4;
        return { seconds: end + (mood === 'grand' ? 1.2 : 0.55), peak: LOUD[mood], drive: 0.5, hall: { size: big ? 0.4 : 0.2, mix: mood === 'grand' ? 0.34 : big ? 0.24 : 0.16 }, notes };
    }
    const cut = name.indexOf('_');
    return speciesScore(name.slice(0, cut), name.slice(cut + 1));
}

/** The finished recording. A loop comes back exactly one round long. */
export function renderFamiliarSound(name, rate = 44100) {
    const score = familiarScore(name);
    const { left, right } = renderScore(score, rate, THROATS);
    if (!score.loop) return { left, right, rate };
    const n = Math.round(score.loop * rate);
    return { left: left.slice(n, n * 2), right: right.slice(n, n * 2), rate };
}
