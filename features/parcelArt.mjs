// features/parcelArt.mjs: the drawings of the Keeper's Parcel (ui/core/marketParcel.js).
// What the ware comes in is drawn in three layers over one viewBox, so the ware can rise out of it:
//   back (the inside, behind the ware) · front (the near wall, before it) · lid (lifts away)
//   ware → a wrapped gift box, legendary → a banded chest, familiar → a woven basket under a cloth
// Shaped by light like the rest of the Market: a lit side, a shaded side, no outlines.
// One parcel is on screen at a time, so the gradient ids (pk-…) are safe. Pure markup, no app state.

const VIEW = '0 0 260 214';
const layer = (name, body, defs = '') => `<svg class="mmp-box__${name}" viewBox="${VIEW}" aria-hidden="true" focusable="false">${defs ? `<defs>${defs}</defs>` : ''}${body}</svg>`;

const stops = (list) => list.map(([at, color, opacity = 1]) => `<stop offset="${at}" style="stop-color:${color}"${opacity < 1 ? ` stop-opacity="${opacity}"` : ''}/>`).join('');
const down = (id, list) => `<linearGradient id="pk-${id}" x1="0" y1="0" x2="0" y2="1">${stops(list)}</linearGradient>`;
const across = (id, list) => `<linearGradient id="pk-${id}" x1="0" y1="0" x2="1" y2="0">${stops(list)}</linearGradient>`;
const round = (id, list, at = 'cx=".5" cy=".5" r=".5"') => `<radialGradient id="pk-${id}" ${at}>${stops(list)}</radialGradient>`;

const sparkle = (x, y, r, fill, opacity = 1) => `<path d="M${x} ${y - r}q${r * 0.16} ${r * 0.84} ${r} ${r}q${-r * 0.84} ${r * 0.16} ${-r} ${r}q${-r * 0.16} ${-r * 0.84} ${-r} ${-r}q${r * 0.84} ${-r * 0.16} ${r} ${-r}Z" fill="${fill}"${opacity < 1 ? ` opacity="${opacity}"` : ''}/>`;

const GOLD = [[0, '#fff3c4'], [0.35, '#f5c65a'], [0.72, '#c4832a'], [1, '#eebd5e']];
const INSIDE = round('inside', [[0, '#fffbe0'], [0.4, '#ffdc84'], [0.75, '#c4762f'], [1, '#54224a']], 'cx=".5" cy=".9" r=".75"');

