// ui/headerIcons.mjs
// Pure: bespoke, light-shaped, LIVING storybook SVG icons for every app header button
// (desktop teacher, School Office, mobile header, and the Update Ready badge).
// Flat layered fills only (zero gradient ids): the header is rendered multiple
// times on the page with hidden copies, where shared url(#id) gradients stop painting.
// Inner <g class="gcq-p-*"> groups are animated in styles/header_flourish.css.

/** Open illuminated grimoire — floating star bobs & twinkles, ruby ribbon swishes. */
export const HEADER_ICON_BOOK = `<svg class="gcq-hico gcq-hico--book" viewBox="0 0 24 24" aria-hidden="true" focusable="false">
    <g class="gcq-p-book-body">
        <path d="M2.2 7.2c0-1.1.9-1.9 2-1.8 2.8.2 5.4.9 7.8 2.2 2.4-1.3 5-2 7.8-2.2 1.1-.1 2 .7 2 1.8v11.1c0 1-.8 1.8-1.8 1.9-2.8.2-5.4.9-7.4 2a1.2 1.2 0 0 1-1.2 0c-2-1.1-4.6-1.8-7.4-2-1-.1-1.8-.9-1.8-1.9V7.2Z" fill="#9c5c1d"/>
        <path d="M2.2 6.8c0-.9.8-1.5 1.8-1.4 2.8.2 5.5.9 8 2.3 2.5-1.4 5.2-2.1 8-2.3 1-.1 1.8.5 1.8 1.4v10.5c0 .9-.7 1.6-1.6 1.7-2.8.2-5.4.8-7.6 1.9a1.2 1.2 0 0 1-1.2 0c-2.2-1.1-4.8-1.7-7.6-1.9-.9-.1-1.6-.8-1.6-1.7V6.8Z" fill="#c9862b"/>
        <path d="M12 7.4C9.8 6.1 7.2 5.5 4.4 5.3a.8.8 0 0 0-.9.8v9.9c0 .5.4.9.9 1 2.7.2 5.2.8 7.6 2V7.4Z" fill="#fffaf0"/>
        <path d="M12 7.4c2.2-1.3 4.8-1.9 7.6-2.1a.8.8 0 0 1 .9.8v9.9c0 .5-.4.9-.9 1-2.7.2-5.2.8-7.6 2V7.4Z" fill="#f3e5c3"/>
        <path d="M11.1 7.1h1.8v11.6l-.9.5-.9-.5V7.1Z" fill="#dfc796" opacity="0.72"/>
        <path d="M5.6 9.3c1.6.1 3.1.4 4.5 1M5.6 12c1.6.1 3.1.4 4.5 1M5.6 14.6c1.2.1 2.3.3 3.4.7" stroke="#c7a265" stroke-width="1.05" stroke-linecap="round" fill="none"/>
        <path d="M18.4 9.3c-1.6.1-3.1.4-4.5 1M18.4 12c-1.6.1-3.1.4-4.5 1" stroke="#b99252" stroke-width="1.05" stroke-linecap="round" fill="none"/>
        <g class="gcq-p-ribbon">
            <path d="M14.7 6.3v10.2l-1.3-1-1.3 1V6.8l2.6-.5Z" fill="#d9485f"/>
            <path d="M13.4 6.6v9l-.6-.5V6.7l.6-.1Z" fill="#ff98a6" opacity="0.55"/>
        </g>
    </g>
    <g class="gcq-p-spark">
        <path d="M12 1.2l.75 2.05 2.05.75-2.05.75L12 6.8l-.75-2.05L9.2 4l2.05-.75L12 1.2Z" fill="#f5b82e"/>
        <circle cx="12" cy="4" r="0.9" fill="#fffdf0"/>
    </g>
</svg>`;

