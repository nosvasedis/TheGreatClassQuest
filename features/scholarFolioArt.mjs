// features/scholarFolioArt.mjs: the drawings of the Scholar's Folio.
//
//   journeySvg()   the child's road: every trial is a stone on a road over the hills, as high as its
//                  mark. The far ridge (and the dotted line in front) is the class on the same papers.
//   folioIcon()    the small drawings only this window needs; the rest are Home's charms.
//
// Shapes are made by light, never by outlines. Colours are written into the drawing itself, so the
// printed page looks the same as the screen. Pure markup: no state, no DOM.

import { charmHtml } from './homeCharms.mjs';
import { esc } from './scholarScrollCore.mjs';

const f = (v) => Number(v.toFixed(1));

// ─── Small icons ─────────────────────────────────────────────────────────────

const stop = (o, c) => `<stop offset="${o}" stop-color="${c}"/>`;
const GRADS = {
    paper: ['#ffffff', '#fdf1d6', '#dfc28a'], blue: ['#b9defc', '#4a86dc', '#23499c'], rose: ['#ffcfdc', '#e35f8c', '#a02a59'],
    gold: ['#fff4c4', '#f8c84a', '#c47d14'], green: ['#d2f4b4', '#5cb65a', '#22713f'], amber: ['#ffe6ae', '#eda035', '#ad5c0d'],
    steel: ['#ffffff', '#ccd6e6', '#7f90ac']
};
const ICONS = {
    test: '<ellipse cx="24" cy="43.500" rx="14" ry="2.400" fill="#3b2412" opacity=".16"/><path d="M10 6.500A2.500 2.500 0 0 1 12.500 4H29l9 9v26.500A2.500 2.500 0 0 1 35.500 42h-23A2.500 2.500 0 0 1 10 39.500z" fill="{paper}"/><path d="M29 4l9 9h-7a2 2 0 0 1-2-2z" fill="{gold}"/><path d="M16 19h16M16 25h16M16 31h9" stroke="{blue}" stroke-width="3" stroke-linecap="round" fill="none"/><path d="M11.500 38V7.500A2 2 0 0 1 13.500 5.500H27" stroke="#fff" stroke-width="1.400" fill="none" opacity=".9"/>',
    dictation: '<ellipse cx="23" cy="43.500" rx="15" ry="2.400" fill="#3b2412" opacity=".16"/><path d="M6 12a4 4 0 0 1 4-4h26a4 4 0 0 1 4 4v18a4 4 0 0 1-4 4H22l-9 8v-8h-3a4 4 0 0 1-4-4z" fill="{rose}"/><path d="M8 13a3 3 0 0 1 3-3h23" stroke="#fff" stroke-width="1.600" stroke-linecap="round" fill="none" opacity=".75"/><path d="M13 27l4.800-12h1.600L24 27M14.800 23h7.200" stroke="#fff" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" fill="none"/><path d="M27.500 22.500l3 3.500 6-8" stroke="#fff3c2" stroke-width="3.200" stroke-linecap="round" stroke-linejoin="round" fill="none"/>',
    up: '<path d="M6 40C14 39 17 30 23 28S33 22 36 15" stroke="{green}" stroke-width="7" stroke-linecap="round" fill="none"/><path d="M27 12.500 41.500 5 42 21.500z" fill="{green}" stroke="#5cb65a" stroke-width="2" stroke-linejoin="round"/><path d="M7 38.500C14 37 17 28.500 22.500 26.500" stroke="#fff" stroke-width="1.700" stroke-linecap="round" fill="none" opacity=".6"/>',
    down: '<path d="M6 10C14 11 17 20 23 22S33 28 36 34" stroke="{amber}" stroke-width="7" stroke-linecap="round" fill="none"/><path d="M27 36.500 41.500 44 42 27.500z" fill="{amber}" stroke="#eda035" stroke-width="2" stroke-linejoin="round"/><path d="M7 8.500C14 9.500 17 18 22.500 20" stroke="#fff" stroke-width="1.700" stroke-linecap="round" fill="none" opacity=".6"/>',
    level: '<path d="M6 25C13 19 18 30 24 25S33 22 36 24" stroke="{blue}" stroke-width="7" stroke-linecap="round" fill="none"/><path d="M33 15.500 44 24.500 33 33z" fill="{blue}" stroke="#4a86dc" stroke-width="2" stroke-linejoin="round"/><path d="M7 23C13 18 17 27 23 23.500" stroke="#fff" stroke-width="1.700" stroke-linecap="round" fill="none" opacity=".6"/>',
    print: '<path d="M14 5h20v12H14z" fill="{paper}"/><rect x="5" y="15" width="38" height="20" rx="5" fill="{steel}"/><rect x="7" y="16.500" width="34" height="2" rx="1" fill="#fff" opacity=".9"/><path d="M13 27h22v14a2 2 0 0 1-2 2H15a2 2 0 0 1-2-2z" fill="{paper}"/><path d="M18 32.500h12M18 37.500h8" stroke="{blue}" stroke-width="2.400" stroke-linecap="round"/><circle cx="36.500" cy="23" r="2.200" fill="{green}"/>',
    sheet: '<rect x="6" y="6" width="36" height="36" rx="5" fill="{paper}"/><path d="M6 11a5 5 0 0 1 5-5h26a5 5 0 0 1 5 5v5H6z" fill="{green}"/><path d="M18 18v22M30 18v22M8 25h32M8 33h32" stroke="#d8bb82" stroke-width="1.800"/><rect x="19.500" y="26.500" width="9" height="5" rx="1" fill="{green}" opacity=".75"/><path d="M9 9.500h26" stroke="#fff" stroke-width="1.600" stroke-linecap="round" opacity=".6"/>',
    copy: '<rect x="7" y="5" width="24" height="29" rx="4" fill="{gold}"/><rect x="16" y="13" width="25" height="30" rx="4" fill="{paper}"/><path d="M22 22h13M22 28h13M22 34h8" stroke="#b98a3a" stroke-width="2.600" stroke-linecap="round"/>',
    family: '<ellipse cx="24" cy="43" rx="18" ry="2.600" fill="#3b2412" opacity=".16"/><circle cx="15" cy="13" r="6.500" fill="{amber}"/><path d="M4 41c0-13 3-19 11-19s11 6 11 19z" fill="{blue}"/><circle cx="34" cy="21" r="5.500" fill="{gold}"/><path d="M24.500 41c0-9 3-13 9.500-13s9.500 4 9.500 13z" fill="{rose}"/><path d="M8 32c.500-4 2-7 5-7.500" stroke="#fff" stroke-width="1.800" stroke-linecap="round" fill="none" opacity=".6"/>',
    lens: '<path d="M29 29l12.500 12.500" stroke="{amber}" stroke-width="7" stroke-linecap="round"/><circle cx="20" cy="20" r="15" fill="{gold}"/><circle cx="20" cy="20" r="11" fill="{blue}"/><path d="M12.500 18a8 8 0 0 1 6-6" stroke="#fff" stroke-width="2.800" stroke-linecap="round" fill="none" opacity=".85"/>'
};
/** Names served by Home's charms (features/homeCharms.mjs). */
const CHARMS = {
    sun: 'sun', eye: 'lantern', quill: 'quill', medal: 'medal', crown: 'crown', star: 'star', hourglass: 'hourglass', calendar: 'calendar',
    balance: 'target', support: 'heart', class: 'flags', scroll: 'scroll', book: 'book', route: 'compass', lock: 'padlock', flame: 'flame'
};
const iconCache = new Map();

