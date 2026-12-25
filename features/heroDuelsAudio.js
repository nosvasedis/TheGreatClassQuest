// features/heroDuelsAudio.js — Hero Duels' own sound, made for a sky full of flying isles: harps, bells,
// round horns, a choir of air, wind, soft drums and a cheering class, and a tune with two moods: "calm"
// (a floating harp waltz) while the next duellists are picked, "duel" (a soaring gallop) while a duel runs.
// All synthesised, no files.
//
// Loaded only with Hero Duels (not in the app's first download). Like audio.js it schedules every note
// straight onto the audio clock (utils/voiceBank.js VoicePool), and the tune is planned two seconds
// ahead from a plain timer, so a busy frame on a weak laptop never makes it stutter. The voices are
// built on first use and disposed after they have been quiet.
//
// Clean on every laptop: everything runs through a gentle compressor and a limiter, so a fanfare over
// the drums never clips (that clipping is the "hazy", crackly sound on small speakers). The hissy noise
// voices (crowd, cymbals, whooshes) stay dry and quiet. Weaker laptops get a light band: no convolution
// reverb, single oscillators instead of stacked ones, fewer voices at once and a thinner tune, so the
// audio thread never runs out of time (which is what cuts the sound off).
import { isAudioReady } from '../audio.js';
import { loadTone } from '../utils/lazyLibraries.js';
import { VoicePool, guardMonoVoice, createVoiceBank, lazyVoices } from '../utils/voiceBank.js';

let Tone = null;
let chassis = null;
const MUSIC_LEVEL = 0.36;

/** A light band for laptops with 4 cores or 4 GB or less (most school laptops). */
const LIGHT = (() => {
    try {
        const cores = Number(navigator.hardwareConcurrency) || 4;
        const memory = Number(navigator.deviceMemory) || 4;
        return cores <= 4 || memory <= 4;
    } catch { return true; }
})();

const pool = (keep, Voice, options, max = 8) => keep(new VoicePool(Tone, Voice, options, max));
const mono = (keep, node) => keep(guardMonoVoice(node));

