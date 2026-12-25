// ui/tabs/studentAlbum.mjs
// Pure: which names the student album shows, who is open, and what still waits for the teacher.

/** Letters without accents and case, so "Ελενη" finds "Ελένη" and "zoe" finds "Zoë". */
export function plainLetters(value) {
    return String(value ?? '').normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().replace(/ς/g, 'σ').trim();
}

/** What a child still waits for. `plan` says which parts the school has. */
export function waitingFor(student, score, plan = {}) {
    return {
        skill: Boolean(plan.heroes && score?.pendingSkillChoice),
        guild: Boolean(plan.guilds && !student?.guildId),
        heroClass: Boolean(plan.heroes && !student?.heroClass),
    };
}

/** The names on the left page: every typed word must begin a word of the name; `only` keeps one kind of waiting. */
export function filterAlbum(students, { query = '', only = '', waits = new Map() } = {}) {
    const words = plainLetters(query).split(/\s+/).filter(Boolean);
    return students.filter((s) => {
        if (only && !waits.get(s.id)?.[only]) return false;
        const name = plainLetters(s.name).split(/[\s-]+/);
        return words.every((word) => name.some((part) => part.startsWith(word)));
    });
}

/** Who is open on the right page: the same child while they are in the class and in sight, else the first name. */
export function openStudentOf(students, shown, openId) {
    return shown.find((s) => s.id === openId) || shown[0] || students.find((s) => s.id === openId) || students[0] || null;
}

/** Where an arrow key goes in a list of `count` names, or -1 when the key is not for the list. */
export function nextRowIndex(key, index, count) {
    if (!count) return -1;
    if (key === 'ArrowDown') return Math.min(index + 1, count - 1);
    if (key === 'ArrowUp') return Math.max(index - 1, 0);
    if (key === 'Home') return 0;
    if (key === 'End') return count - 1;
    return -1;
}
