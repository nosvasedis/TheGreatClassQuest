// The Quest cursor's forms. It is one object: a shard of evening-sky glass in a thin gold edge that
// carries one small gold star. A form is written on a 32 x 32 board with its aiming point `hot`, then
// moved so that the aiming point is 0,0: forms can melt into each other and the point never moves.
//
// A layer is { mat, d, h, ... }: d(x, y) = distance to its edge (negative inside), h = its height.

const mix = (a, b, t) => a + (b - a) * t;
const clamp = (v, lo = 0, hi = 1) => Math.min(hi, Math.max(lo, v));

// ---------------------------------------------------------------- solids
/** A distance turned into a solid with a rounded shoulder `r` wide. */
const dome = (d, r) => ({ d, h: (x, y) => { const k = clamp(-d(x, y) / r); return r * Math.sqrt(1 - (1 - k) ** 2); } });
/** A distance turned into a cut gem: it rises evenly from every edge, so its ridges are facets. */
const cut = (d, slope = .75) => ({ d, h: (x, y) => Math.max(0, -d(x, y)) * slope });

const disc = (cx, cy, r) => (x, y) => Math.hypot(x - cx, y - cy) - r;
const bar = (ax, ay, bx, by, r, r2 = r) => {
    const ux = bx - ax, uy = by - ay, len = ux * ux + uy * uy || 1;
    return (x, y) => {
        const t = clamp(((x - ax) * ux + (y - ay) * uy) / len);
        return Math.hypot(x - ax - ux * t, y - ay - uy * t) - mix(r, r2, t);
    };
};
const box = (cx, cy, w, h, r) => (x, y) => {
    const qx = Math.abs(x - cx) - w + r, qy = Math.abs(y - cy) - h + r;
    return Math.hypot(Math.max(qx, 0), Math.max(qy, 0)) + Math.min(Math.max(qx, qy), 0) - r;
};
const polygon = (points, r = 0) => (x, y) => {
    let best = Infinity, sign = 1;
    for (let i = 0, j = points.length - 1; i < points.length; j = i++) {
        const [ax, ay] = points[i], [bx, by] = points[j];
        const ex = bx - ax, ey = by - ay, wx = x - ax, wy = y - ay;
        const t = clamp((wx * ex + wy * ey) / (ex * ex + ey * ey));
        best = Math.min(best, (wx - ex * t) ** 2 + (wy - ey * t) ** 2);
        const c = [y >= ay, y < by, ex * wy > ey * wx];
        if (c.every(Boolean) || !c.some(Boolean)) sign = -sign;
    }
    return sign * Math.sqrt(best) - r;
};
export const star = (cx, cy, r, turn = 0, inner = .5) => polygon(Array.from({ length: 10 }, (_, i) => {
    const a = -Math.PI / 2 + turn + i * Math.PI / 5, l = (i % 2 ? r * inner : r) - .35;
    return [cx + Math.cos(a) * l, cy + Math.sin(a) * l];
}), .35);
/** Several solids as one: a soft weld, and every part keeps its own swell. */
const weld = (parts, k = .7) => ({
    d: (x, y) => parts.reduce((a, part) => {
        const b = part.d(x, y);
        if (a === null) return b;
        const m = Math.max(k - Math.abs(a - b), 0) / k;
        return Math.min(a, b) - m * m * k / 4;
    }, null),
    h: (x, y) => Math.max(...parts.map(part => part.h(x, y))),
});

// ---------------------------------------------------------------- moving a layer
const at = (layer, map, size) => ({
    ...layer, size: (layer.size || 1) * size,
    d: (x, y) => layer.d(...map(x, y)) * size, h: (x, y) => layer.h(...map(x, y)) * size,
    ...(layer.sand && { sand: (x, y) => layer.sand(...map(x, y)) }),
});
const scaled = (layer, cx, cy, s) => at(layer, (x, y) => [cx + (x - cx) / s, cy + (y - cy) / s], s);
const moved = (layer, dx, dy) => at(layer, (x, y) => [x - dx, y - dy], 1);
const turned = (layer, cx, cy, degrees) => {
    const a = -degrees * Math.PI / 180, c = Math.cos(a), s = Math.sin(a);
    return at(layer, (x, y) => [cx + (x - cx) * c - (y - cy) * s, cy + (x - cx) * s + (y - cy) * c], 1);
};

