// features/homeHouse/rooms.mjs: who lives where in Home's village. Every teacher has a room of their own, every class
// a front door in its own colour in one of the village's houses. Pure.
export const hashOf = (text) => { let h = 2166136261; for (const c of String(text)) { h ^= c.codePointAt(0); h = Math.imul(h, 16777619); } return h >>> 0; };

/** The eight interiors (tools/home-art/roomset.py). */
export const ROOMS = Object.freeze(['hearth', 'library', 'garden', 'workshop', 'observatory', 'treehouse', 'music', 'ship']);
export const ROOM_LIGHTS = Object.freeze(['day', 'golden', 'night']);
/** width / height of the room's picture; the height of the eye and how far it stands from the wall, in the room's own units. */
export const ROOM_SHAPE = 2048 / 975;
const FAR = 17; const WIDE = 20.6; const EYE = 3.2; const SKYLINE = 0.325;
/** The front door in the picture of the cottage's front: its middle, width and height as shares of the picture's width. */
export const DOORWAY = Object.freeze({ x: 0.5, y: 0.394, w: 0.1619, h: 0.2421, shape: 1.6 });

/** Teachers in the order of their ids, each taking the first free room from their own place on: the same for everyone, and nobody shares while rooms are left. */
export function roomOf(teacher, teachers = []) {
    const all = [...new Set([...teachers, teacher].filter(Boolean))].sort(); const taken = new Set();
    for (const id of all) {
        if (taken.size === ROOMS.length) taken.clear();
        let k = hashOf(String(id)) % ROOMS.length; while (taken.has(k)) k = (k + 1) % ROOMS.length;
        taken.add(k); if (id === teacher) return ROOMS[k];
    }
    return ROOMS[0];
}
/** The front door's colour (0–5), always the same for a class. */
export const doorOf = (classId) => hashOf(`door ${classId}`) % 6;

/** The house of a class: where its sign hangs today; on another day one of the other houses, always the same one. */
export function houseOf(classId, lessons, count) {
    const own = lessons?.get?.(classId); if (own !== undefined) return own;
    const taken = new Set(lessons?.values?.() || []); const free = Array.from({ length: count }, (_, i) => i).filter((i) => !taken.has(i)); const from = free.length ? free : Array.from({ length: count }, (_, i) => i);
    return from[hashOf(String(classId)) % from.length];
}

/** The phone's picture shows fewer houses: a house beyond its edge is exchanged for one that can be seen, always the same one. */
export function houseInView(house, map) { if (map[house] && map[house].door[0] > 0 && map[house].door[0] < 100) return house; const seen = map.map((h, i) => i).filter((i) => map[i].door[0] > 0 && map[i].door[0] < 100); return seen[house % seen.length] ?? 0; }

/** A place on the floor (x across, d = steps from the wall) → { x, y, unit }: shares of the picture's width, and of its height for y; `unit` = one step's width there. */
export function onFloor(x, d) { const deep = FAR - d; const k = FAR / WIDE / deep; return { x: 0.5 + x * k, y: SKYLINE + EYE * k * ROOM_SHAPE, unit: k }; }
/** How many steps from the wall one stands whose feet are at this share of the picture's height. */
export const nearest = (y) => FAR - (EYE * FAR / WIDE * ROOM_SHAPE) / (y - SKYLINE);
/** Where on the floor a share of the picture's width lies, `d` steps from the wall. */
export const acrossAt = (share, d) => (share - 0.5) * (FAR - d) * WIDE / FAR;
