// features/questRemote/remoteLandView.mjs — the markup of the painted land behind the Quest Remote
// (pure strings; remoteLand.js#dressLand hangs the pictures, styles/quest_remote_kit.css places them).
import { VILLAGE_MAP } from '../homeVillageMap.mjs';

/** Chimneys that smoke, as places in the wide picture. */
const CHIMNEYS = [1, 2, 3, 5].map((i) => VILLAGE_MAP.wide[i]?.chimney).filter(Boolean);

/** Sky, clouds, the village on its meadow, smoke, and what drifts in the air (snow or fireflies). */
export function landHtml({ lite = false, smoke = true } = {}) {
    const plumes = lite || !smoke ? '' : CHIMNEYS.map(([x, y], i) => `<span class="qk-smoke" style="left:${x}%;top:${y}%;--i:${i}"><i></i><i></i></span>`).join('');
    return `<div class="qk-land" aria-hidden="true">
        <span class="qk-land__stars"></span><span class="qk-land__sun"></span>
        <span class="qk-cloud qk-cloud--1"></span><span class="qk-cloud qk-cloud--2"></span>${lite ? '' : '<span class="qk-cloud qk-cloud--3"></span>'}
        <div class="qk-land__pan"><span class="qk-land__village"></span><span class="qk-land__meadow"></span>${plumes}</div>
        ${lite ? '' : `<span class="qk-air">${'<i></i>'.repeat(10)}</span>`}
    </div>`;
}
