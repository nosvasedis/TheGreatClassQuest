// The Award Stars sounds, written down as scores and recorded once.
//
// Building a bell choir note by note costs a slow classroom computer about a second, right in the
// middle of a tap. So each sound is played once into a silent recorder while nothing is happening,
// and from then on a tap only presses "play". Until its recording is ready a sound is built live.

const noise = (type, envelope, volume) => ({ noise: { type }, envelope, volume });

/** The instruments. `direct` ones go straight to the speakers, the rest through the shared room echo. */
export const AWARD_VOICES = {
    bell: {
        kind: 'FMSynth',
        options: {
            harmonicity: 3.01,
            modulationIndex: 7,
            oscillator: { type: 'sine' },
            envelope: { attack: 0.002, decay: 0.55, sustain: 0, release: 0.9 },
            modulation: { type: 'sine' },
            modulationEnvelope: { attack: 0.002, decay: 0.35, sustain: 0, release: 0.4 },
            volume: -15
        }
    },
    pad: {
        kind: 'Synth',
        options: { oscillator: { type: 'triangle' }, envelope: { attack: 0.04, decay: 0.5, sustain: 0.25, release: 1.1 }, volume: -20 }
    },
    sparkle: {
        kind: 'NoiseSynth',
        filter: { frequency: 7000, type: 'highpass' },
        options: noise('white', { attack: 0.02, decay: 0.45, sustain: 0, release: 0.2 }, -24)
    },
    swell: {
        kind: 'MembraneSynth',
        direct: true,
        options: { pitchDecay: 0.08, octaves: 4, envelope: { attack: 0.002, decay: 0.6, sustain: 0, release: 0.5 }, volume: -13 }
    },
    twang: {
        kind: 'FMSynth',
        options: {
            harmonicity: 3,
            modulationIndex: 10,
            oscillator: { type: 'sine' },
            envelope: { attack: 0.01, decay: 0.2, sustain: 0.1, release: 0.5 },
            modulation: { type: 'square' },
            modulationEnvelope: { attack: 0.01, decay: 0.1, sustain: 0.2, release: 0.4 },
            volume: -5
        }
    },
    whisk: {
        kind: 'NoiseSynth',
        direct: true,
        options: noise('pink', { attack: 0.02, decay: 0.1, sustain: 0.01, release: 0.3 }, -10)
    }
};

/** Seconds of the note lengths used below, at the app's fixed 120 beats a minute. */
export const NOTE_SECONDS = { '1n': 2, '2n': 1, '4n': 0.5, '8n': 0.25, '16n': 0.125, '32n': 0.0625 };

const run = (voice, notes, length, from, step, velocity = 1) =>
    notes.map((note, i) => ({ voice, note, length, at: from + i * step, velocity }));

/** What each sound plays: which instrument, which note, for how long, when, how loud. */
export const AWARD_SCORES = {
    award_1: [
        ...run('bell', ['E6'], '16n', 0, 0),
        ...run('bell', ['B6'], '32n', 0.08, 0, 0.5),
        ...run('sparkle', [null], '16n', 0.02, 0),
        ...run('bell', ['E7'], '32n', 0.8, 0, 0.35)
    ],
    award_2: [
        ...run('bell', ['C6', 'E6', 'G6'], '16n', 0, 0.075, 0.8),
        ...run('bell', ['C7', 'E7'], '8n', 0.24, 0, 0.6),
        ...run('sparkle', [null], '8n', 0.05, 0),
        ...run('bell', ['G7', 'C7'], '32n', 0.8, 0.12, 0.3)
    ],
    award_3: [
        ...run('swell', ['C2'], '8n', 0, 0),
        ...run('bell', ['C5', 'E5', 'G5', 'C6', 'E6', 'G6'], '16n', 0.03, 0.05, 0.75),
        ...run('pad', ['C5', 'G5', 'E6'], '2n', 0.3, 0),
        ...run('bell', ['C6', 'E6', 'G6', 'C7'], '4n', 0.36, 0, 0.9),
        ...run('sparkle', [null], '4n', 0.3, 0),
        ...run('twang', ['C7'], '32n', 0.55, 0),
        ...run('bell', ['G7', 'E7', 'C8'], '32n', 0.8, 0.12, 0.3)
    ],
    // Everyone in the room shines: a warm rising chord that settles, once.
    award_whole: [
        ...run('bell', ['G5', 'C6', 'E6', 'G6', 'C7'], '8n', 0, 0.09, 0.55),
        ...run('pad', ['C5', 'G5', 'E6'], '1n', 0.45, 0),
        ...run('sparkle', [null], '4n', 0.5, 0)
    ],
    award_undo: [
        ...run('bell', ['G5'], '32n', 0, 0, 0.45),
        ...run('bell', ['C5'], '16n', 0.09, 0, 0.4),
        ...run('whisk', [null], '16n', 0, 0)
    ],
    virtue_teamwork: run('bell', ['G5'], '32n', 0, 0, 0.45),
    virtue_creativity: run('bell', ['A5'], '32n', 0, 0, 0.45),
    virtue_respect: run('bell', ['E5'], '32n', 0, 0, 0.45),
    virtue_focus: run('bell', ['C6'], '32n', 0, 0, 0.45)
};

