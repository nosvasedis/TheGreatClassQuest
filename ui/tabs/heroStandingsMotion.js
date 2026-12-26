// Hero's Challenge motion. Three rules keep it calm:
//
//   1. One entrance. The class plate settles, the curtains open, each pedestal
//      rises with its hero on it, then the rows follow. Badges, emblems and
//      pets ride along with their hero; nothing pops in on its own.
//   2. Nobody disappears. When places change, a hero is in full view all the
//      way, even from a row to the podium: the face travels while the card
//      around it changes shape.
//   3. One thing at a time. Fresh data waits for whatever is playing.
//
// Loaded with the Hero's Challenge tab (not at startup). Without it the board
// still updates, just without the motion. Entrance styles: the "Entrance"
// block at the end of styles/hero_board.css.

import { countUp, morphStandingsList, withReadyPortraits, reducedMotion } from './heroStandings.js';

const EASE_GLIDE = 'cubic-bezier(0.22, 1, 0.36, 1)';
/** Stars tick up where a hero stood for this long before anyone moves. */
const TICK_LEAD_MS = 620;
const TRAVEL_MIN_MS = 820;
const TRAVEL_MAX_MS = 1250;
/** A section making room (or closing up). */
const SHIFT_MS = 620;
/** How long an entrance runs (longest animation in hero_board.css, rounded up). */
const ENTER_MS = 1900;
const ENTER_QUICK_MS = 1150;
/** The old board melting off the new one. */
const MELT_MS = 380;
/** A breath between the entrance and the changes that follow it. */
const BREATH_MS = 350;

// --- The motion layer ---------------------------------------------------------

function layerOf(list) {
    let layer = list.querySelector(':scope > [data-hcs-fx-layer]');
    if (!layer) {
        layer = document.createElement('div');
        layer.className = 'hcs-fx-layer';
        layer.setAttribute('data-hcs-fx-layer', '');
        layer.setAttribute('aria-hidden', 'true');
        list.appendChild(layer);
    }
    return layer;
}

function lite(list) {
    return list.classList.contains('hcs-list--lite');
}

/** Places a node in the layer over a page rectangle. */
function pin(layer, node, rect) {
    const base = layer.getBoundingClientRect();
    node.style.position = 'absolute';
    node.style.left = `${rect.left - base.left}px`;
    node.style.top = `${rect.top - base.top}px`;
    node.style.width = `${rect.width}px`;
    node.style.height = `${rect.height}px`;
    node.style.margin = '0';
    layer.appendChild(node);
    return node;
}

/** A ghost goes the moment its animation is over (or dropped). */
function removeAfter(ghost, anim) {
    anim.onfinish = () => ghost.remove();
    anim.oncancel = () => ghost.remove();
}

/** The section is sliding (the news ribbon arrived): its ghosts slide with it. */
function rideAlong(node, shift) {
    if (Math.abs(shift) >= 1) node.animate([{ translate: `0 ${shift.toFixed(1)}px` }, { translate: '0 0' }], { duration: SHIFT_MS, easing: EASE_GLIDE });
}

/** Where a rectangle measured before that slide lies once it is over. */
function inFrame(r, shift) {
    return new DOMRect(r.left, r.top - shift, r.width, r.height);
}

function centre(rect) {
    return { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 };
}

function visible(rect) {
    return rect && rect.width > 0 && rect.height > 0;
}

// --- Sparkles ------------------------------------------------------------------

const rand = (a, b) => a + Math.random() * (b - a);

/**
 * A puff of particles from a page point. shape: star | dot | ring. rise lifts them, fall drops them, spread is how far they fly.
 */
