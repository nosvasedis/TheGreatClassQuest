// ui/classIcons/adventure.mjs
// Pure: bespoke, light-shaped storybook SVG icons for Adventure, Travel & Exploration emojis.
// Flat layered fills only (zero gradient/filter/defs ids). ViewBox 0 0 32 32.

export const ADVENTURE_ICON_BODIES = Object.freeze({
    // Compass
    '🧭': `
        <ellipse cx="16" cy="28.6" rx="8.4" ry="1.6" fill="#451a03" opacity="0.22"/>
        <circle cx="16" cy="4.4" r="2.2" fill="none" stroke="#b45309" stroke-width="1.6"/>
        <circle cx="16" cy="4.4" r="2.2" fill="none" stroke="#fde047" stroke-width="0.65" opacity="0.8"/>
        <rect x="13.9" y="5.6" width="4.2" height="2.4" rx="0.9" fill="#92400e"/>
        <rect x="14.3" y="5.9" width="2" height="1.8" rx="0.6" fill="#facc15"/>
        <circle cx="16" cy="17.8" r="11.1" fill="#78350f"/>
        <circle cx="16" cy="17.2" r="10.7" fill="#d97706"/>
        <path d="M16 6.5a10.7 10.7 0 0 0-7.7 18.1L23.7 9.6A10.7 10.7 0 0 0 16 6.5Z" fill="#fde047"/>
        <circle cx="16" cy="17.2" r="8.6" fill="#92400e"/>
        <circle cx="16" cy="17.3" r="8.1" fill="#cbd5e1"/>
        <circle cx="16" cy="17.2" r="7.5" fill="#fffaf0"/>
        <path d="M16 10.6v1.8M16 22v1.8M9.4 17.2h1.8M20.8 17.2h1.8" stroke="#0f766e" stroke-width="1.25" stroke-linecap="round"/>
        <path d="M11.6 12.8l.9.9M19.5 20.7l.9.9M20.4 12.8l-.9.9M12.5 20.7l-.9.9" stroke="#94a3b8" stroke-width="1" stroke-linecap="round"/>
        <path d="M21 12.2l-3.4 6.6-3.2-3.2L21 12.2Z" fill="#be123c"/>
        <path d="M21 12.2l-6.6 3.4 1.6 1.6L21 12.2Z" fill="#fb7185"/>
        <path d="M11 22.2l3.4-6.6 3.2 3.2L11 22.2Z" fill="#1e293b"/>
        <path d="M11 22.2l6.6-3.4-1.6-1.6L11 22.2Z" fill="#64748b"/>
        <circle cx="16" cy="17.2" r="1.8" fill="#92400e"/>
        <circle cx="16" cy="17.2" r="1.15" fill="#fde047"/>
        <path d="M10.4 13.8a6.6 6.6 0 0 1 4.2-3.2" stroke="#ffffff" stroke-width="1.2" stroke-linecap="round" fill="none" opacity="0.8"/>`,

    // World Map
    '🗺️': `
        <ellipse cx="16" cy="27.9" rx="11.6" ry="1.6" fill="#451a03" opacity="0.2"/>
        <path d="M3 8.8l8.6-3.2 8.8 3.2 8.6-3.2v18.6l-8.6 3.2-8.8-3.2L3 27.4V8.8Z" fill="#92400e"/>
        <path d="M3.8 9.2l7.8-2.9v17.3l-7.8 2.9V9.2Z" fill="#fef3c7"/>
        <path d="M11.6 6.3l8.8 3.1v17.3l-8.8-3.1V6.3Z" fill="#f6d59a"/>
        <path d="M20.4 9.4l7.8-2.9v17.3l-7.8 2.9V9.4Z" fill="#fde68a"/>
        <path d="M5.2 10.6l6.4-2.3v13.2l-6.4 2.3V10.6Z" fill="#38bdf8"/>
        <path d="M11.6 8.3l8.8 3.1v13.2l-8.8-3.1V8.3Z" fill="#0ea5e9"/>
        <path d="M20.4 11.4l6.4-2.3v13.2l-6.4 2.3V11.4Z" fill="#38bdf8"/>
        <path d="M6.2 12.1c1.8-.9 4-.4 4.8 1.2.4 1 .1 2.2-.8 2.7.5.8 0 2-1.1 2.3-.9.2-1.9-.2-2.4-1-.9-1.2-1.5-4.3-.5-5.2Z" fill="#22c55e"/>
        <path d="M6.6 12.2c1.2-.6 2.8-.4 3.6.5-1.2.3-2.4 1.1-3.1 2.2-.6-.9-.9-2.2-.5-2.7Z" fill="#86efac"/>
        <path d="M13.6 10.8c1.9.3 3.7 1.3 4.8 2.9.8 1.2.5 2.7-.6 3.5-1.2.9-2.8 1-4.1.2-1.4-.9-1.8-3.1-1-4.9l.9-1.7Z" fill="#16a34a"/>
        <path d="M14.1 11.2c1.5.2 2.9 1 3.7 2.2-1.5-.3-3 .2-4 1.3-.3-1.2-.1-2.5.3-3.5Z" fill="#4ade80"/>
        <path d="M21.4 13.8c1.4-.9 3.6-.8 4.4.6.6 1 .2 2.4-.7 3.1 1 .8.5 2.5-.9 2.7-1.2.2-2.6-.7-3.1-2-.6-1.4-.5-3.6.3-4.4Z" fill="#22c55e"/>
        <path d="M22.1 14c1.1-.6 2.6-.5 3.3.3-1.1.3-2.1.9-2.8 1.8-.5-.7-.7-1.6-.5-2.1Z" fill="#86efac"/>
        <path d="M8.8 19.2c1.6-.2 3-.1 4.4.8M14.8 18.8c1.6-1.4 3.9-2 6-1.5" stroke="#fffbeb" stroke-width="1.1" stroke-linecap="round" stroke-dasharray="1.7 1.9" fill="none"/>
        <path d="M22.2 15.8l2.8 2.8M25 15.8l-2.8 2.8" stroke="#be123c" stroke-width="1.8" stroke-linecap="round"/>
        <path d="M22.2 15.8l2.8 2.8M25 15.8l-2.8 2.8" stroke="#fb7185" stroke-width="0.65" stroke-linecap="round"/>`,

    // Crossed Swords
    '⚔️': `
        <path d="M27.4 4.6l-3.9 1-14.2 14.2 2.9 2.9L26.4 8.5l1-3.9Z" fill="#334155"/>
        <path d="M26.8 5.2l-3 .8-13.8 13.8 1.1 1.1L26.8 5.2Z" fill="#f8fafc"/>
        <path d="M26.8 5.2L11.1 20.9l1.1 1.1L26 8.2l.8-3Z" fill="#94a3b8"/>
        <path d="M22.8 9.2l-9.9 9.9" stroke="#cbd5e1" stroke-width="0.7" stroke-linecap="round"/>
        <path d="M4.6 4.6l1 3.9 14.2 14.2 2.9-2.9L8.5 5.6l-3.9-1Z" fill="#334155"/>
        <path d="M5.2 5.2l3 .8 13.8 13.8-1.1 1.1L5.2 5.2Z" fill="#f8fafc"/>
        <path d="M5.2 5.2l15.7 15.7-1.1 1.1L6 8.2l-.8-3Z" fill="#cbd5e1"/>
        <path d="M9.2 9.2l9.9 9.9" stroke="#64748b" stroke-width="0.7" stroke-linecap="round"/>
        <path d="M6.8 17.2l1.6-1.6 8 8-1.6 1.6-8-8Z" fill="#92400e"/>
        <path d="M7.1 17.4l1.1-1.1 7.6 7.6-1.1 1.1-7.6-7.6Z" fill="#fbbf24"/>
        <path d="M7.4 17.2l.8-.8 3.6 3.6-.8.8-3.6-3.6Z" fill="#fef08a"/>
        <path d="M25.2 17.2l-1.6-1.6-8 8 1.6 1.6 8-8Z" fill="#92400e"/>
        <path d="M24.9 17.4l-1.1-1.1-7.6 7.6 1.1 1.1 7.6-7.6Z" fill="#f59e0b"/>
        <path d="M24.6 17.2l-.8-.8-3.6 3.6.8.8 3.6-3.6Z" fill="#fde68a"/>
        <path d="M10.1 21.8l-4.2 4.2 1.9 1.9 4.2-4.2-1.9-1.9Z" fill="#1e3a8a"/>
        <path d="M9.8 22.1l-3.6 3.6.8.8 3.6-3.6-.8-.8Z" fill="#3b82f6"/>
        <path d="M21.9 21.8l4.2 4.2-1.9 1.9-4.2-4.2 1.9-1.9Z" fill="#9f1239"/>
        <path d="M22.2 22.1l3.6 3.6-.8.8-3.6-3.6.8-.8Z" fill="#f43f5e"/>
        <circle cx="5.9" cy="26.9" r="2" fill="#92400e"/>
        <circle cx="5.9" cy="26.8" r="1.4" fill="#fde047"/>
        <circle cx="26.1" cy="26.9" r="2" fill="#92400e"/>
        <circle cx="26.1" cy="26.8" r="1.4" fill="#fbbf24"/>
        <path d="M16 9.8l.6 1.6 1.6.6-1.6.6-.6 1.6-.6-1.6-1.6-.6 1.6-.6.6-1.6Z" fill="#fde047"/>`,

    // Bow and Arrow
    '🏹': `
        <path d="M12.2 4.6L6.4 25.6l20.8 1.8" fill="none" stroke="#cbd5e1" stroke-width="1.35" stroke-linecap="round" stroke-linejoin="round"/>
        <path d="M12.4 4.6L6.6 25.4l20.6 1.8" fill="none" stroke="#f8fafc" stroke-width="0.65" stroke-linecap="round" stroke-linejoin="round"/>
        <path d="M11.6 3.8c6.8 1 11.7 5.2 14.3 10.7 1.6 3.5 2.1 7.8 1.4 13.7" fill="none" stroke="#451a03" stroke-width="3.6" stroke-linecap="round"/>
        <path d="M11.8 4.1c6.5 1 11.3 4.9 13.9 10.2 1.5 3.4 2 7.5 1.3 13.4" fill="none" stroke="#b45309" stroke-width="2.3" stroke-linecap="round"/>
        <path d="M11.9 3.6c6.1.9 10.7 4.4 13.3 9.4" fill="none" stroke="#fbbf24" stroke-width="0.85" stroke-linecap="round" opacity="0.72"/>
        <circle cx="11.6" cy="4.2" r="1.5" fill="#d97706"/>
        <circle cx="27" cy="27.6" r="1.5" fill="#92400e"/>
        <path d="M21.4 10.4l3 3-3.2 3.2-3-3 3.2-3.2Z" fill="#9f1239"/>
        <path d="M21.3 10.6l2.4 2.4-2.5 2.5-2.4-2.4 2.5-2.5Z" fill="#e11d48"/>
        <path d="M6.4 25.6L26.8 5.2" stroke="#451a03" stroke-width="2.4" stroke-linecap="round"/>
        <path d="M6.4 25.6L26.8 5.2" stroke="#d99a62" stroke-width="1.15" stroke-linecap="round"/>
        <path d="M28.6 3.4l-5.6 1.9 3.7 3.7 1.9-5.6Z" fill="#334155"/>
        <path d="M28.2 3.8l-4.5 1.6 1.8 1.8 2.7-3.4Z" fill="#f8fafc"/>
        <path d="M28.2 3.8l-2.7 3.4 1.1 1.1 1.6-4.5Z" fill="#94a3b8"/>
        <path d="M10.4 21.6l-4.5.3-1.8 3.2 3.8-.3 2.5-3.2Z" fill="#0284c7"/>
        <path d="M10.4 21.6l-.3 4.5-3.2 1.8.3-3.8 3.2-2.5Z" fill="#38bdf8"/>
        <path d="M13 19l-3.4.3-.9 1.6 2.7-.2 1.6-1.7Z" fill="#fb7185"/>
        <path d="M13 19l-.3 3.4-1.6.9.2-2.7 1.7-1.6Z" fill="#e11d48"/>`,

    // Trident
    '🔱': `
        <path d="M16 29.2c-1 0-1.8-.8-1.8-1.9V9.6h3.6v17.7c0 1.1-.8 1.9-1.8 1.9Z" fill="#78350f"/>
        <path d="M16 28.4c-.6 0-1.1-.5-1.1-1.2V9.5h2.2v17.7c0 .7-.5 1.2-1.1 1.2Z" fill="#f59e0b"/>
        <path d="M14.9 9.5H16v18.6c-.6-.1-1.1-.5-1.1-1.2V9.5Z" fill="#fef08a"/>
        <path d="M16 19.4c-5.6 0-9.6-3.2-9.6-8.6V8.6h2.8v2.2c0 3.7 2.8 5.9 6.8 5.9s6.8-2.2 6.8-5.9V8.6h2.8v2.2c0 5.4-4 8.6-9.6 8.6Z" fill="#78350f"/>
        <path d="M16 18.7c-5.1 0-8.9-2.8-8.9-7.9V8.9h1.8v1.9c0 4 2.9 6.4 7.1 6.4s7.1-2.4 7.1-6.4V8.9h1.8v1.9c0 5.1-3.8 7.9-8.9 7.9Z" fill="#f59e0b"/>
        <path d="M7.1 8.9h1.8v1.9c0 4 2.9 6.4 7.1 6.4v1.5c-5.1 0-8.9-2.8-8.9-7.9V8.9Z" fill="#fde047"/>
        <path d="M16 2.1l3.6 7-1.8-.6-1.8 2.1-1.8-2.1-1.8.6 3.6-7Z" fill="#78350f"/>
        <path d="M16 3l2.9 5.6-1.4-.4L16 9.8l-1.5-1.6-1.4.4L16 3Z" fill="#f59e0b"/>
        <path d="M16 3l-2.9 5.6 1.4-.4L16 9.8V3Z" fill="#fef08a"/>
        <path d="M8 3.6l3 5.8-1.9-.8-1.1 1-1.1-1-1.9.8 3-5.8Z" fill="#78350f"/>
        <path d="M8 4.6l2.1 4.1-1.4-.5-.7.7-.7-.7-1.4.5L8 4.6Z" fill="#fde047"/>
        <path d="M24 3.6l3 5.8-1.9-.8-1.1 1-1.1-1-1.9.8 3-5.8Z" fill="#78350f"/>
        <path d="M24 4.6l2.1 4.1-1.4-.5-.7.7-.7-.7-1.4.5L24 4.6Z" fill="#f59e0b"/>
        <rect x="12.7" y="16.4" width="6.6" height="2.8" rx="1.1" fill="#92400e"/>
        <rect x="13.1" y="16.7" width="5.8" height="2" rx="0.8" fill="#fde047"/>
        <circle cx="16" cy="17.7" r="1.25" fill="#0284c7"/>
        <circle cx="15.6" cy="17.3" r="0.48" fill="#e0f2fe"/>
        <path d="M26.8 3.4l.45 1.15 1.15.45-1.15.45-.45 1.15-.45-1.15-1.15-.45 1.15-.45.45-1.15Z" fill="#7dd3fc"/>`,

    // Anchor
    '⚓': `
        <ellipse cx="16" cy="28.6" rx="8.6" ry="1.6" fill="#0f172a" opacity="0.22"/>
        <circle cx="16" cy="6.2" r="3.4" fill="none" stroke="#92400e" stroke-width="2.6"/>
        <circle cx="16" cy="6.2" r="3.4" fill="none" stroke="#fbbf24" stroke-width="1.3"/>
        <path d="M13.6 5.2a2.6 2.6 0 0 1 2.4-1.6" stroke="#fef08a" stroke-width="0.9" stroke-linecap="round" fill="none"/>
        <rect x="7.4" y="10.4" width="17.2" height="3.6" rx="1.8" fill="#334155"/>
        <rect x="8.1" y="11" width="15.8" height="2.2" rx="1.1" fill="#64748b"/>
        <rect x="8.8" y="11.2" width="12.8" height="0.9" rx="0.45" fill="#e2e8f0"/>
        <circle cx="7.4" cy="12.2" r="2.1" fill="#92400e"/>
        <circle cx="7.4" cy="12" r="1.4" fill="#fbbf24"/>
        <circle cx="24.6" cy="12.2" r="2.1" fill="#92400e"/>
        <circle cx="24.6" cy="12" r="1.4" fill="#d97706"/>
        <rect x="13.8" y="8.8" width="4.4" height="17.6" rx="1.5" fill="#334155"/>
        <rect x="14.4" y="9.1" width="1.9" height="16.8" rx="0.9" fill="#cbd5e1"/>
        <rect x="16" y="9.1" width="1.6" height="16.8" rx="0.6" fill="#64748b"/>
        <path d="M16 28.4c-5.8 0-10.6-3.7-11.4-9.8l-1.9.8 3.2-5 3.6 4.7-2.1-.3c.8 3.9 4.2 6.2 8.6 6.2s7.8-2.3 8.6-6.2l-2.1.3 3.6-4.7 3.2 5-1.9-.8c-.8 6.1-5.6 9.8-11.4 9.8Z" fill="#334155"/>
        <path d="M16 27.5c-5.3 0-9.6-3.3-10.4-8.8l-.8.3 1.7-2.7 1.7 2.4-.9-.1c.8 4.4 4.4 6.9 8.7 6.9s7.9-2.5 8.7-6.9l-.9.1 1.7-2.4 1.7 2.7-.8-.3c-.8 5.5-5.1 8.8-10.4 8.8Z" fill="#64748b"/>
        <path d="M16 27.5c-5.3 0-9.6-3.3-10.4-8.8l-.8.3 1.7-2.7 1.7 2.4-.9-.1c.8 4.4 4.4 6.9 8.7 6.9v2Z" fill="#cbd5e1"/>
        <path d="M14.2 26.2l1.8 2.2 1.8-2.2H14.2Z" fill="#475569"/>
        <circle cx="16" cy="25.6" r="1.25" fill="#f8fafc" opacity="0.88"/>`,

    // Old Key
    '🗝️': `
        <path d="M15.4 14.8l12.2 12.2-1.8 1.8-2.2-2.2-1.8 1.8-2.6-2.6 1.8-1.8-1.6-1.6-1.8 1.8-2.2-2.2 1.8-1.8-4.2-4.2 2.4-1.2Z" fill="#78350f"/>
        <path d="M15.2 14.2l11.6 11.6-1.3 1.3-2.2-2.2-1.5 1.5-2-2 1.5-1.5-1.8-1.8-1.5 1.5-1.9-1.9 1.5-1.5-3.9-3.9 1.5-1.1Z" fill="#f59e0b"/>
        <path d="M15.2 14.2l11.6 11.6-.6.6-12.1-12.1 1.1-.1Z" fill="#fef08a"/>
        <path d="M14.5 13.8l2.5 2.5-1.5 1.5-2.5-2.5 1.5-1.5Z" fill="#92400e"/>
        <path d="M14.4 13.6l2.4 2.4-.9.9-2.4-2.4.9-.9Z" fill="#fde047"/>
        <path fill-rule="evenodd" d="M10.4 4.1c-1.8-.9-4.1-.4-5.2 1.4-.9 1.5-.7 3.4.3 4.6-1.2.4-2.1 1.6-2 3.1.1 2.2 2.2 3.8 4.4 3.4 1.6-.3 2.5.4 3.9 1.2l4.8-4.8c-.8-1.4-1.5-2.3-1.2-3.9.4-2.2-1.2-4.3-3.4-4.4-.6 0-1.1-.3-1.6-.6ZM9.6 7.5a2.4 2.4 0 1 0 0 4.8 2.4 2.4 0 0 0 0-4.8Z" fill="#78350f"/>
        <path fill-rule="evenodd" d="M10.3 4.9c-1.5-.7-3.4-.3-4.3 1.1-.8 1.3-.5 2.9.6 3.9-1.2.1-2.2 1.2-2.2 2.6.1 1.9 1.9 3.2 3.8 2.8 1.5-.3 2.5.5 3.6 1.3l3.9-3.9c-.8-1.1-1.6-2.1-1.3-3.6.4-1.9-.9-3.7-2.8-3.8-.5 0-.9-.2-1.3-.4ZM9.6 7.8a2.1 2.1 0 1 0 0 4.2 2.1 2.1 0 0 0 0-4.2Z" fill="#f59e0b"/>
        <path d="M10.3 4.9c-1.5-.7-3.4-.3-4.3 1.1-.8 1.3-.5 2.9.6 3.9-1.2.1-2.2 1.2-2.2 2.6 0 .4.1.8.3 1.2l2.9-2.6a2.1 2.1 0 0 1 2.9-3.1l2.5-3.1c-.9-.2-1.9-.2-2.7 0Z" fill="#fde047"/>
        <path d="M24.2 6.8l.55 1.4 1.4.55-1.4.55-.55 1.4-.55-1.4-1.4-.55 1.4-.55.55-1.4Z" fill="#fde047"/>`,

    // Amphora
    '🏺': `
        <ellipse cx="16" cy="28.6" rx="7.6" ry="1.5" fill="#431407" opacity="0.22"/>
        <path d="M11.6 10.6C7.8 9.2 5.4 11.4 5.7 15c.2 2.5 1.8 4.4 4.2 4.9l.5-2.1c-1.5-.4-2.4-1.5-2.5-2.9-.1-1.7.9-2.7 2.9-2.1l.8-2.2Z" fill="#7c2d12"/>
        <path d="M11.8 10.9c-3.2-1.2-5.3.7-5.1 3.9.2 2.1 1.5 3.7 3.4 4.2l.3-1.4c-1.4-.4-2.2-1.4-2.3-2.8-.1-1.9 1.1-3.1 3.1-2.4l.6-1.5Z" fill="#ea580c"/>
        <path d="M20.4 10.6c3.8-1.4 6.2.8 5.9 4.4-.2 2.5-1.8 4.4-4.2 4.9l-.5-2.1c1.5-.4 2.4-1.5 2.5-2.9.1-1.7-.9-2.7-2.9-2.1l-.8-2.2Z" fill="#7c2d12"/>
        <path d="M20.2 10.9c3.2-1.2 5.3.7 5.1 3.9-.2 2.1-1.5 3.7-3.4 4.2l-.3-1.4c1.4-.4 2.2-1.4 2.3-2.8.1-1.9-1.1-3.1-3.1-2.4l-.6-1.5Z" fill="#c2410c"/>
        <path d="M11.8 25.8h8.4l1.1 2.4c.1.3-.1.6-.5.6h-9.6c-.4 0-.6-.3-.5-.6l1.1-2.4Z" fill="#7c2d12"/>
        <path d="M12.2 26.2h7.6l.8 1.9h-9.2l.8-1.9Z" fill="#ea580c"/>
        <path d="M12.6 8.2h6.8v4.6c3.6 2.1 5.4 5.4 4.9 9-.5 3.3-3.1 5.4-8.3 5.4s-7.8-2.1-8.3-5.4c-.5-3.6 1.3-6.9 4.9-9V8.2Z" fill="#7c2d12"/>
        <path d="M13.2 8.4h5.6v4.8c3.4 1.9 5.1 4.9 4.7 8.4-.4 2.9-2.8 4.8-7.5 4.8s-7.1-1.9-7.5-4.8c-.4-3.5 1.3-6.5 4.7-8.4V8.4Z" fill="#ea580c"/>
        <path d="M13.2 8.4H16v18c-4.7 0-7.1-1.9-7.5-4.8-.4-3.5 1.3-6.5 4.7-8.4V8.4Z" fill="#f97316"/>
        <path d="M8.7 19c1.2-.5 2.7-.8 4.3-.9l10.2.1c.2 1.2.1 2.4-.2 3.5-2.2.8-4.5 1.1-7 1.1s-4.9-.3-7.1-1.1c-.4-.9-.4-1.8-.2-2.7Z" fill="#431407"/>
        <path d="M9.1 19.6l1.7 1.6 1.8-1.6 1.7 1.6 1.7-1.6 1.7 1.6 1.8-1.6 1.7 1.6 1.7-1.6" stroke="#fde68a" stroke-width="1.25" stroke-linejoin="round" fill="none"/>
        <path d="M13.2 10.6h5.6v1.6h-5.6z" fill="#431407"/>
        <path d="M11.6 13.8c-1.5 1.6-2.4 3.4-2.5 5.4" stroke="#fdba74" stroke-width="1.4" stroke-linecap="round" fill="none" opacity="0.72"/>
        <path d="M10.4 6.6c0-.8.7-1.4 1.5-1.4h8.2c.8 0 1.5.6 1.5 1.4v.6c0 .8-.7 1.4-1.5 1.4h-8.2c-.8 0-1.5-.6-1.5-1.4v-.6Z" fill="#7c2d12"/>
        <path d="M10.8 6.4c0-.6.6-1 1.2-1h8c.6 0 1.2.4 1.2 1v.4c0 .6-.6 1-1.2 1h-8c-.6 0-1.2-.4-1.2-1v-.4Z" fill="#fb923c"/>
        <ellipse cx="16" cy="5.6" rx="4.4" ry="0.9" fill="#431407"/>`,

    // Hourglass
    '⏳': `
        <ellipse cx="16" cy="28.6" rx="8.6" ry="1.5" fill="#451a03" opacity="0.22"/>
        <rect x="8.6" y="6.2" width="1.8" height="19.6" rx="0.9" fill="#92400e"/>
        <rect x="21.6" y="6.2" width="1.8" height="19.6" rx="0.9" fill="#92400e"/>
        <rect x="9" y="6.6" width="0.8" height="18.8" rx="0.4" fill="#fbbf24"/>
        <rect x="22" y="6.6" width="0.8" height="18.8" rx="0.4" fill="#d97706"/>
        <path d="M10.2 6.8h11.6v1.8c0 3.7-2.4 6.3-4.6 7.4 2.2 1.1 4.6 3.7 4.6 7.4v1.8H10.2v-1.8c0-3.7 2.4-6.3 4.6-7.4-2.2-1.1-4.6-3.7-4.6-7.4V6.8Z" fill="#7dd3fc"/>
        <path d="M11 7h10v1.5c0 3.3-2.2 5.7-4.3 6.9a.7.7 0 0 0 0 1.2c2.1 1.2 4.3 3.6 4.3 6.9V25H11v-1.5c0-3.3 2.2-5.7 4.3-6.9a.7.7 0 0 0 0-1.2C13.2 14.2 11 11.8 11 8.5V7Z" fill="#e0f2fe"/>
        <path d="M11.6 10.6c1.8-.8 3.2-.6 4.4-.6s2.6-.2 4.4.6c-.7 2.4-2.3 3.9-4.4 4.7-2.1-.8-3.7-2.3-4.4-4.7Z" fill="#f59e0b"/>
        <path d="M11.6 10.6c1.8-.8 3.2-.6 4.4-.6v5.3c-2.1-.8-3.7-2.3-4.4-4.7Z" fill="#fde047"/>
        <ellipse cx="16" cy="10.5" rx="4.2" ry="0.85" fill="#fef08a"/>
        <path d="M16 15.2v6.6" stroke="#f59e0b" stroke-width="1.25" stroke-linecap="round"/>
        <path d="M11.6 24.8c.5-2.6 2.2-4.6 4.4-4.6s3.9 2 4.4 4.6h-8.8Z" fill="#d97706"/>
        <path d="M11.6 24.8c.5-2.6 2.2-4.6 4.4-4.6v4.6h-4.4Z" fill="#fbbf24"/>
        <path d="M12.6 8.4c0 1.9.7 3.5 1.8 4.6" stroke="#ffffff" stroke-width="1.1" stroke-linecap="round" fill="none" opacity="0.9"/>
        <path d="M12.5 22.8c.3-1.6 1-2.8 1.9-3.6" stroke="#ffffff" stroke-width="1.05" stroke-linecap="round" fill="none" opacity="0.88"/>
        <rect x="6.6" y="3.8" width="18.8" height="3.2" rx="1.4" fill="#78350f"/>
        <rect x="7.2" y="4.2" width="17.6" height="2.1" rx="0.9" fill="#d97706"/>
        <rect x="8.2" y="4.4" width="12.6" height="0.8" rx="0.4" fill="#fde047"/>
        <rect x="6.6" y="25" width="18.8" height="3.2" rx="1.4" fill="#78350f"/>
        <rect x="7.2" y="25.4" width="17.6" height="2.1" rx="0.9" fill="#b45309"/>
        <rect x="8.2" y="25.6" width="12.6" height="0.8" rx="0.4" fill="#fbbf24"/>`,

    // Mantel Clock
    '🕰️': `
        <ellipse cx="16" cy="28.6" rx="10.8" ry="1.5" fill="#451a03" opacity="0.22"/>
        <rect x="7.4" y="25.8" width="4.4" height="2.4" rx="1" fill="#451a03"/>
        <rect x="20.2" y="25.8" width="4.4" height="2.4" rx="1" fill="#451a03"/>
        <path d="M6.4 25.4v-9.8c0-6.2 4.3-10.8 9.6-10.8s9.6 4.6 9.6 10.8v9.8H6.4Z" fill="#451a03"/>
        <path d="M7.2 24.8v-9.1c0-5.7 3.9-10 8.8-10s8.8 4.3 8.8 10v9.1H7.2Z" fill="#92400e"/>
        <path d="M7.2 24.8v-9.1c0-5.7 3.9-10 8.8-10v19.1H7.2Z" fill="#b45309"/>
        <path d="M8.8 15.6c0-4.4 2.8-8.1 6.7-8.7" stroke="#f59e0b" stroke-width="1.2" stroke-linecap="round" fill="none" opacity="0.58"/>
        <rect x="4.6" y="23.8" width="22.8" height="3" rx="1.2" fill="#451a03"/>
        <rect x="5.2" y="24.2" width="21.6" height="1.9" rx="0.8" fill="#78350f"/>
        <rect x="6.4" y="24.4" width="14.2" height="0.7" rx="0.35" fill="#d97706"/>
        <circle cx="16" cy="4.2" r="2.1" fill="#92400e"/>
        <circle cx="15.8" cy="3.9" r="1.4" fill="#fde047"/>
        <circle cx="16" cy="15.6" r="7.4" fill="#92400e"/>
        <circle cx="16" cy="15.4" r="6.8" fill="#fbbf24"/>
        <circle cx="16" cy="15.4" r="5.6" fill="#fffdf4"/>
        <path d="M16 10.6v1.1M16 19.1v1.1M11.2 15.4h1.1M19.7 15.4h1.1" stroke="#78350f" stroke-width="1.15" stroke-linecap="round"/>
        <path d="M16 15.4l-2.6-2.4" stroke="#1e293b" stroke-width="1.45" stroke-linecap="round"/>
        <path d="M16 15.4l2.9-1.9" stroke="#be123c" stroke-width="1.2" stroke-linecap="round"/>
        <circle cx="16" cy="15.4" r="1.1" fill="#b45309"/>
        <circle cx="16" cy="15.4" r="0.5" fill="#fef08a"/>
        <rect x="13.4" y="21.6" width="5.2" height="2.4" rx="0.8" fill="#451a03"/>
        <circle cx="16" cy="22.8" r="0.95" fill="#fde047"/>`,

    // Snow Mountain
    '🏔️': `
        <path d="M3 25.8c0-9.6 6-16.8 13-16.8s13 7.2 13 16.8H3Z" fill="#bae6fd" opacity="0.55"/>
        <path d="M2.6 26.2L11.6 10l4.6 7.8 4.9-9.8 8.3 18.2H2.6Z" fill="#1e3a8a"/>
        <path d="M2.6 26.2L11.6 10l2.8 16.2H2.6Z" fill="#475569"/>
        <path d="M11.6 10l4.6 7.8-1.8 8.4H2.6L11.6 10Z" fill="#334155"/>
        <path d="M11.6 10L6.9 18.5l2.7-1.4 1.6 2 1.8-1.9 1.9 1.2L11.6 10Z" fill="#bae6fd"/>
        <path d="M11.6 10L6.9 18.5l2.7-1.4 1.6 2 .4-9.1Z" fill="#ffffff"/>
        <path d="M10.8 26.2L21.1 7.6l8.3 18.6H10.8Z" fill="#1e293b"/>
        <path d="M10.8 26.2L21.1 7.6l1.3 18.6H10.8Z" fill="#64748b"/>
        <path d="M21.1 7.6l8.3 18.6h-7L21.1 7.6Z" fill="#334155"/>
        <path d="M21.1 7.6l-4.5 8.3 2.5-1.4 1.7 2.4 1.9-2.2 2.4 1.3-4-8.4Z" fill="#bae6fd"/>
        <path d="M21.1 7.6l-4.5 8.3 2.5-1.4 1.7 2.4.3-9.3Z" fill="#ffffff"/>
        <path d="M2.4 25.8c0-.9.8-1.5 1.7-1.5h23.8c.9 0 1.7.6 1.7 1.5s-.8 1.5-1.7 1.5H4.1c-.9 0-1.7-.6-1.7-1.5Z" fill="#0f766e"/>
        <path d="M3.2 25.3c0-.5.5-.9 1.1-.9h23.4c.6 0 1.1.4 1.1.9s-.5.9-1.1.9H4.3c-.6 0-1.1-.4-1.1-.9Z" fill="#10b981"/>`,

    // Mountain
    '⛰️': `
        <path d="M2.8 26.2L12.6 8.4l5.2 9.4 4.1-6.2 7.3 14.6H2.8Z" fill="#334155"/>
        <path d="M2.8 26.2L12.6 8.4l1.8 17.8H2.8Z" fill="#94a3b8"/>
        <path d="M12.6 8.4l5.2 9.4-3.4 8.4H12.6V8.4Z" fill="#475569"/>
        <path d="M12.6 8.4l-4.2 7.7 2.4-1.2 1.8 1.8 1.9-1.6 1.9 1.1-3.8-7.8Z" fill="#cbd5e1"/>
        <path d="M12.6 8.4l-4.2 7.7 2.4-1.2 1.8 1.8V8.4Z" fill="#f8fafc"/>
        <path d="M13.8 26.2l8.1-14.6 7.3 14.6H13.8Z" fill="#1e293b"/>
        <path d="M13.8 26.2l8.1-14.6.4 14.6h-8.5Z" fill="#64748b"/>
        <path d="M2.2 26.2c3.2-4.4 7.6-5.6 11.4-2.8 3.9-2.8 8.8-2.2 16.2 2.8H2.2Z" fill="#047857"/>
        <path d="M2.2 26.2c3.2-4.4 7.6-5.6 11.4-2.8-1.4 1.2-2.8 2-4.4 2.8H2.2Z" fill="#10b981"/>
        <path d="M13.6 23.4c2.8-2 6.2-2.1 10.6.1l-2.6 2.7H9.2l4.4-2.8Z" fill="#34d399"/>
        <path d="M12.6 8.4V4.8" stroke="#78350f" stroke-width="1.2" stroke-linecap="round"/>
        <path d="M12.6 4.8l4.1 1.4-4.1 1.4V4.8Z" fill="#e11d48"/>
        <path d="M12.6 4.8l2.8 1-2.8.8V4.8Z" fill="#fb7185"/>`,

    // Camping
    '🏕️': `
        <path d="M3.2 21.8C3.2 13 8.9 6.2 16 6.2S28.8 13 28.8 21.8H3.2Z" fill="#bae6fd" opacity="0.65"/>
        <circle cx="22.8" cy="10.4" r="2.2" fill="#fde047"/>
        <path d="M8.6 12l-3.4 6.2h6.8L8.6 12Z" fill="#065f46"/>
        <path d="M8.6 12l-3.4 6.2h3.4V12Z" fill="#10b981"/>
        <path d="M8.6 15.8L4.4 22.8h8.4l-4.2-7Z" fill="#047857"/>
        <path d="M8.6 15.8l-4.2 7h4.2v-7Z" fill="#34d399"/>
        <path d="M24.2 13.8l-2.9 5.4h5.8l-2.9-5.4Z" fill="#065f46"/>
        <path d="M24.2 17l-3.4 5.8h6.8L24.2 17Z" fill="#047857"/>
        <ellipse cx="16" cy="24.2" rx="13.2" ry="4.4" fill="#047857"/>
        <path d="M3.6 24.1c2.4-2.8 7.1-4.1 12.4-4.1 5.3 0 10 1.3 12.4 4.1-3.2 2-7.6 3.1-12.4 3.1s-9.2-1.1-12.4-3.1Z" fill="#10b981"/>
        <path d="M10.4 23.6l5.6-10.2 5.6 10.2H10.4Z" fill="#9a3412"/>
        <path d="M10.4 23.6l5.6-10.2v10.2h-5.6Z" fill="#f97316"/>
        <path d="M16 13.4l5.6 10.2H16V13.4Z" fill="#ea580c"/>
        <path d="M13.6 23.6l2.4-5.4 2.4 5.4h-4.8Z" fill="#1e293b"/>
        <path d="M14.7 23.6l1.3-3 1.3 3h-2.6Z" fill="#fde047"/>
        <path d="M20.4 26.8l4.4-1.4M20.4 25.4l4.4 1.4" stroke="#78350f" stroke-width="1.35" stroke-linecap="round"/>
        <path d="M22.6 21.8c1.6 1.5 2 3.1.8 4-.8.6-2 .6-2.4-.2-.4-.8.2-1.8.8-2.4.1.6.4 1 .8 1.2-.2-.9-.1-1.8 0-2.6Z" fill="#f97316"/>
        <path d="M22.5 23.6c.6.7.8 1.5.2 1.9-.5.3-1.1.1-1.2-.4.3-.6.7-1.1 1-1.5Z" fill="#fde047"/>`,

    // Tent
    '⛺': `
        <ellipse cx="16" cy="26.2" rx="13.2" ry="3.2" fill="#047857"/>
        <ellipse cx="16" cy="25.6" rx="11.8" ry="2.4" fill="#10b981"/>
        <path d="M16 5.6L13.8 8.4M16 5.6l2.2 2.8" stroke="#78350f" stroke-width="1.8" stroke-linecap="round"/>
        <path d="M4.2 25.6L16 7.4l11.8 18.2H4.2Z" fill="#9a3412"/>
        <path d="M5.1 25.2L16 8.2v17H5.1Z" fill="#f97316"/>
        <path d="M16 8.2l10.9 17H16v-17Z" fill="#ea580c"/>
        <path d="M5.1 25.2L16 8.2l-3.4 17H5.1Z" fill="#fb923c"/>
        <path d="M16 8.2l-10.9 17M16 8.2l10.9 17" stroke="#fed7aa" stroke-width="1.1" stroke-linecap="round"/>
        <path d="M12 25.2L16 14.8l4 10.4h-8Z" fill="#1e293b"/>
        <path d="M13.6 25.2L16 18.8l2.4 6.4h-4.8Z" fill="#f59e0b" opacity="0.88"/>
        <path d="M14.5 25.2l1.5-4 1.5 4h-3Z" fill="#fef08a"/>
        <path d="M16 14.8l-4 10.4-1.8-.9 5.8-9.5Z" fill="#c2410c"/>
        <path d="M16 14.8l4 10.4 1.8-.9-5.8-9.5Z" fill="#9a3412"/>
        <path d="M4.2 25.6H27.8" stroke="#065f46" stroke-width="1.3" stroke-linecap="round"/>`,

    // Moai
    '🗿': `
        <ellipse cx="16" cy="28.6" rx="10.2" ry="1.6" fill="#0f172a" opacity="0.22"/>
        <path d="M10.2 13.6c-1.8.1-2.5 1.7-2.2 4.4.2 1.9 1.2 3.1 2.7 3l-.5-7.4Z" fill="#334155"/>
        <path d="M21.8 13.6c1.8.1 2.5 1.7 2.2 4.4-.2 1.9-1.2 3.1-2.7 3l.5-7.4Z" fill="#1e293b"/>
        <path d="M8.6 27.6L11.4 6.2c.2-1.4 1.3-2.4 2.7-2.4h3.8c1.4 0 2.5 1 2.7 2.4l2.8 21.4H8.6Z" fill="#334155"/>
        <path d="M9.4 27.2L12 6.8c.2-1.2 1.1-2.2 2.3-2.2h3.4c1.2 0 2.1 1 2.3 2.2l2.6 20.4H9.4Z" fill="#64748b"/>
        <path d="M9.4 27.2L12 6.8c.2-1.2 1.1-2.2 2.3-2.2H16v22.6H9.4Z" fill="#94a3b8"/>
        <path d="M11 9.6h10l-.2 2.4c-1.5-.6-3.1-.9-4.8-.9s-3.3.3-4.8.9l-.2-2.4Z" fill="#cbd5e1"/>
        <path d="M11.2 11.8c1.4-.5 3-.8 4.8-.8s3.4.3 4.8.8l-.2 2.5c-1.4-.7-3-.9-4.6-.9s-3.2.2-4.6.9l-.2-2.5Z" fill="#1e293b"/>
        <path d="M16 11l-2.4 8.8h4.8L16 11Z" fill="#475569"/>
        <path d="M16 11l-2.4 8.8H16V11Z" fill="#cbd5e1"/>
        <path d="M11.8 22h8.4c.5 0 .8.6.5 1.1-.8 1.2-2.6 1.7-4.7 1.7s-3.9-.5-4.7-1.7c-.3-.5 0-1.1.5-1.1Z" fill="#334155"/>
        <path d="M12.4 22.8c2.3.5 4.9.5 7.2 0" stroke="#94a3b8" stroke-width="0.95" stroke-linecap="round" fill="none"/>
        <ellipse cx="13.4" cy="13.4" rx="1.15" ry="0.65" fill="#0f172a"/>
        <ellipse cx="18.6" cy="13.4" rx="1.15" ry="0.65" fill="#0f172a"/>
        <path d="M7.6 27.6c1.2-1.7 2.7-1.9 4-.3 1.5-1.2 2.9-1 4 .2 1.6-1.3 3.4-1.2 4.8 0 1-.9 2.3-.8 3.3.1H7.6Z" fill="#15803d"/>
        <path d="M8.8 27.6c.9-1.1 1.9-1.1 2.8-.1 1.1-.8 2.2-.7 3 .1H8.8Z" fill="#4ade80"/>`,

    // Pirate Flag
    '🏴‍☠️': `
        <ellipse cx="7.4" cy="28.6" rx="3.4" ry="1" fill="#0f172a" opacity="0.24"/>
        <path d="M8.6 6.2c4.4-1.8 8.8 1.6 13.6-.2 2.4-.9 4.2-.8 5.8.2v12.8c-1.8-.9-3.9-.8-6.4.2-4.6 1.8-8.8-1.5-13 .2V6.2Z" fill="#475569"/>
        <path d="M9.2 6.9c4.2-1.6 8.5 1.5 13-.2 2.1-.8 3.8-.8 5.1 0v11.3c-1.6-.7-3.4-.6-5.5.2-4.4 1.7-8.4-1.3-12.6.2V6.9Z" fill="#1e293b"/>
        <path d="M9.2 6.9c4.2-1.6 8.5 1.5 13-.2v11.3c-4.4 1.7-8.4-1.3-12.6.2V6.9Z" fill="#0f172a" opacity="0.55"/>
        <path d="M10.4 7.8c3.6-1.2 7.2 1.1 11.2.1" stroke="#64748b" stroke-width="0.95" stroke-linecap="round" fill="none" opacity="0.72"/>
        <path d="M14.2 13.2l8 4.4M22.2 13.2l-8 4.4" stroke="#f1f5f9" stroke-width="1.65" stroke-linecap="round"/>
        <circle cx="14.2" cy="13.2" r="0.95" fill="#f1f5f9"/>
        <circle cx="22.2" cy="13.2" r="0.95" fill="#f1f5f9"/>
        <circle cx="14.2" cy="17.6" r="0.95" fill="#f1f5f9"/>
        <circle cx="22.2" cy="17.6" r="0.95" fill="#f1f5f9"/>
        <path d="M18.2 8.9c-2 0-3.5 1.4-3.5 3.1 0 1.2.7 2.2 1.7 2.7v1.1c0 .4.3.7.7.7h2.2c.4 0 .7-.3.7-.7v-1.1c1-.5 1.7-1.5 1.7-2.7 0-1.7-1.5-3.1-3.5-3.1Z" fill="#f8fafc"/>
        <circle cx="17" cy="12" r="0.95" fill="#0f172a"/>
        <circle cx="19.4" cy="12" r="0.95" fill="#0f172a"/>
        <path d="M18.2 13.1l-.5.9h1l-.5-.9Z" fill="#0f172a"/>
        <path d="M17.3 15.1v.9M18.2 15.1v.9M19.1 15.1v.9" stroke="#334155" stroke-width="0.65" stroke-linecap="round"/>
        <rect x="6" y="4.8" width="2.8" height="23.6" rx="1.2" fill="#451a03"/>
        <rect x="6.5" y="5.1" width="1.2" height="23" rx="0.6" fill="#d97706"/>
        <circle cx="7.4" cy="4.2" r="2.1" fill="#92400e"/>
        <circle cx="7.1" cy="3.9" r="1.35" fill="#fde047"/>`,

    // Canoe
    '🛶': `
        <path d="M2.6 25.4c3.4-2.2 6.8-2.3 10.2-.4 3.4-2.1 7.2-2.1 10.6 0 2.1-1.3 4.3-1.4 6-.2-2.3 2.5-6.7 3.6-13.4 3.6s-11.1-1.1-13.4-3Z" fill="#38bdf8"/>
        <path d="M11.8 18.2l11.2-11.2" stroke="#451a03" stroke-width="2.4" stroke-linecap="round"/>
        <path d="M11.8 18.2l11.2-11.2" stroke="#d99a62" stroke-width="1" stroke-linecap="round"/>
        <path d="M20.6 6.8c1.8-2.1 4.4-2.9 5.6-1.7 1.2 1.2.4 3.8-1.7 5.6l-3.9-3.9Z" fill="#78350f"/>
        <path d="M21.4 7c1.4-1.5 3.3-2.1 4.2-1.2.9.9.3 2.8-1.2 4.2l-3-3Z" fill="#f59e0b"/>
        <path d="M21.8 6.8c1-1 2.2-1.4 2.9-1-.8.6-1.8 1.4-2.6 2.3l-.3-1.3Z" fill="#fde68a"/>
        <path d="M3.2 17.6c3.6 6.4 9.2 8.2 15.8 6.4 4.8-1.3 8.2-4.6 10.2-10.2-1.8 1.6-4.2 2.6-6.9 3.4-6.4 1.9-12.7 1.8-19.1.4Z" fill="#78350f"/>
        <path d="M4.1 17.8c3.6 5.6 8.9 7.2 14.9 5.5 4.2-1.2 7.2-3.9 9.1-8.4-2 1.4-4.5 2.4-7.1 3.1-5.8 1.7-11.5 1.5-16.9-.2Z" fill="#b45309"/>
        <path d="M4.6 18c2.8 4 6.6 5.5 11 4.9-4.1-.3-7.6-1.8-11-4.9Z" fill="#f59e0b"/>
        <path d="M3.2 17.6c5.8 1.6 12.1 1.4 19.1-.8 2.6-.8 4.9-1.9 6.9-3.4-.9-.8-2.2-1-3.8-.5-5.6 1.7-12.4 3.1-18.8 3.2-1.5 0-2.7.5-3.4 1.5Z" fill="#451a03"/>
        <path d="M3.8 17.2c5.9 1.6 12.2 1.4 18.8-.8 2.2-.7 4.1-1.6 5.7-2.6" stroke="#fde68a" stroke-width="1.35" stroke-linecap="round" fill="none"/>
        <path d="M10.4 16.5l1.4 2.2M18.6 15.1l1.2 2.1" stroke="#fde68a" stroke-width="1.4" stroke-linecap="round"/>
        <path d="M4.6 24.4c2.4-1.2 5.1-1.1 7.6.3M15.6 24.4c2.6-1.2 5.4-1.1 7.9.3" stroke="#e0f2fe" stroke-width="1.3" stroke-linecap="round" fill="none"/>`,

    // Sailboat
    '⛵': `
        <path d="M2.6 25.4c3.4-2.2 7-2.2 10.6-.2 3.3-2.1 7.1-2.1 10.4 0 2-1.2 4.1-1.3 5.8-.2-2.2 2.6-6.6 3.7-13.4 3.7s-11.2-1.1-13.4-3.3Z" fill="#38bdf8"/>
        <path d="M15.8 4.4v18.4" stroke="#78350f" stroke-width="1.8" stroke-linecap="round"/>
        <path d="M15.8 4.2l5 1.7-5 1.6V4.2Z" fill="#e11d48"/>
        <path d="M15.8 4.2l3.4 1.1-3.4 1V4.2Z" fill="#fb7185"/>
        <path d="M14.8 7.8C9.8 11.4 6.6 15.8 6 20.6h8.8V7.8Z" fill="#cbd5e1"/>
        <path d="M14.3 8.8c-4.2 3.1-6.9 6.9-7.5 11.1h7.5V8.8Z" fill="#f8fafc"/>
        <path d="M17 8.4c5 2.4 8.2 6.8 8.8 12.2H17V8.4Z" fill="#cbd5e1"/>
        <path d="M17.5 9.6c3.9 2.1 6.5 5.8 7.3 10.3h-7.3V9.6Z" fill="#ffffff"/>
        <path d="M17.5 9.6c2.5 1.3 4.6 3.5 5.9 6.3-1.9-1.9-3.9-3.2-5.9-3.9V9.6Z" fill="#e0f2fe" opacity="0.8"/>
        <path d="M4.6 21.6h22.8l-3.1 4.4H7.7l-3.1-4.4Z" fill="#78350f"/>
        <path d="M5.4 22.1h21.2l-1 1.4H6.4l-1-1.4Z" fill="#e11d48"/>
        <path d="M6.4 23.5h19.2l-1.3 1.9H7.7l-1.3-1.9Z" fill="#b45309"/>
        <path d="M4.2 25.1c2.7-1.4 5.6-1.3 8.2.3M15.2 25.1c2.7-1.4 5.7-1.3 8.2.3" stroke="#e0f2fe" stroke-width="1.35" stroke-linecap="round" fill="none"/>`,

    // Locomotive
    '🚂': `
        <circle cx="25.6" cy="5.8" r="1.45" fill="#cbd5e1"/>
        <circle cx="25.6" cy="5.6" r="1" fill="#ffffff"/>
        <path d="M21.2 6.2c-1.8-.4-2.5-2.1-1.4-3.3 1-1.1 2.7-1 3.7 0 1.4-.9 3.6-.1 3.7 1.6.1 1.5-1.2 2.4-2.7 2-.9.6-2.4.5-3.3-.3Z" fill="#cbd5e1"/>
        <path d="M21.6 5.7c-1.3-.3-1.8-1.5-1-2.4.7-.8 2-.8 2.8 0 1-.7 2.6-.1 2.7 1.2.1 1-.9 1.7-2 1.4-.7.4-1.8.3-2.5-.2Z" fill="#ffffff"/>
        <path d="M23 11.4l1.2-3.8h3.6l1.2 3.8H23Z" fill="#1e293b"/>
        <rect x="22.4" y="6.8" width="7.2" height="1.8" rx="0.8" fill="#334155"/>
        <path d="M12.2 11.2h15.2v9.6H12.2v-9.6Z" fill="#1e3a8a"/>
        <path d="M12.2 11.2h15.2v4.6H12.2v-4.6Z" fill="#2563eb"/>
        <path d="M12.2 11.2h15.2v1.8H12.2v-1.8Z" fill="#60a5fa" opacity="0.65"/>
        <rect x="15.8" y="9.8" width="3.8" height="2" rx="0.9" fill="#f59e0b"/>
        <rect x="16.2" y="10" width="2" height="1.4" rx="0.6" fill="#fde047"/>
        <rect x="4" y="7.6" width="9.2" height="13.2" rx="1" fill="#9f1239"/>
        <rect x="4.6" y="8.2" width="8" height="12" rx="0.6" fill="#e11d48"/>
        <rect x="3" y="6.2" width="11.2" height="2.4" rx="1" fill="#be123c"/>
        <rect x="3.5" y="6.4" width="9.8" height="1" rx="0.5" fill="#fb7185"/>
        <rect x="6.2" y="10.2" width="4.8" height="4.4" rx="0.8" fill="#0ea5e9"/>
        <path d="M6.8 10.8h2.6l-1.8 3.2H6.8v-3.2Z" fill="#e0f2fe" opacity="0.72"/>
        <path d="M26.6 15.8h2.4l1.2 4.8h-3.6v-4.8Z" fill="#be123c"/>
        <circle cx="27.8" cy="14" r="1.7" fill="#f59e0b"/>
        <circle cx="27.9" cy="14" r="1.05" fill="#fef08a"/>
        <rect x="3.6" y="19.6" width="25.2" height="2.6" rx="1" fill="#9f1239"/>
        <circle cx="8.6" cy="24.2" r="4.1" fill="#0f172a"/>
        <circle cx="8.6" cy="24.2" r="2.6" fill="#f59e0b"/>
        <circle cx="8.6" cy="24.2" r="1.3" fill="#fde047"/>
        <circle cx="17.2" cy="24.8" r="3.4" fill="#0f172a"/>
        <circle cx="17.2" cy="24.8" r="2" fill="#f59e0b"/>
        <circle cx="17.2" cy="24.8" r="1" fill="#fde047"/>
        <circle cx="24.4" cy="24.8" r="3.4" fill="#0f172a"/>
        <circle cx="24.4" cy="24.8" r="2" fill="#f59e0b"/>
        <circle cx="24.4" cy="24.8" r="1" fill="#fde047"/>
        <path d="M8.6 24.4h15.8" stroke="#cbd5e1" stroke-width="1.3" stroke-linecap="round"/>`,

    // Backpack
    '🎒': `
        <ellipse cx="16" cy="28.6" rx="9.4" ry="1.5" fill="#431407" opacity="0.22"/>
        <path d="M12.6 7.8V5.6c0-1.6 1.5-2.6 3.4-2.6s3.4 1 3.4 2.6v2.2h-2.1V5.8c0-.6-.5-1-1.3-1s-1.3.4-1.3 1v2h-2.1Z" fill="#1e3a8a"/>
        <rect x="4.6" y="13.8" width="3.8" height="10.2" rx="1.8" fill="#1e3a8a"/>
        <rect x="23.6" y="13.8" width="3.8" height="10.2" rx="1.8" fill="#1e3a8a"/>
        <path d="M7.2 13.8c0-4.9 3.6-7.8 8.8-7.8s8.8 2.9 8.8 7.8v10.6c0 2.2-1.6 3.8-3.8 3.8H11c-2.2 0-3.8-1.6-3.8-3.8V13.8Z" fill="#9a3412"/>
        <path d="M8.1 13.8c0-4.4 3.2-7 7.9-7s7.9 2.6 7.9 7v10.4c0 1.7-1.2 3-3 3H11.1c-1.8 0-3-1.3-3-3V13.8Z" fill="#ea580c"/>
        <path d="M8.1 13.8c0-4.4 3.2-7 7.9-7v20.4h-4.9c-1.8 0-3-1.3-3-3V13.8Z" fill="#f97316"/>
        <path d="M7.4 13.4c0-4.3 3.7-6.9 8.6-6.9s8.6 2.6 8.6 6.9c0 1.8-1.4 3-3.4 3H10.8c-2 0-3.4-1.2-3.4-3Z" fill="#1e3a8a"/>
        <path d="M8.2 13c0-3.6 3.3-5.8 7.8-5.8s7.8 2.2 7.8 5.8c0 1.3-1.1 2.2-2.6 2.2H10.8c-1.5 0-2.6-.9-2.6-2.2Z" fill="#2563eb"/>
        <path d="M10.4 9.6c1.6-1 3.5-1.5 5.6-1.5s4 .5 5.6 1.5" stroke="#93c5fd" stroke-width="1.2" stroke-linecap="round" fill="none" opacity="0.65"/>
        <rect x="10.4" y="13.2" width="2.4" height="5.2" rx="1" fill="#78350f"/>
        <rect x="19.2" y="13.2" width="2.4" height="5.2" rx="1" fill="#78350f"/>
        <rect x="10.1" y="15.2" width="3" height="2.4" rx="0.7" fill="#f59e0b"/>
        <rect x="18.9" y="15.2" width="3" height="2.4" rx="0.7" fill="#f59e0b"/>
        <rect x="10.5" y="15.6" width="2.2" height="1.1" rx="0.4" fill="#fef08a"/>
        <rect x="19.3" y="15.6" width="2.2" height="1.1" rx="0.4" fill="#fde047"/>
        <rect x="10.4" y="19.6" width="11.2" height="6.2" rx="2" fill="#9a3412"/>
        <rect x="11" y="20.1" width="10" height="5" rx="1.6" fill="#fb923c"/>
        <path d="M12.2 21.8h7.6" stroke="#fff7ed" stroke-width="1" stroke-linecap="round" opacity="0.8"/>`,

    // Parachute
    '🪂': `
        <path d="M4.6 14.4l10.2 9.4M8.8 14.2l6.4 9.6M13.2 14.2l2.3 9.6M18.8 14.2l-2.3 9.6M23.2 14.2l-6.4 9.6M27.4 14.4l-10.2 9.4" stroke="#475569" stroke-width="1.05" stroke-linecap="round"/>
        <path d="M3.4 14.8C3.4 7.7 9 3 16 3s12.6 4.7 12.6 11.8c-1.8-1.4-4-1.5-6.2-.2-2.2-1.4-4.4-1.5-6.4-.2-2-1.3-4.2-1.2-6.4.2-2.2-1.3-4.4-1.2-6.2.2Z" fill="#9f1239"/>
        <path d="M4 14.2C4 7.8 9.2 3.6 16 3.6s12 4.2 12 10.6c-1.7-1.1-3.7-1.2-5.8 0-2.1-1.2-4.2-1.3-6.2 0-2-1.3-4.1-1.2-6.2 0-2.1-1.2-4.1-1.1-5.8 0Z" fill="#e11d48"/>
        <path d="M8.6 14.2C8.6 8.8 11.8 4.4 16 3.6c-2.6 1.5-4.3 5.5-4.5 10.6H8.6Z" fill="#facc15"/>
        <path d="M11.6 14.2C11.8 8.8 13.7 4.4 16 3.6c2.3.8 4.2 5.2 4.4 10.6h-8.8Z" fill="#0ea5e9"/>
        <path d="M16 3.6c-2.3.8-4.2 5.2-4.4 10.6H16V3.6Z" fill="#38bdf8"/>
        <path d="M23.4 14.2c0-5.4-3.2-9.8-7.4-10.6 2.6 1.5 4.3 5.5 4.5 10.6h2.9Z" fill="#facc15"/>
        <path d="M7.6 7.8a9.8 9.8 0 0 1 6.8-3.1" stroke="#fffdf4" stroke-width="1.35" stroke-linecap="round" fill="none" opacity="0.78"/>
        <circle cx="16" cy="23.4" r="2" fill="#0f172a"/>
        <circle cx="16" cy="23.2" r="1.45" fill="#fde6d2"/>
        <rect x="13.6" y="25" width="4.8" height="3.8" rx="1.4" fill="#1e3a8a"/>
        <path d="M14.2 25.4h2.2v3h-2.2z" fill="#38bdf8"/>`,

    // Boomerang
    '🪃': `
        <path d="M7.6 5.8c-1.6.5-2.4 2-1.8 3.6 2.1 5.6 3.5 9.8 4.9 13.6.7 1.9 2.2 3.1 4.1 3.4 4.2.7 8.4 1.3 13 1.9 1.6.2 3-.9 3.2-2.4.2-1.6-.9-3-2.5-3.3-4.6-.9-8.4-1.6-11.2-2.2-1.2-2.9-2.7-6.7-4.7-12-.5-1.6-2.2-3.2-5-2.6Z" fill="#78350f"/>
        <path d="M8.1 6.5c-1.1.3-1.7 1.4-1.2 2.6 2.1 5.6 3.5 9.7 4.8 13.5.6 1.5 1.8 2.5 3.3 2.8 4.1.7 8.2 1.3 12.6 1.9 1.2.2 2.2-.6 2.4-1.8.2-1.2-.6-2.2-1.8-2.5-4.7-.9-8.6-1.7-11.8-2.4-1.3-3.2-2.9-7.1-4.9-12.4-.5-1.2-1.9-2.2-3.4-1.7Z" fill="#f59e0b"/>
        <path d="M8.1 6.5c-1.1.3-1.7 1.4-1.2 2.6 2.1 5.6 3.5 9.7 4.8 13.5.6 1.5 1.8 2.5 3.3 2.8 4.1.7 8.2 1.3 12.6 1.9l.4-1.7c-4.5-.6-8.6-1.2-12.3-1.9-1.1-.2-1.9-.9-2.3-1.9-1.3-3.8-2.7-7.9-4.7-13.4-.2-.7-.4-1.4-.6-1.9Z" fill="#fde68a"/>
        <path d="M7.9 11.4l3.5-1.2M10 16.9l3.6-1.2M18.3 22.1l-.6 3.5M23.4 23l-.6 3.5" stroke="#e11d48" stroke-width="1.6" stroke-linecap="round"/>
        <path d="M8.9 14.2l3.6-1.2M20.8 22.5l-.6 3.5" stroke="#0284c7" stroke-width="1.45" stroke-linecap="round"/>
        <path d="M18 6.8c3.6 1.8 6.4 4.6 8.2 8.2" stroke="#38bdf8" stroke-width="1.35" stroke-linecap="round" stroke-dasharray="2.4 2.2" fill="none"/>
        <path d="M21.4 4.8c2.2 1.3 4 3.1 5.3 5.3" stroke="#bae6fd" stroke-width="1.15" stroke-linecap="round" fill="none" opacity="0.88"/>`,

    // Axe
    '🪓': `
        <path d="M7.2 26.2L22.2 6.8c.6-.8 1.8-.9 2.6-.3.8.6.9 1.8.3 2.6L10.1 28.5c-.7.9-2 1-2.8.3-.8-.7-.8-1.8-.1-2.6Z" fill="#451a03"/>
        <path d="M7.9 26.2L22.5 7.4c.4-.5 1.1-.6 1.6-.2.5.4.6 1.1.2 1.6L9.7 27.6c-.4.5-1.2.6-1.7.2-.5-.4-.5-1.1-.1-1.6Z" fill="#b45309"/>
        <path d="M7.9 26.2L22.5 7.4l.9.7L8.8 26.9l-.9-.7Z" fill="#f6c9a8" opacity="0.72"/>
        <path d="M12.1 20.6l2.4 1.9-2.8 3.6-2.4-1.9 2.8-3.6Z" fill="#9f1239"/>
        <path d="M12.1 20.6l1.1.9-2.8 3.6-1.1-.9 2.8-3.6Z" fill="#fb7185"/>
        <path d="M15.4 6.2c2.8 1.6 6 2.8 9.2 3.2 2.4 2.8 2.8 6.8.8 10.6-3.2-.8-6.4-2.8-8.2-6-1.8-1.4-3.2-2.2-4.4-2.8l2.6-5Z" fill="#334155"/>
        <path d="M15.9 7c2.4 1.4 5.2 2.4 8.2 2.9 1.9 2.3 2.2 5.6.6 8.8-2.6-.7-5.3-2.4-7-5.1-1.6-1.2-2.8-2-3.8-2.6L15.9 7Z" fill="#64748b"/>
        <path d="M15.9 7l7.1 2.7-.8 1.6-7.2-2.8.9-1.5Z" fill="#cbd5e1"/>
        <path d="M24.1 9.9c1.9 2.3 2.2 5.6.6 8.8l-1.9-1.1c1.3-2.4 1.2-4.9-.2-6.9l1.5-.8Z" fill="#f8fafc"/>
        <path d="M20.2 7.2l2.9 2.2" stroke="#92400e" stroke-width="1.3" stroke-linecap="round"/>`,

    // Japanese Castle
    '🏯': `
        <path d="M4.4 27.6l2.4-6.4h18.4l2.4 6.4H4.4Z" fill="#475569"/>
        <path d="M4.4 27.6l2.4-6.4H16v6.4H4.4Z" fill="#64748b"/>
        <path d="M6.4 23.6h4.2M12.4 23.6h3.2M17.2 23.6h4.2M9.2 25.8h4.8M17.8 25.8h4.4" stroke="#94a3b8" stroke-width="0.85" stroke-linecap="round"/>
        <rect x="8.2" y="16.4" width="15.6" height="4.8" fill="#cbd5e1"/>
        <rect x="8.8" y="16.8" width="14.4" height="4" fill="#fffaf0"/>
        <path d="M4 17.6c4.2-1.8 8-3.8 12-4.6 4 .8 7.8 2.8 12 4.6-4.2.5-8.1.4-12 .4s-7.8.1-12-.4Z" fill="#0f766e"/>
        <path d="M5.6 17c3.4-1.4 6.8-3 10.4-3.7v4.1c-3.6 0-7 .1-10.4-.4Z" fill="#2dd4bf"/>
        <rect x="10.4" y="11" width="11.2" height="3.8" fill="#cbd5e1"/>
        <rect x="10.9" y="11.3" width="10.2" height="3.2" fill="#fffaf0"/>
        <path d="M6.8 12.1c3.1-1.5 6.1-3.1 9.2-3.9 3.1.8 6.1 2.4 9.2 3.9-3.1.4-6.1.3-9.2.3s-6.1.1-9.2-.3Z" fill="#0f766e"/>
        <path d="M8.2 11.6c2.6-1.2 5.2-2.5 7.8-3.1v3.4c-2.6 0-5.2.1-7.8-.3Z" fill="#2dd4bf"/>
        <rect x="12.6" y="6.8" width="6.8" height="2.6" fill="#cbd5e1"/>
        <rect x="13" y="7.1" width="6" height="2.1" fill="#fffaf0"/>
        <path d="M10.2 7.8c2-1.2 3.9-2.4 5.8-3.2 1.9.8 3.8 2 5.8 3.2-2 .3-3.9.2-5.8.2s-3.8.1-5.8-.2Z" fill="#0f766e"/>
        <path d="M11.3 7.4c1.6-.9 3.1-1.8 4.7-2.5v2.7c-1.6 0-3.1 0-4.7-.2Z" fill="#5eead4"/>
        <path d="M12.2 4.6l1.3-1.2M19.8 4.6l-1.3-1.2" stroke="#f59e0b" stroke-width="1.35" stroke-linecap="round"/>
        <rect x="14.2" y="17.8" width="3.6" height="3.4" rx="1.6" fill="#7c2d12"/>
        <rect x="10.4" y="18.2" width="2" height="1.6" rx="0.4" fill="#334155"/>
        <rect x="19.6" y="18.2" width="2" height="1.6" rx="0.4" fill="#334155"/>
        <rect x="12.6" y="12.1" width="1.8" height="1.4" rx="0.3" fill="#334155"/>
        <rect x="17.6" y="12.1" width="1.8" height="1.4" rx="0.3" fill="#334155"/>`,

    // Helicopter
    '🚁': `
        <path d="M4.2 6.6h23.6" stroke="#334155" stroke-width="2.5" stroke-linecap="round"/>
        <path d="M5.4 6.1h10.8" stroke="#cbd5e1" stroke-width="1" stroke-linecap="round"/>
        <rect x="14.4" y="6.6" width="3.2" height="4.4" rx="0.8" fill="#1e293b"/>
        <path d="M10.4 23.2v3.2M20.4 23.2v3.2" stroke="#334155" stroke-width="1.6" stroke-linecap="round"/>
        <path d="M7.2 26.4h16.6c1 0 1.8-.5 2.2-1.3" stroke="#1e293b" stroke-width="2" stroke-linecap="round" fill="none"/>
        <path d="M7.8 26h15.2" stroke="#94a3b8" stroke-width="0.7" stroke-linecap="round"/>
        <path d="M20.8 14.6l8.2-1.4v3l-8.2 1.8v-3.4Z" fill="#be123c"/>
        <path d="M27.4 10.6l2.4 1-1.2 6.8-2.2-.8 1-7Z" fill="#9f1239"/>
        <circle cx="28.4" cy="14.4" r="1.8" fill="#cbd5e1"/>
        <path d="M28.4 12.6v3.6M26.6 14.4h3.6" stroke="#334155" stroke-width="0.9" stroke-linecap="round"/>
        <path d="M5.6 19.6c0-5.4 4.2-8.8 10.2-8.8 5.2 0 7.9 2.6 8.2 6.8.2 3.2-2.2 5.8-6.8 5.8H11c-3.4 0-5.4-1.4-5.4-3.8Z" fill="#9f1239"/>
        <path d="M6.4 19.2c0-4.8 3.9-7.8 9.4-7.8 4.7 0 7.1 2.2 7.4 6.1.2 2.8-2 5.1-6 5.1H11c-2.9 0-4.6-1.2-4.6-3.4Z" fill="#e11d48"/>
        <path d="M12.6 11.4c4-.1 6.8 1.5 8.6 4.2H12.6v-4.2Z" fill="#fb7185" opacity="0.68"/>
        <path d="M6.6 17.8c.7-3.4 3.4-5.6 7-5.8v6.2H6.6v-.4Z" fill="#0284c7"/>
        <path d="M7.6 17.2c.6-2.5 2.6-4.2 5.2-4.5v4.5H7.6Z" fill="#38bdf8"/>
        <path d="M8.9 15.6c.7-1.1 1.7-1.9 2.9-2.2" stroke="#e0f2fe" stroke-width="1.2" stroke-linecap="round" fill="none"/>
        <rect x="6.4" y="18.6" width="16.4" height="1.6" rx="0.8" fill="#facc15"/>`,

    // Bicycle
    '🚲': `
        <circle cx="8" cy="21.4" r="5.5" fill="none" stroke="#1e293b" stroke-width="2.5"/>
        <circle cx="8" cy="21.4" r="4.1" fill="none" stroke="#cbd5e1" stroke-width="1"/>
        <circle cx="24" cy="21.4" r="5.5" fill="none" stroke="#1e293b" stroke-width="2.5"/>
        <circle cx="24" cy="21.4" r="4.1" fill="none" stroke="#cbd5e1" stroke-width="1"/>
        <path d="M8 21.4l5.4-8.8h8.6M13.4 12.6l2.4 8.8H8M15.8 21.4l6.2-8.8 2 8.8" fill="none" stroke="#0f766e" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>
        <path d="M13.4 12.6h8.6M13.4 12.6l-5.4 8.8M15.8 21.4l6.2-8.8" fill="none" stroke="#2dd4bf" stroke-width="0.95" stroke-linecap="round"/>
        <path d="M13.4 12.6l-1.2-3.4M22 12.6l-1-4.2" stroke="#64748b" stroke-width="1.7" stroke-linecap="round"/>
        <path d="M9.6 8.8h4.6c.7 0 1 .7.5 1.1-.6.5-1.5.7-2.6.7-1.6 0-2.8-.6-2.8-1.2 0-.3.1-.6.3-.6Z" fill="#78350f"/>
        <path d="M10.1 9.1h3.2" stroke="#f59e0b" stroke-width="0.8" stroke-linecap="round"/>
        <path d="M19.2 8.4h4.2c1.1 0 1.8.8 1.5 1.9" fill="none" stroke="#334155" stroke-width="1.8" stroke-linecap="round"/>
        <circle cx="8" cy="21.4" r="1.4" fill="#f59e0b"/>
        <circle cx="24" cy="21.4" r="1.4" fill="#f59e0b"/>
        <circle cx="15.8" cy="21.4" r="2.1" fill="#334155"/>
        <circle cx="15.8" cy="21.4" r="1.1" fill="#fde047"/>`,

    // Helmet
    '🪖': `
        <ellipse cx="16" cy="24.2" rx="11.6" ry="1.8" fill="#1a2e05" opacity="0.22"/>
        <path d="M9.2 19.6l1.4 6.6c.4 1.5 2.4 2.4 5.4 2.4s5-.9 5.4-2.4l1.4-6.6h-2l-1.2 5.8c-.2.9-1.6 1.5-3.6 1.5s-3.4-.6-3.6-1.5l-1.2-5.8h-2Z" fill="#78350f"/>
        <rect x="13.8" y="25.6" width="4.4" height="2.8" rx="0.8" fill="#b45309"/>
        <rect x="14.6" y="26.1" width="2.8" height="1.6" rx="0.5" fill="#fde047"/>
        <path d="M4.2 18.4c0-7.2 5.2-12.4 11.8-12.4s11.8 5.2 11.8 12.4c0 1.3-.9 2.3-2.3 2.4-6.2.5-12.8.5-19 0-1.4-.1-2.3-1.1-2.3-2.4Z" fill="#365314"/>
        <path d="M5 18c0-6.6 4.8-11.2 11-11.2S27 11.4 27 18c0 .8-.6 1.5-1.6 1.6-6.2.4-12.6.4-18.8 0-1-.1-1.6-.8-1.6-1.6Z" fill="#4d7c0f"/>
        <path d="M16 6.8c-6.2 0-11 4.6-11 11.2 1.8-4.8 5.8-8.1 11-8.1 3.7 0 6.8 1.5 9.1 4.1-2-4.4-5.2-7.2-9.1-7.2Z" fill="#84cc16" opacity="0.72"/>
        <path d="M5.6 14.4c6.6-1.2 14.2-1.2 20.8 0v2.1c-6.6-1-14.2-1-20.8 0v-2.1Z" fill="#3f6212"/>
        <path d="M7.6 14.5c1.8-.3 3.4.5 4.2 1.2M18.4 14.2c2.1-.2 4.2.5 5.4 1.3" stroke="#65a30d" stroke-width="1.4" stroke-linecap="round"/>
        <path d="M8.8 10.6a8.6 8.6 0 0 1 5.6-2.5" stroke="#ecfccb" stroke-width="1.35" stroke-linecap="round" fill="none" opacity="0.72"/>
        <path d="M16 12.1l1 2 2.2.3-1.6 1.5.4 2.1-2-1-2 1 .4-2.1-1.6-1.5 2.2-.3 1-2Z" fill="#fde047"/>`,

    // Airplane
    '✈️': `
        <path d="M4.2 27.2c1.8-.9 3.6-2.4 5.2-4.2" stroke="#bae6fd" stroke-width="1.4" stroke-linecap="round" stroke-dasharray="2.1 2.2" fill="none"/>
        <path d="M12.6 14.6L5.8 7.8l3.6-1.1 9.4 5.2-6.2 2.7Z" fill="#0369a1"/>
        <path d="M12.8 14.2L7 8.4l2.4-.7 7.8 4.4-4.4 2.1Z" fill="#38bdf8"/>
        <path d="M6.4 19.6L3.6 17.4l2.1-.8 3.6 1.2-2.9 1.8Z" fill="#be123c"/>
        <path d="M5.9 21.8c-.9-.6-.8-1.9.1-2.5L24.6 5.2c1.6-1.2 3.8-.9 4 .8.2 1.2-.5 2.8-2.1 4L8.7 23.1c-.9.7-2 .7-2.8-1.3Z" fill="#94a3b8"/>
        <path d="M6.4 21.4c-.5-.4-.4-1.3.2-1.7L24.8 5.9c1.3-.9 2.9-.7 3 .5.1.8-.4 2-1.7 3L8.8 22.1c-.7.5-1.7.4-2.4-.7Z" fill="#f8fafc"/>
        <path d="M7.6 22c6.8-4.9 13.8-10 19.6-14.4-.2 1-.9 2-2.1 2.9L8.8 22.1c-.4.3-.8.2-1.2-.1Z" fill="#cbd5e1" opacity="0.65"/>
        <path d="M23.8 6.8l2.5-.6c-.1 1-.6 2-1.6 2.8l-1.9-1.2 1-1Z" fill="#0284c7"/>
        <path d="M24.2 6.8l1.6-.4-.9 1.5-.7-1.1Z" fill="#e0f2fe"/>
        <path d="M16.6 15.8l7.2 8.2-2.8 1.9-8.8-7.4 4.4-2.7Z" fill="#0284c7"/>
        <path d="M16.9 15.8l5.8 7-1.5 1-7.4-6.3 3.1-1.7Z" fill="#38bdf8"/>
        <path d="M9.6 21.6l-1.4 3.4 2-.6 2.2-2.6-2.8-.2Z" fill="#e11d48"/>
        <circle cx="19.6" cy="11.6" r="0.7" fill="#0284c7"/>
        <circle cx="17.2" cy="13.4" r="0.7" fill="#0284c7"/>
        <circle cx="14.8" cy="15.2" r="0.7" fill="#0284c7"/>`,

    // Statue of Liberty
    '🗽': `
        <path d="M8.8 26.2h14.4l1.2 2.8H7.6l1.2-2.8Z" fill="#64748b"/>
        <path d="M9.4 26.6h13.2l.8 1.9H8.6l.8-1.9Z" fill="#cbd5e1"/>
        <path d="M10.4 14.2L7.8 7.4l2.2-.8 2.9 6.3-2.5 1.3Z" fill="#0f766e"/>
        <path d="M10.6 13.8L8.4 7.8l1.2-.4 2.4 5.5-1.4.9Z" fill="#2dd4bf"/>
        <path d="M8 4.1c1 .9 1.4 2 .7 3-.7.7-1.8.6-2.2-.3-.4-.9.1-1.9 1.5-2.7Z" fill="#f97316"/>
        <path d="M8.1 5c.5.5.7 1.2.3 1.7-.4.4-1 .3-1.2-.2-.2-.5.1-1 .9-1.5Z" fill="#fde047"/>
        <path d="M16.4 11.4l-4.2-1.8 3.1 1-2.5-3.4 2.7 2.5-.6-4.2 1.5 3.8 1.5-3.8-.6 4.2 2.7-2.5-2.5 3.4 3.1-1-4.2 1.8Z" fill="#14b8a6"/>
        <path d="M16.4 11.4l-4.2-1.8 3.1 1-2.5-3.4 2.7 2.5-.6-4.2 1.5 3.8v2.1Z" fill="#5eead4"/>
        <path d="M11.2 26.4c.5-5.6 1.5-10 2.9-12.8h4.8c1.4 2.8 2.4 7.2 2.9 12.8H11.2Z" fill="#0f766e"/>
        <path d="M11.9 26.2c.5-5.2 1.4-9.5 2.7-12.1h3.8c1.3 2.6 2.2 6.9 2.7 12.1h-9.2Z" fill="#14b8a6"/>
        <path d="M11.9 26.2c.5-5.2 1.4-9.5 2.7-12.1h2L15 26.2h-3.1Z" fill="#5eead4"/>
        <path d="M13.6 14.4c1.2-.8 2.8-.9 4.2-.2" stroke="#ccfbf1" stroke-width="1" stroke-linecap="round" fill="none" opacity="0.8"/>
        <circle cx="16.4" cy="11.6" r="2.8" fill="#0f766e"/>
        <circle cx="16.3" cy="11.4" r="2.3" fill="#2dd4bf"/>
        <path d="M19.8 16.4l4.4 1.6-1.4 4.2-4-1.4 1-4.4Z" fill="#0d9488"/>
        <path d="M20.2 16.9l3.3 1.2-1 3.1-3.3-1.2 1-3.1Z" fill="#5eead4"/>
        <path d="M15.6 14.2c.9 3.6.9 7.8-.2 12" stroke="#0f766e" stroke-width="1.1" stroke-linecap="round" fill="none" opacity="0.55"/>
        <path d="M12.2 7.4l.4-1.1 1.1-.4-1.1-.4-.4-1.1-.4 1.1-1.1.4 1.1.4.4 1.1Z" fill="#fde047"/>`,

    // Tokyo Tower
    '🗼': `
        <ellipse cx="16" cy="28.6" rx="10.4" ry="1.4" fill="#451a03" opacity="0.18"/>
        <path d="M15.3 2.8h1.4v6.8h-1.4z" fill="#cbd5e1"/>
        <path d="M15.3 2.8h.7v6.8h-.7z" fill="#f8fafc"/>
        <circle cx="16" cy="3.2" r="1.2" fill="#e11d48"/>
        <path d="M14.2 8.4h3.6l1.2 6h-6l1.2-6Z" fill="#e11d48"/>
        <path d="M13 14.4h6l1.8 6.4h-9.6l1.8-6.4Z" fill="#f8fafc"/>
        <path d="M13 14.4h6l1.8 6.4h-9.6l1.8-6.4Z" fill="none" stroke="#cbd5e1" stroke-width="0.9"/>
        <path d="M11.2 20.8h9.6l4 7.2h-4.6c-.7-3.4-2.2-5.1-4.2-5.1s-3.5 1.7-4.2 5.1H7.2l4-7.2Z" fill="#be123c"/>
        <path d="M11.2 20.8H16v2.1c-2 0-3.5 1.7-4.2 5.1H7.2l4-7.2Z" fill="#fb7185"/>
        <path d="M14 10.6h4M12.6 17.6h6.8M11.2 20.8l4.8 2.1 4.8-2.1" stroke="#9f1239" stroke-width="0.9" stroke-linecap="round" fill="none"/>
        <path d="M14.2 8.4h3.6l.4 2h-4.4l.4-2Z" fill="#f8fafc"/>
        <rect x="11.4" y="13.8" width="9.2" height="2" rx="0.8" fill="#1e293b"/>
        <rect x="12.1" y="14.2" width="7.8" height="1" rx="0.4" fill="#fde047"/>
        <rect x="9.6" y="20.2" width="12.8" height="2.4" rx="0.9" fill="#9f1239"/>
        <rect x="10.4" y="20.7" width="11.2" height="1.2" rx="0.5" fill="#fde68a"/>
        <path d="M6.2 28h5.2M20.6 28h5.2" stroke="#9f1239" stroke-width="1.6" stroke-linecap="round"/>`,

    // Ferris Wheel
    '🎡': `
        <path d="M7.6 27.8l7.2-13.2M24.4 27.8l-7.2-13.2" stroke="#312e81" stroke-width="2.4" stroke-linecap="round"/>
        <path d="M7.8 27.8l7-13.2" stroke="#6366f1" stroke-width="0.85" stroke-linecap="round"/>
        <path d="M6 27.8h20" stroke="#0f766e" stroke-width="2.2" stroke-linecap="round"/>
        <path d="M6.8 27.4h18.4" stroke="#34d399" stroke-width="0.9" stroke-linecap="round"/>
        <circle cx="16" cy="14" r="10.4" fill="none" stroke="#94a3b8" stroke-width="1.5"/>
        <circle cx="16" cy="14" r="9.6" fill="none" stroke="#f59e0b" stroke-width="1.15"/>
        <circle cx="16" cy="14" r="6.4" fill="none" stroke="#cbd5e1" stroke-width="1"/>
        <path d="M16 3.6v20.8M5.6 14h20.8M8.7 6.7l14.6 14.6M23.3 6.7L8.7 21.3" stroke="#94a3b8" stroke-width="0.95"/>
        <rect x="14.2" y="2" width="3.6" height="3.2" rx="1.1" fill="#e11d48"/>
        <rect x="21.4" y="5.1" width="3.6" height="3.2" rx="1.1" fill="#facc15"/>
        <rect x="24.2" y="12.4" width="3.6" height="3.2" rx="1.1" fill="#10b981"/>
        <rect x="21.4" y="19.6" width="3.6" height="3.2" rx="1.1" fill="#0ea5e9"/>
        <rect x="14.2" y="22.6" width="3.6" height="3.2" rx="1.1" fill="#a855f7"/>
        <rect x="7" y="19.6" width="3.6" height="3.2" rx="1.1" fill="#fb7185"/>
        <rect x="4.2" y="12.4" width="3.6" height="3.2" rx="1.1" fill="#f97316"/>
        <rect x="7" y="5.1" width="3.6" height="3.2" rx="1.1" fill="#38bdf8"/>
        <circle cx="16" cy="14" r="2.6" fill="#be123c"/>
        <circle cx="16" cy="14" r="1.5" fill="#fde047"/>`,

    // Roller Coaster
    '🎢': `
        <path d="M6.4 27.2v-7.4M10.4 27.2V12.6M14.4 27.2V10.6M18.4 27.2v-9.4M22.4 27.2v-4.2M26.2 27.2v-8.8" stroke="#64748b" stroke-width="1.35" stroke-linecap="round"/>
        <path d="M6.4 23.6h19.8M10.4 16.4h5.4M10.4 20h15.8" stroke="#94a3b8" stroke-width="0.9"/>
        <path d="M3 23.8c3.6-1.8 5.8-13.2 10.6-13.2 4.8 0 5.4 11.4 9.8 11.4 2.6 0 4.2-2.6 5.6-6.2" fill="none" stroke="#1e3a8a" stroke-width="3.6" stroke-linecap="round"/>
        <path d="M3 23.8c3.6-1.8 5.8-13.2 10.6-13.2 4.8 0 5.4 11.4 9.8 11.4 2.6 0 4.2-2.6 5.6-6.2" fill="none" stroke="#38bdf8" stroke-width="1.8" stroke-linecap="round"/>
        <path d="M3 23.8c3.6-1.8 5.8-13.2 10.6-13.2 2.4 0 3.7 2.8 5 5.8" fill="none" stroke="#e0f2fe" stroke-width="0.8" stroke-linecap="round"/>
        <path d="M3.6 27.2h24.8" stroke="#0f766e" stroke-width="2.1" stroke-linecap="round"/>
        <rect x="11.2" y="6.8" width="4.4" height="3.2" rx="1" transform="rotate(-8 13.4 8.4)" fill="#e11d48"/>
        <rect x="12.1" y="7.1" width="2.5" height="1.1" rx="0.4" transform="rotate(-8 13.4 8.4)" fill="#fde047"/>
        <rect x="16" y="7.8" width="4" height="3" rx="0.9" transform="rotate(24 18 9.3)" fill="#f59e0b"/>
        <rect x="16.9" y="8.2" width="2.1" height="1" rx="0.4" transform="rotate(24 18 9.3)" fill="#fffbeb"/>
        <path d="M22.2 5.4l.5 1.3 1.3.5-1.3.5-.5 1.3-.5-1.3-1.3-.5 1.3-.5.5-1.3Z" fill="#fde047"/>`,

    // Bridge
    '🌉': `
        <path d="M3.4 23.4C3.4 14.8 9 8.2 16 8.2S28.6 14.8 28.6 23.4H3.4Z" fill="#fb923c" opacity="0.32"/>
        <circle cx="16" cy="13.8" r="3.4" fill="#fde047" opacity="0.9"/>
        <path d="M2.6 24.4c3.4-2.1 6.8-2.1 10.4-.2 3.3-2 7.1-2 10.4 0 2-1.2 4.1-1.2 6-.1-2.3 2.7-6.7 3.8-13.4 3.8s-11.1-1.1-13.4-3.5Z" fill="#0284c7"/>
        <path d="M4.8 24.7c2.4-1.1 5-1 7.4.3M15.2 24.7c2.5-1.1 5.2-1 7.6.3" stroke="#7dd3fc" stroke-width="1.25" stroke-linecap="round" fill="none"/>
        <path d="M2.6 19.6Q6.2 17.8 8.5 10.2M8.5 10.2c2.9 6.6 12.1 6.6 15 0M23.5 10.2Q25.8 17.8 29.4 19.6" fill="none" stroke="#f59e0b" stroke-width="1.35" stroke-linecap="round"/>
        <path d="M5.6 16.8v3.2M11.6 14.2v6M16 15.4v4.8M20.4 14.2v6M26.4 16.8v3.2" stroke="#fb923c" stroke-width="0.95"/>
        <rect x="7" y="7.2" width="3" height="16.2" rx="0.7" fill="#9a3412"/>
        <rect x="7.5" y="7.5" width="1.25" height="15.6" rx="0.4" fill="#fb923c"/>
        <rect x="22" y="7.2" width="3" height="16.2" rx="0.7" fill="#9a3412"/>
        <rect x="22.5" y="7.5" width="1.25" height="15.6" rx="0.4" fill="#f97316"/>
        <rect x="6.6" y="11.8" width="3.8" height="1.5" rx="0.4" fill="#7c2d12"/>
        <rect x="21.6" y="11.8" width="3.8" height="1.5" rx="0.4" fill="#7c2d12"/>
        <rect x="2.4" y="19.6" width="27.2" height="2.4" rx="1" fill="#9a3412"/>
        <rect x="2.8" y="19.8" width="26.4" height="1" rx="0.5" fill="#fde68a"/>`,

    // Speedboat
    '🚤': `
        <path d="M2.6 25.2c3.2-2.2 6.8-2.2 10.4-.2 3.3-2.1 7-2.1 10.4 0 2-1.2 4.1-1.3 6-.2-2.3 2.5-6.7 3.6-13.4 3.6s-11.1-1.1-13.4-3.2Z" fill="#0284c7"/>
        <path d="M3.4 24.4c3.1-1.8 6.4-1.7 9.6.2 3.3-1.8 6.7-1.7 9.9.2 1.9-1 3.9-1 5.6 0-2 1.6-6 2.3-12.5 2.3s-10.5-.7-12.6-2.7Z" fill="#38bdf8"/>
        <path d="M2.8 23.1c2.1-2.5 4.8-2.6 7.4-.4-1.2-1-.9-2.5.4-3.1l2.8 3.3-10.6.2Z" fill="#f8fafc"/>
        <path d="M8.6 17.8l5-4h6.6l2.4 4H8.6Z" fill="#0284c7"/>
        <path d="M13.2 14.3h6.4l1.7 3H12l1.2-3Z" fill="#38bdf8"/>
        <path d="M13.9 14.9h2.2l-1.4 2.1h-1.8l1-2.1Z" fill="#e0f2fe" opacity="0.85"/>
        <path d="M5.4 17.8h24.2c-.8 1.6-3.2 4.6-6.2 5.9-.9.4-1.8.6-2.8.6H8.6c-1.1 0-2-.7-2.3-1.7l-.9-4.8Z" fill="#94a3b8"/>
        <path d="M6.2 18.2h22.1c-.9 1.6-2.9 3.9-5.3 4.9-.7.3-1.5.4-2.3.4H8.8c-.8 0-1.4-.5-1.6-1.2l-1-4.1Z" fill="#f8fafc"/>
        <path d="M6.8 20.1h19.7l-1.4 1.6H7.2l-.4-1.6Z" fill="#e11d48"/>
        <path d="M7.6 18.2h18.4l-.8.9H7.4l.2-.9Z" fill="#d97706"/>
        <path d="M4.6 25.1c2.5-1.2 5.2-1.1 7.6.3M15.4 25.1c2.6-1.2 5.4-1.1 7.9.3" stroke="#e0f2fe" stroke-width="1.3" stroke-linecap="round" fill="none"/>`,

    // Dagger
    '🗡️': `
        <path d="M26.6 5.4l-4.2 1.2L10.8 18.2l3 3L25.4 9.6l1.2-4.2Z" fill="#334155"/>
        <path d="M26.1 5.9l-3.4 1L11.4 18.2l1.2 1.2L26.1 5.9Z" fill="#f8fafc"/>
        <path d="M26.1 5.9L12.6 19.4l1.2 1.2 11.3-11.3 1-3.4Z" fill="#94a3b8"/>
        <path d="M22.2 9.8l-8.4 8.4" stroke="#cbd5e1" stroke-width="0.7" stroke-linecap="round"/>
        <path d="M7.2 15.6c2.6 2.6 6.6 6.6 9.2 9.2l-1.9 1.9c-2.6-2.6-6.6-6.6-9.2-9.2l1.9-1.9Z" fill="#78350f"/>
        <path d="M7.4 15.9c2.5 2.5 6.3 6.3 8.7 8.7l-1.2 1.2c-2.5-2.5-6.3-6.3-8.7-8.7l1.2-1.2Z" fill="#f59e0b"/>
        <path d="M7.4 15.9l4.2 4.2-.8.8-4.2-4.2.8-.8Z" fill="#fef08a"/>
        <path d="M9.6 20.6l-4.3 4.3 2 2 4.3-4.3-2-2Z" fill="#5b21b6"/>
        <path d="M9.4 20.8l-3.9 3.9.9.9 3.9-3.9-.9-.9Z" fill="#a855f7"/>
        <path d="M8.6 22.8l1.2 1.2M7.2 24.2l1.2 1.2" stroke="#3b0764" stroke-width="0.9" stroke-linecap="round"/>
        <circle cx="5.2" cy="26.8" r="2.2" fill="#78350f"/>
        <circle cx="5.2" cy="26.7" r="1.4" fill="#10b981"/>
        <circle cx="4.8" cy="26.3" r="0.55" fill="#d1fae5"/>
        <path d="M27.4 11.4l.5 1.3 1.3.5-1.3.5-.5 1.3-.5-1.3-1.3-.5 1.3-.5.5-1.3Z" fill="#fde047"/>`,

    // Scooter
    '🛴': `
        <path d="M3.4 26.8h25.2" stroke="#bae6fd" stroke-width="1.3" stroke-linecap="round" opacity="0.6"/>
        <path d="M21.4 7.6L24.8 24" stroke="#475569" stroke-width="2.4" stroke-linecap="round"/>
        <path d="M21.1 7.6L24.4 24" stroke="#cbd5e1" stroke-width="0.95" stroke-linecap="round"/>
        <path d="M18.4 7.6h5.8" stroke="#be123c" stroke-width="2.4" stroke-linecap="round"/>
        <path d="M18.8 7.2h3.4" stroke="#fb7185" stroke-width="0.85" stroke-linecap="round"/>
        <path d="M5.6 23.4c.5-1.8 2.2-2.6 4.4-2.4" fill="none" stroke="#be123c" stroke-width="1.6" stroke-linecap="round"/>
        <rect x="6.4" y="21.8" width="18.8" height="3.2" rx="1.4" fill="#9f1239"/>
        <rect x="7" y="22.1" width="17.6" height="1.8" rx="0.9" fill="#fb7185"/>
        <rect x="8.6" y="21.6" width="13.8" height="0.8" rx="0.4" fill="#1e293b"/>
        <circle cx="8" cy="25.2" r="3.4" fill="#1e293b"/>
        <circle cx="8" cy="25.2" r="1.6" fill="#38bdf8"/>
        <circle cx="8" cy="25.2" r="0.7" fill="#e0f2fe"/>
        <circle cx="24.8" cy="25.2" r="3.4" fill="#1e293b"/>
        <circle cx="24.8" cy="25.2" r="1.6" fill="#38bdf8"/>
        <circle cx="24.8" cy="25.2" r="0.7" fill="#e0f2fe"/>
        <path d="M4.2 17.6h4.2M6.2 14.8h3.4" stroke="#7dd3fc" stroke-width="1.2" stroke-linecap="round"/>`,

    // Skateboard
    '🛹': `
        <path d="M4.6 15.8L22.2 5.6c2.6-1.5 5.6-.4 6.2 2 .6 2.1-.6 4.4-2.7 5.6L8.2 23.4c-2.6 1.5-5.6.4-6.2-2-.6-2.1.6-4.4 2.6-5.6Z" fill="#78350f"/>
        <path d="M5.1 16.2L22.4 6.2c2.1-1.2 4.6-.3 5.1 1.6.5 1.7-.5 3.6-2.2 4.6L8 22.4c-2.1 1.2-4.6.3-5.1-1.6-.5-1.7.5-3.6 2.2-4.6Z" fill="#d97706"/>
        <path d="M5.8 16.6L22.2 7.1c1.6-.9 3.6-.2 4 1.3.4 1.3-.4 2.8-1.7 3.5L8.1 21.4c-1.6.9-3.6.2-4-1.3-.4-1.3.4-2.8 1.7-3.5Z" fill="#1e293b"/>
        <path d="M6.6 17.2l15.4-8.9c1.1-.6 2.4-.2 2.7.8.3.9-.2 2-1.2 2.6L8.1 20.6c-1.1.6-2.4.2-2.7-.8-.3-.9.2-2 1.2-2.6Z" fill="#fb7185"/>
        <path d="M11.6 14.3l6.8-3.9 2 3.4-6.8 3.9-2-3.4Z" fill="#facc15"/>
        <path d="M16.2 11.7l5.8-3.4 2 3.4-5.8 3.4-2-3.4Z" fill="#38bdf8"/>
        <path d="M10.4 20.8l2.4 3.4M20.2 15l2.4 3.4" stroke="#64748b" stroke-width="2.2" stroke-linecap="round"/>
        <path d="M9.6 24.4l3.6-2.1M19.8 18.4l3.6-2.1" stroke="#cbd5e1" stroke-width="1.25" stroke-linecap="round"/>
        <circle cx="9.8" cy="24.2" r="2.4" fill="#0369a1"/>
        <circle cx="9.8" cy="24.2" r="1.5" fill="#38bdf8"/>
        <circle cx="9.8" cy="24.2" r="0.65" fill="#e0f2fe"/>
        <circle cx="13.8" cy="22.1" r="2.4" fill="#0369a1"/>
        <circle cx="13.8" cy="22.1" r="1.5" fill="#38bdf8"/>
        <circle cx="13.8" cy="22.1" r="0.65" fill="#e0f2fe"/>
        <circle cx="19.6" cy="18.6" r="2.4" fill="#0369a1"/>
        <circle cx="19.6" cy="18.6" r="1.5" fill="#38bdf8"/>
        <circle cx="19.6" cy="18.6" r="0.65" fill="#e0f2fe"/>
        <circle cx="23.6" cy="16.4" r="2.4" fill="#0369a1"/>
        <circle cx="23.6" cy="16.4" r="1.5" fill="#38bdf8"/>
        <circle cx="23.6" cy="16.4" r="0.65" fill="#e0f2fe"/>`,

    // Ninja
    '🥷': `
        <path d="M22.2 10.2l4.4-4.4 1.8 1.8-4.4 4.4-1.8-1.8Z" fill="#475569"/>
        <path d="M25.6 6.8l2-2 .9.9-2 2-.9-.9Z" fill="#f59e0b"/>
        <path d="M22.8 14.2c2.8-.6 5.2-.2 6.8 1.4-2 .4-3.8 1.2-5.4 2.4l-1.4-3.8Z" fill="#9f1239"/>
        <path d="M23 15.2c2.4.8 4.4 2.1 5.6 4.1-2-.6-3.9-.8-5.6-.4v-3.7Z" fill="#e11d48"/>
        <ellipse cx="16" cy="28.6" rx="8.8" ry="1.5" fill="#0f172a" opacity="0.22"/>
        <circle cx="16" cy="16.4" r="11.2" fill="#4338ca"/>
        <circle cx="16" cy="16.4" r="10.4" fill="#1e1b4b"/>
        <path d="M16 6c-5.4 0-9.8 4.1-10.3 9.4 1.8-4 5.7-6.6 10.3-6.6 3.5 0 6.5 1.4 8.6 3.8-1.8-4-5-6.6-8.6-6.6Z" fill="#312e81"/>
        <path d="M7.8 14.2c0-1.6 1.2-2.8 2.8-2.8h10.8c1.6 0 2.8 1.2 2.8 2.8v2.6c0 1.6-1.2 2.8-2.8 2.8H10.6c-1.6 0-2.8-1.2-2.8-2.8v-2.6Z" fill="#f6c9a8"/>
        <path d="M8.4 13.6c0-1 .9-1.7 2-1.7h11.2c1.1 0 2 .7 2 1.7v1.2H8.4v-1.2Z" fill="#fde6d2"/>
        <path d="M5.6 10.6h20.8v2.8H5.6z" fill="#be123c"/>
        <path d="M5.8 10.6h20.4v1.3H5.8z" fill="#fb7185"/>
        <rect x="13.8" y="10.4" width="4.4" height="3.1" rx="0.8" fill="#cbd5e1"/>
        <rect x="14.2" y="10.8" width="3.6" height="1.4" rx="0.5" fill="#f8fafc"/>
        <circle cx="12" cy="15.8" r="1.85" fill="#0f172a"/>
        <circle cx="20" cy="15.8" r="1.85" fill="#0f172a"/>
        <circle cx="11.4" cy="15.2" r="0.72" fill="#ffffff"/>
        <circle cx="19.4" cy="15.2" r="0.72" fill="#ffffff"/>
        <path d="M9.6 13.8l4.2.9M22.4 13.8l-4.2.9" stroke="#1e1b4b" stroke-width="1.4" stroke-linecap="round"/>`,

    // Hut
    '🛖': `
        <ellipse cx="16" cy="26.4" rx="12.4" ry="2.8" fill="#047857"/>
        <ellipse cx="16" cy="25.8" rx="11" ry="2.1" fill="#10b981"/>
        <rect x="7.6" y="15.8" width="16.8" height="10.4" rx="1.6" fill="#b45309"/>
        <rect x="8.3" y="15.8" width="15.4" height="10" rx="1.2" fill="#f5d0a1"/>
        <rect x="8.3" y="15.8" width="7.7" height="10" rx="1" fill="#fef3c7"/>
        <path d="M13 25.8v-5.2a3 3 0 0 1 6 0v5.2h-6Z" fill="#451a03"/>
        <path d="M14 25.8v-4.6a2 2 0 0 1 4 0v4.6h-4Z" fill="#78350f"/>
        <circle cx="16" cy="22.8" r="1.2" fill="#fde047" opacity="0.65"/>
        <rect x="20" y="19.4" width="2.4" height="2.4" rx="0.6" fill="#78350f"/>
        <rect x="20.4" y="19.8" width="1.6" height="1.6" rx="0.4" fill="#fde047"/>
        <path d="M3.2 17.6C5.6 10.6 10.4 5.2 16 4.2c5.6 1 10.4 6.4 12.8 13.4-2.2 1.2-4.6 1-6.4-.2-2 1.3-4.2 1.4-6.4.2-2.2 1.2-4.4 1.1-6.4-.2-1.8 1.2-4.2 1.4-6.4.2Z" fill="#92400e"/>
        <path d="M4.2 16.8C6.5 10.4 10.9 5.8 16 4.9c5.1.9 9.5 5.5 11.8 11.9-2 .9-4.1.8-5.9-.3-1.9 1.1-3.9 1.2-5.9.2-2 1-4 .9-5.9-.2-1.8 1.1-3.9 1.2-5.9.3Z" fill="#f59e0b"/>
        <path d="M4.2 16.8C6.5 10.4 10.9 5.8 16 4.9v11.8c-2 1-4 .9-5.9-.2-1.8 1.1-3.9 1.2-5.9.3Z" fill="#fde047"/>
        <path d="M12.2 10.2L9 15.6M16 8.8v7.2M19.8 10.2l3.2 5.4" stroke="#b45309" stroke-width="1.15" stroke-linecap="round"/>
        <path d="M14.2 5.4c.5-1.3 1.2-2 1.8-2s1.3.7 1.8 2h-3.6Z" fill="#78350f"/>`,

    // Ship
    '🚢': `
        <path d="M10.4 7.6c-1.4-.4-1.8-1.9-.8-2.9.9-.9 2.4-.7 3.1.2 1.1-.8 2.8-.2 2.9 1.2.1 1.1-1 1.8-2.2 1.6-.8.4-2.1.3-3-.1Z" fill="#cbd5e1"/>
        <path d="M10.8 7.2c-1-.3-1.3-1.4-.5-2.1.6-.6 1.7-.5 2.2.1.8-.6 2-.1 2.1.9.1.8-.7 1.3-1.6 1.1-.6.3-1.5.2-2.2 0Z" fill="#ffffff"/>
        <rect x="11" y="9" width="4" height="5.8" rx="0.6" fill="#e11d48"/>
        <rect x="11" y="9" width="4" height="1.8" rx="0.5" fill="#1e293b"/>
        <rect x="17.2" y="10.2" width="3.8" height="4.6" rx="0.6" fill="#be123c"/>
        <rect x="17.2" y="10.2" width="3.8" height="1.6" rx="0.5" fill="#1e293b"/>
        <rect x="7.8" y="13.8" width="16.4" height="3.8" rx="0.8" fill="#cbd5e1"/>
        <rect x="8.3" y="14.2" width="15.4" height="3" rx="0.6" fill="#ffffff"/>
        <rect x="5.4" y="16.8" width="21.2" height="3.8" rx="0.8" fill="#cbd5e1"/>
        <rect x="5.9" y="17.2" width="20.2" height="3" rx="0.6" fill="#f8fafc"/>
        <circle cx="9.2" cy="18.6" r="0.9" fill="#0284c7"/>
        <circle cx="12.6" cy="18.6" r="0.9" fill="#0284c7"/>
        <circle cx="16" cy="18.6" r="0.9" fill="#0284c7"/>
        <circle cx="19.4" cy="18.6" r="0.9" fill="#0284c7"/>
        <circle cx="22.8" cy="18.6" r="0.9" fill="#0284c7"/>
        <path d="M3 20h26l-2.6 5.6H5.6L3 20Z" fill="#0f172a"/>
        <path d="M3.8 20.4h24.4l-1.4 3H5.2l-1.4-3Z" fill="#1e293b"/>
        <path d="M5.2 23.4h21.6l-.8 1.8H6l-.8-1.8Z" fill="#e11d48"/>
        <path d="M2.6 25.4c3.4-2.2 6.8-2.2 10.4-.2 3.3-2.1 7.1-2.1 10.4 0 2-1.2 4.1-1.3 6-.2-2.3 2.6-6.7 3.7-13.4 3.7s-11.1-1.1-13.4-3.3Z" fill="#0284c7"/>
        <path d="M4.6 25.1c2.5-1.2 5.2-1.1 7.6.3M15.4 25.1c2.6-1.2 5.4-1.1 7.9.3" stroke="#e0f2fe" stroke-width="1.3" stroke-linecap="round" fill="none"/>`,

    // Cable Car
    '🚠': `
        <path d="M2.8 11.4L29.2 4.2" stroke="#334155" stroke-width="2" stroke-linecap="round"/>
        <path d="M3 11L29 3.9" stroke="#94a3b8" stroke-width="0.7" stroke-linecap="round"/>
        <rect x="13" y="5.7" width="6" height="2.4" rx="1.1" transform="rotate(-15.3 16 6.9)" fill="#1e293b"/>
        <circle cx="14.1" cy="8.3" r="1.05" fill="#fde047"/>
        <circle cx="17.9" cy="7.3" r="1.05" fill="#fde047"/>
        <path d="M16 7.8v6.8" stroke="#475569" stroke-width="2.1" stroke-linecap="round"/>
        <path d="M16 7.8v6.8" stroke="#cbd5e1" stroke-width="0.75" stroke-linecap="round"/>
        <rect x="6.4" y="14.2" width="19.2" height="13.2" rx="3.8" fill="#9f1239"/>
        <rect x="7.2" y="14.8" width="17.6" height="11.8" rx="3.2" fill="#e11d48"/>
        <path d="M7.2 18c0-1.8 1.4-3.2 3.2-3.2h11.2c1.8 0 3.2 1.4 3.2 3.2v1.6H7.2V18Z" fill="#f8fafc"/>
        <path d="M8.8 16h14.4" stroke="#cbd5e1" stroke-width="0.8" stroke-linecap="round"/>
        <rect x="8.8" y="17.4" width="6.2" height="5" rx="1.1" fill="#0284c7"/>
        <rect x="17" y="17.4" width="6.2" height="5" rx="1.1" fill="#0284c7"/>
        <rect x="9.3" y="17.8" width="5.2" height="4.2" rx="0.8" fill="#38bdf8"/>
        <rect x="17.5" y="17.8" width="5.2" height="4.2" rx="0.8" fill="#38bdf8"/>
        <path d="M9.9 21.1l2.8-2.8M18.1 21.1l2.8-2.8" stroke="#e0f2fe" stroke-width="1.2" stroke-linecap="round"/>
        <rect x="7.2" y="23.4" width="17.6" height="1.6" rx="0.6" fill="#facc15"/>
        <circle cx="9.6" cy="25.8" r="0.9" fill="#fef08a"/>
        <circle cx="22.4" cy="25.8" r="0.9" fill="#fef08a"/>`
});
