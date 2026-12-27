// Home changes from one view to another (the school, a class, another class) as one movement
// instead of being drawn again: the sky and the land stay where they are while the camera flies into the
// class's house, over to another or back out (features/homeHouse/house.js), what belongs to the old view steps aside, the page is
// changed underneath, and what belongs to the new view arrives piece by piece. Parts that say the same in both views (the
// weather, the ribbon, notes and tools that stay) are never touched.
// Used by features/home.js and mobile/home.js. Only transform, translate, scale and opacity move,
// off the main thread; only what is on screen moves at all; reduced motion gets a short cross-fade.

import { skyIsCovered } from './skyWeatherStage.js';
import { houseSetsOff } from './homeHouse/houseDoor.js';

const LEAVE_MS = 230;
const ARRIVE_MS = 620;
const PICTURES_WAIT_MS = 320;
/** On the scene while its camera glides (styles/home_village.css). A page update must leave it there, or the land jumps to its end. */
export const TURN_SCRIPT_CLASSES = ['is-home-turning'];
const [TURNING] = TURN_SCRIPT_CLASSES;
const TURNED_MS = 1800;
const EASE_OUT = 'cubic-bezier(.2, .8, .25, 1)';
const EASE_SPRING = 'cubic-bezier(.25, 1.35, .45, 1)';

/** What a view brings along, in the order it arrives. Pieces inside another piece move with it. */
const PIECES = '.hv-words > .hv-fold, .hv-do > *, .hv-sign, .hv-bunting__cord, .hv-heroes--empty, .hv-heroes .home-party__hero, .hv-edge > .hv-orbs, .hv-tray, .hv-cards > :not(.hv-chronicle, .hv-aside), .ch-page, .hv-aside > *, .hv-flow > *';
const NOTES = '#home-reminders-container > *, .hv-notes > *';

const calm = () => !!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
const scrollerOf = (page) => page.closest('main');
const onScreen = (el) => {
    const r = el.getBoundingClientRect();
    return r.width > 0 && r.height > 0 && r.bottom > 0 && r.top < window.innerHeight * 1.15;
};
const outermost = (list) => { const all = new Set(list); return list.filter((el) => { for (let p = el.parentElement; p; p = p.parentElement) if (all.has(p)) return false; return true; }); };
const pieces = (root) => outermost([...root.querySelectorAll(PIECES)]);

/** `from` and `to` are the piece's place and size at each end; signs hang by `translate`, so they move by `transform`. */
function move(el, { from = [0, 0, 1], to = [0, 0, 1], show, ms, delay = 0, easing }) {
    const byTransform = el.matches('.hv-sign');
    const pose = ([x, y, s]) => (byTransform ? { transform: `translate(${x}px, ${y}px) scale(${s})` } : { translate: `${x}px ${y}px`, scale: String(s) });
    const still = calm();
    const frames = [{ opacity: show ? 0 : 1, ...(still ? {} : pose(from)) }, { opacity: show ? 1 : 0, ...(still ? {} : pose(to)) }];
    return el.animate(frames, { duration: still ? 160 : ms, delay: still ? 0 : delay, easing, fill: show ? 'backwards' : 'both' });
}

/** Moves whatever `change` displaced from its old place to its new one. */
export function glide(elements, change) {
    const before = new Map(calm() ? [] : elements.map((el) => [el, el.getBoundingClientRect()]));
    change();
    before.forEach((a, el) => {
        if (!el.isConnected) return;
        const b = el.getBoundingClientRect();
        const x = a.left - b.left; const y = a.top - b.top;
        if (Math.abs(x) + Math.abs(y) > 1) el.animate([{ translate: `${x}px ${y}px` }, { translate: '0px 0px' }], { duration: 480, easing: EASE_OUT });
    });
}

