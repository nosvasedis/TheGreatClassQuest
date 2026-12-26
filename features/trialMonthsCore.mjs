/**
 * Which months of a class's trials are at hand, and which must still be read. Pure: no Firebase.
 * The app already keeps the marks of the last three months in state, so those months cost nothing.
 * An older month is read once, only for this class, when the teacher reaches it, and is kept until
 * the app closes. Corrections and deletions are written into the kept months, never read again.
 * (Months are not kept on the device between visits: a mark corrected on another device keeps the
 * same number of rows, so nothing cheap could tell that a stored month had gone stale.)
 * Tested in tests/trial-months.test.mjs.
 */
const pad = (n) => String(n).padStart(2, '0');
const isoDay = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;

export const EARLIER = 'earlier';
export const monthKeyOf = (date) => `${date.getFullYear()}-${pad(date.getMonth() + 1)}`;
const firstOf = (key) => new Date(Number(key.slice(0, 4)), Number(key.slice(5, 7)) - 1, 1);

/** Where the year starts when the school has not set its opening day. */
export const firstOfSeptember = (now = new Date()) => new Date(now.getMonth() >= 8 ? now.getFullYear() : now.getFullYear() - 1, 8, 1);

/** The first and the next month's first day, as the "YYYY-MM-DD" text the marks are saved with. */
export function monthBounds(key, start = null) {
    if (key === EARLIER) return { from: '', to: isoDay(start) };
    const first = firstOf(key);
    return { from: isoDay(first), to: isoDay(new Date(first.getFullYear(), first.getMonth() + 1, 1)) };
}

export function monthName(key, { start = null, year = false } = {}) {
    if (key === EARLIER) return `Before ${firstOf(monthKeyOf(start)).toLocaleDateString('en-GB', { month: 'long' })}`;
    return firstOf(key).toLocaleDateString('en-GB', year ? { month: 'long', year: 'numeric' } : { month: 'long' });
}

/** Everything the app keeps in state reaches back to the same day three months ago. */
export function liveSince(now = new Date()) {
    const d = new Date(now);
    d.setMonth(d.getMonth() - 3);
    d.setHours(0, 0, 0, 0);
    return d;
}

/**
 * The months of the school year, newest first.
 * live: a month every day of which is in state. `extra` = month keys that hold a mark after today.
 */
export function monthRoad({ start, now = new Date(), extra = [], withEarlier = false }) {
    const since = liveSince(now);
    const keys = new Set(extra.filter((key) => key > monthKeyOf(now)));
    for (let d = new Date(start.getFullYear(), start.getMonth(), 1); d <= now; d = new Date(d.getFullYear(), d.getMonth() + 1, 1)) keys.add(monthKeyOf(d));
    keys.add(monthKeyOf(now));
    const road = [...keys].sort().reverse().map((key) => ({ key, live: firstOf(key) >= since }));
    if (withEarlier) road.push({ key: EARLIER, live: false });
    return road;
}

/** "October", "October to December", "September, November and December". */
export function monthsText(keys, start = null) {
    const names = [...keys].sort((a, b) => (a === EARLIER ? -1 : b === EARLIER ? 1 : a.localeCompare(b))).map((key) => ({ key, name: monthName(key, { start }) }));
    if (names.length <= 1) return names[0]?.name || '';
    const index = (key) => Number(key.slice(0, 4)) * 12 + Number(key.slice(5, 7));
    const inRow = names.every((m, i) => m.key !== EARLIER && (i === 0 || index(m.key) - index(names[i - 1].key) === 1));
    if (inRow) return `${names[0].name} to ${names[names.length - 1].name}`;
    return `${names.slice(0, -1).map((m) => m.name).join(', ')} and ${names[names.length - 1].name}`;
}

/**
 * The months read so far, per class.
 * readMonth({ classId, key }) → rows. It must throw when the month could not be read in full.
 */
export function createTrialMonths({ readMonth }) {
    const kept = new Map(); // `${classId}|${key}` → Map(id → row)
    const reading = new Map();
    const slot = (classId, key) => `${classId}|${key}`;

    function open(classId, key) {
        const at = slot(classId, key);
        if (kept.has(at)) return Promise.resolve([...kept.get(at).values()]);
        if (!reading.has(at)) {
            const changes = [];
            const job = readMonth({ classId, key })
                .then((rows) => {
                    kept.set(at, new Map(rows.map((row) => [row.id, row])));
                    // A mark saved while the month was on its way still counts.
                    changes.forEach(note);
                    return [...kept.get(at).values()];
                })
                .finally(() => reading.delete(at));
            reading.set(at, { job, changes });
        }
        return reading.get(at).job;
    }

    /** changes: { classId, saved: [{ id, date, … }], removed: [id] }, already written to the database. */
    function note(change) {
        const { classId, saved = [], removed = [] } = change;
        const before = new Map();
        kept.forEach((rows, at) => {
            if (classId && !at.startsWith(`${classId}|`)) return;
            [...removed, ...saved.map((row) => row.id)].forEach((id) => {
                if (!rows.has(id)) return;
                before.set(id, rows.get(id));
                rows.delete(id);
            });
        });
        saved.forEach((row) => {
            const rows = kept.get(slot(classId, String(row.date || '').slice(0, 7)));
            rows?.set(row.id, { ...before.get(row.id), ...row });
        });
        reading.forEach(({ changes }) => { if (!changes.includes(change)) changes.push(change); });
    }

    return {
        open,
        note,
        has: (classId, key) => kept.has(slot(classId, key)),
        isReading: (classId, key) => reading.has(slot(classId, key)),
        rows: (classId, key) => [...(kept.get(slot(classId, key))?.values() || [])],
        find: (id) => { for (const rows of kept.values()) if (rows.has(id)) return rows.get(id); return null; },
        clear: () => kept.clear()
    };
}
