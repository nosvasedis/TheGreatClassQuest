// /features/trainingGrounds/places.mjs: the four painted places of the Training Grounds.
// Decoration only (aria-hidden, no pointer events), pure markup, painted once per board:
//   hoard    the magpie's great autumn oak, with the magpie asleep in its shiny nest
//   map      the night sea, with the class's ship under the moon
//   council  the honey-stone council hall
//   story    the weaver's cottage at dusk
// The same drawings dress the How to play book and the star windows. Form comes from light
// (paint.mjs), never from ink lines. Moving parts are their own elements, so an animation only
// ever moves a finished picture (transform and opacity).
import { artId, contact, lights, lin, rad, solid } from './paint.mjs';

export { artId };

const range = (n, fn) => Array.from({ length: n }, (_, i) => fn(i)).join('');
const ro = (n) => Math.round(n * 10) / 10;

/** The magpie that loves shiny things. Asleep or awake is a class on any parent: .is-awake opens the eye. */
export function magpieSvg() {
    const id = artId('tgd');
    const plume = (d, fill, o = 1) => `<path d="${d}" fill="url(#${id}${fill})" opacity="${o}"/>`;
    return `<svg class="tg-magpie" viewBox="0 0 420 300" focusable="false" aria-hidden="true">
        <defs>${lights(id, '#0b0c2c')}
            ${rad(`${id}b`, ['0 #7d8ed2', '.3 #4a599c', '.68 #2a3268', '1 #161a40'], '.34 .16 .95')}
            ${rad(`${id}h`, ['0 #93a5e6', '.28 #5464ab', '.66 #2c356e', '1 #171b44'], '.38 .14 .88')}
            ${rad(`${id}w`, ['0 #fffdf6', '.55 #f4e9dc', '1 #b9acc4'], '.36 .22 .9')}
            ${lin(`${id}p`, ['0 #3f62c4', '.45 #2391b4', '.8 #3cc6b8', '1 #a4f0d4'], '0 0 1 .7')}
            ${lin(`${id}q`, ['0 #2b4596', '.55 #1b7396', '1 #2ea79f'], '0 0 1 .7')}
            ${lin(`${id}t`, ['0 #1f2a62', '.45 #1f7f9a', '.8 #45c9b8', '1 #b3f5dc'], '0 1 1 0')}
            ${lin(`${id}u`, ['0 #182050', '.55 #1a6284', '1 #2fa39c'], '0 1 1 0')}
            ${lin(`${id}k`, ['0 #ffe694', '.5 #ffbd3b', '1 #d9801a'])}
            ${rad(`${id}e`, ['0 #ffffff', '.75 #f3f2fb', '1 #bfc2de'], '.4 .35 .7')}
            ${rad(`${id}i`, ['0 #5b6bb8', '.6 #1c2150', '1 #0b0d2b'], '.35 .3 .8')}
            ${lin(`${id}g`, ['0 #fff2b0', '.5 #ffc637', '1 #c97a10'], '0 0 1 1')}
        </defs>
        <g class="tg-magpie__tail">${plume('M262 214C306 210 356 178 392 122C396 158 376 188 344 206C316 220 288 226 264 224Z', 'u')}${plume('M258 196C318 178 372 128 402 74C408 116 390 152 356 178C324 202 288 214 260 212Z', 'q')}${plume('M256 176C318 146 370 96 408 40C412 80 396 116 362 146C328 176 290 192 258 196Z', 't')}<path d="M270 178C324 150 368 106 402 54" fill="none" stroke="#d6fff0" stroke-opacity=".5" stroke-width="2"/></g>
        <g class="tg-magpie__body">
            <path d="M96 166C92 96 176 78 232 118C284 152 300 208 262 244C222 278 140 276 110 240C98 222 96 192 96 166Z" fill="url(#${id}b)"/>
            <path d="M102 196C138 172 200 204 208 264C166 276 128 264 110 240C103 228 100 210 102 196Z" fill="url(#${id}w)"/>
            <path d="M118 214q10 8 22 5M130 232q11 8 24 4M152 214q9 8 20 6M156 246q10 6 22 2" fill="none" stroke="#a99bb8" stroke-opacity=".5" stroke-width="2.500" stroke-linecap="round"/>
            <path d="M178 152C230 136 288 166 306 222C300 232 288 232 276 228C228 230 180 206 178 152Z" fill="#0b0c2c" opacity=".34"/>
            ${plume('M200 196C236 188 282 200 304 214C268 226 226 226 200 206Z', 'q')}${plume('M188 178C228 164 284 180 304 206C268 214 216 214 190 196Z', 'p', 0.92)}${plume('M178 150C226 130 282 156 300 194C256 200 208 196 182 176Z', 'p')}
            <path d="M188 158C224 146 264 162 288 186M192 180C230 172 270 186 294 204" fill="none" stroke="#e2fff8" stroke-opacity=".55" stroke-width="2"/>
            <path d="M176 150C192 138 210 137 226 143C212 160 196 168 178 172C173 164 172 156 176 150Z" fill="url(#${id}w)"/>
        </g>
        <g class="tg-magpie__head">
            <path d="M132 64C126 44 138 30 156 26C150 40 154 50 162 60ZM150 62C152 42 168 34 186 38C174 48 172 58 174 70Z" fill="url(#${id}h)"/>
            <path d="M70 126C62 80 100 50 142 54C186 58 206 98 192 138C180 172 142 186 108 176C86 170 74 150 70 126Z" fill="url(#${id}h)"/>
            <path d="M96 78C112 62 146 60 166 78C146 70 116 72 96 78Z" fill="#dfe6ff" opacity=".6"/><path d="M190 128C188 156 160 178 120 176C158 170 178 152 190 128Z" fill="#7fa4ff" opacity=".28"/>
            <path d="M80 114C48 110 24 122 8 146C34 148 58 144 82 136Z" fill="url(#${id}k)"/><path d="M8 146C32 158 60 156 84 144L82 134C58 143 34 148 8 146Z" fill="#b8640f"/><path d="M26 132C42 121 58 118 76 119" fill="none" stroke="#fffbe0" stroke-opacity=".85" stroke-width="3" stroke-linecap="round"/>
            <ellipse cx="146" cy="148" rx="16" ry="9" fill="#ff8f9a" fill-opacity=".42"/>
            <g class="tg-magpie__open"><circle cx="118" cy="113" r="25" fill="#0b0c2c" opacity=".4"/><circle cx="118" cy="112" r="23" fill="url(#${id}e)"/><circle cx="110" cy="114" r="14" fill="url(#${id}i)"/><circle cx="105" cy="108" r="5" fill="#fff"/><circle cx="115" cy="120" r="2.500" fill="#b9c6ff"/><path d="M92 95C104 80 130 79 144 96C130 88 106 88 92 95Z" fill="#171b44"/><g class="tg-magpie__loot"><path fill-rule="evenodd" d="M14 152a20 20 0 1 0 .1 0ZM14 160a12 12 0 1 1 -.1 0Z" fill="url(#${id}g)"/><path d="M2 190L14 180L26 190L14 206Z" fill="#ff5d73"/><path d="M2 190L14 180L14 206Z" fill="#ffb3bd"/><path d="M14 190L26 190L14 206Z" fill="#b8213f"/></g></g>
            <path class="tg-magpie__shut" d="M98 112C106 126 130 126 140 110" fill="none" stroke="#e8edff" stroke-width="5" stroke-linecap="round"/>
        </g>
    </svg>`;
}

