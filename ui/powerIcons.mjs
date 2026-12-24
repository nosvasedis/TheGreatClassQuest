// The four powers of Great Class Quest, drawn: Teamwork is a high five, Creativity an idea bursting
// into colour, Respect a crowned heart in a laurel, Focus a telescope that finds its star.
// Pure. Worn wherever a power is named (Award Stars, the Wand, logs, reports, Home, ceremonies...).
// Flat layered fills shaped by light, no outlines, no ids: the same icon is on a page many times.
// Movement: styles/power_icons.css (gcq-pw-*).

const star = (x, y, r, inner = 0.48) => `M${Array.from({ length: 10 }, (_, i) => {
    const a = -Math.PI / 2 + (i * Math.PI) / 5;
    const d = i % 2 ? r * inner : r;
    return `${(x + Math.cos(a) * d).toFixed(2)} ${(y + Math.sin(a) * d).toFixed(2)}`;
}).join('L')}Z`;

/** One open hand, fingers up, thumb out to the left; its sleeve below. */
const hand = ([light, mid, dark], [sleeveLight, sleeve, sleeveDark]) => `
    <path d="M-4 7.6h8.2l1.1 7h-10.4Z" fill="${sleeve}"/><path d="M1.6 7.6h2.6l1.1 7H1.9Z" fill="${sleeveDark}"/>
    <rect x="-5" y="6.7" width="10.2" height="3.1" rx="1.5" fill="${sleeveLight}"/>
    <path d="M-3.3 3.6L-6.700.1" stroke="${mid}" stroke-width="2.9" stroke-linecap="round"/>
    <path d="M-3.3 3.2L-6.7-.3" stroke="${light}" stroke-width="2" stroke-linecap="round"/>
    <rect x="-4.4" y="-3" width="9" height="10.8" rx="3" fill="${dark}"/>
    <rect x="-4.4" y="-6.6" width="2.25" height="8" rx="1.12" fill="${light}"/>
    <rect x="-2.1" y="-8.6" width="2.25" height="10" rx="1.12" fill="${light}"/>
    <rect x=".2" y="-8.9" width="2.25" height="10" rx="1.12" fill="${mid}"/>
    <rect x="2.45" y="-7.1" width="2.1" height="8.5" rx="1.05" fill="${mid}"/>
    <rect x="-4.4" y="-2.2" width="8.95" height="9.6" rx="3" fill="${light}"/>
    <path d="M1.2-2.2h.35a3 3 0 0 1 3 3v3.6a3 3 0 0 1-3 3H-1.5C1.3 5.8 2 1.8 1.2-2.2Z" fill="${mid}"/>`;

const leaf = (x, y, turn, light, dark, s = 1) => `<g transform="translate(${x} ${y}) rotate(${turn}) scale(${s})"><path d="M0 2.9C-2.500.9-2.3-2 0-4.2 2.3-2 2.500.9 0 2.9Z" fill="${light}"/><path d="M0 2.9C2.500.9 2.3-2 0-4.2Z" fill="${dark}"/></g>`;
const branch = `
    <path d="M15.8 28C9.6 27.2 5.2 22.6 4.7 15.4" stroke="#047857" stroke-width="1.3" stroke-linecap="round" fill="none"/>
    ${leaf(4.6, 13, -8, '#6ee7b7', '#10b981')}${leaf(3.6, 18.6, -52, '#34d399', '#059669')}${leaf(8, 18.2, 26, '#6ee7b7', '#10b981', 0.86)}
    ${leaf(6.2, 23.8, -72, '#34d399', '#059669')}${leaf(11, 23.4, 8, '#6ee7b7', '#10b981', 0.86)}${leaf(11, 27.6, -86, '#34d399', '#059669', 0.92)}`;

