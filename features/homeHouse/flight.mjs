// features/homeHouse/flight.mjs: the camera's way from the village into a class's house, as one number `u`:
// 0 = the whole village, 1 = inside the room. For every `u` it says where the four pictures are: the village (it grows
// about the class's own door), the front of the house (it melts in when the door is near), the door itself (it swings
// open) and the room behind it. Only transforms and opacity. Pure; features/homeHouse/house.js plays it.
import { DOORWAY, ROOM_SHAPE } from './rooms.mjs';

const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const ramp = (v, a, b) => { const k = clamp((v - a) / (b - a)); return k * k * (3 - 2 * k); };
/** The front of the house at the village's own size, as a share of the scene's width: its doorway is just as wide as the painted door. The phone sees the houses from nearer by. */
export const FRONT = Object.freeze({ wide: 0.074, tall: 0.155 });

/**
 * `door` = the class's door on the screen, `view` = { width, height } of the scene, `land` = the village's picture
 * { left, top, width, height, kind }, all in the scene's pixels. Returns `pose(u)`.
 */
export function flightTo({ door, view, land }) {
    const middle = [view.width * 0.5, view.height * 0.56];
    // The edges of the painted village never come into view: the door moves to the middle only as fast as it grows.
    const slack = (at, goal, from, to) => (goal > at ? (goal - at) / Math.max(1, at - from) : (at - goal) / Math.max(1, to - at));
    const need = Math.max(0.35, slack(door[0], middle[0], land.left, land.left + land.width), door[1] < middle[1] ? 0 : slack(door[1], middle[1], land.top, land.top + land.height));
    const front = view.width; const frontHigh = front / DOORWAY.shape; const F = FRONT[land.kind] || FRONT.wide;
    // How far the camera comes: the doorway has then left the screen on every side, also on a tall one.
    const NEAR = Math.log(118 * Math.max(1, 0.8 * view.height / frontHigh) * FRONT.wide / F);
    // The room behind a doorway of size 1; on a tall screen the room's picture is much wider than the screen.
    const ratio = Math.min(1, front / ROOM_SHAPE / view.height); const full = 1.45 / ratio;
    return (u) => {
        const z = clamp(u) * NEAR; const k = Math.exp(z); const near = 1 - (1 - clamp((k - 1) / need / 3)) ** 3;
        const at = [door[0] + (middle[0] - door[0]) * near, door[1] + (middle[1] - door[1]) * near];
        const s = F * k; const room = s > full ? 0.8 + 0.2 * ramp(z, Math.log(full / F), Math.log(Math.max(5.6, full * 1.6) / F)) : Math.max(0.24 * ratio, 0.55 * ratio * s);
        // The middle of the doorway stands where the painted door is; the room's own middle glides home.
        const home = ramp(z, Math.log(0.6 / F), NEAR);
        return {
            village: { x: at[0] - door[0] * k, y: at[1] - door[1] * k, k: Math.min(k, 60), shown: s < Math.max(2.6, 1.7 * view.height / frontHigh) },
            front: { x: at[0] - front * s * DOORWAY.x, y: at[1] - frontHigh * s * DOORWAY.y * DOORWAY.shape, k: s, opacity: ramp(k, 3.4, 6.6) },
            under: at[1] + frontHigh * s * (1 - DOORWAY.y * DOORWAY.shape) * 0.82 > view.height ? 1 : 0,
            leaf: 86 * ramp(z, Math.log(5.7), Math.log(Math.max(1.75 / F, 17))),
            room: { x: at[0] * (1 - home) + view.width * 0.5 * home, y: at[1] * (1 - home) + view.height * 0.5 * home, k: room, opacity: ramp(k, 5.4, 6.6) }
        };
    };
}

const ease = (v) => (v < 0.5 ? 4 * v ** 3 : 1 - (2 - 2 * v) ** 3 / 2);
/** A soft start and a soft arrival, quick in between. */
export const flightEase = (v) => ease(clamp(v)) * 0.55 + clamp(v) * 0.45 * (clamp(v) * (2 - clamp(v)) * 0.5 + 0.5);
export const FLIGHT_MS = Object.freeze({ in: 1750, out: 1150, over: 2300 });
/** How far out the camera comes on the way from one house to another. */
export const OVER = 0.12;

/** The whole way as `count` moments: [{ offset, u, leg }]; `leg` 0 = about the first door, 1 = about the second. */
export function flightPlan(kind, count = 48) {
    return Array.from({ length: count + 1 }, (_, i) => {
        const offset = i / count;
        if (kind === 'in') return { offset, u: flightEase(offset), leg: 1 };
        if (kind === 'out') return { offset, u: 1 - flightEase(offset), leg: 0 };
        const half = 0.42; return offset < half ? { offset, u: 1 - (1 - OVER) * flightEase(offset / half), leg: 0 } : { offset, u: OVER + (1 - OVER) * flightEase((offset - half) / (1 - half)), leg: 1 };
    });
}
