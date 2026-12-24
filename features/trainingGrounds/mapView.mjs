// /features/trainingGrounds/mapView.mjs: The Torn Map's board. Pure markup.
// The class sails a night sea (places.mjs). Each riddle lies on an unrolled chart, its answers are
// islands, and every solved riddle brings back one torn piece of the same drawn map.
import { ruledOutOptions } from '../trainingGroundsCore.mjs';
import { shipSvg } from './places.mjs';
import { artId, contact, lights, lin, rad, solid } from './paint.mjs';
import { cta, esc, ghost, icon, resultNote, sayHtml, sceneSplit } from './bits.mjs';

const LANDS = [
    { sea: '#9fd6dc', deep: '#6fb7c6', land: '#cfe08e', edge: '#f3dfa0', tree: '#4f9a53', rock: '#b99a78' },
    { sea: '#8fd3e0', deep: '#4fa3c4', land: '#f0c79a', edge: '#ffe6b8', tree: '#e0708a', rock: '#a88fc0' },
    { sea: '#b5d6f0', deep: '#7fa9d8', land: '#f4f8ff', edge: '#d6e6fa', tree: '#5a9aa0', rock: '#9aa8d0' },
    { sea: '#a5dcd0', deep: '#62b3a8', land: '#f3cf7d', edge: '#fbe7ae', tree: '#8aa63f', rock: '#cf8a55' }
];

/** Torn seams: every edge is shared by its two pieces, so they fit back together exactly. */
function pieces() {
    const jig = (n, s) => ((((n * 73 + s * 41) % 17) - 8) * 1.1);
    const X = [0, 200, 400, 600];
    const Y = [0, 200, 400];
    const node = (c, r) => [X[c] + (c % 3 ? jig(c + r, 3) : 0), Y[r] + (r === 1 ? jig(c, 5) : 0)];
    const side = ([x0, y0], [x1, y1], seed) => Array.from({ length: 9 }, (_, k) => {
        const t = (k + 1) / 10;
        const j = jig(k + 1, seed);
        const flat = Math.abs(x1 - x0) > Math.abs(y1 - y0);
        return [x0 + (x1 - x0) * t + (flat ? j * 0.3 : j), y0 + (y1 - y0) * t + (flat ? j : j * 0.3)];
    });
    const path = [];
    for (let r = 0; r < 2; r += 1) for (let c = 0; c < 3; c += 1) {
        const [a, b, d, e] = [node(c, r), node(c + 1, r), node(c + 1, r + 1), node(c, r + 1)];
        const pts = [a, ...side(a, b, r * 7 + c + 1), b, ...side(b, d, 50 + r * 7 + c + 1), d, ...side(e, d, (r + 1) * 7 + c + 1).reverse(), e, ...side(a, e, 50 + r * 7 + c).reverse()];
        path.push(`M${pts.map(([x, y]) => `${x.toFixed(1)} ${y.toFixed(1)}`).join('L')}Z`);
    }
    return path;
}
const PIECES = pieces();
const CENTRES = [[100, 100], [300, 100], [500, 100], [100, 300], [300, 300], [500, 300]];

