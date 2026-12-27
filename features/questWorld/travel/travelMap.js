/**
 * The travelling Team Quest map: the scroll opens and the camera flies into a living land that fills the tab.
 *
 * One stage per page (mountTravel) keeps the drawing, the camera and the parties; every render of the tab enters it
 * again with fresh standings (enter), so a live update never restarts anything. The scroll map of
 * features/worldMap.js holds the same data and takes over where this one cannot run (travelGate.mjs).
 *
 *   travelView.js    draws            travelPieces.js, travelSky.js   what moves in the land and in the sky
 *   travelHeroes.js  the children     travelRace.js                   the race, on the same clock as its music
 *   travelCards.js   the milestones   travelBook.js                   a party's tag and its Party Book
 *   campScene.js     a class's campfire close up, where a press on the class leads
 */
import '../../../styles/quest_world.css';
import '../../../styles/quest_travel.css';
import '../../../styles/seal_stones.css';
import { medalCrown, medalRays, medalSeal, medalSrc } from '../../questArt/classMedal.mjs';
import { getSkyScene, computeSkyScene, getLastSkyReading } from '../../skyWeatherStage.js';
import { formatQuestStars } from '../../teamQuestRace.mjs';
import { classLogoHtml } from '../../../ui/classLogoRender.js';
import { whenCloudOpens } from '../../../ui/tabCloud.js';
import { getSolarTimes } from '../../../utils.js';
import { currentLightSpan, moonPhase } from '../../../utils/dayCycle.mjs';
import { escapeHtml } from '../../../utils/html.mjs';
import { quietly } from '../../../utils/runtimeMetrics.js';
import { isMapFull, setMapFull, syncMapStage } from '../mapStage.js';
import { describeRoadSpot, describeWaySpot, nearestOnLine } from '../mapJourney.mjs';
import { lookOf, monthLookFor } from '../monthLook.mjs';
import { mountQuestScroll } from '../questScroll.js';
import { mountCord } from '../scrollCord.mjs';
import { scrollRolls } from '../scrollGeometry.mjs';
import { CLOSING, OPENING, closingAt, openingAt } from '../scrollShow.mjs';
import { BEYOND_FROM, BEYOND_MAX, beyondFoot, beyondLanes, beyondPoint } from '../starwardWay.mjs';
import { lastSeen, raceStory, rememberSeen, whatHappened } from '../raceMemory.mjs';
import { planJourney } from '../journeyPlan.mjs';
import { PORTAL, REALM_LANDMARKS, REALM_PLACES, furthestRealm, pointAtProgress } from '../worldGeometry.mjs';
import { dressProps } from '../worldPainter.js';
import { mountBook } from './travelBook.js';
import { DISTANCES, LAND_PLACE, MAX_STEP, PAINTED, SKY_PLACE, WAY_DEPTH, farZoom, flight, keepInside as inside, lens, onScreen, reliefFrom, wholeView, wholeZoom as wholeOf } from './travelCamera.mjs';
import { heroNow } from '../../heroForge/heroClothes.js';
import { mountCamp } from './campScene.js';
import { mountCards } from './travelCards.js';
import { createFx } from './travelFx.js';
import { restTravel } from './travelGate.mjs';
import { createCampHeroes } from './travelHeroes.js';
import { easeLook, lookFor } from './travelLook.mjs';
import { getPainting, keptLike, widthFor } from './travelPainting.js';
import { atlasFor, campSpot, piecesFor } from './travelPieces.js';
import { realmMonthKey } from '../../realmMomentsCore.mjs';
import { hangPlace, placeSmall, warmPlace } from '../places/placePictures.js';
import { MILESTONES, gentleStory, skyNews } from './travelMilestones.mjs';
import { mountPin, pinModel } from './travelPin.js';
import { buttonFace } from './travelShell.mjs';
import { paintSkyAtlas, skyPiecesFor } from './travelSky.js';
import { travelSound, warmTravelSounds } from './travelSounds.js';
import { createTravelView } from './travelView.js';

const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const PACE = 2.05; const INTO_MS = 1650; const FLY_AT = { full: 1900, lite: 1250 };
/** The way through the Portal: how long, and when its light is all there is to see. */
const PASS_MS = 2700; const PASS_TURN = 0.64;
/** Fresh out of the Portal a class stands on the first step of the Way, clear of the clouds at its foot. */
const SKY_FROM = 107;
const SLEEP_MS = 12 * 60000;
const LITE_DAY = 'gcq-team-quest-map-slow-day';
const wait = (ms) => new Promise((resolve) => { setTimeout(resolve, ms); });

