import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import * as recipe from '../functions/avatarForgeRecipe.mjs';
import { canonicalObjectPath, downloadUrlFor, parseImageDataUrl, storageObjectFromUrl } from '../scripts/migrate-avatars.cjs';
import { classIconSvg } from '../ui/classIcons/index.mjs';
import { createHeroIndex, findHeroFace, heroFaceAttr, heroOfElement, studentIdFromPortraitUrl } from '../ui/core/heroFace.mjs';
import { flightPoses } from '../ui/core/heroStageFlight.js';
import { HALO_LIMIT, haloStars, renderHeroStageBodyHtml, renderPortraitOnlyHtml, roadY, stoneAt } from '../ui/core/heroStageView.mjs';
import { forgeIcon, forgePackEmoji } from '../ui/forgeIcons.mjs';

describe('Avatar forge recipe', async () => {
const recipe = await import('../functions/avatarForgeRecipe.mjs');

test('older clients that send only creature, colour and relic still forge with defaults', () => {
    const r = recipe.normalizeForgeRecipe({ creature: 'Wizard', color: 'Purple', accessory: 'Magic Wand' });
    assert.deepEqual(r, {
        creature: 'Wizard', color: 'Purple', accessory: 'Magic Wand',
        mood: 'Happy', style: 'Sticker', backdrop: 'Glow', framing: 'Portrait', special: ''
    });
    assert.equal(recipe.isLegacyForgeRecipe(r), true);
});

test('every original forge option is still accepted', () => {
    const creatures = ['Fairy', 'Wizard', 'Witch', 'Elf', 'Dwarf', 'Goblin', 'Knight', 'Dragon', 'Unicorn', 'Robot', 'Alien', 'Mermaid', 'Gnome', 'Prince', 'Princess', 'Pirate', 'Superhero'];
    const colors = ['Red', 'Blue', 'Green', 'Yellow', 'Purple', 'Orange', 'Pink', 'Turquoise', 'Black', 'White', 'Grey', 'Rainbow'];
    const accessories = ['None', 'Magic Wand', 'Big Glasses', 'Flower Crown', 'Pointy Hat', 'Shiny Sword', 'Glowing Book', 'Headphones', 'Small Backpack'];
    for (const creature of creatures) assert.ok(recipe.normalizeForgeRecipe({ creature, color: 'Red', accessory: 'None' }));
    for (const color of colors) assert.ok(recipe.normalizeForgeRecipe({ creature: 'Elf', color, accessory: 'None' }));
    for (const accessory of accessories) assert.ok(recipe.normalizeForgeRecipe({ creature: 'Elf', color: 'Red', accessory }));
});

test('unknown choices are rejected by name', () => {
    assert.throws(() => recipe.normalizeForgeRecipe({ creature: 'Zombie', color: 'Red', accessory: 'None' }), recipe.ForgeRecipeError);
    assert.throws(() => recipe.normalizeForgeRecipe({ creature: 'Elf', color: 'Red', accessory: 'None', style: 'Photoreal' }), /art style/);
});

test('new options mark the recipe as needing the updated forge', () => {
    const base = { creature: 'Elf', color: 'Red', accessory: 'None' };
    assert.equal(recipe.isLegacyForgeRecipe(recipe.normalizeForgeRecipe({ ...base, creature: 'Ninja' })), false);
    assert.equal(recipe.isLegacyForgeRecipe(recipe.normalizeForgeRecipe({ ...base, style: 'Pixel' })), false);
    assert.equal(recipe.isLegacyForgeRecipe(recipe.normalizeForgeRecipe({ ...base, special: 'freckles' })), false);
});

test('the special touch is trimmed to a short plain phrase', () => {
    assert.equal(recipe.cleanSpecialTouch('  <b>freckles</b> & a {star} badge  '), 'b freckles b a star badge');
    assert.equal(recipe.cleanSpecialTouch('x'.repeat(200)).length, recipe.FORGE_SPECIAL_MAX);
});

test('the image prompt leads with the style and subject and stays short', () => {
    const r = recipe.normalizeForgeRecipe({ creature: 'Dragon', color: 'Green', accessory: 'Lantern', style: 'Storybook', backdrop: 'Forest' });
    const prompt = recipe.composeForgeImagePrompt(r, '');
    assert.ok(prompt.startsWith('charming storybook watercolour illustration'));
    assert.match(prompt, /baby dragon/);
    assert.match(prompt, /glowing lantern/);
    assert.match(prompt, /enchanted forest background/);
    assert.ok(prompt.split(/\s+/).length <= 60, `prompt has ${prompt.split(/\s+/).length} words`);
});

test('direct catalogue prompts retain the teacher special touch without a writer call', () => {
    const r = recipe.normalizeForgeRecipe({ creature: 'Owl', color: 'Blue', accessory: 'None', special: 'golden freckles' });
    assert.match(recipe.composeForgeImagePrompt(r, ''), /golden freckles/);
});

test('the writer reply is cleaned, and an unusable reply falls back to the catalogue', () => {
    assert.equal(recipe.cleanWriterSubject('Prompt: "baby dragon, green scales, tiny wings, warm smile."\nextra'), 'baby dragon, green scales, tiny wings, warm smile');
    assert.equal(recipe.cleanWriterSubject('ok'), '');
    const r = recipe.normalizeForgeRecipe({ creature: 'Owl', color: 'Blue', accessory: 'None' });
    assert.match(recipe.composeForgeImagePrompt(r, 'ok'), /wise little owl/);
});
});

