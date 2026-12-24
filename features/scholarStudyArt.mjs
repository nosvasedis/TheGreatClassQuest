/**
 * The drawn pieces of the scholar's study (Scholar's Scroll and its windows): the header crest,
 * the shelf's ornaments, the owl who keeps the papers, the roll's rods. Pure SVG strings, no state.
 * Colours are fixed on purpose (they are paint); sizes come from styles/performance_chart.css.
 */

const INK = '#2b0f14';
const line = `stroke="${INK}" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"`;

/** An open book with a quill standing in it: the study's own coat of arms. */
export const STUDY_CREST = `<svg viewBox="0 0 74 62" focusable="false">
    <path d="M37 26C28 17 14 17 5 21V54C14 50 28 50 37 58C46 50 60 50 69 54V21C60 17 46 17 37 26Z" fill="#fff6e0" ${line}/>
    <path d="M37 26V57" ${line}/><path d="M12 28C19 26 26 27 31 31M12 36C19 34 26 35 31 39M43 31C48 27 55 26 62 28M43 39C48 35 55 34 62 36" fill="none" stroke="#c9a36a" stroke-width="2.4" stroke-linecap="round"/>
    <path d="M41 45C39 28 44 10 62 2C65 17 58 32 44 38" fill="#f2566f" ${line}/><path d="M41 47C45 31 50 19 58 9" fill="none" stroke="#fff" stroke-width="2.2" stroke-linecap="round" opacity=".8"/>
</svg>`;

/**
 * The owl of the study. `mood`: 'calm' | 'letter' (a sealed paper in the beak) | 'sleep'.
 * Eyes sit in their own group (.owl__eyes) so the sheet can make them blink.
 */
export function owlSvg(mood = 'calm') {
    const eyes = mood === 'sleep'
        ? `<path d="M38 57Q48 65 58 57M72 57Q82 65 92 57" fill="none" ${line}/>`
        : `<circle cx="48" cy="55" r="14" fill="#fff" ${line}/><circle cx="82" cy="55" r="14" fill="#fff" ${line}/><g class="owl__eyes"><circle cx="50" cy="56" r="7" fill="${INK}"/><circle cx="80" cy="56" r="7" fill="${INK}"/><circle cx="52.500" cy="53" r="2.400" fill="#fff"/><circle cx="82.500" cy="53" r="2.400" fill="#fff"/></g>`;
    return `<svg class="owl owl--${mood}" viewBox="0 0 130 150" aria-hidden="true" focusable="false">
        <ellipse cx="65" cy="143" rx="40" ry="5" fill="#2b0f14" opacity=".16"/>
        <path d="M24 60C16 28 26 22 22 8C36 10 44 18 52 20Q65 17 78 20C86 18 94 10 108 8C104 22 114 28 106 60C120 100 104 138 65 138C26 138 10 100 24 60Z" fill="#a9683a" ${line}/>
        <path d="M65 76C88 74 96 92 92 110C88 128 78 134 65 134C52 134 42 128 38 110C34 92 42 74 65 76Z" fill="#f7dcae"/>
        <path d="M50 92Q55 98 60 92M70 92Q75 98 80 92M44 104Q49 110 54 104M60 104Q65 110 70 104M76 104Q81 110 86 104M52 116Q57 122 62 116M68 116Q73 122 78 116" fill="none" stroke="#c98a4e" stroke-width="3" stroke-linecap="round"/>
        <path class="owl__wing" d="M25 74C8 88 10 116 28 124C34 108 34 90 25 74Z" fill="#8a4f29" ${line}/><path d="M105 74C122 88 120 116 102 124C96 108 96 90 105 74Z" fill="#8a4f29" ${line}/>
        <path d="M30 42Q48 34 63 47Q65 49 67 47Q82 34 100 42" fill="none" stroke="#6d3a1c" stroke-width="5" stroke-linecap="round"/>
        ${eyes}
        <path d="M65 60L73 68L65 78L57 68Z" fill="#f5a524" ${line}/>
        ${mood === 'letter' ? `<g class="owl__letter"><path d="M34 74H96V108H34Z" fill="#fff6e0" ${line}/><path d="M34 75L65 95L96 75" fill="none" ${line}/><circle cx="65" cy="95" r="9" fill="#d92643" ${line}/><path d="M61 95L64 98L69.500 92" fill="none" stroke="#fff" stroke-width="2.600" stroke-linecap="round" stroke-linejoin="round"/></g>` : ''}
        <path d="M46 136V142M54 137V143M76 137V143M84 136V142" stroke="#f5a524" stroke-width="6" stroke-linecap="round"/>
        ${mood === 'sleep' ? '<path class="owl__z" d="M106 30H116L106 42H116M118 14H125L118 22H125" fill="none" stroke="#fff6e0" stroke-width="3.500" stroke-linecap="round" stroke-linejoin="round"/>' : ''}
    </svg>`;
}

