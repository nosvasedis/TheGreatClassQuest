// ui/classIcons/learning.mjs
// Pure: bespoke, light-shaped storybook SVG icons for the 40 Learning & Study emojis.
// Flat layered fills only (zero gradient/filter/id attributes), viewBox 0 0 32 32.

export const LEARNING_ICON_BODIES = Object.freeze({
    // 📚 Books
    '📚': `
        <path d="M5.5 22.8L10 18.8h16.5l-3.6 8.4H7.2c-1.5 0-2.4-1.3-2.4-2.5 0-.8.3-1.4.7-1.9Z" fill="#1e3a8a"/>
        <path d="M6.4 20.6h19.8c.9 0 1.4.8 1.2 1.6l-.8 3.6c-.2.8-.9 1.4-1.8 1.4H7.3c-1.9 0-2.8-1.5-2.6-3.4.2-1.8.8-3.2 1.7-3.2Z" fill="#2563eb"/>
        <path d="M7.8 23.2h17.8v2.7H7.8c-1.1 0-1.6-.6-1.6-1.3 0-.8.6-1.4 1.6-1.4Z" fill="#f8fafc"/>
        <path d="M8 24.1h17.2v.6H8zM8 25.1h16.2v.5H8z" fill="#cbd5e1"/>
        <path d="M6.6 20.6h19.6l-1.5 1.8H6.1l.5-1.8Z" fill="#60a5fa"/>
        <rect x="4.9" y="21.9" width="1.1" height="4.4" rx="0.5" fill="#fde047" opacity="0.9"/>
        <path d="M4.2 16.5l3.2-3.5h18.2l-2.6 7.8H5.8c-1.4 0-2.3-1.1-2.3-2.4 0-.7.3-1.4.7-1.9Z" fill="#065f46"/>
        <path d="M5.1 14.3h20.4c.8 0 1.4.7 1.2 1.5l-.8 3.6c-.2.8-.9 1.4-1.8 1.4H6c-1.8 0-2.7-1.4-2.5-3.2.2-1.9.7-3.3 1.6-3.3Z" fill="#10b981"/>
        <path d="M6.5 16.9h18.5v2.6H6.5c-1 0-1.6-.6-1.6-1.3 0-.7.6-1.3 1.6-1.3Z" fill="#fffbeb"/>
        <path d="M6.8 17.8h17.9v.6H6.8zM6.8 18.7h16.8v.5H6.8z" fill="#d6d3d1"/>
        <path d="M5.4 14.3h20.1l-1.4 1.8H4.9l.5-1.8Z" fill="#6ee7b7"/>
        <rect x="3.9" y="15.7" width="1.1" height="4.2" rx="0.5" fill="#fde047" opacity="0.9"/>
        <path d="M7.6 5.2L22 3.8c1-.1 1.9.5 2.2 1.4l2.1 5.6c.3.9-.3 1.8-1.3 1.9L9.8 14.5c-1.9.2-3.4-1.1-3.6-3l-.3-3.1c-.2-1.6.4-3 1.7-3.2Z" fill="#9f1239"/>
        <path d="M8 5.6L21.6 4.3c.8-.1 1.5.4 1.8 1.2l1.2 3.1-15.2 1.5c-1.6.2-2.6 1-2.5 2.2l-.3-3.6c-.1-1.6.3-3 1.4-3.1Z" fill="#f43f5e"/>
        <path d="M8.5 5.9l12.8-1.2-1.8 1.9-12.5 1.2c-.3-1 .3-1.8 1.5-1.9Z" fill="#fda4af" opacity="0.72"/>
        <path d="M9.4 10.2l16.2-1.6.4 2.5-16.1 1.7c-1 .1-1.7-.4-1.7-1.2 0-.8.5-1.3 1.2-1.4Z" fill="#fffaf0"/>
        <path d="M9.6 11.1l15.9-1.6.1.6-15.9 1.6zM9.7 12l15.1-1.5.1.5-15.1 1.5z" fill="#e2d9c5"/>
        <path d="M12.6 10.2l2.1-.2-.2 6.2-1-.9-1.1.8.2-5.9Z" fill="#f59e0b"/>
        <path d="M12.6 10.2l1-.1-.1 5-.9.9V10.2Z" fill="#fde047"/>
        <circle cx="9.6" cy="7.4" r="0.65" fill="#fde047"/>`,

    // 📖 Open Book
    '📖': `
        <path d="M2.6 8.2c0-.9.8-1.6 1.7-1.5 3.6.3 7.8.9 11.7 3 3.9-2.1 8.1-2.7 11.7-3 .9-.1 1.7.6 1.7 1.5v16.1c0 .9-.7 1.6-1.6 1.6-4.1-.1-8.1.5-11.8 2.4-3.7-1.9-7.7-2.5-11.8-2.4-.9 0-1.6-.7-1.6-1.6V8.2Z" fill="#9a3412"/>
        <path d="M3.4 9.1c0-.8.7-1.4 1.5-1.3 3.3.3 7.2.9 11.1 2.9 3.9-2 7.8-2.6 11.1-2.9.8-.1 1.5.5 1.5 1.3v14.1c0 .8-.6 1.4-1.4 1.4-3.9 0-7.7.6-11.2 2.4-3.5-1.8-7.3-2.4-11.2-2.4-.8 0-1.4-.6-1.4-1.4V9.1Z" fill="#c2410c"/>
        <path d="M4.6 6.8c3.6-.1 7.6.6 11.4 3.4v15.4c-3.6-2.2-7.5-2.9-11.4-2.8-.6 0-1-.5-1-1.1V7.9c0-.6.4-1.1 1-1.1Z" fill="#e2e8f0"/>
        <path d="M27.4 6.8c-3.6-.1-7.6.6-11.4 3.4v15.4c3.6-2.2 7.5-2.9 11.4-2.8.6 0 1-.5 1-1.1V7.9c0-.6-.4-1.1-1-1.1Z" fill="#cbd5e1"/>
        <path d="M4.8 6c3.5-.1 7.5.7 11.2 3.5v14.8c-3.6-2.2-7.4-2.9-11.2-2.8-.5 0-.9-.4-.9-.9V6.9c0-.5.4-.9.9-.9Z" fill="#fffdf7"/>
        <path d="M27.2 6c-3.5-.1-7.5.7-11.2 3.5v14.8c3.6-2.2 7.4-2.9 11.2-2.8.5 0 .9-.4.9-.9V6.9c0-.5-.4-.9-.9-.9Z" fill="#f1ece1"/>
        <path d="M13.8 8.3c.8.4 1.5.8 2.2 1.2v14.8c-.7-.4-1.4-.8-2.2-1.2V8.3Z" fill="#e2d9c5" opacity="0.8"/>
        <path d="M16 9.5c.7-.4 1.4-.8 2.2-1.2v14.8c-.8.4-1.5.8-2.2 1.2V9.5Z" fill="#d6cab3" opacity="0.7"/>
        <path d="M6.4 10c2.2.1 4.4.6 6.4 1.6M6.4 13.1c2.2.1 4.4.6 6.4 1.6M6.4 16.2c2.2.1 4.4.6 6.4 1.6M6.4 19.2c1.8.1 3.6.5 5.2 1.1" stroke="#94a3b8" stroke-width="1.25" stroke-linecap="round"/>
        <path d="M25.6 10c-2.2.1-4.4.6-6.4 1.6M25.6 13.1c-2.2.1-4.4.6-6.4 1.6M25.6 16.2c-2.2.1-4.4.6-6.4 1.6M25.6 19.2c-1.8.1-3.6.5-5.2 1.1" stroke="#64748b" stroke-width="1.25" stroke-linecap="round" opacity="0.78"/>
        <path d="M16 9.5v16.1" stroke="#7c2d12" stroke-width="1.2" stroke-linecap="round" opacity="0.45"/>
        <path d="M19.8 6.4l2.7-.2v7.6l-1.35-1.1-1.35 1.1V6.4Z" fill="#e11d48"/>
        <path d="M19.8 6.4l1.3-.1v6.4l-1.3 1.1V6.4Z" fill="#fb7185"/>
        <path d="M4.8 6.8c2.9-.1 6 .4 9.1 2.2" stroke="#ffffff" stroke-width="1.1" stroke-linecap="round" opacity="0.9"/>`,

    // 🖋️ Fountain Pen
    '🖋️': `
        <path d="M5.7 26.3l2.2-7.8 2.9-.8 3.5 3.5-.8 2.9-7.8 2.2Z" fill="#64748b"/>
        <path d="M5.7 26.3l2.2-7.8 2.9-.8 1.8 1.8-6.9 6.8Z" fill="#f1f5f9"/>
        <path d="M5.7 26.3l4.7-4.7" stroke="#1e293b" stroke-width="1" stroke-linecap="round"/>
        <circle cx="10.9" cy="21.1" r="1" fill="#1e293b"/>
        <circle cx="4.5" cy="27.5" r="1.45" fill="#1e1b4b"/>
        <circle cx="4.1" cy="27.1" r="0.48" fill="#818cf8"/>
        <path d="M9.2 18.2l4.6 4.6 1.8-1.8-4.6-4.6-1.8 1.8Z" fill="#b45309"/>
        <path d="M9.7 17.7l3.6 3.6 1.2-1.2-3.6-3.6-1.2 1.2Z" fill="#fde047"/>
        <path d="M11.2 16.2l4.6 4.6 11.7-11.7c1.4-1.4 1.4-3.7 0-5.1-1.4-1.4-3.7-1.4-5.1 0L11.2 16.2Z" fill="#1e1b4b"/>
        <path d="M11.7 15.7l3.6 3.6 11.7-11.7c1.1-1.1 1.1-2.9 0-4s-2.9-1.1-4 0L11.7 15.7Z" fill="#3730a3"/>
        <path d="M12.1 15.3l1.9 1.9L25.5 5.7c.7-.7.7-1.6.1-2.3-.7-.4-1.7-.3-2.5.5L12.1 15.3Z" fill="#6366f1"/>
        <path d="M17.5 9.9l4.6 4.6 1.5-1.5-4.6-4.6-1.5 1.5Z" fill="#b45309"/>
        <path d="M17.9 9.5l3.7 3.7 1-1-3.7-3.7-1 1Z" fill="#facc15"/>
        <path d="M19.8 6.4l6.2-2.6c.6-.2 1.2.4.9 1l-.9 1.2-5.4 2.2-.8-1.8Z" fill="#d97706"/>
        <path d="M20.1 6.7l5.8-2.4-.5.9-4.9 2.1-.4-.6Z" fill="#fef08a"/>
        <circle cx="20.4" cy="19.6" r="0.85" fill="#38bdf8"/>
        <path d="M13.8 13.2l4-4" stroke="#c7d2fe" stroke-width="1.1" stroke-linecap="round" opacity="0.72"/>`,

    // 🧠 Brain
    '🧠': `
        <path d="M16 7.4c-1.8-2.5-5.6-2.4-7.1.3-2.6.2-4.6 2.5-4.3 5.2-1.8 1.5-2.2 4.3-.7 6.3-.3 2.5 1.4 4.9 3.9 5.3 1.2 2.4 4.4 3.2 6.7 1.7h3c2.3 1.5 5.5.7 6.7-1.7 2.5-.4 4.2-2.8 3.9-5.3 1.5-2 1.1-4.8-.7-6.3.3-2.7-1.7-5-4.3-5.2-1.5-2.7-5.3-2.8-7.1-.3Z" fill="#be185d"/>
        <path d="M15.8 8.3c-1.5-2.2-4.9-2-6.1.4-2.3.1-4 2.1-3.8 4.4-1.6 1.3-1.9 3.7-.6 5.4-.3 2.2 1.2 4.2 3.3 4.6 1 2 3.7 2.7 5.7 1.4 1-.6 1.5-1.5 1.5-2.6V8.3Z" fill="#fb7185"/>
        <path d="M16.2 8.3c1.5-2.2 4.9-2 6.1.4 2.3.1 4 2.1 3.8 4.4 1.6 1.3 1.9 3.7.6 5.4.3 2.2-1.2 4.2-3.3 4.6-1 2-3.7 2.7-5.7 1.4-1-.6-1.5-1.5-1.5-2.6V8.3Z" fill="#f43f5e"/>
        <path d="M14.5 9.1c-1.3-1.5-3.6-1.3-4.6.4-1.9.1-3.3 1.6-3.2 3.4-.9.7-1.3 1.9-1.2 3.1 1-2.5 3.1-4.7 6.1-5.6 1-.3 2-.8 2.9-1.3Z" fill="#fecdd3" opacity="0.72"/>
        <path d="M16 7.8v17.8" stroke="#9d174d" stroke-width="1.5" stroke-linecap="round"/>
        <path d="M10.4 11.4c1.3-.3 2.3.4 2.7 1.4M7.7 15.6c1.5-.8 3.2-.4 4.1.9M8.8 20.6c1.4.4 2.9-.2 3.7-1.3M11.6 23.1c.6-.9 1.5-1.3 2.5-1.3" stroke="#be185d" stroke-width="1.3" stroke-linecap="round" fill="none"/>
        <path d="M21.6 11.4c-1.3-.3-2.3.4-2.7 1.4M24.3 15.6c-1.5-.8-3.2-.4-4.1.9M23.2 20.6c-1.4.4-2.9-.2-3.7-1.3M20.4 23.1c-.6-.9-1.5-1.3-2.5-1.3" stroke="#9d174d" stroke-width="1.3" stroke-linecap="round" fill="none"/>
        <ellipse cx="10.4" cy="9.9" rx="2" ry="0.9" transform="rotate(-24 10.4 9.9)" fill="#fff1f2" opacity="0.75"/>
        <circle cx="21.5" cy="9.7" r="0.85" fill="#fda4af" opacity="0.7"/>`,

    // 💡 Light Bulb
    '💡': `
        <path d="M16 2.2v2.4M7.1 5.9l1.7 1.7M24.9 5.9l-1.7 1.7M3.4 14.2h2.4M26.2 14.2h2.4" stroke="#f59e0b" stroke-width="1.8" stroke-linecap="round"/>
        <circle cx="16" cy="13.6" r="10.4" fill="#fef08a" opacity="0.34"/>
        <path d="M16 5.2c-4.8 0-8.6 3.7-8.6 8.3 0 2.9 1.6 5.2 3.3 6.9.8.8 1.2 1.8 1.2 2.9h8.2c0-1.1.4-2.1 1.2-2.9 1.7-1.7 3.3-4 3.3-6.9 0-4.6-3.8-8.3-8.6-8.3Z" fill="#d97706"/>
        <path d="M16 6.2c-4.2 0-7.6 3.3-7.6 7.3 0 2.6 1.4 4.7 3 6.3.9.9 1.4 1.9 1.5 3h6.2c.1-1.1.6-2.1 1.5-3 1.6-1.6 3-3.7 3-6.3 0-4-3.4-7.3-7.6-7.3Z" fill="#fde047"/>
        <path d="M16 6.2c-4.2 0-7.6 3.3-7.6 7.3 0 1.9.7 3.6 1.9 5 .2-4.6 3.5-8.9 8.2-10.3-.7-1.2-1.6-2-2.5-2Z" fill="#fef9c3"/>
        <path d="M13.2 22.8l-.6-5.2c-.1-.8.7-1.3 1.4-.9l2 1.2 2-1.2c.7-.4 1.5.1 1.4.9l-.6 5.2" stroke="#b45309" stroke-width="1.35" stroke-linecap="round" stroke-linejoin="round" fill="none"/>
        <path d="M13.4 16.5c.6-.8 1.5-.8 2.6.2 1.1-1 2-1 2.6-.2" stroke="#fffbeb" stroke-width="1.2" stroke-linecap="round" fill="none"/>
        <rect x="11.2" y="22.8" width="9.6" height="2.3" rx="1.15" fill="#475569"/>
        <rect x="11.6" y="25.1" width="8.8" height="2.1" rx="1.05" fill="#334155"/>
        <rect x="12.2" y="23.2" width="5.2" height="0.95" rx="0.48" fill="#cbd5e1"/>
        <rect x="12.5" y="25.5" width="4.6" height="0.85" rx="0.42" fill="#94a3b8"/>
        <path d="M13.1 27.2h5.8l-1 1.5c-.3.4-.8.7-1.3.7h-1.2c-.5 0-1-.3-1.3-.7l-1-1.5Z" fill="#1e293b"/>
        <path d="M10.8 10.6c.7-1.4 2-2.4 3.5-2.8" stroke="#ffffff" stroke-width="1.7" stroke-linecap="round" fill="none" opacity="0.92"/>
        <circle cx="9.9" cy="13.2" r="0.9" fill="#ffffff" opacity="0.85"/>`,

    // 🧩 Puzzle Piece
    '🧩': `
        <path d="M7.6 10.8h4.5c-.3-.8-.5-1.6-.3-2.5.4-1.7 1.8-3 3.6-3 1.8 0 3.2 1.3 3.6 3 .2.9 0 1.7-.3 2.5h4.1c1 0 1.8.8 1.8 1.8v4.3c.7-.3 1.5-.5 2.3-.3 1.7.4 2.9 1.8 2.9 3.5s-1.2 3.1-2.9 3.5c-.8.2-1.6 0-2.3-.3v3.3c0 1-.8 1.8-1.8 1.8h-4.1c.3-.8.4-1.6.1-2.4-.4-1.4-1.7-2.4-3.2-2.4-1.6 0-2.9 1-3.3 2.4-.2.8-.1 1.6.2 2.4H7.6c-1 0-1.8-.8-1.8-1.8v-3.5c.8.3 1.7.4 2.5.1 1.5-.5 2.4-1.8 2.4-3.3s-.9-2.8-2.4-3.3c-.8-.3-1.7-.2-2.5.1v-4.1c0-1 .8-1.8 1.8-1.8Z" fill="#065f46"/>
        <path d="M7.6 9.6h4.5c-.3-.8-.5-1.6-.3-2.5.4-1.7 1.8-3 3.6-3 1.8 0 3.2 1.3 3.6 3 .2.9 0 1.7-.3 2.5h4.1c1 0 1.8.8 1.8 1.8v4.3c.7-.3 1.5-.5 2.3-.3 1.7.4 2.9 1.8 2.9 3.5s-1.2 3.1-2.9 3.5c-.8.2-1.6 0-2.3-.3v3.3c0 1-.8 1.8-1.8 1.8h-4.1c.3-.8.4-1.6.1-2.4-.4-1.4-1.7-2.4-3.2-2.4-1.6 0-2.9 1-3.3 2.4-.2.8-.1 1.6.2 2.4H7.6c-1 0-1.8-.8-1.8-1.8v-3.5c.8.3 1.7.4 2.5.1 1.5-.5 2.4-1.8 2.4-3.3s-.9-2.8-2.4-3.3c-.8-.3-1.7-.2-2.5.1v-4.1c0-1 .8-1.8 1.8-1.8Z" fill="#10b981"/>
        <path d="M7.6 9.6h4.5c-.3-.8-.5-1.6-.3-2.5.4-1.7 1.8-3 3.6-3 1.1 0 2.1.5 2.8 1.3-1.3-.3-2.7.1-3.7 1.2-1 1-1.2 2.5-.6 3.7-2.5.1-4.8 1-6.9 2.5-.7.5-1.2 1.3-1.2 2.2v-3.6c0-1 .8-1.8 1.8-1.8Z" fill="#6ee7b7" opacity="0.72"/>
        <path d="M23 9.6c.9.2 1.6.9 1.6 1.8v4.3c.7-.3 1.5-.5 2.3-.3 1.1.3 2 .9 2.5 1.8-1-.7-2.3-.8-3.4-.2-1 .5-1.6 1.6-1.4 2.8V11.4c0-.8-.7-1.5-1.6-1.8Z" fill="#34d399" opacity="0.7"/>
        <circle cx="14.2" cy="7" r="1" fill="#ecfdf5" opacity="0.72"/>
        <circle cx="26.2" cy="17.8" r="0.85" fill="#ecfdf5" opacity="0.65"/>
        <path d="M7.8 11.4h4.6" stroke="#ecfdf5" stroke-width="1.2" stroke-linecap="round" opacity="0.82"/>`,

    // 📜 Scroll
    '📜': `
        <rect x="3.4" y="6.8" width="2.2" height="3.2" rx="1.1" fill="#78350f"/>
        <rect x="26.4" y="22.8" width="2.2" height="3.2" rx="1.1" fill="#78350f"/>
        <path d="M8.2 5h16.6c2.1 0 3.7 1.6 3.7 3.7v14.8H8.2V5Z" fill="#b4834c"/>
        <path d="M8.4 5.9h15.9c1.6 0 2.9 1.3 2.9 2.9v14.4H8.4V5.9Z" fill="#fef3c7"/>
        <path d="M8.4 5.9h15.9c1.4 0 2.5.9 2.8 2.2-5.2-.9-12.5-.8-18.7.6V5.9Z" fill="#fffbeb"/>
        <path d="M5.4 5.4c0-1.6 1.3-2.8 2.9-2.8h15.6c1.6 0 2.8 1.2 2.8 2.8v2.2c0 1.4-1.1 2.4-2.5 2.4H8.3c-1.6 0-2.9-1.2-2.9-2.8V5.4Z" fill="#b45309"/>
        <path d="M5.9 5.5c0-1.2 1-2.1 2.2-2.1h15.5c1.2 0 2.1.9 2.1 2.1v1.4c0 1.1-.9 1.9-2 1.9H8.1c-1.2 0-2.2-.9-2.2-2V5.5Z" fill="#f5deb3"/>
        <path d="M6.4 5.4c0-.8.7-1.4 1.5-1.4h15.3c.8 0 1.5.6 1.5 1.4-5.4-.5-11.8-.5-18.3 0Z" fill="#fffbeb"/>
        <path d="M5.4 24.4c0-1.6 1.3-2.8 2.9-2.8h16.5c1.5 0 2.8 1.2 2.8 2.8v1.9c0 1.6-1.3 2.8-2.8 2.8H8.3c-1.6 0-2.9-1.2-2.9-2.8v-1.9Z" fill="#b45309"/>
        <path d="M6 24.6c0-1.1 1-2 2.1-2h16.4c1.1 0 2 .9 2 2v1.2c0 1.1-.9 2-2 2H8.1c-1.1 0-2.1-.9-2.1-2v-1.2Z" fill="#e9c88a"/>
        <path d="M7.2 23.6h16.6" stroke="#fef3c7" stroke-width="1.15" stroke-linecap="round"/>
        <path d="M11.6 12.6h10.2M11.6 15.6h10.2M11.6 18.6h6.4" stroke="#92400e" stroke-width="1.35" stroke-linecap="round" opacity="0.65"/>
        <circle cx="22.1" cy="19.6" r="2.9" fill="#9f1239"/>
        <circle cx="22.1" cy="19.2" r="2.3" fill="#e11d48"/>
        <circle cx="21.4" cy="18.6" r="0.7" fill="#fda4af"/>`,

    // 🧮 Abacus
    '🧮': `
        <rect x="3.2" y="5.6" width="25.6" height="21.2" rx="3.2" fill="#78350f"/>
        <rect x="3.2" y="4.6" width="25.6" height="20.8" rx="3.2" fill="#b45309"/>
        <rect x="5.4" y="7" width="21.2" height="16" rx="1.6" fill="#451a03"/>
        <rect x="5.4" y="7" width="21.2" height="15.2" rx="1.2" fill="#1e293b"/>
        <rect x="5.4" y="9.5" width="21.2" height="1.3" fill="#d97706"/>
        <rect x="5.4" y="14.3" width="21.2" height="1.3" fill="#d97706"/>
        <rect x="5.4" y="19.1" width="21.2" height="1.3" fill="#d97706"/>
        <circle cx="8.1" cy="10.1" r="1.95" fill="#e11d48"/>
        <circle cx="12.1" cy="10.1" r="1.95" fill="#e11d48"/>
        <circle cx="16.1" cy="10.1" r="1.95" fill="#e11d48"/>
        <circle cx="23.9" cy="10.1" r="1.95" fill="#e11d48"/>
        <circle cx="8.1" cy="14.9" r="1.95" fill="#f59e0b"/>
        <circle cx="12.1" cy="14.9" r="1.95" fill="#f59e0b"/>
        <circle cx="19.9" cy="14.9" r="1.95" fill="#f59e0b"/>
        <circle cx="23.9" cy="14.9" r="1.95" fill="#f59e0b"/>
        <circle cx="8.1" cy="19.7" r="1.95" fill="#10b981"/>
        <circle cx="15.9" cy="19.7" r="1.95" fill="#38bdf8"/>
        <circle cx="19.9" cy="19.7" r="1.95" fill="#38bdf8"/>
        <circle cx="23.9" cy="19.7" r="1.95" fill="#38bdf8"/>
        <circle cx="7.4" cy="9.4" r="0.6" fill="#fecdd3"/>
        <circle cx="11.4" cy="9.4" r="0.6" fill="#fecdd3"/>
        <circle cx="15.4" cy="9.4" r="0.6" fill="#fecdd3"/>
        <circle cx="23.2" cy="9.4" r="0.6" fill="#fecdd3"/>
        <circle cx="7.4" cy="14.2" r="0.6" fill="#fef08a"/>
        <circle cx="11.4" cy="14.2" r="0.6" fill="#fef08a"/>
        <circle cx="19.2" cy="14.2" r="0.6" fill="#fef08a"/>
        <circle cx="23.2" cy="14.2" r="0.6" fill="#fef08a"/>
        <circle cx="7.4" cy="19" r="0.6" fill="#a7f3d0"/>
        <circle cx="15.2" cy="19" r="0.6" fill="#e0f2fe"/>
        <circle cx="19.2" cy="19" r="0.6" fill="#e0f2fe"/>
        <circle cx="23.2" cy="19" r="0.6" fill="#e0f2fe"/>
        <path d="M5.2 5.6h21.6" stroke="#fbbf24" stroke-width="1.15" stroke-linecap="round" opacity="0.72"/>`,

    // 🔔 Bell
    '🔔': `
        <path d="M6.2 10.6c-.9 2-1.1 4.2-.5 6.4M25.8 10.6c.9 2 1.1 4.2.5 6.4" stroke="#38bdf8" stroke-width="1.5" stroke-linecap="round" fill="none" opacity="0.88"/>
        <path d="M3.7 11.4c-.7 1.7-.9 3.6-.4 5.5M28.3 11.4c.7 1.7.9 3.6.4 5.5" stroke="#fbbf24" stroke-width="1.25" stroke-linecap="round" fill="none" opacity="0.78"/>
        <circle cx="16" cy="5.2" r="2.6" fill="#b45309"/>
        <circle cx="16" cy="5.2" r="1.45" fill="#fef08a"/>
        <circle cx="16" cy="25.6" r="3.4" fill="#92400e"/>
        <circle cx="15.4" cy="25.1" r="2" fill="#d97706"/>
        <path d="M16 6.1c-4.8 0-8.1 3.7-8.1 8.8 0 3.7-1.1 6-2.7 7.6-.8.8-.3 2.3.9 2.3h19.8c1.2 0 1.7-1.5.9-2.3-1.6-1.6-2.7-3.9-2.7-7.6 0-5.1-3.3-8.8-8.1-8.8Z" fill="#b45309"/>
        <path d="M16 6.8c-4.3 0-7.2 3.3-7.2 8.1 0 3.5-1.1 5.8-2.6 7.4-.3.3-.1.9.4.9h18.8c.5 0 .7-.6.4-.9-1.5-1.6-2.6-3.9-2.6-7.4 0-4.8-2.9-8.1-7.2-8.1Z" fill="#f59e0b"/>
        <path d="M16 6.8c-4.3 0-7.2 3.3-7.2 8.1 0 3.5-1.1 5.8-2.6 7.4-.3.3-.1.9.4.9h9.4V6.8Z" fill="#fcd34d"/>
        <rect x="4.6" y="21.9" width="22.8" height="2.8" rx="1.4" fill="#d97706"/>
        <rect x="5.3" y="22.3" width="16.4" height="1.15" rx="0.58" fill="#fef08a" opacity="0.88"/>
        <path d="M12.4 9.9c-1.3 1.4-2.1 3.6-2.2 6.3-.1 1.4-.4 2.7-.9 3.8" stroke="#fffbeb" stroke-width="1.8" stroke-linecap="round" fill="none" opacity="0.85"/>`,

    // 📈 Rising Chart
    '📈': `
        <rect x="3.2" y="4.2" width="25.6" height="24.2" rx="4" fill="#94a3b8"/>
        <rect x="3.2" y="3.4" width="25.6" height="23.8" rx="4" fill="#f8fafc" stroke="#cbd5e1" stroke-width="0.9"/>
        <rect x="4.8" y="5" width="22.4" height="20.6" rx="2.6" fill="#ffffff"/>
        <path d="M7.2 10h17.6M7.2 15.2h17.6M7.2 20.4h17.6M11.6 7.2v16M16 7.2v16M20.4 7.2v16" stroke="#e2e8f0" stroke-width="1" stroke-linecap="round"/>
        <path d="M7.4 22.8l5-5.6 4.2 2.4 7.4-8.8v12H7.4Z" fill="#a7f3d0" opacity="0.58"/>
        <path d="M7.2 22.4l5.2-5.8 4.2 2.6 7.4-8.9" stroke="#059669" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" fill="none"/>
        <path d="M7.2 21.8l5.2-5.8 4.2 2.6 7-8.4" stroke="#10b981" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" fill="none"/>
        <path d="M19.8 8.8l5.4-.4-.9 5.3-4.5-4.9Z" fill="#059669"/>
        <path d="M20.3 9.2l4.5-.3-.7 4.4-3.8-4.1Z" fill="#34d399"/>
        <circle cx="7.2" cy="22" r="1.5" fill="#059669"/>
        <circle cx="12.4" cy="16.2" r="1.5" fill="#10b981"/>
        <circle cx="16.6" cy="18.8" r="1.5" fill="#10b981"/>
        <circle cx="12.1" cy="15.9" r="0.55" fill="#ecfdf5"/>
        <circle cx="16.3" cy="18.5" r="0.55" fill="#ecfdf5"/>
        <path d="M6.8 23.2h18.4" stroke="#475569" stroke-width="1.5" stroke-linecap="round"/>`,

    // 📝 Memo
    '📝': `
        <rect x="4.6" y="4.6" width="18.8" height="23.8" rx="2.6" fill="#94a3b8"/>
        <rect x="3.8" y="3.6" width="18.8" height="23.8" rx="2.6" fill="#fffdf7" stroke="#cbd5e1" stroke-width="1"/>
        <path d="M18.4 3.6l4.2 4.2h-2.8c-.8 0-1.4-.6-1.4-1.4V3.6Z" fill="#cbd5e1"/>
        <path d="M6.6 8.8h8.8M6.6 12.6h12.2M6.6 16.4h10.4M6.6 20.2h7.6M6.6 24h5.6" stroke="#94a3b8" stroke-width="1.5" stroke-linecap="round"/>
        <path d="M6.6 8.8h6" stroke="#0ea5e9" stroke-width="1.5" stroke-linecap="round"/>
        <path d="M13.5 23.4l2.2-5.1 2.9 2.9-5.1 2.2Z" fill="#fde68a"/>
        <path d="M13.5 23.4l1.1-2.5 1.4 1.4-2.5 1.1Z" fill="#1e293b"/>
        <path d="M15.7 18.3l9.2-9.2 2.9 2.9-9.2 9.2-2.9-2.9Z" fill="#f59e0b"/>
        <path d="M15.7 18.3l9.2-9.2 1.5 1.5-9.2 9.2-1.5-1.5Z" fill="#fde047"/>
        <path d="M23.7 7.9l1.8-1.8 2.9 2.9-1.8 1.8-2.9-2.9Z" fill="#cbd5e1"/>
        <path d="M25.5 6.1l1.2-1.2c.8-.8 2-.8 2.8 0 .8.8.8 2 0 2.8l-1.2 1.2-2.8-2.8Z" fill="#fb7185"/>
        <circle cx="28.1" cy="6.4" r="0.65" fill="#fecdd3"/>`,

    // ✏️ Pencil
    '✏️': `
        <path d="M4.2 27.8l2.3-7.6 5.3 5.3-7.6 2.3Z" fill="#d97706"/>
        <path d="M4.2 27.8l2.3-7.6 2.7 2.7-5 4.9Z" fill="#fde68a"/>
        <path d="M4.2 27.8l1.1-3.6 2.5 2.5-3.6 1.1Z" fill="#1e293b"/>
        <path d="M6.5 20.2L20.4 6.3l5.3 5.3L11.8 25.5l-5.3-5.3Z" fill="#d97706"/>
        <path d="M6.5 20.2L20.4 6.3l2.2 2.2L8.7 22.4l-2.2-2.2Z" fill="#fef08a"/>
        <path d="M8.7 22.4L22.6 8.5l2 2L10.7 24.4l-2-2Z" fill="#facc15"/>
        <path d="M10.7 24.4L24.6 10.5l1.1 1.1L11.8 25.5l-1.1-1.1Z" fill="#b45309"/>
        <path d="M19.8 5.7l2.5-2.5 5.3 5.3-2.5 2.5-5.3-5.3Z" fill="#64748b"/>
        <path d="M20.3 6.2l2.5-2.5 2.7 2.7-2.5 2.5-2.7-2.7Z" fill="#e2e8f0"/>
        <path d="M21.4 7.3l2.5-2.5.7.7-2.5 2.5-.7-.7Z" fill="#94a3b8"/>
        <path d="M22.3 3.2l1.4-1.4c1.3-1.3 3.4-1.3 4.7 0 1.3 1.3 1.3 3.4 0 4.7L27 7.9l-4.7-4.7Z" fill="#e11d48"/>
        <path d="M22.3 3.2l1.4-1.4c1.3-1.3 3.4-1.3 4.7 0l-3.8 3.8-2.3-2.4Z" fill="#fb7185"/>
        <path d="M24.2 3.4c.7-.7 1.7-.9 2.6-.5" stroke="#ffe4e6" stroke-width="1" stroke-linecap="round" fill="none"/>`,

    // 📐 Triangle Ruler
    '📐': `
        <path d="M4.6 27.6V5.1c0-1.1 1.3-1.7 2.1-.9l21.1 21.1c.8.8.2 2.3-.9 2.3H4.6Zm4.9-11.9v6.4h6.4l-6.4-6.4Z" fill="#b45309"/>
        <path d="M4.6 26.2V4.5c0-1 1.2-1.5 1.9-.8l20.8 20.8c.7.7.2 1.7-.8 1.7H4.6Zm4.9-10.5v6.4h6.4l-6.4-6.4Z" fill="#f59e0b"/>
        <path d="M4.6 26.2V4.5c0-1 1.2-1.5 1.9-.8L18 15.2l-3.8 3.8-4.7-4.7v11.9H4.6Z" fill="#fde047" opacity="0.65"/>
        <path d="M9.5 15.7v6.4h6.4l-6.4-6.4Z" fill="none" stroke="#b45309" stroke-width="0.95" stroke-linejoin="round"/>
        <path d="M8.2 26.2v-2.2M11.2 26.2v-1.4M14.2 26.2v-2.2M17.2 26.2v-1.4M20.2 26.2v-2.2M23.2 26.2v-1.4" stroke="#78350f" stroke-width="1.15" stroke-linecap="round"/>
        <path d="M4.6 8.6h2.1M4.6 11.8h1.3M4.6 15h2.1M4.6 18.2h1.3M4.6 21.4h2.1" stroke="#78350f" stroke-width="1.15" stroke-linecap="round"/>
        <path d="M6.4 5.8l18.3 18.3" stroke="#fef9c3" stroke-width="1.1" stroke-linecap="round" opacity="0.82"/>`,

    // 📏 Ruler
    '📏': `
        <g transform="rotate(-45 16 16)">
            <rect x="2.2" y="12.2" width="27.6" height="8.4" rx="2.1" fill="#92400e"/>
            <rect x="2.2" y="11.2" width="27.6" height="8.2" rx="2.1" fill="#f59e0b"/>
            <rect x="2.9" y="11.9" width="26.2" height="3.2" rx="1.2" fill="#fde047" opacity="0.72"/>
            <path d="M6 11.2v3.6M8.8 11.2v2.2M11.6 11.2v3.6M14.4 11.2v2.2M17.2 11.2v3.6M20 11.2v2.2M22.8 11.2v3.6M25.6 11.2v2.2" stroke="#78350f" stroke-width="1.2" stroke-linecap="round"/>
            <path d="M3.8 17.5h24.4" stroke="#d97706" stroke-width="0.95" stroke-linecap="round" opacity="0.6"/>
        </g>`,

    // 🎓 Graduation Cap
    '🎓': `
        <path d="M7.6 14.8v6.8c0 2.5 3.8 4.6 8.4 4.6s8.4-2.1 8.4-4.6v-6.8l-8.4 4.2-8.4-4.2Z" fill="#1e1b4b"/>
        <path d="M8.3 15.2v6.1c0 1.9 3.4 3.7 7.7 3.7v-5.9l-7.7-3.9Z" fill="#3730a3"/>
        <path d="M24.4 15.2v6.1c0 1.9-3.4 3.7-7.7 3.7v-5.9l7.7-3.9Z" fill="#312e81"/>
        <path d="M16 7.4L2.2 13.7 16 20l13.8-6.3L16 7.4Z" fill="#0f172a"/>
        <path d="M16 6.4L2.2 12.7 16 19l13.8-6.3L16 6.4Z" fill="#312e81"/>
        <path d="M16 6.4L2.2 12.7 16 19V6.4Z" fill="#4f46e5"/>
        <path d="M4.2 12.7L16 7.4l4.5 2L8.4 14.7l-4.2-2Z" fill="#818cf8" opacity="0.48"/>
        <path d="M16 12.7l9.2 3.2v6.2" stroke="#f59e0b" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" fill="none"/>
        <circle cx="16" cy="12.7" r="1.7" fill="#d97706"/>
        <circle cx="15.7" cy="12.4" r="1" fill="#fef08a"/>
        <path d="M25.2 20.6l-1.9 5.6h3.8l-1.9-5.6Z" fill="#f59e0b"/>
        <path d="M25.2 20.6l-1.6 5.6h1.6v-5.6Z" fill="#fde047"/>
        <rect x="23.9" y="20.4" width="2.6" height="1.6" rx="0.8" fill="#d97706"/>`,

    // 📓 Notebook
    '📓': `
        <path d="M7.2 3.8h17.4c1.5 0 2.6 1.1 2.6 2.6v20c0 1.5-1.1 2.6-2.6 2.6H7.2c-1.5 0-2.6-1.1-2.6-2.6v-20c0-1.5 1.1-2.6 2.6-2.6Z" fill="#0f172a"/>
        <path d="M7.2 3h17.4c1.5 0 2.6 1.1 2.6 2.6v19.2c0 1.5-1.1 2.6-2.6 2.6H7.2c-1.5 0-2.6-1.1-2.6-2.6V5.6C4.6 4.1 5.7 3 7.2 3Z" fill="#334155"/>
        <path d="M7.2 3h3v24.4h-3c-1.5 0-2.6-1.1-2.6-2.6V5.6C4.6 4.1 5.7 3 7.2 3Z" fill="#1e293b"/>
        <path d="M10.4 3h14.2c1.5 0 2.6 1.1 2.6 2.6v1.2c-5-.6-11.2-.6-16.8 0V3Z" fill="#475569"/>
        <rect x="6.4" y="25.2" width="19.8" height="2.6" rx="1" fill="#f8fafc"/>
        <path d="M7 26.5h18.6" stroke="#cbd5e1" stroke-width="0.9"/>
        <rect x="13" y="8" width="11.2" height="7.4" rx="1.2" fill="#f8fafc"/>
        <path d="M14.8 10.6h7.6M14.8 13.1h5.4" stroke="#64748b" stroke-width="1.2" stroke-linecap="round"/>
        <path d="M8.8 6.4h1.4M8.8 10.4h1.4M8.8 14.4h1.4M8.8 18.4h1.4M8.8 22.4h1.4" stroke="#94a3b8" stroke-width="1.15" stroke-linecap="round"/>`,

    // 📔 Decorative Notebook
    '📔': `
        <path d="M7.2 3.8h17.4c1.5 0 2.6 1.1 2.6 2.6v20c0 1.5-1.1 2.6-2.6 2.6H7.2c-1.5 0-2.6-1.1-2.6-2.6v-20c0-1.5 1.1-2.6 2.6-2.6Z" fill="#881337"/>
        <path d="M7.2 3h17.4c1.5 0 2.6 1.1 2.6 2.6v19.2c0 1.5-1.1 2.6-2.6 2.6H7.2c-1.5 0-2.6-1.1-2.6-2.6V5.6C4.6 4.1 5.7 3 7.2 3Z" fill="#f43f5e"/>
        <path d="M7.2 3h3.2v24.4H7.2c-1.5 0-2.6-1.1-2.6-2.6V5.6C4.6 4.1 5.7 3 7.2 3Z" fill="#be123c"/>
        <path d="M10.4 3h14.2c1.5 0 2.6 1.1 2.6 2.6v2c-4.8-.9-11.2-.9-16.8 0V3Z" fill="#fda4af" opacity="0.58"/>
        <rect x="6.4" y="25.2" width="19.8" height="2.6" rx="1" fill="#fffbeb"/>
        <path d="M7 26.5h18.6" stroke="#d6cab3" stroke-width="0.9"/>
        <rect x="21.4" y="3" width="2.5" height="22.4" fill="#fbbf24"/>
        <rect x="21.4" y="3" width="1" height="22.4" fill="#fef08a"/>
        <ellipse cx="16" cy="13.2" rx="4.2" ry="5" fill="#fffdf7"/>
        <path d="M16 10l1.1 2.3 2.5.3-1.8 1.7.4 2.5-2.2-1.2-2.2 1.2.4-2.5-1.8-1.7 2.5-.3L16 10Z" fill="#f59e0b"/>
        <circle cx="16" cy="13.5" r="0.85" fill="#fef9c3"/>`,

    // 📒 Ledger
    '📒': `
        <path d="M7.6 3.8h17c1.5 0 2.6 1.1 2.6 2.6v20c0 1.5-1.1 2.6-2.6 2.6h-17c-1.5 0-2.6-1.1-2.6-2.6v-20c0-1.5 1.1-2.6 2.6-2.6Z" fill="#b45309"/>
        <path d="M7.6 3h17c1.5 0 2.6 1.1 2.6 2.6v19.2c0 1.5-1.1 2.6-2.6 2.6h-17c-1.5 0-2.6-1.1-2.6-2.6V5.6C5 4.1 6.1 3 7.6 3Z" fill="#facc15"/>
        <path d="M7.6 3h17c1.5 0 2.6 1.1 2.6 2.6v2.2c-5.2-1-12.5-1-19.6 0V5.6C5 4.1 6.1 3 7.6 3Z" fill="#fef08a"/>
        <rect x="7" y="25.2" width="19" height="2.6" rx="1" fill="#fffbeb"/>
        <path d="M7.6 26.5h17.8" stroke="#d6cab3" stroke-width="0.9"/>
        <rect x="11.2" y="7.8" width="12.4" height="10.2" rx="1.4" fill="#fffdf7"/>
        <path d="M13 10.7h8.8M13 13.4h8.8M13 16.1h6" stroke="#ca8a04" stroke-width="1.2" stroke-linecap="round" opacity="0.72"/>
        <path d="M3.4 7.2h4.2M3.4 11.4h4.2M3.4 15.6h4.2M3.4 19.8h4.2M3.4 23.6h4.2" stroke="#475569" stroke-width="2" stroke-linecap="round"/>
        <path d="M3.8 6.8h3.4M3.8 11h3.4M3.8 15.2h3.4M3.8 19.4h3.4M3.8 23.2h3.4" stroke="#e2e8f0" stroke-width="0.75" stroke-linecap="round"/>`,

    // 📕 Red Book
    '📕': `
        <path d="M7.2 3.8h17.4c1.5 0 2.6 1.1 2.6 2.6v20c0 1.5-1.1 2.6-2.6 2.6H7.2c-1.5 0-2.6-1.1-2.6-2.6v-20c0-1.5 1.1-2.6 2.6-2.6Z" fill="#881337"/>
        <path d="M7.2 3h17.4c1.5 0 2.6 1.1 2.6 2.6v19.2c0 1.5-1.1 2.6-2.6 2.6H7.2c-1.5 0-2.6-1.1-2.6-2.6V5.6C4.6 4.1 5.7 3 7.2 3Z" fill="#e11d48"/>
        <path d="M7.2 3h3.4v24.4H7.2c-1.5 0-2.6-1.1-2.6-2.6V5.6C4.6 4.1 5.7 3 7.2 3Z" fill="#be123c"/>
        <path d="M10.6 3h14c1.5 0 2.6 1.1 2.6 2.6v1.8c-4.8-.8-11-.8-16.6 0V3Z" fill="#fb7185" opacity="0.68"/>
        <rect x="6.4" y="25.2" width="19.8" height="2.6" rx="1" fill="#fffbeb"/>
        <path d="M7 26.5h18.6" stroke="#d6cab3" stroke-width="0.9"/>
        <rect x="13.4" y="8.4" width="10.4" height="2.2" rx="1" fill="#fde047"/>
        <rect x="13.4" y="12.2" width="7.2" height="1.4" rx="0.7" fill="#fecdd3"/>`,

    // 📗 Green Book
    '📗': `
        <path d="M7.2 3.8h17.4c1.5 0 2.6 1.1 2.6 2.6v20c0 1.5-1.1 2.6-2.6 2.6H7.2c-1.5 0-2.6-1.1-2.6-2.6v-20c0-1.5 1.1-2.6 2.6-2.6Z" fill="#064e3b"/>
        <path d="M7.2 3h17.4c1.5 0 2.6 1.1 2.6 2.6v19.2c0 1.5-1.1 2.6-2.6 2.6H7.2c-1.5 0-2.6-1.1-2.6-2.6V5.6C4.6 4.1 5.7 3 7.2 3Z" fill="#10b981"/>
        <path d="M7.2 3h3.4v24.4H7.2c-1.5 0-2.6-1.1-2.6-2.6V5.6C4.6 4.1 5.7 3 7.2 3Z" fill="#047857"/>
        <path d="M10.6 3h14c1.5 0 2.6 1.1 2.6 2.6v1.8c-4.8-.8-11-.8-16.6 0V3Z" fill="#6ee7b7" opacity="0.68"/>
        <rect x="6.4" y="25.2" width="19.8" height="2.6" rx="1" fill="#fffbeb"/>
        <path d="M7 26.5h18.6" stroke="#d6cab3" stroke-width="0.9"/>
        <rect x="13.4" y="8.4" width="10.4" height="2.2" rx="1" fill="#fde047"/>
        <rect x="13.4" y="12.2" width="7.2" height="1.4" rx="0.7" fill="#d1fae5"/>`,

    // 📘 Blue Book
    '📘': `
        <path d="M7.2 3.8h17.4c1.5 0 2.6 1.1 2.6 2.6v20c0 1.5-1.1 2.6-2.6 2.6H7.2c-1.5 0-2.6-1.1-2.6-2.6v-20c0-1.5 1.1-2.6 2.6-2.6Z" fill="#1e3a8a"/>
        <path d="M7.2 3h17.4c1.5 0 2.6 1.1 2.6 2.6v19.2c0 1.5-1.1 2.6-2.6 2.6H7.2c-1.5 0-2.6-1.1-2.6-2.6V5.6C4.6 4.1 5.7 3 7.2 3Z" fill="#2563eb"/>
        <path d="M7.2 3h3.4v24.4H7.2c-1.5 0-2.6-1.1-2.6-2.6V5.6C4.6 4.1 5.7 3 7.2 3Z" fill="#1d4ed8"/>
        <path d="M10.6 3h14c1.5 0 2.6 1.1 2.6 2.6v1.8c-4.8-.8-11-.8-16.6 0V3Z" fill="#93c5fd" opacity="0.62"/>
        <rect x="6.4" y="25.2" width="19.8" height="2.6" rx="1" fill="#fffbeb"/>
        <path d="M7 26.5h18.6" stroke="#d6cab3" stroke-width="0.9"/>
        <rect x="13.4" y="8.4" width="10.4" height="2.2" rx="1" fill="#fde047"/>
        <rect x="13.4" y="12.2" width="7.2" height="1.4" rx="0.7" fill="#dbeafe"/>`,

    // 📙 Orange Book
    '📙': `
        <path d="M7.2 3.8h17.4c1.5 0 2.6 1.1 2.6 2.6v20c0 1.5-1.1 2.6-2.6 2.6H7.2c-1.5 0-2.6-1.1-2.6-2.6v-20c0-1.5 1.1-2.6 2.6-2.6Z" fill="#9a3412"/>
        <path d="M7.2 3h17.4c1.5 0 2.6 1.1 2.6 2.6v19.2c0 1.5-1.1 2.6-2.6 2.6H7.2c-1.5 0-2.6-1.1-2.6-2.6V5.6C4.6 4.1 5.7 3 7.2 3Z" fill="#f97316"/>
        <path d="M7.2 3h3.4v24.4H7.2c-1.5 0-2.6-1.1-2.6-2.6V5.6C4.6 4.1 5.7 3 7.2 3Z" fill="#c2410c"/>
        <path d="M10.6 3h14c1.5 0 2.6 1.1 2.6 2.6v1.8c-4.8-.8-11-.8-16.6 0V3Z" fill="#fdba74" opacity="0.68"/>
        <rect x="6.4" y="25.2" width="19.8" height="2.6" rx="1" fill="#fffbeb"/>
        <path d="M7 26.5h18.6" stroke="#d6cab3" stroke-width="0.9"/>
        <rect x="13.4" y="8.4" width="10.4" height="2.2" rx="1" fill="#fef08a"/>
        <rect x="13.4" y="12.2" width="7.2" height="1.4" rx="0.7" fill="#ffedd5"/>`,

    // 🔖 Bookmark
    '🔖': `
        <path d="M14.2 5.4C14.2 3 17.8 3 17.8 5.4" stroke="#b45309" stroke-width="1.6" stroke-linecap="round" fill="none"/>
        <path d="M9.6 6.2h12.8c1.2 0 2.2 1 2.2 2.2v19.8c0 .9-1 1.4-1.7.8L16 23.6l-6.9 5.4c-.7.6-1.7.1-1.7-.8V8.4c0-1.2 1-2.2 2.2-2.2Z" fill="#881337"/>
        <path d="M9.6 5.4h12.8c1.2 0 2.2 1 2.2 2.2v19.2c0 .8-.9 1.3-1.6.8L16 22.1l-7 5.5c-.7.5-1.6 0-1.6-.8V7.6c0-1.2 1-2.2 2.2-2.2Z" fill="#e11d48"/>
        <path d="M9.6 5.4H16v16.7l-7 5.5c-.7.5-1.6 0-1.6-.8V7.6c0-1.2 1-2.2 2.2-2.2Z" fill="#f43f5e"/>
        <path d="M11 7.6h10v16l-5-3.9-5 3.9v-16Z" fill="none" stroke="#fde047" stroke-width="1.15" stroke-linejoin="round" opacity="0.88"/>
        <circle cx="16" cy="9.2" r="2.1" fill="#b45309"/>
        <circle cx="16" cy="9.2" r="1.15" fill="#fef08a"/>
        <path d="M16 12.8l.95 2 2.2.3-1.6 1.5.4 2.1-1.95-1-1.95 1 .4-2.1-1.6-1.5 2.2-.3.95-2Z" fill="#fde047"/>`,

    // 📌 Pushpin
    '📌': `
        <path d="M14.1 17.9L5.9 26.1l-.5 1.8 1.8-.5 8.2-8.2-1.3-1.3Z" fill="#64748b"/>
        <path d="M14.1 17.5L5.8 25.8l1.2.4 7.7-7.7-.6-1Z" fill="#e2e8f0"/>
        <ellipse cx="16.4" cy="16.1" rx="7.6" ry="3.4" transform="rotate(45 16.4 16.1)" fill="#9f1239"/>
        <ellipse cx="16" cy="15.5" rx="7.3" ry="3.1" transform="rotate(45 16 15.5)" fill="#e11d48"/>
        <ellipse cx="15.4" cy="14.9" rx="6.5" ry="2.2" transform="rotate(45 15.4 14.9)" fill="#fb7185" opacity="0.58"/>
        <path d="M14.2 12.6l5.2 5.2 4.6-4.6-5.2-5.2-4.6 4.6Z" fill="#be123c"/>
        <path d="M14.6 12.2l4.5 4.5 4.3-4.3-4.5-4.5-4.3 4.3Z" fill="#f43f5e"/>
        <path d="M14.6 12.2l2.1 2.1 4.3-4.3-2.1-2.1-4.3 4.3Z" fill="#fda4af" opacity="0.48"/>
        <ellipse cx="22.1" cy="10" rx="6.2" ry="3.3" transform="rotate(45 22.1 10)" fill="#9f1239"/>
        <ellipse cx="21.7" cy="9.5" rx="5.8" ry="2.9" transform="rotate(45 21.7 9.5)" fill="#f43f5e"/>
        <ellipse cx="21.1" cy="8.9" rx="4" ry="1.4" transform="rotate(45 21.1 8.9)" fill="#fda4af"/>
        <circle cx="19.5" cy="7.3" r="0.9" fill="#fff1f2"/>`,

    // 📋 Clipboard
    '📋': `
        <rect x="4.8" y="6.2" width="22.4" height="23.2" rx="3.2" fill="#78350f"/>
        <rect x="4.8" y="5.2" width="22.4" height="22.8" rx="3.2" fill="#b45309"/>
        <rect x="7" y="7.8" width="18" height="17.8" rx="1.6" fill="#cbd5e1"/>
        <rect x="7" y="7.2" width="18" height="17.6" rx="1.6" fill="#fffdf7"/>
        <path d="M9.6 13.3l1.1 1.1 2-2.2M9.6 17.6l1.1 1.1 2-2.2M9.6 21.8l1.1 1.1 2-2.2" stroke="#10b981" stroke-width="1.45" stroke-linecap="round" stroke-linejoin="round" fill="none"/>
        <path d="M14.4 13.6h8M14.4 17.9h8M14.4 22.1h6.2" stroke="#94a3b8" stroke-width="1.45" stroke-linecap="round"/>
        <path d="M12.2 5.4c0-1.9 1.7-3.4 3.8-3.4s3.8 1.5 3.8 3.4" stroke="#475569" stroke-width="1.8" fill="none"/>
        <rect x="10.4" y="4.8" width="11.2" height="4.4" rx="1.6" fill="#475569"/>
        <rect x="10.8" y="4.4" width="10.4" height="3.2" rx="1.2" fill="#cbd5e1"/>
        <rect x="12.2" y="5.1" width="5.2" height="1" rx="0.5" fill="#f8fafc"/>`,

    // 📊 Bar Chart
    '📊': `
        <rect x="3.2" y="4.2" width="25.6" height="24.2" rx="4" fill="#94a3b8"/>
        <rect x="3.2" y="3.4" width="25.6" height="23.8" rx="4" fill="#f8fafc" stroke="#cbd5e1" stroke-width="0.9"/>
        <rect x="4.8" y="5" width="22.4" height="20.6" rx="2.6" fill="#ffffff"/>
        <path d="M7 9.6h18M7 14.4h18M7 19.2h18" stroke="#e2e8f0" stroke-width="1" stroke-linecap="round"/>
        <rect x="7.8" y="16.4" width="4.4" height="7" rx="1" fill="#be123c"/>
        <rect x="7.8" y="15.8" width="4.4" height="7" rx="1" fill="#f43f5e"/>
        <rect x="8.4" y="16.4" width="1.4" height="5.8" rx="0.6" fill="#fda4af" opacity="0.72"/>
        <rect x="13.8" y="11.6" width="4.4" height="11.8" rx="1" fill="#b45309"/>
        <rect x="13.8" y="11" width="4.4" height="11.8" rx="1" fill="#f59e0b"/>
        <rect x="14.4" y="11.6" width="1.4" height="10.6" rx="0.6" fill="#fde047" opacity="0.8"/>
        <rect x="19.8" y="7.8" width="4.4" height="15.6" rx="1" fill="#047857"/>
        <rect x="19.8" y="7.2" width="4.4" height="15.6" rx="1" fill="#10b981"/>
        <rect x="20.4" y="7.8" width="1.4" height="14.4" rx="0.6" fill="#6ee7b7" opacity="0.8"/>
        <path d="M6.4 23.4h19.2" stroke="#475569" stroke-width="1.6" stroke-linecap="round"/>`,

    // 🖊️ Pen
    '🖊️': `
        <path d="M24.2 5l2.8-2.4c.7-.6 1.8-.5 2.4.2.6.7.5 1.8-.2 2.4l-2.4 2.8-2.6-3Z" fill="#64748b"/>
        <path d="M24.6 5.2l2.4-2.1c.4-.3 1-.3 1.4.1l-3.1 2.7-.7-.7Z" fill="#e2e8f0"/>
        <path d="M4.6 27.4l2.2-6.2 4 4-6.2 2.2Z" fill="#94a3b8"/>
        <path d="M4.6 27.4l2.2-6.2 2 2-4.2 4.2Z" fill="#e2e8f0"/>
        <circle cx="4.8" cy="27.2" r="1.2" fill="#1e293b"/>
        <path d="M6.8 21.2L22.2 5.8l4 4L10.8 25.2l-4-4Z" fill="#1d4ed8"/>
        <path d="M6.8 21.2L22.2 5.8l2.2 2.2L9 23.4l-2.2-2.2Z" fill="#38bdf8"/>
        <path d="M9.6 18.4L20.8 7.2l.9.9L10.5 19.3l-.9-.9Z" fill="#e0f2fe" opacity="0.72"/>
        <path d="M16.2 8.2l6.2-2.6c.6-.2 1.2.4.9 1l-.9 1.3-5.4 2.2-.8-1.9Z" fill="#475569"/>
        <path d="M16.6 8.5l5.6-2.3-.5.9-4.7 2-.4-.6Z" fill="#cbd5e1"/>
        <path d="M10.4 17.6l4 4-1.3 1.3-4-4 1.3-1.3Z" fill="#cbd5e1"/>
        <path d="M17.8 10.2l4 4-1.1 1.1-4-4 1.1-1.1Z" fill="#cbd5e1"/>`,

    // 🖍️ Crayon
    '🖍️': `
        <path d="M4.2 27.8l2.1-6.8 4.7 4.7-6.8 2.1Z" fill="#be123c"/>
        <path d="M4.2 27.8l2.1-6.8 2.4 2.4-4.5 4.4Z" fill="#fb7185"/>
        <path d="M5.6 20.4l6 6L26.8 11.2c1.6-1.6 1.6-4.2 0-5.8-1.6-1.6-4.2-1.6-5.8 0L5.6 20.4Z" fill="#9f1239"/>
        <path d="M5.6 20.4l5.2 5.2L26.2 10.2c1.3-1.3 1.3-3.5 0-4.8s-3.5-1.3-4.8 0L5.6 20.4Z" fill="#f43f5e"/>
        <path d="M8.8 17.2l5.8 5.8 9.2-9.2-5.8-5.8-9.2 9.2Z" fill="#fff1f2"/>
        <path d="M10.4 15.6l5.8 5.8 1.5-1.5-5.8-5.8-1.5 1.5Z" fill="#881337"/>
        <path d="M16.9 9.1l5.8 5.8 1.5-1.5-5.8-5.8-1.5 1.5Z" fill="#881337"/>
        <ellipse cx="16.4" cy="15.6" rx="3.4" ry="2.1" transform="rotate(-45 16.4 15.6)" fill="#4c0519"/>
        <path d="M6.8 19.2L22 4c1-.9 2.3-1.1 3.3-.6L10.2 18.5l-3.4.7Z" fill="#fda4af" opacity="0.62"/>`,

    // ✂️ Scissors
    '✂️': `
        <path d="M14.2 14.5l9.4-9.8c1-1 2.7-.9 3.4.3l-9.2 12.2-3.6-2.7Z" fill="#64748b"/>
        <path d="M14.6 14.8l9-9.4c.7-.7 1.7-.7 2.2-.2l-8.4 11.4-2.8-1.8Z" fill="#e2e8f0"/>
        <path d="M17.8 14.5L8.4 4.7c-1-1-2.7-.9-3.4.3l9.2 12.2 3.6-2.7Z" fill="#475569"/>
        <path d="M17.4 14.8L8.4 5.4c-.7-.7-1.7-.7-2.2-.2l8.4 11.4 2.8-1.8Z" fill="#cbd5e1"/>
        <path d="M12.8 17.6l-1.6 2.1M19.2 17.6l1.6 2.1" stroke="#9f1239" stroke-width="2.6" stroke-linecap="round"/>
        <path fill-rule="evenodd" d="M9.2 20a4.6 4.6 0 1 0 0 9.2 4.6 4.6 0 0 0 0-9.2Zm0 2.4a2.2 2.2 0 1 1 0 4.4 2.2 2.2 0 0 1 0-4.4Z" fill="#9f1239"/>
        <path fill-rule="evenodd" d="M9.2 19.7a4.3 4.3 0 1 0 0 8.6 4.3 4.3 0 0 0 0-8.6Zm0 2.2a2.1 2.1 0 1 1 0 4.2 2.1 2.1 0 0 1 0-4.2Z" fill="#f43f5e"/>
        <path fill-rule="evenodd" d="M22.8 20a4.6 4.6 0 1 0 0 9.2 4.6 4.6 0 0 0 0-9.2Zm0 2.4a2.2 2.2 0 1 1 0 4.4 2.2 2.2 0 0 1 0-4.4Z" fill="#9f1239"/>
        <path fill-rule="evenodd" d="M22.8 19.7a4.3 4.3 0 1 0 0 8.6 4.3 4.3 0 0 0 0-8.6Zm0 2.2a2.1 2.1 0 1 1 0 4.2 2.1 2.1 0 0 1 0-4.2Z" fill="#e11d48"/>
        <circle cx="16" cy="15.4" r="2.1" fill="#b45309"/>
        <circle cx="16" cy="15.4" r="1.15" fill="#fde047"/>
        <path d="M12.6 8.4l1.4 1.6M19.4 8.4L18 10" stroke="#ffffff" stroke-width="0.95" stroke-linecap="round" opacity="0.8"/>`,

    // 📁 Folder
    '📁': `
        <path d="M3.4 9.2c0-1.8 1.4-3.2 3.2-3.2h5.8c1 0 1.9.5 2.5 1.3l1.1 1.5h9.4c1.8 0 3.2 1.4 3.2 3.2v12.2c0 1.8-1.4 3.2-3.2 3.2H6.6c-1.8 0-3.2-1.4-3.2-3.2V9.2Z" fill="#b45309"/>
        <path d="M3.4 8.6c0-1.6 1.3-2.9 2.9-2.9h5.9c1 0 1.8.5 2.4 1.2l1.1 1.4h9.9c1.6 0 2.9 1.3 2.9 2.9v11.6c0 1.6-1.3 2.9-2.9 2.9H6.3c-1.6 0-2.9-1.3-2.9-2.9V8.6Z" fill="#d97706"/>
        <rect x="6" y="10.2" width="19.6" height="5.6" rx="1.4" fill="#cbd5e1"/>
        <rect x="6.2" y="9.8" width="19.2" height="5.6" rx="1.2" fill="#fffdf7"/>
        <path d="M8.8 12.1h9.2" stroke="#94a3b8" stroke-width="1.2" stroke-linecap="round"/>
        <path d="M3.4 14c0-1.4 1.1-2.5 2.5-2.5h20.2c1.4 0 2.5 1.1 2.5 2.5v9.8c0 1.8-1.4 3.2-3.2 3.2H6.6c-1.8 0-3.2-1.4-3.2-3.2V14Z" fill="#f59e0b"/>
        <path d="M3.4 14c0-1.4 1.1-2.5 2.5-2.5h20.2c1.4 0 2.5 1.1 2.5 2.5v1.6c-7.8-1-17.4-1-25.2 0V14Z" fill="#fde047"/>
        <path d="M5.6 13h18.8" stroke="#fffbeb" stroke-width="1.2" stroke-linecap="round" opacity="0.72"/>`,

    // 📅 Calendar
    '📅': `
        <rect x="3.4" y="6.8" width="25.2" height="22" rx="3.4" fill="#94a3b8"/>
        <rect x="3.4" y="5.8" width="25.2" height="21.8" rx="3.4" fill="#fffdf7" stroke="#cbd5e1" stroke-width="0.9"/>
        <path d="M3.4 9.2c0-1.9 1.5-3.4 3.4-3.4h18.4c1.9 0 3.4 1.5 3.4 3.4v3.4H3.4V9.2Z" fill="#e11d48"/>
        <path d="M3.4 9.2c0-1.9 1.5-3.4 3.4-3.4h18.4c1.2 0 2.3.6 2.9 1.6-6.2-.6-16.4-.6-24.7.2V9.2Z" fill="#fb7185" opacity="0.7"/>
        <rect x="8.6" y="2.8" width="3.2" height="5.8" rx="1.6" fill="#475569"/>
        <rect x="20.2" y="2.8" width="3.2" height="5.8" rx="1.6" fill="#475569"/>
        <rect x="9.3" y="3.5" width="1.1" height="3.8" rx="0.55" fill="#e2e8f0"/>
        <rect x="20.9" y="3.5" width="1.1" height="3.8" rx="0.55" fill="#e2e8f0"/>
        <rect x="6.8" y="15.2" width="3.4" height="3" rx="0.8" fill="#cbd5e1"/>
        <rect x="12" y="15.2" width="3.4" height="3" rx="0.8" fill="#cbd5e1"/>
        <rect x="17.2" y="15.2" width="3.4" height="3" rx="0.8" fill="#e11d48"/>
        <rect x="22.4" y="15.2" width="3.4" height="3" rx="0.8" fill="#cbd5e1"/>
        <rect x="6.8" y="20" width="3.4" height="3" rx="0.8" fill="#cbd5e1"/>
        <rect x="12" y="20" width="3.4" height="3" rx="0.8" fill="#10b981"/>
        <rect x="17.2" y="20" width="3.4" height="3" rx="0.8" fill="#cbd5e1"/>
        <rect x="22.4" y="20" width="3.4" height="3" rx="0.8" fill="#cbd5e1"/>
        <circle cx="18.9" cy="16.7" r="0.6" fill="#ffe4e6"/>`,

    // 🗃️ File Box
    '🗃️': `
        <path d="M5.2 12.2l2.6-6.2c.4-.9 1.3-1.4 2.3-1.4h11.8c1 0 1.9.5 2.3 1.4l2.6 6.2H5.2Z" fill="#334155"/>
        <rect x="8.2" y="6.8" width="15.6" height="5.8" rx="1.2" fill="#f43f5e"/>
        <rect x="9.6" y="8.2" width="12.8" height="4.8" rx="1.1" fill="#fde047"/>
        <rect x="11" y="9.8" width="10" height="3.8" rx="1" fill="#38bdf8"/>
        <path d="M10.4 6.8h4.2l.8 1.4h-5V6.8Z" fill="#fda4af"/>
        <path d="M16.2 8.2h4.2l.8 1.4h-5V8.2Z" fill="#fef08a"/>
        <path d="M3.2 12.6h25.6v13.8c0 1.5-1.2 2.6-2.6 2.6H5.8c-1.4 0-2.6-1.1-2.6-2.6V12.6Z" fill="#1e293b"/>
        <path d="M3.2 12.2h25.6v13.2c0 1.4-1.2 2.6-2.6 2.6H5.8c-1.4 0-2.6-1.2-2.6-2.6V12.2Z" fill="#475569"/>
        <path d="M3.2 12.2h25.6v2.2H3.2v-2.2Z" fill="#94a3b8"/>
        <rect x="9.8" y="17.8" width="12.4" height="5.8" rx="1.4" fill="#cbd5e1"/>
        <rect x="10.4" y="18.4" width="11.2" height="4.6" rx="1" fill="#f8fafc"/>
        <rect x="13" y="19.9" width="6" height="1.6" rx="0.8" fill="#475569"/>`,

    // 🔤 ABCs
    '🔤': `
        <rect x="2.8" y="3.8" width="26.4" height="25.2" rx="5.5" fill="#1e3a8a"/>
        <rect x="2.8" y="2.8" width="26.4" height="24.8" rx="5.5" fill="#2563eb"/>
        <path d="M8.3 2.8h15.4c3 0 5.5 2.5 5.5 5.5v3.2c-6.8-1.4-18.6-1.4-26.4 0V8.3c0-3 2.5-5.5 5.5-5.5Z" fill="#60a5fa" opacity="0.52"/>
        <path d="M5.5 19.8l2.7-8.8h1.7l2.7 8.8h-1.8l-.5-1.9H7.8l-.5 1.9H5.5Zm2.8-3.4h1.6l-.8-3-.8 3Z" fill="#ffffff"/>
        <path d="M13.5 11h3.5c1.5 0 2.4.8 2.4 2.1 0 .8-.4 1.5-1.1 1.8.9.3 1.5 1 1.5 2 0 1.4-1 2.4-2.6 2.4h-3.7V11Zm1.8 3.2h1.3c.6 0 .9-.3.9-.8s-.3-.8-.9-.8h-1.3v1.6Zm0 3.4h1.6c.6 0 1-.4 1-.9s-.4-.9-1-.9h-1.6v1.8Z" fill="#fde047"/>
        <path d="M26.8 18c-.6.9-1.5 1.4-2.7 1.4-2.1 0-3.5-1.6-3.5-4s1.5-4.1 3.6-4.1c1.1 0 2 .5 2.6 1.3l-1.3 1.2c-.3-.5-.7-.8-1.3-.8-.9 0-1.6.9-1.6 2.3s.6 2.3 1.6 2.3c.6 0 1-.3 1.3-.8l1.3 1.2Z" fill="#e0f2fe"/>`,

    // 🔢 Numbers
    '🔢': `
        <rect x="2.8" y="3.8" width="26.4" height="25.2" rx="5.5" fill="#064e3b"/>
        <rect x="2.8" y="2.8" width="26.4" height="24.8" rx="5.5" fill="#059669"/>
        <path d="M8.3 2.8h15.4c3 0 5.5 2.5 5.5 5.5v3.2c-6.8-1.4-18.6-1.4-26.4 0V8.3c0-3 2.5-5.5 5.5-5.5Z" fill="#34d399" opacity="0.52"/>
        <path d="M9.6 14.2V8.9L8 9.9l-.7-1.4L10 6.8h1.6v7.4H9.6Z" fill="#ffffff"/>
        <path d="M17.2 14.2v-1.4l2.5-2.3c.7-.6.9-1.1.9-1.6s-.4-.9-1-.9c-.6 0-1 .4-1.2 1.1l-1.6-.6c.3-1.4 1.4-2.2 2.9-2.2 1.7 0 2.8 1 2.8 2.5 0 1-.5 1.8-1.5 2.7l-1.2 1.1h2.9v1.6h-5.5Z" fill="#fde047"/>
        <path d="M7.6 22.8l1.4-.9c.3.6.7.9 1.3.9.7 0 1.1-.4 1.1-.9s-.4-.9-1.2-.9h-.7v-1.4h.6c.7 0 1.1-.3 1.1-.8s-.4-.8-1-.8c-.5 0-.9.3-1.1.8l-1.4-.8c.4-1 1.4-1.6 2.7-1.6 1.6 0 2.7.9 2.7 2.1 0 .8-.4 1.4-1.2 1.7.9.3 1.4 1 1.4 1.9 0 1.4-1.2 2.3-2.9 2.3-1.5 0-2.5-.7-2.8-1.6Z" fill="#fef08a"/>
        <path d="M20.6 24.2v-1.5h-3.8v-1.4l3.5-5.1h2.2v4.9h1v1.6h-1v1.5h-1.9Zm-1.8-3.1h1.8v-2.6l-1.8 2.6Z" fill="#ffffff"/>`,

    // 💯 Hundred Points
    '💯': `
        <path d="M5.2 21.8c6.2-1.8 14.4-2.2 21.6-.6" stroke="#9f1239" stroke-width="2.6" stroke-linecap="round"/>
        <path d="M5 21.1c6.2-1.8 14.4-2.2 21.6-.6" stroke="#f43f5e" stroke-width="2.1" stroke-linecap="round"/>
        <path d="M7.2 25.9c5.2-1.3 12.1-1.5 17.8-.2" stroke="#9f1239" stroke-width="2.4" stroke-linecap="round"/>
        <path d="M7 25.2c5.2-1.3 12.1-1.5 17.8-.2" stroke="#e11d48" stroke-width="1.9" stroke-linecap="round"/>
        <g transform="translate(0 0.9)">
            <path d="M5.4 17.6V9.2L3.6 10.6 2.8 8.7l3.2-2.6h2.2v11.5H5.4Z" fill="#9f1239"/>
            <path d="M14.4 6c2.7 0 4.5 2.4 4.5 5.9s-1.8 5.9-4.5 5.9-4.5-2.4-4.5-5.9 1.8-5.9 4.5-5.9Zm0 2.5c-1.1 0-1.8 1.3-1.8 3.4s.7 3.4 1.8 3.4 1.8-1.3 1.8-3.4-.7-3.4-1.8-3.4Z" fill="#9f1239"/>
            <path d="M24.2 6c2.7 0 4.5 2.4 4.5 5.9s-1.8 5.9-4.5 5.9-4.5-2.4-4.5-5.9 1.8-5.9 4.5-5.9Zm0 2.5c-1.1 0-1.8 1.3-1.8 3.4s.7 3.4 1.8 3.4 1.8-1.3 1.8-3.4-.7-3.4-1.8-3.4Z" fill="#9f1239"/>
        </g>
        <path d="M5.4 17.6V9.2L3.6 10.6 2.8 8.7l3.2-2.6h2.2v11.5H5.4Z" fill="#f43f5e"/>
        <path d="M14.4 6c2.7 0 4.5 2.4 4.5 5.9s-1.8 5.9-4.5 5.9-4.5-2.4-4.5-5.9 1.8-5.9 4.5-5.9Zm0 2.5c-1.1 0-1.8 1.3-1.8 3.4s.7 3.4 1.8 3.4 1.8-1.3 1.8-3.4-.7-3.4-1.8-3.4Z" fill="#e11d48"/>
        <path d="M24.2 6c2.7 0 4.5 2.4 4.5 5.9s-1.8 5.9-4.5 5.9-4.5-2.4-4.5-5.9 1.8-5.9 4.5-5.9Zm0 2.5c-1.1 0-1.8 1.3-1.8 3.4s.7 3.4 1.8 3.4 1.8-1.3 1.8-3.4-.7-3.4-1.8-3.4Z" fill="#f43f5e"/>
        <path d="M5.2 6.8h2v2.2h-2zM13 7.1c.9-.6 2-.6 2.8 0M22.8 7.1c.9-.6 2-.6 2.8 0" stroke="#fecdd3" stroke-width="0.9" stroke-linecap="round" fill="none" opacity="0.88"/>`,

    // 📰 Newspaper
    '📰': `
        <rect x="2.8" y="6.8" width="26.4" height="20.4" rx="2.6" fill="#64748b"/>
        <rect x="2.8" y="5.8" width="26.4" height="20.4" rx="2.6" fill="#cbd5e1" stroke="#94a3b8" stroke-width="0.7"/>
        <path d="M2.8 8.4c0-1.4 1.2-2.6 2.6-2.6h19.2v18c0 1.4 1.2 2.4 2.4 2.4H5.4c-1.4 0-2.6-1.2-2.6-2.6V8.4Z" fill="#f8fafc"/>
        <path d="M24.6 9.8h2.8c1 0 1.8.8 1.8 1.8v12c0 1.4-1 2.6-2.4 2.6-1.3 0-2.2-1.1-2.2-2.4V9.8Z" fill="#cbd5e1"/>
        <rect x="5.4" y="8.4" width="16.6" height="3.2" rx="0.9" fill="#334155"/>
        <rect x="5.4" y="13.2" width="8" height="6.2" rx="0.9" fill="#38bdf8"/>
        <path d="M5.4 18l2.6-2.8 2 1.8 1.6-1.4 1.8 2.4v1.4h-8V18Z" fill="#0284c7"/>
        <circle cx="11.4" cy="15" r="1" fill="#fef08a"/>
        <path d="M15.2 13.8h6.8M15.2 16.3h6.8M15.2 18.8h5.2M5.4 21.6h16.6M5.4 23.8h11.8" stroke="#64748b" stroke-width="1.3" stroke-linecap="round"/>`,

    // 📎 Paperclip
    '📎': `
        <path d="M11.6 26.8c-2.6 0-4.9-2.1-4.9-4.9 0-1.4.6-2.8 1.7-3.9L19.1 7.3c1.9-1.9 5-1.9 6.9 0 1.9 1.9 1.9 5 0 6.9l-9.2 9.2c-1.2 1.2-3.2 1.2-4.4 0-1.2-1.2-1.2-3.2 0-4.4l7.6-7.6" stroke="#334155" stroke-width="3.6" stroke-linecap="round" stroke-linejoin="round" fill="none"/>
        <path d="M11.6 26.2c-2.6 0-4.9-2.1-4.9-4.9 0-1.4.6-2.8 1.7-3.9L19.1 6.7c1.9-1.9 5-1.9 6.9 0 1.9 1.9 1.9 5 0 6.9l-9.2 9.2c-1.2 1.2-3.2 1.2-4.4 0-1.2-1.2-1.2-3.2 0-4.4l7.6-7.6" stroke="#94a3b8" stroke-width="2.7" stroke-linecap="round" stroke-linejoin="round" fill="none"/>
        <path d="M11.6 25.9c-2.4 0-4.5-1.9-4.5-4.5 0-1.3.5-2.6 1.5-3.6L19.2 7.2c1.7-1.7 4.5-1.7 6.2 0 1.7 1.7 1.7 4.5 0 6.2l-9.1 9.1c-1 1-2.7 1-3.7 0-1-1-1-2.7 0-3.7l7.4-7.4" stroke="#f1f5f9" stroke-width="1" stroke-linecap="round" stroke-linejoin="round" fill="none"/>`,

    // 🏷️ Label
    '🏷️': `
        <path d="M23.6 9.8C26 7.4 28.4 6.2 28.6 4.4c.2-1.5-1.5-2.4-2.8-1.5-1.4.9-1.9 3.6-2.2 6.9Z" fill="none" stroke="#9f1239" stroke-width="1.6" stroke-linecap="round"/>
        <path d="M23.8 8.8c1.9-1.9 3.8-2.9 4-4.3" stroke="#fb7185" stroke-width="0.9" stroke-linecap="round" fill="none"/>
        <path fill-rule="evenodd" d="M3.6 16.6L15.8 4.4c.7-.7 1.7-1.1 2.7-1l6.4.4c1 .1 1.7.8 1.8 1.8l.4 6.4c.1 1-.3 2-1 2.7L13.9 26.9c-1.2 1.2-3.2 1.2-4.4 0L3.6 21c-1.2-1.2-1.2-3.2 0-4.4Zm18.5-10.1a1.45 1.45 0 1 0 0 2.9 1.45 1.45 0 0 0 0-2.9Z" fill="#b45309"/>
        <path fill-rule="evenodd" d="M3.6 15.6L15.8 3.4c.7-.7 1.7-1.1 2.7-1l6.4.4c1 .1 1.7.8 1.8 1.8l.4 6.4c.1 1-.3 2-1 2.7L13.9 25.9c-1.2 1.2-3.2 1.2-4.4 0L3.6 20c-1.2-1.2-1.2-3.2 0-4.4Zm18.5-9.2a1.45 1.45 0 1 0 0 2.9 1.45 1.45 0 0 0 0-2.9Z" fill="#fef3c7"/>
        <path fill-rule="evenodd" d="M4.2 15L15.8 3.4c.7-.7 1.7-1.1 2.7-1l6.2.4L9.2 18.3 4.2 15Zm17.9-8.6a1.45 1.45 0 1 0 0 2.9 1.45 1.45 0 0 0 0-2.9Z" fill="#fffbeb"/>
        <path fill-rule="evenodd" d="M22.1 5.3a2.6 2.6 0 1 0 0 5.2 2.6 2.6 0 0 0 0-5.2Zm0 1.15a1.45 1.45 0 1 1 0 2.9 1.45 1.45 0 0 1 0-2.9Z" fill="#d97706"/>
        <path d="M9.6 17.8l4.2 4.2M12.2 15.2l4.2 4.2" stroke="#b45309" stroke-width="1.35" stroke-linecap="round" opacity="0.58"/>`,

    // 📑 Bookmark Tabs
    '📑': `
        <path d="M22.8 6.4h4.4c.9 0 1.6.7 1.6 1.6v2.8c0 .9-.7 1.6-1.6 1.6h-4.4V6.4Z" fill="#e11d48"/>
        <path d="M22.8 13.6h4.4c.9 0 1.6.7 1.6 1.6V18c0 .9-.7 1.6-1.6 1.6h-4.4v-6Z" fill="#f59e0b"/>
        <path d="M22.8 20.8h4.4c.9 0 1.6.7 1.6 1.6v2.8c0 .9-.7 1.6-1.6 1.6h-4.4v-6Z" fill="#10b981"/>
        <path d="M24.2 6.4h2.6v1.4h-2.6z" fill="#fda4af"/>
        <path d="M24.2 13.6h2.6V15h-2.6z" fill="#fef08a"/>
        <path d="M24.2 20.8h2.6v1.4h-2.6z" fill="#a7f3d0"/>
        <rect x="4.8" y="4.2" width="18.6" height="24.2" rx="2.6" fill="#94a3b8"/>
        <rect x="4.2" y="3.4" width="18.6" height="24.2" rx="2.6" fill="#fffdf7" stroke="#cbd5e1" stroke-width="1"/>
        <path d="M7.6 9h11.8M7.6 13.2h11.8M7.6 17.4h9.4M7.6 21.6h7.2" stroke="#94a3b8" stroke-width="1.5" stroke-linecap="round"/>
        <path d="M7.6 9h6.4" stroke="#e11d48" stroke-width="1.5" stroke-linecap="round"/>`,

    // ✒️ Nib
    '✒️': `
        <path d="M2.6 23.6l5.8 5.8 3.6-2.4-7-7-2.4 3.6Z" fill="#1e293b"/>
        <path d="M3.2 23.2l5.6 5.6 1.4-.9-6.1-6.1-.9 1.4Z" fill="#475569"/>
        <path d="M5.4 19.6l7 7 9.8-3.8c1.1-.4 1.7-1.6 1.4-2.7 1.3-3.6 3.5-8.9 5.4-13.9.4-1-.6-2-1.6-1.6-5 1.9-10.3 4.1-13.9 5.4-1.1-.3-2.3.3-2.7 1.4l-5.4 8.2Z" fill="#475569"/>
        <path d="M6.2 19.8l6 6 9.1-3.6c.7-.3 1.1-1 1-1.7 1.2-3.3 3.2-8.2 5.1-13L18 17.1l-3.1-3.1 9.5-9.5c-4.8 1.9-9.7 3.9-13 5.1-.7-.1-1.4.3-1.7 1L6.2 19.8Z" fill="#cbd5e1"/>
        <path d="M6.2 19.8l3.1 3.1 8.8-8.8 6.4-6.4 3.1-3.1c-4.8 1.9-9.7 3.9-13 5.1-.7-.1-1.4.3-1.7 1l-6.7 9.1Z" fill="#f8fafc"/>
        <path d="M16.1 15.9L27.9 4.1" stroke="#1e293b" stroke-width="1.35" stroke-linecap="round"/>
        <circle cx="16.1" cy="15.9" r="2.2" fill="#1e293b"/>
        <circle cx="15.8" cy="15.6" r="0.85" fill="#64748b"/>
        <circle cx="28.1" cy="3.9" r="1.15" fill="#1e1b4b"/>
        <path d="M6.4 20.6l4.8 4.8" stroke="#f59e0b" stroke-width="1.6" stroke-linecap="round"/>`
});