describe('AvatarStorage', () => {
const ESAL_URL = 'https://firebasestorage.googleapis.com/v0/b/the-great-class-quest.firebasestorage.app/o/avatars%2F6bKFdFHUYTh2actiYmIF%2Favatar.webp?alt=media&token=d9546593-b30b-408d-a4f6-c8400a5b42be';

test('parseImageDataUrl decodes a valid inline webp portrait', () => {
  const parsed = parseImageDataUrl('data:image/webp;base64,UklGRg==');
  assert.equal(parsed.contentType, 'image/webp');
  assert.equal(parsed.extension, 'webp');
  assert.deepEqual([...parsed.bytes], [0x52, 0x49, 0x46, 0x46]);
});

test('parseImageDataUrl maps png and jpeg to their extensions', () => {
  assert.equal(parseImageDataUrl('data:image/png;base64,iVBORw0KGgo=').extension, 'png');
  assert.equal(parseImageDataUrl('data:image/jpeg;base64,/9j/4A==').extension, 'jpg');
});

test('parseImageDataUrl rejects non-images, unsupported types, and empty payloads', () => {
  assert.equal(parseImageDataUrl('data:text/plain;base64,aGk='), null);
  assert.equal(parseImageDataUrl('data:image/gif;base64,R0lGODlh'), null);
  assert.equal(parseImageDataUrl('https://example.com/avatar.webp'), null);
  assert.equal(parseImageDataUrl('data:image/webp;base64,'), null);
});

test('parseImageDataUrl rejects portraits above the 1 MiB limit', () => {
  const huge = Buffer.alloc(1024 * 1024 + 1).toString('base64');
  assert.equal(parseImageDataUrl(`data:image/webp;base64,${huge}`), null);
});

test('storageObjectFromUrl extracts bucket and decoded object path', () => {
  assert.deepEqual(storageObjectFromUrl(ESAL_URL), {
    bucket: 'the-great-class-quest.firebasestorage.app',
    objectPath: 'avatars/6bKFdFHUYTh2actiYmIF/avatar.webp',
  });
});

test('storageObjectFromUrl ignores non-Storage URLs', () => {
  assert.equal(storageObjectFromUrl('https://example.com/v0/b/x/o/y.png'), null);
  assert.equal(storageObjectFromUrl('data:image/webp;base64,UklGRg=='), null);
  assert.equal(storageObjectFromUrl(''), null);
});

test('canonicalObjectPath and downloadUrlFor build the unified Storage URL', () => {
  const objectPath = canonicalObjectPath('abc123', 'webp');
  assert.equal(objectPath, 'avatars/abc123/avatar.webp');
  assert.equal(
    downloadUrlFor('the-great-class-quest.firebasestorage.app', objectPath, 'tok-1'),
    'https://firebasestorage.googleapis.com/v0/b/the-great-class-quest.firebasestorage.app/o/avatars%2Fabc123%2Favatar.webp?alt=media&token=tok-1',
  );
});
});

