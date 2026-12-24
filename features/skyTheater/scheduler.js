// features/skyTheater/scheduler.js — when the next visitor comes and who it is. Pure, so it can be tested.
import { ACTS, braves } from './catalog.js';

const MIN = 60 * 1000;
/** The first visitor comes soon after the app opens; then one every 16 to 28 minutes. */
export const OPENER_MS = [18_000, 32_000];
export const GAP_MS = [16 * MIN, 28 * MIN];
/** The sky was covered (a window, Projector Mode) when a visitor was due: look again after this long. */
export const RETRY_MS = 45_000;
/** Nobody comes back until this many others have been. */
export const REMEMBER = 4;

const between = ([lo, hi], rng) => lo + (hi - lo) * rng();

/** Moment of the next visit. `lastAt` is the last one on this tab today (0 = none yet). */
export function nextVisitAt(now, lastAt = 0, rng = Math.random) {
    if (!lastAt || lastAt > now) return now + between(OPENER_MS, rng);
    return Math.max(now + OPENER_MS[0], lastAt + between(GAP_MS, rng));
}

/** How gladly each visitor would come now: the day's own cast first, weather and season next. */
export function weigh(act, { date, scene = {}, night = false, party = false }) {
    if (!braves(act, { scene, night })) return 0;
    if (party && act.id === 'biplane') return 40;
    const called = act.brings?.includes(scene.precip);
    const month = date.getMonth();
    if (called) return 6;
    if (act.months) return act.months.includes(month) ? 2.5 : 0;
    if (act.brings) return 0;
    if (act.days?.includes(date.getDay())) return 4;
    if (act.id === 'kite' && scene.gusts) return 2;
    return act.anyDay ? 1.2 : 0.35;
}

/**
 * @param {{ date?: Date, scene?: object, night?: boolean, party?: boolean, recent?: string[], rng?: () => number }} o
 *        party = somebody in the class in view has a birthday or name day and has not been cheered yet
 */
export function pickVisitor({ date = new Date(), scene = {}, night = false, party = false, recent = [], rng = Math.random } = {}) {
    const rested = recent.slice(-REMEMBER);
    const pool = ACTS
        .map((act) => ({ act, w: rested.includes(act.id) && !(party && act.id === 'biplane') ? 0 : weigh(act, { date, scene, night, party }) }))
        .filter((x) => x.w > 0);
    let r = rng() * pool.reduce((sum, x) => sum + x.w, 0);
    for (const x of pool) { r -= x.w; if (r <= 0) return x.act; }
    return pool.at(-1)?.act || null;
}
