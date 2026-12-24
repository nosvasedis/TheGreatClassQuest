// Brings the Home village to life: the right painted picture for the month, the hour and the
// weather, melting from one to the next, and the sky that carries on from the header's.
// The markup is features/homeVillage.mjs, the clouds and weather features/skyWeatherStage.js.
import '../styles/home_village.css';
import { getSkyScene } from './skyWeatherStage.js';
import { villageLandHtml, villagePicture, towerPicture } from './homeVillage.mjs';
import { villageSrc } from './homeVillageArt.js';

const MELT_MS = 4200;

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

/** Melts every village on screen (and the projector's land, while it shows) to the picture of the moment. The new one is unpacked first, so nothing stutters. */
export async function syncVillage() {
    const village = currentVillagePicture();
    await Promise.all([...document.querySelectorAll('[data-hv-land]')].map(async (land) => {
        const name = land.dataset.hvLand === 'tower' ? towerPicture(village) : village;
        if (land.dataset.hvPicture === name || land.closest('.hidden')) return;
        const first = !land.querySelector('.hv-pic');
        land.dataset.hvPicture = name;
        const img = new Image();
        img.className = first ? 'hv-pic' : 'hv-pic is-arriving'; img.alt = ''; img.draggable = false; img.decoding = 'async';
        img.src = villageSrc(land.dataset.hvLand, name);
        try { await img.decode(); } catch (_) { return; } // offline: the old picture stays
        if (land.dataset.hvPicture !== name || !land.isConnected) return;
        const old = [...land.querySelectorAll('.hv-pic')];
        if (first) { land.prepend(img); return; }
        old.at(-1).after(img);
        requestAnimationFrame(() => requestAnimationFrame(() => img.classList.remove('is-arriving')));
        setTimeout(() => old.forEach((n) => n.remove()), MELT_MS);
    }));
}

/** The header on screen: the computer's, or the phone's. */
const headerNow = () => ['award-header-atmosphere', 'm-teacher-header'].map((id) => document.getElementById(id)).find((el) => el?.offsetHeight);

/** The header's height, so its glow runs on into Home's sky at exactly the same place. */
function measureHeader() {
    const head = headerNow();
    if (head) document.documentElement.style.setProperty('--hv-head', `${head.offsetHeight}px`);
}

let watched = null;
let awake = false;
/** On every drawing of Home; listens only once to the live sky and the header. */
export function wakeVillage() {
    measureHeader();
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
