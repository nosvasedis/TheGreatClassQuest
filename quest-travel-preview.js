// The travelling Team Quest map (a trial, dev only): the scroll opens and the camera flies into the painting.
// ?at=sky opens in the Crystal Sky; ?month-at=early|middle|late is how far the month has come.
// ?time=night &tier=lite &mine=books &leader=82, and for pictures: &skip=1 (no opening) &step=near &t=12 (a still moment).
import './styles/quest_travel.css';
import { TOKEN_RIMS, TOKEN_ROSES } from './features/questArt/questCrests.mjs';
import { mountQuestScroll } from './features/questWorld/questScroll.js';
import { scrollRolls } from './features/questWorld/scrollGeometry.mjs';
import { openingAt } from './features/questWorld/scrollShow.mjs';
import { ART_VERSION } from './features/questWorld/worldArt.mjs';
import { PORTAL, pointAtProgress } from './features/questWorld/worldGeometry.mjs';
import { monthLookFor } from './features/questWorld/monthLook.mjs';
import { dressProps } from './features/questWorld/worldPainter.js';
import { BEYOND_FROM, beyondFoot, beyondLanes, beyondPoint } from './features/questWorld/starwardWay.mjs';
import { DISTANCES, LAND_PLACE, PAINTED, SKY_PLACE, WAY_DEPTH, flight, keepInside as inside, lens, onScreen, reliefFrom, wholeZoom as wholeOf } from './features/questWorld/travel/travelCamera.mjs';
import { mountCards } from './features/questWorld/travel/travelCards.js';
import { paintSkyAtlas, skyPiecesFor } from './features/questWorld/travel/travelSky.js';
import { TRAVEL_LOOKS } from './features/questWorld/travel/travelLook.mjs';
import { campSpot, paintAtlas, piecesFor } from './features/questWorld/travel/travelPieces.js';
import { createTravelView } from './features/questWorld/travel/travelView.js';
import { classLogoHtml } from './ui/classLogoRender.js';

const params = new URLSearchParams(location.search);
const $ = (id) => document.getElementById(id);
const root = $('tv');
const lite = params.get('tier') === 'lite';
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const time = TRAVEL_LOOKS[params.get('time')] ? params.get('time') : 'golden';
const season = params.get('month') || monthLookFor(new Date(2026, 9, 12));
const look = TRAVEL_LOOKS[time];
const frozen = params.has('t') ? Number(params.get('t')) : null;
const marks = { from: performance.now() };
window.__travel = marks;

const MONTH_AT = { early: 38, middle: 82, late: 136 };
const monthAt = MONTH_AT[params.get('month-at')] ? params.get('month-at') : 'middle';
const leader = Number(params.get('leader')) || MONTH_AT[monthAt];
const GOAL = 240;
const mineId = params.get('mine') || 'books';
const parties = [['owls', 'Junior A', '🦉', 1, 6], ['books', 'Junior B', '📚', 0.8, 9], ['stars', 'Junior C', '🌟', 0.6, 3], ['foxes', 'Junior D', '🦊', 0.36, 7], ['dragons', 'Junior E', '🐉', 0.13, 2]]
    .map(([id, name, logo, share, step], i) => ({ id, name, logo, mine: id === mineId, cloth: i, to: leader * share, before: Math.max(0, leader * share - step), at: leader * share, rim: ['gold', 'silver', 'bronze', 'slate', 'slate'][i], show: 1 }));
parties.forEach((p) => { p.goal = GOAL; p.stars = Math.round((GOAL * p.to) / 100); });
const mine = parties.find((p) => p.mine) || parties[0];
const lanes = beyondLanes(parties.filter((p) => p.to >= BEYOND_FROM).map((p) => ({ key: p.id, reach: p.to })));

$('tv-time').value = time; $('tv-tier').value = lite ? 'lite' : 'full'; $('tv-month').value = monthAt;
[['tv-time', 'time'], ['tv-tier', 'tier'], ['tv-month', 'month-at']].forEach(([id, key]) => $(id).addEventListener('change', (e) => { params.set(key, e.target.value); location.search = params; }));