function sparkle(list, x, y, {
    count = 10, colors = ['#fde047'], shape = 'star', spread = 36, rise = 0, fall = 0,
    duration = 900, delay = 0, size = 9
} = {}) {
    if (lite(list)) count = Math.min(count, 3);
    if (count <= 0) return;
    const layer = layerOf(list);
    const base = layer.getBoundingClientRect();
    for (let i = 0; i < count; i++) {
        const p = document.createElement('i');
        p.className = `hcs-fx-p hcs-fx-p--${shape}`;
        const s = shape === 'ring' ? size : size * rand(0.55, 1.1);
        p.style.left = `${x - base.left}px`;
        p.style.top = `${y - base.top}px`;
        p.style.width = `${s}px`;
        p.style.height = `${s}px`;
        p.style.setProperty('--c', colors[i % colors.length]);
        layer.appendChild(p);
        const angle = (Math.PI * 2 * i) / count + rand(-0.3, 0.3);
        const dist = shape === 'ring' ? 0 : spread * rand(0.55, 1.05);
        const dx = Math.cos(angle) * dist;
        const dy = Math.sin(angle) * dist - rise + fall;
        const spin = shape === 'star' ? rand(-160, 160) : 0;
        const frames = shape === 'ring'
            ? [
                { opacity: 0.95, scale: '0.2' },
                { opacity: 0, scale: String(spread / Math.max(1, size) * 2) }
            ]
            : [
                { opacity: 0, translate: '0 0', scale: '0.2', rotate: '0deg' },
                { opacity: 1, offset: 0.18, scale: '1' },
                { opacity: 1, offset: 0.6 },
                { opacity: 0, translate: `${dx.toFixed(1)}px ${dy.toFixed(1)}px`, scale: '0.4', rotate: `${spin.toFixed(0)}deg` }
            ];
        const anim = p.animate(frames, {
            duration: duration * rand(0.8, 1.15),
            delay: delay + (shape === 'ring' ? 0 : rand(0, 90)),
            easing: 'cubic-bezier(0.2, 0.7, 0.3, 1)',
            fill: 'both'
        });
        anim.onfinish = () => p.remove();
        anim.oncancel = () => p.remove();
    }
}

// --- Badges ----------------------------------------------------------------------
//
// A badge that is earned while the board is up settles into place; the crown
// drops from above and a guild medal swings. Only the honours throw sparkles,
// so a busy update stays readable. A badge that is lost fades on a ghost of
// the old badge where it stood.

const GOLD = ['#fde047', '#f59e0b', '#fff7c2'];

const ARRIVE = {
    settle: [
        { opacity: 0, translate: '0 6px', scale: '0.86' },
        { opacity: 1, translate: '0 0', scale: '1' }
    ],
    drop: [
        { opacity: 0, translate: '0 -26px', rotate: '-14deg' },
        { opacity: 1, translate: '0 2px', rotate: '4deg', offset: 0.62 },
        { opacity: 1, translate: '0 0', rotate: '0deg' }
    ],
    swing: [
        { opacity: 0, translate: '0 -8px', rotate: '-22deg', transformOrigin: '50% 0' },
        { opacity: 1, translate: '0 0', rotate: '9deg', offset: 0.5, transformOrigin: '50% 0' },
        { opacity: 1, translate: '0 0', rotate: '-3deg', offset: 0.76, transformOrigin: '50% 0' },
        { opacity: 1, translate: '0 0', rotate: '0deg', transformOrigin: '50% 0' }
    ]
};

const LEAVE = {
    fade: [
        { opacity: 1, scale: '1' },
        { opacity: 0, scale: '0.85' }
    ],
    rise: [
        { opacity: 1, translate: '0 0', rotate: '0deg' },
        { opacity: 0, translate: '0 -18px', rotate: '-8deg' }
    ]
};

function toneColors(el, fallback) {
    try {
        const cs = getComputedStyle(el);
        const t = cs.getPropertyValue('--t').trim() || cs.getPropertyValue('--badge').trim();
        return t ? [t, '#ffffff', t] : fallback;
    } catch {
        return fallback;
    }
}

/** kind → { arrive, ms, leave, fx(list, rect, el) }. fx throws the sparkles on arrival. */
const BADGES = {
    crown: { arrive: 'drop', ms: 820, leave: 'rise', fx: (list, r) => sparkle(list, centre(r).x, centre(r).y, { count: 10, colors: GOLD, spread: 44, delay: 380 }) },
    prodigy: { arrive: 'settle', ms: 620, fx: (list, r) => sparkle(list, centre(r).x, centre(r).y, { count: 9, colors: GOLD, spread: 38 }) },
    'rising-star': { arrive: 'settle', ms: 620, fx: (list, r) => sparkle(list, centre(r).x, centre(r).y, { count: 9, colors: ['#fde047', '#c4b5fd', '#fff7c2'], spread: 36 }) },
    'shared-crown': { arrive: 'settle', ms: 620, fx: (list, r) => sparkle(list, centre(r).x, centre(r).y, { count: 12, colors: GOLD, spread: Math.min(120, r.width / 2) }) },
    legend: { arrive: 'settle', ms: 620, fx: (list, r) => sparkle(list, centre(r).x, centre(r).y, { count: 8, colors: GOLD, spread: 32 }) },
    champion: { arrive: 'settle', ms: 620, fx: (list, r, el) => sparkle(list, centre(r).x, centre(r).y, { count: 7, colors: toneColors(el, ['#a78bfa', '#ffffff']), shape: 'dot', spread: 30, size: 6 }) },
    'top-hero': { arrive: 'swing', ms: 900 }
};
const DEFAULT_BADGE = { arrive: 'settle', ms: 520 };

