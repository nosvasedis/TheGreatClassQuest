// ui/teamIcons.mjs
// Pure: bespoke, light-shaped storybook SVG icons for all 24 Great Class Quest team emblems.
// Flat layered fills only (zero gradient/filter ids): team icons render repeatedly across
// pickers, team cards, Hero Duels shields, SVG arena banners, Fair Picker chips, and the
// Quest Remote Wand, where duplicate url(#id) references stop painting.
//
// Keys match the existing Unicode emoji values stored in class `teamLooks` (features/teamMakerCore.mjs),
// so zero Firestore migration is required. ViewBox is 0 0 32 32 for crisp detail from 18px to 256px.

/** Human-readable name and category for each team icon (useful for aria-labels and previews). */
export const TEAM_ICON_META = Object.freeze({
    '🦊': { key: 'fox', label: 'Coral Fox', group: 'mascots' },
    '🐬': { key: 'dolphin', label: 'Azure Dolphin', group: 'mascots' },
    '🐢': { key: 'turtle', label: 'Jade Turtle', group: 'mascots' },
    '🐝': { key: 'bee', label: 'Golden Bee', group: 'mascots' },
    '🦄': { key: 'unicorn', label: 'Violet Unicorn', group: 'mascots' },
    '🐞': { key: 'ladybird', label: 'Ruby Ladybird', group: 'mascots' },
    '🦁': { key: 'lion', label: 'Sunburst Lion', group: 'creatures' },
    '🐺': { key: 'wolf', label: 'Frost Wolf', group: 'creatures' },
    '🐙': { key: 'octopus', label: 'Coral Octopus', group: 'creatures' },
    '🦋': { key: 'butterfly', label: 'Starlight Butterfly', group: 'creatures' },
    '🐧': { key: 'penguin', label: 'Royal Penguin', group: 'creatures' },
    '🐼': { key: 'panda', label: 'Bamboo Panda', group: 'creatures' },
    '⚡': { key: 'bolt', label: 'Storm Bolt', group: 'emblems' },
    '🌊': { key: 'wave', label: 'Tidal Wave', group: 'emblems' },
    '🌟': { key: 'star', label: 'Radiant Star', group: 'emblems' },
    '🚀': { key: 'rocket', label: 'Starship Rocket', group: 'emblems' },
    '🛡️': { key: 'shield', label: 'Champion Shield', group: 'emblems' },
    '👑': { key: 'crown', label: 'Sovereign Crown', group: 'emblems' },
    '💎': { key: 'gem', label: 'Astral Gem', group: 'magic' },
    '🌈': { key: 'rainbow', label: 'Quest Rainbow', group: 'magic' },
    '🍀': { key: 'clover', label: 'Verdant Clover', group: 'magic' },
    '🏰': { key: 'castle', label: 'Citadel Castle', group: 'magic' },
    '🎯': { key: 'target', label: 'Marksman Target', group: 'magic' },
    '☄️': { key: 'comet', label: 'Blazing Comet', group: 'magic' }
});

/**
 * Raw inner SVG markup (32×32 coordinate space) for every team icon.
 * Safe to embed inside `<svg viewBox="0 0 32 32">` OR inside a `<g transform="...">` in another SVG.
 */
