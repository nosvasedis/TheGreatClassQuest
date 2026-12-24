// /features/trainingGrounds/places.mjs: the four painted places of the Training Grounds.
// Decoration only (aria-hidden, no pointer events), pure markup, painted once per board:
//   hoard    the magpie's great autumn oak, with the magpie asleep in its shiny nest
//   map      the night sea, with the class's ship under the moon
//   council  the honey-stone council hall
//   story    the weaver's cottage at dusk
// The same drawings dress the How to play book and the star windows. Moving parts are their
// own elements, so an animation only ever moves a finished picture (transform and opacity).

let seq = 0;
/** A fresh id for gradients: the same place can be on the page twice (board and window). */
export function artId(prefix = 'tga') {
    seq = (seq + 1) % 1e6;
    return `${prefix}${seq}`;
}

const range = (n, fn) => Array.from({ length: n }, (_, i) => fn(i)).join('');
const ro = (n) => Math.round(n * 10) / 10;

/** The magpie that loves shiny things. Asleep or awake is a class on any parent: .is-awake opens the eye. */
export function magpieSvg() {
    const id = artId('tgd');
    return `<svg class="tg-magpie" viewBox="0 0 420 300" focusable="false" aria-hidden="true">
        <defs>
            <linearGradient id="${id}b" x1="0" y1="0" x2=".5" y2="1"><stop offset="0" stop-color="#4b5a96"/><stop offset="1" stop-color="#232a58"/></linearGradient>
            <linearGradient id="${id}t" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#2c3a78"/><stop offset=".6" stop-color="#1f8f9c"/><stop offset="1" stop-color="#6fdcc4"/></linearGradient>
            <linearGradient id="${id}w" x1="0" y1="0" x2="1" y2=".6"><stop offset="0" stop-color="#3f62b8"/><stop offset="1" stop-color="#26a0ae"/></linearGradient>
        </defs>
        <g stroke="#1a1838" stroke-width="5" stroke-linejoin="round" stroke-linecap="round">
            <g class="tg-magpie__tail"><path d="M258 176C318 146 370 96 408 40C412 86 398 128 366 160C332 196 296 214 262 220Z" fill="url(#${id}t)"/><path d="M276 184C322 158 366 116 392 78M282 202C320 186 352 166 374 142" fill="none" stroke-width="4" stroke-opacity=".5"/></g>
            <g class="tg-magpie__body">
                <path d="M96 166C92 96 176 78 232 118C284 152 300 208 262 244C222 278 140 276 110 240C98 222 96 192 96 166Z" fill="url(#${id}b)"/>
                <path d="M104 196C138 176 196 206 206 262C166 274 128 262 110 240C104 228 102 210 104 196Z" fill="#fff8ea"/>
                <path d="M178 148C228 128 286 158 304 214C268 222 218 224 190 200C172 186 168 164 178 148Z" fill="url(#${id}w)"/><path d="M190 176C216 170 246 180 268 206M196 160C234 154 268 172 286 200" fill="none" stroke="#c9f3f0" stroke-opacity=".6" stroke-width="5"/><path d="M178 148C192 138 208 137 222 142C208 158 194 166 176 170C173 162 174 154 178 148Z" fill="#fff8ea"/>
            </g>
            <g class="tg-magpie__head">
                <path d="M130 62C126 44 138 30 154 28C150 40 154 50 160 58M150 58C154 42 168 36 182 40C172 48 170 58 172 68" fill="#4b5a96"/>
                <path d="M70 126C62 80 100 50 142 54C186 58 206 98 192 138C180 172 142 186 108 176C86 170 74 150 70 126Z" fill="url(#${id}b)"/>
                <path d="M100 74C118 62 146 64 162 78" fill="none" stroke="#aebbf0" stroke-opacity=".7" stroke-width="7"/>
                <path d="M76 116C48 112 24 124 8 146C32 156 60 154 82 144Z" fill="#ffc23f"/><path d="M12 146C36 142 58 138 80 132" fill="none" stroke-width="4"/>
                <ellipse cx="146" cy="148" rx="15" ry="9" fill="#ff8f9a" fill-opacity=".55" stroke="none"/>
                <g class="tg-magpie__open"><circle cx="118" cy="112" r="24" fill="#fff"/><circle cx="110" cy="114" r="13" fill="#1a1838" stroke="none"/><circle cx="105" cy="108" r="5" fill="#fff" stroke="none"/><path d="M92 90C106 78 130 80 142 94" fill="none" stroke-width="7"/><g class="tg-magpie__loot"><circle cx="14" cy="172" r="17" fill="none" stroke="#1a1838" stroke-width="13"/><circle cx="14" cy="172" r="17" fill="none" stroke="#ffd95a" stroke-width="6"/><path d="M2 190L14 180L26 190L14 206Z" fill="#ff5d73" stroke-width="4"/></g></g>
                <path class="tg-magpie__shut" d="M98 112C106 126 130 126 140 110" fill="none" stroke="#fff" stroke-width="7"/>
            </g>
        </g>
    </svg>`;
}