// ── The painting: from this device's store, or painted now ────────────────
async function getPainting() {
    const wide = window.innerWidth * Math.min(1.5, devicePixelRatio) > 1700;
    const width = lite ? 3072 : wide ? 6144 : 4096;
    const key = `/__quest-travel/v${ART_VERSION}-e/${season}-${time}-${width}`;
    const store = params.has('fresh') ? null : await caches?.open('gcq-quest-travel').catch(() => null);
    const [kept, form] = await Promise.all([store?.match(`${key}.webp`), store?.match(`${key}.relief`)]);
    if (kept && form) {
        const data = new Uint8Array(await form.arrayBuffer());
        marks.source = `kept:${width}`;
        return { picture: await createImageBitmap(await kept.blob()), relief: { data, width: 1024, height: data.length / 4096 } };
    }
    const worker = new Worker(new URL('./features/questWorld/travel/travelWorker.js', import.meta.url), { type: 'module' });
    worker.postMessage({ season, light: time, window: PAINTED, width, columns: Math.ceil(width / 2048), detail: lite ? 1.2 : 1.35, shadow: lite ? 2048 : 4096, reliefWidth: 1024 });
    return new Promise((resolve, reject) => {
        worker.onerror = (e) => reject(new Error(e.message));
        worker.onmessage = ({ data }) => {
            if (data.error) { reject(new Error(data.error)); return; }
            if (data.bitmap) {
                marks.source = `painted:${width}:${data.ms}ms`;
                store?.put(`${key}.relief`, new Response(data.relief.data.slice()));
                resolve({ picture: data.bitmap, relief: data.relief });
            } else { store?.put(`${key}.webp`, new Response(data.blob)); worker.terminate(); }
        };
    });
}

// ── The page's own pieces ─────────────────────────────────────────────────
const ICONS = {
    whole: '<svg viewBox="0 0 32 32"><path d="M2 26 12 9l5 8 4-6 9 15z" fill="#e9a94a"/><path d="m12 9 3.4 5.4-2.3 1.2-1.5-1.4-2.6 1.6z" fill="#fff6e2"/><path d="M2 26q7-5 14-1t14 1v3H2z" fill="#79b356"/></svg>',
    travel: '<svg viewBox="0 0 32 32"><path d="M2 29q3-13 14-13T30 5v24z" fill="#79b356"/><path d="M9 29q1-6 9-8t8-7q0-4-5-5l1.5-2.6Q30 8 29.500 14t-8 10q-5 2-5 5z" fill="#ffe1a0"/><circle cx="9" cy="8" r="4" fill="#ffd24d"/></svg>',
    near: '<svg viewBox="0 0 32 32"><path d="M2 27h28v2H2z" fill="#79b356"/><path d="M14 6 4 27h20z" fill="#d9503f"/><path d="M14 6 9.500 27h9z" fill="#fff1cf"/><path d="m14 13-3 14h6z" fill="#6a3d1e"/><path d="M26 27q-4-3-.5-8 1 3 3 4t-.5 4z" fill="#ffb236"/></svg>',
    race: '<svg viewBox="0 0 32 32"><path d="M5 4h2.600v25H5z" fill="#ffe1a0"/><path d="M7.600 5q6-3 10 0t10 0v13q-6 3-10 0t-10 0z" fill="#fff6e2"/><path d="M7.600 5q3-1.500 5-1.200V11H7.600zM17.600 5q3 2 5 1.700V13q-3 0-5-1.500zM12.600 11q2.500 0 5 1.500V18q-2.500-1.600-5-1.200zM22.600 13q2.500 0 5-1v6q-2.500 1.300-5 1.300z" fill="#4a3020"/></svg>',
    sky: '<svg viewBox="0 0 32 32"><path d="M16 3a13 13 0 1 0 0 26 13 13 0 0 0 0-26" fill="#6d5bd0"/><path d="M16 6a10 10 0 0 0-9 14q4-3 8-1t10-1A10 10 0 0 0 16 6" fill="#a99bf5"/><path d="M5 21q2-4 6-3 2-3 6-1 3-2 6 1 4 0 4 3-4 8-11 8T5 21" fill="#fff6e8"/><path d="m17 7 1.500 3.500L22 12l-3.500 1.500L17 17l-1.500-3.500L12 12l3.500-1.500z" fill="#ffe07a"/></svg>',
    land: '<svg viewBox="0 0 32 32"><path d="M3 25 12 9l5 8 4-5 8 13z" fill="#e9a94a"/><path d="M3 25q7-5 13-1t13 1v3H3z" fill="#79b356"/><path d="M16 2v7m-3-3 3 3.500L19 6" fill="none" stroke="#fff6e2" stroke-width="2.400" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    scroll: '<svg viewBox="0 0 32 32"><rect x="7" y="7" width="18" height="18" fill="#fbe9bd"/><path d="M11 21q2-7 6-6t5-5" fill="none" stroke="#c4673a" stroke-width="2.200" stroke-dasharray="3 2.500" stroke-linecap="round"/><rect x="3.500" y="4" width="5" height="24" rx="2.500" fill="#e4bf7c"/><rect x="23.500" y="4" width="5" height="24" rx="2.500" fill="#e4bf7c"/></svg>'
};
$('tv-steps').innerHTML = [['whole', 'Whole race'], ['travel', 'The road'], ['near', 'My class']].map(([key, name]) => `<button type="button" class="tv-btn" data-step="${key}" aria-pressed="false">${ICONS[key]}${name}</button>`).join('');
$('tv-do').innerHTML = `<button type="button" class="tv-btn" id="tv-pass"></button><button type="button" class="tv-btn" id="tv-race">${ICONS.race}Race</button><button type="button" class="tv-btn" id="tv-open">${ICONS.scroll}Open again</button>`;
parties.forEach((p) => {
    p.el = document.createElement('button');
    p.el.type = 'button'; p.el.className = `tv-party${p.mine ? ' is-mine' : ''}`; p.el.dataset.rim = p.rim;
    p.el.innerHTML = `<span class="tv-party__body"><img class="tv-party__rose" src="${TOKEN_ROSES[p.rim]}" alt="" draggable="false"><span class="tv-party__logo">${classLogoHtml(p.logo)}</span><img class="tv-party__rim" src="${TOKEN_RIMS[p.rim]}" alt="" draggable="false"></span><span class="tv-party__name">${p.name}<small>${Math.round(p.to)}%</small></span>`;
    p.el.setAttribute('aria-label', `${p.name}, ${Math.round(p.to)}% of the road`);
    p.el.addEventListener('click', () => { if (!moved) goTo(p, 'near'); });
    $('tv-parties').append(p.el);
    p.edge = document.createElement('button');
    p.edge.type = 'button'; p.edge.className = 'tv-edge'; p.edge.hidden = true; p.edge.setAttribute('aria-label', `Go to ${p.name}`);
    p.edge.innerHTML = `<svg class="tv-edge__way" viewBox="-37 -37 74 74"><path d="M24 -8 36 0 24 8z" fill="#fff3d0"/></svg>${classLogoHtml(p.logo)}`;
    p.edge.addEventListener('click', () => goTo(p, 'travel'));
    $('tv-edges').append(p.edge);
});

