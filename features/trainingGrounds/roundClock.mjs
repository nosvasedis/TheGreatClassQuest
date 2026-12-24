// /features/trainingGrounds/roundClock.mjs: exact clocks for timed rounds.
// A clock is a finish time, not a count of ticks: however late a slow computer wakes up, the
// seconds shown and the end of the round are right. Pure, tests/training-grounds-clock.test.mjs.

/** Starts a clock at `now` (milliseconds from any steady source, e.g. performance.now()). */
export function startClock(seconds, now) {
    const total = Math.max(0, Number(seconds) || 0) * 1000;
    return { id: `c${Math.round(now)}`, startedAt: now, total, endsAt: now + total };
}

export function clockLeftMs(clock, now) {
    return clock ? Math.max(0, clock.endsAt - now) : 0;
}

/** Whole seconds to show: 10 for the whole first second, 0 only when time is really up. */
export function clockSeconds(clock, now) {
    return Math.ceil(clockLeftMs(clock, now) / 1000);
}

export function clockGoneMs(clock, now) {
    return clock ? Math.min(clock.total, Math.max(0, now - clock.startedAt)) : 0;
}

export function clockIsUp(clock, now) {
    return clockLeftMs(clock, now) <= 0;
}

/** Milliseconds until the shown second changes (or the clock runs out). */
export function clockNextIn(clock, now) {
    const left = clockLeftMs(clock, now);
    if (!left) return 0;
    return left % 1000 || 1000;
}
