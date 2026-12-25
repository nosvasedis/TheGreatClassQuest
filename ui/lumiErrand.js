// ui/lumiErrand.js
// Lumi's errands. There is one Lumi. In the header she flies over the title, lands on the gold star at the tip
// of its swash and becomes that star (styles/header_flourish.css). When there is news (ui/herald.js) it is that
// very Lumi who brings it:
//   in the air    she leaves the flight where she is, with the speed she has, and the flight waits for her;
//                 afterwards she comes back to the same spot and flies on as if nothing had happened.
//   as the star   the star glows, she rises out of it, looks about and swoops down; its place stays empty
//                 while she is out. Afterwards she lands on it and melts into it as after every flight.
// With several messages she hops from ribbon to ribbon and goes home after the last one. News that comes while
// she is on her way home turns her round in the air. When the header cannot be seen she comes from beyond the
// edge of the screen, and the one in the header stays hidden, so there are never two.
// While the loading screen still has her (templates/loading.js) she is not free: visit() says so.
// Curves: ui/lumiFlight.mjs. Look: styles/notifications.css (.herald-lumi).

import { LUMI_CYCLE_MS, LUMI_RESTS, flightFrames, hermiteAt, lumiMoment, planAway, planEmerge, planFromAfar, planHome, planHop, planSwoop } from './lumiFlight.mjs';
import { HERALD_SIGNS, lumiHerald } from './heraldLumi.mjs';
import { LUMI_GESTURES } from './lumiActing.mjs';

const GLOW_MS = 130;
const ROLL_UP_MS = 210;
const SPECKS = 10;

let el = null;
let parts = null;
let seat = null;       // the element she sits on
let news = null;       // { face, tone, perched }
let flight = null;     // { keys, anims, main, delay }
let at = null;         // where she is when she is not in the air
let home = null;       // the header she left: { lane, star, anims, flying, from, resume }
let homeTimer = 0;
let returning = false;
let gesture = null;    // her acting while she sits
let lite = false;

const calm = () => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
const shown = (node) => {
    const box = node?.getBoundingClientRect();
    return box && box.width > 0.5 && box.height > 0.5 ? box : null;
};
const middle = (box) => ({ x: box.left + box.width / 2, y: box.top + box.height / 2 });

// ─── Her place in the header ─────────────────────────────────────────────────

/** The loading screen has her, or is flying her home at this moment. */
function isElsewhere() {
    const loading = document.getElementById('loading-screen');
    if (loading && !loading.classList.contains('hidden')) return true;
    return [...document.querySelectorAll('.gcq-pixie-lane')].some((lane) => lane.style.opacity === '0');
}

function findHeader() {
    const star = [...document.querySelectorAll('.gcq-swash--title .gcq-swash__star, .m-header__star')].find(shown);
    if (!star) return null;
    const lane = star.closest('.gcq-title-wrap')?.querySelector('.gcq-pixie-lane') || null;
    return { star, lane: shown(lane) ? lane : null };
}

/** The star's own spot is on show: no window, tab or full-screen scene lies over it. */
function canBeSeen(star) {
    const box = shown(star);
    if (!box) return false;
    const p = middle(box);
    const top = (document.elementsFromPoint?.(p.x, p.y) || []).find((node) => !el?.parentElement?.contains(node) && !node.closest('.tab-cloud'));
    return Boolean(top?.closest('.gcq-sky-header, .m-header'));
}

/** Everything in the header that keeps her time: flight, glow, melting, spark, the star's flare; and her sway. */
function cycleOf({ lane, star }) {
    if (!lane?.getAnimations) return [];
    return [...lane.getAnimations({ subtree: true }), ...star.getAnimations()]
        .filter((a) => Number(a.effect?.getTiming?.().duration) === LUMI_CYCLE_MS || a.animationName === 'gcq-lumi-sway');
}

function seek(anims, share, extra = 0) {
    anims.forEach((a) => {
        const timing = a.effect?.getTiming?.() || {};
        const own = Number(timing.duration);
        a.currentTime = own === LUMI_CYCLE_MS ? (Number(timing.delay) || 0) + own * share + extra : own / 2;
    });
}

