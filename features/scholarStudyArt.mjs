/**
 * The drawn pieces of the scholar's study (Scholar's Scroll and its windows): the header crest,
 * the shelf's ornaments, the owl who keeps the papers, the roll's rods. Pure SVG strings, no state.
 * Colours are fixed on purpose (they are paint); sizes come from styles/scholar_study.css.
 */

/** A thin edge in the object's own deeper colour. Shapes come from the light and shade laid on them. */
const edge = (color, width = 1.2) => `stroke="${color}" stroke-width="${width}" stroke-linejoin="round" stroke-linecap="round"`;
/** Soft shade (or light) painted over a shape. Plain shapes: a gradient id breaks when its first owner is hidden. */
const shade = (d, opacity = 0.2, color = '#2a1408') => `<path d="${d}" fill="${color}" opacity="${opacity}"/>`;
const light = (d, opacity = 0.45) => shade(d, opacity, '#fff');
const ground = (cx, cy, rx, ry = 4) => `<ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}" fill="#1c0d08" opacity=".26"/>`;

/**
 * The owl of the study. `mood`: 'calm' | 'letter' (a sealed paper in the beak) | 'sleep'.
 * Eyes sit in their own group (.owl__eyes) so the sheet can make them blink.
 */
export function owlSvg(mood = 'calm') {
    const eyes = mood === 'sleep'
        ? '<path d="M38 57Q48 65 58 57M72 57Q82 65 92 57" fill="none" stroke="#5d3218" stroke-width="3" stroke-linecap="round"/>'
        : `<circle cx="48" cy="56" r="16.500" fill="#e2b67c"/><circle cx="82" cy="56" r="16.500" fill="#e2b67c"/><circle cx="48" cy="55" r="13.500" fill="#fffdf6" ${edge('#a9743f')}/><circle cx="82" cy="55" r="13.500" fill="#fffdf6" ${edge('#a9743f')}/>${shade('M35 51A13.500 13.500 0 0 1 61 51Q48 44 35 51ZM69 51A13.500 13.500 0 0 1 95 51Q82 44 69 51Z', 0.2, '#6d3a1c')}<g class="owl__eyes"><circle cx="50" cy="56" r="8" fill="#d8871d"/><circle cx="80" cy="56" r="8" fill="#d8871d"/><circle cx="50" cy="56" r="5.600" fill="#2a1408"/><circle cx="80" cy="56" r="5.600" fill="#2a1408"/><circle cx="52.500" cy="53" r="2.500" fill="#fff"/><circle cx="82.500" cy="53" r="2.500" fill="#fff"/><circle cx="47.500" cy="59" r="1.200" fill="#fff" opacity=".6"/><circle cx="77.500" cy="59" r="1.200" fill="#fff" opacity=".6"/></g>`;
    return `<svg class="owl owl--${mood}" viewBox="0 0 130 150" aria-hidden="true" focusable="false">
        ${ground(65, 143, 42, 5)}
        <path d="M24 60C16 28 26 22 22 8C36 10 44 18 52 20Q65 17 78 20C86 18 94 10 108 8C104 22 114 28 106 60C120 100 104 138 65 138C26 138 10 100 24 60Z" fill="#a9683a" ${edge('#6d3a1c')}/>
        ${shade('M108 8C104 22 114 28 106 60C120 100 104 138 65 138C52 138 41 134 33 127C70 134 96 112 94 68C93 40 98 22 108 8Z', 0.22, '#4a2108')}${shade('M26 13C36 15 44 22 53 23Q65 20 76 23C60 25 40 28 30 46C28 34 30 25 26 13Z', 0.42, '#e0a06a')}
        <path d="M65 76C88 74 96 92 92 110C88 128 78 134 65 134C52 134 42 128 38 110C34 92 42 74 65 76Z" fill="#f7dcae"/>${shade('M84 81C94 88 95 99 92 110C88 128 78 134 65 134C56 134 49 131 44 125C70 130 86 112 84 81Z', 0.2, '#a5662a')}${light('M46 86C52 79 62 78 70 79C58 83 48 92 45 106C42 98 42 91 46 86Z', 0.5)}
        <path d="M50 92Q55 98 60 92M70 92Q75 98 80 92M44 104Q49 110 54 104M60 104Q65 110 70 104M76 104Q81 110 86 104M52 116Q57 122 62 116M68 116Q73 122 78 116" fill="none" stroke="#c98a4e" stroke-width="2.600" stroke-linecap="round"/>
        <g class="owl__wing"><path d="M25 74C8 88 10 116 28 124C34 108 34 90 25 74Z" fill="#8a4f29" ${edge('#5d3218')}/>${shade('M24 78C13 90 13 108 22 118C20 104 20 90 24 78Z', 0.45, '#c98a55')}<path d="M29 92Q24 97 18 97M31 104Q26 109 19 108" fill="none" stroke="#5d3218" stroke-width="1.600" stroke-linecap="round" opacity=".6"/></g>
        <path d="M105 74C122 88 120 116 102 124C96 108 96 90 105 74Z" fill="#7d4522" ${edge('#5d3218')}/>${shade('M105 76C100 90 99 106 103 120C96 108 97 90 105 76Z', 0.35, '#c98a55')}<path d="M101 92Q106 97 112 97M99 104Q104 109 111 108" fill="none" stroke="#4a2612" stroke-width="1.600" stroke-linecap="round" opacity=".6"/>
        ${eyes}
        <path d="M29 43Q48 32 63 47Q65 49 67 47Q82 32 101 43Q82 41 65 54Q48 41 29 43Z" fill="#6d3a1c"/>
        ${shade('M65 64L75 71L65 82L55 71Z', 0.22)}<path d="M65 60L73 68L65 78L57 68Z" fill="#f5a524" ${edge('#b3690c')}/>${shade('M65 60L73 68L65 78Z', 0.24, '#8a4400')}${light('M64 62L59 68L63 70Z', 0.55)}
        ${mood === 'letter' ? `<g class="owl__letter">${shade('M36 78H98V112H36Z', 0.2)}<path d="M34 74H96V108H34Z" fill="#fff6e0" ${edge('#c9a86c')}/>${shade('M34 108L58 91L65 96L72 91L96 108Z', 0.14, '#8a5a1c')}<path d="M34 74H96L65 96Z" fill="#fffdf6" ${edge('#d3b67f', 1)}/><circle cx="65" cy="95" r="9" fill="#d92643" ${edge('#8f1a2c')}/>${light('M58 92A8 8 0 0 1 68 87.500Q62 89 58 92Z', 0.5)}<path d="M61 95L64 98L69.500 92" fill="none" stroke="#fff" stroke-width="2.400" stroke-linecap="round" stroke-linejoin="round"/></g>` : ''}
        <path d="M46 136V142M54 137V143M76 137V143M84 136V142" stroke="#d98614" stroke-width="6" stroke-linecap="round"/><path d="M45 136V141M53 137V142M75 137V142M83 136V141" stroke="#ffc861" stroke-width="2" stroke-linecap="round"/>
        ${mood === 'sleep' ? '<path class="owl__z" d="M106 30H116L106 42H116M118 14H125L118 22H125" fill="none" stroke="#fff6e0" stroke-width="3.500" stroke-linecap="round" stroke-linejoin="round"/>' : ''}
    </svg>`;
}