/** The nest: twigs, and everything shiny the magpie has carried home. */
function nestSvg() {
    const id = artId('tgn');
    const twig = (i) => { const x = 8 + ((i * 61) % 380); const y = 62 + ((i * 23) % 62); return `M${x} ${y}q${40 + (i % 3) * 14} ${i % 2 ? 18 : -14} ${84 + (i % 4) * 9} ${i % 3 ? 5 : -6}`; };
    const coin = (x, y) => `<ellipse cx="${x}" cy="${y + 4}" rx="24" ry="11" fill="#a8610c"/><ellipse cx="${x}" cy="${y}" rx="24" ry="11" fill="url(#${id}g)"/><ellipse cx="${x - 3}" cy="${y - 1}" rx="15" ry="6" fill="#fff6c9" opacity=".5"/>`;
    const gem = (x, y, a, b, c) => `<g transform="translate(${x} ${y})"><path d="M-26 0L-12 -18H12L26 0L0 26Z" fill="${b}"/><path d="M-26 0L-12 -18L-8 0Z" fill="${a}"/><path d="M-12 -18H12L8 0H-8Z" fill="#fff" opacity=".6"/><path d="M8 0H26L0 26Z" fill="${c}"/><path d="M-8 0H8L0 26Z" fill="${a}" opacity=".55"/></g>`;
    return `<svg class="tg-nest__twigs" viewBox="0 0 480 160" focusable="false" aria-hidden="true"><defs>${lights(id, '#2a0e04')}
        ${lin(`${id}g`, ['0 #fffbd6', '.35 #ffd85c', '.75 #f0a41f', '1 #b96a0c'], '0 0 .7 1')}${rad(`${id}b`, ['0 #c98a4e', '.45 #8d5527', '1 #3d1d0b'], '.4 .08 .85')}</defs>
        ${contact(id, 240, 146, 220, 16)}
        ${coin(92, 50)}${coin(338, 44)}${coin(384, 52)}<path d="M38 48L34 14L54 32L70 6L86 32L106 14L100 50Z" fill="url(#${id}g)"/><path d="M70 6L86 32L106 14L100 50H74Z" fill="#a85c08" opacity=".3"/><path d="M38 44Q70 52 101 44L100 50Q70 58 38 50Z" fill="#fff3b8" opacity=".7"/>${solid(id, 'o', 'circle cx="70" cy="37" r="6"', '#ff5d73')}${coin(134, 42)}
        ${gem(426, 42, '#a8f0ff', '#3fb9e2', '#156f9f')}${gem(308, 44, '#d4ffb0', '#74c94c', '#2f7a28')}
        <path d="M6 62C40 40 440 40 474 62C470 118 400 154 240 154S10 118 6 62Z" fill="url(#${id}b)"/>
        <g fill="none" stroke-linecap="round"><path d="${range(18, twig)}" stroke="#2f1507" stroke-opacity=".6" stroke-width="7" transform="translate(1 3)"/><path d="${range(18, twig)}" stroke="#96602f" stroke-width="6"/><path d="${range(18, twig)}" stroke="#eec084" stroke-opacity=".85" stroke-width="2" transform="translate(-1 -1.500)"/></g></svg>`;
}

/** Three sleepy letters over the magpie's head. */
const snoreHtml = '<span class="tg-snore" aria-hidden="true"><b>z</b><b>z</b><b>Z</b></span>';

