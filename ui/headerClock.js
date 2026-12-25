// ui/headerClock.js
// Paints the header date and clock as separate glyphs, so that when a minute or an
// hour turns only the digits that changed fade out while the new ones fade in
// (styles/header_flourish.css). Also plays the header's entrance when the app opens.
// Shared by the teacher header and the School Office header (.gcq-sky-header).

const reduceMotion = () => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

function glyphCell(token, index, extraClass = '') {
    const cell = document.createElement('span');
    cell.className = `gcq-glyph-cell${extraClass}`;
    cell.style.setProperty('--i', index);
    cell.append(makeGlyph(token));
    return cell;
}

function makeGlyph(token) {
    const glyph = document.createElement('span');
    glyph.className = 'gcq-glyph';
    glyph.dataset.text = token;
    glyph.textContent = token;
    return glyph;
}

function build(el, tokens, joiner, cellClass) {
    el.textContent = '';
    tokens.forEach((token, i) => {
        if (i && joiner) el.append(joiner);
        el.append(glyphCell(token, i, cellClass(token)));
    });
    el.classList.add('gcq-glyphs');
}

/** Old glyph drifts up and fades; the new one rises in beneath it. */
function swap(cell, token, order) {
    const old = cell.querySelector('.gcq-glyph:not(.is-out)');
    if (reduceMotion() || !old) {
        cell.replaceChildren(makeGlyph(token));
        return;
    }
    cell.querySelectorAll('.gcq-glyph.is-out').forEach((g) => g.remove());
    // A small gold glint marks the digit that turned.
    cell.classList.remove('is-turning');
    void cell.offsetWidth;
    cell.classList.add('is-turning');
    window.clearTimeout(cell._gcqTurnTimer);
    cell._gcqTurnTimer = window.setTimeout(() => cell.classList.remove('is-turning'), 1400);
    const next = makeGlyph(token);
    cell.style.setProperty('--o', order);
    old.classList.add('is-out');
    next.classList.add('is-in');
    cell.append(next);
    const done = () => old.remove();
    old.addEventListener('animationend', done, { once: true });
    window.setTimeout(done, 1600);
    next.addEventListener('animationend', () => next.classList.remove('is-in'), { once: true });
}

function paint(el, text, tokens, joiner, cellClass) {
    if (!el || el.dataset.painted === text) return;
    const cells = el.querySelectorAll(':scope > .gcq-glyph-cell');
    const same = el.classList.contains('gcq-glyphs') && cells.length === tokens.length;
    if (!same) {
        build(el, tokens, joiner, cellClass);
    } else {
        // Right-most change first, like the wheels of a little brass counter.
        let order = 0;
        for (let i = tokens.length - 1; i >= 0; i -= 1) {
            const current = cells[i].querySelector('.gcq-glyph:not(.is-out)')?.dataset.text;
            if (current !== tokens[i]) swap(cells[i], tokens[i], order++);
        }
    }
    el.dataset.painted = text;
    el.dataset.text = text;
    el.setAttribute('aria-label', text);
}

export function paintHeaderTime(el, text) {
    paint(el, text, [...text], '', (t) => (t === ':' ? ' gcq-glyph-cell--colon' : ''));
}

export function paintHeaderDate(el, text) {
    paint(el, text, text.split(' '), ' ', () => '');
}

let lastSecond = -1;

/** Updates our Sun-Arc Minute Dial calmly along its 60-second quadratic arc.
 *  When the minute turns (:59 → :00), the star exhales a quiet ripple at the right horn
 *  and fluidly swooshes back along the curved path to :00, gathering the golden trail
 *  behind it in sync with the digit's smooth brass-counter cross-fade. */
function paintSunArc(now) {
    const sec = now.getSeconds();
    const p = (sec / 59).toFixed(4);
    const wrapped = lastSecond >= 0 && sec < lastSecond;
    lastSecond = sec;

    document.querySelectorAll('.gcq-time-wrap').forEach((wrap) => {
        window.clearTimeout(wrap._gcqSwooshTimer);
        if (wrapped && !reduceMotion()) {
            wrap.classList.remove('is-swoosh');
            void wrap.offsetWidth;
            wrap.classList.add('is-swoosh');
            // Fluidly swoosh both star & trail back along the arc to the current second (usually 0)
            wrap.style.setProperty('--sec-s', String(sec));
            wrap.style.setProperty('--sec-p', p);
            wrap._gcqSwooshTimer = window.setTimeout(() => {
                wrap.classList.remove('is-swoosh');
            }, 960);
            return;
        }
        // The timer above may have been cancelled by an early tick: never leave the swoosh on.
        wrap.classList.remove('is-swoosh');
        wrap.style.setProperty('--sec-s', String(sec));
        wrap.style.setProperty('--sec-p', p);
    });
}

