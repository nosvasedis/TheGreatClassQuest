// ui/motionCore.mjs
// Pure maths for the app's shared motion (no DOM, no state).
//   modalOrigin   a window grows out of the button that was pressed (ui/windowMotion.js)
//   tabDirection  a tab's cloud comes from its own side of the bottom bar (ui/tabs/navigation.js)

/** Older presses do not count: the window was opened by something else (a timer, the Wand, a key). */
export const PRESS_FRESH_MS = 2500;
/** Where a window comes from when there was no press: a short, straight lift. */
export const DEFAULT_ORIGIN = Object.freeze({ x: 0, y: 18 });

const clamp = (value, max) => Math.max(-max, Math.min(max, value));

/**
 * How far (px) from the middle of the screen the press was: there a window starts, small, and there it goes back.
 * @param {{x:number,y:number,at:number}|null} press  Last pointer press, viewport pixels.
 * @param {{width:number,height:number}} viewport
 * @param {number} now  Same clock as press.at.
 */
export function modalOrigin(press, viewport, now) {
    if (!press || !(viewport?.width > 0) || !(viewport?.height > 0)) return { ...DEFAULT_ORIGIN };
    const age = now - press.at;
    if (!(age >= 0 && age <= PRESS_FRESH_MS)) return { ...DEFAULT_ORIGIN };
    const halfW = viewport.width / 2;
    const halfH = viewport.height / 2;
    if (!Number.isFinite(press.x) || !Number.isFinite(press.y)) return { ...DEFAULT_ORIGIN };
    return { x: Math.round(clamp(press.x - halfW, halfW)), y: Math.round(clamp(press.y - halfH, halfH)) };
}

/** 1 = the new tab sits further right on the bar, -1 = further left, 0 = no order between them. */
export function tabDirection(order, fromId, toId) {
    const from = order.indexOf(fromId);
    const to = order.indexOf(toId);
    if (from < 0 || to < 0) return 0;
    return Math.sign(to - from);
}
