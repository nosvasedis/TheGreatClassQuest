/**
 * Is there a race worth calling a class to the Team Quest map for? Pure.
 *
 * Stars move the road all day long, so "something moved" would call the class all day too. It is
 * called only when OTHER classes travelled far enough to be worth watching since it last watched in
 * a lesson (raceMemory.mjs), and never twice on one day: after a class has watched, the pennant
 * rests until its next lesson. Its own stars never raise it. What moved is never told here: the map
 * keeps the ending for itself.
 */
import { whatHappened } from './raceMemory.mjs';
import { getQuestMapZoneForProgressPercent } from '../questMapZones.mjs';

/** In % of the road, all the others together: about a good lesson's stars. */
export const WORTH_WATCHING = 5;

const sameDay = (a, b) => new Date(a).toDateString() === new Date(b).toDateString();
const landOf = (at) => (at > 100 ? 'sky' : getQuestMapZoneForProgressPercent(at).id);

/**
 * @param {{ key: string, reach: number, stars: number, mine?: boolean, up?: boolean }[]} standings the league now (0–200)
 * @param {{ at: number, parties: object }|null} seen what the class saw last in a lesson this month
 */
export function raceCallsTheClass(standings, seen, { now = new Date() } = {}) {
    const mine = standings.find((p) => p.mine);
    if (!mine || standings.length < 2) return false;
    if (seen && sameDay(seen.at, now)) return false;
    const { entries } = whatHappened(standings, seen);
    // Up in the Crystal Sky the map shows only the sky's own race.
    const others = entries.filter((e) => !e.mine && e.moved && e.to > 0 && (!mine.up || e.up));
    if (!others.length) return false;
    if (others.reduce((sum, e) => sum + e.to - e.from, 0) >= WORTH_WATCHING) return true;
    if (!seen) return false;
    // A short way, but it changed the race: somebody passed this class, or walked into a new land.
    const me = entries.find((e) => e.mine);
    return others.some((e) => (e.from <= me.from && e.to > me.to) || landOf(e.from) !== landOf(e.to));
}
