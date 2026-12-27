// features/homeHouse/folk.js: the children of one class in their room, alive: the Living Heroes of those who
// have one, what they say, and a place for the hand on each of them: a press opens the Hero Stage, a hand held over one is
// greeted. What they do: housePlay.mjs. A child without a Living Hero stands there as its own framed portrait, still and
// silent (portraits.mjs); a class with portraits only needs neither the canvas nor a clock.
import { poseCamp } from '../questWorld/travel/campPose.mjs';
import { CLASS_WAYS, GUILD_COLOURS } from '../questWorld/travel/campPlay.mjs';
import { heroNow } from '../heroForge/heroClothes.js';
import { escapeHtml as esc } from '../../utils/html.mjs';
import { charmHtml } from '../homeCharms.mjs';
import { quietly } from '../../utils/runtimeMetrics.js';
import { cutOf, keepCut } from './cuts.js';
import { createFolkView, HEROES } from './folkView.js';
import { createHousePlay, TALL } from './housePlay.mjs';
import { createTalker, shouts, teacherTalks } from './classTalk.mjs';
import { standPortraits } from './portraits.mjs';
import { hashOf, onFloor, ROOM_SHAPE } from './rooms.mjs';

const LIGHT = { day: [1, 1, 1], golden: [1, 0.95, 0.88], night: [0.94, 0.88, 0.9] };
const hue = (hex) => { const n = parseInt(String(hex).slice(1), 16); return [(n >> 16) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255]; };
/** How much bigger than a child the teacher's figure is drawn. */
const GROWN = 1.24;
const seedOf = (id) => (hashOf(id) % 997) / 997; const count = (n) => String(Math.round(n * 10) / 10);

/** One canvas for every class: setting it up costs a moment, so it is done once, while Home rests. `false` = this computer cannot: everyone is a portrait. */
let stage = null;
function theStage() {
    if (stage !== null) return stage; try { return makeStage(); } catch (error) { quietly('home house stage')(error); stage = false; return stage; }
}
function makeStage() {
    const canvas = document.createElement('canvas'); canvas.className = 'hh-folk__canvas'; canvas.setAttribute('aria-hidden', 'true');
    stage = createFolkView(canvas); canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); if (stage?.canvas !== canvas) return; stage = null; canvas.dispatchEvent(new CustomEvent('hh-lost', { bubbles: true })); }); return stage;
}
const cellFor = (many, lite) => (lite ? [512, 256] : many <= 6 ? [1024, 512] : [768, 384]);
/** At most so many come alive at once; in a larger class the others stand there as their portraits. */
const MOST = 24;
const callingOf = (k) => String(k.calling || '').toLowerCase();
/**
 * Who is in the room: `alive` = the children with a Living Hero (and the teacher's own figure, when there is somebody to
 * visit), `still` = the others: their own portrait in a frame, never a hero they did not make.
 */
