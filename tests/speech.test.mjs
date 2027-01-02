import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from './helpers/source.mjs';

const root = new URL('../', import.meta.url);
const tick = () => new Promise(resolve => setImmediate(resolve));
const mp3 = Uint8Array.from([0x49, 0x44, 0x33, ...Array(100).fill(0)]);

function setGlobal(t, name, value) {
    const original = Object.getOwnPropertyDescriptor(globalThis, name);
    Object.defineProperty(globalThis, name, { value, configurable: true, writable: true });
    t.after(() => { if (original) Object.defineProperty(globalThis, name, original); else delete globalThis[name]; });
}

async function workerModule() {
    const source = await readFile(new URL('scratch/ai-proxy-worker/src/worker.js', root), 'utf8');
    return (await import(`data:text/javascript;base64,${Buffer.from(source).toString('base64')}#${crypto.randomUUID()}`)).default;
}
function request(payload, authenticated = true) {
    return new Request('https://worker.example/', {
        method: 'POST', headers: { Origin: 'http://localhost:3000', 'Content-Type': 'application/json',
            ...(authenticated ? { 'X-GCQ-Service-Key': 'speech-test-service' } : {}) },
        body: JSON.stringify(payload)
    });
}
function environment(run) {
    return { GCQ_AI_SERVICE_KEY: 'speech-test-service', FIREBASE_PROJECT_ID: 'the-great-class-quest',
        SPEECH_FREE_PLAN_CONFIRMED: 'true', AI: { run } };
}

test('a named voice accepts stream, bytes, Response, and base64 outputs', async () => {
    for (const output of [mp3, new Response(mp3), new Blob([mp3]).stream(), { audio: Buffer.from(mp3).toString('base64') }]) {
        const worker = await workerModule();
        const env = { ...environment(async (model, input) => {
            assert.equal(model, '@cf/deepgram/aura-1');
            assert.deepEqual(input, { text: 'Together we learn.', speaker: 'stella', encoding: 'mp3' });
            return output;
        }), QUOTE_CACHE: memoryKv() };
        const response = await worker.fetch(request({ text: 'Together we learn.', voice: 'stella', model_id: 'paid-model' }), env, {});
        assert.equal(response.status, 200);
        assert.equal(response.headers.get('Content-Type'), 'audio/mpeg');
        assert.equal(response.headers.get('Cache-Control'), 'no-store');
        assert.equal(response.headers.get('Access-Control-Allow-Origin'), 'http://localhost:3000');
        assert.deepEqual(new Uint8Array(await response.arrayBuffer()), mp3);
    }
});

test('speech recognizes base64 WAV and returns the correct MIME type', async () => {
    const worker = await workerModule();
    const wav = new Uint8Array(64);
    wav.set(new TextEncoder().encode('RIFF'), 0);
    wav.set(new TextEncoder().encode('WAVE'), 8);
    const env = { ...environment(async () => ({ audio: Buffer.from(wav).toString('base64') })), QUOTE_CACHE: memoryKv() };
    const response = await worker.fetch(request({ text: 'Hello', voice: 'stella' }), env, {});
    assert.equal(response.status, 200);
    assert.equal(response.headers.get('Content-Type'), 'audio/wav');
    assert.deepEqual(new Uint8Array(await response.arrayBuffer()), wav);
});

test('speech does no inference without verified free plan, authentication, or valid English input', async () => {
    for (const scenario of ['plan', 'auth', 'language', 'length', 'empty', 'binding']) {
        const worker = await workerModule();
        const env = environment(() => assert.fail('Inference must not run'));
        const payload = { text: 'Hello' };
        if (scenario === 'plan') delete env.SPEECH_FREE_PLAN_CONFIRMED;
        if (scenario === 'binding') delete env.AI;
        if (scenario === 'length') payload.text = 'a'.repeat(1001);
        if (scenario === 'empty') payload.text = ' ';
        if (scenario === 'language') payload.lang = 'el';
        const response = await worker.fetch(request(payload, scenario !== 'auth'), env, {});
        assert.equal(response.status, scenario === 'auth' ? 401 : ['plan', 'binding'].includes(scenario) ? 503 : 400);
    }
});

