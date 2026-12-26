// features/heroForge/forge.js: the Living Heroes Forge window. It knows nothing of Firebase: features/avatar.js
// passes `save`, `old`, `remove` and `portraits`, so the same window opens in living-heroes-preview.html.
import '../../styles/desk.css';
import '../../styles/hero_room.css';
import '../../styles/hero_forge.css';
import { popIn, popAway } from '../../ui/windowMotion.js';
import '../heroArt/element.js';
import { heroPicture } from '../heroArt/element.js';
import { heroBook, heroFile } from '../heroArt/files.js';
import { cheerFor, hushHero, mirrorSeal } from '../heroArt/voice.js';
import { KINDS, PRESETS, presetById, sceneOf } from '../heroArt/catalogue.mjs';
import { choose, createHistory, dressSteps, heroWords, itemsFor, recolour, reroll, shelvesFor, surprise, tabOf, tabsFor, tryOn, undressed } from './forgeCore.mjs';
import { lightRoom } from './forgeRoom.mjs';
import { createPreviews } from './forgePreviews.js';
import { CLASS_FRAME, forgeHtml, mirrorHtml, potsHtml, railHtml, roomHeadHtml, say, shelfHtml, slotOf, speak } from './forgeView.mjs';
import { morphInto } from '../../utils/domMorph.mjs';
import { detectLowPowerTier } from '../../utils/devicePerformance.mjs';

let sheetsReady = null; let open = null;
/** The small pictures of every shelf, ready before the window opens. */
export function forgeSheets() {
    sheetsReady ||= fetch(heroBook()).then((r) => { if (!r.ok) throw new Error('hero book'); return r.json(); }).then((book) => {
        const sheets = { ready: { url: heroFile('thumbs-ready'), names: PRESETS.map((p) => p.id), cols: 10 }, kind: { url: heroFile('thumbs-kind'), names: Object.keys(KINDS), cols: 10 }, file: heroFile, scene: (id, hero) => heroFile(sceneOf({ scene: id, house: hero.house })) };
        for (const [slot, names] of Object.entries(book.thumbs)) sheets[slot] = { url: heroFile(`thumbs-${slot}`), names }; return { book, sheets };
    }).catch((e) => { sheetsReady = null; throw e; });
    return sheetsReady;
}
/** What the hero does when something new is put on. A new face stays still, so that the feeling can be seen. */
const ANSWER = { ready: 'wave', looks: 'hop', kind: 'wow', trait: 'giggle', mane: 'proud', wings: 'proud', dress: 'hop', tail: 'dance', mark: 'giggle', hair: 'nod', hairMix: 'nod', beard: 'nod', face: 'nod', outfit: 'hop', fin: 'hop', pattern: 'hop', hat: 'nod', prop: 'hop', back: 'proud', guild: 'proud', charm: 'nod', relic: 'wow', scene: 'wow', magic: 'cheer', aura: 'proud', power: 'power' };
const TRICKS = ['power', 'wave', 'look', 'giggle', 'wink', 'stare', 'dance', 'cheer', 'spin', 'huff>vow', 'tease>wink', 'proud', 'shy', 'wink', 'hop'];
const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const asBase64 = (blob) => new Promise((ok, no) => { const r = new FileReader(); r.onload = () => ok(r.result); r.onerror = () => no(r.error); r.readAsDataURL(blob); });

/**
 * `mirror` turns the window into the Mirror of Many Faces (mirrorAtHome.js): { words, before: { avatar, hero } }.
 * Then `save(hero)` answers { hero } or throws an error whose `reason` is 'changed' (with `before`) or 'no-mirror',
 * and `changed(hero)` hears every choice, so the family can leave and come back.
 * `standing` = { heroClass, heroLevel, guildId } from the school's records; `owned` = ids of the child's legendary treasures;
 * `wardrobe` = what they bought for their hero in the Mystic Market (functions/livingHero/boutique.mjs).
 * @param {{ name:string, hero?:object|null, standing?:object, owned?:string[], wardrobe?:string[], save:(hero:object, imageDataUrl:string)=>Promise<void>, old?:()=>Promise<void>, remove?:()=>void, portraits?:()=>void, closed?:()=>void }} o
 */