function castOf(facts) {
    const alive = []; const still = [];
    facts.kids.filter((k) => !k.away).forEach((k) => {
        let hero = null; if (stage !== false && alive.length < MOST) try { hero = heroNow(k.id); } catch { /* not in the records any more */ }
        if (!hero) { still.push(k); return; }
        alive.push({ ...k, raw: { ...hero, magic: 'none', aura: 'none' }, seed: seedOf(k.id), calling: callingOf(k), mood: hero.mood || 'happy', colour: hue(CLASS_WAYS[callingOf(k)]?.colour || GUILD_COLOURS[k.guild] || '#ffd76a'), spots: null, top: 0.1 });
    });
    if (facts.figure && alive.length) alive.push({ id: 'the-teacher', name: facts.teacher || 'Your teacher', first: facts.teacher || 'Your teacher', grown: true, holds: Boolean(facts.figure.look.thing), raw: facts.figure, seed: 0.37, calling: '', mood: 'kind', colour: hue('#ffd76a'), stars: 0, spots: null, top: 0.1 });
    return { alive, still };
}
/** What is talked about: only what the ones who can talk have lived. */
const toldBy = (facts, alive) => { const ids = new Set(alive.map((k) => k.id)); return { ...facts, kids: facts.kids.filter((k) => ids.has(k.id)) }; };
const portraitReady = (k) => { if (!k.avatar) return Promise.resolve(); const img = new Image(); img.src = k.avatar; return img.decode().catch(() => {}); };
/** Before the door opens: the stage stands and the children of a class are cut out. */
export async function warmFolk(facts, { lite = false, many = 99 } = {}) {
    theStage(); if (!facts) return; const { alive: cast, still } = castOf(facts); await Promise.race([Promise.all(still.map(portraitReady)), new Promise((next) => { setTimeout(next, 700); })]); const cell = cellFor(cast.length, lite); for (const k of cast.slice(0, many)) await cutOf(k.raw, cell).catch(() => {});
}
/** For later: the children of a class are cut out and kept, unhurried; `busy()` = not now. */
export async function keepFolk(facts, { lite = false, busy = () => false } = {}) {
    const { alive: cast } = castOf(facts); const cell = cellFor(cast.length, lite); const pause = (ms) => new Promise((next) => { setTimeout(next, ms); });
    for (const k of cast) { while (busy()) await pause(1500); if (await keepCut(k.raw, cell).catch(() => false)) await pause(lite ? 900 : 260); }
}
const teacherHtml = (k) => `<button type="button" class="hh-kid hh-kid--teacher" data-house-teacher tabindex="-1" aria-label="${esc(`${k.name}, the teacher`)}"><span class="hh-kid__tag"><span>${esc(k.first)}</span></span></button>`;
const tagHtml = (k) => k.grown ? teacherHtml(k) : `<button type="button" class="hh-kid${k.lead ? ' is-lead' : ''}" data-hero-face="${esc(k.id)}" data-student-id="${esc(k.id)}" aria-label="${esc(`${k.name}${k.gentle ? '' : `, ${count(k.stars)} stars this month`}. Open the hero`)}"><span class="hh-kid__tag"><span>${esc(k.first)}</span>${k.gentle ? '' : `<b>${count(k.stars)}★</b>`}${k.levelUp ? `<i class="hh-kid__up" title="A new skill to choose">${charmHtml('up')}</i>` : ''}</span></button>`;

/** A framed portrait: the letter shows where there is no picture (or it cannot be loaded). */
const standHtml = (k) => `<button type="button" class="hh-stand${k.lead ? ' is-lead' : ''}" data-hero-face="${esc(k.id)}" data-student-id="${esc(k.id)}" aria-label="${esc(`${k.name}${k.gentle ? '' : `, ${count(k.stars)} stars this month`}. Open the hero`)}"><span class="hh-stand__frame"><span class="hh-stand__face"><i>${esc([...String(k.first || '?')][0].toUpperCase())}</i>${k.avatar ? `<img src="${esc(k.avatar)}" alt="" draggable="false">` : ''}</span></span>${k.gentle ? '' : `<b class="hh-stand__stars">${count(k.stars)}★</b>`}${k.levelUp ? `<span class="hh-stand__up" title="A new skill to choose">${charmHtml('up')}</span>` : ''}<span class="hh-stand__name">${esc(k.first)}</span></button>`;

/** A framed portrait that changed: only the part that is different is touched, the frame stays the very same one. */
function reframe(el, made) {
    for (const part of ['.hh-stand__face', '.hh-stand__stars', '.hh-stand__up', '.hh-stand__name']) {
        const was = el.querySelector(part); const now = made.querySelector(part);
        if (was && now) { if (was.innerHTML !== now.innerHTML) was.innerHTML = now.innerHTML; } else if (was) was.remove(); else if (now) el.querySelector('.hh-stand__name').before(now);
    }
    el.classList.toggle('is-lead', made.classList.contains('is-lead')); el.setAttribute('aria-label', made.getAttribute('aria-label'));
}
/** The words under a child written anew; what says the same stays the very same element, so nothing flickers. */
function retell(el, k) {
    const holder = document.createElement('div'); holder.innerHTML = tagHtml(k); const made = holder.firstChild; if (el.innerHTML === made.innerHTML && el.classList.contains('is-lead') === Boolean(k.lead) && el.getAttribute('aria-label') === made.getAttribute('aria-label')) return;
    const [a, b] = [el, made].map((n) => [...n.firstElementChild.children]); if (a.length === b.length && a.every((n, i) => n.tagName === b[i].tagName)) a.forEach((n, i) => { if (n.tagName === 'IMG') { if (n.src !== b[i].src) n.src = b[i].src; } else if (n.innerHTML !== b[i].innerHTML) n.innerHTML = b[i].innerHTML; }); else el.innerHTML = made.innerHTML;
    el.classList.toggle('is-lead', Boolean(k.lead)); if (made.hasAttribute('aria-label')) el.setAttribute('aria-label', made.getAttribute('aria-label'));
}