/** Cozy curled emerald hatchling dragon — gently breathes while his golden ember floats. */
export const HEADER_ICON_DRAGON = `<svg class="gcq-hico gcq-hico--dragon" viewBox="0 0 24 24" aria-hidden="true" focusable="false">
    <circle class="gcq-p-aura" cx="12.2" cy="14.4" r="3.9" fill="#fcd34d" opacity="0.34"/>
    <g class="gcq-p-breath">
        <path d="M18.2 18.6c2.2-.8 3.2-2.7 2.8-4.5-.2-.9-.8-1.5-1.4-1.5.2 1.5-.6 3-2.2 3.8l.8 2.2Z" fill="#186b59"/>
        <path d="M7.8 8.3L5.6 4.7c-.2-.3.2-.7.5-.5l3.5 2.4-1.8 1.7Z" fill="#e5a92a"/>
        <path d="M10.4 7.4L9.7 4.2c-.1-.3.3-.6.6-.4l2.2 2.4-2.1 1.2Z" fill="#f6cc56"/>
        <path d="M11.6 19.6c-4.7 0-7.6-2.9-7.6-6.9 0-3.2 2.1-5.8 5.4-6.3 2-.3 3.7.7 4.2 2.2.4 1.3-.3 2.5-1.6 2.8-.9.2-1.8.1-2.5-.2.5 1.9 2.3 3 4.3 2.7 2.3-.3 4 1.1 4.1 3 .2 1.8-2.2 2.7-6.3 2.7Z" fill="#238c73"/>
        <path d="M6.2 11.4c.7-2.6 2.6-4.2 5.2-4.2 1 0 1.8.3 2.2.9-.8-.2-1.7-.2-2.6.1-2 .6-3.4 2-3.9 3.7l-.9-.5Z" fill="#63d1b2" opacity="0.72"/>
        <path d="M7.4 15.6c.7 2 2.5 3.3 5 3.3 2 0 3.7-.6 4.4-1.7-.7-.4-1.8-.6-3.2-.5-2.1.2-3.9-.2-5.4-1.5l-.8.4Z" fill="#f7dca0"/>
        <g class="gcq-p-wing">
            <path d="M12.6 10.6c2.5-1.9 6.3-1.4 7.7 1.3-2-.3-3.6.3-4.6 1.6-1.1-.6-2.2-1.4-3.1-2.9Z" fill="#196b59"/>
            <path d="M13.6 10.4c1.9-1 4.1-.7 5.2.6-1.5-.1-2.8.3-3.8 1.2l-1.4-1.8Z" fill="#4ec2a3"/>
        </g>
        <circle cx="8.9" cy="10.2" r="0.6" fill="#0d4a3d"/>
        <path d="M10.4 9.5c.6.6 1.4.6 2 0" stroke="#0b3f35" stroke-width="1.25" stroke-linecap="round" fill="none"/>
        <ellipse cx="9.6" cy="11.2" rx="1" ry="0.6" fill="#ff9ea8" opacity="0.65"/>
    </g>
    <g class="gcq-p-ember">
        <path d="M19.8 6.4c0-.9.7-1.4 1.2-2.1.4.7 1.1 1.2 1.1 2.1a1.15 1.15 0 0 1-2.3 0Z" fill="#f7b92c"/>
        <circle cx="20.95" cy="6.6" r="0.48" fill="#fffdf0"/>
    </g>
</svg>`;

/** Star-tipped casting wand — star tip gleams & twin sparkles dance asynchronously. */
export const HEADER_ICON_WAND = `<svg class="gcq-hico gcq-hico--wand" viewBox="0 0 24 24" aria-hidden="true" focusable="false">
    <g class="gcq-p-wand-body">
        <path d="M4.2 20.6l9.6-9.6" stroke="#472814" stroke-width="3.2" stroke-linecap="round" opacity="0.28"/>
        <path d="M4 20L13.4 10.6" stroke="#854c24" stroke-width="2.9" stroke-linecap="round"/>
        <path d="M3.7 19.7l9.4-9.4" stroke="#b97742" stroke-width="1.15" stroke-linecap="round"/>
        <path d="M11.6 10.2l2.2 2.2-1.4 1.4-2.2-2.2 1.4-1.4Z" fill="#e5b13a"/>
        <path d="M12.2 9.6l2.2 2.2-.7.7-2.2-2.2.7-.7Z" fill="#fff1b5"/>
        <g class="gcq-p-wand-star">
            <path d="M16.6 2.1l1.55 3.65 3.95.35-3 2.6.9 3.85-3.4-2.05-3.4 2.05.9-3.85-3-2.6 3.95-.35L16.6 2.1Z" fill="#f2b125"/>
            <path d="M16.6 3.5l1.15 2.7 2.95.26-2.25 1.95.67 2.86-2.52-1.52V3.5Z" fill="#ffe98a"/>
            <circle cx="16.6" cy="7.5" r="1.45" fill="#fffdf4"/>
        </g>
    </g>
    <path class="gcq-p-twinkle-a" d="M6.4 6l.55 1.45L8.4 8l-1.45.55L6.4 10l-.55-1.45L4.4 8l1.45-.55L6.4 6Z" fill="#38bdf8"/>
    <path class="gcq-p-twinkle-b" d="M10.2 3.2l.4 1 1 .4-1 .4-.4 1-.4-1-1-.4 1-.4.4-1Z" fill="#f5b82e"/>
    <circle class="gcq-p-twinkle-c" cx="20.4" cy="14.5" r="1" fill="#7dd3fc"/>
</svg>`;