/** The nest: twigs, and everything shiny the magpie has carried home. */
function nestSvg() {
    const twig = (i) => { const x = 8 + ((i * 61) % 380); const y = 62 + ((i * 23) % 62); return `<path d="M${x} ${y}q${40 + (i % 3) * 14} ${i % 2 ? 18 : -14} ${84 + (i % 4) * 9} ${i % 3 ? 5 : -6}"/>`; };
    return `<svg class="tg-nest__twigs" viewBox="0 0 480 160" focusable="false" aria-hidden="true"><g stroke="#4a2412" stroke-width="5" stroke-linejoin="round" stroke-linecap="round">
        <g fill="#ffd95a"><ellipse cx="92" cy="50" rx="24" ry="11"/><ellipse cx="134" cy="42" rx="24" ry="11"/><ellipse cx="338" cy="44" rx="24" ry="11"/><ellipse cx="384" cy="52" rx="24" ry="11"/><path d="M38 48L34 14L54 32L70 6L86 32L106 14L100 50Z"/></g><circle cx="70" cy="38" r="6" fill="#ff5d73" stroke-width="3"/>
        <path d="M400 44l14 -18h24l14 18l-26 26z" fill="#4fd1f0"/><path d="M286 48l11 -14h20l11 14l-21 22z" fill="#8ee06a"/>
        <path d="M6 62C40 40 440 40 474 62C470 118 400 154 240 154S10 118 6 62Z" fill="#8a4f22"/></g>
        <g fill="none" stroke-linecap="round"><g stroke="#4a2412" stroke-width="9">${range(18, twig)}</g><g stroke="#d99a55" stroke-width="4.500">${range(18, twig)}</g></g></svg>`;
}

/** Three sleepy letters over the magpie's head. */
const snoreHtml = '<span class="tg-snore" aria-hidden="true"><b>z</b><b>z</b><b>Z</b></span>';

