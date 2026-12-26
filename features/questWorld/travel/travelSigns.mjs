/**
 * Where the milestones' signs hang in the view of the whole race and of the whole sky: beside their own place, and never over the road.
 * Also kept free: the classes, the other signs, the header and the buttons. Everything in screen pixels. Pure.
 */

/** The side each likes best: [across, down], from the middle of its place, in shares of the place plus the sign. */
const LIKES = { bronze: [0, -1], silver: [-1, -0.1], gold: [0, -1], crystal: [1, 0.3], portal: [0, -1] };
/** Where some must hang whatever else happens: the Portal's over its ring, the Crystal Realm's right of the stair, the Citadel's by its castle,
 * Silver Peaks' left of the gate's towers, which stay in sight. */
const MUST = { silver: (m, dx) => dx + m.w / 2 <= -m.rx * 0.6, portal: (m, dx, dy) => dy <= -m.ry * 0.5 && Math.abs(dx) < m.w * 0.4, crystal: (m, dx) => dx > m.rx * 0.2, gold: (m, dx) => Math.abs(dx) < m.rx };
const ROAD_AIR = 10; const AIR = 6;

const over = (a, b, air) => Math.max(0, Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x) + air) * Math.max(0, Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y) + air);

/** How many points of the road lie under a sign. */
export function roadUnder(box, road, air = ROAD_AIR) {
    const x0 = box.x - air; const x1 = box.x + box.w + air; const y0 = box.y - air; const y1 = box.y + box.h + air; let n = 0;
    for (let i = 0; i < road.length; i += 1) { const p = road[i]; if (p[0] > x0 && p[0] < x1 && p[1] > y0 && p[1] < y1) n += 1; }
    return n;
}

/**
 * `marks`: { id, x, y, rx, ry, w, h } with the size of the sign; `road`: [x, y] close together; `taken`: boxes of the classes and,
 * marked `solid`, of whatever must stay in sight; `room`: { left, top, right, bottom }; `held`: the last answer, kept while it is
 * as good. Gives { id: [dx, dy] }, the middle of the sign from the middle of its place.
 */
export function placeSigns({ marks, road, taken = [], room, held = {} }) {
    const boxAt = (m, [dx, dy]) => ({ x: m.x + dx - m.w / 2, y: m.y + dy - m.h / 2, w: m.w, h: m.h });
    // What a spot costs by itself is summed once; only the signs' own quarrels are settled round by round.
    const choices = marks.map((m) => {
        const like = LIKES[m.id] || [0, 1]; const home = [like[0] * (m.rx * 0.8 + m.w / 2), like[1] * (m.ry * 0.8 + m.h / 2)]; const spots = held[m.id] ? [held[m.id], home] : [home];
        const wide = m.rx * 1.5 + m.w / 2; const high = m.ry * 1.5 + m.h; for (let dy = -high; dy <= high; dy += 15) for (let dx = -wide; dx <= wide; dx += 18) spots.push([dx, dy]);
        return spots.map((at, i) => {
            const box = boxAt(m, at); const cx = box.x + m.w / 2; const cy = box.y + m.h / 2;
            const outside = Math.max(0, room.left - box.x) + Math.max(0, box.x + box.w - room.right) + Math.max(0, room.top - box.y) + Math.max(0, box.y + box.h - room.bottom);
            const cost = roadUnder(box, road) * 400 + (MUST[m.id]?.(m, ...at) === false ? 2500 : 0) + outside * 400 + taken.reduce((sum, b) => sum + over(box, b, AIR) * (b.solid ? 4 : 2.5), 0)
                + marks.reduce((sum, o) => sum + (o !== m && Math.hypot((cx - o.x) / o.rx, (cy - o.y) / o.ry) < 1 ? 400 : 0), 0)
                // Rather over the edge of its own place than far from it, but not across its middle.
                + Math.max(0, 1 - Math.hypot(at[0] / m.rx, at[1] / m.ry)) * 110
                + Math.hypot(at[0] - home[0], at[1] - home[1]) * 0.6 + Math.hypot(at[0], at[1] * 1.3) * 0.8 - (held[m.id] && i === 0 ? 40 : 0);
            return { at, box, cost };
        }).sort((a, b) => a.cost - b.cost).slice(0, 260);
    });
    // Whatever crowds them, the Portal's sign stays higher than the Crystal Realm's, as on the road.
    const portal = marks.findIndex((m) => m.id === 'portal'); const crystal = marks.findIndex((m) => m.id === 'crystal');
    const upsideDown = (i, a, j, b) => ((i === portal && j === crystal && a.y > b.y) || (i === crystal && j === portal && b.y > a.y) ? 900 : 0);
    const hung = choices.map((list) => list[0]);
    for (let round = 0; round < 4; round += 1) choices.forEach((list, i) => {
        const cost = (c) => c.cost + hung.reduce((sum, o, j) => sum + (j === i ? 0 : over(c.box, o.box, AIR) * 4 + upsideDown(i, c.box, j, o.box)), 0);
        hung[i] = list.reduce((best, c) => (cost(c) < cost(best) ? c : best), hung[i]);
    });
    return Object.fromEntries(marks.map((m, i) => [m.id, hung[i].at.map(Math.round)]));
}