/** The new view's pictures (faces, the diary's painting) are unpacked before they are needed. */
const unpacked = (root) => Promise.race([
    Promise.all([...root.querySelectorAll('img')].filter((i) => !i.closest('[data-hv-land]') && i.loading !== 'lazy').map((i) => i.decode().catch(() => {}))),
    new Promise((resolve) => setTimeout(resolve, PICTURES_WAIT_MS))
]);

/** True when the page on screen can change in place (Home is open and drawn). */
export const canTurnHome = (page) => !!page?.querySelector('.greeting-panel [data-hv-land] .hv-pic') && page.offsetHeight > 0 && !document.hidden;

/**
 * While the loading screen becomes Home (ui/homeArrival.js): 'dark' = nothing but the empty valley shows, so new
 * data goes in unseen and in place; 'light' = Lumi's light is opening the pieces, so a redraw waits for
 * `gcq:home-open`; '' = Home is simply open.
 */
export function homeOpening() {
    const html = document.documentElement.classList;
    if (html.contains('is-lumi-on-her-way') || skyIsCovered()) return 'dark';
    return html.contains('is-lumi-crossing') ? 'light' : '';
}

const cameraRests = new WeakMap();
/** From now on the land moves to its new place instead of jumping there. */
export function glideCamera(panel) {
    if (!panel) return;
    panel.classList.add(TURNING);
    clearTimeout(cameraRests.get(panel));
    cameraRests.set(panel, setTimeout(() => panel.classList.remove(TURNING), TURNED_MS));
}

/**
 * Changes `page` (.hv-page on screen) into `next` (the new .hv-page, not in the document).
 * `apply` patches the document from one to the other; it is called once the old view has left.
 * Resolves right after it, so buttons are wired while the new view is still arriving.
 */
