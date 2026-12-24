/** The projector's countdowns: how they read and when they hurry. Pure. */

export const HOURGLASS_MINUTES = Object.freeze([1, 2, 3, 5, 10, 15]);

/** 0:45 · 12:05 · 1:20:00 · 2d 03:10. Rounds up, so a fresh minute reads 1:00 and 0:00 means over. */
export function formatWallTimer(ms) {
    const total = Math.max(0, Math.ceil(ms / 1000));
    const pad = (value) => String(value).padStart(2, '0');
    const days = Math.floor(total / 86400);
    const hours = Math.floor((total % 86400) / 3600);
    const minutes = Math.floor((total % 3600) / 60);
    if (days) return `${days}d ${pad(hours)}:${pad(minutes)}`;
    if (hours) return `${hours}:${pad(minutes)}:${pad(total % 60)}`;
    return `${minutes}:${pad(total % 60)}`;
}

/** Calm, then orange for its last third, then red for the last 10 seconds (or tenth of a long one). */
export function hourglassTone(leftMs, totalMs) {
    if (leftMs <= Math.max(10000, Math.min(30000, totalMs * 0.1))) return 'critical';
    return leftMs <= totalMs / 3 ? 'warning' : 'calm';
}

const HOUR_WORDS = ['twelve', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven'];
const MINUTE_WORDS = { 5: 'five', 10: 'ten', 15: 'quarter', 20: 'twenty', 25: 'twenty-five', 30: 'half' };

/** The time as people say it: "It’s quarter past five", "It’s nearly ten to six". */
export function timeInWords(hours, minutes) {
    const near = Math.round(minutes / 5) * 5;
    const lead = minutes === near ? 'It’s ' : minutes > near ? 'It’s just after ' : 'It’s nearly ';
    const hour = HOUR_WORDS[(hours + (near > 30 ? 1 : 0)) % 12];
    if (near === 0 || near === 60) return `${lead}${hour} o’clock`;
    return near <= 30 ? `${lead}${MINUTE_WORDS[near]} past ${hour}` : `${lead}${MINUTE_WORDS[60 - near]} to ${hour}`;
}
