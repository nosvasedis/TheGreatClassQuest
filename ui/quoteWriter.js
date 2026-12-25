// ui/quoteWriter.js
// Real glyph-by-glyph cursive quill writer for the header daily quote.
// Every character has calibrated Fredoka-aligned stroke geometry smoothed into
// continuous quadratic curves. An ephemeral SVG overlay (<svg class="gcq-qink">)
// draws each stroke in glowing wet gold ink directly beneath the exact brass
// nib pixel, then dries smoothly into crisp Fredoka text as the quill moves on.

import { isHeaderCovered } from './headerClock.js';
import { detectLowPowerTier } from '../utils/devicePerformance.mjs';

const SVG_NS = 'http://www.w3.org/2000/svg';
const DUST_POOL = 6;
const INK_PX_PER_SEC = 185;   // Calm, readable physical nib speed along wet ink
const LIFT_SPEED_MULT = 1.95; // Natural faster glide while hovering between strokes/words
const WORD_PAUSE_MS = 48;     // Tiny breath at spaces between words
const PUNCT_PAUSE_MS = 105;   // Brief poise after punctuation (.,!?)
const MIN_DRAW_MS = 4200;
const MAX_DRAW_MS = 10500;
const STROKE_LIFT_PX = 3.2;   // Subtle pen lift between multi-stroke letters (i-dot, t-bar)
const WORD_LIFT_PX = 6.0;     // Graceful arc across spaces
const NIB_FRAC_X = 2.2 / 24;  // Exact brass nib tip inside HEADER_ICON_QUILL viewBox
const NIB_FRAC_Y = 21.8 / 24;

const reduceMotion = () =>
    typeof window !== 'undefined' && Boolean(window.matchMedia?.('(prefers-reduced-motion: reduce)').matches);

/**
 * Calibrated handwritten stroke coordinates [x, y] (0..1 within Fredoka line-box):
 *   caps top ≈ 0.24   ascender ≈ 0.22   x-height top ≈ 0.40   baseline ≈ 0.78   descender ≈ 0.94
 * Multiple sub-arrays denote true pen lifts (dot on i/j/!/ ?, bar on t/f/A/E/F/H/I/T, etc.).
 */
