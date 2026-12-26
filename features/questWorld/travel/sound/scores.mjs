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
    'pass-up': { seconds: 5, peak: 0.19, drive: 0.4, hall: { size: 0.95, damp: 0.25, mix: 0.42 }, notes: [{ i: 'riser', d: 1.55, v: 0.3 }, { i: 'whoosh', d: 1.7, v: 0.6 }, ...run('harp', [50, 57, 62, 66, 69, 74, 78, 81, 86], 0.17, 0.46, 0.05, 0.9), { i: 'boom', m: 38, t: 1.62, d: 0.5, v: 0.3 }, ...chord('choir', [62, 69, 73, 76], 1.55, 0.6, 1.9), ...chord('strings', [57, 64], 1.6, 0.4, 1.7), ...run('glass', [93, 88, 85, 81, 88], 0.16, 0.36, 1.85), { i: 'dust', notes: [81, 85, 88, 93, 97], t: 1.7, d: 1.9, v: 0.8 }] },
    // And home again: it settles down onto the warm ground.
    'pass-down': { seconds: 4.4, peak: 0.17, drive: 0.4, hall: HALL, notes: [{ i: 'whoosh', d: 1.8, v: 0.6 }, ...run('glass', [93, 88, 85, 81, 76], 0.17, 0.42, 0.05), ...run('harp', [81, 78, 74, 69, 66, 62, 57, 50], 0.16, 0.44, 0.45, 0.9), ...chord('strings', [50, 57, 62, 66], 1.6, 0.5, 1.5), { i: 'timpani', m: 38, t: 1.72, v: 0.32 }, ...run('kalimba', [62, 66, 69], 0.14, 0.44, 1.95, 0.7)] },
    // A milestone is pointed at: two grains of glass, hardly there.
    peek: { seconds: 0.7, peak: 0.045, hall: HALL, notes: run('glass', [88, 95], 0.06, 0.3) },
    // The five places of the sky, each with its own voice.
    'mark-moonstep': { seconds: 2.6, peak: 0.14, hall: HALL, notes: [...run('celesta', [76, 81, 85], 0.19, 0.6), ...chord('strings', [57, 64], 0.1, 0.32, 1.4)] },
    'mark-comet': { seconds: 2.6, peak: 0.14, hall: HALL, notes: [{ i: 'whoosh', d: 0.8, v: 0.34 }, ...run('glass', [93, 90, 88, 85, 81, 76], 0.07, 0.5), { i: 'dust', notes: [88, 93, 97], t: 0.4, d: 1, v: 0.6 }] },
    'mark-crown': { seconds: 2.8, peak: 0.16, hall: HALL, notes: [...chord('horn', [57, 61, 64], 0, 0.42, 0.7), ...run('bell', [81, 85, 88], 0.17, 0.42, 0.24)] },
    'mark-aurora': { seconds: 3.4, peak: 0.14, hall: { size: 0.95, damp: 0.25, mix: 0.45 }, notes: [...chord('choir', [61, 64, 69, 73], 0, 0.55, 1.8), ...run('harp', [69, 73, 76, 81, 85], 0.2, 0.34, 0.15, 0.8)] },
    'mark-palace': { seconds: 3.6, peak: 0.19, hall: { size: 0.95, damp: 0.25, mix: 0.4 }, notes: [...chord('horn', [57, 64, 69], 0, 0.44, 1.2), ...chord('choir', [69, 73, 76], 0.35, 0.5, 1.6), ...run('bell', [81, 85, 88, 93], 0.2, 0.44, 0.4), { i: 'dust', notes: [88, 93, 97], t: 1, d: 1.2, v: 0.7 }] },
    // A campfire answers: two dry sticks, three strings.
    camp: { seconds: 1.7, peak: 0.12, notes: [{ i: 'crash', d: 0.12, v: 0.05 }, { i: 'wood', m: 79, t: 0.03, v: 0.22 }, { i: 'wood', m: 86, t: 0.13, v: 0.14, p: 0.4 }, { i: 'wood', m: 74, t: 0.31, v: 0.12, p: -0.4 }, ...run('harp', [62, 66, 69, 74], 0.055, 0.46, 0.08, 0.8), { i: 'patter', d: 0.7, v: 0.1 }] },
    hop: { seconds: 1, peak: 0.12, notes: [...run('kalimba', [74, 81], 0.085, 0.6, 0, 0.35), { i: 'wood', m: 79, t: 0.3, v: 0.14 }] },
    // Inside a camp, after its class was pressed: the fire itself (it goes round and round), and what the children do.
    crackle: { seconds: 7, peak: 0.045, hall: { size: 0.4, damp: 0.7, mix: 0.08 }, notes: [{ i: 'breath', d: 3.4, t: 0.1, v: 0.12 }, { i: 'breath', d: 3.2, t: 3.3, v: 0.12 }, ...[0.3, 0.42, 1.1, 1.7, 1.78, 2.6, 3.4, 3.46, 3.9, 4.7, 5.2, 5.31, 5.9].map((t, k) => ({ i: 'wood', m: 78 + ((k * 7) % 17), t, v: 0.12 + ((k * 5) % 7) * 0.035, p: ((k * 3) % 5) * 0.25 - 0.5 })), { i: 'patter', d: 0.8, t: 2.1, v: 0.1 }, { i: 'patter', d: 0.7, t: 4.9, v: 0.12 }] },
    flare: { seconds: 2.2, peak: 0.13, notes: [{ i: 'whoosh', d: 0.9, v: 0.5 }, { i: 'patter', d: 1.1, t: 0.2, v: 0.22 }, ...run('harp', [62, 69, 74, 78, 81], 0.06, 0.4, 0.12, 0.8), { i: 'dust', notes: [86, 90, 93], t: 0.3, d: 1, v: 0.5 }] },
    'camp-song': { seconds: 9.6, peak: 0.075, hall: HALL, notes: [...[62, 66, 69, 66, 71, 69, 66, 64, 62, 66, 69, 74, 71, 69, 66, 62].map((m, k) => ({ i: 'kalimba', m, t: 0.2 + k * 0.52, d: 0.6, v: k % 4 ? 0.42 : 0.55, p: (k % 3) * 0.3 - 0.3 })), ...[[50, 57], [55, 62], [57, 64], [50, 57]].flatMap(([a, b], k) => chord('harp', [a, b], 0.2 + k * 2.08, 0.3, 1.6))] },
    'camp-tale': { seconds: 7.4, peak: 0.07, hall: { size: 0.95, damp: 0.25, mix: 0.42 }, notes: [...chord('strings', [50, 57, 60], 0.3, 0.3, 3.4), ...run('celesta', [74, 72, 77, 76], 0.5, 0.3, 1.2), ...run('harp', [62, 66, 69, 74, 78], 0.09, 0.44, 5, 0.9), { i: 'dust', notes: [86, 90, 93], t: 5.2, d: 1.2, v: 0.5 }] },
    'camp-five': { seconds: 0.9, peak: 0.1, notes: [{ i: 'crash', d: 0.06, v: 0.05 }, { i: 'wood', m: 76, v: 0.4 }, ...run('kalimba', [78, 81, 86], 0.06, 0.4, 0.04, 0.35)] },
    'camp-show': { seconds: 2.6, peak: 0.09, hall: HALL, notes: [...run('marimba', [57, 62, 66], 0.12, 0.42), ...run('harp', [69, 74, 78, 81], 0.07, 0.42, 0.62, 0.8), { i: 'dust', notes: [86, 90, 93], t: 0.8, d: 1.1, v: 0.5 }] },
    'camp-cheer': { seconds: 1.9, peak: 0.09, hall: HALL, notes: [...run('kalimba', [62, 66, 69, 74, 78, 81], 0.1, 0.46, 0.05, 0.4), ...chord('harp', [66, 69, 74], 0.7, 0.36, 0.9)] },
    gate: { seconds: 2.4, peak: 0.17, hall: HALL, notes: [...run('marimba', [62, 66, 69, 74], 0.08, 0.5), ...chord('bell', [78, 81, 86], 0.34, 0.36, 1), { i: 'dust', notes: [86, 90, 93], t: 0.36, d: 1, v: 0.6 }] },
    seal: { seconds: 1.3, peak: 0.16, notes: [{ i: 'wood', m: 57, v: 0.7 }, { i: 'wood', m: 50, t: 0.05, v: 0.5 }, { i: 'timpani', m: 38, t: 0.78, v: 0.34 }, { i: 'wood', m: 45, t: 0.78, v: 0.55 }] },
};
/** Readied in this order: what is most likely to be pressed first. (The race is told by its own music, audio.js.) */
export const TRAVEL_SOUNDS = Object.freeze(['peek', 'fly', 'hop', 'camp', 'pass-up', 'pass-down', 'gate', 'seal', 'mark-moonstep', 'mark-comet', 'mark-crown', 'mark-aurora', 'mark-palace', 'flare', 'crackle', 'camp-cheer', 'camp-five', 'camp-show', 'camp-song', 'camp-tale']);
export const isTravelSound = (name) => Object.hasOwn(SCORES, name);
export const travelScore = (name) => SCORES[name];
