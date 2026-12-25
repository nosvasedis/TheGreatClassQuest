// The Award Stars orchestra: a small synthesiser in plain arithmetic, no Web Audio.
//
// A score is a list of notes; renderScore() turns it into two channels of samples, echo and all.
// It runs in a background worker (awardSoundWorker.js), so however big a celebration sounds, a tap
// only ever presses "play" on something finished. Pure, tested in tests/award-sounds.test.mjs.
//
// A note: { i: instrument, m: MIDI pitch, t: start (s), d: length (s), v: loudness 0-1, p: pan -1..1 }.

const TAU = Math.PI * 2;
export const midiHz = (m) => 440 * 2 ** ((m - 69) / 12);

/** The same score always gives the same samples: noise comes from a seeded generator. */
function randomFrom(seed) {
    let s = seed >>> 0;
    return () => {
        s = (s + 0x6d2b79f5) >>> 0;
        let t = Math.imul(s ^ (s >>> 15), 1 | s);
        t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
}

/** A struck partial: a decaying sine from two multiplications a sample. */
export function strike(out, rate, at, hz, amp, decay, attack = 0.0015) {
    if (hz > rate * 0.45) return;
    const n = Math.min(out.length - at, Math.ceil(decay * 6.9 * rate));
    const r = Math.exp(-1 / (decay * rate));
    const k = 2 * r * Math.cos(TAU * hz / rate);
    const rr = r * r;
    let y1 = 0;
    let y2 = -amp * Math.sin(TAU * hz / rate) / r;
    const rise = Math.max(1, Math.round(attack * rate));
    for (let i = 0; i < n; i += 1) {
        const y = k * y1 - rr * y2;
        y2 = y1;
        y1 = y;
        out[at + i] += i < rise ? y * (i / rise) : y;
    }
}

/** Instruments made of struck partials: [frequency ratio, loudness, ring time in seconds]. */
const STRUCK = {
    // A crystal bell: long, pure, a little shimmer from two almost equal partials.
    bell: { level: 0.26, partials: [[1, 1, 0.62], [1.003, 0.5, 0.7], [2.0, 0.42, 0.42], [2.99, 0.3, 0.26], [4.23, 0.16, 0.14], [5.43, 0.1, 0.08]] },
    glass: { level: 0.3, partials: [[1, 1, 0.85], [1.004, 0.35, 0.9], [2.76, 0.16, 0.22], [5.4, 0.07, 0.07]] },
    // A church bell, far away: hum, prime, tierce, quint, nominal.
    chapel: { level: 0.27, partials: [[0.5, 0.55, 1.5], [1, 1, 1.0], [1.5, 0.3, 0.7], [2, 0.7, 0.7], [2.52, 0.25, 0.4], [3.01, 0.22, 0.3], [4.1, 0.12, 0.15]] },
    marimba: { level: 0.46, partials: [[1, 1, 0.2], [3.93, 0.24, 0.05], [9.2, 0.08, 0.015]] },
    xylo: { level: 0.36, partials: [[1, 1, 0.13], [3.0, 0.45, 0.05], [6.1, 0.2, 0.02]] },
    harp: { level: 0.34, partials: [[1, 1, 0.42], [2.001, 0.5, 0.27], [3.003, 0.27, 0.18], [4.007, 0.14, 0.11], [5.01, 0.08, 0.07], [6.02, 0.04, 0.05]] },
    timpani: { level: 0.46, partials: [[1, 1, 0.42], [1.5, 0.5, 0.26], [1.99, 0.3, 0.2], [2.44, 0.17, 0.13], [2.9, 0.1, 0.08]] },
    // The everyday sounds (utils/sound/scores.mjs) are made of these four.
    // A thumb piano: a round tine with a quick metal ping on top.
    kalimba: { level: 0.42, partials: [[1, 1, 0.26], [2.0, 0.14, 0.12], [5.42, 0.16, 0.03], [8.1, 0.05, 0.012]] },
    celesta: { level: 0.3, partials: [[1, 1, 0.42], [2.0, 0.12, 0.2], [4.0, 0.2, 0.09], [10.2, 0.04, 0.012]] },
    // A fingertip on wood.
    wood: { level: 0.3, partials: [[1, 1, 0.02], [0.52, 0.7, 0.026], [2.6, 0.35, 0.009]] },
    coin: { level: 0.24, partials: [[1, 1, 0.2], [1.51, 0.6, 0.15], [2.74, 0.42, 0.09], [3.76, 0.25, 0.05]] }
};

/** A band-limited saw step correction (polyBLEP). */
function blep(p, dp) {
    if (p < dp) { const x = p / dp; return x + x - x * x - 1; }
    if (p > 1 - dp) { const x = (p - 1) / dp; return x * x + x + x + 1; }
    return 0;
}

/** Attack, hold at `sustain`, release, as one gain per sample. */
function envelope(i, rate, length, { attack, decay, sustain, release }) {
    const t = i / rate;
    let g = t < attack ? t / attack : sustain + (1 - sustain) * Math.exp(-(t - attack) / decay);
    if (t > length) g *= Math.max(0, 1 - (t - length) / release) ** 2;
    return g;
}

const SECTIONS = {
    // Three trumpets and horns: the tone opens as they blow.
    brass: { level: 0.19, voices: [-7, 0, 6], env: { attack: 0.022, decay: 0.22, sustain: 0.68, release: 0.3 }, open: 5200, close: 1500, dark: 500, vibrato: 0.0025 },
    // A soft horn for the quiet, noble notes.
    horn: { level: 0.24, voices: [-4, 4], env: { attack: 0.05, decay: 0.3, sustain: 0.75, release: 0.4 }, open: 1500, close: 850, dark: 260, vibrato: 0.002 },
    strings: { level: 0.12, voices: [-13, -5, 5, 13], env: { attack: 0.11, decay: 0.6, sustain: 0.8, release: 0.7 }, open: 3000, close: 2400, dark: 800, vibrato: 0.004 }
};

function bow(out, rate, at, hz, amp, length, section) {
    const { voices, env, open, close, dark, vibrato } = section;
    const n = Math.min(out.length - at, Math.ceil((length + env.release) * rate));
    const phases = voices.map((_, j) => (j * 0.37) % 1);
    const ratios = voices.map((cents) => 2 ** (cents / 1200));
    let low = 0;
    let band = 0;
    let f = 0;
    for (let i = 0; i < n; i += 1) {
        const t = i / rate;
        const g = envelope(i, rate, length, env);
        if (i % 16 === 0) {
            const bright = t < env.attack * 2 ? dark + (open - dark) * (t / (env.attack * 2)) : close + (open - close) * Math.exp(-(t - env.attack * 2) / 0.2);
            f = 2 * Math.sin(Math.PI * Math.min(0.16, (bright * (0.5 + 0.5 * amp) + hz * 0.8) / rate));
        }
        const wobble = 1 + vibrato * Math.min(1, t * 3) * Math.sin(TAU * 5.3 * t);
        let x = 0;
        for (let j = 0; j < phases.length; j += 1) {
            const dp = hz * ratios[j] * wobble / rate;
            let p = phases[j] + dp;
            if (p >= 1) p -= 1;
            phases[j] = p;
            x += 2 * p - 1 - blep(p, dp);
        }
        // Two-pole low-pass.
        low += f * band;
        band += f * (x / phases.length - low - 1.15 * band);
        out[at + i] += low * g * amp * section.level * 2.1;
    }
}

/** Voices singing "ah": a soft saw through three mouth shapes. */
function sing(out, rate, at, hz, amp, length) {
    const env = { attack: 0.14, decay: 0.8, sustain: 0.85, release: 0.8 };
    const n = Math.min(out.length - at, Math.ceil((length + env.release) * rate));
    const formants = [[780, 1], [1200, 0.55], [2900, 0.22]].map(([c, g]) => ({ f: 2 * Math.sin(Math.PI * c / rate), g, low: 0, band: 0 }));
    const phases = [0.1, 0.45, 0.8];
    const ratios = [0.9945, 1, 1.0062];
    for (let i = 0; i < n; i += 1) {
        const t = i / rate;
        let x = 0;
        for (let j = 0; j < 3; j += 1) {
            const dp = hz * ratios[j] * (1 + 0.005 * Math.sin(TAU * (4.7 + j * 0.4) * t + j)) / rate;
            let p = phases[j] + dp;
            if (p >= 1) p -= 1;
            phases[j] = p;
            x += 2 * p - 1 - blep(p, dp);
        }
        let y = 0;
        for (const m of formants) {
            m.low += m.f * m.band;
            m.band += m.f * (x / 3 - m.low - 0.16 * m.band);
            y += m.band * m.g * 0.16;
        }
        out[at + i] += (y + x * 0.012) * envelope(i, rate, length, env) * amp * 0.85;
    }
}

/** The deep drum under a big star: a sine that falls into its note. */
function boom(out, rate, at, hz, amp, length) {
    const n = Math.min(out.length - at, Math.ceil(length * 5 * rate));
    let phase = 0;
    for (let i = 0; i < n; i += 1) {
        const t = i / rate;
        phase += TAU * hz * (1 + 2.6 * Math.exp(-t / 0.028)) / rate;
        const g = Math.min(1, t / 0.002) * Math.exp(-t / length);
        // The second harmonic lets small classroom speakers hear it too.
        out[at + i] += (Math.sin(phase) + 0.42 * Math.sin(phase * 2) * Math.exp(-t / 0.12) + 0.2 * Math.sin(phase * 3) * Math.exp(-t / 0.07)) * g * amp * 0.62;
    }
}

/** A drop of water: a tiny note that springs up into its pitch. */
function drip(out, rate, at, hz, amp, length) {
    const n = Math.min(out.length - at, Math.ceil(length * 6 * rate));
    let phase = 0;
    for (let i = 0; i < n; i += 1) {
        const t = i / rate;
        phase += TAU * hz * (1 - 0.55 * Math.exp(-t / (length * 0.35))) / rate;
        out[at + i] += Math.sin(phase) * Math.min(1, t / 0.003) * Math.exp(-t / (length * 0.8)) * amp * 0.4;
    }
}

/** Noise shaped by a moving filter: from -> to Hz, high-pass or band-pass. */
export function air(out, rate, at, amp, length, random, { from, to, q = 0.7, high = false, shape }) {
    const n = Math.min(out.length - at, Math.ceil(length * rate));
    let low = 0;
    let band = 0;
    let f = 0;
    for (let i = 0; i < n; i += 1) {
        const k = i / n;
        if (i % 16 === 0) f = 2 * Math.sin(Math.PI * Math.min(0.16, from * (to / from) ** k / rate));
        const x = random() * 2 - 1;
        low += f * band;
        const top = x - low - q * band;
        band += f * top;
        out[at + i] += (high ? top : band) * shape(k, i / rate) * amp;
    }
}

const AIR = {
    crash: (out, rate, at, amp, d, random) => {
        air(out, rate, at, amp * 0.55, d, random, { from: 4200, to: 6500, q: 1.2, high: true, shape: (k, t) => Math.min(1, t / 0.002) * (0.6 * Math.exp(-t / 0.09) + 0.5 * Math.exp(-t / (d * 0.24))) * (1 - k) });
        // The metal inside the cymbal.
        [3127, 4231, 5419, 6733, 8011].forEach((hz) => strike(out, rate, at, hz * (0.98 + random() * 0.04), amp * 0.03, d * 0.18));
    },
    riser: (out, rate, at, amp, d, random) => air(out, rate, at, amp * 1.1, d, random, { from: 500, to: 7000, q: 0.55, shape: (k) => k * k * (k > 0.96 ? (1 - k) * 25 : 1) }),
    whoosh: (out, rate, at, amp, d, random) => air(out, rate, at, amp * 1.3, d, random, { from: 700, to: 3600, q: 0.7, shape: (k) => Math.sin(Math.PI * k) ** 2 }),
    breath: (out, rate, at, amp, d, random) => air(out, rate, at, amp * 0.7, d, random, { from: 2400, to: 500, q: 0.8, shape: (k) => Math.min(1, k * 9) * (1 - k) ** 2 }),
    // A pen stroke on paper: a dry rustle that catches on the grain.
    quill: (out, rate, at, amp, d, random) => air(out, rate, at, amp * 0.8, d, random, { from: 3200, to: 4600, q: 0.9, shape: (k, t) => Math.sin(Math.PI * k) ** 0.7 * (0.55 + 0.45 * Math.sin(TAU * 38 * t)) }),
    clap: (out, rate, at, amp, d, random) => [0, 0.011, 0.023].forEach((gap, j) => {
        const start = at + Math.round(gap * rate);
        if (start < out.length) air(out, rate, start, amp * (j === 2 ? 2.4 : 1.4), 0.2, random, { from: 1500, to: 1200, q: 0.7, shape: (k, t) => Math.exp(-t / (j === 2 ? 0.038 : 0.006)) });
    }),
    patter: (out, rate, at, amp, d, random) => {
        for (let t = 0; t < d; t += 0.018 + random() * 0.05) strike(out, rate, at + Math.round(t * rate), 1400 + random() * 2600, amp * 0.12 * (1 - t / d), 0.012);
    }
};

/** Star dust: a scatter of tiny high glass notes from the chord it is given. */
function dust(left, right, rate, note, random) {
    const { t, d, v, notes, dense = 30 } = note;
    const count = Math.round(d * dense);
    for (let j = 0; j < count; j += 1) {
        const when = t + d * (j + random()) / count;
        const hz = midiHz(notes[Math.floor(random() * notes.length)] + (random() > 0.6 ? 12 : 0));
        const amp = v * 0.19 * (0.4 + 0.6 * random()) * (1 - 0.8 * (when - t) / d);
        const pan = random();
        const at = Math.round(when * rate);
        if (at >= left.length) continue;
        strike(left, rate, at, hz, amp * Math.cos(pan * Math.PI / 2), 0.09);
        strike(right, rate, at, hz * 1.001, amp * Math.sin(pan * Math.PI / 2), 0.09);
    }
}

/** A hall: eight echo lines feeding each other, each losing its brightness as it goes. */
function addHall(left, right, rate, { size, damp, mix }) {
    const n = left.length;
    const lengths = [1031, 1327, 1523, 1801, 2053, 2311, 2539, 2851].map((s) => Math.round(s * (0.6 + size * 0.5) * rate / 44100));
    const lines = lengths.map((l) => new Float32Array(l));
    const gains = lengths.map((l) => 10 ** (-3 * l / rate / (0.5 + size * 1.7)));
    const spot = new Int32Array(8);
    const lp = new Float32Array(8);
    const s = new Float32Array(8);
    const pre = Math.round(0.012 * rate);
    const wetL = new Float32Array(n);
    const wetR = new Float32Array(n);
    for (let i = 0; i < n; i += 1) {
        const inL = i >= pre ? left[i - pre] : 0;
        const inR = i >= pre ? right[i - pre] : 0;
        let sum = 0;
        for (let j = 0; j < 8; j += 1) {
            lp[j] += (1 - damp) * (lines[j][spot[j]] - lp[j]);
            s[j] = lp[j] * gains[j];
            sum += s[j];
        }
        sum *= 0.25;
        for (let j = 0; j < 8; j += 1) {
            lines[j][spot[j]] = (j % 2 ? inR : inL) * 0.5 + s[j] - sum;
            spot[j] = spot[j] + 1 === lengths[j] ? 0 : spot[j] + 1;
        }
        wetL[i] = s[0] - s[2] + s[4] - s[6];
        wetR[i] = s[1] - s[3] + s[5] - s[7];
    }
    for (let i = 0; i < n; i += 1) {
        left[i] += wetL[i] * mix;
        right[i] += wetR[i] * mix;
    }
}

/** Set the loudest moment to `peak`, rounding the tips so a full chord sounds big, not broken. */
function master(left, right, rate, peak, drive) {
    let top = 0;
    let dcL = 0;
    let dcR = 0;
    let inL = 0;
    let inR = 0;
    const n = left.length;
    for (let i = 0; i < n; i += 1) {
        // Remove any rumble below hearing first.
        const l = left[i] - inL + 0.9975 * dcL;
        const r = right[i] - inR + 0.9975 * dcR;
        inL = left[i]; inR = right[i]; dcL = l; dcR = r;
        left[i] = l; right[i] = r;
        top = Math.max(top, Math.abs(l), Math.abs(r));
    }
    if (!top) return;
    const push = drive / top;
    const level = peak / Math.tanh(drive);
    const fade = Math.min(n, Math.round(0.12 * rate));
    for (let i = 0; i < n; i += 1) {
        const g = i > n - fade ? (n - i) / fade : 1;
        left[i] = Math.tanh(left[i] * push) * level * g;
        right[i] = Math.tanh(right[i] * push) * level * g;
    }
}

/**
 * @param {{ notes: object[], seconds: number, peak: number, drive?: number, hall?: object }} score
 * @param {object} [more]  instruments of another family: name -> (out, rate, at, note, random)
 * @returns {{ left: Float32Array, right: Float32Array, rate: number }}
 */
export function renderScore(score, rate = 44100, more = {}) {
    const n = Math.ceil(score.seconds * rate);
    const left = new Float32Array(n);
    const right = new Float32Array(n);
    const random = randomFrom(score.notes.length * 7919 + 17);
    // Notes share a pan position's track: three tracks are enough and keep the work small.
    const tracks = [-0.55, 0, 0.55].map((pan) => ({ pan, samples: new Float32Array(n) }));
    for (const note of score.notes) {
        const { i, m = 60, t = 0, d = 0.2, v = 1, p = 0 } = note;
        const at = Math.round(t * rate);
        if (at >= n) continue;
        if (i === 'dust') { dust(left, right, rate, note, random); continue; }
        const out = tracks[p < -0.2 ? 0 : p > 0.2 ? 2 : 1].samples;
        if (STRUCK[i]) {
            const hz = midiHz(m);
            // High notes ring shorter, as on real bars and strings.
            const ring = (note.ring || 1) * Math.min(1.5, (660 / hz) ** 0.35);
            // A softer stroke is a darker stroke.
            for (const [ratio, amp, decay] of STRUCK[i].partials) strike(out, rate, at, hz * ratio, amp * STRUCK[i].level * v * (ratio > 1.6 ? 0.45 + 0.55 * v : 1), decay * ring);
        } else if (SECTIONS[i]) bow(out, rate, at, midiHz(m), v, d, SECTIONS[i]);
        else if (i === 'choir') sing(out, rate, at, midiHz(m), v, d);
        else if (i === 'boom') boom(out, rate, at, midiHz(m), v, d);
        else if (i === 'drop') drip(out, rate, at, midiHz(m), v, d);
        else if (AIR[i]) AIR[i](out, rate, at, v, d, random);
        else if (more[i]) more[i](out, rate, at, note, random);
        else throw new Error(`Unknown instrument: ${i}`);
    }
    for (const { pan, samples } of tracks) {
        const gl = Math.cos((pan + 1) * Math.PI / 4) * Math.SQRT2;
        const gr = Math.sin((pan + 1) * Math.PI / 4) * Math.SQRT2;
        for (let k = 0; k < n; k += 1) {
            left[k] += samples[k] * gl;
            right[k] += samples[k] * gr;
        }
    }
    addHall(left, right, rate, { size: 0.5, damp: 0.35, mix: 0.3, ...score.hall });
    if (score.peak) master(left, right, rate, score.peak, score.drive || 0.6);
    return { left, right, rate };
}

export const INSTRUMENTS = new Set([...Object.keys(STRUCK), ...Object.keys(SECTIONS), ...Object.keys(AIR), 'choir', 'boom', 'drop', 'dust']);
