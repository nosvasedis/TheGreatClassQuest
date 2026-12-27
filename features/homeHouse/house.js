// features/homeHouse/house.js: a class at home. Picked in the header (or its lesson has begun): the camera flies from
// the village through the front door of the house where its sign hangs, into its teacher's own room, where the children
// are at it already (folk.js). Another class: out over the roofs and in at the other door. The whole school: out again.
// Four pictures (the village, the house front, its door, the room) move as one by the pure sums of flight.mjs; only
// transforms and opacity. The page's words and tools stay where they are, in front of it all.
import '../../styles/home_house.css';
import * as state from '../../state.js';
import { classLogoHtml } from '../../ui/classLogoRender.js';
import { teacherFaceHtml } from '../teacherHero/teacherFace.mjs';
import { VILLAGE_MAP } from '../homeVillageMap.mjs';
import { currentVillagePicture } from '../homeScene.js';
import { villageSrc } from '../homeVillageArt.js';
import { isCovered } from '../../utils/restWhenCovered.mjs';
import { quietly } from '../../utils/runtimeMetrics.js';
import { houseInView, DOORWAY, nearest, onFloor, ROOM_SHAPE } from './rooms.mjs';
import { FLIGHT_MS, flightPlan, flightTo } from './flight.mjs';
import { FLOOR_LIGHT } from './floors.data.mjs';
import { fetchPicture, houseFile, housePicture } from './houseArt.js';
import { gatherHouseFacts } from './houseFacts.js';
import { createFolk, keepFolk, warmFolk } from './folk.js';
import { homeOf } from './houseMark.mjs';
import { todaysLessons } from '../homeFacts.js';

const calm = () => Boolean(window.matchMedia?.('(prefers-reduced-motion: reduce)').matches); const lite = () => document.documentElement.dataset.wxLite === '1';
const lightNow = () => { const l = document.documentElement.dataset.wxLight; return ['twilight', 'night'].includes(l) ? 'night' : ['dawn', 'golden'].includes(l) ? 'golden' : 'day'; };
const wait = (ms) => new Promise((r) => { setTimeout(r, ms); });
const EMPTY = { classId: '', room: '', flip: false, door: 0, house: 0 };
const readPlace = (data) => (data.hhClass ? { classId: data.hhClass, room: data.hhRoom, flip: data.hhFlip === '1', door: Number(data.hhDoor), house: Number(data.hhHouse) } : EMPTY);

let pending = null; let failed = null; let shownClass = '';
const RETRY_AFTER_MS = 4000;
let page = null; let world = null; let at = EMPTY; let goal = EMPTY; let flying = null; let folk = null; let broken = false; let light = ''; let turnNo = 0; let restTimer = 0;
const $ = (s) => world.querySelector(s);

function build() {
    world = document.createElement('div'); world.className = 'hh__world';
    world.innerHTML = `<div class="hh__room"><div class="hh__inside"><div class="hh__view"></div><div class="hh__pics"></div><div class="hh__under"></div></div><div class="hh__folk"></div></div>
        <div class="hh__front" aria-hidden="true"><div class="hh__wall"></div><div class="hh__leaf"><div class="hh__board"></div><span class="hh__logo"></span></div></div><div class="hh__eave" aria-hidden="true"><i></i></div><div class="hh__crest" aria-hidden="true"></div><i class="hh__foot"></i>`;
    world.addEventListener('hh-lost', () => { folk?.destroy(); folk = null; if (at.classId) void settleFolk(at, true); });
    window.addEventListener('gcq:sky-scene', () => { if (at.classId && !flying) void relight(); });
    window.addEventListener('resize', () => { if (at.classId && !flying) measure(); }, { passive: true });
    seen = true; const eye = new IntersectionObserver(([e]) => { seen = e.isIntersecting; rest(); }); eye.observe(world); document.addEventListener('visibilitychange', rest); window.addEventListener('online', () => retryHouse(true)); setInterval(rest, 1500);
}
let seen = true;
/** The children rest while nobody can see them. */
function rest() { folk?.run(seen && !document.hidden && Boolean(world?.isConnected) && world.offsetHeight > 0 && Boolean(at.classId || flying) && !isCovered(world.closest('.hv') || world)); }