const bank = createVoiceBank((keep) => {
    if (!chassis) {
        // bus → compressor → limiter → speakers. The music has its own fader on the same bus.
        const limiter = new Tone.Limiter(-3).toDestination();
        const comp = new Tone.Compressor({ threshold: -18, ratio: 3.5, attack: 0.005, release: 0.22, knee: 10 }).connect(limiter);
        const bus = new Tone.Gain(0.58).connect(comp);
        // A short room for the band; the light band plays dry (a convolver is the costliest node there is).
        const reverb = LIGHT ? new Tone.Gain(1).connect(bus) : new Tone.Reverb({ decay: 1.5, wet: 0.18 }).connect(bus);
        const musicBus = new Tone.Gain(0).connect(bus);
        chassis = { bus, reverb, musicBus };
    }
    const { bus, reverb, musicBus } = chassis;
    const bellVoice = LIGHT
        ? [Tone.Synth, { oscillator: { type: 'sine' }, envelope: { attack: 0.002, decay: 0.5, sustain: 0, release: 0.4 }, volume: -13 }]
        : [Tone.FMSynth, {
            harmonicity: 3.01, modulationIndex: 5,
            envelope: { attack: 0.002, decay: 0.8, sustain: 0, release: 0.8 },
            modulationEnvelope: { attack: 0.002, decay: 0.3, sustain: 0, release: 0.3 }, volume: -15
        }];
    const v = lazyVoices({
        // ── The sky band (sound effects) ──
        kick: () => mono(keep, new Tone.MembraneSynth({ pitchDecay: 0.05, octaves: 4, envelope: { attack: 0.001, decay: 0.45, sustain: 0, release: 0.2 }, volume: -6 }).connect(bus)),
        tom: () => mono(keep, new Tone.MembraneSynth({ pitchDecay: 0.03, octaves: 2, envelope: { attack: 0.001, decay: 0.22, sustain: 0, release: 0.1 }, volume: -10 }).connect(reverb)),
        // Swords: a ringing metal voice (the light band uses one FM pair instead of six).
        clang: () => mono(keep, LIGHT
            ? new Tone.FMSynth({ harmonicity: 7.1, modulationIndex: 18, envelope: { attack: 0.001, decay: 0.5, sustain: 0, release: 0.2 }, modulationEnvelope: { attack: 0.001, decay: 0.25, sustain: 0, release: 0.2 }, volume: -15 }).connect(reverb)
            : new Tone.MetalSynth({ harmonicity: 5.1, modulationIndex: 30, resonance: 3600, octaves: 1.4, envelope: { attack: 0.001, decay: 0.6, release: 0.3 }, volume: -18 }).connect(reverb)),
        // Noise stays dry and soft: through a room it turns into hiss.
        cymbalFilter: () => keep(new Tone.Filter({ type: 'highpass', frequency: 7000 }).connect(bus)),
        cymbal: () => mono(keep, new Tone.NoiseSynth({ noise: { type: 'white' }, envelope: { attack: 0.002, decay: 1.1, sustain: 0, release: 0.3 }, volume: -30 }).connect(v.cymbalFilter)),
        // The crowd: pink noise through a "voice" band. A slow swell sounds like a roar, a low one like "ooh".
        crowdFilter: () => keep(new Tone.Filter({ type: 'bandpass', frequency: 900, Q: 1.1 }).connect(bus)),
        crowd: () => mono(keep, new Tone.NoiseSynth({ noise: { type: 'pink' }, envelope: { attack: 0.2, decay: 1.1, sustain: 0, release: 0.4 }, volume: -15 }).connect(v.crowdFilter)),
        whooshFilter: () => keep(new Tone.Filter({ type: 'bandpass', frequency: 700, Q: 0.8 }).connect(bus)),
        whoosh: () => mono(keep, new Tone.NoiseSynth({ noise: { type: 'pink' }, envelope: { attack: 0.1, decay: 0.3, sustain: 0, release: 0.1 }, volume: -7 }).connect(v.whooshFilter)),
        bell: () => pool(keep, bellVoice[0], bellVoice[1], LIGHT ? 5 : 9).connect(reverb),
        // The harp: a soft pluck that rings on. The air: a slow choir under the big moments.
        harp: () => pool(keep, Tone.Synth, { oscillator: { type: 'triangle' }, envelope: { attack: 0.003, decay: 0.75, sustain: 0, release: 0.5 }, volume: -12 }, LIGHT ? 6 : 12).connect(reverb),
        air: () => pool(keep, Tone.Synth, { oscillator: LIGHT ? { type: 'sine' } : { type: 'fatsine', count: 2, spread: 16 }, envelope: { attack: 0.35, decay: 0.2, sustain: 0.8, release: 1.1 }, volume: LIGHT ? -21 : -20 }, LIGHT ? 4 : 6).connect(reverb),
        brassFilter: () => keep(new Tone.Filter({ type: 'lowpass', frequency: 1500, Q: 0.4 }).connect(reverb)),
        brass: () => pool(keep, Tone.Synth, {
            oscillator: LIGHT ? { type: 'sawtooth' } : { type: 'fatsawtooth', count: 2, spread: 14 },
            envelope: { attack: 0.035, decay: 0.2, sustain: 0.65, release: 0.4 }, volume: LIGHT ? -15 : -17
        }, LIGHT ? 6 : 9).connect(v.brassFilter),
        // ── The tune (its own voices on the music bus, so an effect never cuts a note) ──
        mKick: () => mono(keep, new Tone.MembraneSynth({ pitchDecay: 0.04, octaves: 3.5, envelope: { attack: 0.001, decay: 0.3, sustain: 0, release: 0.1 }, volume: -6 }).connect(musicBus)),
        mTom: () => mono(keep, new Tone.MembraneSynth({ pitchDecay: 0.025, octaves: 1.8, envelope: { attack: 0.001, decay: 0.2, sustain: 0, release: 0.08 }, volume: -11 }).connect(musicBus)),
        mHatFilter: () => keep(new Tone.Filter({ type: 'highpass', frequency: 7000 }).connect(musicBus)),
        mHat: () => mono(keep, new Tone.NoiseSynth({ noise: { type: 'white' }, envelope: { attack: 0.001, decay: 0.03, sustain: 0, release: 0.02 }, volume: -30 }).connect(v.mHatFilter)),
        mBass: () => mono(keep, new Tone.Synth({ oscillator: { type: 'triangle' }, envelope: { attack: 0.005, decay: 0.25, sustain: 0.2, release: 0.15 }, volume: -7 }).connect(musicBus)),
        mBell: () => (LIGHT
            ? pool(keep, Tone.Synth, { oscillator: { type: 'sine' }, envelope: { attack: 0.003, decay: 0.45, sustain: 0, release: 0.3 }, volume: -17 }, 2)
            : pool(keep, Tone.FMSynth, {
                harmonicity: 2.01, modulationIndex: 3,
                envelope: { attack: 0.003, decay: 0.6, sustain: 0, release: 0.6 },
                modulationEnvelope: { attack: 0.002, decay: 0.2, sustain: 0, release: 0.2 }, volume: -19
            }, 4)).connect(musicBus),
        mHarp: () => pool(keep, Tone.Synth, { oscillator: { type: 'triangle' }, envelope: { attack: 0.004, decay: 0.8, sustain: 0, release: 0.5 }, volume: -14 }, LIGHT ? 4 : 9).connect(musicBus),
        mAir: () => pool(keep, Tone.Synth, { oscillator: { type: 'sine' }, envelope: { attack: 0.6, decay: 0.3, sustain: 0.8, release: 1.2 }, volume: -19 }, LIGHT ? 2 : 6).connect(musicBus),
        bus: () => bus,
        musicBus: () => musicBus
    });
    return v;
}, { idle: 10, span: 6 });