/** Gilded sky-window stage screen — mini sun glows & cloud puff drifts live inside! */
export const HEADER_ICON_PROJECTOR = `<svg class="gcq-hico gcq-hico--projector" viewBox="0 0 24 24" aria-hidden="true" focusable="false">
    <path d="M12 16v4.6M8.2 21.2L12 18.6l3.8 2.6" stroke="#a9701a" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" fill="none"/>
    <path d="M10.4 4.2l1.6-1.9 1.6 1.9H10.4Z" fill="#e5b13a"/>
    <rect x="2.6" y="4.2" width="18.8" height="12.6" rx="2.6" fill="#c28522"/>
    <rect x="3.2" y="4.6" width="17.6" height="11.4" rx="2.2" fill="#f3c95c"/>
    <rect x="4.5" y="5.8" width="15" height="9" rx="1.35" fill="#3b97e2"/>
    <path d="M4.5 11.4c2.4-1.8 5.2-1.5 7.4-.2 2.4-2.1 5.4-2 7.6-.2v3.8a1.35 1.35 0 0 1-1.35 1.35H5.85A1.35 1.35 0 0 1 4.5 14.8v-3.4Z" fill="#88d4fc" opacity="0.65"/>
    <circle class="gcq-p-sun" cx="8.2" cy="8.6" r="1.65" fill="#fff2b0"/>
    <g class="gcq-p-cloud">
        <path d="M11.6 12.9a1.4 1.4 0 0 1 .4-2.75 1.9 1.9 0 0 1 3.4-.5 1.25 1.25 0 0 1 .6 2.45l-4.4.8Z" fill="#ffffff" opacity="0.94"/>
    </g>
    <path d="M5.4 5.8h2.5l-3.4 4.8V7.1c0-.7.4-1.3.9-1.3Z" fill="#ffffff" opacity="0.28"/>
    <circle cx="12" cy="16.5" r="1" fill="#fff3be"/>
</svg>`;

