// How neighbouring Award Stars clouds pass each other when the pointer moves from one to the next.
// Their edges overlap at rest, so simply lifting one in front would snap. Instead the touching edges
// draw in, the clouds change places while nothing overlaps, and then both billow out again.
// Pure sums only; the movement itself is ui/awardCloudPass.js.

export const PASS_TIMES = { part: 170, billow: 620 };

const GAP = 6; // clear sky between two edges at the moment they change places
const MAX_PULL = 30; // px one edge may draw in, so a cloud never looks squeezed
const SHARED = 40; // px two clouds must share along the other axis to be neighbours at all

const noPull = () => ({ left: 0, right: 0, top: 0, bottom: 0 });

/** Which edges of `mine` and `other` must draw in, and by how much. Null when they do not overlap. */
export function edgePulls(mine, other) {
    const across = Math.min(mine.right, other.right) - Math.max(mine.left, other.left);
    const down = Math.min(mine.bottom, other.bottom) - Math.max(mine.top, other.top);
    if (across <= 0 || down <= 0 || Math.max(across, down) < SHARED) return null;
    const pull = Math.min(MAX_PULL, (Math.min(across, down) + GAP) / 2);
    const a = noPull();
    const b = noPull();
    const [mineSide, otherSide] = across <= down
        ? (mine.left < other.left ? ['right', 'left'] : ['left', 'right'])
        : (mine.top < other.top ? ['bottom', 'top'] : ['top', 'bottom']);
    a[mineSide] = pull;
    b[otherSide] = pull;
    return { mine: a, other: b };
}

/** The strongest pull asked of each edge. */
export function mergePulls(pulls) {
    return pulls.reduce((all, p) => {
        Object.keys(all).forEach((side) => { all[side] = Math.max(all[side], p[side]); });
        return all;
    }, noPull());
}

/** The pulls as one transform about the cloud's middle; `share` scales them, below 0 swells outwards. */
export function pullTransform(box, pull, share = 1) {
    const { left, right, top, bottom } = pull;
    const n = (value) => Number(value.toFixed(4));
    const x = n(((left - right) / 2) * share);
    const y = n(((top - bottom) / 2) * share);
    const sx = n(1 - ((left + right) / box.width) * share);
    const sy = n(1 - ((top + bottom) / box.height) * share);
    return `translate(${x}px, ${y}px) scale(${sx}, ${sy})`;
}

/** The way back out: the cloud in front swells a little over its neighbour, the other settles under it. */
export function billowKeyframes(box, pull, inFront) {
    return [
        { transform: pullTransform(box, pull, 1), easing: 'cubic-bezier(0.3, 0, 0.3, 1)' },
        { transform: pullTransform(box, pull, inFront ? -0.3 : 0.22), offset: 0.52, easing: 'cubic-bezier(0.4, 0, 0.4, 1)' },
        { transform: pullTransform(box, pull, 0) }
    ];
}

/** The new front-to-back order (back first): `chosen` comes to the front, the rest keep their places. */
export function bringToFront(order, chosen) {
    return [...order.filter((item) => item !== chosen), chosen];
}
