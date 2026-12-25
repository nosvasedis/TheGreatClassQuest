// ui/ceremonyArt.js — the ceremonies' sculpted scenery: loads the pictures of
// assets/ceremony/art (rendered by tools/ceremony-art), decodes them before they are needed
// and paints the arena once in the month's own light. After that nothing is redrawn: scenes
// only fade and slide finished pictures, which weak classroom PCs do without effort.

import { arenaLight, arenaPaintWidth, flameTable } from '../utils/ceremonyArtCore.mjs';

const art = (name) => new URL(`../assets/ceremony/art/${name}.webp`, import.meta.url).href;
const pictures = new Map();

/** Loads and decodes one picture; the promise resolves to the image, or null when it cannot load. */
export function ceremonyPicture(name) {
    if (!pictures.has(name)) {
        const img = new Image();
        img.decoding = 'async';
        img.src = art(name);
        const ready = img.decode().then(() => img, () => { pictures.delete(name); return null; });
        pictures.set(name, ready);
    }
    return pictures.get(name);
}

const PROPS = {
    arena: ['laurel-gold', 'laurel-silver', 'shield-gold', 'seal', 'bowl', 'crown', 'coin-gold', 'coin-silver', 'coin-bronze', 'swords',
        'step-1', 'step-2', 'step-3', 'light-beam', 'light-beam-violet', 'light-rays-gold', 'light-rays-silver', 'light-rays-bronze',
        'light-rays-violet', 'shield-silver', 'shield-bronze', 'shield-steel', 'shield-mystery'],
    garden: ['garden-hills-day', 'garden-arch', 'garden-door', 'garden-bed', 'garden-mound', 'garden-pot', 'garden-pot-gold', 'garden-can', 'garden-leaf',
        'garden-petal-rose', 'garden-petal-sun', 'garden-petal-lilac', 'garden-petal-peach', 'garden-petal-sky', 'garden-petal-poppy',
        'garden-petal-mint', 'garden-petal-gold', 'garden-hills-dusk', 'crown', 'light-rays-gold'],
    grand: ['castle-sunset', 'castle-night', 'lantern', 'crown', 'laurel-gold', 'coin-gold', 'coin-silver', 'coin-bronze', 'light-beam', 'light-rays-gold']
};

/** Fetch a ceremony's pictures in the order they are first seen (two at a time, never a burst). */
export function preloadCeremonyArt(kind) {
    const list = PROPS[kind] || [];
    let i = 0;
    const next = async () => { while (i < list.length) { const name = list[i]; i += 1; await ceremonyPicture(name); } };
    return Promise.all([next(), next()]);
}

const pause = () => new Promise((resolve) => { setTimeout(resolve, 16); });

/** Paints one layer of the arena: its moonlit picture in one colour plus its torchlit one in another. */
function paintLayer(canvas, pairs, light, width) {
    const height = Math.round((width * 760) / 1920);
    canvas.width = width;
    canvas.height = height;
    const g = canvas.getContext('2d');
    const tint = document.createElement('canvas');
    tint.width = width;
    tint.height = height;
    const t = tint.getContext('2d');
    pairs.forEach(([moon, torch]) => {
        [[moon, light.moon, 'source-over'], [torch, light.torch, 'lighter']].forEach(([img, color, mode]) => {
            t.globalCompositeOperation = 'copy';
            t.drawImage(img, 0, 0, width, height);
            t.globalCompositeOperation = 'multiply';
            t.fillStyle = color;
            t.fillRect(0, 0, width, height);
            t.globalCompositeOperation = 'destination-in';
            t.drawImage(img, 0, 0, width, height);
            g.globalCompositeOperation = mode;
            g.drawImage(tint, 0, 0);
        });
    });
    tint.width = 0;
}

const flames = new Map();

/** A strip of 20 flame pictures in the given colours, as a link the style sheet can use. */
async function flameStrip(colors) {
    const key = colors.join();
    if (!flames.has(key)) {
        flames.set(key, (async () => {
            const heat = await ceremonyPicture('flame');
            if (!heat) return '';
            const c = document.createElement('canvas');
            c.width = heat.naturalWidth;
            c.height = heat.naturalHeight;
            const g = c.getContext('2d', { willReadFrequently: true });
            g.drawImage(heat, 0, 0);
            const px = g.getImageData(0, 0, c.width, c.height);
            const d = px.data;
            const table = flameTable(colors);
            for (let i = 0; i < d.length; i += 4) {
                const at = Math.round((d[i] * d[i + 3]) / 255) * 4;
                d[i] = table[at]; d[i + 1] = table[at + 1]; d[i + 2] = table[at + 2]; d[i + 3] = table[at + 3];
            }
            g.putImageData(px, 0, 0);
            const blob = await new Promise((resolve) => { c.toBlob(resolve, 'image/webp', 0.9); });
            const link = blob ? URL.createObjectURL(blob) : '';
            // Decoded before a torch needs it; a PC short of memory gets the same strip as plain text instead.
            const check = new Image();
            check.src = link;
            const ok = link && await check.decode().then(() => true, () => false);
            return `url("${ok ? link : c.toDataURL('image/webp', 0.9)}")`;
        })());
    }
    return flames.get(key);
}

/**
 * Lights the arena behind `backdrop` for a month: stands and crowd in the month's colours and
 * again in violet, and both fires. Each layer is painted in its own small pause.
 */
export async function lightArena(backdrop, theme, { lite = false } = {}) {
    const stands = backdrop?.querySelector('.cer-stands');
    if (!stands) return;
    const job = {};
    stands.__job = job;
    const live = () => stands.isConnected && stands.__job === job;
    const names = ['arch', 'crowd-a', 'crowd-b'];
    const load = (name) => Promise.all([ceremonyPicture(`arena-${name}-moon`), ceremonyPicture(`arena-${name}-torch`)]);
    const pairs = await Promise.all(names.map(load));
    const width = arenaPaintWidth({ width: window.innerWidth, dpr: window.devicePixelRatio || 1, lite });
    for (const realm of ['ember', 'violet']) {
        const light = arenaLight(theme, realm);
        const layers = lite ? [['all', pairs]] : names.map((name, i) => [name, [pairs[i]]]);
        for (const [name, list] of layers) {
            if (!live()) return;
            const good = list.filter(([a, b]) => a && b);
            const canvas = document.createElement('canvas');
            canvas.className = `cer-stands__layer cer-stands__layer--${realm} cer-stands__layer--${name}`;
            if (good.length) paintLayer(canvas, good, light, width);
            stands.appendChild(canvas);
            await pause();
        }
        const strip = await flameStrip(light.flame);
        if (!live()) return;
        if (strip) backdrop.style.setProperty(`--flame-${realm}`, strip);
        if (realm === 'ember') stands.classList.add('is-painted');
    }
}
