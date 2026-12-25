// features/legendaryArt.mjs — the Legendary Artifacts' pictures (pure, no DOM).
// Every relic is a small sculpture painted offline (tools/relic-art/) into assets/relics/: one large
// picture and one small one for chips and lists. Behind the large ones shines the aurora of its relic
// family: live where ui/core/relicAurora.js is loaded, a still picture otherwise. Styles: styles/legendary_relics.css.
import { LEGENDARY_ARTIFACTS, RETIRED_ARTIFACTS } from './legendaryCatalog.mjs';

const FAMILY_OF = new Map([...LEGENDARY_ARTIFACTS, ...RETIRED_ARTIFACTS].map((a) => [a.id, a.family || 'retired']));

/** True when this artifact id has its own sculpture (the four retired ones included). */
export function hasLegendaryArt(id) {
    return FAMILY_OF.has(String(id || ''));
}

/** Where a relic's picture lives, or '' when it has none. `small` is for places under about 60px. */
export function legendaryArtUrl(id, { small = false } = {}) {
    if (!hasLegendaryArt(id)) return '';
    return small
        ? new URL(`../assets/relics/${id}-small.webp`, import.meta.url).href
        : new URL(`../assets/relics/${id}.webp`, import.meta.url).href;
}

const image = (src, className, alt = '') => `<img class="${className}" src="${src}" alt="${alt}"${alt ? '' : ' aria-hidden="true"'} decoding="async" draggable="false">`;

/** The relic alone, as an image; '' when the id is not a relic. */
export function legendaryArtSvg(id, { className = 'lg-art', title = '', small = false } = {}) {
    const src = legendaryArtUrl(id, { small });
    return src ? image(src, className, String(title).replace(/[<&>"]/g, '')) : '';
}

/**
 * The relic with its family's aurora behind it and a few glints. `still` keeps the light but not the
 * movement, for places that show many small relics at once.
 */
export function legendaryArtLive(id, { className = 'lg-live', still = false } = {}) {
    const src = legendaryArtUrl(id);
    if (!src) return '';
    const family = FAMILY_OF.get(String(id));
    const light = image(new URL(`../assets/relics/aurora-${family}.webp`, import.meta.url).href, 'lg-live__still');
    const aurora = still ? `<span class="lg-live__aurora">${light}</span>` : `<relic-aurora class="lg-live__aurora" family="${family}" aria-hidden="true">${light}</relic-aurora>`;
    return `<span class="${className}">${aurora}${image(src, 'lg-art')}${still ? '' : '<i></i><i></i><i></i>'}</span>`;
}
