// ui/modals/heroDuelsArt.mjs — the painted storybook pictures of Hero Duels: the arena behind the game
// (a dusk sky, a castle, stands full of a cheering crowd, team banners, a sunlit sand ring) and the small
// emblems the game uses (the crest, crossed swords, a crown, a laurel, the trophy, team shields).
//
// Everything is lightweight inline SVG using layered gradients, soft shading, and delicate tinted rims
// (no thick comic-ink outlines and no SVG filters/blurs). The arena is split into layers so only small,
// separate pieces move (the front row of the crowd, clouds, stars, bunting): each layer is painted once
// and the animations are transform/opacity only, kind to weak classroom laptops.
import { teamIconGroup } from '../teamIcons.mjs';

const W = 1600;

/** A quick repeatable "random" number in [0, 1) for item `i` (the crowd looks the same every time). */
const rnd = (i, salt = 1) => {
    const x = Math.sin(i * 127.1 + salt * 311.7) * 43758.5453;
    return x - Math.floor(x);
};

/** y of a stands curve at x: a bowl that is lowest in the middle (the far side of the ring). */
function curveY(x, ends, middle) {
    const t = (x + 20) / (W + 40);
    return (1 - t) * (1 - t) * ends + 2 * t * (1 - t) * middle + t * t * ends;
}
// A quadratic through the ends and the middle point: control = 2·middle − ends.
const bowl = (ends, middle) => `M-20 ${ends} Q ${W / 2} ${2 * middle - ends} ${W + 20} ${ends}`;
const bowlY = (x, ends, middle) => curveY(x, ends, 2 * middle - ends);

const SKINS = ['#fbd9b8', '#eab68c', '#c98d60', '#8f5c3c', '#f3c9a1', '#6b4228'];
const SHIRTS = ['#e6656c', '#f2b83f', '#2ec48f', '#5298ec', '#9b7ef5', '#eb6ca9', '#ef8a41', '#28bfb0', '#eec12d', '#7582ee'];
const HAIRS = ['#442918', '#221b2c', '#d89d3a', '#a8421d', '#6b4423', '#36334a'];

/** One cheering fan, standing with their feet on (x, y). Painted fills without thick ink outlines. */
function fan(x, y, s, i, { arms = false, flag = '' } = {}) {
    const skin = SKINS[Math.floor(rnd(i, 2) * SKINS.length)];
    const shirt = SHIRTS[Math.floor(rnd(i, 3) * SHIRTS.length)];
    const hair = HAIRS[Math.floor(rnd(i, 4) * HAIRS.length)];
    const hairStyle = Math.floor(rnd(i, 5) * 4);
    const hairPath = [
        'M-15 -2 C-15 -20 15 -20 15 -2 C 8 -9 -8 -9 -15 -2Z',
        'M-16 2 C-18 -22 18 -22 16 2 L 12 -4 L 6 -8 L 0 -4 L -6 -8 L -12 -4Z',
        'M-15 -2 C-15 -20 15 -20 15 -2 C 10 -6 -10 -6 -15 -2Z M-17 -2 C-22 6 -18 14 -13 12Z M17 -2 C22 6 18 14 13 12Z',
        'M-14 -6 C-12 -22 12 -22 14 -6 C 6 -12 -6 -12 -14 -6Z M-4 -17 C-2 -26 6 -26 4 -17Z'
    ][hairStyle];
    const mouth = rnd(i, 6) > 0.45
        ? `<path d="M-4.6 5.2 Q0 10.2 4.6 5.2" fill="none" stroke="rgba(64,30,24,0.68)" stroke-width="${(1.8 / s).toFixed(2)}" stroke-linecap="round"/>`
        : '<ellipse cx="0" cy="6" rx="3" ry="3.6" fill="#4b2320" opacity="0.72"/>';
    const armsHtml = arms
        ? `<path d="M-12 -38 L-23 -63 M12 -38 L23 -63" fill="none" stroke="${shirt}" stroke-width="${(6.5 / s).toFixed(2)}" stroke-linecap="round"/>
           <circle cx="-23" cy="-64" r="4.5" fill="${skin}"/><circle cx="23" cy="-64" r="4.5" fill="${skin}"/>`
        : '';
    const flagHtml = flag
        ? `<path d="M15 -34 L15 -92" fill="none" stroke="#6f4321" stroke-width="${(2.6 / s).toFixed(2)}" stroke-linecap="round"/>
           <path d="M15 -92 L48 -82 L15 -70Z" style="fill:${flag}"/>
           <path d="M15 -92 L39 -85 L15 -81Z" fill="#fff" opacity="0.22"/>`
        : '';
    return `<g transform="translate(${x.toFixed(1)} ${y.toFixed(1)}) scale(${s})">
        ${flagHtml}${armsHtml}
        <path d="M-17 0 L-17 -30 C-17 -44 17 -44 17 -30 L17 0Z" fill="${shirt}"/>
        <path d="M-15 -30 C-15 -40 4 -42 12 -34 L12 0 L-15 0Z" fill="#fff" opacity="0.12"/>
        <path d="M3 -41 C12 -39 17 -34 17 -26 L17 0 L4 0Z" fill="#1b1236" opacity="0.14"/>
        <g transform="translate(0 -52)">
            <circle r="15" fill="${skin}"/>
            <path d="M4 -14 A15 15 0 0 1 4 14 A12 14 0 0 0 4 -14Z" fill="#3a1c14" opacity="0.12"/>
            <path d="${hairPath}" fill="${hair}"/>
            <circle cx="-5" cy="-1" r="1.9" fill="#2c1d3d" opacity="0.88"/><circle cx="5" cy="-1" r="1.9" fill="#2c1d3d" opacity="0.88"/>
            <circle cx="-9" cy="4" r="2.6" fill="#f497c1" opacity="0.55"/><circle cx="9" cy="4" r="2.6" fill="#f497c1" opacity="0.55"/>
            ${mouth}
        </g>
    </g>`;
}

