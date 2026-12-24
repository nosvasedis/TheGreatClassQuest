// features/skyTheater/catalog.js — who flies in the header sky, when, and how. Pure data.
// The pictures come from tools/sky-theater-art (one frame sheet per visitor by day, one by night).

/**
 * @typedef {object} SkyTheaterAct
 * @property {string} id      also the name of its picture sheet
 * @property {string} flight  how it flies (flights.js)
 * @property {string} trail   what it leaves behind: none | rainbow | stardust | contrail | smoke | …
 * @property {number} px      pixels per unit of the sculpture on the desktop header
 * @property {number} beat    seconds of one turn of its loop
 * @property {'roll' | 'hop'} trick what it does when somebody presses it
 * @property {boolean} [upright] drawn nose up, not facing right
 * @property {number[]} [days]   home weekdays, 0 = Sunday
 * @property {number[]} [months] seasonal guests, 0 = January
 * @property {boolean} [delicate] stays home when it rains, snows or blows hard
 * @property {boolean} [anyDay]  may drop in on any day of the year
 * @property {boolean} [nightOnly]
 * @property {string[]} [brings]  weather that calls it out (scene.precip)
 */

/** @type {SkyTheaterAct[]} */
export const ACTS = [
    { id: 'whale', flight: 'breach', trail: 'none', px: 46, beat: 2.6, trick: 'hop', days: [0] },
    { id: 'dove', flight: 'glide', trail: 'feather', px: 38, beat: 0.78, trick: 'roll', days: [0], delicate: true },
    { id: 'rocket', flight: 'launch', trail: 'smoke', px: 40, beat: 0.4, trick: 'roll', upright: true, days: [1] },
    { id: 'paperPlane', flight: 'loop', trail: 'contrail', px: 34, beat: 2.4, trick: 'roll', days: [1], delicate: true },
    { id: 'biplane', flight: 'tow', trail: 'none', px: 36, beat: 0.36, trick: 'roll', days: [2] },
    { id: 'balloon', flight: 'drift', trail: 'none', px: 43, beat: 3.2, trick: 'hop', days: [2], delicate: true },
    { id: 'owl', flight: 'swoop', trail: 'stardust', px: 42, beat: 0.8, trick: 'roll', days: [3] },
    { id: 'pegasus', flight: 'glide', trail: 'rainbow', px: 42, beat: 0.9, trick: 'hop', days: [3] },
    { id: 'kite', flight: 'kite', trail: 'none', px: 34, beat: 2.2, trick: 'roll', days: [4], delicate: true },
    { id: 'comet', flight: 'streak', trail: 'comet', px: 32, beat: 1.4, trick: 'roll', days: [4] },
    { id: 'parrot', flight: 'dart', trail: 'confetti', px: 38, beat: 0.62, trick: 'roll', days: [5] },
    { id: 'airship', flight: 'drift', trail: 'none', px: 47, beat: 1.3, trick: 'hop', days: [5], delicate: true },
    { id: 'ufo', flight: 'hover', trail: 'none', px: 44, beat: 1.6, trick: 'roll', days: [6] },
    { id: 'dragon', flight: 'weave', trail: 'ember', px: 45, beat: 0.95, trick: 'roll', days: [6] },
    // Guests
    { id: 'treasure', flight: 'parachute', trail: 'coin', px: 34, beat: 3, trick: 'hop', days: [], anyDay: true, delicate: true },
    { id: 'duck', flight: 'parachute', trail: 'none', px: 37, beat: 1.8, trick: 'hop', brings: ['rain', 'drizzle'] },
    { id: 'snowflake', flight: 'fall', trail: 'snow', px: 26, beat: 4.2, trick: 'roll', months: [11, 0, 1], brings: ['snow'] },
    { id: 'butterfly', flight: 'flutter', trail: 'none', px: 37, beat: 0.6, trick: 'roll', months: [2, 3, 4, 5], delicate: true },
    { id: 'bee', flight: 'flutter', trail: 'none', px: 28, beat: 0.42, trick: 'roll', months: [4, 5, 6, 7], delicate: true },
    { id: 'leaf', flight: 'fall', trail: 'none', px: 28, beat: 2.8, trick: 'roll', months: [8, 9, 10] },
    { id: 'bat', flight: 'dart', trail: 'none', px: 36, beat: 0.55, trick: 'roll', months: [9], nightOnly: true }
];

export const getAct = (id) => ACTS.find((a) => a.id === id) || null;

/** Would this visitor go out in this sky? */
export function braves(act, { scene = {}, night = false } = {}) {
    if (act.nightOnly && !night) return false;
    if (!act.delicate) return true;
    return !scene.precip && scene.wind?.level !== 'gale';
}