/** Start fetching the sound engine (Hero Duels opening). */
export function warmDuelAudio() {
    if (Tone) return Promise.resolve(true);
    return loadTone().then((t) => { Tone = t; return true; }).catch(() => false);
}

function voices(seconds = 6) {
    if (!Tone || !isAudioReady()) return null;
    try { return bank.get(seconds); } catch { return null; }
}

// ─── Notes ──────────────────────────────────────────────────────────────────────

const NAMES = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
const PENTA = [0, 2, 4, 7, 9];
/** One key per duellist (or team), so the class hears whose point it was. */
const KEYS = ['C', 'E', 'G', 'A', 'D', 'F'];

function note(root, step, octave) {
    const base = NAMES.indexOf(root);
    const s = Math.max(0, step);
    const semis = base + PENTA[s % 5] + 12 * Math.floor(s / 5);
    return `${NAMES[semis % 12]}${octave + Math.floor(semis / 12)}`;
}

function roar(v, t, { level = 0.8, freq = 1100, to = 1500, length = 1.2 } = {}) {
    v.crowdFilter.frequency.cancelScheduledValues(t);
    v.crowdFilter.frequency.setValueAtTime(freq, t);
    v.crowdFilter.frequency.exponentialRampToValueAtTime(to, t + length * 0.6);
    v.crowd.envelope.decay = length;
    v.crowd.triggerAttackRelease(length * 0.5, t, level);
}

/** Wind: a band of air sweeping from one pitch to another. */
function wind(v, t, from, to, seconds, level = 0.6) {
    const f = v.whooshFilter.frequency;
    f.cancelScheduledValues(t);
    f.setValueAtTime(from, t);
    f.exponentialRampToValueAtTime(to, t + seconds);
    v.whoosh.envelope.attack = seconds * 0.4;
    v.whoosh.envelope.decay = seconds * 0.6;
    v.whoosh.triggerAttackRelease(seconds, t, level);
}

/** A harp swept through `names`, one string every `gap` seconds. */
function sweep(v, t, names, gap = 0.045, level = 0.4) {
    names.forEach((n, i) => v.harp.triggerAttackRelease(n, 0.5, t + i * gap, level * (0.7 + 0.3 * (i / names.length))));
}

/**
 * Hero Duels sound effects.
 * 'gust' the clouds part · 'open' take off · 'tap' a quiet setup tap · 'pick' ({ step }) a hero lands on
 * an isle · 'unpick' · 'roll' ({ k }) the light hops · 'chosen' it lands · 'clash' the duel starts (a rising
 * wind, the swords ring at 0.45 s, "GO!" at 1.25 s) · 'point' ({ key, delta }) the isle climbs · 'minus' it
 * sinks · 'near' one point from the golden line · 'lead' a new leader · 'tie' · 'crown' the winner ·
 * 'spark' ({ k }) a firework · 'bank' points land on a team · 'cancel' · 'undo' · 'finale' the champions ·
 * 'stars' reward stars paid · 'close'.
 */