/** A drawing by name, as an <img>: its gradients live inside it, so nothing on the page can clash. */
export function folioIcon(name, cls = '') {
    if (CHARMS[name]) return charmHtml(CHARMS[name], { cls: `sf-ico${cls ? ` ${cls}` : ''}` });
    const body = ICONS[name];
    if (!body) return '';
    if (!iconCache.has(name)) {
        const used = new Set();
        const art = body.replace(/\{(\w+)\}/g, (_, g) => { used.add(g); return `url(#${g})`; });
        const defs = [...used].map((g) => `<linearGradient id="${g}" gradientUnits="userSpaceOnUse" x1="10" y1="4" x2="34" y2="44">${GRADS[g].map((c, i) => stop([0, 0.48, 1][i], c)).join('')}</linearGradient>`).join('');
        iconCache.set(name, `data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 48 48"><defs>${defs}</defs>${art}</svg>`)}`);
    }
    return `<img class="sf-ico${cls ? ` ${cls}` : ''}" src="${iconCache.get(name)}" alt="" draggable="false">`;
}

/** Line signs for round buttons: they take the button's own ink. */
export const signSvg = (name) => `<svg class="sf-sign" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="${{
    left: 'M15 5l-7 7 7 7', right: 'M9 5l7 7-7 7', close: 'M6 6l12 12M18 6L6 18'
}[name]}"/></svg>`;

