/**
 * How a sheet of the Quest Calendar bends as it goes over the rings. The sheet is cut into strips,
 * each hanging from the one above, so small angles add up to a curl: the hand lifts the bottom
 * edge first and the top follows. Only transform and opacity move. Pure numbers: no DOM.
 * Played by ui/tabs/calendarAlmanac.js (backwards for an earlier month).
 */

export const TURN_MS = 900;

const OFFSETS = [0, 0.12, 0.26, 0.42, 0.58, 0.74, 0.88, 1];
/** Degrees the whole sheet has turned at the rings, and how far its foot is bent beyond that. */
const HINGE = [0, 1, 6, 22, 50, 80, 100, 112];
const CURL = [0, 26, 66, 96, 98, 74, 44, 20];
const SHADE = [0, 0.06, 0.16, 0.3, 0.36, 0.3, 0.2, 0.1];
const FADE = [1, 1, 1, 1, 1, 1, 0.75, 0];

const round = (n) => Math.round(n * 100) / 100;

/** The foot of the sheet bends more than its middle: each strip's share of the curl. */
export function curlShare(index, count) {
    if (index < 1 || count < 2) return 0;
    const all = (count * (count - 1)) / 2;
    return index / all;
}

export function bendFrames(index, count) {
    const share = curlShare(index, count);
    return {
        turn: OFFSETS.map((offset, i) => ({ offset, transform: `rotateX(${round(index === 0 ? HINGE[i] : CURL[i] * share)}deg)` })),
        shade: OFFSETS.map((offset, i) => ({ offset, opacity: round(SHADE[i] * (0.4 + (0.6 * (index + 1)) / count)) })),
        fade: OFFSETS.map((offset, i) => ({ offset, opacity: FADE[i] })),
    };
}