/** A row of fans along a stands curve. */
function crowdRow({ ends, middle, step, scale, salt, waving = 0, flags = [] }) {
    const out = [];
    let k = 0;
    for (let x = -30 + rnd(salt, 9) * step; x < W + 40; x += step * (0.85 + rnd(k, salt) * 0.3), k += 1) {
        const i = salt * 100 + k;
        const y = bowlY(x, ends, middle) + 4;
        const roll = rnd(i, 7);
        const flag = flags.length && roll > 1 - 0.22 ? `var(--b${Math.floor(rnd(i, 8) * flags.length)})` : '';
        out.push(fan(x, y, scale * (0.94 + rnd(i, 10) * 0.12), i, { arms: !flag && roll < waving, flag }));
    }
    return out.join('');
}

const STARS_FAR = Array.from({ length: 46 }, (_, i) => {
    const x = rnd(i, 21) * W;
    const y = rnd(i, 22) * 330;
    const r = 1 + rnd(i, 23) * 1.8;
    return `<circle cx="${x.toFixed(0)}" cy="${y.toFixed(0)}" r="${r.toFixed(1)}" fill="#fff8ea" opacity="${(0.32 + rnd(i, 24) * 0.5).toFixed(2)}"/>`;
}).join('');

/** The far layer: dusk sky, luminous moon, twilight hills, castle, upper stands and back row of fans. */
function farLayer() {
    const tower = (x, w, h, roof, flag) => {
        const top = 420 - h;
        const left = x - w / 2;
        const courses = [];
        for (let sy = top + 24; sy < 440; sy += 24) {
            courses.push(`<line x1="${left + 2}" y1="${sy}" x2="${left + w - 2}" y2="${sy}" stroke="#23164a" stroke-opacity="0.24" stroke-width="1"/>`);
        }
        return `<g>
            <rect x="${left}" y="${top}" width="${w}" height="${h + 60}" fill="url(#hdTowerStone)"/>
            ${courses.join('')}
            <rect x="${left}" y="${top}" width="${w * 0.34}" height="${h + 60}" fill="#dfd4ff" opacity="0.16"/>
            <rect x="${left + w * 0.56}" y="${top}" width="${w * 0.44}" height="${h + 60}" fill="#140c2e" opacity="0.26"/>
            <rect x="${left - 3}" y="${top}" width="${w + 6}" height="8" rx="2" fill="url(#hdTrimGold)" opacity="0.58"/>
            <path d="M${left - 9} ${top} L${x} ${top - roof} L${x + w / 2 + 9} ${top}Z" fill="url(#hdRoof)"/>
            <path d="M${left - 9} ${top} L${x} ${top - roof} L${x - 2} ${top}Z" fill="#e9d5ff" opacity="0.26"/>
            <path d="M${x} ${top - roof} L${x + 2} ${top} L${x + w / 2 + 9} ${top}Z" fill="#1e1042" opacity="0.24"/>
            <line x1="${x}" y1="${top - roof}" x2="${x}" y2="${top - roof + 1}" stroke="#fef3c7" stroke-width="1"/>
            <path d="M${x} ${top - roof} L${x - 2} ${top - 2}" stroke="#f3e8ff" stroke-width="1.3" opacity="0.32"/>
            <path d="M${x} ${top - roof} L${x} ${top - roof - 36}" stroke="#fde68a" stroke-width="2.2" stroke-opacity="0.72"/>
            <circle cx="${x}" cy="${top - roof - 2}" r="4.5" fill="url(#hdTrimGold)"/>
            <circle cx="${x - 1.2}" cy="${top - roof - 3.2}" r="1.4" fill="#fffbeb" opacity="0.85"/>
            <circle cx="${x}" cy="${top - roof - 37}" r="2.8" fill="#fcd34d"/>
            <path d="M${x} ${top - roof - 34} L${x + 32} ${top - roof - 24} L${x} ${top - roof - 15}Z" style="fill:${flag}"/>
            <path d="M${x} ${top - roof - 34} L${x + 22} ${top - roof - 27} L${x} ${top - roof - 24}Z" fill="#fff" opacity="0.22"/>
            <path d="M${x - 14} ${top + 28} a14 14 0 0 1 28 0 v20 h-28Z" fill="#fbbf24" opacity="0.22"/>
            <path d="M${x - 10} ${top + 29} a10 10 0 0 1 20 0 v17 h-20Z" fill="#fde68a" opacity="0.42"/>
            <path d="M${x - 7} ${top + 31} a7 7 0 0 1 14 0 v14 h-14Z" fill="#fef3a6"/>
            <rect x="${x - 9}" y="${top + 45}" width="18" height="3" rx="1" fill="#c4b5fd" opacity="0.35"/>
            <path d="M${x - 7} ${top + 84} a7 7 0 0 1 14 0 v12 h-14Z" fill="#fde68a" opacity="0.18"/>
            <path d="M${x - 4.5} ${top + 85.5} a4.5 4.5 0 0 1 9 0 v9.5 h-9Z" fill="#fef08a" opacity="0.82"/>
        </g>`;
    };
    const merlons = (x0, x1, y) => {
        let d = '';
        for (let x = x0; x < x1; x += 28) {
            d += `<rect x="${x}" y="${y - 16}" width="16" height="18" rx="1.5" fill="#4f3793"/>`;
            d += `<rect x="${x}" y="${y - 16}" width="16" height="3.2" rx="1" fill="#c4b5fd" opacity="0.42"/>`;
        }
        return d;
    };
    return `<svg class="hd-world__layer" viewBox="0 0 1600 900" preserveAspectRatio="xMidYMax slice" aria-hidden="true" focusable="false">
        <defs>
            <linearGradient id="hdSky" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0" stop-color="#120c33"/><stop offset="0.28" stop-color="#281a61"/>
                <stop offset="0.5" stop-color="#5d3287"/><stop offset="0.69" stop-color="#b55d86"/>
                <stop offset="0.83" stop-color="#e98e77"/><stop offset="0.96" stop-color="#fbd294"/>
            </linearGradient>
            <radialGradient id="hdHorizonGlow" cx="0.5" cy="0.58" r="0.56">
                <stop offset="0" stop-color="#ffd591" stop-opacity="0.34"/>
                <stop offset="0.55" stop-color="#d86f8c" stop-opacity="0.14"/>
                <stop offset="1" stop-color="#281a61" stop-opacity="0"/>
            </radialGradient>
            <linearGradient id="hdTowerStone" x1="0" y1="0" x2="1" y2="0">
                <stop offset="0" stop-color="#6d50ba"/><stop offset="0.42" stop-color="#503794"/><stop offset="1" stop-color="#301e63"/>
            </linearGradient>
            <linearGradient id="hdRoof" x1="0" y1="0" x2="1" y2="0.4">
                <stop offset="0" stop-color="#a855f7"/><stop offset="0.48" stop-color="#7c3aed"/><stop offset="1" stop-color="#4c1d95"/>
            </linearGradient>
            <linearGradient id="hdTrimGold" x1="0" y1="0" x2="1" y2="0">
                <stop offset="0" stop-color="#fef08a"/><stop offset="0.45" stop-color="#f59e0b"/><stop offset="1" stop-color="#92400e"/>
            </linearGradient>
            <linearGradient id="hdHillFar" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0" stop-color="#5c3b96"/><stop offset="1" stop-color="#38236e"/>
            </linearGradient>
            <linearGradient id="hdHill" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0" stop-color="#3f277a"/><stop offset="1" stop-color="#23164d"/>
            </linearGradient>
            <linearGradient id="hdStoneFar" x1="0" y1="0" x2="1" y2="0">
                <stop offset="0" stop-color="#3c2676"/><stop offset="0.24" stop-color="#6246a8"/><stop offset="0.5" stop-color="#7a59c4"/>
                <stop offset="0.76" stop-color="#6246a8"/><stop offset="1" stop-color="#38226e"/>
            </linearGradient>
            <linearGradient id="hdStoneMid" x1="0" y1="0" x2="1" y2="0">
                <stop offset="0" stop-color="#2d1c5c"/><stop offset="0.22" stop-color="#4f3591"/><stop offset="0.5" stop-color="#694ab3"/>
                <stop offset="0.78" stop-color="#4f3591"/><stop offset="1" stop-color="#2a1957"/>
            </linearGradient>
            <radialGradient id="hdMoonGlow">
                <stop offset="0" stop-color="#fff8d6" stop-opacity="0.62"/>
                <stop offset="0.32" stop-color="#fde4a1" stop-opacity="0.28"/>
                <stop offset="0.65" stop-color="#d89bc4" stop-opacity="0.1"/>
                <stop offset="1" stop-color="#fff4cf" stop-opacity="0"/>
            </radialGradient>
            <radialGradient id="hdMoonBody" cx="0.34" cy="0.3" r="0.74">
                <stop offset="0" stop-color="#fffef6"/><stop offset="0.52" stop-color="#fde8b0"/><stop offset="0.86" stop-color="#e3b868"/><stop offset="1" stop-color="#c9954c"/>
            </radialGradient>
        </defs>
        <rect width="1600" height="900" fill="url(#hdSky)"/>
        <rect width="1600" height="620" fill="url(#hdHorizonGlow)"/>
        ${STARS_FAR}
        <circle cx="1318" cy="128" r="210" fill="url(#hdMoonGlow)"/>
        <g transform="translate(1318 128)">
            <circle r="57" fill="url(#hdMoonBody)"/>
            <path d="M-38 -36 A56 56 0 0 1 38 -36 A62 46 0 0 0 -38 -36Z" fill="#fffef6" opacity="0.5"/>
            <path d="M22 -48 A57 57 0 0 1 22 48 A44 54 0 0 0 22 -48Z" fill="#a87534" opacity="0.16"/>
            <circle cx="-18" cy="-14" r="11" fill="#cfa257" opacity="0.3"/>
            <circle cx="-19.5" cy="-15.5" r="9.5" fill="#fff6da" opacity="0.12"/>
            <circle cx="16" cy="12" r="7.5" fill="#cfa257" opacity="0.28"/>
            <circle cx="-6" cy="24" r="5.5" fill="#cfa257" opacity="0.26"/>
            <circle cx="4" cy="-22" r="4" fill="#cfa257" opacity="0.22"/>
        </g>
        <path d="M0 390 C 210 315 390 365 560 322 S 860 285 1120 330 S 1400 295 1600 350 V900 H0Z" fill="url(#hdHillFar)" opacity="0.72"/>
        <path d="M0 420 C 180 350 330 380 470 360 S 760 300 980 350 S 1350 320 1600 380 V900 H0Z" fill="url(#hdHill)"/>
        <g>
            <rect x="640" y="300" width="320" height="160" fill="url(#hdTowerStone)"/>
            <line x1="640" y1="330" x2="960" y2="330" stroke="#221547" stroke-opacity="0.24" stroke-width="1"/>
            <line x1="640" y1="358" x2="960" y2="358" stroke="#221547" stroke-opacity="0.24" stroke-width="1"/>
            <rect x="640" y="300" width="320" height="6" fill="url(#hdTrimGold)" opacity="0.34"/>
            ${merlons(636, 960, 300)}
            ${tower(612, 74, 190, 70, 'var(--b0)')}
            ${tower(988, 74, 190, 70, 'var(--b1)')}
            ${tower(800, 92, 250, 92, '#fcd34d')}
            <path d="M766 460 L766 398 a34 34 0 0 1 68 0 L834 460Z" fill="#fde68a" opacity="0.16"/>
            <path d="M770 460 L770 400 a30 30 0 0 1 60 0 L830 460Z" fill="#1b113c"/>
            <path d="M770 400 a30 30 0 0 1 60 0" fill="none" stroke="#c4b5fd" stroke-width="2" opacity="0.32"/>
            <ellipse cx="800" cy="448" rx="22" ry="12" fill="#f59e0b" opacity="0.22"/>
        </g>
        <path d="${bowl(250, 410)} V900 H-20Z" fill="url(#hdStoneFar)"/>
        <path d="${bowl(250, 410)}" fill="none" stroke="#dcd0ff" stroke-width="2.2" opacity="0.38"/>
        <path d="${bowl(268, 428)}" fill="none" stroke="#1e1242" stroke-width="1.5" opacity="0.22"/>
        <path d="${bowl(286, 444)}" fill="none" stroke="#24164f" stroke-width="2.5" opacity="0.45"/>
        ${crowdRow({ ends: 336, middle: 488, step: 50, scale: 0.78, salt: 3, waving: 0.18, flags: [0, 1, 2, 3] })}
        <path d="${bowl(330, 484)} V900 H-20Z" fill="url(#hdStoneMid)"/>
        <path d="${bowl(330, 484)}" fill="none" stroke="#dcd0ff" stroke-width="2" opacity="0.34"/>
        <path d="${bowl(348, 502)}" fill="none" stroke="#1e1242" stroke-width="1.6" opacity="0.24"/>
        ${archRow(330, 484, 360, 516)}
    </svg>`;
}

