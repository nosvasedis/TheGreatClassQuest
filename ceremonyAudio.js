// ceremonyAudio.js — soundtrack and sound effects for the three ceremonies
// (Ceremony of the Month arena, Growth Festival garden, Grand Guild Ceremony).
// Nothing here loads at app start: a ceremony calls prepareCeremonyAudio(bank) when it opens.
// Music and effects are small committed recordings of one orchestra, all round the note D
// (assets/ceremony/music and assets/ceremony/fx, made offline by tools/ceremony-music/scores.py).
// Nothing is synthesised live: weak school laptops only play back finished sound.

import { ensureAudioReady, setCeremonyMuted } from './audio.js';
import { loadTone } from './utils/lazyLibraries.js';
import { LOOP_PAD, loopSeconds, SFX_LEVELS, BANK_SFX, MUSIC_BOWS, PLING_STEPS, sfxFile, tallyTicks } from './utils/ceremonySoundMap.mjs';

const loop = (name, bars, bpm, volume) => ({ url: `assets/ceremony/music/${name}.mp3`, loop: true, seconds: loopSeconds(bars, bpm), volume });
const once = (name, volume) => ({ url: `assets/ceremony/music/${name}.mp3`, loop: false, volume });

export const CEREMONY_TRACKS = {
    arena: {
        arena_theme: loop('arena-theme', 16, 104, -10),
        heroes_theme: loop('heroes-theme', 16, 84, -10),
        duel: loop('duel-tension', 8, 104, -8),
        victory: once('victory-fanfare', -6)
    },
    garden: {
        garden_theme: loop('garden-theme', 16, 104, -11),
        golden_bloom: once('golden-bloom', -7)
    },
    grand: {
        grand_theme: loop('grand-festival', 16, 116, -11),
        grand_suspense: loop('grand-suspense', 8, 96, -8),
        grand_crowning: once('grand-crowning', -5),
        grand_story: loop('grand-story', 12, 72, -11),
        grand_hall: loop('grand-hall', 12, 80, -10)
    }
};

let Tone = null;
let ready = false;
let muted = false;
let currentMusic = null;
let musicBus = null;
let sfxBus = null;
let sfxQueue = [];
let loadingSfx = 0;
let freeTimer = 0;
let drum = null;
let plingStep = -1;
const players = new Map();
const sfxBuffers = new Map();
const sfxFailed = new Set();
const lastPlayed = new Map();

export function isCeremonyAudioMuted() {
    return muted;
}

export function toggleCeremonyAudioMute() {
    muted = !muted;
    setCeremonyMuted(muted);
    if (muted) stopCeremonyAudio({ fade: 0.2 });
    return muted;
}

const gain = (db) => 10 ** (db / 20);

// ─── Effects ─────────────────────────────────────────────────────────────────

/** Two effects at a time are fetched and decoded, in the order they will be heard. */
function pumpSfx() {
    while (ready && loadingSfx < 2 && sfxQueue.length) {
        const file = sfxQueue.shift();
        if (sfxBuffers.has(file) || sfxFailed.has(file)) continue;
        loadingSfx += 1;
        const done = () => { loadingSfx -= 1; pumpSfx(); };
        const buffer = new Tone.ToneAudioBuffer(`assets/ceremony/fx/${file}.mp3`, () => { sfxBuffers.set(file, buffer); done(); },
            () => { sfxFailed.add(file); done(); });
    }
}

function wantSfx(files, { first = false } = {}) {
    const fresh = files.filter((f, i) => f && files.indexOf(f) === i && !sfxBuffers.has(f) && !sfxFailed.has(f));
    sfxQueue = first ? [...fresh, ...sfxQueue.filter((f) => !fresh.includes(f))] : [...sfxQueue, ...fresh.filter((f) => !sfxQueue.includes(f))];
    pumpSfx();
}

function playBuffer(file, { level = 0, at = 0, rate = 1, loopFrom = null, fadeIn = 0 } = {}) {
    const buffer = sfxBuffers.get(file);
    if (!buffer || !sfxBus) return null;
    try {
        const out = new Tone.Gain(gain(level)).connect(sfxBus);
        const source = new Tone.ToneBufferSource({
            url: buffer, playbackRate: rate, fadeIn,
            onended: () => { try { source.dispose(); out.dispose(); } catch (_) { /* gone */ } }
        }).connect(out);
        if (loopFrom !== null) { source.loop = true; source.loopStart = loopFrom[0]; source.loopEnd = loopFrom[1]; }
        source.start(Tone.now() + 0.01 + at, loopFrom ? loopFrom[0] : 0);
        return { source, out };
    } catch (_) {
        return null;
    }
}

