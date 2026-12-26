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
/** Arrow and hands are close relatives: the glass itself flows from one to the other. */
export const ROADS = ['default>pointer', 'pointer>grab', 'grab>grabbing'];
export const ROAD_STEPS = [.08, .2, .35, .5, .65, .8, .92];
/** Every other change folds up into its little star, right at the aiming point, and opens again. */
export const FOLDS = Object.keys(FORMS).filter(name => !['star', 'coin', 'help', 'progress'].includes(name));
export const FOLD_SIZES = [.86, .66, .42];
export const SEED = 'seed';
/** The arrow or the hand with something extra, which grows out of the form named here. */
export const CARRIED = { star: 'pointer', coin: 'pointer', help: 'default', progress: 'default' };
export const CARRY_SIZES = [.35, .75, 1.1];
/** Forms that answer a press, by giving way and springing back. */
export const PRESSED = ['default', 'pointer', 'star', 'coin', 'grab', 'help', 'zoom-in', 'zoom-out'];
export const PRESS = { soft: { size: .935, glow: 1.4 }, press: { size: .87, glow: 1.9 }, spring: { size: 1.045, glow: 1.3 } };
/** "Not now" does not scold: pressed, it only shakes its head a little. */
export const NUDGES = { nudge1: { tilt: -13 }, nudge2: { tilt: 10 } };
/** A gleam that crosses the glass now and then while the mouse rests. */
export const GLINTS = { default: [4, 9, 14, 20], pointer: [4, 10, 16, 22] };

/** How long each in-between picture stays. */
export const STEP_MS = 32;
const roadFrames = road => ROAD_STEPS.map((_, i) => `${road}.${i}`);
const foldFrames = name => FOLD_SIZES.map((_, i) => `${name}~${i}`);
const carryFrames = name => CARRY_SIZES.map((_, i) => `${name}+${i}`);

// The map of all ways: which picture may follow which, both ways, and what the step costs.
const ways = new Map();
function lay(chain, cost = 1) {
    for (let i = 1; i < chain.length; i++) for (const [a, b] of [[chain[i - 1], chain[i]], [chain[i], chain[i - 1]]]) {
        if (!ways.has(a)) ways.set(a, []);
        ways.get(a).push([b, cost]);
    }
}
for (const road of ROADS) lay([road.split('>')[0], ...roadFrames(road), road.split('>')[1]]);
for (const name of FOLDS) lay([name, ...foldFrames(name), SEED], 1.1); // a road of its own always wins
for (const [name, base] of Object.entries(CARRIED)) lay([base, ...carryFrames(name), name]);

/** The place on the map of any picture: a press, a gleam or running sand is its form at rest. */
export const placeOf = picture => ways.has(picture) ? picture : picture.replace(/[.!*].*$/, '');
const known = new Map();
/** The pictures that lead from any picture to a form, without the two ends. So a change that is called
    off halfway turns round where it is, and never jumps. */
export function cursorPath(from, to, brief = false) {
    const start = placeOf(from), key = `${start} ${to}`;
    if (!ways.has(start) || !Object.hasOwn(FORMS, to)) return [];
    if (!known.has(key)) {
        const best = new Map([[start, 0]]), before = new Map(), open = new Set([start]);
        while (open.size) {
            const here = [...open].reduce((a, b) => best.get(b) < best.get(a) ? b : a);
            open.delete(here);
            if (here === to) break;
            for (const [next, cost] of ways.get(here)) {
                if (best.has(next) && best.get(next) <= best.get(here) + cost) continue;
                best.set(next, best.get(here) + cost);
                before.set(next, here);
                open.add(next);
            }
        }
        const path = [];
        for (let at = before.get(to); at && at !== start; at = before.get(at)) path.unshift(at);
        known.set(key, path);
    }
    const path = known.get(key);
    return brief ? path.filter((_, i) => i % 2) : [...path];
}
export const pathLength = frames => frames.length * STEP_MS;

/** How long the mouse must stay with something before the cursor starts to change for it. Crossing a
    row of buttons, the gaps between them or a line of text then changes nothing at all. */
export function patience(from, to) {
    if (from === 'native' || to === 'native' || ANIMATED_STATES.has(from)) return 0;
    if (to === 'text') return 120;
    return to === 'default' ? 90 : 55;
}

