// Dev and test only: watches what a page shows, frame by frame, and says where something blinked, popped or jumped.
// Runs inside the page (tests/browser/home-arrival-smooth.test.mjs, or by hand in the console of home-arrival-preview.html):
//   const watch = startSmoothWatch({ roots: ['#app-screen'] }); … ; watch.stop() → { frames, faults: [...] }
//
// A *piece* is anything with a look of its own: words, a picture, a drawing, a painted box. For each one the watch
// keeps how much of it can be seen: its own opacity times that of everything it stands in, and none of it before a
// clip or a covering screen lets it through. A piece drawn anew counts as the same one when it says the same thing.
//   blink  it could be seen, faded, and came back (or was gone and came back)
//   pop    it was not there and stood there whole one frame later
//   early  it showed while the page should still be empty (`emptyWhile()`), and it is not `scenery`
//   jump   it could be seen and stood somewhere else one frame later. What a camera carries along (`camera()`, a
//          selector while one flies) may move fast, but must not lurch: go far more than twice as fast from one frame to the next
/** `stepped`: whoever moves the page's clock calls `tick()` once per frame (e2e/steppedPage.cjs). */
export function startSmoothWatch({ roots, ignore = '', cover = '#loading-screen', stepped = false, scenery = '', emptyWhile = () => false, camera = () => '' }) {
    const SEEN = 0.55; const DIP = 0.22; const POP = 0.6; const POP_PER_MS = 1 / 45; const JUMP_PX = 14;
    const faults = []; const known = new Map(); const ids = new WeakMap(); const keys = new WeakMap();
    const began = performance.now(); let last = began; let frames = 0; let slowest = 0; let running = true;

    const nameOf = (el) => {
        const cls = String(el.className?.baseVal ?? el.className).split(/\s+/).filter((c) => c && !/^(is-|has-)/.test(c)).slice(0, 2).join('.');
        return `${el.tagName.toLowerCase()}${cls ? `.${cls}` : ''}`;
    };
    const ownWords = (el) => [...el.childNodes].filter((n) => n.nodeType === 3).map((n) => n.textContent.trim()).join(' ').trim();
    const isPiece = (el, css) => el instanceof SVGSVGElement || el instanceof HTMLImageElement || Boolean(ownWords(el))
        || (css.backgroundImage !== 'none') || (css.backgroundColor !== 'rgba(0, 0, 0, 0)');

    // What breathes by itself for ever (a twinkle, the clock's colon, a goose's wings) is alive, not blinking.
    const alive = new WeakMap();
    const loops = (el) => {
        if (!alive.has(el)) alive.set(el, el.getAnimations().some((a) => a.effect?.getTiming().iterations === Infinity && a.effect.getKeyframes().some((k) => 'opacity' in k || 'visibility' in k)));
        return alive.get(el);
    };

    function look(el, above, out, clipped = false) {
        if (ignore && el.matches(ignore)) return;
        const css = getComputedStyle(el);
        if (css.display === 'none' || (css.animationIterationCount.includes('infinite') && loops(el))) return;
        let shown = above * Number(css.opacity);
        if (css.clipPath.startsWith('circle(0px')) shown = 0;
        clipped ||= /^circle|^inset\(-40%/.test(css.clipPath); // the edge of the light uncovers it bit by bit
        const self = css.visibility === 'hidden' ? 0 : shown;
        if (isPiece(el, css)) {
            const box = el.getBoundingClientRect();
            const inside = box.bottom > 0 && box.top < innerHeight - 4 && box.right > 0 && box.left < innerWidth;
            if (box.width > 2 && box.height > 2) out.push({ el, shown: self, inside, clipped, x: box.left + box.width / 2, y: box.top + box.height / 2, box });
        }
        // What a stylesheet draws on an element (a cord, a glow) counts too.
        for (const side of ['::before', '::after']) {
            const art = getComputedStyle(el, side);
            if (art.content === 'none' || art.content === 'normal' || art.display === 'none' || art.animationIterationCount.includes('infinite')) continue;
            if (art.content === '""' && art.backgroundImage === 'none' && art.backgroundColor === 'rgba(0, 0, 0, 0)') continue;
            const box = el.getBoundingClientRect();
            const inside = box.bottom > 0 && box.top < innerHeight - 4 && box.right > 0 && box.left < innerWidth;
            out.push({ el, side, shown: self * Number(art.opacity), inside, clipped, x: box.left + box.width / 2, y: box.top + box.height / 2, box });
        }
        if (el instanceof SVGElement) return;
        for (const child of el.children) look(child, shown, out, clipped);
    }

    const say = (what, one, more) => faults.push({ what, name: one.name, words: one.words, at: Math.round(last - began), clock: Math.round(last), place: `${Math.round(one.x)},${Math.round(one.y)}`, ...more });

    function frame() {
        if (!running) return;
        const now = performance.now(); const gap = Math.max(1, now - last); last = now; frames += 1; slowest = Math.max(slowest, gap);
        const covered = document.querySelector(cover);
        const veil = covered && !covered.classList.contains('hidden') ? Number(getComputedStyle(covered).opacity) : 0;
        const out = [];
        roots.forEach((root) => document.querySelectorAll(root).forEach((el) => look(el, 1, out)));
        const empty = veil < 0.02 && emptyWhile();
        const here = new Set();
        // Twins (two pieces that say the same) keep their own number while they stand, whoever joins or leaves them.
        const held = new Set(); const keyOf = (piece) => keys.get(piece.el)?.[piece.side || ''];
        out.forEach((piece) => { const key = keyOf(piece); if (key) held.add(key); });
        for (const piece of out) {
            const { el } = piece;
            let base = ids.get(el);
            if (!base) { base = `${nameOf(el)}|${ownWords(el).slice(0, 40) || el.textContent.trim().slice(0, 40) || (el.getAttribute('src') || '').slice(-40) || (el.parentElement?.closest('button, a, li, article, section, [data-morph-key]')?.textContent.trim().slice(0, 40) ?? '')}`; ids.set(el, base); }
            if (piece.side) base += piece.side;
            let key = keyOf(piece);
            if (!key) {
                let n = 1; while (held.has(`${base}|${n}`)) n += 1;
                key = `${base}|${n}`; held.add(key);
                keys.set(el, { ...keys.get(el), [piece.side || '']: key });
            }
            here.add(key);
            const shown = piece.shown * (1 - veil);
            let one = known.get(key);
            if (!one) { one = { name: nameOf(el) + (piece.side || ''), words: ownWords(el).slice(0, 30), shown: 0, peak: 0, low: 1, x: piece.x, y: piece.y, told: new Set() }; known.set(key, one); }
            const tell = (what, more) => { if (!one.told.has(what)) { one.told.add(what); say(what, one, more); } };
            // Two frames running: in the very frame she lands, the first pieces may already be on their way.
            const early = empty && shown > 0.08 && piece.inside && !piece.clipped && !(scenery && el.matches(scenery));
            if (early && one.early) tell('early', { to: +shown.toFixed(2) });
            one.early = early;
            if (veil < 0.02 && piece.inside && one.inside !== false) {
                if (!one.clipped && !piece.clipped && shown - one.shown > POP && (shown - one.shown) / gap > POP_PER_MS) tell('pop', { from: +one.shown.toFixed(2), to: +shown.toFixed(2), gap: Math.round(gap) });
                if (one.box && (one.shown > 0 || shown > 0)) {
                    // Growing at one side is no jump: the edge that moved least counts.
                    const least = (...ways) => Math.min(...ways.map(Math.abs));
                    const a = one.box; const b = piece.box;
                    const far = Math.hypot(least(a.left - b.left, a.right - b.right, piece.x - one.x), least(a.top - b.top, a.bottom - b.bottom, piece.y - one.y));
                    const carried = camera(); const rides = carried && el.closest(carried); const before = one.far || 0; one.far = far / gap;
                    if (one.shown > SEEN && shown > SEEN && far > JUMP_PX && far / gap > 0.9 && !(rides && far / gap < before * 2.2 + 0.9)) tell('jump', { px: Math.round(far), gap: Math.round(gap) });
                }
            }
            if (one.peak > SEEN && piece.inside) {
                one.low = Math.min(one.low, shown);
                if (one.peak - one.low > DIP && shown - one.low > DIP) tell('blink', { from: +one.peak.toFixed(2), low: +one.low.toFixed(2) });
            }
            if (shown >= one.peak) { one.peak = shown; one.low = shown; } // still rising: a fade in is no blink
            one.shown = shown; one.x = piece.x; one.y = piece.y; one.box = piece.box; one.inside = piece.inside; one.clipped = piece.clipped;
        }
        known.forEach((one, key) => { if (!here.has(key)) { if (one.peak > SEEN) one.low = 0; one.shown = 0; } });
        if (!stepped) requestAnimationFrame(frame);
    }
    if (!stepped) requestAnimationFrame(frame);
    return { tick: frame, faults, stop() { running = false; return { frames, slowest: Math.round(slowest), pieces: known.size, seen: [...known.values()].filter((o) => o.shown > SEEN).length, faults }; } };
}