/** What stands at the left end of the shelf: a globe and an hourglass. */
export const SHELF_LEFT = `<svg viewBox="0 0 150 130" preserveAspectRatio="xMidYMax meet" aria-hidden="true" focusable="false">
    ${ground(46, 126, 32)}${ground(114, 126, 28)}
    <path d="M42 100H49L51 120H40Z" fill="#c98a2c"/>${shade('M46 100H49L51 120H46Z', 0.28)}<path d="M24 119Q45 111 66 119V126H24Z" fill="#d79a36" ${edge('#7d4f10')}/>${shade('M46 115Q57 115.500 66 119V126H46Z', 0.22)}${light('M27 119.500Q36 116 45 116V118Q36 118 27 121Z', 0.5)}
    <path d="M22 84A30 30 0 1 0 74 52" fill="none" stroke="#8a5a14" stroke-width="6" stroke-linecap="round"/><path d="M22 83.500A30 30 0 1 0 73.500 52" fill="none" stroke="#f0b94a" stroke-width="3.600" stroke-linecap="round"/><path d="M24 87A29 29 0 0 0 46 97" fill="none" stroke="#fff0be" stroke-width="1.500" stroke-linecap="round"/>
    <circle cx="47" cy="68" r="25" fill="#4fa3d8" ${edge('#1f6594')}/><path d="M30 55Q38 44 50 47Q54 54 46 59Q40 66 33 63ZM52 66Q64 60 69 70Q66 83 56 86Q49 78 52 66ZM30 76Q36 74 40 82Q38 87 34 85Z" fill="#6cc06a"/>${shade('M63 49A25 25 0 1 1 27 83A29 29 0 0 0 63 49Z', 0.32, '#0b2f55')}${light('M29 60A21 21 0 0 1 47 47Q35 53 32 63Z', 0.6)}
    <path d="M97 68H129C129 84 116 88 116 93C116 98 129 102 129 118H97C97 102 110 98 110 93C110 88 97 84 97 68Z" fill="#e3f2fb" ${edge('#8fb4cb')}/><path d="M101 76H125C122 83 115 87 113 91C111 87 104 83 101 76ZM99 117C101 108 108 106 113 102C118 106 125 108 127 117Z" fill="#f6c453"/>${shade('M114 76H125C122 83 115 87 113 91ZM114 103C119 106 125 108 127 117H116Z', 0.22, '#a8640a')}${light('M100 70H103C103 80 108 85 111 88C104 85 100 79 100 70ZM100 115C101 106 106 101 110 99C105 104 103 109 103 115Z', 0.85)}<path d="M113 91V104" stroke="#f6c453" stroke-width="1.400"/>
    <path d="M92 60H134V68H92ZM92 118H134V126H92Z" fill="#cf9236" ${edge('#7d4f10')}/>${light('M93 61H133V63H93ZM93 119H133V121H93Z', 0.42)}${shade('M116 60H134V68H116ZM116 118H134V126H116ZM92 66H134V68H92ZM92 124H134V126H92Z', 0.18)}
</svg>`;

