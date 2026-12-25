import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { HOURGLASS_MINUTES, formatWallTimer, hourglassTone, timeInWords } from '../ui/wallpaperTimer.mjs';
import { FAMILY_ART, familyArt } from '../ui/wallpaperArt.mjs';
import { FAMILY_KEYS } from '../ui/wallpaperDeck.mjs';
import { flagHtml } from '../ui/wallpaperFlags.mjs';
import { COUNTRIES, WORLD_CITIES } from '../ui/wallpaperAtlas.mjs';
import * as art from '../ui/wallpaperCardArt.mjs';
import * as scene from '../ui/wallpaperScene.mjs';

test('the wall countdown rounds up and reads like a clock', () => {
    assert.equal(formatWallTimer(60000), '1:00');
    assert.equal(formatWallTimer(59001), '1:00');
    assert.equal(formatWallTimer(45000), '0:45');
    assert.equal(formatWallTimer(0), '0:00');
    assert.equal(formatWallTimer(-500), '0:00');
    assert.equal(formatWallTimer(80 * 60000), '1:20:00');
    assert.equal(formatWallTimer((2 * 24 + 3) * 3600000 + 10 * 60000), '2d 03:10');
});

test('every hourglass starts calm and only hurries near its end', () => {
    for (const minutes of HOURGLASS_MINUTES) {
        const total = minutes * 60000;
        assert.equal(hourglassTone(total, total), 'calm');
        assert.equal(hourglassTone(total / 3, total), 'warning');
        assert.equal(hourglassTone(9000, total), 'critical');
    }
    assert.equal(hourglassTone(31000, 15 * 60000), 'warning');
});

test('the clock card says the time as people do', () => {
    assert.equal(timeInWords(17, 15), 'It’s quarter past five');
    assert.equal(timeInWords(10, 30), 'It’s half past ten');
    assert.equal(timeInWords(17, 49), 'It’s nearly ten to six');
    assert.equal(timeInWords(17, 51), 'It’s just after ten to six');
    assert.equal(timeInWords(11, 58), 'It’s nearly twelve o’clock');
    assert.equal(timeInWords(23, 45), 'It’s quarter to twelve');
    assert.equal(timeInWords(0, 0), 'It’s twelve o’clock');
    for (let m = 0; m < 1440; m++) assert.doesNotMatch(timeInWords(Math.floor(m / 60), m % 60), /undefined|NaN/);
});

test('every card family has its own drawings', () => {
    const families = [...FAMILY_KEYS];
    assert.deepEqual(Object.keys(FAMILY_ART).sort(), families.sort());
    assert.equal(familyArt('unknown'), FAMILY_ART.realm);
});

test('every country the cards speak of has a drawn flag', () => {
    for (const { flag } of [...COUNTRIES, ...WORLD_CITIES]) {
        assert.match(flagHtml(flag), /^<svg/, flag);
        assert.doesNotMatch(flagHtml(flag), /NaN|undefined/);
    }
    assert.equal(flagHtml('🏴'), '🏴');
});

test('the drawings are whole pictures with no broken numbers', () => {
    const pictures = [
        art.cakeArt(), art.balloonsArt(), art.chestArt(), art.cloudArt(), art.LAUREL, art.flameArt('4'),
        ...[0, 1, 50, 100, 140].map((pct) => art.roadArt(pct, '🦊')),
        ...['morning', 'afternoon', 'night', 'monday', 'friday'].map(art.sceneArt),
        ...[0, 1, 2, 3].map(art.treeArt), ...[0, 1, 6].map(art.testArt),
        scene.TOWER_TOP, scene.HOURGLASS, scene.gearSvg(12)
    ];
    for (const html of pictures) {
        assert.doesNotMatch(html, /NaN|undefined|\[object/);
        assert.equal((html.match(/<svg/g) || []).length, (html.match(/<\/svg>/g) || []).length);
    }
});

test('projector controls show one tooltip: the styled tip, never a native title as well', () => {
    const template = readFileSync(new URL('../templates/app/screens/wallpaper.js', import.meta.url), 'utf8');
    const live = readFileSync(new URL('../ui/wallpaper.js', import.meta.url), 'utf8');
    assert.doesNotMatch(template, /<button[^>]* title=/);
    assert.doesNotMatch(live, /\b(?:pin|closer)\.title\s*=/);
});
