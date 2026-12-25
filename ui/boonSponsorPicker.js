// Hero's Boon window: fills the stage (who gives, who gets, what changes) and the page of classmates.
// Markup: ui/modals/heroBoonView.mjs, shell templates/modals/misc.js, styles/hero_boon.css (.hb-*).
// The hidden native <select id="boon-sender-select"> stays the source of truth: picking a tile sets
// its value and dispatches 'change', so the listeners in ui/core/listeners.js keep working.

import '../styles/hero_boon.css';
import { playSound } from '../audio.js';
import {
    boonSentence, bridgeHtml, canGive, giftHtml, giverSlotHtml, giversHtml, halfStars, heartsLeftHtml,
    receiverSlotHtml, shortNames, sortGivers, sunsetSceneSvg
} from './modals/heroBoonView.mjs';

const SEARCH_THRESHOLD = 12;
const FLIGHT_MS = 420;

/** "+½", "+1", "+1½" for the star gift. */
export function formatBoonStars(value) {
    return `+${halfStars(value)}`;
}

const lessMotion = () => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

/** The chosen face leaves its tile and lands on the giver's isle. */
function flyFace(from, to) {
    if (!from || !to?.animate || lessMotion()) return;
    const a = from.getBoundingClientRect();
    const b = to.getBoundingClientRect();
    if (!a.width || !b.width) return;
    const ghost = from.cloneNode(true);
    ghost.classList.add('hb-flying');
    Object.assign(ghost.style, { left: `${a.left}px`, top: `${a.top}px`, width: `${a.width}px`, height: `${a.height}px` });
    document.body.append(ghost);
    const dx = b.left + b.width / 2 - (a.left + a.width / 2);
    const dy = b.top + b.height / 2 - (a.top + a.height / 2);
    const scale = b.width / a.width;
    const flight = ghost.animate([
        { transform: 'none' },
        { transform: `translate(${dx * 0.45}px, ${dy * 0.72 - 24}px) scale(${1 + (scale - 1) * 0.6})`, offset: 0.55 },
        { transform: `translate(${dx}px, ${dy}px) scale(${scale})` }
    ], { duration: FLIGHT_MS, easing: 'cubic-bezier(0.35, 0, 0.25, 1)' });
    to.animate([{ opacity: 0 }, { opacity: 0, offset: 0.98 }, { opacity: 1 }], { duration: FLIGHT_MS });
    const land = () => ghost.remove();
    flight.finished.then(land, land);
}

/**
 * Fill the Hero's Boon window.
 * @param {Array<{id:string,name:string,avatar?:string,gold:number,status:'free'|'ready'|'locked'|'away',reason?:string,patronGoldBack?:number,extraStars?:number}>} options
 * @param {{receiver?:{id:string,name:string,avatar?:string,monthlyStars?:number,monthSealed?:boolean}, boonsToday?:number, dailyCap?:number, cost?:number, baseStars?:number}} context
 */
export function renderBoonSponsorPicker(options, context = {}) {
    const $ = (id) => document.getElementById(id);
    const root = $('boon-sponsor-picker');
    const select = $('boon-sender-select');
    const shell = $('bestow-boon-shell');
    if (!root || !select) return;

    const { receiver = null, boonsToday = 0, dailyCap = 4, cost = 15, baseStars = 0.5 } = context;
    const deal = { cost, baseStars, receiver };
    const givers = sortGivers(options);
    const names = shortNames(receiver ? [...givers, receiver] : givers);
    const receiverName = receiver ? names.get(receiver.id) : 'a classmate';
    const anyone = givers.some(canGive);

    const scene = $('boon-scene');
    if (scene && !scene.firstChild) scene.innerHTML = sunsetSceneSvg();
    const span = $('boon-span');
    if (span && !span.firstChild) span.innerHTML = bridgeHtml();
    if ($('boon-receiver-name')) $('boon-receiver-name').textContent = receiverName;
    if ($('boon-today')) $('boon-today').innerHTML = heartsLeftHtml(boonsToday, dailyCap);

    root.innerHTML = `${givers.length > SEARCH_THRESHOLD ? `<label class="hb-search"><i class="fas fa-search" aria-hidden="true"></i>
            <input type="text" placeholder="Find a classmate" aria-label="Find a classmate" autocomplete="off"></label>` : ''}<div class="hb-givers"></div>`;
    const list = root.querySelector('.hb-givers');
    const search = root.querySelector('.hb-search input');
    root.scrollTop = 0;

    const tiles = () => [...list.querySelectorAll('.hb-tile')];

    const drawStage = () => {
        const chosen = givers.find((o) => o.id === select.value && canGive(o)) || null;
        const giverName = chosen ? names.get(chosen.id) : '';
        $('boon-giver-slot').innerHTML = giverSlotHtml(chosen, deal, giverName);
        if (receiver) $('boon-receiver-slot').innerHTML = receiverSlotHtml(receiver, chosen, deal, receiverName);
        $('boon-deal').innerHTML = giftHtml(chosen, deal);
        $('boon-sentence').textContent = boonSentence(chosen, deal, giverName, receiverName);
        shell?.classList.toggle('has-sponsor', !!chosen);
        $('boon-confirm-btn').disabled = !chosen;
        $('boon-confirm-label').textContent = chosen ? `Send ${giverName}’s boon` : anyone ? 'Choose who gives' : 'Nobody can give now';
    };

    const drawGivers = () => {
        list.innerHTML = giversHtml(givers, { selectedId: select.value, query: search?.value || '', names, cost });
        // Roving focus: the chosen tile, else the first one, is the tab stop.
        const all = tiles();
        const stop = all.find((el) => el.dataset.id === select.value) || all[0];
        if (stop) stop.tabIndex = 0;
    };

    const choose = (tile) => {
        const { id } = tile.dataset;
        if (select.value === id) return;
        playSound('award_tap');
        select.value = id;
        select.dispatchEvent(new Event('change', { bubbles: true }));
        tiles().forEach((el) => {
            const on = el === tile;
            el.classList.toggle('is-selected', on);
            el.setAttribute('aria-checked', String(on));
            el.tabIndex = on ? 0 : -1;
        });
        drawStage();
        flyFace(tile.querySelector('.hb-tile__face'), $('boon-giver-slot').querySelector('.hb-medal'));
    };

    // Property handlers, not addEventListener: the root outlives each render.
    root.onclick = (e) => {
        const tile = e.target.closest('.hb-tile');
        if (tile) choose(tile);
    };
    root.onkeydown = (e) => {
        const step = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key];
        const all = tiles();
        const i = all.indexOf(document.activeElement);
        if (!step || i === -1) return;
        e.preventDefault();
        const next = all[(i + step + all.length) % all.length];
        next.focus();
        choose(next);
    };
    if (search) search.oninput = drawGivers;

    drawGivers();
    drawStage();
}
