/**
 * The Crystal Sky: the view above the Team Quest map, reached through the Portal.
 * Behind it hangs one painted picture of the heavens for the hour (skyScape.mjs):
 * cloud towers, far isles, the ringed world and the river of stars under the Way.
 * Before it: a sea of clouds with the Portal's light rising out of it, sky isles,
 * whales, and the Starward Way climbing past the Star Crown to the Palace.
 * Its scenery is modelled and lit like the land below (land/skySprites.mjs) and
 * arrives as pictures for `data-qw-prop` (worldPainter.js#dressProps).
 * Pure markup (no DOM): features/worldMap.js mounts it and moves between views.
 *
 * Performance: every moving piece is its own small element that only moves by
 * transform or opacity (its own compositor layer); the big pictures only drift.
 * Lite keeps the islands' slow bob and the Portal's turn, and rests the rest.
 */

import { BEYOND_MARKS, BEYOND_MAX, CROWN_AT, beyondFoot, beyondLitShare, beyondPathD, beyondPoint, beyondStones } from './starwardWay.mjs';

export const SKY_W = 1600;
export const SKY_H = 900;

const pct = (value, total) => `${((value / total) * 100).toFixed(3)}%`;
const at = (x, y) => `left:${pct(x, SKY_W)};top:${pct(y, SKY_H)}`;

