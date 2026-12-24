/**
 * Small storybook drawings that go inside the Sky Cards. Pure strings: no state, no DOM.
 * Motion (candle flames, drifting balloons, a class walking its road) is transform/opacity only
 * and lives in styles/wallpaper_card_art.css. Frames, crests and toppers: ui/wallpaperArt.mjs.
 */

const INK = '#23123f';
const G = `stroke="${INK}" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"`;
const r1 = (v) => Math.round(v * 10) / 10;
const pic = (w, h, cls, body) => `<svg class="ca ${cls}" viewBox="0 0 ${w} ${h}" focusable="false" aria-hidden="true"><g ${G}>${body}</g></svg>`;

function starPath(x, y, r) {
    let d = '';
    for (let i = 0; i < 10; i++) {
        const a = (i * 36 - 90) * (Math.PI / 180);
        const q = i % 2 ? r * 0.46 : r;
        d += `${i ? 'L' : 'M'}${r1(x + q * Math.cos(a))} ${r1(y + q * Math.sin(a))}`;
    }
    return `${d}Z`;
}

const bunting = (w, y = 6, colours = ['#ff6b81', '#ffcf4d', '#4cc3ff', '#7ddf64', '#b985ff']) => {
    const flags = Math.round(w / 34);
    const step = w / flags;
    const sag = (x) => y + 22 * Math.sin((x / w) * Math.PI);
    return `<path d="M0 ${y}Q${w / 2} ${y + 44} ${w} ${y}" fill="none"/>${Array.from({ length: flags }, (_, i) => {
        const x = step * i + step / 2;
        return `<path d="M${r1(x - 11)} ${r1(sag(x - 11))}L${r1(x)} ${r1(sag(x) + 23)}L${r1(x + 11)} ${r1(sag(x + 11))}Z" fill="${colours[i % colours.length]}"/>`;
    }).join('')}`;
};

/** A two-tier birthday cake with burning candles under a line of flags. */
export function cakeArt() {
    const candle = (x, colour, i) => `<path d="M${x - 5} 62h10v26h-10z" fill="${colour}"/><path class="ca-flame" style="--i:${i}" d="M${x} 38c9 10 8 20 0 20s-9-10 0-20z" fill="#ffb638"/>`;
    return pic(340, 184, 'ca-cake', `${bunting(340, 4)}
        ${candle(136, '#4cc3ff', 0)}${candle(170, '#ff6b81', 1)}${candle(204, '#7ddf64', 2)}
        <path d="M112 128V96q0-9 9-9h98q9 0 9 9v32z" fill="#fff"/>
        <path d="M112 100V96q0-9 9-9h98q9 0 9 9v6c-8 14-19 14-24 0-6 16-18 16-24 0-6 16-18 16-24 0-6 14-18 14-26-2-4 7-12 9-18 3z" fill="#ff8fc7"/>
        <path d="M82 172v-34q0-11 11-11h154q11 0 11 11v34z" fill="#ffe3a8"/>
        <path d="M82 144v-6q0-11 11-11h154q11 0 11 11v6c-9 15-23 14-29 0-7 17-23 17-30 0-7 17-22 17-29 0-7 17-22 17-29 0-7 17-23 17-30 0-6 14-22 15-29 0z" fill="#b985ff"/>
        <path d="M60 173h220q-4 9-14 9H74q-10 0-14-9z" fill="#ffcf4d"/>`);
}

/** Three balloons on strings, for name days. */
export function balloonsArt() {
    const balloon = (x, y, s, colour, i) => `<g class="ca-balloon" style="--i:${i}"><path d="M${x} ${y + 36 * s}Q${x + (110 - x) * 0.2} ${y + 60} 110 158" fill="none" stroke-width="2"/><path d="M${x} ${y + 34 * s}c${-34 * s} ${-14 * s} ${-30 * s} ${-62 * s} 0 ${-62 * s}s${34 * s} ${48 * s} 0 ${62 * s}z" fill="${colour}"/><path d="M${x - 5} ${y + 40 * s}l5-7 5 7z" fill="${colour}"/><path d="M${x - 12 * s} ${y - 12 * s}q2-9 9-10" fill="none" stroke="#fff" stroke-width="4"/></g>`;
    return pic(220, 164, 'ca-balloons', `${balloon(58, 62, 0.95, '#4cc3ff', 0)}${balloon(162, 60, 0.95, '#ffcf4d', 1)}${balloon(110, 40, 1.1, '#ff6b81', 2)}`);
}

