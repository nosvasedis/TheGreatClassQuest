/**
 * The class diary as an open book: the pure parts. The month's trail is a path drawn over the
 * hills of the left page, with one stop for every page of the month (oldest first) and the crowned
 * hero's face on it. Drawn by ui/tabs/log.js, styled in styles/diary_book.css.
 */

/** Height of the path (percent from the top) at x percent across the page. */
export function trailHeight(x) {
    return Math.round((68 + 7 * Math.sin(x / 11) - x * 0.1) * 10) / 10;
}

/** Where the stops stand: twelve percent apart, closer only when a full month needs it. */
export function trailPoints(count) {
    const step = count > 1 ? Math.min(12, 62 / (count - 1)) : 0;
    return Array.from({ length: Math.max(0, count) }, (_, i) => {
        const x = Math.round((9 + i * step) * 10) / 10;
        return { x, y: trailHeight(x) };
    });
}

/** The dashed line itself, in a 100 × 100 box, up to the castle gate. */
export function trailPath(from = 0, to = 80) {
    let d = '';
    for (let x = from; x <= to; x += 4) d += `${d ? 'L' : 'M'}${x} ${trailHeight(x)}`;
    return d;
}

/** The month's pages in the order they happened. `timeOf` turns a page into a sortable number. */
export function trailStops(logs, timeOf) {
    const sorted = [...(logs || [])].sort((a, b) => timeOf(a) - timeOf(b));
    const points = trailPoints(sorted.length);
    return sorted.map((log, i) => ({ log, ...points[i] }));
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
