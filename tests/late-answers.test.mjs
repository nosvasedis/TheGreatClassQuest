import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import { readFileSync } from './helpers/source.mjs';

describe('Async stage scope', () => {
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
});

describe('Stabilization map portal', () => {
const read = file => readFileSync(new URL('../' + file, import.meta.url), 'utf8');
const deferred = () => { let resolve; const promise = new Promise(r => { resolve = r; }); return { promise, resolve }; };

test('abandoned map fullscreen grant exits only its own element, normal grant remains', async () => {
    const source = read('features/questWorld/mapStage.js').replace(/^import .*$/gm, '').replaceAll('export ', '');
    let exits = 0, keyboardLocks = 0, fits = 0;
    const pending = [], events = new Map(), classList = new Set();
    classList.contains = k => classList.has(k);
    classList.toggle = (k, on) => on ? classList.add(k) : classList.delete(k);
    const doc = { fullscreenElement: null, body: { classList }, addEventListener(name, fn) { if (!events.has(name)) events.set(name, new Set()); events.get(name).add(fn); }, removeEventListener(name, fn) { events.get(name)?.delete(fn); } };
    const emit = () => events.get('fullscreenchange')?.forEach(fn => fn());
    doc.documentElement = { requestFullscreen() { const d = deferred(); pending.push(d); return d.promise; } };
    doc.exitFullscreen = async () => { exits++; doc.fullscreenElement = null; emit(); };
    const ctx = new Function('document', 'env', `
        const localStorage = { getItem: () => '0', setItem() {} }, navigator = { keyboard: { lock: async () => env.lock(), unlock() {} } };
        const requestAnimationFrame = fn => fn(), setTimeout = () => null, clearTimeout = () => {};
        const flyMap = async ({turn}) => turn();
        ${source}
        return { syncMapStage, setMapFull };
    `)(doc,{lock:()=>keyboardLocks++});
    const abandoned = ctx.setMapFull(true,{fit:()=>fits++});
    ctx.syncMapStage(false);
    doc.fullscreenElement = doc.documentElement; emit(); pending[0].resolve(); await abandoned;
    assert.equal(exits,1); assert.equal(keyboardLocks,0); assert.equal(fits,0);
    const external = ctx.setMapFull(true); ctx.syncMapStage(false);
    doc.fullscreenElement = { id: 'other' }; emit(); pending[1].resolve(); await external;
    assert.equal(exits,1);
    doc.fullscreenElement = null;
    const valid = ctx.setMapFull(true,{fit:()=>fits++});
    doc.fullscreenElement = doc.documentElement; emit(); pending[2].resolve(); await valid;
    assert.equal(fits,1); assert.equal(keyboardLocks,1); assert.equal(exits,1);
    ctx.syncMapStage(false);
    assert.equal(exits,2);
});

test('portal normal ending cancels the RAF poll without stopping the already scheduled finale', async () => {
    const raw = read('ui/modals/portalStory.js').replace(/\r\n/g, '\n');
    const source = raw.slice(raw.indexOf('function play(host, story)'), raw.indexOf('/**\n * Opens the story.')).replace(
        "import('../../audio.js')", "Promise.resolve({ ensureAudioReady: async () => true, playJourneyMusic: env.music })"
    );
    let raf = 0, next = 0, stops = 0, audioTicks = 0;
    const frames = new Map(), timers = new Map();
    const env = { frames, timers, music: () => ({ at: () => audioTicks++, stop: () => stops++ }), setFrame: fn => {frames.set(++raf,fn); return raf;}, setTimer: (fn,ms) => {timers.set(++next,{fn,ms}); return next;} };
    const setup = new Function('env', `
        const { frames, timers } = env, setTimeout = env.setTimer, clearTimeout = n => timers.delete(n), requestAnimationFrame = env.setFrame, cancelAnimationFrame = n => frames.delete(n);
        const element = { classList:{add(){}}, querySelector: () => element, inert:true };
        const host = { querySelector: () => element }, stillStage = () => false, lightNow = () => 1, portalStoryHtml = () => '', portalBeats = () => [{at: 0,chapter:'is-ch0',line:null},{at: 10,chapter:'is-end',line:null}], portalNotes = () => [], quietly = () => () => {}, storyTeller = () => () => {}, measure = () => {}, dressStage = () => {}, sfx = () => {};
        element.focus = () => {};
        ${source}
        return play(host,{variant:'sealed',chapters:[]});
    `)(env);
    setup.begin();
    await new Promise(resolve=>setImmediate(resolve));
    assert.equal(audioTicks,1);
    assert.equal(frames.size,1);
    const ending = [...timers.values()].find(x=>x.ms===10);
    ending.fn();
    assert.equal(setup.ended(),true);
    assert.equal(frames.size,0);
    assert.equal(stops,0);
    setup.stop();
    assert.equal(stops,1);
});
});

