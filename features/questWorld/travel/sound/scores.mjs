/**
 * The sounds of the travelling map. Pure: notes for utils/awardSound/synth.mjs, one key (D major) for the land and its
 * bright neighbour (A) for the sky, so any two that meet still sound like one place. Quieter than one Award star.
 */
const run = (i, notes, step, v = 0.5, from = 0, d = 0.5) => notes.map((m, k) => ({ i, m, t: from + k * step, d, v, p: notes.length > 1 ? (k / (notes.length - 1)) * 1.2 - 0.6 : 0 }));
const chord = (i, notes, t, v, d = 1) => notes.map((m, k) => ({ i, m, t, d, v, p: k * 0.5 - 0.6 }));
const HALL = { size: 0.86, damp: 0.35, mix: 0.3 };

const SCORES = {
    // Wind under the wings as the camera sets off, a breath of harp as it lands.
    fly: { seconds: 2.4, peak: 0.1, notes: [{ i: 'whoosh', d: 1.7, v: 0.55 }, { i: 'breath', d: 1.5, v: 0.4 }, ...run('harp', [62, 69, 74, 78], 0.09, 0.34, 0.95, 0.9)] },
    // Up through the Portal: everything climbs, a choir opens, stars fall about you.
    'pass-up': { seconds: 5, peak: 0.24, drive: 0.4, hall: { size: 0.95, damp: 0.25, mix: 0.42 }, notes: [{ i: 'riser', d: 1.55, v: 0.3 }, { i: 'whoosh', d: 1.7, v: 0.6 }, ...run('harp', [50, 57, 62, 66, 69, 74, 78, 81, 86], 0.17, 0.46, 0.05, 0.9), { i: 'boom', m: 38, t: 1.62, d: 0.5, v: 0.3 }, ...chord('choir', [62, 69, 73, 76], 1.55, 0.6, 1.9), ...chord('strings', [57, 64], 1.6, 0.4, 1.7), ...run('glass', [93, 88, 85, 81, 88], 0.16, 0.36, 1.85), { i: 'dust', notes: [81, 85, 88, 93, 97], t: 1.7, d: 1.9, v: 0.8 }] },
    // And home again: it settles down onto the warm ground.
    'pass-down': { seconds: 4.4, peak: 0.21, drive: 0.4, hall: HALL, notes: [{ i: 'whoosh', d: 1.8, v: 0.6 }, ...run('glass', [93, 88, 85, 81, 76], 0.17, 0.42, 0.05), ...run('harp', [81, 78, 74, 69, 66, 62, 57, 50], 0.16, 0.44, 0.45, 0.9), ...chord('strings', [50, 57, 62, 66], 1.6, 0.5, 1.5), { i: 'timpani', m: 38, t: 1.72, v: 0.32 }, ...run('kalimba', [62, 66, 69], 0.14, 0.44, 1.95, 0.7)] },
    // The five places of the sky, each with its own voice.
    'mark-moonstep': { seconds: 2.6, peak: 0.14, hall: HALL, notes: [...run('celesta', [76, 81, 85], 0.19, 0.6), ...chord('strings', [57, 64], 0.1, 0.32, 1.4)] },
    'mark-comet': { seconds: 2.6, peak: 0.14, hall: HALL, notes: [{ i: 'whoosh', d: 0.8, v: 0.34 }, ...run('glass', [93, 90, 88, 85, 81, 76], 0.07, 0.5), { i: 'dust', notes: [88, 93, 97], t: 0.4, d: 1, v: 0.6 }] },
    'mark-crown': { seconds: 2.8, peak: 0.16, hall: HALL, notes: [...chord('horn', [57, 61, 64], 0, 0.42, 0.7), ...run('bell', [81, 85, 88], 0.17, 0.42, 0.24)] },
    'mark-aurora': { seconds: 3.4, peak: 0.14, hall: { size: 0.95, damp: 0.25, mix: 0.45 }, notes: [...chord('choir', [61, 64, 69, 73], 0, 0.55, 1.8), ...run('harp', [69, 73, 76, 81, 85], 0.2, 0.34, 0.15, 0.8)] },
    'mark-palace': { seconds: 3.6, peak: 0.19, hall: { size: 0.95, damp: 0.25, mix: 0.4 }, notes: [...chord('horn', [57, 64, 69], 0, 0.44, 1.2), ...chord('choir', [69, 73, 76], 0.35, 0.5, 1.6), ...run('bell', [81, 85, 88, 93], 0.2, 0.44, 0.4), { i: 'dust', notes: [88, 93, 97], t: 1, d: 1.2, v: 0.7 }] },
    // A campfire answers: two dry sticks, three strings.
    camp: { seconds: 1.7, peak: 0.12, notes: [{ i: 'crash', d: 0.12, v: 0.05 }, { i: 'wood', m: 79, t: 0.03, v: 0.22 }, { i: 'wood', m: 86, t: 0.13, v: 0.14, p: 0.4 }, { i: 'wood', m: 74, t: 0.31, v: 0.12, p: -0.4 }, ...run('harp', [62, 66, 69, 74], 0.055, 0.46, 0.08, 0.8), { i: 'patter', d: 0.7, v: 0.1 }] },
    hop: { seconds: 1, peak: 0.12, notes: [...run('kalimba', [74, 81], 0.085, 0.6, 0, 0.35), { i: 'wood', m: 79, t: 0.3, v: 0.14 }] },
    gate: { seconds: 2.4, peak: 0.17, hall: HALL, notes: [...run('marimba', [62, 66, 69, 74], 0.08, 0.5), ...chord('bell', [78, 81, 86], 0.34, 0.36, 1), { i: 'dust', notes: [86, 90, 93], t: 0.36, d: 1, v: 0.6 }] },
    seal: { seconds: 1.3, peak: 0.16, notes: [{ i: 'wood', m: 57, v: 0.7 }, { i: 'wood', m: 50, t: 0.05, v: 0.5 }, { i: 'timpani', m: 38, t: 0.78, v: 0.34 }, { i: 'wood', m: 45, t: 0.78, v: 0.55 }] },
    // The race: a class comes home first, second, third, or anywhere.
    first: { seconds: 3.4, peak: 0.27, drive: 0.6, hall: HALL, notes: [{ i: 'crash', d: 1.4, v: 0.2 }, { i: 'timpani', m: 38, v: 0.6 }, ...chord('brass', [62, 66, 69], 0, 0.5, 0.26), ...chord('brass', [66, 69, 74], 0.3, 0.56, 1.1), ...run('bell', [86, 90, 93, 98], 0.1, 0.42, 0.34), { i: 'dust', notes: [86, 90, 93, 98], t: 0.4, d: 1.6, v: 0.9 }] },
    second: { seconds: 2.8, peak: 0.2, hall: HALL, notes: [...chord('horn', [62, 66, 69], 0, 0.5, 0.9), ...run('glass', [81, 86, 90, 93], 0.11, 0.5, 0.1), { i: 'dust', notes: [86, 90, 93], t: 0.3, d: 1.1, v: 0.7 }] },
    third: { seconds: 2.6, peak: 0.19, hall: HALL, notes: [...run('marimba', [57, 62, 66, 69], 0.1, 0.6), ...chord('horn', [57, 62, 66], 0.34, 0.4, 0.8), { i: 'patter', t: 0.2, d: 0.9, v: 0.14 }] },
    onward: { seconds: 2.4, peak: 0.12, hall: HALL, notes: [...run('kalimba', [62, 66, 69, 74], 0.17, 0.5, 0, 0.6), ...chord('strings', [50, 57], 0.1, 0.3, 1.2)] },
    ready: { seconds: 1.3, peak: 0.16, notes: [{ i: 'horn', m: 57, d: 0.5, v: 0.6 }, { i: 'timpani', m: 38, v: 0.3 }] },
    go: { seconds: 2, peak: 0.24, notes: [...chord('horn', [62, 69, 74], 0, 0.6, 0.8), { i: 'timpani', m: 38, v: 0.6 }, { i: 'crash', d: 0.9, v: 0.16 }, { i: 'whoosh', t: 0.05, d: 0.9, v: 0.4 }] },
    duel: { seconds: 2.4, peak: 0.15, notes: [{ i: 'riser', d: 1.6, v: 0.24 }, ...run('timpani', [38, 38, 38, 38, 38, 38, 38], 0.21, 0.26)] }
};
export const TRAVEL_SOUNDS = Object.freeze(Object.keys(SCORES));
/** What a visit may need at once; the race's own are readied with the race. */
export const FIRST_SOUNDS = Object.freeze(['fly', 'hop', 'camp', 'pass-up', 'pass-down', 'mark-moonstep', 'mark-comet', 'mark-crown', 'mark-aurora', 'mark-palace', 'seal', 'gate']);
export const RACE_SOUNDS = Object.freeze(['ready', 'go', 'gate', 'duel', 'first', 'second', 'third', 'onward', 'pass-up', 'pass-down']);
export const isTravelSound = (name) => Object.hasOwn(SCORES, name);
export const travelScore = (name) => SCORES[name];