const classOf = (id) => (state.get('allSchoolClasses') || []).find((c) => c.id === id) || {};
/** Everything of a house that has to be unpacked before the camera sets off. */
const pictures = (home, l = lightNow()) => Promise.all([housePicture(houseFile(`room-${home.room}-${l}`)), housePicture(houseFile(`porch-cottage-${l}`)), housePicture(houseFile(`leaf-${home.door}`)), housePicture(villageSrc('wide', currentVillagePicture())), housePicture(houseFile('eave-roof')).catch(() => null)]);
/** The village through the windows, and what lies on either side of it. */
const outside = (img) => [img, img.cloneNode(), img.cloneNode()];
function hangRoom(home, [room, , , view], l) {
    shownClass = home.classId; light = l; $('.hh__pics').replaceChildren(room); $('.hh__under').replaceChildren(room.cloneNode()); $('.hh__view').replaceChildren(...outside(view)); $('.hh__inside').classList.toggle('is-hh-flip', home.flip); world.dataset.room = home.room; world.dataset.light = l;
    const cls = classOf(home.classId); const master = teacherFaceHtml(cls.teacherPortrait?.uid && cls.teacherPortrait.uid === cls.createdBy?.uid ? cls.teacherPortrait.url : '', 'hh__master');
    $('.hh__crest').innerHTML = `<span class="hh__flag" data-door="${home.door}"><i>${classLogoHtml(cls.logo || '📚')}</i></span>${master ? `<span class="hh__frame">${master}</span>` : ''}`; layGround(home, l);
}
function hangFront(home, [, wall, leaf]) { $('.hh__wall').replaceChildren(wall); $('.hh__board').replaceChildren(leaf); $('.hh__logo').innerHTML = classLogoHtml(classOf(home.classId).logo || '📚'); }
/** The floor runs on under the cards, down to the cushions at the page's end. */
function layGround(home, l) {
    const look = { '--hh-tile': `url("${houseFile(`floor-${home.room}`)}")`, '--hh-cushions': `url("${houseFile(`foot-${home.room}`)}")`, '--hh-tone': FLOOR_LIGHT[home.room]?.[l] || '#fff' };
    const el = page?.querySelector('.hh-ground'); const key = `${home.room}|${l}`; if (!el || el.dataset.lies === key) return; el.dataset.lies = key; el.dataset.room = home.room; el.dataset.light = l; Object.entries(look).forEach(([k, v]) => el.style.setProperty(k, v));
}
async function relight() {
    const l = lightNow(); const home = at; const view = currentVillagePicture(); if (l === light && world.dataset.view === view) return; const got = await pictures(home, l).catch(() => null); if (!got || flying || at !== home) return;
    world.dataset.view = view; const melt = (box, img) => { const old = [...box.children]; box.append(img); img.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 4000, easing: 'ease-in-out' }).finished.then(() => old.forEach((n) => n.remove()), () => {}); };
    if (l !== light) { $('.hh__under').replaceChildren(got[0].cloneNode()); melt($('.hh__pics'), got[0]); } { const box = document.createElement('div'); box.append(...outside(got[3])); melt($('.hh__view'), box); } light = l; world.dataset.light = l; folk?.light(l); layGround(home, l);
}

