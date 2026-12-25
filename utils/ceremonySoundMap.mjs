// utils/ceremonySoundMap.mjs — which recordings each ceremony plays, how loud, and the little
// musical rules behind them. Pure (no audio, no DOM). Everything is written round D
// (tools/ceremony-music/scores.py), so any effect sits in tune over any of the music.

/** The files start and end with this many seconds of overlap, so a loop never clicks. */
export const LOOP_PAD = 0.5;

/** Seconds of one full turn of a loop. */
export const loopSeconds = (bars, bpm) => (bars * 4 * 60) / bpm;

// Volume of each effect in dB against the music (the files share one loudness per kind).
export const SFX_LEVELS = Object.freeze({
    boom: -7, drum_crash: -5, drop: -9, whoosh: -9, crack: -7, reveal: -9, gold: -6, chime: -9,
    medal_bronze: -10, medal_silver: -9, medal_gold: -9, podium_rise: -7, podium_fanfare: -4,
    tick: -10, count: -8, heartbeat: -5, fanfare: -7, seed: -8, sprout: -8, pop: -7, gong: -8,
    portal_open: -7, charge: -7, rankup: -5, stamp: -8, quest_horn: -7, road: -9, scroll: -9,
    grand_chapter: -7, grand_medal: -11, grand_unfurl: -8, grand_crown: -5, spotlight: -9, cheer: -11,
    tally: -12, drumroll: -6,
    'pling-0': -11, 'pling-1': -11, 'pling-2': -11, 'pling-3': -11, 'pling-4': -11, 'pling-5': -11
});

// Names the scenes use that share another recording.
const SFX_ALIAS = Object.freeze({ count: 'heartbeat' });
export const PLING_STEPS = 6;

/** The recording behind an effect name, or null for a name nobody recorded. */
export function sfxFile(name) {
    const file = SFX_ALIAS[name] || name;
    return Object.hasOwn(SFX_LEVELS, name) ? file : null;
}

// Moments big enough that the music bows for a breath: [dB down, seconds held].
export const MUSIC_BOWS = Object.freeze({
    gold: [5, 0.9], podium_fanfare: [9, 2.6], rankup: [8, 2.2], grand_crown: [6, 1.2],
    fanfare: [5, 1.2], quest_horn: [5, 1.1], gong: [4, 1.2], drum_crash: [4, 0.6]
});

const GUILD_SFX = ['stamp', 'drop', 'medal_bronze', 'medal_silver', 'grand_unfurl', 'heartbeat', 'drum_crash', 'grand_crown', 'fanfare', 'drumroll'];
const PLINGS = Array.from({ length: PLING_STEPS }, (_, i) => `pling-${i}`);

// Each ceremony's effects, in about the order they are first heard.
export const BANK_SFX = Object.freeze({
    arena: ['boom', 'whoosh', 'drop', 'crack', 'chime', 'reveal', 'tally', 'medal_bronze', 'medal_silver', 'medal_gold', 'stamp',
        'tick', 'drumroll', 'heartbeat', 'drum_crash', 'gold', 'cheer', 'spotlight', 'podium_rise', 'podium_fanfare',
        'quest_horn', 'portal_open', 'charge', 'rankup', 'road', 'scroll', ...PLINGS, 'fanfare', ...GUILD_SFX],
    garden: ['chime', 'whoosh', 'seed', 'sprout', 'pop', 'drop', 'stamp', 'gold', 'tally',
        'quest_horn', 'portal_open', 'charge', 'rankup', 'road', 'scroll', ...PLINGS, 'fanfare', ...GUILD_SFX, 'tick', 'cheer'],
    grand: ['grand_chapter', 'whoosh', 'chime', 'boom', 'grand_medal', 'reveal', 'grand_unfurl', 'drumroll', 'heartbeat', 'drum_crash',
        'gold', 'gong', 'pop', 'grand_crown', 'fanfare', 'tick', 'cheer', 'spotlight', 'tally'],
    guild: ['whoosh', 'boom', ...GUILD_SFX, 'tick', 'cheer']
});

// A count climbs D major's five friendly notes (semitones above the recorded D).
const TALLY_LADDER = [0, 2, 4, 7, 9, 12, 14, 16, 19, 21, 24, 26, 28, 31, 33, 36];

/** When each tick of a count falls and how fast its recording plays (eased like the number). */
export function tallyTicks(seconds = 0.9, steps = 10) {
    const n = Math.max(3, Math.min(16, Math.round(Number(steps) || 0)));
    return Array.from({ length: n }, (_, k) => {
        const i = k + 1;
        return {
            at: seconds * (1 - Math.cbrt(1 - i / n)),
            rate: 2 ** (TALLY_LADDER[Math.min(TALLY_LADDER.length - 1, k)] / 12),
            level: 0.5 + (i / n) * 0.5
        };
    });
}