/** Her exact place, size and speed at the moment the header's flight is standing at. */
function poseInHeader({ lane, anims }, share) {
    const body = lane.querySelector('.gcq-pixie__lumi');
    seek(anims, share, 80);
    const next = middle(body.getBoundingClientRect());
    seek(anims, share);
    const now = middle(body.getBoundingClientRect());
    const grown = new DOMMatrix(getComputedStyle(body.parentElement).transform).a;
    return { ...now, vx: (next.x - now.x) / 80, vy: (next.y - now.y) / 80, s: (body.offsetWidth * grown) / size() };
}

/** Takes her out of the header: her flight stands still and only its place is remembered. */
function leaveHeader() {
    const found = findHeader();
    if (!found) return null;
    const anims = cycleOf(found);
    const main = anims.find((a) => a.animationName === 'gcq-pixie-fly');
    const sway = found.lane && new DOMMatrix(getComputedStyle(found.lane.querySelector('.gcq-pixie__lumi')).transform);
    anims.forEach((a) => a.pause());
    const moment = main ? lumiMoment(Number(main.currentTime) - (Number(main.effect.getTiming().delay) || 0)) : { flying: false, from: 0, resume: 0 };
    const left = { ...found, lane: main ? found.lane : null, anims, ...moment };
    const seen = canBeSeen(found.star);
    let pose = null;
    if (left.flying) {
        pose = { ...poseInHeader(left, left.from), tilt: (Math.atan2(sway.b, sway.a) * 180) / Math.PI };
    } else {
        seek(anims, LUMI_RESTS);
        pose = { ...middle(found.star.getBoundingClientRect()), s: 0.04 };
        found.star.classList.add('is-lumi-out');
    }
    left.lane?.classList.add('is-lumi-out');
    home = left;
    return seen ? pose : null;
}

/** Puts her back into the header's own hands. `landed`: she has just flown there, in sight. */
function backInHeader(landed) {
    if (!home) return;
    const { lane, star, anims, flying, resume } = home;
    home = null;
    lane?.classList.remove('is-lumi-out');
    // The star shines again when she has melted into it; at once if nobody saw her come.
    clearTimeout(star.__lumiLight);
    if (landed && lane && !flying) star.__lumiLight = setTimeout(() => star.classList.remove('is-lumi-out'), LUMI_CYCLE_MS * 0.062);
    else star.classList.remove('is-lumi-out');
    if (isElsewhere()) return; // the loading screen is winding her up itself
    if (!flying && !landed) seek(anims, LUMI_RESTS);
    else if (lane) seek(anims, resume);
    anims.forEach((a) => a.play());
}

// ─── Herself ─────────────────────────────────────────────────────────────────

const size = () => el?.offsetWidth || 82;

function ensure(root) {
    if (el?.isConnected) return;
    el = document.createElement('div');
    el.className = 'herald-lumi';
    el.setAttribute('aria-hidden', 'true');
    el.innerHTML = `<span class="herald-lumi__tail"></span><span class="herald-lumi__body"><span class="herald-lumi__float"><span class="herald-lumi__face"></span></span></span><span class="herald-lumi__sign"></span>`;
    const dust = document.createElement('div');
    dust.className = 'herald-dust';
    dust.setAttribute('aria-hidden', 'true');
    dust.innerHTML = `<b></b>${'<i></i>'.repeat(SPECKS)}`;
    root.append(dust, el);
    const find = (name) => el.querySelector(`.herald-lumi__${name}`);
    parts = { tail: find('tail'), body: find('body'), float: find('float'), face: find('face'), sign: find('sign'), bloom: dust.querySelector('b'), specks: [...dust.querySelectorAll('i')] };
}

function wear(face) {
    if (parts.face.dataset.face === face) return;
    parts.face.dataset.face = face;
    parts.face.innerHTML = lumiHerald(face, 'lumi');
}

function put(pose) {
    at = pose;
    el.style.transform = `translate3d(${pose.x - size() / 2}px, ${pose.y - size() / 2}px, 0) scale(${pose.s})`;
}

/** Where she is right now, in the air or not. */
function poseNow() {
    const m = new DOMMatrix(getComputedStyle(parts.body).transform);
    const tilt = (Math.atan2(m.b, m.a) * 180) / Math.PI;
    if (!flight) return { ...at, vx: 0, vy: 0, tilt };
    const t = Math.max(0, (Number(flight.main.currentTime) || 0) - flight.delay);
    const p = hermiteAt(flight.keys, t);
    return { x: p.x, y: p.y, vx: t ? p.vx : 0, vy: t ? p.vy : 0, s: p.scale, tilt };
}

