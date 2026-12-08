/**
 * Starfall award-log notes (small, loaded with the app). Who earns a Starfall is decided in
 * starfallJudgeCore.mjs (lazy). Growth notes start with "Growth Starfall" and never contain the
 * word "dictation", so the dictation-run cap counts only Shine stars.
 */

/** Award-log note prefix; also used to keep growth bonuses out of the dictation cap. */
export const GROWTH_STARFALL_NOTE_PREFIX = 'Growth Starfall';

/** Note prefix of a Shine Starfall (test at 95%+ or a strong dictation run). */
export const SHINE_STARFALL_NOTE_PREFIX = 'Awarded for exceptional performance';

export function isGrowthStarfallNote(note) {
    return String(note || '').startsWith(GROWTH_STARFALL_NOTE_PREFIX);
}

/** Any Starfall (shine or growth), as opposed to other scholar bonuses such as celebrations. */
export function isStarfallNote(note) {
    const text = String(note || '');
    return text.startsWith(GROWTH_STARFALL_NOTE_PREFIX) || text.startsWith(SHINE_STARFALL_NOTE_PREFIX);
}

export function buildGrowthStarfallNote({ trialType = 'test', jump = 0, story = 'leap' } = {}) {
    const points = Math.round(Number(jump) || 0);
    const paper = trialType === 'dictation' ? 'spelling trial' : 'test';
    if (story === 'climb') return `${GROWTH_STARFALL_NOTE_PREFIX}: a steady climb, three better papers in a row (+${points} points) on a ${paper}.`;
    if (story === 'comeback') return `${GROWTH_STARFALL_NOTE_PREFIX}: a comeback, +${points} points after a hard paper on a ${paper}.`;
    return `${GROWTH_STARFALL_NOTE_PREFIX}: +${points} points above their usual level on a ${paper}.`;
}

export function buildShineStarfallNote({ trialType = 'test', story = 'excellence' } = {}) {
    if (trialType === 'dictation' && story === 'run') return `${SHINE_STARFALL_NOTE_PREFIX} on a dictation: three strong dictations in a row.`;
    return `${SHINE_STARFALL_NOTE_PREFIX} on a ${trialType === 'dictation' ? 'dictation' : 'test'}.`;
}
