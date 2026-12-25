// What the sundial's ribbon says under the time of the next sunset or sunrise. Pure.

/** 7500000 → "in 2 h 5 min". */
export function untilWords(ms) {
    const minutes = Math.max(0, Math.round(ms / 60000));
    if (minutes < 1) return 'right now';
    const h = Math.floor(minutes / 60); const m = minutes % 60;
    return `in ${[h ? `${h} h` : '', m ? `${m} min` : ''].filter(Boolean).join(' ')}`;
}