/** The right end: leaning books, an ink pot and a candle whose flame is its own group. */
export const SHELF_RIGHT = `<svg viewBox="0 0 150 130" preserveAspectRatio="xMidYMax meet" aria-hidden="true" focusable="false">
    ${ground(46, 126, 42)}${ground(119, 126, 24)}
    <path d="M10 60Q19 56 28 60V126H10Z" fill="#2f7d6b" ${edge('#164a3e')}/><path d="M28 48Q37 44 46 48V126H28Z" fill="#dd8830" ${edge('#8a4a0c')}/><path d="M50 64L66 59L84 121L68 126Z" fill="#5a6fd0" ${edge('#2c3a8a')}/>
    ${shade('M22 58Q25 58.500 28 60V126H22ZM40 46Q43 46.500 46 48V126H40ZM61 60.500L66 59L84 121L79 122.500Z', 0.3)}${light('M12 60L15 58.500V126H12ZM30 48L33 46.500V126H30ZM52.500 64L55.500 63L73 124L70 125Z', 0.32)}
    <path d="M10 70H28M10 112H28M28 60H46M28 66H46M28 112H46M53 75L69 70" stroke="#a87418" stroke-width="3.400"/><path d="M10 69.500H28M10 111.500H28M28 59.500H46M28 65.500H46M28 111.500H46M53 74.500L69 69.500" stroke="#fbe3a4" stroke-width="2"/>
    <path d="M100 116H138L132 126H106Z" fill="#e9ae40" ${edge('#7d4f10')}/>${shade('M119 116H138L132 126H119Z', 0.24)}${light('M102 117H136L135.500 118.500H103Z', 0.6)}
    <path d="M110 87Q119 83 128 87V116H110Z" fill="#fff3d6" ${edge('#cfae72')}/>${shade('M121 85.500Q125 86 128 87V116H121Z', 0.22, '#a5662a')}<path d="M110 90Q114 99 117 92V104Q120 108 122 103V89Q116 86 110 90Z" fill="#fffdf4"/><path d="M119 87V80" stroke="#5d3218" stroke-width="2" stroke-linecap="round"/>
    <g class="ss-flame"><circle cx="119" cy="72" r="20" fill="#ffc861" opacity=".18"/><path d="M119 52C126 62 130 66 128 74C126 81 122 83 119 83C116 83 112 81 110 74C108 66 116 62 119 52Z" fill="#ff9a2e"/><path d="M119 58C124 66 126 69 124.500 75C123 80 121 82 119 82C117 82 114.500 80 113.500 75C112 69 117 66 119 58Z" fill="#ffc244"/><path d="M119 66C122 71 123.500 73 122.500 77C121.500 80 120.500 81 119 81C117.500 81 116 80 115.500 77C114.500 73 117.500 71 119 66Z" fill="#fff3b8"/></g>
</svg>`;