test('named-voice failures hand the line to the device voice and try no other model', async () => {
    for (const kind of ['quota', 'json', 'empty', 'wrapper', 'http-error']) {
        const worker = await workerModule();
        const models = [];
        const env = { ...environment(async (model) => {
            models.push(model);
            if (kind === 'quota') throw new Error('Neuron limit exceeded');
            if (kind === 'json') return new Response('{"error":"unavailable"}');
            if (kind === 'empty') return new Uint8Array();
            if (kind === 'wrapper') return { error: 'unavailable' };
            return new Response(mp3, { status: 503 });
        }), QUOTE_CACHE: memoryKv() };
        const response = await worker.fetch(request({ text: 'Hello', voice: 'orion' }), env, {});
        assert.equal(response.status, 429, kind);
        assert.ok(Number(response.headers.get('Retry-After')) >= 60, kind);
        assert.deepEqual(models, ['@cf/deepgram/aura-2-en', '@cf/deepgram/aura-1'], kind);
        assert.equal(response.headers.get('X-GCQ-Error-Source'), 'speech-unavailable');
    }
});

test('plain narration runs no inference: MeloTTS is retired and the device voice reads', async () => {
    const worker = await workerModule();
    const env = { ...environment(() => assert.fail('No model may run for a plain line')), QUOTE_CACHE: memoryKv() };
    const response = await worker.fetch(request({ text: 'The chronicle of October.' }), env, {});
    assert.equal(response.status, 503);
    assert.equal(response.headers.get('X-GCQ-Error-Source'), 'speech-device-only');
    const source = await readFile(new URL('scratch/ai-proxy-worker/src/worker.js', root), 'utf8');
    assert.doesNotMatch(source, /AI\.run\(RETIRED_SPEECH_MODEL/);
});

async function setupNarrator(t, generate, { autoEnd = true, denyAudio = false, voices = true } = {}) {
    let source = await readFile(new URL('features/tts.js', root), 'utf8');
    source = source.replaceAll("await import('../api.js')", '({ callSpeechApi: globalThis.__speechGenerate })');
    const audios = [];
    const spoken = [];
    const released = [];
    const synth = { getVoices: () => voices ? [{ name: 'English', lang: 'en-GB' }] : [],
        addEventListener(name, callback) { voices = true; queueMicrotask(callback); }, removeEventListener() {},
        cancel() {}, resume() {}, speak(utterance) {
            spoken.push(utterance);
            queueMicrotask(() => { utterance.onstart?.(); if (autoEnd) utterance.onend?.(); });
        } };
    class Audio {
        constructor() { audios.push(this); }
        pause() {}
        play() {
            if (this.src.startsWith('data:')) return Promise.resolve();
            if (denyAudio) return Promise.reject(new Error('Autoplay blocked'));
            queueMicrotask(() => { this.onplaying?.(); if (autoEnd) this.onended?.(); });
            return Promise.resolve();
        }
    }
    setGlobal(t, 'window', { speechSynthesis: synth });
    setGlobal(t, 'Audio', Audio);
    setGlobal(t, 'SpeechSynthesisUtterance', class { constructor(text) { this.text = text; } });
    setGlobal(t, '__speechGenerate', generate);
    t.mock.method(URL, 'createObjectURL', () => `blob:${crypto.randomUUID()}`);
    t.mock.method(URL, 'revokeObjectURL', url => released.push(url));
    const module = await import(`data:text/javascript;base64,${Buffer.from(source).toString('base64')}#${crypto.randomUUID()}`);
    t.after(() => module.stopSpeech());
    return { ...module, audios, spoken, released };
}

test('narration works without device voices and replay uses cached audio once', async t => {
    let generations = 0, starts = 0, ends = 0;
    const narrator = await setupNarrator(t, async () => { generations += 1; return new Blob([mp3]); });
    globalThis.window = {};
    assert.equal(narrator.isTtsSupported(), true);
    const opts = { voice: 'luna', onStart() { starts += 1; }, onEnd() { ends += 1; } };
    narrator.speakText('A shared adventure.', opts);
    assert.equal(narrator.isSpeaking(), true);
    await tick();
    assert.equal(narrator.isSpeaking(), false);
    narrator.speakText('A shared adventure.', opts);
    await tick();
    assert.equal(generations, 1);
    assert.equal(starts, 2); assert.equal(ends, 2);
    assert.equal(narrator.released.length, 2);
    assert.equal(narrator.audios.length, 1, 'Later pages reuse the mobile-unlocked audio element');
});

test('stopping pending speech ignores late audio and cannot turn a page', async t => {
    let release, ended = 0;
    const narrator = await setupNarrator(t, () => new Promise(resolve => { release = resolve; }));
    narrator.speakText('Waiting for narration.', { voice: 'luna', onEnd() { ended += 1; } });
    await tick();
    narrator.stopSpeech();
    release(new Blob([mp3]));
    await tick();
    assert.equal(narrator.isSpeaking(), false);
    assert.equal(ended, 0);
    assert.equal(narrator.released.length, 0);
});

test('stop during playback cleans audio without end/error callbacks', async t => {
    let callbacks = 0;
    const narrator = await setupNarrator(t, async () => new Blob([mp3]), { autoEnd: false });
    narrator.speakText('Our story.', { voice: 'luna', onEnd() { callbacks++; }, onError() { callbacks++; } });
    await tick();
    const oldEnd = narrator.audios[0].onended;
    narrator.stopSpeech();
    oldEnd?.();
    await tick();
    assert.equal(callbacks, 0);
    assert.equal(narrator.released.length, 1);
});

test('quota failures use ready device voices and finish long narration once', async t => {
    let starts = 0, ends = 0, calls = 0;
    const narrator = await setupNarrator(t, async () => { calls++; throw new Error('quota exceeded'); }, { voices: false });
    const text = 'The children share a wonderful adventure. '.repeat(45).trim();
    narrator.speakText(text, { voice: 'luna', voiceHint: 'en', onStart() { starts++; }, onEnd() { ends++; } });
    await tick();
    assert.equal(calls, 1);
    assert.equal(starts, 1); assert.equal(ends, 1);
    assert.ok(narrator.spoken.every(u => u.text.length <= 650));
    assert.equal(narrator.spoken.map(u => u.text).join(' '), text);
    assert.equal(narrator.isSpeaking(), false);
});

test('autoplay denial uses device narration; Greek never requests a cloud voice', async t => {
    let calls = 0;
    const narrator = await setupNarrator(t, async () => { calls++; return new Blob([mp3]); }, { denyAudio: true });
    narrator.speakText('We read together.', { voice: 'luna' });
    await tick();
    narrator.speakText('Διαβάζουμε μαζί.', { voice: 'luna', voiceHint: 'el' });
    await tick();
    assert.equal(calls, 1);
    assert.equal(narrator.spoken.length, 2);
    assert.equal(narrator.spoken[1].lang, 'el');
});

test('text splitting preserves unbroken words and surrogate pairs', async t => {
    const narrator = await setupNarrator(t, async () => new Blob([mp3]));
    const text = 'x'.repeat(649) + '🌟'.repeat(400);
    const chunks = narrator.splitSpeechText(text);
    assert.equal(chunks.join(''), text);
    assert.ok(chunks.every(c => c.length <= 650 && !/[\uD800-\uDBFF]$/.test(c)));
});

test('speech API authenticates, refreshes rejected login once, and does not retry generation failures', async t => {
    const apiSource = await readFile(new URL('api.js', root), 'utf8');
    const speechSource = apiSource.slice(apiSource.indexOf('export async function callSpeechApi'), apiSource.indexOf('async function fetchAuthenticatedProxy'));
    const source = `const cloudflareWorkerUrl = 'https://worker.example/'; const getAuthenticatedProxyHeaders = globalThis.__speechHeaders;\n${speechSource}`;
    const refreshes = [];
    setGlobal(t, '__speechHeaders', async refresh => { refreshes.push(refresh); return { Authorization: 'Bearer test' }; });
    const { callSpeechApi } = await import(`data:text/javascript;base64,${Buffer.from(source).toString('base64')}`);
    let calls = 0;
    t.mock.method(globalThis, 'fetch', async (url, options) => {
        assert.equal(options.headers.Authorization, 'Bearer test');
        assert.deepEqual(JSON.parse(options.body), { text: 'Hello', lang: 'en' });
        calls++;
        return calls === 1 ? new Response('{}', { status: 401, headers: { 'X-GCQ-Error-Source': 'firebase-token' } })
            : new Response(mp3, { headers: { 'Content-Type': 'audio/mpeg' } });
    });
    assert.equal((await callSpeechApi('Hello')).size, mp3.length);
    assert.deepEqual(refreshes, [false, true]);
    calls = 0;
    t.mock.method(globalThis, 'fetch', async () => { calls++; return new Response('{}', { status: 429 }); });
    await assert.rejects(callSpeechApi('Hello'), /429/);
    assert.equal(calls, 1);
});

function memoryKv() {
    const store = new Map();
    return { store, async get(key) { return store.get(key) ?? null; }, async put(key, value) { store.set(key, value); } };
}

test('an Aura-1 voice name still uses Aura-1 with that speaker and reports who spoke', async () => {
    const worker = await workerModule();
    const env = { ...environment(async (model, input, options) => {
        assert.equal(model, '@cf/deepgram/aura-1');
        assert.deepEqual(input, { text: 'The cat is under the table.', speaker: 'stella', encoding: 'mp3' });
        assert.deepEqual(options, { returnRawResponse: true });
        return new Response(mp3);
    }), QUOTE_CACHE: memoryKv() };
    const response = await worker.fetch(request({ text: 'The cat is under the table.', voice: 'Stella' }), env, {});
    assert.equal(response.status, 200);
    assert.equal(response.headers.get('Content-Type'), 'audio/mpeg');
    assert.equal(response.headers.get('X-GCQ-AI-Provider'), '@cf/deepgram/aura-1:stella');
    assert.equal(response.headers.get('Access-Control-Allow-Origin'), 'http://localhost:3000');
    assert.deepEqual(new Uint8Array(await response.arrayBuffer()), mp3);
});

test('the device voice reads when a voice is unknown, fails, is too long, or the daily voice budget is spent', async () => {
    for (const scenario of ['unknown', 'fails', 'long', 'budget', 'no-kv']) {
        const worker = await workerModule();
        const models = [];
        const kv = memoryKv();
        if (scenario === 'budget') kv.store.set(`voice-chars:${new Date().toISOString().slice(0, 10)}`, '3990');
        const env = { ...environment(async (model) => {
            models.push(model);
            if (model.includes('aura')) throw new Error('Voice unavailable');
            return mp3;
        }), QUOTE_CACHE: scenario === 'no-kv' ? undefined : kv };
        const text = scenario === 'long' ? 'a'.repeat(401) : 'Hello there, class.';
        const response = await worker.fetch(request({ text, voice: scenario === 'unknown' ? 'robot' : 'orion' }), env, {});
        assert.equal(response.status, 429, scenario);
        assert.equal(response.headers.get('X-GCQ-Error-Source'), 'speech-unavailable', scenario);
        assert.deepEqual(models, scenario === 'fails' ? ['@cf/deepgram/aura-2-en', '@cf/deepgram/aura-1'] : [], scenario);
    }
});

test('named voices count their characters against the daily budget', async () => {
    const worker = await workerModule();
    const kv = memoryKv();
    const env = { ...environment(async () => new Response(mp3)), QUOTE_CACHE: kv, SPEECH_VOICE_DAILY_CHARS: '30' };
    const first = await worker.fetch(request({ text: 'Twenty characters!!!', voice: 'stella' }), env, {});
    assert.equal(first.headers.get('X-GCQ-AI-Provider'), '@cf/deepgram/aura-1:stella');
    const second = await worker.fetch(request({ text: 'Other twenty chars!!', voice: 'stella' }), env, {});
    assert.equal(second.status, 429, 'over budget: the device voice reads');
    assert.equal(kv.store.get(`voice-chars:${new Date().toISOString().slice(0, 10)}`), '20');
});

test('Aura-2 speaks the quiz cast, counts double, and hands over to the nearest Aura-1 voice', async () => {
    const worker = await workerModule();
    const kv = memoryKv();
    const models = [];
    const env = { ...environment(async (model, input) => { models.push(`${model}:${input.speaker}`); return new Response(mp3); }), QUOTE_CACHE: kv, SPEECH_VOICE_DAILY_CHARS: '50' };
    const first = await worker.fetch(request({ text: 'Twenty characters!!!', voice: 'thalia' }), env, {});
    assert.equal(first.headers.get('X-GCQ-AI-Provider'), '@cf/deepgram/aura-2-en:thalia');
    assert.equal(kv.store.get(`voice-chars:${new Date().toISOString().slice(0, 10)}`), '40');
    // 10 left: Aura-2 (40) does not fit and Aura-1 (20) does not either, so the device voice reads.
    const second = await worker.fetch(request({ text: 'Other twenty chars!!', voice: 'thalia' }), env, {});
    assert.equal(second.status, 429);
    kv.store.set(`voice-chars:${new Date().toISOString().slice(0, 10)}`, '25');
    const third = await worker.fetch(request({ text: 'Third twenty chars!!', voice: 'thalia' }), env, {});
    assert.equal(third.headers.get('X-GCQ-AI-Provider'), '@cf/deepgram/aura-1:asteria');
    assert.deepEqual(models.filter((m) => m.includes('aura')), ['@cf/deepgram/aura-2-en:thalia', '@cf/deepgram/aura-1:asteria']);
});

test('a line already spoken in that voice comes from the cache and costs nothing', async () => {
    const worker = await workerModule();
    const kv = memoryKv();
    let runs = 0;
    const env = { ...environment(async () => { runs++; return new Response(mp3); }), QUOTE_CACHE: kv };
    const waits = [];
    const ctx = { waitUntil(p) { waits.push(p); } };
    await worker.fetch(request({ text: 'Listen to the cat.', voice: 'arcas' }), env, ctx);
    await Promise.all(waits);
    const budgetKey = `voice-chars:${new Date().toISOString().slice(0, 10)}`;
    const spent = kv.store.get(budgetKey);
    const again = await worker.fetch(request({ text: 'Listen to the cat.', voice: 'arcas' }), env, ctx);
    assert.equal(again.headers.get('X-GCQ-AI-Provider'), '@cf/deepgram/aura-2-en:arcas');
    assert.deepEqual(new Uint8Array(await again.arrayBuffer()), mp3);
    assert.equal(runs, 1);
    assert.equal(kv.store.get(budgetKey), spent);
});

test('quiz voices cache apart, name the speaker, and MeloTTS plays slower than a named voice', async t => {
    const calls = [];
    const narrator = await setupNarrator(t, async (text, opts) => {
        calls.push(opts?.voice || '');
        const blob = new Blob([mp3]);
        blob.speechProvider = opts?.voice === 'luna' ? '@cf/deepgram/aura-1:luna' : '@cf/myshell-ai/melotts';
        return blob;
    });
    const speak = (opts) => new Promise((resolve) => {
        let info = null;
        narrator.speakText('Same words.', { ...opts, onStart(i) { info = i; }, onEnd() { resolve(info); } });
    });
    assert.deepEqual(await speak({ voice: 'luna', rate: 1 }), { speaker: 'Luna' });
    assert.equal(narrator.audios[0].playbackRate, 1);
    assert.equal(narrator.audios[0].preservesPitch, true);
    assert.deepEqual(await speak({ voice: 'orion', rate: 1 }), { speaker: '' });
    assert.equal(narrator.audios[0].playbackRate, 0.88);
    await speak({ voice: 'luna', rate: 1 });
    assert.deepEqual(calls, ['luna', 'orion']);
});

function memoryCaches() {
    const stores = new Map();
    return { stores, async open(name) {
        if (!stores.has(name)) {
            const map = new Map();
            stores.set(name, { map, async match(url) { const hit = map.get(url); return hit ? hit.clone() : undefined; },
                async put(url, response) { map.set(url, response); }, async keys() { return [...map.keys()]; },
                async delete(url) { return map.delete(url); } });
        }
        return stores.get(name);
    } };
}
const settle = async () => { for (let i = 0; i < 20; i += 1) await tick(); };

test('a spent free allowance rests the cloud voice across reloads and the device voice reads', async t => {
    const store = new Map();
    setGlobal(t, 'localStorage', { getItem: (k) => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)) });
    let calls = 0;
    const quota = () => { calls++; const e = new Error('Speech unavailable (429)'); e.status = 429; e.source = 'speech-unavailable'; throw e; };
    const narrator = await setupNarrator(t, async () => quota());
    let ends = 0, errors = 0;
    narrator.speakText('The chronicle of October.', { voice: 'luna', voiceHint: 'en', onEnd() { ends++; }, onError() { errors++; } });
    await settle();
    assert.equal(calls, 1);
    assert.equal(ends, 1); assert.equal(errors, 0);
    assert.equal(narrator.spoken.length, 1);
    const restUntil = Number(store.get('gcq.cloudSpeechRestUntil'));
    assert.ok(restUntil - Date.now() > 29 * 60_000, 'rests about half an hour');
    // A fresh page load reads the rest and goes straight to the device voice.
    const reloaded = await setupNarrator(t, async () => quota());
    reloaded.speakText('Another line.', { voice: 'luna', voiceHint: 'en', onEnd() { ends++; } });
    await settle();
    assert.equal(calls, 1);
    assert.equal(ends, 2);
});

