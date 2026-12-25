// Award Stars: how big a star's celebration is allowed to be, decided before anything is drawn.
// Pure (no DOM), tested in tests/award-fx-plan.test.mjs; drawn by ui/awardFx.js.
//
// One star is a spark, two a shine, three a supernova. When a teacher taps fast, or the machine
// is weak or has just shown slow frames, the show gets shorter and lighter but keeps its shape:
// the burst, the flying stars and the landing always play.
//
// `sign` is how many pieces the virtue's own gesture gets (ui/awardVirtueFx.js). It takes the place of the
// plain twinkles and one ring, so knowing the virtue never makes a show heavier than a handful of layers.
// `wave`: three stars also send a wave over the whole tab (features/awardWavePlan.mjs), in place of the wide
// second ring of sparks; 'light' colours only the glow of the other clouds.

/** The full show for one, two and three stars. */
const SHOWS = {
    1: { tone: 'sky', comets: 1, dust: 1, twinkles: 0, rings: 1, rays: false, glow: false, rain: 0, hop: 0.35, label: '+1', title: '' },
    2: { tone: 'violet', comets: 2, dust: 1, twinkles: 1, rings: 2, rays: false, glow: false, rain: 0, hop: 0.6, label: '+2', title: '' },
    3: { tone: 'gold', comets: 3, dust: 2, twinkles: 1, rings: 2, rays: true, glow: true, rain: 2, hop: 1, label: '+3', title: '' }
};

const SIGNS = { 1: 1, 2: 2, 3: 3 };

/** Awards inside this window count as one fast run. */
export const FAST_RUN_MS = 1600;

/** How many awards started within the window before `now` (this one not counted). */
export function countRecentAwards(times, now, windowMs = FAST_RUN_MS) {
    return times.filter((t) => now - t < windowMs).length;
}

/**
 * @param {{ stars: number, recent?: number, lite?: boolean, slow?: boolean, reduced?: boolean, virtue?: boolean }} input
 *   virtue: the award has a virtue whose gesture is drawn; recent: awards already in the air; lite: a weak machine; slow: this machine has just dropped frames.
 * @returns the layers to draw, `mode` ('full' | 'light' | 'dash' | 'still') and `pace` (1 = full length)
 */
export function planAwardShow({ stars, recent = 0, lite = false, slow = false, reduced = false, virtue = false }) {
    const tier = Math.max(1, Math.min(3, Math.round(Number(stars) || 1)));
    const show = { tier, sign: 0, wave: '', ...SHOWS[tier] };
    if (virtue) Object.assign(show, { sign: SIGNS[tier], twinkles: 0, rings: Math.min(show.rings, 4 - tier), dust: 1, wave: tier === 3 ? 'full' : '' });
    if (reduced) {
        return { ...show, mode: 'still', pace: 1, sign: 0, wave: '', comets: 0, dust: 0, twinkles: 0, rings: 0, rays: false, glow: false, rain: 0, hop: 0 };
    }
    if (recent >= 4 || (slow && recent >= 2)) {
        return { ...show, mode: 'dash', pace: 0.7, wave: '', comets: 1, dust: 1, sign: Math.min(show.sign, 1), twinkles: 0, rings: 1, rays: false, glow: false, rain: 0, hop: 0, title: '' };
    }
    if (recent >= 2 || lite || slow) {
        return {
            ...show, mode: 'light', pace: recent >= 2 ? 0.8 : 0.9,
            dust: 1, rings: 1, sign: Math.min(show.sign, 2), wave: show.wave && 'light', glow: false, rain: tier === 3 && recent < 2 && !slow ? 1 : 0, rays: show.rays && recent < 2
        };
    }
    return { ...show, mode: 'full', pace: 1 };
}

/** Moving layers a show needs (each is one small picture on the graphics card). */
export function countShowLayers(show) {
    return show.comets + show.dust + show.twinkles + show.sign + (show.wave ? 1 : 0) + show.rings + (show.rays ? 2 : 0) + (show.glow ? 1 : 0) + show.rain
        + (show.mode === 'still' ? 0 : 1);
}

/**
 * The path of a flying star as evenly timed keyframes: it springs out sideways, climbs over an arc and
 * dives into the counter, its tail always behind it. Straight pieces between nine points, so the
 * graphics card can play it alone.
 */
export function cometKeyframes({ dx, dy, spread = 0, lift = 90, from = 0.5, to = 0.55, steps = 10 }) {
    const c1 = { x: spread, y: -lift * 0.55 };
    const c2 = { x: dx + spread * 0.25, y: dy - lift };
    const at = (t) => {
        const u = 1 - t;
        return {
            x: 3 * u * u * t * c1.x + 3 * u * t * t * c2.x + t * t * t * dx,
            y: 3 * u * u * t * c1.y + 3 * u * t * t * c2.y + t * t * t * dy
        };
    };
    const frames = [];
    let turn = null;
    for (let i = 0; i <= steps; i += 1) {
        const time = i / steps;
        // Slow out of the button, quick through the sky.
        const t = time * time * (0.35 * time + 0.65) * 0.55 + time * 0.45;
        const p = at(t);
        const a = at(Math.max(0, t - 0.02));
        const b = at(Math.min(1, t + 0.02));
        let deg = Math.atan2(b.y - a.y, b.x - a.x) * 180 / Math.PI;
        if (turn !== null) {
            while (deg - turn > 180) deg -= 360;
            while (deg - turn < -180) deg += 360;
        }
        turn = deg;
        const swell = Math.sin(Math.PI * Math.min(1, time * 1.15));
        frames.push({
            x: +p.x.toFixed(1), y: +p.y.toFixed(1), deg: +deg.toFixed(1),
            scale: +(from + (to - from) * time + 0.62 * swell).toFixed(3),
            opacity: i === 0 ? 0 : 1, offset: +time.toFixed(4)
        });
    }
    return frames;
}

/**
 * Watches how evenly frames arrive during a celebration and says when to step down.
 * Two slow shows in a row lower the level for this visit; it never flips back and forth.
 */
export function createFrameWatch({ slowMs = 42, share = 0.3, strikes = 2 } = {}) {
    let bad = 0;
    let slow = false;
    return {
        get slow() { return slow; },
        /** gaps: milliseconds between the frames of one celebration. */
        record(gaps) {
            if (slow || !gaps || gaps.length < 3) return slow;
            const late = gaps.filter((g) => g > slowMs).length / gaps.length;
            bad = late >= share ? bad + 1 : 0;
            if (bad >= strikes) slow = true;
            return slow;
        }
    };
}

/** Has the class just become whole, live? (Never on opening the tab or switching class.) */
export function justBecameWhole(before, after) {
    return Boolean(before && after && before.classId === after.classId && !before.whole && after.whole && after.here > 1);
}
