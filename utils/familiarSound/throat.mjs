// Animal throats and small Den noises: the instruments of the Familiars, in plain arithmetic. They join
// the orchestra of utils/awardSound/synth.mjs. Pure, tested in tests/familiar-sounds.test.mjs.
//
// 'beast' is a voice: a throat that buzzes (or whistles) along a line of pitches, and a mouth that
// moves through vowels while it does. That is what makes a "mrrow?" a cat and not a beep.

import { air, strike } from '../awardSound/synth.mjs';

const TAU = Math.PI * 2;

/** Mouth shapes: where a throat rings, in hertz, and how strongly. Small animals ring higher (`size`). */
const VOWELS = {
    a: [[820, 1], [1300, 0.6], [2700, 0.25]],
    e: [[520, 1], [1850, 0.5], [2550, 0.3]],
    i: [[320, 1], [2250, 0.45], [3000, 0.35]],
    o: [[480, 1], [880, 0.6], [2500, 0.12]],
    u: [[330, 1], [720, 0.4], [2300, 0.08]],
    m: [[250, 0.8], [980, 0.12], [2100, 0.04]]
};

/** A value on a line of [place 0-1, value] points, eased between them. */
function along(points, k) {
    let j = 1;
    while (j < points.length - 1 && points[j][0] < k) j += 1;
    const [a, x] = points[j - 1];
    const [b, y] = points[j] || points[j - 1];
    const u = b > a ? Math.min(1, Math.max(0, (k - a) / (b - a))) : 1;
    return x + (y - x) * u * u * (3 - 2 * u);
}

/**
 * note: { line: [[k, hz]…], mouth: 'mao' | [[k, vowel]…], size, breath 0-1, rough 0-1 (growl), pure 0-1 (whistle),
 *         trill: [times a second, depth 0-1], sing: [times a second, semitones], attack, release }
 */
function beast(out, rate, at, note, random) {
    const { d, v = 1, line, mouth = 'a', size = 1, breath = 0.08, rough = 0, pure = 0, trill, sing, attack = 0.025, release = 0.09 } = note;
    const n = Math.min(out.length - at, Math.ceil((d + release) * rate));
    const pitch = line.map(([k, hz]) => [k, Math.log2(hz)]);
    const shapes = Array.isArray(mouth) ? mouth : [...mouth].map((c, j, all) => [all.length > 1 ? j / (all.length - 1) : 0, c]);
    const ring = [0, 1, 2].map((j) => ({
        hz: shapes.map(([k, c]) => [k, VOWELS[c][j][0] * size]),
        g: shapes.map(([k, c]) => [k, VOWELS[c][j][1]]),
        q: [0.16, 0.13, 0.14][j], low: 0, band: 0, f: 0, level: 0
    }));
    let phase = 0;
    let under = 0;
    let soft = 0;
    let shake = 0;
    let hz = 0;
    let bend = 1;
    for (let i = 0; i < n; i += 1) {
        const t = i / rate;
        const k = Math.min(1, t / d);
        if (i % 16 === 0) {
            hz = 2 ** (along(pitch, k) + (sing ? Math.sin(TAU * sing[0] * t) * (sing[1] / 12) * Math.min(1, k * 3) : 0));
            // No throat holds a note perfectly still.
            shake += (random() - 0.5) * 0.02 - shake * 0.06;
            bend = 1 + shake * (0.25 + rough * 1.6);
            for (const m of ring) {
                m.f = 2 * Math.sin(Math.PI * Math.min(0.15, along(m.hz, k) / rate));
                m.level = along(m.g, k);
            }
        }
        phase += hz * bend / rate;
        under += hz * bend / rate / 2;
        if (phase >= 1) phase -= 1;
        if (under >= 1) under -= 1;
        // A soft buzz: a saw with rounded edges, and every other beat weaker when it growls.
        const saw = 2 * phase - 1;
        soft += (saw - soft) * Math.min(1, TAU * hz * 5 / rate);
        const buzz = soft * (1 - rough * (under < 0.5 ? 0.75 : 0) - rough * 0.2 * random());
        const noise = (random() * 2 - 1) * breath;
        const x = buzz * (1 - pure) + noise;
        let y = x * 0.1;
        for (const m of ring) {
            m.low += m.f * m.band;
            m.band += m.f * (x - m.low - m.q * m.band);
            y += m.band * m.level * m.q * 1.7;
        }
        if (pure) y = y * (1 - pure * 0.7) + (Math.sin(TAU * phase) + 0.12 * Math.sin(TAU * 2 * phase) + 0.05 * Math.sin(TAU * 3 * phase)) * pure * 0.5;
        const flap = trill ? 1 - trill[1] * (0.5 + 0.5 * Math.cos(TAU * trill[0] * t)) ** 2 : 1;
        const open = Math.min(1, t / attack);
        const close = t > d ? Math.max(0, 1 - (t - d) / release) : 1;
        out[at + i] += y * flap * open * open * (3 - 2 * open) * close * close * v;
    }
}

/** A round "bloop": a sine that slides. Bubbles, drops, rubbery bounces. */
function bloop(out, rate, at, { from, to, d = 0.1, v = 1 }) {
    const n = Math.min(out.length - at, Math.ceil(d * 2.2 * rate));
    let phase = 0;
    for (let i = 0; i < n; i += 1) {
        const t = i / rate;
        phase += from * (to / from) ** Math.min(1, t / d) / rate;
        out[at + i] += Math.sin(TAU * phase) * Math.min(1, t / 0.004) * Math.exp(-t / (d * 0.42)) * v * 0.5 * Math.min(1, (n - i) / (0.01 * rate));
    }
}

/** Something breaking softly between teeth: `bits` little cracks inside `d`. */
function crunch(out, rate, at, { hz = 2200, bits = 6, d = 0.14, v = 1 }, random) {
    for (let j = 0; j < bits; j += 1) {
        const start = at + Math.round(d * (j + random() * 0.8) / bits * rate);
        if (start < out.length) air(out, rate, start, v * 0.8 * (1 - 0.5 * j / bits), 0.05, random, { from: hz * (0.7 + random() * 0.7), to: hz * 0.6, q: 0.8, shape: (k, t) => Math.exp(-t / 0.009) * (1 - k) });
    }
}

/** A padded footfall or a gentle knock: a short low thud with a brush of whatever it lands on. */
function thud(out, rate, at, { hz = 110, brush = 0.3, tone = 900, d = 0.06, v = 1 }, random) {
    strike(out, rate, at, hz, v * 0.6, d, 0.003);
    strike(out, rate, at, hz * 1.9, v * 0.2, d * 0.5, 0.003);
    if (brush) air(out, rate, at, v * brush, 0.12, random, { from: tone, to: tone * 0.5, q: 0.9, shape: (k, t) => Math.min(1, t / 0.004) * Math.exp(-t / 0.022) * (1 - k) });
}

/** Wind, breath, fire, water: noise that swells and fades. */
function wind(out, rate, at, { from = 500, to = 900, d = 1, v = 1, q = 0.5, swell = 1 }, random) {
    air(out, rate, at, v, d, random, { from, to, q, shape: (k) => Math.sin(Math.PI * k ** swell) ** 2 });
}

export const THROATS = { beast, bloop, crunch, thud, wind };
