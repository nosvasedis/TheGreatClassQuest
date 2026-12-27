// Brings the Home village to life: the right painted picture for the month, the hour and the
// weather, melting from one to the next, and the sky that carries on from the header's.
// The markup is features/homeVillage.mjs, the clouds and weather features/skyWeatherStage.js.
import { placeHeavens } from '../ui/heavens.js';
import '../styles/home_village.css';
import '../styles/home_sundial.css';
import { getSkyScene, skyIsCovered } from './skyWeatherStage.js';
import { villageLandHtml, villageEarthHtml, villagePicture, towerPicture } from './homeVillage.mjs';
import { villageSrc } from './homeVillageArt.js';
import { VILLAGE_GROUND } from './homeVillageGround.mjs';

/** The land's own melt (`.hv-pic`), and the longer one it shares with the sky at nightfall and daybreak (styles/nightfall.css). */
const MELT_MS = 4200;
const NIGHTFALL_MELT_MS = 8200;

/** The picture the village shows at this moment. */
export function currentVillagePicture(now = new Date()) {
    const scene = getSkyScene() || {};
    return villagePicture(now.getMonth(), scene.light || 'day', scene.tone);
}

/** The land for a fresh drawing of Home, already with the right picture. */
export function currentVillageHtml(view = 'wide') {
    const name = currentVillagePicture();
    return villageLandHtml(villageSrc(view, name), name, view);
}

/** The meadow's own colour carries the page on below the pictures. */
function layGround(name) {
    const colour = VILLAGE_GROUND[name];
    if (colour) document.documentElement.style.setProperty('--hv-ground', colour);
}

/** `main.is-home-open` while the Home tab shows: its land is then the whole page (styles/home_village.css). */
let watchedTab = null;
function markHomeOpen() {
    const tab = document.getElementById('about-tab');
    if (!tab?.parentElement || tab === watchedTab) return;
    watchedTab = tab;
    const mark = () => tab.parentElement?.classList.toggle('is-home-open', !tab.classList.contains('hidden'));
    new MutationObserver(mark).observe(tab, { attributes: true, attributeFilter: ['class'] });
    mark();
}

/** All of Home's land in one go: the village (`view`), the meadow below it, and the treetops at the page's end. */
export function currentLandHtml(view = 'wide') {
    const name = currentVillagePicture();
    layGround(name);
    markHomeOpen();
    return {
        land: currentVillageHtml(view) + villageLandHtml(villageSrc('glade', name), name, 'glade'),
        earth: villageEarthHtml(villageSrc('foot', name), name, villageSrc('glade', name), view === 'tall' ? 14 : 4)
    };
}

/** A piece of the village for the window at the top of a card. */
export const currentCardLandHtml = () => currentVillageHtml('wide').replace(' fetchpriority="high"', ' loading="lazy"');

/** Melts every village on screen (and the projector's land, while it shows) to the picture of the moment. The new one is unpacked first, so nothing stutters. */
export async function syncVillage() {
    const village = currentVillagePicture();
    layGround(village);
    await Promise.all([...document.querySelectorAll('[data-hv-land]')].map(async (land) => {
        const name = land.dataset.hvLand === 'tower' ? towerPicture(village) : village;
        if (land.dataset.hvPicture === name || land.closest('.hidden')) return;
        const first = !land.querySelector('.hv-pic');
        const before = land.dataset.hvPicture;
        land.dataset.hvPicture = name;
        const img = new Image();
        img.className = first ? 'hv-pic' : 'hv-pic is-arriving'; img.alt = ''; img.draggable = false; img.decoding = 'sync';
        img.src = villageSrc(land.dataset.hvLand, name);
        try { await img.decode(); } catch (_) { // offline: the old picture stays, and the next drawing tries again
            if (land.dataset.hvPicture === name) land.dataset.hvPicture = before;
            return;
        }
        if (land.dataset.hvPicture !== name || !land.isConnected) return;
        const old = [...land.querySelectorAll('.hv-pic')];
        if (first) { land.prepend(img); return; }
        // Nobody sees it yet: the loading screen already shows this picture, so Home must too when it steps aside.
        if (skyIsCovered()) { img.classList.remove('is-arriving'); old.at(-1).after(img); old.forEach((n) => n.remove()); return; }
        old.at(-1).after(img);
        requestAnimationFrame(() => requestAnimationFrame(() => img.classList.remove('is-arriving')));
        setTimeout(() => old.forEach((n) => n.remove()), document.documentElement.classList.contains('is-nightfall') ? NIGHTFALL_MELT_MS : MELT_MS);
    }));
}

/** The header on screen: the computer's, or the phone's. */
const headerNow = () => ['award-header-atmosphere', 'm-teacher-header'].map((id) => document.getElementById(id)).find((el) => el?.offsetHeight);

/** The header's height, so its glow runs on into Home's sky at exactly the same place. */
function measureHeader() {
    const head = headerNow();
    if (head) document.documentElement.style.setProperty('--hv-head', `${head.offsetHeight}px`);
}

/** The bounty board stands on the last stretch of meadow; the page keeps that much room for it. */
function measureBounties() {
    const board = document.getElementById('bounty-board-container');
    document.documentElement.style.setProperty('--hv-bounty', `${board?.offsetHeight || 0}px`);
    if (board && !board.dataset.hvWatched && typeof ResizeObserver !== 'undefined') {
        board.dataset.hvWatched = '1';
        new ResizeObserver(measureBounties).observe(board);
    }
}

let watched = null;
let awake = false;
/** On every drawing of Home; listens only once to the live sky and the header. */
export function wakeVillage() {
    measureHeader();
    placeHeavens();
    measureBounties();
    if (!awake) {
        awake = true;
        window.addEventListener('gcq:sky-scene', () => { void syncVillage(); });
    }
    const head = headerNow();
    if (head && head !== watched && typeof ResizeObserver !== 'undefined') {
        watched = head;
        new ResizeObserver(measureHeader).observe(head);
    }
}