export function playDuelSfx(name, opts = {}) {
    const v = voices(name === 'finale' ? 8 : 6);
    if (!v) return;
    const t = Tone.now() + 0.03;
    const key = KEYS[Math.abs(Number(opts.key) || 0) % KEYS.length];
    try {
        switch (name) {
            case 'gust':
                wind(v, t, 320, 1500, 1.1, 0.7);
                v.air.triggerAttackRelease(['C4', 'G4', 'D5'], 1.2, t + 0.1, 0.6);
                sweep(v, t + 0.25, ['C4', 'E4', 'G4', 'B4', 'D5', 'E5', 'G5', 'B5', 'D6'], 0.07, 0.38);
                ['G6', 'B6', 'D7'].forEach((n, i) => v.bell.triggerAttackRelease(n, 0.7, t + 0.95 + i * 0.09, 0.28));
                break;
            case 'open': {
                duck(2.6);
                wind(v, t, 260, 2100, 0.95, 0.8);
                sweep(v, t, ['G3', 'C4', 'D4', 'E4', 'G4', 'A4', 'C5', 'D5', 'E5', 'G5', 'A5', 'C6'], 0.06, 0.42);
                const at = t + 0.78;
                v.kick.triggerAttackRelease('C1', 0.5, at, 0.8);
                v.brass.triggerAttackRelease(['C4', 'E4', 'G4'], 0.26, at, 0.75);
                v.brass.triggerAttackRelease(['D4', 'F4', 'A4'], 0.26, at + 0.28, 0.75);
                v.brass.triggerAttackRelease(['E4', 'G4', 'C5'], 1, at + 0.56, 0.9);
                v.air.triggerAttackRelease(['C4', 'G4', 'E5'], 1.2, at + 0.5, 0.7);
                roar(v, at + 0.5, { level: 0.6, length: 1.5 });
                ['C6', 'E6', 'G6', 'C7'].forEach((n, i) => v.bell.triggerAttackRelease(n, 0.6, at + 0.62 + i * 0.08, 0.36));
                break;
            }
            case 'tap':
                v.harp.triggerAttackRelease(opts.on === false ? 'G5' : 'C6', 0.1, t, 0.22);
                break;
            case 'pick': {
                // A whistle down through the air, then feet on the isle.
                const step = Math.max(1, Number(opts.step) || 1);
                wind(v, t, 1900, 700, 0.28, 0.35);
                v.tom.triggerAttackRelease('C3', 0.14, t + 0.26, 0.55);
                [step + 1, step + 3, step + 5].forEach((s, i) => v.harp.triggerAttackRelease(note('C', s, 4), 0.4, t + 0.26 + i * 0.06, 0.5));
                v.bell.triggerAttackRelease(note('C', step + 5, 5), 0.5, t + 0.42, 0.3);
                break;
            }
            case 'unpick':
                wind(v, t, 700, 1700, 0.25, 0.28);
                v.harp.triggerAttackRelease('E5', 0.15, t, 0.35);
                v.harp.triggerAttackRelease('A4', 0.25, t + 0.09, 0.3);
                break;
            case 'roll': {
                const k = Math.max(0, Math.min(1, Number(opts.k) || 0));
                v.harp.triggerAttackRelease(note('C', Math.round(k * 10), 5), 0.12, t, 0.34 + 0.28 * k);
                if (k > 0.55) v.tom.triggerAttackRelease('G3', 0.06, t, 0.12 + 0.25 * k);
                break;
            }
            case 'chosen':
                v.kick.triggerAttackRelease('C1', 0.3, t, 0.55);
                sweep(v, t, ['C5', 'E5', 'G5', 'C6'], 0.05, 0.5);
                ['E6', 'G6', 'C7'].forEach((n, i) => v.bell.triggerAttackRelease(n, 0.7, t + 0.16 + i * 0.07, 0.4));
                break;
            case 'clash': {
                duck(2.2);
                wind(v, t, 300, 2600, 0.44, 1);
                sweep(v, t, ['D4', 'F#4', 'A4', 'D5', 'F#5', 'A5'], 0.065, 0.4);
                const hit = t + 0.45;
                v.clang.triggerAttackRelease('C4', 0.5, hit, 0.75);
                v.clang.triggerAttackRelease('G4', 0.35, hit + 0.05, 0.4);
                v.kick.triggerAttackRelease('A0', 0.6, hit, 0.95);
                v.cymbal.triggerAttackRelease(1.2, hit, 0.7);
                ['D7', 'A6', 'F#7', 'D7'].forEach((n, i) => v.bell.triggerAttackRelease(n, 0.4, hit + 0.06 + i * 0.05, 0.26));
                v.brass.triggerAttackRelease(['A3', 'D4'], 0.34, hit + 0.38, 0.5);
                const go = t + 1.25;
                v.brass.triggerAttackRelease(['D4', 'F#4', 'A4', 'D5'], 0.55, go, 1);
                v.kick.triggerAttackRelease('D1', 0.3, go, 0.9);
                v.tom.triggerAttackRelease('D3', 0.2, go, 0.7);
                v.bell.triggerAttackRelease(['D6', 'A6'], 0.8, go, 0.35);
                roar(v, go + 0.03, { level: 0.6, length: 1.1 });
                break;
            }
            case 'point': {
                // The isle climbs: wind underneath, a harp up its own scale, a bell where it stops.
                const delta = Math.max(1, Math.min(3, Number(opts.delta) || 1));
                const steps = 2 + delta;
                wind(v, t, 420, 1100 + delta * 350, 0.3 + delta * 0.1, 0.4 + delta * 0.1);
                for (let i = 0; i < steps; i++) v.harp.triggerAttackRelease(note(key, i + 1, 4), 0.35, t + i * 0.065, 0.45 + i * 0.06);
                const land = t + steps * 0.065;
                v.bell.triggerAttackRelease([note(key, 5, 5), note(key, 7, 5)], 0.7, land, 0.42);
                v.tom.triggerAttackRelease(delta > 1 ? 'C3' : 'G3', 0.2, land, 0.45);
                if (delta > 2) v.kick.triggerAttackRelease('C1', 0.3, land, 0.7);
                roar(v, land, { level: 0.2 + delta * 0.13, length: 0.6 + delta * 0.25 });
                break;
            }
            case 'minus':
                wind(v, t, 1100, 330, 0.4, 0.45);
                v.harp.triggerAttackRelease('G4', 0.2, t, 0.4);
                v.harp.triggerAttackRelease('E4', 0.2, t + 0.12, 0.38);
                v.harp.triggerAttackRelease('C4', 0.4, t + 0.24, 0.36);
                break;
            case 'near':
                // Two quick heartbeats and a held breath.
                [0, 0.16, 0.62, 0.78].forEach((dt, i) => v.kick.triggerAttackRelease('A0', 0.18, t + dt, i % 2 ? 0.4 : 0.62));
                v.air.triggerAttackRelease(['G4', 'C5', 'D5'], 0.8, t, 0.55);
                v.bell.triggerAttackRelease(['G6', 'D7'], 0.8, t + 0.1, 0.26);
                break;
            case 'lead':
                v.brass.triggerAttackRelease(['G3', 'D4'], 0.16, t, 0.6);
                v.brass.triggerAttackRelease(['C4', 'E4', 'G4'], 0.5, t + 0.18, 0.7);
                sweep(v, t + 0.18, ['C5', 'E5', 'G5', 'C6'], 0.05, 0.35);
                break;
            case 'tie':
                ['E6', 'C6', 'E6', 'C6'].forEach((n, i) => v.bell.triggerAttackRelease(n, 0.25, t + i * 0.13, 0.32));
                break;
            case 'crown': {
                duck(3.6);
                wind(v, t, 300, 2400, 0.45, 0.9);
                sweep(v, t, ['C4', 'E4', 'G4', 'C5', 'E5', 'G5', 'C6', 'E6'], 0.05, 0.45);
                const at = t + 0.42; // the crown lands
                v.kick.triggerAttackRelease('C1', 0.6, at, 1);
                v.cymbal.triggerAttackRelease(1.8, at, 0.8);
                v.air.triggerAttackRelease(['C4', 'G4', 'E5'], 1.9, at, 0.8);
                [[0, 'G4', 0.2], [0.24, 'C5', 0.2], [0.48, 'E5', 0.2], [0.72, 'G5', 0.42], [1.2, 'F5', 0.2], [1.44, 'G5', 1.1]]
                    .forEach(([dt, n, len]) => v.brass.triggerAttackRelease(n, len, at + dt, 0.95));
                v.brass.triggerAttackRelease(['C4', 'E4'], 0.44, at + 0.72, 0.65);
                v.brass.triggerAttackRelease(['C4', 'F4', 'A4'], 0.2, at + 1.2, 0.65);
                v.brass.triggerAttackRelease(['C4', 'E4', 'C5'], 1.1, at + 1.44, 0.75);
                [0.72, 1.44].forEach((dt) => v.kick.triggerAttackRelease('C1', 0.4, at + dt, 0.8));
                roar(v, at + 0.1, { level: 0.9, length: 2.4 });
                ['C7', 'G6', 'E7', 'C7', 'G7', 'E7', 'C8'].forEach((n, i) => v.bell.triggerAttackRelease(n, 0.5, at + 1.5 + i * 0.07, 0.3));
                break;
            }
            case 'spark': {
                // A far firework: a soft thump and glitter falling.
                const k = Math.abs(Number(opts.k) || 0);
                v.tom.triggerAttackRelease('C2', 0.2, t, 0.35);
                [9, 7, 8, 5, 6].forEach((s, i) => v.bell.triggerAttackRelease(note('C', s + (k % 3), 5), 0.3, t + 0.05 + i * 0.055, 0.16));
                break;
            }
            case 'bank':
                for (let i = 0; i < 8; i++) v.bell.triggerAttackRelease(['C7', 'G7', 'E7', 'C8', 'A7', 'D8', 'G7', 'E8'][i], 0.18, t + i * 0.045, 0.24);
                v.harp.triggerAttackRelease(['C5', 'E5', 'G5'], 0.5, t + 0.36, 0.5);
                break;
            case 'cancel':
                wind(v, t, 1700, 300, 0.6, 0.6);
                ['A4', 'F4', 'D4'].forEach((n, i) => v.harp.triggerAttackRelease(n, 0.3, t + 0.05 + i * 0.13, 0.4));
                break;
            case 'undo':
                wind(v, t, 2200, 700, 0.24, 0.4);
                v.harp.triggerAttackRelease('G5', 0.12, t + 0.08, 0.35);
                v.harp.triggerAttackRelease('C5', 0.25, t + 0.17, 0.35);
                break;
            case 'finale': {
                duck(6.4);
                wind(v, t, 240, 2600, 1.25, 1);
                sweep(v, t + 0.1, ['C3', 'G3', 'C4', 'D4', 'E4', 'G4', 'A4', 'C5', 'D5', 'E5', 'G5', 'A5', 'C6', 'E6', 'G6'], 0.078, 0.45);
                const at = t + 1.35;
                const beat = 0.34;
                v.kick.triggerAttackRelease('C1', 0.7, at, 1);
                v.cymbal.triggerAttackRelease(2.2, at, 0.9);
                // The champions' song: horns over a flying harp (C, F, G, C).
                [['G4', 0, 1], ['C5', 1, 1], ['E5', 2, 1.5], ['D5', 3.5, 0.5], ['C5', 4, 1], ['F5', 5, 1.5], ['E5', 6.5, 0.5], ['D5', 7, 1],
                    ['G5', 8, 1.5], ['F5', 9.5, 0.5], ['E5', 10, 0.75], ['D5', 10.75, 0.25], ['C5', 11, 1], ['G5', 12, 2.8]]
                    .forEach(([n, b, len]) => v.brass.triggerAttackRelease(n, len * beat * 0.94, at + b * beat, 0.95));
                [[['C3', 'G3', 'E4'], 0], [['F3', 'C4', 'A4'], 4], [['G3', 'D4', 'B4'], 7], [['A3', 'E4', 'C5'], 10], [['C3', 'G3', 'E4'], 12]].forEach(([chord, b], i, all) => {
                    const len = ((all[i + 1]?.[1] ?? 15) - b) * beat;
                    v.air.triggerAttackRelease(chord, len * 0.9, at + b * beat, 0.8);
                    v.kick.triggerAttackRelease('C1', 0.35, at + b * beat, 0.8);
                    if (!LIGHT) for (let k = 0; k * beat < len - 0.05; k += 1) v.harp.triggerAttackRelease(chord[k % 3].replace('4', '5').replace('3', '4'), 0.3, at + (b + k + 0.5) * beat, 0.26);
                });
                for (let b = 0; b < 12; b += 1) v.tom.triggerAttackRelease(b % 2 ? 'G3' : 'C3', 0.1, at + b * beat, b % 2 ? 0.25 : 0.4);
                v.cymbal.triggerAttackRelease(2.4, at + 12 * beat, 0.9);
                roar(v, at + 0.2, { level: 0.8, length: 2.2 });
                roar(v, at + 12 * beat, { level: 0.95, length: 2.6 });
                ['C7', 'E7', 'G7', 'C8', 'G7', 'E7', 'C8'].forEach((n, i) => v.bell.triggerAttackRelease(n, 0.5, at + 12 * beat + 0.1 + i * 0.07, 0.32));
                break;
            }
            case 'stars':
                sweep(v, t, ['C5', 'E5', 'G5', 'C6'], 0.06, 0.4);
                ['C6', 'E6', 'G6', 'C7', 'E7'].forEach((n, i) => v.bell.triggerAttackRelease(n, 0.6, t + 0.1 + i * 0.08, 0.42));
                break;
            case 'close':
                stopDuelMusic();
                wind(v, t, 1600, 260, 0.8, 0.7);
                sweep(v, t, ['G5', 'E5', 'C5', 'G4', 'E4', 'C4'], 0.075, 0.36);
                break;
            default:
        }
    } catch (_) { /* overlapping triggers are harmless */ }
}

