// features/heroForge/classForge.js: the Class Forge. Every child of a class is dealt a different hero at once;
// press a child to deal that one again, then save them all. Children who have a portrait are left alone
// unless the teacher picks them. Knows nothing of Firebase: features/avatar.js passes `save`.
import '../../styles/desk.css';
import '../../styles/hero_forge.css';
import '../../styles/hero_room.css';
import '../../styles/class_forge.css';
import { lightRoom, roomLightHtml, roomTopHtml } from './forgeRoom.mjs';
import { heroPicture } from '../heroArt/element.js';
import { heroFile } from '../heroArt/files.js';
import { escapeHtml } from '../../utils/html.mjs';
import { normalizeHero, withStanding } from '../heroArt/recipe.mjs';
import { dealHeroes, fitting, heroWords, surprise } from './forgeCore.mjs';
import { ICONS } from './forgeView.mjs';

let open = null;
/** A dealt hero in the clothes of the child's own class and level. */
const wear = (kid, hero) => normalizeHero(withStanding(fitting(hero, kid), kid.standing || {}));
const asBase64 = (blob) => new Promise((ok, no) => { const r = new FileReader(); r.onload = () => ok(r.result); r.onerror = () => no(r.error); r.readAsDataURL(blob); });
/**
 * @param {{ className:string, students:{id:string,name:string,avatar?:string,standing?:object,stars?:number,kept?:object|null}[], save:(id:string,hero:object,picture:string)=>Promise<void>, edit?:(id:string)=>void, closed?:(saved:number)=>void }} o
 */
