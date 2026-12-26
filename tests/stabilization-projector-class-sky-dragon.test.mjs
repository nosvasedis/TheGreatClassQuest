import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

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