function stopFlight() {
    flight?.anims.forEach((a) => { a.onfinish = null; a.cancel(); });
    flight = null;
}

function seatPose() {
    const box = shown(seat);
    return box ? { ...middle(box), s: seat.offsetWidth / size() } : null;
}

/** She gets up: her gentle bobbing ends where it is, and the sign goes away. */
function getUp() {
    gesture?.cancel();
    gesture = null;
    delete el.dataset.mood;
    if (el.classList.contains('is-seated')) {
        const bob = getComputedStyle(parts.float).transform;
        el.classList.remove('is-seated');
        parts.float.animate([{ transform: bob }, { transform: 'none' }], { duration: 180, easing: 'ease-out' });
    }
    el.classList.remove('has-sign');
}

function sprinkle(keys, delay) {
    if (lite) return;
    const T = keys[keys.length - 1].t;
    parts.specks.forEach((speck, i) => {
        const u = 0.12 + (0.74 * i) / SPECKS;
        const p = hermiteAt(keys, T * u);
        const drift = (i % 3) * 7 - 7;
        speck.getAnimations().forEach((a) => a.cancel());
        speck.animate([
            { opacity: 0, transform: `translate3d(${p.x}px, ${p.y}px, 0) scale(.4)` },
            { opacity: 1, transform: `translate3d(${p.x + drift * 0.2}px, ${p.y + 3}px, 0) scale(1) rotate(30deg)`, offset: 0.18 },
            { opacity: 0, transform: `translate3d(${p.x + drift}px, ${p.y + 26 + (i % 4) * 5}px, 0) scale(.3) rotate(120deg)` },
        ], { duration: 780 + (i % 4) * 110, delay: delay + T * u, easing: 'ease-out', fill: 'none' });
    });
}

/** A soft burst of light where she comes out of her star. */
function bloom(p, delay = 0) {
    const from = `translate3d(${p.x}px, ${p.y}px, 0)`;
    parts.bloom.animate([
        { opacity: 0, transform: `${from} scale(.15)` },
        { opacity: 1, transform: `${from} scale(.75) rotate(40deg)`, offset: 0.32 },
        { opacity: 0, transform: `${from} scale(1.5) rotate(95deg)` },
    ], { duration: 620, delay, easing: 'ease-out' });
}

function fly(keys, { delay = 0, turn = 0, tilt = 0, fade = '', then }) {
    stopFlight();
    getUp();
    const frames = flightFrames(keys, { size: size(), turn, tilt });
    if (fade === 'in') frames.fly.forEach((f) => { f.opacity = Math.min(1, f.offset * 4); });
    if (fade === 'out') frames.fly.forEach((f) => { f.opacity = Math.min(1, (1 - f.offset) * 2.4); });
    const timing = { duration: frames.duration, delay, fill: 'both', easing: 'linear' };
    el.classList.add('is-out');
    const main = el.animate(frames.fly, timing);
    const anims = [main, parts.body.animate(frames.body, timing)];
    if (!lite) anims.push(parts.tail.animate(frames.tail, timing));
    flight = { keys, anims, main, delay };
    sprinkle(keys, delay);
    main.onfinish = () => {
        const end = keys[keys.length - 1];
        put({ x: end.x, y: end.y, s: end.s });
        stopFlight();
        then?.();
    };
    return delay + frames.duration;
}

/** She acts the news out: her body here, her face by the stylesheet (data-mood). */
function act(delay = 0) {
    delete el.dataset.mood;
    void el.offsetWidth; // from the beginning, also when the same news comes again
    el.dataset.mood = news.face;
    const play = !calm() && LUMI_GESTURES[news.face];
    gesture?.cancel();
    gesture = play ? parts.body.animate(play.frames, { duration: play.ms, delay, easing: 'ease-in-out' }) : null;
}

/** On the ribbon: her face takes in the news and the sign pops out. */
function sitDown() {
    wear(news.face);
    el.classList.toggle('is-perched', news.perched);
    parts.sign.innerHTML = HERALD_SIGNS[news.tone] || '';
    el.classList.add('is-seated');
    el.classList.toggle('has-sign', !news.perched);
    if (!calm()) {
        parts.float.animate([{ transform: 'scale(1.1, .88)' }, { transform: 'scale(.95, 1.07)', offset: 0.45 }, { transform: 'none' }], { duration: 340, easing: 'ease-out' });
    }
    act(240);
    settle();
}

