/**
 * Realm Raid places: where Eldhorn stands in each season, painted in four layers (sky, far, mid,
 * near) so the camera can give the place depth by moving whole pictures. Pure string builders.
 *
 * winter    a moonlit valley under the northern lights: peaks, pine woods, snow
 * carnival  the old town at dusk: rooftops with lit windows, strings of lanterns, confetti
 * summer    a Greek evening: the sun low over the sea, islands, olive trees and wheat
 *
 * `worldHtml` is the one world every raid screen shows (the hall, the films, the projector card):
 * the place, Eldhorn, his shield and the mist at his feet. Layers are <img>, painted once.
 */
import { seeded, svgUrl, eldhornHtml, shieldSvg, coatFor } from './realmRaidArt.mjs';

const f = (n) => (Math.round(n * 10) / 10).toString();
const W = 1600;
const H = 900;

const svg = (defs, body, { y = 0, h = H } = {}) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 ${y} ${W} ${h}" width="${W}" height="${h}" preserveAspectRatio="xMidYMax slice"><defs>${defs}</defs>${body}</svg>`;
const lin = (id, stops, dir = 'x1="0" y1="0" x2="0" y2="1"') => `<linearGradient id="${id}" ${dir}>${stops.map(([o, c, a = 1]) => `<stop offset="${o}" stop-color="${c}" stop-opacity="${a}"/>`).join('')}</linearGradient>`;
const glow = (id, c, a = 1) => `<radialGradient id="${id}"><stop offset="0" stop-color="${c}" stop-opacity="${a}"/><stop offset=".4" stop-color="${c}" stop-opacity="${a * 0.35}"/><stop offset="1" stop-color="${c}" stop-opacity="0"/></radialGradient>`;
const blur = (id, d) => `<filter id="${id}" x="-20%" y="-50%" width="140%" height="200%"><feGaussianBlur stdDeviation="${d}"/></filter>`;

/** A mountain range: a jagged ridge with lit and shaded faces and snow (or light) on the peaks. */
function range(rand, { base, peak, count, body, lit, cap = '', capSize = 0.3 }) {
    const step = W / count;
    let out = '';
    for (let i = -1; i <= count; i++) {
        const cx = i * step + step * (0.3 + rand() * 0.5);
        const top = base - peak * (0.45 + rand() * 0.55);
        const wl = step * (0.8 + rand() * 0.5);
        const wr = step * (0.8 + rand() * 0.5);
        const edge = (dir, w) => {
            const pts = [];
            for (let k = 1; k <= 6; k++) pts.push([cx + dir * w * (k / 6) + (rand() - 0.5) * 26, top + (base - top) * (k / 6) ** 0.92 + (rand() - 0.5) * 20]);
            return pts;
        };
        const l = edge(-1, wl);
        const r = edge(1, wr);
        const spine = [1, 2, 3, 4, 5].map((k) => [cx + (rand() - 0.4) * 34 + k * 5, top + ((base - top) * k) / 5]);
        const path = (a) => a.map(([x, y]) => `L${f(x)},${f(y)}`).join('');
        out += `<path d="M${f(cx)},${f(top)}${path(l)}L${f(cx)},${base}${path([...r].reverse())}Z" fill="${body}"/>`;
        out += `<path d="M${f(cx)},${f(top)}${path(l)}${path([...spine].reverse())}Z" fill="${lit}"/>`;
        if (cap) {
            const k = capSize;
            const zig = [0.18, 0.36, 0.52, 0.68, 0.84].map((t, n) => [cx + wr * k * 0.9 - t * (wl + wr) * k * 0.9, top + (base - top) * k * (n % 2 ? 0.72 : 1.12)]);
            out += `<path d="M${f(cx)},${f(top)}L${f(r[0][0] + (r[1][0] - r[0][0]) * k)},${f(r[0][1] + (r[1][1] - r[0][1]) * k)}${path(zig)}L${f(l[0][0])},${f(l[0][1])}Z" fill="${cap}" opacity=".92"/>`;
        }
    }
    return out;
}

function hill(y, amp, waves, phase) {
    let d = `M-20,${H}L-20,${f(y)}`;
    for (let x = -20; x <= W + 20; x += 40) d += `L${x},${f(y + Math.sin(x / waves + phase) * amp + Math.sin(x / (waves * 0.43) + phase * 2) * amp * 0.35)}`;
    return `${d}L${W + 20},${H}Z`;
}