// ---------------------------------------------------------------- the forms
const glass = (solid, more = {}) => ({ mat: 'glass', rim: 1, ...solid, ...more });
const gold = (solid, more = {}) => ({ mat: 'gold', ...solid, ...more });
const heart = (x, y, r = 3, glow = 1) => ({ x, y, r, glow });

const arrow = () => glass(cut(polygon([[5.3, 4.6], [9.2, 25.4], [14.3, 17.5], [23.4, 14]], 1), .8));
// Every hand has the same bones, measured from its own aiming point, so one hand can become another:
// index, middle, ring and little finger, thumb (from, to, width at both ends), palm and gold cuff.
const HANDS = {
    pointer: { hot: [12, 3], bones: [[12.6, 5.6, 12.7, 18, 2.6, 2.7], [17.3, 13.4, 17.2, 19, 2.6, 2.6], [21.8, 14.2, 21.6, 19, 2.5, 2.5], [25.7, 15.8, 25.2, 20, 2.2, 2.3], [6.8, 16, 12, 22, 2.3, 2.9]],
        palm: [18.6, 20.6, 8.8, 5.4], cuff: [18.8, 27.4, 5.9], star: [18.8, 21.3, 3.1, 1] },
    grab: { hot: [16, 16], bones: [[9.7, 9.4, 11, 18, 2.3, 2.5], [14.3, 6.2, 14.7, 18, 2.4, 2.5], [19.1, 6.2, 18.8, 18, 2.4, 2.5], [23.7, 9.2, 22.7, 18, 2.2, 2.4], [5.2, 16.2, 11, 22.4, 2.25, 2.8]],
        palm: [16.6, 20.2, 8, 6.2], cuff: [16.6, 27.7, 5.7], star: [16.7, 20.6, 3.3, 1] },
    grabbing: { hot: [16, 16], bones: [[10.2, 14.4, 10.8, 18.5, 2.6, 2.6], [14.7, 13.1, 14.7, 18.5, 2.7, 2.6], [19.2, 13.2, 18.9, 18.5, 2.7, 2.6], [23.4, 14.7, 22.8, 18.5, 2.4, 2.4], [8.4, 19.4, 13, 22.2, 2.5, 2.6]],
        palm: [16.6, 20.6, 8.2, 5.8], cuff: [16.6, 27.7, 5.7], star: [16.7, 21, 3.4, 2.3] },
};
const blend = (a, b, t) => a.map((v, i) => mix(v, b[i], t));
function handOf(bones) {
    const { hot, palm, cuff, star: [x, y, r, glow] } = bones;
    return { hot, bones, layers: [glass(weld([...bones.bones.map(bone => dome(bar(...bone), Math.min(bone[4], bone[5]))), dome(box(...palm, 4.2), 3.4)], .6), { rim: .95 })],
        over: [gold(dome(box(cuff[0], cuff[1], cuff[2], 1.6, 1.4), 1.5))], heart: heart(x, y, r, glow) };
}
const hand = name => handOf(HANDS[name]);