/** On the ribbon already: she follows it when it moves, with a hop if that is far. */
export function settle() {
    if (!el || !seat || flight || returning || !el.classList.contains('is-out')) return;
    const pose = seatPose();
    if (!pose) return;
    const off = Math.hypot(pose.x - at.x, pose.y - at.y);
    if (off < 1 && Math.abs(pose.s - at.s) < 0.01) return;
    if (off < 24 || calm()) put(pose);
    else fly(planHop(poseNow(), pose), { then: sitDown });
}

/**
 * Send her to a ribbon.
 * @param {HTMLElement} root   the notifications' layer
 * @param {HTMLElement} place  her seat on the ribbon
 * @param {{ face: string, tone: string, perched: boolean, below?: boolean, lite?: boolean, after?: number }} what
 *        after: the ribbon before this one needs so long to roll up.
 * @returns {number|null} milliseconds until she sits there; null when she is not free yet.
 */
export function visit(root, place, what) {
    const wasOut = Boolean(el?.classList.contains('is-out'));
    if (!wasOut && isElsewhere()) return null;
    ensure(root);
    clearTimeout(homeTimer);
    homeTimer = 0;
    returning = false;
    lite = Boolean(what.lite);
    seat = place;
    news = what;
    const target = seatPose();
    if (!target) return null;
    if (calm()) {
        if (!wasOut) { leaveHeader(); el.classList.add('is-out'); }
        put(target);
        sitDown();
        return 0;
    }
    if (wasOut) {
        const now = poseNow();
        const far = Math.hypot(target.x - now.x, target.y - now.y);
        // Still small: she is on her way out or home, so it is a flight, not a hop.
        const keys = flight && far > 60 ? planSwoop(now, target) : planHop(now, target);
        return fly(keys, { delay: flight ? 0 : what.after || 0, tilt: now.tilt, then: sitDown });
    }
    wear('smile');
    const from = leaveHeader();
    if (!from) return fly(planFromAfar(target, what.below), { turn: 1, fade: 'in', then: sitDown });
    if (home.flying) {
        const far = Math.hypot(target.x - from.x, target.y - from.y);
        return fly(planSwoop(from, target), { tilt: from.tilt, turn: far > 260 ? 1 : 0, fade: home.from < home.resume ? 'in' : '', then: sitDown });
    }
    bloom(from);
    const lasts = fly(planEmerge(from, target), { delay: GLOW_MS, then: sitDown });
    // While she hovers over her star she shakes the sleep off.
    parts.float.animate([0, 0, -15, 13, -7, 0].map((d) => ({ transform: `rotate(${d}deg)` })), { duration: 620, delay: GLOW_MS + 60, easing: 'ease-in-out' });
    return lasts;
}

/** The last ribbon is rolling up: she goes home, unless there is more news by then. */
export function goHome() {
    if (!el?.classList.contains('is-out') || homeTimer || returning) return;
    seat = null;
    homeTimer = setTimeout(() => {
        homeTimer = 0;
        returning = true;
        wear('smile');
        const done = (landed) => () => {
            backInHeader(landed);
            el.classList.remove('is-out');
            returning = false;
            at = null;
        };
        if (calm()) { getUp(); done(false)(); return; }
        const now = poseNow();
        const seen = home && !isElsewhere() && canBeSeen(home.star);
        if (!seen) { fly(planAway(now), { tilt: now.tilt, turn: 1, fade: 'out', then: done(false) }); return; }
        const goal = home.lane ? poseInHeader(home, home.resume) : { ...middle(home.star.getBoundingClientRect()), s: 0.05 };
        const far = Math.hypot(goal.x - now.x, goal.y - now.y);
        fly(planHome(now, goal), {
            tilt: now.tilt,
            turn: far > 200 ? -1 : 0,
            then: () => {
                if (!home?.lane) bloom(goal);
                done(true)();
            }
        });
    }, calm() ? 0 : ROLL_UP_MS);
}

/** The same news again: she acts it out once more. */
export function hop() {
    if (el?.classList.contains('is-seated')) act();
}

/** A finger is pulling the ribbon: she holds on. Let go far away, she stays where she is and flies from there. */
export function drag(dx, dy, letGo = false) {
    if (!el || flight || !at) return;
    if (letGo) put({ ...at, x: at.x + dx, y: at.y + dy });
    el.style.translate = letGo || (!dx && !dy) ? '' : `${dx}px ${dy}px`;
}