const escapeHtml = (value) => String(value ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;');

/** A small seeded random, so the sky is the same on every laptop. */
function seeded(seed) {
    let s = seed >>> 0;
    return () => {
        s = (s * 1664525 + 1013904223) >>> 0;
        return s / 4294967296;
    };
}

/** Four-pointed star, `s` from its heart to a tip. */
export const starPath = (s) => {
    const k = s * 0.3;
    return `M0 ${-s}L${k} ${-k}L${s} 0L${k} ${k}L0 ${s}L${-k} ${k}L${-s} 0L${-k} ${-k}Z`;
};

const prop = (name) => `<img data-qw-prop="${name}" alt="" draggable="false" decoding="async">`;

// ── Sky islands ────────────────────────────────────────────────────────────
// Each is one picture (land/skySprites.mjs) that bobs on the compositor. x, y is the
// middle of its grassy top; `ratio` is the picture's height for its width and `top`
// how far down the picture that middle sits. `fall`: a waterfall over the edge at
// [share across, width, height] of the picture.
const ISLES = [
    { id: 'far', x: 590, y: 118, w: 112, ratio: 1.2, top: 0.48, bob: 10, delay: -6 },
    { id: 'west', x: 150, y: 668, w: 300, ratio: 1.13, top: 0.53, fall: [0.8, 0.05, 0.36], bob: 7.5, delay: -1.2 },
    { id: 'north', x: 470, y: 352, w: 168, ratio: 1.125, top: 0.52, bob: 9, delay: -4.1 },
    { id: 'low', x: 494, y: 652, w: 150, ratio: 1.2, top: 0.48, bob: 6.5, delay: -3.3 },
    { id: 'east', x: 1512, y: 448, w: 196, ratio: 1.15, top: 0.49, fall: [0.2, 0.05, 0.38], bob: 8.2, delay: -2.6 },
    { id: 'garden', x: 1420, y: 640, w: 268, ratio: 1, top: 0.46, fall: [0.56, 0.055, 0.42], bob: 7.8, delay: -5 }
];

function isleHtml(isle) {
    const height = isle.w * isle.ratio;
    const [fx, fw, fh] = isle.fall || [];
    return `<span class="tqs-isle${isle.far ? ' tqs-isle--far' : ''}" style="${at(isle.x - isle.w / 2, isle.y - height * isle.top)};width:${pct(isle.w, SKY_W)};aspect-ratio:${(1 / isle.ratio).toFixed(3)};--bob:${isle.bob}s;--delay:${isle.delay}s">
            ${isle.fall ? `<i class="tqs-fall" style="left:${fx * 100}%;top:${(isle.top + 0.03) * 100}%;width:${fw * 100}%;height:${fh * 100}%"></i>` : ''}${prop(`sky-${isle.id}`)}
        </span>`;
}

/** An isle for the pen drawing on the paper (viewBox 200 × 170, its top at y 70). */
const ISLE_INK = {
    rock: 'M8 70 C 28 64, 172 64, 192 70 L 176 92 L 150 104 L 136 128 L 112 136 L 100 166 L 88 138 L 64 128 L 52 106 L 26 94 Z',
    top: 'M8 70 C 30 52, 170 52, 192 70 C 170 80, 30 80, 8 70 Z',
    crystals: [[-40, 46], [-18, 62], [30, 40]]
};
const isleInk = () => `<path d="${ISLE_INK.rock}"/><path d="${ISLE_INK.top}"/>${ISLE_INK.crystals.map(([dx, h]) => { const cx = 100 + dx; const w = h * 0.2; return `<path d="M${cx - w} 62 L${cx - w} ${62 - h * 0.72} L${cx} ${62 - h} L${cx + w} ${62 - h * 0.72} L${cx + w} 62"/>`; }).join('')}`;

// ── Clouds ─────────────────────────────────────────────────────────────────
/** The puffs of a bank of cloud along a baseline: [cx, cy, r]. */
function cloudPuffs(seed, { y, height, count, from = -80, to = SKY_W + 80 }) {
    const rand = seeded(seed);
    const step = (to - from) / count;
    const puffs = [];
    for (let i = 0; i <= count; i++) {
        const cx = from + i * step + (rand() - 0.5) * step * 0.5;
        const r = height * (0.5 + rand() * 0.6);
        puffs.push([cx, y, r]);
        // A smaller puff on the shoulder of every other one, so the bank never looks stamped.
        if (rand() > 0.45) {
            const sr = r * (0.45 + rand() * 0.3);
            puffs.push([cx + (rand() - 0.5) * r * 1.4, y - r * (0.35 + rand() * 0.3), sr]);
        }
    }
    return puffs;
}

/** The top edge of a bank of cloud, for the ink sketch (one clean line, not every puff). */
function cloudSilhouette(seed, row) {
    const puffs = cloudPuffs(seed, row);
    const points = [];
    for (let x = 0; x <= SKY_W; x += 8) {
        let top = row.y;
        puffs.forEach(([cx, cy, r]) => {
            const dx = x - cx;
            if (Math.abs(dx) < r) top = Math.min(top, cy - Math.sqrt(r * r - dx * dx));
        });
        points.push(`${x} ${top.toFixed(1)}`);
    }
    return `M${points.join(' L')}`;
}

const CLOUD_ROWS = [
    { id: 'back', seed: 7, y: 812, height: 50, count: 16, drift: 26 },
    { id: 'mid', seed: 19, y: 852, height: 48, count: 14, drift: 18 },
    { id: 'front', seed: 31, y: 894, height: 46, count: 13, drift: 12 }
];

/**
 * Where the clouds of one row of the sea lie, in its own picture (1720 × 300;
 * the row's foot is the picture's foot): x of the middle, y of the foot, width.
 */
export function seaClouds(row) {
    const rand = seeded(41 + row * 17);
    const wide = [330, 390, 470][row] || 390;
    const step = wide * 0.36;
    const list = [];
    for (let line = 0; line < 2; line++) {
        for (let x = -wide * 0.1 + line * step * 0.5; x < 1720 + wide * 0.2; x += step * (0.85 + rand() * 0.3)) {
            const w = wide * (0.72 + rand() * 0.5) * (line ? 1.05 : 0.9);
            list.push({ x, y: 226 + line * 74 + (rand() - 0.5) * 34, w, cloud: Math.floor(rand() * 4), flip: rand() > 0.5 });
        }
    }
    return list;
}

// ── Small lives ────────────────────────────────────────────────────────────
// Sky whales that swim slowly between the isles: [x, y, width, seconds, delay].
const WHALES = [[1052, 446, 196, 26, -9], [1196, 498, 84, 21, -4]];

// Lights that let go of the cloud sea and float up: [x, y, size, seconds, delay].
const MOTES = [[180, 770, 9, 11, 0], [420, 800, 7, 14, -5], [610, 760, 10, 12, -8], [760, 800, 7, 15, -2], [930, 720, 8, 10, -6], [1090, 760, 11, 13, -10], [1260, 790, 7, 12, -3], [1400, 780, 9, 14, -7], [340, 520, 6, 13, -11], [1130, 560, 6, 15, -1]];

// A handful of brighter stars that twinkle, each its own element.
const TWINKLES = [[160, 300], [420, 90], [560, 470], [820, 60], [930, 400], [1160, 110], [1330, 200], [1530, 120], [250, 640], [1420, 560], [760, 560], [1080, 330]];

// Small crystal shards adrift between the islands: [x, y, size, hue].
const SHARDS = [[290, 250, 20, 'violet'], [404, 556, 16, 'cyan'], [770, 676, 18, 'rose'], [1250, 330, 15, 'cyan'], [1330, 500, 20, 'violet'], [1160, 420, 13, 'rose'], [640, 470, 13, 'cyan'], [770, 96, 14, 'violet'], [1130, 214, 13, 'rose'], [70, 480, 17, 'cyan']];

// ── The Way's marks ────────────────────────────────────────────────────────
// The Moonstep (110%): a crescent that sails like a boat, under its stone.
function crescentHtml() {
    const p = beyondPoint(110);
    return `<span class="tqs-moon" style="${at(p.x - 116, p.y - 176)}">${prop('sky-moon')}</span>`;
}

// The Crown's shrine (150%): the ring of columns the Star Crown floats over.
function shrineHtml() {
    const p = beyondPoint(CROWN_AT);
    return isleHtml({ id: 'shrine', x: p.x - 104, y: p.y + 58, w: 262, ratio: 1, top: 0.42, bob: 6.5, delay: -1.4 });
}

// Comet's Rest (125%): an isle whose bowl of crystals holds a fallen star.
function cometIsleHtml() {
    const p = beyondPoint(125);
    const isle = { id: 'comet', x: p.x, y: p.y + 36, w: 250, ratio: 1, top: 0.49, bob: 7, delay: -0.6 };
    return `${isleHtml(isle)}
        <span class="tqs-comet" style="${at(p.x + 70, p.y - 120)}" aria-hidden="true"><i></i></span>`;
}

// Aurora Bridge (175%): a bow of northern light the Way passes under.
function auroraBridgeHtml() {
    const p = beyondPoint(175);
    return `<span class="tqs-bridge" style="${at(p.x - 250, p.y - 158)}">${prop('sky-bridge')}</span>`;
}

// The Celestial Palace (200%): white towers under sapphire and gold at the top of the
// sky, its gate where the Way ends. The halo and ring move, the palace only bobs.
const PALACE_W = 400;
const PALACE_H = 362;
/** The palace for the pen drawing (300 × 210, its deck at y 168). */
function palaceInk() {
    const tower = (cx, top, w) => `<path d="M${cx - w} 168 L${cx - w} ${top + w * 2.4} L${cx} ${top} L${cx + w} ${top + w * 2.4} L${cx + w} 168"/>`;
    return `<path d="M10 168 C 40 160, 260 160, 290 168 L 268 186 L 230 194 L 206 204 L 150 210 L 94 204 L 70 194 L 32 186 Z"/>
        ${[[150, 0, 20], [112, 48, 14], [188, 48, 14], [82, 92, 11], [218, 92, 11]].map((t) => tower(...t)).join('')}
        <path d="M136 168 L136 146 C 136 132, 164 132, 164 146 L164 168"/><path d="${starPath(14)}" transform="translate(150 -14)"/>`;
}

function palaceHtml(lit) {
    const p = beyondPoint(BEYOND_MAX);
    return `<span class="tqs-palace${lit ? ' is-lit' : ''}" style="${at(p.x - PALACE_W / 2, p.y - PALACE_H * 0.6)};width:${pct(PALACE_W, SKY_W)}" aria-hidden="true">
            <span class="tqs-palace__halo"></span>
            ${prop('sky-palace')}
            <span class="tqs-palace__ring"><i></i><i></i><i></i><i></i><i></i><i></i></span>
        </span>`;
}

function portalFromAboveHtml(vortexSrc) {
    const foot = beyondFoot();
    return `<span class="tqs-portal" style="${at(foot.x, 828)}" aria-hidden="true">
            <span class="tqs-portal__glow"></span>
            <span class="tqs-portal__disc">${vortexSrc ? `<img src="${escapeHtml(vortexSrc)}" alt="" draggable="false" decoding="async">` : ''}</span>
        </span>
        <span class="tqs-beam" style="${at(foot.x, 900)}" aria-hidden="true"></span>`;
}

/**
 * The sky's still scenery (its parties and Way come from skyWayHtml).
 * @param {{ vortexSrc?: string, wayHtml?: string }} options  the Portal's swirl picture, the Way (skyWayHtml)
 */
export function crystalSkyHtml({ vortexSrc = '', wayHtml = '' } = {}) {
    const clouds = CLOUD_ROWS.map((row, i) => `<span class="tqs-clouds tqs-clouds--${row.id}" style="--drift:${row.drift}px" aria-hidden="true">${prop(`sky-sea-${i}`)}</span>`);
    return `
        <div class="tqs-far" aria-hidden="true">
            <img class="tqs-heavens" data-sky-heavens alt="" draggable="false" decoding="async">
            <span class="tqs-glow tqs-glow--crown" style="${at(beyondPoint(CROWN_AT).x - 92, beyondPoint(CROWN_AT).y - 10)}"></span>
            <span class="tqs-glow tqs-glow--palace" style="${at(beyondPoint(BEYOND_MAX).x, beyondPoint(BEYOND_MAX).y - 60)}"></span>
            <span class="tqs-aurora">${prop('sky-aurora')}</span>
            ${TWINKLES.map(([x, y], i) => `<span class="tqs-twinkle" style="${at(x, y)};--i:${i}"></span>`).join('')}
            <span class="tqs-shooting" aria-hidden="true"></span>
        </div>
        <div class="tqs-mid" aria-hidden="true">
            ${WHALES.map(([x, y, w, time, delay]) => `<span class="tqs-whale" style="${at(x - w / 2, y - w * 0.31)};width:${pct(w, SKY_W)};--bob:${time}s;--delay:${delay}s">${prop('sky-whale')}</span>`).join('')}
            ${ISLES.map(isleHtml).join('')}
            ${shrineHtml()}
            ${SHARDS.map(([x, y, size, hue], i) => `<span class="tqs-shard tqs-shard--${hue}" style="${at(x, y)};width:${pct(size, SKY_W)};--i:${i}">${prop(`sky-shard-${hue}`)}</span>`).join('')}
            ${crescentHtml()}
            ${cometIsleHtml()}
            ${auroraBridgeHtml()}
        </div>
        <div class="tqs-way-slot" data-sky-way>${wayHtml}</div>
        <div class="tqs-near" aria-hidden="true">
            ${MOTES.map(([x, y, size, time, delay]) => `<i class="tqs-mote" style="${at(x, y)};width:${pct(size, SKY_W)};--bob:${time}s;--delay:${delay}s"></i>`).join('')}
            <span class="tqs-haze"></span>
            ${clouds.slice(0, 2).join('')}
            ${clouds[2]}
            <span class="tqs-blush"></span>
            ${portalFromAboveHtml(vortexSrc)}
        </div>`;
}

// Where each named stone's banner sits, from its stone.
const MARK_OFFSETS = { moonstep: [0, 62], comet: [0, 58], crown: [-104, 132], aurora: [0, 62], palace: [0, 92] };

/**
 * The Starward Way for this month: its stones lit as far as the furthest party,
 * the named stones' banners, and the Star Crown.
 * @param {number} furthest  the furthest reach (% of goal) of a party through the Portal
 */
export function skyWayHtml(furthest = 0) {
    const lit = beyondLitShare(furthest);
    const stones = beyondStones(furthest);
    const lead = [...stones].reverse().find((stone) => stone.lit) || null;
    const d = beyondPathD({ fromStart: true });
    const crown = stones.find((stone) => stone.kind === 'crown');
    const palace = stones[stones.length - 1];
    const stoneSvg = stones.map((stone) => {
        const size = stone.kind === 'stone' ? 10 : stone.kind === 'knot' ? 15 : 18;
        return `<g class="tqs-stone tqs-stone--${stone.kind}${stone.lit ? ' is-lit' : ''}" transform="translate(${stone.x} ${stone.y})">
                <circle class="tqs-stone__halo" r="${size * 2.3}"/>
                <image class="tqs-stone__star" data-qw-prop="sky-stone${stone.lit ? '-lit' : ''}" x="${-size * 1.6}" y="${-size * 1.43}" width="${size * 3.2}" height="${size * 2.86}"/>
            </g>`;
    }).join('');
    // The Star Crown floats beside its stone (the Way climbs on past it).
    const crownHtml = `<span class="tqs-crown${crown.lit ? ' is-lit' : ''}" style="${at(crown.x - 104 - 56, crown.y - 72)}" aria-hidden="true">${prop('sky-crown')}</span>`;
    const banners = BEYOND_MARKS.map((mark) => {
        const p = beyondPoint(mark.at);
        const reached = furthest >= mark.at;
        const [dx, dy] = MARK_OFFSETS[mark.id] || [0, 54];
        return `<span class="tqs-mark tqs-mark--${mark.id}${reached ? ' is-reached' : ''}" style="${at(p.x + dx, p.y + dy)}">
                <i class="fas ${mark.icon}" aria-hidden="true"></i>
                <span>${escapeHtml(mark.label)}</span><b>${mark.at}%</b>
            </span>`;
    }).join('');
    const foot = beyondPoint(100);
    return `
        <svg class="tqs-way" viewBox="0 0 ${SKY_W} ${SKY_H}" preserveAspectRatio="xMidYMid meet" aria-hidden="true">
            <defs>
                <radialGradient id="tqs-halo"><stop offset="0" stop-color="#fff7d6" stop-opacity=".95"/><stop offset=".35" stop-color="#ffd978" stop-opacity=".55"/><stop offset="1" stop-color="#ffb84d" stop-opacity="0"/></radialGradient>
            </defs>
            <path class="tqs-way__mist" d="${d}"/>
            <path class="tqs-way__shade" d="${d}"/>
            <path class="tqs-way__trail" d="${d}"/>
            ${lit > 0 ? `<path class="tqs-way__glow" d="${d}" pathLength="100" style="stroke-dasharray:${(lit * 100).toFixed(2)} 100"/>
            <path class="tqs-way__gold" d="${d}" pathLength="100" style="stroke-dasharray:${(lit * 100).toFixed(2)} 100"/>
            <path class="tqs-way__lit" d="${d}" pathLength="100" style="stroke-dasharray:${(lit * 100).toFixed(2)} 100"/>` : ''}
            ${stoneSvg}
        </svg>
        ${crownHtml}
        ${palaceHtml(palace.lit)}
        ${lead ? `<span class="tqs-lead" style="${at(lead.x, lead.y)}" aria-hidden="true"></span>` : ''}
        <span class="tqs-mark tqs-mark--portal" style="${at(foot.x - 200, 772)}"><i class="fas fa-dungeon" aria-hidden="true"></i><span>The Crystal Portal</span><b>100%</b></span>
        ${banners}`;
}

/** The ink sketch of the sky: what the paper shows while it unrolls, before the colours bloom in. */
export function crystalSkyInkSvg() {
    const isles = ISLES.map((isle) => `<g transform="translate(${isle.x - isle.w * 0.42} ${isle.y - isle.w * 0.294}) scale(${(isle.w * 0.84) / 200})">${isleInk()}</g>`).join('');
    const comet = beyondPoint(125);
    const cometIsle = `<g transform="translate(${comet.x - 105} ${comet.y + 36 - 73.5}) scale(1.05)">${isleInk()}</g>`;
    const moon = beyondPoint(110);
    const crown = beyondPoint(CROWN_AT);
    const palace = beyondPoint(BEYOND_MAX);
    const bridge = beyondPoint(175);
    const rand = seeded(99);
    let stars = '';
    for (let i = 0; i < 26; i++) {
        const x = rand() * SKY_W;
        const y = rand() * 600;
        stars += `<path d="${starPath(3 + rand() * 4)}" transform="translate(${x.toFixed(0)} ${y.toFixed(0)})"/>`;
    }
    const clouds = CLOUD_ROWS.map((row) => `<path d="${cloudSilhouette(row.seed, row)} V${SKY_H} H0 Z"/>`).join('');
    return `<svg class="tq-living-map__ink-sky" viewBox="0 0 ${SKY_W} ${SKY_H}" preserveAspectRatio="none" aria-hidden="true">
            <g fill="none" stroke="#6b4a2b" stroke-width="2.2" stroke-linejoin="round" stroke-linecap="round" opacity=".62">
                ${isles}${cometIsle}
                <path transform="translate(${moon.x - 70} ${moon.y - 10})" d="M8 14 C 30 66, 110 66, 132 14 C 104 44, 36 44, 8 14 Z"/>
                <path d="${beyondPathD({ fromStart: true })}" stroke-dasharray="2 12" stroke-width="3"/>
                <path transform="translate(${crown.x - 92} ${crown.y + 14})" d="M-34 0 L-36 -32 L-17 -14 L0 -46 L17 -14 L36 -32 L34 0 Z"/>
                <path transform="translate(${bridge.x - 150} ${bridge.y - 96})" d="M14 104 C 50 6, 250 6, 286 104 M34 104 C 66 26, 234 26, 266 104"/>
                <g transform="translate(${palace.x - 132} ${palace.y - 140}) scale(0.88)">${palaceInk()}</g>
                <g stroke-width="1.6">${stars}</g>
                <g fill="#efe3c3" stroke-width="2">${clouds}</g>
            </g>
        </svg>`;
}