// ─── The road ────────────────────────────────────────────────────────────────

/** A smooth line through every point that never rises above or dips below its neighbours. */
export function smoothPath(points) {
    const n = points.length;
    if (!n) return '';
    if (n === 1) return `M${f(points[0].x)} ${f(points[0].y)}`;
    const slope = [];
    for (let i = 0; i < n - 1; i += 1) slope.push((points[i + 1].y - points[i].y) / (points[i + 1].x - points[i].x || 1));
    const tangent = points.map((_, i) => {
        if (i === 0 || i === n - 1) return 0;
        const a = slope[i - 1];
        const b = slope[i];
        return a * b <= 0 ? 0 : (2 * a * b) / (a + b);
    });
    let d = `M${f(points[0].x)} ${f(points[0].y)}`;
    for (let i = 0; i < n - 1; i += 1) {
        const h = (points[i + 1].x - points[i].x) / 3;
        d += ` C${f(points[i].x + h)} ${f(points[i].y + tangent[i] * h)} ${f(points[i + 1].x - h)} ${f(points[i + 1].y - tangent[i + 1] * h)} ${f(points[i + 1].x)} ${f(points[i + 1].y)}`;
    }
    return d;
}

/** The lowest line of the view: marks mostly live high up, so the empty ground below them is left out. */
export function journeyFloor(trials) {
    const lowest = Math.min(100, ...trials.flatMap((t) => [t.pct, Number.isFinite(t.classAvg) ? t.classAvg : 100]));
    return Math.max(0, Math.min(40, Math.floor((lowest - 10) / 10) * 10));
}

const cloud = (x, y, s) => `<g transform="translate(${f(x)} ${f(y)}) scale(${s})" fill="#fff"><ellipse cx="0" cy="0" rx="30" ry="9" opacity=".75"/><ellipse cx="-10" cy="-7" rx="13" ry="10" opacity=".8"/><ellipse cx="9" cy="-9" rx="16" ry="12" opacity=".85"/></g>`;
const tree = (x, y, s) => `<g transform="translate(${f(x)} ${f(y)}) scale(${s})"><ellipse cx="3" cy="1" rx="11" ry="3" fill="#164f35" opacity=".3"/><rect x="-1.600" y="-6" width="3.200" height="7" rx="1" fill="#7d4c22"/><path d="M0-34C5-24 9-15 11-6Q0-1-11-6C-9-15-5-24 0-34z" fill="url(#sfj-tree)"/><path d="M0-34C-5-24-9-15-11-6Q-7-4-3-3.800C-4-15-3-25 0-34z" fill="#dff5a8" opacity=".35"/></g>`;

