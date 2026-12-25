// ui/heraldCore.mjs
// Pure rules for the notifications in ui/herald.js: how long one stays, when its button needs its own line,
// where on the screen Lumi unrolls the ribbon, and which ribbons wait behind the one on show.

const MIN_MS = 2600;
const PER_LETTER_MS = 65;
const MAX_MS = 12000;
/** A problem needs a second read: what went wrong, then what to do. */
const TROUBLE_MS = 1500;
const LONG_LETTERS = 34;

const plainText = (message) => String(message ?? '').replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim();

/** Milliseconds a message stays: long enough to notice and read it, never less than the caller asked for. */
export function heraldReadingTime(message, duration = 0, tone = 'info') {
    const extra = tone === 'error' || tone === 'warning' ? TROUBLE_MS : 0;
    return Math.max(Number(duration) || 0, Math.min(MAX_MS, MIN_MS + extra + plainText(message).length * PER_LETTER_MS));
}

/** True when the words would be squeezed by a button beside them. */
export function isLongHerald(message) {
    return plainText(message).length > LONG_LETTERS;
}

// ─── Where the ribbon hangs ──────────────────────────────────────────────────

const SKY_MIN = 380;
const RIBBON_MAX = 500;
const AIR = 14;
const clamp = (value, min, max) => Math.max(min, Math.min(max, value));

/**
 * The place for a ribbon, in viewport pixels.
 * @param {object} view
 * @param {number} view.width
 * @param {boolean} [view.phone]
 * @param {{ top: number, bottom: number, left: number, right: number } | null} [view.header]
 *        The header on show: its top and bottom, the end of the title and the start of the controls.
 *        null when there is none, or a window lies over it.
 * @param {boolean} [view.free]  With no header: is the top of the screen free of a window's own words and buttons?
 * @returns {{ spot: 'sky'|'under'|'top'|'corner', x: number, y: number, width: number }}
 *          y is counted from the bottom of the screen in the corner, from the top everywhere else.
 */
export function heraldPlace({ width, phone = false, header = null, free = true }) {
    const centred = (max) => {
        const w = Math.min(max, width - 2 * AIR);
        return { x: Math.round((width - w) / 2), width: Math.round(w) };
    };
    // Phones: over the app's name, like the phone's own notices. The bottom belongs to the thumb and the Save buttons.
    if (phone) return { spot: 'top', y: 8, ...centred(460) };
    if (!header) {
        if (free) return { spot: 'top', y: 16, ...centred(RIBBON_MAX) };
        return { spot: 'corner', x: 18, y: 24, width: Math.min(420, width - 36) };
    }
    const gap = header.right - header.left - 2 * AIR;
    if (gap >= SKY_MIN) {
        const w = Math.min(RIBBON_MAX, gap);
        const x = clamp((width - w) / 2, header.left + AIR, header.right - AIR - w);
        return { spot: 'sky', x: Math.round(x), y: Math.round(header.top + 12), width: Math.round(w) };
    }
    return { spot: 'under', y: Math.round(header.bottom + 8), ...centred(RIBBON_MAX) };
}

// ─── The ribbons that wait ───────────────────────────────────────────────────

/** Most of its time on show is over: when a newer one comes, it need not return. */
export function heraldWasRead(shownMs, duration) {
    return duration > 0 && shownMs >= duration * 0.6;
}

/**
 * Which ribbons to let go when a new one has come.
 * @param {Array<{ sticky?: boolean, tone: string }>} cards  oldest first, the new one last
 * @returns {number[]} indexes. Never one that waits for a choice, never the newest; a problem goes last.
 */
export function heraldOverflow(cards, max = 3) {
    const sticky = cards.filter((card) => card.sticky).length;
    const loose = cards.map((card, i) => ({ ...card, i })).filter((card) => !card.sticky);
    const extra = loose.length - Math.max(1, max - sticky);
    if (extra <= 0) return [];
    const older = loose.slice(0, -1);
    return [...older.filter((card) => card.tone !== 'error'), ...older.filter((card) => card.tone === 'error')]
        .slice(0, extra).map((card) => card.i).sort((a, b) => a - b);
}
