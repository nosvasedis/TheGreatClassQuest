// features/parent/scene.js: the painted cottage above the family's letter, its chimney smoke and
// weather, the slow depth while the page scrolls, and the class pet that waits by the letter.
import { doorstepAir, doorstepPicture } from './doorstep.mjs';

const pictureSrc = (view, name) => new URL(`../../assets/family-home/${view}-${name}.avif`, import.meta.url).href;
const calm = () => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

/** Puts up the picture for this month and hour; nothing is redrawn while it still fits. */
export function dressScene(screen, time) {
    const box = screen?.querySelector('[data-parent-scene]');
    if (!box) return;
    const name = doorstepPicture(new Date(), time);
    if (box.dataset.look === name) return;
    box.dataset.look = name;
    box.dataset.air = doorstepAir();
    box.innerHTML = `
        <div class="fp-world">
            <picture>
                <source media="(min-width: 700px)" srcset="${pictureSrc('wide', name)}">
                <img class="fp-world__pic" src="${pictureSrc('phone', name)}" alt="" decoding="async" draggable="false">
            </picture>
            <span class="fp-smoke"><i></i><i></i><i></i></span>
        </div>
        <div class="fp-air">${'<i></i>'.repeat(9)}</div>`;
    const img = box.querySelector('img');
    const show = () => box.classList.add('is-in');
    if (img.complete && img.naturalWidth) show();
    else img.addEventListener('load', show, { once: true });
}

/** The painting stays a little behind while the letter slides up over it. */
export function wireSceneDepth(screen) {
    const main = screen?.querySelector('.fp-main');
    const box = screen?.querySelector('[data-parent-scene]');
    const nav = screen?.querySelector('.fp-nav');
    if (!main || !box || main.dataset.fpDepth) return;
    main.dataset.fpDepth = '1';
    let waiting = false;
    main.addEventListener('scroll', () => {
        if (waiting) return;
        waiting = true;
        requestAnimationFrame(() => {
            waiting = false;
            const y = Math.min(main.scrollTop, 420);
            if (!calm()) box.style.transform = y ? `translate3d(0, ${(y * 0.38).toFixed(1)}px, 0)` : '';
            // On a computer the ribbons stay in reach at the top once the book has slid under them.
            nav?.classList.toggle('is-stuck', main.scrollTop > nav.offsetTop - 2 && getComputedStyle(nav).position === 'sticky');
        });
    }, { passive: true });
}

/**
 * The child's pet beside the letter on Home. It is drawn by the class game's own code, fetched
 * once the page is quiet, so a phone shows the letter first.
 */
export function greetPet(root, snapshot) {
    const slot = root?.querySelector('[data-parent-pet-art]');
    const pet = snapshot?.familiar;
    if (!slot || !pet?.typeId || slot.dataset.done) return;
    slot.dataset.done = '1';
    const go = async () => {
        try {
            const [fam, progression] = await Promise.all([import('../familiars.js'), import('../familiarProgression.mjs')]);
            if (!slot.isConnected || !fam.FAMILIAR_TYPES[pet.typeId]) return;
            const pending = fam.getPendingFamiliarMoment(pet);
            const egg = pet.state === 'egg' || pending?.from === 0;
            const progress = progression.getFamiliarProgressPercent(progression.getFamiliarProgress(pet, Number(snapshot.progress?.totalStars || 0)));
            slot.innerHTML = fam.familiarArtSvg(pet, snapshot.studentId || '', egg
                ? { egg: true, progress: pending ? 100 : progress, starbond: 0 }
                : { level: pending ? Math.max(1, pending.from) : (pet.level || 1), starbond: 0 });
            slot.closest('.fp-pet')?.classList.add('is-here');
        } catch (error) {
            console.warn('The family pet could not be drawn:', error);
        }
    };
    if (window.requestIdleCallback) window.requestIdleCallback(go, { timeout: 2500 });
    else setTimeout(go, 600);
}
