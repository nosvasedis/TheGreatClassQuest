import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = (file) => readFileSync(new URL('../features/homeHouse/' + file, import.meta.url), 'utf8');
const between = (source, from, to) => source.slice(source.indexOf(from), source.indexOf(to, source.indexOf(from)));
const house = read('house.js');

// Execute the real movement, failure, retry and redraw functions. A calm-motion room and
// controlled image promises isolate ownership from WebGL, Firebase and network.
function scene() {
    const source = between(house, 'async function fly(', 'function enter(');
    const redraw = between(house, 'export function arrive(', '/** The graphics card').replace('export ', '');
    const setup = new Function(`
        const EMPTY = { classId: '' }; let at = EMPTY, goal = EMPTY, pending = null, failed = null, flying = null, shownClass = '', turnNo = 0, broken = false, rehearsal = 0, restTimer = 0; const RETRY_AFTER_MS = 4000;
        let time = 0; const Date = { now: () => time };
        const makeFlags = () => { const flags = new Set(); return { flags, classList: { add: (k) => flags.add(k), remove: (k) => flags.delete(k), toggle(k, on) { if (on) flags.add(k); else flags.delete(k); } } }; };
        const place = { dataset: { hhClass: '' } }; const root = { querySelector: () => place };
        const page = { ...makeFlags(), offsetHeight: 100, querySelector: () => place }; const world = { ...makeFlags(), isConnected: true, dataset: {}, animate() {} };
        const document = { hidden: false }; const requests = [];
        const pictures = (to) => new Promise((resolve, reject) => requests.push({ id: to.classId, resolve, reject }));
        const readPlace = (d) => ({ classId: d.hhClass }); const enter = () => true; const firstFew = () => Promise.resolve(); const waits = []; const wait = (ms) => new Promise((resolve) => waits.push({ ms, resolve })); const calm = () => true; const lightNow = () => 'day'; const light = ''; const currentVillagePicture = () => 'village';
        const $ = () => ({ firstChild: true }); const hangRoom = (to) => { shownClass = to.classId; }; const hangFront = () => {}; const refreshes = []; const settleFolk = (to) => refreshes.push(to.classId);
        const dropFolk = () => {}, rest = () => {}, quietly = () => () => {}, measure = () => {}, layGround = () => {}, requestAnimationFrame = () => {}, clearTimeout = () => {};
        ${source}
        ${redraw}
        return {
            requests, refreshes, waits,
            arrive(id) { place.dataset.hhClass = id; arrive(root); },
            go(id) { return go({ classId: id }); }, online() { retryHouse(true); }, advance(ms) { time += ms; },
            read() { return { at: at.classId, goal: goal.classId, fallback: page.flags.has('is-hh-none'), inside: page.flags.has('is-hh-inside'), shown: world.flags.has('is-hh-shown'), busy: Boolean(pending), room: shownClass }; }
        };
    `);
    return setup();
}
const settle = () => new Promise((done) => setImmediate(done));
const finish = async (s, number, failed = false) => { const q = s.requests[number]; if (failed) q.reject(new Error('offline')); else q.resolve([]); await settle(); };

