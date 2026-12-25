// What the Quest cursor is, which form to show, and how one form becomes another. Pure: shared by
// the controller (questCursor.js), the studio that paints the pictures (tools/cursor-art) and tests.
//
// It is one object: a shard of evening-sky glass in a thin gold edge, carrying one small gold star.
// The glass changes form, the star always travels along. Every picture is a real system cursor
// (never an element chasing the mouse) and movement is a swap between ready pictures, each with its
// own aiming point, so the exact spot you aim with never moves.

/** Every form: [aiming point x, y on a 32 x 32 board, CSS keyword it stands for]. */
export const FORMS = {
    default: [4, 3, 'default'],
    pointer: [12, 3, 'pointer'],
    star: [12, 3, 'pointer'], // the hand offers its star: the star buttons of Award Stars
    coin: [12, 3, 'pointer'], // ... or a coin: a price in the Mystic Market
    text: [16, 16, 'text'],
    quill: [4, 28, 'text'], // a field you can write in
    wait: [16, 16, 'wait'],
    progress: [4, 3, 'progress'],
    grab: [16, 16, 'grab'],
    grabbing: [16, 16, 'grabbing'],
    blocked: [16, 16, 'not-allowed'],
    help: [4, 3, 'help'],
    crosshair: [16, 16, 'crosshair'],
    move: [16, 16, 'move'],
    'zoom-in': [13, 13, 'zoom-in'],
    'zoom-out': [13, 13, 'zoom-out'],
};
const KEYWORDS = Object.fromEntries(Object.entries(FORMS).filter(([name]) => !['star', 'coin', 'quill'].includes(name))
    .map(([name, [, , keyword]]) => [keyword, name]));

// ---------------------------------------------------------------- the busy forms
// Sand runs down calmly, then the glass turns over: durations in ms.
const hourglass = (drain, turns, slow, quick) => [
    ...Array.from({ length: drain }, (_, i) => ({ sand: i / (drain - 1), angle: 0, tick: i, duration: i === 0 ? 220 : i === drain - 1 ? 260 : slow })),
    ...turns.map(angle => ({ sand: 1, angle, tick: 0, duration: quick })),
];
export const LOOPS = {
    wait: hourglass(14, [16, 58, 118, 162], 115, 50),
    progress: hourglass(9, [30, 90, 148], 200, 65),
};
export const ANIMATED_STATES = new Set(Object.keys(LOOPS));
const loopLength = Object.fromEntries(Object.entries(LOOPS).map(([name, steps]) => [name, steps.reduce((sum, step) => sum + step.duration, 0)]));

/** Which picture of a busy form shows `elapsed` ms after it began, and for how much longer. */
export function loopFrameAt(state, elapsed) {
    const steps = LOOPS[state], length = loopLength[state];
    let t = ((elapsed % length) + length) % length;
    for (let i = 0; i < steps.length; i++) {
        if (t < steps[i].duration) return { frame: `${state}.${i}`, remaining: steps[i].duration - t, turning: steps[i].angle > 0 };
        t -= steps[i].duration;
    }
    return { frame: `${state}.0`, remaining: steps[0].duration, turning: false };
}

// ---------------------------------------------------------------- one form becoming another
/** Forms with their own full road between them; walked backwards for the way home. */
export const ROADS = ['default>pointer', 'default>text', 'default>quill', 'default>wait', 'pointer>grab', 'grab>grabbing', 'pointer>blocked'];
export const ROAD_STEPS = [.3, .55, .8];
/** Rarer forms open from a small star of light at the aiming point. */
export const SEEDED = ['crosshair', 'move', 'zoom-in', 'zoom-out'];
export const SEED_STEPS = [.45, .8];
/** The arrow or the hand with something extra, which grows out of the form named here. */
export const CARRIED = { star: 'pointer', coin: 'pointer', help: 'default', progress: 'default' };
export const CARRY_SIZES = [.5, 1.14];
/** Forms that answer a press, by giving way and springing back. */
export const PRESSED = ['default', 'pointer', 'star', 'coin', 'grab', 'help', 'zoom-in', 'zoom-out'];
export const PRESS = { press: { size: .87, glow: 1.9 }, spring: { size: 1.045, glow: 1.3 } };
/** "Not now" does not scold: pressed, it only shakes its head a little. */
export const NUDGES = { nudge1: { tilt: -13 }, nudge2: { tilt: 10 } };
/** A gleam that crosses the glass now and then while the mouse rests. */
export const GLINTS = { default: [4, 9, 14, 20], pointer: [4, 10, 16, 22] };

