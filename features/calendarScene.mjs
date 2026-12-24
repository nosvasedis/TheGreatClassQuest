/**
 * The Quest Calendar's picture: one drawn landscape for each month of the year, like the
 * picture on a wall calendar. The land takes its colours from the Quest World's own month
 * looks (features/questWorld/monthLook.mjs), so the two agree about the season.
 * Pure strings: no state, no DOM. Drawn by ui/tabs/calendarAlmanac.js.
 */
import { MONTH_LOOKS, monthLookFor } from './questWorld/monthLook.mjs';

const INK = '#2b0f14';

const SKY = {
    autumn: ['#f3a65e', '#ffe6bd'], winter: ['#6ea9e8', '#e3f1ff'],
    spring: ['#69c0f4', '#e6f8ff'], summer: ['#2fa9ea', '#d2f3ff'],
};
const SKY_OF = { november: ['#93a8c4', '#f6e2cb'], december: ['#3d5fae', '#cfe3fb'], february: ['#8fb4ee', '#ffe3ee'] };

const tree = (x, y, s, fill) => `<g transform="translate(${x} ${y}) scale(${s})"><path d="M-5 0v-26H5V0z" fill="#7b4520"/><path d="M0-86c22 0 30 16 27 27 12 5 11 30-9 32h-38c-19-3-20-27-8-32-3-12 6-27 28-27z" fill="${fill}"/></g>`;
const fir = (x, y, s, fill, snow) => `<g transform="translate(${x} ${y}) scale(${s})"><path d="M-5 0v-14H5V0z" fill="#7b4520"/><path d="M0-92-22-56h9l-20 26h12l-16 20h74L21-30h12L13-56h9z" fill="${fill}"/>${snow ? '<path d="M0-92-14-69l8 5 6-4 7 5 7-6z" fill="#fff"/>' : ''}</g>`;

