// ui/reasonCharms.mjs
// Pure: the drawn picture for a star's reason, for windows that list stars. The four powers have
// their own icons (ui/powerIcons.mjs); everything else borrows a charm (features/homeCharms.mjs).
import { charmHtml } from '../features/homeCharms.mjs';
import { isPower, powerIconHtml } from './powerIcons.mjs';

export const REASON_CHARMS = Object.freeze({
    correction: 'hammer',
    welcome_back: 'cottage',
    story_weaver: 'book',
    vanishing_hoard: 'chest',
    torn_map: 'compass',
    round_table: 'shields',
    scholar_s_bonus: 'medal',
    teacher_boon: 'gift',
    peer_boon: 'heart',
    pathfinder_map: 'compass',
    quiz_of_the_week: 'scroll',
    wheel_fortune: 'jewels',
    wheel_curse: 'dice',
    marked_present: 'calendar',
    excellence: 'star',
    special_quest: 'target',
    quiet_dragon: 'egg',
    showdown: 'swords',
});

export const reasonIconHtml = (reason) => (isPower(reason) ? powerIconHtml(reason) : charmHtml(REASON_CHARMS[reason] || 'star'));
