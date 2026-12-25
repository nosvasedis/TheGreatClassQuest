// The sound of the Hero of the Day show. Finished recordings (tools/dawn-music/score.py), fetched and
// decoded before they are needed and put on the audio clock all at once, so a busy computer cannot make
// them late. Nothing here is needed by the picture: without sound the show runs just the same.

import { quietly } from '../../utils/runtimeMetrics.js';
import { BAR, HUSH, DROP } from './plan.mjs';

const RATE = 44100;
const LOOP_PAD = 0.5;
const NIGHT_SECONDS = 4 * BAR;
/** A small sound that is this late belongs to a moment that is over; music joins in where the picture is. */
const LATE = 0.12;
const MUSIC = new Set(['night', 'rise', 'hush', 'drop', 'crown', 'cheer']);
const LEVEL = { night: 0.9, rise: 0.95, hush: 1, drop: 0.95, crown: 1, cheer: 0.5 };
const EFFECTS = ['light', 'pass', 'hover', 'away', 'tick', 'ribbon', 'story'];

const urlOf = (name) => (name === 'cheer' ? 'assets/ceremony/fx/cheer.mp3' : `assets/hero/dawn/${name}.mp3`);
const buffers = new Map(); // name -> Promise<AudioBuffer|null>

function load(name) {
    if (!buffers.has(name)) {
        const Offline = window.OfflineAudioContext || window.webkitOfflineAudioContext;
        const loading = Offline
            ? fetch(urlOf(name))
                .then((answer) => (answer.ok ? answer.arrayBuffer() : Promise.reject(new Error(`${name}: ${answer.status}`))))
                .then((bytes) => new Offline(2, 1, RATE).decodeAudioData(bytes))
                .catch((error) => { buffers.delete(name); console.warn('Hero of the Day sound skipped:', error); return null; })
            : Promise.resolve(null);
        buffers.set(name, loading);
    }
    return buffers.get(name);
}

/** What one show needs, in the order it is heard. */
const wanted = (act) => ['rise', 'night', 'light', ...(act === 'calm' ? [] : ['1', '1b', '2', '3'].map((cell) => `${act}-${cell}`)), ...EFFECTS, 'hush', 'drop', 'crown', 'cheer'];

/** Fetch and decode ahead of time, two at a time. Safe to call again. */
export async function warmDawnSound(act) {
    const names = wanted(act).filter((name, i, all) => all.indexOf(name) === i);
    const next = async () => { while (names.length) await load(names.shift()); };
    await Promise.all([next(), next()]);
}

/** Some 25 MB of samples: given back after the show. */
export function forgetDawnSound() {
    buffers.clear();
}

