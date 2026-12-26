import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import * as T from '../functions/livingHero/teacher.mjs';
import { heroFromPreset, normalizeHero, partsOf, picturesOf } from '../functions/livingHero/recipe.mjs';
import { classesToRefresh, teacherFaceHtml, teacherPortraitOf } from '../features/teacherHero/teacherFace.mjs';
import { GROUPS, PAGES, chosen, pageHtml, picturesFor, readyIdOf } from '../features/teacherHero/makerView.mjs';

const book = JSON.parse(readFileSync(new URL('../assets/heroes/book.json', import.meta.url), 'utf8'));
const files = (list) => list.map((n) => (typeof n === 'string' ? n : n[0]));

test('any record becomes a whole figure, and only known choices survive', () => {
    for (const bad of [null, 5, {}, { look: null }, { look: { skin: 99, hair: 'mohawk', outfit: 'constructor', cloth: '__proto__', thing: 'sword', place: 'castle', mood: 'cheeky', beard: 'braided' } }]) {
        const t = T.normalizeTeacher(bad); assert.equal(t.gm, true); assert.ok(T.GM_OUTFITS[t.look.outfit]); assert.ok(T.GM_CLOTHS[t.look.cloth]); assert.equal(t.look.thing, ''); assert.ok(T.GM_PLACES[t.look.place]); assert.equal(t.wear.length, 3); assert.equal(t.look.beard, '');
    }
    const saved = T.teacherRecord(T.GM_READY[1]); assert.deepEqual(T.teacherRecord(JSON.parse(JSON.stringify(saved))), saved); assert.ok(JSON.stringify(saved).length < 400);
});

test('every choice has its pictures, for the resting figure and for its other faces', () => {
    const base = T.normalizeTeacher(T.GM_READY[0]);
    for (const outfit of Object.keys(T.GM_OUTFITS)) for (const thing of ['', ...Object.keys(T.GM_THINGS)]) for (const n of files(picturesOf(T.withLook(T.withLook(base, 'outfit', outfit), 'thing', thing), false))) assert.ok(book.at[n], `${outfit} ${thing}: ${n}`);
    for (const [key, list] of [['hair', T.GM_HAIRS], ['beard', T.GM_BEARDS], ['glasses', T.GM_GLASSES], ['mood', T.GM_MOODS]]) for (const id of list) for (const n of files(picturesOf(T.withLook(base, key, id), false))) assert.ok(book.at[n], `${key} ${id}: ${n}`);
    for (const place of Object.keys(T.GM_PLACES)) assert.ok(existsSync(new URL(`../assets/heroes/scene-${place}.webp`, import.meta.url)), place);
});

test('a teacher is a grown-up: own body, a smaller and higher head; a child\'s hero is untouched', () => {
    const names = (h) => partsOf(h).flatMap(([, l]) => l.map(([f]) => f)); const t = names(T.normalizeTeacher(T.GM_READY[0])); assert.ok(t.includes('gm_body_guide')); assert.ok(!t.some((n) => /^(body|arm)_/.test(n)));
    assert.ok(!names(normalizeHero(heroFromPreset('fox'))).some((n) => n.startsWith('gm_')));
    const head = T.raised({ x: 400, y: 300, w: 280, h: 300 }); assert.ok(head.w < 280 && head.y < 300); assert.deepEqual(head.u, { x: 400, y: 300, w: 280, h: 300 });
    const by = Object.fromEntries(partsOf(T.withLook(T.normalizeTeacher(T.GM_READY[0]), 'thing', 'book'))); assert.deepEqual(by.hold.map(([f]) => f), ['gm_arm_guide_r_cup', 'gm_prop_book', 'gm_grip_guide'], 'a book lies between the hand and its thumb'); assert.equal(by.armR, undefined, 'never two right arms');
});

test('surprises differ from the figure on show and need no more than the shelf has', () => {
    let t = T.normalizeTeacher(T.GM_READY[0]); let seed = 7; const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
    for (let i = 0; i < 60; i++) { const next = T.surpriseTeacher(t, rnd); assert.notDeepEqual(next.look, t.look); assert.deepEqual(T.normalizeTeacher(next).look, next.look); t = next; }
});

test('the workshop: every choice on a page can be chosen and is then the pressed one', () => {
    const t = T.normalizeTeacher(T.GM_READY[2]); assert.equal(readyIdOf(t), 'stargazer');
    for (const p of PAGES) {
        for (const g of p.groups) for (const id of GROUPS[g].dots ? GROUPS[g].dots.map((_, i) => i) : GROUPS[g].list().map((x) => x.id)) { const next = chosen(t, g, id); assert.equal(g === 'ready' ? readyIdOf(next) : next.look[g], id, `${g} ${id}`); }
        assert.equal((pageHtml(t, p.id).match(/aria-pressed="true"/g) || []).length, p.groups.length, p.id); for (const w of picturesFor(t, p.id)) assert.ok(pageHtml(t, p.id).includes(`data-tmk-live="${w.slot}"`));
    }
});

