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
import { KINDS, PRESETS, sceneOf } from '../heroArt/catalogue.mjs';
import { choose, createHistory, dressSteps, heroWords, recolour, reroll, shelfCards, SHELVES, shelvesFor, surprise, tabOf, tabsFor, tryOn, undressed } from './forgeCore.mjs';
import { lightRoom } from './forgeRoom.mjs';
import { createPreviews } from './forgePreviews.js';
import { askHtml, CLASS_FRAME, forgeHtml, mirrorHtml, potsHtml, railHtml, roadHtml, roomHeadHtml, sayWith, shelfHtml, slotOf, starLineHtml } from './forgeView.mjs';
import { afterChoice, asSlate, firstHero, isOpen, stepAfter, STEPS, stepsOf } from './slate.mjs';
import { createLumi } from './lumiMaker.js';
import { KEEP_WORDS } from './keepWords.mjs';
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
const ANSWER = { ready: 'wave', looks: 'hop', kind: 'wow', trait: 'giggle', mane: 'proud', wings: 'proud', dress: 'hop', tail: 'dance', mark: 'giggle', hair: 'nod', hairMix: 'nod', beard: 'nod', face: 'nod', outfit: 'hop', fin: 'hop', pattern: 'hop', hat: 'nod', prop: 'hop', back: 'proud', guild: 'proud', charm: 'nod', relic: 'wow', globe: 'wow', locket: 'nod', shield: 'proud', scene: 'wow', magic: 'cheer', aura: 'proud', power: 'power' };
const TRICKS = ['power', 'wave', 'look', 'giggle', 'wink', 'stare', 'dance', 'cheer', 'spin', 'huff>vow', 'tease>wink', 'proud', 'shy', 'wink', 'hop'];
const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const asBase64 = (blob) => new Promise((ok, no) => { const r = new FileReader(); r.onload = () => ok(r.result); r.onerror = () => no(r.error); r.readAsDataURL(blob); });

/**
 * `mirror` turns the window into the Mirror of Many Faces (mirrorAtHome.js): { words, before: { avatar, hero } }.
 * Then `save(hero)` answers { hero } or throws an error whose `reason` is 'changed' (with `before`) or 'no-mirror',
 * and `changed(hero)` hears every choice, so the family can leave and come back.
 * `standing` = { heroClass, heroLevel, guildId } from the school's records; `owned` = ids of the child's legendary treasures;
 * `wardrobe` = what they bought for their hero in the Mystic Market (functions/livingHero/boutique.mjs).
 * `treasures` = what they bought there to keep (treasuresOf in functions/livingHero/treasures.mjs): it lies in a globe, a locket or a shield;
 * `stars` = the stars of this school year (left out: every chest of the Star Road is open); `kept` = the hero saved last, whose things stay.
 * Without a `hero` the child starts from nothing (slate.mjs); `made` = the steps already done, when a family comes back to it.
 * @param {{ name:string, made?:string[]|null, stars?:number, kept?:object|null, hero?:object|null, standing?:object, owned?:string[], wardrobe?:string[], treasures?:object[], save:(hero:object, imageDataUrl:string)=>Promise<void>, old?:()=>Promise<void>, remove?:()=>void, portraits?:()=>void, closed?:()=>void }} o
 */