/** The music bows for a breath under a big moment, then comes back. */
function bowMusic(name) {
    const bow = MUSIC_BOWS[name];
    if (!bow || !musicBus) return;
    const now = Tone.now();
    const param = musicBus.gain;
    try {
        param.cancelAndHoldAtTime(now);
        param.linearRampToValueAtTime(gain(-bow[0]), now + 0.12);
        param.setValueAtTime(gain(-bow[0]), now + bow[1]);
        param.linearRampToValueAtTime(1, now + bow[1] + 0.9);
    } catch (_) { /* context closing */ }
}

/**
 * One-shot effects; unknown names are ignored. The same effect asked for twice in one breath
 * sounds once. An effect whose file is still on its way plays only if it arrives in time to
 * match the picture.
 */
export function playCeremonySfx(name, { late = 220 } = {}) {
    if (muted || !ready || !Tone) return;
    let key = name;
    if (name === 'pling') {
        plingStep = (plingStep + 1) % PLING_STEPS;
        key = `pling-${plingStep}`;
    }
    const file = sfxFile(key);
    if (!file || sfxFailed.has(file)) return;
    const now = performance.now();
    if (now - (lastPlayed.get(key) ?? -1e9) < 70) return;
    lastPlayed.set(key, now);
    const play = () => { if (playBuffer(file, { level: SFX_LEVELS[key] })) bowMusic(name); };
    if (sfxBuffers.has(file)) { play(); return; }
    wantSfx([file], { first: true });
    const wait = () => {
        if (muted || sfxFailed.has(file) || performance.now() - now > late) return;
        if (sfxBuffers.has(file)) play();
        else setTimeout(wait, 40);
    };
    wait();
}

/** Soft wooden ticks climbing D major while a number counts up, eased like the count. */
export function playCeremonyTally({ seconds = 0.9, steps = 10 } = {}) {
    if (muted || !ready || !sfxBuffers.has('tally')) return;
    tallyTicks(seconds, steps).forEach(({ at, rate, level }) => {
        playBuffer('tally', { at, rate, level: SFX_LEVELS.tally + 20 * Math.log10(level) });
    });
}

/** A rolling drum that swells for `seconds`, optional cymbal and boom at the end. */
export function startCeremonyDrumroll(seconds = 2.8) {
    if (muted || !ready || !Tone) return;
    stopCeremonyDrumroll({ crash: false });
    drum = playBuffer('drumroll', { level: SFX_LEVELS.drumroll - 26, loopFrom: [LOOP_PAD, LOOP_PAD + 2] });
    if (!drum) return;
    const now = Tone.now();
    drum.out.gain.setValueAtTime(gain(SFX_LEVELS.drumroll - 26), now);
    drum.out.gain.exponentialRampToValueAtTime(gain(SFX_LEVELS.drumroll), now + seconds);
}

export function stopCeremonyDrumroll({ crash = true } = {}) {
    if (drum) {
        const { source, out } = drum;
        drum = null;
        try {
            const now = Tone.now();
            out.gain.cancelAndHoldAtTime(now);
            out.gain.linearRampToValueAtTime(0, now + 0.07);
            source.stop(now + 0.09);
        } catch (_) { /* already stopped */ }
    }
    if (crash) playCeremonySfx('drum_crash');
}

// ─── Music ───────────────────────────────────────────────────────────────────

/** Wake audio and start loading a bank: its music first, then its effects in playing order. */
export async function prepareCeremonyAudio(bank) {
    const awake = await ensureAudioReady().catch(() => false);
    if (!awake) return false;
    Tone = Tone || await loadTone();
    ready = true;
    if (freeTimer) { clearTimeout(freeTimer); freeTimer = 0; }
    if (!musicBus) musicBus = new Tone.Gain(1).toDestination();
    if (!sfxBus) sfxBus = new Tone.Gain(1).toDestination();
    sfxBus.gain.cancelScheduledValues(Tone.now());
    sfxBus.gain.value = 1;
    Object.entries(CEREMONY_TRACKS[bank] || {}).forEach(([key, def]) => {
        if (players.has(key)) return;
        const player = new Tone.Player({
            url: def.url, loop: def.loop, volume: def.volume, fadeOut: 0.05,
            onerror: () => players.delete(key)
        }).connect(musicBus);
        if (def.loop) player.setLoopPoints(LOOP_PAD, LOOP_PAD + def.seconds);
        player.__def = def;
        players.set(key, player);
    });
    wantSfx((BANK_SFX[bank] || []).map(sfxFile));
    return true;
}

