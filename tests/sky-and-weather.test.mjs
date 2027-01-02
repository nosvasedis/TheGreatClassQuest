import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, statSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { heavensAt, moonPosition, paintedPlace, sunPosition } from '../features/heavensPlan.mjs';
import { CLOUD_FILES } from '../features/skyCloudFiles.mjs';
import { cloudLight, cloudLightKey, paintCloudLight } from '../features/skyCloudLight.mjs';
import { approxSunTimes, loadingSkyPlan, readSkyMemory, rememberSkyReading, rememberSunTimes, SKY_MEMORY_FRESH_MS } from '../features/skyMemory.mjs';
import { bannerText, celebrating, CHEERS } from '../features/skyTheater/banner.js';
import { ACTS, braves, getAct } from '../features/skyTheater/catalog.js';
import { FLIGHTS, leanAt } from '../features/skyTheater/flights.js';
import { GAP_MS, nextVisitAt, OPENER_MS, pickVisitor, REMEMBER, weigh } from '../features/skyTheater/scheduler.js';
import { SHEETS } from '../features/skyTheater/sheets.mjs';
import { cloudCountFor, cloudLayout, conditionForCode, resolveSkyLight, resolveSkyScene, sceneLayoutKey, SHAPE_POOLS, SHAPE_VARIANTS, windForReading } from '../features/skyWeather.mjs';
import { buildCloudsHtml, buildWeatherFxHtml, weatherGlyphSvg } from '../features/skyWeatherArt.js';
import { getWeatherCardHtml, hoursStripHtml } from '../features/weatherCard.js';
import { openMeteoUrl, pickUpcomingHours, readingFromMetNorway, readingFromOpenMeteo, weatherNumber, WMO_CODES, wmoFromMetSymbol } from '../features/weatherProviders.mjs';
import { resolveWeatherTheme } from '../features/weatherTheme.js';
import { heavensHtml, starsHtml } from '../ui/heavens.js';
import { readFileSync } from './helpers/source.mjs';

describe('Heavens', () => {
const near = (a, b, by, what) => assert.ok(Math.abs(a - b) <= by, `${what}: ${a}, not ${b}`);
const MINUTE = 60000;

test('the sun stands on the horizon at sunrise and sunset, and due south at noon', () => {
    for (const day of [Date.UTC(2026, 5, 21, 9), Date.UTC(2026, 11, 21, 9), Date.UTC(2026, 2, 20, 9)]) {
        const { sunrise, sunset } = approxSunTimes(day);
        near(sunPosition(sunrise).altitude, -0.8, 0.7, 'sunrise');
        near(sunPosition(sunset).altitude, -0.8, 0.7, 'sunset');
        near(sunPosition((sunrise + sunset) / 2).azimuth, 0, 1.5, 'noon');
    }
});

test('a full moon stands opposite the sun, a new one beside it', () => {
    const full = Date.UTC(2026, 10, 24, 15); // full moon on 24 November 2026, 14:53 UTC
    near(moonPosition(full).altitude, -sunPosition(full).altitude, 7, 'full moon');
    const fresh = Date.UTC(2026, 10, 9, 7); // new moon on 9 November 2026, 07:02 UTC
    near(moonPosition(fresh).altitude, sunPosition(fresh).altitude, 7, 'new moon');
});

test('both cross the painted sky from left to right, in steps too small to see', () => {
    const { sunrise, sunset } = approxSunTimes(Date.UTC(2026, 10, 3, 9));
    const scene = { sun: true, moon: true, stars: true };
    let last = null;
    for (let at = sunrise + 10 * MINUTE; at < sunset - 10 * MINUTE; at += MINUTE / 4) {
        const { sun } = heavensAt(at, { scene });
        if (last) {
            assert.ok(sun.x > last.x);
            assert.ok((sun.x - last.x) * 1920 < 1 && Math.abs(sun.up - last.up) * 500 < 1, `a jump at ${new Date(at).toISOString()}`);
        }
        last = sun;
    }
    assert.ok(paintedPlace({ altitude: 75, azimuth: 0 }).up > paintedPlace({ altitude: 28, azimuth: 0 }).up, 'higher in summer');
});

test('nothing shows that the clouds or the horizon hide', () => {
    const noon = Date.UTC(2026, 10, 3, 10);
    assert.equal(heavensAt(noon, { scene: { sun: false } }).sun.shown, false);
    assert.equal(heavensAt(noon, { scene: { sun: true } }).sun.shown, true);
    assert.equal(heavensAt(Date.UTC(2026, 10, 3, 19, 30), { scene: { moon: true } }).moon.shown, false, 'the moon is not up');
    assert.equal(heavensAt(noon, {}).stars, '0');
    assert.equal(heavensAt(noon, { scene: { stars: true } }).stars, 'dim');
});

test('every copy of the sky has the very same stars', () => {
    assert.ok(heavensHtml().includes(starsHtml()));
    const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8');
    for (const path of ['templates/app/header.js', 'templates/roles.js', 'mobile/templates.js']) assert.match(read(path), /header-night-stars[^\n]*\$\{starsHtml\(\)\}/, path);
});
});

