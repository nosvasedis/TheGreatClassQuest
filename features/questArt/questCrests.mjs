/**
 * The Team Quest's own emblems, drawn in code: the four realm crests, the
 * parties' token rims, the Portal's swirl, the wax seal. Each is
 * a small SVG handed out as an address, so `<img src>` and CSS `url()` can use
 * it anywhere (the map, the Home road, the journal, the projector). Pure.
 */

const uri = (svg) => `data:image/svg+xml,${encodeURIComponent(svg.replace(/\n\s*/g, '')).replace(/'/g, '%27').replace(/\(/g, '%28').replace(/\)/g, '%29')}`;
const picture = (size, defs, body) => uri(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${size} ${size}" width="${size}" height="${size}"><defs>${defs}</defs>${body}</svg>`);
const n1 = (v) => Math.round(v * 10) / 10;
const points = (list) => list.map(([x, y]) => `${n1(x)},${n1(y)}`).join(' ');
const poly = (list, fill, more = '') => `<polygon points="${points(list)}" fill="${fill}"${more}/>`;
const rect = (x, y, w, h, fill, more = '') => `<rect x="${n1(x)}" y="${n1(y)}" width="${n1(w)}" height="${n1(h)}" fill="${fill}"${more}/>`;
const circle = (x, y, r, fill, more = '') => `<circle cx="${n1(x)}" cy="${n1(y)}" r="${n1(r)}" fill="${fill}"${more}/>`;
const path = (d, fill, more = '') => `<path d="${d}" fill="${fill}"${more}/>`;
const line = (d, stroke, width, more = '') => `<path d="${d}" fill="none" stroke="${stroke}" stroke-width="${width}" stroke-linecap="round" stroke-linejoin="round"${more}/>`;
const stops = (list) => list.map(([o, c, a]) => `<stop offset="${o}" stop-color="${c}"${a === undefined ? '' : ` stop-opacity="${a}"`}/>`).join('');
const vertical = (id, ...list) => `<linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1">${stops(list)}</linearGradient>`;
const slant = (id, ...list) => `<linearGradient id="${id}" x1="0.12" y1="0.05" x2="0.88" y2="0.95">${stops(list)}</linearGradient>`;
const radial = (id, cx, cy, r, ...list) => `<radialGradient id="${id}" cx="${cx}" cy="${cy}" r="${r}">${stops(list)}</radialGradient>`;
/** Turns a drawing about a heart, once for each angle. */
const around = (angles, draw, cx = 224, cy = cx) => angles.map((a, i) => `<g transform="rotate(${a} ${n1(cx)} ${n1(cy)})">${draw(i)}</g>`).join('');
const steps = (count, from = 0) => Array.from({ length: count }, (_, i) => from + (i * 360) / count);
const flip = (metal) => [...metal].reverse().map(([o, c]) => [n1((1 - o) * 100) / 100, c]);

// ── The rim every crest wears ─────────────────────────────────────────────
/** A cut stone in a setting, at the top of the rim (turned into place by `around`). */
const gem = ({ light, deep, edge }, k = 1, y = 42) => {
    const p = (x, dy) => [224 + x * k, y + dy * k];
    return poly([p(0, -40), p(19, -3), p(0, 36), p(-19, -3)], 'url(#metal)', ` stroke="${edge}" stroke-width="3" stroke-linejoin="round"`)
        + poly([p(0, -26), p(0, -4), p(-11, -3)], light) + poly([p(0, -26), p(11, -3), p(0, -4)], light, ' opacity="0.72"')
        + poly([p(-11, -3), p(0, -4), p(0, 22)], deep, ' opacity="0.86"') + poly([p(11, -3), p(0, -4), p(0, 22)], deep)
        + circle(p(-4, 0)[0], p(0, -13)[1], 2.4 * k, '#fff', ' opacity="0.95"');
};
/** The rim: a dark edge, polished metal, an inlaid band, a bright inner lip. */
const rim = ({ edge, band, bandEdge, beads }) => circle(224, 224, 187, edge)
    + circle(224, 224, 183, 'url(#metal)') + circle(224, 224, 172, bandEdge) + circle(224, 224, 170, band)
    + '<circle cx="224" cy="224" r="162.5" fill="none" stroke="#fff" stroke-opacity="0.14" stroke-width="7" stroke-dasharray="22 12"/>'
    + `<circle cx="224" cy="224" r="177.5" fill="none" stroke="${beads}" stroke-width="4.6" stroke-dasharray="0.1 30.9" stroke-linecap="round"/>`
    + circle(224, 224, 155, bandEdge) + circle(224, 224, 153, 'url(#metalIn)');
const lip = '<circle cx="224" cy="224" r="145" fill="none" stroke="#1c0f08" stroke-opacity="0.32" stroke-width="7"/><path d="M96 176 A136 136 0 0 1 196 90" fill="none" stroke="#fff" stroke-opacity="0.55" stroke-width="6" stroke-linecap="round"/>';
const crest = ({ defs, metal, frame, back = '', scene, front = '' }) => picture(448,
    `${slant('metal', ...metal)}${slant('metalIn', ...flip(metal))}<clipPath id="view"><circle cx="224" cy="224" r="148"/></clipPath>${defs}`,
    `${back}${rim(frame)}<g clip-path="url(#view)">${scene}</g>${lip}${front}`);

// ── Things the scenes are built from ──────────────────────────────────────
const fir = (x, y, h, light = '#3f8a58', dark = '#25593d', snow = '') => {
    const w = h * 0.34;
    return [2, 1, 0].map((i) => {
        const top = y - h + i * h * 0.24; const foot = top + h * 0.42; const half = w * (0.52 + i * 0.26);
        return poly([[x, top], [x + half, foot], [x, foot - h * 0.05]], dark) + poly([[x, top], [x - half, foot], [x, foot - h * 0.05]], light)
            + (snow ? poly([[x, top], [x - half * 0.72, top + h * 0.3], [x - half * 0.25, top + h * 0.23], [x + half * 0.2, top + h * 0.27]], snow) : '');
    }).join('') + rect(x - h * 0.03, y - h * 0.12, h * 0.06, h * 0.12, '#5b3a22');
};
const peak = (x, y, w, h, { light, dark, snow, shadeSnow }) => {
    const top = [x, y - h];
    return poly([top, [x + w * 0.52, y], [x + w * 0.04, y], [x - w * 0.05, y - h * 0.5]], dark)
        + poly([top, [x - w * 0.05, y - h * 0.5], [x + w * 0.04, y], [x - w * 0.48, y]], light)
        + poly([top, [x + w * 0.21, y - h * 0.6], [x + w * 0.12, y - h * 0.63], [x + w * 0.09, y - h * 0.47], [x + w * 0.01, y - h * 0.6], [x - w * 0.04, y - h * 0.56]], shadeSnow)
        + poly([top, [x - w * 0.04, y - h * 0.56], [x - w * 0.1, y - h * 0.42], [x - w * 0.14, y - h * 0.57], [x - w * 0.21, y - h * 0.5], [x - w * 0.2, y - h * 0.59]], snow)
        + line(`M${n1(x - w * 0.3)} ${n1(y - h * 0.2)} L${n1(x - w * 0.18)} ${n1(y - h * 0.36)} M${n1(x + w * 0.22)} ${n1(y - h * 0.18)} L${n1(x + w * 0.15)} ${n1(y - h * 0.38)}`, dark, 3, ' opacity="0.55"');
};
const cloud = (x, y, k, fill = '#fff', opacity = 0.95) => `<g transform="translate(${x} ${y}) scale(${k})" opacity="${opacity}">${path('M-40 14 C-54 14 -54 -4 -38 -5 C-36 -20 -14 -24 -7 -12 C2 -24 24 -18 23 -4 C40 -6 44 14 28 14 Z', fill)}${path('M-40 14 C-30 6 -8 10 2 6 C12 12 26 6 28 14 Z', '#8fb0d8', ' opacity="0.35"')}</g>`;
const flag = (x, y, hex, k = 1) => rect(x - 1.3 * k, y - 26 * k, 2.6 * k, 26 * k, '#5b3a1c') + path(`M${x} ${n1(y - 26 * k)} q${10 * k} ${-5 * k} ${20 * k} 0 q-${5 * k} ${5 * k} 0 ${11 * k} q-${10 * k} ${-4 * k} -${20 * k} ${k} Z`, hex);
/** A round tower with battlements and a pointed roof. */
const tower = (x, y, w, h, { wall, shade, roof, roofShade, roofH, window = '#4a3526' }) => rect(x - w / 2, y - h, w, h, wall) + rect(x + w * 0.12, y - h, w * 0.38, h, shade)
    + rect(x - w * 0.6, y - h - w * 0.2, w * 1.2, w * 0.24, wall) + rect(x + w * 0.14, y - h - w * 0.2, w * 0.46, w * 0.24, shade)
    + poly([[x - w * 0.72, y - h - w * 0.18], [x, y - h - roofH], [x + w * 0.1, y - h - w * 0.18]], roof) + poly([[x + w * 0.72, y - h - w * 0.18], [x, y - h - roofH], [x + w * 0.1, y - h - w * 0.18]], roofShade)
    + path(`M${n1(x - w * 0.12)} ${n1(y - h * 0.56)} v${n1(-h * 0.12)} a${n1(w * 0.12)} ${n1(w * 0.14)} 0 0 1 ${n1(w * 0.24)} 0 v${n1(h * 0.12)} Z`, window);
const shard = (x, y, w, h, lean, [light, mid, dark]) => {
    const t = [x + lean, y - h];
    return poly([[x - w / 2, y], [x - w * 0.5 + lean * 0.75, y - h * 0.74], t, [x + w * 0.08 + lean * 0.7, y - h * 0.7], [x + w * 0.08, y]], light)
        + poly([[x + w * 0.08, y], [x + w * 0.08 + lean * 0.7, y - h * 0.7], t, [x + w * 0.5 + lean * 0.75, y - h * 0.74], [x + w / 2, y]], mid)
        + poly([t, [x + w * 0.5 + lean * 0.75, y - h * 0.74], [x + w * 0.08 + lean * 0.7, y - h * 0.7]], dark);
};
const leaf = (x, y, k, turn, fill = '#5fae4a', vein = '#2f6b2c') => `<g transform="translate(${x} ${y}) rotate(${turn}) scale(${k})">${path('M0 0 C-13 -10 -12 -28 0 -38 C12 -28 13 -10 0 0 Z', fill, ` stroke="${vein}" stroke-width="2"`)}${line('M0 0 V-28', vein, 1.6)}</g>`;

// ── Bronze Meadows: the windmill over the fields ──────────────────────────
const bronzeCrest = () => crest({
    metal: [[0, '#f0b27a'], [0.3, '#b8733c'], [0.55, '#8a4d24'], [0.8, '#d39355'], [1, '#6d3a1a']],
    frame: { edge: '#4a2612', band: '#3f6b35', bandEdge: '#54290f', beads: '#ffd9a6' },
    defs: vertical('sky', [0, '#5fb6ee'], [0.7, '#cfeefb'], [1, '#fff2cf']) + vertical('hill', [0, '#a5d35c'], [1, '#5c9c3c']) + vertical('near', [0, '#8cc34d'], [1, '#3f7f33']) + vertical('wheat', [0, '#ffd966'], [1, '#d99a2b']) + radial('sun', 0.5, 0.5, 0.5, [0, '#fffbe0'], [0.4, '#ffe58a'], [1, '#ffe58a', 0]),
    scene: rect(70, 70, 310, 310, 'url(#sky)') + circle(312, 134, 62, 'url(#sun)') + circle(312, 134, 20, '#fff7cf') + cloud(134, 132, 0.8) + cloud(262, 166, 0.55, '#fff', 0.8)
        + path('M60 244 Q120 200 190 226 Q270 184 390 232 V390 H60 Z', '#7fb7a0') + path('M60 262 Q150 214 230 250 Q310 222 390 256 V390 H60 Z', 'url(#hill)')
        + [96, 116, 350, 332].map((x, i) => fir(x, 262 + (i % 2) * 8, 40)).join('')
        + poly([[262, 270], [360, 262], [380, 312], [246, 320]], 'url(#wheat)') + line('M276 270 L262 318 M300 268 L294 317 M324 266 L326 315 M346 264 L356 313', '#b9781d', 3, ' opacity="0.55"')
        + path('M196 390 Q212 340 190 306 Q178 286 196 276 L212 276 Q202 292 222 308 Q262 344 262 390 Z', '#ecd3a0') + path('M60 318 Q130 294 190 322 Q186 350 194 390 H60 Z', 'url(#near)') + path('M262 390 Q258 346 236 322 Q310 304 390 328 V390 Z', 'url(#near)')
        + poly([[164, 292], [174, 190], [214, 190], [224, 292]], '#fff3da') + poly([[204, 190], [214, 190], [224, 292], [203, 292]], '#d9c09a') + line('M169 244 H219 M174 190 L200 244 M214 190 L188 244', '#7a4a26', 4)
        + path('M186 292 V270 a8 9 0 0 1 16 0 V292 Z', '#6b3d1e') + poly([[164, 192], [194, 148], [200, 192]], '#d9603a') + poly([[224, 192], [194, 148], [200, 192]], '#a83f26')
        + around(steps(4, 20), () => `${rect(191.5, 100, 5, 84, '#6b3d1e')}${rect(196.5, 104, 19, 58, '#fff8e6', ' stroke="#8a5a30" stroke-width="2.4"')}${line('M197 118 H215 M197 133 H215 M197 148 H215 M206 104 V162', '#8a5a30', 1.8)}`, 194, 184) + circle(194, 184, 7, '#8a4d24') + circle(192, 182, 2.6, '#ffd9a6')
        + [[92, 348], [120, 362], [150, 342], [300, 350], [334, 340], [288, 370]].map(([x, y], i) => circle(x, y, 5, ['#ff8fb0', '#fff4b8', '#fff'][i % 3]) + circle(x, y, 1.9, '#e09a1f')).join(''),
    front: around([0, 180], () => gem({ light: '#ffe39a', deep: '#c97a1a', edge: '#4a2612' }))
        + around([90, 270], () => gem({ light: '#b9e48a', deep: '#3f8a35', edge: '#4a2612' }, 0.8, 44))
        + [[74, 352, -62], [92, 374, -38], [66, 326, -88], [374, 352, 62], [356, 374, 38], [382, 326, 88]].map(([x, y, a], i) => leaf(x, y, 1.12, a, i % 3 === 0 ? '#7cc255' : '#569c41')).join('') + circle(83, 350, 8, '#e2583b', ' stroke="#7a2416" stroke-width="2"') + circle(365, 350, 8, '#e2583b', ' stroke="#7a2416" stroke-width="2"')
});

// ── Silver Peaks: the castle in the snow ──────────────────────────────────
const SILVER_ROCK = { light: '#a9b9d6', dark: '#6b7da6', snow: '#ffffff', shadeSnow: '#cfdcf2' };
const FAR_ROCK = { light: '#9db9e2', dark: '#7f9fd0', snow: '#f4f9ff', shadeSnow: '#d5e4f8' };
const SILVER_TOWER = { wall: '#eef3fb', shade: '#b3c1da', roof: '#4a86dc', roofShade: '#2a559f' };
const silverCrest = () => crest({
    metal: [[0, '#ffffff'], [0.28, '#c3d1e6'], [0.52, '#7f93b8'], [0.78, '#e8f0fb'], [1, '#6a7ea6']],
    frame: { edge: '#33466e', band: '#2f63b5', bandEdge: '#23407a', beads: '#eaf4ff' },
    back: [[70, 344, 58], [96, 372, 46], [352, 372, 46], [378, 344, 58], [128, 394, 30], [320, 394, 30]].map(([x, y, h]) => poly([[x - 9, y], [x + 9, y], [x, y + h]], '#dff1ff', ' stroke="#4f78bd" stroke-width="2.4" stroke-linejoin="round"') + poly([[x + 1, y], [x + 9, y], [x, y + h]], '#7fb2ee')).join(''),
    defs: vertical('sky', [0, '#2f6fc9'], [0.6, '#9fd0f7'], [1, '#eef8ff']) + vertical('snow', [0, '#ffffff'], [1, '#b9cdea']),
    scene: rect(70, 70, 310, 310, 'url(#sky)') + cloud(122, 128, 0.7) + cloud(330, 158, 0.75, '#fff', 0.85)
        + `<g opacity="0.75">${peak(112, 300, 170, 150, FAR_ROCK)}${peak(350, 300, 180, 160, FAR_ROCK)}</g>`
        + peak(224, 336, 330, 226, SILVER_ROCK) + peak(128, 346, 190, 128, SILVER_ROCK) + peak(330, 346, 190, 140, SILVER_ROCK)
        + tower(190, 276, 26, 56, { ...SILVER_TOWER, roofH: 38 }) + tower(260, 276, 26, 56, { ...SILVER_TOWER, roofH: 38 }) + tower(225, 262, 32, 74, { ...SILVER_TOWER, roofH: 50 }) + flag(225, 140, '#e2f0ff', 0.95)
        + rect(178, 246, 94, 40, '#e4ebf6') + rect(228, 246, 44, 40, '#bdcbe2') + [178, 196, 214, 232, 250].map((x) => rect(x, 238, 12, 10, '#eef3fb')).join('') + path('M211 286 V268 a14 15 0 0 1 28 0 V286 Z', '#3a3550')
        + path('M60 330 Q110 292 180 288 H268 Q340 294 392 334 V392 H60 Z', 'url(#snow)') + path('M206 288 H242 Q232 312 256 330 Q280 352 262 392 H196 Q222 354 200 332 Q184 312 206 288 Z', '#dbe5f3') + line('M206 290 Q186 312 201 332 Q222 354 196 390 M242 290 Q233 312 256 330 Q280 352 262 390', '#9fb4d6', 3)
        + [[108, 358, 74], [140, 372, 58], [340, 360, 78], [306, 376, 54]].map(([x, y, h]) => fir(x, y, h, '#3d8070', '#23504c', '#fff')).join('')
        + [[120, 190], [170, 150], [300, 128], [286, 214], [150, 238], [338, 226], [226, 108], [96, 264]].map(([x, y], i) => circle(x, y, 2.4 + (i % 3), '#fff', ' opacity="0.9"')).join(''),
    front: around([0, 90, 180, 270], (i) => gem({ light: '#d9f3ff', deep: '#2f7fdc', edge: '#33466e' }, i % 2 ? 0.82 : 1, i % 2 ? 44 : 42))
        + around([45, 135, 225, 315], () => line('M224 34 V60 M212 40 L236 54 M236 40 L212 54', '#33466e', 9) + line('M224 34 V60 M212 40 L236 54 M236 40 L212 54', '#f4fbff', 5))
});

// ── Golden Citadel: sunrise behind the towers ─────────────────────────────
const GOLD_TOWER = { wall: '#ffe9b0', shade: '#d9a94f', roof: '#ff8a3c', roofShade: '#c64f1c' };
const goldCrest = () => crest({
    metal: [[0, '#fff6c4'], [0.26, '#f6c84a'], [0.52, '#c4851a'], [0.78, '#ffe48a'], [1, '#a3650f']],
    frame: { edge: '#6b3b08', band: '#b5282f', bandEdge: '#7a1a18', beads: '#fff0b8' },
    back: around([-128, -146, 128, 146], () => path('M224 26 C200 4 176 18 186 40 C192 30 204 30 208 42 Z M224 26 C248 4 272 18 262 40 C256 30 244 30 240 42 Z', 'url(#metal)', ' stroke="#6b3b08" stroke-width="3"')),
    defs: vertical('sky', [0, '#2f8fdc'], [0.55, '#aee0f6'], [1, '#fff1bf']) + vertical('hill', [0, '#8cc152'], [1, '#3f7a35']) + radial('sun', 0.5, 0.5, 0.5, [0, '#fffce6'], [0.35, '#ffe27a', 0.9], [1, '#ffe27a', 0]),
    scene: rect(70, 70, 310, 310, 'url(#sky)') + circle(224, 236, 156, 'url(#sun)') + around(steps(18), () => poly([[224, 236], [215, 50], [233, 50]], '#fff6c9', ' opacity="0.42"'), 224, 236) + cloud(116, 176, 0.7) + cloud(338, 196, 0.7)
        + path('M60 320 Q140 270 224 276 Q310 270 392 322 V392 H60 Z', '#6fae62')
        + tower(150, 316, 34, 92, { ...GOLD_TOWER, roofH: 58 }) + tower(298, 316, 34, 92, { ...GOLD_TOWER, roofH: 58 })
        + rect(150, 256, 148, 66, '#f7d68a') + rect(228, 256, 70, 66, '#dcae58') + [150, 170, 190, 210, 230, 250, 270].map((x) => rect(x + 2, 246, 13, 12, '#ffe9b0')).join('')
        + tower(188, 300, 34, 106, { ...GOLD_TOWER, roofH: 62 }) + tower(260, 300, 34, 106, { ...GOLD_TOWER, roofH: 62 }) + tower(224, 290, 46, 134, { ...GOLD_TOWER, roofH: 78 })
        + flag(224, 82, '#e2433b', 1) + [[188, 134], [260, 134], [150, 168], [298, 168]].map(([x, y]) => flag(x, y, '#e2433b', 0.7)).join('')
        + rect(196, 262, 56, 60, '#ffe3a0') + rect(228, 262, 24, 60, '#e2b75f') + path('M206 322 V292 a18 20 0 0 1 36 0 V322 Z', '#6b3416') + line('M212 322 V288 M224 322 V276 M236 322 V288 M206 300 H242', '#2f1609', 2.4)
        + [[174, 270], [274, 270]].map(([x, y]) => path(`M${x - 9} ${y} h18 v30 l-9 -7 l-9 7 Z`, '#d8343a') + poly([[x, y + 5], [x + 4, y + 11], [x, y + 17], [x - 4, y + 11]], '#ffe27a')).join('')
        + path('M60 344 Q130 312 206 322 H242 Q320 312 392 346 V392 H60 Z', 'url(#hill)') + path('M206 322 H242 Q256 350 286 392 H164 Q194 352 206 322 Z', '#f1dcae')
        + [[104, 346, 17], [128, 358, 14], [344, 346, 17], [320, 360, 14], [152, 342, 11], [296, 342, 11]].map(([x, y, r]) => circle(x, y - r * 0.7, r, '#3f8a3d') + circle(x - r * 0.25, y - r, r * 0.68, '#6ab54c')).join(''),
    front: around([0, 90, 180, 270], (i) => gem({ light: '#ff9a94', deep: '#b01e2b', edge: '#6b3b08' }, i % 2 ? 0.86 : 1.06, i % 2 ? 44 : 42))
});

// ── Crystal Realm: the isle and its Portal ────────────────────────────────
const AMETHYST = ['#f1d6ff', '#b277ee', '#7a3fc4'];
const SAPPHIRE = ['#d9f6ff', '#6fb7f2', '#3f6fd0'];
const crystalCrest = () => crest({
    metal: [[0, '#fbf2ff'], [0.28, '#c9a7f2'], [0.52, '#8457cf'], [0.78, '#e5d2ff'], [1, '#5f38a8']],
    frame: { edge: '#3b2178', band: '#4b2aa0', bandEdge: '#2f1868', beads: '#d6f4ff' },
    back: around([-34, -56, 34, 56, 124, 146, -124, -146], (i) => shard(224, 46, 22, i % 2 ? 40 : 28, 0, i % 3 ? AMETHYST : SAPPHIRE)),
    defs: vertical('sky', [0, '#2b2a7e'], [0.5, '#7a62d8'], [1, '#ffc9e9']) + radial('gate', 0.5, 0.5, 0.5, [0, '#ffffff'], [0.4, '#a5f0ff'], [0.75, '#5a8cf5'], [1, '#6a3fd0']) + radial('glow', 0.5, 0.5, 0.5, [0, '#d9f7ff', 0.95], [1, '#a98bff', 0]) + vertical('rock', [0, '#8c6fae'], [1, '#3f2a63']) + vertical('fall', [0, '#e9fbff'], [1, '#bfe6ff', 0]),
    scene: rect(70, 70, 310, 310, 'url(#sky)') + [[112, 150, 2.4], [144, 112, 1.8], [186, 100, 2.6], [286, 108, 2], [330, 146, 2.6], [346, 206, 1.8], [100, 214, 2], [262, 92, 1.6], [310, 96, 1.4]].map(([x, y, r]) => circle(x, y, r, '#fff')).join('') + cloud(110, 292, 0.85, '#ffe3f6', 0.7) + cloud(340, 304, 0.9, '#ffe3f6', 0.7)
        + circle(224, 196, 112, 'url(#glow)')
        + shard(136, 268, 28, 94, -14, AMETHYST) + shard(164, 270, 32, 132, -9, SAPPHIRE) + shard(312, 268, 28, 98, 14, AMETHYST) + shard(284, 270, 32, 138, 9, SAPPHIRE)
        + circle(224, 200, 60, '#4b2f92') + circle(224, 200, 57, 'url(#metal)') + circle(224, 200, 45, '#3b2178') + circle(224, 200, 42, 'url(#gate)')
        + line('M224 200 C240 186 256 198 250 216 C244 236 212 238 200 220 C186 196 204 166 232 166', '#fff', 5, ' opacity="0.75"') + line('M224 200 C210 212 196 202 200 186', '#fff', 4, ' opacity="0.6"')
        + around(steps(8, 22), () => poly([[224, 145], [229, 151], [224, 157], [219, 151]], '#bff2ff'), 224, 200)
        + path('M104 268 Q224 240 344 268 Q340 282 318 288 Q300 330 262 348 Q240 384 222 392 Q206 370 184 350 Q146 332 130 288 Q108 282 104 268 Z', 'url(#rock)') + path('M224 392 Q240 384 262 348 Q300 330 318 288 Q270 292 236 290 Z', '#2f1d50', ' opacity="0.45"') + line('M150 296 L176 336 M196 298 L206 350 M270 300 L250 340', '#b69bd6', 4, ' opacity="0.55"')
        + path('M100 266 Q224 238 348 266 Q330 286 300 282 Q280 296 256 284 Q226 298 204 284 Q176 296 156 282 Q122 288 100 266 Z', '#86cf6a') + path('M100 266 Q224 238 348 266 Q224 252 100 266 Z', '#c4f09a')
        + path('M292 282 h20 l3 84 h-26 Z', 'url(#fall)', ' opacity="0.9"') + path('M198 262 h52 l10 14 h-72 Z', '#e9dcff') + path('M188 276 h72 l8 10 h-88 Z', '#b99be8')
        + shard(118, 276, 16, 36, -6, SAPPHIRE) + shard(330, 276, 16, 38, 6, AMETHYST) + shard(172, 344, 13, -40, 4, AMETHYST) + shard(270, 336, 13, -44, -4, SAPPHIRE),
    front: around([0, 90, 180, 270], (i) => gem({ light: '#d5fbff', deep: '#4c8df0', edge: '#3b2178' }, i % 2 ? 0.9 : 1.08, i % 2 ? 44 : 42))
});

// ── Token rims: the ring round each party's logo on the map ───────────────
const RIMS = {
    gold: { metal: [[0, '#fff7c9'], [0.25, '#f7c93f'], [0.5, '#b9760f'], [0.75, '#ffe07a'], [1, '#96590a']], edge: '#5c3105', band: '#c4541e', inlay: '#ffe9a0' },
    silver: { metal: [[0, '#ffffff'], [0.25, '#cfdaea'], [0.5, '#7d8fae'], [0.75, '#f3f7fd'], [1, '#62749a']], edge: '#2f3f60', band: '#3a6cb4', inlay: '#e6f2ff' },
    bronze: { metal: [[0, '#ffe0c0'], [0.25, '#dd9156'], [0.5, '#8a4a20'], [0.75, '#f3b684'], [1, '#6b3614']], edge: '#43200c', band: '#7a2f22', inlay: '#ffd9b4' },
    slate: { metal: [[0, '#eef1f6'], [0.25, '#a9b3c4'], [0.5, '#5c6780'], [0.75, '#cdd5e2'], [1, '#465069']], edge: '#262e40', band: '#46587a', inlay: '#d5dff0' }
};
/** Where the opening sits (share of the box) and how wide it is, per rim: the logo is placed there. */
export const TOKEN_HOLES = Object.freeze({ gold: { x: 50, y: 57, size: 58 }, silver: { x: 50, y: 50, size: 66 }, bronze: { x: 50, y: 50, size: 66 }, slate: { x: 50, y: 50, size: 66 } });
const tokenRim = (tier) => {
    const { metal, edge, band, inlay } = RIMS[tier];
    const hole = TOKEN_HOLES[tier];
    const cx = 2.56 * hole.x; const cy = 2.56 * hole.y; const inner = 1.28 * hole.size;
    const wide = tier === 'gold' ? 32 : 37;
    const mid = inner + wide / 2;
    const ring = (r, w, stroke, more = '') => `<circle cx="${n1(cx)}" cy="${n1(cy)}" r="${n1(r)}" fill="none" stroke="${stroke}" stroke-width="${n1(w)}"${more}/>`;
    const star = Array.from({ length: 10 }, (_, i) => { const a = (i * Math.PI) / 5 - Math.PI / 2; const r = wide * (i % 2 ? 0.17 : 0.37); return [cx + Math.cos(a) * r, cy - mid + Math.sin(a) * r]; });
    const crown = tier !== 'gold' ? '' : path('M76 62 L66 18 Q92 36 100 34 Q116 22 128 2 Q140 22 156 34 Q164 36 190 18 L180 62 Q128 42 76 62 Z', 'url(#metal)', ` stroke="${edge}" stroke-width="5" stroke-linejoin="round"`)
        + line('M80 56 Q128 37 176 56', '#fff6c9', 4, ' opacity="0.9"') + [66, 190].map((x) => circle(x, 16, 8, 'url(#metal)', ` stroke="${edge}" stroke-width="3.5"`)).join('')
        + poly([[128, 14], [139, 30], [128, 47], [117, 30]], '#e33b45', ` stroke="${edge}" stroke-width="3"`) + poly([[128, 17], [128, 30], [120, 30]], '#ffb0ac');
    return picture(256, slant('metal', ...metal) + slant('back', ...flip(metal)),
        ring(mid, wide + 5, edge) + ring(mid, wide, 'url(#metal)') + ring(mid, wide * 0.52, edge) + ring(mid, wide * 0.44, band)
        + ring(mid, 4, inlay, ` stroke-dasharray="0.1 ${n1((mid * 2 * Math.PI) / 36 - 0.1)}" stroke-linecap="round" opacity="0.85"`)
        + around(tier === 'gold' ? [90, 180, 270] : [0, 90, 180, 270], () => poly(star, inlay, ` stroke="${edge}" stroke-width="2.4" stroke-linejoin="round"`), cx, cy)
        + ring(inner + 3, 5, 'url(#back)') + ring(inner, 2.6, edge)
        + `<path d="M${n1(cx - mid * 0.86)} ${n1(cy - mid * 0.62)} A${n1(mid * 1.08)} ${n1(mid * 1.08)} 0 0 1 ${n1(cx - mid * 0.3)} ${n1(cy - mid * 1.03)}" fill="none" stroke="#fff" stroke-opacity="0.75" stroke-width="4.5" stroke-linecap="round"/>${crown}`);
};

/** The compass rose behind a party's rim: eight points, the long ones faceted. */
const tokenRose = (tier) => {
    const { metal, edge, band, inlay } = RIMS[tier];
    const c = 160;
    const ray = (turn, tip, half, light, dark) => around([turn], () => poly([[c, c - tip], [c + half, c - 88], [c, c - 60], [c - half, c - 88]], light, ` stroke="${edge}" stroke-width="5" stroke-linejoin="round"`) + poly([[c, c - tip], [c + half, c - 88], [c, c - 60]], dark), c, c);
    return picture(320, '', [45, 135, 225, 315].map((a) => ray(a, 140, 15, inlay, band)).join('') + [0, 90, 180, 270].map((a) => ray(a, 157, 22, metal[1][1], metal[2][1])).join(''));
};

// ── The Portal's swirl ────────────────────────────────────────────────────
const swirl = ({ size = 384, blur = 1.5, stars = true } = {}) => {
    const c = size / 2; const k = size / 384;
    const hues = ['#5ff0ff', '#6f7bff', '#c08bff', '#ffffff', '#38b6ff', '#9a55f0'];
    const arm = (a0, r0, r1, sweep, thick) => {
        const outer = []; const inner = [];
        for (let i = 0; i <= 14; i += 1) {
            const t = i / 14; const a = a0 + sweep * t; const r = r0 + (r1 - r0) * t ** 1.15; const w = thick * Math.sin(Math.PI * Math.min(1, t * 0.94 + 0.06)) ** 0.8;
            outer.push([c + Math.cos(a) * (r + w) * k, c + Math.sin(a) * (r + w) * k]); inner.unshift([c + Math.cos(a) * (r - w) * k, c + Math.sin(a) * (r - w) * k]);
        }
        return points([...outer, ...inner]);
    };
    let arms = '';
    for (let i = 0; i < 18; i += 1) {
        const deep = i % 3;
        arms += `<polygon points="${arm((i / 18) * Math.PI * 2, 58 + deep * 9, 150 + ((i * 7) % 5) * 8, 2.35 + deep * 0.22, [17, 10, 5][deep])}" fill="${hues[i % 6]}" opacity="${[0.62, 0.72, 0.95][deep]}"/>`;
    }
    const spark = (x, y, r) => `<path d="M${n1(x)} ${n1(y - r)} L${n1(x + r * 0.18)} ${n1(y - r * 0.18)} L${n1(x + r)} ${n1(y)} L${n1(x + r * 0.18)} ${n1(y + r * 0.18)} L${n1(x)} ${n1(y + r)} L${n1(x - r * 0.18)} ${n1(y + r * 0.18)} L${n1(x - r)} ${n1(y)} L${n1(x - r * 0.18)} ${n1(y - r * 0.18)} Z" fill="#fff"/>`;
    const lights = stars ? Array.from({ length: 26 }, (_, i) => { const a = i * 2.399963; const r = (74 + ((i * 37) % 92)) * k; return spark(c + Math.cos(a) * r, c + Math.sin(a) * r, (i % 5 === 0 ? 10 : 3.4) * k); }).join('') : '';
    return picture(size, `${radial('well', 0.5, 0.5, 0.5, [0.24, '#1b2bb5', 0], [0.36, '#2a5cf0', 0.95], [0.62, '#5a3fd8', 0.8], [0.88, '#8a5cf0', 0])}<filter id="soft" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="${n1(blur * k)}"/></filter><filter id="glow" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="${n1(9 * k)}"/></filter>`,
        `<g filter="url(#soft)"><circle cx="${c}" cy="${c}" r="${c}" fill="url(#well)"/><g filter="url(#glow)" opacity="0.75">${arms}</g>${arms}</g>${lights}`);
};

// ── The wax seal ──────────────────────────────────
const SEAL_EDGE = [0, 7, -3, 9, 2, -5, 8, 1, 10, -2, 6, -4, 9, 3, -1];
const waxSeal = () => {
    const blob = SEAL_EDGE.map((d, i) => { const a = (i / 15) * Math.PI * 2; return [128 + Math.cos(a) * (88 + d), 128 + Math.sin(a) * (88 + d)]; });
    const soft = (dy) => {
        const mid = (i) => { const [x, y] = blob[i]; const [u, v] = blob[(i + 1) % 15]; return `${n1((x + u) / 2)} ${n1((y + v) / 2 + dy)}`; };
        return `M${mid(14)}${blob.map(([x, y], i) => ` Q${n1(x)} ${n1(y + dy)} ${mid(i)}`).join('')}Z`;
    };
    const star = (r, dy = 0) => Array.from({ length: 10 }, (_, i) => { const a = (i * Math.PI) / 5 - Math.PI / 2; const k = i % 2 ? r * 0.46 : r; return [128 + Math.cos(a) * k, 131 + dy + Math.sin(a) * k]; });
    return picture(256, radial('wax', 0.36, 0.28, 0.85, [0, '#ff7a6b'], [0.3, '#d8323c'], [0.72, '#a3162a'], [1, '#6b0b1e']) + radial('dish', 0.6, 0.72, 0.8, [0, '#e2434a'], [0.6, '#b01c30'], [1, '#7a0f22']),
        path(soft(4), '#4d0716') + path(soft(0), 'url(#wax)') + line('M58 92 Q82 48 134 44', '#ffc4b8', 7, ' opacity="0.75"') + circle(176, 58, 4, '#ffd9d0', ' opacity="0.8"')
        + circle(128, 130, 64, '#7a0f22') + circle(128, 132, 61, 'url(#dish)') + '<circle cx="128" cy="131" r="54" fill="none" stroke="#ff8f86" stroke-opacity="0.55" stroke-width="2.6" stroke-dasharray="3 7" stroke-linecap="round"/>'
        + poly(star(41, 3), '#5f0a1a') + poly(star(40), '#ef5a58', ' stroke="#ff9d92" stroke-width="2.2" stroke-linejoin="round"') + star(40).map((p, i, all) => (i % 2 ? '' : poly([p, all[i + 1], [128, 131]], '#a3162a', ' opacity="0.55"'))).join(''));
};

/** Each emblem's address, drawn the first time it is asked for. */
const lazily = (makers) => Object.entries(makers).reduce((made, [name, make]) => Object.defineProperty(made, name, {
    enumerable: true,
    configurable: true,
    get() {
        const value = make();
        Object.defineProperty(made, name, { enumerable: true, value });
        return value;
    }
}), {});
export const REALM_CRESTS = lazily({ bronze: bronzeCrest, silver: silverCrest, gold: goldCrest, crystal: crystalCrest });
export const TOKEN_ROSES = lazily({ gold: () => tokenRose('gold'), silver: () => tokenRose('silver'), bronze: () => tokenRose('bronze'), slate: () => tokenRose('slate') });
export const TOKEN_RIMS = lazily({ gold: () => tokenRim('gold'), silver: () => tokenRim('silver'), bronze: () => tokenRim('bronze'), slate: () => tokenRim('slate') });
export const PORTAL_SWIRL = lazily({ open: () => swirl(), veiled: () => swirl({ size: 224, blur: 13, stars: false }) });
export const SCROLL_TRIMMINGS = lazily({ seal: waxSeal });