function hoardPlace() {
    const id = artId();
    const leaf = (x, y, r, c, k = 1) => `<path d="M0 -17C13 -9 13 8 0 17C-13 8 -13 -9 0 -17Z" transform="translate(${ro(x)} ${ro(y)}) rotate(${r}) scale(${k})" fill="${c}"/>`;
    const tints = ['#f5a72c', '#e8702a', '#ffc94d', '#d9512c'];
    const crown = (y, r, fill, seed) => `<g fill="${fill}">${range(15, (i) => `<circle cx="${i * 88 - 10}" cy="${y + (((i + seed) * 37) % 5) * 9 - (Math.abs(i - 7) < 4 ? 26 : 0)}" r="${r + (((i + seed) * 13) % 4) * 7}"/>`)}</g>`;
    const tree = (x, h, c) => `<path d="M${x} 560V${560 - h}" stroke="#a3622f" stroke-width="13"/><circle cx="${x}" cy="${540 - h}" r="52" fill="${c}"/><circle cx="${x - 34}" cy="${566 - h}" r="36" fill="${c}"/><circle cx="${x + 34}" cy="${566 - h}" r="38" fill="${c}"/>`;
    return `<svg class="tg-place__paint" viewBox="0 0 1200 700" preserveAspectRatio="xMidYMax slice" focusable="false">
        <defs>
            <linearGradient id="${id}s" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#bfe6ea"/><stop offset=".7" stop-color="#fff0c2"/></linearGradient>
            <linearGradient id="${id}t" x1="0" x2="1"><stop offset="0" stop-color="#5f3018"/><stop offset=".2" stop-color="#87491f"/><stop offset=".5" stop-color="#96552a"/><stop offset=".8" stop-color="#82451f"/><stop offset="1" stop-color="#582b16"/></linearGradient>
        </defs>
        <rect width="1200" height="700" fill="url(#${id}s)"/>
        <path d="M0 470Q80 420 200 470V600H0ZM1000 480Q1100 410 1200 460V600H1000Z" fill="#f3c678"/>
        ${tree(34, 180, '#f0a03c')}${tree(1166, 190, '#e98a3a')}
        <path d="M-10 700V560Q80 532 220 566H980Q1110 530 1210 556V700Z" fill="#9aa648"/><path d="M-10 700V622Q200 588 600 616T1210 610V700Z" fill="#74873a"/>
        <g transform="translate(-72 0) scale(1.12 1)"><path d="M92 -10C104 180 96 380 78 490C62 580 10 640 -30 668C60 664 120 690 170 676C230 660 280 690 340 678H860C930 690 980 664 1040 678C1090 690 1150 660 1230 668C1180 636 1136 580 1122 490C1104 380 1096 180 1108 -10Z" fill="url(#${id}t)" stroke="#43200f" stroke-width="7"/>
        <g fill="none" stroke="#4d2611" stroke-opacity=".42" stroke-width="6" stroke-linecap="round"><path d="M160 130C172 300 150 460 124 600M232 150C220 260 248 380 214 640M1046 130C1030 300 1052 470 1080 610M966 160C984 300 950 430 984 650M420 610C410 640 430 660 410 676M610 624C600 646 616 660 606 678M786 612C796 640 776 660 792 676"/></g>
        <g fill="none" stroke="#d58d4c" stroke-opacity=".34" stroke-width="5" stroke-linecap="round"><path d="M172 140C186 300 164 450 138 590M1034 140C1018 300 1040 460 1066 600M330 640C322 652 330 664 322 674M880 636C890 650 880 662 888 674"/></g>
        </g>${crown(-6, 66, '#c9481f', 0)}${crown(-26, 62, '#ee8a27', 3)}${crown(-52, 60, '#ffbe45', 1)}
        <g stroke="#43200f" stroke-opacity=".35" stroke-width="2.500">${range(46, (i) => leaf((i * 263) % 1200, 4 + ((i * 47) % 62), (i * 67) % 180, tints[i % 4], 0.8 + (i % 3) * 0.22))}${range(26, (i) => leaf((i * 197) % 1200, 650 + ((i * 31) % 44), 70 + ((i * 53) % 60), tints[(i + 1) % 4], 0.9))}</g>
    </svg>
    <span class="tg-place__leaves">${range(7, (i) => `<i style="--i:${i}"></i>`)}</span>
    <div class="tg-nest">${magpieSvg()}${nestSvg()}${snoreHtml}</div>`;
}

