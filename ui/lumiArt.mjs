// Lumi, the guiding star, as one self-contained drawing: her gradients travel with her, so she can
// be painted on any screen. `id` keeps two of her on one page apart. Pure.
export const LUMI_STAR_PATH = 'M45.4 8.7Q50 0 54.6 8.7L60.7 20.3Q65.3 29 75 30.6L87.9 32.9Q97.6 34.5 90.7 41.6L81.6 51Q74.7 58 76.1 67.8L78 80.7Q79.4 90.5 70.6 86.1L58.8 80.3Q50 76 41.2 80.3L29.4 86.1Q20.6 90.5 22 80.7L23.9 67.8Q25.3 58 18.4 51L9.3 41.6Q2.4 34.5 12.1 32.9L25 30.6Q34.7 29 39.3 20.3Z';

export const LUMI_EYE = '<ellipse rx="4.4" ry="5.8" fill="#2b2250"/><circle cx="1.5" cy="-2.2" r="1.7" fill="#fff"/><circle cx="-1.4" cy="2" r="0.8" fill="#fff" opacity="0.8"/>';

export function lumiSvg(id = 'lumi') {
    return `<svg class="lumi" viewBox="0 0 100 100" aria-hidden="true" focusable="false"><defs>
        <radialGradient id="${id}-body" cx="0.42" cy="0.35" r="0.75"><stop offset="0" stop-color="#fffbe0"/><stop offset="0.45" stop-color="#ffe066"/><stop offset="0.85" stop-color="#ffb938"/><stop offset="1" stop-color="#f59e0b"/></radialGradient>
        <radialGradient id="${id}-shine"><stop offset="0" stop-color="#ffffff" stop-opacity="0.85"/><stop offset="1" stop-color="#ffffff" stop-opacity="0"/></radialGradient></defs>
        <path d="${LUMI_STAR_PATH}" fill="url(#${id}-body)" stroke="#f2a516" stroke-width="1.4" stroke-linejoin="round"/>
        <ellipse cx="38" cy="30" rx="12" ry="7" fill="url(#${id}-shine)" transform="rotate(-32 38 30)"/>
        <ellipse cx="36.5" cy="62" rx="5.2" ry="3.2" fill="#ff8fa3" opacity="0.6"/><ellipse cx="63.5" cy="62" rx="5.2" ry="3.2" fill="#ff8fa3" opacity="0.6"/>
        <g class="lumi__look"><g class="lumi__eyes"><g transform="translate(42 54)">${LUMI_EYE}</g><g transform="translate(58 54)">${LUMI_EYE}</g></g></g>
        <path class="lumi__smile" d="M45.5 62.5Q50 66.5 54.5 62.5" stroke="#8a3a2a" stroke-width="1.8" fill="none" stroke-linecap="round"/>
        <g class="lumi__cheer"><path d="M45 62Q50 63.2 55 62Q54 68 50 68.9Q46 68 45 62Z" fill="#7a2e2e"/><ellipse cx="50" cy="67" rx="2.6" ry="1.2" fill="#ff7b8a"/></g>
    </svg>`;
}
