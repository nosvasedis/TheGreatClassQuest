/**
 * How a sheet of the Quest Calendar bends as it goes over the rings. The sheet is cut into strips,
 * each hanging from the one above, so small angles add up to a curl: the hand lifts the bottom
 * edge first and the top follows. Only transform and opacity move. Pure numbers: no DOM.
 * Played by ui/tabs/calendarAlmanac.js (backwards for an earlier month).
 */

export const TURN_MS = 900;
/** One sheet while months are skimmed ("Back to today"); the next lifts before it has landed. */
export const SKIM_MS = 460;

/** Every month after `from` up to and including `to`, in the order they are leafed through. */
export function monthsBetween(from, to) {
    const start = from.getFullYear() * 12 + from.getMonth();
    const end = to.getFullYear() * 12 + to.getMonth();
    if (start === end) return [to];
    const step = end > start ? 1 : -1;
    const list = [];
    for (let k = start + step; k !== end; k += step) list.push(new Date(Math.floor(k / 12), k % 12, 1));
    list.push(to);
    return list;
}

/** Time between two sheets: long skims go faster, so even a whole year takes about two seconds. */
export const skimPause = (count) => Math.round(Math.max(150, Math.min(260, 1900 / Math.max(1, count))));

const OFFSETS = [0, 0.12, 0.26, 0.42, 0.58, 0.74, 0.88, 1];
/** Degrees the whole sheet has turned at the rings, and how far its foot is bent beyond that. */
const HINGE = [0, 1, 6, 22, 50, 80, 100, 112];
const CURL = [0, 26, 66, 96, 98, 74, 44, 20];
const SHADE = [0, 0.1, 0.24, 0.42, 0.5, 0.42, 0.28, 0.14];
const FADE = [1, 1, 1, 1, 1, 0.9, 0.25, 0];

const round = (n) => Math.round(n * 100) / 100;

/** The foot of the sheet bends more than its middle: each strip's share of the curl. */
export function curlShare(index, count) {
    if (index < 1 || count < 2) return 0;
    const all = (count * (count - 1)) / 2;
    return index / all;
}

/** The shade deepens evenly down the whole sheet, so no seam shows where two strips meet. */
export function shadeSpan(index, count) {
    const at = (i) => round(0.12 + (0.78 * i) / count);
    return [at(index), at(index + 1)];
}

export function bendFrames(index, count) {
    const share = curlShare(index, count);
    return {
        turn: OFFSETS.map((offset, i) => ({ offset, transform: `rotateX(${round(index === 0 ? HINGE[i] : CURL[i] * share)}deg)` })),
        shade: OFFSETS.map((offset, i) => ({ offset, opacity: SHADE[i] })),
        fade: OFFSETS.map((offset, i) => ({ offset, opacity: FADE[i] })),
    };
}
