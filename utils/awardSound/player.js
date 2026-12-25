// Plays the Award Stars sounds. Each one is rendered once, in a background worker, and kept: from then
// on a tap only presses "play". A sound asked for before it is ready jumps the queue and plays as
// soon as it arrives, unless its moment has passed.

import { isAwardSound } from './cues.mjs';

export { isAwardSound };

const LATE_MS = 450;
const WORKER_REST_MS = 20000;

const ready = new Map(); // name -> AudioBuffer
const queue = [];
const wanted = new Map(); // name -> { Tone, until }
let busy = '';
let worker = null;
let workerBroken = false;
let rest = 0;
let rate = 44100;
let makeBuffer = null;

/** Sounds that take the stage from one another: a new star hushes the last one instead of piling up. */
const isStage = (name) => /^(award_[123]|award_whole|hero_|boon_l|teacher_|welcome_)/.test(name);
let onStage = null;

function keep(name, left, right) {
    const buffer = makeBuffer(left.length);
    buffer.copyToChannel(left, 0);
    buffer.copyToChannel(right, 1);
    ready.set(name, buffer);
    const wish = wanted.get(name);
    wanted.delete(name);
    if (wish && performance.now() < wish.until) start(wish.Tone, name);
}

function done(name) {
    if (busy === name) busy = '';
    renderNext();
}

async function renderHere(name) {
    // No workers in this browser: render on the page, one sound at a time with a breath between.
    const [{ renderScore }, { awardScore }] = await Promise.all([import('./synth.mjs'), import('./scores.mjs')]);
    await new Promise((resolve) => setTimeout(resolve, 120));
    const { left, right } = renderScore(awardScore(name), rate);
    keep(name, left, right);
}

function getWorker() {
    if (worker || workerBroken || typeof Worker === 'undefined') return worker;
    try {
        worker = new Worker(new URL('./awardSoundWorker.js', import.meta.url), { type: 'module' });
        worker.onmessage = ({ data }) => {
            if (data.error) console.warn('Award sound skipped:', data.name, data.error);
            else keep(data.name, data.left, data.right);
            done(data.name);
        };
        worker.onerror = () => {
            workerBroken = true;
            worker?.terminate();
            worker = null;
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
    const name = queue.shift();
    if (!name) {
        rest = setTimeout(() => { worker?.terminate(); worker = null; }, WORKER_REST_MS);
        return;
    }
    if (ready.has(name)) { renderNext(); return; }
    busy = name;
    if (getWorker()) worker.postMessage({ name, rate });
    else renderHere(name).catch((error) => console.warn('Award sound skipped:', name, error)).then(() => done(name));
}

function request(Tone, names, first = false) {
    const context = Tone.getContext();
    if (!makeBuffer) {
        rate = Math.min(48000, context.sampleRate || 44100);
        makeBuffer = (length) => context.createBuffer(2, length, rate);
    }
    const fresh = names.filter((name) => isAwardSound(name) && !ready.has(name) && busy !== name && (first || !queue.includes(name)));
    if (first) {
        for (const name of fresh) if (queue.includes(name)) queue.splice(queue.indexOf(name), 1);
        queue.unshift(...fresh);
    } else queue.push(...fresh);
    renderNext();
}

/** Render these ahead of time. Safe to call again. */
export function prepareSounds(Tone, names) {
    request(Tone, names);
}

function hush(playing, now, seconds) {
    if (!playing) return;
    try {
        playing.gain.gain.cancelScheduledValues(now);
        playing.gain.gain.setValueAtTime(1, now);
        playing.gain.gain.linearRampToValueAtTime(0, now + seconds);
        playing.source.stop(now + seconds + 0.02);
    } catch (_) { /* already over */ }
}

function start(Tone, name) {
    const context = Tone.getContext();
    const now = context.currentTime;
    const source = context.createBufferSource();
    const gain = context.createGain();
    source.buffer = ready.get(name);
    source.connect(gain);
    Tone.connect(gain, Tone.getDestination());
    const playing = { source, gain };
    source.onended = () => {
        source.disconnect();
        gain.disconnect();
        if (onStage === playing) onStage = null;
    };
    if (isStage(name)) {
        hush(onStage, now, 0.22);
        onStage = playing;
    }
    source.start(now);
}

/** Play a sound now, or as soon as it is rendered if that is still in time. */
export function playAwardSound(Tone, name) {
    if (ready.has(name)) { start(Tone, name); return; }
    wanted.set(name, { Tone, until: performance.now() + LATE_MS });
    request(Tone, [name], true);
}
