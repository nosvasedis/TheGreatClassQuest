// ui/quietDragonArt.js — the Quiet Dragon on its hoard, put together from finished pictures.
// The dragon, its gold and its eight treasures are sculpted and lit offline
// (tools/quiet-dragon-art/render.mjs) and saved as light layers in assets/quiet-dragon/; where each
// layer belongs is in ui/quietDragonLayers.mjs. Here they are only stacked: every moving part is its
// own picture turning about its own joint, so the stage animates with transform and opacity alone.
// Three poses share one body on one hoard: asleep (with an eye that can open), awake (rearing up,
// roaring or glaring) and pleased (when it gives its gift). styles/quiet_dragon_lair.css shows the
// pose that fits the stage's data-mood.
import { PLACES, ANCHORS, FRAME_RATIO } from './quietDragonLayers.mjs';
import { DRAGON_PICTURES } from './quietDragonPictures.js';

const pct = (v) => `${+v.toFixed(2)}%`;

/** One picture in its place; `joint` is the point it turns about (percent of the whole frame). */
function layer(name, cls = '', joint = null, attrs = '') {
    const [x, y, w, h] = PLACES[name];
    const turn = joint ? `;transform-origin:${pct(((joint[0] - x) / w) * 100)} ${pct(((joint[1] - y) / h) * 100)}` : '';
    return `<img class="qd-pic ${cls}" src="${DRAGON_PICTURES[name]}" alt="" draggable="false" decoding="sync" ${attrs} style="left:${pct(x)};top:${pct(y)};width:${pct(w)};height:${pct(h)}${turn}">`;
}

const spot = ([x, y]) => `left:${pct(x)};top:${pct(y)}`;

// Treasures behind the dragon first, then those in front of it, from the back to the front.
const BEHIND = [7, 2];
const IN_FRONT = [5, 1, 3, 4, 6, 8];
const treasure = (n) => {
    const [x, y, w, h] = PLACES[`treasure-${n}`];
    return `${layer(`treasure-${n}`, 'qd-treasure', null, `data-hoard="${n}"`)}<i class="qd-glint" style="left:${pct(x + w * 0.62)};top:${pct(y + h * 0.2)}"></i>`;
};

function pose(name, { heads, tail = false }) {
    const a = ANCHORS[name];
    return `
    <div class="qd-pose qd-pose--${name}">
        ${layer(`${name}-far-wing`, 'qd-farwing', a.farShoulder)}
        ${layer(`${name}-body`, 'qd-body', [58, 84])}
        ${tail ? layer(`${name}-tail`, 'qd-tailtip', a.tail) : ''}
        ${layer(`${name}-wing`, 'qd-wing', a.shoulder)}
        <div class="qd-head" style="transform-origin:${pct(a.neck[0])} ${pct(a.neck[1])}">${heads.map(([pic, cls]) => layer(pic, cls)).join('')}</div>
    </div>`;
}

/** The whole dragon on its hoard, with its breath, its snores and the eight treasures. */
export function quietDragonHtml({ label = 'The Quiet Dragon, asleep on its hoard' } = {}) {
    return `
    <div class="qd-dragon" role="img" aria-label="${label}" style="aspect-ratio:${FRAME_RATIO}">
        ${layer('pile-moon', 'qd-pile')}
        ${layer('pile-gold', 'qd-pile qd-pile--gold')}
        ${BEHIND.map(treasure).join('')}
        ${pose('sleep', { tail: true, heads: [['sleep-head', 'qd-face'], ['sleep-peek', 'qd-face qd-face--peek']] })}
        ${pose('awake', { heads: [['awake-stern', 'qd-face'], ['awake-head', 'qd-face qd-face--roar']] })}
        ${pose('pleased', { heads: [['pleased-head', 'qd-face'], ['pleased-blink', 'qd-face qd-face--blink']] })}
        ${IN_FRONT.map(treasure).join('')}
        <div class="qd-sparkle" aria-hidden="true">${'<i></i>'.repeat(7)}</div>
        <div class="qd-smoke" style="${spot(ANCHORS.sleep.nose)}" aria-hidden="true"><i></i><i></i><i></i></div>
        <div class="qd-snort" style="${spot(ANCHORS.awake.nose)}" aria-hidden="true"><i></i><i></i><i></i></div>
        <div class="qd-roar" style="${spot(ANCHORS.awake.mouth)}" aria-hidden="true"><i></i><i></i><i></i></div>
        <div class="qd-zzz" aria-hidden="true"><i>z</i><i>z</i><i>Z</i></div>
    </div>`;
}