// ─── The tune ───────────────────────────────────────────────────────────────

const MOODS = {
    // A floating waltz on the harp while the class picks the next duellists (Cmaj7, Em7, Fmaj7, G6).
    calm: {
        bpm: 104,
        beats: 3,
        bars: [
            { bass: 'C2', tones: ['C4', 'E4', 'G4', 'B4', 'E5'] },
            { bass: 'E2', tones: ['B3', 'E4', 'G4', 'B4', 'D5'] },
            { bass: 'F2', tones: ['A3', 'C4', 'E4', 'A4', 'C5'] },
            { bass: 'G2', tones: ['B3', 'D4', 'G4', 'A4', 'D5'] },
            { bass: 'A1', tones: ['A3', 'C4', 'E4', 'G4', 'C5'] },
            { bass: 'E2', tones: ['B3', 'D4', 'E4', 'G4', 'B4'] },
            { bass: 'F2', tones: ['A3', 'C4', 'F4', 'A4', 'C5'] },
            { bass: 'G2', tones: ['B3', 'D4', 'F4', 'G4', 'B4'] }
        ],
        // a bell tune over the 8 bars: [note, bar, beat]
        tune: [['G5', 0, 0], ['E6', 0, 2], ['D6', 1, 0], ['B5', 1, 2], ['C6', 2, 0], ['A5', 2, 1], ['E5', 2, 2], ['G5', 3, 0],
            ['A5', 4, 0], ['C6', 4, 1], ['E6', 4, 2], ['G6', 5, 0], ['E6', 5, 2], ['F6', 6, 0], ['C6', 6, 1.5], ['D6', 7, 0]]
    },
    // The duel: a soaring gallop (D, C, G, A) with round drums and a horn-like bell call.
    duel: {
        bpm: 126,
        beats: 4,
        bars: [
            { bass: 'D2', tones: ['D4', 'F#4', 'A4', 'D5'] },
            { bass: 'C2', tones: ['C4', 'E4', 'G4', 'C5'] },
            { bass: 'G1', tones: ['B3', 'D4', 'G4', 'B4'] },
            { bass: 'A1', tones: ['A3', 'C#4', 'E4', 'A4'] },
            { bass: 'B1', tones: ['B3', 'D4', 'F#4', 'B4'] },
            { bass: 'G1', tones: ['B3', 'D4', 'G4', 'D5'] },
            { bass: 'C2', tones: ['C4', 'E4', 'G4', 'E5'] },
            { bass: 'A1', tones: ['A3', 'C#4', 'E4', 'C#5'] }
        ],
        tune: [['D5', 0, 0], ['A5', 0, 1.5], ['G5', 1, 0], ['E5', 1, 1.5], ['D5', 2, 0], ['G5', 2, 1.5], ['B5', 2, 3], ['A5', 3, 0],
            ['F#5', 4, 0], ['B5', 4, 1.5], ['A5', 5, 0], ['G5', 5, 1.5], ['E5', 6, 0], ['G5', 6, 1.5], ['C6', 6, 3], ['C#6', 7, 0]]
    }
};

