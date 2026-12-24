// ui/headerDrape.mjs
// Pure: the drape along the header's lower edge. The sky hangs in shallow swags between the gold
// stars, instead of ending in a straight line. One set of pins draws all of it: the gold cord and
// the pale lining (inline SVG, below) and the sky itself (the --drape masks in
// styles/header_flourish.css and mobile/styles/chrome.css; tests/header-drape.test.mjs keeps them equal).

/** Where the cord is pinned, in % of the width. The stars sit on the same marks. */
export const DESKTOP_PINS = [9, 28, 50, 72, 91];
export const PHONE_PINS = [12, 31, 50, 69, 88];

/** The drawing is 1000 wide and stretches to the header; heights are real pixels. */
export const DRAPE_HEIGHT = 18;
const PIN_Y = 3;
const DIP_Y = 12;

/** The swags from left to right as [fromX, toX]; the outer two run past the edges. */
function swags(pins) {
    const marks = pins.map((x) => x * 10);
    const first = marks[1] - marks[0];
    const last = marks.at(-1) - marks.at(-2);
    const all = [marks[0] - first, ...marks, marks.at(-1) + last];
    return all.slice(1).map((x, i) => [all[i], x]);
}

/** The cord: M x y then one Q per swag. `drop` hangs the same line lower. */
export function cordPath(pins, drop = 0) {
    const parts = swags(pins);
    // A Q curve dips half way to its control point.
    const control = PIN_Y + (DIP_Y - PIN_Y) * 2 + drop * 1.5;
    const y = PIN_Y + drop * 0.5;
    return `M${parts[0][0]} ${y}` + parts.map(([a, b]) => `Q${(a + b) / 2} ${control} ${b} ${y}`).join('');
}

/** The sky's own cloth: everything above the cord. */
export function clothPath(pins) {
    const parts = swags(pins);
    return `${cordPath(pins)}V0H${parts[0][0]}Z`;
}

/** The band between the cord and the same cord hung lower (the lining and the soft shade). */
export function bandPath(pins, drop) {
    const back = swags(pins).reverse();
    const control = PIN_Y + (DIP_Y - PIN_Y) * 2;
    return `${cordPath(pins, drop)}V${PIN_Y}` + back.map(([a, b]) => `Q${(a + b) / 2} ${control} ${a} ${PIN_Y}`).join('') + 'Z';
}

/** The mask picture used by the stylesheets. */
export function clothMask(pins) {
    return `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 1000 ${DRAPE_HEIGHT}' preserveAspectRatio='none'%3E%3Cpath d='${clothPath(pins)}'/%3E%3C/svg%3E")`;
}

/** Shade, lining and gold cord. `cls` is the thread's class, which the Award sky unwraps and wraps. */
export function drapeHtml(pins, cls) {
    return `<span class="${cls}"><svg class="gcq-drape" viewBox="0 0 1000 ${DRAPE_HEIGHT}" preserveAspectRatio="none" focusable="false">
                    <path class="gcq-drape__shade" d="${bandPath(pins, 8)}"/>
                    <path class="gcq-drape__lining" d="${bandPath(pins, 4)}"/>
                    <path class="gcq-drape__cord" d="${cordPath(pins)}" vector-effect="non-scaling-stroke"/>
                </svg></span>`;
}