/**
 * `host` = the room's own box on the page (its width and height are the room picture's). `facts` = houseFacts.js.
 * `room` = where they and their words may be, as shares of the picture's width: { back, near, words, front }.
 * Returns { facts(next), room(next), light(name), run(on), play, kids, destroy() }.
 */
export function createFolk(host, facts, { lite = false, calm = false, light = 'day', room = { back: [0.32, 0.78], near: [0.25, 0.8], words: [0.3, 0.8], front: 7.7 } } = {}) {
    const layer = document.createElement('div'); layer.className = 'hh-folk__kids'; layer.setAttribute('role', 'group'); layer.setAttribute('aria-label', 'The class'); const air = document.createElement('div'); air.className = 'hh-folk__words'; air.setAttribute('aria-hidden', 'true');
    const wall = document.createElement('div'); wall.className = 'hh-folk__stands'; wall.setAttribute('role', 'group'); wall.setAttribute('aria-label', 'Portraits of the class');
    let known = facts; let round = 0; let kids = []; let still = []; const frames = new Map(); let floor = room; let play = null; const view = theStage() || null; let dead = false; let running = false; let frame = 0; let clock = 0; let before = 0; let width = 0; let height = 0; let tint = LIGHT[light]; let hover = '';
    const talker = createTalker({ ...known, kids: [] }); const said = new Map();
    const looksOf = (list) => JSON.stringify(list.map((k) => [k.id, k.raw]).sort((a, b) => (a[0] < b[0] ? -1 : 1)));

    /** The portraits, each on its stand; whoever stays keeps the very same element and glides to its new place. */
    function hangPortraits() {
        const got = standPortraits(still.length, kids.filter((k) => !k.grown).length, room); floor = got.floor; const gone = new Set(frames.keys());
        still.forEach((k, i) => {
            const s = got.stands[i]; const html = standHtml(k); let f = frames.get(k.id); gone.delete(k.id);
            if (!f) { const holder = document.createElement('div'); holder.innerHTML = html; f = { el: holder.firstChild, html }; frames.set(k.id, f); wall.append(f.el); }
            else if (f.html !== html) { const holder = document.createElement('div'); holder.innerHTML = html; reframe(f.el, holder.firstChild); f.html = html; }
            const at = [s.x, s.y, got.size, s.foot - s.y].map((v) => `${(v * 100).toFixed(3)}cqw`); ['--x', '--y', '--size', '--drop'].forEach((name, n) => f.el.style.setProperty(name, at[n])); f.el.style.zIndex = 5 - s.row;
        });
        gone.forEach((id) => { const { el } = frames.get(id); frames.delete(id); el.classList.add('is-hh-gone'); setTimeout(() => el.remove(), 320); });
    }
    function gather() {
        // Who is in the room already stays where they are; only who is new comes in, and only who left goes.
        const old = new Map(kids.map((k) => [k.id, k])); const stood = play?.where() || new Map(); round += 1; ({ alive: kids, still } = castOf(known)); hangPortraits(); talker.tell(toldBy(known, kids));
        kids.forEach((k) => {
            const was = old.get(k.id); const holder = document.createElement('div'); holder.innerHTML = tagHtml(k); const made = holder.firstChild; k.stays = Boolean(was?.spots) && stood.has(k.id) && JSON.stringify(was.raw) === JSON.stringify(k.raw);
            if (k.stays) { old.delete(k.id); Object.assign(k, { el: was.el, shown: was.shown, aside: was.aside, asideAt: was.asideAt, z: was.z, size: was.size, back: was.back, at: was.at }); retell(k.el, k); } else { k.el = made; made.style.opacity = '0'; layer.append(made); }
        });
        old.forEach((k) => { k.el.style.opacity = '0'; k.el.style.pointerEvents = 'none'; setTimeout(() => k.el.remove(), 320); });
        air.replaceChildren(); said.clear(); if (!kids.length) { play = null; view?.canvas.remove(); return; } if (view.canvas.parentNode !== host) host.insertBefore(view.canvas, layer); const many = Math.max(1, kids.length); const cell = cellFor(many, lite); view.sheet(many, cell); play = createHousePlay({ kids: calm ? kids.filter((k) => !k.grown) : kids, teacherSays: () => teacherTalks(toldBy(known, kids)), span: floor.back, near: floor.near, front: floor.front, talker, shouts: shouts(known), night: known.night, hello: !kids.some((k) => k.stays) }); clock = 0; kids.forEach((k) => { if (k.stays) play.stay(k.id, stood.get(k.id)); }); void cut(kids, cell, round);
    }
    async function cut(list, cell, mine) {
        const here = (k) => k.stays; const turns = [...list.entries()].sort((a, b) => here(b[1]) - here(a[1]));
        for (const [n, k] of turns) {
            if (dead || round !== mine) return;
            try { const made = await cutOf(k.raw, cell); if (dead || round !== mine) return; k.spots = view.lay(n, made); k.top = made.top; if (k.stays) continue; play.arrive(k.id, clock); wake(); } catch (error) { quietly('home house hero')(error); }
            await new Promise((r) => { setTimeout(r, lite ? 50 : 24); });
        }
    }
    const measure = () => { width = host.offsetWidth; height = width / ROOM_SHAPE; };
    const place = (x, d) => { const p = onFloor(x, d); return [p.x * width, p.y * height, p.unit * width]; };

    function lay(v, now) {
        const jobs = [];
        now.kids.forEach((k, i) => {
            const kid = kids[i]; if (!kid.spots || k.born === null) { kid.at = null; return; } const age = clock - k.born; const [x, y, unit] = place(k.x, k.d); const grow = calm ? 1 : Math.min(1, age / 0.45); const spring = calm ? 1 : grow < 1 ? 1 - (1 - grow) ** 3 * Math.cos(grow * 5) : 1; const h = TALL * (kid.grown ? GROWN : 1) * unit * (0.55 + 0.45 * spring); const drop = calm ? 0 : (1 - grow) ** 2 * unit * 0.8; const up = k.up * unit + drop; const alpha = Math.min(1, age / 0.18);
            jobs.push([k.d, () => {
                v.add({ x, y: y - unit * 0.01, w: unit * (1.15 - Math.min(0.5, up / unit * 0.4)), h: unit * 0.3, kind: 2, seed: 1, tint: [0.1, 0.05, 0.12, 0.42 * alpha] });
                const t = k.frozen || clock; const c = [...tint, alpha];
                poseCamp({ t, seed: kid.seed, acts: k.acts, face: k.face, gaze: k.gaze, talk: k.talk, holds: Boolean(kid.spots.hold), wings: !kid.grown && !kid.spots.foreL, grown: Boolean(kid.grown), still: calm }).forEach(([name, m]) => { const s = kid.spots[name] || (name.startsWith('f-') && kid.spots['f-rest']); if (!s) return; const [px, py, pw, ph] = s.at; const cx = px + pw / 2; const cy = py + ph / 2; v.add({ x: x + (m[0] * cx + m[2] * cy + m[4] - 0.5) * h, y: y - up + (m[1] * cx + m[3] * cy + m[5] - 0.94) * h, w: pw * h, h: ph * h, part: s.part, plane: [m[0], m[1], m[2], m[3]], tint: c, from: HEROES }); });
            }]);
            kid.at = [x, y, unit, y - up - (0.94 - kid.top) * h];
        });
        now.things.forEach((th) => jobs.push([th.d + 0.04, () => { const [x, y, unit] = place(th.x, th.d); const turn = (th.turn || 0) * Math.PI / 180; const flat = [(th.flip ? -1 : 1) * (th.squeeze || 1), 0, 0, 1]; if (th.up < 1.4) v.add({ x, y, w: unit * th.size * 0.9, h: unit * 0.16, kind: 2, seed: 1, tint: [0.1, 0.05, 0.12, 0.26 * th.alpha] }); v.thing(th.name, { x, y: y - th.up * unit, h: th.size * unit, turn, plane: flat, tint: [...tint, th.alpha] }); }]));
        jobs.sort((a, b) => a[0] - b[0]).forEach(([, draw]) => draw());
        now.bits.forEach((b) => bit(v, b));
    }
    /** What flies about for a moment. */
    function bit(v, b) {
        const kid = kids[b.kid]; if (!kid?.at || calm) return; const [x, y, unit, crown] = kid.at; const s = clock - b.from; const q = s / b.long; if (q < 0 || q > 1) return; const fade = Math.min(1, (1 - q) * 3, q * 8);
        const ring = (n, draw) => { for (let i = 0; i < n; i += 1) draw(i, (i + kid.seed) / n); };
        if (b.kind === 'notes') ring(3, (i) => { const k = (q * 1.5 - i * 0.22); if (k > 0 && k < 1) v.thing('notes', { x: x + (i - 1) * unit * 0.42 + Math.sin(k * 7 + i) * unit * 0.12, y: crown - k * unit * 0.95, h: unit * 0.32, turn: Math.sin(k * 6 + i) * 0.3, tint: [1, 1, 1, Math.min(1, k * 5, (1 - k) * 2.5)] }); });
        else if (b.kind === 'hearts' || b.kind === 'dream') ring(3, (i) => { const k = q * 1.5 - i * 0.24; if (k > 0 && k < 1) v.thing(b.kind === 'hearts' ? 'heart' : i % 2 ? 'moon' : 'star', { x: x + unit * (0.22 + i * 0.12 + Math.sin(k * 5 + i) * 0.1), y: crown + unit * 0.1 - k * unit * 0.85, h: unit * (0.16 + k * 0.12), tint: [1, 1, 1, Math.min(1, k * 5, (1 - k) * 2.5)] }); });
        else if (b.kind === 'clash' || b.kind === 'flash') { const big = b.kind === 'flash'; v.add({ x: big ? width / 2 : x + unit * 0.55, y: big ? height * 0.55 : crown + unit * 0.7, w: unit * (big ? 13 : 1.1) * (0.6 + q), h: unit * (big ? 6 : 1.1) * (0.6 + q), kind: big ? 2 : 5, seed: big ? 0.3 : 0.4, tint: [1, 0.97, 0.82, fade * (big ? 0.5 : 0.95)] }); }
        else if (b.kind === 'burst') ring(9, (i, k) => { const a = k * Math.PI * 2; const r = unit * (0.25 + 1.15 * (1 - (1 - q) ** 3)); v.add({ x: x + Math.cos(a) * r, y: crown + unit * 0.5 + Math.sin(a) * r * 0.8 + q * q * unit * 0.4, w: unit * 0.26 * (1.2 - q), h: unit * 0.26 * (1.2 - q), kind: 5, seed: 0.5, tint: [1, 0.86 - (i % 3) * 0.13, 0.4 + (i % 2) * 0.4, fade] }); });
        else if (b.kind === 'own') { const c = kid.colour; v.add({ x, y: y - unit * 0.7, w: unit * 2.7, h: unit * 2.6, kind: 2, seed: 0.12, tint: [...c, fade * 0.42] }); ring(10, (i, k) => { const a = k * Math.PI * 2 + s * 2.1; const lift = ((q * 1.6 + i * 0.13) % 1); v.add({ x: x + Math.cos(a) * unit * 0.78, y: y - unit * (0.1 + lift * 1.75) + Math.sin(a) * unit * 0.13, w: unit * 0.2, h: unit * 0.2, kind: 5, seed: 0.4, tint: [...c.map((n) => 0.35 + n * 0.65), fade * Math.sin(lift * Math.PI)] }); }); }
    }
    /** Names never lie on each other: two that meet move gently apart, sideways. */
    function spread() {
        const seen = kids.filter((k) => k.at); seen.forEach((k) => { k.wide ||= k.el.firstElementChild.offsetWidth; k.goal = k.at[0]; });
        for (let n = 0; n < 4; n += 1) seen.forEach((a, i) => seen.slice(i + 1).forEach((b) => { if (Math.abs(a.at[1] - b.at[1]) > 27) return; const gap = (a.wide + b.wide) / 2 + 4; const off = b.goal - a.goal || 0.01; if (Math.abs(off) >= gap) return; const push = (gap - Math.abs(off)) / 2 * Math.sign(off); a.goal -= push; b.goal += push; }));
        const [from, till] = [floor.near[0] * width - 10, floor.near[1] * width + 10]; seen.forEach((k) => { if (k.at[0] > from && k.at[0] < till) k.goal = Math.max(from + k.wide / 2, Math.min(till - k.wide / 2, k.goal)); const to = Math.max(-46, Math.min(46, k.goal - k.at[0])); k.aside = k.aside === undefined ? to : k.aside + (to - k.aside) * 0.09; const at = Math.round(k.aside * 2) / 2; if (k.asideAt !== at) { k.asideAt = at; k.el.style.setProperty('--aside', `${at}px`); } });
    }
    /** The name of somebody who stands behind another one waits until there is room for it. */
    const behind = (a) => kids.some((b) => b !== a && b.at && b.at[1] > a.at[1] + 6 && Math.abs(b.at[0] - a.at[0] - (a.aside || 0)) < b.at[2] * 0.3 + a.wide * 0.38 && b.at[3] < a.at[1] + 8) || kids.some((b, i) => b !== a && b.at && !b.back && Math.abs(b.at[1] - a.at[1]) < 24 && (b.at[1] > a.at[1] + 1 || (Math.abs(b.at[1] - a.at[1]) <= 1 && i < kids.indexOf(a))) && Math.abs(b.at[0] + (b.aside || 0) - a.at[0] - (a.aside || 0)) < (a.wide + b.wide) / 2 - (a.back ? 0 : 6));
    function label(now) {
        spread();
        now.kids.forEach((k, i) => {
            const kid = kids[i]; if (!kid.at) { if (kid.grown && kid.shown) { kid.shown = false; kid.el.style.opacity = '0'; kid.el.style.pointerEvents = 'none'; } return; } const [x, y, unit] = kid.at; kid.el.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px)`; const z = Math.round(k.d * 10); if (kid.z !== z) { kid.z = z; kid.el.style.zIndex = z; } if (kid.size !== Math.round(unit)) { kid.size = Math.round(unit); kid.el.style.setProperty('--hh-u', `${unit.toFixed(1)}px`); }
            const back = behind(kid); if (kid.back !== back) { kid.back = back; kid.el.classList.toggle('is-hh-behind', back); }
            if (!kid.shown && clock - k.born > 0.3) { kid.shown = true; kid.el.style.opacity = ''; kid.el.style.pointerEvents = ''; }
        });
        const live = new Set(); let below = null;
        [...now.bubbles].reverse().forEach((b) => { // the newest stays by its speaker; an older one makes room above it
            const kid = kids[b.kid]; if (!kid?.at) return; live.add(b.key); let el = said.get(b.key);
            if (!el) { el = document.createElement('p'); el.className = 'hh-says'; el.innerHTML = `<span>${esc(b.words)}</span>`; air.append(el); said.set(b.key, el); el.half = el.offsetWidth / 2; el.tall = el.offsetHeight; }
            const [x, , , crown] = kid.at; const edge = [room.words[0] * width + el.half, room.words[1] * width - el.half]; const at = Math.min(Math.max(x, edge[0]), Math.max(edge[0], edge[1])); let top = crown - el.tall - 10; if (below && Math.abs(at - below[0]) < el.half + below[1] + 8 && top < below[2] + below[3] && top + el.tall > below[2] - 8) top = below[2] - el.tall - 8; below = [at, el.half, top, el.tall]; el.lift = el.lift === undefined ? top : el.lift + (top - el.lift) * 0.25; el.style.transform = `translate(${(at - el.half).toFixed(1)}px, ${el.lift.toFixed(1)}px)`; el.style.setProperty('--tail', `${(x - at + el.half).toFixed(0)}px`);
        });
        said.forEach((el, k) => { if (live.has(k)) return; said.delete(k); el.classList.add('is-hh-said'); setTimeout(() => el.remove(), 260); });
    }
    const sharp = () => Math.min(window.devicePixelRatio || 1, lite ? 1 : 1.75);
    let skip = false;
    function tick(at) {
        frame = 0; if (dead || !running || !play) return; if (lite && (skip = !skip)) { wake(); return; }
        const dt = Math.min(0.1, (at - (before || at)) / 1000); before = at; clock += dt; const now = play.tick(clock); if (!width) measure();
        view.draw(width, height, sharp(), clock, (v) => lay(v, now)); label(now); wake();
    }
    const wake = () => { if (!frame && running && !dead && play) frame = requestAnimationFrame(tick); };
    const whoIs = (e) => { const el = e.target.closest?.('.hh-kid'); return el ? el.dataset.heroFace || 'the-teacher' : ''; };
    layer.addEventListener('click', (e) => { if (e.target.closest?.('[data-house-teacher]')) play?.press('the-teacher', clock); });
    layer.addEventListener('pointerover', (e) => { const id = whoIs(e); if (!id || id === hover || e.pointerType === 'touch') return; hover = id; play?.press(id, clock); });
    layer.addEventListener('pointerout', (e) => { if (!e.relatedTarget?.closest?.('.hh-kid')) hover = ''; });
    layer.addEventListener('focusin', (e) => { const id = whoIs(e); if (id && e.target.matches(':focus-visible')) play?.press(id, clock); });
    host.append(wall, layer, air); try { gather(); } catch (error) { dead = true; view?.canvas.remove(); wall.remove(); layer.remove(); air.remove(); throw error; }
    const size = new ResizeObserver(() => { measure(); }); size.observe(host);

    return {
        /** The records changed: new stars are cheered, a child that came or went changes the room, the rest is only written anew. */
        facts(next) {
            const old = new Map(known.kids.map((k) => [k.id, k])); const looks = looksOf(kids); const text = JSON.stringify(next); if (text === JSON.stringify(known)) return; known = next;
            const cast = castOf(next); if (looksOf(cast.alive) !== looks) { gather(); wake(); return; }
            talker.tell(toldBy(next, kids)); still = cast.still; hangPortraits(); play?.room(floor.back, floor.front, floor.near);
            const now = new Map(next.kids.map((k) => [k.id, k])); kids.forEach((k) => { const n = now.get(k.id); const o = old.get(k.id); if (!n) return; if (['name', 'first', 'gentle', 'stars', 'levelUp', 'lead'].some((key) => n[key] !== o?.[key])) { retell(k.el, { ...k, ...n }); k.wide = 0; } if (n.starsToday > (o?.starsToday || 0)) play.press(k.id, clock, 'I got a star!'); Object.assign(k, { name: n.name, first: n.first, gentle: n.gentle, stars: n.stars, levelUp: n.levelUp, lead: n.lead }); });
        },
        room(next) { room = next; hangPortraits(); play?.room(floor.back, floor.front, floor.near); },
        light(name) { tint = LIGHT[name] || LIGHT.day; },
        run(on) { if (running === on) return; running = on; before = 0; if (on) wake(); else { cancelAnimationFrame(frame); frame = 0; } },
        get play() { return play; }, get kids() { return kids; }, get portraits() { return still; },
        destroy() { dead = true; running = false; cancelAnimationFrame(frame); size.disconnect(); view?.clear(); view?.canvas.remove(); wall.remove(); layer.remove(); air.remove(); }
    };
}
