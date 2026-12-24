// Award Stars: how the clouds travel when the class changes. Pure (no DOM), tested in
// tests/award-wind-plan.test.mjs; played by ui/awardWind.js.
//
// One breeze crosses the sky from left to right. It carries the old clouds off, and the new ones
// come in on it: small and far away at first, bobbing as they fly, a little past their place, then
// they swing back and rest. No two clouds fly quite alike.

/** Milliseconds. `away`: when the old clouds are gone and the new ones may be drawn. */
export const WIND_TIMES = Object.freeze({ in: 1250, out: 300, outSpread: 90, away: 340, column: 95, row: 80, longestWait: 560 });

/** A steady number from 0 to 1 for the nth cloud, so its flight has its own character. */
function own(n, salt) {
    const x = Math.sin((n + 1) * 12.9898 + salt * 78.233) * 43758.5453;
    return x - Math.floor(x);
}

const round = (n, digits = 2) => Number(n.toFixed(digits));
const move = (x, y, turn, scale) => `translate(${round(x, 1)}px, ${round(y, 1)}px) rotate(${round(turn)}deg) scale(${round(scale, 3)})`;

/**
 * When each cloud sets off. The one with the furthest to go leaves first, so nobody has to fly
 * through a cloud that has already landed; lower rows follow the upper ones.
 * @param {{ left: number, top: number, width: number, height: number }[]} boxes where the clouds will rest
 * @returns {number[]} waits in milliseconds, the first cloud at 0
 */
export function windInDelays(boxes) {
    if (!boxes.length) return [];
    const right = Math.max(...boxes.map((b) => b.left));
    const top = Math.min(...boxes.map((b) => b.top));
    const waits = boxes.map((b, n) => ((right - b.left) / Math.max(1, b.width)) * WIND_TIMES.column
        + ((b.top - top) / Math.max(1, b.height)) * WIND_TIMES.row + own(n, 1) * 70);
    const first = Math.min(...waits);
    return waits.map((w) => Math.round(Math.min(w - first, WIND_TIMES.longestWait)));
}

/**
 * One cloud's flight in, as evenly timed keyframes. Many short straight pieces, so the graphics
 * card can fly it alone and it still reads as one soft curve.
 * @param {{ left: number, width: number }} box where the cloud will rest
 * @param {number} n which cloud it is
 * @param {number} skyWidth width of the window
 */
export function windInKeyframes(box, n, skyWidth, steps = 24) {
    // From outside the window when that is near; otherwise out of the haze, part of the way over.
    const far = Math.min(box.left + box.width * 0.9, skyWidth * (0.42 + own(n, 2) * 0.1));
    const bob = (16 + own(n, 3) * 14) * (own(n, 4) < 0.5 ? -1 : 1);
    const lean = 3 + own(n, 5) * 2.5;
    const swing = Math.PI * 1.25;
    return Array.from({ length: steps + 1 }, (_, i) => {
        const t = i / steps;
        if (i === steps) return { transform: 'none', opacity: 1 };
        // A spring with little left at the end: about 3% too far, then home. `rest` closes the last gap.
        const rest = 1 - t ** 3;
        const gone = Math.exp(-4.4 * t) * (Math.cos(swing * t) + 0.45 * Math.sin(swing * t)) * rest;
        const y = bob * Math.sin(t * Math.PI * 2.1) * (1 - t) ** 1.4;
        const turn = lean * Math.sin(t * Math.PI * 2.1 + 0.9) * (1 - t) ** 1.5;
        const scale = 1 - 0.4 * gone;
        return { transform: move(-far * gone, y, turn, scale), opacity: round(Math.min(1, t / 0.2)) };
    });
}

/** The same breeze takes a cloud away: it leans, lifts and is gone. Nearest the edge goes first. */
export function windOut(box, n, skyWidth) {
    const share = Math.max(0, Math.min(1, (box.left + box.width / 2) / Math.max(1, skyWidth)));
    return {
        delay: Math.round((1 - share) * WIND_TIMES.outSpread),
        to: { transform: move(skyWidth * (0.2 + own(n, 6) * 0.06), -10 - own(n, 7) * 26, 4 + own(n, 8) * 4, 0.82), opacity: 0 }
    };
}
