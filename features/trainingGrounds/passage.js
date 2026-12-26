// features/trainingGrounds/passage.js: the way from one Training Grounds game to the next. All games lie in one place
// on the page. The new one appears over the old, which stays whole underneath, so nothing goes empty or jumps: the two
// painted places melt into each other, what stands in them glides the way the teacher went, and a light in the colour
// of the new place passes over the board. Only transform and opacity move.
const LONG = 620;
const GLIDE = 'cubic-bezier(.22, .8, .28, 1)';
const still = () => Boolean(globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches);
const fades = new Map(); // panel → its running fade
const moves = new Map(); // panel → what moves in it
let layer = 1; let wish = 0;

/** Hides every game but the open one, at once. */
export function settlePassage() {
    wish += 1;
    for (const [panel, fade] of fades) { fade.cancel(); if (panel.classList.contains('is-leaving')) panel.classList.add('hidden'); rest(panel); }
    moves.forEach((all) => all.forEach((m) => m.cancel())); moves.clear(); fades.clear(); layer = 1;
}
function rest(panel) {
    panel.classList.remove('is-leaving'); panel.inert = false; panel.style.removeProperty('z-index');
    panel.querySelectorAll('.tg-sweep').forEach((el) => el.remove());
}
function fade(panel, frames, options = {}) {
    const running = panel.animate(frames, { duration: LONG, fill: 'both', ...options });
    fades.get(panel)?.cancel(); fades.set(panel, running); return running;
}
const seen = (panel) => Number(getComputedStyle(panel).opacity);
/** What stands in a game glides out before the other's comes in, so two texts never lie over each other. One already on its way turns round from where it is. */
function glide(panel, way, { out = false, back = false, lite = false } = {}) {
    const old = moves.get(panel) || []; const next = []; const to = out ? -way : way;
    const move = (el, shift, scale, words) => {
        if (!el) return;
        const { translate, scale: size, opacity } = getComputedStyle(el); const options = { duration: LONG, easing: GLIDE, fill: 'both' };
        next.push(el.animate(out ? { translate: [translate, shift], scale: [size, scale] } : { translate: [back ? translate : shift, '0px'], scale: [back ? size : scale, 1] }, options));
        if (words) next.push(el.animate(out ? { opacity: [opacity, 0, 0], offset: [0, 0.36, 1] } : { opacity: [back ? opacity : 0, back ? opacity : 0, 1, 1], offset: [0, 0.26, 0.74, 1] }, { ...options, easing: 'linear' }));
    };
    if (!lite) move(panel.querySelector('.tg-place'), `${to * 2.4}%`, 1.07, false);
    panel.querySelectorAll('.tg-bar__name, .tg-stage > :not(.tg-place, .tg-bar, .tg-sweep)').forEach((el) => move(el, `${to * 2.6}rem`, 1, true));
    old.forEach((m) => m.cancel()); moves.set(panel, next);
}

/**
 * From the open game to `to`. `way`: 1 when its gate is further right, -1 when it is further left.
 * `draw` fills the new game in before anything of it is seen.
 */
export function passTo(from, to, { way = 1, lite = false, draw = () => {} } = {}) {
    const show = () => { to.classList.remove('hidden', 'is-leaving'); to.inert = false; };
    if (!from || from === to || !to.animate || still() || !from.offsetParent) { settlePassage(); from?.classList.add('hidden'); show(); draw(); return; }
    const mine = (wish += 1); const back = fades.has(to); // It is still on the page: the teacher changed their mind.
    const others = [...new Set([from, ...fades.keys()])].filter((p) => p !== to); const was = new Map([...others, to].map((p) => [p, back || p !== to ? seen(p) : 0]));
    const height = (p) => Number(p.style.zIndex) || 0; const under = height(to);
    others.forEach((p) => { p.classList.add('is-leaving'); p.inert = true; }); show(); if (!back) to.style.zIndex = String(layer += 1); draw();
    // Its pieces are already in their places: they come in with the picture, not once more one by one.
    to.getAnimations({ subtree: true }).forEach((a) => { if (a.animationName && a.animationName !== 'tg-burn' && Number.isFinite(a.effect.getComputedTiming().endTime)) a.finish(); });
    others.forEach((p) => {
        // What lies over the new game melts away; what lies under it stays until it is covered.
        const over = back && height(p) > under; fade(p, over ? { opacity: [was.get(p), 0], easing: 'ease-in-out' } : { opacity: [was.get(p), was.get(p), 0], offset: [0, 0.6, 1] });
    });
    glide(from, way, { out: true, lite }); glide(to, way, { back, lite });
    if (!lite) { const light = document.createElement('i'); light.className = 'tg-sweep'; to.querySelector('.tg-stage')?.append(light); light.animate({ transform: [`translateX(${way * 110}%)`, `translateX(${way * -110}%)`] }, { duration: LONG + 160, easing: 'ease-in-out', fill: 'both' }); }
    fade(to, { opacity: [was.get(to), 1], easing: 'cubic-bezier(.35, 0, .35, 1)' }, { duration: LONG * 0.72 });
    setTimeout(() => { if (mine === wish) settlePassage(); }, LONG + 170);
}
