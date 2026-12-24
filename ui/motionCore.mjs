// ui/motionCore.mjs
// Pure maths for the app's shared motion (no DOM, no state).
//   modalOrigin   a window opens from the side the teacher pressed (ui/modals/base.js)
//   tabDirection  a tab's cloud comes from its own side of the bottom bar (ui/tabs/navigation.js)

/** Older presses do not count: the window was opened by something else (a timer, the Wand, a key). */
export const PRESS_FRESH_MS = 900;
const MAX_X = 56;
const MAX_Y = 44;
/** Where a window comes from when there was no press: a short, straight lift. */
export const DEFAULT_ORIGIN = Object.freeze({ x: 0, y: 18 });

const clamp = (value, max) => Math.max(-max, Math.min(max, value));

/**
 * How far (px) from its resting place a window starts, leaning towards the press.
 * @param {{x:number,y:number,at:number}|null} press  Last pointer press, viewport pixels.
 * @param {{width:number,height:number}} viewport
 * @param {number} now  Same clock as press.at.
 */
export function modalOrigin(press, viewport, now) {
    if (!press || !(viewport?.width > 0) || !(viewport?.height > 0)) return { ...DEFAULT_ORIGIN };
    const age = now - press.at;
    if (!(age >= 0 && age <= PRESS_FRESH_MS)) return { ...DEFAULT_ORIGIN };
    const x = ((press.x / viewport.width) - 0.5) * 2 * MAX_X;
    const y = ((press.y / viewport.height) - 0.5) * 2 * MAX_Y;
    if (!Number.isFinite(x) || !Number.isFinite(y)) return { ...DEFAULT_ORIGIN };
    return { x: Math.round(clamp(x, MAX_X)), y: Math.round(clamp(y, MAX_Y)) };
}

/** 1 = the new tab sits further right on the bar, -1 = further left, 0 = no order between them. */
export function tabDirection(order, fromId, toId) {
    const from = order.indexOf(fromId);
    const to = order.indexOf(toId);
    if (from < 0 || to < 0) return 0;
    return Math.sign(to - from);
}
