/**
 * What lives on Projector Mode's clock tower, drawn in code. The tower itself and the land it
 * stands on are painted pictures (tools/home-art). Pure strings: no state, no DOM.
 *
 *   TOWER_TOP, DIAL_PAINT, gearSvg   the window onto the sky, the dial's gilt, the clockwork
 *   HOURGLASS                       the class hourglass (its sand follows --left, 1 to 0)
 *
 * Colours that follow the hour, the month or the weather are classes and custom properties
 * in styles/wallpaper_tower.css; the rest is paint. The cards' scenes: ui/wallpaperScenes.js.
 */


const n = (v) => Math.round(v * 10) / 10;

// ─── The clock tower ────────────────────────────────────────────────────────
// Its stone, roofs and lanterns are painted with the land (tools/home-art/tower.mjs); what lives
// on it is drawn here: the window onto today's sky, the clockwork, and the dial's own shading.

/** The arched window onto today's sky. The ids are driven by ui/wallpaper.js. */
export const TOWER_TOP = `<svg class="sky-tower__top" viewBox="0 0 420 172" focusable="false" aria-hidden="true">
    <defs>
        <linearGradient id="st-air" x1="0" y1="0" x2="0" y2="1"><stop class="st-air-0" offset="0"/><stop class="st-air-1" offset=".6"/><stop class="st-air-2" offset="1"/></linearGradient>
        <linearGradient id="st-hills" x1="0" y1="0" x2="0" y2="1"><stop class="st-hill-0" offset="0"/><stop class="st-hill-1" offset="1"/></linearGradient>
        <linearGradient id="st-deep" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1b1035" stop-opacity=".55"/><stop offset=".3" stop-color="#1b1035" stop-opacity="0"/></linearGradient>
        <radialGradient id="st-sun" cx=".38" cy=".34" r=".75"><stop offset="0" stop-color="#fffbe0"/><stop offset=".5" stop-color="#ffdb62"/><stop offset="1" stop-color="#f2a01f"/></radialGradient>
        <radialGradient id="st-glow"><stop offset="0" stop-color="#fff3b0" stop-opacity=".95"/><stop offset=".45" stop-color="#ffdf80" stop-opacity=".45"/><stop offset="1" stop-color="#ffdf80" stop-opacity="0"/></radialGradient>
        <radialGradient id="st-moon" cx=".3" cy=".3" r=".9"><stop offset="0" stop-color="#fffdf0"/><stop offset="1" stop-color="#d9d2ec"/></radialGradient>
        <clipPath id="st-arch"><path d="M66 142V132C66 80 130 50 210 50S354 80 354 132V142Z"/></clipPath>
    </defs>
    <g clip-path="url(#st-arch)">
        <path d="M60 44h300v100H60z" fill="url(#st-air)"/>
        <g class="st-stars" fill="#fff6d0"><circle cx="112" cy="106" r="1.800"/><circle cx="150" cy="78" r="2.200"/><circle cx="196" cy="94" r="1.600"/><circle cx="238" cy="70" r="2"/><circle cx="284" cy="92" r="2.300"/><circle cx="314" cy="116" r="1.600"/></g>
        <g transform="translate(60 72)">
            <path d="M 20 58 A 130 46 0 0 1 280 58" class="sky-hub__dayarc-path"/>
            <path id="wall-day-done" d="" class="sky-hub__dayarc-done"/>
            <g id="wall-day-marker" class="sky-hub__dayarc-marker" transform="translate(150 12)">
                <circle r="30" fill="url(#st-glow)"/>
                <circle class="st-sun" r="12.500" fill="url(#st-sun)"/>
                <path class="st-moon" d="M4-12A12 12 0 1 0 12 4 10 10 0 0 1 4-12z" fill="url(#st-moon)"/>
            </g>
        </g>
        <path class="st-hill" d="M60 146c30-18 76-22 116-13s72-12 112-9 54 12 70 22z" fill="url(#st-hills)"/>
        <path d="M66 142V132C66 80 130 50 210 50S354 80 354 132V142Z" fill="url(#st-deep)"/>
        <path d="M112 132 176 52h26l-66 82zM146 134l66-84h10l-66 84z" fill="#fff" opacity=".12"/>
    </g>
</svg>`;

