// features/rescue/sound/scores.mjs — every note of The Great Rescue. Pure.
// One small tune for each season, played five ways: at the place, under a mission (quiet, so children can speak),
// for the opening (dark), for the win (in major, everybody plays) and for the loss (slow). Instruments: utils/awardSound/synth.mjs.

const NAMES = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
export const pitch = (n) => { const [, l, acc, o] = n.match(/^([A-G])([#b]?)(\d)$/); return 12 * (Number(o) + 1) + NAMES[l] + (acc === '#' ? 1 : acc === 'b' ? -1 : 0); };

/** Bars: "chord root + kind (m = minor)" → notes with beats. '-' is a rest. */
export const TUNES = Object.freeze({
    carnival: { key: 'D', minor: true, beats: 3, beat: 0.37, bars: [
        ['Dm', 'A4 2 D5 1'], ['Dm', 'F5 2 E5 1'], ['Gm', 'D5 1 Bb4 1 D5 1'], ['A', 'A4 3'], ['Gm', 'Bb4 2 D5 1'], ['Gm', 'G5 2 F5 1'], ['A', 'E5 1 D5 1 C#5 1'], ['A', 'E5 3'],
        ['Dm', 'A4 2 D5 1'], ['Dm', 'F5 2 A5 1'], ['Gm', 'Bb5 1 A5 1 G5 1'], ['Gm', 'D5 3'], ['Dm', 'F5 1 E5 1 D5 1'], ['A', 'C#5 1 E5 1 A4 1'], ['Dm', 'D5 3'], ['Dm', '- 3']] },
    summer: { key: 'G', minor: false, beats: 4, beat: 0.42, bars: [
        ['G', 'G4 1.5 B4 0.5 D5 1 D5 1'], ['C', 'E5 1 D5 1 C5 2'], ['G', 'B4 1 D5 1 G4 1 B4 1'], ['D', 'A4 3 D4 1'], ['G', 'G4 1.5 B4 0.5 D5 1 G5 1'], ['Em', 'E5 1 D5 1 B4 2'], ['C', 'C5 1 E5 1 D5 1 C5 1'], ['D', 'B4 1 A4 3'],
        ['Em', 'E5 1.5 E5 0.5 G5 1 E5 1'], ['C', 'D5 1 C5 1 E5 2'], ['G', 'D5 1 B4 1 D5 1 G4 1'], ['D', 'A4 1 B4 1 A4 2'], ['G', 'G4 1.5 B4 0.5 D5 1 G5 1'], ['C', 'E5 1 C5 1 D5 1 F#5 1'], ['G', 'G5 3 - 1'], ['D', '- 4']] },
    winter: { key: 'A', minor: true, beats: 3, beat: 0.5, bars: [
        ['Am', 'E5 3'], ['Am', 'C5 1 D5 1 E5 1'], ['F', 'F5 2 E5 1'], ['C', 'G4 3'], ['Dm', 'A4 1 C5 1 D5 1'], ['Am', 'E5 2 C5 1'], ['E', 'B4 3'], ['E', '- 3'],
        ['Am', 'E5 3'], ['F', 'A5 2 G5 1'], ['C', 'E5 1 G5 1 E5 1'], ['Dm', 'D5 3'], ['F', 'C5 1 D5 1 F5 1'], ['E', 'E5 2 G#5 1'], ['Am', 'A5 3'], ['Am', '- 3']] }
});

/** Takes a pitch from minor to major, or back: the third and the sixth of the key move by a half step. */
const colour = (tune, mood) => (m) => {
    const k = (m - NAMES[tune.key] + 120) % 12;
    if (tune.minor && mood === 'bright') return m + (k === 3 || k === 8 ? 1 : 0);
    if (!tune.minor && mood === 'dark') return m - (k === 4 || k === 9 ? 1 : 0);
    return m;
};
const chordOf = (name, turn) => { const root = pitch(`${name[0]}${/[#b]/.test(name[1] || '') ? name[1] : ''}3`); return [root, root + (name.endsWith('m') ? 3 : 4), root + 7].map(turn); };

function melody(tune, turn, beat) {
    const out = [];
    tune.bars.forEach(([, line], bar) => {
        const words = line.split(' ');
        let at = bar * tune.beats;
        for (let i = 0; i < words.length; i += 2) { const d = Number(words[i + 1]); if (words[i] !== '-') out.push({ m: turn(pitch(words[i])), t: at * beat, d: d * beat, bar }); at += d; }
    });
    return out;
}

const STYLES = {
    place: { mood: '', slow: 1, peak: 0.17, play: ({ tune, tones, lead, beat, bar }) => [
        ...lead.flatMap((n) => [{ i: tune.beats === 3 ? 'celesta' : 'kalimba', ...n, v: 0.72, p: 0.4 }, { i: 'marimba', ...n, m: n.m - 12, v: 0.3, p: -0.4 }]),
        ...bar((c, t) => [{ i: 'harp', m: c[0] - 12, t, v: 0.55, ring: 1.4 }, ...Array.from({ length: tune.beats - 1 }, (_, k) => tones(c, 'marimba', t + (k + 1) * beat, 0.2)).flat()])] },
    mission: { mood: '', slow: 1.06, peak: 0.075, play: ({ tune, lead, beat, bar }) => [
        ...lead.filter((n) => n.bar % 8 < 3).map((n) => ({ i: 'kalimba', ...n, m: n.m - 12, v: 0.4, p: 0.4 })),
        ...bar((c, t, b) => [{ i: 'marimba', m: c[0] - 12, t, v: 0.5 }, { i: 'marimba', m: c[b % 2 ? 2 : 1], t: t + beat * (tune.beats - 1), v: 0.3, p: -0.5 }, { i: 'wood', m: 84, t: t + beat, v: 0.18, p: 0.5 }])] },
    open: { mood: 'dark', slow: 1.35, peak: 0.16, play: ({ tones, lead, beat, bar, tune }) => [
        ...lead.map((n) => ({ i: 'glass', ...n, v: 0.5, p: 0.3 })),
        ...bar((c, t, b) => [...tones(c.map((m) => m + 12), 'strings', t, 0.42, beat * tune.beats * 0.96), { i: 'harp', m: c[0] - 12, t, v: 0.5, ring: 1.6 }, ...(b % 4 === 3 ? [{ i: 'timpani', m: c[0] - 12, t: t + beat * 2, v: 0.3 }] : [])])] },
    won: { mood: 'bright', slow: 0.94, peak: 0.3, play: ({ tones, lead, beat, bar, tune }) => [
        ...lead.flatMap((n) => [{ i: 'brass', ...n, d: n.d * 0.82, v: 0.62 }, { i: 'bell', ...n, m: n.m + 12, v: 0.34, p: 0.5 }, { i: 'strings', ...n, v: 0.4, p: -0.5 }]),
        ...bar((c, t, b) => [{ i: 'timpani', m: c[0] - 12, t, v: 0.5 }, ...tones(c, 'horn', t, 0.36, beat * tune.beats * 0.9), ...Array.from({ length: tune.beats - 1 }, (_, k) => tones(c.map((m) => m + 12), 'marimba', t + (k + 1) * beat, 0.32)).flat(), ...(b % 8 === 0 ? [{ i: 'crash', t, d: 1.4, v: 0.2 }] : []), ...(b % 2 ? [{ i: 'clap', t: t + beat, v: 0.16, p: 0.4 }] : [])])] },
    lost: { mood: 'dark', slow: 1.6, peak: 0.15, play: ({ tones, lead, beat, bar, tune }) => [
        ...lead.map((n) => ({ i: 'horn', ...n, m: n.m - 12, v: 0.5 })),
        ...bar((c, t) => [...tones(c, 'strings', t, 0.4, beat * tune.beats * 0.96), { i: 'harp', m: c[0], t: t + beat, v: 0.24, p: 0.5, ring: 1.5 }])] }
};

function song(season, how) {
    const tune = TUNES[season], style = STYLES[how];
    const beat = tune.beat * style.slow, turn = colour(tune, style.mood);
    const loop = tune.bars.length * tune.beats * beat;
    const tones = (c, i, t, v, d = 0.2) => c.map((m, k) => ({ i, m, t, d, v, p: (k - 1) * 0.6 }));
    const bar = (make) => tune.bars.flatMap(([name], b) => make(chordOf(name, turn), b * tune.beats * beat, b));
    return { seconds: loop + 2.6, loop, peak: style.peak, drive: 0.45, hall: { size: 0.55, mix: 0.3 }, notes: style.play({ tune, tones, lead: melody(tune, turn, beat), beat, bar }) };
}

const run = (i, notes, step, v, t = 0) => notes.map((m, k) => ({ i, m, t: t + k * step, d: step * 1.4, v, p: ((k % 3) - 1) * 0.6 }));
const EFFECTS = {
    tap: { seconds: 0.5, peak: 0.12, hall: { mix: 0.12 }, notes: [{ i: 'kalimba', m: 79, v: 0.6 }] },
    page: { seconds: 0.9, peak: 0.09, notes: [{ i: 'breath', d: 0.3, v: 0.4 }, { i: 'celesta', m: 74, t: 0.05, v: 0.4 }] },
    open: { seconds: 1.8, peak: 0.24, notes: [{ i: 'whoosh', d: 0.5, v: 0.4 }, ...run('harp', [62, 67, 69, 74, 79], 0.07, 0.7, 0.1), { i: 'bell', m: 86, t: 0.5, v: 0.4 }] },
    good: { seconds: 1.4, peak: 0.25, notes: [...run('kalimba', [74, 78, 81], 0.075, 0.8), { i: 'bell', m: 86, t: 0.24, v: 0.45 }] },
    found: { seconds: 2.4, peak: 0.34, notes: [...run('harp', [62, 66, 69, 74, 78, 81], 0.06, 0.8), ...[74, 78, 81, 86].map((m, k) => ({ i: 'bell', m, t: 0.4, v: 0.5, p: k * 0.5 - 0.75 })), { i: 'dust', notes: [86, 90, 93, 98], t: 0.4, d: 1.2, v: 0.8 }] },
    curtain: { seconds: 1.6, peak: 0.2, notes: [{ i: 'whoosh', d: 1, v: 0.6 }, ...run('xylo', [62, 66, 69, 74], 0.11, 0.5, 0.35)] },
    // Two notes that trip over each other, and a small giggle.
    slip: { seconds: 2, peak: 0.27, hall: { mix: 0.15 }, notes: [{ i: 'brass', m: 58, d: 0.2, v: 0.6 }, { i: 'brass', m: 57, t: 0.24, d: 0.2, v: 0.6 }, { i: 'brass', m: 53, t: 0.48, d: 0.45, v: 0.7 }, { i: 'drop', m: 72, t: 0.95, d: 0.06, v: 0.8 }, ...run('xylo', [86, 83, 87, 84, 88, 85], 0.075, 0.5, 1.02)] },
    thief: { seconds: 2, peak: 0.24, notes: [...run('xylo', [74, 77, 74, 78, 75, 79, 76, 80, 77, 81], 0.085, 0.6), { i: 'strings', m: 50, d: 1.1, v: 0.5 }, { i: 'strings', m: 56, d: 1.1, v: 0.5 }] },
    half: { seconds: 2.6, peak: 0.32, notes: [...run('harp', [62, 66, 69, 74], 0.09, 0.8), ...[62, 69, 74].map((m) => ({ i: 'horn', m, t: 0.42, d: 0.9, v: 0.5 })), { i: 'bell', m: 86, t: 0.45, v: 0.5 }] },
    part: { seconds: 4.2, peak: 0.42, notes: [{ i: 'riser', d: 0.8, v: 0.14 }, ...run('harp', [50, 57, 62, 66, 69, 74, 78, 81], 0.09, 0.8), { i: 'crash', t: 0.8, d: 1.6, v: 0.24 }, { i: 'timpani', m: 38, t: 0.8, v: 0.8 }, ...[62, 66, 69, 74].map((m, k) => ({ i: 'brass', m, t: 0.8, d: 0.9, v: 0.55, p: k * 0.5 - 0.75 })), ...[74, 78, 81, 86].map((m, k) => ({ i: 'choir', m: m - 12, t: 0.8, d: 1.6, v: 0.6, p: k * 0.5 - 0.75 })), { i: 'dust', notes: [86, 90, 93, 98], t: 0.8, d: 2.2, v: 0.9 }] },
    out: { seconds: 2.8, peak: 0.24, notes: [{ i: 'breath', d: 0.9, v: 0.8 }, ...run('celesta', [77, 74, 70, 65], 0.24, 0.6, 0.15), { i: 'strings', m: 46, t: 0.9, d: 1, v: 0.5 }, { i: 'strings', m: 53, t: 0.9, d: 1, v: 0.5 }] },
    drain: { seconds: 3.4, peak: 0.34, notes: [{ i: 'whoosh', d: 2.4, v: 0.7 }, ...run('glass', [93, 90, 87, 84, 81, 78, 75, 72, 69, 66, 63], 0.17, 0.5), { i: 'timpani', m: 38, t: 1.9, v: 0.7 }, { i: 'strings', m: 38, t: 1.8, d: 1, v: 0.6 }, { i: 'strings', m: 44, t: 1.8, d: 1, v: 0.6 }] },
    win: { seconds: 4.4, peak: 0.5, drive: 0.7, notes: [{ i: 'riser', d: 0.7, v: 0.2 }, { i: 'crash', t: 0.7, d: 2, v: 0.36 }, { i: 'boom', m: 38, t: 0.7, d: 0.4, v: 0.8 }, ...[[62, 66, 69, 74], [67, 71, 74, 79], [69, 74, 78, 81]].flatMap((c, j) => c.map((m, k) => ({ i: 'brass', m, t: 0.7 + [0, 0.4, 0.8][j], d: j === 2 ? 1.4 : 0.3, v: 0.62, p: k * 0.5 - 0.75 }))), ...[66, 69, 74, 78].map((m) => ({ i: 'choir', m, t: 1.5, d: 1.6, v: 0.6 })), { i: 'dust', notes: [86, 90, 93, 98], t: 1.5, d: 2, v: 1 }] }
};

const SONG = /^(place|mission|open|won|lost)_(carnival|summer|winter)$/;
export const EFFECT_NAMES = Object.keys(EFFECTS);
export const SONG_NAMES = Object.keys(STYLES).flatMap((how) => Object.keys(TUNES).map((s) => `${how}_${s}`));
export const isRescueSound = (name) => Object.hasOwn(EFFECTS, name) || SONG.test(name);
export function rescueScore(name) { const m = SONG.exec(name); return m ? song(m[2], m[1]) : EFFECTS[name]; }

/** A song is rendered with its echo, and the echo is laid over the beginning, so the loop has no seam. */
export function closeLoop({ left, right }, score, rate) {
    if (!score.loop) return { left, right };
    const n = Math.round(score.loop * rate);
    return Object.fromEntries([['left', left], ['right', right]].map(([side, all]) => {
        const out = all.slice(0, n);
        for (let i = n; i < all.length; i += 1) out[i - n] += all[i];
        return [side, out];
    }));
}
