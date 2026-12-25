// ui/modals/guideMoments.mjs: which pages of the Adventurer's Guide matter at this moment, from
// facts the app already holds. Pure: ui/modals/adventurersGuide.js gathers the facts.

const MOST = 3;

/** Where each screen's own page is, when several entries lead to the same screen. */
const SCREEN_ENTRY = {
    'about-tab': 'home',
    'class-leaderboard-tab': 'team-quest',
    'student-leaderboard-tab': 'heros-challenge',
    'shop-tab': 'market',
    'guilds-tab': 'guild-hall',
    'award-stars-tab': 'award-stars',
    'adventure-log-tab': 'adventure-log',
    'scholars-scroll-tab': 'scholars-scroll',
    'calendar-tab': 'calendar',
    'reward-ideas-tab': 'training-grounds',
    'options-tab': 'settings'
};

export const screenEntry = (tabId) => SCREEN_ENTRY[tabId] || null;

/**
 * [{ entry, text }], the most pressing first.
 * raid: { phase, countdown } or null; ceremonyMonth: 'November' when the open class has not held it;
 * boonOpen: the month's Teacher Boon is still to give; wheelToday: this is the class's last lesson of the week.
 */
export function guideMoments({ tabId = '', raid = null, ceremonyMonth = '', boonOpen = false, wheelToday = false } = {}, isOpen = () => true) {
    const found = [];
    if (raid?.phase === 'active') found.push({ entry: 'realm-raid', text: `The Realm Raid is on: ${raid.countdown}` });
    if (ceremonyMonth) found.push({ entry: 'ceremony', text: `${ceremonyMonth}'s ceremony is waiting` });
    if (wheelToday) found.push({ entry: 'fortunes-wheel', text: 'This is the class\'s last lesson of the week' });
    if (raid?.phase === 'herald') found.push({ entry: 'realm-raid', text: `The Realm Raid ${raid.countdown}` });
    if (boonOpen) found.push({ entry: 'teacher-boon', text: 'Your 2-star gift is ready to give' });
    const here = screenEntry(tabId);
    if (here && !found.some((moment) => moment.entry === here)) {
        // The screen the teacher came from always keeps its place.
        found.splice(MOST - 1);
        found.push({ entry: here, text: 'The screen you came from' });
    }
    return found.filter((moment) => isOpen(moment.entry)).slice(0, MOST);
}