// How far ahead the tune is planned. A weak laptop can freeze for a second while the sky draws;
// with two bars already on the audio clock the tune plays straight through it.
const AHEAD = LIGHT ? 2.6 : 2;
const music = { mood: 'off', timer: 0, nextBar: 0, plannedUntil: 0, bar: 0, level: MUSIC_LEVEL, duckUntil: 0 };

/** Plays one bar of the tune at audio time `t`. */
function scheduleBar(v, mood, index, t) {
    const m = MOODS[mood];
    const beat = 60 / m.bpm;
    const bar = m.bars[index % m.bars.length];
    const phrase = index % m.bars.length;
    if (mood === 'calm') {
        v.mBass.triggerAttackRelease(bar.bass, beat * 1.6, t, 0.55);
        [0, 2, 3, 4, 3, 2].forEach((k, i) => { if (!LIGHT || i % 2 === 0) v.mHarp.triggerAttackRelease(bar.tones[k], beat * 0.8, t + i * beat / 2, i ? 0.3 : 0.46); });
        v.mAir.triggerAttackRelease(LIGHT ? bar.tones[1] : [bar.tones[1], bar.tones[2], bar.tones[3]], beat * 2.6, t, 0.5);
        for (let i = 1; i < 3; i += 1) v.mHat.triggerAttackRelease(0.02, t + i * beat, 0.24);
    } else {
        // the gallop: long, short-short
        for (let b = 0; b < 4; b += 1) {
            v.mBass.triggerAttackRelease(bar.bass, beat * 0.42, t + b * beat, b % 2 ? 0.55 : 0.75);
            v.mBass.triggerAttackRelease(bar.bass, beat * 0.2, t + (b + 0.5) * beat, 0.4);
            if (!LIGHT) v.mBass.triggerAttackRelease(bar.bass, beat * 0.2, t + (b + 0.75) * beat, 0.42);
        }
        [0, 2].forEach((b) => v.mKick.triggerAttackRelease('C2', 0.22, t + b * beat, b ? 0.55 : 0.8));
        [[1, 'E3'], [2.75, 'C3'], [3, 'E3'], [3.5, 'G3']].forEach(([b, n]) => v.mTom.triggerAttackRelease(n, 0.12, t + b * beat, 0.45));
        for (let i = 0; i < 8; i += LIGHT ? 2 : 1) v.mHat.triggerAttackRelease(0.022, t + i * beat / 2, i % 2 ? 0.3 : 0.5);
        [0, 1, 2, 3, 2, 1, 2, 3].forEach((k, i) => { if (!LIGHT || i % 2 === 0) v.mHarp.triggerAttackRelease(bar.tones[k], beat * 0.4, t + i * beat / 2, i % 2 ? 0.26 : 0.38); });
        if (!LIGHT) v.mAir.triggerAttackRelease([bar.tones[0], bar.tones[2]], beat * 3.4, t, 0.5);
    }
    m.tune.filter(([, b]) => b === phrase).forEach(([n, , at]) => v.mBell.triggerAttackRelease(n, beat * 1.2, t + at * beat, mood === 'calm' ? 0.4 : 0.46));
    return beat * m.beats;
}