export async function turnHome({ page, next, apply }) {
    const panel = page.querySelector('.greeting-panel');
    page.closest('.home-fade')?.classList.remove('home-fade');
    panel.classList.remove('is-greeting-intro', 'is-greeting-await');

    // Tools that read the same in both views stay and are only re-labelled.
    const steady = new Set([...page.querySelectorAll('.hv-orbs')].filter((el) => next.querySelector(`.hv-orbs[data-morph-key="${el.dataset.morphKey}"]`)?.textContent === el.textContent));
    const nextNotes = new Set([...next.querySelectorAll(NOTES)].map((n) => n.textContent.trim()));

    // 1. The camera sets off, and what belongs to the old view steps aside.
    glideCamera(panel);
    // The old view stays whole until the class's house is ready and the camera really leaves.
    const { off, near: nearlyThere } = houseSetsOff(page, next); await off;
    scrollerOf(page)?.scrollTo({ top: 0, behavior: calm() ? 'auto' : 'smooth' });

    const leaving = pieces(page).filter((el) => !steady.has(el));
    // The global selection already belongs to the next page; the old controls
    // must not open another class while their departure animation runs.
    leaving.forEach((el) => { el.inert = true; });
    const seen = leaving.filter(onScreen);
    const goodbyes = seen.map((el, i) => move(el, { show: false, to: [0, el.matches('.hv-sign, .hv-words > .hv-fold, .hv-bunting__cord') ? -12 : 16, 0.97], ms: LEAVE_MS, delay: Math.min(i * 10, 90), easing: 'ease-in' }));
    const sameTitle = page.querySelector('[data-greeting-title]')?.dataset.text === next.querySelector('[data-greeting-title]')?.dataset.text;
    const sameLine = page.querySelector('[data-greeting-line]')?.dataset.text === next.querySelector('[data-greeting-line]')?.dataset.text;
    const words = [...(sameTitle ? [] : panel.querySelectorAll('[data-greeting-title] .gw-word')), ...(sameLine ? [] : panel.querySelectorAll('[data-greeting-line] > *'))];
    words.forEach((el, i) => goodbyes.push(move(el, { show: false, to: [0, -14, 1], ms: LEAVE_MS, delay: i * 22, easing: 'ease-in' })));
    // The glow under the name goes and comes with it.
    const underline = (show) => { const n = sameTitle ? null : page.querySelector('[data-greeting-title] .gw-name'); if (n) return n.animate([{ opacity: show ? 0 : 1 }, { opacity: show ? 1 : 0 }], { duration: LEAVE_MS, delay: show && !calm() ? 160 : 0, easing: 'ease-out', fill: show ? 'backwards' : 'both' }); return null; };
    const nameOut = underline(false);
    if (nameOut) goodbyes.push(nameOut);
    const face = panel.querySelector('.greeting-emblem__face');
    const nextFace = next.querySelector('.greeting-emblem__face');
    const newFace = face && nextFace && face.textContent !== nextFace.textContent;
    // On the way to a class's house the old crest stays in its ring until the new one takes its place.
    if (newFace) goodbyes.push({ finished: nearlyThere.then(() => { const out = move(face, { show: false, to: [0, 0, 0.5], ms: 150, easing: 'ease-in' }); goodbyes.push(out); return out.finished; }), cancel() {} });
    const ribbon = next.classList.contains('hv-page--class') !== page.classList.contains('hv-page--class') && panel.querySelector('.hv-ribbon'); if (ribbon) goodbyes.push(move(ribbon, { show: false, to: [0, -10, 1], ms: LEAVE_MS, easing: 'ease-in' }));
    const notes = [...page.querySelectorAll(NOTES)].filter((n) => !n.closest('.hv-flow'));
    notes.filter((n) => !nextNotes.has(n.textContent.trim()) && !n.classList.contains('campfire-entry'))
        .forEach((n) => goodbyes.push(move(n, { show: false, to: [18, 0, 1], ms: LEAVE_MS, easing: 'ease-in' })));

    // The flight has the screen to itself: the new view's words come as the camera arrives.
    await Promise.all([unpacked(next), nearlyThere, ...goodbyes.map((a) => a.finished.catch(() => {}))]);

    // 2. The page is changed while nothing of the old view is to be seen.
    leaving.forEach((el) => el.remove());
    page.querySelectorAll('[data-home-sig]').forEach((el) => el.removeAttribute('data-home-sig'));
    const kept = new Set([...page.querySelectorAll('*')]);
    glide(notes, apply);
    glideCamera(panel); // On a slow computer the change itself takes a while: the camera still gets its whole way.
    goodbyes.forEach((a) => a.cancel());

    // 3. The new view arrives.
    const wait = calm() ? 0 : 60;
    if (newFace) { const f = page.querySelector('.greeting-emblem__face'); if (f) move(f, { show: true, from: [0, 0, 0.4], ms: ARRIVE_MS, easing: EASE_SPRING }); }
    underline(true);
    const newWords = [...(sameTitle ? [] : page.querySelectorAll('[data-greeting-title] .gw-word')), ...(sameLine ? [] : page.querySelectorAll('[data-greeting-line] > *'))];
    newWords.forEach((el, i) => move(el, { show: true, from: [0, 18, 1], ms: 520, delay: i * 55, easing: EASE_OUT }));
    const arriving = pieces(page).filter((el) => !kept.has(el)).filter(onScreen);
    // The people come one after another while the tools and cards follow at their own pace beside them.
    const isPerson = (el) => el.matches('.home-party__hero, .hv-sign');
    const people = arriving.filter(isPerson);
    const step = Math.min(45, 420 / Math.max(1, people.length));
    people.forEach((el, i) => move(el, { show: true, from: [0, el.matches('.hv-sign') ? -16 : 26, 0.7], ms: ARRIVE_MS, delay: wait + i * step, easing: EASE_SPRING }));
    arriving.filter((el) => !isPerson(el)).forEach((el, i) => move(el, { show: true, from: [0, 26, 0.98], ms: ARRIVE_MS, delay: wait + i * 70, easing: EASE_OUT }));
}
