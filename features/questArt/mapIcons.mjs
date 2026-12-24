/**
 * The small drawings on the Team Quest map's own buttons and notes, one hand for
 * all of them (24 × 24, the button's ink for the lines). Pure inline SVG.
 */
const icon = (body) => `<svg class="tq-icon" viewBox="0 0 24 24" aria-hidden="true" focusable="false">${body}</svg>`;
const line = (d, w = 3) => `<path d="${d}" fill="none" stroke="currentColor" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
const boot = '<path d="M-2.9-6.4C-.6-8 2.6-6.6 2.9-3.6 3.1-1.5 1.9-.4 1.8 1.3H-2.6C-2.6-.6-4.2-1.4-4.1-3.6-4-4.9-3.6-5.9-2.9-6.4ZM-2.5 2.9H1.8C2 5.2 1.2 6.6-.4 6.6-2 6.6-2.7 5.2-2.5 2.9Z" fill="currentColor"/>';

export const MAP_ICONS = Object.freeze({
    /** Two boot prints walking up the road. */
    steps: icon(`<g transform="translate(7.6 14.8) rotate(12)">${boot}</g><g transform="translate(16.4 8.8) rotate(12) scale(-1 1)">${boot}</g>`),
    plus: icon(line('M12 5.5V18.5M5.5 12H18.5', 3.6)),
    minus: icon(line('M5.5 12H18.5', 3.6)),
    /** And back: the corners fold in again. */
    smaller: icon(line('M9 4.5V9H4.5M19.5 9H15V4.5M15 19.5V15H19.5M4.5 15H9V19.5', 2.8)),
    /** The map corner to corner: it fills the screen. */
    whole: icon(line('M4.5 9V4.5H9M15 4.5H19.5V9M19.5 15V19.5H15M9 19.5H4.5V15', 2.8)),
    up: icon(line('M5.5 15L12 8.5L18.5 15', 3.8)),
    down: icon(line('M5.5 9L12 15.5L18.5 9', 3.8)),
    /** An open book with a party's star on its page. */
    book: '<svg class="tq-icon" viewBox="0 0 36 32" aria-hidden="true" focusable="false"><path d="M2 7Q10 3.500 18 8Q26 3.500 34 7V27Q26 23.500 18 28.500Q10 23.500 2 27Z" fill="#a3162a" stroke="#35160a" stroke-width="2" stroke-linejoin="round"/><path d="M4.500 6Q12 2.500 18 7V25.500Q12 20.500 4.500 23.500ZM31.500 6Q24 2.500 18 7V25.500Q24 20.500 31.500 23.500Z" fill="#fff6dc" stroke="#35160a" stroke-width="1.600" stroke-linejoin="round"/><path d="M7.500 10.500Q11.500 9 15 11M7.500 14.500Q11.500 13 15 15M7.500 18.500Q11 17.200 14 18.600" fill="none" stroke="#c79a5a" stroke-width="1.600" stroke-linecap="round"/><path d="M25 8.600L26.500 12 30 12.300 27.400 14.700 28.200 18.200 25 16.300 21.800 18.200 22.600 14.700 20 12.300 23.500 12Z" fill="#f5b70b" stroke="#8a5210" stroke-width="1.200" stroke-linejoin="round"/></svg>',
    compass: '<svg class="tq-icon" viewBox="0 0 40 40" aria-hidden="true" focusable="false"><circle cx="20" cy="20" r="17.500" fill="#f2c55c" stroke="#35160a" stroke-width="2.400"/><circle cx="20" cy="20" r="13" fill="#fff8e6" stroke="#8a5210" stroke-width="1.600"/><path d="M20 9.500V12M20 28V30.500M9.500 20H12M28 20H30.500" stroke="#8a5210" stroke-width="2" stroke-linecap="round"/><g class="tq-icon__needle"><path d="M20 10L23.600 20H16.400Z" fill="#c9283a" stroke="#35160a" stroke-width="1.300" stroke-linejoin="round"/><path d="M20 30L23.600 20H16.400Z" fill="#5b7fb5" stroke="#35160a" stroke-width="1.300" stroke-linejoin="round"/><circle cx="20" cy="20" r="1.900" fill="#35160a"/></g></svg>'
});

/** The tag on the sealed scroll in the general view; ui/tabs/leaderboard.js answers its two choices. */
export const IDLE_MAP_NOTE = `<span class="tq-idle-note__cord" aria-hidden="true"></span>${MAP_ICONS.compass}<span class="tq-idle-note__copy"><strong>Where to today?</strong><span>Choose <button type="button" data-idle-pick="class">a class</button> or <button type="button" data-idle-pick="league">a Quest League</button> to unroll the map</span></span>`;
