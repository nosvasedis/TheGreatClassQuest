import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

const source = (file) => readFileSync(new URL('../' + file, import.meta.url), 'utf8').replace(/\r\n/g, '\n');
const body = (file, name) => {
    const text = source(file);
    const start = text.indexOf(name);
    assert.ok(start >= 0);
    return text.slice(start, text.indexOf('\n}', start) + 2).replace(/^export /, '');
};
const deferred = () => { let resolve, reject; const promise = new Promise((a, b) => { resolve = a; reject = b; }); return { promise, resolve, reject }; };

test('a late Rescue save cannot mutate or unlock the replacement opening', async () => {
    const a = deferred(), b = deferred();
    const writes = [], cards = [];
    const makePlan = (id) => ({ classId: id, order: ['hero'], target: { classId: id, missions: 2 } });
    const api = { saveMission: ({ classId }) => { writes.push(classId); return classId === 'A' ? a.promise : b.promise; } };
    const sandbox = vm.createContext({ el: {}, plan: makePlan('A'), m: { turn: 0 }, mode: 'mission', saving: null, api,
        v: { rescue: { rescueId: 'rescue' } }, today: () => new Date(), $: () => ({ querySelectorAll: () => [] }), draw: () => {},
        morphInto: (_el, html) => cards.push(html), message: (title) => title, console: { warn() {} } });
    vm.runInContext(body('ui/modals/rescueStage.js', 'async function finish()'), sandbox);
    const first = sandbox.finish();
    Object.assign(sandbox, { el: {}, plan: makePlan('B'), saving: null, m: { turn: 0 } });
    const second = sandbox.finish();
    a.resolve({ saved: true, ready: true });
    await first;
    assert.equal(sandbox.mode, 'mission');
    assert.equal(sandbox.saving, b.promise);
    assert.deepEqual(cards, []);
    b.resolve({ saved: false, conflict: true, ready: false });
    await second;
    assert.deepEqual(writes, ['A', 'B']);
    assert.equal(sandbox.mode, 'result');
    assert.deepEqual(cards, ['The road has moved on']);
});

test('Scholar Scroll only renders the newest class after an overlapping swap', async () => {
    const waitB = deferred(), waitC = deferred(), enter = deferred();
    const waits = [waitB.promise, waitC.promise, enter.promise];
    const classes = new Set(), shown = [];
    const inner = { classList: { add: (x) => classes.add(x), remove: (x) => classes.delete(x) } };
    const sandbox = vm.createContext({ inner, current: 1, shown, scrollMotionReduced: () => false,
        waitForAnimation: () => waits.shift(), bumpInnerReflow: () => {} });
    vm.runInContext(body('features/scholarScroll.js', 'async function playInnerClassSwap('), sandbox);
    const b = vm.runInContext("playInnerClassSwap(inner, () => shown.push('B'), () => current === 1)", sandbox);
    sandbox.current = 2;
    const c = vm.runInContext("playInnerClassSwap(inner, () => shown.push('C'), () => current === 2)", sandbox);
    waitC.resolve();
    await new Promise((resolve) => setImmediate(resolve));
    assert.deepEqual(shown, ['C']);
    waitB.resolve();
    await b;
    assert.deepEqual(shown, ['C']);
    assert.ok(classes.has('scroll-dashboard-inner--swap-in'));
    enter.resolve();
    await c;
    assert.equal(classes.size, 0);
});

test('the Award Boon delay never opens a modal for a replacement class or a hidden tab', async () => {
    let active = 'A', opened = 0, hidden = false;
    const tab = { isConnected: true, classList: { contains: () => hidden } };
    const button = { isConnected: true, closest: () => tab };
    const first = deferred();
    const sandbox = vm.createContext({ state: { get: () => active }, wait: () => first.promise, leading: false,
        isOpen: () => true, open: () => { opened++; }, button });
    vm.runInContext(body('ui/awardPress.js', 'function scopeOf(') + '\n' + body('ui/awardPress.js', 'async function openAfter('), sandbox);
    const pending = vm.runInContext('openAfter({hold:190}, open, "modal", scopeOf(button))', sandbox);
    active = 'B';
    first.resolve();
    assert.equal(await pending, false);
    assert.equal(opened, 0);
    active = 'A';
    const second = vm.runInContext('openAfter({hold:190}, open, "modal", scopeOf(button))', sandbox);
    hidden = true;
    assert.equal(await second, false);
    assert.equal(opened, 0);
    hidden = false;
    assert.equal(await vm.runInContext('openAfter({hold:190}, open, "modal", scopeOf(button))', sandbox), true);
    assert.equal(opened, 1);
});

test('a stale Home class action does not open a different class', async () => {
    const opened = [];
    const sandbox = vm.createContext({ state: { get: () => 'B' }, modals: { openTeacherBoonModal: () => opened.push('boon'), openAttendanceChronicle: (id) => opened.push(id) } });
    vm.runInContext(body('features/home.js', 'export async function handleAction('), sandbox);
    await sandbox.handleAction('open-attendance', { id: 'A' });
    await sandbox.handleAction('open-teacher-boon', { id: 'A' });
    assert.deepEqual(opened, []);
    await sandbox.handleAction('open-attendance', { id: 'B' });
    await sandbox.handleAction('open-teacher-boon', { id: 'B' });
    assert.deepEqual(opened, ['B', 'boon']);
});