describe('Sky clouds', () => {
const bright = (px) => px[0] + px[1] + px[2];
const paint = (record, scene, options) => paintCloudLight(Uint8ClampedArray.from(record), cloudLight(scene), options);

test('every cloud picture exists and stays small', () => {
    let total = 0;
    for (const [w, h, address] of Object.values(CLOUD_FILES).flat()) {
        const file = fileURLToPath(address);
        assert.ok(existsSync(file), file);
        assert.ok(w > h && w <= 640, file);
        total += statSync(file).size;
    }
    assert.ok(total < 400 * 1024, `the whole family weighs ${total} bytes`);
});

test('the lit side is brighter than the shaded side in every sky', () => {
    for (const light of ['dawn', 'day', 'golden', 'twilight', 'night']) for (const tone of ['fair', 'grey', 'rain', 'storm', 'snow', 'fog', 'ice']) {
        const scene = { light, tone, isNight: light === 'night' || light === 'twilight' };
        assert.ok(bright(paint([230, 40, 220, 255], scene)) > bright(paint([10, 10, 20, 255], scene)) + 60, cloudLightKey(scene));
    }
});

test('a mirrored cloud takes the other sun, and the shape is never touched', () => {
    const day = { light: 'day', tone: 'fair' };
    const record = [240, 10, 90, 180];
    const plain = paint(record, day);
    const flipped = paint(record, day, { flipped: true });
    assert.ok(bright(plain) > bright(flipped));
    assert.deepEqual([plain[3], flipped[3]], [180, 180]);
    assert.deepEqual([...paint([9, 9, 9, 0], day)], [9, 9, 9, 0]);
});

test('storms are darker than fair weather, and far clouds fade into the air', () => {
    const record = [200, 100, 160, 255];
    assert.ok(bright(paint(record, { light: 'day', tone: 'storm' })) < bright(paint(record, { light: 'day', tone: 'fair' })) - 150);
    const contrast = (far) => bright(paint([240, 0, 240, 255], { light: 'day' }, { far })) - bright(paint([0, 0, 0, 255], { light: 'day' }, { far }));
    assert.ok(contrast(1) < contrast(0) * 0.5);
});

test('a low sun warms a grey sky, and an unknown sky is a fair day', () => {
    assert.ok(cloudLight({ light: 'golden', tone: 'grey' }).sun[2] < cloudLight({ light: 'day', tone: 'grey' }).sun[2]);
    assert.deepEqual(cloudLight({}), cloudLight({ light: 'day', tone: 'fair' }));
});
});

describe('Sky memory', () => {
function memoryStorage() {
    const data = new Map();
    return {
        getItem: (k) => (data.has(k) ? data.get(k) : null),
        setItem: (k, v) => data.set(k, String(v)),
    };
}

const ATHENS = { latitude: 37.9667, longitude: 23.7167 };
const utcHours = (ms) => {
    const d = new Date(ms);
    return d.getUTCHours() + d.getUTCMinutes() / 60;
};

test('approxSunTimes gives Athens sunrise and sunset within a few minutes', () => {
    // 1 November: about 04:50 and 15:20 UTC.
    const nov = approxSunTimes(Date.UTC(2026, 10, 1, 9), ATHENS);
    assert.ok(Math.abs(utcHours(nov.sunrise) - 4.83) < 0.15, `sunrise ${utcHours(nov.sunrise)}`);
    assert.ok(Math.abs(utcHours(nov.sunset) - 15.33) < 0.15, `sunset ${utcHours(nov.sunset)}`);
    // 21 June: about 03:02 and 17:51 UTC.
    const jun = approxSunTimes(Date.UTC(2026, 5, 21, 9), ATHENS);
    assert.ok(Math.abs(utcHours(jun.sunrise) - 3.03) < 0.15, `sunrise ${utcHours(jun.sunrise)}`);
    assert.ok(Math.abs(utcHours(jun.sunset) - 17.85) < 0.15, `sunset ${utcHours(jun.sunset)}`);
});

test('loadingSkyPlan works out the sun with no memory and asks nothing', () => {
    const plan = loadingSkyPlan(Date.UTC(2026, 10, 1, 9), { storage: memoryStorage() });
    assert.equal(plan.weather, null);
    assert.equal(plan.place, null);
    assert.ok(plan.sun.sunset > plan.sun.sunrise);
});

test('a fresh reading is used; an old one is not, but its place is kept for asking', () => {
    const storage = memoryStorage();
    const t0 = new Date(2026, 10, 1, 9, 0).getTime();
    rememberSkyReading({ code: 63, cloudCover: 90, windSpeed: 20, windDirection: 90, location: ATHENS }, { now: t0, storage });
    const fresh = loadingSkyPlan(t0 + 10 * 60 * 1000, { storage });
    assert.deepEqual(fresh.weather, { code: 63, cloudCover: 90, windSpeed: 20, windDirection: 90 });
    assert.deepEqual(fresh.place, ATHENS);
    const stale = loadingSkyPlan(t0 + SKY_MEMORY_FRESH_MS + 1, { storage });
    assert.equal(stale.weather, null);
    assert.deepEqual(stale.place, ATHENS);
});

test('remembered sun times carry over to today at the same clock time', () => {
    const storage = memoryStorage();
    const yesterday = new Date(2026, 9, 31, 12, 0).getTime();
    rememberSunTimes({ sunrise: new Date(2026, 9, 31, 6, 49).getTime(), sunset: new Date(2026, 9, 31, 17, 21).getTime() }, { now: yesterday, storage });
    const plan = loadingSkyPlan(new Date(2026, 10, 1, 8, 0).getTime(), { storage });
    assert.equal(plan.sun.sunrise, new Date(2026, 10, 1, 6, 49).getTime());
    assert.equal(plan.sun.sunset, new Date(2026, 10, 1, 17, 21).getTime());
});

test('nonsense is ignored and broken storage never throws', () => {
    const storage = memoryStorage();
    rememberSkyReading({ code: null }, { storage });
    rememberSunTimes({ sunrise: 10, sunset: 5 }, { storage });
    assert.equal(readSkyMemory(storage), null);
    const broken = { getItem: () => { throw new Error('blocked'); }, setItem: () => { throw new Error('blocked'); } };
    assert.doesNotThrow(() => rememberSkyReading({ code: 0 }, { storage: broken }));
    assert.ok(loadingSkyPlan(Date.now(), { storage: broken }).sun);
});
});