/** The class's little ship: hull, two sails and a lantern. */
export function shipSvg() {
    return `<svg class="tg-ship" viewBox="0 0 150 140" focusable="false" aria-hidden="true"><g stroke="#2b1a3f" stroke-width="4" stroke-linejoin="round" stroke-linecap="round">
        <path d="M72 14V100" stroke-width="7"/><path d="M78 20C116 30 128 58 122 84C108 78 92 78 78 84Z" fill="#fff4d8"/><path d="M66 28C44 40 32 62 30 84C42 80 54 80 66 84Z" fill="#ffd9a0"/>
        <path d="M72 14L98 6L72 0Z" fill="#ff5d73"/><path d="M12 94H138C134 118 118 132 96 132H50C28 132 16 116 12 94Z" fill="#a9602c"/><path d="M16 106H134" stroke="#e8a55a" stroke-width="5"/>
        <circle cx="52" cy="118" r="5" fill="#ffe27a"/><circle cx="76" cy="118" r="5" fill="#ffe27a"/><circle cx="100" cy="118" r="5" fill="#ffe27a"/><path d="M134 94V76" stroke-width="5"/><circle cx="134" cy="70" r="8" fill="#ffe27a"/>
    </g></svg>`;
}

const wave = (y, amp, len, w = 1500) => `M-150 720V${y}${range(Math.ceil(w / len), () => `q${len / 4} ${-amp} ${len / 2} 0t${len / 2} 0`)}V720Z`;

function mapPlace() {
    const id = artId();
    return `<svg class="tg-place__paint" viewBox="0 0 1200 700" preserveAspectRatio="xMidYMax slice" focusable="false">
        <defs>
            <linearGradient id="${id}s" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#141a52"/><stop offset=".5" stop-color="#33439c"/><stop offset=".78" stop-color="#7f78d2"/><stop offset="1" stop-color="#f0a9b8"/></linearGradient>
            <radialGradient id="${id}m"><stop offset="0" stop-color="#fff3c4" stop-opacity=".75"/><stop offset="1" stop-color="#fff3c4" stop-opacity="0"/></radialGradient>
            <linearGradient id="${id}l" x1="0" x2="1"><stop offset="0" stop-color="#ffe9a0" stop-opacity=".5"/><stop offset="1" stop-color="#ffe9a0" stop-opacity="0"/></linearGradient>
            <linearGradient id="${id}w" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2f6fb8"/><stop offset="1" stop-color="#123a78"/></linearGradient>
        </defs>
        <rect width="1200" height="700" fill="url(#${id}s)"/>
        <g fill="#fff">${range(58, (i) => `<circle cx="${(i * 211) % 1200}" cy="${(i * 97) % 390}" r="${1.3 + (i % 4) * 0.7}" opacity="${0.45 + (i % 5) * 0.12}"/>`)}</g>
        <circle cx="1040" cy="130" r="190" fill="url(#${id}m)"/><circle cx="1040" cy="130" r="66" fill="#fff3cf" stroke="#ffe08a" stroke-width="5"/><g fill="#efd79a"><circle cx="1020" cy="112" r="11"/><circle cx="1058" cy="146" r="15"/><circle cx="1060" cy="104" r="6"/></g>
        <g fill="#c9c3f2" opacity=".5"><path d="M70 214c4 -32 50 -38 62 -12c20 -20 58 -8 56 18c22 0 28 26 6 30H66c-22 -4 -20 -32 4 -36Z"/><path d="M824 262c4 -24 38 -28 48 -10c16 -14 44 -6 42 14c18 0 20 20 4 22H820c-16 -2 -14 -24 4 -26Z"/></g>
        <path d="M0 552C40 520 74 470 118 470C160 470 176 506 220 520C260 532 290 548 310 566H0Z" fill="#3a3576"/>
        <g stroke="#2a2458" stroke-width="4" stroke-linejoin="round"><path d="M104 472L112 366H146L154 472Z" fill="#f7ecd9"/><path d="M109 408H149L151 436H107Z" fill="#e2566c"/><path d="M106 366H152V354H106Z" fill="#7a4a90"/><path d="M114 354V332H144V354Z" fill="#ffe27a"/><path d="M108 332L129 312L150 332Z" fill="#e2566c"/></g>
        <path d="${wave(556, 14, 150)}" fill="#4a83cf"/>
    </svg>
    <svg class="tg-place__paint tg-place__beam" viewBox="0 0 1200 700" preserveAspectRatio="xMidYMax slice" focusable="false"><path d="M144 342L700 236V448Z" fill="url(#${id}l)"/></svg>
    <span class="tg-place__sail">${shipSvg()}</span>
    <svg class="tg-place__paint tg-place__waves" viewBox="0 0 1200 700" preserveAspectRatio="xMidYMax slice" focusable="false"><path d="${wave(604, 18, 200)}" fill="url(#${id}w)"/><g fill="none" stroke="#9ccdf5" stroke-opacity=".7" stroke-width="4" stroke-linecap="round"><path d="M90 640q14 -12 28 0t28 0M430 656q14 -12 28 0t28 0M730 636q14 -12 28 0t28 0M1010 660q14 -12 28 0t28 0"/></g></svg>`;
}

