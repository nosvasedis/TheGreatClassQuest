/**
 * A gap in a sentence reads as one line. The 'GCQ Line' face (styles/tokens.css) joins underscores that
 * stand side by side; this also closes gaps written with spaces between them ("_ _ _" becomes "___").
 */
export const joinGaps = (text) => String(text ?? '').replace(/_(?:[ \u00a0\u2009\u200a]*_)+/g, (gap) => '_'.repeat(Math.max(3, gap.replace(/[^_]/g, '').length)));
