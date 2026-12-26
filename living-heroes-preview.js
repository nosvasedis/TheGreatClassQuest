// The heroes' workshop: no login, no Firebase. ?view=one&hero=fox&act=wave · ?view=busts · ?view=whole · ?view=tiny · ?view=forge&hero=fox
import { PRESETS } from './features/heroArt/catalogue.mjs';
import { heroFromPreset } from './features/heroArt/recipe.mjs';
import { heroPicture, PLAYS } from './features/heroArt/element.js';
import { normalizeHero } from './features/heroArt/recipe.mjs';

const q = new URLSearchParams(location.search); const view = q.get('view') || 'one'; const main = document.querySelector('main'); const pick = q.get('hero') || 'wizard';
/** ?with={"mood":"shy"} changes the hero on show. */
const more = JSON.parse(q.get('with') || '{}'); const made = (id) => normalizeHero({ ...heroFromPreset(id), ...more });
if (view === 'one') {
    main.innerHTML = `<div class="one"><living-hero scene></living-hero><div><h2></h2><p>${[...PLAYS, 'power'].map((a) => `<button data-act="${a}">${a}</button>`).join('')}</p><p>${PRESETS.map((p) => `<button data-hero="${p.id}">${p.name}</button>`).join('')}</p></div></div>`;
    const el = main.querySelector('living-hero'); const show = (id) => { el.hero = made(id); main.querySelector('h2').textContent = id; }; show(pick);
    main.addEventListener('click', (e) => { const b = e.target.closest('button'); if (b?.dataset.hero) show(b.dataset.hero); else if (b) el.play(b.dataset.act); });
    addEventListener('pointermove', (e) => { const r = el.getBoundingClientRect(); el.lookAt((e.clientX - r.x - r.width / 2) / r.width, (e.clientY - r.y - r.height / 2) / r.height); });
    el.addEventListener('hero-shown', () => { document.body.dataset.ready = '1'; if (q.get('act')) el.play(q.get('act')); });
} else if (view === 'teachers') {
    // The Quest Masters. ?of=outfit|hair|thing|cloth|place : one figure in every choice; frame=whole|bust|body|head
    const T = await import('./functions/livingHero/teacher.mjs'); const of = q.get('of'); const base = T.normalizeTeacher({ look: { ...T.GM_READY[Number(q.get('n') || 0)].look, ...more } }); const lists = { outfit: Object.keys(T.GM_OUTFITS), hair: T.GM_HAIRS, thing: ['', ...Object.keys(T.GM_THINGS)], cloth: Object.keys(T.GM_CLOTHS), place: Object.keys(T.GM_PLACES), beard: ['', ...T.GM_BEARDS], moustache: ['', ...T.GM_MOUSTACHES], mood: T.GM_MOODS };
    const all = of ? lists[of].map((v) => T.withLook(base, of, v)) : T.GM_READY.map((r) => T.normalizeTeacher(r)); main.innerHTML = `<div class="grid" style="grid-template-columns:repeat(${q.get('cols') || 6},1fr)"></div>`;
    for (const t of all) { if (q.has('live')) { const el = document.createElement('living-hero'); el.setAttribute('scene', ''); main.firstChild.append(el); el.hero = t; await el.ready; el.play(q.get('act') || 'wave'); } else { const im = new Image(); im.src = URL.createObjectURL(await heroPicture(t, 420, { frame: q.get('frame') || 'whole' })); main.firstChild.append(im); await im.decode(); } } document.body.dataset.ready = '1';
} else if (view === 'looks') {
    const { wearLook } = await import('./features/heroArt/looks.mjs'); const from = Number(q.get('from') || 0); main.innerHTML = `<div class="grid" style="grid-template-columns:repeat(12,1fr)"></div>`; const box = main.firstChild;
    for (const p of PRESETS.slice(from, from + 24)) for (const i of [1, 2]) { const im = new Image(); im.src = URL.createObjectURL(await heroPicture(wearLook(heroFromPreset(p.id), i), 300, { frame: 'body' })); box.append(im); } document.body.dataset.ready = '1';
} else if (view === 'classes') {
    const { CALLINGS } = await import('./functions/livingHero/classClothes.mjs'); const who = (q.get('heroes') || 'fox,princess,knight,robot,owl,wizard,cat,fairy').split(','); main.innerHTML = '<div class="grid" style="grid-template-columns:repeat(6,1fr);max-width:1200px"></div>'; const box = main.firstChild;
    for (const [i, calling] of CALLINGS.entries()) if (!q.get('of') || q.get('of').includes(calling)) for (let step = 0; step < 6; step++) { const im = new Image(); im.src = URL.createObjectURL(await heroPicture({ ...made(who[i % who.length]), calling, step, badge: q.has('badge'), house: ['dragon_flame', 'grizzly_might', 'owl_wisdom', 'phoenix_rising'][i % 4], ...(q.get('hall') ? { scene: 'hall' } : {}) }, 380, { frame: q.get('frame') || 'whole' })); box.append(im); } document.body.dataset.ready = '1';
} else if (view === 'each') {
    // ?view=each&hero=fox&of=mood : one hero in every choice of one list; frame=face|eyes|head|bust|body|whole
    const C = await import('./features/heroArt/catalogue.mjs'); const of = q.get('of') || 'mood'; const lists = { mood: C.MOODS, eyes: C.EYES, iris: C.IRISES, brow: C.BROWS, mouth: C.MOUTHS, cheek: C.CHEEKS, trait: C.traitsFor(made(pick).kind), mane: C.MANES, tail: C.TAILS, fin: C.FINS, mark: C.MARKS, pattern: C.PATTERNS, hairMix: C.HAIR_MIXES, aura: C.AURAS, magic: C.MAGICS, back: C.BACKS, hat: C.HATS, hair: C.HAIRS, prop: C.PROPS, outfit: C.OUTFITS, charm: C.CHARMS, mantle: C.GUILDS, relic: C.RELICS, led: C.LEDS, kind: C.KINDS, scene: C.SCENES, preset: Object.fromEntries(PRESETS.map((x) => [x.id, x])) }; const ids = Object.keys(lists[of]); const size = Number(q.get('size') || 150);
    main.innerHTML = `<div class="grid" style="grid-template-columns:repeat(auto-fill,minmax(${size}px,1fr))">${ids.map((id) => `<figure style="margin:0;text-align:center;font-size:12px"><img alt="" id="i-${id}">${id}</figure>`).join('')}</div>`;
    for (const id of ids) document.getElementById(`i-${id}`).src = URL.createObjectURL(await heroPicture(of === 'preset' ? made(id) : { ...made(pick), [of]: id }, size * 2, { frame: q.get('frame') || 'bust', bare: q.has('bare') })); document.body.dataset.ready = '1';
} else if (view === 'forge') {
    const { openLab } = await import('./features/heroForge/lab.js'); openLab(pick);
} else if (view === 'profile') {
    // Settings, My profile. ?has=1: with a figure.
    await import('./style.css'); await import('./styles/desk.css'); await import('./styles/teacher_settings.css'); const state = await import('./state.js'); const O = await import('./templates/app/tabs/options.js'); const T = await import('./functions/livingHero/teacher.mjs');
    main.innerHTML = Object.values(O).find((x) => typeof x === 'string'); document.querySelector('#options-tab').classList.remove('hidden'); document.querySelectorAll('[data-options-section]').forEach((s) => s.classList.toggle('hidden', s.dataset.optionsSection !== 'profile')); (await import('./ui/deskIcons.mjs')).fillDeskIcons(document);
    document.getElementById('ts-badge-name').textContent = document.getElementById('teacher-name-input').value = 'Ms. Papadaki'; document.getElementById('ts-badge-initials').textContent = 'PA'; if (q.has('has')) state.set('teacherHero', T.teacherRecord(T.GM_READY[Number(q.get('n') || 1)])); await (await import('./features/teacherHero/profile.js')).drawProfileFigure();
} else if (view === 'master') {
    (await import('./features/teacherHero/maker.js')).openTeacherMaker({ name: 'Ms. Papadaki', figure: q.has('new') ? null : { look: more.look }, save: async (t, picture) => { window.__saved = [t.look, picture.length]; }, remove: async () => {}, failed: console.error }); if (q.get('page')) document.querySelector(`[data-tmk-page="${q.get('page')}"]`).click();
} else if (view === 'class') { (await import('./features/heroForge/lab.js')).openClassLab();
} else if (view !== 'atlas') {
    const size = view === 'tiny' ? 44 : 170; const list = q.get('hero') ? PRESETS.filter((p) => pick.split(',').includes(p.id)) : PRESETS;
    main.innerHTML = `<div class="grid" style="grid-template-columns:repeat(auto-fill,minmax(${size}px,1fr))">${list.map((p) => `<figure style="margin:0;text-align:center"><img alt="" id="i-${p.id}" ${view === 'whole' ? 'style="border-radius:18px"' : ''}>${view === 'tiny' ? '' : p.name}</figure>`).join('')}</div>`;
    const t = performance.now(); for (const p of list) document.getElementById(`i-${p.id}`).src = URL.createObjectURL(await heroPicture(heroFromPreset(p.id), view === 'tiny' ? 96 : 360, { frame: view === 'whole' ? 'whole' : 'bust' }));
    document.title = `${Math.round(performance.now() - t)} ms`; document.body.dataset.ready = '1';
}
// ?view=atlas&of=ready|kind : the small pictures of the Forge's first two shelves, as one sheet (saved by tools/hero-forge/atlas.mjs)
if (view === 'atlas') {
    const { KINDS } = await import('./features/heroArt/catalogue.mjs'); const { choose } = await import('./features/heroForge/forgeCore.mjs'); const T = 150; const cols = 10;
    const heroes = q.get('of') === 'kind' ? Object.keys(KINDS).map((k) => { const h = choose(heroFromPreset('footballer'), 'kind', k); return { ...h, outfit: KINDS[k].hair ? 'tunic' : KINDS[k].skin || 'own', prop: '', magic: 'none', scene: 'meadow', back: '' }; }) : PRESETS.map((p) => heroFromPreset(p.id));
    const cv = Object.assign(document.createElement('canvas'), { width: T * cols, height: T * Math.ceil(heroes.length / cols) }); const g = cv.getContext('2d'); g.imageSmoothingQuality = 'high';
    for (const [i, h] of heroes.entries()) g.drawImage(await createImageBitmap(await heroPicture(h, 300)), (i % cols) * T, Math.floor(i / cols) * T, T, T);
    main.replaceChildren(cv); window.__atlas = cv.toDataURL('image/webp', 0.86); document.body.dataset.ready = '1';
}