function giftBox() {
    const defs = across('wrap', [[0, 'var(--pk-deep)'], [0.2, 'var(--pk-main)'], [0.38, 'var(--pk-lit)'], [0.66, 'var(--pk-main)'], [1, 'var(--pk-deep)']])
        + down('fall', [[0, '#2a0c3a', 0.42], [0.2, '#2a0c3a', 0.01], [0.7, '#2a0c3a', 0.01], [1, '#2a0c3a', 0.42]])
        + across('satin', [[0, '#d89a3a'], [0.3, '#fff0bd'], [0.55, '#f6c65c'], [1, '#b87426']]);
    const lidDefs = down('lidtop', [[0, 'var(--pk-main)'], [1, 'var(--pk-lit)']])
        + across('lidband', [[0, 'var(--pk-main)'], [0.36, 'var(--pk-pale)'], [0.7, 'var(--pk-main)'], [1, 'var(--pk-deep)']])
        + across('satin2', [[0, '#d89a3a'], [0.3, '#fff0bd'], [0.55, '#f6c65c'], [1, '#b87426']])
        + round('loop', [[0, '#fff6d2'], [0.45, '#fad06c'], [1, '#c07a28']], 'cx=".38" cy=".28" r=".85"');
    const stars = [[66, 136, 7], [92, 170, 5], [72, 192, 4], [172, 144, 5], [196, 176, 7], [180, 194, 4], [98, 132, 3.5], [204, 130, 4]];
    const loop = '<path d="M130 84C112 42 66 36 66 62c0 22 36 28 64 24Z" fill="url(#pk-loop)"/><path d="M124 80C108 60 84 52 81 63c-2 11 22 17 43 17Z" fill="#9c5a1f"/><path d="M75 55c5-9 20-7 31 3" stroke="#fffbe6" stroke-width="3" stroke-linecap="round" fill="none" opacity=".8"/>';
    return {
        back: layer('back', '<path d="M52 92h156l16 17H36Z" fill="url(#pk-inside)"/>', INSIDE),
        front: layer('front', `<path d="M37 108h186l-6 94a5 5 0 0 1-5 5H48a5 5 0 0 1-5-5Z" fill="url(#pk-wrap)"/>${stars.map(([x, y, r]) => sparkle(x, y, r, 'var(--pk-pale)', 0.75)).join('')}<path d="M115 108h30v99h-30Z" fill="url(#pk-satin)"/><path d="M37 108h186l-6 94a5 5 0 0 1-5 5H48a5 5 0 0 1-5-5Z" fill="url(#pk-fall)"/><path d="M37 108h186l-.2 3H37.2Z" fill="var(--pk-pale)"/>`, defs),
        lid: layer('lid', `<path d="M46 86h168l17 17H29Z" fill="url(#pk-lidtop)"/><path d="M118 86h24l4 17h-32Z" fill="#ffe7a3"/><path d="M27 103h206v20a4 4 0 0 1-4 4H31a4 4 0 0 1-4-4Z" fill="url(#pk-lidband)"/><path d="M27 118h206v5a4 4 0 0 1-4 4H31a4 4 0 0 1-4-4Z" fill="#2a0c3a" opacity=".2"/><path d="M114 103h32v24h-32Z" fill="url(#pk-satin2)"/><path d="M27 103h206v2.200H27Z" fill="var(--pk-pale)" opacity=".85"/><path d="M122 86c-14 6-26 16-32 33l14-3 8 11c3-16 10-28 22-38ZM138 86c14 6 26 16 32 33l-14-3-8 11c-3-16-10-28-22-38Z" fill="#d99a3c"/>${loop}<g transform="matrix(-1 0 0 1 260 0)">${loop}</g><rect x="116" y="68" width="28" height="27" rx="10" fill="url(#pk-loop)"/><path d="M121 75c3-3 7-4 11-3" stroke="#fffbe6" stroke-width="3" stroke-linecap="round" fill="none"/>`, lidDefs)
    };
}

function chest() {
    const wood = [[0, '#3e1f58'], [0.24, '#7446a0'], [0.4, '#8f62bd'], [0.7, '#5d3587'], [1, '#341a4c']];
    const band = (x) => `<path d="M${x} 112h20l-1 95h-18Z" fill="url(#pk-gilt)"/><circle cx="${x + 10}" cy="138" r="3.2" fill="#fff6d0"/><circle cx="${x + 10}" cy="184" r="3.2" fill="#fff6d0"/>`;
    const lidBand = (x, lean) => `<path d="M${x} 114V88c0-20 ${lean} -36 ${lean * 1.7} -42l18 0c${-lean * 0.7} 8 ${-lean * 0.9} 24 ${-lean * 0.9} 42v26Z" fill="url(#pk-gilt2)"/>`;
    return {
        back: layer('back', '<path d="M54 94h152l14 19H40Z" fill="url(#pk-inside)"/>', INSIDE),
        front: layer('front', `<path d="M38 112h184l-7 90a6 6 0 0 1-6 5H51a6 6 0 0 1-6-5Z" fill="url(#pk-wood)"/><path d="M41 142h178M43 172h174" stroke="#2c1240" stroke-width="2.4" opacity=".34"/><path d="M41 144.500h178M43 174.500h174" stroke="#d7b5f5" stroke-width="1.4" opacity=".34"/>${band(58)}${band(182)}<path d="M36 108h188v14H36Z" fill="url(#pk-gilt)"/><path d="M36 108h188v2.400H36Z" fill="#fffbe2"/><path d="M44 196h172l-.5 6a6 6 0 0 1-6 5H51a6 6 0 0 1-6-5Z" fill="url(#pk-gilt)"/><path d="M108 116h44v26c0 13-10 20-22 26-12-6-22-13-22-26Z" fill="url(#pk-gilt)"/><path d="M130 122l14 15-14 19-14-19Z" fill="#a673ee"/><path d="M130 122l14 15h-28Z" fill="#dcc0ff"/><path d="M130 137h14l-14 19Z" fill="#6d3cb8"/><path d="M38 112h184l-7 90a6 6 0 0 1-6 5H51a6 6 0 0 1-6-5Z" fill="url(#pk-fall)"/>`, across('wood', wood) + down('gilt', GOLD) + down('fall', [[0, '#1c0730', 0.24], [0.2, '#1c0730', 0.01], [0.72, '#1c0730', 0.01], [1, '#1c0730', 0.44]])),
        lid: layer('lid', `<path d="M34 114V90c0-32 36-50 96-50s96 18 96 50v24Z" fill="url(#pk-dome)"/><path d="M39 84c5-24 38-36 91-36s86 12 91 36" stroke="#e4caff" stroke-width="3" fill="none" opacity=".5"/>${lidBand(58, 8)}<g transform="matrix(-1 0 0 1 260 0)">${lidBand(58, 8)}</g><path d="M34 102h192v12H34Z" fill="url(#pk-gilt2)"/><path d="M34 102h192v2.200H34Z" fill="#fffbe2"/><path class="mmp-box__lining" d="M44 106V92c0-26 32-42 86-42s86 16 86 42v14Z" fill="#6e2a63"/>`, down('dome', [[0, '#a87bd6'], [0.42, '#7446a0'], [1, '#3e1f58']]) + down('gilt2', GOLD))
    };
}