function mapDrawing(p, id) {
    const tree = (x, y, s = 1) => `<g transform="translate(${x} ${y}) scale(${s})">${contact(id, 3, 26, 24, 6)}${solid(id, 'c', 'path d="M-3 14H3V26H-3Z"', '#9a6236')}${solid(id, 'c', 'path d="M0 -6L22 19Q0 26 -22 19Z"', p.tree)}${solid(id, 'c', 'path d="M0 -20L18 5Q0 11 -18 5Z"', p.tree)}${solid(id, 'c', 'path d="M0 -33L13 -9Q0 -4 -13 -9Z"', p.tree)}</g>`;
    const peak = (x, base, h, w) => `<path d="M${x - w} ${base}L${x} ${base - h}L${x + w} ${base}Q${x} ${base + 8} ${x - w} ${base}Z" fill="${p.rock}"/><path d="M${x - w} ${base}L${x} ${base - h}L${x - w * 0.1} ${base - h * 0.4}L${x + w * 0.08} ${base + 4}Q${x - w * 0.5} ${base + 5} ${x - w} ${base}Z" fill="#fff" opacity=".34"/><path d="M${x} ${base - h}L${x + w} ${base}Q${x + w * 0.5} ${base + 5} ${x + w * 0.08} ${base + 4}L${x - w * 0.1} ${base - h * 0.4}Z" fill="#2a1430" opacity=".26"/><path d="M${x} ${base - h}L${x + w * 0.34} ${base - h * 0.66}L${x + w * 0.1} ${base - h * 0.72}L${x - w * 0.08} ${base - h * 0.6}L${x - w * 0.34} ${base - h * 0.66}Z" fill="#fdfcff"/>`;
    const coast = 'M64 150C44 84 116 34 186 42C250 14 330 22 372 40C450 12 548 44 556 120C586 190 548 236 556 286C552 356 470 372 410 356C350 384 270 376 232 346C188 366 150 344 148 300C96 288 40 230 64 150Z';
    const green = 'M84 152C70 100 128 56 190 62C252 36 326 42 372 60C446 34 530 64 536 126C562 190 526 236 534 282C528 336 468 350 410 334C350 362 280 354 238 324C200 342 170 326 168 284C116 270 64 218 84 152Z';
    const river = 'M330 184C312 226 352 244 330 278S286 316 292 366';
    return `<rect x="-20" y="-20" width="640" height="440" fill="${p.sea}"/><rect x="-20" y="-20" width="640" height="440" fill="url(#${id}sea)"/>
        <g fill="none" stroke="#fff" stroke-opacity=".6" stroke-width="2" stroke-linecap="round"><path d="M26 60q9 -7 18 0t18 0M30 356q9 -7 18 0t18 0M556 60q9 -7 18 0M548 366q9 -7 18 0t18 0M286 388q9 -7 18 0t18 0M24 214q9 -7 18 0"/></g>
        <path d="${coast}" fill="none" stroke="#fff" stroke-opacity=".32" stroke-width="22"/><path d="${coast}" fill="${p.deep}" opacity=".55" transform="translate(5 9)"/>${solid(id, 'v', `path d="${coast}"`, p.edge)}
        ${solid(id, 'v', `path d="${green}"`, p.land)}<path d="${green}" fill="none" stroke="#fff" stroke-opacity=".5" stroke-width="2"/>
        ${contact(id, 140, 166, 74, 10)}${peak(118, 162, 76, 40)}${peak(162, 164, 92, 38)}
        <g fill="none" stroke-linecap="round"><path d="${river}" stroke="#4a2c10" stroke-opacity=".22" stroke-width="22" transform="translate(-2 -2)"/><path d="${river}" stroke="${p.deep}" stroke-width="18"/><path d="${river}" stroke="#fff" stroke-opacity=".4" stroke-width="3" transform="translate(-4 0)"/>
            <path d="M300 266Q332 242 364 266" stroke="#2a1430" stroke-opacity=".3" stroke-width="13"/><path d="M300 262Q332 238 364 262" stroke="#a8702f" stroke-width="12"/><path d="M300 259Q332 235 364 259" stroke="#f6d49a" stroke-width="7"/></g>
        ${tree(246, 92)}${tree(290, 74, 1.1)}${tree(334, 96)}${tree(270, 138, 1.15)}${tree(316, 142)}${tree(362, 128, 0.9)}${tree(406, 300, 0.9)}${tree(232, 248, 0.9)}
        ${contact(id, 484, 160, 52, 9)}${solid(id, 'c', 'path d="M440 158V92H456V104H470V92H486V104H500V92H516V158Z"', '#f7ead2')}<path d="M466 158V138A12 12 0 0 1 490 138V158Z" fill="#5d351b"/><path d="M469 158V139A9 9 0 0 1 487 139V158Z" fill="#8f5a33"/><path d="M477 50H480V93H477Z" fill="#8a5a35"/><path d="M480 50Q496 54 510 62Q494 68 480 74Z" fill="#ff5d73"/><path d="M480 63Q496 64 510 62Q494 68 480 74Z" fill="#b5243f"/>
        ${contact(id, 114, 284, 26, 6)}<path d="M108 284C108 252 104 236 119 212L125 215C112 238 116 254 117 284Z" fill="#a56c3c"/><g><path d="M122 214C96 200 82 214 78 232C96 222 108 222 122 214Z" fill="${p.tree}"/><path d="M122 214C104 236 108 250 114 258C122 246 126 232 122 214Z" fill="${p.tree}"/><path d="M122 214C142 208 156 220 158 238C146 226 134 222 122 214Z" fill="${p.tree}"/><path d="M122 214C134 194 152 192 162 200C146 202 136 206 122 214Z" fill="${p.tree}"/><path d="M122 214C142 208 156 220 158 238C146 226 134 222 122 214ZM122 214C104 236 108 250 114 258C122 246 126 232 122 214Z" fill="#1a2a10" opacity=".22"/><path d="M122 214C100 202 86 212 80 226C96 214 108 214 122 214ZM122 214C136 196 152 193 162 200C148 198 136 204 122 214Z" fill="#fff" opacity=".34"/></g>
        <path d="M186 300C214 268 252 300 282 286M366 268C400 250 424 290 452 262S486 246 494 244" fill="none" stroke="#c42f4a" stroke-width="5" stroke-dasharray="3 12" stroke-linecap="round"/>
        <g stroke-linecap="round"><path d="M494 234L526 266M526 234L494 266" stroke="#6d1226" stroke-opacity=".4" stroke-width="10"/><path d="M494 232L526 264M526 232L494 264" stroke="#d63a52" stroke-width="9"/><path d="M493 230L509 246M525 230L511 244" stroke="#ff9aa6" stroke-width="2.500"/></g>
        <g transform="translate(456 318)">${contact(id, 3, 6, 27, 24)}<circle r="22" fill="#c98a3a"/>${solid(id, 'o', 'circle r="19"', '#fff4da')}<path d="M0 -16L6 0H0Z" fill="#ff8a96"/><path d="M0 -16L-6 0H0Z" fill="#d42e4c"/><path d="M0 16L6 0H0Z" fill="#26398c"/><path d="M0 16L-6 0H0Z" fill="#6d86e0"/></g>`;
}
/** The torn treasure map: six pieces of one drawing, one back for every riddle solved. */
export function mapSvg(restored = 0, { newest = -1, look = 0, label = 'Treasure map' } = {}) {
    const id = artId('tgm');
    const p = LANDS[Math.abs(look) % LANDS.length];
    const whole = restored >= 6;
    const cells = PIECES.map((d, i) => i < restored
        ? `<g class="tg-piece is-back${i === newest ? ' is-new' : ''}" style="--i:${i}"><g clip-path="url(#${id}${i})"><use href="#${id}m"/></g>${whole && i !== newest ? '' : `<path d="${d}" fill="none" stroke="#6b3f18" stroke-width="1.500" stroke-opacity=".5"/><path d="${d}" fill="none" stroke="#fff" stroke-width="1.500" stroke-opacity=".6" transform="translate(1.500 1.500)"/>`}</g>`
        : `<g class="tg-piece is-lost"><path d="${d}" fill="url(#${id}q)" stroke="#d9d4ff" stroke-opacity=".55" stroke-width="1.500" stroke-dasharray="7 7"/><text x="${CENTRES[i][0]}" y="${CENTRES[i][1] + 22}" text-anchor="middle">?</text></g>`).join('');
    return `<svg class="tg-map${whole ? ' is-whole' : ''}" viewBox="-24 -24 648 448" role="img" aria-label="${esc(label)}: ${restored} of 6 pieces restored">
        <defs>${lights(id, '#2a1430')}${rad(`${id}sea`, [`0 #ffffff .5`, `.55 #ffffff .06`, `1 ${p.deep} .95`], '.46 .42 .72')}${lin(`${id}q`, ['0 #353683', '1 #1c1d55'], '0 0 .6 1')}${lin(`${id}pp`, ['0 #fff8de', '.5 #f6e0ae', '1 #d3a765'], '0 0 1 1')}<symbol id="${id}m" overflow="visible">${mapDrawing(p, id)}</symbol>${PIECES.map((d, i) => `<clipPath id="${id}${i}"><path d="${d}"/></clipPath>`).join('')}</defs>
        <path d="M-14 -10L90 -18L210 -8L330 -19L450 -9L612 -16L606 90L616 200L604 310L614 414L470 408L330 418L180 407L-16 415L-6 300L-18 190L-5 90Z" fill="#0c0c30" opacity=".32" transform="translate(5 12)"/><path d="M-14 -10L90 -18L210 -8L330 -19L450 -9L612 -16L606 90L616 200L604 310L614 414L470 408L330 418L180 407L-16 415L-6 300L-18 190L-5 90Z" fill="url(#${id}pp)" stroke="#a87a3c" stroke-width="1.200" stroke-linejoin="round"/>
        ${cells}
        ${whole ? `<g class="tg-map__seal" transform="translate(560 366)"><circle cx="2" cy="5" r="35" fill="#3a0812" opacity=".35"/><circle r="34" fill="#a11f38"/>${solid(id, 'o', 'circle r="29"', '#d63a52')}<path d="M-14 0L-4 11L15 -11" fill="none" stroke="#fff" stroke-width="8" stroke-linecap="round" stroke-linejoin="round"/></g>` : ''}
    </svg>`;
}

/** A sheet of old paper that takes any size: the edge is drawn, the strokes keep their width. */
function paper(kind = 0) {
    const id = artId('tgp');
    const d = ['M8 10L120 3L260 11L430 4L600 10L780 3L930 9L992 6L996 130L989 280L997 460L990 640L996 820L991 992L860 996L690 989L520 997L330 990L170 996L6 990L11 830L3 650L10 470L4 290L11 140Z',
        'M10 14L200 4L390 20L610 5L820 18L990 8L984 250L996 520L982 760L992 988L760 976L540 996L330 980L130 994L8 984L20 720L6 470L18 230Z',
        'M6 8L240 22L450 6L700 20L994 10L980 300L994 560L984 984L720 994L500 978L260 996L14 982L4 640L18 340Z'][kind % 3];
    return `<svg class="tg-paper" viewBox="0 0 1000 1000" preserveAspectRatio="none" aria-hidden="true" focusable="false"><defs>${lin(`${id}a`, ['0 #fffaea', '.55 #fbeac0', '1 #e6c587'], '0 0 .8 1')}${rad(`${id}b`, ['0 #fff .5', '.7 #fff 0', '1 #a8743a .34'], '.5 .42 .72')}</defs><path d="${d}" fill="#0c0c30" opacity=".26" transform="translate(4 14)"/><path class="tg-paper__sheet" d="${d}" fill="url(#${id}a)"/><path d="${d}" fill="url(#${id}b)"/></svg>`;
}

const SIGNS = [
    ['#f59a1c', '<path d="M0 -13L4 -5L13 -6L7 1L12 9L3 8L0 16L-3 8L-12 9L-7 1L-13 -6L-4 -5Z"/>'],
    ['#6f5be0', '<path d="M5 -13A14 14 0 1 0 12 9A12 12 0 0 1 5 -13Z"/>'],
    ['#1f9e72', '<path d="M0 14C-16 4 -12 -12 0 -15C12 -12 16 4 0 14ZM0 14V-6" />'],
    ['#e2456b', '<path d="M0 13C-20 -1 -11 -17 0 -7C11 -17 20 -1 0 13Z"/>'],
    ['#2f86d0', '<path d="M0 -15C8 -4 12 1 12 6A12 11 0 0 1 -12 6C-12 1 -8 -4 0 -15Z"/>'],
    ['#8a5a35', '<path d="M-12 10L0 -14L12 10Z"/>']
];

const WAX = 'M0 -26C7 -22 14 -26 18 -18C27 -15 22 -7 26 0C22 7 27 15 18 18C14 26 7 22 0 26C-7 22 -14 26 -18 18C-27 15 -22 7 -26 0C-22 -7 -27 -15 -18 -18C-14 -26 -7 -22 0 -26Z';
/** Every group has its own seal, so a class finds its scrap without reading. */
export function groupSeal(i) {
    const [colour, mark] = SIGNS[i % SIGNS.length];
    const id = artId('tgw');
    return `<svg class="tg-seal" viewBox="-28 -28 56 56" style="--seal:${colour}" aria-hidden="true" focusable="false"><defs>${lights(id, '#200a1c')}</defs><path transform="translate(1 2)" opacity=".28" fill="#200a1c" d="${WAX}"/>${solid(id, 'o', `path d="${WAX}"`, colour)}<circle r="17.500" fill="#200a1c" opacity=".2"/><circle r="16.500" fill="${colour}"/><circle r="16.500" fill="url(#${id}v)" opacity=".6"/><g fill="#200a1c" opacity=".35" transform="translate(.8 1.200)">${mark}</g><g fill="#fffaf0">${mark}</g></svg>`;
}

const ISLES = [
    'M10 62C6 40 34 34 46 20C64 2 100 6 112 24C134 28 148 44 146 62C144 82 112 88 78 88C40 88 14 82 10 62Z',
    'M8 58C10 34 40 36 58 18C80 4 114 14 118 32C142 36 152 54 142 70C128 88 96 86 72 88C40 90 8 82 8 58Z',
    'M12 64C2 44 26 26 50 24C66 4 104 8 116 26C140 30 150 50 144 66C134 84 108 88 80 87C46 90 18 84 12 64Z'
];

function islands(r, { out = [], ruled = [], interactive = false } = {}) {
    const sid = artId('tgi');
    return `<div class="tg-isles" data-morph-key="isles" style="--n:${r.options.length}">${r.options.map((o, i) => {
        const wrong = out.includes(i);
        const gone = wrong || ruled.includes(i);
        const open = interactive && !gone;
        const long = o.word.length > 12 ? ' has-long-word' : '';
        return `<button type="button" data-morph-key="isle-${i}" class="tg-isle${wrong ? ' is-out' : gone ? ' is-ruled' : ''}${interactive ? '' : ' is-still'}${long}" style="--i:${i}"${open ? ` data-tg-action="map-choose" data-i="${i}" data-remote="${esc(o.word)}"` : ' disabled'} aria-label="${esc(o.word)}${wrong ? ', not the answer' : gone ? ', crossed out' : ''}">
            <span class="tg-isle__land" aria-hidden="true"><svg viewBox="0 0 156 96" focusable="false"><defs>${lights(`${sid}${i}`, '#123a3a')}</defs><ellipse cx="78" cy="84" rx="76" ry="14" fill="#fff" opacity=".4"/><path d="${ISLES[i % 3]}" fill="#1d6c86" opacity=".4" transform="translate(0 7)"/>${solid(`${sid}${i}`, 'v', `path class="tg-isle__shore" d="${ISLES[i % 3]}"`, '#ffe7ae')}<g class="tg-isle__green">${solid(`${sid}${i}`, 'v', `path d="${ISLES[i % 3]}"`, '#b4da6c')}</g></svg><b>${o.emoji}</b><svg class="tg-isle__cross" viewBox="0 0 100 100" focusable="false"><path d="M18 20C40 40 62 62 84 82"/><path d="M82 18C62 40 38 62 16 84"/></svg></span>
            <span class="tg-isle__word">${esc(o.word)}</span></button>`;
    }).join('')}</div>`;
}

/** The voyage: six marks, the ship at the one the class is sailing to. */
function voyage(v) {
    const total = v.adventure?.riddles?.length || 6;
    const at = Math.min(v.restored || 0, total - 1);
    return `<span class="tg-voyage" role="img" aria-label="Riddle ${at + 1} of ${total}">${Array.from({ length: total }, (_, i) => `<i class="${i < at ? 'is-done' : i === at ? 'is-now' : ''}">${i === at ? shipSvg() : ''}</i>`).join('')}</span>`;
}

function beat(v) {
    if (v.fromReserve) return `<p class="tg-beat">${icon('fa-signs-post')} The story path is blocked, so the class takes a side path.</p>`;
    const intro = !v.restored && v.adventure?.intro ? `<p class="tg-beat">${esc(v.adventure.intro)}</p>` : '';
    return `${intro}${v.riddle?.beat ? `<p class="tg-beat">${esc(v.riddle.beat)}</p>` : ''}`;
}

const clue = (c) => `${c.pic ? `<span class="tg-scrap__pic" aria-hidden="true">${c.pic}</span>` : ''}<span class="tg-scrap__text">${esc(c.text)}</span>`;

export function mapStageHtml(v) {
    const r = v.riddle;
    const look = (v.mapNo || 1) - 1;
    switch (v.phase) {
        case 'riddle':
            return `<div class="tg-chart" data-morph-key="riddle-${esc(r.id)}">
                <div class="tg-chart__sheet">${paper(0)}
                    <p class="tg-chart__name"><span>${esc(v.mapName || 'The riddle on the map')}</span>${voyage(v)}</p>
                    ${beat(v)}
                    <p class="tg-ask">${esc(r.ask)}</p>
                    ${islands(r)}
                </div>
                <div class="tg-foot">${cta('Deal the scraps', 'map-deal', { icon: 'fa-hand-holding', extra: ' data-remote="Deal the scraps" data-remote-primary' })}</div>
                <p class="tg-line">Every group gets one scrap. Only together can you rule out the wrong answers.</p>
            </div>`;
        case 'deal': {
            const i = v.dealIndex || 0;
            const last = i >= r.clues.length - 1;
            return `<div class="tg-deal" data-morph-key="deal-${i}">
                <p class="tg-ask tg-ask--sea">${esc(r.ask)}</p>
                <div class="tg-scroll${v.dealShown ? ' is-open' : ''}">
                    <span class="tg-scroll__rod" aria-hidden="true"></span>
                    <div class="tg-scroll__sheet">${v.dealShown
                        ? `<p class="tg-scroll__clue">${clue(r.clues[i])}</p>`
                        : `<p class="tg-scroll__secret"><strong>Group ${i + 1}, come and look!</strong><span>Everyone else, eyes closed.</span></p>`}</div>
                    <span class="tg-scroll__rod tg-scroll__rod--low" aria-hidden="true"></span>
                    <span class="tg-scroll__seal">${groupSeal(i)}<b>Group ${i + 1}</b></span>
                </div>
                <div class="tg-foot">${v.dealShown
                    ? cta(last ? 'Hide it and pool the clues' : 'Hide it, next group', last ? 'map-pool' : 'map-next-scrap', { icon: last ? 'fa-people-group' : 'fa-arrow-right' })
                    : cta(`Show Group ${i + 1}’s scrap`, 'map-show-scrap', { icon: 'fa-eye' })}</div>
                <p class="tg-dealt" aria-label="Scrap ${i + 1} of ${r.clues.length}">${r.clues.map((_, k) => `<span class="${k < i ? 'is-done' : k === i ? 'is-now' : ''}">${groupSeal(k)}</span>`).join('')}</p>
            </div>`;
        }
        case 'pool': {
            const ruled = ruledOutOptions(r, v.ruled || []);
            return `<div class="tg-pool" data-morph-key="pool">
                <div class="tg-chart__sheet">${paper(0)}
                    <p class="tg-ask">${esc(r.ask)}</p>
                    ${islands(r, { out: v.out || [], ruled, interactive: true })}
                </div>
                ${v.wrongNote ? `<p class="tg-storm" data-morph-key="storm" role="status">${icon('fa-cloud-bolt')} ${esc(v.wrongNote)}</p>` : '<p class="tg-line" data-morph-key="tip">Each group reads its scrap aloud. Cross out what it rules out, then tap the class’s answer.</p>'}
                <div class="tg-scraps" data-morph-key="scraps" style="--n:${r.clues.length}">${r.clues.map((c, k) => {
                    const open = (v.openScraps || []).includes(k);
                    const crossed = (v.ruled || []).includes(k);
                    return `<div class="tg-scrap${open ? ' is-open' : ''}${crossed ? ' is-crossed' : ''}" data-morph-key="scrap-${k}" style="--i:${k};--r:${k % 2 ? 1.1 : -1.1}deg">${paper(1 + (k % 2))}
                        <button type="button" class="tg-scrap__turn" data-tg-action="map-toggle-scrap" data-i="${k}" aria-pressed="${open}"><span class="tg-scrap__who">${groupSeal(k)}Group ${k + 1}</span>${open ? `<span class="tg-scrap__clue">${clue(c)}</span>` : `<span class="tg-scrap__shut">${icon('fa-scroll')} Tap to show</span>`}</button>
                        ${open ? `<button type="button" class="tg-scrap__rule" data-tg-action="map-ruleout" data-i="${k}" aria-pressed="${crossed}">${icon(crossed ? 'fa-rotate-left' : 'fa-xmark')} ${crossed ? 'Undo' : 'Cross it out'}</button>` : ''}
                    </div>`;
                }).join('')}</div>
                ${sayHtml(v.frames)}
            </div>`;
        }
        case 'solved': {
            const ok = v.result?.success !== false;
            const done = v.result?.keepsakeDone;
            const answer = r.options[r.answer];
            return sceneSplit({
                className: `tg-split--map tg-result ${ok ? 'is-win' : 'is-lose'}`,
                art: mapSvg(v.restored, { newest: ok ? v.restored - 1 : -1, look }),
                kicker: ok ? 'Riddle solved' : 'The map stays torn',
                title: ok ? (done ? `${esc(done.name)} is whole again!` : 'A piece of the map is back!') : `It was the ${esc(answer.word)}.`,
                body: `<p class="tg-answer"><span aria-hidden="true">${answer.emoji}</span><b>${esc(answer.word)}</b></p>
                    ${ok && done && v.finale ? `<p class="tg-finale">${esc(v.finale)}</p>` : ''}
                    <p class="tg-line">${resultNote(v.result, ok ? ((v.attempts || 1) === 1 ? 'Solved on the first try. Every scrap mattered.' : 'Solved on the second try. Good thinking together.') : 'Read every scrap aloud before you choose. The next try takes a side path.')}</p>`,
                foot: ok ? cta('Back to the map', 'map-home', { icon: 'fa-map' }) : cta('Try again', 'map-start', { icon: 'fa-scroll' }) + ghost('Back to the map', 'map-home', 'fa-map')
            });
        }
        default:
            return sceneSplit({
                className: 'tg-split--map',
                art: mapSvg(v.restored, { label: v.mapName, look }),
                kicker: `Map ${v.mapNo} · ${esc(v.mapName)}`,
                title: v.restored ? `${v.restored} of 6 pieces found` : 'The map is in pieces',
                body: `<p class="tg-line">${v.adventureIntro && !v.restored ? esc(v.adventureIntro) : 'Solve the next riddle together to bring back a piece. Six riddles tell the whole adventure.'}</p>
                    <ul class="tg-facts"><li><span class="tg-facts__seals" aria-hidden="true">${Array.from({ length: v.scraps }, (_, i) => groupSeal(i)).join('')}</span><b>${v.scraps} groups</b><small>one scrap each</small></li><li><span aria-hidden="true">🏝️</span><b>${v.scraps + 1} answers</b><small>only one is right</small></li><li><span aria-hidden="true">✌️</span><b>Two tries</b><small>to find it</small></li></ul>`,
                foot: cta(v.restored ? 'Continue the adventure' : 'Unroll the first riddle', 'map-start', { icon: 'fa-scroll', extra: ' data-remote="Unroll a riddle" data-remote-primary' })
            });
    }
}

/** Printable scrap cards for The Torn Map. */
export function printableScrapsHtml(riddle, className = '', { mapName = '' } = {}) {
    return `<!doctype html><html><head><meta charset="utf-8"><title>Torn Map scraps</title>
    <style>
        @page{margin:12mm} *{box-sizing:border-box;-webkit-print-color-adjust:exact;print-color-adjust:exact}
        body{font-family:Georgia,serif;margin:0;color:#3b2412}
        header{border-bottom:3px solid #5a3418;padding-bottom:12px;margin-bottom:18px}
        h1{font:700 15px/1.3 "Trebuchet MS",sans-serif;margin:0 0 6px;color:#8a5a35} .beat{font-style:italic;font-size:17px;margin:0 0 6px} .q{font-size:27px;font-weight:700;margin:0}
        .grid{display:grid;grid-template-columns:1fr 1fr;gap:18px}
        .scrap{position:relative;border:3px solid #5a3418;outline:2px dashed #b98b4f;outline-offset:6px;border-radius:10px 26px 12px 22px;padding:20px 20px 22px 86px;min-height:180px;background:#fdf3d8;break-inside:avoid;margin:6px}
        .scrap .tg-seal{position:absolute;left:16px;top:18px;width:56px;height:56px}
        .scrap b{display:block;font:700 16px/1.3 "Trebuchet MS",sans-serif;margin-bottom:10px;color:#8a5a35}
        .scrap span{font-size:25px;line-height:1.35} .scrap i{display:block;font-style:normal;font-size:60px;line-height:1.1;margin-bottom:6px}
        .opts{display:flex;flex-wrap:wrap;gap:10px;margin:22px 6px 0;padding:0;list-style:none;font-size:19px} .opts li{border:2px solid #5a3418;border-radius:12px;padding:8px 14px;background:#e3f3ea}
    </style></head><body>
    <header><h1>The Torn Map${mapName ? ` · ${esc(mapName)}` : ''}${className ? ` · ${esc(className)}` : ''}</h1>
    ${riddle.beat ? `<p class="beat">${esc(riddle.beat)}</p>` : ''}<p class="q">${esc(riddle.ask)}</p></header>
    <div class="grid">${riddle.clues.map((c, i) => `<div class="scrap">${groupSeal(i)}<b>Group ${i + 1}</b>${c.pic ? `<i>${c.pic}</i>` : ''}<span>${esc(c.text ?? c)}</span></div>`).join('')}</div>
    <ul class="opts" aria-label="Answers to choose from">${riddle.options.map((o) => `<li>${o.emoji} ${esc(o.word)}</li>`).join('')}</ul>
    <script>window.onload=()=>window.print()</script></body></html>`;
}