// ── The camera ────────────────────────────────────────────────────────────
const view = { width: 1, height: 1 };
const measure = () => { view.width = root.clientWidth; view.height = root.clientHeight; };
measure();
let camera = { x: 800, y: 450, zoom: 1 };
let goal = { ...camera };
let fly = null;
let free = false; // during the opening the camera may stand further off than the painting allows
let moved = false;
const drift = [0, 0];
// Two places, one camera: the land and, through the Portal, the Crystal Sky.
let place = params.get('at') === 'sky' ? SKY_PLACE : LAND_PLACE;
const inSky = () => place === SKY_PLACE;
const isUp = (progress) => progress >= BEYOND_FROM;
const placeOf = (progress) => (isUp(progress) ? SKY_PLACE : LAND_PLACE);
const keepInside = (c, v) => inside(c, v, place);
const wholeZoom = (v) => wholeOf(v, place);
const standAt = (progress) => {
    if (inSky()) { const p = beyondPoint(progress); return { x: p.x, y: p.y - 14 }; }
    if (progress > 100) return { x: PORTAL.x, y: PORTAL.y + 20 };
    return landStand(progress);
};
const landStand = (progress) => { const p = pointAtProgress(progress); return { x: p.x, y: p.y - 14 }; };
const seat = (progress, step) => {
    // Your class a little below the middle, with the road ahead in view.
    const here = standAt(progress); const ahead = standAt(Math.min(inSky() ? 200 : 100, progress + (step === 'near' ? 3 : 8)));
    const k = step === 'near' ? 0.15 : 0.35;
    return keepInside({ x: here.x + (ahead.x - here.x) * k, y: here.y + (ahead.y - here.y) * k - (step === 'near' ? 16 : 8), zoom: wholeZoom(view) * DISTANCES[step] }, view);
};
const wholeLand = () => keepInside({ x: 800, y: 420, zoom: 0 }, view);
const flyTo = (to, ms) => { const f = flight(camera, to, view); fly = { ...f, ms: ms || f.ms, since: performance.now(), to }; goal = { ...to }; if (calm) { camera = { ...to }; fly = null; } };
const goTo = (p, step) => (placeOf(p.at) === place ? flyTo(seat(p.at, step)) : pass(placeOf(p.at), () => seat(p.at, step)));
/** The spot of this place that its "road" view shows: your class, else the first one here, else the way in. */
const heart = () => { if (placeOf(mine.at) === place) return mine.at; const here = parties.filter((p) => placeOf(p.at) === place).map((p) => p.at); return here.length ? Math.max(...here) : inSky() ? 112 : 84; };
const gate = () => { if (inSky()) { const f = beyondFoot(); return inside({ x: f.x, y: 800, zoom: wholeZoom(view) * 3.4 }, view, place); } return inside({ x: PORTAL.x, y: PORTAL.y, zoom: wholeZoom(view) * 5 }, view, place); };
let passing = null; let skyReady = null;
/** Through the Portal, either way: into its light, and out of it on the other side. */
async function pass(to, seatThere, { quick = false } = {}) {
    if (passing || to === place) return;
    passing = to; cards.hide(); $('tv-pass').disabled = true;
    if (!calm) flyTo(gate(), quick ? 700 : 1250);
    const veil = $('tv-veil');
    await new Promise((r) => { setTimeout(r, calm ? 0 : quick ? 330 : 760); }); veil.classList.add('is-on');
    await Promise.all([to === SKY_PLACE ? skyReady : null, new Promise((r) => { setTimeout(r, 520); })]);
    place = to; root.dataset.place = place.id; fly = null; dressPass();
    camera = gate(); if (inSky()) camera.y += 40; goal = { ...camera };
    const there = (seatThere || wholeLand)(); if (calm) { camera = there; goal = { ...there }; }
    await new Promise((r) => { requestAnimationFrame(() => requestAnimationFrame(r)); });
    veil.classList.remove('is-on'); if (!calm) flyTo(there, quick ? 1100 : 2300);
    passing = null; $('tv-pass').disabled = Boolean(race);
}
const dressPass = () => { $('tv-pass').innerHTML = inSky() ? `${ICONS.land}Back to land` : `${ICONS.sky}Crystal Sky`; $('tv-steps').querySelector('[data-step="whole"]').lastChild.textContent = inSky() ? 'Whole sky' : 'Whole race'; $('tv-steps').querySelector('[data-step="travel"]').lastChild.textContent = inSky() ? 'The Way' : 'The road'; };
root.dataset.place = place.id; dressPass();
$('tv-pass').addEventListener('click', () => pass(inSky() ? LAND_PLACE : SKY_PLACE));
const cards = mountCards({ root, parties: () => parties.map((p) => ({ ...p, at: p.to })), visit(mark) {
    // Beside its page: the milestone stands in the free part of the window.
    const there = () => { const zoom = wholeZoom(view) * mark.near; return keepInside({ x: mark.x + Math.min(210, view.width * 0.16) / zoom, y: mark.y, zoom }, view); };
    const to = mark.place === 'sky' ? SKY_PLACE : LAND_PLACE;
    if (to === place) flyTo(there()); else pass(to, there);
} });
cards.layer.addEventListener('click', (e) => { const id = e.target.closest('[data-mark]')?.dataset.mark; if (id && !moved && !race) cards.open(id); });
const stepNow = () => { const k = camera.zoom / wholeZoom(view); return k < 1.45 ? 'whole' : k < 3.1 ? 'travel' : 'near'; };
$('tv-steps').addEventListener('click', (e) => {
    const step = e.target.closest('[data-step]')?.dataset.step;
    if (!step || passing) return;
    cards.close();
    if (step === 'near') goTo(mine, step); else flyTo(step === 'whole' ? wholeLand() : seat(heart(), step));
});
const zoomAt = (px, py, by) => {
    fly = null;
    const whole = wholeZoom(view); const zoom = Math.min(whole * 5, Math.max(whole, goal.zoom * by));
    const dx = px - view.width / 2; const dy = py - view.height / 2;
    goal = keepInside({ x: goal.x + dx / goal.zoom - dx / zoom, y: goal.y + dy / goal.zoom - dy / zoom, zoom }, view);
};
const touches = new Map(); let speed = [0, 0]; let last = 0;
root.addEventListener('pointerdown', (e) => {
    if (!root.classList.contains('is-open') || passing || e.target.closest('nav, .tv__do, .tv-edge, .tv-page')) return;
    touches.set(e.pointerId, [e.clientX, e.clientY]); moved = false; speed = [0, 0]; last = performance.now();
});
window.addEventListener('pointermove', (e) => {
    const was = touches.get(e.pointerId); if (!was) return;
    const now = [e.clientX, e.clientY];
    if (touches.size === 2) {
        const [other] = [...touches].filter(([id]) => id !== e.pointerId).map(([, at]) => at);
        zoomAt((now[0] + other[0]) / 2, (now[1] + other[1]) / 2, Math.hypot(now[0] - other[0], now[1] - other[1]) / Math.max(20, Math.hypot(was[0] - other[0], was[1] - other[1])));
    }
    const dx = (now[0] - was[0]) / touches.size; const dy = (now[1] - was[1]) / touches.size;
    if (!moved && Math.hypot(dx, dy) < 4) return;
    moved = true; fly = null; root.classList.add('is-dragging'); cards.hide();
    const clock = performance.now(); const dt = Math.max(4, clock - last); last = clock;
    speed = [speed[0] * 0.6 + (dx / dt) * 0.4, speed[1] * 0.6 + (dy / dt) * 0.4];
    goal = keepInside({ x: goal.x - dx / goal.zoom, y: goal.y - dy / goal.zoom, zoom: goal.zoom }, view);
    touches.set(e.pointerId, now);
});
['pointerup', 'pointercancel'].forEach((type) => window.addEventListener(type, (e) => {
    if (!touches.delete(e.pointerId) || touches.size) return;
    root.classList.remove('is-dragging');
    // It glides on a little, like something with weight.
    if (moved && performance.now() - last < 60) goal = keepInside({ x: goal.x - (speed[0] * 260) / goal.zoom, y: goal.y - (speed[1] * 260) / goal.zoom, zoom: goal.zoom }, view);
}));
root.addEventListener('wheel', (e) => { if (e.target.closest('.tv-page')) return; e.preventDefault(); if (root.classList.contains('is-open') && !passing) zoomAt(e.clientX, e.clientY, Math.exp(-Math.max(-160, Math.min(160, e.deltaY * (e.deltaMode ? 30 : 1))) * 0.0021)); }, { passive: false });
root.addEventListener('keydown', (e) => {
    if (passing || e.target.closest('.tv-page')) return;
    const push = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key];
    if (push) { e.preventDefault(); fly = null; goal = keepInside({ x: goal.x + (push[0] * view.width * 0.22) / goal.zoom, y: goal.y + (push[1] * view.height * 0.22) / goal.zoom, zoom: goal.zoom }, view); }
    if (e.key === '+' || e.key === '=') zoomAt(view.width / 2, view.height / 2, 1.3);
    if (e.key === '-') zoomAt(view.width / 2, view.height / 2, 1 / 1.3);
    if (e.key === 'Home') flyTo(wholeLand());
});
window.addEventListener('resize', () => { measure(); fitScroll(); goal = keepInside(goal, view); });

