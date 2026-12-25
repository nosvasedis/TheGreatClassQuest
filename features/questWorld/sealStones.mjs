// features/questWorld/sealStones.mjs
// The waymarkers of the class on the Team Quest map: a small wooden one stands beside the road wherever one of
// its heroes pressed a Hero Seal this month, the seal set in its face. They lie under the parties and stay out of
// the way of a race; pressing one opens the class's own page of seals (features/sealScene.js).
// `stones` is sealStones() from features/sealRoadCore.mjs. Pure markup. Styles: styles/seal_stones.css.

import { escapeHtml as esc } from '../../utils/html.mjs';
import { firstNameOf, getSeal, sealArtHtml, sealDateLabel } from '../heroSealsCore.mjs';
import { WORLD_H, WORLD_W, pointAtProgress } from './worldGeometry.mjs';

/** How far off the middle of the road a stone stands, in world units. */
const BESIDE = 44;
const SHOWN = 4;
/** How much room a party, and another marker, keeps around itself, in world units. */
const PARTY_ROOM = 92;
/** The seal hangs this high above the foot of its marker. */
const HEAD = 38;
const MARKER_ROOM = 62;

/** Beside the road, on the side nearer to the eye, and always well inside the picture. */
export function stoneSpot(at) {
    const { x, y, normalX, normalY } = pointAtProgress(Math.min(98, Math.max(2, at)));
    const side = normalY >= 0 ? 1 : -1;
    return {
        x: Math.min(WORLD_W - 60, Math.max(60, x + normalX * side * BESIDE)),
        y: Math.min(WORLD_H - 60, Math.max(70, y + normalY * side * BESIDE))
    };
}

/**
 * Where every marker stands: where its seals were pressed, or the nearest free place along the road when a
 * party is standing there. `parties` = how far each party on the road is (%).
 */
export function standClear(stones, parties = []) {
    const taken = parties.map((at) => ({ ...pointAtProgress(Math.min(100, Math.max(0, at))), up: HEAD, room: PARTY_ROOM }));
    return stones.map((stone) => {
        const home = Math.min(98, Math.max(2, stone.at));
        let spot = stoneSpot(home);
        for (let off = 0; off <= 12; off += 0.5) {
            const free = [home - off, home + off].filter((at) => at >= 2 && at <= 98).map(stoneSpot)
                .find((p) => taken.every((t) => Math.hypot(t.x - p.x, t.y + (t.up || 0) - p.y) >= t.room));
            if (free) { spot = free; break; }
        }
        taken.push({ ...spot, room: MARKER_ROOM });
        return spot;
    });
}

const keyOf = (stone) => stone.seals.map((s) => `${s.studentId}.${s.sealId}`).join(' ');

/** `before` = the seals already standing when the map was last drawn; only news is pressed in front of the class. `parties`: see standClear(). */
export function sealStonesHtml(stones = [], { classId = '', before = null, parties = [] } = {}) {
    const spots = standClear(stones, parties);
    return stones.map((stone, i) => {
        const { x, y } = spots[i];
        const fresh = before && stone.seals.some((s) => !before.has(`${s.studentId}.${s.sealId}`));
        const lines = stone.seals.slice(0, SHOWN);
        const place = `${x > WORLD_W * 0.8 ? ' is-left' : x < WORLD_W * 0.2 ? ' is-right' : ''}${y < WORLD_H * 0.3 ? ' is-below' : ''}`;
        return `
        <button type="button" class="tq-wax${fresh ? ' is-new' : ''}" data-class-seals="${esc(classId)}" data-seal-keys="${esc(keyOf(stone))}"
                style="left:${((x / WORLD_W) * 100).toFixed(3)}%;top:${((y / WORLD_H) * 100).toFixed(3)}%;--i:${Math.min(i, 12)}"
                aria-label="Hero Seals pressed here: ${esc(stone.seals.map((s) => `${firstNameOf(s.name)}, ${getSeal(s.sealId).name}`).join('; '))}">
            <span class="tq-wax__post" aria-hidden="true"></span>
            <span class="tq-wax__seal" aria-hidden="true">${sealArtHtml(stone.top.sealId, { size: 34 })}</span>
            ${stone.seals.length > 1 ? `<span class="tq-wax__count" aria-hidden="true">${stone.seals.length}</span>` : ''}
            <span class="tq-wax__tip${place}" aria-hidden="true">
                ${lines.map((s) => `<span>${sealArtHtml(s.sealId, { size: 34 })}<span><b>${esc(firstNameOf(s.name))}</b> ${esc(getSeal(s.sealId).name)}<small>${esc(sealDateLabel(s.date))}</small></span></span>`).join('')}
                ${stone.seals.length > SHOWN ? `<span class="tq-wax__more">and ${stone.seals.length - SHOWN} more</span>` : ''}
            </span>
        </button>`;
    }).join('');
}