function badgeSpec(kind) {
    return BADGES[kind] || DEFAULT_BADGE;
}

/** A badge arrives where it stands now. */
function badgeArrive(list, el, delay = 0) {
    const spec = badgeSpec(el.dataset.hcsBadge);
    el.animate(ARRIVE[spec.arrive], { duration: spec.ms, delay, easing: EASE_GLIDE, fill: 'backwards' }).id = 'hcs-badge';
    if (!spec.fx) return;
    setTimeout(() => {
        if (!el.isConnected) return;
        const r = el.getBoundingClientRect();
        if (visible(r)) spec.fx(list, r, el);
    }, delay + 80);
}

/** A badge that is gone: a ghost of it fades where it stood. */
function badgeLeave(list, oldEl, rect, shift = 0) {
    if (!visible(rect)) return;
    const ghost = oldEl.cloneNode(true);
    ghost.removeAttribute('data-tip');
    ghost.classList.add('hcs-fx-ghost');
    const box = document.createElement('div');
    ghost.style.margin = '0';
    ghost.style.position = 'static';
    box.appendChild(ghost);
    pin(layerOf(list), box, inFrame(rect, shift));
    rideAlong(box, shift);
    removeAfter(box, ghost.animate(LEAVE[badgeSpec(oldEl.dataset.hcsBadge).leave || 'fade'], { duration: 420, easing: 'ease-in', fill: 'forwards' }));
}

// --- Measuring the board -------------------------------------------------------

function moverKind(el) {
    return el.classList.contains('hcs-figure') ? 'figure' : 'row';
}

function portraitOf(el) {
    return el.querySelector(':scope > .hcs-figure__portrait, :scope > .hcs-row__portrait');
}

function ownerOf(badge) {
    const mover = badge.closest('[data-hcs-mover]');
    if (mover) return `id:${mover.dataset.hcsId}`;
    const section = badge.closest('[data-hcs-section]');
    return section ? `s:${section.dataset.hcsSection}` : 'list';
}


const METAL_VARS = ['--metal-1', '--metal-2', '--metal-3', '--metal-glow'];

function measure(list) {
    const sections = new Map();
    const movers = new Map();
    const badges = new Map();
    const pedestals = new Map();
    const texts = new Map();
    list.querySelectorAll('[data-hcs-section]').forEach((sectionEl) => {
        const sid = sectionEl.dataset.hcsSection;
        sections.set(sid, { el: sectionEl, rect: sectionEl.getBoundingClientRect() });
        if (sectionEl.classList.contains('hcs-section--sealed')) return;
        sectionEl.querySelectorAll('[data-hcs-mover]').forEach((el) => {
            const rect = el.getBoundingClientRect();
            if (!visible(rect)) return;
            const portrait = portraitOf(el);
            const spot = el.closest('.hcs-spot');
            const metal = spot ? getComputedStyle(spot) : null;
            movers.set(`${sid}|${el.dataset.hcsId}`, {
                el,
                rect,
                kind: moverKind(el),
                slot: Number(el.dataset.hcsSlot),
                portraitRect: portrait ? portrait.getBoundingClientRect() : rect,
                count: el.querySelector('[data-hcs-count]')?.dataset.to,
                rank: el.querySelector('[data-hcs-rank]')?.textContent,
                metal: metal ? METAL_VARS.map((v) => [v, metal.getPropertyValue(v)]) : []
            });
        });
        sectionEl.querySelectorAll('[data-hcs-badge]').forEach((el) => {
            const rect = el.getBoundingClientRect();
            if (visible(rect)) badges.set(`${sid}|${ownerOf(el)}|${el.dataset.hcsBadge}`, { el, rect });
        });
        sectionEl.querySelectorAll('[data-hcs-key] > .hcs-pedestal').forEach((el) => {
            const rect = el.getBoundingClientRect();
            if (visible(rect)) pedestals.set(`${sid}|${el.parentElement.dataset.hcsKey}`, { el, rect });
        });
        // Words on the plate that may read differently after an update.
        sectionEl.querySelectorAll('.hcs-section__leader-copy, .hcs-section__facts > *').forEach((el, i) => {
            texts.set(`${sid}|${i}`, { el, text: el.textContent });
        });
    });
    return { sections, movers, badges, pedestals, texts };
}

