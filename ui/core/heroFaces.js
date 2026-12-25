// ui/core/heroFaces.js: every portrait of a hero in the teacher's app opens the Hero Stage.
// One listener at the very top (window, capture phase), so no window, card or game below can swallow the
// press. A face that sits inside a button (choosing a hero, taking the roll) leaves the tap to that
// button and opens on press and hold.
import * as state from '../../state.js';
import { createHeroIndex, findHeroFace } from './heroFace.mjs';

const HOLD_MS = 430;
const HOLD_SLACK = 10;
const indexOf = createHeroIndex();
export const heroIndex = () => indexOf(state.get('allStudents'));

const shown = (id) => { const el = document.getElementById(id); return Boolean(el && !el.classList.contains('hidden')); };
/** The School Office and the Family Portal have their own pages for a child. */
const teacherIsHere = () => !shown('secretary-screen') && !shown('parent-screen');
export const faceUnder = (e) => (teacherIsHere() ? findHeroFace(e.target, { index: heroIndex(), x: e.clientX, y: e.clientY }) : null);

/** A ring of light that fills round a face while it is held. */
function holdRing(el) {
    const r = el.getBoundingClientRect();
    const size = Math.max(r.width, r.height) + 16;
    const ring = document.createElement('div');
    ring.className = 'hero-hold';
    ring.innerHTML = '<svg viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="50" r="46" pathLength="1"/></svg>';
    Object.assign(ring.style, { width: `${size}px`, height: `${size}px`, left: `${r.left + r.width / 2 - size / 2}px`, top: `${r.top + r.height / 2 - size / 2}px` });
    ring.style.setProperty('--hold', `${HOLD_MS - 110}ms`);
    (document.fullscreenElement || document.body).append(ring);
    return ring;
}

let wired = false;
/** `open(el, studentId)` shows the hero; `prewarm()` brings its files before the press lands. */
export function setupHeroFaces({ open, prewarm }) {
    if (wired) return;
    wired = true;
    let held = null;
    let swallow = 0;

    const letGo = () => {
        if (!held) return;
        clearTimeout(held.timer);
        clearTimeout(held.ringTimer);
        held.ring?.remove();
        held = null;
    };

    window.addEventListener('pointerover', (e) => {
        if (e.pointerType === 'touch') return;
        const face = faceUnder(e);
        if (!face) return;
        prewarm();
        if (!face.hold) face.el.classList.add('cursor-pointer');
    }, { capture: true, passive: true });

    window.addEventListener('pointerdown', (e) => {
        letGo();
        swallow = 0;
        if (e.button > 0 || !e.isPrimary) return;
        const face = faceUnder(e);
        if (!face) return;
        prewarm();
        if (!face.hold) return;
        const hold = held = { x: e.clientX, y: e.clientY };
        hold.ringTimer = setTimeout(() => { hold.ring = holdRing(face.el); }, 110);
        hold.timer = setTimeout(() => {
            letGo();
            if (!face.el.isConnected) return;
            swallow = Infinity; // the click that ends this hold belongs to nobody
            navigator.vibrate?.(12);
            open(face.el, face.studentId);
        }, HOLD_MS);
    }, { capture: true, passive: true });

    window.addEventListener('pointermove', (e) => {
        if (held && Math.hypot(e.clientX - held.x, e.clientY - held.y) > HOLD_SLACK) letGo();
    }, { capture: true, passive: true });
    window.addEventListener('pointerup', () => {
        letGo();
        if (swallow) swallow = performance.now() + 80;
    }, { capture: true, passive: true });
    window.addEventListener('pointercancel', () => { letGo(); swallow = 0; }, { capture: true, passive: true });
    window.addEventListener('contextmenu', (e) => { if (held || swallow > performance.now()) e.preventDefault(); }, true);

    window.addEventListener('click', (e) => {
        if (swallow > performance.now()) {
            swallow = 0;
            e.preventDefault();
            e.stopImmediatePropagation();
            return;
        }
        swallow = 0;
        const face = faceUnder(e);
        if (!face || face.hold) return;
        e.preventDefault();
        e.stopImmediatePropagation();
        open(face.el, face.studentId);
    }, true);

    // The card's files come in a quiet moment, so even the first press opens at once.
    const later = window.requestIdleCallback || ((fn) => setTimeout(fn, 1200));
    setTimeout(() => later(prewarm), 4000);
}