describe('Stabilization projector class sky dragon', () => {
const read = (file) => readFileSync(new URL('../' + file, import.meta.url), 'utf8');
const range = (s, a, b) => s.slice(s.indexOf(a), s.indexOf(b, s.indexOf(a)));
const deferred = () => { let resolve, reject; const promise = new Promise((a, b) => { resolve = a; reject = b; }); return { promise, resolve, reject }; };

test('late microphone permission/rejection cannot start or alter a replacement Quiet Dragon', async () => {
    const source = range(read('ui/modals/quietDragon.js'), 'async function startSession()', 'function stopListening()');
    const pending = [], requests = [], intervals = [];
    let stopped = 0, ctxCount = 0, renders = 0;
    const navigator = { mediaDevices: { getUserMedia: () => { const d = deferred(); requests.push(d); return d.promise; } } };
    const window = { AudioContext: class {
        constructor() { ctxCount++; }
        createMediaStreamSource() { return { connect() {} }; }
        createAnalyser() { return {}; }
    } };
    const setup = new Function('navigator', 'window', 'env', `
        let stage, run, ui, openSeq = 0, unfollow = null;
        const { intervals } = env;
        const $ = () => null, giftIsReady = () => true, classRoster = () => [], levelByKey = x => x, normalizeGift = x => x, createMoodHold = () => ({}), CALIBRATE_SECONDS = 3, CAL_R = 30, CAL_LENGTH = 100, TICK_MS = 150;
        const setTimeout = () => null, setInterval = fn => intervals.push(fn), tick = () => {};
        const renderPanel = () => env.render(), calibrateHtml = () => '', setPanel = () => {}, paintClock = () => {}, paintDepth = () => {}, keepScreenOn = () => {}, onVisibility = () => {};
        const document = { addEventListener() {} };
        ${source}
        function open(classId) { stage = { dataset: {}, classList: { add() {}, remove() {}, contains() { return true; } } }; ui = { classId, gift: {}, minutes: 1 }; openSeq++; run = null; }
        return { open, startSession, get: () => ({ stage, ui, run }) };
    `)(navigator, window, { intervals, render: () => renders++ });
    const stream = () => ({ getTracks: () => [{ stop: () => stopped++ }] });
    setup.open('A'); pending.push(setup.startSession());
    setup.open('B'); pending.push(setup.startSession());
    requests[0].resolve(stream()); await pending[0];
    assert.equal(stopped, 1);
    assert.equal(ctxCount, 0);
    assert.equal(setup.get().ui.starting, true);
    assert.equal(setup.get().run, null);
    requests[1].resolve(stream()); await pending[1];
    assert.equal(setup.get().run.classId, 'B');
    assert.equal(intervals.length, 1);
    assert.equal(setup.get().ui.starting, false);
    setup.open('C'); const c = setup.startSession();
    setup.open('D'); const d = setup.startSession();
    requests[2].reject(Object.assign(new Error('Denied'), { name: 'NotAllowedError' })); await c;
    assert.equal(renders, 0);
    assert.equal(setup.get().ui.starting, true);
    requests[3].resolve(stream()); await d;
    assert.equal(intervals.length, 2);
});

test('Class Sky next lesson cache tracks changes that preserve override count', () => {
    const source = range(read('ui/classSky.js'), 'function nextLessons(', 'function hintFor(');
    const data = { allScheduleOverrides: [{ classId: 'A', date: '08-01-2027', type: 'one-time' }], allSchoolClasses: [{ id: 'A', scheduleDays: ['5'] }], teacherSettings: {} };
    let holidays = [], opening = null, calls = 0;
    const env = {
        state: { get: key => data[key] }, utils: { getTodayDateString: () => '26-12-2026' },
        getEffectiveHolidayRanges: () => holidays, getSchoolYearOpeningDay: () => opening,
        compute: () => { calls++; return new Map([['A', data.allScheduleOverrides[0].date]]); }
    };
    const getNext = new Function('env', `let nextDays = { key: '', map: new Map() }; const { state, utils, getEffectiveHolidayRanges, getSchoolYearOpeningDay } = env;
        const nextLessonDays = env.compute; ${source}; return nextLessons;`)(env);
    const classes = data.allSchoolClasses;
    assert.equal(getNext(classes).get('A'), '08-01-2027');
    assert.equal(getNext(classes).get('A'), '08-01-2027'); assert.equal(calls, 1);
    data.allScheduleOverrides[0].date = '11-01-2027';
    assert.equal(getNext(classes).get('A'), '11-01-2027');
    data.teacherSettings = { schoolYearSettings: { classEndDates: { A: '10-01-2027' } } }; getNext(classes);
    holidays = [{ start: '2027-01-11', end: '2027-01-12' }]; getNext(classes);
    opening = new Date(2027, 0, 15); getNext(classes);
    assert.equal(calls, 5);
});

test('a late close callback cannot hide or settle the replacement Class Sky early', async () => {
    const source = range(read('ui/classSky.js'), 'export function closeClassSky(', 'function pick(').replace('export ', '');
    const pending = [];
    const panel = { classList: new Set() };
    panel.classList.remove = (...keys) => keys.forEach(k => panel.classList.delete(k));
    let settled = 0;
    const setup = new Function('env', `
        let isOpen = true, opening = 1, ticker = null;
        const panelEl = () => env.panel, pillEl = () => null, stopMotion = () => {}, reduced = () => true, play = () => ({}), CLOSE_MS = 300, ended = env.ended, settle = env.settle;
        ${source}
        return { closeClassSky, open: () => { opening++; isOpen = true; }, hidden: () => env.panel.classList.has('hidden') };
    ` )({ panel, ended: () => { const d = deferred(); pending.push(d); return d.promise; }, settle: () => settled++ });
    const first = setup.closeClassSky(); setup.open(); const second = setup.closeClassSky();
    pending[0].resolve(); await first;
    assert.equal(setup.hidden(), false); assert.equal(settled, 0);
    pending[1].resolve(); await second;
    assert.equal(setup.hidden(), true); assert.equal(settled, 1);
});

test('projector retries expired bounty settlement without announcing twice or overwriting newer deadline', async () => {
    const original = read('ui/wallpaper.js');
    const source = range(original, 'const finishedTimerIds = new Set()', 'const wait = ') + '\n' +
        range(original, 'async function finishWallTimer(', 'async function selectNextCard(');
    let fail = true, writes = 0, chimes = 0, cards = 0, now = 1000, owner = 'A', reads = 0;
    const current = { status: 'active', type: 'timer', deadline: '2027-01-01' };
    const transaction = async (_db, fn) => { reads++; if (fail) throw new Error('test outage'); await fn({ get: async () => ({ data: () => current }), update: (_, data) => { writes++; Object.assign(current, data); } }); };
    const env = { getNow: () => now, owner: () => owner, transaction, chime: () => chimes++, card: () => cards++ };
    const setup = new Function('env', `
        const Date = { now: env.getNow }; const state = { get: env.owner }, PUBLIC_DATA_PATH = 'demo', db = {}, doc = () => ({}), console = { warn() {} }, quietly = () => () => {};
        const document = { getElementById: () => null }, takeSignAway = () => {}, escapeCardText = String, bountyAudienceTagHtml = () => '', clearCardTimers = () => {}, onWall = {card: null}, makeReady = () => Promise.resolve({}), leaveCurrentCard = () => Promise.resolve(), putOnWall = env.card, BELL_MS = 1;
        let deal = 0, isRunning = true, wallHourglass = null, isPaused = false;
        ${source.replaceAll("import('../firebase.js')", "Promise.resolve({runTransaction: env.transaction})").replaceAll("import('../audio.js')", "Promise.resolve({playSound: env.chime})")}
        return { finishWallTimer, retryTimerSettlements };
    `)(env);
    const timer = { id: 't', title: 'T', deadline: current.deadline };
    const flush = () => new Promise(resolve => setImmediate(resolve));
    await setup.finishWallTimer(timer); await flush();
    assert.equal(reads, 1); assert.equal(writes, 0); assert.equal(chimes, 1); assert.equal(cards, 1);
    await setup.finishWallTimer(timer); await flush();
    assert.equal(chimes, 1); assert.equal(cards, 1);
    now = 2100; fail = false; owner = 'B'; setup.retryTimerSettlements(); await flush(); assert.equal(reads, 1);
    owner = 'A'; setup.retryTimerSettlements(); await flush();
    assert.equal(writes, 1); assert.equal(current.status, 'completed');
    assert.equal(chimes, 1);
    current.status = 'active'; current.deadline = '2027-01-02'; fail = true;
    await setup.finishWallTimer({ ...timer, deadline: current.deadline }); await flush();
    current.deadline = '2027-01-03'; fail = false; now = 3200; setup.retryTimerSettlements(); await flush();
    assert.equal(writes, 1); assert.equal(current.status, 'active');
});

test('a replacement hourglass cancels the previous hide callback and remains visible', () => {
    const original = read('ui/wallpaper.js');
    const source = range(original, 'function startHourglass(', 'function stopHourglass(') + '\n' +
        range(original, 'function syncWallTimer()', 'async function finishWallTimer(');
    const callbacks = new Map();
    const env = { callbacks };
    const setup = new Function('env', `
        const Date = globalThis.Date;
        let isRunning = true, portalBusy = false, wallHourglass = null, wallpaperTimerHideTimeout = null, serial = 0;
        const oldPill = { classList: { add() {}, contains() { return false; } } };
        const sign = { dataset: {timerId:'old'}, innerHTML: 'old', querySelector() { return oldPill; } };
        const document = { getElementById: () => sign };
        const closeTimerTray = () => {}, refitFloatingCard = () => {}, syncRemoteState = () => {}, retryTimerSettlements = () => {};
        const findWallTimer = () => wallHourglass, getWallTimerState = () => ({}), buildWallpaperTimerPill = timer => timer.id;
        const setTimeout = fn => {env.callbacks.set(++serial,fn); return serial;}, clearTimeout = id => env.callbacks.delete(id);
        ${source}
        return { takeSignAway: () => takeSignAway(sign, oldPill), startHourglass, sign, timer: () => wallHourglass };
    `)(env);
    setup.takeSignAway();
    assert.equal(callbacks.size, 1);
    setup.startHourglass(1);
    assert.equal(callbacks.size, 0);
    for (const fn of callbacks.values()) fn();
    assert.equal(setup.sign.dataset.timerId, setup.timer().id);
    assert.equal(setup.sign.innerHTML, setup.timer().id);
});
});