// --- Travelling -------------------------------------------------------------------

/** 0 → 1: leaves gently, lands long and soft. */
function easeTravel(p) {
    return 1 - Math.pow(1 - Math.pow(p, 1.7), 3);
}

/**
 * The path from an old place to the new one, sampled so speed and curve stay
 * smooth all the way: (dx, dy, from) is where and how large it starts, arc
 * lifts the middle of the path, swell grows it a touch on the way.
 */
function travelFrames(dx, dy, { from = 1, to = null, arc = 0, swell = 0, opacity = null } = {}) {
    const steps = 26;
    return Array.from({ length: steps + 1 }, (_, i) => {
        const p = i / steps;
        const t = easeTravel(p);
        const left = to ? t : 1 - t;
        const bow = Math.sin(Math.PI * t);
        const dir = to ? -1 : 1;
        const size = (to ? 1 + (to - 1) * t : 1 + (from - 1) * left) + swell * bow;
        const frame = {
            transform: `translate(${(dir * dx * left).toFixed(2)}px, ${(dir * dy * left - arc * bow).toFixed(2)}px) scale(${size.toFixed(4)})`
        };
        if (opacity) frame.opacity = opacity(p).toFixed(3);
        return frame;
    });
}

/** Turns and grows around its portrait, so faces line up. */
function anchorAt(el, elRect, portraitRect) {
    const c = centre(portraitRect);
    el.style.transformOrigin = `${(c.x - elRect.left).toFixed(1)}px ${(c.y - elRect.top).toFixed(1)}px`;
}

const ramp = (a, b) => (p) => Math.max(0, Math.min(1, (p - a) / (b - a)));

function moveClass(el, climb, ms) {
    const cls = climb ? 'hcs-fx-climb' : 'hcs-fx-fall';
    el.classList.add(cls);
    setTimeout(() => el.classList.remove(cls), ms);
}

/** Same shape, new place: the whole card glides there. */
function glide(el, was, now, dx, dy, { climb, moved, delay, duration }) {
    // A podium figure may also change size (gold's portrait is larger).
    const from = now.kind === 'figure' ? was.portraitRect.width / Math.max(1, now.portraitRect.width) : 1;
    if (now.kind === 'figure') anchorAt(el, now.rect, now.portraitRect);
    const anim = el.animate(travelFrames(dx, dy, { from, arc: moved && now.kind === 'figure' ? (climb ? 24 : -16) : 0, swell: moved && climb ? 0.03 : 0 }), {
        duration, delay, fill: 'backwards'
    });
    anim.id = 'hcs-flip';
    const done = () => { el.style.transformOrigin = ''; };
    anim.onfinish = done;
    anim.oncancel = done;
    if (moved) moveClass(el, climb, delay + duration);
}

/**
 * A hero changes shape (podium figure ↔ row). Three things travel together
 * along one path: the face, solid the whole way; the old card, dissolving as
 * it leaves; and the new card, forming around the face before it lands.
 */
