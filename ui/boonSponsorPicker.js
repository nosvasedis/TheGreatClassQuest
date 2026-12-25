// Hero's Boon window: fills the stage (the balloon, who gives, what changes) and the two groups of classmates.
// Markup: ui/modals/heroBoonView.mjs, shell templates/modals/misc.js, styles/boons.css (.tb-*, the shared frame) + styles/hero_boon.css (.pb-*).
// The hidden native <select id="boon-sender-select"> stays the source of truth: picking a tile sets
// its value and dispatches 'change', so the listeners in ui/core/listeners.js keep working.

import '../styles/boons.css';
import '../styles/hero_boon.css';
import { playSound } from '../audio.js';
import { flyFace } from './flyFace.js';
import {
    balloonSvg, boonSentence, canGive, giftHtml, giverSlotHtml, giversHtml, halfStars, heartsLeftHtml,
    meadowSceneSvg, receiverSlotHtml, restHtml, shortNames, sortGivers
} from './modals/heroBoonView.mjs';

const SEARCH_THRESHOLD = 18;

/** "+½", "+1", "+1½" for the star gift. */
export function formatBoonStars(value) {
    return `+${halfStars(value)}`;
}

/**
 * Fill the Hero's Boon window.
 * @param {Array<{id:string,name:string,avatar?:string,gold:number,status:'free'|'ready'|'locked'|'away',why?:'gold'|'last',patronGoldBack?:number,extraStars?:number}>} options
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
    const able = givers.filter(canGive).length;

    const scene = $('boon-scene');
    if (scene && !scene.firstChild) scene.innerHTML = meadowSceneSvg();
    const balloon = $('boon-balloon');
    if (balloon && !balloon.firstChild) balloon.innerHTML = balloonSvg();
    $('boon-can-count').textContent = able;
    $('boon-cannot-count').textContent = givers.length - able;
    $('boon-cannot').hidden = able === givers.length;
    $('boon-rest').innerHTML = restHtml(givers, { names, receiverName, cost });
    $('boon-rest').scrollTop = 0;
    shell?.classList.toggle('is-empty', !able);
    if ($('boon-receiver-name')) $('boon-receiver-name').textContent = receiverName;
    if ($('boon-today')) $('boon-today').innerHTML = heartsLeftHtml(boonsToday, dailyCap);

    root.innerHTML = `${able > SEARCH_THRESHOLD ? `<label class="pb-search"><i class="fas fa-search" aria-hidden="true"></i>
            <input type="text" placeholder="Find a classmate" aria-label="Find a classmate" autocomplete="off"></label>` : ''}<div class="pb-givers"></div>`;
    const list = root.querySelector('.pb-givers');
    const search = root.querySelector('.pb-search input');
    root.scrollTop = 0;

    const tiles = () => [...list.querySelectorAll('.tb-hero')];

    const drawStage = () => {
        const chosen = givers.find((o) => o.id === select.value && canGive(o)) || null;
        const giverName = chosen ? names.get(chosen.id) : '';
        $('boon-giver-slot').innerHTML = giverSlotHtml(chosen, deal, giverName);
        if (receiver) $('boon-receiver-slot').innerHTML = receiverSlotHtml(receiver, chosen, deal, receiverName);
        $('boon-deal').innerHTML = giftHtml(chosen, deal);
        $('boon-sentence').textContent = boonSentence(chosen, deal, giverName, receiverName);
        shell?.classList.toggle('has-sponsor', !!chosen);
        $('boon-confirm-btn').disabled = !chosen;
        $('boon-confirm-label').textContent = chosen ? `Send ${giverName}’s boon` : able ? 'Choose who gives' : 'Nobody can give now';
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
        flyFace(tile.querySelector('.tb-hero__face'), $('boon-giver-slot').querySelector('.tb-medal'));
    };

    // Property handlers, not addEventListener: the root outlives each render.
    root.onclick = (e) => {
        const tile = e.target.closest('.tb-hero');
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
