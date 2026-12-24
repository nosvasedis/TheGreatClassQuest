// ui/quoteWriter.js
// Real glyph-by-glyph cursive quill writer for the header daily quote.
// Every character has calibrated Fredoka-aligned stroke geometry smoothed into
// continuous quadratic curves. An ephemeral SVG overlay (<svg class="gcq-qink">)
// draws each stroke in glowing wet gold ink directly beneath the exact brass
// nib pixel, then dries smoothly into crisp Fredoka text as the quill moves on.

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

const DEFAULT_STROKE = [[[0.22,0.62],[0.50,0.42],[0.78,0.66]]];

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
    if (container._gcqWriteObserver) {
        container._gcqWriteObserver.disconnect();
        container._gcqWriteObserver = null;
    }
    window.clearTimeout(container._gcqWriteDone);
    window.clearTimeout(container._gcqWriteWaitTimer);
    window.clearTimeout(container._gcqWriteStartTimer);
    container._gcqWriteToken = (container._gcqWriteToken || 0) + 1;
    removeInkOverlay(container.querySelector('.gcq-quote__track'));
}

function isLoadingCovering() {
    const loading = document.getElementById('loading-screen');
    return Boolean(
        loading
        && !loading.classList.contains('hidden')
        && !loading.classList.contains('loading-revealing'),
    );
}

function isTrackMeasured(track) {
    const rect = track?.getBoundingClientRect?.();
    return Boolean(rect && rect.width > 0 && rect.height > 0);
}

/** Runs `cb` only once the loading curtain is lifting and the quote track has real layout size. */
function runWhenRevealed(container, track, token, cb) {
    if (!isLoadingCovering() && isTrackMeasured(track)) {
        cb(false);
        return;
    }

    const startIfReady = () => {
        if (container._gcqWriteToken !== token) return true;
        if (isLoadingCovering() || !isTrackMeasured(track)) return false;
        if (container._gcqWriteObserver) {
            container._gcqWriteObserver.disconnect();
            container._gcqWriteObserver = null;
        }
        window.clearTimeout(container._gcqWriteWaitTimer);
        container._gcqWriteStartTimer = window.setTimeout(() => {
            if (container._gcqWriteToken !== token) return;
            cb(true);
        }, 420);
        return true;
    };

    const observer = new MutationObserver(() => { startIfReady(); });
    container._gcqWriteObserver = observer;
    const targets = [
        document.getElementById('loading-screen'),
        document.getElementById('app-screen'),
        container.closest?.('header'),
    ].filter(Boolean);
    targets.forEach((el) => observer.observe(el, { attributes: true, attributeFilter: ['class', 'style'] }));
    if (targets.length === 0) observer.observe(document.body, { attributes: true, subtree: true, attributeFilter: ['class'] });

    // Safety fallback so a quote never stays stuck waiting on a hidden/slow transition.
    container._gcqWriteWaitTimer = window.setTimeout(() => {
        if (container._gcqWriteObserver) {
            container._gcqWriteObserver.disconnect();
            container._gcqWriteObserver = null;
        }
        if (container._gcqWriteToken === token && isTrackMeasured(track)) {
            cb(true);
        }
    }, 30000);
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
        const rawStrokes = GLYPH_STROKES[letter.ch] || DEFAULT_STROKE;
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

            const pathEl = document.createElementNS(SVG_NS, 'path');
            pathEl.setAttribute('class', 'gcq-qink__stroke');
            pathEl.setAttribute('d', pointsToPathD(pts));
            pathEl.setAttribute('pathLength', '1');
            pathEl.setAttribute('stroke-dasharray', '1');
            pathEl.setAttribute('stroke-dashoffset', '1');
            svg.appendChild(pathEl);

            const strokeRec = { el: pathEl, done: false };
            meta.strokes.push(strokeRec);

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
 */
export function writeQuoteWithQuill(container, textEl, quote, { animate = true } = {}) {
    if (!container || !textEl) return;
    const cleanQuote = String(quote || '').trim();
    cancelActive(container);
    const token = container._gcqWriteToken;

    const track = container.querySelector('.gcq-quote__track');
    const writer = container.querySelector('.gcq-quote__writer');
    const spark = container.querySelector('.gcq-quote__inkspark');

    container.classList.remove('is-writing', 'is-glint');
    container.dataset.quote = cleanQuote;
    textEl.setAttribute('aria-label', cleanQuote);
    container.classList.remove('hidden');

    if (!animate || reduceMotion() || !track || !writer || !cleanQuote) {
        textEl.textContent = cleanQuote;
        return;
    }

    // Show clean text immediately as fallback while hidden behind the loading screen;
    // then replay with the real cursive quill the moment the header becomes visible.
    textEl.textContent = cleanQuote;

    const launch = () => {
        if (container._gcqWriteToken !== token) return;
        const waitFonts = document.fonts?.ready
            ? Promise.race([document.fonts.ready, new Promise((r) => window.setTimeout(r, 350))])
            : Promise.resolve();
        waitFonts.then(() => {
            if (container._gcqWriteToken !== token) return;
            if (!isTrackMeasured(track)) {
                textEl.textContent = cleanQuote;
                return;
            }
            beginWriting();
        });
    };

    function beginWriting() {
    const frag = document.createDocumentFragment();
    const charEntries = [];
    for (let i = 0; i < cleanQuote.length; i += 1) {
        const ch = cleanQuote[i];
        const sp = document.createElement('span');
        sp.className = 'gcq-qchar';
        sp.textContent = ch;
        frag.appendChild(sp);
        charEntries.push({ el: sp, ch, isSpace: /\s/.test(ch) });
    }
    textEl.textContent = '';
    textEl.appendChild(frag);

    const trackRect = track.getBoundingClientRect();
    if (!trackRect.width || !trackRect.height) {
        textEl.textContent = cleanQuote;
        return;
    }

    const letters = charEntries.map((entry) => {
        const r = entry.el.getBoundingClientRect();
        return {
            ...entry,
            x: r.left - trackRect.left,
            y: r.top - trackRect.top,
            w: Math.max(4, r.width),
            h: r.height || 18,
        };
    });

    const { segments, totalWeight, charMeta } = buildHandwritingPlan(letters, track, trackRect.width, trackRect.height);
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
            st.el.classList.add('is-dried');
            st.done = true;
        });
    }

    function finish() {
        if (container._gcqWriteToken !== token) return;
        removeInkOverlay(track);
        textEl.textContent = cleanQuote;
        container.classList.remove('is-writing');
        container._gcqWriteRaf = 0;
        writer.style.opacity = '0';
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

    runWhenRevealed(container, track, token, launch);
}
