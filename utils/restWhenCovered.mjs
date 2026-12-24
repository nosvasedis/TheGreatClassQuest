/**
 * A tab's idle motion (torch flames, floating motes, a breathing glow) rests while a window lies
 * over it: nobody sees it, and a weak computer needs that time for the window. Once a second one
 * cheap look decides it, whatever window it is, so no window has to announce itself.
 * The sheet pauses everything under `.is-resting` (styles/guild_hall.css, adventure_diary.css).
 */

/** Where to look: three spots down the middle of the part of the tab that is on screen. */
export function lookPoints(rect, width, height) {
    const left = Math.max(0, rect.left);
    const right = Math.min(width, rect.right);
    const top = Math.max(0, rect.top);
    const bottom = Math.min(height, rect.bottom);
    if (right - left < 2 || bottom - top < 2) return [];
    const x = (left + right) / 2;
    return [0.3, 0.5, 0.7].map((f) => [x, top + (bottom - top) * f]);
}

/** Covered when no spot shows the tab itself. Out of view counts as covered too. */
export function isCovered(root, doc = document, win = window) {
    if (doc.hidden) return true;
    const points = lookPoints(root.getBoundingClientRect(), win.innerWidth, win.innerHeight);
    return !points.some(([x, y]) => root.contains(doc.elementFromPoint(x, y)));
}

const watched = new Set();
let timer = 0;

function look() {
    for (const root of watched) {
        if (!root.isConnected) { watched.delete(root); continue; }
        if (document.hidden || root.classList.contains('hidden')) continue;
        root.classList.toggle('is-resting', isCovered(root));
    }
    if (!watched.size) { clearInterval(timer); timer = 0; }
}

/** Watch a tab (safe to call on every render). */
export function restWhenCovered(root) {
    if (!root || watched.has(root)) return;
    watched.add(root);
    if (!timer) timer = setInterval(look, 1000);
}