/** What stands in the foreground: the month's own things, at the left and right of the picture. */
const PROPS = {
    september: `<g transform="translate(210 132)"><path d="M-34 0c-6-30 12-46 34-46S40-30 34 0z" fill="#e9b949"/><path d="M-37-18c20 8 54 8 74 0" fill="none"/></g><g transform="translate(1015 134)"><path d="M-46 0v-46h92V0z" fill="#c8453b"/><path d="M-54-44 0-80l54 36z" fill="#7a2b34"/><path d="M-11 0v-26h22V0z" fill="#ffe39a"/></g>`,
    october: `<g transform="translate(205 134)"><ellipse cx="0" cy="-20" rx="31" ry="22" fill="#ef7d22"/><ellipse cx="0" cy="-20" rx="13" ry="22" fill="#ff9a3c"/><path d="M-2-41c0-8 4-12 10-13" fill="none" stroke-width="6"/></g><g transform="translate(262 137)"><ellipse cx="0" cy="-13" rx="21" ry="15" fill="#ef7d22"/><ellipse cx="0" cy="-13" rx="8" ry="15" fill="#ff9a3c"/><path d="M0-28v-8" stroke-width="5"/></g><g transform="translate(1010 134)"><ellipse cx="0" cy="-18" rx="28" ry="20" fill="#f29233"/><ellipse cx="0" cy="-18" rx="11" ry="20" fill="#ffae57"/><path d="M0-37v-9" stroke-width="6"/></g>`,
    november: `<g transform="translate(220 132)"><path d="M0 0v-52" fill="none"/><path d="M-44-50C-40-84 40-84 44-50c-9-7-20-7-29 0-9-7-21-7-30 0-9-7-20-7-29 0z" fill="#cf3b4c"/></g><g transform="translate(1000 134)"><path d="M-30 0c-3-24 10-34 30-34S33-24 30 0z" fill="#c0702c"/><path d="M-8-22 2-14 12-26" fill="none"/></g>`,
    december: `<g transform="translate(225 136)"><path d="M-6 0v-14H6V0z" fill="#7b4520"/><path d="M0-106-26-68h10l-24 28h14L-44-12h88L26-40h14L16-68h10z" fill="#1f7a55"/><g stroke-width="2"><circle cx="-10" cy="-58" r="5" fill="#ffd04a"/><circle cx="12" cy="-42" r="5" fill="#ff5a6e"/><circle cx="-18" cy="-26" r="5" fill="#6ec7ff"/><circle cx="18" cy="-20" r="5" fill="#ffd04a"/></g><path d="m0-122 5 11 12 1-9 8 3 12-11-6-11 6 3-12-9-8 12-1z" fill="#ffd04a"/></g><g transform="translate(1010 136)"><path d="M-28 0v-30h56V0z" fill="#d8344b"/><path d="M-34-28h68v-13h-68z" fill="#ef5268"/><path d="M-6 0v-41H6V0z" fill="#ffd04a"/><path d="M0-42c-20-20-28 2 0 0 28 2 20-20 0 0z" fill="#ffd04a"/></g>`,
    january: `<g transform="translate(225 136)"><circle cx="0" cy="-22" r="24" fill="#fff"/><circle cx="0" cy="-58" r="18" fill="#fff"/><path d="M-15-72h30M-10-73v-18h20v18z" fill="#2f4d8f"/><path d="M0-58l17 4-17 3z" fill="#ff8a2b"/><path d="M-17-43c10 6 24 6 34 0" fill="none" stroke="#d8344b" stroke-width="7"/><g fill="${INK}" stroke="none"><circle cx="-6" cy="-63" r="2.500"/><circle cx="6" cy="-63" r="2.500"/><circle cx="0" cy="-28" r="2.500"/><circle cx="0" cy="-18" r="2.500"/></g></g><g transform="translate(1010 134)"><path d="M-44-10h82c8 0 10-10 4-14M-30-10v-16M20-10v-16M-40-28h72" fill="none" stroke-width="6"/></g>`,
    february: `<g transform="translate(1012 134)"><path d="M0 0c-3-22 2-34 0-52" fill="none" stroke-width="6"/><path d="M0-52c-26-30-46 4 0 34 46-30 26-64 0-34z" fill="#ef5e84"/></g>`,
    march: `<g transform="translate(236 84)"><path d="M0-34 24-4 0 34-24-4z" fill="#ff5a6e"/><path d="M0-34 24-4H0z" fill="#ffd04a"/><path d="M0 34c14 12-10 20 6 34 10 9-4 14 2 20" fill="none"/></g><g transform="translate(1010 135)"><path d="M0 0v-34M0-8c-16-4-20-14-20-20 14 0 20 10 20 20zM0-14c14-3 18-11 18-18-13 0-18 9-18 18z" fill="#58a94b"/><circle cx="0" cy="-42" r="13" fill="#ffd93b"/></g>`,
    april: `<g transform="translate(215 137)">${[-36, 0, 36].map((x, i) => `<path d="M${x} 0v-34" fill="none" stroke="#2f7d3c" stroke-width="6"/><path d="M${x - 13}-54l8 9 5-12 5 12 8-9c3 20-3 29-13 29s-16-9-13-29z" fill="${['#ff5f7e', '#ffd84a', '#b57cf0'][i]}"/>`).join('')}</g><g transform="translate(1012 136)"><ellipse cx="0" cy="-19" rx="17" ry="22" fill="#6ec7ff"/><path d="m-16-20 8 7 8-7 8 7 8-7" fill="none" stroke="#fff"/><ellipse cx="34" cy="-15" rx="13" ry="17" fill="#ff8fb0"/></g>`,
    may: `<g transform="translate(215 137)">${[-38, 0, 36].map((x, i) => `<path d="M${x} 0c4-16-4-22 0-38" fill="none" stroke="#2f7d3c" stroke-width="5"/><circle cx="${x}" cy="${-46 + i * 3}" r="16" fill="#ee3b33"/><circle cx="${x}" cy="${-46 + i * 3}" r="5" fill="${INK}"/>`).join('')}</g><g transform="translate(1012 100)"><circle cx="0" cy="0" r="27" fill="none" stroke="#3f8f45" stroke-width="12"/><g stroke-width="2.500">${[0, 72, 144, 216, 288].map((a, i) => `<circle cx="${(27 * Math.cos(a / 57.3)).toFixed(1)}" cy="${(27 * Math.sin(a / 57.3)).toFixed(1)}" r="9" fill="${['#ff7f9f', '#ffd84a', '#fff', '#c9a4ff', '#ff7f9f'][i]}"/>`).join('')}</g></g>`,
    june: `<g transform="translate(220 137)"><path d="M6 0-6-72" fill="none" stroke-width="6"/><path d="M-58-50C-54-92 30-104 46-66z" fill="#ff6f61"/><path d="M-26-58c-2-22 8-34 20-34 12 0 22 10 22 26z" fill="#fff3d0"/></g><g transform="translate(1012 135)"><circle cx="0" cy="-22" r="23" fill="#fff"/><path d="M0-45c-14 12-14 34 0 46 14-12 14-34 0-46z" fill="#ffd23f"/></g>`,
    summer: `<g transform="translate(228 128)"><path d="M-46-14h92L32 6h-64z" fill="#c8453b"/><path d="M0-14v-74" fill="none" stroke-width="5"/><path d="M6-84c30 14 40 40 40 62H6z" fill="#fff"/><path d="M-6-74c-18 14-26 32-28 52h28z" fill="#ffd23f"/></g><g transform="translate(1010 135)"><path d="M0 0c-4-30 2-52 10-66" fill="none" stroke="#8a5a2b" stroke-width="8"/><path d="M10-66c-16-20-38-14-46 2 16-4 30-4 46-2zM10-66c14-22 38-18 46 0-16-4-30-2-46 0zM10-66C-6-60-14-44-12-32c8-12 14-22 22-34z" fill="#3f9b4f"/></g>`,
};

const NIGHT = ['#1d2763', '#e58f73'];

/** What drifts through the picture. Drawn as a handful of small HTML bits, never as SVG motion. */
export const SCENE_DRIFT = Object.freeze({
    september: 'leaf', october: 'leaf', november: 'leaf', december: 'snow', january: 'snow', february: 'petal',
    march: '', april: 'petal', may: '', june: '', summer: '',
});