function basket() {
    const rows = [];
    for (let row = 0; row < 6; row++) {
        for (let i = 0; i < 11; i++) {
            const x = 34 + i * 19.5 + (row % 2) * 9.75;
            rows.push(`<rect x="${x.toFixed(1)}" y="${120 + row * 15}" width="21" height="13.500" rx="6.500" fill="url(#pk-straw)"/>`);
        }
    }
    const rim = Array.from({ length: 15 }, (_, i) => `<ellipse cx="${(46 + i * 12).toFixed(1)}" cy="${(116 + Math.sin((i / 14) * Math.PI) * 4).toFixed(1)}" rx="10" ry="6.200" transform="rotate(-28 ${(46 + i * 12).toFixed(1)} 116)" fill="url(#pk-straw)"/>`).join('');
    const body = 'M42 114c0 44 18 93 46 93h84c28 0 46-49 46-93Z';
    return {
        back: layer('back', '<ellipse cx="130" cy="111" rx="88" ry="17" fill="#8d5636"/><ellipse cx="130" cy="112" rx="79" ry="12.500" fill="url(#pk-inside)"/>', INSIDE),
        front: layer('front', `<path d="${body}" fill="#7d4a35"/><g clip-path="url(#pk-weave)">${rows.join('')}</g><path d="${body}" fill="url(#pk-curve)"/>${rim}<path d="M112 128c-16-15-38-10-34 3 4 12 22 9 36 2ZM148 128c16-15 38-10 34 3-4 12-22 9-36 2Z" fill="url(#pk-mint)"/><path d="M124 132c-8 10-14 20-16 33l11-6 7 9c1-13 4-24 8-34ZM136 132c8 10 14 20 16 33l-11-6-7 9c-1-13-4-24-8-34Z" fill="#3d9b78"/><rect x="117" y="118" width="26" height="22" rx="9" fill="url(#pk-mint)"/>`, `<clipPath id="pk-weave"><path d="${body}"/></clipPath>${down('straw', [[0, '#fbe0a6'], [0.45, '#dba562'], [1, '#9a603a']])}${across('curve', [[0, '#4a1c3c', 0.55], [0.3, '#fff0c8', 0.12], [0.62, '#4a1c3c', 0.04], [1, '#4a1c3c', 0.62]])}${down('mint', [[0, '#c9f5de'], [0.5, '#76d0a8'], [1, '#3a9674']])}`),
        lid: layer('lid', '<path d="M34 122c12-52 52-74 96-74s84 22 96 74c-9 9-18 2-27 10-10 7-20-2-32 6-12 7-24 7-37 0-13 7-25 7-37 0-12-8-22 1-32-6-9-8-18-1-27-10Z" fill="url(#pk-cloth)"/><path d="M130 50c-10 28-14 56-12 90M130 50c16 24 32 50 38 86M130 50c-24 22-46 48-60 80" stroke="#5fb893" stroke-width="5" stroke-linecap="round" fill="none" opacity=".4"/><path d="M58 98c14-26 38-38 64-41" stroke="#fff" stroke-width="5" stroke-linecap="round" fill="none" opacity=".55"/>', round('cloth', [[0, '#f1fff7'], [0.5, '#a5e6c8'], [1, '#4aa884']], 'cx=".38" cy=".12" r="1"'))
    };
}