function startPlayer(player, fade) {
    const def = player.__def;
    try {
        const now = Tone.now();
        if (player.state === 'started') player.stop(now);
        player.volume.cancelScheduledValues(now);
        player.volume.setValueAtTime(fade > 0 ? -40 : def.volume, now);
        player.start(now + 0.01, def.loop ? LOOP_PAD : 0);
        if (fade > 0) player.volume.linearRampToValueAtTime(def.volume, now + fade);
    } catch (_) { /* buffer not ready */ }
}

/**
 * Play a track from a prepared bank. Looping tracks replace the current music
 * (crossfade); one-shots play over it. If the file is still loading it starts
 * as soon as it arrives, unless another track was requested meanwhile.
 */
let askedOnce = 0;
export function playCeremonyTrack(key, { fade = 0.9 } = {}) {
    if (muted || !Tone) return;
    const player = players.get(key);
    if (!player) return;
    const isLoop = player.__def.loop;
    const ask = isLoop ? 0 : (askedOnce += 1);
    if (isLoop) {
        if (currentMusic === player && player.state === 'started' && !player.__leaving) return;
        stopCeremonyMusic({ fade: Math.max(0.8, fade), except: player });
        currentMusic = player;
    }
    player.__leaving = false;
    if (player.loaded) { startPlayer(player, isLoop ? fade : 0); return; }
    const asked = performance.now();
    const wait = () => {
        if (muted || !players.has(key)) return;
        // A fanfare that comes late would land on the wrong picture; music may still slip in.
        if (isLoop ? currentMusic !== player : (ask !== askedOnce || performance.now() - asked > 900)) return;
        if (player.loaded) startPlayer(player, isLoop ? fade : 0);
        else setTimeout(wait, 60);
    };
    wait();
}

function fadeOutPlayer(player, fade) {
    try {
        const now = Tone.now();
        player.__leaving = true;
        player.volume.cancelAndHoldAtTime(now);
        player.volume.linearRampToValueAtTime(-50, now + fade);
        player.stop(now + fade + 0.05);
    } catch (_) { /* already stopped */ }
}

export function stopCeremonyMusic({ fade = 0.8, except = null } = {}) {
    if (!Tone) return;
    players.forEach((player) => {
        if (player === except || !player.__def.loop || player.state !== 'started' || player.__leaving) return;
        fadeOutPlayer(player, fade);
    });
    if (!except) currentMusic = null;
}

export function duckCeremonyMusic(on = true) {
    if (!currentMusic || !Tone) return;
    try { currentMusic.volume.rampTo(currentMusic.__def.volume - (on ? 12 : 0), 0.5); } catch (_) { /* not playing */ }
}

/** Fade out the one-shot clips still sounding (a long victory fanfare under the next scene). */
export function stopCeremonyOneShots({ fade = 0.8 } = {}) {
    if (!Tone) return;
    askedOnce += 1;
    players.forEach((player) => {
        if (player.__def.loop || player.state !== 'started' || player.__leaving) return;
        fadeOutPlayer(player, fade);
    });
}

/** `closing`: the ceremony is over, so its recordings may be freed even while it is muted. */
export function stopCeremonyAudio({ fade = 0.5, closing = false } = {}) {
    stopCeremonyDrumroll({ crash: false });
    stopCeremonyMusic({ fade });
    stopCeremonyOneShots({ fade: Math.min(fade, 0.5) });
    if (!Tone) return;
    if (sfxBus) {
        const now = Tone.now();
        sfxBus.gain.cancelAndHoldAtTime(now);
        sfxBus.gain.linearRampToValueAtTime(0, now + Math.min(fade, 0.5));
        if (muted) sfxBus.gain.setValueAtTime(1, now + 4);
    }
    if (closing || !muted) freeSfxSoon();
}

/** Free the recordings a while after a ceremony closes (unless another one opens). */
function freeSfxSoon() {
    if (freeTimer) clearTimeout(freeTimer);
    freeTimer = setTimeout(() => {
        freeTimer = 0;
        sfxQueue = [];
        sfxBuffers.forEach((buffer) => { try { buffer.dispose(); } catch (_) { /* gone */ } });
        sfxBuffers.clear();
        players.forEach((player) => { try { player.dispose(); } catch (_) { /* gone */ } });
        players.clear();
        currentMusic = null;
    }, 45000);
}

/** For previews and tests: how many effect recordings are ready / still waiting. */
export function ceremonySfxStatus() {
    return { ready: [...sfxBuffers.keys()], queued: sfxQueue.length, failed: [...sfxFailed], loading: loadingSfx, playing: [...players].filter(([, p]) => p.state === 'started' && !p.__leaving).map(([k]) => k) };
}
