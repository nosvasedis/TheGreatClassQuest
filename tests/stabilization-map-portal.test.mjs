import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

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