function changeShape(list, stood, now, { climb, delay, duration, stars, shift = 0 }) {
    const { el } = now;
    const portrait = portraitOf(el);
    if (!portrait || !visible(now.portraitRect) || !visible(stood.portraitRect)) return;
    const was = { ...stood, rect: inFrame(stood.rect, shift), portraitRect: inFrame(stood.portraitRect, shift) };
    const layer = layerOf(list);
    const a = centre(was.portraitRect);
    const b = centre(now.portraitRect);
    const dx = a.x - b.x;
    const dy = a.y - b.y;
    const size = was.portraitRect.width / Math.max(1, now.portraitRect.width);
    const arc = climb ? Math.min(60, 18 + Math.abs(dy) * 0.08) : 10;
    const timing = { duration, delay, fill: 'both' };

    // The old card, from the place it stood.
    const old = document.createElement('div');
    old.className = `hcs-fx-card ${was.kind === 'row' ? 'hcs-fx-card--row' : ''}`;
    was.metal.forEach(([name, value]) => old.style.setProperty(name, value));
    const body = was.el.cloneNode(true);
    body.style.transform = '';
    const oldFace = portraitOf(body);
    if (oldFace) oldFace.style.visibility = 'hidden';
    old.appendChild(body);
    pin(layer, old, was.rect);
    rideAlong(old, shift);
    removeAfter(old, old.animate(travelFrames(dx, dy, { to: 1, arc, opacity: (p) => 1 - ramp(0.06, 0.42)(p) }), timing));
    if (stars) {
        const c = body.querySelector('[data-hcs-count]');
        if (c) countUp(c, stars.from, stars.to, TICK_LEAD_MS);
    }

    // The face.
    const flyer = document.createElement('div');
    flyer.className = 'hcs-fx-face';
    const spot = el.closest('.hcs-spot');
    const metal = spot ? getComputedStyle(spot) : null;
    (metal ? METAL_VARS.map((v) => [v, metal.getPropertyValue(v)]) : was.metal).forEach(([name, value]) => flyer.style.setProperty(name, value));
    const face = portrait.cloneNode(true);
    face.querySelectorAll('[title]').forEach((n) => n.removeAttribute('title'));
    flyer.appendChild(face);
    pin(layer, flyer, now.portraitRect);
    rideAlong(flyer, shift);
    const flight = flyer.animate(travelFrames(dx, dy, { from: size, arc, swell: climb ? 0.08 : 0 }), timing);

    // The new card, forming around it.
    if (now.kind === 'figure') anchorAt(el, now.rect, now.portraitRect);
    const forming = el.animate(travelFrames(dx, dy, { from: now.kind === 'figure' ? size : 1, arc, opacity: ramp(0.34, 0.74) }), { ...timing, fill: 'backwards' });
    forming.id = 'hcs-flip';
    moveClass(el, climb, delay + duration);

    const land = () => {
        flyer.remove();
        el.style.transformOrigin = '';
    };
    flight.oncancel = land;
    flight.onfinish = () => {
        land();
        if (!climb || !el.isConnected) return;
        const r = portrait.getBoundingClientRect();
        sparkle(list, centre(r).x, centre(r).y, { count: 12, colors: GOLD, spread: r.width * 0.85 });
        sparkle(list, centre(r).x, centre(r).y, { count: 1, shape: 'ring', colors: ['#fde68a'], size: 18, spread: r.width * 0.75, duration: 760 });
    };
    // A little trail of light behind a climber.
    if (climb && !lite(list)) {
        [0.3, 0.42, 0.54, 0.66].forEach((t) => setTimeout(() => {
            if (!flyer.isConnected) return;
            const r = flyer.getBoundingClientRect();
            sparkle(list, centre(r).x, centre(r).y, { count: 2, colors: GOLD, shape: 'dot', spread: 12, fall: 12, duration: 720, size: 5 });
        }, delay + duration * t));
    }
}

/** A hero who left the board: the card fades where it stood. */
function fadeAway(list, was, shift = 0) {
    const ghost = document.createElement('div');
    ghost.className = 'hcs-fx-card';
    was.metal.forEach(([name, value]) => ghost.style.setProperty(name, value));
    ghost.appendChild(was.el.cloneNode(true));
    pin(layerOf(list), ghost, inFrame(was.rect, shift));
    rideAlong(ghost, shift);
    removeAfter(ghost, ghost.animate([{ opacity: 1, transform: 'none' }, { opacity: 0, transform: 'translateY(10px)' }], { duration: 420, easing: 'ease-in', fill: 'forwards' }));
}

// --- Taking turns ------------------------------------------------------------------

function holdShow(list, ms) {
    list.__hcsShowUntil = Math.max(list.__hcsShowUntil || 0, performance.now() + ms);
}

/** Keeps the newest board waiting until whatever is playing has finished. */
function queueUpdate(list, html) {
    list.__hcsPending = html;
    clearTimeout(list.__hcsPendingTimer);
    list.__hcsPendingTimer = setTimeout(() => {
        const next = list.__hcsPending;
        list.__hcsPending = null;
        if (next && list.isConnected) updateStandings(list, next);
    }, Math.max(0, (list.__hcsShowUntil || 0) - performance.now()) + 30);
}

// --- Live updates ----------------------------------------------------------------

/**
 * Same board, fresh data: the markup is laid over the board in place. Stars
 * tick up where the heroes stand, then everyone who moved travels to the new
 * place together, and badges that were earned settle in as they land.
 */
