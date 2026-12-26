/**
 * A milestone from the inside: pressing it opens the place itself (land/placePlan.mjs), in this month's season and the
 * light of the hour. The classes that are here stand in it with their standards and their Living Heroes, a sign names
 * it, and a sheet tells what belongs to it. One component for the travelling map (travel/travelCards.js) and for the
 * window of its own that every other screen opens (ui/modals/questPlace.js). Words: placeCore.mjs, placeView.mjs.
 */
import '../../../styles/quest_places.css';
import '../../../styles/quest_ranks.css';
import { PORTAL_SWIRL } from '../../questArt/questCrests.mjs';
import { heroPicture } from '../../heroArt/element.js';
import { morphInto } from '../../../utils/domMorph.mjs';
import { escapeHtml } from '../../../utils/html.mjs';
import { quietly } from '../../../utils/runtimeMetrics.js';
import { PLACE_RING, placeSpot } from '../land/placePlan.mjs';
import { MILESTONES } from '../travel/travelMilestones.mjs';
import { keepersOf, placeInfo, placeParty, standing } from './placeCore.mjs';
import { placePainting, placeSmall, skyOf } from './placePictures.js';
import { folkHtml, placeCrest, placeNavHtml, placeSheetHtml, placeSignHtml } from './placeView.mjs';

const HERO_PX = 420; const HERO_HIGH = 5.6; const FEET = 0.937;
const POSES = [{ up: 'R', face: 'joy' }, {}, { face: 'joy' }, { up: 'L' }, {}];
const pictures = new Map();
const pictureOf = (hero, i) => {
    const pose = POSES[i % POSES.length]; const key = JSON.stringify([hero, pose]); let made = pictures.get(key);
    if (!made) { made = heroPicture(hero, HERO_PX, { frame: 'stand', bare: true, pose }).then((blob) => URL.createObjectURL(blob)); made.catch(() => pictures.delete(key)); pictures.set(key, made); if (pictures.size > 60) { const [old, url] = pictures.entries().next().value; pictures.delete(old); url.then((u) => setTimeout(() => URL.revokeObjectURL(u), 60000), () => {}); } }
    return made;
};

/**
 * `parties()`: the classes as travelMilestones.mjs wants them; `air()`: season and light; `records()`: the year's
 * record, { rows, monthKeys, monthKey }; `went(mark, { turned })` when a place opens; `left(id)` when it closes.
 */