test('cloud rest lengths follow the reason', async t => {
    const narrator = await setupNarrator(t, async () => new Blob([mp3]));
    assert.equal(narrator.cloudRestMs({ status: 429, source: 'speech-unavailable' }), 30 * 60_000);
    assert.equal(narrator.cloudRestMs({ status: 429, retryAfter: 5 }), 60_000);
    assert.equal(narrator.cloudRestMs({ status: 429, retryAfter: 120 }), 120_000);
    assert.equal(narrator.cloudRestMs({ status: 503, source: 'speech-free-plan' }), 6 * 3_600_000);
    assert.equal(narrator.cloudRestMs(new Error('network')), 60_000);
});

test('cloud lines are kept on the laptop and replay without the network', async t => {
    setGlobal(t, 'caches', memoryCaches());
    let calls = 0;
    const first = await setupNarrator(t, async () => { calls++; const b = new Blob([mp3], { type: 'audio/mpeg' }); b.speechProvider = '@cf/deepgram/aura-1:luna'; return b; });
    await new Promise((resolve) => first.speakText('Kept for later.', { voice: 'luna', onEnd: resolve }));
    await settle();
    const fresh = await setupNarrator(t, async () => { calls++; throw new Error('offline'); });
    let info = null;
    await new Promise((resolve) => fresh.speakText('Kept for later.', { voice: 'luna', onStart(i) { info = i; }, onEnd: resolve }));
    assert.equal(calls, 1);
    assert.deepEqual(info, { speaker: 'Luna' });
    assert.equal(fresh.spoken.length, 0, 'played the kept audio, not the device voice');
});

