// The names of the everyday sounds, and which one a press deserves. Small and pure on purpose: the page
// loads this, while the music (scores.mjs) and the instruments (../awardSound/synth.mjs) stay in a worker.

const row = (name, count) => Array.from({ length: count }, (_, i) => `${name}_${i}`);

/** Quick presses one after another walk through this many notes of a small tune, so they never repeat. */
export const TAP_STEPS = 8;
export const TAB_STEPS = 8;
const CLOUD_STEPS = 10;

/** What a press can need at any moment. Rendered first, the most likely in front. */
export const PRESS_SOUNDS = [
    'tap_0', ...row('cloud', CLOUD_STEPS), 'close', 'open', 'tap_1', 'tap_2', 'tap_3', 'pick', 'send', 'on', 'off',
    ...row('tab', TAB_STEPS), ...row('tap', TAP_STEPS).slice(4), 'next', 'prev', 'trash', 'cloud_nope'
];

/** The small moments the app asks for by name. */
export const MOMENT_SOUNDS = [
    'magic_chime', 'magic_chime_short', 'confirm', 'star1', 'star2', 'star3', 'star_remove', 'writing', 'cash',
    'quiz_question_in', 'quiz_student_reveal', 'quiz_tier_reveal', 'quiz_open', 'quiz_correct', 'quiz_wrong',
    'quiz_confetti_pop', 'ceremony_gling', 'familiar_hatch', 'familiar_levelup', 'hero_fanfare'
];

export const EVERYDAY_SOUNDS = [...PRESS_SOUNDS, ...MOMENT_SOUNDS];
const KNOWN = new Set(EVERYDAY_SOUNDS);
export const isEverydaySound = (name) => KNOWN.has(name);

// ───────────── Which sound a press deserves ─────────────

const CLOSE = /^(close|cancel|dismiss|back|backdrop|collapse|hide)$/;
const TRASH = /^(delete|remove|trash|clear|erase)$/;
const SEND = /^(save|confirm|submit|send|done|apply|finish)$/;
const NEXT = /^(next|forward)$/;
const PREV = /^(prev|previous)$/;
const OPEN = /^(open|expand)$/;

/** The words an element is named with. Its look ("is-open", "hover:next") says nothing about its job. */
export function wordsOf(...names) {
    return names.filter(Boolean).join(' ').split(/\s+/)
        .filter((name) => !/[:[\]]|^(is|has)-/.test(name))
        .flatMap((name) => name.replace(/([a-z])([A-Z])/g, '$1-$2').toLowerCase().split(/[^a-z]+/))
        .filter(Boolean);
}

/**
 * @param {{ role?: string, type?: string, words?: string[], on?: boolean, expanded?: string, popup?: boolean, index?: number }} press
 *   `on`: for a switch, the state this press leads to. `index`: a tab's place among its neighbours.
 * @returns {string} a sound name; 'tap' stands for the next note of the tapping tune
 */
export function soundForPress({ role = '', type = '', words = [], on, expanded, popup = false, index = 0 }) {
    const says = (list) => words.some((word) => list.test(word));
    if (role === 'tab') return `tab_${Math.max(0, index) % TAB_STEPS}`;
    if (type === 'radio' || role === 'radio' || role === 'option' || role === 'menuitemradio') return 'pick';
    if (typeof on === 'boolean') return on ? 'on' : 'off';
    if (says(CLOSE)) return 'close';
    if (says(TRASH)) return 'trash';
    if (says(NEXT)) return 'next';
    if (says(PREV)) return 'prev';
    if (type === 'submit' || says(SEND)) return 'send';
    if (expanded === 'true') return 'close';
    if (popup || expanded === 'false' || says(OPEN)) return 'open';
    return 'tap';
}