/**
 * The child's road, drawn at the container's real pixel size so words and stones stay crisp.
 *
 * @param {Array} trials  folio.trials
 * @param {object} o
 * @param {Array<{at:number,text:string}>} [o.axis]  the lines of the sky, in percent
 * @param {(trial:object)=>string} [o.wordsOf]       the words above a stone
 * @param {boolean} [o.showClass]  off for a class that is never compared (Pre-Junior)
 * @param {string}  [o.label]      what a screen reader hears
 * @returns {{ svg: string, points: Array<{x:number,y:number,index:number}>, width: number, height: number }}
 */
export function journeySvg(trials, { width = 640, height = 260, axis = [{ at: 100, text: '100%' }, { at: 80, text: '80%' }, { at: 50, text: '50%' }], wordsOf = (t) => `${Math.round(t.pct)}%`, showClass = true, label = '' } = {}) {
    const W = Math.max(240, Math.round(width));
    const H = Math.max(170, Math.round(height));
    const n = trials.length;
    const axisWidth = Math.max(4, ...axis.map((a) => a.text.length));
    const padL = axis.length ? Math.min(W * 0.28, 46 + axisWidth * 8.4) : 48;
    const padR = 34;
    const padT = 52;
    const foot = 44;
    const floor = n ? journeyFloor(trials) : 20;
    const y = (v) => padT + (1 - (Math.max(floor, Math.min(100, v)) - floor) / (100 - floor)) * (H - padT - foot);
    const x = (i) => (n > 1 ? padL + (i * (W - padL - padR)) / (n - 1) : padL + (W - padL - padR) * 0.42);
    const points = trials.map((t, i) => ({ x: f(x(i)), y: f(y(t.pct)), index: i }));

    // The hill runs on past the first and the last stone to the edges of the picture.
    const across = (pts, from, to) => [{ x: -20, y: from }, ...pts, { x: W + 20, y: to }];
    const road = n
        ? across(points, Math.min(H - foot + 8, points[0].y + 22), points[n - 1].y - (n > 1 ? 4 : 26))
        : [{ x: -20, y: H - 50 }, { x: W * 0.3, y: H - 78 }, { x: W * 0.62, y: H * 0.56 }, { x: W + 20, y: H * 0.36 }];
    const roadLine = smoothPath(road);
    const under = (d) => `${d} L${W + 20} ${H + 4} L-20 ${H + 4}Z`;

    const classPts = showClass ? trials.map((t, i) => (Number.isFinite(t.classAvg) ? { x: f(x(i)), y: f(y(t.classAvg)) } : null)) : [];
    const known = classPts.filter(Boolean);
    const ridge = known.length > 1
        ? `<path d="${under(smoothPath(across(known, known[0].y + 6, known[known.length - 1].y + 3)))}" fill="url(#sfj-ridge)"/>`
        : '';
    // The dotted line breaks where nobody else sat the paper.
    const runs = [];
    let run = [];
    classPts.forEach((p) => { if (p) run.push(p); else if (run.length) { runs.push(run); run = []; } });
    if (run.length) runs.push(run);
    const classLine = runs.map((r) => (r.length > 1
        ? `<path d="${smoothPath(r)}" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round" opacity=".55"/><path class="sf-road__class" d="${smoothPath(r)}" fill="none" stroke="#3d4f9e" stroke-width="2.800" stroke-linecap="round" stroke-dasharray=".1 7"/>`
        : `<circle class="sf-road__class" cx="${r[0].x}" cy="${r[0].y}" r="3.500" fill="#3d4f9e" stroke="#fff" stroke-width="1.500"/>`)).join('');

    const sky = axis.filter((a) => a.at > floor).map((a) => `<path d="M${f(padL - 12)} ${f(y(a.at))}H${W - 12}" stroke="#fff" stroke-width="1.500" stroke-dasharray="2 7" stroke-linecap="round" opacity=".95"/>`).join('');
    const heights = axis.filter((a) => a.at > floor).map((a) => `<text x="14" y="${f(y(a.at) + 4.5)}" fill="#34487a" stroke="#fff" stroke-opacity=".7" stroke-width="4" stroke-linejoin="round" paint-order="stroke" font-size="13.5" font-weight="600">${esc(a.text)}</text>`).join('');

    // Trees stand well below the road, where they can hide nothing.
    const hillAt = (px) => {
        const i = road.findIndex((p, k) => k < road.length - 1 && px >= p.x && px <= road[k + 1].x);
        const a = road[Math.max(0, i)];
        const b = road[Math.max(0, i) + 1] || a;
        return a.y + ((b.y - a.y) * (px - a.x)) / (b.x - a.x || 1);
    };
    const trees = [0.09, 0.145, 0.33, 0.52, 0.565, 0.74, 0.9, 0.94].map((at, i) => {
        const px = at * W;
        const top = hillAt(px) + 56 + (i % 3) * 9;
        return top < H - 26 ? tree(px, top, 0.72 + (i % 3) * 0.14) : '';
    }).join('');

    let lastX = -Infinity;
    let lastMonth = '';
    const months = trials.map((t, i) => {
        const d = new Date(t.time);
        const key = `${d.getFullYear()}-${d.getMonth()}`;
        if (key === lastMonth) return '';
        lastMonth = key;
        if (x(i) - lastX < 40) return '';
        lastX = x(i);
        return `<text x="${f(x(i))}" y="${H - 13}" text-anchor="middle" fill="#f6ffe4" font-size="14.500" font-weight="600">${d.toLocaleDateString('en-GB', { month: 'short' })}</text>`;
    }).join('');

    const bestIndex = trials.reduce((b, t, i) => (b < 0 || t.pct >= trials[b].pct ? i : b), -1);
    const roomy = n < 2 || (W - padL - padR) / (n - 1) >= 46;
    const stones = trials.map((t, i) => {
        const p = points[i];
        const flag = i === bestIndex && n > 1;
        const starred = t.isBest && !flag;
        const stone = t.type === 'dictation'
            ? `<rect x="-8" y="-8" width="16" height="16" rx="4" transform="rotate(45)" fill="url(#sfj-dictation)" stroke="#fffaf0" stroke-width="2.600"/>`
            : `<circle r="9.500" fill="url(#sfj-test)" stroke="#fffaf0" stroke-width="2.600"/>`;
        const top = flag ? `<path d="M0-9V-33" stroke="#8a5a24" stroke-width="2.600" stroke-linecap="round"/><path d="M1-33C8-37 12-29 20-32L16-26 20-19C12-17 8-24 1-20z" fill="url(#sfj-flag)"/>`
            : (starred ? '<path d="M0-26.500l2.700 5.500 6 .900-4.400 4.200 1.100 6L0-12.800l-5.400 2.900 1.100-6-4.400-4.200 6-.900z" fill="url(#sfj-star)" stroke="#fff6d8" stroke-width="1.200" stroke-linejoin="round"/>' : '');
        const said = roomy || i === n - 1 || flag ? `<text y="${flag ? -39 : (starred ? -31 : -17)}" text-anchor="middle" fill="#2c3a63" stroke="#fffdf4" stroke-width="4" stroke-linejoin="round" paint-order="stroke" font-size="14.500" font-weight="600">${esc(wordsOf(t))}</text>` : '';
        return `<g transform="translate(${p.x} ${p.y})"><g class="sf-road__mark" data-index="${i}"><g class="sf-road__pop" style="--i:${Math.min(i, 24)}"><ellipse cy="9.500" rx="10" ry="3.200" fill="#4a3010" opacity=".3"/>${top}${stone}<ellipse cx="-3" cy="-4" rx="3.200" ry="1.900" transform="rotate(-32)" fill="#fff" opacity=".7"/>${said}</g></g></g>`;
    }).join('');
    const waiting = n ? '' : `<g transform="translate(${f(W * 0.3)} ${H - 78})"><ellipse cy="13" rx="15" ry="4" fill="#4a3010" opacity=".28"/><circle r="14" fill="url(#sfj-stone)"/><ellipse cx="-4" cy="-6" rx="5" ry="2.800" transform="rotate(-30)" fill="#fff" opacity=".9"/></g>`;

    const said = label || (n ? `The road of ${n} result${n === 1 ? '' : 's'}, oldest first: ${trials.map((t) => `${t.name} ${wordsOf(t)}`).join(', ')}` : 'A road with no results on it yet');
    const vertical = (id, stops) => `<linearGradient id="${id}" x1="0" x2="0" y1="0" y2="1">${stops.map(([o, c]) => stop(o, c)).join('')}</linearGradient>`;
    const round = (id, a, b, c) => `<radialGradient id="${id}" cx=".36" cy=".28" r=".82">${stop(0, a)}${stop(0.5, b)}${stop(1, c)}</radialGradient>`;
    const svg = `<svg class="sf-road" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" role="img" aria-label="${esc(said)}" focusable="false">
        <defs>${vertical('sfj-sky', [[0, '#ffe9ae'], [0.2, '#ffeec9'], [0.42, '#cfe9f7'], [1, '#a9d3ef']])}${vertical('sfj-ridge', [[0, '#93a9da'], [0.5, '#b4c6e8'], [1, '#d5e2f2']])}
            ${vertical('sfj-hill', [[0, '#b7dc74'], [0.3, '#79bf5f'], [1, '#2f8a56']])}${vertical('sfj-tree', [[0, '#8fcf62'], [1, '#1f7047']])}${vertical('sfj-flag', [[0, '#ff8a80'], [1, '#c4243f']])}${vertical('sfj-star', [[0, '#fff0a8'], [1, '#eda020']])}
            ${round('sfj-test', '#b5dcff', '#4a86dc', '#1f4796')}${round('sfj-dictation', '#ffc6d8', '#e0588a', '#98264f')}${round('sfj-stone', '#fffdf6', '#f3e4c2', '#cfb27c')}
            <radialGradient id="sfj-sun">${stop(0, '#fffbe2')}<stop offset="1" stop-color="#ffe48f" stop-opacity="0"/></radialGradient>
            <clipPath id="sfj-frame"><rect width="${W}" height="${H}" rx="20"/></clipPath></defs>
        <g clip-path="url(#sfj-frame)">
            <rect width="${W}" height="${H}" fill="url(#sfj-sky)"/>
            <circle cx="${f(W * 0.86)}" cy="26" r="${f(Math.min(130, H * 0.5))}" fill="url(#sfj-sun)"/>
            ${cloud(W * 0.22, 40, 0.9)}${cloud(W * 0.6, 32, 0.7)}${W > 560 ? cloud(W * 0.42, 74, 0.55) : ''}
            ${sky}
            <g class="sf-road__far">${ridge}</g>
            <g class="sf-road__near">
                <path d="${under(roadLine)}" fill="url(#sfj-hill)"/>
                <path d="${under(smoothPath(road.map((p, i) => ({ x: p.x, y: Math.min(H + 2, p.y + (H - p.y) * (i % 2 ? 0.52 : 0.38)) }))))}" fill="#1f7a50" opacity=".28"/>
                ${trees}
                <g fill="none" stroke-linecap="round"><path d="${roadLine}" stroke="#23563a" stroke-width="17" opacity=".2" transform="translate(0 5)"/><path d="${roadLine}" stroke="#c79c58" stroke-width="14"/><path d="${roadLine}" stroke="#f2ddab" stroke-width="11"/><path d="${roadLine}" stroke="#fff8e0" stroke-width="3.500" opacity=".8" transform="translate(0 -2)"/></g>
            </g>
            <path class="sf-road__guide" d="M0 ${padT - 18}V${H - 34}" stroke="#fff" stroke-width="2" stroke-dasharray="3 5" stroke-linecap="round" opacity="0"/>
            ${classLine}${heights}${months}
        </g>
        ${stones}${waiting}
    </svg>`;
    return { svg, points, width: W, height: H };
}