const STEP_MS = 36;
const roadFrames = road => ROAD_STEPS.map((_, i) => `${road}.${i}`);
const arrive = state => {
    if (SEEDED.includes(state)) return SEED_STEPS.map((_, i) => `seed>${state}.${i}`);
    const road = ROADS.find(name => name.endsWith(`>${state}`));
    return road ? roadFrames(road).slice(1) : roadFrames('default>pointer').slice(0, 2).reverse();
};

/** The pictures between two forms, in order; `brief` keeps only the last one. */
export function cursorPath(from, to, brief = false) {
    if (from === to || from === 'native' || !Object.hasOwn(FORMS, from) || !Object.hasOwn(FORMS, to)) return [];
    const start = CARRIED[from] || from, end = CARRIED[to] || to;
    let frames = [];
    if (start !== end) {
        if (ROADS.includes(`${start}>${end}`)) frames = roadFrames(`${start}>${end}`);
        else if (ROADS.includes(`${end}>${start}`)) frames = roadFrames(`${end}>${start}`).reverse();
        else frames = arrive(end);
    }
    if (to !== end) frames = [...frames.slice(-2), ...CARRY_SIZES.map((_, i) => `${to}+${i}`)];
    return brief ? frames.slice(-1) : frames;
}
export const pathLength = frames => frames.length * STEP_MS;
export { STEP_MS };

// ---------------------------------------------------------------- the pictures
/** Needed at once: the everyday forms and the loading screen's hourglass. */
export const FIRST_FRAMES = ['default', 'pointer', 'text', 'quill', 'blocked', ...LOOPS.wait.map((_, i) => `wait.${i}`)];
/** Every picture, by name. The studio paints exactly these; `more` arrives when the page is ready. */
export const ALL_FRAMES = [...new Set([
    ...FIRST_FRAMES,
    ...Object.keys(FORMS).filter(name => !ANIMATED_STATES.has(name)),
    ...LOOPS.progress.map((_, i) => `progress.${i}`),
    ...ROADS.flatMap(roadFrames),
    ...SEEDED.flatMap(arrive),
    ...Object.keys(CARRIED).flatMap(name => CARRY_SIZES.map((_, i) => `${name}+${i}`)),
    ...PRESSED.flatMap(name => Object.keys(PRESS).map(kind => `${name}!${kind}`)),
    ...Object.keys(NUDGES).map(kind => `blocked!${kind}`),
    ...Object.entries(GLINTS).flatMap(([name, steps]) => steps.map((_, i) => `${name}*${i}`)),
])];
/** The resting picture of a form. */
export const restFrame = state => ANIMATED_STATES.has(state) ? `${state}.0` : state;

/** Picture sizes on file. A screen takes the first that is sharp enough for it. */
export const SIZES = [32, 40, 48, 64];
export const sizeFor = pixelRatio => SIZES.find(size => size >= 32 * (Number(pixelRatio) || 1) - .5) || SIZES.at(-1);

/** One cursor value: [hotspot x, y, base64 WebP] becomes CSS. */
export function cursorCss([x, y, data], size, keyword, imageSet = true) {
    const url = `url("data:image/webp;base64,${data}#gcq-quest-cursor")`;
    return `${size === 32 || !imageSet ? url : `image-set(${url} ${size / 32}x)`} ${x} ${y}, ${keyword}`;
}

// ---------------------------------------------------------------- which form belongs here
export function resolveQuestCursor({ cursor = 'auto', busy = false, disabled = false,
    interactive = false, text = false, field = false, native = false, gift = '' } = {}) {
    // Keep application-supplied images, invisible cursors and OS resize/precision tools.
    if (native || (cursor.includes('url(') && !cursor.includes('gcq-quest-cursor'))) return 'native';
    const keyword = cursor.split(',').at(-1).trim();
    if (keyword === 'none') return 'native';
    if (!['auto', 'default', 'not-allowed', 'no-drop'].includes(keyword) && !Object.hasOwn(KEYWORDS, keyword)) return 'native';
    if (busy === 'wait' || keyword === 'wait') return 'wait';
    if (busy || keyword === 'progress') return 'progress';
    if (disabled || keyword === 'not-allowed' || keyword === 'no-drop') return 'blocked';
    const state = keyword !== 'auto' && keyword !== 'default' ? KEYWORDS[keyword] : interactive ? 'pointer' : text || field ? 'text' : 'default';
    if (state === 'text' && field) return 'quill';
    if (state === 'pointer' && ['star', 'coin'].includes(gift)) return gift;
    return state;
}
