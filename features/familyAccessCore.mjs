// features/familyAccessCore.mjs
// Pure: which student Family Access shows, and what it already knows about their family's login.

/**
 * The student on the page. A student who was asked for is never quietly swapped for another one:
 * when their login belongs to the School Office they are still shown, with `mine: false`.
 * With nobody asked for: the first name of the class chosen in the header, else the first name.
 */
export function studentOnPage({ manageable = [], all = [], askedId = '', classId = '' } = {}) {
    if (askedId) {
        const own = manageable.find((s) => s.id === askedId);
        if (own) return { student: own, mine: true };
        const other = all.find((s) => s.id === askedId);
        if (other) return { student: other, mine: false };
    }
    const byName = manageable.slice().sort((a, b) => String(a.name || '').localeCompare(String(b.name || '')));
    const student = byName.find((s) => s.classId === classId) || byName[0] || null;
    return { student, mine: Boolean(student) };
}

/** What was read about the logins so far. A student who is not in here has not been looked up yet. */
export function createLoginBook() {
    const known = new Map(); // student id -> login, or null when the family has none
    const asks = new Map(); // student id -> how many times it was asked for
    return {
        has: (id) => known.has(id),
        get: (id) => known.get(id) || null,
        /** Call before reading; hand the number back to put(). */
        ask(id) {
            asks.set(id, (asks.get(id) || 0) + 1);
            return asks.get(id);
        },
        /** Keeps what was read; true when it says something new. An older, slower answer never replaces a newer one. */
        put(id, login, ticket = asks.get(id)) {
            if (ticket !== asks.get(id)) return false;
            const next = login || null;
            const changed = !known.has(id) || JSON.stringify(known.get(id)) !== JSON.stringify(next);
            known.set(id, next);
            return changed;
        },
        missing: (ids) => ids.filter((id) => !known.has(id)),
        /** The logins by student id, without the families that have none. */
        links: () => Object.fromEntries([...known].filter(([, login]) => login)),
    };
}