/** Soft recessed arches under a tier of seats. */
function archRow(ends, middle, ends2, middle2) {
    let out = '';
    for (let x = 30; x < W; x += 92) {
        const y = bowlY(x, ends, middle) + 14;
        const y2 = bowlY(x, ends2, middle2);
        const h = Math.max(18, y2 - y + 14);
        out += `<path d="M${x - 16} ${(y + h).toFixed(0)} L${x - 16} ${(y + 12).toFixed(0)} a16 16 0 0 1 32 0 L${x + 16} ${(y + h).toFixed(0)}Z" fill="#261952" opacity="0.82"/>`;
        out += `<path d="M${x - 16} ${(y + 12).toFixed(0)} a16 16 0 0 1 32 0" fill="none" stroke="#a78bfa" stroke-width="1.4" opacity="0.22"/>`;
    }
    return out;
}

/** The front row of fans: its own layer so it can bob and jump when the class cheers. */
function crowdLayer() {
    return `<svg class="hd-world__layer hd-world__crowd" viewBox="0 0 1600 900" preserveAspectRatio="xMidYMax slice" aria-hidden="true" focusable="false">
        ${crowdRow({ ends: 404, middle: 566, step: 64, scale: 0.98, salt: 7, waving: 0.32, flags: [0, 1, 2, 3] })}
    </svg>`;
}