function hoardPlace() {
    const id = artId();
    const tints = ['a', 'b', 'y', 'r'];
    const leaf = (x, y, r, t, k = 1) => `<g transform="translate(${ro(x)} ${ro(y)}) rotate(${r}) scale(${k})"><path d="M0 -17C13 -9 13 8 0 17C-13 8 -13 -9 0 -17Z" fill="url(#${id}l${t})"/><path d="M0 -14V13" stroke="#fff2c4" stroke-opacity=".45" stroke-width="1.200"/></g>`;
    // Every puff of the crown is a ball in the light: one round gradient, drawn over each circle.
    const crown = (y, r, tone, seed) => `<g fill="url(#${id}${tone})">${range(15, (i) => `<circle cx="${i * 88 - 10}" cy="${y + (((i + seed) * 37) % 5) * 9 - (Math.abs(i - 7) < 4 ? 26 : 0)}" r="${r + (((i + seed) * 13) % 4) * 7}"/>`)}</g>`;
    const tree = (x, h, o) => `<g opacity="${o}"><path d="M${x - 8} 562L${x - 5} ${556 - h}H${x + 5}L${x + 8} 562Z" fill="url(#${id}k)"/>${[[0, -20, 54], [-36, 6, 38], [36, 8, 40], [4, 16, 34]].map(([dx, dy, r]) => `<circle cx="${x + dx}" cy="${560 - h + dy}" r="${r}" fill="url(#${id}f)"/>`).join('')}</g>`;
    const groove = (d, w) => `<path d="${d}" stroke="#2b1105" stroke-opacity=".34" stroke-width="${w}"/><path d="${d}" stroke="#ffcf94" stroke-opacity=".26" stroke-width="2" transform="translate(${w * 0.62} 0)"/>`;
    return `<svg class="tg-place__paint" viewBox="0 0 1200 700" preserveAspectRatio="xMidYMax slice" focusable="false">
        <defs>${lights(id, '#2a0f06')}
            ${lin(`${id}s`, ['0 #8fd0e6', '.45 #d5eedd', '.8 #ffe9b4', '1 #ffd795'])}
            ${lin(`${id}t`, ['0 #35180a', '.1 #6b3a1b', '.26 #a3673a', '.4 #b57848', '.58 #96592c', '.8 #6d3a1a', '1 #331508'], '0 0 1 0')}
            ${lin(`${id}u`, ['0 #1e0a03 .72', '.2 #1e0a03 .16', '.62 #1e0a03 0', '1 #1e0a03 .42'])}
            ${lin(`${id}k`, ['0 #c98a52', '1 #6d3d1c'], '0 0 1 0')}
            ${rad(`${id}f`, ['0 #ffe08a', '.5 #f5b04a', '1 #cf7a2c'], '.34 .26 .8')}
            ${rad(`${id}c1`, ['0 #ef7a34', '.45 #c84a1c', '1 #7c2409'], '.36 .8 .9')}${rad(`${id}c2`, ['0 #ffc266', '.45 #ef8a26', '1 #ab4a0e'], '.36 .78 .9')}${rad(`${id}c3`, ['0 #fff0ae', '.4 #ffc64a', '1 #d9831d'], '.38 .74 .9')}
            ${lin(`${id}la`, ['0 #ffd27a', '1 #d8781a'], '0 0 1 1')}${lin(`${id}lb`, ['0 #ff9d5c', '1 #bd4312'], '0 0 1 1')}${lin(`${id}ly`, ['0 #fff0a6', '1 #eda425'], '0 0 1 1')}${lin(`${id}lr`, ['0 #ff7e58', '1 #a32c12'], '0 0 1 1')}
            ${lin(`${id}m`, ['0 #cdd070', '.25 #96a644', '1 #4c5c22'])}${lin(`${id}n`, ['0 #a5b44c', '.3 #6d8034', '1 #35431a'])}
            ${rad(`${id}g`, ['0 #ffe9ad .5', '.5 #ffd68a .16', '1 #ffd68a 0'], '.5 .5 .5')}
        </defs>
        <rect width="1200" height="700" fill="url(#${id}s)"/>
        <path d="M0 470Q80 420 200 470V600H0ZM1000 480Q1100 410 1200 460V600H1000Z" fill="#f6d59a"/><path d="M0 510Q90 470 200 520V600H0ZM1000 520Q1090 470 1200 506V600H1000Z" fill="#e2b468"/>
        ${tree(34, 180, 0.95)}${tree(1166, 190, 0.95)}
        <path d="M-10 700V560Q80 532 220 566H980Q1110 530 1210 556V700Z" fill="url(#${id}m)"/><path d="M-10 700V622Q200 588 600 616T1210 610V700Z" fill="url(#${id}n)"/>
        <g transform="translate(-72 0) scale(1.12 1)">${contact(id, 600, 676, 640, 34)}<path d="M92 -10C104 180 96 380 78 490C62 580 10 640 -30 668C60 664 120 690 170 676C230 660 280 690 340 678H860C930 690 980 664 1040 678C1090 690 1150 660 1230 668C1180 636 1136 580 1122 490C1104 380 1096 180 1108 -10Z" fill="url(#${id}t)"/>
        <path d="M92 -10C104 180 96 380 78 490C62 580 10 640 -30 668C60 664 120 690 170 676C230 660 280 690 340 678H860C930 690 980 664 1040 678C1090 690 1150 660 1230 668C1180 636 1136 580 1122 490C1104 380 1096 180 1108 -10Z" fill="url(#${id}u)"/>
        <ellipse cx="450" cy="330" rx="430" ry="330" fill="url(#${id}g)"/>
        <g fill="none" stroke-linecap="round">${groove('M160 130C172 300 150 460 124 600', 9)}${groove('M232 150C220 260 248 380 214 640', 7)}${groove('M1046 130C1030 300 1052 470 1080 610', 9)}${groove('M966 160C984 300 950 430 984 650', 7)}${groove('M420 610C410 640 430 660 410 676', 6)}${groove('M610 624C600 646 616 660 606 678', 6)}${groove('M786 612C796 640 776 660 792 676', 6)}${groove('M330 100C344 210 322 300 336 390', 4)}${groove('M880 110C866 220 890 310 872 400', 4)}</g>
        </g>${crown(-6, 66, 'c1', 0)}${crown(-26, 62, 'c2', 3)}${crown(-52, 60, 'c3', 1)}
        ${range(38, (i) => leaf((i * 263) % 1200, 4 + ((i * 47) % 62), (i * 67) % 180, tints[i % 4], 0.8 + (i % 3) * 0.22))}${range(26, (i) => leaf((i * 197) % 1200, 650 + ((i * 31) % 44), 70 + ((i * 53) % 60), tints[(i + 1) % 4], 0.9))}
    </svg>
    <span class="tg-place__leaves">${range(7, (i) => `<i style="--i:${i}"></i>`)}</span>
    <div class="tg-nest">${magpieSvg()}${nestSvg()}${snoreHtml}</div>`;
}