// ── The scroll and the way in ─────────────────────────────────────────────
const scrollEl = $('tv-scroll'); const landEl = $('tv-land');
let scrollWide = 1; let scroll = null; let opening = null;
const fitScroll = () => { scrollWide = Math.min(view.width * 0.86, ((view.height * 0.84) * 16) / 9); scrollEl.style.width = `${scrollWide}px`; };
const onScroll = () => ({ x: 800, y: 450, zoom: scrollWide / 1600 });
const PACE = 1.3; const INTO_MS = 2500;
const FLY_AT = 3050;
/** The scroll, `ms` into the opening: it unrolls, then grows past the window's edges as the camera flies into it. */
function showOpening(now) {
    const ms = now - opening.since; const show = openingAt(ms * PACE, lite ? 'lite' : 'full');
    const into = Math.min(1, Math.max(0, (ms - opening.flyAt) / INTO_MS));
    const l = lens(camera, view, { flat: true }); const mid = onScreen(l, 800, 450, 200);
    const grow = (camera.zoom / onScroll().zoom) * (1 + 3 * into ** 1.6);
    scrollEl.style.transform = `translate(-50%, -50%) translate(${(mid.x - view.width / 2).toFixed(1)}px, ${(mid.y - view.height / 2).toFixed(1)}px) scale(${grow.toFixed(4)})`;
    if (into < 0.6) scroll?.draw(show.open, into > 0 ? null : { ...show, ms: ms * PACE });
    const { left } = scrollRolls(show.open);
    const w = scrollWide * grow; const h = (w * 9) / 16; const side = Math.max(0, left) * w;
    const inset = [mid.y - h / 2, view.width - (mid.x + w / 2) + side, view.height - (mid.y + h / 2), mid.x - w / 2 + side].map((v) => `${Math.max(0, v).toFixed(1)}px`).join(' ');
    landEl.style.clipPath = `inset(${inset} round ${Math.max(0, 18 * (1 - into * 3)).toFixed(1)}px)`;
    if (!opening.flying && ms >= opening.flyAt) { opening.flying = true; flyTo(seat(Math.min(heart(), 100), 'travel'), INTO_MS); }
    if (into >= 1) { opening = null; free = false; landEl.style.clipPath = ''; scrollEl.style.visibility = 'hidden'; root.classList.add('is-open'); marks.open = Math.round(now - marks.from); }
}
function openScroll() {
    cards.close(); place = LAND_PLACE; root.dataset.place = 'land'; dressPass();
    root.classList.remove('is-open'); scrollEl.style.visibility = ''; free = true; fly = null;
    camera = onScroll(); goal = { ...camera };
    opening = { since: performance.now(), flyAt: (lite ? 1950 : FLY_AT) / 1, flying: false };
    scroll?.opening({ tier: lite ? 'lite' : 'full', season: 'autumn', places: [[0.19, 0.38], [0.4, 0.09], [0.72, 0.24], [0.88, 0.1]] });
}