/** 32 x 32 each; clear at 14px in a log and rich at 90px on a gold seal. */
const BODIES = {
    teamwork: `
        <g transform="translate(9.7 18.2) rotate(15)"><g class="gcq-pw-hand">${hand(['#ffdcb8', '#f6bd8b', '#d98e58'], ['#c4b5fd', '#8b5cf6', '#6d28d9'])}</g></g>
        <g transform="translate(22.3 18.2) rotate(-15) scale(-1 1)"><g class="gcq-pw-hand">${hand(['#c98a5b', '#a9683c', '#7c4524'], ['#99f6e4', '#14b8a6', '#0f766e'])}</g></g>
        <g class="gcq-pw-clap"><path d="${star(16, 4.9, 4.7, 0.5)}" fill="#f59e0b" stroke="#f59e0b" stroke-width=".8" stroke-linejoin="round"/><path d="${star(15.8, 4.6, 3.7, 0.5)}" fill="#fde047"/><circle cx="15.1" cy="4" r=".9" fill="#fffbeb"/></g>
        <g class="gcq-pw-bit" style="--x:-3px;--y:-1.5px"><circle cx="7" cy="4.6" r="1.15" fill="#a78bfa"/></g>
        <g class="gcq-pw-bit" style="--x:3px;--y:-1.5px"><circle cx="25" cy="4.6" r="1.15" fill="#2dd4bf"/></g>`,

    creativity: `
        <g class="gcq-pw-bulb">
            <path d="M16 2.6c5.9 0 10 4.2 10 9.5 0 3.5-1.7 5.8-3.4 7.7-.9 1-1.3 2-1.4 3.2H10.8c-.1-1.2-.5-2.2-1.4-3.2C7.7 17.9 6 15.6 6 12.1c0-5.3 4.1-9.5 10-9.5Z" fill="#f59e0b"/>
            <path d="M16 3.4c5.3 0 9.1 3.8 9.1 8.6 0 3.2-1.5 5.3-3.2 7.2-1 1.1-1.5 2.2-1.6 3.4h-8.6c-.1-1.2-.6-2.3-1.6-3.4-1.7-1.9-3.2-4-3.2-7.2 0-4.8 3.8-8.6 9.1-8.6Z" fill="#fde68a"/>
            <path d="M18.2 3.7c4 .9 6.9 4.2 6.9 8.3 0 3.2-1.5 5.3-3.2 7.2-1 1.1-1.5 2.2-1.6 3.4h-3.5c4.7-5 6.3-13 1.4-18.9Z" fill="#fbbf24" opacity=".75"/>
            <path d="M9 11.4c.1-3 2-5.3 4.6-6" stroke="#fffdf2" stroke-width="1.7" stroke-linecap="round" fill="none"/>
            <path d="M13.2 22.6l1-6h3.6l1 6" stroke="#db2777" stroke-width="1.1" stroke-linecap="round" fill="none" opacity=".55"/>
            <g class="gcq-pw-idea"><path d="${star(16, 12.4, 5.3, 0.5)}" fill="#be185d" stroke="#be185d" stroke-width=".8" stroke-linejoin="round"/><path d="${star(15.9, 12.1, 4.7, 0.5)}" fill="#f472b6"/><path d="M15.9 7.4l-1.35 2.8-3.100.4 2.25 2.2 2.2-.7Z" fill="#fbcfe8"/></g>
            <rect x="10.9" y="22.2" width="10.2" height="3" rx="1.5" fill="#a855f7"/><rect x="10.9" y="22.2" width="5.6" height="3" rx="1.5" fill="#d8b4fe"/>
            <rect x="11.7" y="25.5" width="8.6" height="2.7" rx="1.35" fill="#7e22ce"/><rect x="11.7" y="25.5" width="4.7" height="2.7" rx="1.35" fill="#a855f7"/>
            <path d="M13.6 28.6h4.8c-.4 1.2-1.3 1.8-2.4 1.8s-2-.6-2.4-1.8Z" fill="#581c87"/>
        </g>
        <g class="gcq-pw-bit" style="--x:-2.4px;--y:-2px"><circle cx="3.5" cy="6" r="1.9" fill="#ec4899"/><circle cx="3" cy="5.4" r=".6" fill="#fbcfe8"/></g>
        <g class="gcq-pw-bit" style="--x:2.4px;--y:-2px"><circle cx="28.4" cy="5.4" r="1.7" fill="#0ea5e9"/><circle cx="27.9" cy="4.9" r=".55" fill="#bae6fd"/></g>
        <g class="gcq-pw-bit" style="--x:2.4px;--y:1.6px"><circle cx="28.3" cy="17.8" r="1.5" fill="#10b981"/><circle cx="27.9" cy="17.3" r=".5" fill="#a7f3d0"/></g>
        <g class="gcq-pw-bit" style="--x:-2.4px;--y:1.6px"><circle cx="4" cy="18.4" r="1.35" fill="#8b5cf6"/><circle cx="3.6" cy="18" r=".45" fill="#ddd6fe"/></g>`,

    respect: `
        <g class="gcq-pw-laurel-l">${branch}</g>
        <g transform="matrix(-1 0 0 1 32 0)"><g class="gcq-pw-laurel-l">${branch}</g></g>
        <g class="gcq-pw-heart">
            <path d="M16 24.7C9 20 6.7 16.5 6.7 12.9c0-3 2.2-5.2 5-5.2 1.9 0 3.400.9 4.3 2.500.9-1.6 2.4-2.5 4.3-2.5 2.8 0 5 2.2 5 5.2 0 3.6-2.3 7.1-9.3 11.8Z" fill="#be123c"/>
            <path d="M16 23.3C9.6 19 7.5 15.9 7.5 12.7c0-2.6 1.9-4.4 4.3-4.4 1.9 0 3.4 1 4.2 2.800.8-1.8 2.3-2.8 4.2-2.8 2.4 0 4.3 1.8 4.3 4.4 0 3.2-2.1 6.3-8.5 10.6Z" fill="#fb7185"/>
            <path d="M16 23.3c4.9-6 6.7-10.2 4.9-15 2.100.3 3.6 2 3.6 4.4 0 3.2-2.1 6.3-8.5 10.6Z" fill="#e11d48" opacity=".6"/>
            <path d="M9.5 12.9c0-1.500.9-2.6 2.2-2.8" stroke="#ffe4e6" stroke-width="1.5" stroke-linecap="round" fill="none"/>
        </g>
        <g class="gcq-pw-crown"><path d="M11.3 2.8l2.5 2L16 1l2.2 3.8 2.5-2-.8 5.7h-7.8Z" fill="#d97706"/><path d="M11.8 3.7l2.2 1.9 2-3.5 2 3.5 2.2-1.9-.7 4h-7Z" fill="#fde047"/><circle cx="16" cy="6.5" r=".8" fill="#0ea5e9"/></g>
        <path d="M16 26l3.3 2.2-1 2.8L16 29.5 13.7 31l-1-2.8Z" fill="#d97706"/><path d="M16 26v3.5L13.7 31l-1-2.8Z" fill="#fcd34d"/>`,

    focus: `
        <path d="M13.5 19.5L7.8 29.4M14.5 19.5l6.5 9.9" stroke="#7c2d12" stroke-width="2.2" stroke-linecap="round"/>
        <path d="M13.2 19.5L7.5 29.1" stroke="#c2703d" stroke-width="1.1" stroke-linecap="round"/><path d="M14 20v10" stroke="#9a4a1f" stroke-width="2.1" stroke-linecap="round"/>
        <g transform="rotate(-36 14 17.5)"><g class="gcq-pw-scope">
            <g class="gcq-pw-draw"><rect x="1.2" y="15.3" width="7" height="4.6" rx="1.3" fill="#b45309"/><rect x="1.2" y="15.3" width="7" height="2.2" rx="1.1" fill="#fcd34d"/><rect x=".4" y="14.6" width="2.2" height="6" rx="1.1" fill="#7c2d12"/></g>
            <rect x="6.6" y="13.9" width="9.4" height="7.3" rx="1.5" fill="#1e3a8a"/><rect x="6.6" y="13.9" width="9.4" height="5" rx="1.5" fill="#3b82f6"/><rect x="7.4" y="14.7" width="7.6" height="1.5" rx=".75" fill="#bfdbfe"/>
            <rect x="15" y="13" width="9" height="9.1" rx="1.6" fill="#b45309"/><rect x="15" y="13" width="9" height="6.2" rx="1.6" fill="#f59e0b"/><rect x="16" y="14" width="6.6" height="1.7" rx=".85" fill="#fef3c7"/>
            <rect x="13.9" y="12.6" width="2.5" height="9.9" rx="1.25" fill="#fcd34d"/><rect x="22.7" y="11.8" width="3" height="11.5" rx="1.5" fill="#92400e"/><rect x="22.7" y="11.8" width="3" height="7.6" rx="1.5" fill="#fde047"/>
        </g></g>
        <circle cx="14" cy="19.6" r="2.2" fill="#92400e"/><circle cx="13.7" cy="19.2" r="1.35" fill="#fcd34d"/>
        <g class="gcq-pw-far"><path d="${star(27.2, 4.9, 4.5, 0.46)}" fill="#f59e0b" stroke="#f59e0b" stroke-width=".7" stroke-linejoin="round"/><path d="${star(27, 4.6, 3.6, 0.48)}" fill="#fef08a"/><circle cx="26.5" cy="4.2" r=".8" fill="#fff"/></g>
        <g class="gcq-pw-bit" style="--x:-1.6px;--y:-1.6px"><circle cx="17" cy="4" r="1" fill="#60a5fa"/></g>
        <g class="gcq-pw-bit" style="--x:1.6px;--y:1.6px"><circle cx="29" cy="14.5" r="1.1" fill="#fbbf24"/></g>`
};
export const POWER_ICON_BODIES = Object.freeze(Object.fromEntries(Object.entries(BODIES).map(([key, body]) => [key, body.replace(/\s*\n\s*/g, '')])));

export const POWER_KEYS = Object.freeze(Object.keys(POWER_ICON_BODIES));
export const isPower = (key) => Object.hasOwn(POWER_ICON_BODIES, String(key));

/**
 * The icon of a power as an `<i>`, sized by the text around it (1.4em) like the glyphs it stands beside.
 * Any other key gets `fallback`, a Font Awesome name ('' = nothing).
 */
export function powerIconHtml(key, fallback = '') {
    if (isPower(key)) {
        return `<i class="gcq-pi" data-power="${key}" aria-hidden="true"><svg viewBox="0 0 32 32" fill="none" xmlns="http://www.w3.org/2000/svg" width="100%" height="100%" focusable="false">${POWER_ICON_BODIES[key]}</svg></i>`;
    }
    return fallback ? `<i class="fas ${fallback}" aria-hidden="true"></i>` : '';
}