/** An open treasure chest, heaped with coins. */
export function chestArt() {
    const coin = (x, y) => `<ellipse cx="${x}" cy="${y}" rx="15" ry="11" fill="#ffcf4d"/><ellipse cx="${x}" cy="${y}" rx="8" ry="5" fill="none" stroke="#c97a12" stroke-width="2"/>`;
    return pic(240, 150, 'ca-chest', `<path d="M44 74 54 26q4-15 20-15h92q16 0 20 15l10 48z" fill="#8a4a1c"/><path d="M56 70 64 33q3-10 13-10h86q10 0 13 10l8 37z" fill="#5a2d10"/>
        ${coin(82, 72)}${coin(158, 72)}${coin(108, 66)}${coin(134, 66)}${coin(96, 58)}${coin(146, 58)}${coin(121, 52)}${coin(120, 74)}
        <path class="ca-glint" d="${starPath(164, 40, 11)}" fill="#fff"/><path class="ca-glint" style="--i:1" d="${starPath(74, 48, 8)}" fill="#fff"/>
        <path d="M36 80h168v52q0 12-12 12H48q-12 0-12-12z" fill="#b8692c"/><path d="M36 110h168" fill="none" opacity=".45"/>
        <path d="M58 80h18v64H58zM164 80h18v64h-18z" fill="#ffcf4d"/><path d="M106 74h28v30q-14 12-28 0z" fill="#ffcf4d"/><circle cx="120" cy="90" r="4.5" fill="${INK}"/>`);
}

/** The road to the castle, with the class's crest walking on it. `pct` is 0-100. */
export function roadArt(pct, logo = '🛡️') {
    const t = Math.max(0, Math.min(1, (Number(pct) || 0) / 100));
    // One cubic from the camp (left) to the castle gate (right).
    const [p0, p1, p2, p3] = [[30, 132], [120, 40], [190, 190], [312, 88]];
    const at = (k) => [0, 1].map((a) => ((1 - k) ** 3) * p0[a] + 3 * ((1 - k) ** 2) * k * p1[a] + 3 * (1 - k) * k * k * p2[a] + (k ** 3) * p3[a]);
    const [x, y] = at(t);
    const road = `M${p0}C${p1} ${p2} ${p3}`;
    const done = Array.from({ length: 25 }, (_, i) => at((t * i) / 24).map(r1).join(' '));
    return `<div class="ca-road">${pic(370, 172, 'ca-road__land', `
        <path d="M0 172V120q60-34 128-12t130-22 112-8v94z" fill="#a9dd7c"/><path d="M0 172v-22q90-26 180-8t190-14v44z" fill="#7ec65a"/>
        <path d="M296 88V44h12v9h9v-9h12v9h9v-9h12v44z" fill="#c9b6f2"/><path d="M316 88V72q7-9 14 0v16z" fill="#5b45a8"/><path d="M323 44V18" fill="none"/><path d="M323 19h22l-6 7 6 7h-22z" fill="#ff5a5f"/>
        <path d="${road}" fill="none" stroke-width="19"/><path d="${road}" fill="none" stroke="#ffeec6" stroke-width="13"/>
        ${t > 0.01 ? `<path d="M${done.join('L')}" fill="none" stroke="#ffb638" stroke-width="13"/>` : ''}
        <path d="${road}" fill="none" stroke="#b1773a" stroke-width="2.5" stroke-dasharray="1 9"/>
        <path d="M16 132 30 108l14 24z" fill="#ff8a5c"/><path d="M26 132l4-9 4 9z" fill="${INK}"/>`)}
        <span class="ca-road__hero" style="left:${r1((x / 370) * 100)}%;top:${r1((y / 172) * 100)}%"><i><span>${logo}</span></i></span></div>`;
}