/** Every header date and clock on the page (teacher + School Office). */
export function paintHeaderDateTime(now = new Date()) {
    const dateText = now.toLocaleDateString('en-GB', { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' });
    const timeText = now.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' });
    document.querySelectorAll('.gcq-header-date').forEach((el) => paintHeaderDate(el, dateText));
    document.querySelectorAll('.gcq-header-time').forEach((el) => paintHeaderTime(el, timeText));
    paintSunArc(now);
}

/**
 * The header's entrance: title, quote, date words, buttons and clock digits arrive in
 * turn. The intro class stays on (every animation ends on the resting look), so the
 * glyphs never replay; only the gold thread's weave is lifted afterwards, because the
 * Award sky animates the same thread.
 */
export function playHeaderIntro(header) {
    if (!header || reduceMotion()) return;
    header.classList.remove('gcq-hdr-intro', 'gcq-hdr-weave');
    void header.offsetWidth;
    header.classList.add('gcq-hdr-intro', 'gcq-hdr-weave');
    window.clearTimeout(header._gcqWeaveTimer);
    header._gcqWeaveTimer = window.setTimeout(() => header.classList.remove('gcq-hdr-weave'), 2600);
}

/** True while the loading screen still hides the header. */
export function isHeaderCovered() {
    // Empty sky until Lumi has settled on it and her light opens it (ui/homeArrival.js).
    if (document.documentElement.classList.contains('is-lumi-on-her-way')) return true;
    const loading = document.getElementById('loading-screen');
    return Boolean(loading)
        && !loading.classList.contains('hidden')
        && !loading.classList.contains('loading-revealing');
}

/**
 * Plays the entrance once the header can be seen: straight away, or as the loading
 * screen starts to fade if it still covers the app.
 */
export function playHeaderIntroWhenRevealed(header) {
    if (!header) return;
    startPixieDust();
    const loading = document.getElementById('loading-screen');
    if (!isHeaderCovered()) {
        playHeaderIntro(header);
        return;
    }
    const observer = new MutationObserver(() => {
        // On the way into Home, Lumi's own light opens the header when she settles (ui/homeArrival.js).
        if (document.documentElement.classList.contains('is-lumi-on-her-way')) { observer.disconnect(); return; }
        if (isHeaderCovered()) return;
        observer.disconnect();
        // Lumi's woosh is over and the scene is melting away (templates/loading.js#playLoadingExit).
        playHeaderIntro(header);
    });
    observer.observe(loading, { attributes: true, attributeFilter: ['class'] });
    window.setTimeout(() => observer.disconnect(), 30000);
}

// ── Stardust from the header Lumi ───────────────────────────────────
// While she flies over the title (.gcq-pixie, styles/header_flourish.css),
// a speck of stardust is left every so often exactly where she is, and it
// falls and fades from that spot on its own, so it truly drops from her
// instead of following her. Small and faint on purpose. One reading of her
// position per speck; nothing runs while the tab is hidden or she is not
// in the air.
const DUST_EVERY_MS = 170;
let dustTimer = 0;

function dropPixieDust() {
    // Nor while the Team Quest map or the projector has the whole window: the header is away.
    if (document.hidden || document.body.classList.contains('is-map-full') || document.body.classList.contains('projector-mode')) return;
    document.querySelectorAll('.gcq-pixie-lane').forEach((lane) => {
        if (lane.style.opacity === '0' || lane.classList.contains('is-lumi-out')) return;
        const pixie = lane.querySelector('.gcq-pixie');
        if (!pixie) return;
        const now = performance.now();
        const free = specksOf(lane).find((s) => s.until < now);
        if (!free) return;
        const speck = free.el;
        const box = lane.getBoundingClientRect();
        if (!box.width) return;
        if (Number(getComputedStyle(pixie).opacity) < 0.6) return;
        const at = pixie.getBoundingClientRect();
        speck.style.left = `${(at.left + at.width / 2 - box.left + (Math.random() * 6 - 3)).toFixed(1)}px`;
        speck.style.top = `${(at.top + at.height * 0.62 - box.top + (Math.random() * 3)).toFixed(1)}px`;
        speck.style.setProperty('--dx', `${(Math.random() * 8 - 4).toFixed(1)}px`);
        speck.style.setProperty('--fall', `${(9 + Math.random() * 8).toFixed(1)}px`);
        free.until = now + free.ms;
        free.fall ||= speck.getAnimations?.()[0];
        if (!free.fall) return;
        free.fall.currentTime = 0;
        free.fall.play();
    });
}

// The same nine specks fall again and again. Adding and removing one six times a second made the
// browser look through the whole page each time, on every tab.
const SPECKS_PER_LANE = 9;
const specks = new Map();

function specksOf(lane) {
    if (!specks.has(lane)) {
        const pool = Array.from({ length: SPECKS_PER_LANE }, (_, i) => {
            const el = document.createElement('i');
            el.className = i === 4 ? 'gcq-pixie-speck gcq-pixie-speck--spark' : 'gcq-pixie-speck';
            const ms = Math.round(850 + Math.random() * 450);
            el.style.animationDuration = `${ms}ms`;
            return { el, ms, until: 0, fall: null };
        });
        lane.prepend(...pool.map((s) => s.el)); // under her, never over her face
        specks.set(lane, pool);
    }
    return specks.get(lane);
}

/** Starts the header Lumi's stardust (once; safe to call again). */
export function startPixieDust() {
    if (dustTimer || reduceMotion()) return;
    // On the next frame, when the page is being measured anyway: a reading of its own costs twice.
    dustTimer = window.setInterval(() => { if (!document.hidden) requestAnimationFrame(dropPixieDust); }, DUST_EVERY_MS);
}
