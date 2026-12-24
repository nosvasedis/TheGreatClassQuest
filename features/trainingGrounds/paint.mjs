// /features/trainingGrounds/paint.mjs: the paint box of the Training Grounds.
// Every drawing here takes its form from light, never from an ink line: a base colour, a light
// from the upper left laid over it, a deeper edge in the object's own colour, a soft shadow where
// it touches the ground. Plain gradients only (no filters), so a finished picture costs nothing.

let seq = 0;
/** A fresh id for gradients: the same place can be on the page twice (board and window). */
export function artId(prefix = 'tga') {
    seq = (seq + 1) % 1e6;
    return `${prefix}${seq}`;
}

/** One gradient stop, written "offset colour [opacity]". */
const stopTag = (s) => {
    const [at, colour, alpha] = s.split(' ');
    return `<stop offset="${at}" stop-color="${colour}"${alpha === undefined ? '' : ` stop-opacity="${alpha}"`}/>`;
};

/** A straight gradient. `dir` is "x1 y1 x2 y2" over the shape's own box (top to bottom by default). */
export function lin(id, stops, dir = '0 0 0 1') {
    const [x1, y1, x2, y2] = dir.split(' ');
    return `<linearGradient id="${id}" x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}">${stops.map(stopTag).join('')}</linearGradient>`;
}

/** A round gradient. `pos` is "cx cy r" over the shape's own box (lit from the upper left by default). */
export function rad(id, stops, pos = '.36 .28 .78') {
    const [cx, cy, r] = pos.split(' ');
    return `<radialGradient id="${id}" cx="${cx}" cy="${cy}" r="${r}">${stops.map(stopTag).join('')}</radialGradient>`;
}

/**
 * The four lights every picture shares, as ids that start with `id`:
 *   v  a face turned to the light     o  a ball     c  an upright cylinder     x  a contact shadow
 */
export function lights(id, dark = '#2c1030') {
    return lin(`${id}v`, ['0 #ffffff .46', '.38 #ffffff .06', `.55 ${dark} .02`, `1 ${dark} .42`], '.12 0 .7 1')
        + rad(`${id}o`, ['0 #ffffff .72', '.32 #ffffff .16', `.6 ${dark} .04`, `1 ${dark} .5`], '.34 .26 .8')
        + lin(`${id}c`, [`0 ${dark} .3`, '.24 #ffffff .34', '.46 #ffffff .04', `1 ${dark} .46`], '0 0 1 0')
        + rad(`${id}x`, [`0 ${dark} .55`, `.55 ${dark} .22`, `1 ${dark} 0`], '.5 .5 .5');
}

/** A solid thing: its colour, then one of the shared lights over the same shape. `shape` is e.g. `circle r="9"`. */
export function solid(id, light, shape, fill, edge = '') {
    return `<${shape} fill="${fill}"/><${shape} fill="url(#${id}${light})"${edge ? ` stroke="${edge}" stroke-width="1.200" stroke-opacity=".55"` : ''}/>`;
}

/** Where a thing meets the ground. */
export const contact = (id, x, y, rx, ry) => `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="url(#${id}x)"/>`;
