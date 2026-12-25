// features/heroSealsView.mjs — the Seal Book (Scholar's Folio → Seals) and the words of the teacher's notice.
// The book is one child's own road through the four realms of the Team Quest: sixteen places on it, wax where a
// seal is pressed, the bare mark of the die where one still waits. Pressing a place tells its story on top.
// Pure markup: no state, no DOM, no Firebase. Styles: styles/hero_seals.css.

import { firstNameOf, getSeal, sealArtHtml, sealPicture } from './heroSealsCore.mjs';

export function escSeal(value) {
    return String(value ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}
const esc = escSeal;

// ─── The road ────────────────────────────────────────────────────────────────

/** Rows of the road, as [places, first x, last x] in %, on a wide page and on a phone. Odd rows run back. */
const spread = (count, from, to) => Array.from({ length: count }, (_, i) => (count === 1 ? (from + to) / 2 : from + ((to - from) * i) / (count - 1)));
const chunk = (list, size) => Array.from({ length: Math.ceil(list.length / size) }, (_, i) => list.slice(i * size, i * size + size));

/** Where every seal stands: `[{ seal, row, x }]` for one layout; each row turns back where the last one ended. */
function lay(rows, span) {
    return rows.flatMap((row, r) => {
        const xs = spread(row.length, ...span(r, row.length));
        if (r % 2) xs.reverse();
        return row.map((seal, i) => ({ seal, row: r, x: xs[i] }));
    });
}

/** The road's line through every row, in a box 1000 wide and 100 high for each row. */
function roadPath(rows, left, right) {
    let d = `M${left} 46`;
    for (let r = 0; r < rows; r += 1) {
        const [from, to] = r % 2 ? [right, left] : [left, right];
        const y = r * 100 + 46;
        const mid = (from + to) / 2;
        d += ` C${from + (to - from) * 0.18} ${y - 9} ${mid - (to - from) * 0.16} ${y + 9} ${mid} ${y} S${to - (to - from) * 0.16} ${y - 7} ${to} ${y}`;
        if (r < rows - 1) {
            const out = to + (to > from ? 62 : -62);
            d += ` C${out} ${y + 4} ${out} ${y + 96} ${to} ${y + 100}`;
        }
    }
    return d;
}

const roadSvg = (rows, left, right, kind) => {
    const d = roadPath(rows, left, right);
    return `<svg class="sbk-road__way sbk-road__way--${kind}" viewBox="0 0 1000 ${rows * 100}" preserveAspectRatio="none" aria-hidden="true">
        ${['shade', 'edge', 'bed', 'light'].map((part) => `<path class="sbk-way__${part}" d="${d}"/>`).join('')}</svg>`;
};

/** How far a waiting seal has come, as a ring of its own wax round the die. */
function ringHtml(progress) {
    if (!progress?.have || progress.need < 2) return '';
    const length = 2 * Math.PI * 46;
    return `<svg class="sbk-ring" viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="50" r="46"/><circle class="sbk-ring__wax" cx="50" cy="50" r="46" stroke-dasharray="${((progress.have / progress.need) * length).toFixed(1)} ${length.toFixed(1)}"/></svg>`;
}

/** The small line under a seal's name: the day it was pressed, or how far it has come. */
function underline(seal) {
    if (seal.earned) return seal.dateLabel || 'This year';
    const p = seal.progress;
    return p?.have && p.need > 1 ? `${p.have} of ${p.need}` : '';
}

function placeHtml({ seal, row, x }, narrow, picked, i) {
    const line = underline(seal);
    return `<button type="button" class="sbk-place${seal.earned ? ' is-pressed' : ''}${seal.personal ? ' is-own' : ''}" data-seal-pick="${esc(seal.id)}" aria-pressed="${seal.id === picked}"
        style="--x:${x.toFixed(1)}%;--row:${row};--nx:${narrow.x.toFixed(1)}%;--nrow:${narrow.row};--i:${i};--hs-tint:${seal.tint}" aria-label="${esc(seal.name)}, ${seal.earned ? `pressed ${esc(line)}` : `waiting${line ? `, ${esc(line)}` : ''}`}">
        <span class="sbk-place__seal">${sealArtHtml(seal, { earned: seal.earned, size: 84 })}${seal.earned ? '' : ringHtml(seal.progress)}</span>
        <span class="sbk-place__name">${esc(seal.name)}</span>
        ${line ? `<span class="sbk-place__line">${esc(line)}</span>` : ''}
    </button>`;
}

// ─── The story on top ────────────────────────────────────────────────────────

/** A press's note, only when it says more than the seal's own rule ("Up 12 points", "Every lesson of Sep"). */
const extraNote = (seal) => (seal.note && !/^First /.test(seal.note) && !/^(Hero Path level 1|Quiz Champion|Hero of the Day)$/.test(seal.note) ? seal.note : '');

/** One seal, large, with its whole story. */
export function sealStoryHtml(seal, { kicker = '' } = {}) {
    const p = seal.progress;
    const counted = p && p.need > 1;
    const state = seal.earned
        ? `<p class="sbk-story__state is-pressed">Pressed ${esc(seal.dateLabel || 'this year')}${extraNote(seal) ? `<span>${esc(extraNote(seal))}</span>` : ''}</p>`
        : p ? `<p class="sbk-story__state">${counted ? `<b>${p.have} of ${p.need}</b>` : ''}${esc(p.next)}</p>
            ${counted ? `<span class="sbk-story__bar" aria-hidden="true"><i style="transform:scaleX(${(p.have / p.need).toFixed(3)})"></i></span>` : ''}` : '';
    return `<article class="sbk-story${seal.earned ? ' is-pressed' : ''}" style="--hs-tint:${seal.tint}">
        <span class="sbk-story__seal">${sealArtHtml(seal, { earned: seal.earned, size: 148 })}</span>
        <div class="sbk-story__words">
            ${kicker ? `<p class="sbk-story__kicker">${esc(kicker)}</p>` : ''}
            <h3 class="sbk-story__name">${esc(seal.name)}</h3>
            <p class="sbk-story__how">${esc(seal.how)}${seal.reason ? ` <em>${esc(seal.reason)}.</em>` : ''}</p>
            ${state}
        </div>
    </article>`;
}

/** The three seals this child is closest to. */
function nextHtml(next, first) {
    if (!next.length) return '';
    return `<section class="sbk-next" aria-label="Closest to being pressed">
        <h4>Next for ${esc(first)}</h4>
        ${next.map((s) => `<button type="button" class="sbk-next__row" data-seal-pick="${esc(s.id)}" style="--hs-tint:${s.tint}">
            <span class="sbk-next__seal">${sealArtHtml(s, { earned: false, size: 46 })}${ringHtml(s.progress)}</span>
            <span><b>${esc(s.name)}</b><small>${esc(s.progress.next)}</small></span></button>`).join('')}
    </section>`;
}

/** Which seal the book opens at: the one asked for, else the latest press, else the closest. */
export function sealToShow(seals, pick = '') {
    const all = [...seals.shared, ...seals.personal];
    return all.find((s) => s.id === pick) || seals.latest || seals.next[0] || all[0];
}

const storyKicker = (seals, seal, pick) => {
    if (seal.id === seals.latest?.id) return 'Latest seal';
    return pick || seal.earned ? '' : 'The first one is close';
};

/** The story for a seal pressed on the road (ui/modals/studentAnalytics.js swaps it in). */
export function pickedStoryHtml(seals, id) {
    const seal = sealToShow(seals, id);
    return sealStoryHtml(seal, { kicker: storyKicker(seals, seal, id) });
}

/**
 * The Seal Book. `seals` is buildSealBookView(); `student` needs a name; `pick` keeps the seal being read;
 * `reading` while the year's records are still on their way.
 */
export function sealBookPanelHtml(seals, student, { reading = false, pick = '' } = {}) {
    const first = firstNameOf(student?.name);
    const shown = sealToShow(seals, pick);
    const virtues = seals.shared.filter((s) => s.family === 'virtue');
    const deeds = seals.shared.filter((s) => s.family !== 'virtue');
    const wideRows = [virtues, deeds, ...(seals.personal.length ? [seals.personal] : [])];
    const narrowRows = [virtues, ...chunk(deeds, 3), ...chunk(seals.personal, 3)];
    const wide = lay(wideRows, (r, n) => (r === 0 ? [35, 80] : r === 1 ? [18, 84] : [16, n > 6 ? 82 : 78]));
    const narrow = new Map(lay(narrowRows, (_, n) => (n > 3 ? [13, 87] : [18, 82])).map((spot) => [spot.seal.id, spot]));
    return `
        <section class="sbk" data-seal-book>
            <header class="sbk-top">
                <div class="sbk-top__story" data-seal-story aria-live="polite">${pickedStoryHtml(seals, pick)}</div>
                ${nextHtml(seals.next, first)}
                <p class="sbk-top__count"><b>${seals.earnedCount}</b>${seals.personal.length ? `<span>of ${seals.total}</span>` : ''}</p>
            </header>
            <div class="sbk-road" style="--rows:${wideRows.length};--nrows:${narrowRows.length}">
                ${['village', 'citadel', 'castle', ...(seals.personal.length ? ['portal'] : [])].map((name) => `<img class="sbk-land sbk-land--${name}" src="${sealPicture(`place-${name}`)}" alt="" decoding="async" draggable="false">`).join('')}
                ${roadSvg(wideRows.length, 200, 880, 'wide')}${roadSvg(narrowRows.length, 130, 870, 'narrow')}
                ${wide.map((spot, i) => placeHtml(spot, narrow.get(spot.seal.id), shown.id, i)).join('')}
                ${seals.personal.length ? `<p class="sbk-road__own">Chosen for ${esc(first)} alone</p>` : ''}
                ${reading && !seals.ready ? '<p class="sbk-road__own">Reading this year’s story…</p>' : ''}
            </div>
            <p class="sbk-foot">Seals give no Gold or stars. Each one marks a moment in ${esc(first)}’s own story, and once pressed it stays.</p>
        </section>`;
}

// ─── The notice ──────────────────────────────────────────────────────────────

export function heroSealsNoticeCopy(groups) {
    const seals = groups.reduce((n, g) => n + g.seals.length, 0);
    const live = groups.reduce((n, g) => n + g.liveCount, 0);
    if (!live) {
        return { title: 'The Seal Book opens', sub: `${seals} seal${seals === 1 ? '' : 's'} already earned this year by ${groups.length} hero${groups.length === 1 ? '' : 'es'}` };
    }
    if (groups.length === 1) {
        const g = groups[0];
        return { title: `${firstNameOf(g.student.name)} pressed ${g.seals.length === 1 ? 'a Hero Seal' : `${g.seals.length} Hero Seals`}`, sub: g.seals.slice(0, 3).map((x) => x.name).join(', ') + (g.seals.length > 3 ? ' and more' : '') };
    }
    return { title: `${groups.length} heroes pressed Hero Seals`, sub: `${seals} seals in all` };
}

/** The seal a small button or tab wears: the last one named, or the first virtue's. */
export const sealBadgeHtml = (id = '', size = 24) => sealArtHtml(getSeal(id) ? id : 'virtue_respect', { size });
