// ui/cloudSignOrder.mjs
// Pure: which signs may stand on the bottom clouds right now. At most two, one to a cloud, the most
// urgent first. The rule: what is lost if this lesson ends comes first, then what the class does
// together, then the teacher's own papers, and the race last of all, only when it is quiet.

/** Every sign and the tab whose cloud it stands on, most urgent first. */
export const SIGN_ORDER = Object.freeze([
    ['treasure', 'about-tab'],
    ['wheel', 'guilds-tab'],
    ['starfall', 'scholars-scroll-tab'],
    ['ceremony', 'about-tab'],
    ['festival', 'about-tab'],
    ['page', 'adventure-log-tab'],
    ['stall', 'shop-tab'],
    ['paper', 'scholars-scroll-tab'],
    ['race', 'class-leaderboard-tab']
]);

export const MOST_SIGNS = 2;

/**
 * @param {Map<string, object>} waiting kind -> the facts for its words
 * @returns {Map<string, { kind: string, facts: object }>} tabId -> the sign it shows
 */
export function chooseSigns(waiting, { most = MOST_SIGNS } = {}) {
    const shown = new Map();
    for (const [kind, tabId] of SIGN_ORDER) {
        if (shown.size >= most) break;
        if (waiting.has(kind) && !shown.has(tabId)) shown.set(tabId, { kind, facts: waiting.get(kind) || {} });
    }
    return shown;
}