// ---------------------------------------------------------------- the pictures
/** Needed at once: the everyday forms and the loading screen's hourglass. */
export const FIRST_FRAMES = ['default', 'pointer', 'text', 'quill', 'blocked', ...LOOPS.wait.map((_, i) => `wait.${i}`)];
/** Every picture, by name. The studio paints exactly these; `more` arrives when the page is ready. */
export const ALL_FRAMES = [...new Set([
    ...FIRST_FRAMES,
    ...Object.keys(FORMS).filter(name => !ANIMATED_STATES.has(name)),
    ...LOOPS.progress.map((_, i) => `progress.${i}`),
    ...ROADS.flatMap(roadFrames),
    SEED,
    ...FOLDS.flatMap(foldFrames),
    ...Object.keys(CARRIED).flatMap(carryFrames),
    ...PRESSED.flatMap(name => Object.keys(PRESS).map(kind => `${name}!${kind}`)),
    ...Object.keys(NUDGES).map(kind => `blocked!${kind}`),
    ...Object.entries(GLINTS).flatMap(([name, steps]) => steps.map((_, i) => `${name}*${i}`)),
])];
/** The resting picture of a form. */
export const restFrame = state => ANIMATED_STATES.has(state) ? `${state}.0` : state;

/** Picture sizes on file. A screen takes the first that is sharp enough for it. */
export const SIZES = [32, 40, 48, 64];
export const sizeFor = pixelRatio => SIZES.find(size => size >= 32 * (Number(pixelRatio) || 1) - .5) || SIZES.at(-1);

const MARK = '#gcq-quest-cursor';
const pictureCss = (url, size, imageSet) => {
    const css = `url("${url}${MARK}")`;
    return size === 32 || !imageSet ? css : `image-set(${css} ${size / 32}x)`;
};
/** One cursor value: [hotspot x, y, base64 WebP] becomes CSS. */
export function cursorCss([x, y, data], size, keyword, imageSet = true) {
    return `${pictureCss(`data:image/webp;base64,${data}`, size, imageSet)} ${x} ${y}, ${keyword}`;
}

// ---------------------------------------------------------------- the edges of the window
// Chrome and Edge refuse a picture that would stick out of the page and show the system cursor
// instead. So near an edge the browser is offered the same picture with less and less of its far
// side, and takes the first that fits: the cursor slides behind the edge, its aiming point unmoved.
/** Near which edges is the mouse? Letters of l, r, t, b. Zoomed-out pages need the wider margin. */
export const EDGE = 64;
export const edgesAt = ({ x, y }, width, height) =>
    `${x < EDGE ? 'l' : width - x < EDGE ? 'r' : ''}${y < EDGE ? 't' : height - y < EDGE ? 'b' : ''}`;
const slices = (most, step) => [...Array.from({ length: Math.ceil(most / step) }, (_, i) => i * step), most];
/** What to cut from a 32 x 32 picture, largest remainder first: [left, top, right, bottom]. */
export function edgeCuts([x, y], sides) {
    const step = sides.length > 1 ? 5 : 2;
    const across = sides[0] === 'l' ? slices(x, step).map(n => [n, 0]) : sides[0] === 'r' ? slices(31 - x, step).map(n => [0, n]) : [[0, 0]];
    const down = sides.endsWith('t') ? slices(y, step).map(n => [n, 0]) : sides.endsWith('b') ? slices(31 - y, step).map(n => [0, n]) : [[0, 0]];
    const left = ([l, t, r, b]) => (32 - l - r) * (32 - t - b);
    return across.flatMap(([l, r]) => down.map(([t, b]) => [l, t, r, b])).filter(cut => cut.some(Boolean)).sort((a, b) => left(b) - left(a));
}
/** The whole picture first, then its cuts ([hotspot x, y, url]), then the plain keyword. */
export function edgeCss([x, y, data], cuts, size, keyword, imageSet = true) {
    const whole = data.startsWith('blob:') ? data : `data:image/webp;base64,${data}`;
    return [...[[x, y, whole], ...cuts].map(([hx, hy, url]) => `${pictureCss(url, size, imageSet)} ${hx} ${hy}`), keyword].join(', ');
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
