// ui/tabCloudCore.mjs
// Pure: when the tab cloud plays, how long each part takes, where its pieces stand and how they
// move, and the colours it is painted in. The drawing and the show itself: ui/tabCloud.js.

/** Milliseconds. The cloud covers the page at `cover`; the new tab is drawn behind it, then it opens. */
export const CLOUD_TIMES = Object.freeze({
    enter: 380,
    cover: 220,
    /** Shortest look at the closed cloud, and the longest it waits for a tab that is still loading. */
    minHold: 50,
    maxHold: 520,
    open: 560,
    /** Into the opening: the new tab can be read and pressed. */
    readable: 180
});

/** 'none' = just switch, 'fade' = soft fade (reduced motion), 'cloud' = the show. */
export function tabChangeLook({ hasCurrent, quiet = false, pageHidden = false, appHidden = false, loading = false, projector = false, reducedMotion = false }) {
    if (!hasCurrent || quiet || pageHidden || appHidden || loading || projector) return 'none';
    return reducedMotion ? 'fade' : 'cloud';
}

/** The side the cloud comes from: 1 right, -1 left. Tabs that are not on the bar (Settings) sit top right. */
export const cloudSide = (direction) => (direction < 0 ? -1 : 1);

/** Small repeatable random numbers, so a cloud always has the same shape. */
export function seeded(seed) {
    let a = seed >>> 0;
    return () => {
        a = (a + 0x6d2b79f5) >>> 0;
        let t = Math.imul(a ^ (a >>> 15), a | 1);
        t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
}

// Share of the window: centre, half width, half height, puff size.
const SHAPES = {
    left: { cx: 0.19, cy: 0.5, a: 0.5, b: 0.74, puff: 0.15, seed: 11 },
    right: { cx: 0.81, cy: 0.5, a: 0.5, b: 0.74, puff: 0.15, seed: 29 },
    heart: { cx: 0.5, cy: 0.5, a: 0.27, b: 0.27, puff: 0.105, seed: 47 },
    wisp: { cx: 0.5, cy: 0.5, a: 0.12, b: 0.05, puff: 0.05, seed: 83 }
};

/**
 * One cloud as a heap of round puffs, back to front, inside its own box.
 * @returns {{box:{x:number,y:number,w:number,h:number}, body:{x:number,y:number,rx:number,ry:number}, puffs:{x:number,y:number,r:number,light:number}[]}}
 */
export function cloudShape(name, width, height) {
    const s = SHAPES[name];
    const rand = seeded(s.seed);
    const size = Math.sqrt(width * height);
    const r = s.puff * size;
    // The wisps and the heart keep their own proportions whatever the window's.
    const own = name === 'heart' || name === 'wisp';
    const rx = own ? s.a * size : s.a * width;
    const ry = own ? s.b * size : s.b * height;
    const puffs = [];
    const ring = (k, scale, count) => {
        const turn = rand() * Math.PI * 2;
        for (let i = 0; i < count; i += 1) {
            const angle = turn + ((i + (rand() - 0.5) * 0.55) / count) * Math.PI * 2;
            puffs.push({
                x: Math.cos(angle) * rx * k,
                y: Math.sin(angle) * ry * k,
                r: r * scale * (0.62 + rand() * 0.72),
                light: rand()
            });
        }
    };
    const around = Math.PI * (rx + ry);
    ring(1, 0.92, Math.max(9, Math.round(around / (r * 0.98))));
    ring(0.78, 0.7, Math.max(6, Math.round((around * 0.78) / (r * 1.25))));
    ring(0.52, 1.1, Math.max(4, Math.round((around * 0.52) / (r * 1.5))));
    ring(0.2, 0.9, 3);
    // Small puffs bud on the shoulders of the big ones: this is what makes it cloud and not balls.
    for (const { x, y, r: big } of [...puffs]) {
        const buds = 2 + Math.round(rand() * 2);
        for (let i = 0; i < buds; i += 1) {
            const angle = -Math.PI * (0.08 + ((i + 0.2 + rand() * 0.6) / buds) * 0.84);
            const at = big * (0.66 + rand() * 0.2);
            puffs.push({ x: x + Math.cos(angle) * at, y: y + Math.sin(angle) * at, r: big * (0.32 + rand() * 0.26), light: rand() });
        }
    }
    // Higher puffs lie further back, like a real heap of cloud.
    puffs.sort((p, q) => p.y - q.y);
    // A box that just holds them all.
    const reach = (sideOf) => Math.ceil(Math.max(...puffs.map(sideOf)));
    const cx = reach((p) => p.r - p.x);
    const cy = reach((p) => p.r - p.y);
    const box = {
        x: s.cx * width - cx,
        y: s.cy * height - cy,
        w: cx + reach((p) => p.x + p.r),
        h: cy + reach((p) => p.y + p.r)
    };
    return {
        box,
        body: { x: cx, y: cy, rx: rx * 0.98, ry: ry * 0.98 },
        puffs: puffs.map((p) => ({ ...p, x: p.x + cx, y: p.y + cy }))
    };
}

/**
 * The layers of one show, back to front. `lite` keeps the cloud, its colour and its gesture with
 * fewer layers.
 */
export function cloudLayers({ lite = false } = {}) {
    const layers = [
        { id: 'far-l', shape: 'left', tone: 'pale', scale: 1.1, lead: -1, far: true },
        { id: 'far-r', shape: 'right', tone: 'pale', scale: 1.1, lead: 1, far: true },
        { id: 'left', shape: 'left', tone: 'full', scale: 1, lead: -1 },
        { id: 'right', shape: 'right', tone: 'full', scale: 1, lead: 1 },
        { id: 'heart', shape: 'heart', tone: 'bright', scale: 1, lead: 0 },
        { id: 'wisp-a', shape: 'wisp', tone: 'bright', scale: 1, lead: 0, dx: 0.3, dy: -0.24 },
        { id: 'wisp-b', shape: 'wisp', tone: 'pale', scale: 1.35, lead: 0, dx: -0.27, dy: 0.2 }
    ];
    return lite ? layers.filter((l) => !l.far && l.shape !== 'wisp') : layers;
}

const move = (x, y, scale) => `translate3d(${Math.round(x)}px, ${Math.round(y)}px, 0) scale(${scale})`;

/** How a layer sweeps in from `side` (1 right, -1 left). The half that has further to go leads. */
export function enterMove(layer, side, width, height) {
    const dx = (layer.dx || 0) * width;
    const dy = (layer.dy || 0) * height;
    const wisp = layer.shape === 'wisp';
    const leads = layer.lead === -side;
    const from = side * width * (wisp ? 1.15 : 1.32);
    return {
        delay: wisp ? 60 : layer.lead === 0 ? 30 : leads ? (layer.far ? 0 : 12) : (layer.far ? 12 : 26),
        keyframes: [
            { transform: move(dx + from, dy + height * 0.05, layer.scale * (wisp ? 0.7 : 0.86)) },
            { transform: move(dx, dy, layer.scale) }
        ]
    };
}

/** How it opens: the halves draw apart, the heart swells into light, the wisps drift on and fade last. */
export function openMove(layer, side, width, height) {
    const dx = (layer.dx || 0) * width;
    const dy = (layer.dy || 0) * height;
    const at = move(dx, dy, layer.scale);
    if (layer.shape === 'wisp') {
        return { keyframes: [{ transform: at, opacity: 1 }, { opacity: 0.8, offset: 0.45 }, { transform: move(dx - side * width * 0.13, dy - height * 0.05, layer.scale * 1.2), opacity: 0 }] };
    }
    if (layer.shape === 'heart') {
        return { keyframes: [{ transform: at, opacity: 1 }, { opacity: 0, offset: 0.42 }, { transform: move(0, -height * 0.02, 1.7), opacity: 0 }] };
    }
    const away = layer.lead * width * (layer.far ? 0.5 : 0.62);
    return { keyframes: [{ transform: at, opacity: 1 }, { opacity: layer.far ? 0.3 : 0.62, offset: 0.36 }, { transform: move(away, height * 0.02, layer.scale * 1.12), opacity: 0 }] };
}

const channel = (hex, i) => parseInt(hex.slice(1 + i * 2, 3 + i * 2), 16);
const HEX = /^#[0-9a-f]{6}$/i;

/** `amount` of `b` stirred into `a` (0 to 1), as #rrggbb. */
export function mixHex(a, b, amount) {
    const part = (i) => Math.round(channel(a, i) + (channel(b, i) - channel(a, i)) * amount).toString(16).padStart(2, '0');
    return `#${part(0)}${part(1)}${part(2)}`;
}

/** The paints of a cloud from its bar colours (--nav-from, --nav-to), top and foot of each tone. */
export function cloudPaints(from, to, { night = false } = {}) {
    const deep = HEX.test(from) ? from : '#818cf8';
    const light = HEX.test(to) ? to : '#c7d2fe';
    const dusk = (hex) => (night ? mixHex(hex, '#312e81', 0.3) : hex);
    return {
        full: [mixHex(light, '#ffffff', 0.4), mixHex(deep, light, 0.5)].map(dusk),
        pale: [mixHex(light, '#ffffff', 0.7), mixHex(light, '#ffffff', 0.35)].map(dusk),
        bright: [mixHex(light, '#ffffff', 0.72), mixHex(light, '#ffffff', 0.12)].map(dusk)
    };
}