export function updateStandings(list, html) {
    if (!list) return;
    const ready = withReadyPortraits(html);
    if (reducedMotion()) {
        morphStandingsList(list, ready);
        return;
    }
    if ((list.__hcsShowUntil || 0) > performance.now()) {
        queueUpdate(list, html);
        return;
    }

    const before = measure(list);
    morphStandingsList(list, ready);
    const after = measure(list);

    // A section pushed down or up (the news ribbon arriving) slides as one.
    const shift = new Map();
    after.sections.forEach((now, sid) => {
        const was = before.sections.get(sid);
        const dy = was ? was.rect.top - now.rect.top : 0;
        shift.set(sid, dy);
        if (Math.abs(dy) >= 1) {
            now.el.animate([{ transform: `translateY(${dy.toFixed(1)}px)` }, { transform: 'none' }], { duration: SHIFT_MS, easing: EASE_GLIDE }).id = 'hcs-flip';
        }
    });
    const delta = (sid, was, now) => {
        const a = centre(was);
        const b = centre(now);
        return { dx: a.x - b.x, dy: a.y - b.y - (shift.get(sid) || 0) };
    };
    const sectionOf = (key) => key.slice(0, key.lastIndexOf('|'));

    // Who goes where, and how far: everyone leaves and lands together.
    const trips = [];
    let far = 0;
    let ticking = false;
    after.movers.forEach((now, key) => {
        const was = before.movers.get(key);
        const trip = { key, was, now, type: 'new', dx: 0, dy: 0 };
        if (was) {
            Object.assign(trip, delta(sectionOf(key), was.rect, now.rect));
            const reshaped = was.kind !== now.kind;
            if (now.kind === 'figure' && !reshaped) Object.assign(trip, delta(sectionOf(key), was.portraitRect, now.portraitRect));
            const dist = Math.hypot(trip.dx, trip.dy);
            trip.type = reshaped ? 'reshape' : dist >= 1 ? 'glide' : 'still';
            if (trip.type !== 'still') far = Math.max(far, dist);
            trip.moved = now.slot !== was.slot;
            trip.climb = now.slot < was.slot;
            if (was.count !== undefined && was.count !== now.count) {
                trip.stars = { from: Number(was.count), to: Number(now.count) };
                ticking = true;
            }
        }
        trips.push(trip);
    });
    const travels = far > 0;
    const lead = travels && ticking ? TICK_LEAD_MS : 0;
    const duration = Math.round(Math.min(TRAVEL_MAX_MS, TRAVEL_MIN_MS + far * 0.7));
    const landing = travels ? lead + duration : 0;
    let end = Math.max(landing, ticking ? 900 : 0);

    const tripOf = new Map();
    trips.forEach((trip) => {
        const { key, was, now, type, climb, moved, stars } = trip;
        const { el } = now;
        tripOf.set(key, trip);
        if (type === 'new') {
            el.animate([
                { opacity: 0, transform: 'translateY(18px)' },
                { opacity: 1, transform: 'none' }
            ], { duration: 620, delay: travels ? lead + duration * 0.45 : 0, easing: EASE_GLIDE, fill: 'backwards' }).id = 'hcs-flip';
            end = Math.max(end, 620);
            return;
        }
        if (type === 'reshape') {
            changeShape(list, was, now, { climb, delay: lead, duration, stars, shift: shift.get(sectionOf(key)) });
            return;
        }
        if (stars) {
            const c = el.querySelector('[data-hcs-count]');
            const box = c?.closest('.hcs-figure__stars, .hcs-row__stars');
            if (c) countUp(c, stars.from, stars.to, 800);
            box?.classList.add('hcs-ticking');
            setTimeout(() => box?.classList.remove('hcs-ticking'), 1000);
        }
        if (type === 'glide') glide(el, was, now, trip.dx, trip.dy, { climb, moved, delay: lead, duration });
        if (moved && climb) {
            setTimeout(() => {
                el.classList.add('hcs-landed');
                setTimeout(() => el.classList.remove('hcs-landed'), 1300);
            }, landing - 120);
        }
        // The place number turns over halfway there.
        const num = el.querySelector('[data-hcs-rank]');
        if (num && was.rank && was.rank !== now.rank) {
            num.textContent = was.rank;
            setTimeout(() => {
                num.textContent = now.rank;
                num.animate([{ opacity: 0, translate: '0 5px' }, { opacity: 1, translate: '0 0' }], { duration: 320, easing: EASE_GLIDE });
            }, lead + duration * 0.45);
        }
    });

    before.movers.forEach((was, key) => {
        if (!after.movers.has(key)) fadeAway(list, was, shift.get(sectionOf(key)));
    });

    // Pedestals slide to their new places, rise when new, fade when gone.
    after.pedestals.forEach((now, key) => {
        const was = before.pedestals.get(key);
        if (!was) {
            now.el.animate([
                { opacity: 0, transform: 'translateY(26px)' },
                { opacity: 1, transform: 'none' }
            ], { duration: 700, delay: lead, easing: EASE_GLIDE, fill: 'backwards' }).id = 'hcs-flip';
            return;
        }
        const { dx, dy } = delta(sectionOf(key), was.rect, now.rect);
        const sx = was.rect.width / Math.max(1, now.rect.width);
        if (Math.abs(dx) < 1 && Math.abs(dy) < 1 && Math.abs(sx - 1) < 0.01) return;
        now.el.animate([
            { transform: `translate(${dx.toFixed(1)}px, ${dy.toFixed(1)}px) scaleX(${sx.toFixed(3)})` },
            { transform: 'none' }
        ], { duration, delay: lead, easing: EASE_GLIDE, fill: 'backwards' }).id = 'hcs-flip';
    });

    // The plate's words change softly.
    after.texts.forEach((now, key) => {
        const was = before.texts.get(key);
        if (was && was.text !== now.text) now.el.animate([{ opacity: 0.15 }, { opacity: 1 }], { duration: 520, easing: 'ease-out' });
    });

    // Badges: new ones settle in as their hero lands, old ones fade.
    let arriving = 0;
    after.badges.forEach((now, key) => {
        const [sid, owner, kind] = key.split('|');
        const trip = owner.startsWith('id:') ? tripOf.get(`${sid}|${owner.slice(3)}`) : null;
        const was = before.badges.get(key);
        if (!was) {
            // A new card, or one that changed shape, brings its small marks along.
            if (trip?.type === 'new' || (trip?.type === 'reshape' && !BADGES[kind])) return;
            const wait = kind === 'gain' ? 80 : (trip && trip.type !== 'still') || !trip ? landing * 0.92 : 0;
            const delay = Math.round(wait + (kind === 'gain' ? 0 : Math.min(arriving++, 6) * 90));
            badgeArrive(list, now.el, delay);
            end = Math.max(end, delay + 700);
            return;
        }
        if (trip && trip.type !== 'glide' && trip.type !== 'still') return;
        // Slide along with neighbours that came or went (relative to the hero).
        const { dx, dy } = delta(sid, was.rect, now.rect);
        const ox = dx - (trip?.dx || 0);
        const oy = dy - (trip?.dy || 0);
        if (Math.hypot(ox, oy) < 1 || Math.hypot(ox, oy) > 160) return;
        now.el.animate([
            { translate: `${ox.toFixed(1)}px ${oy.toFixed(1)}px` },
            { translate: '0 0' }
        ], { duration: 520, easing: EASE_GLIDE, composite: 'add' }).id = 'hcs-flip';
    });
    before.badges.forEach((was, key) => {
        if (after.badges.has(key)) return;
        const [sid, owner] = key.split('|');
        const trip = owner.startsWith('id:') ? tripOf.get(`${sid}|${owner.slice(3)}`) : { type: 'still' };
        // A hero who changed shape or left takes their old badges along.
        if (trip && (trip.type === 'glide' || trip.type === 'still')) badgeLeave(list, was.el, was.rect, shift.get(sid));
    });

    if (end > 0) holdShow(list, end + 60);
}