/** The near layer: the front wall with team banners and the royal box, then the warm sand ring. */
function nearLayer(banners) {
    const flagAt = [180, 420, 1180, 1420, 300, 1300];
    const hangs = banners.slice(0, 4).map((b, i) => {
        const x = flagAt[i];
        const y = bowlY(x, 400, 562) + 4;
        return `<g transform="translate(${x} ${y.toFixed(0)})">
            <path d="M-40 14 L40 14 L40 128 L0 104 L-40 128Z" fill="#170d33" opacity="0.34"/>
            <rect x="-48" y="-6" width="96" height="12" rx="6" fill="url(#hdRod)"/>
            <rect x="-42" y="-4" width="84" height="3" rx="1.5" fill="#fffbeb" opacity="0.58"/>
            <circle cx="-48" cy="0" r="7.5" fill="url(#hdRod)"/>
            <circle cx="-49.5" cy="-2" r="2.2" fill="#fffbeb" opacity="0.72"/>
            <circle cx="48" cy="0" r="7.5" fill="url(#hdRod)"/>
            <circle cx="46.5" cy="-2" r="2.2" fill="#fffbeb" opacity="0.72"/>
            <path d="M-40 6 L40 6 L40 120 L0 96 L-40 120Z" style="fill:var(--b${i})" stroke="rgba(255,236,178,0.48)" stroke-width="1.6"/>
            <path d="M-40 6 L0 6 L0 96 L-40 120Z" fill="#fff" opacity="0.14"/>
            <path d="M0 6 L40 6 L40 120 L0 96Z" fill="#170d33" opacity="0.18"/>
            <path d="M-32 13 L32 13 L32 106 L0 86 L-32 106Z" fill="none" stroke="rgba(255,232,162,0.52)" stroke-width="1.5"/>
            <path d="M-30 14 L30 14 L30 104 L0 84 L-30 104Z" fill="#fff" opacity="0.09"/>
            ${teamIconGroup(b.emoji, { x: -25, y: 21, size: 50 }) || `<text x="0" y="66" text-anchor="middle" font-size="44">${b.emoji}</text>`}
        </g>`;
    }).join('');
    const boxY = bowlY(690, 400, 562);
    const box = `<g>
        <path d="M690 ${boxY - 70} L910 ${boxY - 70} L930 ${boxY - 30} L670 ${boxY - 30}Z" fill="url(#hdCanopy)"/>
        <path d="M726 ${boxY - 70} L750 ${boxY - 70} L734 ${boxY - 30} L702 ${boxY - 30}Z" fill="#fff" opacity="0.16"/>
        <path d="M800 ${boxY - 70} L828 ${boxY - 70} L828 ${boxY - 30} L800 ${boxY - 30}Z" fill="#fff" opacity="0.14"/>
        <path d="M858 ${boxY - 70} L884 ${boxY - 70} L896 ${boxY - 30} L868 ${boxY - 30}Z" fill="#1f0915" opacity="0.14"/>
        <path d="M670 ${boxY - 30} q 21.6 22 43.3 0 q 21.6 22 43.3 0 q 21.6 22 43.3 0 q 21.6 22 43.3 0 q 21.6 22 43.3 0 q 21.6 22 43.3 0" fill="url(#hdRod)" stroke="rgba(146,64,14,0.34)" stroke-width="1.2"/>
        <path d="M800 ${boxY - 98} L800 ${boxY - 70}" stroke="#fde68a" stroke-width="3.2" stroke-linecap="round"/>
        <path d="M790 ${boxY - 118} L800 ${boxY - 136} L810 ${boxY - 118} L824 ${boxY - 130} L820 ${boxY - 98} L780 ${boxY - 98} L776 ${boxY - 130}Z" fill="url(#hdRod)" stroke="rgba(146,64,14,0.38)" stroke-width="1.2"/>
        <circle cx="800" cy="${boxY - 107}" r="3.4" fill="#e11d48"/><circle cx="799" cy="${boxY - 108}" r="1.1" fill="#fecdd3"/>
        <circle cx="788" cy="${boxY - 107}" r="2.6" fill="#0ea5e9"/><circle cx="812" cy="${boxY - 107}" r="2.6" fill="#22c55e"/>
    </g>`;
    let stones = '';
    for (let x = 0; x < W; x += 120) {
        const y = bowlY(x + 60, 470, 632);
        stones += `<path d="M${x} ${(y + 18).toFixed(0)} h120 M${x + 60} ${(y + 18).toFixed(0)} v40" stroke="#2c195c" stroke-width="2" fill="none" opacity="0.3"/>`;
    }
    return `<svg class="hd-world__layer" viewBox="0 0 1600 900" preserveAspectRatio="xMidYMax slice" aria-hidden="true" focusable="false">
        <defs>
            <radialGradient id="hdSand" cx="0.5" cy="0.18" r="0.84"><stop offset="0" stop-color="#fff6da"/><stop offset="0.46" stop-color="#f3cb80"/><stop offset="0.82" stop-color="#dc9e54"/><stop offset="1" stop-color="#c4813d"/></radialGradient>
            <linearGradient id="hdWallNear" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#3a2570"/><stop offset="0.22" stop-color="#5a3da0"/><stop offset="0.5" stop-color="#7656c4"/><stop offset="0.78" stop-color="#5a3da0"/><stop offset="1" stop-color="#362169"/></linearGradient>
            <linearGradient id="hdRod" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fef3c7"/><stop offset="0.48" stop-color="#f59e0b"/><stop offset="1" stop-color="#a84e0a"/></linearGradient>
            <linearGradient id="hdCanopy" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#e8495d"/><stop offset="0.55" stop-color="#c4243a"/><stop offset="1" stop-color="#8b1727"/></linearGradient>
        </defs>
        <path d="${bowl(400, 562)} V900 H-20Z" fill="url(#hdWallNear)"/>
        <path d="${bowl(400, 562)}" fill="none" stroke="#e4dbff" stroke-width="2.2" opacity="0.42"/>
        <path d="${bowl(413, 575)}" fill="none" stroke="#fef08a" stroke-width="2.2" opacity="0.72"/>
        <path d="${bowl(416, 578)}" fill="none" stroke="#f59e0b" stroke-width="4.5" opacity="0.86"/>
        <path d="${bowl(421, 583)}" fill="none" stroke="#22124d" stroke-width="2.4" opacity="0.34"/>
        ${stones}
        ${hangs}
        ${box}
        <path d="${bowl(520, 676)} V900 H-20Z" fill="url(#hdSand)"/>
        <path d="${bowl(520, 676)}" fill="none" stroke="#7c4a1d" stroke-width="5" opacity="0.28"/>
        <path d="${bowl(523, 679)}" fill="none" stroke="#fff9e6" stroke-width="2" opacity="0.52"/>
        <path d="M200 800 q30 -8 60 0 M1260 760 q30 -8 60 0 M520 860 q26 -7 52 0 M1050 850 q26 -7 52 0 M380 720 q22 -6 44 0 M1180 690 q22 -6 44 0" stroke="#bf7e38" stroke-width="3.2" fill="none" stroke-linecap="round" opacity="0.45"/>
        <ellipse cx="800" cy="900" rx="560" ry="150" fill="none" stroke="#fff9ea" stroke-width="4.5" stroke-dasharray="26 22" opacity="0.54"/>
    </svg>`;
}