// ── The race ──────────────────────────────────────────────────────────────
let race = null;
const say = (text) => { const el = $('tv-say'); if (text) el.textContent = text; el.classList.toggle('is-on', Boolean(text)); };
const PLACE = ['first', 'second', 'third', 'fourth', 'fifth'];
$('tv-race').addEventListener('click', () => {
    if (race || passing) return;
    cards.close(); $('tv-race').disabled = true; $('tv-pass').disabled = true; root.classList.add('is-racing');
    parties.forEach((p) => { p.at = 0; p.el.classList.add('is-running'); });
    if (inSky()) pass(LAND_PLACE, () => seat(3, 'travel'), { quick: true }); else flyTo(seat(3, 'travel'), 1300);
    race = { since: performance.now() + 2300, home: 0 };
    say('Ready… steady…');
});
$('tv-open').addEventListener('click', () => { if (!race && !opening && !passing) openScroll(); });
const RACE_MS = 13500;
function runRace(now) {
    const t = now - race.since;
    if (t < 0) return;
    if (!race.off) { race.off = true; say('Go!'); setTimeout(() => say(''), 1100); }
    parties.forEach((p, i) => {
        if (p.home) return;
        const mineMs = RACE_MS * (p.to / leader) ** 0.72; const k = Math.min(1, t / mineMs);
        const wave = Math.sin(k * Math.PI * (3 + (i % 2)) + i) * 0.018 * Math.sin(k * Math.PI);
        p.at = p.to * Math.min(1, Math.max(0, (k < 0.08 ? (k * k) / 0.16 : k - 0.04) / 0.96 + wave));
        if (k >= 1) { p.at = p.to; p.home = true; p.el.classList.remove('is-running'); }
    });
    const running = parties.filter((p) => !p.home).sort((a, b) => b.at - a.at);
    if (running.length) {
        // Beside the pack: the front two count most, and the view opens as they draw apart.
        // The first through the Portal takes the camera along; those left on the land have come home by then.
        if (running[0].at >= BEYOND_FROM && !inSky() && !passing) pass(SKY_PLACE, () => seat(running[0].at, 'travel'), { quick: true });
        if (passing || (fly && inSky())) return;
        const [a, b = a] = running; const p = standAt(a.at); const q = standAt(Math.max(b.at, a.at - 14)); const ahead = standAt(Math.min(inSky() ? 200 : 100, a.at + 5));
        const apart = Math.hypot(p.x - q.x, p.y - q.y);
        const zoom = wholeZoom(view) * Math.max(1.7, 2.7 - apart / 260);
        const want = keepInside({ x: p.x * 0.45 + q.x * 0.25 + ahead.x * 0.3, y: p.y * 0.45 + q.y * 0.25 + ahead.y * 0.3, zoom }, view);
        const k = race.dt; goal = { x: goal.x + (want.x - goal.x) * k, y: goal.y + (want.y - goal.y) * k, zoom: goal.zoom + (want.zoom - goal.zoom) * k * 0.7 };
    } else if (!race.ended) {
        race.ended = true;
        const rank = [...parties].sort((a, b) => b.to - a.to).indexOf(mine);
        say(`${mine.name} is ${PLACE[rank]}!`); goTo(mine, 'near');
        setTimeout(() => { say(''); parties.forEach((p) => { p.home = false; }); race = null; root.classList.remove('is-racing'); $('tv-race').disabled = false; $('tv-pass').disabled = Boolean(passing); if (!passing) flyTo(wholeLand(), 2000); }, 5200);
    }
}

