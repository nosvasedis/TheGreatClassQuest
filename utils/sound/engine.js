// The everyday sound engine: every press and small moment outside the shows (which have their own music).
//
// Why it is quick and never stutters, on any machine:
// - each sound is rendered once, in a background worker, and kept: playing it is one buffer source;
// - it has its own small audio context tuned for a fast answer. Tone.js (audio.js) keeps its big buffer
//   for the shows, and no press waits for that library to arrive;
// - the speakers are kept awake while somebody is using the app. A browser puts a silent context to sleep
//   after a while, and the next sound then fades in late or loses its beginning;
// - it mends itself: a context that was paused by the system is resumed by the next press, and one whose
//   clock has stopped (a laptop woken from sleep, a projector unplugged) is replaced.

import { quietly } from '../runtimeMetrics.js';
import { detectLowPowerTier } from '../devicePerformance.mjs';
import { EVERYDAY_SOUNDS, PRESS_SOUNDS, isEverydaySound } from './cues.mjs';

const RATE = 44100;
/** A sound that could not start within this time belongs to a press that is over. */
const LATE_MS = 500;
const AWAKE_MS = 120000;
const WORKER_REST_MS = 15000;
const MOST_AT_ONCE = 10;
const MOST_PRESSES = 4;
/** Far below hearing (-100 dB), but not silence: the browser keeps the output running for it. */
const HUM = 0.00001;

let context = null;
let output = null;
let hum = null;
let sleepAt = 0;
let sleepTimer = 0;
let watchTimer = 0;

// ───────────── Recordings ─────────────

const ready = new Map(); // name -> AudioBuffer (buffers belong to no context, so they outlive one)
const queue = [];
const wishes = new Map(); // name -> the moment after which nobody wants it any more
let busy = '';
let worker = null;
let workerBroken = false;
let rest = 0;

function keep(name, left, right) {
    const buffer = new AudioBuffer({ length: left.length, numberOfChannels: 2, sampleRate: RATE });
    buffer.copyToChannel(left, 0);
    buffer.copyToChannel(right, 1);
    ready.set(name, buffer);
    const until = wishes.get(name);
    wishes.delete(name);
    if (until && performance.now() < until) playNow(name, until);
}

async function renderHere(name) {
    // No workers in this browser: render on the page, one sound at a time with a breath between.
    const [{ renderScore }, { everydayScore, trimTail }] = await Promise.all([import('../awardSound/synth.mjs'), import('./scores.mjs')]);
    await new Promise((resolve) => { setTimeout(resolve, wishes.has(name) ? 0 : 150); });
    const { left, right } = trimTail(renderScore(everydayScore(name), RATE), RATE);
    keep(name, left, right);
}

function dropWorker() {
    worker?.terminate();
    worker = null;
}

function getWorker() {
    if (worker || workerBroken || typeof Worker === 'undefined') return worker;
    try {
        worker = new Worker(new URL('./soundWorker.js', import.meta.url), { type: 'module' });
        worker.onmessage = ({ data }) => {
            if (data.error) console.warn('Sound skipped:', data.name, data.error);
            else keep(data.name, data.left, data.right);
            busy = '';
            renderNext();
        };
        worker.onerror = () => {
            workerBroken = true;
            dropWorker();
            if (busy) queue.unshift(busy);
            busy = '';
            renderNext();
        };
    } catch (_) {
        workerBroken = true;
        worker = null;
    }
    return worker;
}

function renderNext() {
    clearTimeout(rest);
    if (busy) return;
    let name = queue.shift();
    while (name && ready.has(name)) name = queue.shift();
    if (!name) {
        rest = setTimeout(dropWorker, WORKER_REST_MS);
        return;
    }
    busy = name;
    if (getWorker()) { worker.postMessage({ name, rate: RATE }); return; }
    renderHere(name)
        .catch((error) => console.warn('Sound skipped:', name, error))
        .then(() => { busy = ''; renderNext(); });
}

/** Render these ahead of time, in this order. Safe to call again. */
export function prepareEverydaySounds(names = EVERYDAY_SOUNDS) {
    if (typeof AudioBuffer === 'undefined') return;
    for (const name of names) if (isEverydaySound(name) && !ready.has(name) && busy !== name && !queue.includes(name)) queue.push(name);
    renderNext();
}

function hurry(name) {
    const place = queue.indexOf(name);
    if (place >= 0) queue.splice(place, 1);
    if (busy !== name) queue.unshift(name);
    renderNext();
}

// ───────────── The context ─────────────

const mayStart = () => navigator.userActivation?.hasBeenActive !== false;

function openContext() {
    if (context && context.state !== 'closed') return context;
    const Context = window.AudioContext || window.webkitAudioContext;
    if (!Context) return null;
    try {
        // A weak machine gets a slightly larger buffer: a few thousandths of a second for no crackle.
        context = new Context({ latencyHint: detectLowPowerTier() ? 'balanced' : 'interactive' });
        output = context.createGain();
        output.connect(context.destination);
    } catch (error) {
        console.warn('Sound is not available:', error);
        context = null;
    }
    hum = null;
    return context;
}

