// features/homeHouse/portraits.mjs: where the children stand who have a portrait but no Living Hero (yet). Each is a
// framed picture on a slim golden stand: still and silent, never a made-up hero. Alone they fill the room like a class
// photo; beside Living Heroes they stand at both sides, and the floor between them is the heroes'. On the phone the
// room is narrow and the wall is free (`room.open` = its height above the heroes' heads): there they stand behind the heroes and look over their heads. Pure.
import { TALL } from './housePlay.mjs';
import { onFloor, ROOM_SHAPE } from './rooms.mjs';

const PITCH = 1.12; const LINE = 1.26;
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
/** Rows from the front to the back; the front one is never the shorter. */
const rowsOf = (n, rows) => Array.from({ length: rows }, (_, r) => Math.floor(n / rows) + (r < n % rows ? 1 : 0));
/** How many frames wide a group is; rows behind look out between two in front. */
const wideOf = (list) => Math.max(...list.map((n, r) => n + (r % 2 && n === list[0] ? 0.5 : 0)), 0);

/**
 * `many` portraits and `living` heroes in `room` ({ back, near, front, open? }, house.js) →
 * { floor: the heroes' room, size, stands: [{ x, y, foot, row }] }: x, y = the middle of the frame, foot = where its stand
 * meets the floor, size = across the frame; all of them shares of the picture's WIDTH.
 */
export function standPortraits(many, living, room) {
    if (!many) return { floor: room, size: 0, stands: [] };
    const { front } = room; const feet = (d) => { const p = onFloor(0, d); return p.y / ROOM_SHAPE; }; const unit = onFloor(0, front).unit; const far = onFloor(0, front - 1.35).unit;
    const left = Math.max(room.back[0], room.near[0]); const right = Math.min(room.back[1], room.near[1]); const wide = right - left; const low = feet(front); const high = low - (feet(front - 1.35) - TALL * far);
    const behind = Boolean(living && room.open); const sides = living && !behind;
    const groups = sides ? [Math.ceil(many / 2), Math.floor(many / 2)].filter(Boolean) : [many]; const share = sides ? clamp(many / (many + living), 0.22, 0.6) * wide : wide;
    let best = null;
    for (let rows = 1; rows <= Math.min(room.open && !living ? 5 : 3, groups[0]); rows += 1) {
        const post = unit * (rows === 1 ? 0.5 : 0.2); const lists = groups.map((n) => rowsOf(n, Math.min(rows, n))); const across = lists.reduce((sum, l) => sum + wideOf(l), 0);
        const size = Math.min(share / (across * PITCH), ((behind ? room.open : high + (living ? 0 : room.open || 0)) - (behind ? 0 : post)) / ((behind ? 1.24 : 1) + (rows - 1) * LINE), unit * (living ? 1.05 : 1.5));
        if (!best || size > best.size * 1.04) best = { size, post, lists };
    }
    const { size, post, lists } = best; const step = size * PITCH; const stands = []; const used = lists.map((l) => wideOf(l) * step);
    lists.forEach((list, g) => {
        const from = !sides ? (left + right - used[g]) / 2 : g ? right - used[g] : left;
        [...list.keys()].reverse().forEach((r) => {
            const n = list[r]; const spare = used[g] - n * step; const begin = from + (n === list[0] && list.length > 1 ? (r % 2 ? spare : 0) : spare / 2);
            for (let i = 0; i < n; i += 1) stands.push({ x: begin + (i + 0.5) * step, y: (behind ? low - high - size * 0.2 : low - post) - size / 2 - r * size * LINE, foot: feet(front - (behind ? 3 : r * 0.9)), row: r });
        });
    });
    if (!sides) return { floor: room, size, stands };
    const gap = size * 0.2; const from = left + used[0] + gap; const till = right - (used[1] ? used[1] + gap : 0);
    return { size, stands, floor: { ...room, back: [Math.max(room.back[0], from), Math.min(room.back[1], till)], near: [Math.max(room.near[0], from), Math.min(room.near[1], till)] } };
}
