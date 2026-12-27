// features/classPortrait/portraitRoom.js: the Class Portrait window. The heroes of a class and their teacher stand
// together in front of a place of the Quest; press one for another pose, pull one onto another to change places, then
// take the photo. Knows nothing of Firebase: openPortrait.js passes everything. Plan: portraitPlan.mjs, paint: portraitPaint.js.
import '../../styles/desk.css';
import '../../styles/hero_forge.css';
import '../../styles/hero_room.css';
import '../../styles/class_portrait.css';
import { ICONS } from '../heroForge/forgeView.mjs';
import { lightRoom, roomLightHtml, roomTopHtml } from '../heroForge/forgeRoom.mjs';
import { heroFile } from '../heroArt/files.js';
import { deskIcon, ensureDeskIcons } from '../../ui/deskIcons.mjs';
import { detectDevicePerformance } from '../../utils/devicePerformance.mjs';
import { escapeHtml } from '../../utils/html.mjs';
import { firstTurn, frameFor, MOODS, planGroup, poseFor, SHAPES, shortNames, swapPlaces, winged } from './portraitPlan.mjs';
import { PLACES } from './portraitPlaces.mjs';
import { canvasOf, forgetPictures, paintBack, paintFront, paintHero, paintPet, paintShadow, portraitFonts, squareOf } from './portraitPaint.js';

const wait = (ms) => new Promise((ok) => { setTimeout(ok, ms); });
const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
/** Small pictures of the places: a sky, a hill and what stands there. */
const swatch = (id) => {
    const [a, , c] = PLACES[id].light.sky; const hill = { village: ['#8ed35a', '#4f9a35'], golden: ['#d9a13c', '#8a5a1c'], night: ['#34479c', '#1b2560'], castle: ['#9a8a58', '#5f6238'] }[id];
    const towers = (x, y, s, wall, roof) => `<g transform="translate(${x} ${y}) scale(${s})"><path d="M-9 0V-14H-4V-20H4V-14H9V0Z" fill="${wall}"/><path d="M-10 -14 -6.500 -23 -3 -14ZM3 -14 6.500 -23 10 -14ZM-5 -20 0 -32 5 -20Z" fill="${roof}"/><path d="M-2 0V-5A2 2 0 0 1 2 -5V0Z" fill="#ffe08a"/></g>`;
    const inside = id === 'room' ? '<rect width="96" height="60" fill="#f3cf97"/><path d="M0 44H96V60H0Z" fill="#b9763c"/><rect x="36" y="10" width="24" height="27" rx="11" fill="#9fd4f2"/><path d="M48 10V37M36 24H60" stroke="#8a4a1e" stroke-width="2"/><path d="M29 7H67V11H29ZM30 11H39C39 24 36 32 30 37ZM66 11H57C57 24 60 32 66 37Z" fill="#dd5542"/><ellipse cx="48" cy="52" rx="33" ry="5.500" fill="#dd5542"/><ellipse cx="48" cy="52" rx="24" ry="3.500" fill="none" stroke="#ffe08a"/>'
        : `<rect width="96" height="60" fill="url(#cpt-${id})"/>${id === 'night' ? '<circle cx="20" cy="15" r="6" fill="#fff2c4"/><g fill="#fff"><circle cx="40" cy="9" r="1"/><circle cx="54" cy="17" r=".8"/><circle cx="86" cy="10" r="1.100"/><circle cx="8" cy="30" r=".8"/></g>' : `<circle cx="${id === 'castle' ? 48 : 20}" cy="${id === 'village' ? 13 : 28}" r="7" fill="#fff6c9"/>`}${id === 'castle' ? towers(17, 45, 1.05, '#e2a9b8', '#7a4fc0') + towers(79, 45, 1.05, '#e2a9b8', '#7a4fc0') : `<path d="M0 40 18 24 30 36 44 27 60 42V60H0Z" fill="${id === 'night' ? '#2c3a94' : id === 'golden' ? '#c98a5c' : '#9fb6c9'}"/>${towers(70, 40, 0.95, id === 'night' ? '#8d86c9' : '#f1d9a6', id === 'night' ? '#6d3f8f' : '#e0673a')}`}<path d="M0 46C22 38 40 40 56 43S84 37 96 41V60H0Z" fill="url(#cpt-${id}-h)"/>`;
    return `<svg viewBox="0 0 96 60" preserveAspectRatio="xMidYMid slice" aria-hidden="true" focusable="false">${hill ? `<defs><linearGradient id="cpt-${id}" x1="0" y1="0" x2="0" y2=".8"><stop stop-color="${a}"/><stop offset="1" stop-color="${c}"/></linearGradient><linearGradient id="cpt-${id}-h" x1="0" y1="0" x2="0" y2="1"><stop stop-color="${hill[0]}"/><stop offset="1" stop-color="${hill[1]}"/></linearGradient></defs>` : ''}${inside}</svg>`;
};
const CAMERA = '<svg class="cpt-camera" viewBox="0 0 32 32" aria-hidden="true" focusable="false"><path d="M11 6h10l2.500 4H8.500Z" fill="#8a5210"/><rect x="2" y="9" width="28" height="19" rx="5" fill="#8a5210"/><rect x="2" y="9" width="28" height="7" rx="3.500" fill="#b0721f"/><circle cx="16" cy="18.500" r="7.500" fill="#fff3c9"/><circle cx="16" cy="18.500" r="5.500" fill="#3f64c9"/><circle cx="14" cy="16.500" r="1.900" fill="#cfe2ff"/><circle cx="26" cy="12.500" r="1.400" fill="#fff3c9"/></svg>';
const row = (label, key, list, now) => `<div class="cpt-set" role="group" aria-label="${label}"><h3>${label}</h3><div class="cpt-row">${Object.entries(list).map(([id, x]) => `<button type="button" class="dk-pick" data-cp-${key}="${id}" aria-pressed="${id === now}">${x.name}</button>`).join('')}</div></div>`;