test('a plain line MeloTTS read earlier still replays; a new plain line never asks the cloud', async t => {
    const caches = memoryCaches();
    setGlobal(t, 'caches', caches);
    const digest = new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode('Kept from before.')));
    const url = `https://gcq-speech.invalid/${[...digest].map((b) => b.toString(16).padStart(2, '0')).join('')}`;
    await (await caches.open('gcq-speech-v1')).put(url, new Response(new Blob([mp3]), {
        headers: { 'Content-Type': 'audio/mpeg', 'X-GCQ-AI-Provider': '@cf/myshell-ai/melotts' } }));
    let calls = 0;
    const narrator = await setupNarrator(t, async () => { calls++; return new Blob([mp3]); });
    await new Promise((resolve) => narrator.speakText('Kept from before.', { onEnd: resolve }));
    assert.equal(narrator.spoken.length, 0, 'the kept MeloTTS line played');
    assert.equal(narrator.audios[0].playbackRate, 0.88, 'the kept line remembers MeloTTS pace');
    await new Promise((resolve) => narrator.speakText('A brand new page.', { onEnd: resolve }));
    narrator.prefetchSpeech('Another new page.');
    await settle();
    assert.equal(calls, 0);
    assert.equal(narrator.spoken.at(-1).text, 'A brand new page.');
});

