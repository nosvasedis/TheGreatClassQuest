// Award Stars: the wave a three-star award sends across the whole tab.
// Pure (no DOM), tested in tests/award-wave.test.mjs; drawn by ui/awardWave.js.
//
// The wave leaves the hero's stars with the great chord of the sound and travels at one even speed. Every
// other cloud is nudged when the wave really reaches it, so near ones move first and far ones move less,
// then falls straight back into place. How it is nudged belongs to the virtue.

/** The chord of three stars, in ms after the tap (utils/awardSound/scores.mjs, supernova `land`). */
export const WAVE_START_MS = 640;
/** Never more clouds than this, nearest first. */
export const WAVE_MAX_CLOUDS = 12;

const t = (x, y, turn = 0, scale = 1) => `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px) rotate(${turn.toFixed(2)}deg) scale(${scale.toFixed(3)})`;
const REST = 'translate(0px, 0px) rotate(0deg) scale(1)';

/** travel: how long the wave needs to the far corner. push: x, y point away from the hero, k is the strength (0..1). */
const WAVES = {
    // A crowd wave: up and over, then a sway back, like friends with linked arms.
    teamwork: {
        travel: 820, lasts: 820,
        push: ({ x, y, k, side }) => [
            { transform: REST },
            { transform: t(x * 15 * k, y * 11 * k - 9 * k, 2.2 * side * k), offset: 0.28 },
            { transform: t(-x * 6 * k, -y * 4 * k + 2 * k, -1.5 * side * k), offset: 0.6 },
            { transform: REST }
        ]
    },
    // A playful bounce: neighbours tilt opposite ways.
    creativity: {
        travel: 700, lasts: 760,
        push: ({ x, y, k, flip }) => [
            { transform: REST },
            { transform: t(x * 17 * k, y * 15 * k, 3 * flip * k, 1 + 0.035 * k), offset: 0.2 },
            { transform: t(-x * 8 * k, -y * 6 * k, -2.3 * flip * k, 1 - 0.018 * k), offset: 0.44 },
            { transform: t(x * 4 * k, y * 3 * k, 1.1 * flip * k, 1 + 0.008 * k), offset: 0.68 },
            { transform: REST }
        ]
    },
    // A slow bow, away and down, and up again. Nothing springs.
    respect: {
        travel: 1000, lasts: 1000,
        push: ({ x, y, k, side }) => [
            { transform: REST },
            { transform: t(x * 12 * k, y * 7 * k + 7 * k, 1.7 * side * k, 1 - 0.018 * k), offset: 0.42 },
            { transform: REST }
        ]
    },
    // Drawn in towards the hero for a blink, then one clean push outward.
    focus: {
        travel: 560, lasts: 620,
        push: ({ x, y, k }) => [
            { transform: REST },
            { transform: t(-x * 9 * k, -y * 8 * k, 0, 1 - 0.018 * k), offset: 0.26 },
            { transform: t(x * 18 * k, y * 15 * k, 0, 1 + 0.014 * k), offset: 0.5 },
            { transform: REST }
        ]
    }
};

export const hasWave = (virtue) => Object.hasOwn(WAVES, virtue || '');

/**
 * @param {{ virtue: string, origin: {x: number, y: number}, view: {width: number, height: number},
 *   clouds: {x: number, y: number}[] }} input clouds: the middles of the other clouds in view
 * @returns {{ radius: number, travel: number, pushes: { index: number, delay: number, duration: number,
 *   strength: number, frames: object[] }[] } | null} delays count from the start of the wave
 */
export function planWave({ virtue, origin, view, clouds = [] }) {
    if (!hasWave(virtue)) return null;
    const { travel, lasts, push } = WAVES[virtue];
    const radius = Math.hypot(Math.max(origin.x, view.width - origin.x), Math.max(origin.y, view.height - origin.y));
    const pushes = clouds
        .map((c, index) => ({ index, dx: c.x - origin.x, dy: c.y - origin.y, far: Math.hypot(c.x - origin.x, c.y - origin.y) }))
        .sort((a, b) => a.far - b.far)
        .slice(0, WAVE_MAX_CLOUDS)
        .map(({ index, dx, dy, far }) => {
            const strength = 1 - 0.5 * Math.min(1, far / radius);
            return {
                index, strength, duration: lasts, delay: Math.round(Math.min(1, far / radius) * travel),
                frames: push({ x: far ? dx / far : 0, y: far ? dy / far : 0, k: strength, side: dx < 0 ? -1 : 1, flip: index % 2 ? -1 : 1 })
                    .map((frame) => ({ ...frame, easing: 'ease-in-out' }))
            };
        });
    return { radius, travel, pushes };
}