/** The bunting across the top of the arena (sways a little). */
function buntingHtml() {
    const flags = [];
    // Only across the middle, between the title and the buttons, so it never runs behind them.
    const n = 11;
    const x0 = 520;
    const span = W - 2 * x0;
    for (let i = 0; i < n; i++) {
        const x = x0 + 20 + (i * (span - 40)) / (n - 1);
        const t = (x - x0) / span;
        const y = 4 * 46 * t * (1 - t);
        const slope = (4 * 46 * (1 - 2 * t)) / span;
        const angle = (Math.atan(slope) * 180) / Math.PI;
        flags.push(`<g transform="translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${angle.toFixed(1)})">
            <path d="M-20 0 L20 0 L0 40Z" style="fill:var(--b${i % 4})" stroke="rgba(255,244,210,0.45)" stroke-width="1.1"/>
            <path d="M-20 0 L0 0 L0 40Z" fill="#fff" opacity="0.22"/>
            <path d="M0 0 L20 0 L0 40Z" fill="#1e1142" opacity="0.16"/>
            <path d="M-19 1 L19 1" stroke="#fef3c7" stroke-width="1.2" opacity="0.65"/>
        </g>`);
    }
    return `<svg class="hd-bunting" viewBox="0 0 1600 110" preserveAspectRatio="xMidYMin slice" aria-hidden="true" focusable="false">
        <path d="M${x0} 0 Q 800 ${2 * 46 + 4} ${W - x0} 0" fill="none" stroke="rgba(24,14,48,0.28)" stroke-width="3"/>
        <path d="M${x0} -2 Q 800 ${2 * 46 + 2} ${W - x0} -2" fill="none" stroke="rgba(253,230,138,0.72)" stroke-width="2.2"/>
        <g>${flags.join('')}</g>
    </svg>`;
}

const CLOUD = `<svg viewBox="0 0 220 90" aria-hidden="true" focusable="false">
    <path d="M30 78 C6 78 4 50 26 46 C24 22 58 14 72 32 C82 8 124 6 134 30 C152 18 184 24 182 48 C210 48 214 78 190 78Z" fill="#efe6ff" opacity="0.92"/>
    <path d="M26 78 C16 78 12 68 18 62 C52 68 164 68 202 60 C206 68 200 78 190 78Z" fill="#c9b4f0" opacity="0.55"/>
    <path d="M40 70 C30 70 30 58 40 56" fill="none" stroke="#fff" stroke-width="3.5" stroke-linecap="round" opacity="0.72"/>
</svg>`;

/**
 * The arena behind the game. `banners` are the team banners ({ primary, emoji }); the arena paints
 * their colours on the flags. Fixed markup apart from the banners, so a live update never restarts it.
 */
