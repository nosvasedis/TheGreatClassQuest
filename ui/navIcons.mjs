// ui/navIcons.mjs
// Pure: bespoke, light-shaped storybook SVG icons, one per tab, worn everywhere a tab is named: the
// cloud dock and its tips, the Tab Cloud (ui/tabCloud.js), the phone dock and More sheet
// (mobile/templates.js) and the Quest Remote's screens. Movement: styles/nav_icons.css (gcq-np-*).
// Flat layered fills ONLY (zero gradient/filter/clip ids): icons appear simultaneously
// in the dock and inside the full-screen Tab Cloud overlay where duplicate url(#id) break.
//
// ViewBox 0 0 32 32: crisp from the compact dock cloud (~26px) to the 112px Tab Cloud hero badge.

import { HEADER_ICON_GEAR } from './headerIcons.mjs';

/** Human-readable label per tab id. */
export const NAV_ICON_META = Object.freeze({
    'about-tab': { key: 'home', label: 'Home' },
    'class-leaderboard-tab': { key: 'quest', label: 'Team Quest' },
    'student-leaderboard-tab': { key: 'hero', label: "Hero's Challenge" },
    'shop-tab': { key: 'market', label: 'Mystic Market' },
    'guilds-tab': { key: 'guild', label: 'Guild Hall' },
    'award-stars-tab': { key: 'stars', label: 'Award Stars' },
    'adventure-log-tab': { key: 'log', label: 'Adventure Log' },
    'scholars-scroll-tab': { key: 'scroll', label: "Scholar's Scroll" },
    'calendar-tab': { key: 'calendar', label: 'Quest Calendar' },
    'reward-ideas-tab': { key: 'training', label: 'Training Grounds' },
    'manage-students-tab': { key: 'roster', label: 'Student Roster' },
    'options-tab': { key: 'settings', label: 'Settings' },
    more: { key: 'more', label: 'More' }
});

/**
 * Raw inner SVG paths (32×32) for each bottom Cloud Dock tab.
 * Designed to pop vividly on pearl clouds, saturated active clouds, night clouds,
 * and the giant Tab Cloud transition emblem.
 */
