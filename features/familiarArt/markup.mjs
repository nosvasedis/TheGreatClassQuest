// features/familiarArt/markup.mjs — the HTML for a familiar or egg. Pure, so any view can write it into a string;
// the page must also load element.js, which paints it.

/** @returns {string} HTML for a familiar (or its egg, when `egg` is 0-100) */
export function familiarMarkup(genome, { level = 1, egg = null, chip = false, lite = false, marks = 0 } = {}) {
    if (!genome) return '';
    const names = ['fc', `fc--${genome.typeId}`, chip ? 'fc--chip' : 'fc--full', egg === null ? `fc--lv${level}` : 'fc-egg', lite ? 'fc--lite' : '', egg !== null && egg >= 100 ? 'fc-egg--ready' : egg !== null && egg >= 80 ? 'fc-egg--soon' : ''].filter(Boolean).join(' ');
    return `<familiar-art class="${names}" look="${genome.typeId}|${genome.preset.id}|${genome.seed}"${egg === null ? ` form="${level}"` : ` egg="${Math.round(egg)}"`}${chip ? ' chip' : ''}${marks && !chip ? ` marks="${marks}"` : ''} aria-hidden="true"></familiar-art>`;
}