/** One big flame with a number in it. */
export function flameArt(numberHtml) {
    return `<div class="ca-fire">${pic(170, 176, '', `
        <g class="ca-fire__body"><path d="M88 8c6 34 56 48 56 100 0 36-26 60-59 60s-59-24-59-58c0-26 16-36 20-58 12 6 18 16 20 26 16-16 24-42 22-70z" fill="#ff7a2f"/><path d="M88 66c4 20 32 30 32 60 0 22-15 36-35 36s-35-14-35-34c0-18 12-24 15-38 8 4 11 10 12 16 8-10 12-24 11-40z" fill="#ffcf4d" stroke="none"/></g>`)}<b>${numberHtml}</b></div>`;
}

/** Hills through a small window, at a moment of the day or the week. */
export function sceneArt(moment) {
    const skies = { morning: ['#ffd9a0', '#ffb38a'], afternoon: ['#7ed3ff', '#c9f0ff'], night: ['#23266b', '#5a4bb0'], monday: ['#8fd8ff', '#ffe9b8'], friday: ['#ffb3d9', '#ffe0a3'] };
    const [a, b] = skies[moment] || skies.morning;
    const id = `ca-sky-${moment}`;
    const night = moment === 'night';
    const rays = Array.from({ length: 9 }, (_, i) => `<path d="M170 ${moment === 'morning' ? 118 : 62}v-13" transform="rotate(${i * 40} 170 ${moment === 'morning' ? 118 : 62}) translate(0 -46)" stroke="#fff3c4" stroke-width="7"/>`).join('');
    const light = {
        morning: `<g class="ca-sun">${rays}</g><circle cx="170" cy="118" r="34" fill="#ffcf4d"/>`,
        afternoon: `<g class="ca-sun">${rays}</g><circle cx="170" cy="62" r="29" fill="#ffcf4d"/>`,
        night: `<path d="M186 28a34 34 0 1 0 26 52 28 28 0 0 1-26-52z" fill="#fff3c4"/>${[[60, 34, 7], [104, 62, 5], [262, 32, 6], [292, 66, 8], [36, 78, 5]].map(([x, y, r], i) => `<path class="ca-glint" style="--i:${i % 3}" d="${starPath(x, y, r)}" fill="#fff" stroke="none"/>`).join('')}`,
        monday: '<g class="ca-rocket"><path d="M170 14c16 14 20 32 17 54h-34c-3-22 1-40 17-54z" fill="#fff"/><path d="M170 14c7 6 12 13 14 21h-28c2-8 7-15 14-21z" fill="#ff5a5f"/><circle cx="170" cy="47" r="7" fill="#4cc3ff"/><path d="M153 52l-13 20 14-2M187 52l13 20-14-2" fill="#ff5a5f"/><path class="ca-flame" d="M161 70h18c1 13-4 21-9 28-5-7-10-15-9-28z" fill="#ffb638"/></g>',
        friday: bunting(340, 0)
            + [[80, 74, '#fff'], [132, 84, '#ffcf4d'], [216, 82, '#7ddf64'], [262, 70, '#fff'], [172, 70, '#4cc3ff']].map(([x, y, c], i) => `<path class="ca-glint" style="--i:${i % 3}" d="${starPath(x, y, 9)}" fill="${c}"/>`).join('')
    }[moment] || '';
    return `<div class="ca-scene">${pic(340, 150, '', `<defs><linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1"><stop stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient></defs>
        <path d="M0 0h340v150H0z" fill="url(#${id})" stroke="none"/>${light}
        <path d="M-4 154v-26q80-40 164-10t186-12v48z" fill="${night ? '#3c3a86' : '#a9dd7c'}"/><path d="M-4 154v-10q110-28 200-8t150-10v28z" fill="${night ? '#2b2a68' : '#6fbd55'}"/>
        <path d="M44 126v-19l15-13 15 13v19z" fill="${night ? '#5a4bb0' : '#fff'}"/><path d="M38 109l21-19 21 19z" fill="${night ? '#7a4fc0' : '#ff7a59'}"/><path d="M54 126v-11h10v11z" fill="${night ? '#ffcf4d' : '#8a4a1c'}"/>`)}</div>`;
}