/** The hourglass: sand 0 (all above) to 1 (all below); it turns by `angle`. */
function hourglass({ sand = 0, angle = 0, tick = 0 } = {}) {
    const top = 8.2 + 7 * sand ** 1.15, mound = 24.6 - 7.2 * sand ** .8;
    const body = glass(cut(polygon([[10.4, 6], [21.6, 6], [21.3, 10.6], [17.1, 16], [21.3, 21.4], [21.6, 26], [10.4, 26], [10.7, 21.4], [14.9, 16], [10.7, 10.6]], .7), .7), {
        sand: (x, y) => {
            const off = Math.abs(x - 16);
            if (sand < 1 && y > top + (sand > .02 ? .9 - off * .22 : 0) && y < 16.4) return 1;
            if (sand > 0 && y > mound + off * .32) return 1;
            if (sand > 0 && sand < 1 && y >= 15 && off < .62) return (y * 1.1 - tick * 1.3) % 3 < 1 ? 1.35 : .95;
            return 0;
        },
    });
    const caps = [5, 27].map(y => gold(dome(bar(9.4, y, 22.6, y, 1.95), 1.95)));
    return [body, ...caps].map(layer => turned(layer, 16, 16, angle));
}
const QUESTION = [[-2.5, -1.9], [-2.1, -3.5], [-.7, -4.5], [1, -4.4], [2.3, -3.2], [2.3, -1.7], [1.2, -.5], [.1, .6], [0, 1.6]];
const question = (cx, cy) => gold(weld(QUESTION.slice(1).map((p, i) => dome(bar(cx + QUESTION[i][0], cy + QUESTION[i][1], cx + p[0], cy + p[1], 1.15), 1.15)), .2), { bright: 1 });
const lens = sign => ({
    hot: [13, 13],
    layers: [glass(dome(disc(13, 13, 9.7), 4.5), { rim: 1.7, clear: .5 })],
    under: [gold(dome(bar(19.6, 19.6, 27.2, 27.2, 1.9, 2.4), 2))],
    over: [gold(weld([dome(bar(9.2, 13, 16.8, 13, 1.25), 1.25), ...(sign === '+' ? [dome(bar(13, 9.2, 13, 16.8, 1.25), 1.25)] : [])], .1), { bright: 1 })],
});
const arrowhead = turn => turned(cut(polygon([[16, 3.6], [19.9, 8.3], [12.1, 8.3]], 1), .8), 16, 16, turn);

const smallArrow = () => scaled(arrow(), 4.3, 3.2, .88);