// --- The entrance ------------------------------------------------------------------

/**
 * The board as it stood at the last look, ready to be drawn first: badges
 * earned since then are taken off, so they arrive with everything else.
 */
export function earlierBoardHtml(html, sections) {
    const tpl = document.createElement('template');
    tpl.innerHTML = html;
    sections.forEach((section) => {
        const sectionEl = tpl.content.querySelector(`[data-hcs-section="${CSS.escape(section.id)}"]`);
        section.entries.forEach((e) => (e.newBadges || []).forEach((kind) => {
            sectionEl?.querySelectorAll(`[data-hcs-id="${CSS.escape(e.id)}"] [data-hcs-badge="${CSS.escape(kind)}"]`).forEach((b) => b.remove());
        }));
    });
    return tpl.innerHTML;
}

function enterSection(list, sectionEl, ms) {
    sectionEl.classList.add('hcs-section--enter');
    holdShow(list, ms);
    setTimeout(() => sectionEl.classList.remove('hcs-section--enter'), ms);
}

/**
 * Raises the curtain on a board that was just drawn (it waits unseen under
 * .hcs-list--away). quick: the shorter version for switching boards. next: a
 * newer board to change to once everyone is in place. still: the same classes in
 * another order, so nobody makes an entrance; the old page just melts away.
 * Only what is on screen makes an entrance: classes further down simply stand
 * there, complete, when they are scrolled to.
 */
