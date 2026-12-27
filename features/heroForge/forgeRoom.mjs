// features/heroForge/forgeRoom.mjs: the dressing room the Hero Maker, the Class Portrait and the Mirror share: a silk
// valance across the top, like the tabs' headers, and behind everything the soft light of the hero's own world.
// Pure markup, and one small painter for the light (styles/hero_room.css).
import { clothPath, hemPath, SWAGS } from '../../ui/tabs/valance.mjs';

const svg = (shape, cls, inner) => `<svg class="hfr-${cls} hfr-${cls}--${shape}" viewBox="0 0 1000 100" preserveAspectRatio="none" aria-hidden="true" focusable="false">${inner}</svg>`;
const cloth = Object.keys(SWAGS).map((shape) => `${svg(shape, 'cloth', `<defs><linearGradient id="hfr-${shape}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#4a35a8"/><stop offset=".6" stop-color="#7a58d8"/><stop offset="1" stop-color="#9a78ee"/></linearGradient></defs><path d="${clothPath(shape, 7)}" fill="#24165e" fill-opacity=".34"/><path d="${clothPath(shape)}" fill="url(#hfr-${shape})"/>`)}<span class="hfr-silk hfr-silk--${shape}"></span>${svg(shape, 'braid', `<path class="hfr-gold" d="${hemPath(shape)}"/><path class="hfr-gleam" d="${hemPath(shape)}"/>`)}`).join('');
const STAR = 'M16 2.500 20 11.300 29.600 12.400 22.500 18.900 24.400 28.400 16 23.700 7.600 28.400 9.500 18.900 2.400 12.400 12 11.300Z';
const star = (side) => `<svg class="hfr-star hfr-star--${side}" viewBox="0 0 32 32" aria-hidden="true" focusable="false"><path d="${STAR}" fill="#f2ab25"/><path d="M16 2.500 20 11.300 16 16.500 12 11.300ZM29.600 12.400 22.500 18.900 16 16.500 20 11.300ZM2.400 12.400 12 11.300 16 16.500 9.500 18.900Z" fill="#ffe08a"/><path d="M16 2.500 16 16.500 12 11.300Z" fill="#fff6cf"/></svg>`;

/** The light behind the room. It is there before anything else, so the window never opens empty. */
export const roomLightHtml = () => '<div class="hfr-light" aria-hidden="true"></div>';
/** @param {{ id:string, title:string, sub?:string, door?:string, close:string }} o title and sub are ready HTML; door and close are buttons */
export const roomTopHtml = ({ id, title, sub = '', door = '', close }) => `<header class="hfr-top"><div class="hfr-valance" aria-hidden="true">${cloth}${star('left')}${star('right')}</div>
            <div class="hfr-door">${door}</div><div class="hfr-title"><h2 id="${id}">${title}</h2>${sub ? `<p>${sub}</p>` : ''}</div><div class="hfr-close">${close}</div></header>`;

/** Paints the world's picture very small and lets it grow soft: a blur that costs nothing while it is shown. */
export function lightRoom(box, src) {
    if (!box || box.dataset.src === src) return; box.dataset.src = src; const im = new Image(); im.src = src;
    im.decode().then(() => {
        if (box.dataset.src !== src) return; const tiny = document.createElement('canvas'); tiny.width = 12; tiny.height = 8; const t = tiny.getContext('2d'); t.imageSmoothingQuality = 'high'; t.drawImage(im, 0, im.naturalHeight * 0.12, im.naturalWidth, im.naturalHeight * 0.66, 0, 0, 12, 8);
        const cv = document.createElement('canvas'); cv.width = 192; cv.height = 128; const g = cv.getContext('2d'); g.imageSmoothingQuality = 'high'; g.filter = 'blur(6px)'; g.drawImage(tiny, -10, -7, 212, 142); cv.className = 'is-new'; box.append(cv); setTimeout(() => [...box.children].forEach((c) => c !== cv && c.remove()), 700);
    }).catch(() => {});
}