function hallWindow(x, id) {
    return `<g transform="translate(${x} 66)"><path d="M-72 268V80C-72 24 -40 -14 0 -28C40 -14 72 24 72 80V268Z" fill="#8b6a44"/><path d="M-58 256V84C-58 36 -32 4 0 -8C32 4 58 36 58 84V256Z" fill="#fff4c9"/>
        <path d="M-58 256V84C-58 36 -32 4 0 -8V256Z" fill="#59c49a"/><path d="M58 256V84C58 36 32 4 0 -8V256Z" fill="#3aa6c9"/><path d="M-58 150H58V204H-58Z" fill="#f6c14b"/><path d="M-58 204H58V256H-58Z" fill="#e0655f"/>
        <circle cy="92" r="33" fill="#fff4c9" stroke="#6b4d2c" stroke-width="5"/><path d="M0 68L7 85L25 86L11 98L16 115L0 105L-16 115L-11 98L-25 86L-7 85Z" fill="#f2a53a"/>
        <g fill="none" stroke="#6b4d2c" stroke-width="5"><path d="M0 -8V59M0 125V256M-58 150H58M-58 204H58M-29 150V256M29 150V256"/><path d="M-58 256V84C-58 36 -32 4 0 -8C32 4 58 36 58 84V256Z" stroke-width="7"/></g><path d="M-58 256L-150 640H150L58 256Z" fill="url(#${id}r)"/></g>`;
}

function hallBanner(x, a, b) {
    return `<g transform="translate(${x} 96)"><path d="M-44 0H44V214L0 184L-44 214Z" fill="${a}" stroke="#4d3518" stroke-width="5" stroke-linejoin="round"/><path d="M-32 0H-20V196L-32 204ZM20 0H32V204L20 196Z" fill="${b}"/><path d="M0 54C-26 26 -50 66 0 104C50 66 26 26 0 54Z" fill="#fff1c4" transform="translate(0 26) scale(.6)"/><path d="M-56 0H56" stroke="#4d3518" stroke-width="13" stroke-linecap="round"/><path d="M-54 0H54" stroke="#d99a34" stroke-width="6" stroke-linecap="round"/></g>`;
}