const GLYPH_STROKES = {
    a: [[[0.78,0.46],[0.52,0.40],[0.24,0.48],[0.20,0.68],[0.42,0.78],[0.70,0.72],[0.78,0.46],[0.80,0.78]]],
    b: [[[0.22,0.22],[0.22,0.78],[0.28,0.52],[0.54,0.40],[0.78,0.50],[0.78,0.70],[0.52,0.78],[0.24,0.72]]],
    c: [[[0.78,0.47],[0.52,0.40],[0.24,0.50],[0.22,0.68],[0.48,0.78],[0.80,0.72]]],
    d: [[[0.76,0.48],[0.50,0.40],[0.22,0.50],[0.22,0.70],[0.48,0.78],[0.76,0.68]], [[0.78,0.22],[0.78,0.78]]],
    e: [[[0.20,0.58],[0.78,0.58],[0.72,0.43],[0.48,0.40],[0.22,0.52],[0.24,0.72],[0.52,0.78],[0.80,0.72]]],
    f: [[[0.74,0.24],[0.52,0.22],[0.44,0.38],[0.44,0.78]], [[0.22,0.44],[0.70,0.44]]],
    g: [[[0.76,0.46],[0.48,0.40],[0.22,0.50],[0.24,0.70],[0.50,0.78],[0.76,0.66]], [[0.78,0.44],[0.76,0.88],[0.54,0.95],[0.28,0.90]]],
    h: [[[0.20,0.22],[0.20,0.78],[0.24,0.52],[0.52,0.40],[0.78,0.50],[0.78,0.78]]],
    i: [[[0.50,0.42],[0.50,0.78]], [[0.50,0.26],[0.52,0.28]]],
    j: [[[0.56,0.42],[0.54,0.88],[0.36,0.95],[0.20,0.89]], [[0.56,0.26],[0.58,0.28]]],
    k: [[[0.22,0.22],[0.22,0.78]], [[0.76,0.41],[0.26,0.60],[0.78,0.78]]],
    l: [[[0.48,0.22],[0.48,0.74],[0.62,0.78]]],
    m: [[[0.12,0.78],[0.12,0.42],[0.30,0.41],[0.48,0.54],[0.48,0.78],[0.50,0.48],[0.70,0.41],[0.88,0.52],[0.88,0.78]]],
    n: [[[0.20,0.78],[0.20,0.42],[0.48,0.40],[0.78,0.50],[0.78,0.78]]],
    o: [[[0.50,0.40],[0.24,0.48],[0.20,0.66],[0.44,0.78],[0.76,0.72],[0.80,0.52],[0.52,0.40]]],
    p: [[[0.22,0.42],[0.22,0.94]], [[0.24,0.48],[0.52,0.40],[0.78,0.50],[0.76,0.70],[0.50,0.78],[0.24,0.70]]],
    q: [[[0.76,0.48],[0.50,0.40],[0.22,0.50],[0.24,0.70],[0.50,0.78],[0.76,0.68]], [[0.78,0.42],[0.78,0.94]]],
    r: [[[0.26,0.78],[0.26,0.44],[0.48,0.40],[0.76,0.44]]],
    s: [[[0.76,0.46],[0.50,0.40],[0.24,0.47],[0.32,0.57],[0.68,0.62],[0.76,0.71],[0.48,0.78],[0.20,0.73]]],
    t: [[[0.50,0.27],[0.48,0.73],[0.66,0.78]], [[0.24,0.42],[0.74,0.42]]],
    u: [[[0.22,0.42],[0.22,0.68],[0.46,0.78],[0.74,0.68],[0.78,0.42],[0.80,0.78]]],
    v: [[[0.18,0.42],[0.50,0.78],[0.82,0.42]]],
    w: [[[0.12,0.42],[0.30,0.78],[0.50,0.50],[0.70,0.78],[0.88,0.42]]],
    x: [[[0.22,0.42],[0.78,0.78]], [[0.78,0.42],[0.22,0.78]]],
    y: [[[0.18,0.42],[0.48,0.76]], [[0.82,0.42],[0.42,0.90],[0.24,0.95]]],
    z: [[[0.20,0.42],[0.80,0.42],[0.20,0.78],[0.80,0.78]]],
    A: [[[0.16,0.78],[0.50,0.24],[0.84,0.78]], [[0.28,0.58],[0.72,0.58]]],
    B: [[[0.22,0.24],[0.22,0.78]], [[0.22,0.25],[0.64,0.26],[0.76,0.39],[0.52,0.50],[0.24,0.50],[0.70,0.54],[0.78,0.67],[0.60,0.78],[0.22,0.78]]],
    C: [[[0.82,0.32],[0.54,0.24],[0.24,0.34],[0.20,0.58],[0.38,0.76],[0.66,0.78],[0.84,0.69]]],
    D: [[[0.22,0.24],[0.22,0.78]], [[0.22,0.25],[0.62,0.28],[0.80,0.51],[0.62,0.75],[0.22,0.78]]],
    E: [[[0.78,0.25],[0.22,0.25],[0.22,0.78],[0.80,0.78]], [[0.22,0.50],[0.68,0.50]]],
    F: [[[0.78,0.25],[0.22,0.25],[0.22,0.78]], [[0.22,0.50],[0.68,0.50]]],
    G: [[[0.80,0.32],[0.54,0.24],[0.24,0.34],[0.20,0.58],[0.38,0.76],[0.74,0.75],[0.80,0.54],[0.54,0.54]]],
    H: [[[0.20,0.24],[0.20,0.78]], [[0.80,0.24],[0.80,0.78]], [[0.20,0.50],[0.80,0.50]]],
    I: [[[0.34,0.25],[0.66,0.25]], [[0.50,0.25],[0.50,0.78]], [[0.34,0.78],[0.66,0.78]]],
    J: [[[0.70,0.24],[0.68,0.68],[0.46,0.78],[0.22,0.70]]],
    K: [[[0.22,0.24],[0.22,0.78]], [[0.78,0.25],[0.24,0.53],[0.80,0.78]]],
    L: [[[0.24,0.24],[0.24,0.78],[0.80,0.78]]],
    M: [[[0.14,0.78],[0.20,0.25],[0.50,0.58],[0.80,0.25],[0.86,0.78]]],
    N: [[[0.20,0.78],[0.20,0.25],[0.80,0.78],[0.80,0.25]]],
    O: [[[0.50,0.24],[0.24,0.34],[0.20,0.58],[0.44,0.78],[0.74,0.70],[0.80,0.44],[0.52,0.24]]],
    P: [[[0.22,0.78],[0.22,0.25],[0.66,0.26],[0.78,0.40],[0.60,0.53],[0.22,0.53]]],
    Q: [[[0.50,0.24],[0.24,0.34],[0.20,0.58],[0.44,0.78],[0.74,0.70],[0.80,0.44],[0.52,0.24]], [[0.56,0.64],[0.84,0.84]]],
    R: [[[0.22,0.78],[0.22,0.25],[0.64,0.26],[0.78,0.39],[0.56,0.52],[0.24,0.52],[0.80,0.78]]],
    S: [[[0.76,0.31],[0.50,0.24],[0.24,0.32],[0.30,0.47],[0.70,0.56],[0.78,0.70],[0.48,0.78],[0.20,0.71]]],
    T: [[[0.16,0.25],[0.84,0.25]], [[0.50,0.25],[0.50,0.78]]],
    U: [[[0.20,0.25],[0.22,0.64],[0.50,0.78],[0.78,0.64],[0.80,0.25]]],
    V: [[[0.16,0.25],[0.50,0.78],[0.84,0.25]]],
    W: [[[0.12,0.25],[0.28,0.78],[0.50,0.44],[0.72,0.78],[0.88,0.25]]],
    X: [[[0.20,0.25],[0.80,0.78]], [[0.80,0.25],[0.20,0.78]]],
    Y: [[[0.18,0.25],[0.50,0.51],[0.82,0.25]], [[0.50,0.51],[0.50,0.78]]],
    Z: [[[0.20,0.25],[0.80,0.25],[0.20,0.78],[0.80,0.78]]],
    '.': [[[0.46,0.74],[0.54,0.78]]],
    ',': [[[0.54,0.73],[0.42,0.90]]],
    '!': [[[0.50,0.24],[0.50,0.60]], [[0.50,0.74],[0.52,0.78]]],
    '?': [[[0.24,0.34],[0.50,0.24],[0.76,0.32],[0.68,0.48],[0.48,0.58]], [[0.48,0.74],[0.50,0.78]]],
    "'": [[[0.50,0.24],[0.44,0.40]]],
    '-': [[[0.22,0.54],[0.78,0.54]]],
    ';': [[[0.52,0.46],[0.54,0.50]], [[0.54,0.73],[0.42,0.90]]],
    ':': [[[0.50,0.46],[0.52,0.50]], [[0.50,0.74],[0.52,0.78]]],
};

