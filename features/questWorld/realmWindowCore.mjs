/**
 * Realm window maths (the Realm Overview and the Crystal Portal windows, ui/modals/realmWindow.js):
 * which part of the living map each window frames, and where the parties stand in it. Pure, in
 * world units (1600 × 900, worldGeometry.mjs). Tests: tests/realm-window.test.mjs.
 */
import { PORTAL, WORLD_H, WORLD_W, pointAtProgress } from './worldGeometry.mjs';

/** What must stay in sight for each place: its landmark and its stretch of road. */
export const REALM_VIEWS = Object.freeze({
    bronze: Object.freeze({ x: 40, y: 452, w: 640, h: 400 }),
    silver: Object.freeze({ x: 390, y: 6, w: 600, h: 400 }),
    gold: Object.freeze({ x: 850, y: 250, w: 600, h: 480 }),
    crystal: Object.freeze({ x: 1160, y: 16, w: 430, h: 330 }),
    portal: Object.freeze({ x: 1262, y: 10, w: 286, h: 236 })
});

/** The camera (scale and offset in px) that shows a place in a `width` × `height` frame, never past the map's edge. */
export function realmCamera(place, width, height) {
    const view = REALM_VIEWS[place] || REALM_VIEWS.bronze;
    const w = Math.max(1, width);
    const h = Math.max(1, height);
    const cover = Math.max(w / WORLD_W, h / WORLD_H);
    const scale = Math.max(cover, Math.min(w / view.w, h / view.h));
    const clamp = (value, min) => Math.min(0, Math.max(min, value));
    return {
        scale,
        x: clamp(w / 2 - (view.x + view.w / 2) * scale, w - WORLD_W * scale),
        y: clamp(h / 2 - (view.y + view.h / 2) * scale, h - WORLD_H * scale)
    };
}

/**
 * Where each party stands: on its true spot of the road, moved gently aside when
 * another party is already there. Parties at the Portal gather round it.
 * `gap` is the least distance between two medallions.
 */
export function placeParties(parties, gap = 86) {
    const atPortal = parties.filter((party) => party.progress >= 100);
    const placed = [];
    parties.forEach((party) => {
        if (party.progress >= 100) {
            const i = atPortal.indexOf(party);
            const angle = Math.PI * (0.5 + (atPortal.length > 1 ? (i / (atPortal.length - 1) - 0.5) * 1.1 : 0));
            placed.push({ id: party.id, x: PORTAL.x + Math.cos(angle) * 78, y: PORTAL.y + Math.sin(angle) * 74 });
            return;
        }
        const at = pointAtProgress(party.progress);
        // Try the road itself, then a step to either side, then further out.
        const steps = [0, 1, -1, 2, -2, 3, -3, 4, -4];
        const spot = steps
            .map((step) => ({ x: at.x + at.normalX * step * gap, y: at.y + at.normalY * step * gap }))
            .find((p) => placed.every((q) => Math.hypot(p.x - q.x, p.y - q.y) >= gap * 0.96)) || at;
        placed.push({ id: party.id, x: spot.x, y: spot.y });
    });
    return placed;
}