/** Ornate clockmaker's brass gear — turns gently on idle while its teal jewel shimmers. */
export const HEADER_ICON_GEAR = `<svg class="gcq-hico gcq-hico--gear" viewBox="0 0 24 24" aria-hidden="true" focusable="false">
    <g class="gcq-p-gear-wheel">
        <path d="M10.3 2.5h3.4l.7 2.4c.7.2 1.3.5 1.9.9l2.2-1.2 2.4 2.4-1.2 2.2c.4.6.7 1.2.9 1.9l2.4.7v3.4l-2.4.7c-.2.7-.5 1.3-.9 1.9l1.2 2.2-2.4 2.4-2.2-1.2c-.6.4-1.2.7-1.9.9l-.7 2.4h-3.4l-.7-2.4c-.7-.2-1.3-.5-1.9-.9l-2.2 1.2-2.4-2.4 1.2-2.2c-.4-.6-.7-1.2-.9-1.9l-2.4-.7v-3.4l2.4-.7c.2-.7.5-1.3.9-1.9L3.6 7l2.4-2.4 2.2 1.2c.6-.4 1.2-.7 1.9-.9l.7-2.4Z" transform="translate(0 0.7)" fill="#9c6415"/>
        <path d="M10.3 2.1h3.4l.7 2.4c.7.2 1.3.5 1.9.9l2.2-1.2 2.4 2.4-1.2 2.2c.4.6.7 1.2.9 1.9l2.4.7v3.4l-2.4.7c-.2.7-.5 1.3-.9 1.9l1.2 2.2-2.4 2.4-2.2-1.2c-.6.4-1.2.7-1.9.9l-.7 2.4h-3.4l-.7-2.4c-.7-.2-1.3-.5-1.9-.9l-2.2 1.2-2.4-2.4 1.2-2.2c-.4-.6-.7-1.2-.9-1.9l-2.4-.7v-3.4l2.4-.7c.2-.7.5-1.3.9-1.9L3.6 6.6 6 4.2l2.2 1.2c.6-.4 1.2-.7 1.9-.9l.7-2.4Z" fill="#dfa534"/>
        <circle cx="12" cy="11.8" r="6.6" fill="#f7d56e"/>
        <circle cx="12" cy="12" r="4.9" fill="#b4741a"/>
        <circle cx="12" cy="12" r="3.9" fill="#fffaf0"/>
    </g>
    <g class="gcq-p-jewel">
        <circle cx="12" cy="12" r="2.7" fill="#2aa3d9"/>
        <circle cx="11.2" cy="11.1" r="1" fill="#d7f6ff" opacity="0.92"/>
    </g>
</svg>`;

/** Castle archway doorway with a gently breathing glow & stepping escape arrow. */
export const HEADER_ICON_EXIT = `<svg class="gcq-hico gcq-hico--exit" viewBox="0 0 24 24" aria-hidden="true" focusable="false">
    <path d="M5 19.8V9.4C5 6.3 7.3 4 10.2 4h1.6c1.5 0 2.8.6 3.7 1.6" stroke="#fff7f0" stroke-width="2.1" stroke-linecap="round" fill="none"/>
    <path d="M5 19.8h6.4" stroke="#fff7f0" stroke-width="2.1" stroke-linecap="round" fill="none"/>
    <path class="gcq-p-door-glow" d="M6.8 18.8V9.7c0-2 1.5-3.6 3.4-3.6h1.2v12.7H6.8Z" fill="#ffd9df" opacity="0.32"/>
    <g class="gcq-p-exit-arrow">
        <path d="M10.8 12.2h8.8M16.2 8.7l3.6 3.5-3.6 3.5" stroke="#ffffff" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round" fill="none"/>
    </g>
</svg>`;

/** Sculpted brass compass chevron for the class picker button. */
export const HEADER_ICON_CHEVRON = `<svg class="gcq-hico gcq-hico--chev" viewBox="0 0 16 16" aria-hidden="true" focusable="false">
    <path d="M3.2 5.6L8 10.4l4.8-4.8" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round" fill="none"/>
</svg>`;

/** Tiny golden pocket-watch dial with a ticking hand for the schedule badge. */
export const HEADER_ICON_WATCH = `<svg class="gcq-hico gcq-hico--watch" viewBox="0 0 16 16" aria-hidden="true" focusable="false">
    <circle cx="8" cy="8.4" r="5.6" fill="#fffaf0"/>
    <path d="M8 8.5l2.2 1.5" stroke="#9c5c12" stroke-width="1.5" stroke-linecap="round" fill="none"/>
    <path class="gcq-p-watch-hand" d="M8 8.5V5.1" stroke="#c97210" stroke-width="1.5" stroke-linecap="round" fill="none"/>
    <path d="M6.5 1.8h3" stroke="#fffaf0" stroke-width="1.6" stroke-linecap="round"/>
</svg>`;

/** Update Ready: a violet gift with a gold bow. A star waits inside; the round seal turns while the
 *  new version loads. Movement: styles/update_badge.css (gcq-ug-*). */
