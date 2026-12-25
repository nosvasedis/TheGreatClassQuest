// The Hero of the Day stage: one night on the hill. Everything that moves by itself (lanterns, crown, beam)
// is placed here once per frame from one clock, so the show can be skipped to any moment without a jump;
// everything that simply turns on (the sunrise, the ribbon, the story) is a class on the stage and a CSS transition.

import '../../styles/hero_dawn.css';
import { ACTS, BAR, CALM, DROP, FINALE, RISE, buildShowPlan, chooseAct, smooth, stopAt, turnAt } from './plan.mjs';
import { LANTERN, callingNames, gatherAround, hangLanterns, isTall, ringPose } from './layout.mjs';
import { escapeHtml, heroFaceHtml } from './face.mjs';
import { createSparks } from './sparks.js';
import { openDawnSound } from './sound.js';

const ART = 'assets/hero/dawn';
const CROWN_FRAMES = 12;
const SKIP_LEAD = 0.5;
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const lerp = (a, b, k) => a + (b - a) * k;
/** Goes a little past its goal and settles. */
const landing = (x) => { const t = clamp(x) - 1; return 1 + 2.2 * t ** 3 + 1.2 * t ** 2; };

const pictures = (season) => [`hill-${season}-night`, `hill-${season}-dawn`, 'lantern', 'medal', 'crown'].map((name) => `${ART}/${name}.webp`)
    .concat('assets/ceremony/art/laurel-gold.webp', 'assets/ceremony/art/light-rays-gold.webp', 'assets/home-village/cloud-1.avif', 'assets/home-village/cloud-2.avif');

const kept = new Map();
/** Fetch and decode the pictures ahead of time, so that the first frame of the show is complete. */
export function warmDawnPictures(season) {
    return Promise.all(pictures(season).map((src) => {
        if (!kept.has(src)) {
            const img = new Image();
            img.src = src;
            kept.set(src, img);
        }
        return kept.get(src).decode?.().catch(() => {});
    }));
}
export function forgetDawnPictures() { kept.clear(); }

function shellHtml(season) {
    return `
        <div class="hdd-world" aria-hidden="true">
            <div class="hdd-night"><canvas class="hdd-stars"></canvas><i class="hdd-moon"></i></div>
            <div class="hdd-day"></div>
            <div class="hdd-sun"><i class="hdd-sun__glow"></i><i class="hdd-sun__disc"></i></div>
            <img class="hdd-cloud hdd-cloud--a" src="assets/home-village/cloud-1.avif" alt=""><img class="hdd-cloud hdd-cloud--b" src="assets/home-village/cloud-2.avif" alt="">
            <div class="hdd-hill"><img src="${ART}/hill-${season}-night.webp" alt=""><img class="hdd-hill__dawn" src="${ART}/hill-${season}-dawn.webp" alt=""></div>
            <i class="hdd-seam"></i>
        </div>
        <div class="hdd-dark" aria-hidden="true"></div>
        <div class="hdd-beam" aria-hidden="true"></div>
        <div class="hdd-lanterns" aria-hidden="true"></div>
        <canvas class="hdd-sparks" aria-hidden="true"></canvas>
        <div class="hdd-hero">
            <img class="hdd-rays" src="assets/ceremony/art/light-rays-gold.webp" alt="" aria-hidden="true">
            <i class="hdd-burst" aria-hidden="true"></i>
            <div class="hdd-medal"><div class="hdd-medal__face"></div><img class="hdd-medal__sun" src="${ART}/medal.webp" alt=""><img class="hdd-medal__laurel" src="assets/ceremony/art/laurel-gold.webp" alt=""></div>
        </div>
        <div class="hdd-crown" aria-hidden="true"><i class="hdd-crown__halo"></i><div class="hdd-crown__clip"><img src="${ART}/crown.webp" alt=""></div></div>
        <p class="hdd-title">Hero of the Day</p>
        <p class="hdd-caption" aria-live="polite"><span></span></p>`;
}

const lanternHtml = (hero, name) => `
    <i class="hdd-lantern__glow"></i>
    <span class="hdd-lantern__glass">${heroFaceHtml(hero)}<i class="hdd-lantern__shade"></i></span>
    <img class="hdd-lantern__frame" src="${ART}/lantern.webp" alt="">
    <b class="hdd-lantern__name"><span>${escapeHtml(name)}</span></b>`;