/** The class's little ship: hull, two sails and a lantern. */
export function shipSvg() {
    const id = artId('tgq');
    const port = (x) => `<circle cx="${x}" cy="118" r="5.500" fill="#4a210c"/><circle cx="${x}" cy="117.500" r="4" fill="#ffe99a"/>`;
    return `<svg class="tg-ship" viewBox="0 0 150 140" focusable="false" aria-hidden="true"><defs>${lights(id, '#200a18')}
        ${lin(`${id}s`, ['0 #ffffff', '.5 #fff0cf', '1 #dca96c'], '0 0 1 .6')}${lin(`${id}j`, ['0 #e6b272', '.5 #fff1cf', '1 #ffffff'], '0 .4 1 0')}
        ${lin(`${id}h`, ['0 #dc9455', '.35 #ab642e', '1 #54260f'])}${rad(`${id}g`, ['0 #fff3b0 .95', '.35 #ffd76a .5', '1 #ffd76a 0'], '.5 .5 .5')}</defs>
        <circle cx="134" cy="70" r="24" fill="url(#${id}g)"/>
        <path d="M69.500 6H74.500V100H69.500Z" fill="#7a4520"/><path d="M69.500 6H71.500V100H69.500Z" fill="#d99a5e"/>
        <path d="M78 20C116 30 128 58 122 84C108 78 92 78 78 84Z" fill="url(#${id}s)"/><path d="M78 40C100 44 116 52 124 62M78 62C96 62 112 66 123 74" fill="none" stroke="#b98450" stroke-opacity=".4" stroke-width="1.500"/><path d="M66 28C44 40 32 62 30 84C42 80 54 80 66 84Z" fill="url(#${id}j)"/>
        <path d="M74 0C84 5 90 2 100 6C90 10 84 9 74 14Z" fill="#ff5d73"/><path d="M74 7C84 10 90 7 100 6C90 10 84 9 74 14Z" fill="#b5243f"/>
        <path d="M12 94H138C134 118 118 132 96 132H50C28 132 16 116 12 94Z" fill="url(#${id}h)"/><path d="M12 94H138L137 100H13Z" fill="#ffd79a"/><path d="M18 108C50 113 100 113 133 108M26 120C54 125 96 125 124 120" fill="none" stroke="#3d1a08" stroke-opacity=".4" stroke-width="1.500"/><path d="M18 106.500C50 111.500 100 111.500 133 106.500" fill="none" stroke="#ffd7a0" stroke-opacity=".5" stroke-width="1"/>
        ${port(52)}${port(76)}${port(100)}<path d="M132.500 76H135.500V94H132.500Z" fill="#8a552b"/><circle cx="134" cy="70" r="7.500" fill="#ffe27a"/><circle cx="132" cy="68" r="3.500" fill="#fffbe0"/>
    </svg>`;
}

const wave = (y, amp, len, w = 1500) => `M-150 720V${y}${range(Math.ceil(w / len), () => `q${len / 4} ${-amp} ${len / 2} 0t${len / 2} 0`)}V720Z`;
const crest = (y, amp, len, w = 1500) => `M-150 ${y}${range(Math.ceil(w / len), () => `q${len / 4} ${-amp} ${len / 2} 0t${len / 2} 0`)}`;

