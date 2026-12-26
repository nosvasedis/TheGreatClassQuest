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
import { pointAtProgress } from '../worldGeometry.mjs';
import { BEYOND_FROM, beyondPoint } from '../starwardWay.mjs';
import { placeSigns } from './travelSigns.mjs';

const safe = (text) => String(text).replace(/[&<>"]/g, (c) => `&#${c.charCodeAt(0)};`);

/** `parties()` gives the classes, `air()` the season and the light; `visit(mark, { turned })` brings the camera there; `peeked()` runs when a small card comes up; `quiet()`: no counts; `taken(lens)`: boxes the signs keep clear of. */
export function mountCards({ root, parties, visit, air, records, closed = () => {}, peeked = () => {}, quiet = () => false, lite = () => false, calm = () => false, taken: alsoTaken = () => [] }) {
    // Each milestone has a voice of its own (travelMap.js), so the everyday tap keeps still here.
    const layer = document.createElement('div'); layer.className = 'tv__marks'; layer.dataset.ownSound = ''; const where = (mark) => milestoneWhere(mark, quiet());
    const card = document.createElement('div'); card.className = 'qpl-post'; card.id = 'tv-card'; card.setAttribute('role', 'tooltip'); card.hidden = true;
    root.append(layer, card);
    let pointed = null; let carded = null; let timer = 0; let swap = 0; let signKey = ''; const signs = {}; let place = 'land'; let cardBox = [0, 0]; const at = new Map();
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
        const turning = card.classList.contains('is-up') && !calm(); pointed = id; card.classList.remove('is-up'); clearTimeout(swap);
        if (!id) return;
        // From one place to the next: the first postcard melts away before the other one blooms.
        if (turning) swap = setTimeout(() => deal(id), 130); else deal(id);
    };
    const deal = (id) => {
        carded = id; card.hidden = false; peeked(id);
        const info = placeInfo(id, parties().map(placeParty)); const now = air(); card.dataset.up = info.place === 'sky'; card.innerHTML = postcardHtml(info, quiet());
        hangPlace(card.querySelector('[data-view]'), id, now, { up: info.place === 'sky', lite: lite() });
        cardBox = [card.offsetWidth, card.offsetHeight]; if (at.has(id)) hangCard(id); void card.offsetWidth; card.classList.add('is-up');
    };
    let seenBy = null;
    const hang = (s, dx, dy) => { const to = `${dx},${dy}`; if (s.hung === to) return; s.hung = to; s.el.style.setProperty('--sx', `${dx}px`); s.el.style.setProperty('--sy', `${dy}px`); };
    const hangCard = (id) => { const s = spots.find((o) => o.mark.id === id); const { x, y } = cardPlace(at.get(id), s.rx, s.ry, cardBox, ...seenBy); card.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px)`; };
    /** In the view of the whole race, and of the whole sky, the signs stand beside the road; found again only when something has moved. */
    const hangSigns = (l, depthAt, foot, head) => {
        const shown = spots.filter((s) => s.mark.place === place && !s.el.hidden); const classes = parties().filter((p) => p.screen && !p.el?.hidden);
        const kept = alsoTaken(l); const key = [l.width, l.height, foot, head, place, ...[...shown.map((s) => at.get(s.mark.id)), ...classes.map((p) => p.screen)].flatMap((p) => [Math.round(p.x / 8), Math.round(p.y / 8)]), ...kept.map((b) => Math.round(b.x / 8))].join(); if (key === signKey) return; signKey = key;
        const road = Array.from({ length: 201 }, (_, i) => { const p = place === 'sky' ? beyondPoint(BEYOND_FROM + ((200 - BEYOND_FROM) * i) / 200) : pointAtProgress(i / 2); const on = onScreen(l, p.x, p.y, depthAt(p.x, p.y)); return [on.x, on.y]; });
        const marks = shown.map((s) => { const spot = at.get(s.mark.id); const plate = s.el.firstElementChild; return { id: s.mark.id, x: spot.x, y: spot.y, rx: s.rx, ry: s.ry, w: plate.offsetWidth + 24, h: Math.max(44, plate.offsetHeight + 12) }; });
        const taken = kept.concat(classes.map((p) => { const r = (p.size || 60) / 2; return { x: p.screen.x - r - 14, y: p.screen.y - r - 38, w: r * 2 + 28, h: r * 2 + 44 }; }));
        Object.assign(signs, placeSigns({ marks, road, taken, held: signs, room: { left: 10, right: l.width - 10, top: head - 12, bottom: l.height - foot - 78 } }));
        shown.forEach((s) => hang(s, ...signs[s.mark.id]));
    };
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
            place = now; seenBy = [l, head, foot];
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
                // Closer in the sky a name hangs right under its place, and waits while that is under the buttons or the dock.
                const near = place === 'sky' && layer.dataset.far !== 'true'; if (near && !busy) hang(s, 0, Math.round(ry * 0.76 + 16));
                const low = near && spot.y + ry * 0.76 + 26 > l.height - foot - 54; if (s.low !== low) { s.low = low; el.classList.toggle('is-low', low); }
                if (carded === mark.id && card.classList.contains('is-up')) hangCard(mark.id);
            });
            if (!busy && layer.dataset.far === 'true') hangSigns(l, depthAt, foot, head);
        }
    };
}