/** Where the children and their words have room: between what stands on the left of the page and on the right of it. */
let room = { back: [0.34, 0.78], near: [0.3, 0.78], words: [0.34, 0.78], front: 7.7 };
/** The phone's room is narrow, but its wall is free: how much of it, between what hangs there and the children's heads (a share of the picture's width; 0 on the computer). */
function openWall(scene, s, heads, wide) {
    if (!page.classList.contains('hv-page--phone')) return 0;
    const low = Math.max(0, ...[...scene.querySelectorAll('.hv-words > *, .hv-side > *, .hv-weather, .weather-card, .hh__flag')].map((el) => el.getBoundingClientRect()).filter((r) => r.width && r.height && r.bottom - s.top < heads).map((r) => r.bottom - s.top));
    return Math.min(0.24, Math.max(0.07, (heads - low - 16) / wide));
}
function measure() {
    const scene = world?.closest('.hv'); const box = world?.querySelector('.hh__folk'); if (!scene || !box?.offsetWidth) return; const s = scene.getBoundingClientRect(); const wide = box.offsetWidth; const tall = wide / ROOM_SHAPE; const aside = (s.width - wide) / 2;
    // The names of the first row stay above the cloud bar.
    const foot = parseFloat(getComputedStyle(world.querySelector('.hh__foot')).height) || 0; const front = Math.min(8, Math.max(5.6, nearest(1 - (foot + 30) / tall))); const head = (d) => { const p = onFloor(0.5, d); return s.height - tall + p.y * tall - 1.62 * p.unit * wide; };
    const rects = page.classList.contains('hv-page--phone') ? [] : [...scene.querySelectorAll('.hv-words > *, .hv-side > *, .hv-notes > *, .hv-edge, .hv-tray')].map((el) => el.getBoundingClientRect()).filter((r) => r.width && r.height).map((r) => ({ l: r.left - s.left, r: r.right - s.left, t: r.top - s.top, b: r.bottom - s.top }));
    const free = (from, to, pad) => { let left = s.width * 0.04; let right = s.width * 0.96; rects.forEach((r) => { if (r.b < from || r.t > to || r.r - r.l > s.width * 0.6) return; if ((r.l + r.r) / 2 < s.width / 2) left = Math.max(left, r.r + pad); else right = Math.min(right, r.l - pad); }); if (right - left < s.width * 0.25) { left = s.width * 0.34; right = s.width * 0.8; } return [(left - aside) / wide, (right - aside) / wide]; };
    room = { back: free(head(front - 1.35) + 14, s.height, 14), near: free(head(front) + 22, s.height, 14), words: free(head(front - 1.35) - 84, head(front), 10), front, open: openWall(scene, s, head(front - 1.35), wide) }; folk?.room(room);
}

async function settleFolk(home, again = false) {
    if (broken) return; const facts = gatherHouseFacts(home.classId); if (!facts) return; if (folk && !again) { folk.facts(facts); return; }
    try { measure(); folk = createFolk($('.hh__folk'), facts, { lite: lite(), calm: calm(), light: light || lightNow(), room }); } catch (error) { quietly('home house folk')(error); broken = true; folk = null; } page?.classList.toggle('is-hh-none', broken); rest();
}
const dropFolk = () => { folk?.destroy(); folk = null; };

/** The pieces of the village, moved as one picture about the class's door. */
function village() {
    const scene = page.querySelector('.hv'); const s = scene.getBoundingClientRect(); const k = 1; const land = scene.querySelector('.hv-land:is([data-hv-land="wide"], [data-hv-land="tall"])');
    const rest0 = (el) => { let x = 0; let y = 0; for (let o = el; o && o !== scene; o = o.offsetParent) { x += o.offsetLeft; y += o.offsetTop; } return [x, y]; };
    const parts = [...scene.querySelectorAll('.greeting-sky > .hv-box, .greeting-sky .hr-heavens, :scope > .hv-box:not(.hh):not(.hv-signs):not(.hv-bunting), :scope > .hr')].filter((el, i, all) => el.offsetParent && !all.some((o) => o !== el && o.contains(el)))
        .map((el) => { const [x, y] = rest0(el); const [ox, oy] = getComputedStyle(el).transformOrigin.split(' ').map(parseFloat); return { el, x: x + ox, y: y + oy }; });
    const [lx, ly] = rest0(land); return { parts, view: { width: s.width / k, height: s.height / k }, land: { left: lx, top: ly, width: land.offsetWidth, height: land.offsetHeight, kind: land.dataset.hvLand } };
}
/** The map says where the doorstep is; the middle of the door is a little above it. */
const STEP = { wide: 2.8, tall: 1.9 };
const doorOn = (land, house) => { const map = VILLAGE_MAP[land.kind] || VILLAGE_MAP.wide; const d = map[houseInView(house, map)].door; return [land.left + land.width * d[0] / 100, land.top + land.height * (d[1] - (STEP[land.kind] || STEP.wide)) / 100]; };
const smooth = (v) => { const k = Math.min(1, Math.max(0, v)); return k * k * (3 - 2 * k); };