function mapPlace() {
    const id = artId();
    const puff = (x, y, k, o) => `<g transform="translate(${x} ${y}) scale(${k})" opacity="${o}" fill="url(#${id}p)"><circle cx="0" cy="0" r="30"/><circle cx="38" cy="-16" r="38"/><circle cx="82" cy="-6" r="32"/><circle cx="112" cy="6" r="22"/><path d="M-26 4H132Q128 28 104 28H0Q-24 28 -26 4Z"/></g>`;
    return `<svg class="tg-place__paint" viewBox="0 0 1200 700" preserveAspectRatio="xMidYMax slice" focusable="false">
        <defs>${lights(id, '#0a0c34')}
            ${lin(`${id}s`, ['0 #0d1244', '.3 #232f86', '.56 #5257b8', '.74 #a48bd6', '.86 #f3b1bd', '1 #ffd6a6'])}
            ${rad(`${id}m`, ['0 #fff6d2 .85', '.34 #ffeab0 .34', '1 #ffeab0 0'], '.5 .5 .5')}
            ${rad(`${id}n`, ['0 #fffef4', '.5 #fff1c6', '.82 #f0d28c', '1 #cda15e'], '.36 .3 .8')}${rad(`${id}a`, ['0 #b98f55 .1', '.7 #b98f55 .42', '1 #fff6d6 .7'], '.42 .4 .6')}
            ${lin(`${id}l`, ['0 #fff0b4 .62', '.4 #ffe9a0 .22', '1 #ffe9a0 0'], '0 0 1 0')}
            ${lin(`${id}w`, ['0 #63a9e4', '.1 #3a80c6', '.5 #1d549a', '1 #0a2658'])}${lin(`${id}b`, ['0 #9cc4f0', '.12 #6a9ede', '.6 #3a6cb6', '1 #1d4a8c'])}
            ${rad(`${id}p`, ['0 #e9e4ff', '.55 #a9a4de', '1 #6b6bb4'], '.6 .16 .95')}
            ${lin(`${id}i`, ['0 #7a72c0', '.4 #433e88', '1 #211e54'], '.2 0 .7 1')}${lin(`${id}r`, ['0 #ffeec2 .7', '1 #ffeec2 0'])}
            ${rad(`${id}h`, ['0 #fff3b8 .95', '.3 #ffe27a .5', '1 #ffe27a 0'], '.5 .5 .5')}
        </defs>
        <rect width="1200" height="700" fill="url(#${id}s)"/>
        <g fill="#fff">${range(58, (i) => `<circle cx="${(i * 211) % 1200}" cy="${(i * 97) % 390}" r="${1.1 + (i % 4) * 0.6}" opacity="${0.4 + (i % 5) * 0.12}"/>`)}</g>
        <circle cx="1040" cy="130" r="250" fill="url(#${id}m)"/><circle cx="1040" cy="130" r="68" fill="url(#${id}n)"/><g fill="url(#${id}a)"><circle cx="1018" cy="110" r="13"/><circle cx="1060" cy="150" r="17"/><circle cx="1064" cy="102" r="7"/><circle cx="1024" cy="158" r="6"/></g>
        ${puff(74, 210, 0.95, 0.6)}${puff(832, 250, 0.72, 0.5)}${puff(478, 118, 0.5, 0.36)}
        <path d="M0 552C40 520 74 470 118 470C160 470 176 506 220 520C260 532 290 548 310 566H0Z" fill="url(#${id}i)"/><path d="M118 470C160 470 176 506 220 520C176 516 150 492 118 482C82 494 50 524 0 556V552C40 520 74 470 118 470Z" fill="#b9b2f0" opacity=".5"/>
        <circle cx="129" cy="343" r="60" fill="url(#${id}h)"/>
        ${solid(id, 'c', 'path d="M104 474L112 366H146L154 474Z"', '#fff3e2')}${solid(id, 'c', 'path d="M109 408H149L151 436H107Z"', '#ee5a72')}${solid(id, 'c', 'path d="M104 366H154V355H104Z"', '#9760b0')}<path d="M114 355V332H144V355Z" fill="#fff0a8"/><path d="M122 355V332M136 355V332" stroke="#a3601f" stroke-opacity=".5" stroke-width="1.500"/>${solid(id, 'c', 'path d="M108 333Q129 296 150 333Z"', '#ee5a72')}
        <path d="${wave(556, 14, 150)}" fill="url(#${id}b)"/><path d="${crest(557, 14, 150)}" fill="none" stroke="#e4f2ff" stroke-opacity=".6" stroke-width="2"/>
        <g fill="url(#${id}r)"><ellipse cx="1040" cy="572" rx="74" ry="5"/><ellipse cx="1036" cy="588" rx="52" ry="4"/><ellipse cx="1046" cy="602" rx="66" ry="4"/></g>
    </svg>
    <svg class="tg-place__paint tg-place__beam" viewBox="0 0 1200 700" preserveAspectRatio="xMidYMax slice" focusable="false"><path d="M144 342L700 236V448Z" fill="url(#${id}l)"/></svg>
    <span class="tg-place__sail">${shipSvg()}</span>
    <svg class="tg-place__paint tg-place__waves" viewBox="0 0 1200 700" preserveAspectRatio="xMidYMax slice" focusable="false"><path d="${wave(604, 18, 200)}" fill="url(#${id}w)"/><path d="${crest(605, 18, 200)}" fill="none" stroke="#dcf0ff" stroke-opacity=".75" stroke-width="2.500"/><g fill="none" stroke="#bfe0fb" stroke-opacity=".5" stroke-width="2.500" stroke-linecap="round"><path d="M90 640q14 -9 28 0t28 0M430 656q14 -9 28 0t28 0M730 636q14 -9 28 0t28 0M1010 660q14 -9 28 0t28 0"/></g></svg>`;
}

function hallWindow(x, id) {
    const glass = 'M-54 256V84C-54 40 -30 10 0 -2C30 10 54 40 54 84V256Z';
    return `<g transform="translate(${x} 66)"><path d="M-74 270V80C-74 22 -42 -18 0 -32C42 -18 74 22 74 80V270Z" fill="url(#${id}j)"/><path d="M-66 266V82C-66 28 -36 -8 0 -20C36 -8 66 28 66 82V266Z" fill="#5d3f1f" opacity=".55"/>
        <path d="${glass}" fill="url(#${id}ga)"/><path d="M0 -2C30 10 54 40 54 84V256H0Z" fill="url(#${id}gb)"/><path d="M-54 150H54V204H-54Z" fill="url(#${id}gc)"/><path d="M-54 204H54V256H-54Z" fill="url(#${id}gd)"/>
        <circle cy="92" r="35" fill="#8a6434"/><circle cy="92" r="32" fill="url(#${id}ge)"/><path d="M0 68L7 85L25 86L11 98L16 115L0 105L-16 115L-11 98L-25 86L-7 85Z" fill="url(#${id}go)"/>
        <g fill="none" stroke="#7a5730" stroke-width="2.500"><path d="M0 -2V57M0 127V256M-54 150H54M-54 204H54M-27 150V256M27 150V256"/></g><path d="${glass}" fill="url(#${id}v)" opacity=".5"/><path d="M-78 262H78V276H-78Z" fill="url(#${id}j)"/><path d="M-78 262H78V265H-78Z" fill="#fff3d2" opacity=".75"/></g>`;
}

const windowLight = (x, id) => `<path d="M${x - 54} 330L${x - 190} 700H${x + 90}L${x + 54} 330Z" fill="url(#${id}r)"/>`;

function hallBanner(x, id) {
    const cloth = 'M-44 0H44V214L0 184L-44 214Z';
    return `<g transform="translate(${x} 96)"><path d="M-40 8H50V222L6 192L-38 222Z" fill="#2a1705" opacity=".26"/><path d="${cloth}" fill="url(#${id}ba)"/><path d="${cloth}" fill="url(#${id}bf)"/><path d="M-40 4V206L0 178L40 206V4" fill="none" stroke="#f4cf73" stroke-width="2.500" stroke-opacity=".9"/><path d="M0 54C-26 26 -50 66 0 104C50 66 26 26 0 54Z" fill="url(#${id}go)" transform="translate(0 26) scale(.6)"/><path d="M-56 -5H56Q60 0 56 5H-56Q-60 0 -56 -5Z" fill="url(#${id}go)"/>${solid(id, 'o', 'circle cx="-58" r="7"', '#eeb03a')}${solid(id, 'o', 'circle cx="58" r="7"', '#eeb03a')}</g>`;
}