// ── Every frame ───────────────────────────────────────────────────────────
let travel = null; let pieces = null; let skyPieces = null; let relief = null;
let sharp = Math.min(lite ? 1 : 1.5, devicePixelRatio || 1);
let before = 0; let frames = []; let gauge = 0; let slow = 0;
const reachedNow = () => Math.max(...parties.map((p) => (race ? p.at : p.to)));
const wayDepth = () => WAY_DEPTH;
function arrange(l, busy) {
    const depthAt = inSky() ? wayDepth : relief.at;
    cards.arrange(l, place.id, depthAt, reachedNow(), busy);
    let through = 0; const ups = parties.filter((p) => isUp(p.at)).length;
    // "My class" is lit only while your class really is what you look at.
    const c = standAt(mine.at); const zoomed = stepNow();
    const step = zoomed === 'near' && (placeOf(mine.at) !== place || Math.hypot(c.x - camera.x, c.y - camera.y) * camera.zoom > view.width * 0.4) ? 'close' : zoomed;
    if (root.dataset.step !== step) { root.dataset.step = step; $('tv-steps').querySelectorAll('button').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.step === step))); }
    parties.forEach((p) => {
        const up = isUp(p.at); const away = inSky() && !up;
        if (p.el.hidden !== away) p.el.hidden = away;
        if (away) { p.edge.hidden = true; return; }
        // On the land, a class that has gone through waits in the Portal's light.
        const at = inSky() ? beyondPoint(p.at, lanes.get(p.id) || 0) : up ? { x: PORTAL.x + 62 * (through - (ups - 1) / 2), y: PORTAL.y + 20 } : pointAtProgress(p.at);
        if (up) through += 1;
        // In the race everyone has a lane; at home they step back onto the road.
        const lane = (parties.indexOf(p) - 2) * 19 * (1 - p.show) * (up ? 0 : 1);
        if (lane) { at.x += at.normalX * lane; at.y += at.normalY * lane; }
        const spot = onScreen(l, at.x, at.y, depthAt(at.x, at.y));
        const size = Math.max(52, Math.min(94, spot.size * 36));
        // On the move a party is only scaled; it is laid out again, sharp, once the camera rests.
        if (!p.size || (!busy && Math.abs(p.size - size) > 0.5)) { p.size = Math.round(size); p.el.style.setProperty('--size', `${p.size}px`); }
        p.el.style.transform = `translate(${spot.x.toFixed(1)}px, ${spot.y.toFixed(1)}px) scale(${(size / p.size).toFixed(3)})`;
        const level = Math.round(at.y); if (p.level !== level) { p.level = level; p.el.style.zIndex = String(level); }
        const m = 34; const y = spot.y - size * 0.5;
        const out = spot.x < -m || spot.x > view.width + m || y < -m || y > view.height + m;
        if (p.edge.hidden === out) p.edge.hidden = !out;
        if (out) {
            const ex = Math.max(48, Math.min(view.width - 48, spot.x)); const ey = Math.max(56, Math.min(view.height - 128, y));
            p.edge.style.transform = `translate(${ex.toFixed(1)}px, ${ey.toFixed(1)}px)`;
            p.edge.firstChild.style.rotate = `${Math.round((Math.atan2(y - ey, spot.x - ex) * 180) / Math.PI)}deg`;
        }
    });
}
function frame(now) {
    requestAnimationFrame(frame);
    if (document.hidden) { before = now; return; }
    // A weak machine rests every other frame while nothing but the small life moves.
    const busy = fly || opening || race || touches.size || Math.abs(goal.x - camera.x) + Math.abs(goal.y - camera.y) > 0.2 || Math.abs(goal.zoom / camera.zoom - 1) > 0.001;
    if (lite && !busy && now - before < 30) return;
    const gap = now - before; const dt = Math.min(0.05, gap / 1000); before = now;
    const began = performance.now();
    const t = frozen ?? (now - marks.from) / 1000;
    if (race) { race.dt = 1 - Math.exp(-dt * 2.6); runRace(now); }
    const from = camera;
    if (fly) {
        const k = Math.min(1, (now - fly.since) / fly.ms); camera = k >= 1 ? { ...fly.to } : fly.at(Math.max(0, k));
        if (!free) camera = keepInside(camera, view);
        if (k >= 1) fly = null;
    } else {
        const k = 1 - Math.exp(-dt * (touches.size ? 26 : 9));
        camera = { x: camera.x + (goal.x - camera.x) * k, y: camera.y + (goal.y - camera.y) * k, zoom: camera.zoom * (goal.zoom / camera.zoom) ** k };
    }
    drift[0] += (camera.x - from.x) * camera.zoom; drift[1] += (camera.y - from.y) * camera.zoom;
    if (opening) showOpening(now);
    const l = lens(camera, view, { place, flat: lite || Boolean(opening && !opening.flying) });
    parties.forEach((p) => { const want = race && !p.home ? 0 : 1; p.show += (want - p.show) * Math.min(1, dt * 5); if (Math.abs(want - p.show) < 0.004) p.show = want; });
    const reached = reachedNow(); const now2 = inSky() ? skyPieces : pieces;
    const aim = (at) => { const m = cards.lit(); if (m) travel.add({ x: m.x, y: m.y, depth: inSky() ? WAY_DEPTH + 4 : relief.at(m.x, m.y), w: m.rx * 2.7, h: m.ry * 2.7, kind: 2, tint: [1, 0.86, 0.5, (inSky() ? 0.4 : 0.34) + 0.08 * Math.sin(at * 3)], seed: inSky() ? 0.3 : 0 }); };
    travel.draw(l, {
        t, place: place.id, reached, calm, sharp,
        behind: () => { now2.behind(t); if (inSky()) aim(t); },
        before: () => { if (!inSky()) aim(t); now2.before(t, { reached, zoomStep: camera.zoom / wholeZoom(view), camps: parties.filter((p) => p.camp).map((p) => ({ x: p.camp[0], y: p.camp[1], cloth: p.cloth, show: p.show })) }); if (!calm && !opening) now2.onGlass(t, { drift }); }
    });
    arrange(l, Boolean(busy));
    // If it cannot keep up it draws a little coarser, step by step; nobody has to choose.
    frames.push([gap, performance.now() - began]);
    if (now - gauge > 1000) {
        const mean = frames.reduce((a, [g]) => a + g, 0) / frames.length;
        marks.fps = Math.round(1000 / mean); marks.script = +(frames.reduce((a, [, s]) => a + s, 0) / frames.length).toFixed(2); marks.sharp = sharp;
        $('tv-fps').textContent = `${marks.fps} fps · ${Math.round(view.width * sharp)} px`;
        slow = mean > (lite && !busy ? 46 : 22) ? slow + 1 : 0;
        if (slow >= 3 && sharp > 0.7 && !params.has('hold')) { sharp = Math.max(0.7, sharp - 0.2); slow = 0; }
        frames = []; gauge = now;
    }
}