test('old teacher beards keep their silhouettes and can be changed independently', () => {
    const front = (t) => new Map(partsOf(t)).get('front')?.map(([file]) => file) || [];
    for (const [beard, file] of [['short', 'gm_beard_trim'], ['long', 'beard_long'], ['moustache', 'beard_moustache']]) {
        const old = T.normalizeTeacher({ look: { beard, hair: '' } });
        assert.deepEqual(front(old), [file]);
        assert.deepEqual(T.normalizeTeacher(T.teacherRecord(old)), old);
    }
    const long = T.normalizeTeacher({ beard: 'long', hair: '' });
    assert.deepEqual(front(chosen(long, 'moustache', '')), ['gm_beard_long']);
    const bad = T.normalizeTeacher({ moustache: 'constructor', beardColour: 99 });
    assert.equal(bad.look.moustache, '');
    assert.equal(bad.look.beardColour, -1);
});

test('every teacher beard and moustache pair saves, paints and follows the selected colour', () => {
    const seen = new Set();
    for (const beard of ['', ...T.GM_BEARDS]) for (const moustache of ['', ...T.GM_MOUSTACHES]) {
        const t = T.normalizeTeacher({ hair: '', hairColour: 1, beard, moustache, beardColour: 6 });
        assert.deepEqual(T.normalizeTeacher(JSON.parse(JSON.stringify(T.teacherRecord(t)))), t);
        const layers = (hero) => new Map(partsOf(hero)).get('front') || [];
        const names = layers(t).map(([file]) => file);
        seen.add(names.join(','));
        for (const [file, colours] of layers(t)) {
            assert.ok(book.at[file] && existsSync(new URL('../assets/heroes/' + file + '.webp', import.meta.url)), file);
            assert.deepEqual(colours, [T.GM_HAIR_COLOURS[6]]);
        }
        const match = chosen(t, 'beardColour', -1);
        for (const [, colours] of layers(match)) assert.deepEqual(colours, [match.hairColour]);
        assert.equal(chosen(t, 'beard', '').look.moustache, moustache);
        assert.equal(chosen(t, 'moustache', '').look.beard, beard);
    }
    assert.equal(seen.size, (1 + T.GM_BEARDS.length) * (1 + T.GM_MOUSTACHES.length));
});

test('new face features, colourable frames and highlights paint with existing reactions', () => {
    const base = T.normalizeTeacher({ hair: 'slick', frame: 2, hairMix: 'pepper', glasses: 'round_glasses' });
    for (const [key, list] of Object.entries({ ...T.GM_FEATURES, hair: T.GM_HAIRS, glasses: T.GM_GLASSES })) {
        for (const id of list) {
            const t = chosen(base, key, id);
            assert.deepEqual(T.normalizeTeacher(T.teacherRecord(t)), t);
            for (const n of files(picturesOf(t, false))) {
                assert.ok(book.at[n] && existsSync(new URL('../assets/heroes/' + n + '.webp', import.meta.url)), n);
            }
        }
    }
});

test('saved outfits are bounded, survive a save and never replace facial identity', () => {
    const t = T.normalizeTeacher({ hair: 'buzz', eyes: 'soft', cheek: 'freckles', beard: 'stubble', greeting: 'wink' });
    const outfit = T.outfitOf({ outfit: 'campus', cloth: 'sky', thing: 'flask', trim: 2, place: 'gm_tower' });
    const saved = T.teacherRecord({ ...t, wardrobe: [{ ...outfit, hair: 'bob' }, null, { outfit: 'constructor' }, outfit] });
    assert.deepEqual(saved.wardrobe, [outfit, null, null]);
    const dressed = T.wearOutfit(t, saved.wardrobe[0]);
    assert.deepEqual(dressed.look, { ...t.look, ...outfit });
    assert.deepEqual(T.teacherRecord(JSON.parse(JSON.stringify(saved))), saved);
});

test('a class shows its own teacher only', () => {
    const url = 'https://x/avatars/t1/t1/quest-master.webp?a=1&b=2'; const mine = { id: 'a', createdBy: { uid: 't1' }, teacherPortrait: { uid: 't1', url } };
    assert.equal(teacherPortraitOf(mine), url); assert.equal(teacherPortraitOf({ ...mine, createdBy: { uid: 't2' } }), '', 'handed over to a colleague'); assert.equal(teacherPortraitOf({ createdBy: {} }), '');
    assert.equal(teacherFaceHtml('javascript:alert(1)', 'x'), ''); assert.match(teacherFaceHtml(url, 'cw-teacher'), /&amp;b=2/); assert.match(teacherFaceHtml(url, 'x'), /data-no-hero-face/);
    const bare = { id: 'b', createdBy: { uid: 't1' } }; const other = { id: 'c', createdBy: { uid: 't2' } }; const old = { id: 'd', status: 'archived', createdBy: { uid: 't1' } };
    assert.deepEqual(classesToRefresh([mine, bare, other, old], 't1', url).map((c) => c.id), ['b']); assert.deepEqual(classesToRefresh([mine, bare, other], 't1', '').map((c) => c.id), ['a']);
});

test('a closed or old-year class cannot prevent active class portraits refreshing', () => {
    const owner = { createdBy: { uid: 'teacher' }, schoolYearKey: '2026' };
    const rows = [{ ...owner, id: 'live' }, { ...owner, id: 'closed', status: 'closed' }, { ...owner, id: 'old', schoolYearKey: '2025' }, { ...owner, id: 'old-active', activeSchoolYearKey: '2025' }];
    assert.deepEqual(classesToRefresh(rows, 'teacher', 'https://x/new.webp', '2026').map((c) => c.id), ['live']);
});
