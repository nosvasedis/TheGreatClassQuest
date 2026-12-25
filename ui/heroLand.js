// ui/heroLand.js: the village of this month and hour, far behind the Hero Tree (styles/hero_tree.css, .htr-land).
import { quietly } from '../utils/runtimeMetrics.js';

/** Paints it into `land`; until it comes (or without it) the plain sky of the stylesheet stands alone. */
export function paintHeroLand(land) {
    if (!land) return;
    import('./core/avatar.js').then((m) => m.loadLandNow()).then(({ src, light, snow, clouds }) => {
        land.dataset.light = light;
        land.toggleAttribute('data-snow', Boolean(snow));
        land.innerHTML = `${(clouds || []).slice(0, 2).map((c, i) => `<img class="htr-cloud htr-cloud--${i + 1}" src="${c}" alt="">`).join('')}<img class="htr-land__pic" src="${src}" alt="">`;
    }).catch(quietly('hero land'));
}