function pine(x, y, h, rand) {
    let d = '';
    const w = h * 0.24;
    for (let k = 0; k < 7; k++) {
        const t = k / 7;
        const yy = y - h + h * t * 0.94;
        const ww = w * (0.22 + t * 0.9) * (0.9 + rand() * 0.2);
        d += `M${f(x)},${f(yy - h * 0.06)}L${f(x + ww)},${f(yy + h * 0.17)}L${f(x + ww * 0.42)},${f(yy + h * 0.135)}L${f(x)},${f(yy + h * 0.16)}L${f(x - ww * 0.42)},${f(yy + h * 0.135)}L${f(x - ww)},${f(yy + h * 0.17)}Z`;
    }
    return d;
}

/** Trees thin out behind Eldhorn (the middle stays open). */
const clear = (x, half) => Math.abs(x - 800) > half;

const PLACES = {
    winter() {
        const r = seeded(31);
        const stars = Array.from({ length: 170 }, () => `<circle cx="${f(r() * W)}" cy="${f(r() * 520)}" r="${f(0.6 + r() * r() * 2.4)}" fill="#fff" opacity="${(0.3 + r() * 0.7).toFixed(2)}"/>`).join('');
        const veil = (y, c, k) => {
            let top = '';
            let bot = '';
            for (let x = -40; x <= 1640; x += 40) {
                const yy = y + Math.sin(x / 190 + k) * 62 + Math.sin(x / 77 + k * 2) * 20;
                top += `${top ? 'L' : 'M'}${x},${f(yy - 190 - Math.sin(x / 120 + k) * 50)}`;
                bot = `L${x},${f(yy)}${bot}`;
            }
            return `<path d="${top}${bot}Z" fill="url(#${c})" filter="url(#a)"/>`;
        };
        const sky = svg(`${lin('s', [[0, '#050b26'], [0.45, '#0f2a5e'], [0.8, '#2a6b9c'], [1, '#8fcbe0']])}${lin('v1', [[0, '#7c5cff', 0], [0.55, '#36e0c0', 0.34], [1, '#9dffd9', 0.62]])}${lin('v2', [[0, '#4f7bff', 0], [0.6, '#8a6bff', 0.3], [1, '#6fe9ff', 0.5]])}${blur('a', 16)}${glow('m', '#d9f3ff', 0.9)}`,
            `<rect width="1600" height="900" fill="url(#s)"/>${stars}${veil(330, 'v1', 0.6)}${veil(240, 'v2', 2.7)}<circle cx="800" cy="400" r="560" fill="url(#m)" opacity=".5"/>`);
        const far = svg(`${lin('p', [[0, '#5b87ba'], [1, '#86b6d4']])}${lin('l', [[0, '#a9d0ea'], [1, '#8fbcd8']])}${lin('p2', [[0, '#2d5790'], [1, '#5c92bd']])}${lin('l2', [[0, '#6fa3cf'], [1, '#6a9fc6']])}${blur('b', 22)}`,
            `<g opacity=".8">${range(r, { base: 720, peak: 430, count: 6, body: 'url(#p)', lit: 'url(#l)', cap: '#f2fbff', capSize: 0.36 })}</g><path d="${hill(650, 14, 170, 1)}" fill="#a8d6ea" opacity=".6" filter="url(#b)"/>${range(r, { base: 780, peak: 330, count: 8, body: 'url(#p2)', lit: 'url(#l2)', cap: '#e4f5ff', capSize: 0.3 })}<path d="${hill(720, 14, 170, 2)}" fill="#b9e3f2" opacity=".6" filter="url(#b)"/>`);
        let back = '';
        let front = '';
        let caps = '';
        for (let x = -10; x < 1620; x += 17) back += pine(x + r() * 12, 735 + r() * 22, 90 + r() * 90, r);
        for (let i = 0; i < 46; i++) {
            const x = r() * W;
            if (!clear(x, 330)) continue;
            const h = 150 + r() * 190 * Math.min(1, Math.abs(x - 800) / 620);
            front += pine(x, 800 + r() * 20, h, r);
            caps += `M${f(x)},${f(800 - h * 1.04)}l${f(h * 0.05)},${f(h * 0.13)}l${f(-h * 0.1)},0Z`;
        }
        const mid = svg(`${lin('t', [[0, '#1b4272'], [1, '#33699b']])}${lin('u', [[0, '#0a2148'], [1, '#1b4778']])}${lin('g', [[0, '#c9ecfa'], [0.4, '#83b8da'], [1, '#2c5c93']])}${blur('b', 18)}`,
            `<path d="${back}" fill="url(#t)"/><path d="${hill(728, 8, 140, 0)}" fill="#a6d6ec" opacity=".45" filter="url(#b)"/><path d="${front}" fill="url(#u)"/><path d="${caps}" fill="#e8f7ff" opacity=".8"/><path d="${hill(772, 11, 210, 0.4)}" fill="url(#g)"/><path d="${hill(822, 9, 150, 2)}" fill="#fff" opacity=".22"/>`);
        const drifts = Array.from({ length: 26 }, () => `<ellipse cx="${f(r() * W)}" cy="${f(800 + r() * 90)}" rx="${f(50 + r() * 130)}" ry="${f(5 + r() * 10)}" fill="#fff" opacity="${(0.12 + r() * 0.2).toFixed(2)}"/>`).join('');
        const near = svg(`${lin('n', [[0, '#eaf8ff'], [0.35, '#7fb0d6'], [1, '#16386d']])}${lin('d', [[0, '#081a3d'], [1, '#0d2a58']])}`,
            `<path d="M-20,900L-20,720C120,740 260,812 430,826C640,842 960,842 1170,826C1340,812 1480,740 1620,720L1620,900Z" fill="url(#n)"/>${drifts}<path d="${[[20, 860, 430], [104, 890, 330], [1580, 860, 440], [1492, 892, 320], [-30, 900, 520], [1640, 900, 520]].map(([x, y, h]) => pine(x, y, h, r)).join('')}" fill="url(#d)"/>`);
        return { sky, far, mid, near };
    },

    carnival() {
        const r = seeded(47);
        const stars = Array.from({ length: 90 }, () => `<circle cx="${f(r() * W)}" cy="${f(r() * 380)}" r="${f(0.6 + r() * 1.7)}" fill="#ffeccc" opacity="${(0.25 + r() * 0.6).toFixed(2)}"/>`).join('');
        const boom = (x, y, R, c) => Array.from({ length: 26 }, (_, i) => {
            const a = (i / 26) * 6.283 + r() * 0.1;
            const q = R * (0.72 + r() * 0.34);
            return `<path d="M${f(x + Math.cos(a) * q * 0.35)},${f(y + Math.sin(a) * q * 0.35)}L${f(x + Math.cos(a) * q)},${f(y + Math.sin(a) * q)}" stroke="${c}" stroke-width="2.4" stroke-linecap="round" opacity=".75"/><circle cx="${f(x + Math.cos(a) * q)}" cy="${f(y + Math.sin(a) * q + 3)}" r="3.4" fill="#fff6dc"/>`;
        }).join('') + `<circle cx="${x}" cy="${y}" r="${R * 1.4}" fill="${c}" opacity=".12"/>`;
        const sky = svg(`${lin('s', [[0, '#12062f'], [0.42, '#4a1a72'], [0.74, '#c2437f'], [1, '#ffb36b']])}${glow('m', '#ffd9a8', 0.9)}${blur('a', 26)}`,
            `<rect width="1600" height="900" fill="url(#s)"/>${stars}<g filter="url(#a)" opacity=".5"><ellipse cx="300" cy="420" rx="330" ry="34" fill="#ff8fa8"/><ellipse cx="1330" cy="360" rx="360" ry="30" fill="#e86aa5"/><ellipse cx="820" cy="520" rx="520" ry="30" fill="#ffc18a"/></g><circle cx="800" cy="440" r="560" fill="url(#m)" opacity=".5"/>${boom(212, 176, 96, '#ff9bd0')}${boom(1408, 150, 112, '#ffd36b')}${boom(1212, 268, 60, '#9be7ff')}${boom(388, 306, 54, '#c6a4ff')}`);
        const town = (y, scale, wall, roof, win, density) => {
            let out = '';
            for (let x = -30; x < 1640;) {
                const w = (58 + r() * 74) * scale;
                const h = (110 + r() * 170) * scale * (0.72 + 0.42 * Math.min(1, Math.abs(x - 800) / 700));
                const top = y - h;
                const kind = r();
                out += `<rect x="${f(x)}" y="${f(top)}" width="${f(w + 1)}" height="${f(h + 200)}" fill="${wall}"/>`;
                if (kind < 0.62) out += `<path d="M${f(x - 8)},${f(top)}L${f(x + w / 2)},${f(top - w * (0.42 + r() * 0.3))}L${f(x + w + 8)},${f(top)}Z" fill="${roof}"/>`;
                else if (kind < 0.8) out += `<path d="M${f(x)},${f(top)}Q${f(x + w / 2)},${f(top - w * 0.95)} ${f(x + w)},${f(top)}Z" fill="${roof}"/><path d="M${f(x + w / 2)},${f(top - w * 0.46)}l0,-26" stroke="${roof}" stroke-width="4"/>`;
                else out += `<path d="M${f(x)},${f(top)}L${f(x + w / 2)},${f(top - w * 1.5)}L${f(x + w)},${f(top)}Z" fill="${roof}"/>`;
                const cols = Math.max(1, Math.floor(w / (26 * scale)));
                for (let c = 0; c < cols; c++) for (let q = 0; q < 6; q++) {
                    if (r() > density) continue;
                    const wx = x + ((c + 0.5) * w) / cols - 5 * scale;
                    const wy = top + 20 * scale + q * 34 * scale;
                    if (wy > y + 40) continue;
                    out += `<path d="M${f(wx)},${f(wy + 18 * scale)}v${f(-11 * scale)}a${f(5 * scale)},${f(5 * scale)} 0 0 1 ${f(10 * scale)},0v${f(11 * scale)}Z" fill="${r() > 0.25 ? win : '#ff9f6b'}" opacity="${(0.65 + r() * 0.35).toFixed(2)}"/>`;
                }
                x += w;
            }
            return out;
        };
        const far = svg(`${lin('w', [[0, '#6b2a72'], [1, '#c45a7e']])}${blur('b', 24)}`, `<g opacity=".88">${town(690, 0.8, 'url(#w)', '#54205f', '#ffd98a', 0.4)}</g><path d="${hill(670, 10, 200, 1)}" fill="#ffb07a" opacity=".5" filter="url(#b)"/>`);
        const string = (x0, y0, x1, y1, sag, n) => {
            const cols = ['#ffd45e', '#ff7ac2', '#8be9ff', '#ff9d5c', '#b79bff'];
            let out = `<path d="M${x0},${y0}Q${(x0 + x1) / 2},${(y0 + y1) / 2 + sag * 2} ${x1},${y1}" stroke="#2a0b3d" stroke-width="3" fill="none"/>`;
            for (let i = 1; i < n; i++) {
                const t = i / n;
                const x = (1 - t) ** 2 * x0 + 2 * (1 - t) * t * ((x0 + x1) / 2) + t * t * x1;
                const y = (1 - t) ** 2 * y0 + 2 * (1 - t) * t * ((y0 + y1) / 2 + sag * 2) + t * t * y1;
                const c = cols[i % 5];
                out += `<circle cx="${f(x)}" cy="${f(y + 17)}" r="34" fill="${c}" opacity=".2"/><ellipse cx="${f(x)}" cy="${f(y + 17)}" rx="11" ry="14" fill="${c}"/><ellipse cx="${f(x)}" cy="${f(y + 17)}" rx="4.4" ry="13" fill="#fffbe6" opacity=".8"/>`;
            }
            return out;
        };
        const mid = svg(`${lin('w', [[0, '#3a1250'], [1, '#7c2f63']])}${lin('g', [[0, '#d9688a'], [0.3, '#8b3a72'], [1, '#2c0e42']])}${blur('b', 18)}`,
            `${town(770, 1.25, 'url(#w)', '#260a3a', '#ffe09a', 0.5)}<path d="${hill(752, 6, 160, 0)}" fill="#ff9d86" opacity=".4" filter="url(#b)"/><path d="M-20,900L-20,772Q800,752 1620,772L1620,900Z" fill="url(#g)"/>${Array.from({ length: 9 }, (_, i) => `<path d="M${800 + (i - 4) * 60},765L${800 + (i - 4) * 420},900" stroke="#ffc3a0" stroke-width="2" opacity=".2"/>`).join('')}${[782, 802, 832, 874].map((y) => `<path d="M0,${y}H1600" stroke="#ffc3a0" stroke-width="2" opacity=".17"/>`).join('')}`);
        const near = svg(lin('t', [[0, '#1c0730'], [1, '#2f0f49']]),
            `${string(-20, 300, 470, 120, 90, 9)}${string(1620, 300, 1130, 120, 90, 9)}<path d="M-20,900L-20,250L30,250L46,900Z M1620,900L1620,250L1570,250L1554,900Z" fill="url(#t)"/><path d="M-30,900C10,800 140,792 250,850C330,872 380,890 420,900Z M1630,900C1590,800 1460,792 1350,850C1270,872 1220,890 1180,900Z" fill="url(#t)"/>${Array.from({ length: 80 }, () => { const x = r() * W; const y = 800 + r() * 95; return `<rect x="${f(x)}" y="${f(y)}" width="9" height="5" transform="rotate(${f(r() * 180)} ${f(x)} ${f(y)})" fill="${['#ff7ac2', '#ffd45e', '#8be9ff', '#b79bff', '#8ff0a4'][Math.floor(r() * 5)]}" opacity=".8"/>`; }).join('')}`);
        return { sky, far, mid, near };
    },

    summer() {
        const r = seeded(83);
        const cloud = (x, y, s, c, o) => `<g fill="${c}" opacity="${o}">${Array.from({ length: 9 }, (_, i) => `<ellipse cx="${f(x + (i - 4) * 34 * s)}" cy="${f(y - (4 - Math.abs(i - 4)) * 8 * s + r() * 8)}" rx="${f((34 + r() * 26) * s)}" ry="${f((14 + r() * 14) * s)}"/>`).join('')}</g>`;
        const sky = svg(`${lin('s', [[0, '#2f3f8f'], [0.34, '#a45a9c'], [0.62, '#ff8f6b'], [0.84, '#ffd07a'], [1, '#fff0b8']])}${glow('m', '#fff4c4', 1)}${blur('a', 9)}`,
            `<rect width="1600" height="900" fill="url(#s)"/><circle cx="800" cy="500" r="660" fill="url(#m)" opacity=".85"/><circle cx="800" cy="520" r="150" fill="#fffbe0"/><g filter="url(#a)">${cloud(260, 210, 1.5, '#ffb7a0', 0.65)}${cloud(1380, 170, 1.7, '#ff9f98', 0.6)}${cloud(1080, 330, 1.1, '#ffd9a0', 0.65)}${cloud(470, 350, 1, '#ffd9a0', 0.6)}${cloud(90, 390, 1.2, '#ffc890', 0.6)}${cloud(1530, 380, 1.2, '#ffc890', 0.6)}</g>`);
        const glints = Array.from({ length: 130 }, () => { const t = r(); const x = 800 + (r() - 0.5) * (150 + t * 700); return `<ellipse cx="${f(x)}" cy="${f(626 + t * 130)}" rx="${f(8 + r() * 28)}" ry="${f(1 + t * 1.8)}" fill="#fffbe0" opacity="${(0.35 + r() * 0.5).toFixed(2)}"/>`; }).join('');
        const isle = (x, w, h, c) => { let d = `M${x - w},624`; for (let i = 0; i <= 16; i++) { const t = i / 16; d += `L${f(x - w + 2 * w * t)},${f(624 - Math.sin(Math.PI * t) ** 0.8 * h * (0.75 + 0.25 * Math.sin(t * 13 + x)))}`; } return `<path d="${d}L${x + w},624Z" fill="${c}"/>`; };
        const far = svg(lin('w', [[0, '#ffc27a'], [0.3, '#e08a80'], [1, '#6a5a9a']]),
            `${isle(210, 260, 86, '#b8708f')}${isle(1400, 300, 104, '#b8708f')}${isle(520, 130, 40, '#d08a90')}${isle(1080, 120, 36, '#d08a90')}<rect y="622" width="1600" height="280" fill="url(#w)"/>${glints}`);
        const olive = (x, y, s) => { let out = `<path d="M${f(x - 9 * s)},${f(y)}C${f(x - 2 * s)},${f(y - 40 * s)} ${f(x - 22 * s)},${f(y - 60 * s)} ${f(x - 14 * s)},${f(y - 92 * s)}L${f(x + 6 * s)},${f(y - 90 * s)}C${f(x + 2 * s)},${f(y - 56 * s)} ${f(x + 16 * s)},${f(y - 34 * s)} ${f(x + 12 * s)},${f(y)}Z" fill="#4b2b2a"/>`; for (let i = 0; i < 42; i++) { const a = r() * 6.28; const q = Math.sqrt(r()); const lit = Math.cos(a) * (x < 800 ? 1 : -1) * 0.5 - Math.sin(a) * 0.5 + r() * 0.6; out += `<ellipse cx="${f(x + Math.cos(a) * 82 * s * q)}" cy="${f(y - 128 * s + Math.sin(a) * 48 * s * q)}" rx="${f((16 + r() * 13) * s)}" ry="${f((9 + r() * 8) * s)}" fill="${lit > 0.75 ? '#c3bf6a' : lit > 0.35 ? '#8a9a55' : '#55693f'}"/>`; } return out; };
        const cypress = (x, y, h) => `<path d="M${x},${f(y - h)}C${f(x + h * 0.13)},${f(y - h * 0.6)} ${f(x + h * 0.12)},${f(y - h * 0.15)} ${x},${y}C${f(x - h * 0.12)},${f(y - h * 0.15)} ${f(x - h * 0.13)},${f(y - h * 0.6)} ${x},${f(y - h)}Z" fill="#3f5236"/><path d="M${x},${f(y - h)}C${f(x + (x < 800 ? 1 : -1) * h * 0.13)},${f(y - h * 0.6)} ${f(x + (x < 800 ? 1 : -1) * h * 0.12)},${f(y - h * 0.15)} ${x},${y}Z" fill="#8c9a52" opacity=".8"/>`;
        const mid = svg(`${lin('a', [[0, '#d9b85a'], [1, '#8a6a3c']])}${lin('b', [[0, '#f0c862'], [1, '#9c6a35']])}`,
            `<path d="M-20,900L-20,640C200,650 380,704 620,744C740,760 860,760 980,744C1220,704 1400,650 1620,640L1620,900Z" fill="url(#a)"/>${olive(150, 712, 1.15)}${olive(356, 742, 0.8)}${cypress(262, 720, 210)}${cypress(60, 700, 250)}${olive(1462, 712, 1.2)}${olive(1238, 744, 0.8)}${cypress(1340, 722, 220)}${cypress(1546, 700, 250)}<path d="${hill(774, 9, 200, 1)}" fill="url(#b)"/>`);
        let wheat = '';
        const tones = ['#7a4a24', '#b57a30', '#e0a83f', '#ffd874'];
        [0, 1, 2, 3].forEach((t) => {
            let d = '';
            for (let i = 0; i < 230; i++) {
                const x = r() * W;
                const side = Math.abs(x - 800) / 800;
                const h = (28 + t * 7 + r() * 44) * (0.55 + side * side * 1.7);
                const y = 905 - (3 - t) * 13;
                const lean = (r() - 0.5) * 26 + 6;
                d += `M${f(x - 1.6)},${y}Q${f(x + lean * 0.3)},${f(y - h * 0.6)} ${f(x + lean)},${f(y - h)}L${f(x + lean + 3)},${f(y - h - 15)}L${f(x + lean + 5.6)},${f(y - h)}Q${f(x + lean * 0.4 + 3)},${f(y - h * 0.6)} ${f(x + 1.6)},${y}Z`;
            }
            wheat += `<path d="${d}" fill="${tones[t]}"/>`;
        });
        const poppies = Array.from({ length: 34 }, () => { const x = r() * W; const y = 846 + r() * 40 - (Math.abs(x - 800) / 800) ** 2 * 60; return `<circle cx="${f(x)}" cy="${f(y)}" r="${f(4 + r() * 5)}" fill="#ff5a3c"/><circle cx="${f(x)}" cy="${f(y)}" r="2" fill="#4a1414"/>`; }).join('');
        const near = svg(lin('g', [[0, '#c98a38'], [1, '#6b3a24']]), `<path d="${hill(858, 8, 230, 0.4)}" fill="url(#g)"/>${wheat}${poppies}`);
        return { sky, far, mid, near };
    }
};

