// ui/quoteWriter.js
// Real character-by-character enchanted quill writer for the header daily quote.
// Measures every letter's actual screen box once, glides the feather quill's brass
// nib along each word with organic stroke waves (lifting gently over spaces, reaching
// higher on capitals/ascenders, dipping lower on descenders), reveals each exact
// letter the instant the nib touches it, drops subtle recycled gold dust motes,
// lifts away in a flourish + spark, and restores plain text when complete.

const DUST_POOL = 6;
const MIN_DURATION_MS = 3400;
const MAX_DURATION_MS = 6800;
const MS_PER_CHAR = 88;

const reduceMotion = () =>
    typeof window !== 'undefined' && Boolean(window.matchMedia?.('(prefers-reduced-motion: reduce)').matches);

/** Classifies a character's vertical stroke feel so the nib traces naturally. */
function charStrokeRange(ch) {
    if (/[A-Zbdfhklt]/.test(ch)) return { top: 0.14, bot: 0.78 };
    if (/[gjpqy]/.test(ch)) return { top: 0.42, bot: 1.02 };
    if (/[.,;:!?]/.test(ch)) return { top: 0.68, bot: 0.84 };
    if (/[—–-]/.test(ch)) return { top: 0.56, bot: 0.56 };
    return { top: 0.36, bot: 0.76 };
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
    el.style.setProperty('--dx', `${(Math.random() * 10 - 5).toFixed(1)}px`);
    el.style.setProperty('--dy', `${(4 + Math.random() * 7).toFixed(1)}px`);
    el.classList.remove('is-pop');
    void el.offsetWidth;
    el.classList.add('is-pop');
    free.until = now + 720;
}

function cancelActive(container) {
    if (!container) return;
    if (container._gcqWriteRaf) {
        window.cancelAnimationFrame(container._gcqWriteRaf);
        container._gcqWriteRaf = 0;
    }
    window.clearTimeout(container._gcqWriteDone);
    container._gcqWriteToken = (container._gcqWriteToken || 0) + 1;
}

/**
 * Sets the quote text on `textEl` and, when motion is allowed and the capsule is
 * visible, traces each letter live with the enchanted feather quill.
 */
