// features/questRemote/remoteLand.js — the painted village behind the Quest Remote, on the phone and on
// the projector: the same picture Home shows at this hour, in this month and this weather.
// landHtml() is the layer (pure markup); dressLand() tells its element which pictures to hang, as CSS
// variables, so a redraw of the screen never loads or fades anything twice. Styles: quest_remote_kit.css.
import '../../styles/quest_remote_kit.css';
import { villagePicture } from '../homeVillage.mjs';
import { villageSrc } from '../homeVillageArt.js';
import { VILLAGE_GROUND } from '../homeVillageGround.mjs';

const SNOWY = /^(december|january|february)/;

/**
 * Hangs the village of the moment on `root`. `light` holds an hour still ('night' for Survivor, the
 * curtain…); without it the live sky decides (html[data-wx-light|tone], features/skyWeatherStage.js).
 */
export function dressLand(root, { light = '', view = 'wide', now = new Date() } = {}) {
    if (!root) return;
    const sky = document.documentElement.dataset;
    const name = villagePicture(now.getMonth(), light || sky.wxLight || 'day', sky.wxTone || 'fair');
    const hung = `${view}/${name}/${light}`;
    if (root.dataset.land === hung) return;
    root.dataset.land = hung;
    root.dataset.landLight = light || sky.wxLight || 'day';
    root.dataset.landSeason = SNOWY.test(name) ? 'snow' : 'green';
    root.style.setProperty('--qk-land', `url("${villageSrc(view, name)}")`);
    root.style.setProperty('--qk-meadow', `url("${villageSrc('glade', name)}")`);
    root.style.setProperty('--qk-foot', `url("${villageSrc('foot', name)}")`);
    root.style.setProperty('--qk-ground', VILLAGE_GROUND[name] || '#a9c62d');
}
