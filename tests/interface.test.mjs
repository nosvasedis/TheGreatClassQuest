import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import fs, { readdirSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { CAST_TABS } from '../features/questRemote/remoteCore.mjs';
import { get, setAllSchoolClasses, setAllStudents, toSafeDisplayName } from '../state.js';
import { NAV_TABS } from '../templates/app/nav.js';
import { confirmLook } from '../ui/confirmLook.mjs';
import { createConnectionTeller, GONE_AFTER_MS } from '../ui/connectionCore.mjs';
import { escapeMayClose } from '../ui/deskKeys.mjs';
import { emptyStateHtml } from '../ui/emptyStateView.mjs';
import { bandPath, clothMask, clothPath, cordPath, DESKTOP_PINS, drapeHtml, PHONE_PINS } from '../ui/headerDrape.mjs';
import { heraldOverflow, heraldPlace, heraldReadingTime, heraldWasRead, isLongHerald } from '../ui/heraldCore.mjs';
import { HERALD_SIGNS, LUMI_FACES, lumiHerald } from '../ui/heraldLumi.mjs';
import { LUMI_GESTURES } from '../ui/lumiActing.mjs';
import { flightFrames, hermiteAt, LUMI_CYCLE_MS, LUMI_LANDS, lumiMoment, planEmerge, planFromAfar, planHome, planHop, planSwoop } from '../ui/lumiFlight.mjs';
import { DEFAULT_ORIGIN, modalOrigin, PRESS_FRESH_MS, tabDirection } from '../ui/motionCore.mjs';
import { NAV_ICON_BODIES, NAV_ICON_META, navIconSvg } from '../ui/navIcons.mjs';
import { beadAt, MAX_BEAD, MIN_BEAD, scrollFor } from '../ui/questRailCore.mjs';
import { strokesFor } from '../ui/quoteWriter.js';
import { CLOUD_TIMES, cloudLayers, cloudPaints, cloudShape, cloudSide, enterMove, mixHex, openMove, seeded, tabChangeLook } from '../ui/tabCloudCore.mjs';
import { readFileSync } from './helpers/source.mjs';

describe('Shared kit', () => {
const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8').replace(/\r\n/g, '\n');

test('a notice stays long enough to read, and problems stay longer', () => {
    const short = heraldReadingTime('Saved.', 1000, 'success');
    const long = heraldReadingTime('Could not save. Check the internet and try again.', 1000, 'success');
    assert.ok(short >= 2600);
    assert.ok(long > short);
    assert.ok(heraldReadingTime('Could not save.', 1000, 'error') > heraldReadingTime('Could not save.', 1000, 'success'));
    assert.equal(heraldReadingTime('Saved.', 9000, 'success'), 9000, 'a longer time asked for is kept');
    assert.ok(heraldReadingTime('x'.repeat(5000), 1000, 'error') <= 12000);
});

test('only long messages put their button on a line of its own', () => {
    assert.equal(isLongHerald('2 stars for Alex Pine'), false);
    assert.equal(isLongHerald('The Seal Book opens. 155 seals already earned this year.'), true);
    assert.equal(isLongHerald(undefined), false);
});

test('the question card dresses itself from its title', () => {
    assert.equal(confirmLook('Delete this class?').tone, 'danger');
    assert.equal(confirmLook('Remove this treasure?').tone, 'danger');
    assert.equal(confirmLook('Reset the month?').tone, 'danger');
    assert.equal(confirmLook('100 Star Milestone!').tone, 'milestone');
    assert.equal(confirmLook('End the lesson?').tone, 'default');
    for (const title of ['', undefined, null, 'Anything']) assert.match(confirmLook(title).icon, /^fa-[a-z-]+$/);
});

function fakeClock() {
    const said = [];
    let job = null;
    const teller = createConnectionTeller({
        tellGone: () => said.push('gone'),
        tellBack: () => said.push('back'),
        later: (run, ms) => { job = { run, ms }; return 7; },
        forget: () => { job = null; }
    });
    return { said, teller, pass: () => { const now = job; job = null; now?.run(); }, waits: () => job?.ms };
}

test('a blink of the Wi-Fi says nothing', () => {
    const { said, teller, pass, waits } = fakeClock();
    teller.lost();
    assert.equal(waits(), GONE_AFTER_MS);
    teller.found();
    pass();
    assert.deepEqual(said, []);
});

test('a real loss is told once, then its return once', () => {
    const { said, teller, pass } = fakeClock();
    teller.lost();
    teller.lost();
    pass();
    teller.lost();
    teller.found();
    teller.found();
    assert.deepEqual(said, ['gone', 'back']);
});

test('a ribbon hangs in the empty sky of the header, never over the title or the controls', () => {
    const header = { top: 0, bottom: 118, left: 353, right: 810 };
    const place = heraldPlace({ width: 1366, header });
    assert.equal(place.spot, 'sky');
    assert.ok(place.x >= header.left && place.x + place.width <= header.right);
    const wide = heraldPlace({ width: 1920, header: { ...header, right: 1360 } });
    assert.equal(wide.x + wide.width / 2, 960, 'in the middle when there is room');
    const tight = heraldPlace({ width: 1100, header: { ...header, right: 560 } });
    assert.equal(tight.spot, 'under');
    assert.ok(tight.y > header.bottom);
});

test('with a window open the ribbon keeps clear of its title and buttons', () => {
    assert.equal(heraldPlace({ width: 1366, free: true }).spot, 'top');
    assert.equal(heraldPlace({ width: 1366, free: false }).spot, 'corner');
    assert.equal(heraldPlace({ width: 390, phone: true, header: {} }).spot, 'top');
    assert.equal(heraldPlace({ width: 390, phone: true, free: false }).spot, 'top');
    for (const width of [320, 390, 768]) {
        const p = heraldPlace({ width, phone: true });
        assert.ok(p.x >= 0 && p.x + p.width <= width);
    }
});

test('three ribbons at most: a choice is never pushed out, a problem goes last', () => {
    const ok = { tone: 'success' };
    const bad = { tone: 'error' };
    const ask = { tone: 'info', sticky: true };
    assert.deepEqual(heraldOverflow([ok, ok, ok]), []);
    assert.deepEqual(heraldOverflow([bad, ok, ok, ok]), [1]);
    assert.deepEqual(heraldOverflow([ask, ok, bad, ok]), [1]);
    assert.deepEqual(heraldOverflow([ask, ask, ask, ok]), []);
    assert.equal(heraldWasRead(3000, 4000), true);
    assert.equal(heraldWasRead(500, 4000), false);
    assert.equal(heraldWasRead(99999, 0), false, 'one without a timer always comes back');
});

test('Lumi has a face and a sign for every kind of news, and her gradients never clash', () => {
    for (const face of LUMI_FACES) assert.match(lumiHerald(face, 'a1'), /id="hlb-a1"[\s\S]*url\(#hlb-a1\)/);
    for (const tone of ['success', 'error', 'warning', 'info', 'praise', 'undo']) assert.match(HERALD_SIGNS[tone], /<svg/);
});

test('Lumi acts out every mood: a gesture for her body, a living face, and no drawn part left still by a typo', () => {
    assert.deepEqual(Object.keys(LUMI_GESTURES).sort(), [...LUMI_FACES].sort());
    const css = read('styles/notifications.css').replace(/\r\n/g, '\n');
    for (const face of LUMI_FACES) {
        const { ms, frames } = LUMI_GESTURES[face];
        assert.ok(ms <= 1300, 'over before the words are read');
        assert.equal(frames[0].transform, 'none');
        assert.match(frames.at(-1).transform, /^(none|rotate\(360deg\))$/);
        const parts = [...css.matchAll(new RegExp(`\\[data-mood="${face}"\\] \\.(hl-[a-z]+)`, 'g'))].map((m) => m[1]);
        assert.ok(parts.length >= 2, `${face} has a living face`);
        for (const part of parts) assert.ok(lumiHerald(face).includes(`"${part}"`), `${face} draws ${part}`);
    }
    for (const [, name] of css.matchAll(/(?:animation: |, )(herald-mood-[\w-]+)/g)) assert.ok(css.includes(`@keyframes ${name} `), name);
});
});

describe('Empty state view', () => {
test('empty state shows an icon, a title and the next step', () => {
    const html = emptyStateHtml({ icon: 'fa-users', title: 'No adventurers yet', line: 'Add your first student.' });
    assert.match(html, /class="gcq-empty" role="status"/);
    assert.match(html, /<i class="fas fa-users" aria-hidden="true"><\/i>/);
    assert.match(html, /gcq-empty__title">No adventurers yet</);
    assert.match(html, /gcq-empty__line">Add your first student\.</);
});

test('empty state escapes text and accepts an emoji icon', () => {
    const html = emptyStateHtml({ icon: '🏕️', title: '<b>Tom</b>', size: 'sm' });
    assert.match(html, /gcq-empty gcq-empty--sm/);
    assert.match(html, /<span aria-hidden="true">🏕️<\/span>/);
    assert.match(html, /&lt;b&gt;Tom&lt;\/b&gt;/);
    assert.doesNotMatch(html, /gcq-empty__line/);
});
});

describe('Desk keys', () => {
test('Escape closes an open window that holds no work', () => {
    assert.equal(escapeMayClose({ key: 'Escape', open: true }), true);
    assert.equal(escapeMayClose({ key: 'Enter', open: true }), false);
    assert.equal(escapeMayClose({ key: 'Escape', open: false }), false);
});

test('Escape never throws away work, and leaves the key to a window on top', () => {
    assert.equal(escapeMayClose({ key: 'Escape', open: true, hasWork: true }), false);
    assert.equal(escapeMayClose({ key: 'Escape', open: true, covered: true }), false);
    assert.equal(escapeMayClose({ key: 'Escape', open: true, prevented: true }), false);
});
});

describe('Motion', () => {
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const view = { width: 1000, height: 800 };

test('a window leans in from the side that was pressed', () => {
    const left = modalOrigin({ x: 0, y: 0, at: 100 }, view, 200);
    const right = modalOrigin({ x: 1000, y: 800, at: 100 }, view, 200);
    assert.ok(left.x < 0 && left.y < 0);
    assert.deepEqual(right, { x: -left.x, y: -left.y });
    assert.deepEqual(modalOrigin({ x: 500, y: 400, at: 100 }, view, 200), { x: 0, y: 0 });
});

test('no press, an old press or odd numbers fall back to a short lift', () => {
    const press = { x: 10, y: 10, at: 0 };
    assert.deepEqual(modalOrigin(null, view, 0), DEFAULT_ORIGIN);
    assert.deepEqual(modalOrigin(press, view, PRESS_FRESH_MS + 1), DEFAULT_ORIGIN);
    assert.deepEqual(modalOrigin(press, { width: 0, height: 0 }, 10), DEFAULT_ORIGIN);
    assert.deepEqual(modalOrigin({ x: NaN, y: 1, at: 0 }, view, 10), DEFAULT_ORIGIN);
});

test('a tab arrives from its own side of the bar', () => {
    const bar = ['home', 'award', 'shop'];
    assert.equal(tabDirection(bar, 'home', 'shop'), 1);
    assert.equal(tabDirection(bar, 'shop', 'award'), -1);
    assert.equal(tabDirection(bar, 'home', 'options'), 0);
    assert.equal(tabDirection(bar, undefined, 'home'), 0);
});

function cssFiles(dir) {
    return fs.readdirSync(path.join(root, dir), { withFileTypes: true }).flatMap((entry) => {
        const rel = `${dir}/${entry.name}`;
        if (entry.isDirectory()) return cssFiles(rel);
        return entry.name.endsWith('.css') ? [rel] : [];
    });
}

// Keyframe names are global. Most sheets load with their screen, so two sheets sharing a name
// means opening one screen changes the motion of another until the page is reloaded.
test('no two stylesheets define the same animation name', () => {
    const owner = new Map();
    const clashes = [];
    for (const file of ['styles', 'features', 'mobile/styles'].flatMap(cssFiles)) {
        const css = readFileSync(path.join(root, file), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
        for (const name of new Set([...css.matchAll(/@keyframes\s+([\w-]+)/g)].map((m) => m[1]))) {
            if (owner.has(name)) clashes.push(`${name}: ${owner.get(name)} and ${file}`);
            else owner.set(name, file);
        }
    }
    assert.deepEqual(clashes, []);
});
});

describe('Nav icons', () => {
const read = (file) => readFileSync(new URL(`../${file}`, import.meta.url), 'utf8').replace(/\r\n/g, '\n');
const css = read('styles/nav_icons.css');

test('every tab has its own drawn icon wherever the app names it', () => {
    const phone = [...read('mobile/templates.js').matchAll(/(?:moreItem\(|tabIcon\(|data-tab=")'?([a-z-]+-tab)/g)].map((m) => m[1]);
    for (const tab of [...NAV_TABS.map((t) => t.tab), ...CAST_TABS.map((t) => t.tab), ...phone, 'options-tab', 'manage-students-tab', 'more']) {
        assert.ok(navIconSvg(tab), `${tab} has no icon`);
        assert.ok(NAV_ICON_META[tab]?.label);
    }
    assert.equal(navIconSvg('fa-star'), null, 'a glyph name is not a drawn icon');
});

test('icons share no ids: the same one is on the page several times', () => {
    for (const [tab, body] of Object.entries(NAV_ICON_BODIES)) assert.doesNotMatch(body, /url\(#|\sid="/, tab);
});

test('every moving part of an icon has a movement, and every movement a part', () => {
    const parts = new Set([...Object.values(NAV_ICON_BODIES).join('').matchAll(/gcq-np-[a-z0-9-]+/g)].map((m) => m[0]));
    const play = css.slice(css.indexOf(':is(.nav-button--chosen'), css.indexOf('@keyframes'));
    for (const part of parts) {
        if (part === 'gcq-np-sheet') continue; // the scroll's page stays still between its rollers
        assert.match(play, new RegExp(`\\.${part}[ ,{]`), `${part} never moves`);
    }
    for (const [, part] of play.matchAll(/& \.(gcq-np-[a-z0-9-]+)/g)) assert.ok(parts.has(part), `${part} is not drawn`);
    for (const [, name] of play.matchAll(/animation: (gcq-np-[a-z-]+)/g)) assert.match(css, new RegExp(`@keyframes ${name} \\{`));
});
});

describe('Tab cloud', () => {
const source = (path) => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8').replace(/\r\n/g, '\n');

test('the cloud plays only when a teacher watches one tab give way to another', () => {
    assert.equal(tabChangeLook({ hasCurrent: true }), 'cloud');
    assert.equal(tabChangeLook({ hasCurrent: false }), 'none', 'first opening of the app');
    for (const reason of ['quiet', 'pageHidden', 'appHidden', 'loading', 'projector']) {
        assert.equal(tabChangeLook({ hasCurrent: true, [reason]: true }), 'none', reason);
        assert.equal(tabChangeLook({ hasCurrent: true, reducedMotion: true, [reason]: true }), 'none', reason);
    }
    assert.equal(tabChangeLook({ hasCurrent: true, reducedMotion: true }), 'fade');
});

test('it comes from the side the tab sits on; tabs off the bar come from the right', () => {
    assert.equal(cloudSide(1), 1);
    assert.equal(cloudSide(-1), -1);
    assert.equal(cloudSide(0), 1);
});

test('the show stays quick: covered, drawn and readable within 0.7 s when the tab is light', () => {
    const { cover, minHold, readable, open } = CLOUD_TIMES;
    assert.ok(cover + minHold + readable <= 600);
    assert.ok(cover + minHold + open <= 1100);
    assert.ok(readable < open);
});

test('a cloud has the same shape every time, and its puffs stay inside its box', () => {
    const a = seeded(5);
    const b = seeded(5);
    assert.deepEqual([a(), a(), a()], [b(), b(), b()]);
    for (const [w, h] of [[1366, 768], [1920, 1080], [390, 844]]) {
        for (const name of ['left', 'right', 'heart', 'wisp']) {
            const shape = cloudShape(name, w, h);
            assert.deepEqual(shape, cloudShape(name, w, h));
            for (const { x, y, r } of shape.puffs) {
                assert.ok(x - r >= -1 && y - r >= -1 && x + r <= shape.box.w + 1 && y + r <= shape.box.h + 1, `${name} ${w}x${h}`);
            }
        }
    }
});

test('the closed cloud leaves no gap on any window, even without its far layers', () => {
    for (const [w, h] of [[1024, 768], [1366, 768], [1920, 1080], [2560, 1080], [390, 844], [844, 390]]) {
        const halves = ['left', 'right'].map((name) => cloudShape(name, w, h));
        const covered = (px, py) => halves.some(({ box, body, puffs }) => {
            const x = px - box.x;
            const y = py - box.y;
            return ((x - body.x) / body.rx) ** 2 + ((y - body.y) / body.ry) ** 2 <= 1
                || puffs.some((p) => (x - p.x) ** 2 + (y - p.y) ** 2 <= (p.r * 0.97) ** 2);
        });
        for (let i = 0; i <= 40; i += 1) {
            for (let j = 0; j <= 40; j += 1) assert.ok(covered((i / 40) * w, (j / 40) * h), `gap at ${i}/40, ${j}/40 of ${w}x${h}`);
        }
    }
});

test('the lite cloud keeps both halves and the heart, with fewer layers', () => {
    const full = cloudLayers();
    const lite = cloudLayers({ lite: true });
    assert.deepEqual(lite.map((l) => l.id), ['left', 'right', 'heart']);
    assert.ok(full.length > lite.length);
});

test('layers come in from the chosen side, end in place, and part to both sides', () => {
    const [left, right] = cloudLayers({ lite: true });
    const x = (frame) => Number(/translate3d\((-?\d+)px/.exec(frame.transform)[1]);
    for (const side of [1, -1]) {
        for (const layer of [left, right]) {
            const { keyframes } = enterMove(layer, side, 1000, 600);
            assert.equal(Math.sign(x(keyframes[0])), side);
            assert.equal(x(keyframes[1]), 0);
            assert.equal(keyframes[1].transform, openMove(layer, side, 1000, 600).keyframes[0].transform);
        }
        assert.ok(x(openMove(left, side, 1000, 600).keyframes.at(-1)) < 0);
        assert.ok(x(openMove(right, side, 1000, 600).keyframes.at(-1)) > 0);
    }
    for (const layer of cloudLayers()) {
        const frames = [...enterMove(layer, 1, 1000, 600).keyframes, ...openMove(layer, 1, 1000, 600).keyframes];
        frames.forEach((frame) => assert.ok(Object.keys(frame).every((key) => ['transform', 'opacity', 'offset'].includes(key))));
        assert.equal(frames.at(-1).opacity, 0);
    }
});

test('the paints come from the bar colours, darker at night, with a calm default', () => {
    assert.equal(mixHex('#000000', '#ffffff', 0.5), '#808080');
    const day = cloudPaints('#ea580c', '#fdba74');
    assert.deepEqual(Object.keys(day), ['full', 'pale', 'bright']);
    assert.notDeepEqual(day, cloudPaints('#0284c7', '#7dd3fc'));
    assert.notDeepEqual(day, cloudPaints('#ea580c', '#fdba74', { night: true }));
    Object.values(cloudPaints('', '')).flat().forEach((hex) => assert.match(hex, /^#[0-9a-f]{6}$/));
});

test('the cloud passes over the header, under the bottom bar and every window', () => {
    const css = source('styles/tab_cloud.css');
    const cloud = Number(/\.tab-cloud \{[^}]*z-index: (\d+)/.exec(css)[1]);
    const bar = Number(/#bottom-nav-bar,[^}]*z-index: (\d+)/.exec(css)[1]);
    const header = Number(/#award-header-atmosphere \{[^}]*z-index: (\d+)/.exec(source('styles/nav.css'))[1]);
    assert.ok(header < cloud && cloud < bar && bar < 70);
});
});

describe('Header drape', () => {
const read = (file) => readFileSync(new URL(`../${file}`, import.meta.url), 'utf8').replace(/\r\n/g, '\n');

test('the cord hangs from every star and runs past both edges of the header', () => {
    for (const pins of [DESKTOP_PINS, PHONE_PINS]) {
        const cord = cordPath(pins);
        for (const x of pins) assert.ok(cord.includes(` ${x * 10} 3`), `the cord is pinned at ${x}%`);
        const xs = [...cord.matchAll(/(-?[\d.]+) 3(?=Q|$)/g)].map((m) => Number(m[1]));
        assert.ok(Math.min(...xs) <= 0, 'starts at or before the left edge');
        assert.ok(Math.max(...xs) >= 1000, 'ends at or after the right edge');
        assert.equal(clothPath(pins).startsWith(cord), true, 'the cloth ends exactly on the cord');
        assert.match(bandPath(pins, 4), /Z$/);
    }
});

test('the stylesheets cut the sky with the same drape the cord follows', () => {
    assert.ok(read('styles/header_flourish.css').includes(clothMask(DESKTOP_PINS)), 'desktop --drape is out of step with ui/headerDrape.mjs');
    assert.ok(read('mobile/styles/chrome.css').includes(clothMask(PHONE_PINS)), 'phone --drape is out of step with ui/headerDrape.mjs');
});

test('the stars sit on the pins, and the cord keeps the class the Award sky unwraps', () => {
    const beads = (src) => [...src.matchAll(/--x: (\d+)%/g)].map((m) => Number(m[1]));
    const without50 = (pins) => pins.filter((x) => x !== 50);
    for (const x of without50(DESKTOP_PINS)) assert.ok(beads(read('templates/app/header.js')).includes(x), `desktop star at ${x}%`);
    for (const x of without50(PHONE_PINS)) assert.ok(beads(read('mobile/templates.js')).includes(x), `phone star at ${x}%`);
    assert.match(drapeHtml(DESKTOP_PINS, 'gcq-header-trim__thread'), /^<span class="gcq-header-trim__thread">/);
});
});

describe('Lumi flight', () => {
const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8').replace(/\r\n/g, '\n');
const seat = { x: 403, y: 47, s: 1 };
const end = (keys) => keys[keys.length - 1];

test('Lumi in the air leaves from there and comes back to the same moment of her flight', () => {
    for (const share of [0.03, 0.12, 0.25, 0.39]) {
        const now = lumiMoment(share * LUMI_CYCLE_MS);
        assert.equal(now.flying, true);
        assert.ok(Math.abs(now.resume - share) < 1e-9);
        assert.ok(Math.abs(lumiMoment((share + 3) * LUMI_CYCLE_MS).resume - share) < 1e-6, 'any round of the cycle');
    }
    // Still fading in: she goes at once, but comes back fully there.
    const early = lumiMoment(0.01 * LUMI_CYCLE_MS);
    assert.ok(early.flying && early.from < early.resume);
});

test('Lumi who is the star comes out of it and lands on it again', () => {
    for (const ms of [-1500, 0, 0.45 * LUMI_CYCLE_MS, 0.7 * LUMI_CYCLE_MS, 0.99 * LUMI_CYCLE_MS]) {
        assert.deepEqual(lumiMoment(ms), { flying: false, from: LUMI_LANDS, resume: LUMI_LANDS });
    }
});

test('her moments match the header flight in the stylesheet', () => {
    const css = read('styles/header_flourish.css');
    assert.equal(Number(css.match(/--pixie-cycle: (\d+)s/)[1]) * 1000, LUMI_CYCLE_MS);
    const fly = css.match(/@keyframes gcq-pixie-fly \{[\s\S]*?\n\}/)[0];
    assert.match(fly, new RegExp(`\\n    ${LUMI_LANDS * 100}% \\{ offset-distance: 100%`));
    assert.match(fly, /\n {4}3% \{ opacity: 1/);
});

test('every errand starts where she is and ends exactly at its goal, without leaving the top of the screen', () => {
    const air = { x: 180, y: 34, vx: 0.05, vy: 0.02, s: 0.23 };
    const home = { x: 249, y: 47, vx: -0.03, vy: 0.01, s: 0.23 };
    const plans = [
        [planSwoop(air, seat), air, seat],
        [planEmerge({ x: 249, y: 48 }, seat), { x: 249, y: 48 }, seat],
        [planHop(seat, { x: 390, y: 20, s: 0.5 }), seat, { x: 390, y: 20, s: 0.5 }],
        [planHome(seat, home), seat, home],
    ];
    for (const [keys, from, to] of plans) {
        const T = end(keys).t;
        const a = hermiteAt(keys, 0);
        const b = hermiteAt(keys, T);
        assert.deepEqual([a.x, a.y], [from.x, from.y]);
        assert.ok(Math.hypot(b.x - to.x, b.y - to.y) < 0.01 && Math.abs(b.scale - to.s) < 1e-9);
        for (let i = 1; i < keys.length; i += 1) assert.ok(keys[i].t > keys[i - 1].t, 'time only goes forward');
        for (let t = 0; t <= T; t += 10) assert.ok(hermiteAt(keys, t).y > -14, 'she stays in sight');
    }
    // She takes up her flight with the speed she left it with.
    const back = hermiteAt(planHome(seat, home), end(planHome(seat, home)).t);
    assert.ok(Math.abs(back.vx - home.vx) < 1e-9 && Math.abs(back.vy - home.vy) < 1e-9);
});

test('flight frames hold only cheap properties and end upright', () => {
    const { fly, body, tail, duration } = flightFrames(planFromAfar(seat), { size: 82, turn: 1, tilt: 10 });
    assert.ok(duration > 0);
    for (const frame of [...fly, ...body, ...tail]) assert.deepEqual(Object.keys(frame).filter((k) => !['offset', 'transform', 'opacity'].includes(k)), []);
    assert.equal(body.at(-1).transform, 'rotate(360deg)');
});
});

describe('Quote writer strokes', () => {
test('the quill has strokes for every plain letter, digit and mark a quote uses', () => {
    for (const ch of 'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789.,!?\'"-:;()…') {
        assert.ok(strokesFor(ch), `no strokes for ${ch}`);
    }
});

test('curly quotes, long dashes and accents are written as their plain twins', () => {
    for (const [ch, plain] of [['\u2019', "'"], ['\u201C', '"'], ['\u2014', '-'], ['\u00E9', 'e']]) {
        assert.deepEqual(strokesFor(ch), strokesFor(plain));
    }
});

test('a letter the quill does not know gets no made-up squiggle', () => {
    for (const ch of ['Γ', 'ώ', '🌟']) assert.equal(strokesFor(ch), null);
});
});

describe('Clock', () => {
test('one shared interval serves every listener and stops when the last leaves', async (t) => {
    t.mock.timers.enable({ apis: ['setInterval'] });
    const { onSecond, clockStatus } = await import('../utils/clock.mjs');
    let a = 0;
    let b = 0;
    const stopA = onSecond(() => { a += 1; });
    const stopB = onSecond(() => { b += 1; });
    assert.deepEqual(clockStatus(), { listeners: 2, running: true });

    t.mock.timers.tick(3000);
    assert.equal(a, 3);
    assert.equal(b, 3);

    stopA();
    stopA(); // stopping twice is harmless
    t.mock.timers.tick(1000);
    assert.equal(a, 3);
    assert.equal(b, 4);

    stopB();
    assert.deepEqual(clockStatus(), { listeners: 0, running: false });
});

test('a failing listener does not stop the others', async (t) => {
    t.mock.timers.enable({ apis: ['setInterval'] });
    const { onSecond } = await import('../utils/clock.mjs');
    const warn = t.mock.method(console, 'warn', () => {});
    let ok = 0;
    const stopBad = onSecond(() => { throw new Error('boom'); });
    const stopGood = onSecond(() => { ok += 1; });
    t.mock.timers.tick(1000);
    assert.equal(ok, 1);
    assert.equal(warn.mock.callCount(), 1);
    stopBad();
    stopGood();
});
});

describe('Render scheduler', () => {
test('render scheduler coalesces invalidations to one render per key per frame', async () => {
  let queuedFrame = null;
  globalThis.requestAnimationFrame = (callback) => {
    queuedFrame = callback;
    return 1;
  };
  globalThis.cancelAnimationFrame = () => {};

  const { scheduleRender, cancelScheduledRenders } = await import('../utils/renderScheduler.js');
  const calls = [];
  scheduleRender('home', () => calls.push('old-home'));
  scheduleRender('home', () => calls.push('latest-home'));
  scheduleRender('other', () => calls.push('other'));
  assert.deepEqual(calls, []);
  queuedFrame();
  assert.deepEqual(calls, ['latest-home', 'other']);

  scheduleRender('cancelled', () => calls.push('cancelled'));
  cancelScheduledRenders();
  assert.deepEqual(calls, ['latest-home', 'other']);
  delete globalThis.requestAnimationFrame;
  delete globalThis.cancelAnimationFrame;
});
});

describe('Quest rail', () => {
const page = { view: 500, full: 2000, rail: 400 };

test('the bead shows how much of the page is seen and how far it has travelled', () => {
    assert.deepEqual(beadAt({ ...page, top: 0 }), { size: 100, share: 0, y: 0 });
    assert.deepEqual(beadAt({ ...page, top: 750 }), { size: 100, share: 0.5, y: 150 });
    assert.equal(beadAt({ ...page, top: 1500 }).y, 300);
    assert.equal(beadAt({ ...page, top: 9999 }).y, 300, 'never leaves the rail');
    assert.equal(beadAt({ ...page, full: 600, top: 0 }).size, MAX_BEAD, 'never a long bar');
    assert.equal(beadAt({ ...page, full: 90000, top: 0 }).size, MIN_BEAD, 'always large enough to catch');
});

test('no bead when there is nothing to scroll', () => {
    assert.equal(beadAt({ ...page, full: 501, top: 0 }), null);
    assert.equal(beadAt({ view: 0, full: 0, top: 0, rail: 0 }), null);
});

test('pulling the bead lands on the same place it shows', () => {
    const { size, y } = beadAt({ ...page, top: 600 });
    assert.equal(scrollFor(y, { ...page, size }), 600);
    assert.equal(scrollFor(-50, { ...page, size }), 0);
    assert.equal(scrollFor(5000, { ...page, size }), 1500);
});

test('the page keeps its full width: <main> hides its own bar and wears the rail', () => {
    const read = (f) => readFileSync(new URL(`../${f}`, import.meta.url), 'utf8');
    assert.match(read('templates/app/tabs/index.js'), /<main class="[^"]*quest-railed/);
    assert.match(read('styles/scrollbars.css'), /\.quest-railed \{ scrollbar-width: none; \}/);
    // One look everywhere: these two properties would switch the drawn scrollbar off in Chrome.
    for (const dir of ['styles', 'mobile/styles', 'features/campfire']) {
        for (const f of readdirSync(new URL(`../${dir}/`, import.meta.url)).filter((n) => n.endsWith('.css') && n !== 'scrollbars.css')) {
            assert.doesNotMatch(read(`${dir}/${f}`), /scrollbar-width: ?thin|scrollbar-color:/, `${dir}/${f}`);
        }
    }
});
});

describe('State safe names', () => {
test('names that could inject markup are neutralised when entering app state', () => {
  assert.equal(toSafeDisplayName('<img src=x onerror=alert(1)>'), '‹img src=x onerror=alert(1)›');
  assert.equal(toSafeDisplayName('x" onerror="alert(1)'), 'x” onerror=”alert(1)');
  assert.equal(toSafeDisplayName("O'Brien & Sons"), "O'Brien & Sons");

  const students = [{ id: 's1', name: 'Maria' }, { id: 's2', name: '<b>Nikos</b>' }];
  setAllStudents(students);
  assert.equal(get('allStudents')[0], students[0]);
  assert.equal(get('allStudents')[1].name, '‹b›Nikos‹/b›');

  const classes = [{ id: 'c1', name: 'Star Seekers' }];
  setAllSchoolClasses(classes);
  assert.equal(get('allSchoolClasses'), classes);
});
});