function councilPlace() {
    const id = artId();
    const col = (x) => `<g transform="translate(${x} 0)"><path d="M-46 0H46V34H34V560H50V604H-50V560H-34V34H-46Z" fill="#dcbd8a" stroke="#8b6a44" stroke-width="5" stroke-linejoin="round"/><path d="M-20 44V552M0 44V552M20 44V552" stroke="#b9925c" stroke-width="5" stroke-linecap="round"/></g>`;
    return `<svg class="tg-place__paint" viewBox="0 0 1200 700" preserveAspectRatio="xMidYMax slice" focusable="false">
        <defs>
            <linearGradient id="${id}s" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#cfa873"/><stop offset=".7" stop-color="#f1d6a4"/><stop offset="1" stop-color="#e3bd82"/></linearGradient>
            <linearGradient id="${id}r" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fffbe0" stop-opacity=".6"/><stop offset="1" stop-color="#fffbe0" stop-opacity="0"/></linearGradient>
            <linearGradient id="${id}f" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#4b9c86"/><stop offset="1" stop-color="#1f6358"/></linearGradient>
        </defs>
        <rect width="1200" height="700" fill="url(#${id}s)"/>
        <g fill="none" stroke="#b48b55" stroke-opacity=".45" stroke-width="4">${range(9, (r) => `<path d="M0 ${60 + r * 60}H1200"/>${range(7, (c) => `<path d="M${(r % 2 ? 90 : 0) + c * 190} ${60 + r * 60}v60"/>`)}`)}</g>
        ${hallWindow(270, id)}${hallWindow(600, id)}${hallWindow(930, id)}
        <path d="M0 572H1200V700H0Z" fill="#a97d47"/><path d="M0 566H1200V584H0Z" fill="#8b6a44"/>
        <path d="M330 700L440 584H760L870 700Z" fill="url(#${id}f)" stroke="#e8b84c" stroke-width="7"/>
        <g stroke="#8b6a44" stroke-opacity=".7" stroke-width="3"><path d="M250 584L70 700M130 584L-90 700M950 584L1130 700M1070 584L1290 700M0 632H372M828 632H1200"/></g>
        ${col(82)}${col(435)}${col(765)}${col(1118)}
        <path d="M-10 -10H1210V26H-10Z" fill="#7a5a36"/><path d="M-10 26H1210V38H-10Z" fill="#5c4226"/>
        ${hallBanner(82, '#17826a', '#0f6353')}${hallBanner(1118, '#17826a', '#0f6353')}
    </svg>`;
}