/** The dial's gilt and enamel (used by the clock in templates/app/screens/wallpaper.js). */
export const DIAL_PAINT = `<defs>
    <linearGradient id="dial-gilt" x1=".15" y1="0" x2=".85" y2="1"><stop offset="0" stop-color="#fff3c0"/><stop offset=".28" stop-color="#f3c04e"/><stop offset=".55" stop-color="#c98622"/><stop offset=".8" stop-color="#f0bd52"/><stop offset="1" stop-color="#a8691a"/></linearGradient>
    <radialGradient id="dial-ivory" cx=".42" cy=".34" r=".75"><stop offset="0" stop-color="#fffef8"/><stop offset=".62" stop-color="#fdf3dc"/><stop offset="1" stop-color="#e6cf9f"/></radialGradient>
    <radialGradient id="dial-deep"><stop offset=".86" stop-color="#5a3a12" stop-opacity="0"/><stop offset="1" stop-color="#5a3a12" stop-opacity=".42"/></radialGradient>
</defs>`;

/** One gilt wheel of the clockwork beside the dial. */
export function gearSvg(teeth = 10, className = '') {
    let d = '';
    for (let i = 0; i < teeth; i++) {
        const at = (deg, r) => {
            const a = ((i * 360) / teeth + deg) * (Math.PI / 180);
            return `${n(50 + r * Math.cos(a))} ${n(50 + r * Math.sin(a))}`;
        };
        const w = 360 / teeth;
        d += `${i ? 'L' : 'M'}${at(0, 37)}L${at(w * 0.14, 47)}L${at(w * 0.42, 47)}L${at(w * 0.56, 37)}`;
    }
    const ring = (r) => `M${50 - r} 50a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0z`;
    return `<svg class="sky-gear ${className}" viewBox="0 0 100 100" focusable="false" aria-hidden="true"><path fill-rule="evenodd" d="${d}Z${ring(26)}" fill="url(#dial-gilt)"/><path d="M47 24h6v52h-6zM24 47h52v6H24z" fill="#cf9030"/><path d="${ring(37)}${ring(33)}" fill="#fff2bd" fill-rule="evenodd" opacity=".45"/><circle cx="50" cy="50" r="10" fill="url(#dial-gilt)"/><circle cx="50" cy="50" r="3.500" fill="#7a4c12"/></svg>`;
}

// ─── The hourglass ──────────────────────────────────────────────────────────

export const HOURGLASS = `<svg class="wall-hourglass" viewBox="0 0 64 80" focusable="false" aria-hidden="true">
    <defs>
        <linearGradient id="hg-brass" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff0b8"/><stop offset=".45" stop-color="#eebb4c"/><stop offset="1" stop-color="#a9691b"/></linearGradient>
        <linearGradient id="hg-post" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#fbe09a"/><stop offset=".5" stop-color="#d99a35"/><stop offset="1" stop-color="#9a5d18"/></linearGradient>
        <radialGradient id="hg-glass" cx=".36" cy=".3" r=".8"><stop offset="0" stop-color="#ffffff" stop-opacity=".95"/><stop offset=".55" stop-color="#d8edf8" stop-opacity=".8"/><stop offset="1" stop-color="#8fb9d6" stop-opacity=".85"/></radialGradient>
        <linearGradient id="hg-sand" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ffe08a"/><stop offset="1" stop-color="#ee9f24"/></linearGradient>
    </defs>
    <path d="M10 11h4v58h-4zM50 11h4v58h-4z" fill="url(#hg-post)"/>
    <path d="M17 12h30c0 14-9 20-11.500 28 2.500 8 11.500 14 11.500 28H17c0-14 9-20 11.500-28C26 32 17 26 17 12z" fill="url(#hg-glass)"/>
    <path class="wall-hourglass__top" d="M20 18h24c-2 10-8 15-12 22-4-7-10-12-12-22z" fill="url(#hg-sand)"/><path class="wall-hourglass__low" d="M19 67c1-10 8-15 13-19 5 4 12 9 13 19z" fill="url(#hg-sand)"/>
    <path class="wall-hourglass__thread" d="M32 38v28" stroke="#f3ab2f" stroke-width="2"/>
    <path d="M22 16c.500 7 4 10 7 14M24 65c0-5 2-9 5-12" fill="none" stroke="#fff" stroke-width="2.600" stroke-linecap="round" opacity=".75"/>
    <rect x="7" y="4" width="50" height="9" rx="4.500" fill="url(#hg-brass)"/><rect x="7" y="67" width="50" height="9" rx="4.500" fill="url(#hg-brass)"/>
</svg>`;