const cache = new Map();
/** The place's four pictures as image URLs (painted once per season). */
export function placeLayers(seasonId) {
    const id = PLACES[seasonId] ? seasonId : 'winter';
    if (!cache.has(id)) cache.set(id, Object.fromEntries(Object.entries(PLACES[id]()).map(([k, s]) => [k, svgUrl(s)])));
    return cache.get(id);
}

/** Falling snow, confetti or drifting seeds: three tiled sheets that only slide (no per-flake work). */
function weatherSheet(seasonId, k) {
    const r = seeded(100 + k);
    const bits = Array.from({ length: 16 }, () => {
        const x = 10 + r() * 380;
        const y = 10 + r() * 380;
        const s = (1 + k * 0.8) * (0.7 + r() * 0.9);
        if (seasonId === 'carnival') return `<rect x="${f(x)}" y="${f(y)}" width="${f(4 * s)}" height="${f(2.4 * s)}" transform="rotate(${f(r() * 180)} ${f(x)} ${f(y)})" fill="${['#ff7ac2', '#ffd45e', '#8be9ff', '#b79bff', '#8ff0a4'][Math.floor(r() * 5)]}"/>`;
        if (seasonId === 'summer') return `<circle cx="${f(x)}" cy="${f(y)}" r="${f(1.3 * s)}" fill="#fff3b0"/><circle cx="${f(x)}" cy="${f(y)}" r="${f(4.4 * s)}" fill="#ffe27a" opacity=".22"/>`;
        return `<circle cx="${f(x)}" cy="${f(y)}" r="${f(1.5 * s)}" fill="#fff" opacity="${(0.5 + r() * 0.5).toFixed(2)}"/>`;
    }).join('');
    return svgUrl(`<svg xmlns="http://www.w3.org/2000/svg" width="400" height="400">${bits}</svg>`);
}