export const FORMS = {
    default: () => ({ hot: [4, 3], layers: [arrow()], heart: heart(18.8, 22.2, 4.6) }),
    pointer: () => hand('pointer'),
    star: () => { const form = hand('pointer'); return { ...form, heart: undefined, charm: [gold(cut(star(23.4, 7.2, 6.6), .9), { bright: .5 })], charmAt: [23.4, 7.2] }; },
    coin: () => {
        const form = hand('pointer');
        return { ...form, charmAt: [23.4, 7.2], charm: [gold(dome(disc(23.4, 7.2, 5.9), 1.6)), gold(cut(star(23.4, 7.3, 3.5), .9), { bright: 1 })] };
    },
    text: () => ({ hot: [16, 16], layers: [glass(weld([dome(bar(16, 6, 16, 26.5, 1.65), 1.6), dome(bar(16, 27, 11.6, 28.4, 1.45, 1.1), 1.4), dome(bar(16, 27, 20.4, 28.4, 1.45, 1.1), 1.4),
        dome(bar(16, 5, 11.6, 3.6, 1.45, 1.1), 1.4), dome(bar(16, 5, 20.4, 3.6, 1.45, 1.1), 1.4)], 1.2), { rim: .7 })], heart: heart(16, 4.6, 3) }),
    quill: () => {
        // The feather leans away from the line being written; its gold nib is the aiming point.
        const [ux, uy] = [.62, -.785];
        const along = (x, y) => { const s = (x - 4) * ux + (y - 28) * uy, w = (x - 4) * -uy + (y - 28) * ux; return [s, w + .012 * (s - 6) ** 2 - .3]; };
        const plume = (x, y) => {
            const [s, w] = along(x, y), t = clamp((s - 7.5) / 22);
            const half = 5.1 * Math.sin(Math.PI * t ** .72) ** .8;
            const nick = w > 0 ? Math.max(0, 1.7 - Math.abs(s - 15.5 - w * .55) * 1.5) : Math.max(0, 1.5 - Math.abs(s - 20.5 + w * .55) * 1.5);
            return Math.max(Math.abs(w) - half + nick * Math.min(1, Math.abs(w) / 3), 7.5 - s, s - 29.5) * .85;
        };
        return { hot: [4, 28], layers: [glass({ d: plume, h: (x, y) => { const [, w] = along(x, y); return Math.max(0, 3.4 - Math.abs(w) * .75); } }, { rim: .8 })],
            over: [gold(dome((x, y) => { const [s, w] = along(x, y); return Math.max(Math.abs(w) - .62, 8 - s, s - 25) * .9; }, .6), { bright: .6 }),
                gold(cut(polygon([[4.5, 27.4], [6.1, 21.9], [9.6, 24.6]], .55), .9))], heart: heart(10.2, 20.2, 2.7) };
    },
    wait: step => { const [body, ...over] = hourglass(step); return { hot: [16, 16], layers: [body], over }; },
    progress: step => ({ hot: [4, 3], layers: [smallArrow()], charmAt: [23.2, 21.4],
        charm: hourglass(step).map(layer => moved(scaled({ ...layer, rim: layer.rim && 1.5 }, 16, 16, .6), 7.2, 5.4)) }),
    help: () => ({ hot: [4, 3], layers: [smallArrow()], charmAt: [22.6, 21.8],
        charm: [glass(dome(disc(22.6, 21.8, 7.7), 5), { rim: 1.05 }), question(22.6, 21.2), gold(dome(disc(22.6, 25.9, 1.35), 1.3), { bright: 1 })] }),
    grab: () => hand('grab'),
    grabbing: () => hand('grabbing'),
    blocked: () => ({ hot: [16, 16], layers: [glass(weld([dome((x, y) => Math.abs(Math.hypot(x - 16, y - 16) - 9.8) - 2.4, 2.4), dome(bar(9.4, 9.4, 22.6, 22.6, 2.2), 2.2)], .8), { rose: 1, rim: .85 })] }),
    crosshair: () => ({ hot: [16, 16], layers: [glass(weld([dome((x, y) => Math.abs(Math.hypot(x - 16, y - 16) - 8.2) - 1.75, 1.7),
        ...[[16, 3.6, 16, 6], [16, 26, 16, 28.4], [3.6, 16, 6, 16], [26, 16, 28.4, 16]].map(line => dome(bar(...line, 1.6), 1.5))], .8), { rim: .9 })], heart: heart(16, 16, 2.7) }),
    move: () => ({ hot: [16, 16], layers: [glass(weld([0, 90, 180, 270].map(arrowhead).concat(dome(bar(16, 8, 16, 24, 1.5), 1.5), dome(bar(8, 16, 24, 16, 1.5), 1.5)), .8), { rim: .95 })], heart: heart(16, 16, 4.6) }),
    'zoom-in': () => lens('+'),
    'zoom-out': () => lens('-'),
    // The little star of light a far-away form is born from, right at the aiming point.
    seed: () => ({ hot: [16, 16], layers: [glass(cut(star(16, 16, 7, 0, .62), .8))], heart: heart(16, 16, 4.2, 1.6) }),
};

/** A form with its aiming point at 0,0. */
export function form(name, step) {
    const made = FORMS[name](step), [hx, hy] = made.hot;
    const shift = (layers = []) => layers.map(layer => moved(layer, -hx, -hy));
    return {
        hot: made.hot, bones: made.bones, under: shift(made.under), layers: shift(made.layers), over: shift(made.over), charm: shift(made.charm),
        charmAt: made.charmAt && [made.charmAt[0] - hx, made.charmAt[1] - hy],
        heart: made.heart && { ...made.heart, x: made.heart.x - hx, y: made.heart.y - hy },
    };
}

const swell = (layers, [cx, cy], s) => s < .06 ? [] : layers.map(layer => scaled(layer, cx, cy, s));
const middle = made => made.heart ? [made.heart.x, made.heart.y] : made.charmAt || [16 - made.hot[0], 16 - made.hot[1]];