function paintStars(canvas, w, h) {
    canvas.width = w; canvas.height = h;
    const g = canvas.getContext('2d');
    const count = Math.round((w * h) / 5200);
    for (let i = 0; i < count; i += 1) {
        const x = Math.random() * w;
        const y = Math.random() ** 1.5 * h * 0.85;
        const r = 0.5 + Math.random() ** 4 * 1.9;
        const light = g.createRadialGradient(x, y, 0, x, y, r * 2.6);
        light.addColorStop(0, `rgba(255,252,235,${0.5 + Math.random() * 0.5})`);
        light.addColorStop(0.35, 'rgba(214,224,255,.35)');
        light.addColorStop(1, 'rgba(190,205,255,0)');
        g.fillStyle = light;
        g.fillRect(x - r * 3, y - r * 3, r * 6, r * 6);
    }
}

/**
 * Raises the curtain. `modal` holds an empty .hdd-stage, the skip button and the Huzzah button.
 * @param {{ modal: HTMLElement, heroes: Array<{id,name,avatar}>, season: string, drift: string, previousAct?: string,
 *           act?: string, long?: boolean, calm?: boolean, lite?: boolean, muted?: boolean, storyOf: (id: string) => string,
 *           onCrowned?: () => void }} options
 */
export function openDawnStage({ modal, heroes, season, drift, previousAct = null, act: wantedAct = null, long = null, calm = false, lite = false, muted = false, storyOf, onCrowned }) {
    const stage = modal.querySelector('.hdd-stage');
    const names = callingNames(heroes);
    const act = calm ? 'calm' : ACTS.includes(wantedAct) && heroes.length > (wantedAct === 'carousel' ? 3 : 1) ? wantedAct : chooseAct(heroes.length, previousAct);
    const order = heroes.map((h) => h.id).sort(() => Math.random() - 0.5);
    stage.innerHTML = shellHtml(season);
    const $ = (selector) => stage.querySelector(selector);
    const layer = $('.hdd-lanterns');
    const byId = new Map(heroes.map((h) => [h.id, h]));
    const lanterns = order.map((id, i) => {
        const el = document.createElement('div');
        el.className = 'hdd-lantern';
        el.innerHTML = lanternHtml(byId.get(id), names[id]);
        layer.append(el);
        return { id, i, el, glow: el.querySelector('.hdd-lantern__glow'), shade: el.querySelector('.hdd-lantern__shade'), label: el.querySelector('.hdd-lantern__name'), phase: Math.random() * 6.28, now: null, depth: -1 };
    });
    const crownEl = $('.hdd-crown');
    const strip = $('.hdd-crown__clip img');
    const beamEl = $('.hdd-beam');
    const caption = $('.hdd-caption span');
    const sparks = createSparks($('.hdd-sparks'), { drift, lite });
    const sound = openDawnSound({ act, muted });

    let w = 0;
    let h = 0;
    let slots = [];
    let sides = [];
    let medal = null;
    // Lanterns and crown are laid out at the largest size they will be seen, then only made smaller: always sharp.
    let unit = 1;
    let crownUnit = 1;
    let nameRoom = LANTERN.w * 1.12;
    let plan = null;
    let hero = null;
    let closed = false;
    let frame = 0;
    const openedAt = performance.now();
    let startAt = Infinity; // the first beat of the suspense, on the page's clock
    let skipAsked = false;
    let hurry = 0; // seconds left of a quick, smooth catch-up after a skip
    let last = openedAt;
    let crownNow = null;
    let beamNow = null;
    const done = new Set();
    /** Once per show, in order, when the clock passes `at`. */
    const once = (name, when, run) => { if (when && !done.has(name)) { done.add(name); run(); } };

    function say(text) {
        if (caption.textContent === text) return;
        caption.textContent = text;
        caption.classList.remove('is-new');
        void caption.offsetWidth;
        caption.classList.add('is-new');
    }

    function fitNames() {
        lanterns.forEach(({ label }) => {
            const text = label.firstElementChild;
            text.style.fontSize = '';
            const room = nameRoom * unit;
            const wide = text.offsetWidth;
            if (wide > room) text.style.fontSize = `${Math.max(0.55, room / wide)}em`;
        });
    }

    function measure() {
        w = stage.clientWidth || innerWidth;
        h = stage.clientHeight || innerHeight;
        paintStars($('.hdd-stars'), Math.ceil(w / (lite ? 2 : 1)), Math.ceil(h / (lite ? 2 : 1)));
        sparks.resize(w, h);
        slots = hangLanterns(lanterns.length, w, h);
        const front = act === 'carousel' ? ringPose(0, lanterns.length, w, h).size : slots[0].size * 1.12;
        unit = clamp(front, 0.4, 2.4);
        nameRoom = act === 'carousel' ? LANTERN.w * 1.2 : clamp(slots[0].cell / slots[0].size * 0.97, LANTERN.w * 1.05, LANTERN.w * 1.6);
        stage.style.setProperty('--u', unit.toFixed(3));
        if (plan) sides = gatherAround(lanterns.length - 1, w, h);
        const tall = isTall(w, h);
        const size = Math.min(h * 0.62, w * (tall ? 0.94 : 0.5));
        medal = { x: w / 2, y: h * (tall ? 0.52 : 0.43), size };
        stage.style.setProperty('--medal', `${size}px`);
        stage.style.setProperty('--medal-y', `${medal.y}px`);
        crownUnit = clamp((medal.size * 0.35) / 150, 0.6, 2);
        stage.style.setProperty('--c', crownUnit.toFixed(3));
        stage.dataset.shape = tall ? 'tall' : 'wide';
    }

    const turned = (o) => (act === 'carousel' ? Math.max(0, o - 1.1) * 0.55 : 0);

    /** Where a lantern is while everybody waits, and how strongly it shines (0-1). */
    function poseBefore(one, o, t, spot) {
        const n = lanterns.length;
        let pose;
        if (act === 'carousel') {
            const position = t >= 0 && plan ? turnAt(plan.turn, Math.min(t, plan.darkAt)) : turned(o);
            pose = ringPose(one.i - position, n, w, h);
            pose.light = 0.16 + 0.84 * pose.front;
            pose.name *= clamp((pose.size - 0.5) / 0.16);
        } else {
            const slot = slots[one.i];
            pose = { x: slot.x, y: slot.y, size: slot.size, depth: 0.5, light: 0.2, name: 1 };
            if (t >= 0 && spot) {
                if (act === 'calm') pose.light = spot.to === one.id ? 1 : 0.25;
                else {
                    const reach = LANTERN.w * slot.size * (act === 'ray' ? 1.0 : 0.95);
                    const far = Math.hypot(slot.x - spot.x, slot.y - spot.y);
                    pose.light = 0.2 + 0.8 * Math.exp(-((far / reach) ** 2));
                    // Leans towards the light, a little more when it lingers.
                    const pull = (pose.light - 0.2) * (0.09 + 0.1 * spot.near);
                    pose.size *= 1 + pull;
                }
            }
        }
        // While they rise everyone shines: any of them could be the one.
        const rise = calm ? smooth(o / CALM.rise) : smooth((o - 0.1 - (one.i / n) * 0.9) / 1.35);
        const settle = t >= 0 ? smooth(t / 0.6) : 0;
        pose.light = lerp(0.92, pose.light, settle);
        if (!calm) pose.y += (1 - rise) * (h * 0.95 + one.i % 3 * 40);
        pose.x += Math.sin(o * 0.9 + one.phase) * 3.5 * (calm ? 0 : 1);
        pose.y += Math.sin(o * 1.25 + one.phase * 2) * 4 * (calm ? 0 : 1);
        pose.show = calm ? rise : clamp(rise * 3);
        pose.tilt = calm ? 0 : Math.sin(o * 1.1 + one.phase) * 1.6;
        return pose;
    }

    /** After the crowning the classmates come back, all golden, and gather around. */
    function poseAfter(one, o, f) {
        const place = one.id === hero.id ? null : sides[one.side];
        if (!place) return { x: medal.x, y: medal.y, size: 0.6, light: 0, show: 0, name: 0, tilt: 0, depth: 0 };
        const k = smooth((f - 0.35 - (one.side / lanterns.length) * 0.7) / 0.9);
        return {
            x: place.x + Math.sin(o * 0.9 + one.phase) * 2.5 * (calm ? 0 : 1),
            y: place.y + (1 - k) * h * 0.12 * (calm ? 0 : 1) + (Math.sin(o * 1.25 + one.phase * 2) * 3 - Math.max(0, Math.sin(o * 2.85 + one.phase)) * 7 * clamp(3 - f * 0.4)) * (calm ? 0 : 1),
            size: place.size, light: 0.85, show: k, name: place.size > 0.42 ? 1 : 0, tilt: calm ? 0 : Math.sin(o * 1.4 + one.phase) * 2, depth: 0.5
        };
    }

    /** What the crown (or the beam) points at, between two stops. */
    function spotAt(t) {
        const s = stopAt(plan.stops, Math.min(t, plan.darkAt));
        if (!s) return null;
        const a = slots[lanterns.findIndex((l) => l.id === s.from)];
        const b = slots[lanterns.findIndex((l) => l.id === s.to)];
        const arc = act === 'flight' ? Math.sin(s.k * Math.PI) * Math.min(60, Math.hypot(a.x - b.x, a.y - b.y) * 0.2) : 0;
        return { x: lerp(a.x, b.x, s.k), y: lerp(a.y, b.y, s.k), size: lerp(a.size, b.size, s.k), lift: arc, near: s.near, inside: s.inside, from: s.from, to: s.to };
    }

    function drawCrown(o, t, spot, dt) {
        const f = plan ? t - plan.crownAt : -99;
        const small = Math.min(1, w / 900 + 0.25);
        const perch = { x: medal.x, y: medal.y - medal.size * 0.275, size: (medal.size * 0.35) / 150 };
        let c;
        let spin = 11;
        if (f >= -DROP) {
            const k = clamp((f + DROP) / DROP);
            const fall = calm ? 1 : k * k * (1.6 - 0.6 * k);
            const bounce = f > 0 && !calm ? Math.exp(-f * 6) * Math.abs(Math.sin(f * 11)) * -16 : 0;
            c = { x: perch.x, y: lerp(-h * 0.2, perch.y, fall) + bounce + (f > 1 && !calm ? Math.sin(o * 1.3) * 1.5 : 0), size: perch.size * lerp(1.25, 1, fall), show: calm ? clamp(k) : 1, halo: f < 0 ? 1 : 0.35 };
            spin = f < 0 ? 22 : 0;
            if (f < 0 && !calm) for (let i = 0; i < 3; i += 1) sparks.trail(c.x, c.y);
        } else if (plan && t >= plan.darkAt - 0.25) {
            // Into the dark sky, out of sight.
            const k = smooth((t - plan.darkAt + 0.25) / 0.7);
            c = { ...(crownNow || perch), y: lerp(crownNow?.y ?? 0, -h * 0.25, k * 0.35), size: crownNow?.size ?? 1, show: calm ? 0 : 1 - k, halo: 1 };
        } else if (calm) {
            c = { x: w / 2, y: h * 0.15, size: 0.6, show: 0, halo: 0 };
        } else {
            const idle = { x: w / 2 + Math.sin(o * 0.8) * w * 0.05, y: slots.length ? Math.min(h * 0.24, slots[0].y - 40) + Math.sin(o * 1.7) * 8 : h * 0.2, size: 0.82 * small };
            const come = smooth((o - 1.1) / 1.2);
            c = { ...idle, y: lerp(-h * 0.2, idle.y, come), show: 1, halo: 0.9 };
            if (act === 'carousel') {
                const front = ringPose(0, lanterns.length, w, h);
                const at = { x: front.x, y: front.y - LANTERN.h * front.size * 0.5 + Math.sin(o * 2.2) * 5, size: 0.62 * front.size };
                c = { ...c, x: at.x, y: lerp(-h * 0.2, at.y, come), size: at.size };
            } else if (act === 'ray') {
                c = { ...c, y: -h * 0.2, show: 0 }; // the light looks for its hero; the crown waits behind the stars
            } else if (t >= 0 && spot) {
                const k = smooth(t / 0.45);
                const dip = spot.near * smooth(spot.inside / 0.45);
                const over = { x: spot.x, y: spot.y - LANTERN.h * spot.size * lerp(0.5, 0.36, dip) - spot.lift + Math.sin(o * 5) * 2, size: clamp(spot.size * 0.74, 0.34, 0.95) };
                c = { x: lerp(c.x, over.x, k), y: lerp(c.y, over.y, k), size: lerp(c.size, over.size, k), show: 1, halo: 1 };
                spin = lerp(16, 5, dip);
            }
            const flying = act === 'flight' && t >= 0;
            if (o > 1.2 && act !== 'ray') sparks.trail(c.x, c.y - 30 * c.size, flying ? 1 : 0.3, flying ? 34 : 150 * c.size);
        }
        const smoothK = hurry > 0 ? 1 - Math.exp(-dt * 14) : f > -DROP - 0.05 ? 1 : 1 - Math.exp(-dt * 16);
        // The fall always starts out of sight above the medal.
        if (!crownNow || f >= -DROP) crownNow = { ...c };
        else ['x', 'y', 'size'].forEach((key) => { crownNow[key] = lerp(crownNow[key], c[key], smoothK); });
        crownFrame = spin ? crownFrame + spin * dt : lerp(crownFrame, Math.round(crownFrame / CROWN_FRAMES) * CROWN_FRAMES, 1 - Math.exp(-dt * 6));
        crownEl.style.transform = `translate3d(${crownNow.x.toFixed(1)}px,${crownNow.y.toFixed(1)}px,0) scale(${(crownNow.size / crownUnit).toFixed(3)})`;
        crownEl.style.opacity = c.show.toFixed(2);
        crownEl.firstElementChild.style.opacity = c.halo.toFixed(2);
        strip.style.transform = `translate3d(${(-100 / CROWN_FRAMES) * (((Math.round(crownFrame) % CROWN_FRAMES) + CROWN_FRAMES) % CROWN_FRAMES)}%,0,0)`;
    }
    let crownFrame = 0;

    function drawBeam(o, t, spot) {
        if (act !== 'ray') return;
        const base = { x: w / 2, y: h * 1.02 };
        const aim = t >= 0 && spot ? spot : { x: w / 2 + Math.sin(o * 0.9) * w * 0.34, y: h * 0.4, near: 0 };
        const angle = Math.atan2(aim.x - base.x, base.y - aim.y);
        beamNow = beamNow === null ? angle : lerp(beamNow, angle, 0.35);
        const late = plan ? clamp(t / plan.darkAt) : 0;
        const show = plan && t > plan.darkAt - 0.1 ? 1 - smooth((t - plan.darkAt + 0.1) / 0.35) : smooth((o - 1.5) / 0.8) * (0.86 + 0.14 * (aim.near || 0));
        beamEl.style.transform = `rotate(${beamNow.toFixed(4)}rad) scaleX(${lerp(1, 0.62, late).toFixed(3)})`;
        beamEl.style.opacity = show.toFixed(2);
    }

    function draw(now) {
        if (closed) return;
        frame = requestAnimationFrame(draw);
        const dt = Math.min(0.06, (now - last) / 1000);
        last = now;
        hurry = Math.max(0, hurry - dt);
        const o = Math.max(0, (now - openedAt) / 1000);
        const t = plan ? (now - startAt) / 1000 : -1;
        const spot = plan && t >= 0 && plan.stops.length ? spotAt(t) : null;
        const f = plan ? t - plan.crownAt : -99;
        // The held breath: everything goes out, and in the dark everybody finds their new place.
        const dark = plan ? smooth((t - plan.darkAt) / 0.5) : 0;

        lanterns.forEach((one) => {
            const pose = f >= 0 ? poseAfter(one, o, f) : poseBefore(one, o, t, spot);
            if (f < 0 && dark) { pose.light *= 1 - dark; pose.show *= 1 - dark * (f > -DROP ? 1 : 0.9); }
            if (f < 0 && f > -DROP) pose.show *= clamp(-f / DROP);
            if (hurry > 0 && one.now && f < 0) { const k = 1 - Math.exp(-dt * 12); ['x', 'y', 'size', 'light', 'show'].forEach((key) => { pose[key] = lerp(one.now[key], pose[key], k); }); }
            one.now = pose;
            one.el.style.transform = `translate3d(${pose.x.toFixed(1)}px,${pose.y.toFixed(1)}px,0) rotate(${pose.tilt.toFixed(2)}deg) scale(${(pose.size / unit).toFixed(3)})`;
            one.el.style.opacity = pose.show.toFixed(2);
            one.glow.style.opacity = pose.light.toFixed(2);
            one.shade.style.opacity = ((1 - pose.light) * 0.62).toFixed(2);
            one.label.style.opacity = pose.name.toFixed(2);
            const depth = Math.round(pose.depth * 20) + (pose.light > 0.7 ? 1 : 0);
            if (depth !== one.depth) { one.depth = depth; one.el.style.zIndex = depth; }
        });
        drawBeam(o, t, spot);
        drawCrown(o, t, spot, dt);
        sparks.draw(dt, o, calm ? 0.5 : 1);

        if (plan) {
            once('suspense', t >= 0, () => { stage.dataset.phase = 'suspense'; });
            once('close', !calm && t >= plan.darkAt - BAR, () => say('Closer and closer…'));
            once('dark', t >= plan.darkAt, () => { stage.dataset.phase = 'dark'; say('And the Hero of the Day is…'); });
            once('fall', f >= -DROP, () => stage.classList.add('is-falling'));
            once('crowned', f >= 0, crowned);
            once('name', f >= FINALE.name, () => { stage.classList.add('has-name'); sound.play('ribbon'); });
            once('rain', f >= BAR * 3 && !calm, () => { sparks.burst(w * 0.3, h * 0.3, 0.5); sparks.burst(w * 0.7, h * 0.3, 0.5); });
            once('story', f >= FINALE.story, () => { stage.classList.add('has-story'); sound.play('story'); });
            once('button', f >= FINALE.button, () => { modal.classList.add('is-ready'); onReady(); });
        }
    }

    function crowned() {
        stage.dataset.phase = 'crowned';
        say('');
        modal.classList.add('is-crowned');
        if (!calm) sparks.burst(medal.x, medal.y - medal.size * 0.1, 1);
        onCrowned?.();
    }
    let onReady = () => {};

    function begin() {
        const now = performance.now();
        const wait = Math.max(0, (calm ? CALM.rise : RISE) * 1000 - (now - openedAt));
        startAt = now + wait;
        const o = (startAt - openedAt) / 1000;
        plan = buildShowPlan({ ids: order, heroId: hero.id, act, long, calm, order, from: turned(o) });
        let side = 0;
        lanterns.forEach((one) => { one.side = one.id === hero.id ? -1 : side++; });
        sides = gatherAround(lanterns.length - 1, w, h);
        $('.hdd-medal__face').innerHTML = heroFaceHtml(hero);
        sound.suspense(plan, startAt);
    }

    function skip() {
        if (closed || calm && !plan) return;
        if (!plan) { skipAsked = true; return; }
        const now = performance.now();
        const target = plan.crownAt - SKIP_LEAD;
        if ((now - startAt) / 1000 >= target) return;
        startAt = now - target * 1000;
        hurry = 0.35;
        crownNow = null;
        sound.skip();
        sound.crowning(startAt + plan.crownAt * 1000);
    }

    measure();
    fitNames();
    stage.dataset.phase = 'opening';
    say(heroes.length < 2 ? 'A lantern rises over the hill…' : act === 'ray' ? 'Who will the first light find today?' : 'Who will wear the crown today?');
    sound.opening(openedAt);
    document.fonts?.ready?.then(() => { if (!closed) { fitNames(); if (plan) fitRibbon(); } });
    const onResize = () => { if (!closed) { measure(); fitNames(); } };
    window.addEventListener('resize', onResize);
    frame = requestAnimationFrame(draw);

    return {
        act,
        /** The hero is known and saved: the suspense may begin. */
        crown(chosen, ready = () => {}) {
            if (closed || plan) return;
            hero = chosen;
            onReady = ready;
            modal.querySelector('#hero-celebration-name').textContent = hero.name;
            const line = modal.querySelector('.hdd-story__line');
            if (line) line.innerHTML = storyOf(hero.id, names[hero.id]);
            begin();
            fitRibbon();
            if (skipAsked) skip();
        },
        skip,
        get crowned() { return done.has('crowned'); },
        get ready() { return done.has('button'); },
        close() {
            if (closed) return;
            closed = true;
            cancelAnimationFrame(frame);
            window.removeEventListener('resize', onResize);
            sound.close();
        }
    };

    /** The whole name on the ribbon, however long: it becomes smaller, then takes two lines, and is never cut. */
    function fitRibbon() {
        const ribbon = modal.querySelector('.hdd-ribbon');
        const text = modal.querySelector('#hero-celebration-name');
        ribbon.style.removeProperty('--fit');
        ribbon.classList.remove('is-long');
        const room = Math.min(w * 0.8, Math.max(medal.size * 1.12, 300));
        const wide = text.scrollWidth;
        if (wide > room) {
            const k = room / wide;
            if (k < 0.62) ribbon.classList.add('is-long');
            ribbon.style.setProperty('--fit', Math.max(k < 0.62 ? 0.62 : k, 0.5).toFixed(3));
        }
    }
}