export function arenaWorldHtml(banners) {
    const vars = [0, 1, 2, 3, 4, 5].map((i) => `--b${i}:${banners[i % banners.length]?.primary || '#f59e0b'}`).join(';');
    const twinkles = Array.from({ length: 14 }, (_, i) => `<i style="--x:${(rnd(i, 31) * 100).toFixed(1)}%;--y:${(rnd(i, 32) * 30).toFixed(1)}%;--d:${(rnd(i, 33) * 3).toFixed(2)}s;--s:${(0.6 + rnd(i, 34) * 0.8).toFixed(2)}"></i>`).join('');
    const clouds = [0, 1, 2].map((i) => `<span class="hd-cloud" style="--y:${[7, 17, 27][i]}%;--t:${[110, 150, 130][i]}s;--d:-${[20, 90, 55][i]}s;--s:${[1, 0.75, 0.6][i]}">${CLOUD}</span>`).join('');
    return `<div class="hd-world" data-qw-key="world" aria-hidden="true" style="${vars}">
        ${farLayer()}
        <div class="hd-twinkles">${twinkles}</div>
        <div class="hd-clouds">${clouds}</div>
        <div class="hd-world__crowdwrap">${crowdLayer()}</div>
        ${nearLayer(banners)}
        <div class="hd-spots"><i class="hd-spot hd-spot--l"></i><i class="hd-spot hd-spot--r"></i></div>
        ${buntingHtml()}
    </div>`;
}

// ─── Small painted emblems (no duplicate gradient IDs across repeated instances) ─

const SWORD = (rot, cx, cy, len = 40) => `<g transform="rotate(${rot} ${cx} ${cy})">
    <path d="M${cx - 3.8} ${cy - len / 2 + 6} L${cx} ${cy - len / 2 - 2.4} L${cx + 3.8} ${cy - len / 2 + 6} L${cx + 3.8} ${cy + len / 2 - 8} L${cx - 3.8} ${cy + len / 2 - 8}Z" fill="#f8fafc" stroke="rgba(71,85,105,0.42)" stroke-width="0.95" stroke-linejoin="round"/>
    <path d="M${cx} ${cy - len / 2 - 2.4} L${cx + 3.8} ${cy - len / 2 + 6} L${cx + 3.8} ${cy + len / 2 - 8} L${cx} ${cy + len / 2 - 8}Z" fill="#94a3b8" opacity="0.62"/>
    <path d="M${cx - 1.4} ${cy - len / 2 + 6} L${cx - 1.4} ${cy + len / 2 - 10}" stroke="#fff" stroke-width="1.1" opacity="0.88"/>
    <path d="M${cx} ${cy - len / 2 + 3} L${cx} ${cy + len / 2 - 10}" stroke="#64748b" stroke-width="0.9" opacity="0.52"/>
    <rect x="${cx - 10.5}" y="${cy + len / 2 - 9}" width="21" height="5.8" rx="2.9" fill="#d97706" stroke="rgba(120,53,15,0.42)" stroke-width="0.95"/>
    <rect x="${cx - 9}" y="${cy + len / 2 - 8.2}" width="18" height="2.3" rx="1.15" fill="#fde68a" opacity="0.85"/>
    <rect x="${cx - 2.7}" y="${cy + len / 2 - 3.4}" width="5.4" height="9.2" rx="2" fill="#7c3a10" stroke="rgba(67,20,7,0.38)" stroke-width="0.85"/>
    <path d="M${cx - 2.2} ${cy + len / 2 - 1} h4.4 M${cx - 2.2} ${cy + len / 2 + 2} h4.4" stroke="#f59e0b" stroke-width="0.8" opacity="0.55"/>
    <circle cx="${cx}" cy="${cy + len / 2 + 7.2}" r="3.9" fill="#f59e0b" stroke="rgba(120,53,15,0.45)" stroke-width="0.95"/>
    <circle cx="${cx - 1.2}" cy="${cy + len / 2 + 6}" r="1.4" fill="#fffbeb" opacity="0.88"/>
</g>`;

/** The Hero Duels crest: a shaded royal-violet shield with gilt filigree trim, crossed swords and a faceted gold star. */
export const CREST_SVG = `<svg viewBox="0 0 64 72" aria-hidden="true" focusable="false">
    <path d="M32 4 L58 12 V34 C58 52 46 63 32 68 C18 63 6 52 6 34 V12Z" fill="#7c3aed" stroke="rgba(253,230,138,0.82)" stroke-width="2" stroke-linejoin="round"/>
    <path d="M32 5.5 L56.2 13 V34 C56.2 50.5 45 61.5 32 66Z" fill="#4c1d95" opacity="0.55"/>
    <path d="M32 8.5 L53.2 15.2 V33.5 C53.2 48.2 43.2 57.8 32 62 C20.8 57.8 10.8 48.2 10.8 33.5 V15.2Z" fill="none" stroke="rgba(254,240,138,0.38)" stroke-width="1.2" stroke-linejoin="round"/>
    <path d="M12.5 16.5 L31 10.5" stroke="#ede9fe" stroke-width="2.4" stroke-linecap="round" opacity="0.72"/>
    ${SWORD(-38, 32, 38, 42)}${SWORD(38, 32, 38, 42)}
    <path d="M32 10.5 l3.2 6.2 6.8 1 -4.9 4.7 1.2 6.8 -6.1 -3.2 -6.1 3.2 1.2 -6.8 -4.9 -4.7 6.8 -1z" fill="#f59e0b" stroke="rgba(146,64,14,0.48)" stroke-width="1.1" stroke-linejoin="round"/>
    <path d="M32 11.4 l-2.9 5.9 -6.2 0.9 4.5 4.3 4.6 -1.9z" fill="#fef08a"/>
    <path d="M32 11.4 l0 9.2 4.6 1.9 4.5 -4.3 -6.2 -0.9z" fill="#fcd34d"/>
    <circle cx="30.2" cy="18.2" r="1.4" fill="#fffbeb" opacity="0.88"/>
</svg>`;

/** Crossed swords behind a sculpted brushed-gold "VS" medallion, between the duellists. */
export const VS_SVG = `<svg viewBox="0 0 100 100" aria-hidden="true" focusable="false">
    ${SWORD(-45, 50, 50, 84)}${SWORD(45, 50, 50, 84)}
    <circle cx="50" cy="50.5" r="28" fill="#b45309" opacity="0.45"/>
    <circle cx="50" cy="50" r="27" fill="#d97706" stroke="rgba(120,53,15,0.52)" stroke-width="1.5"/>
    <circle cx="50" cy="49" r="24" fill="#fbbf24"/>
    <circle cx="50" cy="48.5" r="21.5" fill="#fcd34d"/>
    <path d="M29 43 A22 22 0 0 1 71 43 A27 17 0 0 0 29 43Z" fill="#fffbeb" opacity="0.62"/>
    <circle cx="50" cy="50" r="19.5" fill="none" stroke="rgba(160,82,12,0.34)" stroke-width="1.4"/>
    <circle cx="50" cy="50" r="23.5" fill="none" stroke="rgba(255,248,214,0.52)" stroke-width="1.1"/>
    <text x="50" y="60" text-anchor="middle" font-family="'Fredoka One','Fredoka',sans-serif" font-size="28" fill="#451a03">VS</text>
</svg>`;