// Numbers and the marks a saying may carry.
Object.assign(GLYPH_STROKES, {
    0: [[[0.50,0.24],[0.22,0.36],[0.20,0.62],[0.48,0.78],[0.78,0.64],[0.78,0.36],[0.52,0.24]]],
    1: [[[0.28,0.36],[0.54,0.24],[0.54,0.78]]],
    2: [[[0.22,0.34],[0.50,0.24],[0.76,0.38],[0.22,0.78],[0.80,0.78]]],
    3: [[[0.22,0.30],[0.56,0.24],[0.76,0.38],[0.44,0.49],[0.78,0.62],[0.54,0.78],[0.20,0.71]]],
    4: [[[0.62,0.78],[0.62,0.24],[0.16,0.64],[0.84,0.64]]],
    5: [[[0.74,0.25],[0.28,0.25],[0.26,0.48],[0.62,0.46],[0.78,0.62],[0.56,0.78],[0.20,0.72]]],
    6: [[[0.68,0.25],[0.28,0.46],[0.22,0.66],[0.50,0.78],[0.78,0.64],[0.54,0.50],[0.26,0.60]]],
    7: [[[0.20,0.25],[0.80,0.25],[0.40,0.78]]],
    8: [[[0.50,0.49],[0.26,0.38],[0.50,0.24],[0.74,0.38],[0.24,0.62],[0.50,0.78],[0.78,0.62],[0.50,0.49]]],
    9: [[[0.76,0.42],[0.48,0.52],[0.22,0.38],[0.50,0.24],[0.76,0.36],[0.70,0.62],[0.36,0.78]]],
    '"': [[[0.34,0.24],[0.30,0.40]], [[0.70,0.24],[0.66,0.40]]],
    '(': [[[0.70,0.20],[0.34,0.50],[0.70,0.86]]],
    ')': [[[0.30,0.20],[0.66,0.50],[0.30,0.86]]],
    '\u2026': [[[0.16,0.76],[0.19,0.78]], [[0.48,0.76],[0.51,0.78]], [[0.80,0.76],[0.83,0.78]]],
});

