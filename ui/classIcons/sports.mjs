// ui/classIcons/sports.mjs
// Pure: bespoke, light-shaped storybook SVG icons for all 24 sports & active-play emojis.
// Flat layered fills only (zero gradient/filter ids, zero defs, zero comments inside markup).
// ViewBox is 0 0 32 32 for crisp legibility from 20px chips to 112px+ projector badges.

export const SPORTS_ICON_BODIES = Object.freeze({
    '🏀': `
        <circle cx="16" cy="16.5" r="11.4" fill="#7c2d12"/>
        <circle cx="16" cy="15.9" r="11.2" fill="#f97316"/>
        <path d="M16 4.7a11.2 11.2 0 0 1 9.5 17.1A11.4 11.4 0 0 1 7.8 24.4a11.2 11.2 0 0 0 16.5-15A11.2 11.2 0 0 0 16 4.7Z" fill="#c2410c" opacity="0.55"/>
        <path d="M16 4.7a11.2 11.2 0 0 0-10.3 6.8 11 11 0 0 1 13.7-4.5c1.9.6 3.5 1.5 4.8 2.8A11.2 11.2 0 0 0 16 4.7Z" fill="#fb923c"/>
        <ellipse cx="11.2" cy="9.8" rx="3.3" ry="1.8" transform="rotate(-32 11.2 9.8)" fill="#ffedd5" opacity="0.62"/>
        <path d="M16 4.9v22M5 15.9h22M8.7 7.6c4.6 4.2 4.6 12.4 0 16.6M23.3 7.6c-4.6 4.2-4.6 12.4 0 16.6" stroke="#431407" stroke-width="1.35" stroke-linecap="round" fill="none"/>
        <circle cx="16" cy="15.9" r="11.2" stroke="#7c2d12" stroke-width="0.9" fill="none"/>`,

    '⚽': `
        <circle cx="16" cy="16.4" r="11.6" fill="#475569"/>
        <circle cx="16" cy="15.9" r="11.2" fill="#f8fafc"/>
        <path d="M16 4.7a11.2 11.2 0 0 1 9.6 17A11.2 11.2 0 0 1 7.2 23a11.2 11.2 0 0 0 16.7-14.2A11.2 11.2 0 0 0 16 4.7Z" fill="#cbd5e1"/>
        <path d="M16 4.7a11.2 11.2 0 0 0-9.9 6.1A10.8 10.8 0 0 1 19 6.5c1.5.5 2.9 1.2 4.1 2.2A11.2 11.2 0 0 0 16 4.7Z" fill="#ffffff"/>
        <path d="M16 11.4V8M20.4 14.6l3.2-1.1M18.7 19.7l2 2.8M13.3 19.7l-2 2.8M11.6 14.6l-3.2-1.1" stroke="#475569" stroke-width="1.15" stroke-linecap="round"/>
        <path d="M11.5 5.9A11.1 11.1 0 0 1 20.5 5.9L18.6 7.4L16 8.1L13.4 7.4Z" fill="#1e293b"/>
        <path d="M24.2 8.6A11.1 11.1 0 0 1 27 17.2L25 15.8L23.5 13.6L23.4 10.8Z" fill="#1e293b"/>
        <path d="M25.6 21.5A11.1 11.1 0 0 1 18.3 26.9L18.9 24.5L20.6 22.4L23.2 21.4Z" fill="#0f172a"/>
        <path d="M13.7 26.9A11.1 11.1 0 0 1 6.4 21.5L8.8 21.4L11.4 22.4L13.1 24.5Z" fill="#1e293b"/>
        <path d="M5 17.2A11.1 11.1 0 0 1 7.8 8.6L8.6 10.8L8.5 13.6L7 15.8Z" fill="#334155"/>
        <path d="M16 11.4L20.4 14.6L18.7 19.7L13.3 19.7L11.6 14.6Z" fill="#1e293b"/>
        <path d="M16 11.4L20.4 14.6L16 15.2L11.6 14.6Z" fill="#475569" opacity="0.65"/>
        <ellipse cx="11.4" cy="9.6" rx="2.8" ry="1.35" transform="rotate(-30 11.4 9.6)" fill="#ffffff" opacity="0.88"/>
        <circle cx="16" cy="15.9" r="11.2" stroke="#64748b" stroke-width="0.9" fill="none"/>`,

    '🏈': `
        <g transform="rotate(-42 16 16)">
            <ellipse cx="16.3" cy="16.8" rx="13.2" ry="8.1" fill="#431407"/>
            <ellipse cx="16" cy="16" rx="13" ry="7.9" fill="#9a3412"/>
            <path d="M3 16c0-4.4 5.8-7.9 13-7.9s13 3.5 13 7.9c-2.6-2.9-7.4-4.7-13-4.7S5.6 13.1 3 16Z" fill="#d97706"/>
            <path d="M7.1 10.1a15.5 15.5 0 0 1 2.2-.8v13.4a15.5 15.5 0 0 1-2.2-.8V10.1Z" fill="#fffaf0"/>
            <path d="M22.7 9.3a15.5 15.5 0 0 1 2.2.8v11.8a15.5 15.5 0 0 1-2.2.8V9.3Z" fill="#fed7aa"/>
            <path d="M3.2 16c3.5 2.5 7.9 3.6 12.8 3.6s9.3-1.1 12.8-3.6c-1.4 4.5-6.6 7.9-12.8 7.9S4.6 20.5 3.2 16Z" fill="#7c2d12" opacity="0.58"/>
            <ellipse cx="12.6" cy="11.6" rx="5.2" ry="1.6" fill="#fde68a" opacity="0.46"/>
            <path d="M10.4 15.8h11.2" stroke="#431407" stroke-width="1.4" stroke-linecap="round"/>
            <path d="M11.6 13.8v4M14.5 13.4v4.8M17.5 13.4v4.8M20.4 13.8v4" stroke="#431407" stroke-width="2.1" stroke-linecap="round" opacity="0.45"/>
            <path d="M11.6 13.7v3.8M14.5 13.3v4.6M17.5 13.3v4.6M20.4 13.7v3.8" stroke="#fffaf0" stroke-width="1.35" stroke-linecap="round"/>
            <path d="M10.4 15.5h11.2" stroke="#fffaf0" stroke-width="1.15" stroke-linecap="round"/>
        </g>`,

    '⚾': `
        <circle cx="16" cy="16.5" r="11.5" fill="#64748b"/>
        <circle cx="16" cy="15.9" r="11.2" fill="#fffdf9"/>
        <path d="M16 4.7a11.2 11.2 0 0 1 9.5 17.1A11.2 11.2 0 0 1 7.2 23a11.2 11.2 0 0 0 16.5-14.4A11.2 11.2 0 0 0 16 4.7Z" fill="#cbd5e1" opacity="0.68"/>
        <ellipse cx="11.6" cy="9.6" rx="3.3" ry="1.6" transform="rotate(-32 11.6 9.6)" fill="#ffffff" opacity="0.92"/>
        <path d="M8.9 7.2c4.3 4.3 4.3 13.1 0 17.4M23.1 7.2c-4.3 4.3-4.3 13.1 0 17.4" stroke="#e11d48" stroke-width="1.2" stroke-linecap="round" fill="none"/>
        <path d="M9.6 9.5l1.6-1.1M10.9 12.1l1.7-.7M11.5 15l1.8-.1M11.4 17.9l1.8.2M10.7 20.6l1.7.8M9.4 23l1.5 1.2M22.4 9.5l-1.6-1.1M21.1 12.1l-1.7-.7M20.5 15l-1.8-.1M20.6 17.9l-1.8.2M21.3 20.6l-1.7.8M22.6 23l-1.5 1.2" stroke="#e11d48" stroke-width="1.15" stroke-linecap="round"/>
        <circle cx="16" cy="15.9" r="11.2" stroke="#94a3b8" stroke-width="0.95" fill="none"/>`,

    '🎾': `
        <circle cx="16" cy="16.5" r="11.5" fill="#3f6212"/>
        <circle cx="16" cy="15.9" r="11.2" fill="#a3e635"/>
        <path d="M16 4.7a11.2 11.2 0 0 1 9.5 17.1A11.2 11.2 0 0 1 7.2 23a11.2 11.2 0 0 0 16.5-14.4A11.2 11.2 0 0 0 16 4.7Z" fill="#65a30d" opacity="0.62"/>
        <path d="M16 4.7a11.2 11.2 0 0 0-10.3 6.8 11 11 0 0 1 13.7-4.5c1.8.5 3.4 1.5 4.8 2.8A11.2 11.2 0 0 0 16 4.7Z" fill="#d9f99d"/>
        <ellipse cx="11.4" cy="9.6" rx="3.2" ry="1.65" transform="rotate(-30 11.4 9.6)" fill="#ecfccb" opacity="0.72"/>
        <path d="M5.4 14.1c5.5-.2 10.1 4.3 9.9 12.6M26.6 17.7c-5.5.2-10.1-4.3-9.9-12.6" stroke="#4d7c0f" stroke-width="2.55" stroke-linecap="round" fill="none" opacity="0.48"/>
        <path d="M5.4 13.9c5.5-.2 10.1 4.3 9.9 12.6M26.6 17.5c-5.5.2-10.1-4.3-9.9-12.6" stroke="#f8fafc" stroke-width="1.65" stroke-linecap="round" fill="none"/>
        <circle cx="16" cy="15.9" r="11.2" stroke="#4d7c0f" stroke-width="0.9" fill="none"/>`,

    '🏐': `
        <circle cx="16" cy="16.4" r="11.5" fill="#475569"/>
        <circle cx="16" cy="15.9" r="11.2" fill="#f8fafc"/>
        <path d="M16 15.9Q12 10.4 6.3 10.3A11.2 11.2 0 0 1 25.7 10.3Q22.8 15.2 16 15.9Z" fill="#0284c7"/>
        <path d="M16 15.9Q12 10.4 6.3 10.3A11.2 11.2 0 0 1 16 4.7c-1.1 3.7-.7 7.6 0 11.2Z" fill="#38bdf8" opacity="0.8"/>
        <g transform="rotate(120 16 15.9)">
            <path d="M16 15.9Q12 10.4 6.3 10.3A11.2 11.2 0 0 1 25.7 10.3Q22.8 15.2 16 15.9Z" fill="#f8fafc"/>
            <path d="M16 15.9Q12 10.4 6.3 10.3A11.2 11.2 0 0 1 16 4.7c-1.1 3.7-.7 7.6 0 11.2Z" fill="#e2e8f0" opacity="0.72"/>
        </g>
        <g transform="rotate(240 16 15.9)">
            <path d="M16 15.9Q12 10.4 6.3 10.3A11.2 11.2 0 0 1 25.7 10.3Q22.8 15.2 16 15.9Z" fill="#f59e0b"/>
            <path d="M16 15.9Q12 10.4 6.3 10.3A11.2 11.2 0 0 1 16 4.7c-1.1 3.7-.7 7.6 0 11.2Z" fill="#fde047" opacity="0.82"/>
        </g>
        <path d="M16 15.9Q12 10.4 6.3 10.3" stroke="#334155" stroke-width="1.25" stroke-linecap="round" fill="none"/>
        <path d="M16 15.9Q12 10.4 6.3 10.3" transform="rotate(120 16 15.9)" stroke="#334155" stroke-width="1.25" stroke-linecap="round" fill="none"/>
        <path d="M16 15.9Q12 10.4 6.3 10.3" transform="rotate(240 16 15.9)" stroke="#334155" stroke-width="1.25" stroke-linecap="round" fill="none"/>
        <ellipse cx="11.8" cy="8.4" rx="2.6" ry="1.1" transform="rotate(-24 11.8 8.4)" fill="#e0f2fe" opacity="0.78"/>
        <circle cx="16" cy="15.9" r="11.2" stroke="#64748b" stroke-width="0.95" fill="none"/>`,

    '🏉': `
        <g transform="rotate(-40 16 16)">
            <ellipse cx="16.3" cy="16.7" rx="13" ry="8.8" fill="#475569"/>
            <ellipse cx="16" cy="16" rx="12.7" ry="8.5" fill="#fffdf9"/>
            <path d="M3.3 16c3.8 3 8.1 4.2 12.7 4.2s8.9-1.2 12.7-4.2c-1.3 4.8-6.4 8.5-12.7 8.5S4.6 20.8 3.3 16Z" fill="#cbd5e1" opacity="0.65"/>
            <path d="M6.4 10.6c-1.9 1.5-3.1 3.4-3.1 5.4s1.2 3.9 3.1 5.4v-10.8Z" fill="#0284c7"/>
            <path d="M25.6 10.6c1.9 1.5 3.1 3.4 3.1 5.4s-1.2 3.9-3.1 5.4v-10.8Z" fill="#e11d48"/>
            <path d="M8.5 9.2l1.8-.6v14.8l-1.8-.6V9.2Z" fill="#38bdf8"/>
            <path d="M21.7 8.6l1.8.6v13.6l-1.8.6V8.6Z" fill="#fb7185"/>
            <path d="M4.2 16c3.6-2.5 7.7-3.6 11.8-3.6s8.2 1.1 11.8 3.6M4.2 16c3.6 2.5 7.7 3.6 11.8 3.6s8.2-1.1 11.8-3.6" stroke="#94a3b8" stroke-width="0.95" fill="none"/>
            <path d="M12.2 15.9h7.6M13.6 14.3v3.2M16 14.1v3.6M18.4 14.3v3.2" stroke="#475569" stroke-width="1.25" stroke-linecap="round"/>
            <ellipse cx="14.5" cy="10.4" rx="4.2" ry="1.3" fill="#ffffff" opacity="0.92"/>
            <ellipse cx="16" cy="16" rx="12.7" ry="8.5" stroke="#64748b" stroke-width="0.9" fill="none"/>
        </g>`,

    '🥏': `
        <path d="M3.2 21.8l5.8-3.2M5.2 24.4l4.6-2.5M2.6 18.2l3.8-2.1" stroke="#38bdf8" stroke-width="1.65" stroke-linecap="round"/>
        <path d="M6.8 25.9l2.4-1.3" stroke="#bae6fd" stroke-width="1.4" stroke-linecap="round"/>
        <g transform="rotate(-24 17.5 14.8)">
            <ellipse cx="17.5" cy="16.8" rx="11.4" ry="5.5" fill="#9f1239"/>
            <ellipse cx="17.5" cy="15.8" rx="11.4" ry="5.5" fill="#e11d48"/>
            <ellipse cx="17.5" cy="14.3" rx="11.2" ry="5.2" fill="#f43f5e"/>
            <ellipse cx="17.5" cy="14.1" rx="8.8" ry="3.8" fill="#fb7185"/>
            <ellipse cx="17.5" cy="13.9" rx="6.5" ry="2.7" fill="#ffe4e6"/>
            <path d="M17.5 12.1l.7 1.3 1.5.2-1.1 1 .25 1.4-1.35-.7-1.35.7.25-1.4-1.1-1 1.5-.2.7-1.3Z" fill="#f59e0b"/>
            <path d="M8.4 13c2.1-1.9 5.5-2.8 9.1-2.8 2.2 0 4.3.3 6 .9" stroke="#fff1f2" stroke-width="1.25" stroke-linecap="round" fill="none" opacity="0.82"/>
        </g>`,

    '🏓': `
        <path d="M11.2 19.6l-6.6 5.9c-1.1.9-1.1 2.4-.1 3.3 1 .9 2.5.9 3.4-.2l6.1-6.5-2.8-2.5Z" fill="#92400e"/>
        <path d="M11.2 19.6l-6 5.4c-.7.6-.7 1.5-.1 2.1l1.4 1.2 6.8-7.1-2.1-1.6Z" fill="#d97706"/>
        <path d="M7.2 22.8l2.6 2.5" stroke="#fffbeb" stroke-width="1.3" stroke-linecap="round" opacity="0.88"/>
        <path d="M5.8 24.1l2.7 2.6" stroke="#e11d48" stroke-width="1.35" stroke-linecap="round"/>
        <ellipse cx="17.2" cy="13.4" rx="9" ry="9.5" transform="rotate(-44 17.2 13.4)" fill="#b45309"/>
        <ellipse cx="16.8" cy="13" rx="8.9" ry="9.3" transform="rotate(-44 16.8 13)" fill="#9f1239"/>
        <ellipse cx="16.4" cy="12.6" rx="8.7" ry="9.1" transform="rotate(-44 16.4 12.6)" fill="#e11d48"/>
        <path d="M10 17.2c-2.5-3.6-2.1-8.5 1.2-11.6 3-2.8 7.6-3.2 11.1-.8-3.8-.8-7.7.5-10.2 3.5-2.2 2.5-2.8 5.8-2.1 8.9Z" fill="#fb7185" opacity="0.65"/>
        <ellipse cx="13" cy="8.7" rx="3.1" ry="1.3" transform="rotate(-38 13 8.7)" fill="#fff1f2" opacity="0.74"/>
        <path d="M27.3 18.6c.4 1.8-.3 3.7-1.7 5M29 20.6c.2 1.3-.3 2.5-1.2 3.5" stroke="#38bdf8" stroke-width="1.15" stroke-linecap="round" fill="none" opacity="0.85"/>
        <circle cx="24.8" cy="24.9" r="3.9" fill="#b45309"/>
        <circle cx="24.7" cy="24.6" r="3.65" fill="#fbbf24"/>
        <path d="M24.7 21a3.65 3.65 0 0 1 3.1 5.5 3.65 3.65 0 0 1-5.4.6 3.55 3.55 0 0 0 4.6-5 3.55 3.55 0 0 0-2.3-1.1Z" fill="#d97706" opacity="0.52"/>
        <circle cx="23.4" cy="23.2" r="1.2" fill="#fef9c3" opacity="0.92"/>`,

    '🏸': `
        <path d="M11.6 15.2l9.6-10.8c.7-.8 1.9-.6 2.3.3l1.4-.4c.8-.2 1.6.4 1.6 1.2l1.2.4c.8.3 1.2 1.2.8 2l.7 1.1c.5.8.2 1.9-.6 2.4L17 20.8l-5.4-5.6Z" fill="#64748b"/>
        <path d="M12.2 15.1l9.2-10.1c.4-.4 1-.3 1.2.2l-6.4 11.4-4-1.5Z" fill="#f8fafc"/>
        <path d="M13.5 16.4l10.9-9.5c.5-.4 1.1-.2 1.3.4L17.4 17.8l-3.9-1.4Z" fill="#ffffff"/>
        <path d="M15 17.9l11.2-8.2c.5-.4 1.2-.1 1.3.5L18.2 19.2 15 17.9Z" fill="#e2e8f0"/>
        <path d="M16.4 19.2l10.9-6.6c.5-.3 1.1 0 1.2.6l-10.8 7.5-1.3-1.5Z" fill="#cbd5e1"/>
        <path d="M12.5 15.1l9.4-9.8M14 16.5l10.8-8.8M15.4 17.8l11.1-7.4M16.8 19l10.8-5.7" stroke="#94a3b8" stroke-width="0.9" stroke-linecap="round"/>
        <path d="M14.1 13.1c2.1 2 4 4.1 5.6 6.2M16.8 10.2c2.3 2.3 4.5 4.7 6.5 7.2" stroke="#0284c7" stroke-width="1.35" stroke-linecap="round" fill="none"/>
        <path d="M11.6 15.2l5.6 5.6-2.4 2.3c-.4.4-1.1.4-1.5 0l-4-4c-.4-.4-.4-1.1 0-1.5l2.3-2.4Z" fill="#9f1239"/>
        <path d="M11.8 15.6l3.4 3.4-2.2 2.2-3.4-3.4 2.2-2.2Z" fill="#e11d48"/>
        <path d="M11.4 16.8l1.9 1.9" stroke="#fda4af" stroke-width="1.15" stroke-linecap="round"/>
        <path d="M9.1 18.2l5.2 5.2-2.5 2.5c-1.8 1.8-4.7 1.8-6.4 0-1.8-1.7-1.8-4.6 0-6.4l3.7-1.3Z" fill="#94a3b8"/>
        <path d="M9.3 18.6l4.7 4.7-2.2 2.2c-1.5 1.5-3.9 1.5-5.4 0-1.5-1.5-1.5-3.9 0-5.4l2.9-1.5Z" fill="#fef3c7"/>
        <path d="M6.9 20.6c-1.2 1.2-1.3 3.1-.4 4.3-.2-1.2.4-2.5 1.4-3.4l1.5-1.5-1.1-1-1.4 1.6Z" fill="#ffffff" opacity="0.9"/>`,

    '🥊': `
        <path d="M5.2 4.6l1 1.9 2.1-.2-1.4 1.6.7 2-2-.8-1.6 1.3.2-2.1-1.8-1.2 2.1-.5.7-2Z" fill="#fbbf24"/>
        <g transform="rotate(-12 16.5 16.5)">
            <path d="M11.2 21.8h12.2v5c0 1.2-1 2.2-2.2 2.2h-7.8c-1.2 0-2.2-1-2.2-2.2v-5Z" fill="#64748b"/>
            <path d="M11.8 21.6h11v4.7c0 .9-.7 1.6-1.6 1.6h-7.8c-.9 0-1.6-.7-1.6-1.6v-4.7Z" fill="#f8fafc"/>
            <path d="M11.8 25h11v1.3c0 .9-.7 1.6-1.6 1.6h-7.8c-.9 0-1.6-.7-1.6-1.6V25Z" fill="#cbd5e1"/>
            <rect x="13.8" y="23.1" width="7" height="1.55" rx="0.75" fill="#e11d48"/>
            <path d="M16.2 4.4c5.9 0 9.6 4.1 9.6 9.9 0 4.5-1.5 7.4-3.1 8.8H11.9c-3.1-1.5-5.6-4.7-5.6-8.6 0-5.8 4-10.1 9.9-10.1Z" fill="#881337"/>
            <path d="M16.1 5.2c5.3 0 8.8 3.7 8.8 9.1 0 4.1-1.3 6.7-2.8 8H12.5c-2.8-1.4-5.2-4.2-5.2-7.8 0-5.4 3.6-9.3 8.8-9.3Z" fill="#e11d48"/>
            <path d="M16.1 5.2c3.2 0 6 1.3 7.5 3.6-3.1-1.9-7.2-1.8-10.3.4-2.4 1.7-3.8 4.4-4 7.4-1.2-1.2-2-2.8-2-4.5 0-4.1 3.7-6.9 8.8-6.9Z" fill="#fb7185" opacity="0.76"/>
            <ellipse cx="14.5" cy="9.2" rx="3.4" ry="1.45" transform="rotate(-18 14.5 9.2)" fill="#fff1f2" opacity="0.74"/>
            <path d="M10.4 12.6c-2.7 0-4.8 1.9-4.8 4.4 0 2.5 2 4.6 4.7 4.9 1.6.2 3.1-.3 4-1.3.7-.7.2-1.9-.8-1.9h-.9c-.8 0-1.4-.6-1.4-1.4 0-1.2.4-2.3 1.1-3.1.6-.7.1-1.6-.9-1.6h-1Z" fill="#881337"/>
            <path d="M10.6 13.4c-2.2 0-4 1.5-4 3.6 0 2 1.6 3.8 3.8 4.1 1.4.2 2.6-.3 3.4-1.1-1.8-.3-3.1-1.5-3.2-3.4-.1-1.2.2-2.2.8-3-.3-.1-.5-.2-.8-.2Z" fill="#be123c"/>
            <path d="M8.6 14.8c-.9.5-1.3 1.3-1.2 2.3" stroke="#fda4af" stroke-width="1.2" stroke-linecap="round" fill="none" opacity="0.82"/>
        </g>`,

    '🥋': `
        <path d="M10.2 5.6h11.6l7.2 6.8-3.2 4.4-4-3.3v12.3c0 1.2-.9 2.1-2.1 2.1h-7.4c-1.2 0-2.1-.9-2.1-2.1V13.5l-4 3.3L3 12.4l7.2-6.8Z" fill="#475569"/>
        <path d="M10.8 6.3h10.4l6.7 6.3-2.5 3.4-4.4-3.6v13.2c0 .8-.6 1.5-1.5 1.5h-7c-.8 0-1.5-.7-1.5-1.5V12.4L6.6 16l-2.5-3.4 6.7-6.3Z" fill="#f8fafc"/>
        <path d="M16 14h5v11.6c0 .8-.6 1.5-1.5 1.5H16V14Z" fill="#e2e8f0"/>
        <path d="M21.2 6.3l6.7 6.3-2.5 3.4-4.4-3.6V6.3Z" fill="#cbd5e1" opacity="0.62"/>
        <path d="M10.8 6.3L16 15.8l5.2-9.5h-2.3L16 11.7 13.1 6.3h-2.3Z" fill="#cbd5e1"/>
        <path d="M11.6 6.3l4.4 8.2-1.4 1.2-4.6-8 1.6-1.4Z" fill="#ffffff"/>
        <path d="M20.4 6.3L16 14.5l1.4 1.2 4.6-8-1.6-1.4Z" fill="#e2e8f0"/>
        <path d="M11.4 8.2l3.4 6.4M20.6 8.2l-3.4 6.4" stroke="#94a3b8" stroke-width="0.85" stroke-linecap="round"/>
        <rect x="9.6" y="17.2" width="12.8" height="3.2" rx="1" fill="#0f172a"/>
        <rect x="10.2" y="17.7" width="11.6" height="1.1" rx="0.55" fill="#334155"/>
        <path d="M14.6 19.6l-3.2 6.7 2.8 1.1 2.1-7-1.7-.8Z" fill="#0f172a"/>
        <path d="M17.4 19.6l3.2 6.7-2.8 1.1-2.1-7 1.7-.8Z" fill="#1e293b"/>
        <path d="M17.9 25.1l2.2-.8" stroke="#facc15" stroke-width="1.35" stroke-linecap="round"/>
        <rect x="14" y="16.8" width="4" height="4" rx="1.2" fill="#1e293b"/>
        <rect x="14.7" y="17.5" width="1.9" height="1.1" rx="0.5" fill="#475569"/>`,

    '⛳': `
        <path d="M14 3.5c0-.6.5-1.1 1.1-1.1s1.1.5 1.1 1.1V23H14V3.5Z" fill="#64748b"/>
        <path d="M14.3 3.5c0-.4.3-.8.8-.8s.8.4.8.8V23h-1.6V3.5Z" fill="#f8fafc"/>
        <path d="M15.7 4.2c3.8-.3 7.6 1.8 11.4 4.1.7.4.6 1.5-.1 1.8-3.8 1.7-7.6 1.8-11.3 4.3V4.2Z" fill="#9f1239"/>
        <path d="M15.7 3.7c3.8-.3 7.4 1.8 11.1 4 .6.4.6 1.2-.1 1.5-3.6 1.5-7.4 1.6-11 4V3.7Z" fill="#e11d48"/>
        <path d="M15.7 3.7c3.8-.3 7.4 1.8 11.1 4-3.6.7-7.4 1-11.1 1.4V3.7Z" fill="#fb7185" opacity="0.72"/>
        <ellipse cx="16" cy="24.2" rx="12.6" ry="5.1" fill="#047857"/>
        <ellipse cx="16" cy="23.4" rx="12.3" ry="4.9" fill="#10b981"/>
        <path d="M5.2 21.8c2.6-2.1 6.5-3.2 10.8-3.2 3.1 0 6 .6 8.3 1.7-2.9-.7-6.4-.8-9.8-.2-3.7.6-6.8 1.5-9.3 1.7Z" fill="#34d399" opacity="0.82"/>
        <ellipse cx="15.1" cy="23.1" rx="3.4" ry="1.3" fill="#064e3b"/>
        <path d="M14.3 18.8v4.8c0 .3.4.5.8.5s.8-.2.8-.5v-4.8h-1.6Z" fill="#f8fafc"/>
        <circle cx="22.1" cy="22.6" r="2.7" fill="#64748b"/>
        <circle cx="22" cy="22.3" r="2.45" fill="#fffdf9"/>
        <circle cx="21.1" cy="21.4" r="0.8" fill="#ffffff"/>
        <circle cx="22.9" cy="22.9" r="0.4" fill="#cbd5e1"/>
        <circle cx="21.5" cy="23.4" r="0.35" fill="#cbd5e1"/>`,

    '🎿': `
        <path d="M4.2 25.8c4.4-2.1 9.5-2.3 14.5-.8 3.1-1.3 6.5-1.1 9.3.8-2.2 1.8-6.4 2.7-12 2.7s-9.8-.9-11.8-2.7Z" fill="#bae6fd" opacity="0.8"/>
        <path d="M7.6 5.6L19.6 25" stroke="#475569" stroke-width="1.5" stroke-linecap="round"/>
        <path d="M24.4 5.6L12.4 25" stroke="#64748b" stroke-width="1.5" stroke-linecap="round"/>
        <path d="M7 4.4l2.1 3.3" stroke="#0f172a" stroke-width="2.5" stroke-linecap="round"/>
        <path d="M25 4.4l-2.1 3.3" stroke="#0f172a" stroke-width="2.5" stroke-linecap="round"/>
        <ellipse cx="18.1" cy="22.6" rx="2.3" ry="0.85" transform="rotate(-32 18.1 22.6)" fill="#0284c7"/>
        <ellipse cx="13.9" cy="22.6" rx="2.3" ry="0.85" transform="rotate(32 13.9 22.6)" fill="#0284c7"/>
        <g transform="rotate(-36 12.6 15.8)">
            <path d="M10.1 27.2V7.2c0-2.6 1.2-4 2.6-4s2.6 1.4 2.6 4v20c0 .7-.6 1.3-1.3 1.3h-2.6c-.7 0-1.3-.6-1.3-1.3Z" fill="#9f1239"/>
            <path d="M10.5 26.8V7.1c0-2.2 1-3.4 2.2-3.4s2.2 1.2 2.2 3.4v19.7c0 .5-.4.9-.9.9h-2.6c-.5 0-.9-.4-.9-.9Z" fill="#f43f5e"/>
            <path d="M10.5 9.8l2.2-1.8 2.2 1.8v2.6l-2.2-1.8-2.2 1.8V9.8Z" fill="#fff1f2"/>
            <path d="M10.5 21.8h4.4v1.8h-4.4z" fill="#fde047"/>
            <rect x="10.9" y="14.2" width="3.6" height="4.2" rx="0.9" fill="#1e293b"/>
            <rect x="11.4" y="15.2" width="2.6" height="1.2" rx="0.4" fill="#64748b"/>
        </g>
        <g transform="rotate(36 19.4 15.8)">
            <path d="M16.9 27.2V7.2c0-2.6 1.2-4 2.6-4s2.6 1.4 2.6 4v20c0 .7-.6 1.3-1.3 1.3h-2.6c-.7 0-1.3-.6-1.3-1.3Z" fill="#0369a1"/>
            <path d="M17.3 26.8V7.1c0-2.2 1-3.4 2.2-3.4s2.2 1.2 2.2 3.4v19.7c0 .5-.4.9-.9.9h-2.6c-.5 0-.9-.4-.9-.9Z" fill="#0ea5e9"/>
            <path d="M17.3 9.8l2.2-1.8 2.2 1.8v2.6l-2.2-1.8-2.2 1.8V9.8Z" fill="#e0f2fe"/>
            <path d="M17.3 21.8h4.4v1.8h-4.4z" fill="#fde047"/>
            <rect x="17.7" y="14.2" width="3.6" height="4.2" rx="0.9" fill="#1e293b"/>
            <rect x="18.2" y="15.2" width="2.6" height="1.2" rx="0.4" fill="#38bdf8"/>
        </g>`,

    '⛸️': `
        <path d="M3.5 27.6h22.4c1.6 0 2.9-.7 3.7-2" stroke="#38bdf8" stroke-width="1.5" stroke-linecap="round" fill="none"/>
        <path d="M9.8 23.2v3M19.8 23.2v3" stroke="#64748b" stroke-width="2.1" stroke-linecap="round"/>
        <path d="M6.2 25.4h19.6c1.5 0 2.7-.8 3.2-2.2.2-.5-.4-.9-.9-.6-.6.5-1.4.8-2.3.8H6.2c-.6 0-1 .4-1 1s.4 1 1 1Z" fill="#64748b"/>
        <path d="M6.2 26.2h19.4c1.3 0 2.4-.7 3-1.8" stroke="#e2e8f0" stroke-width="1.25" stroke-linecap="round" fill="none"/>
        <path d="M27.3 23.4l.7-.8M28.4 22.8l.5-.8" stroke="#94a3b8" stroke-width="0.9" stroke-linecap="round"/>
        <path d="M6.6 20.4h6.8v2.8c0 .5-.4.9-.9.9H7.5c-.5 0-.9-.4-.9-.9v-2.8Z" fill="#78350f"/>
        <path d="M13.4 21.4h12.2c.6 0 1 .4 1 1s-.4 1-1 1H13.4v-2Z" fill="#92400e"/>
        <path d="M7.8 5.6c2.8-.8 5.8-.5 7.9.4.5.2.8.8.7 1.4l-.6 7.1 8.1 2.2c2.2.6 3.3 2.3 3.1 4.1-.1.7-.7 1.2-1.4 1.2H7.1c-.8 0-1.4-.6-1.4-1.4L6.4 7.4c0-.9.6-1.6 1.4-1.8Z" fill="#64748b"/>
        <path d="M8.3 6.4c2.4-.6 5-.4 6.8.3l-.7 8.1c0 .6.4 1.2 1 1.4l8.1 2.2c1.8.5 2.7 1.8 2.5 3.1H7.1c-.3 0-.6-.3-.6-.6l.7-13.2c0-.6.4-1.1 1.1-1.3Z" fill="#f8fafc"/>
        <path d="M6.7 17.8h19.3c0 1.4-.1 2.7-.2 3.7H7.1c-.3 0-.6-.3-.6-.6l.2-3.1Z" fill="#e0f2fe"/>
        <path d="M7.9 7.2h6.3l-.1 1.8H7.8l.1-1.8Z" fill="#e2e8f0"/>
        <path d="M14.7 10.2l2.1.6M14.5 12.6l2.3.8M14.4 15l2.7 1" stroke="#38bdf8" stroke-width="1.25" stroke-linecap="round"/>
        <path d="M15.8 6.8c1.5-1.3 3.2-1.2 3.6-.1.4 1.1-1.1 2-3.2 1.2l-.4-1.1Z" fill="#f43f5e"/>
        <path d="M15.8 7.5c1.6.9 2.9 2.2 2.4 3.1-.5.9-1.9.1-2.8-1.9l.4-1.2Z" fill="#e11d48"/>
        <circle cx="15.6" cy="7.2" r="1.15" fill="#fb7185"/>
        <path d="M8.1 9.4l-.4 7.3" stroke="#ffffff" stroke-width="1.4" stroke-linecap="round" opacity="0.9"/>`,

    '🥌': `
        <ellipse cx="16" cy="26.8" rx="11.8" ry="2.2" fill="#7dd3fc" opacity="0.55"/>
        <path d="M11.6 11.8c0-2.6 1.7-4.5 4.4-4.5h8.2c1.4 0 2.4 1 2.4 2.3s-1 2.2-2.4 2.2h-7.8c-1.1 0-1.9.7-1.9 1.7h-2.9v-1.7Z" fill="#9f1239"/>
        <path d="M12.2 11.4c0-2.1 1.4-3.6 3.7-3.6h8.2c.9 0 1.6.7 1.6 1.5s-.7 1.5-1.6 1.5h-8.1c-1.2 0-2 .6-2.3 1.6h-1.5v-1Z" fill="#e11d48"/>
        <path d="M14.2 8.7h9.4" stroke="#fda4af" stroke-width="1.1" stroke-linecap="round" opacity="0.82"/>
        <rect x="9.6" y="12.2" width="12.8" height="2.4" rx="1.2" fill="#f59e0b"/>
        <rect x="10.4" y="12.6" width="8.6" height="0.9" rx="0.45" fill="#fef08a"/>
        <path d="M4.2 18.8c0-3.7 4-6.4 11.8-6.4s11.8 2.7 11.8 6.4v2.6c0 3.7-4 6.2-11.8 6.2s-11.8-2.5-11.8-6.2v-2.6Z" fill="#1e293b"/>
        <path d="M4.6 18.6c0-3.3 3.8-5.7 11.4-5.7s11.4 2.4 11.4 5.7v2.4c0 3.3-3.8 5.6-11.4 5.6s-11.4-2.3-11.4-5.6v-2.4Z" fill="#475569"/>
        <path d="M4.6 17.6c4.2 1.9 18.6 1.9 22.8 0v3.6c-4.2 1.9-18.6 1.9-22.8 0v-3.6Z" fill="#7dd3fc"/>
        <path d="M4.6 17.6c4.2 1.9 18.6 1.9 22.8 0v1.7c-4.2 1.9-18.6 1.9-22.8 0v-1.7Z" fill="#e0f2fe"/>
        <path d="M6.4 15.6c2.1-1.6 5.6-2.4 9.6-2.4 2.6 0 5.1.4 7.1 1.1" stroke="#94a3b8" stroke-width="1.35" stroke-linecap="round" fill="none" opacity="0.72"/>
        <path d="M8.6 24.4c2.1.8 4.7 1.2 7.4 1.2s5.3-.4 7.4-1.2" stroke="#334155" stroke-width="1.2" stroke-linecap="round" fill="none"/>
        <ellipse cx="9.2" cy="19.9" rx="2.7" ry="0.95" transform="rotate(6 9.2 19.9)" fill="#ffffff" opacity="0.88"/>`,

    '🎣': `
        <path d="M22.2 6.8v11.6" stroke="#64748b" stroke-width="1.1" stroke-linecap="round"/>
        <path d="M22.2 17.4v2.6c0 .9-.7 1.6-1.5 1.6-.8 0-1.4-.5-1.5-1.2" stroke="#94a3b8" stroke-width="1.25" stroke-linecap="round" fill="none"/>
        <circle cx="22.2" cy="12.2" r="2.1" fill="#e11d48"/>
        <path d="M20.1 12.2a2.1 2.1 0 0 0 4.2 0h-4.2Z" fill="#fffdf9"/>
        <path d="M20.1 12.2h4.2" stroke="#94a3b8" stroke-width="0.6"/>
        <path d="M5.4 26.8C9.8 15.4 14.8 7.8 22.6 6.8" stroke="#78350f" stroke-width="2.4" stroke-linecap="round" fill="none"/>
        <path d="M5.4 26.8C9.8 15.4 14.8 7.8 22.6 6.8" stroke="#d97706" stroke-width="1.2" stroke-linecap="round" fill="none"/>
        <path d="M4.2 28.1l3.6-5.2" stroke="#92400e" stroke-width="3.4" stroke-linecap="round"/>
        <path d="M4.2 28.1l3.6-5.2" stroke="#fde68a" stroke-width="1.4" stroke-linecap="round" opacity="0.72"/>
        <circle cx="9.4" cy="24.1" r="2.9" fill="#0369a1"/>
        <circle cx="9.4" cy="24.1" r="1.75" fill="#38bdf8"/>
        <circle cx="8.9" cy="23.6" r="0.68" fill="#e0f2fe"/>
        <ellipse cx="23.2" cy="23.9" rx="3.9" ry="2.9" fill="#9a3412"/>
        <path d="M26.2 23.9l3.1-2.8v5.6l-3.1-2.8Z" fill="#9a3412"/>
        <path d="M26.1 23.6l2.8-2.3v4.6l-2.8-2.3Z" fill="#ea580c"/>
        <ellipse cx="23.2" cy="23.5" rx="3.5" ry="2.55" fill="#f97316"/>
        <path d="M20.4 22.6c1.2-1.3 3.4-1.5 4.8-.3-1.4-.3-3-.2-4.8.3Z" fill="#fdba74" opacity="0.92"/>
        <path d="M24 22.1c-.5.9-.5 2.1 0 3" stroke="#9a3412" stroke-width="0.9" stroke-linecap="round" fill="none"/>
        <circle cx="21.9" cy="22.9" r="0.82" fill="#1e293b"/>
        <circle cx="21.65" cy="22.65" r="0.32" fill="#ffffff"/>
        <circle cx="22.6" cy="6.8" r="1" fill="#fde047"/>`,

    '🎳': `
        <path d="M9.4 4.4c1.3 0 2.3 1 2.3 2.3 0 .8-.4 1.5-.8 2l.7 3.3c1.7 2.1 2.6 5 2.4 8.5-.2 2.3-1.1 4.6-2.1 5.6H6.9c-1-1-1.9-3.3-2.1-5.6-.2-3.5.7-6.4 2.4-8.5l.7-3.3c-.4-.5-.8-1.2-.8-2 0-1.3 1-2.3 2.3-2.3Z" fill="#64748b"/>
        <path d="M9.4 5.1c.9 0 1.7.7 1.7 1.7 0 .7-.4 1.4-.8 1.9l.8 3.5c1.5 1.9 2.4 4.6 2.2 7.9-.2 2.1-.9 4.1-1.7 5H7.2c-.8-.9-1.5-2.9-1.7-5-.2-3.3.7-6 2.2-7.9l.8-3.5c-.4-.5-.8-1.2-.8-1.9 0-1 .8-1.7 1.7-1.7Z" fill="#f8fafc"/>
        <path d="M9.4 5.1c.9 0 1.7.7 1.7 1.7 0 .7-.4 1.4-.8 1.9l.8 3.5c1.5 1.9 2.4 4.6 2.2 7.9-.2 2.1-.9 4.1-1.7 5H9.4V5.1Z" fill="#e2e8f0" opacity="0.68"/>
        <rect x="7.8" y="9.5" width="3.2" height="1.15" rx="0.5" fill="#e11d48"/>
        <rect x="7.3" y="11.6" width="4.2" height="1.15" rx="0.5" fill="#e11d48"/>
        <path d="M16.8 5.2c1.3 0 2.3 1 2.3 2.3 0 .8-.4 1.5-.8 2l.7 3.3c1.7 2.1 2.6 5 2.4 8.5-.2 2.3-1.1 4.6-2.1 5.6h-5c-1-1-1.9-3.3-2.1-5.6-.2-3.5.7-6.4 2.4-8.5l.7-3.3c-.4-.5-.8-1.2-.8-2 0-1.3 1-2.3 2.3-2.3Z" fill="#64748b"/>
        <path d="M16.8 5.9c.9 0 1.7.7 1.7 1.7 0 .7-.4 1.4-.8 1.9l.8 3.5c1.5 1.9 2.4 4.6 2.2 7.9-.2 2.1-.9 4.1-1.7 5h-4.4c-.8-.9-1.5-2.9-1.7-5-.2-3.3.7-6 2.2-7.9l.8-3.5c-.4-.5-.8-1.2-.8-1.9 0-1 .8-1.7 1.7-1.7Z" fill="#ffffff"/>
        <path d="M16.8 5.9c.9 0 1.7.7 1.7 1.7 0 .7-.4 1.4-.8 1.9l.8 3.5c1.5 1.9 2.4 4.6 2.2 7.9-.2 2.1-.9 4.1-1.7 5h-2.2V5.9Z" fill="#cbd5e1" opacity="0.62"/>
        <rect x="15.2" y="10.3" width="3.2" height="1.15" rx="0.5" fill="#e11d48"/>
        <rect x="14.7" y="12.4" width="4.2" height="1.15" rx="0.5" fill="#e11d48"/>
        <circle cx="21.4" cy="21.9" r="7.1" fill="#1e3a8a"/>
        <circle cx="21.2" cy="21.5" r="6.85" fill="#2563eb"/>
        <path d="M21.2 14.65a6.85 6.85 0 0 0-5.9 3.4c1.5-1.3 3.6-2.1 5.9-2.1 2.1 0 4 .7 5.4 1.7a6.85 6.85 0 0 0-5.4-3.05Z" fill="#60a5fa"/>
        <ellipse cx="17.8" cy="18.3" rx="2" ry="0.95" transform="rotate(-34 17.8 18.3)" fill="#dbeafe" opacity="0.82"/>
        <circle cx="20.4" cy="20.2" r="1.05" fill="#0f172a"/>
        <circle cx="23.3" cy="19.7" r="1.05" fill="#0f172a"/>
        <circle cx="22.3" cy="22.7" r="1.05" fill="#0f172a"/>`,

    '🥍': `
        <path d="M5.2 27.6l9.8-9.8" stroke="#78350f" stroke-width="3.2" stroke-linecap="round"/>
        <path d="M5.2 27.6l9.8-9.8" stroke="#d97706" stroke-width="1.8" stroke-linecap="round"/>
        <path d="M4.2 28.6l3.4-3.4" stroke="#1e293b" stroke-width="3.4" stroke-linecap="round"/>
        <path d="M4.7 28.1l2.4-2.4" stroke="#38bdf8" stroke-width="1.2" stroke-linecap="round"/>
        <path d="M13.6 18.2c-.3-2.5 1.1-6.5 3.6-10.3 1.4-2.1 3.7-4.5 6.2-4.6 1.5-.1 3 .4 3.9 1.3.9.9 1.4 2.4 1.3 3.9-.1 2.5-2.5 4.8-4.6 6.2-3.8 2.5-7.8 3.9-10.3 3.6l-.1-.1Z" fill="#0369a1"/>
        <path d="M14.7 17.1c-.1-2.2 1.2-5.7 3.4-8.9 1.2-1.7 3.2-3.6 5.1-3.7 1.1-.1 2.1.3 2.7.9.6.6 1 1.6.9 2.7-.1 1.9-2 3.9-3.7 5.1-3.2 2.2-6.7 3.5-8.9 3.4l.5.5Z" fill="#f0f9ff"/>
        <path d="M17.8 8.3l5.9 5.9M20.6 5.6l5.4 5.4M15.8 11.4l5.4 5.4M15.4 16.5l10.2-10.2M18.6 16.6l7.8-7.8M15.3 13.4l7.8-7.8" stroke="#94a3b8" stroke-width="1" stroke-linecap="round"/>
        <path d="M13.6 18.2c-.3-2.5 1.1-6.5 3.6-10.3 1.4-2.1 3.7-4.5 6.2-4.6 1.5-.1 3 .4 3.9 1.3.9.9 1.4 2.4 1.3 3.9-.1 2.5-2.5 4.8-4.6 6.2-3.8 2.5-7.8 3.9-10.3 3.6" stroke="#0ea5e9" stroke-width="1.6" stroke-linecap="round" fill="none"/>
        <path d="M17.8 6.4c2.1-2.4 4.8-3.4 6.8-3.1" stroke="#bae6fd" stroke-width="1.15" stroke-linecap="round" fill="none" opacity="0.92"/>
        <circle cx="22.8" cy="23.2" r="4.8" fill="#ca8a04"/>
        <circle cx="22.6" cy="22.8" r="4.5" fill="#facc15"/>
        <path d="M22.6 18.3a4.5 4.5 0 0 0-3.8 2.1 4.5 4.5 0 0 1 5.6 1.2c.6.8 1 1.7 1.1 2.7a4.5 4.5 0 0 0-2.9-6Z" fill="#fef08a" opacity="0.82"/>
        <ellipse cx="20.9" cy="21.1" rx="1.5" ry="0.8" transform="rotate(-32 20.9 21.1)" fill="#fffbeb" opacity="0.9"/>`,

    '🏑': `
        <path d="M23.6 3.8l-10.4 17.8c-1.4 2.3-4.6 2.8-6.4 1.1-1.7-1.6-1.3-4.4.8-5.5" stroke="#064e3b" stroke-width="4.4" stroke-linecap="round" stroke-linejoin="round" fill="none"/>
        <path d="M23.6 3.8l-10.4 17.8c-1.4 2.3-4.6 2.8-6.4 1.1-1.7-1.6-1.3-4.4.8-5.5" stroke="#d97706" stroke-width="2.9" stroke-linecap="round" stroke-linejoin="round" fill="none"/>
        <path d="M23.6 3.8l-4.2 7.2" stroke="#1e293b" stroke-width="3.2" stroke-linecap="round"/>
        <path d="M22.6 5.5l-2.6 4.4" stroke="#38bdf8" stroke-width="1.2" stroke-linecap="round"/>
        <path d="M14.2 19.9l-1 1.7c-1.4 2.3-4.6 2.8-6.4 1.1-1.7-1.6-1.3-4.4.8-5.5" stroke="#10b981" stroke-width="3.1" stroke-linecap="round" stroke-linejoin="round" fill="none"/>
        <path d="M13.2 21.6c-1.4 2.3-4.6 2.8-6.4 1.1" stroke="#fde047" stroke-width="1.2" stroke-linecap="round" fill="none"/>
        <path d="M21.4 6.2L14 19" stroke="#fde68a" stroke-width="0.95" stroke-linecap="round" opacity="0.65"/>
        <circle cx="22.8" cy="23.2" r="4.9" fill="#64748b"/>
        <circle cx="22.6" cy="22.8" r="4.6" fill="#fffdf9"/>
        <path d="M22.6 18.2a4.6 4.6 0 0 1 3.9 7 4.6 4.6 0 0 1-6.9.6 4.5 4.5 0 0 0 6-6.2 4.5 4.5 0 0 0-3-1.4Z" fill="#cbd5e1" opacity="0.68"/>
        <circle cx="21" cy="21" r="1.4" fill="#ffffff" opacity="0.95"/>
        <circle cx="23.9" cy="23.6" r="0.5" fill="#94a3b8"/>
        <circle cx="21.9" cy="24.6" r="0.45" fill="#94a3b8"/>
        <circle cx="24.6" cy="21.8" r="0.45" fill="#94a3b8"/>`,

    '🏒': `
        <path d="M2.8 26.8h26.4" stroke="#7dd3fc" stroke-width="1.5" stroke-linecap="round" opacity="0.72"/>
        <path d="M25.6 3.5l-11 19.6c-.4.7-1.1 1.1-1.9 1.1H5.6" stroke="#0f172a" stroke-width="4.6" stroke-linecap="round" stroke-linejoin="round" fill="none"/>
        <path d="M25.6 3.5l-11 19.6c-.4.7-1.1 1.1-1.9 1.1H5.6" stroke="#334155" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round" fill="none"/>
        <path d="M25.6 3.5l-3.6 6.4" stroke="#0284c7" stroke-width="3.4" stroke-linecap="round"/>
        <path d="M24.8 4.9l-2 3.6" stroke="#7dd3fc" stroke-width="1.1" stroke-linecap="round"/>
        <path d="M12.4 24.2H5.6" stroke="#f8fafc" stroke-width="3.2" stroke-linecap="round"/>
        <path d="M10.4 22.6v3.2M8.1 22.6v3.2" stroke="#cbd5e1" stroke-width="0.95" stroke-linecap="round"/>
        <path d="M21.2 10.7l-6.6 11.7" stroke="#94a3b8" stroke-width="0.95" stroke-linecap="round" opacity="0.7"/>
        <path d="M19.8 22.1c0-1.6 2.2-2.6 4.8-2.6s4.8 1 4.8 2.6v2.1c0 1.6-2.2 2.6-4.8 2.6s-4.8-1-4.8-2.6v-2.1Z" fill="#0f172a"/>
        <ellipse cx="24.6" cy="22.1" rx="4.8" ry="2.2" fill="#334155"/>
        <ellipse cx="24.6" cy="21.8" rx="4.1" ry="1.65" fill="#475569"/>
        <path d="M21.4 21.1c.9-.6 2.1-.9 3.2-.9 1.1 0 2 .2 2.7.5" stroke="#94a3b8" stroke-width="0.9" stroke-linecap="round" fill="none" opacity="0.82"/>`,

    '🏏': `
        <g transform="rotate(-45 17.8 18.2)">
            <path d="M17.8 1.6v8.2" stroke="#1e3a8a" stroke-width="3.5" stroke-linecap="round"/>
            <path d="M17.8 1.6v8.2" stroke="#2563eb" stroke-width="2.1" stroke-linecap="round"/>
            <path d="M17.2 2.6v5.2" stroke="#60a5fa" stroke-width="0.9" stroke-linecap="round" opacity="0.88"/>
            <rect x="14.2" y="9.2" width="7.2" height="17.8" rx="1.8" fill="#78350f"/>
            <rect x="14.6" y="9.6" width="6.4" height="16.8" rx="1.4" fill="#d97706"/>
            <path d="M14.6 11c0-.8.6-1.4 1.4-1.4h1.8v16.8H16c-.8 0-1.4-.6-1.4-1.4V11Z" fill="#f59e0b"/>
            <path d="M17.8 9.6h1.8c.8 0 1.4.6 1.4 1.4v14c0 .8-.6 1.4-1.4 1.4h-1.8V9.6Z" fill="#b45309" opacity="0.55"/>
            <path d="M15.8 11.2v13.2" stroke="#fde68a" stroke-width="1.1" stroke-linecap="round" opacity="0.72"/>
            <path d="M17.8 10v16" stroke="#92400e" stroke-width="0.8" opacity="0.45"/>
            <rect x="16.4" y="7.9" width="2.8" height="2.4" rx="0.6" fill="#92400e"/>
        </g>
        <circle cx="24.2" cy="8.8" r="4.8" fill="#881337"/>
        <circle cx="24" cy="8.5" r="4.5" fill="#e11d48"/>
        <path d="M24 4a4.5 4.5 0 0 0-3.8 2.2 4.4 4.4 0 0 1 5.6.9 4.4 4.4 0 0 1 1.2 2.9A4.5 4.5 0 0 0 24 4Z" fill="#fb7185" opacity="0.78"/>
        <path d="M20 7.1c2.4 2.4 5.5 3.6 8.3 2.5" stroke="#fef3c7" stroke-width="1.15" stroke-linecap="round" fill="none"/>
        <path d="M20.8 6.4l.7 1.1M23.1 7.8l.6 1.1M25.6 8.6l.5 1.1" stroke="#fffbeb" stroke-width="0.85" stroke-linecap="round"/>
        <ellipse cx="22.8" cy="6.1" rx="1.25" ry="0.65" transform="rotate(-28 22.8 6.1)" fill="#fff1f2" opacity="0.86"/>`,

    '🛷': `
        <path d="M3 26.8h24.8" stroke="#7dd3fc" stroke-width="1.5" stroke-linecap="round" opacity="0.72"/>
        <path d="M25.2 13.8c2.6-2 4.6-.5 4.1 1.8-.4 1.8-2.2 2.8-3.8 2.4" stroke="#b45309" stroke-width="2.1" stroke-linecap="round" fill="none"/>
        <path d="M25.2 13.8c2.6-2 4.6-.5 4.1 1.8-.4 1.8-2.2 2.8-3.8 2.4" stroke="#fde68a" stroke-width="1.1" stroke-linecap="round" fill="none"/>
        <path d="M7.6 18.6v5.2M14.2 18.6v5.2M20.6 18.6v5.2" stroke="#475569" stroke-width="1.9" stroke-linecap="round"/>
        <path d="M3.6 24.4h20.2c2.8 0 5-1.8 5.2-4.6.2-1.8-.9-3.2-2.6-3.2-1.2 0-2 .8-2 1.8" stroke="#475569" stroke-width="2.9" stroke-linecap="round" fill="none"/>
        <path d="M3.6 23.8h20.1c2.6 0 4.6-1.6 4.8-4.2.1-1.3-.7-2.4-2-2.4-.9 0-1.5.6-1.5 1.4" stroke="#cbd5e1" stroke-width="1.5" stroke-linecap="round" fill="none"/>
        <path d="M4.2 14.2c0-.9.7-1.6 1.6-1.6h16.8c.9 0 1.6.7 1.6 1.6v2.1c0 .9-.7 1.6-1.6 1.6H5.8c-.9 0-1.6-.7-1.6-1.6v-2.1Z" fill="#9f1239"/>
        <path d="M4.6 13.4c0-.8.7-1.4 1.5-1.4h16.4c.8 0 1.5.6 1.5 1.4v1.6c0 .8-.7 1.4-1.5 1.4H6.1c-.8 0-1.5-.6-1.5-1.4v-1.6Z" fill="#e11d48"/>
        <path d="M6.4 11.4c0-.8.6-1.4 1.4-1.4h13.6c.8 0 1.4.6 1.4 1.4v1.1c0 .8-.6 1.4-1.4 1.4H7.8c-.8 0-1.4-.6-1.4-1.4v-1.1Z" fill="#b45309"/>
        <path d="M6.4 10.6c0-.7.6-1.2 1.3-1.2h13.4c.7 0 1.3.5 1.3 1.2v.9c0 .7-.6 1.2-1.3 1.2H7.7c-.7 0-1.3-.5-1.3-1.2v-.9Z" fill="#f59e0b"/>
        <rect x="7.8" y="9.9" width="13.2" height="1.15" rx="0.55" fill="#fde68a" opacity="0.88"/>
        <path d="M5.4 13.5h17.4" stroke="#fb7185" stroke-width="1" stroke-linecap="round" opacity="0.8"/>`,

    '🏂': `
        <path d="M4.4 25.4c3.4-2 7.5-2 11.5-.3 3.2-1.8 7.5-1.7 11.5.5-2.8 2.2-6.8 3.2-11.8 3.2s-8.8-1-11.2-3.4Z" fill="#bae6fd" opacity="0.82"/>
        <path d="M7.6 24.4c2.1-1.2 4.6-1.2 6.8.1M17.2 24.2c2.4-1.2 5.2-1.1 7.6.4" stroke="#ffffff" stroke-width="1.4" stroke-linecap="round" fill="none" opacity="0.92"/>
        <g transform="rotate(-38 16 15.2)">
            <rect x="2.6" y="10.2" width="26.8" height="10.4" rx="5.2" fill="#312e81"/>
            <rect x="3.1" y="10.4" width="25.8" height="9.2" rx="4.6" fill="#0ea5e9"/>
            <path d="M10.8 10.4h5.4l-2.6 9.2H8.2l2.6-9.2Z" fill="#f43f5e"/>
            <path d="M16.2 10.4h4.4l-2.6 9.2h-4.4l2.6-9.2Z" fill="#facc15"/>
            <path d="M20.6 10.4h3.6c2.6 0 4.6 2 4.6 4.6s-2 4.6-4.6 4.6h-6.2l2.6-9.2Z" fill="#4f46e5"/>
            <path d="M4.8 12.1c1.2-.8 2.8-1.2 4.6-1.2h16.2" stroke="#e0f2fe" stroke-width="1.2" stroke-linecap="round" fill="none" opacity="0.78"/>
            <path d="M8.8 11.4c0-.8.7-1.4 1.5-1.4h2.1c.8 0 1.4.6 1.4 1.4v7.4c0 .8-.6 1.4-1.4 1.4h-2.1c-.8 0-1.5-.6-1.5-1.4v-7.4Z" fill="#1e293b"/>
            <rect x="9.6" y="12.1" width="3.2" height="6" rx="1" fill="#475569"/>
            <path d="M9.1 13.7h4.2M9.1 16.5h4.2" stroke="#f8fafc" stroke-width="1.15" stroke-linecap="round"/>
            <path d="M18.4 11.4c0-.8.7-1.4 1.5-1.4h2.1c.8 0 1.4.6 1.4 1.4v7.4c0 .8-.6 1.4-1.4 1.4h-2.1c-.8 0-1.5-.6-1.5-1.4v-7.4Z" fill="#1e293b"/>
            <rect x="19.2" y="12.1" width="3.2" height="6" rx="1" fill="#475569"/>
            <path d="M18.7 13.7h4.2M18.7 16.5h4.2" stroke="#f8fafc" stroke-width="1.15" stroke-linecap="round"/>
        </g>`
});