export const HEADER_ICON_UPDATE = `<svg class="gcq-update-ready-icon" viewBox="0 0 32 32" fill="none" aria-hidden="true" focusable="false">
    <g class="gcq-ug-rays"><path d="M16 15 1.5 5.5l3.7-4.2ZM16 15 11.5-3h5ZM16 15 30.5 5.5l-3.7-4.2Z" fill="#fde68a"/></g>
    <g class="gcq-ug-star"><path d="M16 9.2l2 4.2 4.6.6-3.4 3.2.9 4.6-4.1-2.3-4.1 2.3.9-4.6-3.4-3.2 4.6-.6Z" fill="#f59e0b" stroke="#f59e0b" stroke-width="1.2" stroke-linejoin="round"/><path d="M16 10.3l1.6 3.5 3.8.5-2.8 2.6.7 3.8-3.3-1.9-3.3 1.9.7-3.8-2.8-2.6 3.8-.5Z" fill="#fde047"/><circle cx="14.9" cy="14.2" r=".9" fill="#fffbeb"/></g>
    <path d="M5 14h22v13.2c0 1.5-1.1 2.6-2.6 2.6H7.6A2.55 2.55 0 0 1 5 27.2Z" fill="#7c3aed"/>
    <path d="M5 14h11v15.8H7.6A2.55 2.55 0 0 1 5 27.2Z" fill="#a78bfa"/>
    <path d="M5 14h22v2.6H5Z" fill="#4c1d95" opacity=".35"/>
    <path d="M13.3 14h5.4v15.8h-5.4Z" fill="#f59e0b"/><path d="M13.3 14H16v15.8h-2.7Z" fill="#fcd34d"/>
    <g class="gcq-ug-lid">
        <path d="M15.6 9.2C12 9.6 8.3 8.6 7.8 6.2 7.3 3.7 9.8 2.5 12 4c1.8 1.2 3 3.2 3.6 5.2Z" fill="#fcd34d"/><path d="M14.3 7.7c-1.7.1-4.1-.3-4.5-1.6-.2-1 .8-1.3 1.7-.7 1.1.6 2.2 1.5 2.8 2.3Z" fill="#b45309"/>
        <path d="M16.4 9.2c3.6.4 7.3-.6 7.8-3 .5-2.5-2-3.7-4.2-2.2-1.8 1.2-3 3.2-3.6 5.2Z" fill="#f59e0b"/><path d="M17.7 7.7c1.7.1 4.1-.3 4.5-1.6.2-1-.8-1.3-1.7-.7-1.1.6-2.2 1.5-2.8 2.3Z" fill="#92400e"/>
        <rect x="3.4" y="8.8" width="25.2" height="6" rx="1.9" fill="#8b5cf6"/><path d="M5.3 8.8H16v6H5.3a1.9 1.9 0 0 1-1.9-1.9v-2.2c0-1 .9-1.9 1.9-1.9Z" fill="#c4b5fd"/>
        <path d="M13 8.8h6v6h-6Z" fill="#f59e0b"/><path d="M13 8.8h3v6h-3Z" fill="#fde68a"/><rect x="13.8" y="6.4" width="4.4" height="3.7" rx="1.7" fill="#fde047"/>
    </g>
    <circle cx="16" cy="22.5" r="5.7" fill="#b45309"/><circle cx="15.9" cy="22.2" r="5.3" fill="#fffbeb"/>
    <g class="gcq-ug-seal"><path d="M19 22.3a3.05 3.05 0 1 1-1.2-2.5" stroke="#6d28d9" stroke-width="1.7" stroke-linecap="round"/><path d="M18.9 17.7v3.2h-3.2Z" fill="#6d28d9"/></g>
</svg>`;

/** Miniature Storybook Academy / Guild Hall for General view — calm bronze-ink at rest,
 *  blooming terracotta roof, warm glowing windows & fluttering pennant on hover. */
