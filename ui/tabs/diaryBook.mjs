/**
 * The class diary as an open book: the pure parts. The book lies open at one page; the month hangs under it as small
 * pictures. Drawn by ui/tabs/log.js, styled in styles/diary_book.css.
 */

/** The month's pages in the order they happened. `timeOf` turns a page into a sortable number. */
export const monthPages = (logs, timeOf) => [...(logs || [])].sort((a, b) => timeOf(a) - timeOf(b));

/** Which page lies open: the one asked for, else today's, else the newest. `pages` runs from the oldest to the newest. */
export function openAt(pages, wanted, today) {
    const at = (test) => pages.findIndex(test);
    let i = wanted ? at((p) => p.id === wanted) : -1;
    if (i < 0) i = at((p) => p.date === today);
    if (i < 0) i = pages.length - 1;
    return { index: i, page: pages[i] || null, before: pages[i - 1] || null, after: pages[i + 1] || null };
}

/** Which way the leaf turns from one month ("12-2026") to another: 1 later, -1 earlier, 0 the same. */
export function pageTurn(fromMonth, toMonth) {
    const n = (key) => { const [m, y] = String(key || '').split('-').map(Number); return m && y ? y * 12 + m : 0; };
    if (!n(fromMonth) || !n(toMonth)) return 0;
    return Math.sign(n(toMonth) - n(fromMonth));
}

/**
 * Bring a live list up to date without rebuilding it: rows whose markup is unchanged stay the very
 * same elements (their pictures, focus and motion are kept). Returns the ids that are new.
 */
export function patchList(root, rows, make) {
    const old = new Map([...root.children].map((el) => [el.dataset?.logId, el]));
    const fresh = [];
    const keep = new Set();
    rows.forEach(({ id, html }, index) => {
        let el = old.get(id);
        if (!el || el.__html !== html) {
            const next = make(html);
            next.__html = html;
            if (el) el.replaceWith(next); else fresh.push(id);
            el = next;
        }
        keep.add(el);
        if (root.children[index] !== el) root.insertBefore(el, root.children[index] || null);
    });
    [...root.children].forEach((el) => { if (!keep.has(el)) el.remove(); });
    return fresh;
}
