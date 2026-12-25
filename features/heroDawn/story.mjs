// The hero's own line under the crown: what happened to this child in today's lesson. Pure.
// Luck chose the hero, so the line never says "because": it tells something true and kind about today.
import { AWARD_LOG_REASON_LABELS } from '../awardLogReasonMeta.js';

const POWERS = {
    teamwork: (name) => `${name} shone in Teamwork today`,
    creativity: (name) => `${name} shone in Creativity today`,
    respect: (name) => `${name} shone in Respect today`,
    focus: (name) => `${name} shone in Focus today`
};
/** Rows that are bookkeeping, not a moment of the lesson. */
const QUIET = new Set(['correction', 'marked_present', 'peer_boon', 'wheel_fortune', 'pathfinder_map']);
const PLACES = new Set(['story_weaver', 'vanishing_hoard', 'torn_map', 'round_table', 'quiz_of_the_week', 'showdown', 'quiet_dragon']);

/** @returns {{ text: string, power: string|null }} */
export function heroStory(name, awards = []) {
    const own = awards.filter((a) => (Number(a.stars) || 0) > 0 && !QUIET.has(a.reason));
    const total = new Map();
    own.forEach((a) => { if (POWERS[a.reason]) total.set(a.reason, (total.get(a.reason) || 0) + (Number(a.stars) || 0)); });
    const power = [...total].sort((a, b) => b[1] - a[1])[0]?.[0] || null;
    if (power) return { text: POWERS[power](name), power };
    if (own.some((a) => a.reason === 'welcome_back')) return { text: `${name} came back to us today`, power: null };
    const place = own.find((a) => PLACES.has(a.reason) && AWARD_LOG_REASON_LABELS[a.reason]);
    if (place) return { text: `${name} won a star in ${AWARD_LOG_REASON_LABELS[place.reason]} today`, power: null };
    return { text: `Today the sun rose for ${name}`, power: null };
}

/** The picture of the month: the hill's season and what drifts over it. */
export function heroSeason(month) {
    if (month === 11 || month <= 1) return { season: 'winter', drift: 'snow' };
    if (month <= 4) return { season: 'spring', drift: 'petal' };
    if (month <= 7) return { season: 'summer', drift: 'firefly' };
    return { season: 'autumn', drift: 'leaf' };
}
