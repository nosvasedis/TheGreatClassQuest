// features/questWorld/partyBookStage.js
// Lays a party's pop-up book over the Team Quest map (markup: partyBook.mjs): in the middle of the
// part of the map that is on screen, flying out of the party's token, with the very spot where the
// party stands copied once from the painted land onto its back page.

import '../../styles/party_book.css';
import { WORLD_H, WORLD_W } from './worldGeometry.mjs';

const EDGE = 14;

/** Centres the book on the visible map, scaled down when a low screen asks for it; aims its flight at the token. */
export function placeBook(popover, root, token) {
    const frame = root.getBoundingClientRect();
    const covered = (selector, side) => {
        const el = document.querySelector(selector);
        const rect = el?.getBoundingClientRect();
        return rect && rect.height > 0 && rect.height < innerHeight / 3 ? rect[side] : null;
    };
    // The travelling map lies under the hanging board and the dock: the book stands between them.
    const under = (name) => (root.dataset.travel === undefined ? 0 : Number.parseFloat(root.style.getPropertyValue(name)) || 0);
    const top = Math.max(frame.top + under('--tv-top'), covered('header', 'bottom') ?? 0) + EDGE;
    const bottom = Math.min(frame.bottom - under('--tv-foot') * 0.8, innerHeight) - EDGE;
    const width = popover.offsetWidth;
    const height = popover.offsetHeight;
    // Too little map on screen to centre in: use the whole map instead.
    const room = bottom - top > 260 ? { top, bottom } : { top: frame.top + EDGE, bottom: frame.bottom - EDGE };
    const scale = Math.min(1, Math.max(0.6, (room.bottom - room.top) / height), (frame.width - EDGE * 2) / width);
    const centreX = frame.width / 2;
    const centreY = (room.top + room.bottom) / 2 - frame.top;
    popover.style.transform = `translate3d(${Math.round(centreX - width / 2)}px, ${Math.round(centreY - height / 2)}px, 0) scale(${scale.toFixed(3)})`;
    const disc = (token.querySelector('.tq-token__disc') || token).getBoundingClientRect();
    popover.style.setProperty('--from-x', `${Math.round((disc.left + disc.width / 2 - frame.left - centreX) / scale)}px`);
    popover.style.setProperty('--from-y', `${Math.round((disc.top + disc.height / 2 - frame.top - centreY) / scale)}px`);
}

/** Copies the land around a world point onto the book's back page (one small draw). */
export function paintBookPlace(popover, root, point) {
    const picture = popover.querySelector('[data-book-picture]');
    const lands = root.querySelectorAll('[data-quest-world] canvas.tq-world__canvas');
    const land = lands[lands.length - 1];
    if (!picture || !land?.width || !point) return;
    const w = 520;
    const h = (w * picture.height) / picture.width;
    const x = Math.min(WORLD_W - w, Math.max(0, point.x - w / 2));
    const y = Math.min(WORLD_H - h, Math.max(0, point.y - h * 0.72));
    const k = land.width / WORLD_W;
    try {
        picture.getContext('2d').drawImage(land, x * k, y * k, w * k, h * k, 0, 0, picture.width, picture.height);
        picture.classList.add('is-painted');
    } catch { /* the page keeps its plain sky */ }
}

/**
 * Waits (briefly) until every picture in the book can be painted and the still-invisible book has
 * been drawn once: then it flies without a stutter and nobody pops in blank to fill up later.
 */
export function bookPicturesReady(popover, atMost = 420) {
    const frame = () => new Promise((resolve) => { requestAnimationFrame(() => resolve()); });
    const pictures = [...popover.querySelectorAll('img')].map((img) => img.decode().catch(() => {}));
    return Promise.race([Promise.all(pictures), new Promise((resolve) => { setTimeout(resolve, atMost); })])
        .then(frame).then(frame).then(frame);
}

/** The page being turned away: the old book lies under the new one, its scene folds and its leaf swings over. */
export function leafAway(body, old) {
    old.classList.add('is-leaving');
    old.setAttribute('aria-hidden', 'true');
    old.removeAttribute('data-party-book');
    old.inert = true;
    old.querySelectorAll('button').forEach((button) => button.remove());
    body.append(old);
    setTimeout(() => old.remove(), 520);
}