function tick() {
    if (music.mood === 'off') return;
    const v = voices(3);
    if (!v) return; // the sound is still locked (no click yet): try again on the next tick
    const ctxNow = Tone.now();
    if (!music.nextBar || music.nextBar < ctxNow) {
        // Bars planned before a stop are still on the clock: carry on after them, never on top of them.
        music.nextBar = Math.max(ctxNow + 0.12, music.plannedUntil);
        fadeMusicTo(music.level, 0.6);
    }
    while (music.nextBar < ctxNow + AHEAD) {
        music.nextBar += scheduleBar(v, music.mood, music.bar, music.nextBar);
        music.bar += 1;
    }
}

function fadeMusicTo(level, seconds) {
    if (!chassis || !Tone) return;
    const g = chassis.musicBus.gain;
    const now = Tone.now();
    try {
        g.cancelScheduledValues(now);
        g.setValueAtTime(g.value, now);
        g.linearRampToValueAtTime(level, now + seconds);
    } catch (_) { /* fine */ }
}

/** Dips the tune under a fanfare for `seconds`, then brings it back. */
function duck(seconds) {
    if (music.mood === 'off' || !chassis || !Tone) return;
    const g = chassis.musicBus.gain;
    const now = Tone.now();
    try {
        g.cancelScheduledValues(now);
        g.setValueAtTime(g.value, now);
        g.linearRampToValueAtTime(music.level * 0.18, now + 0.12);
        g.setValueAtTime(music.level * 0.18, now + seconds);
        g.linearRampToValueAtTime(music.level, now + seconds + 1.2);
    } catch (_) { /* fine */ }
}

/** The tune: 'calm' (picking), 'duel' (a duel runs) or 'off'. A change lands on the next bar. */
export function setDuelMusic(mood) {
    const next = MOODS[mood] ? mood : 'off';
    if (next === 'off') { stopDuelMusic(); return; }
    if (music.mood === next) return;
    const was = music.mood;
    music.mood = next;
    music.bar = 0;
    if (was === 'off') {
        warmDuelAudio().then(() => {
            if (music.mood === 'off') return;
            bank.hold();
            if (!music.timer) music.timer = setInterval(tick, 250);
            tick();
        });
    }
}

export function stopDuelMusic() {
    if (music.mood === 'off' && !music.timer) return;
    music.mood = 'off';
    music.plannedUntil = music.nextBar;
    music.nextBar = 0;
    if (music.timer) { clearInterval(music.timer); music.timer = 0; }
    fadeMusicTo(0, 0.4);
    bank.release(2);
}
