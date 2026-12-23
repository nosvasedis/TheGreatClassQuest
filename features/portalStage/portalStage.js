// features/portalStage/portalStage.js
// The stage the Portal scenes share: the sky of this hour, the floating isle with the great
// stone gate in this month's grass or snow, its swirl (veiled or open), the rune stones on the
// arch, the Guardian in the gateway and a sea of clouds. Pictures are drawn in code:
// portalPicture.js (gate, Guardian) and the map's own clouds and islands (questWorld/worldPainter.js).
// Sizes come from the owner of the stage: --gate (picture width) and --heart (the ring's height
// on the screen), both px. Styles: styles/portal_stage.css.
import '../../styles/portal_stage.css';
import { escapeHtml as esc } from '../../utils/html.mjs';
import { quietly } from '../../utils/runtimeMetrics.js';
import { PORTAL_SWIRL } from '../questArt/questCrests.mjs';
import { getSkyScene } from '../skyWeatherStage.js';
import { monthLookFor } from '../questWorld/monthLook.mjs';
import { RING, STAGE_CAMERA, plainRingSvg, runeSpots, stageLight } from './portalStageCore.mjs';

export const lightNow = (date = new Date()) => stageLight(date.getHours() + date.getMinutes() / 60, getSkyScene()?.light);
export const stillStage = () => Boolean(window.matchMedia?.('(prefers-reduced-motion: reduce)').matches);

/** Stars in a fixed pattern, so the sky never changes between two openings. */
function starsSvg(count, seed) {
    let s = seed;
    const rand = () => { s = (s * 9301 + 49297) % 233280; return s / 233280; };
    return `<svg viewBox="0 0 1600 900" preserveAspectRatio="xMidYMin slice" focusable="false">${Array.from({ length: count }, () => `<circle cx="${(rand() * 1600).toFixed(0)}" cy="${(rand() * 640).toFixed(0)}" r="${(0.7 + rand() ** 3 * 2.3).toFixed(1)}" opacity="${(0.45 + rand() * 0.55).toFixed(2)}"/>`).join('')}</svg>`;
}
export const starFieldHtml = () => `<span class="pt-stars">${starsSvg(90, 7)}</span><span class="pt-stars pt-stars--b">${starsSvg(46, 31)}</span>`;

const prop = (name) => `<img data-qw-prop="${name}" alt="" draggable="false" decoding="async">`;

/** Clouds along the foot of a scene, two rows. */
export const seaHtml = () => `<span class="pt-sea" aria-hidden="true"><i class="pt-sea__row">${prop('sky-sea-0')}${prop('sky-sea-0')}</i><i class="pt-sea__row pt-sea__row--near">${prop('sky-sea-1')}${prop('sky-sea-1')}</i></span>`;

export function runesHtml(runes) {
    const spots = runeSpots(runes.length);
    return runes.map((rune, i) => `<span class="pt-rune${rune.met ? ' is-met' : ''}" style="--i:${i};--x:${spots[i].x};--y:${spots[i].y}"><i class="fas ${esc(rune.icon)}" aria-hidden="true"></i></span>`).join('');
}

/**
 * @param {object} o
 * @param {string} o.light - lightNow()
 * @param {'full'|'lite'|'still'} o.tier
 * @param {object[]} [o.runes] - portalStoryCore rune views; the ones met glow once lit (.is-lit on the stage)
 * @param {boolean} [o.guardian] - the Guardian stands in the gateway
 * @param {boolean} [o.sea]
 */
export function stageHtml({ light, tier, runes = [], guardian = false, sea = true, small = false }) {
    return `
        <div class="pt-stage" data-light="${light}" data-tier="${tier}" aria-hidden="true"
             style="--ring:${RING.r.toFixed(4)};--ring-y:${(RING.y / STAGE_CAMERA.aspect).toFixed(4)}">
            <span class="pt-sky"></span>
            ${light === 'night' || light === 'twilight' ? starFieldHtml() : ''}
            <span class="pt-orb"></span>
            ${small ? '' : `<span class="pt-drift pt-drift--a">${prop('cloud-1')}</span><span class="pt-drift pt-drift--b">${prop('cloud-3')}</span>
            <span class="pt-isle pt-isle--l">${prop('sky-far')}</span><span class="pt-isle pt-isle--r">${prop('sky-north')}</span>`}
            <div class="pt-cam">
                <span class="pt-halo"></span>
                <span class="pt-rays"></span>
                <img class="pt-gate" data-pt-gate alt="" draggable="false">
                <span class="pt-heart">
                    <span class="pt-heart__plain" data-pt-plain hidden>${plainRingSvg()}</span>
                    <img class="pt-swirl" src="${PORTAL_SWIRL.open}" alt="" draggable="false" decoding="async">
                    <img class="pt-veil" src="${PORTAL_SWIRL.veiled}" alt="" draggable="false" decoding="async">
                    <span class="pt-heart__light"></span>
                    ${runesHtml(runes)}
                </span>
                ${guardian ? '<img class="pt-guardian" data-pt-guardian alt="" draggable="false">' : ''}
            </div>
            ${sea ? seaHtml() : ''}
        </div>`;
}

async function hang(img, picture) {
    const url = await picture;
    img.src = url;
    await img.decode?.().catch(() => {});
    img.classList.add('is-in');
}

/**
 * Gives a stage its pictures. Resolves when the gate stands (the clouds may come a moment
 * later), and always within `patience` ms: a slow laptop starts without waiting.
 */
export function dressStage(root, { light, date = new Date(), patience = 1800 } = {}) {
    const month = monthLookFor(date);
    const gate = root.querySelector('[data-pt-gate]');
    const plain = () => { const ring = root.querySelector('[data-pt-plain]'); if (ring) ring.hidden = false; };
    const pictures = import('./portalPicture.js').then(({ portalPicture, guardianPicture }) => {
        const guardian = root.querySelector('[data-pt-guardian]');
        return Promise.all([hang(gate, portalPicture(light, month)), guardian ? hang(guardian, guardianPicture(light)) : null]);
    }).catch((error) => { plain(); console.warn('The Portal is drawn plainly on this device:', error?.message || error); });
    pictures.then(() => import('../questWorld/worldPainter.js'))
        .then(({ dressProps }) => dressProps(root, month)).catch(quietly('features/portalStage/portalStage.js'));
    return Promise.race([pictures, new Promise((resolve) => { setTimeout(resolve, patience); })]);
}