export function mountPlacePage({ host, parties, air, records, quiet = () => false, lite = () => false, calm = () => false, went = () => {}, left = () => {}, before = null, home }) {
    const el = document.createElement('section'); el.className = 'qpl'; el.hidden = true; el.dataset.ownSound = ''; el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true'); el.setAttribute('aria-labelledby', 'qpl-name');
    el.innerHTML = '<div class="qpl-world" aria-hidden="false"><div class="qpl-sky"><i></i><i></i><i></i></div><img class="qpl-wait" alt=""><div class="qpl-scene"><canvas class="qpl-far"></canvas><span class="qpl-swirl" hidden><img alt=""><img alt=""></span><div class="qpl-folks"></div><canvas class="qpl-near"></canvas></div><div class="qpl-air" aria-hidden="true"></div></div><header class="qpl-sign"></header><div class="qpl-sheet" tabindex="0" role="group" aria-label="What is told here"></div><nav class="qpl-nav" aria-label="The places"></nav>';
    if (before) before.before(el); else host.append(el);
    const $ = (s) => el.querySelector(s); const scene = $('.qpl-scene'); const far = $('.qpl-far'); const near = $('.qpl-near'); const folks = $('.qpl-folks'); const sheet = $('.qpl-sheet'); const swirl = $('.qpl-swirl');
    let opened = null; let turn = 0; let settled = false; let timer = 0; let keepers = null; let book = null; let lightKey = ''; let folkKey = ''; let scale = 1; let crowd = 0; const lean = { x: 0, y: 0, to: [0, 0], frame: 0 };

    /** The painting covers the page; its middle stands in the room the sheet leaves free, its ground above the buttons. */
    function fit() {
        const w = el.clientWidth; const h = el.clientHeight; if (!w || !h) return; const aside = w > 900 ? Math.min(230, w * 0.15) : 0; const wide = Math.max(w + aside, ((h + 24) * 16) / 9); scale = wide / 1600; const high = wide * 0.5625; const top = Number.parseFloat(getComputedStyle(el).getPropertyValue('--tv-top')) || 0;
        // The ground where the classes stand lies just above the foot; what is tall may rise behind the hanging board.
        const foot = Number.parseFloat(getComputedStyle(el).getPropertyValue('--tv-foot')) || 0; const floor = placeSpot(0, 0, 2.4).y / 900; const ground = h - foot - Math.max(46, (h - top - foot) * 0.12) - floor * high;
        // With nobody on the ground the look goes up to the place itself.
        const y = Math.max(h - high, Math.min(0, crowd ? ground : Math.max(ground, top * 0.8 - high * 0.07)));
        Object.assign(scene.style, { width: `${wide}px`, height: `${high}px`, left: `${(w - aside - wide) / 2}px`, top: `${y}px` }); scene.style.setProperty('--k', scale.toFixed(4));
    }
    function paint(id) {
        const now = air(); const mine = turn; const up = MILESTONES.find((m) => m.id === id).place === 'sky'; lightKey = `${now.season}|${now.light}|${now.soft}`;
        el.dataset.up = up; el.dataset.night = now.night > 0.5 ? '1' : '0'; $('.qpl-sky').style.background = skyOf(now, up);
        $('.qpl-wait').src = placeCrest(id); const quick = placeSmall(id, now); scene.classList.toggle('is-painted', Boolean(quick)); near.width = 1; if (quick) { far.width = 640; far.height = 360; far.getContext('2d').drawImage(quick, 0, 0); }
        placePainting(id, now, { lite: lite(), wanted: () => mine === turn && opened === id }).then(({ back, front }) => {
            if (mine === turn && opened === id) { [[far, back], [near, front]].forEach(([c, pic]) => { c.width = pic.width; c.height = pic.height; c.getContext('2d').drawImage(pic, 0, 0); }); scene.classList.add('is-painted'); }
            back.close?.(); front.close?.();
        }).catch(quietly('placePage painting'));
        swirl.hidden = id !== 'portal';
        if (id === 'portal') { const s = placeSpot(PLACE_RING.x, PLACE_RING.y, PLACE_RING.z + 0.6); Object.assign(swirl.style, { left: `${s.x / 16}%`, top: `${s.y / 9}%`, width: `${(PLACE_RING.r * 2.02 * s.size) / 16}%` }); }
        const stir = lite() || calm() ? 0 : 16; const kind = up || id === 'portal' || id === 'crystal' ? 'spark' : now.season === 'december' || now.snow ? 'snow' : now.night > 0.5 ? 'glow' : 'seed';
        $('.qpl-air').innerHTML = Array.from({ length: stir }, (_, i) => `<i class="qpl-mote qpl-mote--${kind}" style="left:${(i * 61.8) % 100}%;top:${kind === 'snow' ? -4 : 20 + ((i * 37) % 62)}%;--late:-${((i * 1.7) % 11).toFixed(1)}s;--size:${(0.6 + ((i * 7) % 10) / 14).toFixed(2)}"></i>`).join('');
    }
    function stand(info) {
        const spots = standing(info.here); const key = JSON.stringify([info.id, spots.map(({ party: p, kids }) => [p.id, p.name, p.logo, p.mine, kids, p.came?.[info.id], p.heroes.slice(0, kids).map((h) => h.id)])]); if (key === folkKey) return; folkKey = key; folks.replaceChildren(); crowd = spots.length; fit();
        spots.forEach(({ party, x, z, kids }, n) => {
            const s = placeSpot(x, 0, z); const box = document.createElement('div'); box.className = `qpl-folk${party.mine ? ' is-mine' : ''}`; box.style.cssText = `left:${(s.x / 16).toFixed(2)}%;top:${(s.y / 9).toFixed(2)}%;z-index:${Math.round(z + 20)};--unit:${s.size.toFixed(2)};--order:${n}`;
            const all = party.heroes.filter((h) => h.hero); box.innerHTML = folkHtml({ party: { ...party, heroes: all }, kids }, info, quiet()); folks.append(box);
            // The first ones stand nearest to the standard, left and right in turn.
            box.querySelectorAll('[data-kid]').forEach((button, i) => { const side = i % 2 ? 1 : -1; const out = side * (1.9 + Math.floor(i / 2) * 2.1); button.style.cssText = `--x:${out.toFixed(2)};--high:${HERO_HIGH};--feet:${FEET};--late:-${((i * 1.3 + n * 0.7) % 4).toFixed(1)}s;z-index:${5 - Math.floor(i / 2)}`; button.__hero = all[i]; pictureOf(all[i].hero, i + n).then((url) => { button.innerHTML = `<img src="${url}" alt="" draggable="false"><span>${escapeHtml(String(all[i].name || '').split(' ')[0])}</span>`; button.classList.add('is-here'); }, quietly('placePage hero')); });
        });
    }
    const infoOf = (id) => placeInfo(id, parties().map(placeParty));
    function tell(fresh = false) {
        const all = parties().map(placeParty); const info = placeInfo(opened, all); if (!info) return; const words = { quiet: quiet(), monthKey: book?.monthKey || records?.now?.() || '', keepers: keepers === false ? false : book ? keepersOf(all, book.rows, book.monthKeys, book.monthKey) : null };
        const html = placeSheetHtml(info, all, words);
        if (fresh) { sheet.innerHTML = html; sheet.scrollTop = 0; } else morphInto(sheet, html, { keep: (from) => from.nodeType === 1 && from.hasAttribute('data-guardian') && from.firstChild });
        stand(info); if (opened === 'portal') { const open = info.passed.length > 0 || info.here.some((p) => p.portal?.open); const src = PORTAL_SWIRL[open ? 'open' : 'veiled']; swirl.querySelectorAll('img').forEach((img) => { if (img.getAttribute('src') !== src) img.src = src; }); swirl.classList.toggle('is-open', open); }
        const who = sheet.querySelector('[data-guardian]'); if (who && !who.firstChild) import('../../portalStage/portalPicture.js').then(({ guardianPicture }) => guardianPicture(air().light)).then((url) => { if (!who.firstChild) { const img = new Image(); img.src = url; img.alt = ''; who.append(img); } }).catch(quietly('placePage guardian'));
    }
    async function readBook() {
        if (book || !records) return; const mine = turn;
        try { book = await records.read(); } catch { keepers = false; }
        if (opened === 'moonstep' && mine === turn) tell(); keepers = null;
    }
    function open(id, { from = null, focus = true } = {}) {
        const info = infoOf(id); if (!info) return false; const was = opened; if (was === id) return true; const way = !was ? 'in' : MILESTONES.findIndex((m) => m.id === id) > MILESTONES.findIndex((m) => m.id === was) ? 'on' : 'back';
        opened = id; turn += 1; settled = false; clearTimeout(timer); el.hidden = false; el.classList.remove('is-up', 'is-leaving'); el.dataset.way = way; el.dataset.at = id; if (!was) el.style.transformOrigin = from ? `${Math.round(from.x)}px ${Math.round(from.y)}px` : '50% 55%';
        $('.qpl-sign').innerHTML = placeSignHtml(info, quiet()); $('.qpl-nav').innerHTML = placeNavHtml(info, home); folkKey = ''; paint(id); tell(true); if (id === 'moonstep') void readBook();
        fit(); void el.offsetWidth; el.classList.add('is-up'); timer = setTimeout(() => { settled = true; }, calm() ? 0 : was ? 500 : 900); if (focus) $('#qpl-name').focus({ preventScroll: true });
        went(info, { turned: Boolean(was) }); return true;
    }
    function close({ quick = false } = {}) {
        if (!opened) return; const was = opened; opened = null; settled = false; turn += 1; clearTimeout(timer); el.classList.remove('is-up'); el.classList.add('is-leaving'); const gone = () => { el.hidden = true; el.classList.remove('is-leaving'); far.width = 1; near.width = 1; folks.replaceChildren(); folkKey = ''; $('.qpl-air').replaceChildren(); };
        if (quick || calm()) gone(); else timer = setTimeout(gone, 420); left(was);
    }
    el.addEventListener('click', (e) => {
        if (e.target.closest('[data-place-close]')) { close(); return; }
        const next = e.target.closest('[data-open]'); if (next) { open(next.dataset.open); return; }
        const guardian = e.target.closest('[data-face-guardian]'); if (guardian) { const id = guardian.dataset.faceGuardian; import('../../portalGuardian.js').then((m) => m.openPortalGuardian(id)).catch(quietly('placePage guardian door')); return; }
        const kid = e.target.closest('[data-kid]'); if (kid?.__hero && !calm()) { kid.classList.remove('is-hopping'); void kid.offsetWidth; kid.classList.add('is-hopping'); }
    });
    el.addEventListener('keydown', (e) => {
        if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); close(); return; }
        const to = { ArrowLeft: 'back', ArrowRight: 'on' }[e.key]; if (to) { e.preventDefault(); e.stopPropagation(); el.querySelector(`.qpl-turn--${to}`)?.click(); return; }
        if (e.key !== 'Tab') return; const stops = [...el.querySelectorAll('button, [tabindex="0"]')].filter((b) => b.offsetParent); const edge = e.shiftKey ? stops[0] : stops.at(-1); if (document.activeElement === edge) { e.preventDefault(); (e.shiftKey ? stops.at(-1) : stops[0])?.focus(); }
    });
    // The place has depth: what is near moves a little more than what is far, after the hand.
    const sway = () => { lean.frame = 0; if (!opened) return; lean.x += (lean.to[0] - lean.x) * 0.09; lean.y += (lean.to[1] - lean.y) * 0.09; far.style.transform = `translate(${(lean.x * -5).toFixed(2)}px, ${(lean.y * -2).toFixed(2)}px)`; swirl.style.translate = `calc(-50% + ${(lean.x * -5).toFixed(2)}px) calc(-50% + ${(lean.y * -2).toFixed(2)}px)`; folks.style.transform = `translate(${(lean.x * -11).toFixed(2)}px, ${(lean.y * -3).toFixed(2)}px)`; near.style.transform = `translate(${(lean.x * -22).toFixed(2)}px, ${(lean.y * -5).toFixed(2)}px)`; if (Math.abs(lean.to[0] - lean.x) + Math.abs(lean.to[1] - lean.y) > 0.01) lean.frame = requestAnimationFrame(sway); };
    el.addEventListener('pointermove', (e) => { if (e.pointerType !== 'mouse' || lite() || calm()) return; const box = el.getBoundingClientRect(); lean.to = [((e.clientX - box.left) / box.width) * 2 - 1, ((e.clientY - box.top) / box.height) * 2 - 1]; lean.frame ||= requestAnimationFrame(sway); });
    ['pointerdown', 'wheel'].forEach((type) => el.addEventListener(type, (e) => e.stopPropagation(), { passive: true }));
    const sizes = new ResizeObserver(() => { if (opened) fit(); }); sizes.observe(el);
    return {
        el, open, close, get opened() { return opened; },
        /** Nothing of what lies under it can be seen. */
        get covers() { return Boolean(opened) && settled; },
        /** Fresh standings, or another light. */
        renew() { if (!opened) return; tell(); const now = air(); if (lightKey !== `${now.season}|${now.light}|${now.soft}`) paint(opened); },
        destroy() { sizes.disconnect(); cancelAnimationFrame(lean.frame); clearTimeout(timer); el.remove(); }
    };
}