/** One evening's sound. `muted` = the app's sound switch. Every call is safe when there is no sound. */
export function openDawnSound({ act, muted = false }) {
    const Context = window.AudioContext || window.webkitAudioContext;
    let context = null;
    let master = null;
    let closed = false;
    let awake = null; // a browser may hold the sound back: whatever comes later then joins where the show is
    const playing = new Map(); // group -> Set<{ source, gain, level }>

    if (Context && !muted) {
        try {
            // 'playback' = a bigger buffer: a few hundredths of a second for no crackle. The delay is known and taken off.
            context = new Context({ latencyHint: 'playback', sampleRate: RATE });
            const limiter = context.createDynamicsCompressor();
            limiter.threshold.value = -4; limiter.ratio.value = 12; limiter.attack.value = 0.002; limiter.release.value = 0.18;
            master = context.createGain();
            master.connect(limiter).connect(context.destination);
            awake = context.resume().catch(quietly('features/heroDawn/sound.js'));
        } catch (error) {
            console.warn('Hero of the Day plays without sound:', error);
            context = null;
        }
        warmDawnSound(act);
    }

    const delay = () => Math.min(0.25, context?.outputLatency || context?.baseLatency || 0);

    function start(buffer, name, group, wall, { rate = 1, level = 1, loop = false }) {
        if (closed || !context || !buffer || context.state === 'closed') return;
        // `wall` is a moment on the page's clock; here it becomes one on the audio clock.
        const at = context.currentTime + (wall - performance.now()) / 1000 - delay();
        const late = context.currentTime - at;
        if (late > LATE && !MUSIC.has(name) && !name.includes('-')) return;
        const skip = Math.max(0, late) * rate;
        if (!loop && skip >= buffer.duration) return;
        const source = context.createBufferSource();
        const gain = context.createGain();
        const loudness = level * (LEVEL[name] ?? 1);
        source.buffer = buffer;
        source.playbackRate.value = rate;
        source.connect(gain).connect(master);
        const when = Math.max(context.currentTime, at);
        gain.gain.setValueAtTime(skip > 0.02 || loop ? 0 : loudness, when);
        if (skip > 0.02 || loop) gain.gain.linearRampToValueAtTime(loudness, when + (loop ? 1.2 : 0.05));
        if (loop) { source.loop = true; source.loopStart = LOOP_PAD; source.loopEnd = LOOP_PAD + NIGHT_SECONDS; }
        source.start(when, loop ? LOOP_PAD : skip);
        const voice = { source, gain };
        if (!playing.has(group)) playing.set(group, new Set());
        playing.get(group).add(voice);
        source.onended = () => { playing.get(group)?.delete(voice); source.disconnect(); gain.disconnect(); };
    }

    const cancelled = new Set();
    let generation = 0;

    /** @param {{ name: string, wall: number, group?: string, rate?: number, level?: number, loop?: boolean }} cue */
    function cue({ name, wall, group = 'show', ...options }) {
        if (!context || closed) return;
        const mine = `${group}#${generation}`;
        Promise.all([load(name), awake]).then(([buffer]) => { if (!cancelled.has(mine)) start(buffer, name, group, wall, options); });
    }

    /** Let a group go, whether it is sounding, waiting on the clock or still on its way. */
    function stop(group, seconds = 0.1) {
        cancelled.add(`${group}#${generation}`);
        for (const { source, gain } of playing.get(group) || []) {
            try {
                const now = context.currentTime;
                if (gain.gain.cancelAndHoldAtTime) gain.gain.cancelAndHoldAtTime(now);
                else gain.gain.cancelScheduledValues(now);
                gain.gain.linearRampToValueAtTime(0, now + seconds);
                source.stop(now + seconds + 0.02);
            } catch (_) { /* already over */ }
        }
    }

    return {
        opening(wall) {
            cue({ name: 'rise', wall: wall + 60, group: 'rise' });
            cue({ name: 'night', wall: wall + 900, group: 'night', loop: true });
        },
        /** One small sound now. */
        play(name, options = {}) { cue({ name, wall: performance.now() + 5, group: 'small', ...options }); },
        /** The whole suspense, from `wall` = its first beat. */
        suspense(plan, wall) {
            const at = (seconds) => wall + seconds * 1000;
            plan.cells.forEach((cell, i) => cue({ name: `${plan.act}-${cell}`, wall: at(i * BAR), group: 'suspense' }));
            plan.sounds.forEach((sound) => cue({ ...sound, wall: at(sound.at), group: 'suspense' }));
            setTimeout(() => { if (!closed) stop('night', 1.2); }, Math.max(0, at(0) - performance.now()));
            if (!plan.calm) cue({ name: 'hush', wall: at(plan.crownAt - HUSH), group: 'suspense' });
            this.crowning(at(plan.crownAt));
        },
        /** The fall of the crown and the sunrise, landing at `wall`. */
        crowning(wall) {
            cue({ name: 'drop', wall: wall - DROP * 1000, group: 'crowning' });
            cue({ name: 'crown', wall, group: 'crowning' });
            cue({ name: 'cheer', wall: wall + 260, group: 'crowning' });
        },
        /** Everything before the crowning falls silent, and a new crowning can be put on the clock. */
        skip() {
            ['suspense', 'crowning', 'rise', 'night'].forEach((group) => stop(group, 0.12));
            generation += 1;
        },
        close(seconds = 0.3) {
            if (closed) return;
            [...playing.keys()].forEach((group) => stop(group, seconds));
            closed = true;
            const old = context;
            if (old) setTimeout(() => old.close().catch(quietly('features/heroDawn/sound.js')), seconds * 1000 + 250);
        }
    };
}