export function openClassForge(o) {
    if (open) return; const asked = document.activeElement; const deal = () => dealHeroes(o.students.length, Math.random, o.students); const heroes = deal();
    const kids = o.students.map((s, i) => ({ ...s, hero: wear(s, heroes[i]), on: !s.avatar, state: '', url: '', turn: 0 })); let busy = false; let saved = 0; let line = Promise.resolve();
    const root = document.createElement('div'); root.id = 'hero-forge-modal'; root.className = 'hfg-veil dk-veil'; root.setAttribute('role', 'dialog'); root.setAttribute('aria-modal', 'true'); root.setAttribute('aria-labelledby', 'cfg-title');
    root.innerHTML = `<div class="dk-win hfr cfg-win pop-in">${roomLightHtml()}${roomTopHtml({ id: 'cfg-title', title: `Heroes for ${escapeHtml(o.className)}`, sub: 'Press a child for another hero', close: '<button type="button" class="dk-win__close" data-cf="close" aria-label="Close">&times;</button>' })}
        <div class="dk-win__body cfg-body"><div class="cfg-grid">${kids.map((k, i) => `<article class="cfg-kid" data-i="${i}"><button type="button" class="cfg-face" data-cf="deal" aria-label="Another hero for ${escapeHtml(k.name)}"><img alt=""><span class="cfg-again">${ICONS.dice}</span></button><h3>${escapeHtml(k.name)}</h3><p class="cfg-what"></p>${k.avatar ? '<button type="button" class="dk-pick cfg-take" data-cf="take"></button>' : ''}</article>`).join('')}</div></div>
        <footer class="dk-win__foot"><p class="cfg-count" aria-live="polite"></p><button type="button" class="dk-btn dk-btn--quiet" data-cf="all">${ICONS.dice}Deal again</button><button type="button" class="dk-btn dk-btn--gold" data-cf="save">${ICONS.star}<span></span></button></footer></div>`;
    document.body.append(root); lightRoom(root.querySelector('.hfr-light'), heroFile('scene-dawn')); open = root; const card = (i) => root.querySelector(`[data-i="${i}"]`); const chosen = () => kids.filter((k) => k.on && k.state !== 'saved');

    /** Portraits are painted one after the other, so the window never waits. */
    function paint(i) {
        const k = kids[i]; const el = card(i); const img = el.querySelector('img'); const turn = ++k.turn; el.classList.toggle('is-kept', !k.on);
        el.querySelector('.cfg-what').textContent = k.state === 'saved' ? 'Saved' : k.on ? heroWords(k.hero) : 'Keeps their portrait'; const take = el.querySelector('.cfg-take'); if (take) take.textContent = k.on ? 'Keep the old one' : 'Give a hero';
        if (!k.on) { img.src = k.avatar; el.classList.add('is-ready'); return; }
        el.classList.remove('is-ready'); line = line.then(async () => { if (turn !== k.turn || !open) return; const url = URL.createObjectURL(await heroPicture(k.hero, 256)); if (turn !== k.turn || !open) { URL.revokeObjectURL(url); return; } if (k.url) URL.revokeObjectURL(k.url); k.url = url; img.src = url; el.classList.add('is-ready'); }).catch((e) => console.warn('hero portrait', e));
    }
    function count() { const n = chosen().length; root.querySelector('.cfg-count').textContent = n ? '' : 'Every child has a portrait.'; const b = root.querySelector('[data-cf="save"]'); b.disabled = !n || busy; b.querySelector('span').textContent = busy ? `Saving… ${saved} of ${saved + n}` : !n && saved ? 'All saved!' : `Save ${n} hero${n === 1 ? '' : 'es'}`; root.querySelector('[data-cf="all"]').disabled = !n || busy; }
    function close() { if (busy) return; removeEventListener('keydown', keys, true); kids.forEach((k) => k.url && URL.revokeObjectURL(k.url)); open = null; root.classList.add('is-leaving'); setTimeout(() => root.remove(), 200); asked?.focus?.({ preventScroll: true }); o.closed?.(saved); }
    async function save() {
        busy = true; count(); root.classList.add('is-busy'); let failed = 0; const list = chosen();
        // Two at a time: quick enough for thirty children, gentle on a school line.
        const work = async () => { for (let k = list.shift(); k; k = list.shift()) { const i = kids.indexOf(k); try { await o.save(k.id, k.hero, await asBase64(await heroPicture(k.hero, 512))); k.state = 'saved'; saved++; card(i).classList.add('is-saved'); card(i).querySelector('.cfg-what').textContent = 'Saved'; } catch (error) { failed++; console.error('Hero not saved:', error); card(i).querySelector('.cfg-what').textContent = 'Not saved'; } count(); } };
        await Promise.all([work(), work()]); busy = false; root.classList.remove('is-busy'); count(); if (failed) root.querySelector('.cfg-count').textContent = `${failed} could not be saved. Press Save to try again.`; else setTimeout(close, 700);
    }
    root.addEventListener('click', (e) => {
        const b = e.target.closest('[data-cf]'); if (!b || busy) return; const i = Number(b.closest('[data-i]')?.dataset.i); const k = kids[i]; const what = b.dataset.cf;
        if (what === 'close') close(); else if (what === 'save') void save(); else if (what === 'all') { const fresh = deal(); kids.forEach((x, j) => { if (x.on && x.state !== 'saved') { x.hero = wear(x, fresh[j]); paint(j); } }); }
        else if (k.state === 'saved') return; else if (what === 'take') { k.on = !k.on; paint(i); count(); } else { if (k.on) k.hero = wear(k, surprise(Math.random, k.hero, k)); k.on = true; paint(i); count(); }
    });
    function keys(e) { if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); close(); } if (e.key === 'Tab') { const all = [...root.querySelectorAll('button:not(:disabled)')]; const edge = e.shiftKey ? all[0] : all.at(-1); if (document.activeElement === edge || !root.contains(document.activeElement)) { e.preventDefault(); (e.shiftKey ? all.at(-1) : all[0]).focus(); } } }
    addEventListener('keydown', keys, true); kids.forEach((_, i) => paint(i)); count(); root.querySelector('[data-cf="all"]').focus({ preventScroll: true, focusVisible: false });
}