/** A young tree that has grown with the lessons: `stage` 0 (sprout) to 3 (grand tree with stars). */
export function treeArt(stage = 0) {
    const s = Math.max(0, Math.min(3, stage));
    const crown = [
        '<path d="M110 118c-24 0-32-14-30-28 18-2 30 8 30 28zM110 108c0-20 12-30 32-28 0 18-12 28-32 28z" fill="#7ddf64"/>',
        '<circle cx="110" cy="70" r="32" fill="#7ddf64"/><circle cx="86" cy="88" r="20" fill="#5fc45a"/><circle cx="135" cy="88" r="20" fill="#5fc45a"/>',
        '<circle cx="78" cy="76" r="30" fill="#5fc45a"/><circle cx="142" cy="76" r="30" fill="#5fc45a"/><circle cx="110" cy="52" r="38" fill="#7ddf64"/>',
        '<circle cx="62" cy="80" r="32" fill="#4fae5a"/><circle cx="158" cy="80" r="32" fill="#4fae5a"/><circle cx="84" cy="50" r="34" fill="#5fc45a"/><circle cx="138" cy="50" r="34" fill="#5fc45a"/><circle cx="110" cy="72" r="36" fill="#7ddf64"/>'
    ][s];
    const fruit = s < 2 ? '' : [[84, 60], [132, 50], [112, 80], [62, 84], [158, 82]].slice(0, s === 2 ? 3 : 5)
        .map(([x, y], i) => `<path class="ca-glint" style="--i:${i % 3}" d="${starPath(x, y, 9)}" fill="#ffcf4d"/>`).join('');
    return pic(220, 160, 'ca-tree', `<path d="M20 152q90-22 180 0z" fill="#8fd06a"/><path d="M102 148q5-30 ${s ? 2 : 6}-${s ? 60 : 38}h${s ? 13 : 5}q-2 34 6 ${s ? 60 : 38}z" fill="#a5652e"/>${crown}${fruit}`);
}

/** A test paper with a quill, and the days left on it. */
export function testArt(days) {
    const label = Number(days) > 0 ? `<text x="98" y="92" stroke="none" fill="#c81e47" text-anchor="middle" font-size="62">${Number(days)}</text>` : `<path d="${starPath(98, 74, 32)}" fill="#ffcf4d"/>`;
    return pic(220, 164, 'ca-test', `<path d="M44 14h96l18 18v118H44z" fill="#fff"/><path d="M140 14v18h18" fill="#ffd9e0"/>${label}<path d="M62 112h74M62 128h54" fill="none" stroke="#c9b9d9" stroke-width="4"/>
        <g class="ca-quill"><path d="M140 138c4-46 26-84 62-104 2 40-18 82-54 104z" fill="#8fd8ff"/><path d="M136 146c12-40 30-70 58-100" fill="none"/></g>`);
}

/** Sun, cloud and hills, for when there is no live weather to show. */
export function cloudArt() {
    return pic(240, 130, 'ca-cloud', '<circle cx="150" cy="48" r="32" fill="#ffcf4d"/><g class="ca-balloon"><path d="M50 108c-30 0-32-36-4-38 0-32 44-40 56-14 18-22 56-10 50 16 30-2 32 36 2 36z" fill="#fff"/></g>');
}

/** Laurels and a ribbon to stand a hero's portrait in. */
export const LAUREL = pic(260, 170, 'ca-laurel', (() => {
    const side = [[58, 146, -52], [40, 122, -30], [32, 94, -8], [36, 66, 14], [50, 40, 34]]
        .map(([x, y, a]) => `<path transform="translate(${x} ${y}) rotate(${a})" d="M0 6c-12-8-12-24 0-34 12 10 12 26 0 34z" fill="#f3bd3c"/>`).join('');
    return `<path d="M92 160C38 150 20 90 54 28" fill="none"/>${side}<g transform="matrix(-1 0 0 1 260 0)"><path d="M92 160C38 150 20 90 54 28" fill="none"/>${side}</g>`;
})());