describe('Sky theater', () => {
const seeded = (seed) => () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
const day = (m, d, h = 10) => new Date(2026, m, d, h);

test('every visitor has a flight and its pictures for day and night', () => {
    for (const act of ACTS) {
        assert.ok(FLIGHTS[act.flight], `${act.id}: unknown flight ${act.flight}`);
        assert.ok(SHEETS[act.id]?.n > 0, `${act.id}: no sheet`);
        for (const light of ['day', 'night']) assert.ok(existsSync(new URL(`../assets/sky-theater/${act.id}-${light}.webp`, import.meta.url)), `${act.id}-${light}`);
    }
    for (let d = 0; d < 7; d += 1) assert.equal(ACTS.filter((a) => a.days?.includes(d)).length, 2, `weekday ${d}`);
});

test('flights start and end out of sight and never jump on the way', () => {
    for (const [name, make] of Object.entries(FLIGHTS)) for (const dir of [1, -1]) for (const [W, H] of [[1500, 109], [390, 124]]) {
        const c = { W, H, w: 80, h: 60, dir, rng: seeded(dir + 9), tail: name === 'tow' ? 260 : 0, open: W > 700 ? [500, 1000] : [0, W] };
        const f = make(c); const out = (p) => p.x <= -30 || p.x >= W + 30 || p.y <= -20 || p.y >= H;
        assert.ok(f.duration >= 3000 && f.duration <= 21000, `${name}: ${f.duration} ms`);
        assert.ok(out(f.at(0)), `${name} ${W}: starts in view`); assert.ok(out(f.at(1)), `${name} ${W}: ends in view`);
        let seen = false; let last = f.at(0);
        for (let i = 1; i <= 600; i += 1) {
            const p = f.at(i / 600); const r = leanAt(f, i / 600, dir);
            assert.ok([p.x, p.y, r, p.s ?? 1].every(Number.isFinite), `${name}: not a number`);
            assert.ok(Math.hypot(p.x - last.x, p.y - last.y) < 26, `${name} ${W}: jumps at ${i / 600}`);
            if (!out(p)) seen = true; last = p;
        }
        assert.ok(seen, `${name}: never seen`);
        for (const q of f.cues || []) assert.ok(q.at >= 0 && q.at <= 1);
    }
});

test('the first visit comes soon, the next ones well apart', () => {
    const now = 1e12;
    for (const r of [0, 0.5, 0.999]) {
        const first = nextVisitAt(now, 0, () => r) - now; assert.ok(first >= OPENER_MS[0] && first <= OPENER_MS[1]);
        const next = nextVisitAt(now, now, () => r) - now; assert.ok(next >= GAP_MS[0] && next <= GAP_MS[1]);
    }
    // A reload long after the last visit does not send somebody up at once.
    assert.equal(nextVisitAt(now, now - 9e6, () => 0) - now, OPENER_MS[0]);
});

test('the day, the season and the weather choose who comes', () => {
    const rain = { precip: 'rain' };
    assert.equal(braves(getAct('balloon'), { scene: rain }), false);
    assert.equal(braves(getAct('kite'), { scene: { wind: { level: 'gale' } } }), false);
    assert.equal(braves(getAct('dragon'), { scene: rain }), true);
    assert.equal(weigh(getAct('duck'), { date: day(3, 7) }), 0, 'no umbrella without rain');
    assert.ok(weigh(getAct('duck'), { date: day(3, 7), scene: rain }) > weigh(getAct('owl'), { date: day(3, 8), scene: rain }));
    assert.equal(weigh(getAct('leaf'), { date: day(4, 7) }), 0);
    assert.ok(weigh(getAct('snowflake'), { date: day(2, 7), scene: { precip: 'snow' } }) > 0, 'late snow');
    assert.equal(weigh(getAct('bat'), { date: day(9, 30) }), 0); assert.ok(weigh(getAct('bat'), { date: day(9, 30, 20), night: true }) > 0);
    // Monday: rocket and paper plane come far more often than anybody else.
    const rng = seeded(5); const tally = {}; for (let i = 0; i < 2000; i += 1) { const id = pickVisitor({ date: day(4, 4), rng }).id; tally[id] = (tally[id] || 0) + 1; }
    assert.deepEqual(Object.entries(tally).sort((a, b) => b[1] - a[1]).slice(0, 2).map(([id]) => id).sort(), ['paperPlane', 'rocket']);
});

test('nobody comes back too soon, but a birthday always brings the plane', () => {
    const rng = seeded(11); const recent = [];
    for (let i = 0; i < 300; i += 1) { const { id } = pickVisitor({ date: day(4, 4), recent, rng }); assert.ok(!recent.slice(-REMEMBER).includes(id)); recent.push(id); }
    let planes = 0; for (let i = 0; i < 200; i += 1) if (pickVisitor({ date: day(4, 4), party: true, recent: ['biplane'], rng }).id === 'biplane') planes += 1;
    assert.ok(planes > 130, `${planes} of 200`);
});

test('the banner cheers only the class in view, by first name', () => {
    const students = [{ classId: 'a', name: 'Maria Papadopoulou', birthday: '2016-05-04' }, { classId: 'b', name: 'Nikos K', birthday: '2016-05-04' }, { classId: 'a', name: 'Eleni S', nameday: '2026-05-04' }];
    const date = day(4, 4); const here = celebrating({ classId: 'a', students, date });
    assert.deepEqual(here, { birthdays: ['Maria'], namedays: ['Eleni'] });
    assert.equal(bannerText({ ...here, date }), 'HAPPY BIRTHDAY, MARIA!');
    assert.equal(bannerText({ namedays: here.namedays, date }), 'HAPPY NAME DAY, ELENI!');
    assert.deepEqual(celebrating({ classId: null, students, date }), { birthdays: [], namedays: [] });
    assert.equal(bannerText({ birthdays: ['A', 'B', 'C'], date }), 'HAPPY BIRTHDAY, A, B & MORE!');
    assert.equal(bannerText({ className: 'Junior  Owls', date, rng: () => 0 }), 'GO, JUNIOR OWLS!');
    assert.ok(CHEERS.includes(bannerText({ date, rng: () => 0.99 })));
    assert.equal(bannerText({ date: day(11, 24) }), 'HAPPY HOLIDAYS!');
});
});