/** The first children are in the room before the door opens; the others may still come running. */
const firstFew = (to) => warmFolk(gatherHouseFacts(to.classId), { lite: lite(), many: 4 }).catch(quietly('home house warm'));
async function fly(from, to, near, off, mine) {
    const early = to.classId && !broken ? firstFew(to) : null; const kind = from.classId ? (to.classId ? 'over' : 'out') : 'in'; const got = to.classId ? await Promise.race([pictures(to), wait(6000).then(() => null)]).catch(() => null) : []; if (mine !== turnNo) return;
    if (!got) { failHouse(to); return; } // Offline and never seen: the class stands on the green.
    failed = null; page.classList.toggle('is-hh-none', broken); const l = lightNow(); clearTimeout(rehearsal); world.classList.remove('is-hh-rehearsing');
    if (kind === 'in') { hangRoom(to, got, l); hangFront(to, got); world.dataset.view = currentVillagePicture(); dropFolk(); void settleFolk(to); } else if (!$('.hh__wall').firstChild) { const front = await pictures(from).catch(() => null); if (mine !== turnNo) return; if (front) hangFront(from, front); }
    if (kind === 'in' && !calm()) { await Promise.race([early, wait(700)]); if (mine !== turnNo) return; }
    if (calm() || !page.offsetHeight) { if (kind === 'over') { swap(to, got, l); } land(to); world.animate([{ opacity: to.classId ? 0 : 1 }, { opacity: to.classId ? 1 : 0 }], { duration: 260 }); return; }
    page.classList.remove('is-hh-inside'); const v = village(); const ways = [from, to].map((h) => (h.classId ? flightTo({ door: doorOn(v.land, h.house), view: v.view, land: v.land }) : null));
    const plan = flightPlan(kind, kind === 'over' ? 84 : 56); const ms = FLIGHT_MS[kind] * (lite() ? 0.85 : 1); const open = plan.filter((p) => p.u < 0.24); const poses = plan.map((p) => {
        const own = (ways[p.leg] || ways[0] || ways[1])(p.u); if (kind !== 'over' || p.u >= 0.24) return { ...own, offset: p.offset }; // High above the roofs the eye glides from one door to the other.
        const w = smooth((p.offset - open[0].offset) / (open.at(-1).offset - open[0].offset)); const a = ways[0](p.u).village; const b = ways[1](p.u).village; return { ...own, offset: p.offset, village: { x: a.x + (b.x - a.x) * w, y: a.y + (b.y - a.y) * w, k: a.k, shown: true } };
    });
    const timing = { duration: ms, easing: 'linear', fill: 'both' }; const runs = []; const play = (el, frames) => { runs.push(el.animate(frames, timing)); };
    // Kept at their own size on the graphics card: drawn anew at the door's size, the village would cost a third of a second.
    v.parts.forEach(({ el }) => { el.style.willChange = 'transform'; }); const free = () => v.parts.forEach(({ el }) => { el.style.willChange = ''; });
    flying = { runs, to, free }; off(); world.classList.add('is-hh-shown'); world.dataset.flying = '1';
    v.parts.forEach(({ el, x, y }) => play(el, poses.map((p) => ({ offset: p.offset, ...(el.matches('.hr, .hr-heavens') ? {} : { opacity: p.village.shown ? 1 : 0 }), transform: `translate3d(${(p.village.x - x + p.village.k * x).toFixed(2)}px, ${(p.village.y - y + p.village.k * y).toFixed(2)}px, 0) scale(${p.village.k.toFixed(4)})` }))));
    const room = $('.hh__room'); play(room, poses.map((p) => ({ offset: p.offset, opacity: p.room.opacity, transform: `translate3d(${(p.room.x - v.view.width / 2).toFixed(2)}px, ${(p.room.y - v.view.height / 2).toFixed(2)}px, 0) scale(${p.room.k.toFixed(4)})` })));
    play($('.hh__front'), poses.map((p) => ({ offset: p.offset, opacity: p.front.opacity, transform: `translate3d(${p.front.x.toFixed(2)}px, ${p.front.y.toFixed(2)}px, 0) scale(${p.front.k.toFixed(4)})` })));
    play($('.hh__under'), poses.map((p) => ({ offset: p.offset, opacity: p.under })));
    play($('.hh__logo'), poses.map((p) => ({ offset: p.offset, opacity: Math.max(0, Math.min(1, (56 - p.leaf) / 26)).toFixed(3) })));
    play($('.hh__leaf'), poses.map((p) => ({ offset: p.offset, transform: `perspective(${(v.view.width * 0.5).toFixed(0)}px) rotateY(${p.leaf.toFixed(2)}deg)` })));
    const close = (p) => smooth((p.room.k - 0.86) / 0.14); const seenAt = (p) => Math.min(1, close(p) * 5); play($('.hh__eave'), poses.map((p) => ({ offset: p.offset, opacity: seenAt(p), transform: `translateY(${(-101 * (1 - close(p))).toFixed(1)}%)` }))); play($('.hh__crest'), poses.map((p) => ({ offset: p.offset, opacity: seenAt(p), transform: `translateY(${(-130 * (1 - close(p))).toFixed(1)}%)` })));
    const ground = page.querySelector('.hh-ground'); if (ground) play(ground, poses.map((p) => ({ offset: p.offset, opacity: close(p) })));
    setTimeout(near, ms * 0.84); rest(); const middle = kind === 'over' ? wait(ms * (open[0].offset + open.at(-1).offset) / 2).then(() => { if (mine === turnNo) swap(to, got, l); }) : null;
    await Promise.all([middle, ...runs.map((a) => a.finished.catch(() => {}))]); if (mine !== turnNo) return; land(to); runs.forEach((a) => a.cancel()); free(); flying = null; if (at.classId) { measure(); void relight(); }
}
/** Between two houses, while neither room is to be seen. */
function swap(to, got, l) { hangRoom(to, got, l); hangFront(to, got); dropFolk(); void settleFolk(to); }
function land(to) {
    at = to; delete world.dataset.flying; page.classList.toggle('is-hh-inside', Boolean(to.classId)); world.classList.toggle('is-hh-shown', Boolean(to.classId)); clearTimeout(restTimer); if (!to.classId) dropFolk(); rest();
}
/** A failed destination stays selected, with the ordinary village and medallions visible. */
function failHouse(to) {
    clearTimeout(rehearsal); world.classList.remove('is-hh-rehearsing');
    failed = to.classId ? { classId: to.classId, after: Date.now() + RETRY_AFTER_MS } : null;
    land(EMPTY); page.classList.toggle('is-hh-none', Boolean(failed) || broken);
}
/** Only the visible, still-selected failed destination may retry. A redraw or restored connection
 * may try again; repeated redraws neither overlap loads nor form an immediate retry loop. */