export const NAV_ICON_BODIES = Object.freeze({
    // ── 1. Home — Cozy Sunlit Storybook Cottage ──────────────────────────────
    'about-tab': `
        <ellipse cx="16" cy="27.4" rx="12" ry="2.2" fill="#0e7490" opacity="0.26"/>
        <path d="M21.2 5.4h3.5v7.4h-3.5Z" fill="#7c2d12"/>
        <path d="M21.7 5.8h2.5v6.4h-2.5Z" fill="#ea580c"/>
        <path d="M20.5 4.9h4.9v1.8h-4.9Z" fill="#9a3412"/>
        <g class="gcq-np-smoke-a"><circle cx="23.2" cy="3.1" r="1.35" fill="#ffffff" opacity="0.92"/></g>
        <g class="gcq-np-smoke-b"><circle cx="25.2" cy="2" r="0.95" fill="#e0f2fe" opacity="0.86"/></g>
        <path d="M6.4 13.8h19.2v12.1a1.5 1.5 0 0 1-1.5 1.5H7.9a1.5 1.5 0 0 1-1.5-1.5V13.8Z" fill="#b45309"/>
        <path d="M7.2 14h17.6v11.6a1 1 0 0 1-1 1H8.2a1 1 0 0 1-1-1V14Z" fill="#fffbeb"/>
        <path d="M18.6 14h6.2v11.6a1 1 0 0 1-1 1h-5.2V14Z" fill="#fde68a" opacity="0.52"/>
        <g class="gcq-np-roof">
            <path d="M3.1 15.8L16 5.2l12.9 10.6a1.1 1.1 0 0 1-.7 2H3.8a1.1 1.1 0 0 1-.7-2Z" fill="#0e7490"/>
            <path d="M3.7 15.4L16 5.5l12.3 9.9a.7.7 0 0 1-.45 1.25H4.15a.7.7 0 0 1-.45-1.25Z" fill="#06b6d4"/>
            <path d="M4.6 15.2L16 6.2l3.8 3.1-9.6 6.7H4.6Z" fill="#67e8f9" opacity="0.68"/>
            <path d="M16 5.5l12.3 9.9a.7.7 0 0 1-.45 1.25H16V5.5Z" fill="#0891b2" opacity="0.34"/>
            <circle cx="16" cy="11.8" r="2.2" fill="#92400e"/>
            <circle class="gcq-np-glow" cx="16" cy="11.8" r="1.55" fill="#fde047"/>
            <circle cx="15.5" cy="11.3" r="0.6" fill="#fffdf4"/>
        </g>
        <path d="M12.6 26.6v-6.4a3.4 3.4 0 0 1 6.8 0v6.4h-6.8Z" fill="#7c2d12"/>
        <path d="M13.5 26.6v-5.9a2.5 2.5 0 0 1 5 0v5.9h-5Z" fill="#d97706"/>
        <path d="M13.5 26.6v-5.9a2.5 2.5 0 0 1 2.5-2.5v8.4h-2.5Z" fill="#f59e0b" opacity="0.55"/>
        <circle cx="17.1" cy="22.8" r="0.72" fill="#fef08a"/>
        <g class="gcq-np-windows">
            <rect x="8.8" y="18.6" width="2.8" height="3.2" rx="0.8" fill="#0e7490"/>
            <rect x="9.3" y="19.1" width="1.8" height="2.2" rx="0.5" fill="#fef08a"/>
            <rect x="20.4" y="18.6" width="2.8" height="3.2" rx="0.8" fill="#0e7490"/>
            <rect x="20.9" y="19.1" width="1.8" height="2.2" rx="0.5" fill="#fde047"/>
        </g>
        <path d="M4.8 26.6h22.4" stroke="#10b981" stroke-width="1.9" stroke-linecap="round"/>
        <circle cx="7.4" cy="25.6" r="1.15" fill="#34d399"/>
        <circle cx="24.6" cy="25.6" r="1.15" fill="#059669"/>`,

    // ── 2. Team Quest — Winding Storybook Quest Road & Golden Summit Flag ────
    'class-leaderboard-tab': `
        <path d="M4.2 21.8L10.8 10.6a1.4 1.4 0 0 1 2.4 0l4.6 7.8 3.6-4.8a1.2 1.2 0 0 1 1.9 0l4.7 8.2v3.2a2.4 2.4 0 0 1-2.4 2.4H6.6a2.4 2.4 0 0 1-2.4-2.4v-3.2Z" fill="#065f46"/>
        <path d="M4.8 21.4L11.2 10.9a.9.9 0 0 1 1.6 0l4.8 8.2 3.8-5a.8.8 0 0 1 1.3 0l4.5 7.3v3a2 2 0 0 1-2 2H6.8a2 2 0 0 1-2-2v-3Z" fill="#10b981"/>
        <path d="M4.8 21.4L11.2 10.9a.9.9 0 0 1 1.6 0l1.9 3.2-5.6 12.3H6.8a2 2 0 0 1-2-2v-3Z" fill="#34d399"/>
        <path d="M9.6 13.6l1.6-2.7a.9.9 0 0 1 1.6 0l1.6 2.7-1.2-.5-1.2.9-1.2-.9-1.2.5Z" fill="#ffffff"/>
        <path d="M12.4 26.4c1.2-3.4 4.1-4.8 6.4-6.4 1.8-1.2 2.4-2.5 1.4-3.6h2.2c.8 1.7.1 3.7-2 5.4-1.8 1.4-3.9 2.5-4.3 4.6h-3.7Z" fill="#fde68a"/>
        <path class="gcq-np-trail" d="M14.4 26.1c1-2.2 3.4-3.6 5.5-5" stroke="#f59e0b" stroke-width="1.25" stroke-linecap="round" stroke-dasharray="1.4 2.2" fill="none"/>
        <g class="gcq-np-flag">
            <path d="M21.8 14.2V4.1" stroke="#78350f" stroke-width="1.9" stroke-linecap="round"/>
            <g class="gcq-np-pennant">
                <path d="M22.2 4.1l7.1 2.4-7.1 2.8V4.1Z" fill="#d97706"/>
                <path d="M22.2 4.5l6.1 2-6.1 2.4V4.5Z" fill="#facc15"/>
                <path d="M22.2 4.5l4.2 1.4-4.2 1.4V4.5Z" fill="#fef08a"/>
            </g>
            <circle cx="21.8" cy="3.9" r="1.35" fill="#fde047"/>
        </g>
        <path d="M6.4 17.6l2.3-4.2 2.3 4.2H6.4Z" fill="#047857"/>
        <path d="M6.4 17.6l2.3-4.2v4.2H6.4Z" fill="#10b981"/>
        <g class="gcq-np-spark-a"><path d="M7.6 5.4l.65 1.65 1.65.65-1.65.65-.65 1.65-.65-1.65-1.65-.65 1.65-.65.65-1.65Z" fill="#fbbf24"/></g>
        <g class="gcq-np-spark-b"><circle cx="17.8" cy="6.6" r="1.1" fill="#fef08a"/></g>
        <path d="M4.2 25.4h23.6v.4a2.2 2.2 0 0 1-2.2 2.2H6.4a2.2 2.2 0 0 1-2.2-2.2v-.4Z" fill="#78350f" opacity="0.45"/>`,

    // ── 3. Hero's Challenge — Laurel-Crowned Hero's Trophy Cup ──────────────
    'student-leaderboard-tab': `
        <g class="gcq-np-cup">
            <path d="M9.6 10.6C5.6 10.4 4.2 13.4 5.5 16.4c.9 2.1 2.8 3.2 5.4 3.4l.7-2.2c-1.8-.3-3-.9-3.6-2.1-.6-1.4 0-2.6 1.7-2.7l-.1-2.2Z" fill="#d97706"/>
            <path d="M22.4 10.6c4-.2 5.4 2.8 4.1 5.8-.9 2.1-2.8 3.2-5.4 3.4l-.7-2.2c1.8-.3 3-.9 3.6-2.1.6-1.4 0-2.6-1.7-2.7l.1-2.2Z" fill="#b45309"/>
            <path d="M12.2 21.8h7.6v3.2h-7.6Z" fill="#92400e"/>
            <path d="M8.6 6.2h14.8v6.9c0 5.4-3.3 9.7-7.4 9.7s-7.4-4.3-7.4-9.7V6.2Z" fill="#b45309"/>
            <path d="M9.4 6.6h13.2v6.4c0 4.8-2.9 8.9-6.6 8.9s-6.6-4.1-6.6-8.9V6.6Z" fill="#f59e0b"/>
            <path d="M9.4 6.6H16v15.3c-3.7 0-6.6-4.1-6.6-8.9V6.6Z" fill="#fde047"/>
            <path d="M10.7 8.2h2.4v5.1c0 2.7 1.1 5 2.7 6.5-3.1-.8-5.1-3.9-5.1-7.8V8.2Z" fill="#fffbeb" opacity="0.58"/>
            <rect x="7.8" y="4.9" width="16.4" height="2.6" rx="1.3" fill="#d97706"/>
            <rect x="8.6" y="5.4" width="14.8" height="1.2" rx="0.6" fill="#fef08a"/>
            <g class="gcq-np-star-spin">
                <path d="M16 9.8l1.4 3 3.3.35-2.45 2.2.7 3.25-2.95-1.7-2.95 1.7.7-3.25-2.45-2.2 3.3-.35L16 9.8Z" fill="#6b21a8"/>
                <path d="M16 10.6l1.05 2.3 2.5.25-1.85 1.65.5 2.45-2.2-1.3-2.2 1.3.5-2.45-1.85-1.65 2.5-.25L16 10.6Z" fill="#a855f7"/>
                <circle cx="15.6" cy="13.8" r="0.95" fill="#f5d0fe"/>
            </g>
        </g>
        <path d="M9.4 25.4c0-1.1.9-2 2-2h9.2c1.1 0 2 .9 2 2v1.8a1.2 1.2 0 0 1-1.2 1.2H10.6a1.2 1.2 0 0 1-1.2-1.2v-1.8Z" fill="#581c87"/>
        <path d="M10.4 25.4a1 1 0 0 1 1-1h9.2a1 1 0 0 1 1 1v1.2H10.4v-1.2Z" fill="#9333ea"/>
        <rect x="11.6" y="25.1" width="8.8" height="0.9" rx="0.45" fill="#d8b4fe" opacity="0.65"/>
        <g class="gcq-np-spark-a"><path d="M5.4 5.4l.55 1.4 1.4.55-1.4.55-.55 1.4-.55-1.4-1.4-.55 1.4-.55.55-1.4Z" fill="#e9d5ff"/></g>
        <g class="gcq-np-spark-b"><circle cx="26.8" cy="7.2" r="1.15" fill="#fde047"/></g>`,

    // ── 4. Mystic Market — Scalloped Emerald Stall & Glowing Gem Flask ───────
    'shop-tab': `
        <ellipse cx="16" cy="27.6" rx="11.5" ry="2.1" fill="#365314" opacity="0.24"/>
        <rect x="5.8" y="13.8" width="20.4" height="13.2" rx="1.6" fill="#78350f"/>
        <rect x="6.7" y="14.4" width="18.6" height="11.8" rx="1" fill="#fef3c7"/>
        <rect x="6.7" y="14.4" width="18.6" height="6.8" fill="#1e293b" opacity="0.88"/>
        <g class="gcq-np-gem">
            <path d="M16 15.2l2.6 2.8-2.6 2.8-2.6-2.8L16 15.2Z" fill="#38bdf8"/>
            <path d="M16 15.2l-2.6 2.8 2.6.3v-3.1Z" fill="#bae6fd"/>
        </g>
        <g class="gcq-np-orb-a">
            <circle cx="10.8" cy="18.4" r="1.6" fill="#fbbf24"/>
            <circle cx="10.3" cy="17.9" r="0.55" fill="#fffbeb"/>
        </g>
        <g class="gcq-np-orb-b">
            <circle cx="21.4" cy="18.2" r="1.6" fill="#f43f5e"/>
            <circle cx="20.9" cy="17.7" r="0.55" fill="#ffe4e6"/>
        </g>
        <rect x="4.6" y="20.6" width="22.8" height="2.4" rx="1" fill="#b45309"/>
        <rect x="5.2" y="21" width="21.6" height="1.1" rx="0.55" fill="#f59e0b"/>
        <rect x="6.7" y="23" width="18.6" height="3.2" fill="#d97706"/>
        <path d="M9.6 23v3.2M16 23v3.2M22.4 23v3.2" stroke="#92400e" stroke-width="0.9" opacity="0.55"/>
        <g class="gcq-np-awning">
            <path d="M3.2 12.6L6.6 6.2h18.8l3.4 6.4v1.5a2.7 2.7 0 0 1-5.4 0 2.7 2.7 0 0 1-5.4 0 2.7 2.7 0 0 1-5.4 0 2.7 2.7 0 0 1-5.4 0 2.7 2.7 0 0 1-4 0v-1.5Z" fill="#3f6212"/>
            <path d="M3.8 12.2L7 6.4h4.4l-2.2 5.8H3.8Z" fill="#84cc16"/>
            <path d="M9.2 12.2l2.2-5.8h4.6l-.8 5.8H9.2Z" fill="#fffbeb"/>
            <path d="M15.2 12.2l.8-5.8h4.6l1.4 5.8h-6.8Z" fill="#65a30d"/>
            <path d="M22 12.2l-1.4-5.8h4.4l3.2 5.8H22Z" fill="#fef3c7"/>
            <path d="M3.8 12.2v1.6a2.5 2.5 0 0 0 5 0v-1.6H3.8Z" fill="#65a30d"/>
            <path d="M8.8 12.2v1.6a2.5 2.5 0 0 0 5 0v-1.6h-5Z" fill="#e5e7eb"/>
            <path d="M13.8 12.2v1.6a2.5 2.5 0 0 0 5 0v-1.6h-5Z" fill="#4d7c0f"/>
            <path d="M18.8 12.2v1.6a2.5 2.5 0 0 0 5 0v-1.6h-5Z" fill="#e5e7eb"/>
            <path d="M23.8 12.2v1.6a2.2 2.2 0 0 0 4.4 0v-1.6h-4.4Z" fill="#65a30d"/>
            <path d="M7 6.4h18v1.1H7Z" fill="#d9f99d" opacity="0.65"/>
        </g>`,

    // ── 5. Guild Hall — Four-Quarter Heraldic Guild Shield ───────────────────
    'guilds-tab': `
        <path d="M16 3l11.2 3.8v9.1c0 6.8-4.6 12-11.2 14.3C9.4 27.9 4.8 22.7 4.8 15.9V6.8L16 3Z" fill="#7c2d12"/>
        <path d="M16 2.3l11.2 3.8v9.1c0 6.8-4.6 12-11.2 14.3C9.4 27.2 4.8 22 4.8 15.2V6.1L16 2.3Z" fill="#f59e0b"/>
        <path d="M16 2.3L4.8 6.1v9.1c0 6.8 4.6 12 11.2 14.3V2.3Z" fill="#fde047"/>
        <path d="M16 4.7L7 7.8v7.6h9V4.7Z" fill="#e11d48"/>
        <path d="M16 4.7l9 3.1v7.6h-9V4.7Z" fill="#0ea5e9"/>
        <path d="M7 15.4c0 5.5 3.6 9.8 9 11.9V15.4H7Z" fill="#10b981"/>
        <path d="M25 15.4c0 5.5-3.6 9.8-9 11.9V15.4h9Z" fill="#8b5cf6"/>
        <path d="M16 4.7L7 7.8v4.6l9-3.1V4.7Z" fill="#ffffff" opacity="0.24"/>
        <path d="M16 4.7v22.6M7 15.4h18" stroke="#fef08a" stroke-width="1.65"/>
        <g class="gcq-np-diamond">
            <path d="M16 10.6l4 4.8-4 4.8-4-4.8 4-4.8Z" fill="#92400e"/>
            <path d="M16 11.6l3.2 3.8-3.2 3.8-3.2-3.8 3.2-3.8Z" fill="#fde047"/>
            <path d="M16 11.6l-3.2 3.8 3.2.2v-4Z" fill="#fffbeb"/>
        </g>
        <g class="gcq-np-q1"><circle cx="11.2" cy="11.2" r="1.25" fill="#fecdd3" opacity="0.95"/></g>
        <g class="gcq-np-q2"><circle cx="20.8" cy="11.2" r="1.25" fill="#bae6fd" opacity="0.95"/></g>
        <g class="gcq-np-q3"><circle cx="11.6" cy="19.6" r="1.25" fill="#a7f3d0" opacity="0.95"/></g>
        <g class="gcq-np-q4"><circle cx="20.4" cy="19.6" r="1.25" fill="#ddd6fe" opacity="0.95"/></g>`,

    // ── 6. Award Stars — Radiant Wishing Star & Sparkle Halo ─────────────────
    'award-stars-tab': `
        <g class="gcq-np-wstar">
            <path d="M16 3.8l3.7 7.7 8.5 1-6.3 5.8 1.7 8.4-7.6-4.2-7.6 4.2 1.7-8.4-6.3-5.8 8.5-1L16 3.8Z" fill="#9f1239"/>
            <path d="M16 2.5l3.8 7.9 8.7 1-6.4 5.9 1.7 8.6-7.8-4.3-7.8 4.3 1.7-8.6-6.4-5.9 8.7-1L16 2.5Z" fill="#f59e0b"/>
            <path d="M16 2.5l3.8 7.9 8.7 1-6.4 5.9 1.7 8.6-7.8-4.3V2.5Z" fill="#d97706" opacity="0.34"/>
            <path d="M16 2.5l-3.8 7.9-8.7 1 6.4 5.9-1.7 8.6 7.8-4.3V2.5Z" fill="#fde047"/>
            <path d="M16 6.1l2.4 5 5.6.7-4.1 3.8 1.1 5.5-5-2.8-5 2.8 1.1-5.5-4.1-3.8 5.6-.7L16 6.1Z" fill="#fef08a" opacity="0.92"/>
        </g>
        <g class="gcq-np-core">
            <path d="M16 9.8l1.35 3.3 3.3 1.35-3.3 1.35-1.35 3.3-1.35-3.3-3.3-1.35 3.3-1.35L16 9.8Z" fill="#fffdf4"/>
        </g>
        <g class="gcq-np-burst-a"><path d="M5.4 4.2l.7 1.8 1.8.7-1.8.7-.7 1.8-.7-1.8-1.8-.7 1.8-.7.7-1.8Z" fill="#fb7185"/></g>
        <g class="gcq-np-burst-b"><path d="M26.6 5.4l.55 1.4 1.4.55-1.4.55-.55 1.4-.55-1.4-1.4-.55 1.4-.55.55-1.4Z" fill="#fff1f2"/></g>
        <g class="gcq-np-burst-c"><circle cx="26.8" cy="24.2" r="1.45" fill="#fb7185"/></g>
        <g class="gcq-np-burst-d"><circle cx="5.2" cy="23.6" r="1.25" fill="#fde047"/></g>`,

    // ── 7. Adventure Log — Open Illuminated Storybook & Ruby Ribbon ──────────
    'adventure-log-tab': `
        <path d="M2.6 8.4c0-1.5 1.2-2.6 2.7-2.5 3.8.3 7.3 1.2 10.7 3 3.4-1.8 6.9-2.7 10.7-3 1.5-.1 2.7 1 2.7 2.5v15.4c0 1.4-1.1 2.5-2.5 2.6-3.8.3-7.3 1.2-10.1 2.7a1.6 1.6 0 0 1-1.6 0c-2.8-1.5-6.3-2.4-10.1-2.7-1.4-.1-2.5-1.2-2.5-2.6V8.4Z" fill="#115e59"/>
        <path d="M2.6 7.4c0-1.2 1.1-2.1 2.4-2 3.8.3 7.5 1.2 11 3.1 3.5-1.9 7.2-2.8 11-3.1 1.3-.1 2.4.8 2.4 2v14.8c0 1.2-1 2.2-2.2 2.3-3.8.3-7.4 1.1-10.4 2.7a1.6 1.6 0 0 1-1.6 0c-3-1.6-6.6-2.4-10.4-2.7-1.2-.1-2.2-1.1-2.2-2.3V7.4Z" fill="#0d9488"/>
        <g class="gcq-np-page-l">
            <path d="M16 8.8c-3-1.7-6.6-2.6-10.4-2.8a1.1 1.1 0 0 0-1.2 1.1v13.7c0 .7.5 1.3 1.2 1.3 3.8.3 7.2 1.1 10.4 2.8V8.8Z" fill="#fffaf0"/>
            <path d="M7.3 11.4c2.1.1 4.1.6 6.1 1.4M7.3 15.1c2.1.1 4.1.6 6.1 1.4M7.3 18.7c1.6.1 3.1.4 4.6 1" stroke="#b68c4c" stroke-width="1.35" stroke-linecap="round" fill="none"/>
        </g>
        <g class="gcq-np-page-r">
            <path d="M16 8.8c3-1.7 6.6-2.6 10.4-2.8a1.1 1.1 0 0 1 1.2 1.1v13.7c0 .7-.5 1.3-1.2 1.3-3.8.3-7.2 1.1-10.4 2.8V8.8Z" fill="#f3e5c3"/>
            <path d="M24.7 11.4c-2.1.1-4.1.6-6.1 1.4M24.7 15.1c-2.1.1-4.1.6-6.1 1.4" stroke="#a87e42" stroke-width="1.35" stroke-linecap="round" fill="none"/>
        </g>
        <path d="M14.8 8.4h2.4v16.1l-1.2.7-1.2-.7V8.4Z" fill="#d4b986" opacity="0.72"/>
        <g class="gcq-np-ribbon">
            <path d="M20.4 7v14.2l-1.85-1.45-1.85 1.45V7.7l3.7-.7Z" fill="#e11d48"/>
            <path d="M18.6 7.4v12.5l-.95-.75V7.55l.95-.15Z" fill="#fda4af" opacity="0.58"/>
        </g>
        <g class="gcq-np-bstar">
            <path d="M16 1.8l1 2.7 2.7 1-2.7 1-1 2.7-1-2.7-2.7-1 2.7-1 1-2.7Z" fill="#f5b82e"/>
            <circle cx="16" cy="5.5" r="1.15" fill="#fffdf0"/>
        </g>`,

    // ── 8. Scholar's Scroll — Rolled Parchment with Ruby Wax Seal ────────────
    'scholars-scroll-tab': `
        <path d="M6.4 6.8h18.4c1.9 0 3.2 1.4 3.2 3.4v11.6c0 2-1.3 3.4-3.2 3.4H6.4Z" fill="#b45309" opacity="0.28"/>
        <g class="gcq-np-sheet">
            <rect x="6.4" y="6.8" width="18.6" height="18.2" rx="1.2" fill="#d4b178"/>
            <rect x="6.8" y="7.4" width="17.8" height="16.8" rx="0.8" fill="#fffaf0"/>
            <rect x="19.8" y="7.4" width="4.8" height="16.8" fill="#f0d9ad" opacity="0.62"/>
            <path d="M9.6 11.8h11.6M9.6 15.2h9.2M9.6 18.6h6.4" stroke="#b58d52" stroke-width="1.4" stroke-linecap="round"/>
        </g>
        <g class="gcq-np-roll-t">
            <rect x="3.2" y="4.2" width="24" height="4.4" rx="2.2" fill="#92400e"/>
            <rect x="4" y="4.9" width="22.4" height="2" rx="1" fill="#fde68a"/>
            <circle cx="3.8" cy="6.4" r="1.6" fill="#d97706"/>
            <circle cx="26.6" cy="6.4" r="1.6" fill="#f59e0b"/>
        </g>
        <g class="gcq-np-roll-b">
            <rect x="4.8" y="23.2" width="24" height="4.4" rx="2.2" fill="#92400e"/>
            <rect x="5.6" y="23.9" width="22.4" height="2" rx="1" fill="#f5d0a0"/>
            <circle cx="5.4" cy="25.4" r="1.6" fill="#f59e0b"/>
            <circle cx="28.2" cy="25.4" r="1.6" fill="#d97706"/>
        </g>
        <g class="gcq-np-seal-tail">
            <path d="M21 21.8l-1.9 6 2.5-1.1 1.6 2 1-6.9H21Z" fill="#be123c"/>
        </g>
        <g class="gcq-np-seal">
            <circle cx="22.2" cy="19.6" r="4.2" fill="#9f1239"/>
            <circle cx="22.2" cy="19.2" r="3.7" fill="#e11d48"/>
            <circle cx="22.2" cy="19.2" r="2.7" fill="#f43f5e"/>
            <path d="M22.2 17.3l.6 1.3 1.4.15-1 .95.25 1.4-1.25-.7-1.25.7.25-1.4-1-.95 1.4-.15.6-1.3Z" fill="#fef08a"/>
        </g>`,

    // ── 9. Quest Calendar — Sapphire-Bound Star-Day Calendar ─────────────────
    'calendar-tab': `
        <rect x="4.2" y="6.8" width="23.6" height="21.4" rx="3.4" fill="#1e3a8a"/>
        <rect x="4.8" y="6.2" width="22.4" height="21" rx="3" fill="#fffdf8"/>
        <rect x="4.8" y="22.8" width="22.4" height="4.4" rx="2.4" fill="#dbeafe" opacity="0.65"/>
        <path d="M4.8 9.2a3 3 0 0 1 3-3h16.4a3 3 0 0 1 3 3v3.8H4.8V9.2Z" fill="#2563eb"/>
        <path d="M4.8 9.2a3 3 0 0 1 3-3h9.4v6.8H4.8V9.2Z" fill="#3b82f6"/>
        <g class="gcq-np-ring-l">
            <rect x="8.8" y="2.8" width="3.2" height="5.8" rx="1.6" fill="#92400e"/>
            <rect x="9.3" y="3.1" width="2.2" height="4.9" rx="1.1" fill="#fde047"/>
        </g>
        <g class="gcq-np-ring-r">
            <rect x="20" y="2.8" width="3.2" height="5.8" rx="1.6" fill="#92400e"/>
            <rect x="20.5" y="3.1" width="2.2" height="4.9" rx="1.1" fill="#f59e0b"/>
        </g>
        <rect x="7.8" y="15" width="3.8" height="3.1" rx="0.8" fill="#bfdbfe"/>
        <rect x="14.1" y="15" width="3.8" height="3.1" rx="0.8" fill="#93c5fd"/>
        <rect x="20.4" y="15" width="3.8" height="3.1" rx="0.8" fill="#bfdbfe"/>
        <rect x="7.8" y="19.9" width="3.8" height="3.1" rx="0.8" fill="#93c5fd"/>
        <rect x="20.4" y="19.9" width="3.8" height="3.1" rx="0.8" fill="#bfdbfe"/>
        <g class="gcq-np-daystar">
            <path d="M16 18.7l1 2.2 2.4.25-1.75 1.6.5 2.4L16 23.95l-2.15 1.2.5-2.4-1.75-1.6 2.4-.25L16 18.7Z" fill="#d97706"/>
            <path d="M16 19.25l.82 1.8 1.95.2-1.42 1.3.4 1.95L16 23.5l-1.75 1 .4-1.95-1.42-1.3 1.95-.2.82-1.8Z" fill="#facc15"/>
            <circle cx="15.6" cy="21.5" r="0.68" fill="#fffbeb"/>
        </g>`,

    // ── 10. Training Grounds — Bullseye Target & Indigo-Gold Arrow ───────────
    'reward-ideas-tab': `
        <path d="M9.4 23.2l-2 5.4M22.6 23.2l2 5.4" stroke="#451a03" stroke-width="2.6" stroke-linecap="round"/>
        <g class="gcq-np-target">
            <circle cx="15" cy="17.2" r="11.2" fill="#312e81"/>
            <circle cx="15" cy="16.6" r="10.8" fill="#e11d48"/>
            <circle cx="15" cy="16.6" r="8" fill="#fffaf0"/>
            <circle cx="15" cy="16.6" r="5.3" fill="#4f46e5"/>
            <circle class="gcq-np-bullseye" cx="15" cy="16.6" r="2.7" fill="#fbbf24"/>
            <circle cx="14.4" cy="16" r="1" fill="#fffbeb"/>
            <path d="M6.4 10.6a9.3 9.3 0 0 1 6.9-3.5" stroke="#ffffff" stroke-width="1.25" stroke-linecap="round" fill="none" opacity="0.6"/>
        </g>
        <g class="gcq-np-arrow">
            <path d="M15.8 17.6l9.6-9.6" stroke="#1e1b4b" stroke-width="2.3" stroke-linecap="round" opacity="0.22"/>
            <path d="M14.7 16.9l2.7-1.1-1.6-1.6-1.1 2.7Z" fill="#cbd5e1"/>
            <path d="M16.2 15.4l9.7-9.7" stroke="#78350f" stroke-width="2.2" stroke-linecap="round"/>
            <path d="M16.1 15.1l9.3-9.3" stroke="#d99a62" stroke-width="0.9" stroke-linecap="round"/>
            <path d="M22.5 9.1l.4-4.3 3.2-1.9-.6 3.5-3 2.7Z" fill="#d97706"/>
            <path d="M22.5 9.1l4.3-.4 1.9-3.2-3.5.6-2.7 3Z" fill="#fde047"/>
        </g>`,

    // ── Student Roster: three heroes of the class ────────────────────────────
    'manage-students-tab': `
        <ellipse cx="16" cy="28.4" rx="13.6" ry="1.8" fill="#701a75" opacity="0.2"/>
        <g transform="translate(8.2 14) scale(.82)"><g class="gcq-np-kid-b">
            <path d="M-6.6 13c0-4.4 2.7-7.2 6.6-7.2s6.6 2.8 6.6 7.2v1.2h-13.2Z" fill="#0e9488"/>
            <path d="M-6.6 13c0-4.4 2.7-7.2 6.6-7.2v8.4h-6.6Z" fill="#2dd4bf"/>
            <circle cx="0" cy="0" r="5.2" fill="#fcd9b6"/>
            <path d="M-5.4.6C-5.9-3.6-3.4-6 .2-6s5.9 2.6 5.2 6.6c-.9-1.8-2-2.8-3.5-3.2-2.2.9-5 .8-7.3 3.2Z" fill="#7c2d12"/>
            <circle cx="-1.8" cy="1" r=".62" fill="#3b2417"/><circle cx="1.8" cy="1" r=".62" fill="#3b2417"/>
            <path d="M-1.3 2.700c.8.7 1.8.7 2.6 0" stroke="#9a4a2c" stroke-width=".7" stroke-linecap="round" fill="none"/>
        </g></g>
        <g transform="translate(23.8 14) scale(.82)"><g class="gcq-np-kid-c">
            <path d="M-6.6 13c0-4.4 2.7-7.2 6.6-7.2s6.6 2.8 6.6 7.2v1.2h-13.2Z" fill="#2563eb"/>
            <path d="M-6.6 13c0-4.4 2.7-7.2 6.6-7.2v8.4h-6.6Z" fill="#60a5fa"/>
            <circle cx="0" cy="0" r="5.2" fill="#fbe0c3"/>
            <path d="M-5.4.6C-5.9-3.6-3.4-6 .2-6s5.9 2.6 5.2 6.6c-.9-1.8-2-2.8-3.5-3.2-2.2.9-5 .8-7.3 3.2Z" fill="#f59e0b"/>
            <circle cx="-1.8" cy="1" r=".62" fill="#3b2417"/><circle cx="1.8" cy="1" r=".62" fill="#3b2417"/>
            <path d="M-1.3 2.700c.8.7 1.8.7 2.6 0" stroke="#9a4a2c" stroke-width=".7" stroke-linecap="round" fill="none"/>
        </g></g>
        <g transform="translate(16 13.4) scale(1.04)"><g class="gcq-np-kid-a">
            <path d="M-6.6 13c0-4.4 2.7-7.2 6.6-7.2s6.6 2.8 6.6 7.2v1.2h-13.2Z" fill="#a21caf"/>
            <path d="M-6.6 13c0-4.4 2.7-7.2 6.6-7.2v8.4h-6.6Z" fill="#e879f9"/>
            <circle cx="0" cy="0" r="5.2" fill="#f5c499"/>
            <path d="M-5.4.6C-5.9-3.6-3.4-6 .2-6s5.9 2.6 5.2 6.6c-.9-1.8-2-2.8-3.5-3.2-2.2.9-5 .8-7.3 3.2Z" fill="#44220f"/>
            <circle cx="-1.8" cy="1" r=".62" fill="#3b2417"/><circle cx="1.8" cy="1" r=".62" fill="#3b2417"/>
            <path d="M-1.3 2.700c.8.7 1.8.7 2.6 0" stroke="#9a4a2c" stroke-width=".7" stroke-linecap="round" fill="none"/>
        </g></g>`,

    // ── Settings: the header's own golden wheel ──────────────────────────────
    'options-tab': `<g transform="scale(1.3333)">${HEADER_ICON_GEAR.replace(/^<svg[^>]*>|<\/svg>$/g, '')}</g>`,

    // ── The phone's More button: a compass ───────────────────────────────────
    more: `
        <circle cx="16" cy="16.8" r="13" fill="#7c4a12"/>
        <circle cx="16" cy="16" r="13" fill="#e0a02f"/>
        <path d="M16 3a13 13 0 0 0 0 26V3Z" fill="#fbd35f"/>
        <circle cx="16" cy="16" r="10" fill="#312e81"/>
        <circle cx="16" cy="16" r="9.2" fill="#fffaf0"/>
        <path d="M16 6.800a9.2 9.2 0 0 1 0 18.400V6.800Z" fill="#e6e4fb"/>
        <path d="M16 8v2M16 22v2M8 16h2M22 16h2" stroke="#6366f1" stroke-width="1.5" stroke-linecap="round"/>
        <g transform="rotate(38 16 16)"><g class="gcq-np-needle">
            <path d="M16 8.400l2.7 7.600h-5.400Z" fill="#e11d48"/>
            <path d="M16 8.400v7.600h-2.700Z" fill="#fb7185"/>
            <path d="M16 23.600l2.7-7.600h-5.400Z" fill="#4f46e5"/>
            <path d="M16 23.600v-7.600h-2.700Z" fill="#818cf8"/>
        </g></g>
        <circle cx="16" cy="16" r="1.6" fill="#fde047"/>`
});

/** Render a standalone `<svg>` for a bottom-nav tab id (or Tab Cloud badge). */
export function navIconSvg(tabId, { className = 'gcq-nico', label = '' } = {}) {
    const body = NAV_ICON_BODIES[tabId];
    if (!body) return null;
    const key = NAV_ICON_META[tabId]?.key || 'tab';
    const aria = label
        ? `role="img" aria-label="${label.replace(/"/g, '&quot;')}"`
        : 'aria-hidden="true"';
    return `<svg class="${className} gcq-nico--${key}" viewBox="0 0 32 32" ${aria} focusable="false">${body}</svg>`;
}