export const TEAM_ICON_BODIES = Object.freeze({
    // ── 1. Coral Fox ─────────────────────────────────────────────────────────
    '🦊': `
        <path d="M5.2 14.5C3.4 9.5 4.2 4.8 5.9 3.7c1.6-1 5.2 1.8 7.1 4.6Z" fill="#c2410c"/>
        <path d="M26.8 14.5c1.8-5 1-9.7-.7-10.8-1.6-1-5.2 1.8-7.1 4.6Z" fill="#9a3412"/>
        <path d="M5.1 6.7c-.5-1.3-.1-2.5.8-3 .9-.6 2.5.3 3.7 1.5l-4.5 1.5Z" fill="#431407"/>
        <path d="M26.9 6.7c.5-1.3.1-2.5-.8-3-.9-.6-2.5.3-3.7 1.5l4.5 1.5Z" fill="#431407"/>
        <path d="M6.8 13.5c-.9-3-.7-5.5.4-6.1 1-.6 3.1 1 4.3 3l-4.7 3.1Z" fill="#fde6d2"/>
        <path d="M25.2 13.5c.9-3 .7-5.5-.4-6.1-1-.6-3.1 1-4.3 3l4.7 3.1Z" fill="#f6c9a8"/>
        <path d="M16 28.4c-5.2 0-11.9-5.6-12.1-11.2-.2-5.4 5-9.8 12.1-9.8s12.3 4.4 12.1 9.8C27.9 22.8 21.2 28.4 16 28.4Z" fill="#b4390a"/>
        <path d="M16 27.6c-5 0-11.4-5.2-11.6-10.6-.2-5.1 4.7-9.3 11.6-9.3 6.9 0 11.8 4.2 11.6 9.3-.2 5.4-6.6 10.6-11.6 10.6Z" fill="#f97316"/>
        <path d="M16 7.7c-5.8 0-10.3 3.2-11.3 7.5 2.5-3.2 6.8-5.1 11.3-5.1 3.7 0 6.8 1.2 9.1 3.1-1.9-3.4-5.2-5.5-9.1-5.5Z" fill="#fb923c"/>
        <path d="M16 7.7c-1.8 0-3.4 1.6-4.2 4.1 1.4-.5 2.8-.7 4.2-.7s2.8.2 4.2.7C19.4 9.3 17.8 7.7 16 7.7Z" fill="#fdba74" opacity="0.55"/>
        <path d="M16 27.7c-3.8 0-10.6-4.3-11.8-9.2l1.8-.3-.9-1.8c2.6-.8 5.2-.4 7.3 1.4 1.3 1.1 2.5 2 3.6 2 1.1 0 2.3-.9 3.6-2 2.1-1.8 4.7-2.2 7.3-1.4l-.9 1.8 1.8.3c-1.2 4.9-8 9.2-11.8 9.2Z" fill="#fffaf2"/>
        <path d="M16 27.7c3.8 0 10.6-4.3 11.8-9.2l-1.8-.3.9-1.8c-1.9-.6-3.9-.5-5.6.3 1.1 2.7-1.1 7.6-5.3 11Z" fill="#fed7aa" opacity="0.6"/>
        <path d="M13 21.8c0-1.1 1.3-1.8 3-1.8s3 .7 3 1.8c0 1.4-1.7 2.8-3 2.8s-3-1.4-3-2.8Z" fill="#431407"/>
        <ellipse cx="15.1" cy="21.1" rx="1.1" ry="0.55" fill="#9a6b5b" opacity="0.7"/>
        <circle cx="10.8" cy="16.4" r="2" fill="#2d1208"/>
        <circle cx="21.2" cy="16.4" r="2" fill="#2d1208"/>
        <circle cx="10.1" cy="15.7" r="0.8" fill="#ffffff"/>
        <circle cx="20.5" cy="15.7" r="0.8" fill="#ffffff"/>
        <circle cx="11.4" cy="17.1" r="0.4" fill="#fed7aa"/>
        <circle cx="21.8" cy="17.1" r="0.4" fill="#fed7aa"/>
        <ellipse cx="8.6" cy="19.6" rx="1.7" ry="1" fill="#fb7185" opacity="0.42"/>
        <ellipse cx="23.4" cy="19.6" rx="1.7" ry="1" fill="#fb7185" opacity="0.42"/>
        <path d="M13.5 11.9c.7-.4 1.6-.6 2.5-.6s1.8.2 2.5.6" stroke="#ffedd5" stroke-width="1.2" stroke-linecap="round" fill="none" opacity="0.7"/>`,

    // ── 2. Azure Dolphin ─────────────────────────────────────────────────────
    '🐬': `
        <path d="M3.2 25.4c3.6-2.4 7.7-2.8 12.1-1.3 4.6-2.2 9.4-1.8 13.1 1.2-2.2 2.1-6.5 3.1-12.6 3.1-6.1 0-10.4-1-12.6-3Z" fill="#0369a1" opacity="0.2"/>
        <!-- Dorsal fin -->
        <path d="M16.1 7.6c-1.5-2.9-3.5-4.1-5.2-3.5.9 1.6 1.2 3.3.7 5.1l4.5-1.6Z" fill="#0369a1"/>
        <path d="M15.4 7.7c-1.1-2-2.4-2.9-3.7-2.7.5 1.1.7 2.2.5 3.3l3.2-.6Z" fill="#38bdf8"/>
        <!-- Tail fluke (left, rising out of splash) -->
        <path d="M9.6 22.8c-2.2 1.3-4.6 1.5-5.6.2-.7-1 .2-2.6 1.9-3.4-1.9-.5-3.1-1.6-2.6-2.8.5-1.2 2.6-1.1 4.6.4 1.3 1 2 2.2 2.2 3.6l-.5 2Z" fill="#0369a1"/>
        <path d="M8.6 19.6c-1.3-1.2-3-1.7-4-1.1-.4.3-.3.9.4 1.3 1 .5 2.4.7 3.6-.2Z" fill="#38bdf8" opacity="0.7"/>
        <!-- Outer body contour -->
        <path d="M8 21.8C7.6 12.8 13.2 6.8 20.6 7.5c4.2.4 6.8 2.9 7.5 6.4l2 1c.9.4.8 1.7-.1 2.2-1.2.6-3.1.8-4.7.3-2.6-1.1-5.4-1.1-7.8.4-2.2 1.4-3.7 3.4-4.7 5.8-.5 1.1-4.7-.2-4.8-1.8Z" fill="#0369a1"/>
        <!-- Main sunlit cerulean body -->
        <path d="M8.8 21.2C8.4 13.1 13.7 7.6 20.6 8.3c3.9.4 6.3 2.7 6.9 5.9l1.9.9c.6.3.6 1.2-.1 1.6-1.1.6-2.9.8-4.4.3-3-1.1-6.1-1.2-8.7.5-2.1 1.3-3.6 3.1-4.5 5.3l-2.9-1.6Z" fill="#0ea5e9"/>
        <!-- Smooth cream belly sweeping beneath snout & chest -->
        <path d="M12.2 22.8c1-2.5 2.6-4.5 4.9-5.8 2.6-1.5 5.5-1.4 8.2-.4 1 .4 2.2.4 3.4 0-.7.7-1.9 1.1-3.3 1.1-2.6-.1-5.1.1-7.3 1.5-1.9 1.2-3.2 2.5-4.1 4.1l-1.8-.5Z" fill="#f0f9ff"/>
        <!-- Sunlit dorsal highlight along arch -->
        <path d="M9.6 17c1.2-4.8 5.2-8.5 10.6-8.4 3.2.1 5.4 1.6 6.7 3.9-2.2-1.7-5-2.5-8-2.2-3.9.4-7 2.8-9.3 6.7Z" fill="#7dd3fc" opacity="0.88"/>
        <!-- Sleek front pectoral flipper -->
        <path d="M21 15.8c1.1 2.7.1 5.6-2 6.8-.9-2.3-.7-4.8.4-6.9l1.6.1Z" fill="#0284c7"/>
        <path d="M20.4 16c.6 1.9.1 4-1.1 5.1-.4-1.7-.2-3.5.5-5.1h.6Z" fill="#38bdf8"/>
        <!-- Cute eye, cheek & happy smile -->
        <circle cx="23.6" cy="12.6" r="1.45" fill="#0c2d48"/>
        <circle cx="23.2" cy="12.1" r="0.58" fill="#ffffff"/>
        <ellipse cx="22.1" cy="14.5" rx="1.2" ry="0.65" fill="#fb7185" opacity="0.44"/>
        <path d="M25.4 15.6c1.2.2 2.3.1 3.2-.4" stroke="#0369a1" stroke-width="0.95" stroke-linecap="round" fill="none"/>
        <!-- Clean wave crest & splash droplets -->
        <path d="M3.2 25.1c2.5-2.6 5.6-2.7 8.4-1 2.2-2.9 5.8-3.1 8.8-1 2.5-1.9 6.2-1.7 8.4 1.1-1.9 2.3-6.2 3.2-12.8 3.2s-10.9-.9-12.8-2.3Z" fill="#bae6fd"/>
        <path d="M6.4 24.2c1.8-1.1 3.8-.9 5.4.4M14.1 23.4c2.1-1.1 4.2-.8 6 .6M21.6 23.8c1.7-.9 3.5-.7 4.9.5" stroke="#ffffff" stroke-width="1.35" stroke-linecap="round" fill="none" opacity="0.92"/>
        <circle cx="26.5" cy="6.7" r="1.2" fill="#7dd3fc"/>
        <circle cx="28.6" cy="9.4" r="0.8" fill="#bae6fd"/>`,

    // ── 3. Jade Turtle ───────────────────────────────────────────────────────
    '🐢': `
        <path d="M8.6 22.8c-1.8 2.4-1.2 4.6.8 4.9 2 .3 3.7-1.3 4.1-3.8l-4.9-1.1Z" fill="#047857"/>
        <path d="M18.4 22.8c.7 2.6 2.5 4.2 4.6 3.7 1.9-.5 2.4-2.7.5-4.7l-5.1 1Z" fill="#047857"/>
        <path d="M19.8 23.4c.7 1.6 1.9 2.5 3.1 2.2-.9.2-1.9-.5-2.6-2.2h-.5Z" fill="#34d399" opacity="0.55"/>
        <path d="M5.6 18.8c-1.9-.6-3.1.1-3.1 1.2.9 1.2 2.5 1.5 4.2.8l-1.1-2Z" fill="#059669"/>
        <!-- Warm sage neck & smiling head tucked cleanly into the shell -->
        <path d="M21.4 16c1.9-3.9 5.1-5.1 7-3.1 1.6 1.6 1.3 4.7-.8 6.1-1.7 1.1-3.9 1.2-6 .8l-.2-3.8Z" fill="#047857"/>
        <path d="M21.6 15.8c1.7-3.3 4.4-4.3 6.1-2.6 1.3 1.3 1.1 3.9-.7 5.1-1.5 1-3.4 1.1-5.3.7l-.1-3.2Z" fill="#34d399"/>
        <path d="M23.7 12.8c1.1-.8 2.4-.9 3.5-.3-.8.3-1.8.8-2.5 1.5l-1-1.2Z" fill="#a7f3d0" opacity="0.72"/>
        <circle cx="26.2" cy="14.2" r="1.25" fill="#064e3b"/>
        <circle cx="25.85" cy="13.8" r="0.48" fill="#ffffff"/>
        <ellipse cx="25.6" cy="16.1" rx="1" ry="0.55" fill="#fb7185" opacity="0.45"/>
        <path d="M26.5 17c.8-.1 1.4-.4 1.8-.9" stroke="#065f46" stroke-width="0.95" stroke-linecap="round" fill="none"/>
        <!-- Sculpted dome shell -->
        <path d="M5 20.4c0-7.2 4.6-12.6 10.9-12.6 6.1 0 10.3 5 10.3 11.7 0 2.1-1.4 3.4-3.6 3.7H8.4c-2.1-.3-3.4-1.3-3.4-2.8Z" fill="#065f46"/>
        <path d="M5.6 19.7c0-6.6 4.3-11.4 10.3-11.4 5.9 0 9.8 4.6 9.8 10.9 0 1.4-1.1 2.2-2.7 2.4H8.3c-1.6-.2-2.7-.8-2.7-1.9Z" fill="#10b981"/>
        <!-- Hexagonal gem shell scutes -->
        <path d="M12.1 10.4l3.8-1.5 3.8 1.5 1.9 4.2-2 3.9h-7.4l-2-3.9 1.9-4.2Z" fill="#059669"/>
        <path d="M12.5 11l3.4-1.3 3.4 1.3 1.5 3.4-1.7 3.2h-6.4L11 14.4 12.5 11Z" fill="#34d399"/>
        <path d="M12.5 11l3.4-1.3 3.4 1.3-3.4 2.6-3.4-2.6Z" fill="#a7f3d0" opacity="0.68"/>
        <path d="M6.9 18.6l2.3-3.6 2.2 3.6-1 2.3H8l-1.1-2.3Z" fill="#047857"/>
        <path d="M24.6 18.6l-2.3-3.6-2.2 3.6 1 2.3h2.4l1.1-2.3Z" fill="#047857"/>
        <path d="M12.7 19.2h6.4l-.9 1.7h-4.6l-.9-1.7Z" fill="#047857"/>
        <!-- Curved golden lower shell rim (plastron) -->
        <path d="M5 20.6c0-.9.8-1.2 1.9-1.1 3 .4 6.1.6 9 .6s6-.2 9-.6c1.1-.1 1.9.2 1.9 1.1 0 1.4-1.2 2.4-2.8 2.6-2.7.3-5.4.5-8.1.5s-5.4-.2-8.1-.5C6.2 23 5 22 5 20.6Z" fill="#d97706"/>
        <path d="M6.1 20.6c3.2.4 6.5.6 9.8.6s6.6-.2 9.8-.6c.3 0 .5.3.2.6-3.1.8-6.4 1.2-10 1.2s-6.9-.4-10-1.2c-.3-.3-.1-.6.2-.6Z" fill="#fde68a"/>
        <circle cx="13.4" cy="12.5" r="1.05" fill="#ecfdf5" opacity="0.78"/>`,

    // ── 4. Golden Bee ────────────────────────────────────────────────────────
    '🐝': `
        <path d="M12.5 5.2c-.8-1.9-2.3-2.5-3.4-1.9" stroke="#78350f" stroke-width="1.35" stroke-linecap="round" fill="none"/>
        <path d="M18.5 5.2c.8-1.9 2.3-2.5 3.4-1.9" stroke="#78350f" stroke-width="1.35" stroke-linecap="round" fill="none"/>
        <circle cx="8.8" cy="3.5" r="1.35" fill="#f59e0b"/>
        <circle cx="22.2" cy="3.5" r="1.35" fill="#f59e0b"/>
        <!-- Larger airy translucent shimmer wings with crisp sky rim -->
        <path d="M12.2 11.2C6.8 6.4 1.8 7.5 1.9 12.2c.1 4.1 4.8 5.9 10.3 3.2v-4.2Z" fill="#7dd3fc"/>
        <path d="M11.8 11.6C7.4 7.7 3 8.5 3.1 12.2c.1 3.2 3.9 4.5 8.7 2.5v-3.1Z" fill="#f0f9ff"/>
        <path d="M10.4 12.6c-2.2-.8-4.5-.6-5.8.2" stroke="#bae6fd" stroke-width="0.95" stroke-linecap="round" fill="none"/>
        <path d="M19.8 11.2c5.4-4.8 10.4-3.7 10.3 1-.1 4.1-4.8 5.9-10.3 3.2v-4.2Z" fill="#7dd3fc"/>
        <path d="M20.2 11.6c4.4-3.9 8.8-3.1 8.7.6-.1 3.2-3.9 4.5-8.7 2.5v-3.1Z" fill="#f0f9ff"/>
        <path d="M21.6 12.6c2.2-.8 4.5-.6 5.8.2" stroke="#bae6fd" stroke-width="0.95" stroke-linecap="round" fill="none"/>
        <path d="M16 29.4l-2.3-4h4.6L16 29.4Z" fill="#451a03"/>
        <ellipse cx="16" cy="17.2" rx="8.5" ry="9.4" fill="#92400e"/>
        <ellipse cx="16" cy="16.6" rx="8" ry="8.9" fill="#facc15"/>
        <path d="M8.6 16.5c2.2 1.2 4.7 1.7 7.4 1.7s5.2-.5 7.4-1.7c-.2 1.5-.8 2.9-1.8 4.1-1.7.8-3.6 1.1-5.6 1.1s-3.9-.3-5.6-1.1c-1-1.2-1.6-2.6-1.8-4.1Z" fill="#451a03"/>
        <path d="M10.5 22.4c1.6.7 3.5 1 5.5 1s3.9-.3 5.5-1c-1.4 1.9-3.3 3.1-5.5 3.1s-4.1-1.2-5.5-3.1Z" fill="#451a03"/>
        <path d="M11 9.1c1.4-1.2 3.1-1.8 5-1.8s3.6.6 5 1.8c.7.6 1.3 1.4 1.7 2.2-1.8-.9-4.1-1.4-6.7-1.4s-4.9.5-6.7 1.4c.4-.8 1-1.6 1.7-2.2Z" fill="#fef08a" opacity="0.68"/>
        <ellipse cx="16" cy="10.2" rx="6.6" ry="4.4" fill="#451a03"/>
        <path d="M10.8 9.2c1.2-1.9 3.1-2.9 5.2-2.9 1.9 0 3.7.8 4.9 2.4-1.4-.9-3-1.4-4.9-1.4-2 0-3.8.7-5.2 1.9Z" fill="#78350f" opacity="0.72"/>
        <circle cx="13.2" cy="10.3" r="1.45" fill="#fef9c3"/>
        <circle cx="18.8" cy="10.3" r="1.45" fill="#fef9c3"/>
        <circle cx="13.2" cy="10.3" r="0.95" fill="#291206"/>
        <circle cx="18.8" cy="10.3" r="0.95" fill="#291206"/>
        <circle cx="12.8" cy="9.8" r="0.42" fill="#ffffff"/>
        <circle cx="18.4" cy="9.8" r="0.42" fill="#ffffff"/>
        <ellipse cx="11.1" cy="11.8" rx="1.15" ry="0.6" fill="#fb7185" opacity="0.58"/>
        <ellipse cx="20.9" cy="11.8" rx="1.15" ry="0.6" fill="#fb7185" opacity="0.58"/>
        <path d="M14.3 12.5c.5.5 1.2.7 1.7.7s1.2-.2 1.7-.7" stroke="#fde047" stroke-width="0.95" stroke-linecap="round" fill="none"/>
        <path d="M10.4 15.1c1.7.8 3.6 1.1 5.6 1.1 1.6 0 3.2-.2 4.6-.7-1.6 1.1-3.6 1.6-5.7 1.6-2 0-3.4-.5-4.5-2Z" fill="#fef9c3" opacity="0.58"/>
        <ellipse cx="7.1" cy="11" rx="2.4" ry="1.05" transform="rotate(24 7.1 11)" fill="#ffffff" opacity="0.82"/>
        <ellipse cx="24.9" cy="11" rx="2.4" ry="1.05" transform="rotate(-24 24.9 11)" fill="#ffffff" opacity="0.82"/>`,

    // ── 5. Violet Unicorn ────────────────────────────────────────────────────
    '🦄': `
        <!-- Flowing royal violet/magenta/sky mane behind neck -->
        <path d="M16.8 9.9C13.5 8.1 7.9 9 5.5 13.7c-1.8 3.5-1.3 8.1.3 11.2 2-1.5 4.2-1.4 5.7-.5-1.4-3.7-.3-7.6 2.5-9.9l2.8-4.6Z" fill="#5b21b6"/>
        <path d="M16.5 10.3c-3.1-.5-7.2 1.1-9 4.9-1.2 2.6-1.1 6-.1 8.4 1.4-1.3 3-1.6 4.4-1.3-.9-3.5.3-7 2.8-9.2l1.9-2.8Z" fill="#a855f7"/>
        <path d="M15.8 11c-2.5 0-5.4 1.6-6.7 4.5-.8 1.9-.9 4-.3 5.8 1-1.2 2.2-1.8 3.4-1.7-.3-2.7.7-5.4 2.8-7.1l.8-1.5Z" fill="#ec4899"/>
        <path d="M15.2 11.6c-2.2.4-4.2 1.9-5 4.1-.4 1.1-.4 2.2-.2 3.2.8-1 1.6-1.5 2.5-1.6.1-2.1.8-4 2.7-5.7Z" fill="#38bdf8" opacity="0.9"/>
        <!-- Spiraled golden unicorn horn -->
        <path d="M19.8 10.5l5.9-7.6c.4-.5 1.3-.1 1 .6l-3.6 8.5-3.3-1.5Z" fill="#b45309"/>
        <path d="M20.3 10.5l5.4-7-3.1 7.7-2.3-.7Z" fill="#facc15"/>
        <path d="M21.4 8.9l1.9.8M22.8 7l1.6.7M24.2 5.2l1.1.5" stroke="#fffbeb" stroke-width="1.1" stroke-linecap="round"/>
        <!-- Subtle contoured neck & head silhouette (pops crisply on white & dark) -->
        <path d="M10.8 27.8c-.5-4.3.7-8.7 2.7-12.1 1-1.7 2.2-3.4 3.8-4.4l-1.4-4c-.2-.6.5-1.2 1-.8l3.2 2.5c3.2.1 5.4 1.9 6.6 4.7.8 1.8 1.6 3.1 2.2 4.1.8 1.3.2 3.1-1.2 3.7-1.4.6-3.1.4-4.5-.5-.6-.4-1.3-.3-1.8.2-1.2 1.4-1.9 3.9-1.7 6.6h-8.9Z" fill="#7c3aed" opacity="0.5"/>
        <!-- Anchored sculpted unicorn ear -->
        <path d="M15.8 10.4l-1.1-4.1c-.1-.5.5-.9.9-.6l3.3 2.7-3.1 2Z" fill="#ede9fe"/>
        <path d="M16.1 9.8l-.7-2.6 2 1.6-1.3 1Z" fill="#f472b6"/>
        <!-- Pearl-lavender head & neck -->
        <path d="M11.6 27c-.4-4 .8-8.2 2.9-11.3 1.4-2.1 3.3-4.1 5.9-4.3 2.6-.2 4.7 1.3 5.8 3.6.8 1.8 1.6 3.1 2.2 3.9.6.9.2 2.3-.9 2.8-1.3.6-2.9.4-4.2-.4-.8-.5-1.9-.3-2.5.4-1.3 1.4-2.1 3.4-1.9 5.3h-7.3Z" fill="#faf5ff"/>
        <path d="M11.6 27h7.3c-.2-1.9.6-3.9 1.9-5.3-1.3-.1-2.7.5-3.9 1.7-1.4 1.3-3.1 2.4-5.3 3.6Z" fill="#c4b5fd" opacity="0.78"/>
        <path d="M15.2 15.2c1.6-2.3 3.7-3.6 6-3.5 1.7.1 3.3 1 4.4 2.4-1.3-.8-2.7-1.1-4.3-.9-2.2.2-4.3 1-6.1 2Z" fill="#ffffff"/>
        <!-- Forelock curl sweeping across forehead -->
        <path d="M15 10.8c2.2-1.4 5.2-1.1 7 .8-1.4.1-2.8.5-4.1 1.4-.8-.7-1.8-1.1-2.9-2.2Z" fill="#a855f7"/>
        <path d="M16 11.2c1.7-.7 3.6-.5 4.8.4-1.1.1-2.2.4-3.2 1-.5-.5-1.1-.9-1.6-1.4Z" fill="#f9a8d4"/>
        <!-- Nose, smile, eye & blush -->
        <circle cx="27.2" cy="19.3" r="0.6" fill="#7c3aed" opacity="0.65"/>
        <path d="M25.6 21.1c.9-.1 1.6-.4 2.1-.9" stroke="#7c3aed" stroke-width="0.9" stroke-linecap="round" fill="none" opacity="0.75"/>
        <circle cx="22.1" cy="15.8" r="1.4" fill="#2e1065"/>
        <circle cx="21.7" cy="15.3" r="0.54" fill="#ffffff"/>
        <ellipse cx="22.4" cy="17.8" rx="1.2" ry="0.65" fill="#f472b6" opacity="0.48"/>
        <path d="M6.4 7.4l.65 1.7 1.7.65-1.7.65-.65 1.7-.65-1.7-1.7-.65 1.7-.65L6.4 7.4Z" fill="#f5b82e"/>
        <circle cx="10.4" cy="5.4" r="0.95" fill="#f472b6"/>`,

    // ── 6. Ruby Ladybird ─────────────────────────────────────────────────────
    '🐞': `
        <path d="M8.8 14L4.2 12.2M7.6 18.8L3.4 19.4M9.4 23.6L5.8 26.2" stroke="#3b0764" stroke-width="1.6" stroke-linecap="round"/>
        <path d="M23.2 14l4.6-1.8M24.4 18.8l4.2.6M22.6 23.6l3.6 2.6" stroke="#3b0764" stroke-width="1.6" stroke-linecap="round"/>
        <path d="M13.2 7.2c-.8-2-2.2-2.9-3.4-2.4M18.8 7.2c.8-2 2.2-2.9 3.4-2.4" stroke="#3b0764" stroke-width="1.35" stroke-linecap="round" fill="none"/>
        <circle cx="9.6" cy="4.9" r="1.2" fill="#e11d48"/>
        <circle cx="22.4" cy="4.9" r="1.2" fill="#e11d48"/>
        <!-- Glossy dark plum head with big cheerful eyes -->
        <ellipse cx="16" cy="10.2" rx="6" ry="4.5" fill="#2e1040"/>
        <path d="M12.2 8.7c1-1.3 2.4-2 3.8-2s2.8.7 3.8 2c-1.1-.6-2.4-.9-3.8-.9s-2.7.3-3.8.9Z" fill="#581c87" opacity="0.68"/>
        <circle cx="13.2" cy="8.9" r="1.3" fill="#fff1f2"/>
        <circle cx="18.8" cy="8.9" r="1.3" fill="#fff1f2"/>
        <circle cx="13.2" cy="8.7" r="0.72" fill="#1e0a2b"/>
        <circle cx="18.8" cy="8.7" r="0.72" fill="#1e0a2b"/>
        <circle cx="12.9" cy="8.4" r="0.28" fill="#ffffff"/>
        <circle cx="18.5" cy="8.4" r="0.28" fill="#ffffff"/>
        <!-- Domed jewel-red shell -->
        <circle cx="16" cy="19.3" r="9.6" fill="#881337"/>
        <circle cx="16" cy="18.7" r="9.1" fill="#e11d48"/>
        <path d="M16 9.6c-4.7 0-8.6 3.5-9 8.1 1.7-3.4 5-5.7 9-5.7 4 0 7.3 2.3 9 5.7-.4-4.6-4.3-8.1-9-8.1Z" fill="#fb7185" opacity="0.58"/>
        <path d="M16 9.8c-1.5 0-2.9.3-4.1.9 1.3 1.4 2.7 2.2 4.1 2.2s2.8-.8 4.1-2.2c-1.2-.6-2.6-.9-4.1-.9Z" fill="#2e1040"/>
        <path d="M16 11.8v16.1" stroke="#4c0519" stroke-width="1.55" stroke-linecap="round"/>
        <!-- Symmetrical glossy dark spots -->
        <circle cx="11.7" cy="16.5" r="1.95" fill="#2e1040"/>
        <circle cx="20.3" cy="16.5" r="1.95" fill="#2e1040"/>
        <circle cx="12.1" cy="23.1" r="1.8" fill="#2e1040"/>
        <circle cx="19.9" cy="23.1" r="1.8" fill="#2e1040"/>
        <circle cx="9.6" cy="20.1" r="1.25" fill="#2e1040"/>
        <circle cx="22.4" cy="20.1" r="1.25" fill="#2e1040"/>
        <!-- Clean smooth curved glossy shine clear of the spots -->
        <path d="M8.8 16.4c.5-1.7 1.6-3.1 3.1-4" stroke="#fff1f2" stroke-width="1.5" stroke-linecap="round" fill="none" opacity="0.72"/>
        <circle cx="13.7" cy="12.9" r="0.6" fill="#ffffff" opacity="0.88"/>`,

    // ── 7. Sunburst Lion ─────────────────────────────────────────────────────
    '🦁': `
        <path d="M16 3l2.6 2.5 3.6-.5.8 3.5 3.3 1.5-.9 3.5 2 3-2 3 .9 3.5-3.3 1.5-.8 3.5-3.6-.5L16 30l-2.6-2.5-3.6.5-.8-3.5-3.3-1.5.9-3.5-2-3 2-3-.9-3.5L9 8.5 9.8 5l3.6.5L16 3Z" fill="#9a3412"/>
        <path d="M16 4.4l2.3 2.3 3.2-.4.7 3.1 2.9 1.3-.8 3.1 1.7 2.7-1.7 2.7.8 3.1-2.9 1.3-.7 3.1-3.2-.4L16 28.6l-2.3-2.3-3.2.4-.7-3.1-2.9-1.3.8-3.1-1.7-2.7 1.7-2.7-.8-3.1 2.9-1.3.7-3.1 3.2.4L16 4.4Z" fill="#d97706"/>
        <path d="M16 4.4l2.3 2.3 3.2-.4.7 3.1-6.2 1.2-6.2-1.2.7-3.1 3.2.4L16 4.4Z" fill="#f59e0b"/>
        <circle cx="9.6" cy="10.4" r="2.9" fill="#d97706"/>
        <circle cx="22.4" cy="10.4" r="2.9" fill="#d97706"/>
        <circle cx="9.6" cy="10.4" r="1.55" fill="#fef3c7"/>
        <circle cx="22.4" cy="10.4" r="1.55" fill="#fef3c7"/>
        <circle cx="16" cy="17.1" r="8.2" fill="#f59e0b"/>
        <circle cx="16" cy="16.7" r="7.8" fill="#fcd34d"/>
        <path d="M16 8.9c-3.9 0-7.2 2.9-7.7 6.7 1.6-2.8 4.4-4.6 7.7-4.6s6.1 1.8 7.7 4.6c-.5-3.8-3.8-6.7-7.7-6.7Z" fill="#fef08a" opacity="0.72"/>
        <ellipse cx="16" cy="20.4" rx="4.6" ry="3.3" fill="#fffbeb"/>
        <ellipse cx="14.1" cy="20.3" rx="2.1" ry="1.6" fill="#ffffff" opacity="0.7"/>
        <path d="M13.6 18.4c0-.9 1.1-1.3 2.4-1.3s2.4.4 2.4 1.3c0 1.2-1.5 2.4-2.4 2.4s-2.4-1.2-2.4-2.4Z" fill="#7c2d12"/>
        <ellipse cx="15.3" cy="18" rx="0.85" ry="0.4" fill="#c2846a" opacity="0.75"/>
        <path d="M16 20.8v1.2M16 22c-.7.7-1.6.7-2.2.1M16 22c.7.7 1.6.7 2.2.1" stroke="#7c2d12" stroke-width="1.05" stroke-linecap="round" fill="none"/>
        <circle cx="12.2" cy="15.6" r="1.65" fill="#451a03"/>
        <circle cx="19.8" cy="15.6" r="1.65" fill="#451a03"/>
        <circle cx="11.7" cy="15.05" r="0.65" fill="#ffffff"/>
        <circle cx="19.3" cy="15.05" r="0.65" fill="#ffffff"/>
        <ellipse cx="10.2" cy="18.2" rx="1.35" ry="0.75" fill="#fb7185" opacity="0.38"/>
        <ellipse cx="21.8" cy="18.2" rx="1.35" ry="0.75" fill="#fb7185" opacity="0.38"/>`,

    // ── 8. Frost Wolf ────────────────────────────────────────────────────────
    '🐺': `
        <path d="M6.4 15.8L5.4 5.2c-.1-.8.7-1.3 1.4-.9l6.3 4.2-6.7 7.3Z" fill="#334155"/>
        <path d="M25.6 15.8l1-10.6c.1-.8-.7-1.3-1.4-.9l-6.3 4.2 6.7 7.3Z" fill="#1e293b"/>
        <path d="M7.8 13.6l-.5-6.2 4 2.8-3.5 3.4Z" fill="#cbd5e1"/>
        <path d="M24.2 13.6l.5-6.2-4 2.8 3.5 3.4Z" fill="#94a3b8"/>
        <path d="M16 28.5c-4.5 0-9.6-4.5-11.2-9l2-1.1-1.3-2.6c1.1-4.8 5.2-8.2 10.5-8.2s9.4 3.4 10.5 8.2l-1.3 2.6 2 1.1c-1.6 4.5-6.7 9-11.2 9Z" fill="#1e293b"/>
        <path d="M16 27.6c-4.1 0-8.9-4.1-10.4-8.4l2.1-1.1-1.3-2.5c1-4.4 4.8-7.6 9.6-7.6s8.6 3.2 9.6 7.6l-1.3 2.5 2.1 1.1c-1.5 4.3-6.3 8.4-10.4 8.4Z" fill="#475569"/>
        <path d="M16 8c-4.4 0-8 2.8-9.2 6.7 2.2-2.6 5.5-4.1 9.2-4.1s7 1.5 9.2 4.1C24 10.8 20.4 8 16 8Z" fill="#64748b"/>
        <path d="M16 27.6c-3.9 0-8.5-3.7-10.1-7.8l2.2-.8-1-1.8c2-.5 3.7.4 5 1.8 1 .8 1.5-2.1 1.5-4.5 0-1.6 1.1-2.9 2.4-2.9s2.4 1.3 2.4 2.9c0 2.4.5 5.3 1.5 4.5 1.3-1.4 3-2.3 5-1.8l-1 1.8 2.2.8c-1.6 4.1-6.2 7.8-10.1 7.8Z" fill="#f1f5f9"/>
        <path d="M16 27.6c3.9 0 8.5-3.7 10.1-7.8l-2.2-.8 1-1.8c-1.6-.4-3.1.1-4.3 1 .8 2.8-.9 6.6-4.6 9.4Z" fill="#cbd5e1" opacity="0.65"/>
        <path d="M16 9.8l1.7 2.5L16 14.8l-1.7-2.5L16 9.8Z" fill="#94a3b8"/>
        <path d="M13.5 22.1c0-.9 1.1-1.4 2.5-1.4s2.5.5 2.5 1.4c0 1.2-1.4 2.4-2.5 2.4s-2.5-1.2-2.5-2.4Z" fill="#0f172a"/>
        <ellipse cx="15.2" cy="21.5" rx="0.9" ry="0.42" fill="#64748b" opacity="0.78"/>
        <path d="M16 24.5v.8M16 25.3c-.7.5-1.4.5-1.9.1M16 25.3c.7.5 1.4.5 1.9.1" stroke="#334155" stroke-width="0.95" stroke-linecap="round" fill="none"/>
        <path d="M9.4 15.8c1.3-.7 2.8-.3 3.6.7-.7 1.1-2.5 1.3-3.5.4l-.1-1.1Z" fill="#fbbf24"/>
        <path d="M22.6 15.8c-1.3-.7-2.8-.3-3.6.7.7 1.1 2.5 1.3 3.5.4l.1-1.1Z" fill="#fbbf24"/>
        <circle cx="11.4" cy="16.3" r="1.05" fill="#0f172a"/>
        <circle cx="20.6" cy="16.3" r="1.05" fill="#0f172a"/>
        <circle cx="11.05" cy="15.85" r="0.45" fill="#fef9c3"/>
        <circle cx="20.25" cy="15.85" r="0.45" fill="#fef9c3"/>`,

    // ── 9. Coral Octopus ─────────────────────────────────────────────────────
    '🐙': `
        <path d="M10.5 19c-3.4.8-6.4 3-5.8 6 .4 2 2.4 2.8 4 1.8 1.2-.8 1.1-2.4.1-2.8 1-.8 2.2-.8 2.9-2l-1.2-3Z" fill="#be185d"/>
        <path d="M21.5 19c3.4.8 6.4 3 5.8 6-.4 2-2.4 2.8-4 1.8-1.2-.8-1.1-2.4-.1-2.8-1-.8-2.2-.8-2.9-2l1.2-3Z" fill="#9d174d"/>
        <path d="M13 20.5c-1.4 2.8-3.8 5.2-2.7 7.2 1 1.7 3.3 1.3 4.3-.4.8-1.4.4-3.2 1.4-4.2l-3-2.6Z" fill="#db2777"/>
        <path d="M19 20.5c1.4 2.8 3.8 5.2 2.7 7.2-1 1.7-3.3 1.3-4.3-.4-.8-1.4-.4-3.2-1.4-4.2l3-2.6Z" fill="#be185d"/>
        <path d="M14.2 21.8h3.6v4.6c0 1.4-.9 2.3-1.8 2.3s-1.8-.9-1.8-2.3v-4.6Z" fill="#ec4899"/>
        <circle cx="7.4" cy="25.3" r="0.95" fill="#fbcfe8"/>
        <circle cx="12.1" cy="27.2" r="0.9" fill="#fbcfe8"/>
        <circle cx="19.9" cy="27.2" r="0.9" fill="#f9a8d4"/>
        <circle cx="24.6" cy="25.3" r="0.95" fill="#f9a8d4"/>
        <circle cx="16" cy="14" r="9.4" fill="#9d174d"/>
        <path d="M6.8 14.3c0-5.4 4.1-9.6 9.2-9.6s9.2 4.2 9.2 9.6c0 4.5-3.4 7.7-9.2 7.7s-9.2-3.2-9.2-7.7Z" fill="#f43f5e"/>
        <path d="M7.6 13.8c.4-4.5 3.9-8 8.4-8s8 3.5 8.4 8c-2.1-3-5-4.7-8.4-4.7s-6.3 1.7-8.4 4.7Z" fill="#fb7185"/>
        <ellipse cx="11.8" cy="9.2" rx="2.7" ry="1.4" transform="rotate(-26 11.8 9.2)" fill="#fff1f2" opacity="0.65"/>
        <circle cx="20.2" cy="8.8" r="1.25" fill="#fda4af" opacity="0.7"/>
        <circle cx="22.1" cy="11.4" r="0.85" fill="#fda4af" opacity="0.6"/>
        <circle cx="12.2" cy="15.2" r="2.2" fill="#2e1040"/>
        <circle cx="19.8" cy="15.2" r="2.2" fill="#2e1040"/>
        <circle cx="11.5" cy="14.4" r="0.88" fill="#ffffff"/>
        <circle cx="19.1" cy="14.4" r="0.88" fill="#ffffff"/>
        <circle cx="12.9" cy="16.1" r="0.4" fill="#fecdd3"/>
        <circle cx="20.5" cy="16.1" r="0.4" fill="#fecdd3"/>
        <path d="M14.4 18.2c.5.7 1.1 1 1.6 1s1.1-.3 1.6-1" stroke="#4c0519" stroke-width="1.15" stroke-linecap="round" fill="none"/>
        <ellipse cx="9.6" cy="17.8" rx="1.6" ry="0.85" fill="#fda4af" opacity="0.65"/>
        <ellipse cx="22.4" cy="17.8" rx="1.6" ry="0.85" fill="#fda4af" opacity="0.65"/>`,

    // ── 10. Starlight Butterfly ──────────────────────────────────────────────
    '🦋': `
        <path d="M14.5 9.8C13.6 6.2 12 4.6 10.6 4.8" stroke="#312e81" stroke-width="1.25" stroke-linecap="round" fill="none"/>
        <path d="M17.5 9.8c.9-3.6 2.5-5.2 3.9-5" stroke="#312e81" stroke-width="1.25" stroke-linecap="round" fill="none"/>
        <circle cx="10.4" cy="4.9" r="1.25" fill="#f5b82e"/>
        <circle cx="21.6" cy="4.9" r="1.25" fill="#f5b82e"/>
        <!-- Fuller scalloped jewel-indigo lower wings -->
        <path d="M15.4 16.2C10.8 16.2 5.4 18.8 5 23.6c-.3 3.6 3.3 5.7 6.5 4.1 2.7-1.3 3.8-4.6 3.9-11.5Z" fill="#4338ca"/>
        <path d="M16.6 16.2c4.6 0 10 2.6 10.4 7.4.3 3.6-3.3 5.7-6.5 4.1-2.7-1.3-3.8-4.6-3.9-11.5Z" fill="#3730a3"/>
        <path d="M14.8 17.8c-3.3.5-7 2.4-7.3 5.6-.1 1.9 1.7 2.9 3.4 2 2-.9 3.3-3.5 3.9-7.6Z" fill="#818cf8"/>
        <path d="M17.2 17.8c3.3.5 7 2.4 7.3 5.6.1 1.9-1.7 2.9-3.4 2-2-.9-3.3-3.5-3.9-7.6Z" fill="#6366f1"/>
        <!-- Luminous azure-cyan upper wings -->
        <path d="M15.4 15.6C12 8.2 5.2 4.8 3 8.2c-1.8 2.8.8 8.9 5.7 9.9 2.8.6 5.4-.1 6.7-2.5Z" fill="#0369a1"/>
        <path d="M16.6 15.6C20 8.2 26.8 4.8 29 8.2c1.8 2.8-.8 8.9-5.7 9.9-2.8.6-5.4-.1-6.7-2.5Z" fill="#0284c7"/>
        <path d="M14.6 14.8C11.6 9 6.5 6.8 4.7 9.2c-1.2 1.7.7 6.3 4.4 7.2 2.3.5 4.5.1 5.5-1.6Z" fill="#38bdf8"/>
        <path d="M17.4 14.8c3-5.8 8.1-8 9.9-5.6 1.2 1.7-.7 6.3-4.4 7.2-2.3.5-4.5.1-5.5-1.6Z" fill="#22d3ee"/>
        <!-- Gilded starlight wing spots -->
        <circle cx="8" cy="10.8" r="1.85" fill="#fef08a"/>
        <circle cx="24" cy="10.8" r="1.85" fill="#fef08a"/>
        <circle cx="10.9" cy="14" r="1.15" fill="#e0f2fe"/>
        <circle cx="21.1" cy="14" r="1.15" fill="#e0f2fe"/>
        <circle cx="9.6" cy="23.4" r="1.35" fill="#fde68a"/>
        <circle cx="22.4" cy="23.4" r="1.35" fill="#fde68a"/>
        <circle cx="6.2" cy="14.2" r="0.7" fill="#e0f2fe" opacity="0.88"/>
        <circle cx="25.8" cy="14.2" r="0.7" fill="#e0f2fe" opacity="0.88"/>
        <ellipse cx="16" cy="16.8" rx="2" ry="7.2" fill="#312e81"/>
        <circle cx="16" cy="10.4" r="2.2" fill="#312e81"/>
        <path d="M15.4 12.2c.3 2 .3 6.2 0 9.6" stroke="#818cf8" stroke-width="0.9" stroke-linecap="round" opacity="0.68"/>`,

    // ── 11. Royal Penguin ────────────────────────────────────────────────────
    '🐧': `
        <ellipse cx="11.4" cy="27.2" rx="3.5" ry="1.8" transform="rotate(-8 11.4 27.2)" fill="#ea580c"/>
        <ellipse cx="20.6" cy="27.2" rx="3.5" ry="1.8" transform="rotate(8 20.6 27.2)" fill="#ea580c"/>
        <ellipse cx="11.1" cy="26.8" rx="2.7" ry="1.2" transform="rotate(-8 11.1 26.8)" fill="#fb923c"/>
        <ellipse cx="20.9" cy="26.8" rx="2.7" ry="1.2" transform="rotate(8 20.9 26.8)" fill="#fb923c"/>
        <path d="M7.8 14.5c-2.6 2.8-3.8 6.4-2.5 8 1.2 1.4 3.4.3 4.8-2.6l-2.3-5.4Z" fill="#0f172a"/>
        <path d="M24.2 14.5c2.6 2.8 3.8 6.4 2.5 8-1.2 1.4-3.4.3-4.8-2.6l2.3-5.4Z" fill="#0f172a"/>
        <path d="M16 4.4c-5.6 0-9.6 4.9-9.6 12.4 0 6.8 3.6 10.6 9.6 10.6s9.6-3.8 9.6-10.6c0-7.5-4-12.4-9.6-12.4Z" fill="#0f172a"/>
        <path d="M16 5.2c-5 0-8.6 4.5-8.6 11.3 0 6 3.1 9.7 8.6 9.7s8.6-3.7 8.6-9.7c0-6.8-3.6-11.3-8.6-11.3Z" fill="#1e293b"/>
        <path d="M16 5.2c-4.2 0-7.4 3.2-8.2 8 1.8-3.2 4.8-5.1 8.2-5.1s6.4 1.9 8.2 5.1c-.8-4.8-4-8-8.2-8Z" fill="#334155"/>
        <path d="M16 14.2c-1.8-2.2-5.8-1.8-6.4 2.6-.7 4.7 1.6 9.4 6.4 9.4s7.1-4.7 6.4-9.4c-.6-4.4-4.6-4.8-6.4-2.6Z" fill="#ffffff"/>
        <path d="M16 26.2c3.8 0 6.2-3.4 6.4-7.6-1.5 3.6-3.7 5.7-6.4 5.7s-4.9-2.1-6.4-5.7c.2 4.2 2.6 7.6 6.4 7.6Z" fill="#e2e8f0"/>
        <path d="M9.6 12.6c-.2-2.6 1.5-4.3 3.4-4.2 1.2.1 2.2.8 3 1.9.8-1.1 1.8-1.8 3-1.9 1.9-.1 3.6 1.6 3.4 4.2-.2 2.2-1.8 3.6-3.4 3.6h-6c-1.6 0-3.2-1.4-3.4-3.6Z" fill="#ffffff"/>
        <circle cx="12.6" cy="12.4" r="1.65" fill="#0f172a"/>
        <circle cx="19.4" cy="12.4" r="1.65" fill="#0f172a"/>
        <circle cx="12.1" cy="11.85" r="0.65" fill="#ffffff"/>
        <circle cx="18.9" cy="11.85" r="0.65" fill="#ffffff"/>
        <ellipse cx="10.8" cy="14.4" rx="1.25" ry="0.68" fill="#fb7185" opacity="0.52"/>
        <ellipse cx="21.2" cy="14.4" rx="1.25" ry="0.68" fill="#fb7185" opacity="0.52"/>
        <path d="M16 13.4l-2.9 1.6c-.4.2-.4.8 0 1l2.9 1.7 2.9-1.7c.4-.2.4-.8 0-1L16 13.4Z" fill="#ea580c"/>
        <path d="M16 13.4l-2.5 1.4 2.5 1.3 2.5-1.3L16 13.4Z" fill="#fbbf24"/>`,

    // ── 12. Bamboo Panda ─────────────────────────────────────────────────────
    '🐼': `
        <circle cx="8.2" cy="9.4" r="4.6" fill="#1e293b"/>
        <circle cx="23.8" cy="9.4" r="4.6" fill="#1e293b"/>
        <circle cx="8.4" cy="9.6" r="2.2" fill="#475569"/>
        <circle cx="23.6" cy="9.6" r="2.2" fill="#475569"/>
        <path d="M16 27.6c-6.8 0-11.8-4.4-11.8-10.4 0-5.8 5.2-10.4 11.8-10.4s11.8 4.6 11.8 10.4c0 6-5 10.4-11.8 10.4Z" fill="#94a3b8"/>
        <path d="M16 26.8c-6.4 0-11.1-4.1-11.1-9.7 0-5.4 4.8-9.6 11.1-9.6s11.1 4.2 11.1 9.6c0 5.6-4.7 9.7-11.1 9.7Z" fill="#ffffff"/>
        <path d="M16 26.8c5.6 0 10.1-3.4 10.9-8-2.2 3.2-6.1 5.4-10.9 5.4S7.3 22 5.1 18.8c.8 4.6 5.3 8 10.9 8Z" fill="#e2e8f0"/>
        <ellipse cx="10.8" cy="17.2" rx="3.4" ry="4.2" transform="rotate(24 10.8 17.2)" fill="#1e293b"/>
        <ellipse cx="21.2" cy="17.2" rx="3.4" ry="4.2" transform="rotate(-24 21.2 17.2)" fill="#1e293b"/>
        <circle cx="11.3" cy="16.7" r="1.45" fill="#ffffff"/>
        <circle cx="20.7" cy="16.7" r="1.45" fill="#ffffff"/>
        <circle cx="11.4" cy="16.7" r="0.95" fill="#0f172a"/>
        <circle cx="20.6" cy="16.7" r="0.95" fill="#0f172a"/>
        <circle cx="10.9" cy="16.2" r="0.45" fill="#ffffff"/>
        <circle cx="20.1" cy="16.2" r="0.45" fill="#ffffff"/>
        <path d="M13.9 20.6c0-.8 1-1.3 2.1-1.3s2.1.5 2.1 1.3c0 1.1-1.2 2-2.1 2s-2.1-.9-2.1-2Z" fill="#1e293b"/>
        <ellipse cx="15.4" cy="20.1" rx="0.7" ry="0.35" fill="#64748b"/>
        <path d="M16 22.6v.8M16 23.4c-.7.6-1.6.6-2.2.1M16 23.4c.7.6 1.6.6 2.2.1" stroke="#334155" stroke-width="1" stroke-linecap="round" fill="none"/>
        <ellipse cx="8.6" cy="20.8" rx="1.6" ry="0.95" fill="#fb7185" opacity="0.48"/>
        <ellipse cx="23.4" cy="20.8" rx="1.6" ry="0.95" fill="#fb7185" opacity="0.48"/>
        <path d="M21.5 6.8c2.6-2.4 6.2-2.1 7.2-.8-1.4 2.1-4.3 3.1-7.2.8Z" fill="#16a34a"/>
        <path d="M22.3 6.5c1.9-1.4 4.2-1.4 5.2-.6-1.3.9-3.1 1.2-5.2.6Z" fill="#4ade80"/>
        <path d="M20.6 7.4l4-1.3" stroke="#15803d" stroke-width="0.9" stroke-linecap="round"/>`,

    // ── 13. Storm Bolt ───────────────────────────────────────────────────────
    '⚡': `
        <path d="M19.8 3.2L6.8 17.6h7.4l-2.6 11.8 14.2-15.1h-7.8l1.8-11.1Z" fill="#b45309"/>
        <path d="M19.4 2.6L6.6 16.8h7.5l-2.6 11.6L25.4 13.5h-7.6l1.6-10.9Z" fill="#f59e0b"/>
        <path d="M18.6 4.7L8.7 15.8h6.9l-2 9.4 9.7-10.7h-6.8l2.1-9.8Z" fill="#fde047"/>
        <path d="M17.5 7.4l-6.6 7.4h5l-.8 3.9 5.5-5.6h-4.6l1.5-5.7Z" fill="#fffbeb"/>
        <path d="M7.6 7.2l.55 1.4 1.4.55-1.4.55L7.6 11.1l-.55-1.4-1.4-.55 1.4-.55.55-1.4Z" fill="#38bdf8"/>
        <path d="M24.2 21.6l.5 1.25 1.25.5-1.25.5-.5 1.25-.5-1.25-1.25-.5 1.25-.5.5-1.25Z" fill="#38bdf8"/>
        <circle cx="24.5" cy="7.4" r="1.15" fill="#fde047"/>`,

    // ── 14. Tidal Wave ───────────────────────────────────────────────────────
    '🌊': `
        <path d="M2.8 25.4C2.8 15.6 10.6 7.4 19.6 7.4c4.7 0 8.5 2.4 9.4 6.2-2.4-2.1-6.1-2.5-8.9-.6-3.1 2.1-3.3 6.5-.2 8.2 2.4 1.3 6.1.4 9.1-1.9v6.1c0 1.4-1.1 2.4-2.4 2.4H5.2c-1.3 0-2.4-1-2.4-2.4Z" fill="#1e3a8a"/>
        <path d="M3.2 24.4c0-9.2 7.4-16.2 16-16.2 4.3 0 7.9 2.1 9 5.4-2.7-2.2-6.8-2.4-9.8-.2-3.4 2.4-3.7 7.1-.1 9 2.7 1.4 6.6.4 9.9-2.1v4.1c0 1.2-1 2.2-2.2 2.2H5.4c-1.2 0-2.2-1-2.2-2.2Z" fill="#0284c7"/>
        <path d="M4.6 22.8C5.4 14.8 12.1 9.4 19.4 9.4c2.8 0 5.3.9 7.2 2.5-3.4-1.5-7.4-1-10.1 1.6-3.2 3-2.9 8.1.9 10-3.7 1.2-8.2 1.2-12.8-.7Z" fill="#38bdf8"/>
        <path d="M18.9 7.1c3.8-.5 7.4 1.2 9.4 4.1-2.1-1.6-4.7-2.3-7.3-1.8-.9.2-1.8.6-2.6 1.2-.5-.8-.4-2 .5-3.5Z" fill="#e0f2fe"/>
        <path d="M25.6 10.6c1.6.1 3.1 1.3 3.2 3-.1 1.5-1.5 2.4-2.9 1.9-1.2-.4-1.7-1.6-1.3-2.6-1.1.4-2.4.1-3-.9 1.1-1.2 2.5-1.5 4-1.4Z" fill="#ffffff"/>
        <path d="M5.6 24.4c4.1-2.5 8.8-2.6 13.4-.3 3.2 1.6 6.4 1.2 9.2-.8v2.2c0 .6-.5 1.1-1.1 1.1H5.6v-2.2Z" fill="#bae6fd" opacity="0.88"/>
        <path d="M8.6 18.8c1.5-3.6 4.8-6.4 8.8-7.4" stroke="#e0f2fe" stroke-width="1.5" stroke-linecap="round" fill="none" opacity="0.85"/>
        <circle cx="24.2" cy="6.1" r="1.35" fill="#7dd3fc"/>
        <circle cx="27.8" cy="6.9" r="0.95" fill="#bae6fd"/>
        <circle cx="14.6" cy="18.2" r="1.2" fill="#ffffff" opacity="0.9"/>`,

    // ── 15. Radiant Star ─────────────────────────────────────────────────────
    '🌟': `
        <path d="M16 3.9l3.6 7.4 8.2.9-6 5.6 1.6 8.2-7.4-4-7.4 4 1.6-8.2-6-5.6 8.2-.9L16 3.9Z" fill="#b45309"/>
        <path d="M16 2.8l3.6 7.6 8.3 1-6.1 5.7 1.7 8.2-7.5-4.1-7.5 4.1 1.7-8.2-6.1-5.7 8.3-1L16 2.8Z" fill="#f59e0b"/>
        <path d="M16 2.8l3.6 7.6 8.3 1-6.1 5.7 1.7 8.2-7.5-4.1V2.8Z" fill="#d97706" opacity="0.34"/>
        <path d="M16 2.8L12.4 10.4l-8.3 1 6.1 5.7-1.7 8.2 7.5-4.1V2.8Z" fill="#fde047"/>
        <path d="M16 6.4l2.3 4.9 5.4.6-4 3.7 1.1 5.3L16 18.2l-4.8 2.7 1.1-5.3-4-3.7 5.4-.6L16 6.4Z" fill="#fef08a" opacity="0.9"/>
        <path d="M16 9.6l1.3 3.3 3.3 1.3-3.3 1.3-1.3 3.3-1.3-3.3-3.3-1.3 3.3-1.3 1.3-3.3Z" fill="#fffdf4"/>
        <path d="M6.1 4.4l.6 1.5 1.5.6-1.5.6-.6 1.5-.6-1.5-1.5-.6 1.5-.6.6-1.5Z" fill="#38bdf8"/>
        <path d="M26.2 5l.5 1.2 1.2.5-1.2.5-.5 1.2-.5-1.2-1.2-.5 1.2-.5.5-1.2Z" fill="#f59e0b"/>
        <circle cx="26.5" cy="23.8" r="1.25" fill="#38bdf8"/>
        <circle cx="5.2" cy="22.8" r="1.1" fill="#f59e0b"/>`,

    // ── 16. Starship Rocket ──────────────────────────────────────────────────
    '🚀': `
        <path d="M10.4 18.8c-2.6 1.5-5.6 5.2-6 9.4 4.2-.4 7.9-3.4 9.4-6l-3.4-3.4Z" fill="#ea580c"/>
        <path d="M10.6 19.6c-2 1.4-3.8 3.8-4.2 6.6 2.8-.4 5.2-2.2 6.6-4.2l-2.4-2.4Z" fill="#facc15"/>
        <path d="M11 20.4c-1 .8-1.9 2.1-2.2 3.5 1.4-.3 2.7-1.2 3.5-2.2L11 20.4Z" fill="#fffbeb"/>
        <path d="M13.2 12.6L6.6 14.2c-.8.2-1.2 1-.8 1.7l2.5 4.2 5-3.2-.1-4.3Z" fill="#be123c"/>
        <path d="M19.4 18.8l-1.6 6.6c-.2.8-1 1.2-1.7.8l-4.2-2.5 3.2-5 4.3.1Z" fill="#9f1239"/>
        <path d="M9.6 17.8l4.6 4.6c5.8-3.8 11.4-9.8 13.6-17.6C20 7 13.8 12.6 9.6 17.8Z" fill="#cbd5e1"/>
        <path d="M9.9 17.5l4.3 4.3c5.6-3.7 11.1-9.6 13.3-17.1-7.5 2.2-13.6 7.5-17.6 12.8Z" fill="#f8fafc"/>
        <path d="M12.3 19.9l1.9 1.9c5.6-3.7 11.1-9.6 13.3-17.1-1.9 5.3-7.3 11.1-15.2 15.2Z" fill="#94a3b8" opacity="0.48"/>
        <path d="M21 6.7c2.4-1.2 4.6-1.8 6.5-2-.2 1.9-.8 4.1-2 6.5L21 6.7Z" fill="#e11d48"/>
        <path d="M21.4 6.5c2-1 4-1.5 5.6-1.7l-3.9 4-1.7-2.3Z" fill="#fb7185"/>
        <path d="M9.6 17.8l4.6 4.6-2.4 2.1-4.3-4.3 2.1-2.4Z" fill="#334155"/>
        <circle cx="19.1" cy="12.9" r="3.4" fill="#be123c"/>
        <circle cx="19.1" cy="12.9" r="2.35" fill="#0ea5e9"/>
        <circle cx="18.3" cy="12.1" r="1" fill="#e0f2fe"/>
        <circle cx="24.8" cy="17.4" r="1" fill="#fde047"/>
        <circle cx="13.8" cy="7.2" r="0.9" fill="#38bdf8"/>`,

    // ── 17. Champion Shield ──────────────────────────────────────────────────
    '🛡️': `
        <path d="M16 3.1l10.6 3.6v8.9c0 6.5-4.3 11.5-10.6 13.7C9.7 27.1 5.4 22.1 5.4 15.6V6.7L16 3.1Z" fill="#92400e"/>
        <path d="M16 2.5l10.6 3.6v8.9c0 6.5-4.3 11.5-10.6 13.7C9.7 26.5 5.4 21.5 5.4 15V6.1L16 2.5Z" fill="#f59e0b"/>
        <path d="M16 2.5L5.4 6.1V15c0 6.5 4.3 11.5 10.6 13.7V2.5Z" fill="#fde047"/>
        <path d="M16 4.8l8.3 2.9v7.1c0 5.3-3.4 9.4-8.3 11.4-4.9-2-8.3-6.1-8.3-11.4V7.7L16 4.8Z" fill="#1d4ed8"/>
        <path d="M16 4.8L7.7 7.7v7.1c0 5.3 3.4 9.4 8.3 11.4V4.8Z" fill="#2563eb"/>
        <path d="M16 4.8L7.7 7.7v4.8L16 7.6V4.8Z" fill="#60a5fa" opacity="0.5"/>
        <path d="M16 10.2l1.65 3.6 3.95.4-2.95 2.7.8 3.9-3.45-2-3.45 2 .8-3.9-2.95-2.7 3.95-.4L16 10.2Z" fill="#f59e0b"/>
        <path d="M16 10.2l-1.65 3.6-3.95.4 2.95 2.7-.8 3.9 3.45-2V10.2Z" fill="#fef08a"/>
        <circle cx="16" cy="15.4" r="1.2" fill="#fffdf4"/>
        <circle cx="9.6" cy="8.9" r="0.7" fill="#fef08a"/>
        <circle cx="22.4" cy="8.9" r="0.7" fill="#fde047"/>`,

    // ── 18. Sovereign Crown ──────────────────────────────────────────────────
    '👑': `
        <path d="M6.4 22.8L4.2 11.8c-.1-.7.7-1.2 1.3-.8l5.6 4.2 4.1-7.4c.4-.7 1.3-.7 1.7 0l4.1 7.4 5.6-4.2c.6-.4 1.4.1 1.3.8l-2.2 11H6.4Z" fill="#b45309"/>
        <path d="M7.8 21.8L11.2 12l4.8 6 4.8-6 3.4 9.8H7.8Z" fill="#be123c"/>
        <path d="M6.8 22.2L4.9 12.1l5.8 4.4 5.3-8.6 5.3 8.6 5.8-4.4-1.9 10.1H6.8Z" fill="#f59e0b"/>
        <path d="M6.8 22.2L4.9 12.1l5.8 4.4 5.3-8.6v14.3H6.8Z" fill="#fde047"/>
        <path d="M5.6 22.4c0-1.1.9-2 2-2h16.8c1.1 0 2 .9 2 2v2c0 1.1-.9 2-2 2H7.6c-1.1 0-2-.9-2-2v-2Z" fill="#b45309"/>
        <path d="M6.2 21.8c0-.9.7-1.6 1.6-1.6h16.4c.9 0 1.6.7 1.6 1.6v1.8c0 .9-.7 1.6-1.6 1.6H7.8c-.9 0-1.6-.7-1.6-1.6v-1.8Z" fill="#fbbf24"/>
        <rect x="7.4" y="21.1" width="17.2" height="1.15" rx="0.58" fill="#fef9c3" opacity="0.82"/>
        <circle cx="4.8" cy="10.4" r="1.95" fill="#fde047"/>
        <circle cx="16" cy="6.6" r="2.25" fill="#fde047"/>
        <circle cx="27.2" cy="10.4" r="1.95" fill="#f59e0b"/>
        <circle cx="4.2" cy="9.8" r="0.7" fill="#fffbeb"/>
        <circle cx="15.3" cy="5.9" r="0.85" fill="#fffbeb"/>
        <path d="M16 14.3l2.2 2.8-2.2 2.8-2.2-2.8L16 14.3Z" fill="#e11d48"/>
        <path d="M16 14.3l-2.2 2.8 2.2.3v-3.1Z" fill="#fda4af"/>
        <circle cx="10.5" cy="23.1" r="1.25" fill="#0ea5e9"/>
        <circle cx="16" cy="23.1" r="1.45" fill="#e11d48"/>
        <circle cx="21.5" cy="23.1" r="1.25" fill="#10b981"/>`,

    // ── 19. Astral Gem ───────────────────────────────────────────────────────
    '💎': `
        <path d="M8.8 6.4h14.4l5.4 7L16 28.1 3.4 13.4l5.4-7Z" fill="#1e3a8a"/>
        <path d="M9.3 6.9h13.4l4.8 6.2H4.5l4.8-6.2Z" fill="#7dd3fc"/>
        <path d="M12.4 6.9h7.2l2.1 6.2H10.3l2.1-6.2Z" fill="#e0f2fe"/>
        <path d="M4.5 13.1h5.8L16 26.8 4.5 13.1Z" fill="#38bdf8"/>
        <path d="M10.3 13.1h11.4L16 26.8l-5.7-13.7Z" fill="#0ea5e9"/>
        <path d="M21.7 13.1h5.8L16 26.8l5.7-13.7Z" fill="#0369a1"/>
        <path d="M10.3 13.1H16v13.7l-5.7-13.7Z" fill="#7dd3fc" opacity="0.58"/>
        <path d="M9.3 6.9h3.1l-2.1 6.2H4.5l4.8-6.2Z" fill="#bae6fd"/>
        <path d="M22.7 6.9h-3.1l2.1 6.2h5.8l-4.8-6.2Z" fill="#0284c7"/>
        <path d="M13.5 8.1h3.2l-1.3 4.1h-2.5l.6-4.1Z" fill="#ffffff" opacity="0.72"/>
        <path d="M25.4 3.4l.75 1.9 1.9.75-1.9.75-.75 1.9-.75-1.9-1.9-.75 1.9-.75.75-1.9Z" fill="#f5b82e"/>
        <circle cx="5.2" cy="8.2" r="1.05" fill="#bae6fd"/>`,

    // ── 20. Quest Rainbow ────────────────────────────────────────────────────
    '🌈': `
        <path d="M3.6 22.8A12.4 12.4 0 0 1 28.4 22.8h-2.5a9.9 9.9 0 0 0-19.8 0H3.6Z" fill="#e11d48"/>
        <path d="M5.8 22.8a10.2 10.2 0 0 1 20.4 0h-2.4a7.8 7.8 0 0 0-15.6 0H5.8Z" fill="#f97316"/>
        <path d="M8 22.8a8 8 0 0 1 16 0h-2.3a5.7 5.7 0 0 0-11.4 0H8Z" fill="#facc15"/>
        <path d="M10.1 22.8a5.9 5.9 0 0 1 11.8 0h-2.1a3.8 3.8 0 0 0-7.6 0h-2.1Z" fill="#10b981"/>
        <path d="M12.1 22.8a3.9 3.9 0 0 1 7.8 0h-1.8a2.1 2.1 0 0 0-4.2 0h-1.8Z" fill="#0ea5e9"/>
        <path d="M4.8 22.6a11.2 11.2 0 0 1 19.6-7.4" stroke="#ffffff" stroke-width="0.9" stroke-linecap="round" fill="none" opacity="0.38"/>
        <path d="M2.6 25.4c-1.5 0-2.1-1.3-1.6-2.7.5-1.3 1.7-1.9 3-1.6.6-1.8 2.4-2.5 4.2-1.8 1.2.5 2 1.5 2.2 2.8 1.4.2 2.2 1.1 2 2.2-.2.7-.9 1.1-1.8 1.1H2.6Z" fill="#cbd5e1"/>
        <path d="M2.8 24.7c-1.2 0-1.7-1-1.3-2.1.4-1 1.4-1.5 2.5-1.3.5-1.4 2-2 3.5-1.4 1 .4 1.6 1.2 1.8 2.2 1.1.2 1.8.9 1.6 1.8-.1.5-.7.8-1.4.8H2.8Z" fill="#ffffff"/>
        <path d="M21.4 25.4c-.9 0-1.6-.4-1.8-1.1-.2-1.1.6-2 2-2.2.2-1.3 1-2.3 2.2-2.8 1.8-.7 3.6 0 4.2 1.8 1.3-.3 2.5.3 3 1.6.5 1.4-.1 2.7-1.6 2.7h-8Z" fill="#cbd5e1"/>
        <path d="M21.9 24.7c-.7 0-1.3-.3-1.4-.8-.2-.9.5-1.6 1.6-1.8.2-1 .8-1.8 1.8-2.2 1.5-.6 3 0 3.5 1.4 1.1-.2 2.1.3 2.5 1.3.4 1.1-.1 2.1-1.3 2.1h-6.7Z" fill="#ffffff"/>
        <path d="M16 6.2l.55 1.45 1.45.55-1.45.55L16 10.2l-.55-1.45L14 8.2l1.45-.55L16 6.2Z" fill="#f5b82e"/>
        <circle cx="8.2" cy="8.2" r="0.95" fill="#7dd3fc"/>
        <circle cx="24" cy="8.6" r="0.85" fill="#f472b6"/>`,

    // ── 21. Verdant Clover ───────────────────────────────────────────────────
    '🍀': `
        <!-- Graceful curved stem -->
        <path d="M16 16.5c.3 5.2-1.8 9.7-6.2 12.2" stroke="#15803d" stroke-width="2.7" stroke-linecap="round" fill="none"/>
        <path d="M15.8 16.8c.2 4.6-1.6 8.8-5.3 11.2" stroke="#4ade80" stroke-width="1" stroke-linecap="round" fill="none" opacity="0.7"/>
        <!-- Four plump heart-shaped clover petals (deep forest anchor base) -->
        <path d="M16 16C11.4 12.4 9.5 6.4 12.9 4.5c1.5-.8 2.6-.1 3.1 1.3.5-1.4 1.6-2.1 3.1-1.3 3.4 1.9 1.5 7.9-3.1 11.5Z" fill="#047857"/>
        <path d="M16 16c-3.6 4.6-9.6 6.5-11.5 3.1-.8-1.5-.1-2.6 1.3-3.1-1.4-.5-2.1-1.6-1.3-3.1C6.4 9.5 12.4 11.4 16 16Z" fill="#047857"/>
        <path d="M16 16c4.6 3.6 6.5 9.6 3.1 11.5-1.5.8-2.6.1-3.1-1.3-.5 1.4-1.6 2.1-3.1 1.3-3.4-1.9-1.5-7.9 3.1-11.5Z" fill="#047857"/>
        <path d="M16 16c3.6-4.6 9.6-6.5 11.5-3.1.8 1.5.1 2.6-1.3 3.1 1.4.5 2.1 1.6 1.3 3.1-1.9 3.4-7.9 1.5-11.5-3.1Z" fill="#047857"/>
        <!-- Sunlit emerald & fresh lime inner hearts -->
        <path d="M16 15.2c-3.8-3-5.3-7.9-2.5-9.5 1.2-.6 2.1 0 2.5 1.1.4-1.1 1.3-1.7 2.5-1.1 2.8 1.6 1.3 6.5-2.5 9.5Z" fill="#10b981"/>
        <path d="M15.2 16c-3 3.8-7.9 5.3-9.5 2.5-.6-1.2 0-2.1 1.1-2.5-1.1-.4-1.7-1.3-1.1-2.5 1.6-2.8 6.5-1.3 9.5 2.5Z" fill="#34d399"/>
        <path d="M16 16.8c3.8 3 5.3 7.9 2.5 9.5-1.2.6-2.1 0-2.5-1.1-.4 1.1-1.3 1.7-2.5 1.1-2.8-1.6-1.3-6.5 2.5-9.5Z" fill="#10b981"/>
        <path d="M16.8 16c3-3.8 7.9-5.3 9.5-2.5.6 1.2 0 2.1-1.1 2.5 1.1.4 1.7 1.3 1.1 2.5-1.6 2.8-6.5 1.3-9.5-2.5Z" fill="#34d399"/>
        <!-- Crisp lighter top-left leaf facets -->
        <path d="M15.8 14c-2.6-2.2-3.5-5.8-1.6-6.9.7-.4 1.3 0 1.6.8V14Z" fill="#6ee7b7" opacity="0.65"/>
        <path d="M14 15.8c-2.2-2.6-5.8-3.5-6.9-1.6-.4.7 0 1.3.8 1.6H14Z" fill="#6ee7b7" opacity="0.65"/>
        <!-- Central leaf veins & warm golden dewdrop -->
        <path d="M16 9.8v4.6M16 17.6v4.6M9.8 16h4.6M17.6 16h4.6" stroke="#d1fae5" stroke-width="1.05" stroke-linecap="round" opacity="0.72"/>
        <circle cx="16" cy="16" r="1.9" fill="#fef08a"/>
        <circle cx="15.5" cy="15.5" r="0.72" fill="#fffdf4"/>`,

    // ── 22. Citadel Castle ───────────────────────────────────────────────────
    '🏰': `
        <rect x="4" y="25.8" width="24" height="2.4" rx="1.2" fill="#94a3b8"/>
        <path d="M16 2.8v4.2" stroke="#92400e" stroke-width="1.4" stroke-linecap="round"/>
        <path d="M16 2.8l5.1 1.6L16 6V2.8Z" fill="#e11d48"/>
        <path d="M16 2.8l3.4 1.1-3.4.9V2.8Z" fill="#fb7185"/>
        <rect x="12.2" y="10.8" width="7.6" height="15.6" fill="#e2e8f0"/>
        <rect x="16" y="10.8" width="3.8" height="15.6" fill="#cbd5e1"/>
        <path d="M10.8 11.4L16 5.6l5.2 5.8a.6.6 0 0 1-.45 1H11.25a.6.6 0 0 1-.45-1Z" fill="#2563eb"/>
        <path d="M11.6 11.3L16 6.4v4.9h-4.4Z" fill="#60a5fa"/>
        <rect x="5" y="14.2" width="6.2" height="12.2" fill="#f8fafc"/>
        <rect x="20.8" y="14.2" width="6.2" height="12.2" fill="#cbd5e1"/>
        <path d="M4.2 14.4h7.8v2.2H4.2zM20 14.4h7.8v2.2H20z" fill="#94a3b8"/>
        <path d="M4 14.8l4.1-5.6 4.1 5.6a.5.5 0 0 1-.4.8H4.4a.5.5 0 0 1-.4-.8Z" fill="#e11d48"/>
        <path d="M4.6 14.7l3.5-4.7v4.7H4.6Z" fill="#fb7185"/>
        <path d="M19.8 14.8l4.1-5.6 4.1 5.6a.5.5 0 0 1-.4.8h-7.4a.5.5 0 0 1-.4-.8Z" fill="#be123c"/>
        <path d="M20.4 14.7l3.5-4.7v4.7h-3.5Z" fill="#e11d48"/>
        <rect x="9.6" y="16.4" width="12.8" height="10" fill="#fffaf0"/>
        <rect x="16" y="16.4" width="6.4" height="10" fill="#e2d9c5"/>
        <path d="M9.4 16.4h1.8v1.6h1.6v-1.6h2v1.6h2.4v-1.6h2v1.6h1.6v-1.6h1.8v2.4H9.4v-2.4Z" fill="#d6cab3"/>
        <path d="M13.2 26.4v-4.2a2.8 2.8 0 0 1 5.6 0v4.2h-5.6Z" fill="#7c2d12"/>
        <path d="M14 26.4v-3.9a2 2 0 0 1 4 0v3.9h-4Z" fill="#9a3412"/>
        <circle cx="16" cy="14" r="1.45" fill="#f59e0b"/>
        <circle cx="16" cy="14" r="0.9" fill="#fef08a"/>
        <rect x="7.1" y="18.6" width="2" height="2.6" rx="0.9" fill="#fbbf24"/>
        <rect x="22.9" y="18.6" width="2" height="2.6" rx="0.9" fill="#f59e0b"/>`,

    // ── 23. Marksman Target ──────────────────────────────────────────────────
    '🎯': `
        <path d="M9.2 22.8l-2 5.4M22.8 22.8l2 5.4" stroke="#78350f" stroke-width="2.4" stroke-linecap="round"/>
        <circle cx="15" cy="17.2" r="11" fill="#9f1239"/>
        <circle cx="15" cy="16.6" r="10.6" fill="#e11d48"/>
        <circle cx="15" cy="16.6" r="7.9" fill="#fffaf0"/>
        <circle cx="15" cy="16.6" r="5.3" fill="#e11d48"/>
        <circle cx="15" cy="16.6" r="2.7" fill="#fbbf24"/>
        <circle cx="14.4" cy="16" r="1" fill="#fef9c3"/>
        <path d="M6.6 10.6a9.2 9.2 0 0 1 6.8-3.5" stroke="#ffffff" stroke-width="1.2" stroke-linecap="round" fill="none" opacity="0.58"/>
        <!-- Grounded cast shadow & arrow planted dead-center -->
        <path d="M15.8 17.6l9.6-9.6" stroke="#5c2d14" stroke-width="2.3" stroke-linecap="round" opacity="0.22"/>
        <path d="M14.7 16.9l2.7-1.1-1.6-1.6-1.1 2.7Z" fill="#cbd5e1"/>
        <path d="M16.2 15.4l9.6-9.6" stroke="#78350f" stroke-width="2.1" stroke-linecap="round"/>
        <path d="M16.1 15.1l9.2-9.2" stroke="#d99a62" stroke-width="0.9" stroke-linecap="round"/>
        <!-- Symmetrical azure feathered fletching -->
        <path d="M22.5 9.1l.4-4.2 3.1-1.9-.6 3.5-2.9 2.6Z" fill="#0284c7"/>
        <path d="M22.5 9.1l4.2-.4 1.9-3.1-3.5.6-2.6 2.9Z" fill="#38bdf8"/>`,

    // ── 24. Blazing Comet ────────────────────────────────────────────────────
    '☄️': `
        <!-- Sweeping curved cosmic plasma tail (indigo → magenta → orange → gold) -->
        <path d="M4.2 18.8C9.8 10.6 19 4.5 29.5 3.1c-3.5 3.4-6.4 6.2-9.4 9.9-1.9-1.4-4.2-1.2-6 .4 1.7-.2 3.3.1 4.6 1.1-3.3 4.3-6.6 8.3-11.2 11.7l-3.3-7.4Z" fill="#4f46e5" opacity="0.28"/>
        <path d="M5.4 18.6C10.9 11.2 19.3 5.6 28.9 3.7c-4.2 3.6-7.8 6.8-11 10.8 2.4-1.2 5-1.3 7.6-.2-5.4 3.4-10.3 7.6-15 11.7l-5.1-7.4Z" fill="#ea580c"/>
        <path d="M6.4 19.2c4.4-5.7 11-10.1 18.3-12.5-3.4 3-6.4 5.9-9.1 9.2 1.8-.9 3.7-1.1 5.6-.7-4 2.8-7.7 6-11.2 8.7l-3.6-4.7Z" fill="#f97316"/>
        <path d="M7.6 19.6c3.3-4.2 8.3-7.7 13.7-9.6-3.1 3.3-6.1 6.7-8.7 10.6 1.2-.5 2.4-.7 3.7-.7-2.2 1.6-4.2 3.1-6.2 4.3l-2.5-4.6Z" fill="#facc15"/>
        <path d="M8.8 20c1.9-2.4 4.8-4.5 7.9-5.6-2 2.2-3.9 4.5-5.6 6.9l-2.3-1.3Z" fill="#fef08a"/>
        <!-- Faceted glowing golden-amber meteor core -->
        <circle cx="9.8" cy="22.1" r="6" fill="#9a3412"/>
        <circle cx="9.6" cy="21.9" r="5.3" fill="#f59e0b"/>
        <circle cx="9" cy="21.3" r="3.9" fill="#fde047"/>
        <circle cx="8.3" cy="20.6" r="2.2" fill="#fffdf4"/>
        <circle cx="11.8" cy="23.9" r="1.15" fill="#c2410c" opacity="0.55"/>
        <circle cx="12.5" cy="20.7" r="0.7" fill="#d97706" opacity="0.65"/>
        <!-- Cosmic stardust sparks -->
        <path d="M16.2 4.8l.55 1.4 1.4.55-1.4.55-.55 1.4-.55-1.4-1.4-.55 1.4-.55.55-1.4Z" fill="#7dd3fc"/>
        <path d="M27.6 9.8l.45 1.15 1.15.45-1.15.45-.45 1.15-.45-1.15-1.15-.45 1.15-.45.45-1.15Z" fill="#fde047"/>
        <circle cx="22.8" cy="18.2" r="1.05" fill="#fb923c"/>
        <circle cx="28.4" cy="4" r="1" fill="#fffbeb"/>`
});