export function writeQuoteWithQuill(container, textEl, quote, { animate = true } = {}) {
    if (!container || !textEl) return;
    const cleanQuote = String(quote || '').trim();
    cancelActive(container);
    const token = container._gcqWriteToken;

    const track = container.querySelector('.gcq-quote__track');
    const writer = container.querySelector('.gcq-quote__writer');
    const spark = container.querySelector('.gcq-quote__inkspark');

    // Remove any leftover writing state before measuring or setting text.
    container.classList.remove('is-writing', 'is-glint');
    container.dataset.quote = cleanQuote;
    textEl.setAttribute('aria-label', cleanQuote);

    if (!animate || reduceMotion() || !track || !writer || !cleanQuote) {
        textEl.textContent = cleanQuote;
        return;
    }

    // Build per-character spans (preserving natural space wrapping).
    const frag = document.createDocumentFragment();
    const charEntries = [];
    for (let i = 0; i < cleanQuote.length; i += 1) {
        const ch = cleanQuote[i];
        const sp = document.createElement('span');
        sp.className = 'gcq-qchar';
        sp.textContent = ch;
        frag.appendChild(sp);
        charEntries.push({ el: sp, ch, isSpace: /\s/.test(ch), revealed: false });
    }
    textEl.textContent = '';
    textEl.appendChild(frag);
    container.classList.remove('hidden');

    // Single read pass to capture every character's exact box relative to the track.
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
            w: r.width,
            h: r.height || 16,
            range: charStrokeRange(entry.ch),
        };
    });

    const visibleCount = letters.length;
    const drawMs = Math.max(MIN_DURATION_MS, Math.min(MAX_DURATION_MS, visibleCount * MS_PER_CHAR));
    const introDelayMs = 280;
    const vanishMs = 780;
    const startTime = performance.now() + introDelayMs;
    let lastDustAt = 0;
    let lastRevealed = -1;

    // Position quill just above the very first letter before revealing.
    const first = letters[0];
    const startX = first.x;
    const startY = first.y + first.h * first.range.bot;
    writer.style.opacity = '0';
    writer.style.transform = `translate3d(${(startX - 2).toFixed(1)}px, ${(startY - 24).toFixed(1)}px, 0) rotate(-14deg) scale(0.84)`;
    container.classList.add('is-writing');

    function finish() {
        if (container._gcqWriteToken !== token) return;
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
            // Subtle human rhythm: slightly brisker in the middle, gentle settle at start & end.
            const eased = p < 0.5 ? 2 * p * p : 1 - Math.pow(-2 * p + 2, 2) / 2;
            const cursor = Math.min(visibleCount - 0.0001, eased * visibleCount);
            const idx = Math.floor(cursor);
            const frac = cursor - idx;
            const cur = letters[idx];

            // Reveal every letter the exact moment the nib crosses it!
            for (let j = lastRevealed + 1; j <= idx; j += 1) {
                letters[j].el.classList.add('is-inked');
            }
            if (idx > lastRevealed) lastRevealed = idx;

            let nibX;
            let nibY;
            let tilt;
            if (cur.isSpace) {
                // Lift softly off the parchment across word gaps.
                const lift = Math.sin(frac * Math.PI) * 6.5;
                nibX = cur.x + cur.w * frac;
                nibY = cur.y + cur.h * 0.68 - lift;
                tilt = -10 + Math.sin(frac * Math.PI) * 5;
            } else {
                // Real up-and-down stroke tracing the character's shape!
                const stroke = Math.sin(frac * Math.PI);
                const waveY = cur.range.bot - stroke * (cur.range.bot - cur.range.top);
                nibX = cur.x + cur.w * (0.12 + frac * 0.78);
                nibY = cur.y + cur.h * waveY;
                tilt = -4 + Math.cos(frac * Math.PI * 2) * 7;

                if (now - lastDustAt > 240 && (frac > 0.45 && frac < 0.85)) {
                    spawnDust(track, nibX, nibY, now);
                    lastDustAt = now;
                }
            }

            const fadeIn = Math.min(1, elapsed / 140);
            writer.style.opacity = fadeIn.toFixed(3);
            writer.style.transform = `translate3d(${(nibX - 2.4).toFixed(1)}px, ${(nibY - 24).toFixed(1)}px, 0) rotate(${tilt.toFixed(1)}deg)`;
            container._gcqWriteRaf = window.requestAnimationFrame(step);
            return;
        }

        // Ensure every final character is inked cleanly.
        for (let j = lastRevealed + 1; j < visibleCount; j += 1) {
            letters[j].el.classList.add('is-inked');
        }

        // Vanish phase: flourish lift upward-right, spark pop, and disappear into stardust!
        const endChar = letters[visibleCount - 1];
        const endX = endChar.x + endChar.w;
        const endY = endChar.y + endChar.h * 0.68;
        const vp = Math.min(1, (elapsed - drawMs) / vanishMs);
        const ve = 1 - Math.pow(1 - vp, 3);

        if (vp < 0.08 && spark) {
            spark.style.left = `${(endX - 4).toFixed(1)}px`;
            spark.style.top = `${(endY - 4).toFixed(1)}px`;
            spark.classList.remove('is-pop');
            void spark.offsetWidth;
            spark.classList.add('is-pop');
            container.classList.add('is-glint');
        }

        writer.style.opacity = (1 - ve).toFixed(3);
        writer.style.transform = `translate3d(${(endX - 2.4 + ve * 16).toFixed(1)}px, ${(endY - 24 - ve * 20).toFixed(1)}px, 0) rotate(${(ve * 24).toFixed(1)}deg) scale(${(1 - ve * 0.42).toFixed(3)})`;

        if (vp < 1) {
            container._gcqWriteRaf = window.requestAnimationFrame(step);
            return;
        }
        container._gcqWriteDone = window.setTimeout(finish, 380);
    }

    container._gcqWriteRaf = window.requestAnimationFrame(step);
}
