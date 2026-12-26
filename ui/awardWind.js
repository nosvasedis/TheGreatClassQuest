// The breeze on Award Stars: carries the old clouds off and blows the new ones in when the class
// changes or the tab opens. The flights are planned in features/awardWindPlan.mjs; here they are
// handed to the browser as transform and opacity only, so they glide while the page is busy.

import { WIND_TIMES, windInDelays, windInKeyframes, windOut } from '../features/awardWindPlan.mjs';

const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const flights = new Map(); // cloud element -> its running animation
const leaverInert = new WeakMap();
const leavers = new Map(); // what the breeze is carrying off -> its animation
let gust = 0;

const isCalm = () => document.hidden || Boolean(window.matchMedia?.('(prefers-reduced-motion: reduce)').matches);

/** What flies: on the big grid the whole mount (it is what clips), on a phone the cloud inside its stage. */
function flyersIn(list) {
    const phone = document.body.classList.contains('gcq-mobile');
    return [...list.querySelectorAll(phone ? '.award-card-mount > .student-cloud-card, .aw-class-cloud' : '.award-card-mount, .aw-class-cloud')];
}

/** The clouds the class can see now, with their places. All measured before anything moves. */
function inView(list) {
    return flyersIn(list)
        .map((el) => ({ el, box: el.getBoundingClientRect() }))
        .filter(({ box }) => box.width && box.bottom > 0 && box.top < window.innerHeight && box.right > 0 && box.left < window.innerWidth);
}

function land(el) {
    flights.get(el)?.cancel();
    flights.delete(el);
    el.classList.remove('is-flying');
}

/** Every cloud is in its place, at once. */
function stopAwardWind() {
    [...flights.keys()].forEach(land);
    // The class may have been changed back meanwhile, so the same clouds are wanted again.
    leavers.forEach((leaving, el) => {
        leaving.cancel();
        if (leaverInert.has(el)) {
            const previous = leaverInert.get(el);
            el.inert = previous.inert;
            el.style.pointerEvents = previous.pointerEvents;
            leaverInert.delete(el);
        }
    });
    leavers.clear();
}

/** Blows the clouds on show away. Resolves when the new ones may be drawn (at once if there is nothing to move). */
export async function blowAwardCloudsAway(list) {
    if (isCalm()) return;
    const clouds = inView(list);
    const words = list.querySelectorAll('.aw-choose__title, .aw-choose__line');
    if (!clouds.length && !words.length) return;
    gust += 1;
    clouds.forEach(({ el, box }, n) => {
        const { delay, to } = windOut(box, n, window.innerWidth);
        // A cloud still flying in turns from where it is; one at rest starts from its place.
        const from = flights.has(el) ? {} : { transform: 'none', opacity: 1 };
        if (!leaverInert.has(el)) leaverInert.set(el, { inert: el.inert, pointerEvents: el.style.pointerEvents });
        // The card itself opts in to pointer-events; the ancestor's none is not enough.
        el.inert = true;
        el.style.pointerEvents = 'none';
        leavers.set(el, el.animate([from, to], { duration: WIND_TIMES.out, delay, easing: 'cubic-bezier(0.5, 0, 0.9, 0.6)', fill: 'forwards' }));
    });
    words.forEach((el) => leavers.set(el, el.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 180, fill: 'forwards' })));
    await wait(WIND_TIMES.away);
}

/**
 * Blows the clouds just drawn into their places. They are out of sight from this moment and set
 * off after `when` and the next painted frame, so the work of drawing never eats their first steps.
 */
export function blowAwardCloudsIn(list, when = null) {
    stopAwardWind();
    if (isCalm()) return;
    const mine = ++gust;
    const clouds = inView(list);
    if (!clouds.length) return;
    const delays = windInDelays(clouds.map(({ box }) => box));
    const flying = clouds.map(({ el, box }, n) => {
        const flight = el.animate(windInKeyframes(box, n, window.innerWidth), { duration: WIND_TIMES.in, delay: delays[n], fill: 'backwards' });
        flight.pause();
        flights.set(el, flight);
        el.classList.add('is-flying');
        flight.onfinish = () => { if (flights.get(el) === flight) land(el); };
        return flight;
    });
    list.querySelectorAll('.aw-choose__title, .aw-choose__line').forEach((el) => el.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 420, easing: 'ease-out' }));
    const painted = new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));
    // Never leave a cloud waiting in the wings, whatever `when` does.
    Promise.race([Promise.all([when, painted]), wait(1500)]).catch(() => {}).then(() => {
        if (mine === gust) flying.forEach((flight) => { if (flight.playState === 'paused') flight.play(); });
    });
}