export function enterStandings(list, { quick = false, next = '', still = false } = {}) {
    restStandings(list);
    list.classList.toggle('hcs-list--quick', quick);
    list.classList.remove('hcs-list--away');
    if (reducedMotion()) {
        if (next) updateStandings(list, next);
        if (!quick) list.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 240, easing: 'ease-out' });
        return;
    }
    const ms = quick ? ENTER_QUICK_MS : ENTER_MS;
    if (still) holdShow(list, ms);
    else [...list.children].forEach((el) => {
        if (el.hasAttribute('data-hcs-fx-layer')) return;
        if (el.getBoundingClientRect().top < window.innerHeight) enterSection(list, el, ms);
    });
    if (next) {
        holdShow(list, ms + BREATH_MS);
        queueUpdate(list, next);
    }
}

/**
 * What is on screen now, with the place of every part, ready to melt away.
 * copy: the real cards stay in use (the same classes in another order), so a
 * light copy melts instead. Cards below the screen are left out.
 */
export function liftBoard(list, { copy = false } = {}) {
    return [...list.children]
        .filter((el) => !el.hasAttribute('data-hcs-fx-layer'))
        .map((el) => ({ el, rect: el.getBoundingClientRect() }))
        .filter(({ rect }) => rect.height && rect.bottom > 0 && rect.top < window.innerHeight)
        .map(({ el, rect }) => {
            const old = copy ? el.cloneNode(true) : el;
            const below = [...el.querySelectorAll('.hcs-row')].map((row) => row.getBoundingClientRect().top > window.innerHeight);
            const rows = [...old.querySelectorAll('.hcs-row')];
            return { el: old, rect, drop: rows.filter((_, i) => below[i]) };
        });
}

/**
 * Another board took over: the old one lies on top of it for a moment, exactly
 * where it stood, and melts away. Call after enterStandings. The browser first
 * gets two frames to paint the new board underneath, so the melt runs evenly.
 * still: the new board has no entrance of its own, so it fades in meanwhile and
 * never shows between the old cards.
 */
export function meltBoard(list, lifted, { still = false } = {}) {
    const layer = layerOf(list);
    const rising = !still ? [] : [...list.children].filter((el) => el !== layer && el.getBoundingClientRect().top < window.innerHeight).map((el) => {
        // Not quite 0: an invisible board would only be painted once the fade starts.
        const fade = el.animate([{ opacity: 0.01 }, { opacity: 1 }], { duration: MELT_MS, easing: 'ease-in-out', fill: 'backwards' });
        fade.pause();
        return fade;
    });
    list.__hcsRising = rising;
    lifted.forEach(({ el, rect, drop }) => {
        drop.forEach((row) => row.remove());
        [el, ...el.querySelectorAll('*')].forEach((node) => {
            node.removeAttribute('id');
            ['section', 'mover', 'seal', 'sealed-board', 'unseal', 'reseal', 'badge', 'count'].forEach((name) => node.removeAttribute(`data-hcs-${name}`));
        });
        el.classList.add('hcs-fx-ghost');
        el.inert = true;
        pin(layer, el, rect);
    });
    const melt = () => {
        if (list.__hcsRising === rising) rising.forEach((fade) => fade.play());
        lifted.forEach(({ el }) => {
            if (el.isConnected) removeAfter(el, el.animate([{ opacity: 1 }, { opacity: 0 }], { duration: MELT_MS, easing: 'ease-in-out', fill: 'forwards' }));
        });
    };
    requestAnimationFrame(() => requestAnimationFrame(melt));
}

/** Everything stops: the tab was left, or the board is about to be redrawn. */
export function restStandings(list) {
    if (!list) return;
    clearTimeout(list.__hcsPendingTimer);
    list.__hcsPending = null;
    list.__hcsShowUntil = 0;
    list.querySelector(':scope > [data-hcs-fx-layer]')?.remove();
    list.__hcsRising?.forEach((fade) => fade.cancel());
    list.__hcsRising = null;
    list.querySelectorAll('.hcs-section--enter').forEach((el) => el.classList.remove('hcs-section--enter'));
}
