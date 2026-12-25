/** Pure sums for the passages between the quest's places (questPassage.js). Tests: tests/quest-passage.test.mjs. */

/**
 * How `view` must move and grow (from its top-left corner) so that the thing at `from` inside it
 * lies exactly where the same thing lies at `to`. Null when one of them has no size.
 */
export function growPose(view, from, to) {
    if (!(from?.width > 0) || !(to?.width > 0) || !(view?.width > 0)) return null;
    const scale = to.width / from.width;
    return { scale, x: to.left - view.left - (from.left - view.left) * scale, y: to.top - view.top - (from.top - view.top) * scale };
}

/** Where the clouds stand when the screen is covered (shares of it), how wide, and the side they come from. */
const BANK = [
    [0.12, 0.24, 0.66, 0, 0], [0.88, 0.70, 0.68, 0, 1], [0.86, 0.18, 0.62, 50, 2], [0.14, 0.82, 0.64, 50, 3],
    [0.50, 0.06, 0.58, 90, 1], [0.50, 0.96, 0.62, 90, 0], [0.32, 0.52, 0.50, 130, 2], [0.70, 0.46, 0.50, 130, 3]
];

export function coverClouds({ width, height }, { lite = false } = {}) {
    const span = Math.max(width, height * 1.3);
    return BANK.slice(0, lite ? 4 : BANK.length).map(([x, y, size, delay, picture]) => {
        const wide = Math.round(span * size);
        const side = x === 0.5 ? 0 : Math.sign(x - 0.5);
        const up = Math.sign(y - 0.5) || 1;
        return {
            picture: `cloud-${picture}`,
            width: wide,
            x: Math.round(width * x),
            y: Math.round(height * y),
            // Far enough that nothing of it is left on the screen.
            awayX: Math.round(side * ((side < 0 ? width * x : width * (1 - x)) + wide * 0.7)),
            awayY: Math.round(side ? up * height * 0.12 : up * ((up < 0 ? height * y : height * (1 - y)) + wide * 0.5)),
            delay
        };
    });
}