/** Laurel round the top scholar's portrait. */
export const LAUREL = '<svg class="ss-laurel" viewBox="0 0 100 100" aria-hidden="true" focusable="false"><g fill="#f6c453" stroke="#a8700f" stroke-width="1.1" stroke-linejoin="round"><path d="M46 95C20 92 7 70 9 44" fill="none" stroke-width="2.4"/><path d="M54 95C80 92 93 70 91 44" fill="none" stroke-width="2.4"/><path d="M9 46C0 38 1 28 6 22C14 29 15 38 9 46ZM11 62C0 58-2 47 1 41C11 45 15 53 11 62ZM19 78C8 77 2 68 3 60C14 62 20 69 19 78ZM33 90C21 92 13 85 11 77C23 76 31 81 33 90ZM91 46C100 38 99 28 94 22C86 29 85 38 91 46ZM89 62C100 58 102 47 99 41C89 45 85 53 89 62ZM81 78C92 77 98 68 97 60C86 62 80 69 81 78ZM67 90C79 92 87 85 89 77C77 76 69 81 67 90Z"/></g></svg>';

/** The two kinds of trial, drawn: a marked paper, and words flying from a mouth to a pencil. */
export const TEST_ART = `<svg viewBox="0 0 64 56" aria-hidden="true" focusable="false">${shade('M15 8H45L55 18V55H15Z', 0.22)}<path d="M12 5H42L52 15V52H12Z" fill="#fffaec" ${edge('#c9a86c')}/>${shade('M12 44H52V52H12ZM46 15H52V52H46Z', 0.1, '#8a5a1c')}${shade('M42 15H52V21Z', 0.2)}<path d="M42 5V15H52Z" fill="#ecd6a6" ${edge('#c9a86c')}/><path d="M19 24H25M19 34H25M19 44H25" stroke="#c9a36a" stroke-width="3.600" stroke-linecap="round"/><path d="M30 23L34 27L43 18M30 35L34 39L43 30" fill="none" stroke="#0b8a5f" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/><path d="M31 41L39 48M39 41L31 48" stroke="#d92643" stroke-width="4" stroke-linecap="round"/></svg>`;
export const DICTATION_ART = `<svg viewBox="0 0 64 56" aria-hidden="true" focusable="false">${shade('M8 9H44Q50 9 50 15V31Q50 37 44 37H26L15 46V37H8Q4 37 4 31V15Q4 9 8 9Z', 0.22)}<path d="M6 6H42Q48 6 48 12V28Q48 34 42 34H24L13 43V34H6Q2 34 2 28V12Q2 6 6 6Z" fill="#fffaec" ${edge('#c9a86c')}/>${shade('M2 26Q25 31 48 26V28Q48 34 42 34H24L13 43V34H6Q2 34 2 28Z', 0.12, '#8a5a1c')}<path d="M10 27L16 12L22 27M12.500 22H19.500" fill="none" stroke="#0d6b6d" stroke-width="3.800" stroke-linecap="round" stroke-linejoin="round"/><path d="M29 13V27M29 13H34Q38 13 38 16.500Q38 20 34 20H29M34 20Q39 20 39 23.500Q39 27 34 27H29" fill="none" stroke="#0d6b6d" stroke-width="3.800" stroke-linecap="round" stroke-linejoin="round"/>${shade('M55 25L63 31L44 55L35 56Z', 0.2)}<path d="M53 22L61 28L42 52L35 46Z" fill="#f6a81c" ${edge('#a8640a')}/>${shade('M58 25.700L61 28L42 52L39.500 49.800Z', 0.26, '#7a3c00')}${light('M53.500 23.500L55.500 25L37.500 47.500L36 46Z', 0.5)}<path d="M35 46L42 52L33 54Z" fill="#f7dcae" ${edge('#a8743f')}/><path d="M34.200 50L36.800 53.200L33 54Z" fill="#4a2612"/><path d="M53 22L61 28L58 32L50 26Z" fill="#ef6b83" ${edge('#a01c3a')}/></svg>`;

