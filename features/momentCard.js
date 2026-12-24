// features/momentCard.js
// The card a class's big moment arrives on, over whatever is on screen (the projector included):
// reaching a realm (realmBanner.js) and reaching the Portal (portalMoments.js). A gold-framed
// picture beside a sheet of papyrus, the same frame as the map's own windows. This module gives
// both one life: a card waits its turn (never two at once, never over a Portal scene that is
// still open), gets its picture ready before anyone sees it, comes and goes softly, waits while
// the pointer rests on it, and leaves nothing behind. Styles: styles/moment_card.css.
import '../styles/moment_card.css';
import { quietly } from '../utils/runtimeMetrics.js';

const LEAVE_MS = 520;
const READY_MS = 3200;
const BETWEEN_MS = 700;
/** Full screens a card must not cover: the Portal story and the Guardian's riddles. */
const SCENES = '#ember-oaths-modal:not(.hidden), .cf-scene, .cf-veil, .ps-host, .pg-host';

const wait = (ms) => new Promise((resolve) => { setTimeout(resolve, ms); });
let turn = Promise.resolve();

async function sceneOver() {
    while (document.querySelector(SCENES)) await wait(300);
}

/**
 * Shows one card. Resolves with 'opened' (its button, or the card itself when `opens`), 'closed'
 * or 'timeout' once it is leaving.
 * @param {object} o
 * @param {string} o.html - the card: one .mo-card element
 * @param {number} o.ms - how long it stays
 * @param {boolean} [o.opens] - a press on the card opens something; otherwise it only closes it
 * @param {(card: HTMLElement) => Promise<any>} [o.prepare] - gets the picture ready (at most `patience` ms)
 * @param {number} [o.patience]
 * @param {(card: HTMLElement) => void} [o.shown]
 * @param {() => void} [o.gone] - the card has left the page
 */
export function showMomentCard(o) {
    const card = turn.then(sceneOver).then(() => play(o));
    // The next card waits for this one to leave, whatever became of it.
    turn = card.then(({ left }) => left, () => {}).then(() => wait(BETWEEN_MS));
    return card.then(({ how }) => how);
}

async function play({ html, ms, opens = false, prepare = null, patience = READY_MS, shown = null, gone = null }) {
    const host = document.createElement('div');
    host.className = 'mo-host is-waiting';
    host.inert = true;
    host.innerHTML = html;
    const card = host.firstElementChild;
    card.style.setProperty('--mo-life', `${ms}ms`);
    document.body.appendChild(host);
    if (prepare) await Promise.race([Promise.resolve().then(() => prepare(card)).catch(quietly('features/momentCard.js')), wait(patience)]);
    await sceneOver();
    host.inert = false;
    host.classList.remove('is-waiting');
    shown?.(card);
    const how = await new Promise((resolve) => {
        let timer = 0;
        let left = ms;
        let since = 0;
        const run = () => { since = Date.now(); clearTimeout(timer); timer = setTimeout(() => done('timeout'), left); };
        const onKey = (event) => { if (event.key === 'Escape') done('closed'); };
        const done = (result) => {
            clearTimeout(timer);
            document.removeEventListener('keydown', onKey);
            card.removeEventListener('click', onClick);
            resolve(result);
        };
        const onClick = (event) => done(event.target.closest('[data-mo-close]') || !opens ? 'closed' : 'opened');
        // The clock stands still while someone is reading.
        const hold = (event) => {
            if (event.pointerType === 'touch' || card.classList.contains('is-held')) return;
            clearTimeout(timer);
            left = Math.max(2500, left - (Date.now() - since));
            card.classList.add('is-held');
        };
        const release = (event) => {
            if (event.pointerType === 'touch' || !card.classList.contains('is-held')) return;
            card.classList.remove('is-held');
            run();
        };
        card.addEventListener('click', onClick);
        card.addEventListener('pointerenter', hold);
        card.addEventListener('pointerleave', release);
        document.addEventListener('keydown', onKey);
        run();
    });
    host.inert = true;
    host.classList.add('is-leaving');
    return { how, left: wait(LEAVE_MS).then(() => { host.remove(); gone?.(); }) };
}