function councilPlace() {
    const id = artId();
    const col = (x) => `<g transform="translate(${x} 0)">${contact(id, 8, 606, 86, 13)}<path d="M-33 30H33V562H-33Z" fill="url(#${id}cy)"/><g fill="#6b4a22" opacity=".22"><path d="M-21 46h5v508h-5zM-5 46h6v508h-6zM13 46h6v508h-6z"/></g><g fill="#fff6dc" opacity=".4"><path d="M-16 46h2v508h-2zM1 46h2v508h-2z"/></g>
        <path d="M-48 0H48V20Q44 36 34 40H-34Q-44 36 -48 20Z" fill="url(#${id}cy)"/><path d="M-48 18H48V22H-48Z" fill="#fff6dc" opacity=".55"/><path d="M-36 552H36Q42 566 50 570V604H-50V570Q-42 566 -36 552Z" fill="url(#${id}cy)"/><path d="M-50 570H50V573H-50Z" fill="#fff6dc" opacity=".6"/></g>`;
    const tones = ['#fff2cf', '#8d6330', '#ffe9b8', '#a8783f'];
    const blocks = range(9, (r) => range(8, (c) => `<path d="M${(r % 2 ? 90 : 0) + c * 190 - 188} ${62 + r * 60}h186v56h-186z" fill="${tones[(r * 5 + c * 3) % 4]}" opacity="${(0.05 + ((r * 7 + c * 5) % 5) * 0.022).toFixed(3)}"/>`));
    return `<svg class="tg-place__paint" viewBox="0 0 1200 700" preserveAspectRatio="xMidYMax slice" focusable="false">
        <defs>${lights(id, '#3a2006')}
            ${lin(`${id}s`, ['0 #a87f4c', '.3 #d9b680', '.7 #f6dfb2', '1 #dcb47a'])}
            ${lin(`${id}cy`, ['0 #8a6636', '.16 #d9b57c', '.34 #fff1cf', '.5 #ecd09c', '.8 #b98d52', '1 #7d5a2d'], '0 0 1 0')}
            ${lin(`${id}j`, ['0 #f4dcb0', '.5 #c69e66', '1 #7f5c30'], '0 0 1 .4')}
            ${lin(`${id}r`, ['0 #fff7cf .5', '.55 #fff3c4 .16', '1 #fff3c4 0'])}
            ${lin(`${id}f`, ['0 #2f7d6b', '.4 #1d6b5b', '1 #0c4539'])}${lin(`${id}fl`, ['0 #8a6233', '.2 #b98a4e', '1 #7a5226'])}
            ${lin(`${id}ga`, ['0 #a5f0cc', '1 #3fa883'], '0 0 .6 1')}${lin(`${id}gb`, ['0 #a6e8fb', '1 #2b8fb8'], '0 0 .6 1')}${lin(`${id}gc`, ['0 #ffe594', '1 #e9a32c'])}${lin(`${id}gd`, ['0 #ff9d8e', '1 #c94a50'])}${rad(`${id}ge`, ['0 #ffffff', '.6 #fff6d0', '1 #f1cf86'], '.45 .4 .7')}
            ${lin(`${id}go`, ['0 #fff0b0', '.45 #f6bd3c', '1 #b9720f'], '0 0 .5 1')}
            ${lin(`${id}ba`, ['0 #2ea386', '.6 #137560', '1 #084a3c'])}${lin(`${id}bf`, ['0 #02241c .4', '.16 #ffffff .26', '.32 #02241c .2', '.5 #ffffff .22', '.68 #02241c .24', '.84 #ffffff .16', '1 #02241c .42'], '0 0 1 0')}
            ${lin(`${id}t`, ['0 #5a3b18', '.75 #a87b42', '1 #e4bf85'])}
        </defs>
        <rect width="1200" height="700" fill="url(#${id}s)"/>${blocks}
        ${hallWindow(270, id)}${hallWindow(600, id)}${hallWindow(930, id)}
        <path d="M0 576H1200V700H0Z" fill="url(#${id}fl)"/><path d="M0 562H1200V580H0Z" fill="url(#${id}j)"/><path d="M0 562H1200V564.500H0Z" fill="#fff3d2" opacity=".7"/>
        <g stroke="#4d2f0d" stroke-opacity=".28" stroke-width="2"><path d="M250 584L70 700M130 584L-90 700M950 584L1130 700M1070 584L1290 700M0 632H372M828 632H1200"/></g>
        <path d="M322 700L436 580H764L878 700Z" fill="#2a1705" opacity=".3"/><path d="M330 700L440 580H760L870 700Z" fill="url(#${id}go)"/><path d="M344 700L449 580H751L856 700Z" fill="url(#${id}f)"/><path d="M366 700L464 580H468L372 700ZM834 700L736 580H732L828 700Z" fill="#f4cf73" opacity=".7"/>
        ${windowLight(270, id)}${windowLight(600, id)}${windowLight(930, id)}
        ${col(82)}${col(435)}${col(765)}${col(1118)}
        <path d="M-10 -10H1210V40H-10Z" fill="url(#${id}t)"/><path d="M-10 40H1210V52H-10Z" fill="#3a2006" opacity=".3"/>
        ${hallBanner(82, id)}${hallBanner(1118, id)}
    </svg>`;
}

