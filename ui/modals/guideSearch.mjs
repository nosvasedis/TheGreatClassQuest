// ui/modals/guideSearch.mjs: finding a page of the Adventurer's Guide. Capitals, accents and
// apostrophes never matter ("heros boon", "Μαθητής"), a small slip still finds its page, and every
// word typed has to be somewhere on it. Pure: no app state, no DOM.

const MARKS = /\p{M}/gu;
const APOSTROPHES = /['’‘`´]/g;
const WORD = /[\p{L}\p{N}]+(?:['’‘`´][\p{L}\p{N}]+)*/gu;

/** One word as the search sees it: "Hero’s" and "heros" are the same. */
export function foldWord(value) {
    return String(value ?? '').normalize('NFD').replace(MARKS, '').replace(APOSTROPHES, '').toLowerCase().replace(/ς/g, 'σ');
}

export function guideWords(value) {
    return (String(value ?? '').match(WORD) || []).map(foldWord).filter(Boolean);
}

/** True when `a` becomes `b` with at most `limit` slips (a letter wrong, missing, extra or swapped). */
export function withinSlips(a, b, limit) {
    if (Math.abs(a.length - b.length) > limit) return false;
    let before = [];
    let row = Array.from({ length: b.length + 1 }, (_, j) => j);
    for (let i = 1; i <= a.length; i += 1) {
        const next = [i];
        for (let j = 1; j <= b.length; j += 1) {
            const same = a[i - 1] === b[j - 1];
            next[j] = Math.min(row[j] + 1, next[j - 1] + 1, row[j - 1] + (same ? 0 : 1));
            if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) next[j] = Math.min(next[j], before[j - 2] + 1);
        }
        if (Math.min(...next) > limit) return false;
        before = row;
        row = next;
    }
    return row[b.length] <= limit;
}

const slipsAllowed = (token) => (token.length >= 8 ? 2 : token.length >= 5 ? 1 : 0);

/** How well one typed word meets one word of the page: 3 whole, 2 its beginning, 1 with a slip, 0 not at all. */
export function wordMatch(token, word) {
    if (word === token) return 3;
    if (word.startsWith(token)) return 2;
    const slips = slipsAllowed(token);
    return slips && word[0] === token[0] && withinSlips(token, word, slips) ? 1 : 0;
}

const FIELDS = [['name', 10], ['keys', 5], ['line', 4], ['where', 3], ['body', 1.5]];

/** `pages` are plain objects with any of name, keys, line, where and body; `page` comes back untouched. */
export function indexGuide(pages) {
    return pages.map((page) => ({
        page,
        words: Object.fromEntries(FIELDS.map(([field]) => [field, [...new Set(guideWords(page[field]))]])),
        title: guideWords(page.name).join(' ')
    }));
}

/** The pages that hold every typed word, the closest first. A slip counts only where nothing matches exactly. */
export function searchGuide(index, query) {
    const tokens = [...new Set(guideWords(query))];
    if (!tokens.length) return [];
    const phrase = tokens.join(' ');
    const score = (record, floor) => {
        let total = record.title === phrase ? 40 : record.title.startsWith(phrase) ? 16 : 0;
        for (const token of tokens) {
            let best = 0;
            for (const [field, weight] of FIELDS) {
                for (const word of record.words[field]) {
                    const match = wordMatch(token, word);
                    if (match >= floor) best = Math.max(best, match * weight);
                }
            }
            if (!best) return 0;
            total += best;
        }
        return total;
    };
    const find = (floor) => index
        .map((record, at) => ({ page: record.page, at, score: score(record, floor) }))
        .filter((hit) => hit.score > 0)
        .sort((a, b) => b.score - a.score || a.at - b.at)
        .map((hit) => hit.page);
    const exact = find(2);
    return exact.length ? exact : find(1);
}

/** The words of `text` that met the query, marked. Everything is escaped piece by piece, so no entity can break. */
export function markWords(text, query, escape) {
    const source = String(text ?? '');
    const tokens = guideWords(query);
    if (!tokens.length) return escape(source);
    let out = '';
    let at = 0;
    for (const found of source.matchAll(WORD)) {
        const word = foldWord(found[0]);
        if (!tokens.some((token) => wordMatch(token, word))) continue;
        out += `${escape(source.slice(at, found.index))}<mark>${escape(found[0])}</mark>`;
        at = found.index + found[0].length;
    }
    return out + escape(source.slice(at));
}
