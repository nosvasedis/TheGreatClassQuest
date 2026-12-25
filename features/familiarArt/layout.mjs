// features/familiarArt/layout.mjs — how a child's own proportions move the painted parts: a bigger head, longer
// legs, a tail that sits higher. The same numbers place the parts on the page and in the flat little pictures. Pure.

/** The square the creature fills inside its picture; the rest is air for crowns, capes and wings. */
export const FILL = 0.78;
/** Long ears and wide wings may reach this far (picture pixels) outside the picture's own square. */
export const AIR = 70;
export const SMALL_SCALE = 0.32;
/** Flat pictures up to this many pixels come from the small sheets. */
export const SMALL_PX = 200;
/** How tall each form stands beside a grown one. */
export const STATURE = { own: { stormwing: [0.92, 0.84, 0.82, 1.14, 1.22], sparkling: [1, 1, 1, 1.05, 1.08] }, full: [0.74, 0.81, 0.88, 0.95, 1], chip: [0.86, 0.89, 0.93, 0.97, 1] };

const HEAD_PARTS = new Set(['head', 'eyes', 'lids', 'hat']);
export const isHeadPart = (name) => HEAD_PARTS.has(name);

/**
 * Where each part goes: { sx, sy, turn (degrees), dx, dy, at: [x, y] the point it turns round } in picture pixels.
 * Eyes keep to the head: their transform is on top of the head's.
 */
export function layoutOf(shape, pins, floor) {
    const s = shape || {}; const lift = -((s.legs ?? 1) - 1) * (floor - pins.hipF[1]); const mid = pins.neck[0];
    const body = { sx: s.wide ?? 1, sy: 1, turn: 0, dx: 0, dy: lift, at: [mid, pins.hipF[1]] };
    const leg = (pin) => ({ sx: 1, sy: s.legs ?? 1, turn: 0, dx: 0, dy: 0, at: [pins[pin][0], floor] });
    return {
        tail: { sx: s.tail ?? 1, sy: s.tail ?? 1, turn: s.tailTurn ?? 0, dx: 0, dy: lift, at: pins.tail },
        wingF: { sx: s.wings ?? 1, sy: s.wings ?? 1, turn: 0, dx: 0, dy: lift, at: pins.wingF },
        wingN: { sx: s.wings ?? 1, sy: s.wings ?? 1, turn: 0, dx: 0, dy: lift, at: pins.wingN },
        legFF: leg('hipF'), legNF: leg('hipF'), legFB: leg('hipB'), legNB: leg('hipB'),
        body, cloth: body,
        head: { sx: s.head ?? 1, sy: (s.head ?? 1) * (s.ears ?? 1), turn: s.nod ?? 0, dx: 0, dy: lift, at: pins.neck },
        eyes: { sx: s.eyes ?? 1, sy: (s.eyes ?? 1) * (s.eyesTall ?? 1), turn: 0, dx: 0, dy: 0, at: pins.eyes }
    };
}

export const eggLayout = (shape, size, floor) => ({ sx: (shape.wide ?? 1) * (shape.size ?? 1), sy: (shape.tall ?? 1) * (shape.size ?? 1), turn: shape.lean ?? 0, dx: 0, dy: 0, at: [size / 2, floor] });

export const cssOf = (t, size) => ({ origin: `${((t.at[0] / size) * 100).toFixed(2)}% ${((t.at[1] / size) * 100).toFixed(2)}%`, transform: `translate(${((t.dx / size) * 100).toFixed(2)}%, ${((t.dy / size) * 100).toFixed(2)}%) rotate(${t.turn.toFixed(2)}deg) scale(${t.sx.toFixed(3)}, ${t.sy.toFixed(3)})` });