function storyPlace() {
    const id = artId();
    const yarn = (x, y, r, c, d) => `<g transform="translate(${x} ${y})">${contact(id, 3, r - 1, r * 1.05, 6)}${solid(id, 'o', `circle r="${r}"`, c)}<g fill="none" stroke-linecap="round"><path d="M${-r * 0.8} ${-r * 0.3}Q0 ${-r} ${r * 0.8} ${-r * 0.2}M${-r * 0.88} ${-r * 0.05}Q0 ${-r * 0.8} ${r * 0.9} ${r * 0.05}M${-r * 0.9} ${r * 0.2}Q0 ${-r * 0.5} ${r * 0.9} ${r * 0.3}M${-r * 0.6} ${r * 0.65}Q${r * 0.1} 0 ${r * 0.7} ${r * 0.65}M${-r * 0.36} ${r * 0.84}Q${r * 0.2} ${r * 0.3} ${r * 0.5} ${r * 0.8}" stroke="${d}" stroke-width="2" stroke-opacity=".6"/><path d="M${-r * 0.7} ${-r * 0.42}Q0 ${-r * 1.05} ${r * 0.6} ${-r * 0.42}M${-r * 0.8} ${r * 0.06}Q0 ${-r * 0.62} ${r * 0.7} ${r * 0.1}" stroke="#fff" stroke-width="1.500" stroke-opacity=".5"/></g></g>`;
    const shelf = (y) => `<path d="M0 ${y + 16}H176L150 ${y + 40}H0Z" fill="#4a1030" opacity=".22"/><path d="M0 ${y}H168V${y + 16}H0Z" fill="url(#${id}k)"/><path d="M0 ${y}H168V${y + 2.5}H0Z" fill="#ffe0ae" opacity=".85"/>`;
    const books = (x, y, list) => list.map(([w, h, c], i) => { const bx = x + list.slice(0, i).reduce((a, b) => a + b[0] + 2, 0); const shape = `rect x="${bx}" y="${y - h}" width="${w}" height="${h}" rx="2.500"`; return `${solid(id, 'c', shape, c)}<path d="M${bx} ${y - h + 11}h${w}M${bx} ${y - 13}h${w}" stroke="#ffe3a0" stroke-width="2" stroke-opacity=".8"/>`; }).join('');
    return `<svg class="tg-place__paint" viewBox="0 0 1200 700" preserveAspectRatio="xMidYMax slice" focusable="false">
        <defs>${lights(id, '#3a0a28')}
            ${lin(`${id}s`, ['0 #8f2c58', '.4 #c2557c', '.8 #ee9d98', '1 #f7bfa2'])}${rad(`${id}e`, ['0 #ffd9a8 .55', '.6 #ff9fa8 .12', '1 #4d0f38 .5'], '.5 .3 .75')}
            ${lin(`${id}d`, ['0 #38307f', '.4 #7a5cb8', '.72 #f59ab0', '1 #ffd9a0'])}${lin(`${id}q`, ['0 #f0b67a', '.4 #a8622e', '1 #552510'], '.15 0 .8 1')}
            ${lin(`${id}h`, ['0 #a98be0', '.3 #6e54ac', '1 #362a6e'])}${lin(`${id}h2`, ['0 #7a62b8', '1 #2b2260'])}
            ${lin(`${id}t`, ['0 #cf8c50', '.3 #a7652f', '1 #562a10'])}${lin(`${id}k`, ['0 #d89a5e', '.5 #a7642f', '1 #69361a'])}
            ${rad(`${id}n`, ['0 #fffef4', '.6 #fff0c4', '1 #e0b56e'], '.36 .3 .8')}${rad(`${id}g`, ['0 #fff6c8 .95', '.25 #ffe08a .55', '1 #ffcf6e 0'], '.5 .5 .5')}
            <pattern id="${id}p" width="92" height="92" patternUnits="userSpaceOnUse"><g fill="#fff" fill-opacity=".085"><path d="M22 14c9 -9 20 4 0 17c-20 -13 -9 -26 0 -17Z"/><circle cx="68" cy="62" r="5"/></g></pattern>
            <clipPath id="${id}cl"><circle r="128"/></clipPath>
        </defs>
        <rect width="1200" height="700" fill="url(#${id}s)"/><rect width="1200" height="700" fill="url(#${id}p)"/><rect width="1200" height="700" fill="url(#${id}e)"/>
        <g transform="translate(600 176)"><ellipse cx="6" cy="12" rx="160" ry="158" fill="url(#${id}x)"/><circle r="152" fill="url(#${id}q)"/><circle r="136" fill="#4a1f0c" opacity=".6"/><circle r="128" fill="url(#${id}d)"/><g clip-path="url(#${id}cl)"><circle cx="46" cy="-44" r="70" fill="url(#${id}g)" opacity=".6"/><circle cx="46" cy="-44" r="25" fill="url(#${id}n)"/><path d="M-140 60Q-60 -6 20 40T140 20V140H-140Z" fill="url(#${id}h)"/><path d="M-140 92Q-40 48 50 84T140 70V140H-140Z" fill="url(#${id}h2)"/><path d="M-128 -20A130 130 0 0 1 20 -128A150 150 0 0 0 -118 40Z" fill="#fff" opacity=".2"/></g><path d="M-6 -130H6V130H-6ZM-130 -6H130V6H-130Z" fill="url(#${id}q)"/><circle r="151" fill="none" stroke="#ffe0ae" stroke-opacity=".5" stroke-width="1.500"/></g>
        ${shelf(196)}${shelf(336)}${books(14, 194, [[20, 74, '#f6c14b'], [24, 92, '#5fb3c9'], [18, 66, '#fbe3bd'], [26, 84, '#9a5cc0'], [20, 70, '#ec6076']])}${yarn(38, 306, 28, '#ffce5c', '#b8700f')}${yarn(100, 302, 32, '#f58fb4', '#b03a6c')}
        <g transform="translate(1200 0) scale(-1 1)">${shelf(196)}${shelf(336)}${yarn(42, 164, 30, '#7fd1c1', '#24776b')}${yarn(108, 160, 34, '#c49bf0', '#6a3fa6')}${books(16, 334, [[24, 88, '#ec6076'], [18, 70, '#fbe3bd'], [26, 94, '#5fb3c9'], [20, 76, '#f6c14b'], [22, 84, '#9a5cc0']])}</g>
        <path d="M0 40C160 96 300 20 460 58S760 98 900 52S1100 30 1200 74" fill="none" stroke="#7a2a44" stroke-opacity=".5" stroke-width="2"/>${[[120, 72], [300, 44], [470, 60], [760, 78], [930, 48], [1090, 48]].map(([x, y]) => `<circle cx="${x}" cy="${y + 14}" r="46" fill="url(#${id}g)"/><path d="M${x} ${y}c11 9 11 26 0 28c-11 -2 -11 -19 0 -28Z" fill="#fff3bf"/><path d="M${x - 3} ${y}h6v5h-6z" fill="#a8642a"/>`).join('')}
        <path d="M0 540H1200V562H0Z" fill="#3a0a28" opacity=".16"/><path d="M0 560H1200V700H0Z" fill="url(#${id}t)"/><path d="M0 552H1200V574H0Z" fill="url(#${id}k)"/><path d="M0 552H1200V555H0Z" fill="#ffe6bd" opacity=".9"/><path d="M0 574H1200V584H0Z" fill="#2f1206" opacity=".28"/><g fill="none" stroke-linecap="round"><path d="M40 610Q260 596 480 612T920 604T1180 614M10 658Q300 642 620 660T1190 652M120 634Q340 626 560 636" stroke="#3d1808" stroke-opacity=".3" stroke-width="2.500"/><path d="M40 613Q260 599 480 615T920 607T1180 617M10 661Q300 645 620 663T1190 655" stroke="#ffd29a" stroke-opacity=".28" stroke-width="1.500"/></g>
    </svg>`;
}