export async function openHeroForge(o) {
    if (open) return; const { book, sheets } = await forgeSheets(); if (open) return; const mirror = o.mirror || null;
    const more = { owned: o.owned, wardrobe: o.wardrobe, treasures: o.treasures || [], stars: o.stars, kept: o.kept || null }; const steps = createHistory(o.hero || firstHero(), 60, o.standing || null, more); let road = false; let all = ''; let peek = true; let slate = o.hero && !o.made ? null : new Set(o.made || []); let shelf = slate ? 'kind' : 'outfit'; let tab = ''; let group = ''; let pot = ''; let trick = 0; let busy = false; let dirty = false; const asked = document.activeElement;
    const root = document.createElement('div'); root.id = 'hero-forge-modal'; root.className = 'hfg-veil dk-veil'; root.setAttribute('role', 'dialog'); root.setAttribute('aria-modal', 'true'); root.setAttribute('aria-labelledby', 'hfg-title');
    root.innerHTML = forgeHtml({ name: o.name, words: heroWords(steps.now), canOld: Boolean(o.old), canRemove: Boolean(o.remove), portraits: Boolean(o.portraits), mirror: Boolean(mirror) }); if (mirror) root.classList.add('hfg-veil--mirror'); document.body.append(root); open = root;
    const $ = (s) => root.querySelector(s); const hero = $('living-hero'); if (detectLowPowerTier()) hero.classList.add('lh--lite'); const rail = $('.hfg-rail'); const room = $('.hfg-shelf'); const act = (n) => root.querySelector(`[data-hf-act="${n}"]`); const bubble = (text) => { $('.hfg-bubble').textContent = text; };
    const previews = createPreviews((slot, url) => { const img = room.querySelector(`[data-hf-live="${CSS.escape(slot)}"]`); if (img) { img.src = url; img.parentElement.classList.add('is-there'); } });

    const lumi = createLumi($('.hfg-hero'), { lite: detectLowPowerTier(), calm });
    // Every step back and forward knows how far the hero was made.
    const slates = new WeakMap(); const remember = () => slates.set(steps.now, slate); remember();
    /** Where on the stage something of the hero is: all of it, or the part that has just changed. */
    function place(part) { const s = $('.hfg-hero').getBoundingClientRect(); const r = hero.getBoundingClientRect(); const p = part || { x: 0.24, y: 0.14, width: 0.52, height: 0.76 }; return { x: r.x - s.x + p.x * r.width, y: r.y - s.y + p.y * r.height, width: p.width * r.width, height: p.height * r.height }; }
    /** All made: the sun comes up, the hero stands there, and the other shelves slide in after the ones in `had`. */
    function celebrate(had) { lumi.celebrate(place()); mirrorSeal(); hero.ready?.then(() => hero.play('cheer')); if (!calm()) [...rail.children].filter((b) => !had.has(b.id)).forEach((b, i) => b.animate([{ opacity: 0, transform: 'translateX(-1.4rem) scale(.8)' }, { opacity: 1, transform: 'none' }], { duration: 420, delay: 160 + i * 110, easing: 'cubic-bezier(.3, 1.5, .5, 1)', fill: 'backwards' })); }
    const onRail = () => new Set([...rail.children].map((b) => b.id));
    function finish() { slate = null; remember(); shelf = 'gear'; tab = ''; pot = ''; const had = onRail(); o.changed?.(steps.now, null); dirty = true; show({ top: true }); act('save').focus({ preventScroll: true }); celebrate(had); }
    /** The big button of a new hero: on to the next step. What was not chosen, Lumi makes. */
    function onward() {
        if (!slate) return;
        const own = STEPS.includes(shelf) && !slate.has(shelf); const next = stepAfter(steps.now, slate, shelf, more); if (own) { slate = new Set([...slate, shelf]); remember(); dirty = true; } if (!next) { finish(); return; }
        shelf = next; tab = ''; pot = ''; o.changed?.(steps.now, [...slate]); show({ top: true }); if (own) void hero.ready?.then(() => lumi.dust(place(hero.changed)));
    }
    function goBack(way) { steps[way](); if (slates.has(steps.now)) slate = slates.get(steps.now); if (slate && ![...STEPS, 'ready'].includes(shelf)) { shelf = 'kind'; tab = ''; } o.changed?.(steps.now, slate && [...slate]); show(); }
    /** Which small pictures of this hero the open tab needs, the ones in view first. */
    function wanted(h) {
        if (road) return [];
        if (tab === 'dress') return [...dressSteps(h).map((s) => ({ slot: slotOf(tab, String(s.step)), hero: { ...h, dress: undefined, step: s.step }, frame: 'body', bare: true })), { slot: slotOf(tab, 'own'), hero: tryOn(h, tab, 'own'), frame: 'body', bare: true }]; const T = tabOf(tab); const cards = shelfCards(h, tab, { ...more, group, all: all === tab, slate: Boolean(slate), fresh: isOpen(slate, shelf) }); const list = [...cards.open, ...cards.shut]; const body = shelf === 'kind' ? undressed(h) : h;
        if (T.live) return list.map((x) => ({ slot: slotOf(tab, x.id), hero: tryOn(body, tab, x.id), frame: T.live === 'aura' ? 'whole' : T.live, bare: Boolean(T.plain) || !['aura', 'whole'].includes(T.live) }));
        if (tab === 'magic') return list.map((x) => ({ slot: slotOf(tab, x.id), hero: { ...h, magic: 'none', aura: 'none' }, frame: 'whole', bare: false }));
        return list.filter((x) => x.id === 'class' || x.live).map((x) => ({ slot: slotOf(tab, x.id), hero: tryOn(h, tab, x.id), frame: x.live || CLASS_FRAME[tab], bare: true }));
    }
    function inView(list) { const box = room.getBoundingClientRect(); const near = (w) => { const r = room.querySelector(`[data-hf-live="${CSS.escape(w.slot)}"]`)?.getBoundingClientRect(); return r && r.bottom > box.top && r.top < box.bottom ? 0 : 1; }; const seen = new Map(list.map((w) => [w, near(w)])); return [...list].sort((a, b) => seen.get(a) - seen.get(b)); }
    function show({ top = false } = {}) {
        const fresh = isOpen(slate, shelf); const h = slate ? asSlate(steps.now, slate) : steps.now; const tried = slate ? asSlate(steps.now, new Set([...slate, shelf])) : h; if (!shelvesFor(h, more).some((s) => s.id === shelf)) { shelf = 'kind'; tab = 'kind'; } const tabs = tabsFor(h, shelf, { ...more, slate: Boolean(slate) }); if (!tabs.includes(tab)) [tab] = tabs;
        // On the Body shelf an animal stands without its clothes, so that tummy, marks and tail can be seen.
        const plain = undressed(h); const veiled = shelf === 'kind' && plain !== h; const peekBtn = act('peek'); const naked = Boolean(slate) && !slate.has('outfit'); peekBtn.hidden = !veiled || naked; if (veiled) { peekBtn.setAttribute('aria-pressed', String(peek)); peekBtn.querySelector('span').textContent = peek ? 'Show clothes' : 'Hide clothes'; }
        hero.toggleAttribute('asleep', Boolean(slate) && !slate.has('face')); hero.hero = veiled && (peek || naked) ? plain : h; lightRoom($('.hfr-light'), heroFile(sceneOf(h))); morphInto(rail, railHtml(h, shelf, more, slate && stepsOf(h, more), slate)); morphInto($('.hfg-room__head'), roomHeadHtml(h, shelf, tab, { ...more, slate: Boolean(slate) })); morphInto($('.hfg-starline'), slate ? askHtml(shelf) : starLineHtml(more, road)); morphInto(room, road ? roadHtml(more, sheets) : shelfHtml(tried, tab, sheets, { ...more, group, fresh, slate: Boolean(slate), all: all === tab, urlOf: previews.urlOf })); room.dataset.tab = tab; room.setAttribute('aria-labelledby', `hfg-tab-${shelf}`); morphInto($('.hfg-pots'), road ? '' : potsHtml(tried, tab, pot, book)); room.dataset.road = road ? '1' : '';
        $('.hfg-words-now').textContent = slate ? 'A new hero' : heroWords(h); act('save').hidden = Boolean(slate); act('next').hidden = !slate; if (slate) { const next = stepAfter(h, slate, shelf, more); act('next').querySelector('span').textContent = next ? sayWith('Next: {step}', { step: SHELVES.find((s) => s.id === next).name }) : 'My hero is ready!'; } act('undo').disabled = !steps.canBack; act('redo').disabled = !steps.canForward;
        if (top) { room.scrollTop = 0; room.querySelector(road ? '.hfg-chest.is-next' : '.hfg-card[aria-pressed="true"]')?.scrollIntoView({ block: 'nearest' }); }
        const list = wanted(tried); if (list.length) void previews.want(inView(list)); else previews.stop();
    }
    /** A press on something in a closed chest: how many stars are still missing. */
    function waits(b) { const n = Number(b.dataset.hfWaits); const left = Math.ceil(n - o.stars); clearTimeout(waits.end); const line = sayWith(left === 1 ? 'It opens at {n} stars. Only 1 more!' : 'It opens at {n} stars. {left} more to go!', { n, left }); bubble(line); waits.end = setTimeout(() => { if ($('.hfg-bubble').textContent === line) bubble(''); }, 3200); hero.play('wow'); }
    /** The wave on the voice that is speaking moves while it speaks. */
    function talk() { clearTimeout(talk.end); room.querySelector('.is-talking')?.classList.remove('is-talking'); const card = room.querySelector('.hfv[aria-pressed="true"]'); if (!card) return; card.classList.add('is-talking'); talk.end = setTimeout(() => card.classList.remove('is-talking'), 2600); }
    /** Puts a choice on the hero. A new hero is made the moment it gets its clothes; a ready hero or a surprise only fills the steps before them. */
    function put(next, answer, whole = false) {
        const done = slate && afterChoice(slate, shelf, answer, whole); const newly = Boolean(slate) && (!done || done.size > slate.size); if (!steps.push(next) && !newly) {
            if (answer === 'power') hero.play('power');
            if (answer === 'voice') { bubble(''); cheerFor(steps.now, { say: bubble }); hero.play('cheer'); talk(); }
            return;
        }
        dirty = true; const h = steps.now; if (answer && answer !== tab) group = ''; const woke = newly && done?.has('face') && !slate.has('face'); const opens = Boolean(slate) && !done; const had = onRail(); slate = done; remember(); o.changed?.(h, slate && [...slate]); show(); if (opens) { celebrate(had); return; } void hero.ready?.then(() => { if (steps.now === h) lumi.dust(place(hero.changed)); }); if (!answer) return;
        if (answer === 'voice') { bubble(''); cheerFor(h, { preview: true, say: bubble }); hero.play('wave'); talk(); return; } const play = woke ? 'wow' : ANSWER[answer]; if (play) hero.ready?.then(() => hero.play(play));
    }
    async function close(ask = true) {
        if (busy) return;
        if (ask && dirty && !mirror) { const { askConfirm } = await import('../../ui/modals/base.js'); if (!await askConfirm({ title: 'Leave without saving?', message: 'This hero is not saved yet.', confirmText: 'Leave', cancelText: 'Keep making' })) return; }
        removeEventListener('keydown', keys, true); hushHero(); previews.end(); lumi.end(); root.classList.add('is-leaving'); open = null; setTimeout(() => root.remove(), 200); asked?.focus?.({ preventScroll: true }); o.closed?.();
    }
    /** The Mirror: old and new side by side, then one save. Nothing is spent before the second button. */
    async function look() {
        const words = mirror.words || KEEP_WORDS; const h = steps.now; const box = document.createElement('div'); box.innerHTML = mirrorHtml(Boolean(mirror.before.avatar || mirror.before.hero), words); const sheet = box.firstElementChild; root.querySelector('.dk-win').inert = true; root.append(sheet); popIn(sheet); sheet.querySelector('h3').focus({ preventScroll: true });
        const urls = []; const show = async (side, pic, frame) => { const url = typeof pic === 'string' ? pic : URL.createObjectURL(await heroPicture(pic, frame === 'whole' ? 640 : 256, { frame })); if (typeof pic !== 'string') urls.push(url); const img = sheet.querySelector(`.${side} [${frame === 'whole' ? 'data-hf-big' : 'data-hf-coin'}]`); if (img) img.src = url; };
        const before = (b) => { const small = sheet.querySelector('.is-before [data-hf-coin]'); small.hidden = !b.avatar; if (b.avatar) void show('is-before', b.avatar, 'bust'); if (b.hero || b.avatar) void show('is-before', b.hero || b.avatar, 'whole'); }; before(mirror.before); void show('is-new', h, 'whole'); void show('is-new', h, 'bust');
        const away = () => { popAway(sheet); urls.forEach((u) => URL.revokeObjectURL(u)); root.querySelector('.dk-win').inert = false; act('save').focus({ preventScroll: true }); }; const news = sheet.querySelector('.hfg-mirror__news'); const use = sheet.querySelector('[data-hf-act="use-mirror"]'); const keep = sheet.querySelector('[data-hf-act="keep-editing"]');
        look.away = away; keep.onclick = () => { if (!busy) away(); };
        use.onclick = async () => {
            if (busy) return; busy = true; use.disabled = keep.disabled = true; const word = use.querySelector('span'); const was = word.textContent; word.textContent = words.saving; news.textContent = '';
            try {
                const saved = await o.save(h); hero.hero = saved.hero || h; void show('is-new', saved.hero || h, 'whole'); look.away = null; busy = false; dirty = false; sheet.classList.add('is-done'); sheet.querySelector('h3').textContent = words.ready; sheet.querySelector('#hfg-mirror-text').textContent = words.seen; use.remove(); keep.disabled = false; keep.className = 'dk-btn dk-btn--gold'; keep.textContent = words.lovely; keep.onclick = () => close(false); keep.focus({ preventScroll: true }); mirrorSeal();
            } catch (error) {
                busy = false; use.disabled = keep.disabled = false; word.textContent = was; if (error.reason === 'changed') { mirror.before = error.before; before(error.before); news.textContent = words.changed; } else if (error.reason === 'no-mirror') { news.textContent = words.used; use.disabled = true; } else news.textContent = words.failed;
            }
        };
    }
    async function save() {
        if (busy) return; if (mirror) { await look(); return; } busy = true; const b = act('save'); const text = b.querySelector('span'); const before = text.innerHTML; b.classList.add('is-saving'); b.setAttribute('aria-busy', 'true'); text.textContent = 'Saving…'; const h = steps.now;
        try { await o.save(h, await asBase64(await heroPicture(h, 512))); dirty = false; root.classList.add('is-saved'); text.textContent = 'Saved!'; hero.play('power'); cheerFor(h); await new Promise((ok) => { setTimeout(ok, matchMedia('(prefers-reduced-motion: reduce)').matches ? 700 : 1900); }); busy = false; close(false); } catch (error) { busy = false; text.innerHTML = before; o.failed?.(error); } finally { b.classList.remove('is-saving'); b.removeAttribute('aria-busy'); }
    }
    function press(e) {
        const b = e.target.closest('button'); if (!b || busy) return; const d = b.dataset;
        if (d.hfWaits) { waits(b); return; } if (d.hfShelf || d.hfTab) { road = false; all = ''; group = ''; }
        if (d.hfShelf) { if (shelf !== d.hfShelf) tab = ''; shelf = d.hfShelf; pot = ''; show({ top: true }); b.scrollIntoView({ block: 'nearest', inline: 'nearest' }); }
        else if (d.hfTab) { tab = d.hfTab; pot = ''; show({ top: true }); b.scrollIntoView({ block: 'nearest', inline: 'nearest' }); }
        else if (d.hfGroup) { group = d.hfGroup; all = ''; show(); room.scrollTop = 0; }
        else if (d.hfKey) put(choose(steps.now, d.hfKey, d.hfValue, { ...more, keep: isOpen(slate, shelf) }), d.hfKey);
        else if (d.hfAct === 'next') onward();
        else if (d.hfPot) { pot = d.hfPot; show(); }
        else if (d.hfPaint) put(recolour(steps.now, d.hfField, d.hfPaint));
        else if (d.hfAct === 'peek') { peek = !peek; show(); }
        else if (d.hfAct === 'road') { road = !road; show({ top: true }); }
        else if (d.hfAct === 'all') { all = tab; show(); }
        else if (d.hfAct === 'again') { road = false; group = ''; put(reroll(steps.now, tab, Math.random, more), tab); }
        else if (d.hfAct === 'surprise') { road = false; put(surprise(Math.random, steps.now, more), 'kind', true); show({ top: true }); }
        else if (d.hfAct === 'undo') goBack('back'); else if (d.hfAct === 'redo') goBack('forward');
        else if (d.hfAct === 'reset') { if (mirror.before.hero) { slate = null; put(mirror.before.hero, 'kind', true); } else { steps.push(firstHero()); slate = new Set(); remember(); shelf = 'kind'; tab = ''; o.changed?.(steps.now, []); } show({ top: true }); }
        else if (d.hfAct === 'perform') { const t = TRICKS[trick++ % TRICKS.length]; hero.play(t); if (t === 'power' || t === 'cheer') { bubble(''); cheerFor(steps.now, { say: bubble }); } }
        else if (d.hfAct === 'save') save(); else if (d.hfAct === 'close') close();
        else if (d.hfAct === 'portraits') close().then(() => { if (!open) o.portraits(); });
        else if (d.hfAct === 'old') { busy = true; b.disabled = true; o.old().then(() => { busy = false; close(false); }, (error) => { busy = false; b.disabled = false; o.failed?.(error); }); }
        else if (d.hfAct === 'remove') o.remove(() => close(false));
    }
    function keys(e) {
        if (!root.contains(document.activeElement) && document.activeElement !== document.body) return;
        if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); if (look.away && root.querySelector('.hfg-mirror')) { if (!busy) look.away(); } else close(!root.querySelector('.hfg-mirror.is-done')); return; }
        if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') { e.preventDefault(); goBack(e.shiftKey ? 'forward' : 'back'); return; }
        const tab = e.target.closest?.('.hfg-tab'); const way = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 }[e.key]; if (tab && way) { e.preventDefault(); const all = [...rail.querySelectorAll('.hfg-tab')]; const next = all[(all.indexOf(tab) + way + all.length) % all.length]; next.focus(); next.click(); }
        if (e.key === 'Tab') { const all = [...(root.querySelector('.hfg-mirror') || root).querySelectorAll('button:not(:disabled)')].filter((x) => x.tabIndex >= 0 && x.offsetParent); const edge = e.shiftKey ? all[0] : all.at(-1); if (document.activeElement === edge) { e.preventDefault(); (e.shiftKey ? all.at(-1) : all[0]).focus(); } }
    }
    root.addEventListener('click', press); addEventListener('keydown', keys, true);
    if (matchMedia('(hover: hover)').matches) root.addEventListener('pointermove', (e) => { const r = hero.getBoundingClientRect(); hero.lookAt((e.clientX - r.x - r.width / 2) / (r.width * 1.4), (e.clientY - r.y - r.height * 0.45) / (r.height * 1.4)); }, { passive: true });
    show({ top: true }); hero.addEventListener('hero-shown', () => hero.play('wave'), { once: true }); act(slate ? 'next' : 'save').focus({ preventScroll: true, focusVisible: false }); if (slate) lumi.dust(place());
}