/** The Oracle's crystal ball on its brass stand. */
export const ORACLE_ORB = `<svg viewBox="0 0 80 84" focusable="false">${ground(40, 80, 29, 4)}<path d="M20 64h40l7 16H13z" fill="#e2a338" ${edge('#7d4f10')}/>${shade('M40 64h20l7 16H40z', 0.24)}${light('M21 66h38l.8 2H20.200z', 0.55)}<circle cx="40" cy="36" r="31" fill="#7344cc" ${edge('#43209a')}/>${shade('M62 14A31 31 0 1 1 13 51A36 36 0 0 0 62 14Z', 0.32, '#1d0a5c')}<path d="M15 44c10-9 17 5 27-2 9-6 15-3 23 1-3 12-13 19-25 19S19 55 15 44z" fill="#b893f5" opacity=".85"/><path class="sf-orb__star" d="m41 17 4 9 10 1-7 7 2 10-9-5-9 5 2-10-7-7 10-1z" fill="#ffe27a"/>${light('M14 32A27 27 0 0 1 38 10Q22 17 18 33Z', 0.7)}<path d="M58 58A28 28 0 0 0 67 40" fill="none" stroke="#e6d6ff" stroke-width="2.400" stroke-linecap="round" opacity=".6"/></svg>`;

/** Line signs for buttons: drawn in the button's own ink and as tall as its letters. */
const SIGNS = {
    close: 'M6 6l12 12M18 6L6 18', left: 'M15 5l-7 7 7 7', right: 'M9 5l7 7-7 7', down: 'M5 9l7 7 7-7', check: 'M5 13l4.5 4.500L19 7',
    pen: 'M4.500 19.500l1-4.500L16 4.500a2 2 0 0 1 3.500 3.500L9 18.500zM14 6.500l3.500 3.500', search: 'M10.500 4.500a6 6 0 1 1 0 12 6 6 0 0 1 0-12zM15 15l5 5',
    bin: 'M5 7h14M10 7V4.500h4V7M7 7l1 12.500h8L17 7M10.500 11v5M13.500 11v5', lock: 'M7 11h10v8.500H7zM9 11V8a3 3 0 0 1 6 0v3', plus: 'M12 5v14M5 12h14',
    clip: 'M17.500 11l-6 6a3.500 3.500 0 0 1-5-5l7-7a2.400 2.400 0 0 1 3.500 3.500l-6.800 6.800a1 1 0 0 1-1.600-1.600L14 8', camera: 'M4 8.500h3.500L9 6h6l1.500 2.500H20v10H4zM12 10.500a3 3 0 1 1 0 6 3 3 0 0 1 0-6z',
    pin: 'M9 4.500h6l-1 6 3 3H7l3-3zM12 13.500v6', up: 'M12 19V5M6 11l6-6 6 6', fall: 'M12 5v14M6 13l6 6 6-6', level: 'M5 12h14', copy: 'M9 9h10v10.500H9zM5 15V4.500h10',
    turn: 'M18.500 12a6.500 6.500 0 1 1-2-4.700M17 3.500v4h-4', wand: 'M5 19L15 9M17.500 3.500v4M15.500 5.500h4M19 11v3M17.500 12.500h3', send: 'M12 16V6M8 9.500L12 5.500l4 4M5 18.500h14',
    page: 'M7 4h7l4 4v12H7zM10 12h5M10 15.500h5', wait: 'M12 5a7 7 0 1 1 0 14 7 7 0 0 1 0-14zM12 8.500V12l2.500 2', alert: 'M12 5.500v8M12 18v.1'
};
export const studySign = (name) => `<svg class="ss-sign" viewBox="0 0 24 24" width="1.1em" height="1.1em" aria-hidden="true" focusable="false" fill="none" stroke="currentColor" stroke-width="2.400" stroke-linecap="round" stroke-linejoin="round"><path d="${SIGNS[name] || ''}"/></svg>`;