/** How long a score rings, echo not included. */
export function scoreSeconds(score) {
    return Math.max(...score.map((n) => n.at + NOTE_SECONDS[n.length] + (AWARD_VOICES[n.voice].options.envelope.release || 0))) + 0.05;
}

/** The order they are recorded in: the sounds that take longest to build come first. */
const RECORD_ORDER = ['award_3', 'award_2', 'award_1', 'virtue_teamwork', 'virtue_creativity', 'virtue_respect', 'virtue_focus', 'award_undo', 'award_whole'];

const recordings = new Map();
let recording = null;

/** One quiet moment. Each instrument is built in its own, so recording never holds up a tap. */
const quietMoment = () => new Promise((done) => {
    if (typeof window.requestIdleCallback === 'function') window.requestIdleCallback(done, { timeout: 220 });
    else setTimeout(done, 60);
});

async function recordScore(Tone, score) {
    // Two tracks: the left one goes through the echo later, the right one straight out.
    const studio = new Tone.OfflineContext(2, scoreSeconds(score), Tone.getContext().sampleRate);
    const tracks = studio.createChannelMerger(2);
    Tone.connect(tracks, studio.destination);
    const nodes = [];
    for (const { voice, note, length, at, velocity } of score) {
        await quietMoment();
        const { kind, options, filter, direct } = AWARD_VOICES[voice];
        const synth = new Tone[kind]({ ...options, context: studio });
        nodes.push(synth);
        let last = synth;
        if (filter) {
            last = new Tone.Filter({ ...filter, context: studio });
            nodes.push(last);
            synth.connect(last);
        }
        Tone.connect(last, tracks, 0, direct ? 1 : 0);
        const seconds = NOTE_SECONDS[length];
        if (note) synth.triggerAttackRelease(note, seconds, at + 0.001, velocity);
        else synth.triggerAttackRelease(seconds, at + 0.001, velocity);
    }
    await quietMoment();
    const buffer = (await studio.render()).get();
    nodes.forEach((node) => { try { node.dispose(); } catch (_) { /* gone */ } });
    return buffer;
}

/** Record every Award Stars sound, one after the other, in quiet moments. Safe to call again. */
export function recordAwardSounds(Tone) {
    recording = recording || (async () => {
        for (const name of RECORD_ORDER) {
            if (recordings.has(name)) continue;
            const buffer = await recordScore(Tone, AWARD_SCORES[name]);
            if (buffer) recordings.set(name, buffer);
        }
    })().catch((error) => {
        // The live instruments still play; the next visit to the tab tries again.
        console.warn('Award sounds could not be recorded ahead:', error);
        recording = null;
    });
    return recording;
}

/** Play a recorded sound at the time `startAt()` gives. False when there is no recording yet. */
export function playAwardRecording(Tone, name, startAt, echo) {
    const buffer = recordings.get(name);
    if (!buffer || !echo) return false;
    const context = Tone.getContext();
    const source = context.createBufferSource();
    source.buffer = buffer;
    const tracks = context.createChannelSplitter(2);
    source.connect(tracks);
    Tone.connect(tracks, echo, 0, 0);
    Tone.connect(tracks, Tone.getDestination(), 1, 0);
    source.onended = () => { source.disconnect(); tracks.disconnect(); };
    source.start(startAt());
    return true;
}
