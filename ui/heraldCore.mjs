// ui/heraldCore.mjs
// Pure rules for the notifications in ui/effects.js: how long one stays, and when its button needs its own line.

const MIN_MS = 2600;
const PER_LETTER_MS = 65;
const MAX_MS = 12000;
/** A problem needs a second read: what went wrong, then what to do. */
const TROUBLE_MS = 1500;
const LONG_LETTERS = 44;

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