export const HEADER_ICON_GENERAL = `<svg class="gcq-hico gcq-hico--general" viewBox="0 0 24 24" aria-hidden="true" focusable="false">
    <!-- Tiny flagpole & fluttering crest pennant -->
    <path d="M12 2.4v3.4" stroke="#8d5d22" stroke-width="1.35" stroke-linecap="round"/>
    <g class="gcq-p-pennant">
        <path d="M12 2.4l4.6 1.25L12 5V2.4Z" fill="#d9485f"/>
        <path d="M12 2.4l3 .85-3 .7V2.4Z" fill="#ff98a6" opacity="0.45"/>
    </g>
    <!-- Pitched storybook side wings & stone walls -->
    <path d="M3.2 12.2h17.6v7.6a1.1 1.1 0 0 1-1.1 1.1H4.3a1.1 1.1 0 0 1-1.1-1.1v-7.6Z" fill="#e8d8b7"/>
    <path d="M7.2 8.4h9.6v12.5H7.2V8.4Z" fill="#fff8e8"/>
    <!-- Terracotta eaves & central gable roof -->
    <path d="M2.2 12.6L7.6 8.8h8.8l5.4 3.8a.6.6 0 0 1-.35 1.1H2.55a.6.6 0 0 1-.35-1.1Z" fill="#b84a39"/>
    <path d="M6.4 9.5L12 5.2l5.6 4.3a.5.5 0 0 1-.3.9H6.7a.5.5 0 0 1-.3-.9Z" fill="#d45c47"/>
    <path d="M7.8 9.2L12 6l2.4 1.85-6.6 1.35Z" fill="#f29a86" opacity="0.5"/>
    <!-- Glowing arched doorway & upper lantern windows -->
    <g class="gcq-p-windows">
        <circle cx="12" cy="11.4" r="1.45" fill="#f5c044"/>
        <circle cx="12" cy="11.4" r="0.85" fill="#fffbe6"/>
        <rect x="4.8" y="14.9" width="2" height="2.4" rx="0.6" fill="#f5c044"/>
        <rect x="17.2" y="14.9" width="2" height="2.4" rx="0.6" fill="#f5c044"/>
    </g>
    <path d="M9.7 20.9v-4.2a2.3 2.3 0 0 1 4.6 0v4.2H9.7Z" fill="#8b5428"/>
    <path d="M10.4 20.9v-4a1.6 1.6 0 0 1 3.2 0v4h-3.2Z" fill="#a86a34"/>
    <circle cx="12.7" cy="18.2" r="0.45" fill="#fde68a"/>
    <!-- Ground foundation step -->
    <path d="M2.4 20.9h19.2" stroke="#b5986a" stroke-width="1.4" stroke-linecap="round"/>
</svg>`;

/** Enchanted feathered writing quill — glides across the daily quote when the app opens,
 *  then lifts away and vanishes into stardust. Nib tip aligns at bottom-left (x=2, y=22). */
export const HEADER_ICON_QUILL = `<svg class="gcq-hico gcq-hico--quill" viewBox="0 0 24 24" aria-hidden="true" focusable="false">
    <!-- Soft outer feather silhouette -->
    <path d="M20.6 2.8C14.2 3.1 8.8 7.2 6 13.8L2.8 21.4l7.6-3.2C17 15.4 21.1 10 21.4 3.6c0-.5-.3-.8-.8-.8Z" fill="#fffaf0"/>
    <!-- Warm shaded vane underside -->
    <path d="M20.9 3.3c-4.8 1.5-8.9 5.3-11.5 10.3L4.2 20l6.2-1.8C16.8 15.4 20.7 10.1 21.3 3.7l-.4-.4Z" fill="#f0d9a8"/>
    <!-- Subtle sunlit feather barbs -->
    <path d="M15.4 6.8l-2.3-1.1M12.6 9.8l-2.5-1.1M9.8 13.1l-2.2-.9" stroke="#d4af68" stroke-width="1.1" stroke-linecap="round" opacity="0.78"/>
    <!-- Central gilded rachis shaft down to the brass nib -->
    <path d="M20.4 3.6C14.6 9.4 8.9 15.1 2.9 21.2" stroke="#a66d1f" stroke-width="1.65" stroke-linecap="round" fill="none"/>
    <!-- Faceted brass nib tip -->
    <path d="M2.2 21.8l3.6-1.1-2.5-2.5-1.1 3.6Z" fill="#d99a28"/>
    <path d="M2.2 21.8l1.6-2.4 1.1 1.1-2.7 1.3Z" fill="#fff1b8"/>
    <!-- Tiny glowing ink-spark at the feather tip -->
    <circle cx="20.4" cy="3.6" r="1.25" fill="#fde68a"/>
</svg>`;