/** A sculpted royal gold crown with faceted ruby, sapphire, and emerald jewels. */
export const CROWN_SVG = `<svg viewBox="0 0 100 82" aria-hidden="true" focusable="false">
    <path d="M20 62 L32 34 L50 48 L68 34 L80 62Z" fill="#9f1239" opacity="0.88"/>
    <path d="M25 60 L34 40 L48 50 L66 40 L75 60Z" fill="#be123c" opacity="0.58"/>
    <path d="M12 64 L7 24 L31 42 L50 12 L69 42 L93 24 L88 64Z" fill="#fcd34d" stroke="rgba(146,64,14,0.48)" stroke-width="1.6" stroke-linejoin="round"/>
    <path d="M50 12 L69 42 L93 24 L88 64 L50 64Z" fill="#d97706" opacity="0.3"/>
    <path d="M18 56 L15 36 L31 49 L50 22" fill="none" stroke="#fffbeb" stroke-width="3.2" stroke-linecap="round" opacity="0.72"/>
    <rect x="10" y="60" width="80" height="16.5" rx="5" fill="#d98a10" stroke="rgba(120,53,15,0.52)" stroke-width="1.5"/>
    <rect x="12" y="61.5" width="76" height="5.5" rx="2.7" fill="#fef08a" opacity="0.62"/>
    <rect x="12" y="72.5" width="76" height="2.4" rx="1.2" fill="#92400e" opacity="0.32"/>
    <circle cx="50" cy="68.2" r="6" fill="#fef08a" opacity="0.45"/>
    <circle cx="50" cy="68.2" r="5.3" fill="#e11d48" stroke="rgba(136,19,55,0.55)" stroke-width="1.1"/>
    <circle cx="48.3" cy="66.5" r="1.8" fill="#fff1f2" opacity="0.9"/>
    <circle cx="29" cy="68.2" r="4.8" fill="#fef08a" opacity="0.4"/>
    <circle cx="29" cy="68.2" r="4.1" fill="#0284c7" stroke="rgba(7,89,133,0.52)" stroke-width="1.1"/>
    <circle cx="27.7" cy="66.8" r="1.3" fill="#f0f9ff" opacity="0.92"/>
    <circle cx="71" cy="68.2" r="4.8" fill="#fef08a" opacity="0.4"/>
    <circle cx="71" cy="68.2" r="4.1" fill="#16a34a" stroke="rgba(21,128,61,0.52)" stroke-width="1.1"/>
    <circle cx="69.7" cy="66.8" r="1.3" fill="#f0fdf4" opacity="0.92"/>
    <circle cx="7" cy="23" r="6.2" fill="#fde68a" stroke="rgba(146,64,14,0.45)" stroke-width="1.3"/>
    <circle cx="5.2" cy="21" r="2" fill="#fffbeb" opacity="0.88"/>
    <circle cx="50" cy="11" r="7.2" fill="#fef08a" stroke="rgba(146,64,14,0.45)" stroke-width="1.3"/>
    <circle cx="47.8" cy="8.8" r="2.4" fill="#fff" opacity="0.9"/>
    <circle cx="93" cy="23" r="6.2" fill="#fde68a" stroke="rgba(146,64,14,0.45)" stroke-width="1.3"/>
    <circle cx="91.2" cy="21" r="2" fill="#fffbeb" opacity="0.88"/>
</svg>`;

/** A shaded laurel wreath (two leafy branches tied with a crimson satin ribbon) for the crowned heroes. */
export const LAUREL_SVG = (() => {
    const leaves = [];
    for (const side of [-1, 1]) {
        for (let k = 0; k < 9; k++) {
            const a = ((side < 0 ? 105 : 75) + side * -k * 17.5) * (Math.PI / 180);
            const r = 86;
            const x = 100 + Math.cos(a) * r;
            const y = 100 + Math.sin(a) * r;
            const deg = (Math.atan2(Math.sin(a), Math.cos(a)) * 180) / Math.PI + (side < 0 ? -60 : 60) + 90;
            const alt = k % 2;
            leaves.push(`<g transform="translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${deg.toFixed(1)})">
                <ellipse rx="15" ry="7" fill="${alt ? '#22c55e' : '#15803d'}" stroke="rgba(20,83,45,0.36)" stroke-width="1.1"/>
                <path d="M-12 0 Q0 -4 12 0" fill="none" stroke="${alt ? '#bbf7d0' : '#86efac'}" stroke-width="1.2" opacity="0.58"/>
            </g>`);
        }
    }
    return `<svg viewBox="0 0 200 200" aria-hidden="true" focusable="false">
        <path d="M100 186 A86 86 0 0 1 22 70 M100 186 A86 86 0 0 0 178 70" fill="none" stroke="#14532d" stroke-width="3.8" stroke-linecap="round" opacity="0.72"/>
        ${leaves.join('')}
        <path d="M84 184 L72 200 L86 196 L92 206 L100 188Z M116 184 L128 200 L114 196 L108 206 L100 188Z" fill="#b91c1c" stroke="rgba(127,29,29,0.45)" stroke-width="1.2" stroke-linejoin="round"/>
        <circle cx="100" cy="186" r="8.2" fill="#e11d48" stroke="rgba(127,29,29,0.45)" stroke-width="1.2"/>
        <circle cx="97.2" cy="183.2" r="2.4" fill="#fecdd3" opacity="0.82"/>
    </svg>`;
})();

