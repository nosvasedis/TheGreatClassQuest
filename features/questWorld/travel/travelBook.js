/**
 * A party's travel tag while it is pointed at, and its pop-up book when it is pressed, over the travelling map.
 * The pages are the scroll map's own (partyBook.mjs, partyBookStage.js); here only who opens, turns and closes them.
 */
import { quietly } from '../../../utils/runtimeMetrics.js';
import { campPageHtml } from './campPage.mjs';
import { bookPicturesReady, leafAway, paintBookPlace, placeBook } from '../partyBookStage.js';

/**
 * `parties()` = [{ key, name, el, mine, leader, up }] in the order of the race; `story(classId)` opens the Portal
 * story; `modelOf(party)`: the words of its page beside the campfire (campPage.mjs); `opened(party)` and `closed()` tell the map; `remember(key)` keeps the open book through a live update.
 */
export function mountBook({ root, modelOf, quiet: hushed = () => false, parties, spotOf, story, opened, closed, remember, still, paint = () => {} }) {
    const popover = root.querySelector('[data-map-popover]'); const body = popover.querySelector('[data-map-popover-body]');
    let open = null; let pinned = false; let quiet = false; let showing = 0; let hiding = 0; let folding = 0;
    const of = (el) => parties().find((p) => p.el === el) || null;

    /** At the campfire the book lies open on the right, beside the children it tells of. */
    const atCamp = () => root.matches('.is-camp, .is-camp-near'); const isBook = (mode = popover.dataset.mode) => mode === 'book' || mode === 'camp';
    const placeBeside = () => {
        const { width: W, height: H } = root.getBoundingClientRect(); const inset = (name) => Number.parseFloat(root.style.getPropertyValue(name)) || 0; const top = inset('--tv-top') + 10; const room = H - top - inset('--tv-foot') - 10; const height = popover.offsetHeight; const k = Math.min(1, room / height);
        popover.style.transform = `translate3d(${Math.round(W - popover.offsetWidth * k - Math.max(14, W * 0.014))}px, ${Math.round(top + Math.max(0, room - height * k) / 2)}px, 0) scale(${k.toFixed(3)})`;
    };
    const place = () => {
        if (!open || popover.hidden) return;
        if (popover.dataset.mode === 'camp') { placeBeside(); return; }
        if (popover.dataset.mode === 'book') { placeBook(popover, root, open.el); return; }
        const box = root.getBoundingClientRect(); const disc = open.el.getBoundingClientRect();
        const width = popover.offsetWidth; const height = popover.offsetHeight; const middle = disc.left + disc.width / 2 - box.left;
        const name = open.el.querySelector('.tv-party__name')?.getBoundingClientRect(); const head = Math.min(disc.top, name?.height ? name.top : disc.top) - box.top;
        const above = head - height - 12 > 8;
        const left = Math.min(Math.max(6, middle - width / 2), Math.max(6, box.width - width - 6));
        popover.style.transform = `translate3d(${Math.round(left)}px, ${Math.round(above ? head - height - 12 : disc.bottom - box.top + 14)}px, 0)`;
        popover.style.setProperty('--arrow-x', `${Math.round(Math.min(width - 22, Math.max(22, middle - left)))}px`);
        popover.dataset.placement = above ? 'top' : 'bottom';
    };
    const close = ({ focus = false } = {}) => {
        clearTimeout(showing); clearTimeout(hiding);
        if (!open) return;
        const { el } = open; const wasBook = isBook();
        el.classList.remove('is-selected'); el.setAttribute('aria-expanded', 'false');
        open = null; pinned = false; remember(null);
        popover.dataset.state = wasBook && !still() ? 'closing' : 'closed'; popover.dataset.pinned = 'false'; root.classList.remove('is-book-open');
        clearTimeout(folding); folding = setTimeout(() => { if (!open) popover.hidden = true; }, wasBook ? 320 : 180);
        if (wasBook) closed();
        if (focus && el.isConnected) { quiet = true; el.focus({ preventScroll: true }); quiet = false; }
    };
    const show = (party, { pin = false, turn = 0, instant = false } = {}) => {
        clearTimeout(hiding); clearTimeout(showing); clearTimeout(folding);
        pinned = pin || pinned; const mode = !pinned ? 'tag' : atCamp() ? 'camp' : 'book'; const fresh = open !== party || popover.dataset.mode !== mode;
        if (fresh) {
            const page = mode === 'camp' ? document.createElement('template') : root.querySelector(`template[data-${pinned ? 'card' : 'tag'}-for="${CSS.escape(party.key)}"]`);
            if (mode === 'camp') page.innerHTML = campPageHtml(modelOf(party), { many: parties().length > 1, quiet: hushed(), cloth: party.cloth || 0 });
            if (!page) return;
            open?.el.classList.remove('is-selected'); open?.el.setAttribute('aria-expanded', 'false');
            popover.dataset.state = 'closed'; popover.dataset.mode = mode; popover.toggleAttribute('data-instant', instant);
            if (turn) popover.dataset.turn = String(turn); else delete popover.dataset.turn;
            const leaving = turn ? body.querySelector('[data-party-book]') : null;
            body.replaceChildren(page.content.cloneNode(true)); const hint = body.querySelector('.tq-tag__hint'); if (hint) hint.textContent = 'Click to visit their campfire';
            if (leaving && mode === 'book') leafAway(body, leaving);
            open = party; const view = body.querySelector('[data-book-view]'); if (view) paint(view, view.dataset.bookView);
            if (mode === 'book') paintBookPlace(popover, root, spotOf(party));
        }
        popover.setAttribute('aria-label', pinned ? `${party.name}: quest party` : 'Quest party'); popover.dataset.pinned = String(pinned);
        if (pinned) remember(party.key);
        root.classList.toggle('is-book-open', pinned); party.el.classList.add('is-selected'); party.el.setAttribute('aria-expanded', 'true');
        popover.hidden = false; place();
        if (pinned && fresh && !instant) opened(party, { turn });
        if (instant || turn) { popover.dataset.state = 'open'; return; }
        const unfold = () => requestAnimationFrame(() => { if (open === party) popover.dataset.state = 'open'; });
        if (mode === 'book') bookPicturesReady(popover).then(unfold); else unfold();
    };
    const reach = () => requestAnimationFrame(() => popover.querySelector('[data-book-turn="1"], [data-book-close]')?.focus({ preventScroll: true }));
    const turnTo = (step) => {
        if (!open || !pinned) return;
        const all = parties(); const next = all[(all.indexOf(open) + step + all.length) % all.length];
        if (!next || next === open) return;
        show(next, { pin: true, turn: step }); popover.querySelector(`[data-book-turn="${step}"]`)?.focus({ preventScroll: true });
    };
    const later = () => { if (pinned || !open) return; clearTimeout(hiding); hiding = setTimeout(() => { if (!pinned) close(); }, 170); };

    popover.addEventListener('pointerleave', later);
    popover.addEventListener('pointerenter', () => clearTimeout(hiding));
    popover.addEventListener('focusout', (event) => { if (!popover.contains(event.relatedTarget) && !of(event.relatedTarget)) later(); });
    popover.addEventListener('keydown', (event) => { const step = { ArrowLeft: -1, ArrowRight: 1 }[event.key]; if (!step || !isBook()) return; event.preventDefault(); event.stopPropagation(); turnTo(step); });
    popover.addEventListener('click', (event) => {
        if (event.target.closest('[data-book-close]')) { close({ focus: event.detail === 0 }); return; }
        const turn = event.target.closest('[data-book-turn]'); if (turn) { turnTo(Number(turn.dataset.bookTurn)); return; }
        // The board (ui/tabs/leaderboard.js) hears these presses too; what is opened here is stopped here.
        const guardian = event.target.closest('[data-face-guardian]');
        if (guardian) { event.stopPropagation(); close(); import('../../portalGuardian.js').then((m) => m.openPortalGuardian(guardian.dataset.faceGuardian)).catch(quietly('travelBook guardian')); return; }
        if (event.target.closest('[data-class-seals]')) { close(); return; }
        const tale = event.target.closest('[data-portal-story]'); if (tale) { event.stopPropagation(); close(); story(tale.dataset.portalStory); }
    });
    const outside = (event) => { if (open && !popover.contains(event.target) && !event.target.closest?.('.tv-party, .tv-edge, .tv-camp')) close(); };
    document.addEventListener('pointerdown', outside, true);

    return {
        show, close, place, reach,
        get party() { return open; }, get pinned() { return Boolean(open && pinned); },
        point(party) { if (pinned) return; clearTimeout(hiding); clearTimeout(showing); showing = setTimeout(() => show(party), open ? 0 : 70); },
        leave() { clearTimeout(showing); later(); },
        focus(party) { if (!quiet && !pinned && party.el.matches(':focus-visible')) show(party); },
        press(party, byKey) { if (open === party && pinned) { close(); return; } show(party, { pin: true }); if (byKey) reach(); },
        /** A live update has redrawn the pages: the open book shows the new ones. */
        renew(key) { const party = parties().find((p) => p.key === key); popover.dataset.mode = ''; open = null; pinned = false; if (party) show(party, { pin: true, instant: true }); else { popover.hidden = true; root.classList.remove('is-book-open'); } },
        destroy() { document.removeEventListener('pointerdown', outside, true); [showing, hiding, folding].forEach(clearTimeout); }
    };
}