/** What stands at the left end of the shelf: a globe and an hourglass. */
export const SHELF_LEFT = `<svg viewBox="0 0 150 130" preserveAspectRatio="xMidYMax meet" aria-hidden="true" focusable="false">
    <path d="M20 124H70M45 124V108" ${line}/><path d="M24 119H66V126H24Z" fill="#c98a2c" ${line}/><path d="M22 84A30 30 0 1 0 74 52" fill="none" stroke="${INK}" stroke-width="8"/><path d="M22 84A30 30 0 1 0 74 52" fill="none" stroke="#f0b94a" stroke-width="3"/>
    <circle cx="47" cy="68" r="25" fill="#4fa3d8" ${line}/><path d="M30 55Q38 44 50 47Q54 54 46 59Q40 66 33 63ZM52 66Q64 60 69 70Q66 83 56 86Q49 78 52 66ZM30 76Q36 74 40 82Q38 87 34 85Z" fill="#6cc06a"/><path d="M32 52Q38 45 46 44" fill="none" stroke="#fff" stroke-width="4" stroke-linecap="round" opacity=".7"/>
    <path d="M92 60H134V68H92ZM92 118H134V126H92Z" fill="#c98a2c" ${line}/><path d="M97 68H129C129 84 116 88 116 93C116 98 129 102 129 118H97C97 102 110 98 110 93C110 88 97 84 97 68Z" fill="#e6f4fb" ${line}/><path d="M102 74H124C122 82 115 86 113 91C111 86 104 82 102 74ZM99 117C101 108 108 106 113 102C118 106 125 108 127 117Z" fill="#f6c453"/>
</svg>`;

/** The right end: leaning books, an ink pot and a candle whose flame is its own group. */
export const SHELF_RIGHT = `<svg viewBox="0 0 150 130" preserveAspectRatio="xMidYMax meet" aria-hidden="true" focusable="false">
    <path d="M10 58H28V126H10Z" fill="#2f7d6b" ${line}/><path d="M28 46H46V126H28Z" fill="#e08a2e" ${line}/><path d="M50 64L66 59L84 121L68 126Z" fill="#5a6fd0" ${line}/><path d="M10 70H28M10 112H28M28 60H46M28 66H46M28 112H46" stroke="#fbe3a4" stroke-width="3"/><path d="M55 76L70 71" stroke="#fbe3a4" stroke-width="3"/>
    <path d="M110 86H128V116H110Z" fill="#fff3d6" ${line}/><path d="M110 92Q114 98 117 92V104Q120 108 122 103V90" fill="#ffe6b0"/><path d="M100 116H138L132 126H106Z" fill="#f0b94a" ${line}/><path d="M119 86V80" ${line}/>
    <g class="ss-flame"><path d="M119 52C126 62 130 66 128 74C126 81 122 83 119 83C116 83 112 81 110 74C108 66 116 62 119 52Z" fill="#ff9a2e" ${line}/><path d="M119 66C122 71 123.500 73 122.500 77C121.500 80 120.500 81 119 81C117.500 81 116 80 115.500 77C114.500 73 117.500 71 119 66Z" fill="#ffe886"/></g>
</svg>`;

