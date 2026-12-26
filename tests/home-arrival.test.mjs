import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { WAVE_MS, waveMoment } from '../ui/homeArrivalPlan.mjs';

const star = { x: 200, y: 30 };

test('nothing on Home opens before Lumi has settled on the header', () => {
    for (const p of [star, { x: 0, y: 0 }, { x: 1366, y: 768 }]) assert.ok(waveMoment(star, p, { from: 2230 }) >= 2230);
});

test('the light runs out from her: near pieces open first, the far corner last', () => {
    const at = [[200, 120], [300, 400], [900, 600], [1360, 760]].map(([x, y]) => waveMoment(star, { x, y }));
    assert.deepEqual([...at].sort((a, b) => a - b), at);
    assert.ok(at[3] <= WAVE_MS && at[3] > WAVE_MS * 0.7);
});

test('the loading view rests on Home\'s own frame, and Home does not step closer a second time', () => {
    const land = readFileSync(new URL('../templates/loadingLand.js', import.meta.url), 'utf8');
    const css = readFileSync(new URL('../styles/home_arrival.css', import.meta.url), 'utf8');
    assert.match(land, /homeLandFrame\(/);
    assert.match(css, /is-from-story\.is-greeting-intro \.hv-land \{ animation: none; \}/);
});

test('phone light reaches the title, class controls, greeting and dock in order', () => {
    for (const [wide, high] of [[390, 844], [844, 390], [768, 1024]]) {
        const source = { x: wide / 2, y: 0 };
        const times = [20, 72, 150, high - 80].map(y => waveMoment(source, { x: source.x, y }, { from: 560, wide, high }));
        assert.ok(times[0] > 560 && times[3] < 560 + WAVE_MS);
        assert.ok(times.every((t, i) => !i || t > times[i - 1]));
    }
});

const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8').replace(/\r\n/g, '\n');

test('no stylesheet animates a bare state class (.is-turning): it would play on every other screen too, as it once did on the village', () => {
    const dir = new URL('../styles/', import.meta.url);
    const loose = [];
    for (const file of readdirSync(dir, { recursive: true }).filter((f) => f.endsWith('.css'))) {
        const css = readFileSync(new URL(file.replaceAll('\\', '/'), dir), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
        for (const [, selectors] of css.matchAll(/(?<=^|[{}])\s*([^{}@%]+)\{[^{}]*animation(?:-name)?:(?!\s*none)/g)) {
            selectors.split(/,(?![^(]*\))/).forEach((s) => { if (/^\s*\.is-[\w-]+(::?[\w-]+)?\s*$/.test(s)) loose.push(`${file}: ${s.trim()}`); });
        }
    }
    assert.deepEqual(loose, []);
});

test('no stylesheet hides a bare state class (.is-tucked): Home once took the marketkeeper off the Market that way', () => {
    const dir = new URL('../styles/', import.meta.url);
    const loose = [];
    for (const file of readdirSync(dir, { recursive: true }).filter((f) => f.endsWith('.css'))) {
        const css = readFileSync(new URL(file.replaceAll('\\', '/'), dir), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
        for (const [, selectors] of css.matchAll(/(?<=^|[{}])\s*([^{}@%]+)\{[^{}]*(?:display:\s*none|visibility:\s*hidden)/g)) {
            selectors.split(/,(?![^(]*\))/).forEach((s) => { if (/^\s*\.is-[\w-]+\s*$/.test(s)) loose.push(`${file}: ${s.trim()}`); });
        }
    }
    assert.deepEqual(loose, []);
});

test('the camera keeps gliding while the page is changed underneath it', () => {
    const turn = read('features/homeTurn.js');
    const name = turn.match(/TURN_SCRIPT_CLASSES = \['([\w-]+)'\]/)[1];
    assert.match(read('styles/home_village.css'), new RegExp(`\\.hv\\.${name} \\.hv-box \\{ transition: transform`));
    for (const home of ['features/home.js', 'mobile/home.js']) assert.match(read(home), /\.\.\.TURN_SCRIPT_CLASSES/, home);
});

test('while Lumi opens Home, nothing is drawn anew: unseen data goes in place, later data waits for the light', () => {
    for (const home of ['features/home.js', 'mobile/home.js']) {
        const js = read(home);
        assert.match(js, /=== 'light'/, home);
        assert.match(js, /gcq:home-open/, home);
        assert.match(js, /=== 'dark' && canTurnHome/, home);
    }
    assert.match(read('ui/homeArrival.js'), /new Event\('gcq:home-open'\)/);
    assert.match(read('styles/home_arrival.css'), /\.is-lumi-lit\.is-greeting-intro :is\([^)]*\.greeting-glint__band\) \{ animation: none; \}/);
});

test('the painted land is unpacked before it is drawn, so a redraw never shows it empty', () => {
    assert.doesNotMatch(read('features/homeVillage.mjs').match(/const picHtml[^\n]*/)[0], /decoding="async"/);
    assert.doesNotMatch(read('features/homeVillage.mjs').match(/fetchpriority="high"[^\n]*/)[0], /decoding="async"/);
    assert.doesNotMatch(read('features/homeRealmLife.js'), /replaceWith/);
});

test('Lumi knows every piece by what it is, moves all by her light\'s own clock, and lets nobody cut in before Home is open', () => {
    const js = read('ui/homeArrival.js');
    const name = js.match(/const nameOf = .*/)[0];
    assert.doesNotMatch(name, /index|children|offset/, 'a piece named by its place fades in again when something is put in front of it');
    assert.match(js, /document\.timeline\.currentTime - crossing\.startTime/);
    const app = read('app.js');
    const wait = app.slice(app.indexOf('function waitForLoadingScreenSettled'));
    assert.match(wait.slice(0, 1800), /gcq:home-open/);
});

test('the first live sky never writes the greeting a second time while it is being lit', () => {
    const js = read('features/homeGreeting.js');
    const body = js.slice(js.indexOf('export function refreshGreetingsInPlace'));
    assert.ok(body.indexOf("opening === 'light'") > 0 && body.indexOf("opening === 'light'") < body.indexOf('querySelectorAll'));
});