let open = null;
/**
 * @param {{ className:string, date:string, month:number, room?:string, seed:number,
 *   kids:{id:string,name:string,hero?:object,picture?:string,guest?:boolean,pet?:()=>Promise<string>}[], teacher?:{name:string,hero:object}|null,
 *   makeTeacher?:(done:()=>void)=>void, teacherNow?:()=>object|null, keep?:(id:string,hero:object)=>Promise<void>, closed?:(kept:number)=>void }} o
 *   picture: the child's painted portrait, which stands framed among the heroes (instead of `hero`); guest: the child has
 *   neither yet and wears a borrowed hero, which may be kept.
 */
export function openPortraitRoom(o) {
    if (open) return; const asked = document.activeElement; ensureDeskIcons(); const hasPets = o.kids.some((k) => k.pet);
    const now = { place: 'golden', shape: 'wide', mood: 'classic', seed: o.seed, pets: hasPets, names: false, me: true }; let teacher = o.teacher || null; let swaps = []; let turns = {}; let kept = 0; let busy = false; let plan = null; let round = 0; let shot = null; let shotUrl = '';
    const names = shortNames(o.kids); const kid = new Map(o.kids.map((k) => [k.id, k])); const petUrls = new Map(); const seats = new Map(); const petSeats = new Map(); const low = detectDevicePerformance().tier === 'low';
    const framed = o.kids.filter((k) => k.picture).length; const tip = `${!framed ? 'Press a hero for another pose.' : framed === o.kids.length ? 'Press a portrait for another frame.' : 'Press a hero for another pose, a portrait for another frame.'} Pull one onto another to change places.`;
    const root = document.createElement('div'); root.id = 'class-portrait-modal'; root.className = 'hfg-veil dk-veil cpt'; root.setAttribute('role', 'dialog'); root.setAttribute('aria-modal', 'true'); root.setAttribute('aria-labelledby', 'cpt-title');
    root.innerHTML = `<div class="dk-win hfr cpt-win pop-in">${roomLightHtml()}${roomTopHtml({ id: 'cpt-title', title: 'Class portrait', sub: escapeHtml(o.className), close: '<button type="button" class="dk-win__close" data-cp="close" aria-label="Close">&times;</button>' })}
        <div class="cpt-body"><div class="cpt-easel"><div class="cpt-stage" data-shape="wide"><canvas class="cpt-back" aria-hidden="true"></canvas><div class="cpt-people"></div><canvas class="cpt-front" aria-hidden="true"></canvas><span class="cpt-count" aria-hidden="true"></span><i class="cpt-flash"></i></div><p class="cpt-tip">${tip}</p></div>
        <div class="cpt-photo" hidden><figure class="cpt-print"><img alt=""></figure></div>
        <div class="cpt-side dk-win__body"><div class="cpt-choose"><div class="cpt-guests"></div>
            <div class="cpt-set" role="group" aria-label="Place"><h3>Place</h3><div class="cpt-places">${Object.entries(PLACES).map(([id, p]) => `<button type="button" class="cpt-place" data-cp-place="${id}" aria-pressed="${id === now.place}">${swatch(id)}<span>${p.name}</span></button>`).join('')}</div></div>
            ${row('Mood', 'mood', MOODS, now.mood)}${row('Shape', 'shape', SHAPES, now.shape)}<p class="cpt-use"></p>
            <div class="cpt-set" role="group" aria-label="In the picture"><h3>In the picture</h3><div class="cpt-row">${o.teacher || o.makeTeacher ? '<button type="button" class="dk-pick" data-cp-on="me">You</button>' : ''}${hasPets ? '<button type="button" class="dk-pick" data-cp-on="pets">Familiars</button>' : ''}<button type="button" class="dk-pick" data-cp-on="names">First names</button></div></div><p class="cpt-names-note" hidden>Leave the names off when you show the picture outside school.</p></div>
            <div class="cpt-done" hidden><h3>What a class!</h3><p></p><button type="button" class="dk-btn dk-btn--gold" data-cp="save">${deskIcon('portrait')}Save the picture</button><button type="button" class="dk-btn" data-cp="share" hidden>Share</button><button type="button" class="dk-btn dk-btn--quiet" data-cp="print">Print</button><button type="button" class="dk-btn dk-btn--quiet" data-cp="again">${CAMERA}Another photo</button></div></div></div>
        <footer class="dk-win__foot cpt-foot"><p class="cpt-say" role="status" aria-live="polite"></p><button type="button" class="dk-btn dk-btn--quiet" data-cp="mix">${ICONS.dice}Shuffle</button><button type="button" class="dk-btn dk-btn--gold cpt-shoot" data-cp="shoot">${CAMERA}Take the photo</button></footer></div>`;
    document.body.append(root); open = root; lightRoom(root.querySelector('.hfr-light'), heroFile('scene-dawn'));
    const $ = (s) => root.querySelector(s); const stage = $('.cpt-stage'); const people = $('.cpt-people'); const say = (text) => { $('.cpt-say').textContent = text; }; const heroOf = (id) => (id === 'teacher' ? teacher.hero : kid.get(id).hero); const nameOf = (id) => (id === 'teacher' ? teacher.name || 'The teacher' : kid.get(id).name);
    const withMe = () => Boolean(teacher && now.me); const ribbon = () => ({ title: o.className, sub: `The Great Class Quest · ${o.date}` }); const labels = () => (now.names ? names : null);
    const size = () => { const S = SHAPES[now.shape]; const k = (stage.clientWidth / S.w) * Math.min(devicePixelRatio || 1, low ? 1 : 1.5); return { ...S, k: Math.max(0.3, k) }; };
    const castOf = (id, place) => { const turn = turns[id] ?? firstTurn(place, now.seed); const picture = kid.get(id)?.picture; return picture ? { picture, letter: ([...String(kid.get(id).name || '').trim()][0] || '★').toLocaleUpperCase(), look: frameFor(now.mood, turn), air: 0 } : poseFor(heroOf(id), now.mood, turn); };

    function makePlan() {
        const pets = now.pets ? o.kids.filter((k) => petUrls.get(k.id)).map((k) => ({ id: k.id })) : [];
        plan = swapPlaces(planGroup({ heroes: o.kids.map((k) => ({ id: k.id, winged: !k.picture && winged(k.hero), framed: Boolean(k.picture) })), teacher: withMe(), pets, shape: now.shape, seed: now.seed }), swaps); plan.people.forEach((p, i) => { p.no = i; p.framed = Boolean(kid.get(p.id)?.picture); p.frame = plan.frame; });
    }
    /** Puts a seat where the plan says; one that was there already glides over. */
    function seat(el, at, z) {
        const S = SHAPES[now.shape]; const { left, top, size: paper } = squareOf(at, at.lift || 0); const was = el.isConnected && el.style.left ? el.getBoundingClientRect() : null;
        el.style.cssText = `left:${(left / S.w) * 100}%;top:${(top / S.h) * 100}%;width:${(paper / S.w) * 100}%;z-index:${z}`; if (!el.isConnected) people.append(el);
        if (was?.width && !calm()) { const is = el.getBoundingClientRect(); const dx = was.x - is.x; const dy = was.y - is.y; if (Math.abs(dx) + Math.abs(dy) > 2) el.animate([{ transform: `translate(${dx}px, ${dy}px) scale(${was.width / is.width})` }, { transform: 'none' }], { duration: 520, easing: 'cubic-bezier(.22, 1, .36, 1)' }); }
    }
    function arrange() {
        makePlan(); const here = new Set(plan.people.map((p) => p.id)); for (const [id, s] of seats) if (!here.has(id)) { s.el.remove(); seats.delete(id); }
        for (const p of plan.people) {
            let s = seats.get(p.id); if (!s) { const el = document.createElement('div'); el.className = 'cpt-hero'; el.innerHTML = '<button type="button"></button>'; el.dataset.id = p.id; s = { el, turn: 0 }; seats.set(p.id, s); }
            s.el.firstChild.setAttribute('aria-label', `${nameOf(p.id)}: another ${p.framed ? 'frame' : 'pose'}`); s.at = p; s.cast = castOf(p.id, p.no); p.lift = s.cast.air; seat(s.el, p, 10 + p.no);
        }
        const pets = new Set(plan.pets.map((p) => p.id)); for (const [id, s] of petSeats) if (!pets.has(id)) { s.el.remove(); petSeats.delete(id); }
        plan.pets.forEach((p, i) => { let s = petSeats.get(p.id); if (!s) { const el = document.createElement('div'); el.className = 'cpt-hero cpt-pet'; s = { el }; petSeats.set(p.id, s); } s.at = p; seat(s.el, p, 90 + i); });
    }
    /** The ground's shadows belong to the back: they are painted on the place, under everybody. */
    async function drawBack() {
        const mine = (drawBack.turn = (drawBack.turn || 0) + 1); const { w, h, k } = size(); const cv = canvasOf(w * k, h * k); await paintBack(cv, { place: now.place, month: o.month, room: o.room, shape: now.shape }, k); if (mine !== drawBack.turn || !open) return; drawBack.land = cv; ground();
    }
    function ground() {
        const land = drawBack.land; if (!land || !plan) return; const cv = $('.cpt-back'); const { w } = SHAPES[now.shape]; const k = land.width / w; cv.width = land.width; cv.height = land.height; const g = cv.getContext('2d'); g.drawImage(land, 0, 0); g.setTransform(k, 0, 0, k, 0, 0);
        for (const p of plan.people) paintShadow(g, p, p.lift || 0, now.place); for (const p of plan.pets) paintShadow(g, p, 0, now.place);
    }
    async function drawFront() { const mine = (drawFront.turn = (drawFront.turn || 0) + 1); await portraitFonts(); const { w, h, k } = size(); const cv = canvasOf(w * k, h * k); await paintFront(cv, { place: now.place, month: o.month, shape: now.shape, mood: now.mood, plan, names: labels(), ...ribbon() }, k); if (mine !== drawFront.turn || !open) return; const old = $('.cpt-front'); cv.className = 'cpt-front'; cv.setAttribute('aria-hidden', 'true'); old.replaceWith(cv); }
    /** Paints one hero in its pose; it arrives with a small jump, or changes in place. */
    async function drawHero(id, hop = false) {
        const s = seats.get(id); if (!s) return; const turn = ++s.turn; const { k } = size(); const cv = await paintHero(s.cast, s.at, now.place, Math.max(120, Math.min(640, Math.round(s.at.paper * k)))); if (!open || turn !== s.turn || seats.get(id) !== s) return; const first = !s.el.querySelector('canvas'); s.el.querySelector('canvas')?.remove(); s.el.prepend(cv);
        if (!calm() && (first || hop)) cv.animate(first ? [{ opacity: 0, transform: 'translateY(14%) scale(.82)' }, { opacity: 1, transform: 'translateY(-4%) scale(1.03)', offset: 0.6 }, { opacity: 1, transform: 'none' }] : [{ transform: 'none' }, { transform: 'translateY(-7%) scale(.98, 1.04)', offset: 0.4 }, { transform: 'scale(1.03, .96)', offset: 0.78 }, { transform: 'none' }], { duration: first ? 460 : 420, easing: 'ease-out' });
    }
    async function drawPets() { await Promise.all(plan.pets.map(async (p) => { const s = petSeats.get(p.id); const { k } = size(); const cv = await paintPet(petUrls.get(p.id), p, now.place, Math.max(60, Math.round(p.paper * k))); if (open && petSeats.get(p.id) === s) s.el.replaceChildren(cv); })); }
    const trouble = (e) => { console.error('Class portrait:', e); if (open) say('Something could not be painted. Please try again.'); };
    /** Paints what changed. One after the other, front row first, so the window answers all the time. */
    async function draw({ back = false, all = false } = {}) {
        const mine = ++round; arrange(); if (!back) ground(); void drawFront().catch(trouble); if (back) await drawBack().catch(trouble); if (mine !== round || !open) return; void drawPets().catch(trouble);
        for (const p of [...plan.people].reverse()) { if (mine !== round || !open) return; if (all || !seats.get(p.id)?.el.querySelector('canvas')) await drawHero(p.id).catch(trouble); }
        if (mine === round && open) root.dataset.ready = '1';
    }

    function show() {
        for (const key of ['place', 'mood', 'shape']) root.querySelectorAll(`[data-cp-${key}]`).forEach((b) => b.setAttribute('aria-pressed', String(b.getAttribute(`data-cp-${key}`) === now[key])));
        root.querySelectorAll('[data-cp-on]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.cpOn === 'me' ? withMe() : now[b.dataset.cpOn]))); stage.dataset.shape = now.shape; $('.cpt-use').textContent = SHAPES[now.shape].use; $('.cpt-names-note').hidden = !now.names; guests();
    }
    function guests() {
        const box = $('.cpt-guests'); const wearing = o.kids.filter((k) => k.guest); const n = wearing.length; const and = (list) => list.map((k) => names.get(k.id)).join(', ').replace(/, ([^,]*)$/, ' and $1'); const who = n <= 3 ? and(wearing) : `${n} students`;
        box.hidden = !n; box.innerHTML = n ? `<p>${escapeHtml(who)} ${n === 1 ? 'has' : 'have'} no hero or portrait yet and ${n === 1 ? 'wears a guest hero' : 'wear guest heroes'} here.</p>${o.keep ? `<button type="button" class="dk-btn dk-btn--quiet dk-btn--sm" data-cp="keep">${deskIcon('hero')}${escapeHtml(`Give them ${n === 1 ? 'this hero' : 'these heroes'}`)}</button>` : ''}` : '';
    }
    async function keep() {
        const list = o.kids.filter((k) => k.guest); if (!list.length || busy) return; busy = true; root.classList.add('is-busy'); let failed = 0; let done = 0; const all = list.length; say(`Saving 1 of ${all}`);
        // Two at a time: quick enough for a full class, gentle on a school line.
        const work = async () => { for (let k = list.shift(); k; k = list.shift()) { try { await o.keep(k.id, k.hero); k.guest = false; kept++; } catch (error) { failed++; console.error('Hero not saved:', error); } done++; if (done < all) say(`Saving ${done + 1} of ${all}`); } };
        await Promise.all([work(), work()]); busy = false; root.classList.remove('is-busy'); say(failed ? `${failed} could not be saved. Please try again.` : 'Saved. These heroes are theirs now.'); guests();
    }

    // ─── The photo ───────────────────────────────────────────────────────────
    /** The same layers once more, large, on one canvas. */
    async function develop() {
        const S = SHAPES[now.shape]; const k = (now.shape === 'tall' ? 2.1 : 1.8) * (low ? 0.8 : 1); const view = { place: now.place, month: o.month, room: o.room, shape: now.shape }; const cv = canvasOf(S.w * k, S.h * k); await paintBack(cv, view, k); const g = cv.getContext('2d'); g.setTransform(k, 0, 0, k, 0, 0); g.imageSmoothingQuality = 'high';
        for (const p of plan.people) paintShadow(g, p, p.lift || 0, now.place); for (const p of plan.pets) paintShadow(g, p, 0, now.place);
        for (const p of plan.people) { const im = await paintHero(seats.get(p.id).cast, p, now.place, Math.min(1000, Math.round(p.paper * k))); const at = squareOf(p, p.lift || 0); g.drawImage(im, at.left, at.top, at.size, at.size); }
        for (const p of plan.pets) { const im = await paintPet(petUrls.get(p.id), p, now.place, Math.round(p.paper * k)); const at = squareOf(p); g.drawImage(im, at.left, at.top, at.size, at.size); }
        const front = canvasOf(cv.width, cv.height); await portraitFonts(); await paintFront(front, { ...view, mood: now.mood, plan, names: labels(), ...ribbon() }, k); g.setTransform(1, 0, 0, 1, 0, 0); g.drawImage(front, 0, 0);
        const blob = await new Promise((ok) => { cv.toBlob(ok, 'image/jpeg', 0.93); }); if (!blob) throw new Error('The picture could not be made.'); return blob;
    }
    async function shoot() {
        if (busy) return; busy = true; root.classList.add('is-busy', 'is-shooting'); say('Everybody smile!'); const made = develop(); made.catch(() => {});
        try {
            const count = $('.cpt-count'); if (!calm()) for (const n of [3, 2, 1]) { count.textContent = n; count.animate([{ opacity: 0, transform: 'scale(.5)' }, { opacity: 1, transform: 'scale(1)', offset: 0.35 }, { opacity: 0, transform: 'scale(1.15)' }], { duration: 560, easing: 'ease-out' }); await wait(560); } count.textContent = '';
            shot = await made; if (!open) return; if (shotUrl) URL.revokeObjectURL(shotUrl); shotUrl = URL.createObjectURL(shot); const img = $('.cpt-print img'); img.src = shotUrl; img.alt = `Class portrait of ${o.className}`; await img.decode();
            if (!calm()) { $('.cpt-flash').animate([{ opacity: 0 }, { opacity: 0.85, offset: 0.25 }, { opacity: 0 }], { duration: 520, easing: 'ease-out' }); await wait(170); }
            const share = $('[data-cp="share"]'); try { share.hidden = !navigator.canShare?.({ files: [file()] }); } catch { share.hidden = true; }
            $('.cpt-done p').textContent = now.names ? 'The first names are on it, so keep this one inside the school.' : 'No names on it, only the name of the class.'; photo(true); say('');
        } catch (e) { trouble(e); } finally { busy = false; root.classList.remove('is-busy', 'is-shooting'); }
        if (shot && open) $('[data-cp="save"]').focus({ preventScroll: true, focusVisible: false });
    }
    function photo(on) { $('.cpt-easel').hidden = $('.cpt-choose').hidden = $('.cpt-foot').hidden = on; $('.cpt-photo').hidden = $('.cpt-done').hidden = !on; $('.cpt-print').dataset.shape = now.shape; }
    const file = () => new File([shot], `${o.className.replace(/[^\p{L}\p{N}]+/gu, '-').replace(/^-|-$/g, '') || 'class'}-portrait.jpg`, { type: 'image/jpeg' });
    function save() { const a = document.createElement('a'); a.href = shotUrl; a.download = file().name; document.body.append(a); a.click(); a.remove(); }
    function print() {
        const wide = now.shape !== 'tall'; const frame = document.createElement('iframe'); frame.setAttribute('aria-hidden', 'true'); frame.style.cssText = 'position:fixed;width:0;height:0;border:0;right:0;bottom:0'; document.body.append(frame); const d = frame.contentDocument;
        d.open(); d.write(`<!doctype html><title>${escapeHtml(o.className)}</title><style>@page{size:A4 ${wide ? 'landscape' : 'portrait'};margin:8mm}html,body{margin:0;height:100%}body{display:grid;place-items:center}img{max-width:100%;max-height:100%}</style><img src="${shotUrl}">`); d.close();
        const img = d.querySelector('img'); void img.decode().catch(() => {}).then(() => { frame.contentWindow.focus(); frame.contentWindow.print(); setTimeout(() => frame.remove(), 60000); });
    }

    // ─── Hands ───────────────────────────────────────────────────────────────
    function another(id) { const s = seats.get(id); if (!s) return; turns[id] = (turns[id] ?? firstTurn(s.at.no, now.seed)) + 1; const lift = s.at.lift; s.cast = castOf(id, s.at.no); s.at.lift = s.cast.air; if (lift !== s.at.lift) { seat(s.el, s.at, 10 + s.at.no); ground(); } void drawHero(id, true).catch(trouble); }
    let pull = null;
    people.addEventListener('pointerdown', (e) => { const el = e.target.closest('.cpt-hero'); if (!el?.dataset.id || busy || e.button) return; pull = { id: el.dataset.id, el, x: e.clientX, y: e.clientY, far: false, pointer: e.pointerId }; });
    people.addEventListener('pointermove', (e) => {
        if (!pull || e.pointerId !== pull.pointer) return; const dx = e.clientX - pull.x; const dy = e.clientY - pull.y; if (!pull.far) { if (Math.hypot(dx, dy) < 9 || pull.id === 'teacher') return; pull.far = true; people.setPointerCapture(pull.pointer); pull.el.classList.add('is-pulled'); }
        pull.el.style.translate = `${dx}px ${dy}px`; const to = nearest(e.clientX, e.clientY, pull.id); if (to !== pull.to) { seats.get(pull.to)?.el.classList.remove('is-target'); pull.to = to; seats.get(to)?.el.classList.add('is-target'); }
    });
    function nearest(x, y, not) { let best = ''; let near = Infinity; for (const [id, s] of seats) { if (id === not || id === 'teacher') continue; const r = s.el.getBoundingClientRect(); const d = Math.hypot(x - r.x - r.width / 2, y - r.y - r.height * 0.42); if (d < near && d < r.width * 0.32) { near = d; best = id; } } return best; }
    function letGo(e, drop) {
        if (!pull || e.pointerId !== pull.pointer) return; const { id, el, to, far } = pull; pull = null; if (!far) return; el.classList.remove('is-pulled'); seats.get(to)?.el.classList.remove('is-target'); held = true; setTimeout(() => { held = false; }, 0);
        const from = el.getBoundingClientRect(); el.style.translate = ''; if (!drop || !to) { const is = el.getBoundingClientRect(); if (!calm()) el.animate([{ transform: `translate(${from.x - is.x}px, ${from.y - is.y}px)` }, { transform: 'none' }], { duration: 320, easing: 'ease-out' }); return; }
        // Their poses go with them, only the places change.
        for (const one of [id, to]) turns[one] ??= firstTurn(seats.get(one).at.no, now.seed); swaps.push([id, to]); arrange(); ground(); void drawFront().catch(trouble); void drawHero(id).then(() => drawHero(to)).catch(trouble); say(`${names.get(id)} and ${names.get(to)} changed places.`);
    }
    let held = false; people.addEventListener('pointerup', (e) => letGo(e, true)); people.addEventListener('pointercancel', (e) => letGo(e, false));
    root.addEventListener('click', (e) => {
        const b = e.target.closest('button'); if (!b || held) return; const d = b.dataset; if (busy) return; const id = b.parentElement.dataset.id;
        if (id) another(id);
        else if (d.cpPlace && d.cpPlace !== now.place) { now.place = d.cpPlace; show(); void draw({ back: true, all: true }); }
        else if (d.cpMood) { now.mood = d.cpMood; turns = {}; show(); void draw({ all: true }); }
        else if (d.cpShape && d.cpShape !== now.shape) { now.shape = d.cpShape; show(); void draw({ back: true, all: true }); }
        else if (d.cpOn === 'me') { if (!teacher) { o.makeTeacher?.(() => { teacher = o.teacherNow?.() || null; if (!open || !teacher) return; now.me = true; show(); void draw({ all: true }); }); return; } now.me = !now.me; show(); void draw({ all: true }); }
        else if (d.cpOn === 'pets') { now.pets = !now.pets; show(); void draw(); }
        else if (d.cpOn === 'names') { now.names = !now.names; show(); void drawFront().catch(trouble); }
        else if (d.cp === 'mix') { now.seed = (now.seed * 31 + 7) % 100003; swaps = []; turns = {}; void draw({ all: true }); }
        else if (d.cp === 'shoot') void shoot(); else if (d.cp === 'again') { photo(false); $('.cpt-shoot').focus({ preventScroll: true, focusVisible: false }); } else if (d.cp === 'save') save(); else if (d.cp === 'print') print(); else if (d.cp === 'share') void navigator.share({ files: [file()], title: o.className }).catch(() => {}); else if (d.cp === 'keep') void keep(); else if (d.cp === 'close') close();
    });
    function close() { if (busy) return; removeEventListener('keydown', keys, true); watch.disconnect(); clearTimeout(resized); open = null; root.classList.add('is-leaving'); setTimeout(() => { root.remove(); if (shotUrl) URL.revokeObjectURL(shotUrl); }, 200); forgetPictures(); asked?.focus?.({ preventScroll: true }); o.closed?.(kept); }
    function keys(e) {
        // The teacher's maker may be open on top: then the keys are its own.
        if ([...document.querySelectorAll('.hfg-veil:not(.is-leaving)')].at(-1) !== root) return;
        if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); close(); } if (e.key === 'Tab') { const all = [...root.querySelectorAll('button:not(:disabled)')].filter((b) => b.offsetParent); const edge = e.shiftKey ? all[0] : all.at(-1); if (document.activeElement === edge || !root.contains(document.activeElement)) { e.preventDefault(); (e.shiftKey ? all.at(-1) : all[0]).focus(); } }
    }
    addEventListener('keydown', keys, true); let resized = 0; let wide = 0; const watch = new ResizeObserver(() => { const w = stage.clientWidth; if (!w || Math.abs(w - wide) < wide * 0.15) return; const first = !wide; wide = w; if (first) return; clearTimeout(resized); resized = setTimeout(() => void draw({ back: true, all: true }), 260); });
    show(); wide = stage.clientWidth; watch.observe(stage); void draw({ back: true, all: true }); $('[data-cp="shoot"]').focus({ preventScroll: true, focusVisible: false });
    // The familiars join when they are painted.
    void Promise.all(o.kids.filter((k) => k.pet).map((k) => k.pet().then((url) => petUrls.set(k.id, url)).catch((e) => console.warn('familiar', e)))).then(async () => { if (!open || !petUrls.size || !now.pets) return; arrange(); ground(); void drawFront().catch(trouble); await drawPets(); root.dataset.pets = '1'; }).catch(trouble);
}