function retryHouse(online = false) {
    if (broken || pending || !failed || failed.classId !== goal.classId || (!online && Date.now() < failed.after)) return;
    if (!world?.isConnected || !page?.offsetHeight || document.hidden) return;
    if (page.querySelector('.hh')?.dataset.hhClass !== failed.classId) return;
    void go(goal, undefined, true);
}
function go(to, off = () => {}, retry = false) {
    if (goal.classId === to.classId && !retry) { goal = to; return Promise.resolve(); }
    const mine = ++turnNo;
    if (!retry) failed = null;
    // A previous journey can be interrupted before its pictures or animation finish.
    // Finish the journey at its destination if that room has been installed. Otherwise
    // return to the village rather than briefly showing the previous class as the next one.
    if (flying) { const old = flying; flying = null; old.runs.forEach((a) => a.cancel()); old.free(); land(old.to.classId && shownClass !== old.to.classId ? EMPTY : old.to); }
    const from = at; goal = to;
    if (!from.classId && !to.classId) { pending = null; land(EMPTY); page.classList.toggle('is-hh-none', broken); off(); return Promise.resolve(); }
    pending = mine;
    return new Promise((near) => { void fly(from, to, near, off, mine).catch((error) => {
        if (mine !== turnNo) return;
        quietly('home house flight')(error); if (flying) { flying.runs.forEach((a) => a.cancel()); flying.free(); flying = null; }
        failHouse(to);
    }).finally(() => { if (pending === mine) pending = null; near(); }); });
}

