// ui/questRail.js
// The page's own scrollbar: a bead of violet glass on a thread of gold (styles/scrollbars.css). It floats over
// <main>, whose built-in bar is hidden, so scrolling takes no room: every tab is as wide as the screen, and the
// loading screen's valley comes to rest on Home's without a bare strip at the right. The page still scrolls by itself
// (wheel, keys, touch); this only shows where it stands and lets the mouse pull it.
import { beadAt, scrollFor } from './questRailCore.mjs';

/** Clear of the header's hanging cord. */
const HEAD = 26;
/** Room at the lower end for the cloud bar (styles/nav.css) or the phone's dock, awake or asleep. */
const DOCK = 88;
const REST_MS = 1100;

export function setupQuestRail(main = document.querySelector('#app-screen > main')) {
    if (!main || main.dataset.questRail) return;
    main.dataset.questRail = 'ready';
    const rail = document.createElement('div');
    rail.className = 'quest-rail';
    rail.setAttribute('aria-hidden', 'true'); // the page scrolls with the keyboard as always
    rail.hidden = true;
    rail.innerHTML = '<div class="quest-rail__bead"><i class="quest-rail__glass"></i><svg class="quest-rail__star" viewBox="-8.5 -8.5 17 17"><path d="M0-7.6Q1.1-1.1 7.6 0 1.1 1.1 0 7.6-1.1 1.1-7.6 0-1.1-1.1 0-7.6z" fill="#ffd769"/><path d="M0-7.6Q1.1-1.1 7.6 0L0 0z" fill="#fff6d2"/><path d="M0 7.6Q-1.1 1.1-7.6 0L0 0z" fill="#e2a02c"/></svg></div>';
    const [bead] = rail.children;
    const star = bead.lastElementChild;
    main.after(rail);

    let now = null; // what is drawn: { view, full, rail, size, y }
    let held = null; // the pointer's place on the bead while it is pulled
    let frame = 0;
    let resting = 0;

    const draw = () => {
        frame = 0;
        const box = main.getBoundingClientRect();
        const view = main.clientHeight;
        const full = main.scrollHeight;
        const length = Math.round(box.height) - HEAD - DOCK;
        const at = /auto|scroll/.test(getComputedStyle(main).overflowY) ? beadAt({ view, full, top: main.scrollTop, rail: length }) : null;
        rail.hidden = !at;
        if (!at) { now = null; return; }
        if (!now || now.rail !== length || now.head !== box.top) rail.style.cssText = `top:${Math.round(box.top) + HEAD}px;height:${length}px`;
        if (now?.size !== at.size) bead.style.height = `${at.size}px`;
        bead.style.transform = `translateY(${at.y.toFixed(1)}px)`;
        star.style.transform = `rotate(${(at.share * 360).toFixed(1)}deg)`;
        now = { view, full, rail: length, head: box.top, ...at };
    };
    const soon = () => { frame ||= requestAnimationFrame(draw); };

    main.addEventListener('scroll', () => {
        soon();
        rail.classList.add('is-moving');
        clearTimeout(resting);
        resting = setTimeout(() => rail.classList.remove('is-moving'), REST_MS);
    }, { passive: true });

    // The page grows and shrinks with its tabs and their data.
    const sizes = new ResizeObserver(soon);
    sizes.observe(main);
    const watchPages = () => { [...main.children].forEach((el) => sizes.observe(el)); soon(); };
    new MutationObserver(watchPages).observe(main, { childList: true });
    watchPages();

    const pull = (clientY) => main.scrollTo({ top: scrollFor(clientY - rail.getBoundingClientRect().top - held, now), behavior: 'instant' });
    rail.addEventListener('pointerdown', (event) => {
        if (event.button !== 0 || !now) return;
        event.preventDefault();
        const place = event.clientY - bead.getBoundingClientRect().top;
        // On the thread: the bead comes to the hand by its middle.
        held = place >= 0 && place <= now.size ? place : now.size / 2;
        rail.setPointerCapture(event.pointerId);
        rail.classList.add('is-held');
        pull(event.clientY);
    });
    rail.addEventListener('pointermove', (event) => { if (held !== null && now) pull(event.clientY); });
    const letGo = () => { held = null; rail.classList.remove('is-held'); };
    rail.addEventListener('pointerup', letGo);
    rail.addEventListener('pointercancel', letGo);
    rail.addEventListener('lostpointercapture', letGo);
    // The rail lies beside the page, not in it: the wheel over it still moves the page.
    rail.addEventListener('wheel', (event) => {
        if (event.ctrlKey) return;
        event.preventDefault();
        main.scrollBy({ top: event.deltaY * (event.deltaMode === 1 ? 33 : event.deltaMode === 2 ? main.clientHeight : 1), behavior: 'instant' });
    }, { passive: false });
}