test('device voices: natural British English first, novelty voices last', async t => {
    const narrator = await setupNarrator(t, async () => new Blob([mp3]));
    const voices = [
        { name: 'Microsoft David - English (United States)', lang: 'en-US', default: true },
        { name: 'Bad News', lang: 'en-US' },
        { name: 'Google UK English Female', lang: 'en-GB' },
        { name: 'Microsoft Sonia Online (Natural) - English (United Kingdom)', lang: 'en-GB' },
        { name: 'Microsoft Stefanos - Greek', lang: 'el-GR' },
    ];
    assert.deepEqual(narrator.rankDeviceVoices(voices, 'en').map((v) => v.name), [
        'Microsoft Sonia Online (Natural) - English (United Kingdom)', 'Google UK English Female',
        'Microsoft David - English (United States)', 'Bad News']);
    assert.deepEqual(narrator.rankDeviceVoices(voices, 'el').map((v) => v.name), ['Microsoft Stefanos - Greek']);
});

test('the device reads a sentence or two at a time and a failing voice hands over', async t => {
    const narrator = await setupNarrator(t, async () => { throw new Error('offline'); });
    globalThis.window.speechSynthesis.getVoices = () => [{ name: 'Google UK English Female', lang: 'en-GB' }, { name: 'Hazel', lang: 'en-GB' }];
    const speak = globalThis.window.speechSynthesis.speak;
    globalThis.window.speechSynthesis.speak = (u) => {
        if (u.voice?.name.startsWith('Google')) { narrator.spoken.push(u); queueMicrotask(() => u.onerror?.({ error: 'network' })); return; }
        speak(u);
    };
    const text = 'The Dragons climbed the Crown Road with steady hearts and brave songs. '.repeat(8).trim();
    let ends = 0, errors = 0;
    narrator.speakText(text, { voiceHint: 'en', onEnd() { ends++; }, onError() { errors++; } });
    await settle();
    assert.equal(errors, 0); assert.equal(ends, 1);
    const read = narrator.spoken.filter((u) => u.voice?.name === 'Hazel');
    assert.ok(read.length > 1 && read.every((u) => u.text.length <= 220));
    assert.equal(read.map((u) => u.text).join(' '), text);
});

test('MeloTTS lines kept in KV before its retirement still replay for free', async () => {
    const worker = await workerModule();
    const kv = memoryKv();
    const hash = Buffer.from(await crypto.subtle.digest('SHA-256', new TextEncoder().encode('The chronicle of October.'))).toString('hex');
    kv.store.set(`voice-audio:v1:melotts:${hash}`, mp3.buffer.slice(0));
    const env = { ...environment(() => assert.fail('A kept line runs no model')), QUOTE_CACHE: kv };
    const again = await worker.fetch(request({ text: 'The chronicle of October.' }), env, {});
    assert.equal(again.status, 200);
    assert.equal(again.headers.get('X-GCQ-AI-Provider'), '@cf/myshell-ai/melotts');
    assert.deepEqual(new Uint8Array(await again.arrayBuffer()), mp3);
});