/**
 * The month's landscape. `month` is 0 to 11; `progress` (0 to 1) is how far the month has gone:
 * the sun has travelled that far across the sky. `night` is the same land after dusk (the day log).
 */
export function monthSceneSvg(month, { progress = 0.5, night = false } = {}) {
    const key = monthLookFor(new Date(2026, month, 15));
    const look = MONTH_LOOKS[key];
    const sky = SKY_OF[key] || SKY[look.base];
    const p = Math.max(0, Math.min(1, Number(progress) || 0));
    const sunX = Math.round(330 + p * 540);
    const sunY = Math.round(94 - Math.sin(p * Math.PI) * 18);
    const snowy = look.snow > 0.3;
    const wood = snowy && key !== 'february'
        ? [[66, 118, 0.9], [126, 126, 0.7], [335, 118, 0.62], [860, 116, 0.6], [1100, 124, 0.85], [1160, 118, 1]].map(([x, y, s], i) => fir(x, y, s, look.fir[i % look.fir.length], true)).join('')
        : [[62, 122, 0.95], [122, 128, 0.72], [338, 118, 0.6], [862, 118, 0.62], [1102, 126, 0.8], [1162, 120, 1]].map(([x, y, s], i) => tree(x, y, s, look.leafy[i % look.leafy.length])).join('');
    const sea = key === 'summer' ? `<path d="M0 104h1200v60H0z" fill="#25a0cf"/><path d="M40 118h90M330 116h70M520 122h120M820 116h80M1080 120h70" fill="none" stroke="#fff" stroke-width="4" opacity=".7"/>` : '';
    // The sky is a CSS background: an SVG gradient id would stop working while the first picture that owns it is hidden.
    const [top, low] = night ? NIGHT : sky;
    const stars = night ? '<path d="M120 70h.1M210 58h.1M470 62h.1M585 56h.1M760 60h.1M905 72h.1M1050 58h.1" stroke="#fff3c4" stroke-width="5" stroke-linecap="round"/>' : '';
    return `<svg class="qa-scene${night ? ' qa-scene--night' : ''}" data-look="${key}" style="background:linear-gradient(180deg,${top},${low})" viewBox="0 0 1200 150" preserveAspectRatio="xMidYMax slice" aria-hidden="true" focusable="false">
        ${stars}
        <g stroke="${INK}" stroke-width="3.500" stroke-linejoin="round" stroke-linecap="round">
            ${night ? '' : `<circle cx="${sunX}" cy="${sunY}" r="21" fill="#ffd84a"/>`}
            <path d="M370 134 520 76l74 34 70-46 160 72z" fill="${snowy ? '#a9c0e2' : '#9db3d8'}"/>
            ${look.peaks > 0.3 ? '<path d="m520 76-27 10 12 6 14-7 14 9 13-9zM664 64l-22 15 12 5 10-7 13 8 15-9z" fill="#fff"/>' : ''}
            <path d="M-10 160v-44c130-42 260-34 400-12s270-34 420-10 260 8 400-6v72z" fill="${look.grass[1]}"/>
            ${sea}${wood}
            <path d="M-10 170v-34c150-22 270-12 420-6s300-10 440-6 240 8 360-6v52z" fill="${key === 'summer' ? '#f0d79a' : look.grass[2]}"/>
            ${PROPS[key].replace(/translate\(([\d.]+) ([\d.]+)\)">/, 'translate($1 $2) scale(.8)">').replace(/(<\/g><g transform="translate\((?:1\d{3}|262) [\d.]+\))">/g, '$1 scale(.8)">')}
        </g>
        ${night ? '<path d="M-10-60h1220v230H-10z" fill="#1b1f63" opacity=".42"/>' : ''}
        ${night ? `<circle cx="${sunX}" cy="84" r="19" fill="#fff3c4" stroke="${INK}" stroke-width="3.500"/><circle cx="${sunX - 6}" cy="79" r="4" fill="#ecd99a"/><circle cx="${sunX + 6}" cy="90" r="3" fill="#ecd99a"/>` : ''}
    </svg>`;
}

/** The almanac's dial on the header: half day, half night. */
export const ALMANAC_CREST = `<svg viewBox="0 0 64 64" focusable="false"><g stroke="${INK}" stroke-width="3.500" stroke-linejoin="round"><circle cx="32" cy="32" r="28" fill="#f0b94a"/><path d="M32 10a22 22 0 0 0 0 44z" fill="#ffe27a"/><path d="M32 10a22 22 0 0 1 0 44z" fill="#2b3f9e"/></g><circle cx="22" cy="32" r="5" fill="#f58a1f"/><path d="M22 20v4M22 40v4M12.500 32h3M15 25l2.500 2.500M15 39l2.500-2.500" stroke="#f58a1f" stroke-width="3" stroke-linecap="round"/><path d="M45 25a8 8 0 1 0 3 12 8 8 0 0 1-3-12z" fill="#fff3c4"/></svg>`;
