// ui/heroTree.mjs: the Hero Tree, the painted tree a Hero Path grows on (Skill Tree window, level-up moment).
// The tree sleeps in silver; every skill the hero picks wakes one more pair of boughs in the class's colour.
// Pictures: assets/hero-tree/*.avif (tools/hero-tree-art). Pure: numbers and markup only.
const NAMES = ['Guardian', 'Sage', 'Paladin', 'Artificer', 'Scholar', 'Vanguard', 'Nomad', 'Patron'];
const PICTURES = {
    asleep: new URL('../assets/hero-tree/asleep.avif', import.meta.url).href,
    Guardian: new URL('../assets/hero-tree/guardian.avif', import.meta.url).href,
    Sage: new URL('../assets/hero-tree/sage.avif', import.meta.url).href,
    Paladin: new URL('../assets/hero-tree/paladin.avif', import.meta.url).href,
    Artificer: new URL('../assets/hero-tree/artificer.avif', import.meta.url).href,
    Scholar: new URL('../assets/hero-tree/scholar.avif', import.meta.url).href,
    Vanguard: new URL('../assets/hero-tree/vanguard.avif', import.meta.url).href,
    Nomad: new URL('../assets/hero-tree/nomad.avif', import.meta.url).href,
    Patron: new URL('../assets/hero-tree/patron.avif', import.meta.url).href
};

/** Where things sit in the picture, in percent: [left skill, right skill, the level's place on the trunk], lowest pair first. */
export const TREE_ROWS = [
    [[30.4, 76.9], [69.6, 79.6], [51.5, 81.4]],
    [[26.7, 65.4], [73.3, 62.3], [50.2, 67.0]],
    [[28.7, 47.7], [71.2, 51.2], [47.4, 52.5]],
    [[31.7, 36.5], [68.3, 33.6], [46.9, 38.1]],
    [[35.8, 20.1], [64.2, 22.3], [49.0, 24.3]]
];
export const TREE_TOP = [50, 9.5];

/** The pairs of boughs a path of `levels` levels uses: five use them all, three every second one. */
export function treeRows(levels) {
    const n = Math.max(1, Math.min(TREE_ROWS.length, Math.floor(Number(levels) || 1)));
    return Array.from({ length: n }, (_, i) => TREE_ROWS[n === 1 ? 2 : Math.round(i * (TREE_ROWS.length - 1) / (n - 1))]);
}

/** How high the bloom stands (percent from the foot of the picture) with `awake` levels blooming and the next `climb` (0 to 1) of the way. */
export function treeBloom(levels, awake, climb = 0) {
    const rows = treeRows(levels);
    const top = (i) => (i < 0 ? 12 : 100 - Math.min(rows[i][0][1], rows[i][1][1]) + 7.5);
    const n = Math.max(0, Math.min(rows.length, Math.floor(Number(awake) || 0)));
    if (n === rows.length) return 108; // the soft edge ends above the picture
    const from = top(n - 1);
    const next = 100 - Math.max(rows[n][0][1], rows[n][1][1]) - 8;
    const way = Math.max(0, Math.min(1, Number(climb) || 0));
    return Math.round((from + Math.max(0, next - from) * way) * 10) / 10;
}

export const treePicture = (heroClass) => PICTURES[NAMES.includes(heroClass) ? heroClass : 'asleep'];

/** The two pictures, one over the other. `bloom` is from treeBloom; CSS moves the edge when --htr-bloom changes. */
export function treeArtHtml(heroClass, bloom = 0) {
    const awake = NAMES.includes(heroClass)
        ? `<img class="htr-awake" src="${PICTURES[heroClass]}" width="1100" height="825" alt="" draggable="false">`
        : '';
    return `<div class="htr-art" style="--htr-bloom:${bloom}%" aria-hidden="true"><img class="htr-asleep" src="${PICTURES.asleep}" width="1100" height="825" alt="" draggable="false">${awake}</div>`;
}