/** The champions' trophy with burnished gold luster and lacquered mahogany plinth. */
export const TROPHY_SVG = `<svg viewBox="0 0 120 140" aria-hidden="true" focusable="false">
    <defs>
        <linearGradient id="hdGold" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#fef08a"/><stop offset="0.28" stop-color="#fcd34d"/><stop offset="0.62" stop-color="#f59e0b"/><stop offset="0.88" stop-color="#b45309"/><stop offset="1" stop-color="#92400e"/></linearGradient>
        <linearGradient id="hdBase" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#a83b18"/><stop offset="0.5" stop-color="#7c270c"/><stop offset="1" stop-color="#4c1506"/></linearGradient>
    </defs>
    <path d="M28 28 C2 26 2 72 38 74 M92 28 C118 26 118 72 82 74" fill="none" stroke="rgba(120,53,15,0.48)" stroke-width="10.5" stroke-linecap="round"/>
    <path d="M28 28 C2 26 2 72 38 74 M92 28 C118 26 118 72 82 74" fill="none" stroke="#f59e0b" stroke-width="7.2" stroke-linecap="round"/>
    <path d="M28 28 C10 26 9 62 34 70" fill="none" stroke="#fffbeb" stroke-width="2.2" stroke-linecap="round" opacity="0.72"/>
    <path d="M92 28 C108 26 109 62 86 70" fill="none" stroke="#fde68a" stroke-width="1.6" stroke-linecap="round" opacity="0.45"/>
    <path d="M24 18 H96 V42 C96 70 80 88 60 88 C40 88 24 70 24 42Z" fill="url(#hdGold)" stroke="rgba(146,64,14,0.48)" stroke-width="1.6" stroke-linejoin="round"/>
    <path d="M35 28 C34 52 39 67 48 79" fill="none" stroke="#fffbeb" stroke-width="5" stroke-linecap="round" opacity="0.68"/>
    <path d="M84 26 C85 50 80 65 71 77" fill="none" stroke="#92400e" stroke-width="4" stroke-linecap="round" opacity="0.22"/>
    <rect x="17" y="11" width="86" height="13" rx="6.5" fill="url(#hdGold)" stroke="rgba(146,64,14,0.46)" stroke-width="1.4"/>
    <rect x="22" y="13" width="76" height="4.2" rx="2.1" fill="#fffbeb" opacity="0.78"/>
    <path d="M60 32.5 l5.8 11.6 12.8 1.9 -9.3 9 2.2 12.7 -11.5 -6 -11.5 6 2.2 -12.7 -9.3 -9 12.8 -1.9z" fill="#fff8d6" stroke="rgba(180,83,9,0.42)" stroke-width="1.2" stroke-linejoin="round"/>
    <path d="M60 33.8 l0 24.4 -10.5 5.5 2 -11.6 -8.4 -8.2 11.6 -1.7z" fill="#fffef5" opacity="0.7"/>
    <path d="M52 88 H68 L72 104 H48Z" fill="url(#hdGold)" stroke="rgba(146,64,14,0.44)" stroke-width="1.4" stroke-linejoin="round"/>
    <rect x="46" y="88" width="28" height="4.5" rx="2.2" fill="#fde68a" stroke="rgba(146,64,14,0.4)" stroke-width="1"/>
    <rect x="34" y="102" width="52" height="14" rx="4" fill="#a84a0b" stroke="rgba(92,29,10,0.44)" stroke-width="1.4"/>
    <rect x="37" y="104" width="46" height="3.8" rx="1.9" fill="#fde68a" opacity="0.48"/>
    <rect x="26" y="114" width="68" height="18" rx="5" fill="url(#hdBase)" stroke="rgba(67,20,7,0.52)" stroke-width="1.4"/>
    <rect x="28" y="115.5" width="64" height="3" rx="1.5" fill="#fbbf24" opacity="0.22"/>
    <rect x="42" y="119" width="36" height="8.5" rx="2" fill="url(#hdGold)" stroke="rgba(120,53,15,0.45)" stroke-width="0.9"/>
    <circle cx="44.5" cy="123.2" r="0.9" fill="#78350f" opacity="0.7"/><circle cx="75.5" cy="123.2" r="0.9" fill="#78350f" opacity="0.7"/>
</svg>`;

/** A shaded enameled team shield in the team's colours (the emoji sits on it in the markup). */
export function shieldSvg(cls = 'hd-shield') {
    return `<svg class="${cls}" viewBox="0 0 64 72" aria-hidden="true" focusable="false">
        <path d="M32 4 L58 12 V34 C58 52 46 63 32 68 C18 63 6 52 6 34 V12Z" style="fill:var(--c)" stroke="rgba(255,244,210,0.72)" stroke-width="1.9" stroke-linejoin="round"/>
        <path d="M32 6 L55.8 13.5 V34 C55.8 50.2 44.6 60.8 32 65.5Z" style="fill:var(--cd)" opacity="0.46"/>
        <path d="M32 9 L52.6 15.6 V33.5 C52.6 47.6 42.8 57.2 32 61.5 C21.2 57.2 11.4 47.6 11.4 33.5 V15.6Z" fill="none" stroke="rgba(255,248,224,0.34)" stroke-width="1.1" stroke-linejoin="round"/>
        <path d="M13 17 L31 11" stroke="#fff" stroke-width="2.8" stroke-linecap="round" opacity="0.62"/>
    </svg>`;
}

/** An empty duel slot in the tray: a recessed velvet shield with a soft dashed gold outline. */
export const SLOT_SVG = `<svg viewBox="0 0 64 72" aria-hidden="true" focusable="false">
    <path d="M32 4 L58 12 V34 C58 52 46 63 32 68 C18 63 6 52 6 34 V12Z" fill="rgba(24,10,14,0.38)" stroke="rgba(253,224,130,0.76)" stroke-width="2.2" stroke-dasharray="6 4.5" stroke-linejoin="round"/>
    <path d="M13 16 L32 10 L51 16" fill="none" stroke="rgba(255,248,214,0.22)" stroke-width="1.4" stroke-linecap="round"/>
    <text x="32" y="47" text-anchor="middle" font-family="'Fredoka One','Fredoka',sans-serif" font-size="30" fill="#fde68a">?</text>
</svg>`;

/** A firework: rays that burst out from the middle (CSS animates the group). */
export function fireworkHtml(i, color) {
    return `<span class="hd-fw" style="--i:${i};--c:${color}">${Array.from({ length: 12 }, (_, k) => `<i style="--a:${k * 30}deg"></i>`).join('')}</span>`;
}