export function mountTravel(root, { memory, story, fail }) {
    const $ = (selector) => root.querySelector(selector);
    let landEl = $('.tv__land'); const scrollEl = $('.tv__scroll'); const partyLayer = $('.tv__parties'); const edgeLayer = $('.tv__edges'); const sealLayer = $('.tv__seals');
    const worldEl = $('[data-quest-world]'); const kidEl = $('.tv-kid'); const pinEl = $('.tv-pin'); const steps = $('.tv__near'); const showLayer = $('.tv__show');
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
    const listeners = new AbortController();
    const on = (target, type, handler, options = {}) => target.addEventListener(type, handler, { ...options, signal: listeners.signal });
    let lite = root.dataset.fx === 'lite'; let calm = reduced.matches; let over = false;

    // ── The real sky ──────────────────────────────────────────────────────
    let clock = null; let sceneNow = null; const look = {}; let aim = null; let season = monthLookFor(Date.now());
    const readSky = () => {
        const sun = clock || { now: Date.now(), ...getSolarTimes() };
        const scene = sceneNow || getSkyScene() || computeSkyScene(getLastSkyReading(), sun);
        aim = lookFor(scene, currentLightSpan(sun.now, sun.sunrise, sun.sunset), moonPhase(sun.now)); aim.storm = scene.lightning ? 1 : 0;
        root.dataset.light = aim.light; root.dataset.night = aim.night > 0.5 ? '1' : '0';
        if (!look.light) easeLook(look, aim, 1);
        return aim;
    };
    readSky();
    look.gust = [0, 1];
    const skyChanged = () => { readSky(); void repaint(); void camp?.relight(); cards?.renew(); wake(); };
    on(window, 'gcq:sky-scene', (event) => { if (!clock) { sceneNow = event.detail?.scene || null; skyChanged(); } });
    const skyTimer = setInterval(() => { if (!clock) skyChanged(); }, 60000);
    worldEl.__questScene = { setSky(scene, at = null) { sceneNow = scene; clock = at; skyChanged(); } };

    // ── The parties ───────────────────────────────────────────────────────
    let camp = null; let cards = null; let parties = []; let data = null; let options = {}; let quietNumbers = false;
    const mine = () => parties.find((p) => p.mine) || null;
    const heading = () => mine() || parties.find((p) => p.leader) || parties[0] || null;
    const percent = (p) => `${Math.floor(Math.max(0, p.reach))}%`;
    const numberOf = (p) => (quietNumbers ? '' : `<small>${percent(p)}</small>`);
    function dressParty(p) {
        const stamp = JSON.stringify([p.name, p.logo, p.rim, p.mine, p.sealed, p.rank, p.leader, p.cloth, percent(p), quietNumbers]);
        if (p.stamp === stamp) return;
        p.stamp = stamp;
        if (!p.el) {
            p.el = document.createElement('button'); p.el.type = 'button';
            Object.assign(p.el.dataset, { mapToken: '', tokenKey: p.key, classId: p.id });
            p.el.setAttribute('aria-haspopup', 'dialog'); p.el.setAttribute('aria-expanded', 'false');
            on(p.el, 'pointerenter', (e) => { if (e.pointerType === 'mouse' && !dragging && !race) book.point(p); });
            on(p.el, 'pointerleave', (e) => { if (e.pointerType === 'mouse') book.leave(); });
            on(p.el, 'focus', () => book.focus(p)); on(p.el, 'blur', () => book.leave());
            on(p.el, 'click', (e) => { e.stopPropagation(); if (moved || race) return; void visitCamp(p); });
            partyLayer.append(p.el);
            p.edge = document.createElement('button'); p.edge.type = 'button'; p.edge.className = 'tv-edge'; p.edge.hidden = true;
            on(p.edge, 'click', () => { if (!moved) goTo(p, 'travel'); });
            edgeLayer.append(p.edge);
        }
        p.el.className = `tv-party${p.mine ? ' is-mine' : ''}${p.leader ? ' is-leader' : ''}${p.sealed ? ' is-sealed' : ''}`; p.el.dataset.cloth = p.cloth; p.edge.dataset.cloth = p.cloth;
        p.el.innerHTML = `<span class="tv-party__body">${p.mine ? `<img class="tv-party__rose" src="${medalRays()}" alt="" draggable="false">` : ''}<span class="tv-party__logo">${classLogoHtml(p.logo)}</span><img class="tv-party__rim" src="${medalSrc(p.cloth)}" alt="" draggable="false">${p.leader && !quietNumbers ? `<img class="tv-party__crown" src="${medalCrown(p.cloth)}" alt="" draggable="false">` : ''}${quietNumbers ? '' : `<span class="tv-party__rank" style="background-image:url('${medalSeal(p.rank > 3 ? 4 : p.rank).replace(/'/g, '%27')}')">${p.rank}</span>`}${p.sealed ? '<span class="tv-party__lock"><svg viewBox="0 0 20 20" aria-hidden="true"><path d="M5.500 9V6.500a4.500 4.500 0 0 1 9 0V9" fill="none" stroke="#fff3d0" stroke-width="2.400"/><rect x="3.500" y="8.500" width="13" height="9" rx="2.500" fill="#f4c24c"/><circle cx="10" cy="12.500" r="1.700" fill="#7a4a10"/></svg></span>' : ''}</span><span class="tv-party__name"><span>${escapeHtml(p.name)}${numberOf(p)}</span></span>`;
        p.el.setAttribute('aria-label', `${p.name}: ${quietNumbers ? '' : `place ${p.rank}, ${percent(p)} of the monthly quest, `}${formatQuestStars(p.stars)} of ${formatQuestStars(p.goal)} stars${p.up ? ', in the Crystal Sky' : ''}.`);
        p.edge.setAttribute('aria-label', `Go to ${p.name}`);
        p.edge.innerHTML = `<svg class="tv-edge__way" viewBox="-37 -37 74 74" aria-hidden="true"><path d="M24 -8 36 0 24 8z" fill="#fff3d0"/></svg>${classLogoHtml(p.logo)}`;
        p.size = 0;
    }
    /** Fresh standings: the same parties keep their badges, their camps and their children. */
    function takeStandings() {
        const items = data.items; const order = [...items].sort((a, b) => String(a.tokenKey).localeCompare(String(b.tokenKey)));
        const kept = new Map(parties.map((p) => [p.key, p]));
        parties = items.map((item) => {
            const { c } = item; const old = kept.get(item.tokenKey); kept.delete(item.tokenKey);
            const p = old || { key: item.tokenKey, show: 1, joy: 0 };
            Object.assign(p, {
                id: String(c.id || ''), name: c.name || 'Class', logo: c.logo || '📚', mine: item.isMine, leader: item.isLeader, rank: item.rankPosition, rim: item.pinTier,
                pct: item.pct, reach: item.reach, stars: item.liveMonthlyStars, goal: item.goal, up: Boolean(item.inside || item.beyond), sealed: item.pct >= 100 && !item.inside && Boolean(item.portal) && !item.portal.open,
                at: item.inside || item.beyond ? clamp(Number(item.reach) || 0, SKY_FROM, BEYOND_MAX) : item.pct, lane: item.lane || 0, upLane: 0,
                cloth: order.indexOf(item) % 6, heroes: (c.heroes || []).map((h) => (h.hero || !h.living ? h : { ...h, hero: heroNow(h.id) })).filter((h) => h.hero),
                item, friends: (c.heroes || []).filter((h) => !h.living && !h.hero)
            });
            dressParty(p);
            return p;
        });
        kept.forEach((p) => { p.el.remove(); p.edge.remove(); });
        // Whoever has stepped through the Portal is in the Crystal Sky, and nowhere else.
        const through = parties.filter((p) => p.up); const lanes = beyondLanes(through.map((p) => ({ key: p.key, reach: p.at }))); through.forEach((p) => { p.upLane = lanes.get(p.key) || 0; });
        root.classList.toggle('has-mine', Boolean(mine())); dressPass();
        $('[data-token-cards]').innerHTML = data.cardsHtml;
        layCamps(); laySeals(); camp?.renew(parties); cards?.renew();
    }

    // ── What the parties stand beside ─────────────────────────────────────
    /** In the sky a camp floats on its own cloud, close under the badge and to the side the Way leaves free. */
    const raft = (p) => { const at = beyondPoint(p.at, p.upLane); const down = at.normalY >= 0 ? 1 : -1; const far = p.upLane && Math.sign(p.upLane) === down ? 1.4 : 1; const side = Math.sign(at.normalX * down) || -1; return [clamp(at.x + at.normalX * down * 52 * far + side * 34 - 12, 90, 1510), clamp(at.y + at.normalY * down * 52 * far + 6, 120, 850)]; };
    function layCamps() {
        if (!relief) return;
        const taken = [];
        // The first look for a place belongs to your class.
        [...parties].sort((a, b) => Number(b.mine) - Number(a.mine)).forEach((p) => {
            const at = `${p.up}|${Math.round(p.at * 2)}|${p.upLane}`;
            if (p.campAt !== at || !p.camp) { p.campAt = at; p.camp = p.up ? raft(p) : campSpot(relief, p.at, taken); }
            if (p.camp && !p.up) taken.push(p.camp);
        });
        heroes?.gather(parties.filter((p) => p.camp && p.heroes.length).map((p) => ({ key: p.key, x: p.camp[0], y: p.camp[1], place: p.up ? 'sky' : 'land', mine: p.mine, kids: p.heroes })));
    }
    let seals = [];
    function laySeals() {
        if (sealLayer.dataset.drawn !== data.sealsHtml) { sealLayer.innerHTML = data.sealsHtml; sealLayer.dataset.drawn = data.sealsHtml; }
        seals = [...sealLayer.querySelectorAll('.tq-wax')].map((el) => { const at = el.__at ||= { x: Number.parseFloat(el.style.left) * 16, y: Number.parseFloat(el.style.top) * 9 }; el.style.left = '0'; el.style.top = '0'; return { el, ...at }; });
    }
    /** The leading class flies its flag over the furthest realm. */
    let clasp = null;
    const flagEl = document.createElement('span'); flagEl.className = 'tv-flag'; flagEl.setAttribute('aria-hidden', 'true'); sealLayer.after(flagEl);
    const raiseFlag = () => {
        const lead = parties.find((p) => p.leader && p.at > 0 && !p.up); const spot = lead && !root.classList.contains('is-race-ahead') && REALM_LANDMARKS[furthestRealm(Math.min(100, lead.at)) || 'bronze'];
        flagEl.__at = spot || null; if (spot && flagEl.dataset.logo !== lead.logo) { flagEl.dataset.logo = lead.logo; flagEl.innerHTML = `<i></i><b>${classLogoHtml(lead.logo)}</b>`; }
    };

    // ── The camera ────────────────────────────────────────────────────────
    const view = { width: 1, height: 1, top: 0, foot: 0 };
    let camera = { x: 800, y: 450, zoom: 1 }; let goal = { ...camera }; let fly = null; let free = false; let moved = false; let dragging = false;
    let place = LAND_PLACE; const drift = [0, 0]; let chase = null; let chaseSince = 0;
    const inSky = () => place === SKY_PLACE;
    const keep = (c) => inside(c, view, place);
    const wholeZoom = () => wholeOf(view, place);
    const placeOf = (p) => (p.up ? SKY_PLACE : LAND_PLACE);
    const landStand = (at) => { const p = pointAtProgress(clamp(at, 0, 100)); return { x: p.x, y: p.y - 14 }; };
    const standAt = (at) => { if (inSky()) { const p = beyondPoint(at); return { x: p.x, y: p.y - 14 }; } return at > 100 ? { x: PORTAL.x, y: PORTAL.y + 20 } : landStand(at); };
    /** The buttons and the clouds of the app's menu cover the foot of the map: what matters stands above them. */
    const lift = (zoom) => ((view.foot - view.top) * 0.4) / zoom;
    const seat = (at, step) => {
        const here = standAt(at); const ahead = standAt(Math.min(inSky() ? 200 : 100, at + (step === 'near' ? 3 : 8))); const k = step === 'near' ? 0.15 : 0.35; const zoom = wholeZoom() * DISTANCES[step];
        return keep({ x: here.x + (ahead.x - here.x) * k, y: here.y + (ahead.y - here.y) * k - (step === 'near' ? 6 : 8) + (inSky() ? (step === 'near' ? 35 : 50) : 0) + lift(zoom), zoom });
    };
    const wholeLand = () => wholeView(view, place);
    const flyTo = (to, ms) => { chase = null; const f = flight(camera, to, view); fly = { ...f, ms: ms || f.ms, since: performance.now(), to }; goal = { ...to }; if (calm) { camera = { ...to }; fly = null; } else if (!race && phase === 'open' && Math.abs(Math.log(to.zoom / camera.zoom)) + Math.hypot(to.x - camera.x, to.y - camera.y) / 600 > 0.5) travelSound('fly'); wake(); return wait(calm ? 0 : fly?.ms || 0); };
    const goTo = (p, step) => (placeOf(p) === place ? flyTo(seat(p.at, step)) : pass(placeOf(p), () => seat(p.at, step)));
    const heart = () => { const p = heading(); if (p && placeOf(p) === place) return p.at; const here = parties.filter((one) => placeOf(one) === place).map((one) => one.at); return here.length ? Math.max(...here) : inSky() ? 112 : 84; };
    const gate = () => { if (inSky()) { const f = beyondFoot(); return keep({ x: f.x, y: 800, zoom: wholeZoom() * 3 }); } return keep({ x: PORTAL.x, y: PORTAL.y, zoom: wholeZoom() * 4.4 }); };
    const gateSpot = () => (inSky() ? { x: beyondFoot().x, y: 838, depth: 160 } : { x: PORTAL.x, y: PORTAL.y, depth: relief?.at(PORTAL.x, PORTAL.y) || 180 });

    // ── Through the Portal ────────────────────────────────────────────────
    let passing = null; let skyReady = null;
    /** The Crystal Sky's pictures: painted when the land lies open and quiet, or when someone sets out for it. */
    const skyStands = () => (skyReady ||= hangSky().catch((error) => { skyReady = null; quietly('travelMap sky')(error); }));
    /** Into its light, and out of it on the other side. `seatThere` = where the camera comes to rest. */
    function pass(to, seatThere, { quiet = false } = {}) {
        if (to === place) return passing?.done || Promise.resolve();
        if (passing) return passing.done;
        cards.close(); cards.hide(); book.close(); kidOff(); chase = null;
        const up = to === SKY_PLACE; const rest = seatThere || wholeLand;
        if (calm) { return Promise.resolve(up ? skyStands() : null).then(() => { turnTo(to); camera = rest(); goal = { ...camera }; wake(); }); }
        let finish; const done = new Promise((resolve) => { finish = resolve; });
        passing = { to, up, since: 0, turned: false, rest, finish, done, held: up ? skyStands() : null };
        passing.held?.then(() => { if (passing) passing.held = null; });
        root.classList.add('is-passing'); $('[data-sky-go]').disabled = true;
        const far = Math.hypot(camera.x - PORTAL.x, camera.y - PORTAL.y) * camera.zoom > view.width * 0.6 && !inSky();
        flyTo(gate(), far ? 1500 : 1100); passing.lead = far ? 520 : 160;
        if (!quiet) travelSound(up ? 'pass-up' : 'pass-down', { wait: passing.lead });
        return done;
    }
    function turnTo(to) { place = to; root.dataset.place = to.id; root.dataset.view = to.id; memory.view = to.id; fly = null; dressPass(); }
    function runPass(now) {
        const one = passing; one.since ||= now + one.lead;
        let ms = now - one.since;
        // The sky is still being readied: the light holds its breath.
        if (one.held && ms > PASS_MS * 0.5) { one.since = now - PASS_MS * 0.5; ms = PASS_MS * 0.5; }
        one.go = clamp(ms / PASS_MS, 0, 1);
        if (!one.turned && one.go >= PASS_TURN) {
            one.turned = true; turnTo(one.to); camera = gate(); if (inSky()) camera.y += 30; goal = { ...camera };
            const there = one.rest(); if (there) flyTo(there, 2300);
        }
        if (one.go >= 1) { passing = null; root.classList.remove('is-passing'); $('[data-sky-go]').disabled = Boolean(race); one.finish(); }
    }
    const upEl = document.createElement('span'); upEl.className = 'tv-up'; upEl.setAttribute('aria-hidden', 'true');
    const setWord = (button, icon, word) => { if (button.dataset.word === word) return; button.dataset.word = word; button.innerHTML = buttonFace(icon, word); };
    function dressPass() {
        setWord($('[data-sky-go]'), inSky() ? 'land' : 'sky', inSky() ? 'Back to land' : 'Crystal Sky');
        const name = (step, word) => { steps.querySelector(`button[data-step="${step}"] .tv-btn__word`).textContent = word; };
        name('whole', inSky() ? 'Whole sky' : 'Whole race'); name('travel', inSky() ? 'The Way' : 'The road'); name('near', mine() ? 'My class' : 'Up close');
        // Seen from the land: whose class is up there.
        const up = inSky() ? [] : parties.filter((p) => p.up).sort((a, b) => Number(b.mine) - Number(a.mine) || b.at - a.at); const go = $('[data-sky-go]');
        upEl.hidden = !up.length; upEl.innerHTML = up.slice(0, 3).map((p) => `<i class="${p.mine ? 'is-mine' : ''}">${classLogoHtml(p.logo)}</i>`).join('') + (up.length > 3 ? `<b>+${up.length - 3}</b>` : ''); go.append(upEl);
        go.setAttribute('aria-label', inSky() ? 'Back to land' : `Crystal Sky${up.length ? `. Up there: ${up.map((p) => p.name).join(', ')}` : ''}`); go.classList.toggle('is-home', inSky());
    }

    // ── What answers a hand ───────────────────────────────────────────────
    let peekedAt = 0;
    // What the signs of the land also keep clear of: the leader's flag and the round clasp of the header.
    const signsKeepClear = (l) => { const boxes = clasp ? [clasp] : []; const at = !inSky() && flagEl.__at; if (at) { const f = onScreen(l, at.x, at.y, relief.at(at.x, at.y)); boxes.push({ x: f.x - 6, y: f.y - 60, w: 54, h: 62, solid: true }); } return boxes; };
    cards = mountCards({ root, taken: signsKeepClear, parties: () => parties.map((p) => ({ ...p, at: p.up ? p.at : Math.min(p.sealed ? 99.99 : 100, p.at) })), quiet: () => quietNumbers, peeked() { if (performance.now() - peekedAt > 500) travelSound('peek'); peekedAt = performance.now(); },
        air: () => ({ ...aim, season }), records: { now: () => realmMonthKey(new Date()), read: () => import('../places/placeRecords.js').then((m) => m.readKeepers()) }, lite: () => lite, calm: () => calm,
        // Out of the place again: the camera steps back from it.
        closed(id) { if (over || race || phase !== 'open' || !shown) return; const mark = MILESTONES.find((m) => m.id === id); isCovered = false; wake(); flyTo(keep({ x: mark.x, y: mark.y + lift(wholeZoom()) * 0.2, zoom: wholeZoom() * DISTANCES.travel }), 1300); }, visit(mark, { turned = false } = {}) {
        book.close();
        const there = () => { const zoom = wholeZoom() * mark.near; return keep({ x: mark.x + Math.min(210, view.width * 0.16) / zoom, y: mark.y + (mark.look || 0) + lift(zoom) * 0.4, zoom }); };
        const to = mark.place === 'sky' ? SKY_PLACE : LAND_PLACE; travelSound(`mark-${mark.id}`);
        // From one place to the next nobody sees the map: it is simply there.
        if (turned) { if (to === SKY_PLACE) void skyStands(); if (to !== place) turnTo(to); camera = there(); goal = { ...camera }; fly = null; wake(); } else flyTo(there(), 1100);
    } });
    on(cards.layer, 'click', (e) => { const id = e.target.closest('[data-mark]')?.dataset.mark; if (id && !moved && !race && !options.peeking) cards.open(id); });
    const book = mountBook({ root, story, paint: (box, id) => hangPlace(box, id, { ...aim, season }, { lite }), parties: () => parties, spotOf: (p) => (p.up ? { x: PORTAL.x, y: PORTAL.y + 40 } : pointAtProgress(Math.min(100, p.at))), still: () => calm, remember: (key) => { memory.pinnedKey = key; },
        modelOf: (p) => p.item.model, quiet: () => quietNumbers,
        opened(p, { turn: turned } = {}) { cards.close(); if (camp?.active) { if (turned) void camp.open(p, { withBook: true }); } else if (placeOf(p) === place && !passing) flyTo(seat(p.at, 'near'), 1500); }, closed() { if (camp?.docked) camp.showBook(false); wake(); } });

    // ── A class's campfire, close up ──────────────────────────────────────
    const campSeat = (p) => { if (!p.camp) return seat(p.at, 'near'); const zoom = wholeZoom() * MAX_STEP; return keep({ x: p.camp[0] + 16, y: p.camp[1] - 10 + lift(zoom), zoom }); };
    camp = mountCamp({ root, look, wake, lite: () => lite, calm: () => calm, quiet: () => quietNumbers, map: { view, season: () => season, light: () => aim, air: () => atlas,
        spotOf: (p) => { if (!seen || placeOf(p) !== place) return null; const [x, y] = p.camp ? [p.camp[0] + 17, p.camp[1] - 8] : [standAt(p.at).x, standAt(p.at).y]; const s = onScreen(seen, x, y, depthAt(x, y)); return [s.x, s.y]; } },
        book(p) { if (book.party !== p || !book.pinned) book.show(p, { pin: true }); },
        left(p) { book.close(); if (!p || over || phase !== 'open') return; if (placeOf(p) !== place) turnTo(placeOf(p)); camera = campSeat(p); goal = { ...camera }; void flyTo(seat(p.at, 'travel'), 1500); if (root.contains(document.activeElement) || document.activeElement === document.body) steps.querySelector('button[data-step="near"]').focus({ preventScroll: true }); } });
    let visiting = 0;
    /** Flies to the class's camp, and the clearing opens round its fire. Where that cannot be drawn: up close on the map, as before. */
    async function visitCamp(p, { withBook = false } = {}) {
        if (!p || race || phase !== 'open') return; const mineNow = ++visiting; cards.close(); cards.hide(); if (!withBook) book.close(); kidOff();
        if (camp.active) { void camp.open(p, { withBook }); return; }
        if (placeOf(p) !== place) { await pass(placeOf(p), () => campSeat(p)); if (mineNow !== visiting || race || phase !== 'open') return; } else void flyTo(campSeat(p), 1500);
        if (!(await camp.open(p, { withBook })) && mineNow === visiting && !camp.active && phase === 'open' && !race) { void flyTo(seat(p.at, 'near'), 900); if (withBook) book.show(p, { pin: true }); }
    }
    const stepNow = () => { const k = camera.zoom / wholeZoom(); return k < 1.45 ? 'whole' : k < 3.1 ? 'travel' : 'near'; };
    on(steps, 'click', (e) => { const step = e.target.closest('[data-step]')?.dataset.step; if (!step || passing || race) return; cards.close(); book.close(); if (step === 'near') void visitCamp(mine() || heading()); else flyTo(step === 'whole' ? wholeLand() : seat(heart(), step)); });
    on($('[data-sky-go]'), 'click', () => { if (!race) void pass(inSky() ? LAND_PLACE : SKY_PLACE); });
    on($('[data-open-book]'), 'click', (e) => { const p = heading(); if (p && !race) void visitCamp(p, { withBook: true }).then(() => { if (e.detail === 0) book.reach(); }); });
    on($('[data-map-replay]'), 'click', () => { if (race || calm || passing || !parties.some((p) => p.at > 0)) return; void playShow(whatHappened(standings(), null), place.id); });

    const spotOf = (e) => { const box = root.getBoundingClientRect(); return [e.clientX - box.left, e.clientY - box.top]; };
    const zoomAt = (px, py, by) => {
        fly = null; chase = null; const zoom = clamp(goal.zoom * by, farZoom(view, place), wholeZoom() * MAX_STEP); const dx = px - view.width / 2; const dy = py - view.height / 2;
        goal = keep({ x: goal.x + dx / goal.zoom - dx / zoom, y: goal.y + dy / goal.zoom - dy / zoom, zoom }); wake();
    };
    const canMove = () => phase === 'open' && !passing && !race && !camp.active;
    const touches = new Map(); let speed = [0, 0]; let last = 0;
    on(root, 'pointerdown', (e) => {
        if (!canMove() || e.button > 0 || e.target.closest('nav, .tv__do, .tv__book-side, .tv-edge, .qpl, .tq-popover, .tq-wax')) return;
        // A hand on the map: it is in sight, whatever was thought before. And a mouse has one hand only.
        isCovered = false; wake(); if (e.pointerType === 'mouse') touches.clear();
        touches.set(e.pointerId, spotOf(e)); moved = false; speed = [0, 0]; last = performance.now();
    });
    on(window, 'pointermove', (e) => {
        const was = touches.get(e.pointerId); if (!was) return;
        const now = spotOf(e);
        if (touches.size === 2) {
            const other = [...touches].find(([id]) => id !== e.pointerId)[1];
            zoomAt((now[0] + other[0]) / 2, (now[1] + other[1]) / 2, Math.hypot(now[0] - other[0], now[1] - other[1]) / Math.max(20, Math.hypot(was[0] - other[0], was[1] - other[1])));
        }
        const dx = (now[0] - was[0]) / touches.size; const dy = (now[1] - was[1]) / touches.size;
        if (!moved && Math.hypot(dx, dy) < 4) return;
        moved = true; dragging = true; fly = null; chase = null; root.classList.add('is-dragging'); cards.hide(); book.leave(); kidOff();
        const at = performance.now(); const dt = Math.max(4, at - last); last = at;
        speed = [speed[0] * 0.6 + (dx / dt) * 0.4, speed[1] * 0.6 + (dy / dt) * 0.4];
        goal = keep({ x: goal.x - dx / goal.zoom, y: goal.y - dy / goal.zoom, zoom: goal.zoom }); touches.set(e.pointerId, now); wake();
    });
    ['pointerup', 'pointercancel'].forEach((type) => on(window, type, (e) => {
        if (!touches.delete(e.pointerId) || touches.size) return;
        dragging = false; root.classList.remove('is-dragging');
        if (moved && performance.now() - last < 60) goal = keep({ x: goal.x - (speed[0] * 260) / goal.zoom, y: goal.y - (speed[1] * 260) / goal.zoom, zoom: goal.zoom });
    }));
    on(root, 'wheel', (e) => {
        if (e.target.closest('.qpl, .tq-popover')) return;
        if (phase !== 'open') return;
        if (camp.covers && e.deltaY > 30) { e.preventDefault(); camp.close(); return; }
        e.preventDefault(); if (canMove()) { if (!book.pinned) book.close(); zoomAt(...spotOf(e), Math.exp(-clamp(e.deltaY * (e.deltaMode ? 30 : 1), -160, 160) * 0.0021)); }
    }, { passive: false });
    on(root, 'keydown', (e) => {
        if (e.key === 'Escape' && (book.party || camp.active)) { e.stopPropagation(); e.preventDefault(); if (book.party) book.close({ focus: !camp.active }); else camp.close(); return; }
        if (!canMove() || e.ctrlKey || e.metaKey || e.altKey || e.target.closest('.qpl, .tq-popover')) return;
        const push = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key];
        if (push) { e.preventDefault(); fly = null; goal = keep({ x: goal.x + (push[0] * view.width * 0.22) / goal.zoom, y: goal.y + (push[1] * view.height * 0.22) / goal.zoom, zoom: goal.zoom }); wake(); }
        if (e.key === '+' || e.key === '=') zoomAt(view.width / 2, view.height / 2, 1.3);
        if (e.key === '-') zoomAt(view.width / 2, view.height / 2, 1 / 1.3);
        if (e.key === 'Home') { e.preventDefault(); flyTo(wholeLand()); }
        if (e.key === 'PageUp' && !inSky()) { e.preventDefault(); void pass(SKY_PLACE); }
        if (e.key === 'PageDown' && inSky()) { e.preventDefault(); void pass(LAND_PLACE); }
    });

    /** The map spot under a spot of the screen. */
    const under = (px, py) => { if (!seen) return null; let x = camera.x + (px - view.width / 2) / camera.zoom; let y = camera.y + (py - view.height / 2) / camera.zoom; for (let i = 0; i < 5; i += 1) { const s = onScreen(seen, x, y, depthAt(x, y)); x += (px - s.x) / s.size; y += (py - s.y) / s.size; } return { x, y }; };
    // The children: their name when a hand comes near, a trick and a cheer when they are pressed.
    let kidNow = null; let kidWords = 0; const pin = mountPin(pinEl, { air: () => ({ ...aim, season }), lite: () => lite });
    function kidOff() { if (kidNow || !kidEl.hidden) { kidNow = null; kidEl.hidden = true; root.classList.remove('is-on-kid'); } if (!pinEl.hidden) pinEl.hidden = true; }
    const showKid = (found, words = '') => { kidNow = found; kidEl.hidden = false; kidEl.classList.toggle('is-saying', Boolean(words)); kidEl.textContent = words || String(found.kid.name || '').split(' ')[0]; };
    const campUnder = (px, py) => parties.find((p) => p.camp && p.show > 0.9 && placeOf(p) === place && (() => { const s = onScreen(seen, p.camp[0] + 4, p.camp[1] - 12, depthAt(...p.camp)); return Math.hypot((px - s.x) / (44 * s.size), (py - s.y) / (28 * s.size)) < 1; })()) || null;
    let handAt = null;
    on(root, 'pointermove', (e) => { if (e.pointerType === 'mouse' && canMove() && !dragging) { handAt = e.target === landEl || e.target.classList.contains('tv-mark') ? spotOf(e) : null; if (!handAt) { if (!kidWords) kidOff(); } else wake(); } });
    on(root, 'pointerleave', () => { handAt = null; if (!kidWords) kidOff(); });
    /** The road under the hand, in steps of half a percent: on the land, or beyond the Portal. */
    const roadSteps = () => Array.from({ length: inSky() ? (BEYOND_MAX - BEYOND_FROM) * 2 + 1 : 201 }, (_, i) => (inSky() ? BEYOND_FROM : 0) + i / 2);
    /** Once a frame at most: who or what is under the hand. */
    function feel() {
        if (!handAt || !seen || kidWords) return;
        const [px, py] = handAt; handAt = null;
        const found = heroes?.under(seen, place.id, px, py); root.classList.toggle('is-on-kid', Boolean(found) || Boolean(campUnder(px, py)));
        if (found) { showKid(found); pinEl.hidden = true; return; }
        if (kidNow) { kidNow = null; kidEl.hidden = true; }
        if (options.peeking || document.elementFromPoint?.(...toPage(px, py))?.closest?.('.tv-mark')) { pinEl.hidden = true; return; }
        // On the road itself: how far this spot is, and what the class still needs to stand here.
        const near = nearestOnLine(roadSteps().map((at) => { const w = inSky() ? beyondPoint(at) : pointAtProgress(at); return { at, ...onScreen(seen, w.x, w.y, depthAt(w.x, w.y)) }; }), px, py);
        if (near.d > 20) { pinEl.hidden = true; return; }
        const who = heading(); const spot = inSky() ? describeWaySpot(near.at, who && { ...who, reach: Math.max(who.at, who.reach) }) : describeRoadSpot(near.at, who && { name: who.name, progress: Math.min(100, who.at), stars: who.stars, goal: who.goal });
        pin.show(pinModel(near.at, spot, who && { name: who.name, logo: who.logo, at: who.at }, quietNumbers), near, view);
    }
    const toPage = (px, py) => { const box = root.getBoundingClientRect(); return [px + box.left, py + box.top]; };
    on(root, 'click', (e) => {
        if (!canMove() || moved || !(e.target === landEl || e.target.classList.contains('tv-mark')) || !seen) return;
        const [px, py] = spotOf(e); const found = heroes?.under(seen, place.id, px, py);
        if (found) { e.stopImmediatePropagation(); greet(found); return; }
        const p = campUnder(px, py);
        if (p) { e.stopImmediatePropagation(); p.joyUntil = performance.now() + 2600; travelSound('camp'); void visitCamp(p); return; }
        if (e.target === landEl && !lite && !calm) { const at = under(px, py); fx?.burst('touch', { ...at, depth: depthAt(at.x, at.y), place: place.id, size: 1.6 / Math.max(0.6, camera.zoom) }); }
    }, { capture: true });
    function greet(found) {
        const tricks = ['jump', 'spin', 'cheer', 'dance', 'wave', 'hop']; const act = tricks[Math.floor(Math.random() * tricks.length)];
        heroes.play(found.kid, act); travelSound('hop'); clearTimeout(kidWords); showKid(found); wake();
        kidWords = setTimeout(() => { kidWords = 0; kidOff(); }, 2600);
        import('../../heroArt/voice.js').then(({ cheerFor }) => cheerFor(found.kid.hero, { greet: true, say: (text) => { if (over) return; clearTimeout(kidWords); if (text) { showKid(found, text); kidWords = setTimeout(() => { kidWords = 0; kidOff(); }, 9000); } else { kidWords = 0; kidOff(); } } })).catch(quietly('travelMap hero voice'));
    }

    // ── Its place on the page ─────────────────────────────────────────────
    function fit() {
        if (!root.isConnected) return;
        const full = isMapFull(); const slot = root.parentElement; const main = root.closest('main'); const page = main ? main.getBoundingClientRect() : { left: 0, top: 0, width: document.documentElement.clientWidth, bottom: window.innerHeight };
        const across = main ? main.clientWidth : page.width;
        if (!slot.clientWidth && !full) return;
        root.classList.toggle('is-full', full);
        const nav = document.getElementById('bottom-nav-bar')?.getBoundingClientRect();
        if (full) Object.assign(root.style, { width: '', height: '', marginLeft: '', marginTop: '', marginBottom: '' });
        else {
            root.style.marginLeft = '0px'; root.style.marginTop = '0px'; root.style.marginBottom = '0px';
            const box = slot.getBoundingClientRect(); const scrolled = main?.scrollTop || 0; const board = document.querySelector('#class-leaderboard-tab .qh')?.getBoundingClientRect();
            const head = document.querySelector('#award-header-atmosphere')?.getBoundingClientRect();
            // The land begins behind the hanging board, right under the app's header.
            const roof = Math.max(page.top, head && head.height ? Math.min(head.bottom, board ? board.top + 24 : head.bottom) : page.top);
            const under = board && board.height ? Math.max(0, board.top - scrolled * 0 - roof) : 0; const top = board && board.height ? Math.min(box.top, board.top + scrolled - under) : box.top + scrolled;
            view.top = board && board.height ? Math.max(0, board.bottom + scrolled - top) : 0;
            root.style.marginLeft = `${(page.left - box.left).toFixed(1)}px`; root.style.marginTop = `${(top - box.top - scrolled).toFixed(1)}px`;
            root.style.width = `${across}px`; root.style.height = `${Math.max(420, Math.round(window.innerHeight - top))}px`;
            if (main) { const spare = main.scrollHeight - main.clientHeight; if (spare > 0) root.style.marginBottom = `${-spare}px`; }
        }
        if (full) view.top = 0;
        const box = root.getBoundingClientRect(); view.width = Math.max(1, root.clientWidth); view.height = Math.max(1, root.clientHeight);
        view.foot = !full && nav && nav.height && nav.top < box.bottom && getComputedStyle(document.getElementById('bottom-nav-bar')).visibility !== 'hidden' ? Math.min(150, Math.max(0, box.bottom - nav.top)) : 0;
        const pin = !full && document.querySelector('#class-leaderboard-tab .qh__brooch')?.getBoundingClientRect(); clasp = pin && pin.height ? { x: pin.left - box.left, y: pin.top - box.top, w: pin.width, h: pin.height, solid: true } : null;
        root.style.setProperty('--tv-foot', `${Math.round(view.foot)}px`); root.style.setProperty('--tv-top', `${Math.round(view.top)}px`);
        scrollWide = Math.min(view.width * 0.86, ((view.height - view.top - view.foot * 0.8) * 0.86 * 16) / 9); scrollEl.style.width = `${scrollWide}px`;
        if (phase === 'rolled') poseScroll();
        goal = keep(goal); camera = free ? camera : keep(camera); parties.forEach((p) => { p.size = 0; });
        book.place(); wake();
    }
    let fitting = 0; const refit = () => { cancelAnimationFrame(fitting); fitting = requestAnimationFrame(() => { const [w, h] = [view.width, view.height]; fit(); if (race && (Math.abs(w - view.width) > 40 || Math.abs(h - view.height) > 40)) race.resize(); }); };
    on(window, 'resize', refit); const sizes = new ResizeObserver(() => { if (root.parentElement?.clientWidth && Math.abs((root.closest('main')?.clientWidth || view.width) - view.width) > 1 && !isMapFull()) refit(); }); if (root.parentElement) sizes.observe(root.parentElement);

    const fillButton = $('[data-map-fill]');
    const nameFill = () => { const full = isMapFull(); setWord(fillButton, full ? 'small' : 'fill', full ? 'Smaller' : 'Fill screen'); fillButton.setAttribute('aria-pressed', String(full)); fillButton.setAttribute('aria-label', full ? 'Smaller' : 'Fill screen'); };
    const fill = (next) => {
        if (race || passing || phase !== 'open') return;
        book.close(); const step = stepNow(); const at = { ...camera }; const k = camera.zoom / wholeZoom();
        void setMapFull(next, { fit: () => { fit(); camera = keep({ ...at, zoom: wholeZoom() * k }); goal = { ...camera }; } }).then(() => { if (over) return; nameFill(); fit(); flyTo(step === 'whole' ? wholeLand() : keep({ ...at, zoom: wholeZoom() * k }), 700); });
    };
    // A press while the scroll opens flies straight in.
    on(root, 'pointerdown', () => { if (motion?.kind === 'open' && !motion.flying) motion.since = Math.min(motion.since, performance.now() - motion.flyAt); });
    nameFill();
    on(fillButton, 'click', (e) => { e.stopPropagation(); fill(!isMapFull()); });
    on(document, 'fullscreenchange', () => { nameFill(); refit(); });
    on(document, 'gcq:map-screen-left', () => { if (shown) fill(false); });
    on(document, 'keydown', (e) => {
        if (!shown || e.defaultPrevented || e.ctrlKey || e.metaKey || e.altKey || e.target.closest?.('input, textarea, select, [contenteditable="true"]')) return;
        const key = e.key.toLowerCase(); if (key !== 'f' && !(key === 'escape' && isMapFull())) return;
        if (book.party || (camp.active && key === 'escape') || root.classList.contains('has-page') || covered()) return;
        e.preventDefault(); fill(key === 'f' ? !isMapFull() : false);
    });

    // ── The scroll ────────────────────────────────────────────────────────
    let phase = 'rolled'; let scrollWide = 1; let motion = null;
    const paper = mountQuestScroll(scrollEl); const cord = mountCord(scrollEl);
    const inkReady = dressProps(scrollEl, season).catch(quietly('travelMap ink'));
    const mark = (name, on_) => { root.classList.toggle(name, on_); scrollEl.classList.toggle(name, on_); };
    const setScroll = (pose) => { root.dataset.scroll = pose; scrollEl.dataset.scroll = pose; };
    const onScroll = () => ({ x: 800, y: 450 + ((view.foot * 0.8 - view.top) * 0.5) / (scrollWide / 1600), zoom: scrollWide / 1600 });
    const poseScroll = () => { scrollEl.style.transform = `translate(-50%, -50%) translateY(${((view.top - view.foot * 0.8) * 0.5).toFixed(1)}px)`; };
    function rollShut() {
        motion?.finish(false); motion = null; free = false; chase = null; fly = null; phase = 'rolled'; setScroll('rolled'); scrollEl.style.visibility = ''; landEl.style.clipPath = ''; poseScroll();
        ['is-awake', 'is-open', 'is-settled', 'is-underway', 'is-unsealing', 'is-blooming', 'is-furling', 'is-arriving', 'is-fresh'].forEach((name) => mark(name, false));
        paper?.draw(0); cord?.tie(); scrollEl.style.setProperty('--tq-open', '0'); cards.close(); cards.hide(); camp?.shut(); book.close(); kidOff();
    }
    /** Lays the scroll round the land it shows, `open` wide; `grow` = how much bigger than at rest. */
    function layScroll(show, into, ms) {
        const l = lens(camera, view, { flat: true, place }); const mid = onScreen(l, 800, 450, 200); const grow = (camera.zoom / onScroll().zoom) * (1 + 3 * into ** 1.6);
        scrollEl.style.transform = `translate(-50%, -50%) translate(${(mid.x - view.width / 2).toFixed(1)}px, ${(mid.y - view.height / 2).toFixed(1)}px) scale(${grow.toFixed(4)})`;
        if (into < 0.6) paper?.draw(show.open, into > 0 ? null : { ...show, ms });
        const { left } = scrollRolls(show.open); const w = scrollWide * grow; const h = (w * 9) / 16; const side = Math.max(0, left) * w;
        const inset = [mid.y - h / 2, view.width - (mid.x + w / 2) + side, view.height - (mid.y + h / 2), mid.x - w / 2 + side].map((v) => `${Math.max(0, v).toFixed(1)}px`).join(' ');
        landEl.style.clipPath = `inset(${inset} round ${Math.max(0, 18 * (1 - into * 3)).toFixed(1)}px)`;
    }
    function runMotion(now) {
        const ms = now - motion.since;
        if (motion.kind === 'open') {
            const tier = lite ? 'lite' : 'full'; const shown_ = openingAt(ms * PACE, tier); const into = clamp((ms - motion.flyAt) / INTO_MS, 0, 1);
            layScroll(shown_, into, ms * PACE); cord?.play(ms * PACE - OPENING[tier].pull);
            if (ms * PACE > OPENING[tier].wash) mark('is-blooming', true);
            if (!motion.flying && ms >= motion.flyAt) { motion.flying = true; mark('is-unsealing', false); const to = motion.rest(); const f = flight(camera, to, view); fly = { ...f, ms: INTO_MS, since: now, to }; goal = { ...to }; travelSound('fly'); }
            if (into >= 1) { const { finish } = motion; motion = null; free = false; landEl.style.clipPath = ''; opened(); finish(true); }
            return;
        }
        // Rolling up: first out of the land, back to the whole of it, then the paper comes in.
        const back = clamp(ms / motion.back, 0, 1); const paperMs = Math.max(0, ms - motion.back);
        layScroll(paperMs ? closingAt(paperMs) : { open: 1, lift: 0, glow: 0, bloom: 9 }, 1 - back, -1); if (back > 0.4) paper?.draw(paperMs ? closingAt(paperMs).open : 1, paperMs ? { ...closingAt(paperMs), ms: -1 } : null);
        if (paperMs >= CLOSING.total) { const { finish } = motion; motion = null; rollShut(); finish(true); }
    }
    function opened() {
        welcome(); phase = 'open'; setScroll('open'); scrollEl.style.visibility = 'hidden';
        ['is-unsealing', 'is-blooming'].forEach((name) => mark(name, false)); ['is-awake', 'is-open', 'is-settled'].forEach((name) => mark(name, true));
        // The dock may still have been on its way when the window was measured.
        refit(); setTimeout(() => { if (phase === 'open' && !race && !over) refit(); }, 900);
    }
    /** Breaks the seal and flies in. Resolves with true once the camera has landed (false: it was stopped). */
    function unroll(rest) {
        if (phase === 'open') return Promise.resolve(true);
        mark('is-awake', true); phase = 'opening'; setScroll('moving');
        if (calm) { camera = rest(); goal = { ...camera }; opened(); wake(); return Promise.resolve(true); }
        free = true; fly = null; camera = onScroll(); goal = { ...camera }; mark('is-unsealing', true);
        const tier = lite ? 'lite' : 'full'; const spots = inSky() ? [110, 125, 150, 175, 200].map((at) => beyondPoint(at)) : REALM_PLACES;
        scrollEl.dataset.view = place.id; paper?.opening({ tier, season: lookOf(season)?.base, places: spots.map(({ x, y }) => [x / 1600, y / 1600]) });
        return new Promise((finish) => { motion = { kind: 'open', since: performance.now(), flyAt: FLY_AT[tier], flying: false, rest, finish }; wake(); });
    }

    // ── The race ──────────────────────────────────────────────────────────
    let race = null; let hold = null;
    const standings = () => parties.map((p) => ({ key: p.key, stars: p.stars, up: p.up, name: p.name, mine: p.mine, reach: p.at, logicalReach: p.up ? p.reach : p.at, rank: p.rank }));
    const raceToShow = () => { if (options.peeking || !options.leagueKey || memory.caughtUp || calm || !view.width) return null; const news = skyNews(whatHappened(standings(), lastSeen(options.viewer, options.leagueKey)), SKY_FROM); return news.kind === 'none' ? null : news; };
    const markSeen = () => { memory.caughtUp = true; if (!options.peeking) rememberSeen(options.viewer, options.leagueKey, standings()); };
    const plan = (news, endView) => { const told = quietNumbers ? gentleStory(raceStory(news), news.entries) : raceStory(news); return { told, plan: planJourney(news.entries, { kind: news.kind, hero: told.hero, endView, style: told.style, own: told.own }) }; };
    /** Until the race has told it, nothing on the map may give its ending away. */
    const holdBack = (news) => { hold = news ? { reached: news.kind === 'whole' ? 0 : Math.max(0, ...news.entries.map((e) => e.from)) } : null; root.classList.toggle('is-race-ahead', Boolean(news)); raiseFlag(); };
    async function playShow(news, endView = heading()?.up ? 'sky' : 'land') {
        const { told, plan: course } = plan(news, endView); const mineNow = turn;
        camp.shut(); book.close(); cards.close(); cards.hide(); kidOff(); holdBack(news);
        root.classList.add('is-racing', 'is-underway'); parties.forEach((p) => { p.walk = null; });
        let module = null; try { module = await import('./travelRace.js'); } catch (error) { console.warn('The race could not load; the parties stand where they are.', error); }
        if (module && place.id !== course.startView && !over && phase === 'open') await pass(course.startView === 'sky' ? SKY_PLACE : LAND_PLACE);
        if (!module || over || turn !== mineNow || phase !== 'open') { holdBack(null); root.classList.remove('is-racing'); return module ? 'left' : 'seen'; }
        const playing = module.playTravelRace({ root, layer: showLayer, plan: course, news, told, parties: new Map(parties.map((p) => [p.key, p])), quietNumbers, lite,
            stage: {
                view, wholeZoom: (id) => wholeOf(view, id === 'sky' ? SKY_PLACE : LAND_PLACE), keep: (c, id) => inside(c, view, id === 'sky' ? SKY_PLACE : LAND_PLACE), lift, depthAt: (x, y, id) => (id === 'sky' ? WAY_DEPTH : relief.at(x, y)),
                get place() { return place.id; }, get passing() { return Boolean(passing); }, get camera() { return camera; },
                follow(target, rate) { chase = { target, rate }; chaseSince = performance.now(); fly = null; },
                pass(id, rest) { return pass(id === 'sky' ? SKY_PLACE : LAND_PLACE, rest, { quiet: true }); },
                jump(id) { if (passing) { passing.finish(); passing = null; root.classList.remove('is-passing'); } turnTo(id === 'sky' ? SKY_PLACE : LAND_PLACE); camera = keep(camera); goal = { ...camera }; },
                burst: (kind, at) => fx?.burst(kind, at), PASS_MS, PASS_TURN, reveal() { holdBack(null); }, screen: (x, y, id) => (seen ? onScreen(seen, x, y, id === 'sky' ? WAY_DEPTH : relief.at(x, y)) : { x: view.width / 2, y: view.height / 2, size: 1 })
            } });
        race = playing; heroes?.rest(true); $('[data-sky-go]').disabled = true;
        memory.showing = { league: options.leagueKey, viewer: options.viewer?.id || '', finished: playing.finished }; wake();
        const how = await playing.finished;
        if (race === playing) race = null;
        memory.showing = null; chase = null; holdBack(null); root.classList.remove('is-racing'); heroes?.rest(false); $('[data-sky-go]').disabled = false;
        if (over || phase !== 'open') return how;
        parties.forEach((p) => { p.size = 0; });
        if (how === 'whole') void flyTo(place.id === endView ? (heading() && placeOf(heading()) === place ? seat(heading().at, 'travel') : wholeLand()) : camera, 2000);
        else if (how === 'skipped') { const to = endView === 'sky' ? SKY_PLACE : LAND_PLACE; const p = heading(); const rest = () => (p && placeOf(p) === to ? seat(p.at, 'travel') : wholeLand()); if (to === place) flyTo(rest(), 1100); else if (passing) await passing.done; else void pass(to, rest); }
        return how;
    }
    /** Someone is looking on: a live star walks its class on from where it was drawn. */
    function walkOn(before) {
        const now = performance.now(); let n = 0;
        parties.forEach((p) => {
            const was = before.get(p.key); if (!was || calm) return;
            const from = p.up ? Math.max(100, Math.min(p.at, was.reach)) : Math.min(p.at, was.progress); const gain = p.stars - was.stars;
            if (Math.abs(p.at - from) < 0.05) return;
            p.walk = { from, to: p.at, since: now + 160 + n * 120, ms: Math.min(3000, 900 + Math.abs(p.at - from) * 40), gain }; n += 1;
        });
    }
    function stepWalks(now) {
        parties.forEach((p) => {
            if (!p.walk) return;
            const { from, to, since, ms, gain } = p.walk; const k = clamp((now - since) / ms, 0, 1); p.walk.now = from + (to - from) * (k < 0.5 ? 2 * k * k : 1 - 2 * (1 - k) ** 2);
            if (k < 1) return;
            p.walk = null; layCamps(); const spot = p.up ? beyondPoint(p.at, p.upLane) : pointAtProgress(Math.min(100, p.at)); const at = { x: spot.x, y: spot.y, depth: depthOf(p.up ? 'sky' : 'land', spot.x, spot.y), place: p.up ? 'sky' : 'land' };
            fx?.burst('cheer', at); if (!quietNumbers && gain > 0) { const chip = document.createElement('span'); chip.className = 'tv-party__gain'; chip.setAttribute('aria-hidden', 'true'); chip.textContent = `+${formatQuestStars(Math.round(gain * 10) / 10)}★`; p.el.append(chip); setTimeout(() => chip.remove(), 2200); }
            [30, 60, 85].forEach((gate_) => { if (!p.up && from < gate_ && to >= gate_) { fx?.burst('gate', { ...at, gate: gate_ }); travelSound('gate'); } });
        });
    }

    // ── Painting, and painting again when the light changes ───────────────
    let built = null; let building = null; let travel = null; let relief = null; let pieces = null; let skyPieces = null; let atlas = null; let skySheet = null; let heroes = null; let fx = null;
    let hung = ''; let fading = null; let wanted = 0;
    const depthOf = (id, x, y) => (id === 'sky' ? WAY_DEPTH : relief.at(x, y)); const depthAt = (x, y) => depthOf(place.id, x, y);
    const jobFor = (to = aim) => ({ season, light: to.light, soft: Boolean(to.soft), lite, width: widthFor({ lite, pixels: window.innerWidth * Math.min(1.5, devicePixelRatio || 1) }) });
    const stampOf = (job) => `${job.light}|${job.soft}|${job.width}`;
    /** The land for the pages of the Party Book. */
    const keepForBook = (picture) => { const canvas = worldEl.querySelector('canvas'); canvas.width = 1200; canvas.height = 675; const k = picture.width / PAINTED[2]; canvas.getContext('2d').drawImage(picture, -PAINTED[0] * k, -PAINTED[1] * k, 1600 * k, 900 * k, 0, 0, 1200, 675); };
    async function build() {
        const job = jobFor(); const kept = await keptLike(job);
        // Whatever lies ready opens the map; else a small picture is painted first. The fine one in the right light comes over it once the map lies open.
        const quick = kept ? kept.job : { ...job, width: 2048 };
        const [painting, sheet] = await Promise.all([kept || getPainting(quick), atlasFor(season)]);
        if (over) { painting.picture.close?.(); return; }
        relief = reliefFrom(painting.relief, lite ? 160 : 256); atlas = sheet;
        travel = createTravelView({ canvas: landEl, picture: painting.picture, relief, atlas: atlas.canvas, look, skyWay: { pointAt: beyondPoint, depth: WAY_DEPTH } });
        keepForBook(painting.picture); painting.picture.close?.(); hung = stampOf(quick);
        fx = createFx({ view: travel, few: lite ? 0.45 : 1 }); heroes = createCampHeroes({ view: travel, look, lite, calm, changed: () => { if (calm) wake(); } });
        dressPieces(); layCamps();
        if (inSky()) await skyStands();
    }
    const dressPieces = () => { pieces = piecesFor({ view: travel, relief, atlas, look, lite, glass: () => view }); if (skySheet) skyPieces = skyPiecesFor({ view: travel, atlas: skySheet, look, lite, glass: () => view }); };
    async function hangSky(light = aim.light) {
        const sheet = await paintSkyAtlas(season, light, { lite }); if (over || !travel || !(await travel.hangSky(sheet.canvas))) return;
        skySheet = { parts: sheet.parts, shape: sheet.shape, air: sheet.air, light }; sheet.canvas.width = 1; skyPieces = skyPiecesFor({ view: travel, atlas: skySheet, look, lite, glass: () => view });
    }
    const ensureBuilt = () => { building ||= build().then(() => { built = true; void repaint(); }).catch((error) => { console.warn('The travelling map could not open; the scroll map takes over.', error); if (!over) { restTravel(); fail(error); } throw error; }); return building; };
    /** The light outside is another one now (or the fine picture is still missing): it is painted beside this one and comes over it slowly. */
    async function repaint() {
        if (!built || race || motion || fading || over || !shown) return;
        const job = jobFor(); const stamp = stampOf(job); if (stamp === hung) return;
        const mineNow = ++wanted;
        try {
            // Painting keeps the graphics card busy: first the scroll opens and the race is run.
            do await wait(700); while ((phase !== 'open' || race || hold || passing) && !over && mineNow === wanted);
            if (over || !travel || mineNow !== wanted) return;
            const next = await getPainting(job); if (over || !travel || mineNow !== wanted || stampOf(jobFor()) !== stamp) { next.picture.close?.(); if (!over && mineNow === wanted) void repaint(); return; }
            // Never while the camera flies or a race runs: a picture this size takes the graphics card a moment.
            while ((race || fly || motion || passing || fading) && !over) await wait(300);
            if (over || !travel || mineNow !== wanted) { next.picture.close?.(); return; }
            const hangs = await travel.ready(next.picture); if (hangs) keepForBook(next.picture); next.picture.close?.();
            if (!hangs || over || !travel) return;
            const sameLight = hung.startsWith(`${job.light}|${job.soft}`); hung = stamp; fading = { since: performance.now(), ms: calm ? 0 : sameLight ? 400 : 2600 };
            if (skySheet && skySheet.light !== job.light) skyReady = hangSky(job.light);
            wake();
        } catch (error) { quietly('travelMap repaint')(error); }
    }
    /** Out of sight for long: the graphics card gets its memory back. The pictures stay in this device's store. */
    function sleep() {
        if (!built || shown || over) return; if (phase !== 'rolled') rollShut();
        cancelAnimationFrame(ticking); ticking = 0; camp.sleep(); heroes?.destroy(); travel?.destroy(); travel = null; pieces = null; skyPieces = null; skySheet = null; skyReady = null; heroes = null; fx = null; relief = null; built = null; building = null; fading = null; hung = ''; seen = null;
        const fresh = landEl.cloneNode(false); landEl.replaceWith(fresh); landEl = fresh; listenToCanvas();
    }
    let lost = 0;
    function listenToCanvas() {
        landEl.addEventListener('webglcontextlost', (e) => {
            if (over || !built) return;
            e.preventDefault(); lost += 1; console.warn('The travelling map lost the graphics card.'); const was = shown; race?.stop('left'); rollShut(); shown = false; sleep(); shown = was;
            if (lost > 1) { restTravel(); fail(new Error('graphics card lost')); } else if (was) void come();
        }, { signal: listeners.signal });
    }
    listenToCanvas();

    // ── Every frame ───────────────────────────────────────────────────────
    let ticking = 0; let before = 0; let t = 0; let seen = null; let shown = false; let turn = 0; let ownStep = '';
    let sharp = Math.min(lite ? 1 : 1.5, devicePixelRatio || 1); let frames = []; let gauge = 0; let slow = 0; let dire = 0; let flash = 0; let bolt = null; let nextBolt = 0; let coverAt = 0; let isCovered = false;
    /** A window lies over the map: it holds still until it is seen again. */
    // Asked of the page itself: a window that is put away may leave its contents behind (the realm windows do).
    const covered = () => {
        if (![...document.querySelectorAll('.fixed.inset-0:not(.hidden)[id$="modal"]')].some((el) => el.getClientRects().length)) return false;
        const box = root.getBoundingClientRect(); const top = document.elementFromPoint(box.left + box.width / 2, clamp(box.top + box.height / 2, 0, window.innerHeight - 1));
        return Boolean(top) && !root.contains(top);
    };
    function wake() { if (!ticking && !over && travel && shown && phase !== 'rolled' && !document.hidden) { before = performance.now(); ticking = requestAnimationFrame(frame); } }
    const poseOf = (p) => {
        const told = race?.pose(p.key); if (told !== undefined) return told;
        const at = p.walk?.now ?? p.walk?.from ?? p.at;
        if (inSky()) { if (!p.up) return null; const s = beyondPoint(at, p.upLane); return { x: s.x, y: s.y, at, run: p.walk ? 0.8 : 0 }; }
        if (p.up) return null;
        const s = pointAtProgress(at); return { x: s.x, y: s.y, nx: s.normalX, ny: s.normalY, lane: p.lane, at, run: p.walk ? 0.8 : 0 };
    };
    function arrange(l, busy) {
        const reach = reachedNow(); if (!race) cards.arrange(l, place.id, depthAt, reach, busy, view.foot, view.top);
        const me = mine(); const zoomed = stepNow(); const far = String(zoomed === 'whole'); if (cards.layer.dataset.far !== far) cards.layer.dataset.far = far; const c = me && standAt(me.at);
        const step = zoomed === 'near' && (!me || placeOf(me) !== place || Math.hypot(c.x - camera.x, c.y - camera.y) * camera.zoom > view.width * 0.4) ? 'close' : zoomed;
        if (ownStep !== step) { ownStep = step; root.dataset.step = step; steps.querySelectorAll('button').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.step === step))); }
        const small = view.height < 520 ? 0.86 : 1; const floor = view.height - Math.max(108, view.foot + 74); const roof = Math.max(56, view.top + 30);
        parties.forEach((p) => {
            const pose = hold && !race ? null : poseOf(p); const away = !pose || (pose.alpha ?? 1) <= 0.01;
            if (p.el.hidden !== away) p.el.hidden = away;
            if (away) { if (!p.edge.hidden) p.edge.hidden = true; return; }
            const depth = depthAt(pose.x, pose.y); let spot = onScreen(l, pose.x, pose.y, depth); const size = clamp(spot.size * 36, 52, 94) * small * (pose.size ?? 1);
            // Side by side on the road: a badge's width apart, however near the camera is.
            if (pose.lane) { const off = (pose.lane * size * 0.98) / spot.size; spot = onScreen(l, pose.x + pose.nx * off, pose.y + pose.ny * off, depth); }
            if (!p.size || (!busy && Math.abs(p.size - size) > 0.5)) { p.size = Math.max(1, Math.round(size)); p.el.style.setProperty('--size', `${p.size}px`); }
            p.el.style.transform = `translate(${spot.x.toFixed(1)}px, ${spot.y.toFixed(1)}px) scale(${(size / p.size).toFixed(3)})`; p.screen = spot;
            const alpha = (pose.alpha ?? 1).toFixed(2); if (p.alpha !== alpha) { p.alpha = alpha; p.el.style.opacity = alpha; }
            const level = Math.round(pose.y) + (p.mine ? 6 : 0) + (pose.star ? 2000 : 0); if (p.level !== level) { p.level = level; p.el.style.zIndex = String(level); }
            const gait = pose.run > 0.02 ? (pose.run > 0.8 ? 'run' : pose.run > 0.45 ? 'jog' : 'walk') : pose.ready ? 'ready' : ''; if (p.gait !== gait) { p.gait = gait; if (gait) p.el.dataset.gait = gait; else delete p.el.dataset.gait; }
            const m = 34; const y = spot.y - size * 0.5; const out = !race && (spot.x < -m || spot.x > view.width + m || y < view.top * 0.8 - 6 || y > view.height - view.foot * 0.6 + m);
            if (p.edge.hidden === out) p.edge.hidden = !out;
            if (out) { const ex = clamp(spot.x, 48, view.width - 48); const ey = clamp(y, roof, floor); p.edge.style.transform = `translate(${ex.toFixed(1)}px, ${ey.toFixed(1)}px)`; p.edge.firstChild.style.rotate = `${Math.round((Math.atan2(y - ey, spot.x - ex) * 180) / Math.PI)}deg`; }
        });
        const onLand = !inSky() && !race && zoomed !== 'whole';
        seals.forEach((s) => { const p = onLand && onScreen(l, s.x, s.y, relief.at(s.x, s.y)); const here = p && p.x > -40 && p.x < view.width + 40 && p.y > 0 && p.y < view.height + 40; if (s.el.hidden === Boolean(here)) s.el.hidden = !here; if (here) s.el.style.translate = `${p.x.toFixed(1)}px ${p.y.toFixed(1)}px`; });
        const f = flagEl.__at && !inSky() && !race && onScreen(l, flagEl.__at.x, flagEl.__at.y, relief.at(flagEl.__at.x, flagEl.__at.y)); if (flagEl.hidden === Boolean(f)) flagEl.hidden = !f; if (f) flagEl.style.transform = `translate(${f.x.toFixed(1)}px, ${f.y.toFixed(1)}px) scale(${clamp(f.size * 0.72, 0.62, 1.5).toFixed(3)})`;
        if (kidNow) { const p = kidNow.kid.at && onScreen(l, ...kidNow.kid.at); if (p) kidEl.style.transform = `translate(${p.x.toFixed(1)}px, ${(p.y - 30 * p.size).toFixed(1)}px)`; }
        if (book.party && !book.pinned) book.place();
    }
    const reachedNow = () => (race ? race.reached : hold ? hold.reached : Math.max(0, ...parties.map((p) => p.walk?.now ?? p.at)));
    function frame(now) {
        ticking = 0; if (over || !travel || !shown || phase === 'rolled' || document.hidden) return;
        ticking = requestAnimationFrame(frame);
        if (now - coverAt > 400) { coverAt = now; isCovered = !race && !motion && covered(); }
        if (isCovered) { before = now; return; }
        const life = fx?.busy || parties.some((p) => p.joy > 0.01 || p.joyUntil > now || p.walk);
        const busy = Boolean(fly || motion || race || passing || chase || touches.size || Math.abs(goal.x - camera.x) + Math.abs(goal.y - camera.y) > 0.2 || Math.abs(goal.zoom / camera.zoom - 1) > 0.001 || camp.moving);
        if (lite && !busy && !life && now - before < 30) return;
        const gap = now - before; const dt = Math.min(0.05, Math.max(0.001, gap / 1000)); before = now; if (!calm) t += dt;
        if (easeLook(look, aim, 1 - Math.exp(-dt * 1.1)) < 0.002) easeLook(look, aim, 1);
        look.gust[0] += dt * (0.45 + look.wind * 0.75); look.gust[1] = 0.35 + look.wind * 0.8;
        // At a campfire the map beneath holds still: only the clearing is drawn.
        if (camp.covers) {
            if (fly) { camera = { ...fly.to }; goal = { ...camera }; fly = null; }
            camp.frame(now, dt, { sharp, gust: look.gust }); if (!camp.covers) return; govern(now, gap, busy); if (calm && !camp.moving) { cancelAnimationFrame(ticking); ticking = 0; } return;
        }
        // Inside a milestone the map rests altogether.
        if (cards.covers) { if (fly) { camera = { ...fly.to }; goal = { ...camera }; fly = null; } cancelAnimationFrame(ticking); ticking = 0; return; }
        race?.frame(now); if (!travel) return; stepWalks(now);
        if (passing) runPass(now);
        const from = camera;
        if (fly) { const k = Math.min(1, (now - fly.since) / fly.ms); camera = k >= 1 ? { ...fly.to } : fly.at(Math.max(0, k)); if (!free) camera = keep(camera); if (k >= 1) fly = null; }
        else {
            if (chase && !passing) { const want = chase.target(); if (want) goal = keep(want); }
            // A new wish of the race's camera is taken up gently, never with a jerk.
            const rate = touches.size ? 26 : chase ? chase.rate * Math.min(1, 0.12 + (now - chaseSince) / 900) : 9; const k = 1 - Math.exp(-dt * rate);
            camera = { x: camera.x + (goal.x - camera.x) * k, y: camera.y + (goal.y - camera.y) * k, zoom: camera.zoom * (goal.zoom / camera.zoom) ** k };
        }
        drift[0] += (camera.x - from.x) * camera.zoom; drift[1] += (camera.y - from.y) * camera.zoom;
        if (motion) runMotion(now);
        if (!travel) return;
        if (fading && now - fading.since > fading.ms + 60) { travel.change(); fading = null; }
        // Far lightning, soundless: a flicker behind the peaks.
        if (aim.storm && !calm && !inSky()) { nextBolt ||= now + 2000 + Math.random() * 3000; if (now > nextBolt) { nextBolt = now + 6500 + Math.random() * 9000; bolt = { x: 250 + Math.random() * 1100, seed: Math.random(), foot: 150 + Math.random() * 70, at: now }; } } else nextBolt = 0;
        const age = bolt ? (now - bolt.at) / 1000 : 9; flash = age < 0.7 ? Math.max(0, Math.exp(-age * 9) + 0.6 * Math.exp(-(((age - 0.17) / 0.05) ** 2)) - 0.02) * 0.62 : 0; if (age > 0.8) bolt = null;
        const l = lens(camera, view, { place, flat: lite || Boolean(motion && !motion.flying && motion.kind === 'open') }); seen = l; const zoomStep = camera.zoom / wholeZoom();
        parties.forEach((p) => {
            const pose = race?.pose(p.key); const want = hold && !race ? 0 : (race ? race.home(p.key) : !p.walk) ? 1 : 0; p.show += (want - p.show) * Math.min(1, dt * 4); if (Math.abs(want - p.show) < 0.004) p.show = want;
            const joyful = p.joyUntil > now || pose?.star ? 1 : 0; p.joy += (joyful - p.joy) * Math.min(1, dt * 5); if (p.joy < 0.004) p.joy = 0;
        });
        greetEachOther(now, busy);
        heroes?.near(camera.zoom); if (!race) heroes?.rest(Boolean(fly || motion || passing));
        const reached = reachedNow(); const here = inSky() ? skyPieces : pieces; const gateAt = passing && !passing.turned ? (() => { const g = gateSpot(); const s = onScreen(l, g.x, g.y, g.depth); return [s.x, s.y]; })() : [view.width / 2, view.height / 2];
        const camps = parties.filter((p) => p.camp && p.show > 0 && placeOf(p) === place).map((p) => ({ key: p.key, place: place.id, x: p.camp[0], y: p.camp[1], cloth: p.cloth, show: p.show, joy: p.joy, hail: p.hailAt ? (now - p.hailAt) / 1000 : -1 }));
        const glowOn = (at) => { const m = cards.lit(); if (m) travel.add({ x: m.x, y: m.y, depth: inSky() ? WAY_DEPTH + 4 : relief.at(m.x, m.y), w: m.rx * 2.7, h: m.ry * 2.7, kind: 2, tint: [1, 0.86, 0.5, (inSky() ? 0.4 : 0.34) + 0.08 * Math.sin(at * 3)], seed: inSky() ? 0.3 : 0 }); };
        travel.draw(l, {
            t, place: place.id, reached, calm, sharp, lite, gust: look.gust, flash, bolt: bolt && age < 0.4 ? [bolt.x, bolt.seed, bolt.foot, Math.max(0, 1 - age * 2.6)] : null, drift,
            mix: fading ? clamp((now - fading.since) / Math.max(1, fading.ms), 0, 1) : 0, dusk: race?.dusk() || null, lit: race?.lit() || null, pass: passing ? [passing.go || 0, passing.up ? 1 : -1, ...gateAt] : null, road: 1,
            behind: () => { here?.behind(t, zoomStep); if (inSky()) glowOn(t); },
            before: () => {
                if (!inSky()) glowOn(t);
                here?.before(t, { reached, zoomStep, camps, heroes: heroes ? (...a) => heroes.draw(...a) : null });
                parties.forEach((p) => { const pose = hold && !race ? null : poseOf(p); if (!pose || !(pose.run > 0.02 || pose.trail) || p.show > 0.6 || !heroes) return;
                    heroes.run(p.key, t, p.mine ? 5 : 3, (k) => (pose.trail ? pose.trail(k) : trailBehind(pose, k)), { alpha: (pose.alpha ?? 1) * (1 - p.show), speed: pose.run || 0.001, act: pose.act || '' }); });
                race?.pieces?.(travel, t); fx?.draw(place.id, now); if (!calm && !motion && !passing) here?.onGlass(t, { drift });
            }
        });
        arrange(l, busy); feel(); camp.frame(now, dt, { sharp, gust: look.gust });
        govern(now, gap, busy);
        // Nothing moves by itself for those who asked for stillness: one picture, then rest.
        if (calm && !busy && !life && !fading && easeDone()) { cancelAnimationFrame(ticking); ticking = 0; }
    }
    /** Every so often a camp in sight sends up a star, its children cheer, and another camp answers. Silent, and never while something is being looked at. */
    let nextHail = 0;
    function greetEachOther(now, busy) {
        if (calm || race || motion || passing || phase !== 'open' || root.classList.contains('has-page') || book.party) { nextHail = 0; return; }
        nextHail ||= now + 5000; if (busy || now < nextHail) return;
        nextHail = now + 13000 + Math.random() * 9000;
        const near = parties.filter((p) => p.camp && p.show > 0.9 && placeOf(p) === place && p.screen && p.screen.x > 40 && p.screen.x < view.width - 40 && p.screen.y > view.top && p.screen.y < view.height - view.foot);
        const first = near.find((p) => p.mine) || near[Math.floor(Math.random() * near.length)]; if (!first) return;
        const others = near.filter((p) => p !== first);
        [first, others[Math.floor(Math.random() * others.length)]].forEach((p, i) => { if (!p) return; p.hailAt = now + i * 1500; setTimeout(() => { if (!over) { p.joyUntil = performance.now() + 2600; wake(); } }, i * 1500 + 500); });
    }
    const easeDone = () => look.light === aim.light;
    /** The children of a walking class, a few steps behind their badge. */
    const trailBehind = (pose, k) => { const at = pose.at - 1.05 - k * 0.85; const floor = inSky() ? 100 : 0; if (at < floor) return null; const s = inSky() ? beyondPoint(at) : pointAtProgress(at); const side = ((k % 2) * 2 - 1) * 7; const x = s.x + s.normalX * side; const y = s.y + s.normalY * side; return { x, y, depth: depthAt(x, y), way: Math.sign(pose.x - x) || 1 }; };
    /** It cannot keep up: a little coarser, step by step; then the lighter dress; and if even that is too much, the scroll map from the next visit on. */
    function govern(now, gap, busy) {
        if (document.visibilityState !== 'visible' || gap > 400) return;
        frames.push(gap); if (now - gauge < 1000) return;
        const mean = frames.reduce((a, g) => a + g, 0) / frames.length; frames = []; gauge = now;
        root.__pace = { fps: Math.round(1000 / mean), sharp, lite }; if (root.hasAttribute('data-hold-pace')) return;
        // Only a computer that struggles for half a minute on end, in the lightest dress, goes back to the scroll map: not one that was busy for a moment.
        dire = lite && sharp <= 0.71 && mean > 90 ? dire + 1 : 0; if (dire > 30) { dire = 0; restTravel(); }
        slow = mean > (lite && !busy ? 46 : 24) ? slow + 1 : 0;
        if (slow < 3) return;
        slow = 0;
        if (sharp > 0.7) sharp = Math.max(0.7, sharp - 0.2);
        else if (!lite) { lite = true; root.dataset.fx = 'lite'; scrollEl.dataset.fx = 'lite'; try { localStorage.setItem(LITE_DAY, new Date().toDateString()); } catch { /* private mode */ } if (relief) dressPieces(); fx = createFx({ view: travel, few: 0.45 }); }
    }

    // ── In sight, and out of it ───────────────────────────────────────────
    let sleeping = 0; let coming = null;
    /** Opens the scroll once everything stands ready, then shows what has happened since the last look. */
    async function come() {
        if (coming || phase !== 'rolled' || !shown || root.classList.contains('is-idle') || !data) return;
        const mineNow = turn; const stop = () => over || mineNow !== turn || !shown;
        coming = (async () => {
            const news = raceToShow(); holdBack(news);
            const start = news ? plan(news, heading()?.up ? 'sky' : 'land').plan.startView : (mine()?.up ? 'sky' : 'land');
            turnTo(start === 'sky' ? SKY_PLACE : LAND_PLACE);
            await Promise.all([ensureBuilt(), inkReady, warmTravelSounds(), news ? import('./travelRace.js').then((m) => Promise.race([m.warmTravelRace(), wait(8000)])).catch(quietly('travelMap race')) : null]);
            if (inSky() || news) await skyStands();
            if (news) await Promise.race([heroes?.runnersReady(), wait(3500)]);
            await paper?.ready?.(); await document.fonts?.ready; if (stop()) return;
            root.classList.add('is-art-ready'); await whenCloudOpens(); if (stop() || phase !== 'rolled') return;
            fit(); if (!(await unroll(() => (news?.kind === 'whole' ? wholeLand() : seat(clamp(heart(), 0, inSky() ? 200 : 100), 'travel')))) || stop()) return;
            await begin(news);
        })().catch((error) => { if (built) console.warn('travelMap', error); }).finally(() => { coming = null; if (!over && shown && mineNow !== turn && phase === 'rolled') void come(); });
    }
    async function begin(news) {
        if (news) { const how = await playShow(news); if (how !== 'left') markSeen(); if (over) return; root.classList.add('is-underway'); void repaint(); readyNext(); return; }
        holdBack(null); root.classList.add('is-underway'); markSeen(); void repaint(); readyNext();
    }
    /** Your own class's fire is painted while the map lies open, so a press finds it ready. */
    let campSoon = 0; const readyCamp = () => { clearTimeout(campSoon); campSoon = setTimeout(() => { if (!over && shown && phase === 'open' && !race && !fly) void camp.warm(mine() || heading()); else if (!over && shown) readyCamp(); }, 2200); };
    /** The postcards of the milestones, one after the other, whenever the map has a quiet moment. */
    let placesSoon = 0; const readyPlaces = (wait_ = 2600) => { clearTimeout(placesSoon); if (lite) return; placesSoon = setTimeout(async () => {
        if (over || !shown) return; const quietNow = phase === 'open' && !race && !fly && !passing && !motion && !camp.active && !document.hidden;
        if (quietNow) { const now = { ...aim, season }; const at = heading()?.at ?? 0; const next = MILESTONES.filter((m) => (m.place === 'land' || skyReady) && !placeSmall(m.id, now)).sort((a, b) => Math.abs(a.at - at) - Math.abs(b.at - at))[0]; if (!next) return; try { await warmPlace(next.id, now); } catch { return; } }
        readyPlaces(quietNow ? 900 : 1600);
    }, wait_); };
    /** What the open map will want next is got ready while nobody waits for it: the sky, then the fire, then the places. */
    const readyNext = () => { setTimeout(() => { if (!over && shown && travel && phase === 'open') void skyStands(); }, 900); readyCamp(); readyPlaces(); };
    /** The classes and the buttons come in one after another (styles/quest_travel.css). */
    let fresh = 0; const welcome = () => { mark('is-fresh', true); clearTimeout(fresh); fresh = setTimeout(() => mark('is-fresh', false), 1700); };
    /** Out of sight for a while: the map stays open behind the other tabs, and its things wait to come in again. */
    function stepAside() { passing?.finish(); motion = null; mark('is-fresh', false); camp.shut(); book.close(); cards.close(); cards.hide(); kidOff(); fly = null; mark('is-arriving', true); }
    /** Seen again soon: no scroll, only the last of the way in, while the classes and the buttons take their places. */
    async function arrive() {
        const mineNow = ++arriving; const gone = () => over || !shown || phase !== 'open' || mineNow !== arriving; const news = raceToShow(); holdBack(news);
        const to = keep(news?.kind === 'whole' ? wholeLand() : seat(clamp(heart(), 0, inSky() ? 200 : 100), 'travel')); camera = calm ? to : { ...to, zoom: Math.max(wholeZoom(), to.zoom * 0.8) }; goal = { ...camera }; wake();
        if (news) await import('./travelRace.js').then((m) => Promise.race([m.warmTravelRace(), wait(3000)])).catch(quietly('travelMap race'));
        await whenCloudOpens(); if (gone()) return;
        welcome(); mark('is-arriving', false); if (!calm) void flyTo(to, 1500); await begin(news);
    }
    let arriving = 0; const watcher = new IntersectionObserver((entries) => {
        const entry = entries.at(-1); if (!root.isConnected) { destroy(); return; }
        const now = entry.isIntersecting; clearTimeout(sleeping);
        syncMapStage(now || Boolean(entry.boundingClientRect.width)); nameFill();
        if (!now && !entry.boundingClientRect.width) {
            shown = false; race?.stop('left'); if (phase === 'open' && built) stepAside(); else rollShut(); sleeping = setTimeout(sleep, lite ? SLEEP_MS / 3 : SLEEP_MS);
        } else if (now && !shown) { shown = true; fit(); if (phase === 'open') void arrive(); else { wake(); if (!root.classList.contains('is-idle')) void come(); } }
    }, { threshold: 0.02 });
    on(document, 'visibilitychange', () => { if (!document.hidden) { race?.resume?.(); wake(); } });
    on(reduced, 'change', () => { calm = reduced.matches; if (calm) race?.stop('seen'); wake(); });

    function idleNote(note) {
        let el = root.querySelector('.tq-idle-note'); if (!note) { el?.remove(); return; }
        if (!el) { el = document.createElement('p'); el.className = 'tq-idle-note'; root.append(el); } el.innerHTML = note;
    }
    function destroy() {
        if (over) return; over = true; race?.stop('left'); motion?.finish(false); passing?.finish(); cancelAnimationFrame(ticking); cancelAnimationFrame(fitting); clearInterval(skyTimer); clearTimeout(sleeping); clearTimeout(kidWords); clearTimeout(campSoon); clearTimeout(placesSoon); clearTimeout(fresh); camp.destroy();
        listeners.abort(); watcher.disconnect(); sizes.disconnect(); book.destroy(); cards.destroy(); heroes?.destroy(); travel?.destroy(); travel = null; root.classList.remove('is-awake');
    }

    // ── The door ──────────────────────────────────────────────────────────
    const stage = {
        root, get view() { return place.id; }, get camp() { return camp; },
        /** The general view: the sealed scroll waits with its note, and the land is painted behind it. */
        idle(note) { idleNote(note); mark('is-idle', true); data ||= { items: [], cardsHtml: '', sealsHtml: '' }; fit(); if (phase !== 'rolled' && phase !== 'closing') rollShut(); setTimeout(() => { if (!over && root.classList.contains('is-idle')) ensureBuilt().catch(() => {}); }, 900); },
        /** One render of the tab. Returns what worldMap.js's controller asks of a map. */
        enter(latest, { leagueKey = '', replay = false, peeking = false, viewer = null } = {}) {
            const mineNow = ++turn; const continuing = !replay && Boolean(leagueKey) && memory.leagueKey === leagueKey; const previous = continuing ? new Map(memory.tokens) : new Map(); const wasMine = memory.mineKey; const openBook = continuing ? memory.pinnedKey : null;
            race?.stop('left'); data = latest; quietNumbers = leagueKey === 'Pre-Junior'; options = { leagueKey, peeking, viewer };
            if (!continuing) memory.pinnedKey = null;
            idleNote(''); mark('is-idle', false); mark('is-resealing', false); if (peeking) root.dataset.peek = 'true'; else delete root.dataset.peek;
            const seasonNow = monthLookFor(Date.now()); if (seasonNow !== season) season = seasonNow;
            takeStandings(); fit();
            const me = mine(); const mineChanged = continuing && Boolean(me) && wasMine !== me.key; memory.mineKey = me?.key || null;
            const viewerKey = `${viewer?.id || ''}|${viewer?.lesson ? 'lesson' : 'look'}`; if (!continuing || memory.viewerKey !== viewerKey) memory.caughtUp = false; memory.viewerKey = viewerKey;
            memory.leagueKey = leagueKey || null; memory.tokens = new Map(parties.map((p) => [p.key, { progress: p.pct, stars: p.stars, lane: p.lane, reach: p.reach, up: p.up }]));
            if (replay && phase === 'open' && shown) { void api.rollUp({ quick: true }).then(() => { if (turn === mineNow) void come(); }); }
            else if (replay && phase !== 'rolled') { rollShut(); if (shown) void come(); }
            else if (phase === 'open' && !shown) { holdBack(raceToShow()); }
            else if (phase === 'open' && camp.active) { if (openBook) book.renew(openBook); wake(); }
            else if (phase === 'open') {
                const news = raceToShow();
                if (news) void playShow(news).then((how) => { if (how !== 'left') markSeen(); });
                else {
                    holdBack(null); root.classList.add('is-underway'); if (memory.caughtUp && continuing) walkOn(previous); markSeen();
                    if (openBook) book.renew(openBook);
                    if (me && (mineChanged || (me.up && !previous.get(me.key)?.up))) { beacon(me); if (placeOf(me) !== place || mineChanged) setTimeout(() => { if (turn === mineNow && !race) void goTo(me, 'travel'); }, 450); }
                    wake();
                }
            } else if (shown) void come();
            const live = () => turn === mineNow && !over;
            const api = {
                root, get view() { return place.id; },
                showView(next) { const to = next === 'sky' ? SKY_PLACE : LAND_PLACE; race?.stop('seen'); camp.shut(); return to === place ? Promise.resolve(false) : Promise.resolve(pass(to)).then(() => true); },
                focusClass(classId) {
                    const p = parties.find((one) => one.id === String(classId)); if (!p) return false;
                    beacon(p); if (live() && !race) void visitCamp(p); return true;
                },
                /** Out of the land, onto its paper, shut and sealed again. */
                rollUp({ note = '', quick = false } = {}) {
                    race?.stop('left'); camp.shut(); book.close(); cards.close(); cards.hide(); kidOff(); syncMapStage(false); nameFill(); idleNote(quick ? '' : note); if (!quick) mark('is-idle', true); fit();
                    if (phase === 'closing') return motion ? motion.done : Promise.resolve(true);
                    if (calm || !shown || phase === 'rolled' || !travel || document.hidden) { rollShut(); return Promise.resolve(true); }
                    motion?.finish(false); if (passing) { passing.finish(); passing = null; root.classList.remove('is-passing'); }
                    phase = 'closing'; root.classList.remove('is-open', 'is-settled', 'is-underway'); scrollEl.classList.remove('is-settled'); mark('is-furling', true); setScroll('moving'); scrollEl.style.visibility = ''; free = true; chase = null;
                    const to = onScroll(); const back = 1150; const f = flight(camera, to, view); fly = { ...f, ms: back, since: performance.now(), to }; goal = { ...to };
                    let finish; const done = new Promise((resolve) => { finish = resolve; }).then(async (whole) => { if (!whole) return false; if (quick) return true; mark('is-resealing', true); travelSound('seal'); await wait(1100); mark('is-resealing', false); return !over; });
                    motion = { kind: 'close', since: performance.now(), back, finish, done }; wake(); return done;
                },
                leave() { if (!live()) return; turn += 1; race?.stop('left'); if (root.isConnected) return; destroy(); }
            };
            return api;
        },
        destroy
    };
    const beacon = (p) => { if (calm) return; p.el.classList.remove('is-beacon'); void p.el.offsetWidth; p.el.classList.add('is-beacon'); setTimeout(() => p.el.classList.remove('is-beacon'), 2600); };
    root.style.visibility = ''; dressPass(); rollShut(); fit(); watcher.observe(root);
    return stage;
}