function enter(root) {
    const place = root.querySelector('.hh'); if (!place) return false; if (!world) build(); page = place.closest('.hv-page'); if (world.parentElement !== place) place.replaceChildren(world); return true;
}
/** The page is about to turn to another view: the camera sets off as soon as the house is ready (`off`). Resolves when it is nearly there, for the words. */
export function setOff(root, data, off) { return enter(root) ? go(readPlace(data), off) : undefined; }
/** Behind the loading screen: the house's pictures are unpacked, so the flight starts the moment Lumi has settled. */
export function prepare(root) { if (!enter(root)) return; const to = readPlace(root.querySelector('.hh').dataset); if (to.classId) { void pictures(to).catch(() => {}); void warmFolk(gatherHouseFacts(to.classId), { lite: lite() }).catch(quietly('home house warm')); } }
/** After a drawing of Home: into the right house if we are not there yet; else the children hear the news. */
export function arrive(root) {
    if (!enter(root)) return; const to = readPlace(root.querySelector('.hh').dataset); page.classList.toggle('is-hh-none', broken || failed?.classId === to.classId);
    if (to.classId === goal.classId) { goal = to; if (at.classId && at.classId === to.classId) { at = to; if (!flying) { page.classList.add('is-hh-inside'); layGround(at, light || lightNow()); requestAnimationFrame(measure); } void settleFolk(at); } else retryHouse(); return; }
    go(to);
}
/** The graphics card draws the whole house once, unseen, so that nothing is new to it on the way in. */
let rehearsal = 0;
function rehearse(home, got) {
    const place = [...document.querySelectorAll('.hv-page .hh')].find((el) => el.offsetParent); if (!place || flying || at.classId || goal.classId || calm()) return; if (!enter(place.closest('.hv-page'))) return;
    hangRoom(home, got, lightNow()); hangFront(home, got); world.classList.add('is-hh-rehearsing'); clearTimeout(rehearsal); rehearsal = setTimeout(() => world.classList.remove('is-hh-rehearsing'), 2600);
}
/** One class made ready, so that the camera can set off at once. */
let readying = '';
export function ready(classId) {
    const all = state.get('allSchoolClasses') || []; const cls = all.find((c) => c.id === classId); if (!cls || broken || readying === classId || goal.classId === classId) return; readying = classId;
    const home = homeOf(cls, all, todaysLessons(new Date())); void pictures(home).then((got) => rehearse(home, got)).catch(() => {}).then(() => warmFolk(gatherHouseFacts(classId), { lite: lite() })).catch(quietly('home house warm')).finally(() => { if (readying === classId) readying = ''; });
}
/** While Home rests: the teacher's own houses are fetched, and the class of the next lesson is made ready. */
export function warmHouses() {
    const all = state.get('allSchoolClasses') || []; const l = lightNow(); const mine = (state.get('allTeachersClasses') || []).slice(0, 12); const homes = mine.map((c) => homeOf(c, all));
    [...new Set(homes.map((h) => h.room))].forEach((r) => ['room', 'floor', 'foot'].forEach((k) => fetchPicture(houseFile(k === 'room' ? `room-${r}-${l}` : `${k}-${r}`)))); [...new Set(homes.map((h) => h.door))].forEach((d) => fetchPicture(houseFile(`leaf-${d}`))); fetchPicture(houseFile(`porch-cottage-${l}`)); fetchPicture(houseFile('eave-roof'));
    const day = todaysLessons(new Date()).filter((r) => mine.some((c) => c.id === r.id)); const next = day.find((r) => r.status !== 'past'); if (next) ready(next.id); else void warmFolk(null).catch(quietly('home house warm'));
    // The day's classes first, then the teacher's others.
    const later = [...new Set([...day.map((r) => r.id), ...mine.map((c) => c.id)])]; const busy = () => Boolean(flying || readying || document.hidden);
    void (async () => { await wait(4000); for (const id of later) { const facts = gatherHouseFacts(id); if (facts) await keepFolk(facts, { lite: lite(), busy }); } })().catch(quietly('home house keep'));
}
// In the class picker the hand is over a class a moment before it is picked.
document.addEventListener('pointerover', (e) => { const id = e.target.closest?.('.csky-tile[data-cs-id]')?.dataset.csId; if (id) ready(id); }, { passive: true });
document.addEventListener('focusin', (e) => { const id = e.target.closest?.('.csky-tile[data-cs-id]')?.dataset.csId; if (id) ready(id); });
/** For the previews and the tests. */
export const houseNow = () => ({ at, flying: Boolean(flying), folk, world });
export { DOORWAY, ROOM_SHAPE };
