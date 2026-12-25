// The names of the Award Stars sounds and the beats their pictures share. Small on purpose: the page
// loads this, while the music (scores.mjs) and the orchestra (synth.mjs) stay in the worker.

/** When each picture of a moment happens, in seconds. The scenes read this too, so eye and ear agree. */
export const MOMENT_BEATS = {
    hero: { crown: 1.02, laurel: 1.12, gift: 2.1, fly: 3.4, home: 4.1, end: 5.3 },
    welcome: { part: 0.9, sun: 1.05, rainbow: 1.6, star: 2.15, starStep: 0.24 },
    teacher: { first: 0.5, second: 0.9 }
};

const VIRTUES = ['teamwork', 'creativity', 'respect', 'focus'];
const starSounds = (tier) => VIRTUES.map((v) => `award_${tier}_${v}`);

/** Everything a visit to Award Stars may need in the next moment, the most likely first. */
export const TAB_SOUNDS = [
    'award_tap', ...VIRTUES.map((v) => `virtue_${v}`), ...starSounds(1), ...starSounds(2), ...starSounds(3),
    'virtue_off', 'award_undo', 'award_away', 'award_here', 'award_whole', 'hero_crown'
];
export const BOON_SOUNDS = ['boon_launch', 'boon_fly', 'boon_land', 'boon_fizzle'];
export const WELCOME_SOUNDS = ['welcome_back_1', 'welcome_back_2', 'welcome_back_3'];
export const SOUND_NAMES = [...TAB_SOUNDS, ...BOON_SOUNDS, ...WELCOME_SOUNDS, 'award_1', 'award_2', 'award_3', 'teacher_boon'];

const KNOWN = new Set(SOUND_NAMES);
export const isAwardSound = (name) => KNOWN.has(name);

/** The sound of a star award: its size, in the colour of the virtue it was given for. */
export function starSound(stars, virtue) {
    const tier = Math.max(1, Math.min(3, Math.round(Number(stars) || 1)));
    return VIRTUES.includes(virtue) ? `award_${tier}_${virtue}` : `award_${tier}`;
}