describe('Forge icons', () => {
test('every Avatar Forge choice has one of our own drawings', () => {
    const pools = ['CREATURES', 'ACCESSORIES', 'MOODS', 'STYLES', 'BACKDROPS', 'FRAMINGS'];
    for (const pool of pools) {
        for (const option of recipe[`FORGE_${pool}`]) {
            const emoji = forgePackEmoji(option);
            if (emoji) assert.ok(classIconSvg(emoji), `${pool}: ${option.value} (${emoji})`);
            assert.match(forgeIcon(option, (e) => classIconSvg(e)), /^<svg/, option.value);
        }
    }
});
});

describe('Hero faces', () => {
const PORTRAIT = 'https://firebasestorage.googleapis.com/v0/b/x/o/avatars%2Fstu-1%2Favatar.webp?alt=media&token=abc';
const students = [{ id: 'stu-1', avatar: PORTRAIT }, { id: 'stu-2', avatar: 'https://old.host/pic.png' }, { id: 'stu-3' }];

/** Just enough of an element for the finder: a tag, classes, data, a parent and a box. */
function el(tag, { cls = '', data = {}, src = '', parent = null, box = [0, 0, 40, 40] } = {}) {
    const classes = new Set(cls.split(' ').filter(Boolean));
    const node = {
        tagName: tag.toUpperCase(), dataset: data, parentElement: parent, kids: [],
        classList: { contains: (c) => classes.has(c) },
        getAttribute: () => src,
        getBoundingClientRect: () => ({ left: box[0], top: box[1], width: box[2], height: box[3], right: box[0] + box[2], bottom: box[1] + box[3] }),
        matches(selector) {
            return selector.split(',').map((s) => s.trim()).some((s) => (s.startsWith('.') ? classes.has(s.slice(1))
                : s === '[data-hero-face]' ? Boolean(data.heroFace)
                    : s === '[data-studentid]' ? Boolean(data.studentid)
                        : s === '[data-id]' ? Boolean(data.id) : s === tag));
        },
        closest(selector) { for (let n = node; n; n = n.parentElement) if (n.matches(selector)) return n; return null; },
        querySelectorAll(selector) { return node.kids.flatMap((k) => [...(k.matches(selector) ? [k] : []), ...k.querySelectorAll(selector)]); }
    };
    parent?.kids.push(node);
    return node;
}
globalThis.document ||= { body: null };
const index = createHeroIndex()(students);
const at = { index, x: 10, y: 10 };

test('a portrait address names its hero, even after a new portrait was made', () => {
    assert.equal(studentIdFromPortraitUrl(PORTRAIT), 'stu-1');
    assert.equal(studentIdFromPortraitUrl(PORTRAIT.replace('abc', 'other')), 'stu-1');
    assert.equal(studentIdFromPortraitUrl('./assets/dragonflame.webp'), '');
    assert.equal(index.ofPicture(PORTRAIT.replace('abc', 'other')), 'stu-1');
    assert.equal(index.ofPicture('https://old.host/pic.png'), 'stu-2');
    assert.equal(index.ofPicture('./assets/owlwisdom.webp'), null, 'a crest is no portrait');
    assert.equal(index.ofPicture(PORTRAIT.replace('stu-1', 'gone')), '', 'someone no longer on the list');
});

test('a picture with no special class opens; letters use data-hero-face', () => {
    assert.deepEqual({ ...findHeroFace(el('img', { src: PORTRAIT }), at), el: 0 }, { el: 0, studentId: 'stu-1', hold: false });
    assert.equal(findHeroFace(el('span', { data: { heroFace: 'stu-3' } }), at).studentId, 'stu-3');
    assert.equal(findHeroFace(el('img', { src: './assets/logo.svg' }), at), null);
    assert.equal(heroFaceAttr('a"b'), ' data-hero-face="a&quot;b"');
    assert.equal(heroFaceAttr(''), '');
});

test('a face inside a button leaves the tap to the button and opens on hold', () => {
    const button = el('button');
    assert.equal(findHeroFace(el('img', { src: PORTRAIT, parent: button }), at).hold, true);
    assert.equal(findHeroFace(el('img', { src: PORTRAIT, cls: 'enlargeable-avatar', parent: button }), at).hold, false);
});

test('a ring drawn over the portrait still opens it; a badge with its own job keeps its press', () => {
    const frame = el('div');
    el('img', { src: PORTRAIT, parent: frame });
    const ring = el('span', { parent: frame });
    const badge = el('button', { parent: frame });
    assert.equal(findHeroFace(ring, at).studentId, 'stu-1');
    assert.equal(findHeroFace(ring, { index, x: 90, y: 90 }), null, 'beside the portrait is not on it');
    assert.equal(findHeroFace(badge, at), null);
});

test('the portrait own picture wins over an unrelated id on the card around it', () => {
    const card = el('div', { data: { id: 'stu-2' } });
    assert.equal(heroOfElement(el('img', { src: PORTRAIT, cls: 'enlargeable-avatar', parent: card }), index), 'stu-1');
});

test('the flight starts and ends exactly on the two circles and bows upwards', () => {
    const from = { left: 100, top: 500, width: 40, height: 40 };
    const to = { left: 700, top: 100, width: 200, height: 200 };
    const poses = flightPoses(from, to, 200);
    assert.deepEqual(poses[0], { x: 100, y: 500, s: 0.2 });
    const end = poses.at(-1);
    assert.ok(Math.abs(end.x - 700) < 1e-6 && Math.abs(end.y - 100) < 1e-6 && Math.abs(end.s - 1) < 1e-6);
    const mid = poses[12];
    assert.ok(mid.y + mid.s * 100 < 360, 'above the straight line');
});

test('one star stands round the portrait for each star of the month', () => {
    assert.equal(haloStars(0).length, 0);
    assert.equal(haloStars(9, 2).length, 9);
    assert.equal(haloStars(9, 2).filter((s) => s.today).length, 2);
    assert.ok(haloStars(2.5)[2].r < haloStars(2.5)[0].r, 'a half star is a small one');
    assert.equal(haloStars(400).length, HALO_LIMIT);
    haloStars(37).forEach((s) => assert.ok(s.x > 10 && s.x < 390 && s.y > 10 && s.y < 390));
});

test('every level is a stone on the road, inside its strip, for paths of any length', () => {
    const path = { name: 'Nomad', title: 'Wanderer', titles: ['Wanderer', 'Pathfinder', 'Trailblazer'], level: 1, reason: 'welcome_back', progress: { pct: 0.5, toNext: 1, nextLevel: 2, nextTitle: 'Pathfinder', unitOne: 'return' } };
    const html = renderHeroStageBodyHtml({ path });
    assert.equal((html.match(/hs-stone is-/g) || []).length, 3);
    assert.equal((html.match(/hs-stone is-won/g) || []).length, 1);
    assert.match(html, /1 more return to <b>Pathfinder<\/b>/);
    for (let i = 0; i < 5; i += 1) assert.ok(stoneAt(i, 5) < 1 && roadY(stoneAt(i, 5)) > 20 && roadY(stoneAt(i, 5)) < 80);
});

test('a portrait of someone unknown still opens, as a picture with a name', () => {
    const html = renderPortraitOnlyHtml({ name: '<Ana>' });
    assert.match(html, /data-hs-portrait/);
    assert.match(html, /&lt;Ana&gt;/);
    assert.doesNotMatch(html, /hs-door/);
});
});