fitScroll();
scrollEl.dataset.fx = lite ? 'lite' : 'full';
if (!params.has('skip')) scroll = mountQuestScroll(scrollEl);
Promise.all([getPainting(), paintAtlas(season), scroll ? dressProps(scrollEl, season) : null]).then(async ([painting, atlas]) => {
    marks.painted = Math.round(performance.now() - marks.from);
    relief = reliefFrom(painting.relief, lite ? 160 : 256);
    travel = createTravelView({ canvas: landEl, picture: painting.picture, relief, atlas: atlas.canvas, look, skyWay: { pointAt: beyondPoint, depth: WAY_DEPTH } });
    painting.picture.close?.();
    pieces = piecesFor({ view: travel, relief, atlas, look, lite, glass: () => view });
    const taken = [];
    parties.filter((p) => !isUp(p.to)).forEach((p) => { p.camp = campSpot(relief, p.to, taken); if (p.camp) taken.push(p.camp); });
    marks.ready = Math.round(performance.now() - marks.from); marks.camps = parties.map((p) => p.camp?.map(Math.round));
    // The sky's pictures are readied behind the land, so the first way up is as quick as the next.
    skyReady = paintSkyAtlas(season, time, { lite }).then((sheet) => {
        travel.hangSky(sheet.canvas); skyPieces = skyPiecesFor({ view: travel, atlas: sheet, look, lite, glass: () => view });
        sheet.canvas.width = 1; marks.sky = Math.round(performance.now() - marks.from);
    });
    if (inSky()) await skyReady;
    await scroll?.ready?.();
    root.classList.add('is-awake');
    if (params.has('skip')) {
        scrollEl.style.visibility = 'hidden'; root.classList.add('is-open');
        const step = params.get('step') || 'travel';
        camera = params.has('x') ? keepInside({ x: Number(params.get('x')), y: Number(params.get('y')), zoom: wholeZoom(view) * (Number(params.get('zoom')) || DISTANCES[step]) }, view) : step === 'whole' ? wholeLand() : seat(heart(), step); goal = { ...camera };
    } else openScroll();
    before = performance.now(); gauge = before;
    marks.jump = (c) => { fly = null; camera = keepInside({ ...c, zoom: c.zoom * wholeZoom(view) }, view); goal = { ...camera }; };
    requestAnimationFrame(frame);
}).catch((error) => { console.error(error); $('tv-wait').textContent = `The land could not be painted: ${error.message}`; });
