// ui/classIcons/index.mjs
// Unified registry for all 401 bespoke Great Class Quest storybook SVG class logos
// (24 reused from ui/teamIcons.mjs + 377 across 13 category packs).
// Pure flat layered fills, zero gradient/filter/clip ids, viewBox 0 0 32 32.
// Loaded lazily by the Class Logo Picker so first-paint bundle stays lean.

import { TEAM_ICON_BODIES } from '../teamIcons.mjs';
import { MAGIC_ICON_BODIES } from './magic.mjs';
import { ADVENTURE_ICON_BODIES } from './adventure.mjs';
import { LEARNING_ICON_BODIES } from './learning.mjs';
import { SCIENCE_ICON_BODIES } from './science.mjs';
import { CREATURES_A_ICON_BODIES } from './creaturesA.mjs';
import { CREATURES_B_ICON_BODIES } from './creaturesB.mjs';
import { NATURE_A_ICON_BODIES } from './natureA.mjs';
import { NATURE_B_ICON_BODIES } from './natureB.mjs';
import { SKY_ICON_BODIES } from './sky.mjs';
import { ARTS_ICON_BODIES } from './arts.mjs';
import { SPORTS_ICON_BODIES } from './sports.mjs';
import { VICTORY_ICON_BODIES } from './victory.mjs';
import { TREATS_ICON_BODIES } from './treats.mjs';

/** All 401 class logo SVG bodies keyed by their stored Unicode emoji string. */
export const CLASS_ICON_BODIES = Object.freeze({
    ...TEAM_ICON_BODIES,
    ...MAGIC_ICON_BODIES,
    ...ADVENTURE_ICON_BODIES,
    ...LEARNING_ICON_BODIES,
    ...SCIENCE_ICON_BODIES,
    ...CREATURES_A_ICON_BODIES,
    ...CREATURES_B_ICON_BODIES,
    ...NATURE_A_ICON_BODIES,
    ...NATURE_B_ICON_BODIES,
    ...SKY_ICON_BODIES,
    ...ARTS_ICON_BODIES,
    ...SPORTS_ICON_BODIES,
    ...VICTORY_ICON_BODIES,
    ...TREATS_ICON_BODIES
});

const escapeAttr = (value) => String(value ?? '').replace(/[&<>"']/g, (c) => (
    { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]
));

/** Return the inner SVG paths for any class logo emoji, or null if unknown. */
export function classIconBody(icon) {
    return CLASS_ICON_BODIES[icon] || null;
}

/** Render a standalone `<svg>` for any class logo emoji, or null if unknown. */
export function classIconSvg(icon, { className = 'gcq-cico', label = '' } = {}) {
    const body = CLASS_ICON_BODIES[icon];
    if (!body) return null;
    const aria = label
        ? `role="img" aria-label="${escapeAttr(label)}"`
        : 'aria-hidden="true"';
    return `<svg class="${className}" viewBox="0 0 32 32" ${aria} focusable="false">${body}</svg>`;
}

/** Render a class logo as our custom SVG (falling back cleanly to escaped text if unknown). */
export function classIconHtml(icon, opts) {
    return classIconSvg(icon, opts) || escapeAttr(icon);
}

/** Embed a class logo inside an existing `<svg>`. */
export function classIconGroup(icon, { x = 0, y = 0, size = 32 } = {}) {
    const body = CLASS_ICON_BODIES[icon];
    if (!body) return '';
    const s = size / 32;
    return `<g transform="translate(${x} ${y}) scale(${s})">${body}</g>`;
}
