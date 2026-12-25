// Award Stars: what a press sets in motion, decided without a page.
// Pure (no DOM), tested in tests/award-press-plan.test.mjs; drawn by ui/awardPress.js.
//
// Every pressable thing in the tab has one kind, and every kind has its own answer. Three presses open
// something bigger, and there the pressed thing itself travels into it: the heart becomes the Hero's Boon
// balloon, the two stars take their places in the Teacher Boon sky, the sun rises into Welcome Back.

/** The first match wins, so the small things on a cloud come before the cloud itself. */
export const PRESS_KINDS = [
    ['heart', '.boon-btn'],
    ['attend', '[data-action="mark-absent"], [data-action="mark-present"]'],
    ['welcome', '[data-action="welcome-back"]'],
    ['undo', '.post-award-undo-btn'],
    ['virtue', '.reason-btn'],
    ['star', '.star-award-btn'],
    ['sun', '.aw-tally__item--today'],
    ['moon', '.aw-tally__item--month'],
    ['total', '.aw-tally__item--total'],
    ['purse', '.aw-purse'],
    ['familiar', '.aw-familiar'],
    ['face', '.aw-portrait'],
    ['honour', '.aw-honour'],
    ['seal', '.aw-seal'],
    ['gift', '#open-teacher-boon-btn'],
    ['lesson', '.aw-lesson'],
    ['bead', '.aw-roll__bead'],
    ['crest', '.aw-board__crest'],
    ['class', '.aw-class-cloud'],
    ['dock', '.aw-dock__seg, .aw-dock__arrow'],
    ['cloud', '.student-cloud-card']
];

/** What was pressed: { kind, el } or null. */
export function pressOf(target) {
    if (!target?.closest) return null;
    for (const [kind, selector] of PRESS_KINDS) {
        const el = target.closest(selector);
        if (el) return { kind, el };
    }
    return null;
}

/**
 * How a pressed thing travels into the window it opens. `hold` is how long it shows itself before the
 * window opens; a press that comes from the Quest Remote (`quick`) opens at once.
 */
export function leadPlan({ reduced = false, lite = false, quick = false } = {}) {
    if (reduced) return { still: true, hold: 0, fly: 0, trail: 0 };
    return { still: false, hold: quick ? 0 : 190, fly: lite ? 560 : 660, trail: lite ? 2 : 5 };
}

const ease = (t) => (t < 0.5 ? 2 * t * t : 1 - ((-2 * t + 2) ** 2) / 2);
const mix = (a, b, t) => a + (b - a) * t;

/**
 * Stops along a rising arc, ready for the Web Animations API (translate and scale only).
 * `from` / `to`: { x, y, s } in px from where the travelling picture is hung; `lift`: how far above the
 * straight line the arc rises; `turn`: degrees turned on the way.
 */
export function arcStops({ from, to, lift = 80, turn = 0, stops = 10 }) {
    return Array.from({ length: stops + 1 }, (_, i) => {
        const t = i / stops;
        const e = ease(t);
        return {
            offset: t,
            x: mix(from.x, to.x, e),
            y: mix(from.y, to.y, e) - Math.sin(Math.PI * e) * lift,
            s: mix(from.s, to.s, e) * (1 + Math.sin(Math.PI * e) * 0.16),
            deg: turn * e
        };
    });
}

/** A press only counts for the change that follows it straight away. */
export const PRESS_FRESH_MS = 2500;
export function isFreshPress(press, id, now) {
    return Boolean(press && String(press.id) === String(id) && now - press.at >= 0 && now - press.at <= PRESS_FRESH_MS);
}
