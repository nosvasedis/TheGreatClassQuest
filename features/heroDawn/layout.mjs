// Where the lanterns hang on the Hero of the Day stage, for one child or for thirty, on a projector or
// a phone. Pure. A lantern is LANTERN.w x LANTERN.h at size 1, with the child's name under it.

export const LANTERN = { w: 118, h: 138, name: 30 };

/** Fills a box with lanterns: the number of columns that lets them be largest wins. */
export function fitGrid(count, box, { max = 1.35, min = 0.3 } = {}) {
    if (!count) return { size: max, slots: [] };
    let best = null;
    for (let cols = 1; cols <= count; cols += 1) {
        const rows = Math.ceil(count / cols);
        const size = Math.min(max, box.w / cols / (LANTERN.w + 14), box.h / rows / (LANTERN.h + LANTERN.name + 8));
        if (!best || size > best.size - 0.001) best = { cols, rows, size };
    }
    const size = Math.max(min, best.size);
    const cellW = Math.min(box.w / best.cols, (LANTERN.w + 14) * size * 1.5);
    const cellH = Math.min(box.h / best.rows, (LANTERN.h + LANTERN.name + 8) * size * 1.25);
    const top = box.y + (box.h - cellH * best.rows) / 2;
    const slots = [];
    // The fuller rows come first; a short row is centred under them.
    const small = Math.floor(count / best.rows);
    const extra = count - small * best.rows;
    for (let row = 0; row < best.rows; row += 1) {
        const inRow = small + (row < extra ? 1 : 0);
        for (let i = 0; i < inRow; i += 1) {
            slots.push({
                x: box.x + box.w / 2 + (i - (inRow - 1) / 2) * cellW,
                y: top + (row + 0.5) * cellH,
                size,
                cell: cellW
            });
        }
    }
    return { size, slots };
}

export const isTall = (w, h) => w / h < 0.95;

/** The sky before the crowning: under the title, above the caption. */
export function skyBox(w, h) {
    const top = isTall(w, h) ? h * 0.13 : Math.max(84, h * 0.145);
    const bottom = isTall(w, h) ? h * 0.8 : h * 0.83;
    const side = Math.max(10, w * 0.03);
    return { x: side, y: top, w: w - side * 2, h: bottom - top };
}

/** Lanterns hang like stars, not like a table: neighbours sit a little higher and lower. */
export function hangLanterns(count, w, h) {
    const { size, slots } = fitGrid(count, skyBox(w, h), { max: h / 480 });
    const sway = Math.min(16, (LANTERN.h * size) * 0.1);
    return slots.map((slot, i) => ({ ...slot, y: slot.y + (count > 2 ? (i % 2 ? sway : -sway) * 0.5 : 0) }));
}

/** A lantern of the turning ring. `offset` is how many lanterns away from the front it is. */
export function ringPose(offset, count, w, h) {
    const box = skyBox(w, h);
    const tall = isTall(w, h);
    const half = count / 2;
    let o = ((offset % count) + count) % count;
    if (o > half) o -= count;
    const angle = (o / count) * Math.PI * 2;
    const depth = (Math.cos(angle) + 1) / 2; // 1 in front, 0 far behind
    const radius = Math.min(box.w * 0.43, Math.max(box.w * 0.2, count * 62));
    // The one in front stands out: closer than its neighbours, whatever the number.
    const front = Math.exp(-((o / 0.75) ** 2));
    const gap = (Math.PI * 2 * radius) / count;
    const base = Math.min(h / 560, box.h / 420, Math.max(0.52, box.w / (Math.min(count, 14) * 84)));
    return {
        x: box.x + box.w / 2 + Math.sin(angle) * radius + Math.sign(o) * Math.min(1, Math.abs(o)) * Math.max(0, 96 * base - gap) * Math.exp(-((o / 4) ** 2)),
        y: box.y + box.h * (tall ? 0.1 + 0.62 * depth : 0.12 + 0.5 * depth) + front * 12,
        size: base * (0.42 + 0.5 * depth + 0.58 * front),
        // Where neighbours stand close, only the one in front says its name.
        name: gap > 105 * base ? 1 : Math.min(1, front * 1.6),
        depth,
        front
    };
}

/** After the crowning: the classmates gather on both sides of the hero (above them on a phone). */
export function gatherAround(count, w, h) {
    if (!count) return [];
    if (isTall(w, h)) {
        const box = { x: 8, y: h * 0.085, w: w - 16, h: h * 0.19 };
        return fitGrid(count, box, { max: 0.62, min: 0.24 }).slots;
    }
    const left = Math.ceil(count / 2);
    const width = Math.min(w * 0.31, w / 2 - Math.min(320, w * 0.2));
    const area = { y: h * 0.15, h: h * 0.7, w: width };
    const max = h / 700;
    const one = fitGrid(left, { ...area, x: w * 0.015 }, { max }).slots;
    const size = one[0].size;
    // Both sides hang in the same rows, also when one has a lantern less.
    const two = fitGrid(left, { ...area, x: w * 0.985 - width }, { max: size }).slots.slice(0, count - left);
    // Left and right take turns, so the first of the list is nearest the top on either side.
    const out = [];
    for (let i = 0; i < left; i += 1) { out.push(one[i]); if (two[i]) out.push(two[i]); }
    return out;
}

/** First names, with a letter of the surname when two children share one: { id: name }. */
export function callingNames(heroes) {
    const first = (name) => String(name || '').trim().split(/\s+/)[0] || 'Hero';
    const seen = new Map();
    heroes.forEach((h) => { const k = first(h.name).toLocaleLowerCase(); seen.set(k, (seen.get(k) || 0) + 1); });
    return Object.fromEntries(heroes.map((h) => {
        const parts = String(h.name || '').trim().split(/\s+/);
        const name = first(h.name);
        const shared = seen.get(name.toLocaleLowerCase()) > 1 && parts.length > 1;
        return [h.id, shared ? `${name} ${parts.at(-1).charAt(0)}.` : name];
    }));
}