/** The pen strokes of a character: curly marks and accents are written like their plain forms.
 *  Null when the pen does not know it (Greek, emoji): the quill passes and the letter appears. */
export function strokesFor(ch) {
    if (Object.hasOwn(GLYPH_STROKES, ch)) return GLYPH_STROKES[ch];
    const plain = ch
        .replace(/[\u2018\u2019\u02BC`]/, "'")
        .replace(/[\u201C\u201D\u00AB\u00BB]/, '"')
        .replace(/[\u2010-\u2015]/, '-')
        .normalize('NFD').replace(/[\u0300-\u036f]/g, '');
    return Object.hasOwn(GLYPH_STROKES, plain) ? GLYPH_STROKES[plain] : null;
}

const UNKNOWN_PASS = [[[0.25,0.60],[0.75,0.60]]];
const READY_POLL_MS = 120;
const FONT_WAIT_MAX_MS = 3000;
const LAYOUT_WAIT_MAX_MS = 30000;

/** Converts a polyline into densely sampled smooth midpoint quadratic-curve points.
 *  Both the visible SVG <path> and the nib tip follow these EXACT samples so the
 *  ink never drifts away from the brass tip by even a fraction of a pixel. */
function sampleSmoothCurve(pts) {
    if (pts.length <= 2) {
        if (pts.length === 1) return [pts[0], [pts[0][0] + 0.6, pts[0][1] + 0.4]];
        return pts;
    }
    const out = [pts[0]];
    const STEPS = 5;
    for (let i = 1; i < pts.length - 1; i += 1) {
        const p0 = i === 1 ? pts[0] : [(pts[i - 1][0] + pts[i][0]) * 0.5, (pts[i - 1][1] + pts[i][1]) * 0.5];
        const cp = pts[i];
        const p2 = i === pts.length - 2
            ? pts[i + 1]
            : [(pts[i][0] + pts[i + 1][0]) * 0.5, (pts[i][1] + pts[i + 1][1]) * 0.5];
        for (let s = 1; s <= STEPS; s += 1) {
            const t = s / STEPS;
            const mt = 1 - t;
            out.push([
                mt * mt * p0[0] + 2 * mt * t * cp[0] + t * t * p2[0],
                mt * mt * p0[1] + 2 * mt * t * cp[1] + t * t * p2[1],
            ]);
        }
    }
    return out;
}

function pointsToPathD(pts) {
    return pts.map((p, i) => `${i === 0 ? 'M' : 'L'}${p[0].toFixed(1)} ${p[1].toFixed(1)}`).join('');
}

function getDustPool(track) {
    let pool = track._gcqDustPool;
    if (pool) return pool;
    pool = Array.from({ length: DUST_POOL }, () => {
        const dot = document.createElement('i');
        dot.className = 'gcq-qdust';
        dot.setAttribute('aria-hidden', 'true');
        track.appendChild(dot);
        return { el: dot, until: 0 };
    });
    track._gcqDustPool = pool;
    return pool;
}

function spawnDust(track, x, y, now) {
    const free = getDustPool(track).find((d) => d.until < now);
    if (!free) return;
    const el = free.el;
    el.style.left = `${x.toFixed(1)}px`;
    el.style.top = `${y.toFixed(1)}px`;
    el.style.setProperty('--dx', `${(Math.random() * 8 - 4).toFixed(1)}px`);
    el.style.setProperty('--dy', `${(3 + Math.random() * 6).toFixed(1)}px`);
    el.classList.remove('is-pop');
    void el.offsetWidth;
    el.classList.add('is-pop');
    free.until = now + 760;
}

function removeInkOverlay(track) {
    const old = track?.querySelector('.gcq-qink');
    if (old) old.remove();
}

function cancelActive(container) {
    if (!container) return;
    if (container._gcqWriteRaf) {
        window.cancelAnimationFrame(container._gcqWriteRaf);
        container._gcqWriteRaf = 0;
    }
    window.clearTimeout(container._gcqWriteDone);
    window.clearTimeout(container._gcqWriteWait);
    container._gcqWriteSize?.disconnect();
    container._gcqWriteSize = null;
    container._gcqWriteToken = (container._gcqWriteToken || 0) + 1;
    removeInkOverlay(container.querySelector('.gcq-quote__track'));
}

/** Builds time-weighted segments (real ink curves + graceful pen lifts) and live SVG ink paths. */
function buildHandwritingPlan(letters, track, width, height) {
    const svg = document.createElementNS(SVG_NS, 'svg');
    svg.setAttribute('class', 'gcq-qink');
    svg.setAttribute('viewBox', `0 0 ${width.toFixed(1)} ${height.toFixed(1)}`);
    svg.setAttribute('aria-hidden', 'true');

    const segments = [];   // { x0, y0, x1, y1, weight, lift, liftArc, charIdx, strokeRec, s0, s1 }
    const charMeta = new Map(); // charIdx -> { strokes: [{ el, totalLen }], lastEnd, inked }
    let prevX = null;
    let prevY = null;
    let prevCharIdx = -1;
    let crossedSpace = false;

    const pushSeg = (x0, y0, x1, y1, weight, lift, liftArc, charIdx, strokeRec, s0, s1) => {
        segments.push({ x0, y0, x1, y1, weight, lift, liftArc, charIdx, strokeRec, s0, s1 });
        prevX = x1;
        prevY = y1;
    };

    letters.forEach((letter, charIdx) => {
        if (letter.isSpace) {
            crossedSpace = true;
            return;
        }
        const known = strokesFor(letter.ch);
        const rawStrokes = known || UNKNOWN_PASS;
        const meta = { strokes: [], lastEnd: 0, inked: false, ch: letter.ch };
        charMeta.set(charIdx, meta);

        rawStrokes.forEach((raw) => {
            if (!raw.length) return;
            const scaled = raw.map(([nx, ny]) => [
                letter.x + nx * letter.w,
                letter.y + ny * letter.h,
            ]);
            const pts = sampleSmoothCurve(scaled);

            // Calculate exact polyline length for pixel-locked stroke-dashoffset reveal
            let strokeLen = 0;
            const cum = [0];
            for (let i = 1; i < pts.length; i += 1) {
                strokeLen += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
                cum.push(strokeLen);
            }
            const safeLen = Math.max(0.5, strokeLen);

            // Graceful lift from previous stroke / word
            if (prevX !== null) {
                const dist = Math.hypot(pts[0][0] - prevX, pts[0][1] - prevY);
                const liftArc = crossedSpace ? WORD_LIFT_PX : (prevCharIdx === charIdx ? STROKE_LIFT_PX : 2.6);
                const pause = crossedSpace ? WORD_PAUSE_MS / 1000 * INK_PX_PER_SEC : 0;
                const weight = Math.max(3, dist / LIFT_SPEED_MULT) + pause;
                pushSeg(prevX, prevY, pts[0][0], pts[0][1], weight, true, liftArc, charIdx, null, 0, 0);
            }
            crossedSpace = false;
            prevCharIdx = charIdx;

            let strokeRec = null;
            if (known) {
                const pathEl = document.createElementNS(SVG_NS, 'path');
                pathEl.setAttribute('class', 'gcq-qink__stroke');
                pathEl.setAttribute('d', pointsToPathD(pts));
                pathEl.setAttribute('pathLength', '1');
                pathEl.setAttribute('stroke-dasharray', '1');
                pathEl.setAttribute('stroke-dashoffset', '1');
                svg.appendChild(pathEl);
                strokeRec = { el: pathEl, done: false, wet: false };
                meta.strokes.push(strokeRec);
            }

            for (let i = 1; i < pts.length; i += 1) {
                const segLen = Math.max(0.05, cum[i] - cum[i - 1]);
                pushSeg(
                    pts[i - 1][0], pts[i - 1][1],
                    pts[i][0], pts[i][1],
                    segLen,
                    false,
                    0,
                    charIdx,
                    strokeRec,
                    cum[i - 1] / safeLen,
                    cum[i] / safeLen,
                );
            }
        });

        // Subtle poise after punctuation marks
        if (/[.,!?;:]/.test(letter.ch) && prevX !== null) {
            pushSeg(prevX, prevY, prevX, prevY, PUNCT_PAUSE_MS / 1000 * INK_PX_PER_SEC, true, 1.5, charIdx, null, 0, 0);
        }
    });

    let totalWeight = 0;
    for (const s of segments) {
        s.start = totalWeight;
        totalWeight += s.weight;
        s.end = totalWeight;
        if (!s.lift && charMeta.has(s.charIdx)) {
            charMeta.get(s.charIdx).lastEnd = s.end;
        }
    }

    track.appendChild(svg);
    return { svg, segments, totalWeight, charMeta };
}

/**
 * Sets the quote text on `textEl` and, when motion is allowed and the capsule is
 * visible, traces every character's real cursive stroke with glowing wet gold ink
 * that dries smoothly into crisp Fredoka letters beneath the enchanted quill.
 * It waits for the loading screen to lift and the pill to finish opening, so the
 * writing is seen from its first letter. Weak machines get a soft fade instead.
 */
export function writeQuoteWithQuill(container, textEl, quote, { animate = true } = {}) {
    if (!container || !textEl) return;
    const cleanQuote = String(quote || '').trim();
    cancelActive(container);
    const token = container._gcqWriteToken;

    const track = container.querySelector('.gcq-quote__track');
    const writer = container.querySelector('.gcq-quote__writer');
    const spark = container.querySelector('.gcq-quote__inkspark');

    container.classList.remove('is-writing', 'is-glint', 'is-lumi-lit');
    container.dataset.quote = cleanQuote;
    textEl.setAttribute('aria-label', cleanQuote);

    if (!animate || reduceMotion() || !track || !writer || !cleanQuote) {
        textEl.textContent = cleanQuote;
        container.classList.toggle('hidden', !cleanQuote);
        return;
    }
    if (detectLowPowerTier()) {
        textEl.textContent = cleanQuote;
        container.classList.remove('hidden');
        textEl.classList.remove('gcq-quote-new');
        void textEl.offsetWidth;
        textEl.classList.add('gcq-quote-new');
        return;
    }

    const frag = document.createDocumentFragment();
    const charEntries = [];
    for (const ch of cleanQuote) {
        const sp = document.createElement('span');
        sp.className = 'gcq-qchar';
        sp.textContent = ch;
        frag.appendChild(sp);
        charEntries.push({ el: sp, ch, isSpace: /\s/.test(ch) });
    }
    textEl.textContent = '';
    textEl.appendChild(frag);
    container.classList.remove('hidden');

    const waitingSince = performance.now();
    const isReady = () => {
        if (isHeaderCovered()) return false;
        // Not laid out yet (the app is still opening), or never here (phones have their own header).
        if (!track.offsetWidth) return performance.now() - waitingSince > LAYOUT_WAIT_MAX_MS;
        if (container.getAnimations?.().some((a) => (a.animationName === 'gcq-pill-unfurl' || a.id === 'gcq-lit') && a.playState === 'running')) return false;
        const font = getComputedStyle(textEl);
        return performance.now() - waitingSince > FONT_WAIT_MAX_MS
            || !document.fonts?.check
            || document.fonts.check(`${font.fontWeight} ${font.fontSize} ${font.fontFamily}`);
    };
    const beginWhenReady = () => {
        if (container._gcqWriteToken !== token) return;
        if (isReady()) startWriting({ container, textEl, track, writer, spark, cleanQuote, charEntries, token });
        else container._gcqWriteWait = window.setTimeout(beginWhenReady, READY_POLL_MS);
    };
    beginWhenReady();
}

function startWriting({ container, textEl, track, writer, spark, cleanQuote, charEntries, token }) {
    const trackRect = track.getBoundingClientRect();
    if (!trackRect.width || !trackRect.height) {
        textEl.textContent = cleanQuote;
        return;
    }

    // Any scaling still on the pill is divided out: the ink lives in the pill's own pixels.
    const unscale = track.offsetWidth ? track.offsetWidth / trackRect.width : 1;
    const letters = charEntries.map((entry) => {
        const r = entry.el.getBoundingClientRect();
        return {
            ...entry,
            x: (r.left - trackRect.left) * unscale,
            y: r.top - trackRect.top,
            w: Math.max(4, r.width * unscale),
            h: r.height || 18,
        };
    });

    const { segments, totalWeight, charMeta } = buildHandwritingPlan(letters, track, trackRect.width * unscale, trackRect.height);
    if (!segments.length || !totalWeight) {
        removeInkOverlay(track);
        textEl.textContent = cleanQuote;
        return;
    }

    const drawMs = Math.max(MIN_DRAW_MS, Math.min(MAX_DRAW_MS, (totalWeight / INK_PX_PER_SEC) * 1000));
    const introDelayMs = 260;
    const vanishMs = 760;
    const startTime = performance.now() + introDelayMs;
    let segCursor = 0;
    let lastDustAt = 0;
    let smoothTilt = -4;

    // Measure actual rendered quill box so the brass nib tip stays sub-pixel locked
    // The light already unfolded the pill. Only the ink should enter now.
    container.classList.toggle('is-lumi-lit', document.documentElement.classList.contains('is-lumi-waking'));
    container.classList.add('is-writing');
    const nibOffsetX = (writer.offsetWidth || 26.4) * NIB_FRAC_X;
    const nibOffsetY = (writer.offsetHeight || 26.4) * NIB_FRAC_Y;

    const s0 = segments[0];
    writer.style.opacity = '0';
    writer.style.transform = `translate3d(${(s0.x0 - nibOffsetX).toFixed(1)}px, ${(s0.y0 - nibOffsetY).toFixed(1)}px, 0) rotate(-10deg) scale(0.88)`;

    function completeChar(charIdx) {
        const meta = charMeta.get(charIdx);
        if (!meta || meta.inked) return;
        meta.inked = true;
        letters[charIdx].el.classList.add('is-inked');
        meta.strokes.forEach((st) => {
            st.el.setAttribute('stroke-dashoffset', '0');
            st.el.classList.add('is-wet', 'is-dried');
            st.done = true;
        });
    }

    function finish() {
        if (container._gcqWriteToken !== token) return;
        removeInkOverlay(track);
        textEl.textContent = cleanQuote;
        container.classList.remove('is-writing', 'is-glint', 'is-lumi-lit');
        cancelActive(container);
        writer.style.opacity = '0';
    }

    // The line moved (window resized, Update Ready arrived): the measured ink no longer fits, so the
    // finished saying is shown at once.
    if (typeof ResizeObserver === 'function') {
        const { offsetWidth, offsetHeight } = textEl;
        container._gcqWriteSize = new ResizeObserver(() => {
            if (Math.abs(textEl.offsetWidth - offsetWidth) > 1 || Math.abs(textEl.offsetHeight - offsetHeight) > 1) finish();
        });
        container._gcqWriteSize.observe(textEl);
    }

    function step(now) {
        if (container._gcqWriteToken !== token) return;
        const elapsed = now - startTime;
        if (elapsed < 0) {
            container._gcqWriteRaf = window.requestAnimationFrame(step);
            return;
        }

        if (elapsed <= drawMs) {
            const p = elapsed / drawMs;
            const d = p * totalWeight;

            while (segCursor < segments.length - 1 && segments[segCursor].end < d) {
                const doneSeg = segments[segCursor];
                if (!doneSeg.lift && doneSeg.strokeRec && doneSeg.s1 >= 0.999) {
                    doneSeg.strokeRec.el.classList.add('is-wet');
                    doneSeg.strokeRec.el.setAttribute('stroke-dashoffset', '0');
                }
                segCursor += 1;
            }

            // Dry any character whose final ink stroke has already finished
            for (const [idx, meta] of charMeta) {
                if (!meta.inked && d >= meta.lastEnd) completeChar(idx);
            }

            const seg = segments[segCursor];
            const t = seg.weight ? Math.max(0, Math.min(1, (d - seg.start) / seg.weight)) : 1;
            const easedT = seg.lift ? (t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2) : t;
            const liftY = seg.lift ? Math.sin(t * Math.PI) * seg.liftArc : 0;

            const nibX = seg.x0 + (seg.x1 - seg.x0) * easedT;
            const nibY = seg.y0 + (seg.y1 - seg.y0) * easedT - liftY;

            // Draw the exact wet gold stroke directly beneath the brass nib tip!
            if (!seg.lift && seg.strokeRec && !seg.strokeRec.done) {
                if (!seg.strokeRec.wet) {
                    seg.strokeRec.wet = true;
                    seg.strokeRec.el.classList.add('is-wet');
                }
                const progress = seg.s0 + (seg.s1 - seg.s0) * t;
                seg.strokeRec.el.setAttribute('stroke-dashoffset', Math.max(0, 1 - progress).toFixed(4));
            }

            // Smooth wrist tilt following the physical stroke direction
            const dx = seg.x1 - seg.x0;
            const dy = seg.y1 - seg.y0;
            const targetTilt = seg.lift
                ? -6
                : Math.max(-9, Math.min(9, dx * 2.2 - dy * 1.1));
            smoothTilt += (targetTilt - smoothTilt) * 0.22;

            if (!seg.lift && now - lastDustAt > 240) {
                spawnDust(track, nibX, nibY, now);
                lastDustAt = now;
            }

            const liftScale = seg.lift ? 1 + Math.sin(t * Math.PI) * 0.055 : 1;
            const fadeIn = Math.min(1, elapsed / 180);
            writer.style.opacity = fadeIn.toFixed(3);
            writer.style.transform = `translate3d(${(nibX - nibOffsetX).toFixed(1)}px, ${(nibY - nibOffsetY).toFixed(1)}px, 0) rotate(${smoothTilt.toFixed(1)}deg) scale(${liftScale.toFixed(3)})`;
            container._gcqWriteRaf = window.requestAnimationFrame(step);
            return;
        }

        // Complete and softly dry every letter before the vanish flourish
        for (const idx of charMeta.keys()) completeChar(idx);
        letters.forEach((l) => l.el.classList.add('is-inked'));

        const last = segments[segments.length - 1];
        const vp = Math.min(1, (elapsed - drawMs) / vanishMs);
        const ve = 1 - Math.pow(1 - vp, 3);

        if (vp < 0.08 && spark) {
            spark.style.left = `${(last.x1 - 5).toFixed(1)}px`;
            spark.style.top = `${(last.y1 - 5).toFixed(1)}px`;
            spark.classList.remove('is-pop');
            void spark.offsetWidth;
            spark.classList.add('is-pop');
            container.classList.add('is-glint');
        }

        writer.style.opacity = (1 - ve).toFixed(3);
        writer.style.transform = `translate3d(${(last.x1 - nibOffsetX + ve * 16).toFixed(1)}px, ${(last.y1 - nibOffsetY - ve * 20).toFixed(1)}px, 0) rotate(${(ve * 22).toFixed(1)}deg) scale(${(1 - ve * 0.4).toFixed(3)})`;

        if (vp < 1) {
            container._gcqWriteRaf = window.requestAnimationFrame(step);
            return;
        }
        container._gcqWriteDone = window.setTimeout(finish, 460);
    }

    container._gcqWriteRaf = window.requestAnimationFrame(step);
}