const PLACES = { hoard: hoardPlace, map: mapPlace, council: councilPlace, story: storyPlace };

/** The painted place behind one game's board (or window). */
export function placeHtml(gameKey) {
    const draw = PLACES[gameKey];
    return draw ? `<div class="tg-place tg-place--${gameKey}" aria-hidden="true">${draw()}</div>` : '';
}

// ─── Emblems: one coin per game, used on the gates, the books and the star windows ───

const EMBLEMS = {
    story: (id) => `<path d="M14 52C20 30 34 14 54 8C54 28 42 44 24 49Z" fill="url(#${id}a)"/><path d="M54 8C54 28 42 44 24 49L20 47C32 38 44 24 54 8Z" fill="url(#${id}b)"/><path d="M10 58C18 40 32 24 50 12L51 13.500C35 26 22 41 13 58.500Z" fill="#a8602a"/><path d="M28 34l-1 -10M34 27l0 -10M30 45l9 -2M37 37l9 -3" stroke="#c76a92" stroke-width="1.500" stroke-linecap="round"/>`,
    hoard: (id) => `<path d="M10 58C8 34 22 12 54 6C56 30 44 48 22 50Z" fill="url(#${id}a)"/><path d="M54 6C56 30 44 48 22 50L18 48C34 36 46 22 54 6Z" fill="url(#${id}b)"/><path d="M8 60C16 40 28 26 48 12L49 13.500C32 27 20 42 11 60.500Z" fill="#123a5c"/><path d="M36 46L42 38H53L59 46L47.500 59Z" fill="#f4ad26"/><path d="M36 46L42 38L44 46Z" fill="#fff0a8"/><path d="M42 38H53L51 46H44Z" fill="#fffbe0"/><path d="M51 46H59L47.500 59Z" fill="#b96a0c"/>`,
    map: (id) => `<circle cx="32" cy="33" r="25" fill="url(#${id}b)"/><circle cx="32" cy="32" r="21" fill="url(#${id}a)"/><g stroke="#a8773a" stroke-width="1.500" stroke-linecap="round"><path d="M32 14v4M32 46v4M14 32h4M46 32h4"/></g><path d="M32 13L38 32H32Z" fill="#ff8a96"/><path d="M32 13L26 32H32Z" fill="#d42e4c"/><path d="M32 51L38 32H32Z" fill="#26398c"/><path d="M32 51L26 32H32Z" fill="#6d86e0"/><circle cx="32" cy="32" r="3.500" fill="#fff"/><circle cx="32.500" cy="32.500" r="2" fill="#c98a3a"/>`,
    council: () => `<path d="M16 26L32 8L50 23L46 50L21 53Z" fill="#2fbf90"/><path d="M16 26L32 8L34 28Z" fill="#c4ffe6"/><path d="M32 8L50 23L34 28Z" fill="#7df0c6"/><path d="M50 23L46 50L34 28Z" fill="#17876a"/><path d="M34 28L46 50L21 53Z" fill="#0d6650"/><path d="M16 26L34 28L21 53Z" fill="#45d6a6"/><path d="M20 25L31 13L32 24Z" fill="#fff" opacity=".6"/>`
};
const EMBLEM_TONES = {
    story: [['0 #ffffff', '.6 #ffe3ee', '1 #f2a9c6'], ['0 #f7b9d1', '1 #c9567f']],
    hoard: [['0 #a8f4e2', '.5 #35b9bd', '1 #1d6f96'], ['0 #2c98ac', '1 #174a78']],
    map: [['0 #fffdf2', '.7 #fff0cc', '1 #e9c88c'], ['0 #ffe49a', '.5 #e0a13c', '1 #8a5312']],
    council: null
};

export function emblemSvg(gameKey) {
    const id = artId('tge');
    const tones = EMBLEM_TONES[gameKey];
    return `<svg class="tg-emblem" viewBox="0 0 64 64" focusable="false" aria-hidden="true">${tones ? `<defs>${lin(`${id}a`, tones[0], '.1 0 .8 1')}${lin(`${id}b`, tones[1], '.1 0 .8 1')}</defs>` : ''}${EMBLEMS[gameKey]?.(id) || ''}</svg>`;
}