function weatherHtml(seasonId, { front = false } = {}) {
    const sheets = front ? [2] : [0, 1];
    return `<div class="eld-weather eld-weather--${front ? 'front' : 'back'}" aria-hidden="true">${sheets.map((k) => `<i class="eld-weather__sheet eld-weather__sheet--${k}" style="background-image:url('${weatherSheet(seasonId, k)}')"></i>`).join('')}</div>`;
}

/** The place alone: sky, far, mid (behind Eldhorn). The near layer and the mist go in front of him. */
export function sceneHtml(seasonId, { lite = false } = {}) {
    const layers = placeLayers(seasonId);
    const img = (k) => `<img class="eld-place eld-place--${k}" src="${layers[k]}" alt="" draggable="false">`;
    return `<div class="eld-scene eld-scene--${seasonId}${lite ? ' is-still' : ''}" aria-hidden="true">${img('sky')}${img('far')}${img('mid')}${lite ? '' : weatherHtml(seasonId)}</div>`;
}

/**
 * The one raid world: the place, Eldhorn inside his shield, the near ground and the mist.
 * `rows` are the raid's classes; `pct` how much of the shield is broken.
 */
export function worldHtml(season, { rows = [], pct = 0, broken = false, legendary = false, mood = 'proud', focusId = '', id = 'eld', lite = false, showLogos = true, button = false } = {}) {
    const c = coatFor(season.id);
    return `<div class="eld-world eld-world--${season.id}${broken ? ' is-broken' : ''}${lite ? ' is-lite' : ''}" style="--eld-light:${c.light};--eld-glow:${c.hornGlow}">
        ${sceneHtml(season.id, { lite })}
        <div class="eld-stage">
            <span class="eld-stage__halo" aria-hidden="true"></span>
            <div class="eld-stage__stag">${eldhornHtml(season.id, { mood, crown: legendary, title: season.title })}</div>
            <div class="eld-stage__shield">${shieldSvg(season.id, rows, { pct, broken, focusId, id, showLogos, button })}</div>
        </div>
        <img class="eld-place eld-place--near" src="${placeLayers(season.id).near}" alt="" draggable="false">
        ${lite ? '' : weatherHtml(season.id, { front: true })}
        <span class="eld-world__mist" aria-hidden="true"></span>
    </div>`;
}
