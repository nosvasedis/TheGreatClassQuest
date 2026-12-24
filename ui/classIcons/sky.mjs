// ui/classIcons/sky.mjs
// Pure: bespoke, light-shaped storybook SVG icons for all 17 Sky & Space emblems.
// Flat layered fills only (zero gradient/filter ids): safe to render repeatedly on light & dark tiles.

export const SKY_ICON_BODIES = Object.freeze({
    // Crescent Moon (U+1F319)
    '🌙': `
        <path d="M18.6 3.5C11.4 3.2 5.1 9 5 16.4 4.8 23.6 10.5 29.1 17.6 29c3.7-.1 7.1-1.6 9.6-4.1.6-.6.1-1.5-.7-1.4-6 .9-11.8-3.9-12-10.2-.1-3.4 1.5-6.5 4.4-8.4.7-.5.5-1.4-.3-1.4Z" fill="#b45309"/>
        <path d="M18.3 3.2C11.1 3.3 5.2 9 5.1 16.2c-.1 6.8 5.4 12.1 12.3 12 3.4 0 6.5-1.3 8.8-3.5-6 .6-11.5-3.8-12.1-9.9-.5-4.3 1.4-8.4 4.8-10.6.6-.4.3-1-.6-1Z" fill="#f59e0b"/>
        <path d="M17.8 3.8c-6.5.5-11.6 5.6-11.7 12.2-.1 6.1 4.6 10.9 10.6 11.3 2.8.2 5.4-.6 7.5-2-5.6-.1-10.3-4.3-10.9-10-.5-4.2 1.2-8.1 4.4-10.5.4-.3.4-.9.1-1Z" fill="#facc15"/>
        <path d="M14.7 5.4c-4.7 1.8-7.9 6.2-7.8 11.2.1 4.1 2.2 7.6 5.5 9.6-2.4-2.5-3.7-6-3.4-9.8.4-4.2 2.4-7.9 5.7-11Z" fill="#fef08a" opacity="0.88"/>
        <path d="M10.4 8.7c-1.7 2-2.7 4.5-2.8 7.1" stroke="#fffdf4" stroke-width="1.3" stroke-linecap="round" fill="none" opacity="0.88"/>
        <circle cx="11.4" cy="19.6" r="1.75" fill="#d97706" opacity="0.34"/>
        <circle cx="14.7" cy="23.9" r="1.15" fill="#d97706" opacity="0.3"/>
        <circle cx="10.2" cy="14.2" r="0.95" fill="#d97706" opacity="0.28"/>
        <path d="M22.4 6.2l.65 1.8 1.8.65-1.8.65-.65 1.8-.65-1.8-1.8-.65 1.8-.65.65-1.8Z" fill="#38bdf8"/>
        <circle cx="26.3" cy="13.4" r="1.1" fill="#fde047"/>
        <circle cx="20.4" cy="14.1" r="0.75" fill="#7dd3fc"/>`,

    // Sun (U+2600 U+FE0F)
    '☀️': `
        <path d="M16 2.8l2.2 4.3 4.7-1.6-.6 4.8 4.8 1.2-3 3.9 3 3.9-4.8 1.2.6 4.8-4.7-1.6L16 29.2l-2.2-4.3-4.7 1.6.6-4.8-4.8-1.2 3-3.9-3-3.9 4.8-1.2-.6-4.8 4.7 1.6L16 2.8Z" fill="#c2410c"/>
        <path d="M16 3.5l2 4.1 4.4-1.5-.5 4.5 4.5 1.1-2.8 3.7 2.8 3.7-4.5 1.1.5 4.5-4.4-1.5-2 4.1-2-4.1-4.4 1.5.5-4.5-4.5-1.1 2.8-3.7-2.8-3.7 4.5-1.1-.5-4.5 4.4 1.5 2-4.1Z" fill="#f97316"/>
        <path d="M16 5.2l1.8 3.6 3.9-1.2-.5 4 4 1-2.5 3.4 2.5 3.4-4 1 .5 4-3.9-1.2-1.8 3.6-1.8-3.6-3.9 1.2.5-4-4-1 2.5-3.4-2.5-3.4 4-1-.5-4 3.9 1.2L16 5.2Z" fill="#f59e0b"/>
        <circle cx="16" cy="16.2" r="8.2" fill="#d97706"/>
        <circle cx="16" cy="15.8" r="7.9" fill="#facc15"/>
        <path d="M16 7.9c-3.9 0-7.2 2.9-7.8 6.6 1.7-2.6 4.6-4.2 7.8-4.2s6.1 1.6 7.8 4.2c-.6-3.7-3.9-6.6-7.8-6.6Z" fill="#fef08a" opacity="0.88"/>
        <circle cx="13.2" cy="12.6" r="2.7" fill="#fffbeb" opacity="0.65"/>
        <path d="M10.4 14.8a5.8 5.8 0 0 1 4.2-4.6" stroke="#ffffff" stroke-width="1.25" stroke-linecap="round" fill="none" opacity="0.8"/>`,

    // Cloud (U+2601 U+FE0F)
    '☁️': `
        <path d="M8.6 25.1c-3.6 0-6.2-2.4-6.2-5.6 0-2.8 2.1-5.1 4.9-5.5.8-3.3 3.7-5.6 7.2-5.6 3.1 0 5.8 1.8 6.9 4.5.7-.2 1.4-.3 2.1-.3 3.6 0 6.3 2.7 6.3 6.2 0 3.5-2.7 6.3-6.3 6.3H8.6Z" fill="#7fa8c9"/>
        <path d="M8.8 24c-3.1 0-5.4-2-5.4-4.7 0-2.5 1.9-4.5 4.4-4.8.6-3.1 3.3-5.3 6.6-5.3 2.9 0 5.4 1.7 6.4 4.3.7-.2 1.5-.3 2.3-.3 3.2 0 5.7 2.4 5.7 5.5S26.3 24 23.1 24H8.8Z" fill="#dbeafe"/>
        <path d="M9.1 22.8c-2.8 0-4.9-1.7-4.9-4 0-2.2 1.7-4 4-4.3.6-2.9 3.1-5 6.2-5 2.7 0 5 1.6 5.9 4.1.8-.3 1.7-.4 2.6-.4 2.8 0 5.1 2.1 5.1 4.8 0 2.7-2.2 4.8-5.1 4.8H9.1Z" fill="#f8fafc"/>
        <path d="M9.3 21.3c-2.3 0-4.2-1.3-4.2-3 0-1.9 1.5-3.4 3.5-3.6.7-2.7 3.1-4.6 5.9-4.6 2.3 0 4.3 1.2 5.3 3.1.8-.2 1.6-.3 2.4-.3 2.1 0 3.9 1.4 4.4 3.2-1.1 1-2.7 1.6-4.4 1.6H9.3Z" fill="#ffffff"/>
        <circle cx="14.2" cy="14.4" r="3.8" fill="#ffffff"/>
        <circle cx="20.6" cy="16.4" r="2.7" fill="#ffffff" opacity="0.92"/>
        <path d="M10.4 12.6a5.4 5.4 0 0 1 6.7-1.6" stroke="#ffffff" stroke-width="1.4" stroke-linecap="round" fill="none"/>
        <path d="M8.6 21.9c2 .8 4.4.8 6.4 0 2.1.9 4.6.9 6.7 0 1.2.4 2.5.4 3.6 0-1.3 1.2-3 1.6-4.8 1.5-1.6.4-3.6.4-5.2 0-2.5.2-5-.2-6.7-1.5Z" fill="#bae6fd" opacity="0.65"/>`,

    // Night City (U+1F303)
    '🌃': `
        <rect x="2.6" y="2.6" width="26.8" height="26.8" rx="6.2" fill="#4f46e5"/>
        <rect x="3.6" y="3.6" width="24.8" height="24.8" rx="5.3" fill="#1e1b4b"/>
        <rect x="3.6" y="10.2" width="24.8" height="10.4" fill="#2e2a72"/>
        <rect x="3.6" y="16.2" width="24.8" height="6.8" fill="#3730a3"/>
        <path d="M9.6 5.8c-1.5.5-2.3 2.1-1.7 3.6.5 1.5 2.2 2.2 3.7 1.6.4-.2.8-.4 1-.8-1.4.4-2.8-.3-3.3-1.6-.4-1-.1-2 .3-2.8Z" fill="#fde047"/>
        <circle cx="16.4" cy="6.6" r="0.75" fill="#e0f2fe"/>
        <circle cx="23.2" cy="7.2" r="0.9" fill="#fef08a"/>
        <circle cx="19.6" cy="9.9" r="0.65" fill="#bae6fd"/>
        <circle cx="25.2" cy="11.4" r="0.65" fill="#e0e7ff"/>
        <path d="M13.6 8.8l.4 1.05 1.05.4-1.05.4-.4 1.05-.4-1.05-1.05-.4 1.05-.4.4-1.05Z" fill="#fef08a"/>
        <rect x="5.4" y="14.2" width="5.2" height="12.2" fill="#172554"/>
        <rect x="13" y="12" width="5.8" height="14.4" fill="#1e293b"/>
        <rect x="20.4" y="13.4" width="6.2" height="13" fill="#172554"/>
        <path d="M3.6 22.8v-4.6h4.4v8.2H6.4a2.8 2.8 0 0 1-2.8-2.8v-.8Z" fill="#0f172a"/>
        <rect x="9.4" y="15.8" width="5.2" height="11.6" fill="#0f172a"/>
        <rect x="15.6" y="14.4" width="6.2" height="13" fill="#0f172a"/>
        <path d="M23.2 17h5.2v6.1a5.3 5.3 0 0 1-5.2 5.3V17Z" fill="#0f172a"/>
        <path d="M3.6 23.1c0 2.9 2.4 5.3 5.3 5.3h14.2c2.9 0 5.3-2.4 5.3-5.3v-1.2H3.6v1.2Z" fill="#0f172a"/>
        <rect x="15.6" y="14.4" width="1.1" height="9.4" fill="#334155"/>
        <rect x="9.4" y="15.8" width="1" height="8" fill="#334155"/>
        <path d="M6.4 15.6h1v1h-1zm0 2.2h1v1h-1zm4.2-1h1.1v1.2h-1.1zm2 0h1.1v1.2h-1.1zm-2 2.4h1.1v1.2h-1.1zm2 0h1.1v1.2h-1.1zm-2 2.4h1.1v1.2h-1.1zm4.4-5.9h1.2v1.3H17zm2.2 0h1.2v1.3h-1.2zm-2.2 2.5h1.2v1.3H17zm2.2 0h1.2v1.3h-1.2zm-2.2 2.5h1.2v1.3H17zm2.2 0h1.2v1.3h-1.2zm5.1-2.3h1.2v1.2h-1.2zm0 2.4h1.2v1.2h-1.2zM5 19.6h1v1.1H5zm0 2.3h1v1.1H5z" fill="#fde047"/>
        <path d="M12.6 21.6h1.1v1.2h-1.1zm12-6.6h1v1.1h-1zm-10.2-1.8h1v1.1h-1zm7.9 10.6h1.1v1.1h-1.1zm-12.5 1.4h1.1v1h-1.1z" fill="#fb923c"/>
        <rect x="3.6" y="25.8" width="24.8" height="0.8" fill="#312e81" opacity="0.65"/>`,

    // Dusk City (U+1F306)
    '🌆': `
        <rect x="2.6" y="2.6" width="26.8" height="26.8" rx="6.2" fill="#831843"/>
        <rect x="3.6" y="3.6" width="24.8" height="24.8" rx="5.3" fill="#581c87"/>
        <rect x="3.6" y="8.4" width="24.8" height="6.2" fill="#be185d"/>
        <rect x="3.6" y="13.4" width="24.8" height="5.4" fill="#f97316"/>
        <rect x="3.6" y="17.8" width="24.8" height="5.6" fill="#fbbf24"/>
        <circle cx="16" cy="18.2" r="5.6" fill="#fef08a"/>
        <path d="M6.4 7.9c0-.8.7-1.4 1.5-1.4h3.2c.6 0 1.2.4 1.4 1 .7-.2 1.4.3 1.4 1 0 .6-.5 1.1-1.1 1.1H7.7c-.7 0-1.3-.7-1.3-1.7Z" fill="#fbcfe8" opacity="0.65"/>
        <path d="M19.8 11c0-.6.5-1.1 1.1-1.1h4.1c.6 0 1.1.5 1.1 1.1 0 .6-.5 1-1.1 1h-4.1c-.6 0-1.1-.4-1.1-1Z" fill="#fed7aa" opacity="0.68"/>
        <rect x="5" y="15.2" width="5.2" height="11.2" fill="#6b21a8"/>
        <rect x="13" y="13.6" width="5.6" height="12.8" fill="#581c87"/>
        <rect x="20.4" y="14.8" width="6.2" height="11.6" fill="#6b21a8"/>
        <path d="M3.6 22.8v-4.2h4.2v8.8H6.4a2.8 2.8 0 0 1-2.8-2.8v-1.8Z" fill="#3b0764"/>
        <rect x="9.6" y="17" width="5.2" height="10.4" fill="#2e1065"/>
        <rect x="15.8" y="15.8" width="6.1" height="11.6" fill="#3b0764"/>
        <path d="M23.4 18.2h5v4.9a5.3 5.3 0 0 1-5 5.3v-10.2Z" fill="#2e1065"/>
        <path d="M3.6 23.1c0 2.9 2.4 5.3 5.3 5.3h14.2c2.9 0 5.3-2.4 5.3-5.3v-1H3.6v1Z" fill="#2e1065"/>
        <rect x="9.6" y="17" width="1.05" height="6.8" fill="#f97316" opacity="0.48"/>
        <rect x="15.8" y="15.8" width="1.05" height="8" fill="#fb923c" opacity="0.52"/>
        <rect x="5" y="15.2" width="0.9" height="3.4" fill="#fdba74" opacity="0.6"/>
        <path d="M11.2 18.6h1.1v1.2h-1.1zm2 0h1.1v1.2h-1.1zm-2 2.4h1.1v1.2h-1.1zm6.1-3.4h1.2v1.2h-1.2zm2.2 0h1.2v1.2h-1.2zm-2.2 2.4h1.2v1.2h-1.2zm2.2 0h1.2v1.2h-1.2zm5.2.2h1.2v1.2h-1.2zm-19.5 0h1.1v1.2H5.2z" fill="#fde047"/>
        <path d="M13.2 21h1.1v1.2h-1.1zm6.3 1.4h1.2v1.2h-1.2zm-12.5-5.6h1v1.1H7z" fill="#fb923c"/>`,

    // Cityscape (U+1F3D9 U+FE0F)
    '🏙️': `
        <rect x="2.6" y="2.6" width="26.8" height="26.8" rx="6.2" fill="#0284c7"/>
        <rect x="3.6" y="3.6" width="24.8" height="24.8" rx="5.3" fill="#38bdf8"/>
        <rect x="3.6" y="10.2" width="24.8" height="8.2" fill="#7dd3fc"/>
        <rect x="3.6" y="16.8" width="24.8" height="7.8" fill="#e0f2fe"/>
        <path d="M6.4 9.1c0-.9.7-1.6 1.6-1.6.4-1.2 1.7-1.9 3-1.4.8.3 1.4 1 1.6 1.8.8.1 1.4.7 1.4 1.4 0 .8-.6 1.4-1.4 1.4H8c-.9 0-1.6-.7-1.6-1.6Z" fill="#ffffff" opacity="0.92"/>
        <path d="M20.2 8.2c0-.7.6-1.2 1.3-1.2.4-.9 1.4-1.3 2.3-.9.6.2 1 .7 1.1 1.2.6.1 1 .5 1 1.1 0 .6-.5 1-1.1 1h-3.4c-.7 0-1.2-.5-1.2-1.2Z" fill="#ffffff" opacity="0.86"/>
        <path d="M16 7.8l.9 2.4h2.5v15.4h-6.8V10.2h2.5l.9-2.4Z" fill="#475569"/>
        <path d="M13.5 10.2h2.5v15.4h-2.5V10.2Z" fill="#64748b"/>
        <rect x="5" y="13.4" width="6.2" height="12.2" fill="#0d9488"/>
        <rect x="5" y="13.4" width="2.6" height="12.2" fill="#2dd4bf"/>
        <rect x="20.2" y="12.4" width="6.4" height="13.2" fill="#ea580c"/>
        <rect x="20.2" y="12.4" width="2.8" height="13.2" fill="#fb923c"/>
        <rect x="8.8" y="16.4" width="5.8" height="9.4" fill="#e2e8f0"/>
        <rect x="8.8" y="16.4" width="2.6" height="9.4" fill="#ffffff"/>
        <rect x="17.8" y="17.6" width="5.6" height="8.2" fill="#1d4ed8"/>
        <rect x="17.8" y="17.6" width="2.5" height="8.2" fill="#3b82f6"/>
        <path d="M3.6 23.1c0 2.9 2.4 5.3 5.3 5.3h14.2c2.9 0 5.3-2.4 5.3-5.3V22H3.6v1.1Z" fill="#16a34a"/>
        <path d="M3.6 22.8c1.7-1.6 4.4-1.6 6.2-.2 1.8-1.5 4.8-1.5 6.8.1 2-1.4 4.8-1.4 6.7 0 1.6-1 3.5-1 5.1-.1v.5a5.3 5.3 0 0 1-5.3 5.3H8.9a5.3 5.3 0 0 1-5.3-5.3v-.3Z" fill="#4ade80"/>
        <path d="M3.9 24.4c4.3-1 8.5-.7 12.5.4 4.1-1.1 8-1 11.7.1a5.3 5.3 0 0 1-5 3.5H8.9a5.3 5.3 0 0 1-5-4Z" fill="#16a34a"/>
        <path d="M14.3 11.8h1.1v1.3h-1.1zm2.2 0h1.1v1.3h-1.1zm-2.2 2.4h1.1v1.3h-1.1zm2.2 0h1.1v1.3h-1.1zm-2.2 2.4h1.1v1.3h-1.1zm2.2 0h1.1v1.3h-1.1zM6.1 15h1.2v1.3H6.1zm2.1 0h1.2v1.3H8.2zm-2.1 2.4h1.2v1.3H6.1zm15.3-3.3h1.3v1.3h-1.3zm2.3 0h1.3v1.3h-1.3zm-2.3 2.3h1.3v1.3h-1.3zm2.3 0h1.3v1.3h-1.3z" fill="#e0f2fe"/>
        <path d="M10.1 18h1.1v1.2h-1.1zm2.2 0h1.1v1.2h-1.1zm-2.2 2.3h1.1v1.2h-1.1zm2.2 0h1.1v1.2h-1.1zm6.8-1h1.1v1.2h-1.1zm2.1 0h1.1v1.2h-1.1z" fill="#fef08a"/>`,

    // Flying Saucer (U+1F6F8)
    '🛸': `
        <g transform="rotate(-11 16 15)">
            <path d="M11.6 17.8L6.2 28.4c5.9 2.2 13.7 2.2 19.6 0l-5.4-10.6h-8.8Z" fill="#38bdf8" opacity="0.46"/>
            <path d="M13 18l-3.6 9.8c4.1 1.4 9.1 1.4 13.2 0L19 18h-6Z" fill="#6ee7b7" opacity="0.62"/>
            <circle cx="13.2" cy="24.2" r="0.95" fill="#ffffff" opacity="0.85"/>
            <circle cx="18.6" cy="25.9" r="0.8" fill="#fef08a" opacity="0.9"/>
            <circle cx="16.1" cy="22.4" r="0.7" fill="#e0f2fe" opacity="0.9"/>
            <ellipse cx="16" cy="18.5" rx="6.6" ry="2.2" fill="#334155"/>
            <ellipse cx="16" cy="18.7" rx="4.2" ry="1.25" fill="#5eead4"/>
            <ellipse cx="16" cy="16.1" rx="12.6" ry="4.5" fill="#475569"/>
            <ellipse cx="16" cy="15.4" rx="12.1" ry="4.1" fill="#94a3b8"/>
            <ellipse cx="16" cy="14.7" rx="11.3" ry="3.4" fill="#e2e8f0"/>
            <path d="M5.6 13.9c2.5-1.5 6.2-2.3 10.4-2.3 3.9 0 7.4.7 9.9 2-2.6-.9-6-1.4-9.9-1.4-4 0-7.6.6-10.4 1.7Z" fill="#ffffff"/>
            <circle cx="8.6" cy="15.6" r="1.25" fill="#fb7185"/>
            <circle cx="13.2" cy="16.8" r="1.35" fill="#fde047"/>
            <circle cx="18.8" cy="16.8" r="1.35" fill="#34d399"/>
            <circle cx="23.4" cy="15.6" r="1.25" fill="#38bdf8"/>
            <circle cx="8.3" cy="15.2" r="0.45" fill="#ffffff"/>
            <circle cx="12.9" cy="16.4" r="0.45" fill="#ffffff"/>
            <circle cx="18.5" cy="16.4" r="0.45" fill="#ffffff"/>
            <circle cx="23.1" cy="15.2" r="0.45" fill="#ffffff"/>
            <path d="M9.6 13.4a6.4 6.2 0 0 1 12.8 0c-2 1.2-4.1 1.7-6.4 1.7s-4.4-.5-6.4-1.7Z" fill="#0369a1"/>
            <path d="M10.4 13a5.6 5.5 0 0 1 11.2 0c-1.8 1-3.6 1.4-5.6 1.4s-3.8-.4-5.6-1.4Z" fill="#38bdf8"/>
            <path d="M13.2 13.7c0-2.1 1.2-3.5 2.8-3.5s2.8 1.4 2.8 3.5c-.9.4-1.8.6-2.8.6s-1.9-.2-2.8-.6Z" fill="#34d399"/>
            <ellipse cx="14.75" cy="12" rx="0.65" ry="0.82" fill="#064e3b"/>
            <ellipse cx="17.25" cy="12" rx="0.65" ry="0.82" fill="#064e3b"/>
            <circle cx="14.55" cy="11.7" r="0.28" fill="#ecfdf5"/>
            <circle cx="17.05" cy="11.7" r="0.28" fill="#ecfdf5"/>
            <path d="M11.6 11.4c.7-1.6 2-2.8 3.6-3.2" stroke="#e0f2fe" stroke-width="1.35" stroke-linecap="round" fill="none" opacity="0.9"/>
            <circle cx="17.7" cy="8.4" r="0.7" fill="#ffffff" opacity="0.85"/>
        </g>`,

    // Ringed Planet (U+1FA90)
    '🪐': `
        <path d="M5.8 6l.55 1.45 1.45.55-1.45.55L5.8 10l-.55-1.45L3.8 8l1.45-.55L5.8 6Z" fill="#38bdf8"/>
        <circle cx="25.8" cy="24.2" r="1.15" fill="#fde047"/>
        <circle cx="25.2" cy="7.4" r="0.85" fill="#7dd3fc"/>
        <g transform="rotate(-22 16 16)">
            <path d="M1.8 16a14.2 4.6 0 0 1 28.4 0h-3.6a10.6 3 0 0 0-21.2 0H1.8Z" fill="#b45309"/>
            <path d="M3.1 16a12.9 3.9 0 0 1 25.8 0h-2.9a10 2.7 0 0 0-20 0H3.1Z" fill="#fde68a"/>
            <path d="M4.6 16a11.4 3.3 0 0 1 22.8 0h-1.8a9.6 2.5 0 0 0-19.2 0H4.6Z" fill="#f59e0b"/>
            <circle cx="16" cy="16.4" r="7.9" fill="#9a3412"/>
            <circle cx="16" cy="16" r="7.5" fill="#ea580c"/>
            <path d="M8.8 13.7a7.5 7.5 0 0 1 14.4 0c-4.7 1.3-9.7 1.3-14.4 0Z" fill="#fbbf24"/>
            <path d="M9.7 11.4a7.5 7.5 0 0 1 12.6 0c-4.1 1-8.5 1-12.6 0Z" fill="#fde68a"/>
            <path d="M8.5 16.3a7.5 7.5 0 0 0 15 0c-4.9 1.4-10.1 1.4-15 0Z" fill="#f97316"/>
            <path d="M9.4 19.6a7.5 7.5 0 0 0 13.2 0c-4.3 1.2-8.9 1.2-13.2 0Z" fill="#c2410c"/>
            <path d="M12.2 10.6c1.1-.8 2.4-1.3 3.8-1.3 1.6 0 3 .5 4.2 1.4-1.4-.4-2.8-.6-4.2-.6-1.3 0-2.6.2-3.8.5Z" fill="#fffbeb" opacity="0.82"/>
            <circle cx="12.6" cy="12.5" r="1.35" fill="#fffdf4" opacity="0.55"/>
            <path d="M1.8 16a14.2 4.6 0 0 0 28.4 0h-3.6a10.6 3 0 0 1-21.2 0H1.8Z" fill="#c2410c"/>
            <path d="M2.6 16a13.4 4.1 0 0 0 26.8 0h-3.1a10.3 2.8 0 0 1-20.6 0H2.6Z" fill="#fed7aa"/>
            <path d="M4.2 16a11.8 3.4 0 0 0 23.6 0h-2a9.8 2.6 0 0 1-19.6 0H4.2Z" fill="#f59e0b"/>
            <path d="M6.2 16a9.8 2.6 0 0 0 19.6 0h-1.2a8.6 2.1 0 0 1-17.2 0H6.2Z" fill="#fffbeb" opacity="0.72"/>
        </g>`,

    // Milky Way (U+1F30C)
    '🌌': `
        <rect x="2.6" y="2.6" width="26.8" height="26.8" rx="6.2" fill="#6366f1"/>
        <rect x="3.6" y="3.6" width="24.8" height="24.8" rx="5.3" fill="#0f172a"/>
        <ellipse cx="16" cy="16" rx="11.2" ry="6.2" transform="rotate(-38 16 16)" fill="#312e81" opacity="0.65"/>
        <path d="M4.2 24.8c2.2-5.4 6.4-9.8 10.8-12.6C19.6 9.3 24.1 7.2 27.6 5.2c-.8 4.4-4 9.2-8.4 13-4.6 4-10.2 6.6-15 6.6Z" fill="#4f46e5" opacity="0.68"/>
        <path d="M5.6 23.6c1.6-3.8 4.7-7.1 8.8-9.8 3.6-2.4 7.7-4.6 11.4-6.9-1.4 3.4-4.1 7.1-7.8 10.1-4.1 3.3-8.6 5.4-12.4 6.6Z" fill="#7c3aed" opacity="0.72"/>
        <path d="M8.6 19.6c-1.8-2.6-.7-6.1 2.7-7.9 3.6-1.9 7.8-2.2 10.4-.2 2.4 1.9 1.6 5.5-2.1 7.8-3.8 2.4-8.9 3-11 .3Z" fill="#ec4899" opacity="0.46"/>
        <path d="M10.4 18.8c-1-1.9.1-4.6 2.8-6 2.9-1.6 6.4-1.8 8.3-.2 1.7 1.4.9 4.1-2 5.9-3.1 1.9-7.5 2.4-9.1.3Z" fill="#38bdf8" opacity="0.42"/>
        <path d="M7.6 22.8c2.8-2.9 5.9-5.4 9.4-7.9 2.7-1.9 5.5-4 7.8-6.4-2.1 3.2-4.6 5.9-7.7 8.4-3.1 2.4-6.2 4.3-9.5 5.9Z" fill="#c4b5fd" opacity="0.82"/>
        <ellipse cx="16" cy="15.8" rx="4.4" ry="2.2" transform="rotate(-35 16 15.8)" fill="#f5d0fe" opacity="0.9"/>
        <ellipse cx="16" cy="15.8" rx="2.4" ry="1.15" transform="rotate(-35 16 15.8)" fill="#fef9c3"/>
        <circle cx="8.2" cy="8.1" r="0.95" fill="#7dd3fc"/>
        <circle cx="14.4" cy="6.2" r="0.7" fill="#ffffff"/>
        <circle cx="6.8" cy="13.8" r="0.75" fill="#e0e7ff"/>
        <circle cx="24.6" cy="16.4" r="0.85" fill="#fde047"/>
        <circle cx="21.4" cy="24.6" r="0.95" fill="#7dd3fc"/>
        <circle cx="16.2" cy="24.2" r="0.7" fill="#f9a8d4"/>
        <circle cx="24.8" cy="21.2" r="0.65" fill="#ffffff"/>
        <circle cx="11.2" cy="12.1" r="0.65" fill="#ffffff"/>
        <circle cx="20.2" cy="19.6" r="0.7" fill="#fef08a"/>
        <circle cx="13.2" cy="18.6" r="0.55" fill="#e0f2fe"/>
        <circle cx="18.8" cy="11.8" r="0.55" fill="#fef9c3"/>
        <path d="M22.2 6.8l.55 1.45 1.45.55-1.45.55-.55 1.45-.55-1.45-1.45-.55 1.45-.55.55-1.45Z" fill="#fde047"/>
        <path d="M9.6 21.8l.45 1.15 1.15.45-1.15.45-.45 1.15-.45-1.15-1.15-.45 1.15-.45.45-1.15Z" fill="#7dd3fc"/>
        <path d="M16 14.3l.38 1 1 .38-1 .38-.38 1-.38-1-1-.38 1-.38.38-1Z" fill="#ffffff"/>`,

    // Shooting Star (U+1F320)
    '🌠': `
        <rect x="2.6" y="2.6" width="26.8" height="26.8" rx="6.2" fill="#4f46e5"/>
        <rect x="3.6" y="3.6" width="24.8" height="24.8" rx="5.3" fill="#1e1b4b"/>
        <rect x="3.6" y="10.8" width="24.8" height="10.6" fill="#312e81"/>
        <rect x="3.6" y="17.8" width="24.8" height="6.4" fill="#3b4b9c"/>
        <circle cx="8.2" cy="7.8" r="0.8" fill="#e0f2fe"/>
        <circle cx="14.4" cy="6.6" r="0.65" fill="#fef08a"/>
        <circle cx="6.8" cy="14.4" r="0.6" fill="#c7d2fe"/>
        <circle cx="24.8" cy="17.4" r="0.7" fill="#bae6fd"/>
        <path d="M3.6 23.2c3.6-2.1 7.4-2.1 11.4-.2 4.2-2.2 8.7-2 13.4.5a5.3 5.3 0 0 1-5.3 4.9H8.9a5.3 5.3 0 0 1-5.3-5.2Z" fill="#172554"/>
        <path d="M3.6 23.4c3.2-1.7 6.8-1.7 10.4.1-2.8.2-5.6 1.3-8.1 3.2a5.3 5.3 0 0 1-2.3-3.3Z" fill="#1e3a8a" opacity="0.65"/>
        <path d="M27.1 5.1c-5.8 1.5-11 4.8-16.2 9.4l3.5 3.1c4.8-4.5 9.1-8.5 12.7-12.5Z" fill="#38bdf8" opacity="0.68"/>
        <path d="M26.7 5.4c-5.1 1.7-9.8 5-14.3 9.3l2.2 2.1c4.4-4 8.5-7.7 12.1-11.4Z" fill="#fde047"/>
        <path d="M26.1 5.9c-4.1 1.8-8.1 4.8-12 8.5l1.2 1.1c3.8-3.5 7.4-6.7 10.8-9.6Z" fill="#ffffff"/>
        <path d="M11.6 10.4l1.65 3.4 3.7.45-2.7 2.55.8 3.6-3.45-1.85L8.15 20.4l.8-3.6-2.7-2.55 3.7-.45 1.65-3.4Z" fill="#f59e0b"/>
        <path d="M11.6 11.4l1.2 2.6 2.9.3-2.1 2 .6 2.8-2.6-1.4-2.6 1.4.6-2.8-2.1-2 2.9-.3 1.2-2.6Z" fill="#fef08a"/>
        <circle cx="11.6" cy="15.7" r="1.4" fill="#fffdf4"/>
        <circle cx="20.4" cy="13.6" r="0.85" fill="#fde047"/>
        <circle cx="18.6" cy="7.9" r="0.75" fill="#7dd3fc"/>`,

    // New Moon (U+1F311)
    '🌑': `
        <circle cx="16" cy="16" r="11.6" fill="#7488a8"/>
        <circle cx="16" cy="16" r="10.7" fill="#1e293b"/>
        <path d="M16 5.3c-5.9 0-10.6 4.7-10.7 10.5 1.6-4.7 6-8 11.2-8 3.7 0 7 1.6 9.3 4.3-1.4-4-5.2-6.8-9.8-6.8Z" fill="#334155"/>
        <path d="M8.6 11.6a9.2 9.2 0 0 1 6.9-5" stroke="#a5b4fc" stroke-width="1.35" stroke-linecap="round" fill="none" opacity="0.7"/>
        <circle cx="11.4" cy="13.2" r="2.6" fill="#0f172a" opacity="0.58"/>
        <circle cx="11.7" cy="13.5" r="2.1" fill="#273449"/>
        <circle cx="20.4" cy="19.6" r="3" fill="#0f172a" opacity="0.62"/>
        <circle cx="20.7" cy="19.9" r="2.4" fill="#273449"/>
        <circle cx="18.4" cy="10.6" r="1.7" fill="#0f172a" opacity="0.5"/>
        <circle cx="18.6" cy="10.8" r="1.3" fill="#273449"/>
        <circle cx="12.2" cy="21.4" r="1.6" fill="#0f172a" opacity="0.55"/>
        <circle cx="12.4" cy="21.6" r="1.2" fill="#273449"/>
        <circle cx="22.8" cy="13.8" r="1" fill="#0f172a" opacity="0.5"/>`,

    // Full Moon (U+1F315)
    '🌕': `
        <circle cx="16" cy="16" r="11.6" fill="#d4a22f"/>
        <circle cx="16" cy="16" r="10.8" fill="#facc15"/>
        <circle cx="15.7" cy="15.7" r="10.3" fill="#fde68a"/>
        <path d="M16 5.4c-5.4 0-9.9 4.2-10.3 9.5 1.8-4.1 6-6.9 10.9-6.9 3.6 0 6.8 1.5 9 3.9-1.4-3.8-5.1-6.5-9.6-6.5Z" fill="#fef9c3"/>
        <circle cx="11.8" cy="10.8" r="2.6" fill="#fffdf4" opacity="0.72"/>
        <circle cx="11.5" cy="13.8" r="2.5" fill="#eab308" opacity="0.46"/>
        <circle cx="11.8" cy="14.1" r="1.95" fill="#f5d061"/>
        <circle cx="20.4" cy="19.6" r="3" fill="#d97706" opacity="0.34"/>
        <circle cx="20.7" cy="19.9" r="2.3" fill="#f0c854"/>
        <circle cx="19.2" cy="10.8" r="1.7" fill="#eab308" opacity="0.4"/>
        <circle cx="19.4" cy="11" r="1.25" fill="#f5d061"/>
        <circle cx="12.6" cy="21.6" r="1.6" fill="#d97706" opacity="0.32"/>
        <circle cx="12.8" cy="21.8" r="1.15" fill="#f0c854"/>
        <circle cx="23.2" cy="14.2" r="1" fill="#eab308" opacity="0.38"/>
        <path d="M8.8 11.4a9.2 9.2 0 0 1 6.7-4.9" stroke="#ffffff" stroke-width="1.35" stroke-linecap="round" fill="none" opacity="0.82"/>`,

    // New Moon Face (U+1F31A)
    '🌚': `
        <circle cx="16" cy="16" r="11.6" fill="#7488a8"/>
        <circle cx="16" cy="16" r="10.7" fill="#1e293b"/>
        <path d="M16 5.3c-5.9 0-10.6 4.7-10.7 10.5 1.6-4.7 6-8 11.2-8 3.7 0 7 1.6 9.3 4.3-1.4-4-5.2-6.8-9.8-6.8Z" fill="#334155"/>
        <path d="M8.6 11.6a9.2 9.2 0 0 1 6.9-5" stroke="#a5b4fc" stroke-width="1.25" stroke-linecap="round" fill="none" opacity="0.68"/>
        <circle cx="9.2" cy="10.4" r="1.45" fill="#0f172a" opacity="0.42"/>
        <circle cx="22.8" cy="21.8" r="1.6" fill="#0f172a" opacity="0.42"/>
        <circle cx="23.2" cy="10.7" r="1.1" fill="#0f172a" opacity="0.38"/>
        <circle cx="12.1" cy="14.7" r="2.05" fill="#475569"/>
        <circle cx="19.9" cy="14.7" r="2.05" fill="#475569"/>
        <circle cx="12.1" cy="14.7" r="1.35" fill="#0f172a"/>
        <circle cx="19.9" cy="14.7" r="1.35" fill="#0f172a"/>
        <circle cx="11.5" cy="14.05" r="0.68" fill="#e0f2fe"/>
        <circle cx="19.3" cy="14.05" r="0.68" fill="#e0f2fe"/>
        <ellipse cx="9.4" cy="17.6" rx="1.65" ry="0.95" fill="#c084fc" opacity="0.46"/>
        <ellipse cx="22.6" cy="17.6" rx="1.65" ry="0.95" fill="#c084fc" opacity="0.46"/>
        <circle cx="16" cy="16.4" r="0.72" fill="#64748b"/>
        <path d="M13 19.6c1.6 1.5 4.4 1.5 6 0" stroke="#cbd5e1" stroke-width="1.3" stroke-linecap="round" fill="none"/>`,

    // Full Moon Face (U+1F31D)
    '🌝': `
        <circle cx="16" cy="16" r="11.6" fill="#d4a22f"/>
        <circle cx="16" cy="16" r="10.8" fill="#facc15"/>
        <circle cx="15.7" cy="15.7" r="10.3" fill="#fde68a"/>
        <path d="M16 5.4c-5.4 0-9.9 4.2-10.3 9.5 1.8-4.1 6-6.9 10.9-6.9 3.6 0 6.8 1.5 9 3.9-1.4-3.8-5.1-6.5-9.6-6.5Z" fill="#fef9c3"/>
        <path d="M8.8 11.4a9.2 9.2 0 0 1 6.7-4.9" stroke="#ffffff" stroke-width="1.3" stroke-linecap="round" fill="none" opacity="0.8"/>
        <circle cx="9.1" cy="10.3" r="1.45" fill="#eab308" opacity="0.34"/>
        <circle cx="22.9" cy="21.7" r="1.65" fill="#d97706" opacity="0.26"/>
        <circle cx="23.2" cy="10.7" r="1.1" fill="#eab308" opacity="0.32"/>
        <circle cx="12.2" cy="14.7" r="1.75" fill="#451a03"/>
        <circle cx="19.8" cy="14.7" r="1.75" fill="#451a03"/>
        <circle cx="11.65" cy="14.1" r="0.68" fill="#ffffff"/>
        <circle cx="19.25" cy="14.1" r="0.68" fill="#ffffff"/>
        <ellipse cx="9.5" cy="17.7" rx="1.75" ry="1" fill="#fb7185" opacity="0.48"/>
        <ellipse cx="22.5" cy="17.7" rx="1.75" ry="1" fill="#fb7185" opacity="0.48"/>
        <circle cx="16" cy="16.5" r="0.72" fill="#d97706"/>
        <path d="M13 19.6c1.6 1.6 4.4 1.6 6 0" stroke="#78350f" stroke-width="1.25" stroke-linecap="round" fill="none"/>`,

    // Sun Face (U+1F31E)
    '🌞': `
        <path d="M16 2.8l2.2 4.3 4.7-1.6-.6 4.8 4.8 1.2-3 3.9 3 3.9-4.8 1.2.6 4.8-4.7-1.6L16 29.2l-2.2-4.3-4.7 1.6.6-4.8-4.8-1.2 3-3.9-3-3.9 4.8-1.2-.6-4.8 4.7 1.6L16 2.8Z" fill="#c2410c"/>
        <path d="M16 3.5l2 4.1 4.4-1.5-.5 4.5 4.5 1.1-2.8 3.7 2.8 3.7-4.5 1.1.5 4.5-4.4-1.5-2 4.1-2-4.1-4.4 1.5.5-4.5-4.5-1.1 2.8-3.7-2.8-3.7 4.5-1.1-.5-4.5 4.4 1.5 2-4.1Z" fill="#f97316"/>
        <path d="M16 5.2l1.8 3.6 3.9-1.2-.5 4 4 1-2.5 3.4 2.5 3.4-4 1 .5 4-3.9-1.2-1.8 3.6-1.8-3.6-3.9 1.2.5-4-4-1 2.5-3.4-2.5-3.4 4-1-.5-4 3.9 1.2L16 5.2Z" fill="#f59e0b"/>
        <circle cx="16" cy="16.2" r="8.4" fill="#d97706"/>
        <circle cx="16" cy="15.8" r="8.1" fill="#facc15"/>
        <path d="M16 7.7c-4 0-7.4 3-8 6.8 1.8-2.6 4.7-4.2 8-4.2s6.2 1.6 8 4.2c-.6-3.8-4-6.8-8-6.8Z" fill="#fef08a" opacity="0.88"/>
        <path d="M10.4 14.3a5.9 5.9 0 0 1 4.2-4.5" stroke="#ffffff" stroke-width="1.2" stroke-linecap="round" fill="none" opacity="0.72"/>
        <circle cx="12.9" cy="14.9" r="1.45" fill="#451a03"/>
        <circle cx="19.1" cy="14.9" r="1.45" fill="#451a03"/>
        <circle cx="12.45" cy="14.4" r="0.56" fill="#ffffff"/>
        <circle cx="18.65" cy="14.4" r="0.56" fill="#ffffff"/>
        <ellipse cx="10.7" cy="17.5" rx="1.45" ry="0.85" fill="#fb7185" opacity="0.5"/>
        <ellipse cx="21.3" cy="17.5" rx="1.45" ry="0.85" fill="#fb7185" opacity="0.5"/>
        <circle cx="16" cy="16.7" r="0.72" fill="#d97706"/>
        <path d="M13.2 19c1.5 1.5 4.1 1.5 5.6 0" stroke="#7c2d12" stroke-width="1.15" stroke-linecap="round" fill="none"/>`,

    // First Quarter Moon Face (U+1F31B - lit crescent on RIGHT, face looking LEFT)
    '🌛': `
        <path d="M13.6 3.5c7.3-.3 13.7 5.5 13.8 12.9.1 7.2-5.6 12.7-12.7 12.6-2.9 0-5.7-1-7.8-2.8-.6-.5-.3-1.4.4-1.3 4.3.3 7.8-1.6 9.3-4.6l-1.2-.3c-1.2-.3-1.4-1.7-.4-2.5l1.6-1.2c-.8-3.8-.3-7.6 1.7-10.3-1.3-1-2.9-1.7-4.5-1.7-.8 0-.9-.9-.2-.9Z" fill="#b45309"/>
        <path d="M14 3.2c7 0 12.7 5.7 12.7 12.8 0 6.8-5.5 12.3-12.3 12.3-2.6 0-5.1-.8-7.1-2.3 4.3.3 7.9-1.6 9.6-4.8l-1.1-.3c-.9-.2-1.1-1.3-.3-1.9l1.4-1.1c-.9-3.9-.3-7.9 1.9-10.8-1.4-1.3-3.1-2.4-5-3.1-.5-.2-.5-.8.2-.8Z" fill="#f59e0b"/>
        <path d="M14.7 3.8c6.4.4 11.4 5.6 11.4 12 0 6.3-4.8 11.4-11 11.8-2 .1-4-.3-5.8-1.2 4.1-.1 7.4-2.1 8.9-5.3l-.9-.2c-.7-.2-.8-1-.2-1.5l1.3-1c-1-3.8-.4-7.6 1.7-10.5-1.5-1.3-3.3-2.5-5.3-3.3-.4-.2-.4-.7-.1-.8Z" fill="#facc15"/>
        <path d="M16.6 4.7c4.4 1.3 7.8 5.2 8.1 10 .3 4.1-1.7 7.9-4.9 10 2.1-2.6 3-6 2.5-9.6-.5-4-2.5-7.7-5.7-10.4Z" fill="#fef08a" opacity="0.88"/>
        <path d="M21.4 8.2a9.1 9.1 0 0 1 2.9 6.6" stroke="#fffdf4" stroke-width="1.25" stroke-linecap="round" fill="none" opacity="0.86"/>
        <circle cx="21.9" cy="19.6" r="1.45" fill="#d97706" opacity="0.32"/>
        <circle cx="19.5" cy="24" r="1.05" fill="#d97706" opacity="0.28"/>
        <circle cx="19.4" cy="14.7" r="1.5" fill="#451a03"/>
        <circle cx="18.9" cy="14.2" r="0.58" fill="#ffffff"/>
        <ellipse cx="20.9" cy="17.5" rx="1.4" ry="0.82" fill="#fb7185" opacity="0.48"/>
        <path d="M15.8 20.6c1 .5 2.2.4 3.1-.2" stroke="#7c2d12" stroke-width="1.15" stroke-linecap="round" fill="none"/>
        <path d="M7.6 8.2l.55 1.45 1.45.55-1.45.55-.55 1.45-.55-1.45-1.45-.55 1.45-.55.55-1.45Z" fill="#38bdf8"/>
        <circle cx="5.2" cy="15.8" r="1.05" fill="#fde047"/>`,

    // Last Quarter Moon Face (U+1F31C - lit crescent on LEFT, face looking RIGHT)
    '🌜': `
        <path d="M18.4 3.5C11.1 3.2 4.7 9 4.6 16.4c-.1 7.2 5.6 12.7 12.7 12.6 2.9 0 5.7-1 7.8-2.8.6-.5.3-1.4-.4-1.3-4.3.3-7.8-1.6-9.3-4.6l1.2-.3c1.2-.3 1.4-1.7.4-2.5l-1.6-1.2c.8-3.8.3-7.6-1.7-10.3 1.3-1 2.9-1.7 4.5-1.7.8 0 .9-.9.2-.9Z" fill="#b45309"/>
        <path d="M18 3.2c-7 0-12.7 5.7-12.7 12.8 0 6.8 5.5 12.3 12.3 12.3 2.6 0 5.1-.8 7.1-2.3-4.3.3-7.9-1.6-9.6-4.8l1.1-.3c.9-.2 1.1-1.3.3-1.9l-1.4-1.1c.9-3.9.3-7.9-1.9-10.8 1.4-1.3 3.1-2.4 5-3.1.5-.2.5-.8-.2-.8Z" fill="#f59e0b"/>
        <path d="M17.3 3.8C10.9 4.2 5.9 9.4 5.9 15.8c0 6.3 4.8 11.4 11 11.8 2 .1 4-.3 5.8-1.2-4.1-.1-7.4-2.1-8.9-5.3l.9-.2c.7-.2.8-1 .2-1.5l-1.3-1c1-3.8.4-7.6-1.7-10.5 1.5-1.3 3.3-2.5 5.3-3.3.4-.2.4-.7.1-.8Z" fill="#facc15"/>
        <path d="M14.7 4.9c-4.5 1.4-7.8 5.6-7.9 10.6-.1 3.9 1.7 7.4 4.8 9.4-2.2-2.6-3.2-6.1-2.7-9.7.5-4.1 2.5-7.7 5.8-10.3Z" fill="#fef08a" opacity="0.88"/>
        <path d="M10.4 8.5a9.1 9.1 0 0 0-2.7 6.8" stroke="#fffdf4" stroke-width="1.3" stroke-linecap="round" fill="none" opacity="0.86"/>
        <circle cx="10.1" cy="19.6" r="1.45" fill="#d97706" opacity="0.32"/>
        <circle cx="12.5" cy="24" r="1.05" fill="#d97706" opacity="0.28"/>
        <circle cx="12.6" cy="14.7" r="1.5" fill="#451a03"/>
        <circle cx="12.1" cy="14.2" r="0.58" fill="#ffffff"/>
        <ellipse cx="11.1" cy="17.5" rx="1.4" ry="0.82" fill="#fb7185" opacity="0.48"/>
        <path d="M13.1 20.4c.9.6 2.1.7 3.1.2" stroke="#7c2d12" stroke-width="1.15" stroke-linecap="round" fill="none"/>
        <path d="M24.4 8.2l.55 1.45 1.45.55-1.45.55-.55 1.45-.55-1.45-1.45-.55 1.45-.55.55-1.45Z" fill="#38bdf8"/>
        <circle cx="26.8" cy="15.8" r="1.05" fill="#fde047"/>`
});