describe('Sky weather', () => {
const at = (h, m = 0) => new Date(2026, 8, 30, h, m).getTime();
const SUN = { sunrise: at(7, 20), sunset: at(19, 10) };

test('Open-Meteo codes map to sky conditions with intensity', () => {
    assert.deepEqual(conditionForCode(0), { condition: 'clear', intensity: '' });
    assert.deepEqual(conditionForCode(65), { condition: 'rain', intensity: 'heavy' });
    assert.deepEqual(conditionForCode(75), { condition: 'snow', intensity: 'heavy' });
    assert.deepEqual(conditionForCode(99), { condition: 'hail', intensity: 'heavy' });
    assert.equal(conditionForCode(56).condition, 'freezing');
    assert.equal(conditionForCode('nope').condition, 'partly');
});

test('sky light follows the sun through dawn, golden hour and twilight', () => {
    assert.equal(resolveSkyLight(at(7, 30), SUN.sunrise, SUN.sunset), 'dawn');
    assert.equal(resolveSkyLight(at(12), SUN.sunrise, SUN.sunset), 'day');
    assert.equal(resolveSkyLight(at(18, 30), SUN.sunrise, SUN.sunset), 'golden');
    assert.equal(resolveSkyLight(at(19, 30), SUN.sunrise, SUN.sunset), 'twilight');
    assert.equal(resolveSkyLight(at(23), SUN.sunrise, SUN.sunset), 'night');
});

test('wind sets drift speed, rain slant, direction and level', () => {
    const calm = windForReading(3, 270);
    const gale = windForReading(45, 90);
    assert.equal(calm.level, 'calm');
    assert.equal(gale.level, 'gale');
    assert.ok(gale.factor > calm.factor);
    assert.ok(Math.abs(gale.slant) > Math.abs(calm.slant));
    // An east wind blows the clouds west.
    assert.equal(gale.dir, -1);
    assert.equal(calm.dir, 1);
});

test('cloud cover drives cloud counts, and weak devices get fewer', () => {
    assert.ok(cloudCountFor('sky', 95) > cloudCountFor('sky', 10));
    assert.ok(cloudCountFor('wall', 95, { lite: true }) < cloudCountFor('wall', 95));
    assert.ok(cloudCountFor('card', 100) <= 4);
});

test('scenes pick sun, moon, stars, rainbow and lightning sensibly', () => {
    const clearNight = resolveSkyScene({ code: 0 }, { now: at(23), ...SUN });
    assert.equal(clearNight.isNight, true);
    assert.equal(clearNight.moon, true);
    assert.equal(clearNight.stars, true);
    assert.equal(clearNight.sun, false);

    const storm = resolveSkyScene({ code: 95 }, { now: at(12), ...SUN });
    assert.equal(storm.lightning, true);
    assert.equal(storm.precip, 'rain');
    assert.equal(storm.sun, false);
    assert.equal(storm.tone, 'storm');

    const showers = resolveSkyScene({ code: 80 }, { now: at(12), ...SUN });
    assert.equal(showers.rainbow, true);

    const snow = resolveSkyScene({ code: 73 }, { now: at(12), ...SUN });
    assert.equal(snow.precip, 'snow');
    assert.equal(snow.tone, 'snow');

    // A stray cover reading never paints a clear sky full of cloud.
    const clear = resolveSkyScene({ code: 0, cloudCover: 100 }, { now: at(12), ...SUN });
    assert.ok(clear.cover <= 25);
});

test('cloud layouts are stable per seed and stay inside the sky', () => {
    const a = cloudLayout('sky', 6, 'fair', 11);
    const b = cloudLayout('sky', 6, 'fair', 11);
    assert.deepEqual(a, b);
    assert.equal(a.length, 6);
    for (const c of a) {
        assert.ok(CLOUD_FILES[c.shape], c.shape);
        assert.ok(c.top >= 0 && c.top <= 100);
        assert.ok(c.duration > 0);
    }
});

test('a sky is written as sculpted clouds, as many as the scene asks for', () => {
    const scene = resolveSkyScene({ code: 2 }, { now: at(12), ...SUN });
    const html = buildCloudsHtml(scene, 'header');
    assert.equal((html.match(/class="wx-cloud /g) || []).length, scene.counts.header);
    assert.equal((html.match(/<sky-cloud class="wx-cloud__art" name="[a-z]+-\d"/g) || []).length, scene.counts.header);
});

test('weather layers match the scene, with one rain depth on small windows', () => {
    const rain = resolveSkyScene({ code: 63 }, { now: at(12), ...SUN });
    const sky = buildWeatherFxHtml(rain, 'sky');
    const card = buildWeatherFxHtml(rain, 'card');
    assert.match(sky, /wx-precip--rain/);
    assert.equal((sky.match(/wx-drop-layer--/g) || []).length, 2);
    assert.equal((card.match(/wx-drop-layer--/g) || []).length, 1);

    const storm = resolveSkyScene({ code: 95 }, { now: at(12), ...SUN });
    assert.match(buildWeatherFxHtml(storm, 'sky'), /data-wx-lightning/);
    assert.equal(buildWeatherFxHtml(resolveSkyScene({ code: 0 }, { now: at(12), ...SUN }), 'sky'), '');
});

test('the card glyph animates whole layers only', () => {
    const rain = resolveSkyScene({ code: 63 }, { now: at(12), ...SUN });
    const glyph = weatherGlyphSvg(rain);
    assert.match(glyph, /^<span class="wx-glyph wx-glyph--rain"/);
    assert.match(glyph, /wx-glyph__layer--fall/);
    const night = weatherGlyphSvg(resolveSkyScene({ code: 0 }, { now: at(23), ...SUN }), { moonPhase: 0.3 });
    assert.match(night, /wx-g-moon/);
    assert.doesNotMatch(night, /wx-g-sun/);
});

test('layout keys change with the weather so surfaces repaint only when needed', () => {
    const a = resolveSkyScene({ code: 2 }, { now: at(12), ...SUN });
    const b = resolveSkyScene({ code: 2 }, { now: at(12, 5), ...SUN });
    const c = resolveSkyScene({ code: 63 }, { now: at(12), ...SUN });
    assert.equal(sceneLayoutKey(a, 'sky'), sceneLayoutKey(b, 'sky'));
    assert.notEqual(sceneLayoutKey(a, 'sky'), sceneLayoutKey(c, 'sky'));
});

test('a cloudy night still shows the moon phase, veiled', () => {
    const overcastNight = resolveSkyScene({ code: 3 }, { now: at(23), ...SUN });
    assert.match(weatherGlyphSvg(overcastNight, { moonPhase: 0.4 }), /wx-g-moon--veiled/);
    const stormNight = resolveSkyScene({ code: 95 }, { now: at(23), ...SUN });
    assert.doesNotMatch(weatherGlyphSvg(stormNight), /wx-g-moon/);
});

test('every cloud family has several variants, and layouts spread them out', () => {
    for (const [family, variants] of Object.entries(CLOUD_FILES)) {
        assert.ok(variants.length >= 3, family);
        assert.equal(SHAPE_VARIANTS[family], variants.length, family);
    }
    for (const pool of Object.values(SHAPE_POOLS)) for (const f of pool) assert.ok(CLOUD_FILES[f], f);
    const layout = cloudLayout('sky', 8, 'fair', 11);
    const seen = new Set(layout.map((c) => `${c.shape}:${c.variant}`));
    assert.ok(seen.size >= 7, 'clouds in one sky should rarely repeat');
});

test('every day deals its own sky, and the same day always deals the same one', () => {
    const on = (day, hour) => resolveSkyScene({ code: 2 }, { now: new Date(2026, 4, day, hour).getTime() });
    const names = (scene) => buildCloudsHtml(scene, 'sky').match(/name="[^"]+"/g).join();
    assert.equal(names(on(4, 9)), names(on(4, 15)));
    const week = new Set([4, 5, 6, 7, 8].map((d) => names(on(d, 9))));
    assert.ok(week.size >= 4, 'a school week shows different skies');
    assert.notEqual(sceneLayoutKey(on(4, 9), 'sky'), sceneLayoutKey(on(5, 9), 'sky'));
});
});

describe('Weather providers', () => {
const NOW = Date.parse('2026-10-02T09:20:00Z');
const makeOpen = (code = 63) => ({
    timezone: 'Europe/Athens', utc_offset_seconds: 10800,
    current: { time: NOW / 1000 - 300, temperature_2m: 21.6, weather_code: code, cloud_cover: 80, wind_speed_10m: 18, wind_direction_10m: 270, is_day: 1 },
    daily: { temperature_2m_max: [25.8], temperature_2m_min: [17.2] },
    hourly: { time: [NOW / 1000 - 1200, NOW / 1000 + 2400], weather_code: [3, code], temperature_2m: [21, 22], precipitation_probability: [null, 40] }
});
const makeMet = symbol => ({ properties: { timeseries: [0, 1, 2, 3, 4].map(i => ({
    time: new Date(NOW - 20 * 60000 + i * 3600000).toISOString(),
    data: { instant: { details: { air_temperature: 21 + i, cloud_area_fraction: 90, wind_speed: 5, wind_from_direction: 90 } }, next_1_hours: { summary: { symbol_code: symbol }, details: { precipitation_amount: 0.5 } } }
})) } });

test('all existing WMO states survive the primary adapter, including ice and hail', () => {
    for (const code of WMO_CODES) {
        const reading = readingFromOpenMeteo(makeOpen(code), NOW);
        assert.equal(reading.code, code);
        assert.equal(reading.hours[0].code, code);
        assert.deepEqual(resolveWeatherTheme(reading.code), resolveWeatherTheme(code));
        const scene = resolveSkyScene(reading, { now: NOW, sunrise: NOW - 3600000, sunset: NOW + 3600000 });
        assert.equal(scene.condition, conditionForCode(code).condition);
    }
});

test('null values never turn into invented zero temperatures or dry forecasts', () => {
    for (const value of [null, undefined, '', '  ', false, true, 'bad']) assert.equal(weatherNumber(value), null);
    const input = makeOpen();
    input.current.temperature_2m = null;
    assert.equal(readingFromOpenMeteo(input, NOW), null);
    input.current.temperature_2m = 0;
    input.current.weather_code = null;
    assert.equal(readingFromOpenMeteo(input, NOW), null);
    input.current.weather_code = 0;
    input.daily.temperature_2m_max[0] = null;
    input.current.cloud_cover = null;
    input.hourly.precipitation_probability[1] = null;
    const reading = readingFromOpenMeteo(input, NOW);
    assert.equal(reading.temp, 0);
    assert.equal(reading.hi, null);
    assert.equal(reading.cloudCover, null);
    assert.equal(reading.hours[0].pop, null);
    assert.equal(readingFromOpenMeteo({ current: {} }, NOW), null);
});

test('absolute forecast hours and Greek labels work even on a UTC device', () => {
    const reading = readingFromOpenMeteo(makeOpen(), NOW);
    assert.equal(reading.hours[0].time, '2026-10-02T10:00:00.000Z');
    assert.match(hoursStripHtml(reading), /13:00/);
    assert.equal(pickUpcomingHours({ time: ['2026-10-02T12:00', '2026-10-02T13:00'], weather_code: [0, 3], temperature_2m: [20, 21] }, NOW, 4, 10800)[0].time, '2026-10-02T10:00:00.000Z');
    const url = new URL(openMeteoUrl({ latitude: 38, longitude: 23, timezone: 'Europe/Athens' }));
    assert.equal(url.searchParams.get('timeformat'), 'unixtime');
    assert.equal(url.searchParams.get('models'), 'best_match');
    assert.equal(url.searchParams.get('wind_speed_unit'), 'kmh');
});

test('outdated or invalid primary and fallback payloads are rejected', () => {
    const input = makeOpen();
    input.current.time = NOW / 1000 - 7200;
    assert.equal(readingFromOpenMeteo(input, NOW), null);
    assert.equal(readingFromMetNorway(makeMet('rain'), NOW + 10 * 3600000), null);
    assert.equal(readingFromMetNorway({ properties: { timeseries: [] } }, NOW), null);
    assert.equal(readingFromMetNorway(makeMet('unknown'), NOW), null);
});

test('MET maps forecast families and thunder without fabricating hail or freezing rain', () => {
    const pairs = { clearsky_day: 0, fair_night: 1, partlycloudy_day: 2, cloudy: 3, fog: 45, lightrain: 61, rain: 63, heavyrain: 65, lightrainshowers_day: 80, rainshowers_night: 81, heavyrainshowers_day: 82, lightsnow: 71, snow: 73, heavysnow: 75, lightsnowshowers_day: 85, heavysnowshowers_night: 86, rainandthunder: 95, lightssnowshowersandthunder_day: 95, lightssleetshowersandthunder_night: 95 };
    for (const [symbol, code] of Object.entries(pairs)) assert.equal(wmoFromMetSymbol(symbol), code, symbol);
    const reading = readingFromMetNorway(makeMet('rainshowers_day'), NOW);
    assert.equal(reading.windSpeed, 18);
    assert.equal(reading.temp, 21);
    assert.equal(reading.code, 81);
    assert.equal(reading.hi, null);
    assert.equal(reading.lo, null);
    assert.equal(reading.hours.length, 4);
    assert.equal(reading.hours[0].pop, null);
});

test('weather card omits missing wind', () => {
    const reading = readingFromMetNorway(makeMet('rain'), NOW);
    reading.windSpeed = null;
    const html = getWeatherCardHtml({ ...resolveWeatherTheme(reading.code), temp: '21°C' }, resolveSkyScene(reading), { reading });
    assert.doesNotMatch(html, /weather-chip--wind/);
});
});

describe('Weather theme', () => {
async function loadTheme() {
  return import('../features/weatherTheme.js');
}

test('Open-Meteo codes keep the existing clear, cloudy, rain, snow, and storm skins', async () => {
  const { resolveWeatherTheme } = await loadTheme();

  assert.equal(resolveWeatherTheme(0).weatherBg, 'w-day');
  assert.equal(resolveWeatherTheme(1).weatherBg, 'w-day');
  assert.equal(resolveWeatherTheme(2).weatherBg, 'w-day');
  assert.equal(resolveWeatherTheme(3).weatherBg, 'w-cloudy');
  assert.equal(resolveWeatherTheme(3).headerClass, 'header-cloudy');
  assert.equal(resolveWeatherTheme(61).weatherBg, 'w-rainy');
  assert.equal(resolveWeatherTheme(63).weatherBg, 'w-rainy');
  assert.equal(resolveWeatherTheme(73).weatherBg, 'w-snowy');
  assert.equal(resolveWeatherTheme(95).weatherBg, 'w-stormy');
  assert.equal(resolveWeatherTheme(95).headerClass, 'header-stormy');
});

test('fog, freezing precip, and hail get their own skins instead of cloudy/rain/storm', async () => {
  const { resolveWeatherTheme } = await loadTheme();

  for (const code of [45, 48]) {
    const theme = resolveWeatherTheme(code);
    assert.equal(theme.weatherBg, 'w-foggy');
    assert.equal(theme.headerClass, 'header-foggy');
    assert.equal(theme.wallpaperClass, 'weather-foggy');
    assert.equal(theme.weatherIcon, 'fa-smog');
    assert.match(theme.weatherText, /Fog/i);
  }

  for (const code of [56, 57, 66, 67]) {
    const theme = resolveWeatherTheme(code);
    assert.equal(theme.weatherBg, 'w-icy');
    assert.equal(theme.headerClass, 'header-icy');
    assert.equal(theme.wallpaperClass, 'weather-icy');
    assert.equal(theme.weatherIcon, 'fa-icicles');
    assert.match(theme.weatherText, /Ic|Freez/i);
  }

  for (const code of [96, 99]) {
    const theme = resolveWeatherTheme(code);
    assert.equal(theme.weatherBg, 'w-hail');
    assert.equal(theme.headerClass, 'header-hail');
    assert.equal(theme.wallpaperClass, 'weather-hail');
    assert.equal(theme.weatherIcon, 'fa-cloud-meatball');
    assert.match(theme.weatherText, /Hail/i);
  }
});

test('rain and snow intensity is light, default, or heavy from WMO codes', async () => {
  const { resolveWeatherTheme } = await loadTheme();

  assert.equal(resolveWeatherTheme(51).intensity, 'light');
  assert.equal(resolveWeatherTheme(61).intensity, 'light');
  assert.equal(resolveWeatherTheme(80).intensity, 'light');
  assert.equal(resolveWeatherTheme(71).intensity, 'light');
  assert.equal(resolveWeatherTheme(77).intensity, 'light');
  assert.equal(resolveWeatherTheme(85).intensity, 'light');
  assert.equal(resolveWeatherTheme(56).intensity, 'light');
  assert.equal(resolveWeatherTheme(66).intensity, 'light');

  assert.equal(resolveWeatherTheme(53).intensity, '');
  assert.equal(resolveWeatherTheme(63).intensity, '');
  assert.equal(resolveWeatherTheme(73).intensity, '');
  assert.equal(resolveWeatherTheme(81).intensity, '');
  assert.equal(resolveWeatherTheme(95).intensity, '');

  assert.equal(resolveWeatherTheme(55).intensity, 'heavy');
  assert.equal(resolveWeatherTheme(65).intensity, 'heavy');
  assert.equal(resolveWeatherTheme(82).intensity, 'heavy');
  assert.equal(resolveWeatherTheme(75).intensity, 'heavy');
  assert.equal(resolveWeatherTheme(86).intensity, 'heavy');
  assert.equal(resolveWeatherTheme(57).intensity, 'heavy');
  assert.equal(resolveWeatherTheme(67).intensity, 'heavy');
  assert.equal(resolveWeatherTheme(99).intensity, 'heavy');
});

test('night labels keep the condition and mark night', async () => {
  const { resolveWeatherTheme, withNightWeatherText } = await loadTheme();

  assert.equal(withNightWeatherText(resolveWeatherTheme(0).weatherText), 'Clear Night');
  assert.equal(withNightWeatherText(resolveWeatherTheme(45).weatherText), 'Foggy Night');
  assert.equal(withNightWeatherText(resolveWeatherTheme(66).weatherText), 'Icy Night');
  assert.equal(withNightWeatherText(resolveWeatherTheme(96).weatherText), 'Hail Night');
  assert.equal(withNightWeatherText(resolveWeatherTheme(61).weatherText), 'Light Rain Night');
});

test('wallpaper class lists include the new skins and intensity modifiers', async () => {
  const { wallpaperClassesForCode, WALLPAPER_WEATHER_CLASSES } = await loadTheme();

  assert.deepEqual(wallpaperClassesForCode(0), ['weather-clear']);
  assert.deepEqual(wallpaperClassesForCode(45), ['weather-foggy']);
  assert.deepEqual(wallpaperClassesForCode(66), ['weather-icy', 'weather-light']);
  assert.deepEqual(wallpaperClassesForCode(65), ['weather-rainy', 'weather-heavy']);
  assert.deepEqual(wallpaperClassesForCode(96), ['weather-hail']);
  assert.deepEqual(wallpaperClassesForCode(99), ['weather-hail', 'weather-heavy']);

  for (const name of ['weather-foggy', 'weather-icy', 'weather-hail', 'weather-light', 'weather-heavy']) {
    assert.ok(WALLPAPER_WEATHER_CLASSES.includes(name), name);
  }
});
});

describe('Day cycle', () => {
const load = () => import('../utils/dayCycle.mjs');
const at = (hour, minute = 0, day = 15) => new Date(2026, 8, day, hour, minute, 0, 0).getTime();

test('the dial puts noon at the top and midnight at the bottom', async () => {
  const { dialAngle } = await load();
  assert.equal(dialAngle(at(12)), 0);
  assert.equal(dialAngle(at(18)), 90);
  assert.equal(dialAngle(at(0)), 180);
  assert.equal(dialAngle(at(6)), 270);
});

test('the light span follows real sunrise and sunset, across midnight too', async () => {
  const { currentLightSpan } = await load();
  const rise = at(7, 0);
  const set = at(19, 0);
  const noon = currentLightSpan(at(13, 0), rise, set);
  assert.equal(noon.isDay, true);
  assert.equal(noon.progress, 0.5);

  const evening = currentLightSpan(at(21, 0), rise, set);
  assert.equal(evening.isDay, false);
  assert.equal(evening.start, set);
  assert.equal(evening.end, at(7, 0, 16));

  const beforeDawn = currentLightSpan(at(4, 0), rise, set);
  assert.equal(beforeDawn.isDay, false);
  assert.equal(beforeDawn.start, at(19, 0, 14));
  assert.equal(beforeDawn.end, rise);
  assert.ok(beforeDawn.progress > 0.7 && beforeDawn.progress < 0.8);
});

test('moon phase matches known moons', async () => {
  const { moonPhase, moonPhaseName } = await load();
  // Full moon 2026-09-26, new moon 2026-10-10 (UTC).
  assert.equal(moonPhaseName(moonPhase(Date.UTC(2026, 8, 26, 17))), 'Full moon');
  assert.equal(moonPhaseName(moonPhase(Date.UTC(2026, 9, 10, 12))), 'New moon');
});

test('moon path lights the right side while waxing and the left while waning', async () => {
  const { moonLitPath } = await load();
  assert.equal(moonLitPath(0, 10), '');
  assert.match(moonLitPath(0.25, 10), /A 10 10 0 0 1 0 10/);
  assert.match(moonLitPath(0.75, 10), /A 10 10 0 0 0 0 10/);
});

test('moon shadow is the whole disc at new moon and disc minus the lit part otherwise', async () => {
  const { moonShadowPath, moonLitPath } = await load();
  assert.equal(moonShadowPath(0), 'M50 0 A50 50 0 1 1 50 100 A50 50 0 1 1 50 0 Z');
  assert.ok(moonShadowPath(0.3).endsWith(moonLitPath(0.3, 50, 50, 50)));
});
});

describe('Day part', () => {
async function loadDayPart() {
  return import('../utils/dayPart.mjs');
}

const at = (hour, minute = 0) => new Date(2026, 0, 15, hour, minute, 0, 0).getTime();
const SUNRISE = at(7, 0);
const SUNSET = at(17, 30);

test('night is after sunset or before sunrise', async () => {
  const { isNightTime } = await loadDayPart();

  assert.equal(isNightTime(at(6, 59), SUNRISE, SUNSET), true);
  assert.equal(isNightTime(at(7, 0), SUNRISE, SUNSET), false);
  assert.equal(isNightTime(at(12, 0), SUNRISE, SUNSET), false);
  assert.equal(isNightTime(at(17, 29), SUNRISE, SUNSET), false);
  assert.equal(isNightTime(at(17, 30), SUNRISE, SUNSET), true);
  assert.equal(isNightTime(at(23, 0), SUNRISE, SUNSET), true);
  assert.equal(isNightTime(at(0, 30), SUNRISE, SUNSET), true);
});

test('the greeting day part uses the same night rule as the weather card', async () => {
  const { resolveDayPart, isNightTime } = await loadDayPart();

  // Reported bug: at 05:30 the greeting said "Good Morning" while the card said night.
  assert.equal(resolveDayPart(at(5, 30), SUNRISE, SUNSET), 'night');
  assert.equal(resolveDayPart(at(6, 0), SUNRISE, SUNSET), 'night');
  assert.equal(resolveDayPart(at(8, 0), SUNRISE, SUNSET), 'morning');
  assert.equal(resolveDayPart(at(13, 0), SUNRISE, SUNSET), 'afternoon');
  assert.equal(resolveDayPart(at(17, 0), SUNRISE, SUNSET), 'evening');
  assert.equal(resolveDayPart(at(18, 0), SUNRISE, SUNSET), 'night');

  for (let hour = 0; hour < 24; hour++) {
    const time = at(hour, 15);
    assert.equal(
      resolveDayPart(time, SUNRISE, SUNSET) === 'night',
      isNightTime(time, SUNRISE, SUNSET),
      `hour ${hour}`
    );
  }
});

test('greeting and gradient resolve for every day part', async () => {
  const { greetingForDayPart, gradientForDayPart } = await loadDayPart();

  assert.equal(greetingForDayPart('morning'), 'Good Morning');
  assert.equal(greetingForDayPart('afternoon'), 'Good Afternoon');
  assert.equal(greetingForDayPart('evening'), 'Good Evening');
  assert.equal(greetingForDayPart('night'), 'Good Night');
  assert.match(gradientForDayPart('night'), /from-indigo-900/);
});
});
