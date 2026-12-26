/**
 * The milestones of the travelling view: their signposts, a postcard of the place while one is pointed at, and the place
 * itself when it is pressed (features/questWorld/places/). The same for the land and the Crystal Sky.
 */
import { mountPlacePage } from '../places/placePage.js';
import { hangPlace } from '../places/placePictures.js';
import { placeCrest, postcardHtml } from '../places/placeView.mjs';
import { placeInfo, placeParty } from '../places/placeCore.mjs';
import { MILESTONES, milestoneWhere, cardPlace } from './travelMilestones.mjs';
import { onScreen } from './travelCamera.mjs';

const safe = (text) => String(text).replace(/[&<>"]/g, (c) => `&#${c.charCodeAt(0)};`);

/** `parties()` gives the classes, `air()` the season and the light; `visit(mark, { turned })` brings the camera there; `peeked()` runs when a small card comes up; `quiet()`: no counts. */
export function mountCards({ root, parties, visit, air, records, closed = () => {}, peeked = () => {}, quiet = () => false, lite = () => false, calm = () => false }) {
    // Each milestone has a voice of its own (travelMap.js), so the everyday tap keeps still here.
    const layer = document.createElement('div'); layer.className = 'tv__marks'; layer.dataset.ownSound = ''; const where = (mark) => milestoneWhere(mark, quiet());
    const card = document.createElement('div'); card.className = 'qpl-post'; card.id = 'tv-card'; card.setAttribute('role', 'tooltip'); card.hidden = true;
    root.append(layer, card);
    let pointed = null; let timer = 0; let place = 'land'; let cardBox = [0, 0]; const at = new Map();
    const spots = MILESTONES.map((mark) => {
        const el = document.createElement('button'); el.type = 'button'; el.className = `tv-mark tv-mark--${mark.place}`; el.dataset.mark = mark.id;
        el.innerHTML = `<span class="tv-mark__plate"><img src="${placeCrest(mark.id)}" alt="" draggable="false"><span>${safe(mark.label)}</span>${mark.at && mark.id !== 'portal' ? `<small>${mark.at}%</small>` : ''}</span>`;
        el.setAttribute('aria-label', `${mark.label}, ${where(mark)}`); el.setAttribute('aria-describedby', 'tv-card'); el.setAttribute('aria-haspopup', 'dialog');
        layer.append(el);
        return { mark, el };
    });
    const point = (id) => {
        clearTimeout(timer);
        if (id === pointed) return;
        spots.forEach((s) => s.el.classList.toggle('is-pointed', s.mark.id === id));
        pointed = id; if (!id) { card.classList.remove('is-up'); return; }
        card.hidden = false; card.classList.remove('is-up'); void card.offsetWidth; card.classList.add('is-up'); peeked(id);
        const info = placeInfo(id, parties().map(placeParty)); const now = air(); card.dataset.up = info.place === 'sky'; card.innerHTML = postcardHtml(info, quiet());
        hangPlace(card.querySelector('[data-view]'), id, now, { up: info.place === 'sky', lite: lite() });
        cardBox = [card.offsetWidth, card.offsetHeight];
    };
    /** How far below its place a name must hang to be read: first where it belongs, then lower, then above. */
    const clear = (spot, ry) => [0, 26, 50, -ry * 1.76 - 24, 74].find((down) => { const y = spot.y + ry * 0.76 + 13 + down; return !parties().some((p) => p.screen && !p.el?.hidden && Math.abs(p.screen.x - spot.x) < 96 && y > p.screen.y - 82 && y < p.screen.y + 16); }) ?? 0;
    /** Grows out of the milestone itself; `turned`: from one place to the next, with the map unseen beneath. */
    const inside = mountPlacePage({ host: root, before: root.querySelector('[data-map-popover]'), parties, air, records, quiet, lite, calm, went(info, how) { point(null); root.classList.add('has-page'); visit(info, how); }, left(id) { root.classList.remove('has-page'); spots.find((s) => s.mark.id === id)?.el.focus({ preventScroll: true }); point(null); closed(id); } });
    const open = (id) => inside.open(id, { from: at.get(id) });
    const close = (how) => inside.close(how);
    spots.forEach(({ mark, el }) => {
        el.addEventListener('pointerenter', (e) => { if (e.pointerType !== 'mouse') return; clearTimeout(timer); timer = setTimeout(() => { if (!root.classList.contains('is-dragging') && inside.opened !== mark.id) point(mark.id); }, pointed ? 0 : 110); });
        el.addEventListener('pointerleave', () => { clearTimeout(timer); timer = setTimeout(() => point(null), 90); });
        el.addEventListener('focus', () => { if (el.matches(':focus-visible') && inside.opened !== mark.id) point(mark.id); });
        el.addEventListener('blur', () => point(null));
    });
    root.addEventListener('keydown', (e) => { if (e.key === 'Escape') point(null); });
    return {
        open, close, hide: () => point(null), renew: () => inside.renew(), destroy: () => inside.destroy(), get opened() { return inside.opened; }, get covers() { return inside.covers; },
        layer,
        /** The milestone that should glow. */
        lit: () => MILESTONES.find((m) => m.id === pointed && m.place === place) || null,
        /** Follows the camera. */
        arrange(l, now, depthAt, reached, busy, foot = 0, head = 0) {
            place = now;
            spots.forEach((s) => {
                const { mark, el } = s; const here = mark.place === place;
                const spot = here ? onScreen(l, mark.x, mark.y, depthAt(mark.x, mark.y)) : null;
                const rx = here ? mark.rx * spot.size : 0; const ry = here ? mark.ry * spot.size : 0;
                const seen = here && spot.x + rx > 0 && spot.x - rx < l.width && spot.y + ry > 0 && spot.y - ry < l.height;
                if (el.hidden === seen) el.hidden = !seen;
                if (!seen) { if (pointed === mark.id) point(null); return; }
                at.set(mark.id, spot);
                // On the move only its place follows (its name stays the same size); it is measured again at rest.
                if (!s.rx || (!busy && Math.abs(s.rx - rx) > 0.5)) { s.rx = rx; s.ry = ry; el.style.width = `${rx * 2}px`; el.style.height = `${ry * 2}px`; }
                el.style.transform = `translate(${(spot.x - s.rx).toFixed(1)}px, ${(spot.y + (ry - s.ry) - s.ry).toFixed(1)}px)`;
                const lit = reached >= mark.at; if (s.lit !== lit) { s.lit = lit; el.classList.toggle('is-lit', lit); }
                // In the view of the whole race a name steps aside for the classes that stand on it.
                if (!busy && layer.dataset.far === 'true') { const down = clear(spot, ry); if (s.down !== down) { s.down = down; el.style.setProperty('--down', `${down}px`); } }
                // A name that would slip under the buttons or the dock waits until there is room.
                const low = spot.y + ry * 0.76 + 26 > l.height - foot - 54; if (s.low !== low) { s.low = low; el.classList.toggle('is-low', low); }
                if (pointed !== mark.id) return;
                const { x, y } = cardPlace(spot, rx, ry, cardBox, l, head, foot);
                card.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px)`;
            });
        }
    };
}
