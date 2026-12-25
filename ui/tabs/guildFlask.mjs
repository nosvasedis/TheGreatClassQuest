/**
 * The crystal flask that shows a guild's Glory per member this month, in the Guild Hall and the Guild Spotlight.
 * Pure maths and markup (tests/guild-flask.test.mjs); the look is in styles/guild_hall.css.
 *
 * All four flasks share one measure that starts at zero, so twice the Glory stands twice as high, and lines are
 * engraved at even steps. One star in a guild of 25 is only 0.08 per member, too little to see in a whole flask,
 * so the thin tube beside it holds the part after the decimal point: it fills once for every whole Glory.
 */

/** [full flask, Glory between two engraved lines] */
const MEASURES = [
    [1, 0.25], [1.5, 0.25], [2, 0.25], [2.5, 0.5], [3, 0.5], [4, 0.5], [5, 0.5], [6, 1], [7, 1], [8, 1], [9, 1], [10, 1],
    [12, 2], [14, 2], [16, 2], [18, 2], [20, 2], [25, 5], [30, 5], [35, 5], [40, 5], [50, 5], [60, 10], [70, 10], [80, 10],
    [100, 10], [125, 25], [150, 25], [200, 25], [250, 25], [300, 50], [400, 50], [500, 50],
];
/** Where the liquid stands in the bowl, in % of its height, when empty and when full. */
const FLOOR = 3;
const RISE = 90;

export const round2 = (n) => Math.round((Number(n) || 0) * 100) / 100;

/** The measure for a month whose leader has `top` Glory per member: the first with a little air above it. */
export function flaskMeasure(top) {
    const need = Math.max(0, Number(top) || 0) * 1.03;
    const [full, step] = MEASURES.find(([m]) => m >= need) || [Math.ceil(need / 200) * 200, Math.ceil(need / 200) * 20];
    return { full, step };
}

/** Height of the liquid, in % of the bowl. */
export function flaskLevel(per, { full }) {
    const v = Math.max(0, Number(per) || 0);
    return v > 0 ? FLOOR + Math.min(1, v / full) * RISE : 0;
}

/** How full the thin tube is, 0 to 1: the hundredths of the number beside it. */
export function tubeLevel(per) {
    return Math.round((Math.max(0, round2(per)) % 1) * 100) / 100;
}

export const liquidTransform = (per, measure) => `translate3d(0, ${(100 - flaskLevel(per, measure)).toFixed(2)}%, 0)`;
export const tubeTransform = (per) => `translate3d(0, ${Math.round((1 - tubeLevel(per)) * 100)}%, 0)`;

/** Glory per member with its hundredths: ['7', '.52']. Whole numbers from 1000. */
export function gloryParts(per) {
    const v = Math.max(0, Number(per) || 0);
    if (v >= 1000) return [String(Math.round(v)), ''];
    const [whole, rest] = v.toFixed(2).split('.');
    return [whole, `.${rest}`];
}

export function flaskTitle(per, { step }) {
    return `${gloryParts(per).join('')} Glory per member. Each line on the flask is ${step} Glory. The thin tube fills once for every whole Glory.`;
}

/** The whole flask. `empty` draws it dry, to be poured later; `frost` is for a sleeping season. */
export function vialHtml({ per = 0, measure = flaskMeasure(per), empty = false, frost = false } = {}) {
    const shown = empty ? 0 : per;
    return `<div class="gh-vial" style="--lines:${Math.round(measure.full / measure.step)}" aria-hidden="true">
                        <div class="gh-vial__body">
                            <div class="gh-vial__liquid" data-gh="liquid" style="transform:${liquidTransform(shown, measure)}">
                                <span class="gh-vial__surface"></span>
                                <span class="gh-vial__drop"></span>
                                <span class="gh-vial__ripple"></span>
                                <span class="gh-vial__shade"></span>
                                <span class="gh-vial__bubbles"><i></i><i></i><i></i></span>
                            </div>
                            <span class="gh-vial__lines"></span>${frost ? '<span class="gh-vial__frost"></span>' : ''}
                        </div>
                        <span class="gh-vial__glass"></span>
                        <span class="gh-tube"><span class="gh-tube__bore"><span class="gh-tube__liquid" data-gh="tube" style="transform:${tubeTransform(shown)}"></span></span></span>
                    </div>`;
}