function storyPlace() {
    const id = artId();
    const yarn = (x, y, r, c, d) => `<g transform="translate(${x} ${y})"><circle r="${r}" fill="${c}" stroke="#5a1f3c" stroke-width="4"/><path d="M${-r * 0.8} ${-r * 0.3}Q0 ${-r} ${r * 0.8} ${-r * 0.2}M${-r * 0.9} ${r * 0.2}Q0 ${-r * 0.5} ${r * 0.9} ${r * 0.3}M${-r * 0.6} ${r * 0.65}Q${r * 0.1} 0 ${r * 0.7} ${r * 0.65}" fill="none" stroke="${d}" stroke-width="4" stroke-linecap="round"/></g>`;
    const shelf = (y) => `<path d="M0 ${y}H168V${y + 16}H0Z" fill="#a5642f" stroke="#5a2f16" stroke-width="4"/>`;
    const books = (x, y, list) => list.map(([w, h, c], i) => `<path d="M${x + list.slice(0, i).reduce((a, b) => a + b[0] + 3, 0)} ${y}v${-h}h${w}v${h}z" fill="${c}" stroke="#5a1f3c" stroke-width="3.500"/>`).join('');
    return `<svg class="tg-place__paint" viewBox="0 0 1200 700" preserveAspectRatio="xMidYMax slice" focusable="false">
        <defs>
            <linearGradient id="${id}s" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#b5486f"/><stop offset="1" stop-color="#e58a8f"/></linearGradient>
            <linearGradient id="${id}d" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#5b4aa8"/><stop offset=".6" stop-color="#f08fa6"/><stop offset="1" stop-color="#ffd08a"/></linearGradient>
            <linearGradient id="${id}t" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#b87238"/><stop offset="1" stop-color="#7a431d"/></linearGradient>
            <pattern id="${id}p" width="92" height="92" patternUnits="userSpaceOnUse"><g fill="#fff" fill-opacity=".09"><path d="M22 14c9 -9 20 4 0 17c-20 -13 -9 -26 0 -17Z"/><circle cx="68" cy="62" r="5"/></g></pattern>
        </defs>
        <rect width="1200" height="700" fill="url(#${id}s)"/><rect width="1200" height="700" fill="url(#${id}p)"/>
        <g transform="translate(600 176)"><circle r="152" fill="#7a431d" stroke="#4e2710" stroke-width="6"/><circle r="130" fill="url(#${id}d)"/><circle cx="46" cy="-44" r="26" fill="#fff3cf"/><path d="M-126 34Q-70 -14 -20 30T126 26A130 130 0 0 1 -126 34Z" fill="#6b4a9c"/><path d="M0 -130V130M-130 0H130" stroke="#7a431d" stroke-width="13"/></g>
        ${shelf(196)}${shelf(336)}${books(14, 194, [[20, 74, '#f6c14b'], [24, 92, '#5fb3c9'], [18, 66, '#fff1d6'], [26, 84, '#8c4fae'], [20, 70, '#e2566c']])}${yarn(38, 304, 28, '#ffd267', '#d68a1f')}${yarn(100, 300, 32, '#f58fb4', '#c84a7e')}
        <g transform="translate(1200 0) scale(-1 1)">${shelf(196)}${shelf(336)}${yarn(42, 162, 30, '#7fd1c1', '#358f82')}${yarn(108, 158, 34, '#c49bf0', '#7f52b8')}${books(16, 334, [[24, 88, '#e2566c'], [18, 70, '#fff1d6'], [26, 94, '#5fb3c9'], [20, 76, '#f6c14b'], [22, 84, '#8c4fae']])}</g>
        <path d="M0 40C160 96 300 20 460 58S760 98 900 52S1100 30 1200 74" fill="none" stroke="#ffd267" stroke-width="5"/><g fill="#fff1b8" stroke="#d68a1f" stroke-width="3">${[[120, 72], [300, 44], [470, 60], [760, 78], [930, 48], [1090, 48]].map(([x, y]) => `<path d="M${x} ${y}c11 9 11 26 0 28c-11 -2 -11 -19 0 -28Z"/>`).join('')}</g>
        <path d="M0 560H1200V700H0Z" fill="url(#${id}t)"/><path d="M0 552H1200V574H0Z" fill="#cf8b4c"/><g fill="none" stroke="#5a2f16" stroke-opacity=".35" stroke-width="4" stroke-linecap="round"><path d="M40 610Q260 596 480 612T920 604T1180 614M10 658Q300 642 620 660T1190 652"/></g>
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
    story: '<path d="M14 50C22 30 34 14 52 10C52 28 40 44 24 48Z" fill="#fff1d6"/><path d="M14 52C22 38 32 26 44 18M24 46l14 0M28 38l14 -2" fill="none"/>',
    hoard: '<path d="M12 54C10 32 24 12 52 8C54 30 42 48 22 48Z" fill="#35b3b8"/><path d="M12 54C18 38 28 26 42 17" fill="none"/><path d="M38 44L44 36H54L60 44L49 56Z" fill="#ffd95a"/>',
    map: '<circle cx="32" cy="32" r="21" fill="#fff4d8"/><path d="M32 14L38 32L32 50L26 32Z" fill="#ff5d73"/><path d="M32 32L38 32L32 50L26 32Z" fill="#3a57b8"/><circle cx="32" cy="32" r="3" fill="#fff"/>',
    council: '<path d="M18 26L32 10L48 24L44 48L22 50Z" fill="#5fe0b4"/><path d="M18 26L34 28L48 24M34 28L32 10M34 28L30 50M34 28L44 48" fill="none"/>'
};

export function emblemSvg(gameKey) {
    return `<svg class="tg-emblem" viewBox="0 0 64 64" focusable="false" aria-hidden="true"><g stroke="var(--tg-line, #2b1a3f)" stroke-width="3.500" stroke-linejoin="round" stroke-linecap="round">${EMBLEMS[gameKey] || ''}</g></svg>`;
}
