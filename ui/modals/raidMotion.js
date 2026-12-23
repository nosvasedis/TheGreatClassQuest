// ui/modals/raidMotion.js — the soft changes the Realm Raid hall, strikes and films share: a thing fades
// in, or fades out and is gone. Opacity and transform only. They run as script animations, so they also
// work where the raid's stylesheets switch CSS animations off (reduced motion keeps the fade, not the move).

/** Fades `el` in, from a few pixels away when asked. */
export function fadeIn(el, { delay = 0, x = 0, y = 0, ms = 500 } = {}) {
    if (!el?.animate) return;
    const moves = x || y;
    el.animate([
        { opacity: 0, ...(moves ? { transform: `translate(${x}px, ${y}px)` } : {}) },
        { opacity: 1, ...(moves ? { transform: 'none' } : {}) }
    ], { duration: ms, delay, easing: 'cubic-bezier(.2, .7, .2, 1)', fill: 'backwards' });
}

/** Fades `el` out from however visible it is now, then removes it. */
export function fadeOut(el, ms = 300) {
    if (!el) return;
    if (!el.animate) { el.remove(); return; }
    el.inert = true;
    el.style.pointerEvents = 'none';
    el.animate([{ opacity: getComputedStyle(el).opacity }, { opacity: 0 }], { duration: ms, easing: 'ease-out', fill: 'forwards' });
    setTimeout(() => el.remove(), ms + 40);
}

/** Resolves when every picture in `root` can be painted at once, or after `wait` ms. */
export function picturesReady(root, wait = 700) {
    const pictures = [...root.querySelectorAll('img')].map((img) => img.decode?.().catch(() => {}));
    return Promise.race([Promise.all(pictures), new Promise((resolve) => setTimeout(resolve, wait))]);
}