/** Laurel round the top scholar's portrait. */
export const LAUREL = '<svg class="ss-laurel" viewBox="0 0 100 100" aria-hidden="true" focusable="false"><g fill="#f6c453" stroke="#7a4a08" stroke-width="2" stroke-linejoin="round"><path d="M46 95C20 92 7 70 9 44" fill="none" stroke-width="3"/><path d="M54 95C80 92 93 70 91 44" fill="none" stroke-width="3"/><path d="M9 46C0 38 1 28 6 22C14 29 15 38 9 46ZM11 62C0 58-2 47 1 41C11 45 15 53 11 62ZM19 78C8 77 2 68 3 60C14 62 20 69 19 78ZM33 90C21 92 13 85 11 77C23 76 31 81 33 90ZM91 46C100 38 99 28 94 22C86 29 85 38 91 46ZM89 62C100 58 102 47 99 41C89 45 85 53 89 62ZM81 78C92 77 98 68 97 60C86 62 80 69 81 78ZM67 90C79 92 87 85 89 77C77 76 69 81 67 90Z"/></g></svg>';

/** The two kinds of trial, drawn: a marked paper, and words flying from a mouth to a pencil. */
export const TEST_ART = `<svg viewBox="0 0 64 56" aria-hidden="true" focusable="false"><path d="M12 5H42L52 15V52H12Z" fill="#fff6e0" ${line}/><path d="M42 5V15H52" fill="#e8cf9d" ${line}/><path d="M19 24H25M19 34H25M19 44H25" stroke="#c9a36a" stroke-width="4" stroke-linecap="round"/><path d="M30 23L34 27L43 18M30 35L34 39L43 30" fill="none" stroke="#0b8a5f" stroke-width="4.500" stroke-linecap="round" stroke-linejoin="round"/><path d="M31 41L39 48M39 41L31 48" stroke="#d92643" stroke-width="4.500" stroke-linecap="round"/></svg>`;
export const DICTATION_ART = `<svg viewBox="0 0 64 56" aria-hidden="true" focusable="false"><path d="M6 6H42Q48 6 48 12V28Q48 34 42 34H24L13 43V34H6Q2 34 2 28V12Q2 6 6 6Z" fill="#fff6e0" ${line}/><path d="M10 27L16 12L22 27M12.500 22H19.500" fill="none" stroke="#0d6b6d" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/><path d="M29 13V27M29 13H34Q38 13 38 16.500Q38 20 34 20H29M34 20Q39 20 39 23.500Q39 27 34 27H29" fill="none" stroke="#0d6b6d" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/><path d="M53 22L61 28L42 52L33 54L35 46Z" fill="#f6a81c" ${line}/><path d="M35 46L42 52M50 27L58 33" ${line}/></svg>`;

/** The Oracle's crystal ball on its brass stand. */
export const ORACLE_ORB = `<svg viewBox="0 0 80 84" focusable="false"><g stroke="#2b0f14" stroke-width="4" stroke-linejoin="round"><path d="M20 66h40l7 14H13z" fill="#e9a93a"/><circle cx="40" cy="36" r="31" fill="#7b4bd1"/></g><path d="M15 44c10-9 17 5 27-2 9-6 15-3 23 1-3 12-13 19-25 19S19 55 15 44z" fill="#b893f5"/><path class="sf-orb__star" d="m41 17 4 9 10 1-7 7 2 10-9-5-9 5 2-10-7-7 10-1z" fill="#ffe27a"/><path d="M19 24c3-6 7-9 12-11" fill="none" stroke="#fff" stroke-width="4" stroke-linecap="round" opacity=".8"/></svg>`;
