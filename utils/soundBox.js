// A box of finished sounds. Each one is rendered once, in a background worker, and kept: from then on
// a tap only presses "play". A sound asked for before it is ready jumps the queue and plays as soon
// as it arrives, unless its moment has passed. The Award Stars (utils/awardSound/player.js) and the
// Familiars (utils/familiarSound/player.js) each own one.

const LATE_MS = 450;
const WORKER_REST_MS = 20000;

/**
 * @param {{ label: string, isKnown: (name: string) => boolean, isStage?: (name: string) => boolean,
 *   makeWorker: () => Worker, renderHere: (name: string, rate: number) => Promise<{ left: Float32Array, right: Float32Array }>,
 *   room?: number, stageFade?: number }} options  isStage: these take the stage from one another instead of piling up.
 *   room: how many finished sounds to keep (the one unused for longest leaves first).
 */
export function createSoundBox({ label, isKnown, isStage = () => false, makeWorker, renderHere, room = Infinity, stageFade = 0.22 }) {
    const ready = new Map(); // name -> AudioBuffer, oldest use first
    const queue = [];
    const wanted = new Map(); // name -> { Tone, options, until }
    let busy = '';
    let worker = null;
    let workerBroken = false;
    let rest = 0;
    let rate = 44100;
    let makeBuffer = null;
    let onStage = null;

    function keep(name, left, right) {
        const buffer = makeBuffer(left.length);
        buffer.copyToChannel(left, 0);
        buffer.copyToChannel(right, 1);
        ready.set(name, buffer);
        while (ready.size > room) ready.delete(ready.keys().next().value);
        const wish = wanted.get(name);
        wanted.delete(name);
        if (wish && !wish.playing.over && performance.now() < wish.until) start(wish.Tone, name, wish.options, wish.playing, wish.options.sync ? (performance.now() - wish.asked) / 1000 : 0);
    }

    function done(name) {
        if (busy === name) busy = '';
        renderNext();
    }

    async function renderOnPage(name) {
        // No workers in this browser: render on the page, one sound at a time with a breath between.
        await new Promise((resolve) => setTimeout(resolve, 120));
        const { left, right } = await renderHere(name, rate);
        keep(name, left, right);
    }

    function getWorker() {
        if (worker || workerBroken || typeof Worker === 'undefined') return worker;
        try {
            worker = makeWorker();
            worker.onmessage = ({ data }) => {
                if (data.error) console.warn(`${label} sound skipped:`, data.name, data.error);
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
        else renderOnPage(name).catch((error) => console.warn(`${label} sound skipped:`, name, error)).then(() => done(name));
    }

    function request(Tone, names, first = false) {
        const context = Tone.getContext();
        if (!makeBuffer) {
            rate = Math.min(48000, context.sampleRate || 44100);
            makeBuffer = (length) => context.createBuffer(2, length, rate);
        }
        const fresh = names.filter((name) => isKnown(name) && !ready.has(name) && busy !== name && (first || !queue.includes(name)));
        if (first) {
            for (const name of fresh) if (queue.includes(name)) queue.splice(queue.indexOf(name), 1);
            queue.unshift(...fresh);
        } else queue.push(...fresh);
        renderNext();
    }

    function hush(playing, now, seconds) {
        if (!playing?.gain) return;
        try {
            playing.gain.gain.cancelScheduledValues(now);
            playing.gain.gain.setValueAtTime(playing.level, now);
            playing.gain.gain.linearRampToValueAtTime(0, now + seconds);
            playing.source.stop(now + seconds + 0.02);
        } catch (_) { /* already over */ }
    }

    function start(Tone, name, { rate: speed = 1, level = 1, loop = false, pan = 0 }, playing, skip = 0) {
        const context = Tone.getContext();
        const now = context.currentTime;
        const buffer = ready.get(name);
        // Used just now: the last to leave when the box is full.
        ready.delete(name);
        ready.set(name, buffer);
        const source = context.createBufferSource();
        const gain = context.createGain();
        source.buffer = buffer;
        if (speed !== 1) source.playbackRate.value = speed;
        if (level !== 1) gain.gain.value = level;
        source.loop = loop;
        source.connect(gain);
        let last = gain;
        if (pan && context.createStereoPanner) {
            last = context.createStereoPanner();
            last.pan.value = Math.max(-1, Math.min(1, pan));
            gain.connect(last);
        }
        Tone.connect(last, Tone.getDestination());
        Object.assign(playing, { source, gain, level });
        source.onended = () => {
            source.disconnect();
            gain.disconnect();
            if (last !== gain) last.disconnect();
            playing.over = true;
            if (onStage === playing) onStage = null;
        };
        if (isStage(name)) {
            hush(onStage, now, stageFade);
            onStage = playing;
        }
        if (skip > 0.02) {
            // Joining the picture halfway: a quick fade instead of a click.
            gain.gain.setValueAtTime(0, now);
            gain.gain.linearRampToValueAtTime(level, now + 0.04);
        }
        source.start(now, skip);
    }

    return {
        /** Render these ahead of time. Safe to call again. */
        prepare(Tone, names) {
            request(Tone, names);
        },
        /**
         * Play a sound now, or as soon as it is rendered if that is still in time.
         * @param {{ rate?: number, level?: number, loop?: boolean, pan?: number, late?: number, sync?: boolean }} [options]
         *   late: how many milliseconds it may arrive late. sync: a late one starts where the picture already is.
         * @returns {(seconds?: number) => void}  fades it out before its end
         */
        play(Tone, name, options = {}) {
            const playing = { level: 1 };
            if (ready.has(name)) start(Tone, name, options, playing);
            else {
                const asked = performance.now();
                wanted.set(name, { Tone, options, playing, asked, until: asked + (options.late ?? LATE_MS) });
                request(Tone, [name], true);
            }
            return (seconds = 0.3) => {
                if (playing.over) return;
                playing.over = true;
                hush(playing, Tone.getContext().currentTime, seconds);
            };
        }
    };
}