test('normal house landing and same-class redraw never reload the room', async () => {
    const s = scene(); s.arrive('A'); await finish(s, 0); s.arrive('A');
    assert.equal(s.requests.length, 1); assert.equal(s.read().at, 'A'); assert.equal(s.read().inside, true); assert.equal(s.read().fallback, false);
});
test('failed class remains on the green; redraw retries once after cooldown and succeeds', async () => {
    const s = scene(); s.arrive('A'); await finish(s, 0); s.arrive('B'); await finish(s, 1, true);
    for (let i = 0; i < 10; i++) s.arrive('B');
    assert.deepEqual(s.read(), { at: '', goal: 'B', fallback: true, inside: false, shown: false, busy: false, room: 'A' });
    s.advance(4001); for (let i = 0; i < 10; i++) s.arrive('B');
    assert.equal(s.requests.length, 3); assert.equal(s.read().fallback, true);
    await finish(s, 2); s.arrive('B');
    assert.equal(s.read().at, 'B'); assert.equal(s.read().fallback, false); assert.equal(s.read().room, 'B');
});
test('online event retries only the selected destination, without overlapping retries', async () => {
    const s = scene(); s.arrive('A'); await finish(s, 0, true); s.online(); s.online();
    assert.equal(s.requests.length, 2); assert.equal(s.read().fallback, true);
    await finish(s, 1, true); s.arrive(''); s.online(); s.advance(5000); s.arrive('');
    assert.equal(s.requests.length, 2); assert.equal(s.read().fallback, false); assert.equal(s.read().at, '');
});
test('late success or failure for an abandoned class cannot alter the latest landing', async () => {
    for (const failed of [false, true]) {
        const s = scene(); s.arrive('A'); s.arrive('B'); await finish(s, 1); await finish(s, 0, failed);
        assert.equal(s.read().at, 'B'); assert.equal(s.read().room, 'B'); assert.equal(s.read().fallback, false); assert.equal(s.read().busy, false);
    }
});
test('timed-out image loads cannot install a room after a successful retry', async () => {
    const s = scene(); s.arrive('A'); s.waits[0].resolve(); await settle(); s.arrive('A');
    assert.equal(s.read().fallback, true); s.advance(4001); s.arrive('A'); await finish(s, 1);
    await finish(s, 0); assert.equal(s.read().room, 'A'); assert.equal(s.read().fallback, false); assert.equal(s.refreshes.length, 1);
});
test('returning to the village while a class loads cancels its ownership', async () => {
    const s = scene(); s.arrive('A'); s.arrive(''); await finish(s, 0);
    assert.equal(s.read().at, ''); assert.equal(s.read().goal, ''); assert.equal(s.read().shown, false); assert.equal(s.read().fallback, false);
});

const folk = read('folk.js');
const facts = between(folk, '        facts(next)', '        room(next)');
const tag = between(folk, 'const teacherHtml', '/** A framed portrait:');
function labels(k) {
    return new Function('k', `const esc = (x) => x, count = (x) => String(x), charmHtml = () => ''; ${tag} return tagHtml(k);`)(k);
}
test('renaming and growth-class changes update the existing label and its accessible name without cutting art again', () => {
    const fixture = new Function('labels', `
        let known = { kids: [{ id: 'p', first: 'Anna', name: 'Anna Old', stars: 2, lead: false, levelUp: false, gentle: false }] };
        const element = { html: labels(known.kids[0]) }; const kids = [{ ...known.kids[0], el: element, raw: {}, wide: 20 }];
        let redraws = 0; const looksOf = (list) => JSON.stringify(list.map((k) => [k.id, k.raw]));
        const castOf = (n) => ({ alive: n.kids.map((k) => ({ ...k, raw: {} })), still: [] });
        const gather = () => { redraws++; }; const wake = () => {};
        const talker = { tell() {} }; const toldBy = (x) => x; let still; const hangPortraits = () => {};
        const play = { room() {}, press() {} }; const floor = {}; const retell = (el, k) => { el.html = labels(k); };
        const api = { ${facts} };
        return { apply(fields) { api.facts({ kids: [{ ...known.kids[0], ...fields }] }); return { html: element.html, redraws, same: kids[0].el === element, wide: kids[0].wide, first: kids[0].first }; } };
    `)(labels);
    const renamed = fixture.apply({ first: 'Bea', name: 'Bea New' });
    assert.match(renamed.html, /aria-label="Bea New, 2 stars this month/); assert.doesNotMatch(renamed.html, /Anna/); assert.equal(renamed.same, true); assert.equal(renamed.redraws, 0);
    const growth = fixture.apply({ gentle: true });
    assert.match(growth.html, /aria-label="Bea New\. Open the hero"/); assert.doesNotMatch(growth.html, /2★|stars this month/); assert.equal(growth.redraws, 0); assert.equal(growth.first, 'Bea'); assert.equal(growth.wide, 0);
    const back = fixture.apply({ gentle: false }); assert.match(back.html, /2★/);
});
test('surname-only changes update aria-label when the visible first name is identical', () => {
    const code = between(folk, 'function retell(', '/**\n * `host`');
    const changed = new Function(`
        const old = 'Anna Old', name = 'Anna New';
        const child = { children: [] }; const make = (label) => ({ innerHTML: 'Anna', firstElementChild: child, classList: { contains: () => false, toggle() {} }, label, hasAttribute: () => true, getAttribute() { return this.label; }, setAttribute(key, value) { this.label = value; } });
        const made = make(name), el = make(old); const tagHtml = () => 'Anna'; const document = { createElement: () => ({ firstChild: made }) };
        ${code}
        retell(el, { lead: false }); return el.label;
    `)();
    assert.equal(changed, 'Anna New');
});
