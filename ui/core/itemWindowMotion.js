// ui/core/itemWindowMotion.js — how a thing arrives in the item window: its picture is ready first,
// then it flies from the tile that was pressed onto its stage. Shared by itemCloseUp.js and
// itemUseRite.js. Only transform and opacity move (styles/item_window.css has the rest).
import { sceneHtml } from './itemWindowView.mjs';

const ready = new Map();

/** Resolves when a picture is decoded, or after `limit` ms, or at once when there is none. Never rejects. */
export function pictureReady(src, limit = 0) {
    if (!src) return Promise.resolve();
    if (!ready.has(src)) {
        if (ready.size > 12) ready.delete(ready.keys().next().value);
        const img = new Image();
        img.src = src;
        ready.set(src, { img, done: img.decode().catch(() => {}) });
    }
    const { done } = ready.get(src);
    return limit ? Promise.race([done, new Promise((r) => setTimeout(r, limit))]) : done;
}

/** A picture that no longer exists makes way for our own drawing. */
export function standInForLostPicture(scene, item, look) {
    scene.querySelector('.itw-picture')?.addEventListener('error', () => {
        if (!scene.isConnected) return;
        const box = document.createElement('div');
        box.innerHTML = sceneHtml({ ...item, image: '' }, look);
        scene.replaceWith(box.firstElementChild);
    }, { once: true });
}

/**
 * Opens the window. With a tile to come from, a copy of the thing flies from there to its place on
 * the stage while the window opens around it; the real one takes over the moment they meet.
 */
export async function flyOntoStage({ overlay, stage, from = null, reduced = false }) {
    // Two quiet frames: the pictures, the melt and the shadows are drawn before the first movement.
    overlay.classList.add('is-warming');
    await new Promise((r) => { requestAnimationFrame(() => requestAnimationFrame(r)); setTimeout(r, 400); });
    overlay.classList.remove('is-warming');
    if (!overlay.isConnected || overlay.classList.contains('is-leaving')) return;
    const settle = () => { if (overlay.classList.contains('is-open')) overlay.classList.add('is-settled'); };
    const art = stage.querySelector('[data-itw-art]');
    const start = !reduced && from?.isConnected ? from.getBoundingClientRect() : null;
    if (!art || !start?.width) {
        overlay.classList.add('is-open');
        setTimeout(settle, reduced ? 0 : 700);
        return;
    }
    const end = art.getBoundingClientRect();
    const card = stage.getBoundingClientRect();
    overlay.style.setProperty('--from-x', `${Math.round(start.left + start.width / 2 - (card.left + card.width * 0.28))}px`);
    overlay.style.setProperty('--from-y', `${Math.round(start.top + start.height / 2 - (card.top + card.height * 0.44))}px`);

    const flyer = art.cloneNode(true);
    flyer.classList.add('itw-flyer');
    flyer.setAttribute('aria-hidden', 'true');
    Object.assign(flyer.style, {
        left: `${end.left}px`, top: `${end.top}px`, width: `${end.width}px`, height: `${end.height}px`,
        fontSize: getComputedStyle(art).fontSize,
    });
    overlay.appendChild(flyer);
    overlay.classList.add('is-flying', 'is-flown', 'is-open');

    const k = Math.min(start.width, start.height) / end.width;
    const x = start.left + (start.width - end.width * k) / 2 - end.left;
    const y = start.top + (start.height - end.height * k) / 2 - end.top;
    const flight = flyer.animate([
        { transform: `translate(${x}px, ${y}px) scale(${k})`, easing: 'cubic-bezier(0.3, 0.1, 0.3, 1)' },
        { transform: `translate(${end.width * -0.025}px, ${end.height * -0.045}px) scale(1.05)`, offset: 0.74, easing: 'ease-in-out' },
        { transform: 'none' },
    ], { duration: 520, fill: 'both' });
    const land = () => { overlay.classList.remove('is-flying'); flyer.remove(); settle(); };
    flight.finished.then(land, land);
}