export async function openHeroForge(o) {
    if (open) return; const { book, sheets } = await forgeSheets(); if (open) return; const mirror = o.mirror || null; speak(mirror?.words);
    const steps = createHistory(o.hero || surprise(), 60, o.standing || null); const more = { owned: o.owned, wardrobe: o.wardrobe }; let peek = true; let shelf = 'ready'; let tab = 'ready'; let group = presetById(steps.now.preset).group; let pot = ''; let trick = 0; let busy = false; let dirty = false; const asked = document.activeElement;
    const root = document.createElement('div'); root.id = 'hero-forge-modal'; root.className = 'hfg-veil dk-veil'; root.setAttribute('role', 'dialog'); root.setAttribute('aria-modal', 'true'); root.setAttribute('aria-labelledby', 'hfg-title');
    root.innerHTML = forgeHtml({ name: o.name, words: heroWords(steps.now), canOld: Boolean(o.old), canRemove: Boolean(o.remove), portraits: Boolean(o.portraits), mirror: Boolean(mirror) }); if (mirror) root.classList.add('hfg-veil--mirror'); document.body.append(root); open = root;
    const $ = (s) => root.querySelector(s); const hero = $('living-hero'); if (detectLowPowerTier()) hero.classList.add('lh--lite'); const rail = $('.hfg-rail'); const room = $('.hfg-shelf'); const act = (n) => root.querySelector(`[data-hf-act="${n}"]`); const bubble = (text) => { $('.hfg-bubble').textContent = text; };
    const previews = createPreviews((slot, url) => { const img = room.querySelector(`[data-hf-live="${CSS.escape(slot)}"]`); if (img) { img.src = url; img.parentElement.classList.add('is-there'); } });

    /** Which small pictures of this hero the open tab needs, the ones in view first. */
    function wanted(h) {
        if (tab === 'dress') return [...dressSteps(h).map((s) => ({ slot: slotOf(tab, String(s.step)), hero: { ...h, dress: undefined, step: s.step }, frame: 'body', bare: true })), { slot: slotOf(tab, 'own'), hero: tryOn(h, tab, 'own'), frame: 'body', bare: true }]; const T = tabOf(tab); const list = itemsFor(h, tab, more); const body = shelf === 'kind' ? undressed(h) : h;
        if (T.live) return list.map((x) => ({ slot: slotOf(tab, x.id), hero: tryOn(body, tab, x.id), frame: T.live === 'aura' ? 'whole' : T.live, bare: Boolean(T.plain) || !['aura', 'whole'].includes(T.live) }));
        if (tab === 'magic') return list.map((x) => ({ slot: slotOf(tab, x.id), hero: { ...h, magic: 'none', aura: 'none' }, frame: 'whole', bare: false }));
        return list.filter((x) => x.id === 'class' || x.live).map((x) => ({ slot: slotOf(tab, x.id), hero: tryOn(h, tab, x.id), frame: x.live || CLASS_FRAME[tab], bare: true }));
    }
    function inView(list) { const box = room.getBoundingClientRect(); const near = (w) => { const r = room.querySelector(`[data-hf-live="${CSS.escape(w.slot)}"]`)?.getBoundingClientRect(); return r && r.bottom > box.top && r.top < box.bottom ? 0 : 1; }; const seen = new Map(list.map((w) => [w, near(w)])); return [...list].sort((a, b) => seen.get(a) - seen.get(b)); }
    function show({ top = false } = {}) {
        const h = steps.now; if (!shelvesFor(h, more).some((s) => s.id === shelf)) { shelf = 'kind'; tab = 'kind'; } const tabs = tabsFor(h, shelf, more); if (!tabs.includes(tab)) [tab] = tabs;
        // On the Body shelf an animal stands without its clothes, so that tummy, marks and tail can be seen.
        const plain = undressed(h); const veiled = shelf === 'kind' && plain !== h; const peekBtn = act('peek'); peekBtn.hidden = !veiled; if (veiled) { peekBtn.setAttribute('aria-pressed', String(peek)); peekBtn.querySelector('span').textContent = say(peek ? 'Show clothes' : 'Hide clothes'); }
        hero.hero = veiled && peek ? plain : h; lightRoom($('.hfr-light'), heroFile(sceneOf(h))); morphInto(rail, railHtml(h, shelf, more)); morphInto($('.hfg-room__head'), roomHeadHtml(h, shelf, tab, more)); morphInto(room, shelfHtml(h, tab, sheets, { ...more, group, urlOf: previews.urlOf })); room.dataset.tab = tab; room.setAttribute('aria-labelledby', `hfg-tab-${shelf}`); morphInto($('.hfg-pots'), potsHtml(h, tab, pot, book));
        $('.hfg-words-now').textContent = heroWords(h); act('undo').disabled = !steps.canBack; act('redo').disabled = !steps.canForward;
        if (top) { room.scrollTop = 0; room.querySelector('.hfg-card[aria-pressed="true"]')?.scrollIntoView({ block: 'nearest' }); }
        const list = wanted(h); if (list.length) void previews.want(inView(list)); else previews.stop();
    }
    /** A ring of light for a new thing: transform and opacity only. */
    function spark() { if (calm()) return; const el = $('.hfg-spark'); el.getAnimations().forEach((a) => a.cancel()); el.animate([{ opacity: 0, transform: 'scale(.35)' }, { opacity: 0.95, transform: 'scale(.8)', offset: 0.35 }, { opacity: 0, transform: 'scale(1.25)' }], { duration: 620, easing: 'ease-out' }); }
    /** The wave on the voice that is speaking moves while it speaks. */
    function talk() { clearTimeout(talk.end); room.querySelector('.is-talking')?.classList.remove('is-talking'); const card = room.querySelector('.hfv[aria-pressed="true"]'); if (!card) return; card.classList.add('is-talking'); talk.end = setTimeout(() => card.classList.remove('is-talking'), 2600); }
    function put(next, answer) {
        if (!steps.push(next)) {
            if (answer === 'power') hero.play('power');
            if (answer === 'voice') { bubble(''); cheerFor(steps.now, { say: bubble }); hero.play('cheer'); talk(); }
            return;
        }
        dirty = true; const h = steps.now; o.changed?.(h); group = answer === 'ready' ? group : presetById(h.preset).group; show(); if (!answer) return;
        if (answer === 'voice') { bubble(''); cheerFor(h, { preview: Boolean(h.voice), say: bubble }); hero.play('wave'); talk(); return; } spark(); const play = ANSWER[answer]; if (play) hero.ready?.then(() => hero.play(play));
    }
    async function close(ask = true) {
        if (busy) return;
        if (ask && dirty && !mirror) { const { askConfirm } = await import('../../ui/modals/base.js'); if (!await askConfirm({ title: 'Leave without saving?', message: 'This hero is not saved yet.', confirmText: 'Leave', cancelText: 'Keep making' })) return; }
        removeEventListener('keydown', keys, true); hushHero(); previews.end(); root.classList.add('is-leaving'); open = null; setTimeout(() => root.remove(), 200); asked?.focus?.({ preventScroll: true }); o.closed?.();
    }
    /** The Mirror: old and new side by side, then one save. Nothing is spent before the second button. */
    async function look() {
        const h = steps.now; const box = document.createElement('div'); box.innerHTML = mirrorHtml(Boolean(mirror.before.avatar || mirror.before.hero)); const sheet = box.firstElementChild; root.querySelector('.dk-win').inert = true; root.append(sheet); popIn(sheet); sheet.querySelector('h3').focus({ preventScroll: true });
        const urls = []; const show = async (side, pic, frame) => { const url = typeof pic === 'string' ? pic : URL.createObjectURL(await heroPicture(pic, frame === 'whole' ? 640 : 256, { frame })); if (typeof pic !== 'string') urls.push(url); const img = sheet.querySelector(`.${side} [${frame === 'whole' ? 'data-hf-big' : 'data-hf-coin'}]`); if (img) img.src = url; };
        const before = (b) => { const small = sheet.querySelector('.is-before [data-hf-coin]'); small.hidden = !b.avatar; if (b.avatar) void show('is-before', b.avatar, 'bust'); if (b.hero || b.avatar) void show('is-before', b.hero || b.avatar, 'whole'); }; before(mirror.before); void show('is-new', h, 'whole'); void show('is-new', h, 'bust');
        const away = () => { popAway(sheet); urls.forEach((u) => URL.revokeObjectURL(u)); root.querySelector('.dk-win').inert = false; act('save').focus({ preventScroll: true }); }; const news = sheet.querySelector('.hfg-mirror__news'); const use = sheet.querySelector('[data-hf-act="use-mirror"]'); const keep = sheet.querySelector('[data-hf-act="keep-editing"]');
        look.away = away; keep.onclick = () => { if (!busy) away(); };
        use.onclick = async () => {
            if (busy) return; busy = true; use.disabled = keep.disabled = true; const word = use.querySelector('span'); const was = word.textContent; word.textContent = say('Saving…'); news.textContent = '';
            try {
                const saved = await o.save(h); hero.hero = saved.hero || h; void show('is-new', saved.hero || h, 'whole'); look.away = null; busy = false; dirty = false; sheet.classList.add('is-done'); sheet.querySelector('h3').textContent = say('Your hero is ready!'); sheet.querySelector('#hfg-mirror-text').textContent = say('Your class will see your new hero too.'); use.remove(); keep.disabled = false; keep.className = 'dk-btn dk-btn--gold'; keep.textContent = say('Lovely!'); keep.onclick = () => close(false); keep.focus({ preventScroll: true }); mirrorSeal();
            } catch (error) {
                busy = false; use.disabled = keep.disabled = false; word.textContent = was; if (error.reason === 'changed') { mirror.before = error.before; before(error.before); news.textContent = say('Your hero was changed at school. Look again: do you still want the new one?'); } else if (error.reason === 'no-mirror') { news.textContent = say('This Mirror has already been used.'); use.disabled = true; } else news.textContent = say('It was not saved. Your Mirror is still yours. Please try again.');
            }
        };
    }
    async function save() {
        if (busy) return; if (mirror) { await look(); return; } busy = true; const b = act('save'); const text = b.querySelector('span'); const before = text.innerHTML; b.classList.add('is-saving'); b.setAttribute('aria-busy', 'true'); text.textContent = 'Saving…'; const h = steps.now;
        try { await o.save(h, await asBase64(await heroPicture(h, 512))); dirty = false; root.classList.add('is-saved'); text.textContent = 'Saved!'; hero.play('power'); cheerFor(h); await new Promise((ok) => { setTimeout(ok, matchMedia('(prefers-reduced-motion: reduce)').matches ? 700 : 1900); }); busy = false; close(false); } catch (error) { busy = false; text.innerHTML = before; o.failed?.(error); } finally { b.classList.remove('is-saving'); b.removeAttribute('aria-busy'); }
    }
    function press(e) {
        const b = e.target.closest('button'); if (!b || busy) return; const d = b.dataset;
        if (d.hfShelf) { if (shelf !== d.hfShelf) [tab] = tabsFor(steps.now, d.hfShelf, more); shelf = d.hfShelf; pot = ''; show({ top: true }); b.scrollIntoView({ block: 'nearest', inline: 'nearest' }); }
        else if (d.hfTab) { tab = d.hfTab; pot = ''; show({ top: true }); b.scrollIntoView({ block: 'nearest', inline: 'nearest' }); }
        else if (d.hfGroup) { group = d.hfGroup; show(); room.scrollTop = 0; }
        else if (d.hfKey) put(choose(steps.now, d.hfKey, d.hfValue), d.hfKey);
        else if (d.hfPot) { pot = d.hfPot; show(); }
        else if (d.hfPaint) put(recolour(steps.now, d.hfField, d.hfPaint));
        else if (d.hfAct === 'peek') { peek = !peek; show(); }
        else if (d.hfAct === 'again') { put(reroll(steps.now, tab, Math.random, more), tab); if (tab === 'ready') { group = presetById(steps.now.preset).group; show({ top: true }); } }
        else if (d.hfAct === 'surprise') { put(surprise(Math.random, steps.now), 'kind'); show({ top: true }); }
        else if (d.hfAct === 'undo') { steps.back(); o.changed?.(steps.now); show(); } else if (d.hfAct === 'redo') { steps.forward(); o.changed?.(steps.now); show(); }
        else if (d.hfAct === 'reset') { put(mirror.before.hero || surprise(Math.random, steps.now), 'kind'); show({ top: true }); }
        else if (d.hfAct === 'perform') { const t = TRICKS[trick++ % TRICKS.length]; hero.play(t); if (t === 'power' || t === 'cheer') { bubble(''); cheerFor(steps.now, { say: bubble }); } }
        else if (d.hfAct === 'save') save(); else if (d.hfAct === 'close') close();
        else if (d.hfAct === 'portraits') close().then(() => { if (!open) o.portraits(); });
        else if (d.hfAct === 'old') { busy = true; b.disabled = true; o.old().then(() => { busy = false; close(false); }, (error) => { busy = false; b.disabled = false; o.failed?.(error); }); }
        else if (d.hfAct === 'remove') o.remove(() => close(false));
    }
    function keys(e) {
        if (!root.contains(document.activeElement) && document.activeElement !== document.body) return;
        if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); if (look.away && root.querySelector('.hfg-mirror')) { if (!busy) look.away(); } else close(!root.querySelector('.hfg-mirror.is-done')); return; }
        if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') { e.preventDefault(); if (e.shiftKey) steps.forward(); else steps.back(); o.changed?.(steps.now); show(); return; }
        const tab = e.target.closest?.('.hfg-tab'); const way = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 }[e.key]; if (tab && way) { e.preventDefault(); const all = [...rail.querySelectorAll('.hfg-tab')]; const next = all[(all.indexOf(tab) + way + all.length) % all.length]; next.focus(); next.click(); }
        if (e.key === 'Tab') { const all = [...(root.querySelector('.hfg-mirror') || root).querySelectorAll('button:not(:disabled)')].filter((x) => x.tabIndex >= 0 && x.offsetParent); const edge = e.shiftKey ? all[0] : all.at(-1); if (document.activeElement === edge) { e.preventDefault(); (e.shiftKey ? all.at(-1) : all[0]).focus(); } }
    }
    root.addEventListener('click', press); addEventListener('keydown', keys, true);
    if (matchMedia('(hover: hover)').matches) root.addEventListener('pointermove', (e) => { const r = hero.getBoundingClientRect(); hero.lookAt((e.clientX - r.x - r.width / 2) / (r.width * 1.4), (e.clientY - r.y - r.height * 0.45) / (r.height * 1.4)); }, { passive: true });
    show({ top: true }); hero.addEventListener('hero-shown', () => hero.play('wave'), { once: true }); act('save').focus({ preventScroll: true, focusVisible: false });
}