const VESSELS = { ware: giftBox, legendary: chest, familiar: basket };

/** The three layers the ware arrives in. */
export function parcelVessel(kind) {
    return (VESSELS[kind] || giftBox)();
}

/** The gilt frame round a painted ware: a rounded ring, a bead chain and a gem at the top. */
export function wareFrameSvg() {
    const beads = Array.from({ length: 36 }, (_, i) => {
        const a = (i / 36) * Math.PI * 2;
        return `<circle cx="${(110 + Math.sin(a) * 97).toFixed(1)}" cy="${(110 - Math.cos(a) * 97).toFixed(1)}" r="2.700" fill="#fff3c6"/>`;
    }).join('');
    return `<svg class="mmp-ware__frame" viewBox="0 0 220 220" aria-hidden="true" focusable="false"><defs>${down('ring', [[0, '#fff4c8'], [0.32, '#efbd58'], [0.68, '#a9692a'], [1, '#f3c868']])}</defs><circle cx="110" cy="110" r="97" fill="none" stroke="url(#pk-ring)" stroke-width="16"/><circle cx="110" cy="110" r="88.500" fill="none" stroke="#6e3a2a" stroke-width="2" opacity=".55"/>${beads}<path d="M110-2l17 16-17 21-17-21Z" fill="#a673ee"/><path d="M110-2l17 16H93Z" fill="#e2ccff"/><path d="M110 14h17l-17 21Z" fill="#6d3cb8"/></svg>`;
}

/** The wax seal pressed on a finished receipt. */
export function paidSealSvg(label = 'Paid') {
    const edge = Array.from({ length: 36 }, (_, i) => {
        const a = (i / 36) * Math.PI * 2;
        const r = 43 + Math.sin(i * 2.1) * 2.2 + Math.sin(i * 0.9) * 1.6;
        return `${(60 + Math.cos(a) * r).toFixed(1)} ${(50 + Math.sin(a) * r).toFixed(1)}`;
    });
    return `<svg class="mmp-seal" viewBox="0 0 120 124" aria-hidden="true" focusable="false"><defs>${round('wax', [[0, 'var(--seal-lit)'], [0.55, 'var(--seal)'], [1, 'var(--seal-deep)']], 'cx=".36" cy=".26" r=".85"')}</defs><path d="M40 78l-12 42 17-9 11 12 8-42ZM80 78l12 42-17-9-11 12-8-42Z" fill="var(--seal-deep)"/><path d="M${edge.join('L')}Z" fill="url(#pk-wax)" stroke="url(#pk-wax)" stroke-width="5" stroke-linejoin="round"/><circle cx="60" cy="50" r="32" fill="var(--seal-deep)" opacity=".5"/><circle cx="60" cy="51.500" r="31" fill="var(--seal)"/><path d="M27 34c6-11 16-17 28-18" stroke="#fff" stroke-width="4.500" stroke-linecap="round" fill="none" opacity=".5"/><text x="60" y="59" text-anchor="middle">${label}</text></svg>`;
}

/** One four-pointed glint. */
export function glintSvg() {
    return `<svg viewBox="0 0 20 20" aria-hidden="true" focusable="false">${sparkle(10, 10, 10, 'currentColor')}</svg>`;
}