/** Return the inner SVG paths for a team icon key, or null when unknown. */
export function teamIconBody(icon) {
    return TEAM_ICON_BODIES[icon] || null;
}

/**
 * Render a standalone `<svg>` for a team icon. Falls back to the raw escaped text if an unknown key
 * is passed. `className` defaults to `gcq-tico` so callers can size it cleanly via CSS (`1em`, etc.).
 */
export function teamIconSvg(icon, { className = 'gcq-tico', label = '' } = {}) {
    const body = TEAM_ICON_BODIES[icon];
    if (!body) return null;
    const key = TEAM_ICON_META[icon]?.key || 'custom';
    const aria = label
        ? `role="img" aria-label="${label.replace(/"/g, '&quot;')}"`
        : 'aria-hidden="true"';
    return `<svg class="${className} gcq-tico--${key}" viewBox="0 0 32 32" ${aria} focusable="false">${body}</svg>`;
}

/** HTML helper for rendering a team icon anywhere in templates (custom SVG when known, escaped emoji otherwise). */
export function teamIconHtml(icon, opts) {
    const svg = teamIconSvg(icon, opts);
    if (svg) return svg;
    return String(icon ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

/** Embed a team icon inside an existing `<svg>` (e.g. Hero Duels hanging arena banners). */
export function teamIconGroup(icon, { x = 0, y = 0, size = 32 } = {}) {
    const body = TEAM_ICON_BODIES[icon];
    if (!body) return '';
    const s = size / 32;
    return `<g transform="translate(${x} ${y}) scale(${s})">${body}</g>`;
}