/** Glass melts from `a` to `b` (t 0..1); its star travels, and the small gold parts bow out and in. */
export function melt(a, b, t) {
    if (a.bones && b.bones) {
        // Hand to hand: the fingers themselves move, every bone measured from the aiming point.
        const own = ({ hot: [hx, hy], bones, palm, cuff, star: s }) => ({ bones: bones.map(([x, y, u, v, ...r]) => [x - hx, y - hy, u - hx, v - hy, ...r]),
            palm: [palm[0] - hx, palm[1] - hy, palm[2], palm[3]], cuff: [cuff[0] - hx, cuff[1] - hy, cuff[2]], star: [s[0] - hx, s[1] - hy, s[2], s[3]] });
        const p = own(a.bones), q = own(b.bones);
        return { under: [], charm: [], ...handOf({ hot: blend(a.hot, b.hot, t).map(Math.round), bones: p.bones.map((bone, i) => blend(bone, q.bones[i], t)),
            palm: blend(p.palm, q.palm, t), cuff: blend(p.cuff, q.cuff, t), star: blend(p.star, q.star, t) }) };
    }
    const [from] = a.layers, [to] = b.layers;
    const out = clamp(1 - t * 2.2), come = clamp((t - .5) / .5);
    const ha = a.heart || { x: middle(a)[0], y: middle(a)[1], r: 0, glow: 1 }, hb = b.heart || { x: middle(b)[0], y: middle(b)[1], r: 0, glow: 1 };
    const x0 = mix(ha.x, hb.x, t), y0 = mix(ha.y, hb.y, t), swellBy = Math.sin(Math.PI * t);
    // On a long way the star gathers the glass round itself into a drop, then pours it out again.
    const drop = disc(x0, y0, 6.6 * swellBy), k = 3.5 * swellBy + .01;
    const rough = (x, y) => { const p = mix(Math.min(4, from.d(x, y)), Math.min(4, to.d(x, y)), t), q = drop(x, y), m = Math.max(k - Math.abs(p - q), 0) / k; return Math.min(p, q) - m * m * k / 4; };
    // Between two shapes the field runs flat; measured by its own slope the gold edge stays thin everywhere.
    const flow = (x, y) => { const v = rough(x, y); if (v > 4) return v; const e = .15, slope = Math.hypot(rough(x + e, y) - rough(x - e, y), rough(x, y + e) - rough(x, y - e)) / (2 * e); return v / clamp(slope, .22, 1); };
    return {
        hot: [Math.round(mix(a.hot[0], b.hot[0], t)), Math.round(mix(a.hot[1], b.hot[1], t))],
        layers: [{ mat: 'glass', rim: mix(from.rim, to.rim, t), rose: mix(from.rose || 0, to.rose || 0, t), clear: mix(from.clear ?? 1, to.clear ?? 1, t),
            d: flow, h: (x, y) => mix(mix(from.h(x, y), to.h(x, y), t), 5 * Math.sqrt(1 - (1 - clamp(-flow(x, y) / 5)) ** 2), swellBy * .7) }],
        under: [...swell(a.under, middle(a), out), ...swell(b.under, middle(b), come)],
        over: [...swell(a.over, middle(a), out), ...swell(b.over, middle(b), come)],
        charm: [...swell(a.charm, a.charmAt || [0, 0], out), ...swell(b.charm, b.charmAt || [0, 0], come)],
        heart: { x: x0, y: y0, r: Math.max(mix(ha.r, hb.r, t), 2.6 * Math.sin(Math.PI * t)), glow: 1 + Math.sin(Math.PI * t) * 1.6, turn: t * Math.PI * .4 },
    };
}

/** The whole form pressed smaller or springing larger around the aiming point, or tilted. */
export function pose(made, { size = 1, tilt = 0, glow = 1, charm = 1, sheen } = {}) {
    const change = layers => layers.map(layer => tilt ? turned(scaled(layer, 0, 0, size), 0, 0, tilt) : scaled(layer, 0, 0, size));
    const grown = charm === 1 ? made.charm : swell(made.charm, made.charmAt, charm);
    return { ...made, sheen, under: change(made.under), layers: change(made.layers), over: change(made.over), charm: change(grown),
        heart: made.heart && { ...made.heart, x: made.heart.x * size, y: made.heart.y * size, r: made.heart.r * size * (glow > 1 ? 1.12 : 1), glow: made.heart.glow * glow } };
}
