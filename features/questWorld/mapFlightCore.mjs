/** Pure sums for the map's flight to the full screen (mapFlight.js). */

/** How a box resting at `to` must be moved and sized to look as if it were still at `from`. */
export function flightPose(from, to) {
    const middle = (box) => [box.left + box.width / 2, box.top + box.height / 2];
    const [fromX, fromY] = middle(from);
    const [toX, toY] = middle(to);
    return { x: fromX - toX, y: fromY - toY, scale: to.width > 0 ? from.width / to.width : 1 };
}

/** Clouds the map flies through: half leave to the left, half to the right, none across the middle for long. */
const BANK = [
    // side, height on screen, size, wait (ms), picture
    [-1, 0.30, 0.62, 0, 0], [1, 0.62, 0.66, 40, 1],
    [-1, 0.84, 0.70, 110, 2], [1, 0.16, 0.56, 90, 3],
    [1, 0.95, 0.60, 190, 0], [-1, 0.04, 0.54, 170, 1],
    [-1, 0.55, 0.46, 250, 3], [1, 0.40, 0.44, 230, 2]
];

export function cloudBank({ width, height }, { lite = false } = {}) {
    return BANK.slice(0, lite ? 4 : BANK.length).map(([side, y, size, delay, picture]) => {
        const span = Math.round(Math.max(width, height) * size);
        const big = 1.7;
        return {
            picture: `cloud-${picture}`,
            width: span,
            x: Math.round(width * (0.5 + side * 0.17)),
            y: Math.round(height * y),
            small: 0.35,
            big,
            // Far enough that even at its biggest the cloud has left the window
            toX: Math.round(side * (width * 0.36 + (span * big) / 2)),
            toY: Math.round((y - 0.5) * height * 0.7),
            delay
        };
    });
}