function startHum() {
    if (hum || !context) return;
    const buffer = new AudioBuffer({ length: RATE, numberOfChannels: 1, sampleRate: RATE });
    const samples = buffer.getChannelData(0);
    for (let i = 0; i < samples.length; i += 1) samples[i] = (Math.random() * 2 - 1) * HUM;
    hum = context.createBufferSource();
    hum.buffer = buffer;
    hum.loop = true;
    hum.connect(context.destination);
    hum.start();
}

/** Nobody has touched the app for a while: let the audio hardware (and the battery) rest. */
function sleepWhenIdle() {
    sleepTimer = 0;
    const left = sleepAt - performance.now();
    if (left > 0) { sleepTimer = setTimeout(sleepWhenIdle, left + 50); return; }
    try { hum?.stop(); } catch (_) { /* already over */ }
    hum = null;
    context?.suspend().catch(quietly('utils/sound/engine.js'));
}

/** Somebody is here: have the speakers running before the press lands. Cheap; call it freely. */
export function wakeSound() {
    if (!mayStart() || !openContext()) return;
    sleepAt = performance.now() + AWAKE_MS;
    if (!sleepTimer) sleepTimer = setTimeout(sleepWhenIdle, AWAKE_MS + 50);
    if (context.state !== 'running') context.resume().catch(quietly('utils/sound/engine.js'));
    startHum();
}

function replaceContext() {
    const old = context;
    context = null;
    hum = null;
    playing.length = 0;
    old?.close().catch(quietly('utils/sound/engine.js'));
    wakeSound();
}

/** After a sound starts, the audio clock must move. If it stands still, the output is dead. */
function watchClock() {
    if (watchTimer || !context) return;
    const watched = context;
    const from = watched.currentTime;
    watchTimer = setTimeout(() => {
        watchTimer = 0;
        if (watched === context && watched.state === 'running' && watched.currentTime === from) replaceContext();
    }, 400);
}

// ───────────── Playing ─────────────

const playing = []; // { source, gain, press, level }
const PRESSES = new Set(PRESS_SOUNDS);
/** Presses close together step back, each a little softer than the last, down to half. */
const FLURRY_MS = 1200;
const SOFTEST = 0.5;
let pressLevel = 1;
let pressedAt = -Infinity;
let lastName = '';
let lastAt = 0;

function nextPressLevel() {
    const now = performance.now();
    pressLevel = now - pressedAt < FLURRY_MS ? Math.max(SOFTEST, pressLevel * 0.86) : 1;
    pressedAt = now;
    return pressLevel;
}

/** Let the oldest ringing sound go gently, so a flurry of presses stays clear instead of piling up. */
function makeRoom(press) {
    const presses = playing.filter((voice) => voice.press);
    const oldest = press && presses.length >= MOST_PRESSES ? presses[0] : playing.length >= MOST_AT_ONCE ? playing[0] : null;
    if (!oldest) return;
    playing.splice(playing.indexOf(oldest), 1);
    const now = context.currentTime;
    try {
        oldest.gain.gain.setValueAtTime(oldest.level, now);
        oldest.gain.gain.linearRampToValueAtTime(0, now + 0.12);
        oldest.source.stop(now + 0.14);
    } catch (_) { /* already over */ }
}

function start(name) {
    const press = PRESSES.has(name);
    makeRoom(press);
    const source = context.createBufferSource();
    const gain = context.createGain();
    const level = press ? nextPressLevel() : 1;
    source.buffer = ready.get(name);
    gain.gain.value = level;
    source.connect(gain).connect(output);
    const voice = { source, gain, press, level };
    playing.push(voice);
    source.onended = () => {
        source.disconnect();
        gain.disconnect();
        const place = playing.indexOf(voice);
        if (place >= 0) playing.splice(place, 1);
    };
    source.start();
    watchClock();
}

function playNow(name, until) {
    wakeSound();
    if (!context) return;
    if (context.state === 'running') { start(name); return; }
    // The speakers are waking up: the sound follows as soon as they are, if that is still in time.
    context.resume()
        .then(() => { if (performance.now() < until && context?.state === 'running') start(name); })
        .catch(quietly('utils/sound/engine.js'));
}

/** Play an everyday sound now, or as soon as it is rendered if that is still in time. */
export function playEverydaySound(name) {
    if (!isEverydaySound(name) || !mayStart()) return;
    const now = performance.now();
    // Two parts of the app answering the same press with the same sound.
    if (name === lastName && now - lastAt < 45) return;
    lastName = name;
    lastAt = now;
    if (ready.has(name)) { playNow(name, now + LATE_MS); return; }
    wakeSound();
    wishes.set(name, now + LATE_MS);
    hurry(name);
}

/** For the preview page and tests: what the engine is doing. */
export function soundEngineState() {
    return { state: context?.state || 'none', latency: context ? (context.baseLatency || 0) + (context.outputLatency || 0) : 0, ready: ready.size, waiting: queue.length + (busy ? 1 : 0), playing: playing.length, humming: Boolean(hum), time: context?.currentTime || 0 };
}
