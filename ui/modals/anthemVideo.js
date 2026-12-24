// ui/modals/anthemVideo.js — the guild anthem music videos: a full-screen karaoke stage for the projector.
// One clock drives everything: the anthem's own playback time. Each frame reads it and asks the pure core
// (features/anthemVideo/anthemVideoCore.mjs) which line, word, cue and beat we are on; the scene (an
// animated SVG per guild, features/anthemVideo/scenes/*) only reacts to classes and attributes, so pause,
// seek and restart can never drift. Lazy: loaded from the anthem alcove's "Watch the music video" button.
import '../../styles/anthem_video.css';
import { getGuildById, getGuildEmblemUrl } from '../../features/guilds.js';
import { getAnthemTiming } from '../../features/anthemVideo/anthemWordTimings.js';
import { buildWordTimeline, frameAt, resolveCues, cuesReached, beatPhase, cameraTrack } from '../../features/anthemVideo/anthemVideoCore.mjs';
import { detectLowPowerTier } from '../../utils/devicePerformance.mjs';
import { createFx } from '../../features/anthemVideo/fxCanvas.js';

const SCENE_WAIT_MS = 1500;
const _sceneCache = new Map();
/** The guild's scene module (cached), resolving to the scene object or null. */
function loadScene(guildId) {
    if (!_sceneCache.has(guildId)) {
        const p = (SCENES[guildId]?.() || Promise.resolve(null))
            .then(mod => (mod ? (mod.default || mod.scene) : null))
            .catch(err => { _sceneCache.delete(guildId); throw err; });
        _sceneCache.set(guildId, p);
    }
    return _sceneCache.get(guildId);
}

const SCENES = {
    dragon_flame: () => import('../../features/anthemVideo/scenes/dragonFlame.js'),
    grizzly_might: () => import('../../features/anthemVideo/scenes/grizzlyMight.js'),
    owl_wisdom: () => import('../../features/anthemVideo/scenes/owlWisdom.js'),
    phoenix_rising: () => import('../../features/anthemVideo/scenes/phoenixRising.js'),
};

const VOLUME = 0.9;
const CONTROLS_IDLE_MS = 2600;
const SPARK_HOP_PX = 26;
const SEEK_JUMP_SECONDS = 0.6;
const OPEN_MS = 1250;
const CLOSE_MS = 820;
const NEXT_SCALE = 0.52; // the line waiting below is drawn at this size, then grows into place

let _session = null;

function escapeHtml(s) {
    return String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

function prefersReducedMotion() {
    try { return Boolean(window.matchMedia?.('(prefers-reduced-motion: reduce)').matches); } catch (_) { return false; }
}

function isLite() {
    try { return detectLowPowerTier() || prefersReducedMotion(); } catch (_) { return false; }
}

const NOTE_GLYPHS = ['♪', '♫', '♩', '♬', '♪', '♫', '♬', '♩', '♪', '♫'];

function shellHtml(guild) {
    const name = escapeHtml(guild.name);
    const emblem = getGuildEmblemUrl(guild.id);
    const crest = emblem ? `<img class="av-crest-img" src="${emblem}" alt="">` : '';
    const notes = NOTE_GLYPHS.map((n, i) => `<span class="av-portal__note" style="--i:${i};--a:${(i * 36 + 8) % 360}deg">${n}</span>`).join('');
    return `
        <div class="av-portal" aria-hidden="true">
            <span class="av-portal__disk"></span>
            <span class="av-portal__ring"></span>
            <span class="av-portal__pulse"></span>
            ${notes}
        </div>
        <div class="av-stage" data-section="intro" data-phase="intro">
            <div class="av-scene" aria-hidden="true">
                <div class="av-shaker"><div class="av-layers"></div><canvas class="av-fx"></canvas></div>
                <div class="av-flash"></div>
            </div>
            <div class="av-curtain" aria-hidden="true"></div>
            <div class="av-vignette" aria-hidden="true"></div>
            <header class="av-top">
                <div class="av-title">
                    <span class="av-title__crest">${crest}</span>
                    <div class="av-title__words">
                        <p class="av-title__kicker">Guild Anthem</p>
                        <h2 class="av-title__name font-title" id="av-title">${name}</h2>
                    </div>
                </div>
                <div class="av-top__right">
                    <button type="button" class="av-btn av-btn--icon av-btn--close" data-av="close" aria-label="Close the music video"><svg width="22" height="22" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 5L19 19M5 19L19 5" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/></svg></button>
                </div>
            </header>
            <div class="av-intro" aria-hidden="true">
                <div class="av-intro__arch">
                    <span class="av-torch av-torch--l"><span class="av-torch__flame"></span></span>
                    <span class="av-intro__crest">${crest}</span>
                    <span class="av-torch av-torch--r"><span class="av-torch__flame"></span></span>
                </div>
                <p class="av-intro__kicker">The ${name} Anthem</p>
                <p class="av-intro__motto font-title">${escapeHtml(guild.motto || '')}</p>
                <p class="av-intro__ready">Get ready to sing!</p>
                <span class="av-countdown"><svg class="av-countdown__ring" viewBox="0 0 100 100"><circle cx="50" cy="50" r="44"/></svg><span class="av-countdown__num font-title"></span></span>
            </div>
            <div class="av-finale">
                <div class="av-finale__seat" aria-hidden="true"><span class="av-finale__rays"></span>${emblem ? `<img class="av-finale__crest" src="${emblem}" alt="">` : ''}</div>
                <div class="av-finale__text">
                    <p class="av-finale__bravo font-title">Bravo, ${name}!</p>
                    <p class="av-finale__motto">${escapeHtml(guild.motto || '')}</p>
                    <div class="av-finale__actions">
                        <button type="button" class="av-btn av-btn--big" data-av="restart"><i class="fas fa-rotate-left" aria-hidden="true"></i> Sing it again</button>
                        <button type="button" class="av-btn av-btn--big av-btn--ghost" data-av="close"><i class="fas fa-door-open" aria-hidden="true"></i> Back to the Guild Hall</button>
                    </div>
                </div>
            </div>
            <div class="av-karaoke" aria-hidden="true">
                <div class="av-reel"></div>
            </div>
            <div class="av-controls">
                <button type="button" class="av-btn av-btn--play" data-av="toggle" aria-label="Pause">
                    <svg width="22" height="22" viewBox="0 0 24 24" aria-hidden="true" fill="currentColor">
                        <path class="av-pause-icon" d="M5 4H10V20H5ZM14 4H19V20H14Z"/>
                        <path class="av-play-icon" d="M6 3L21 12L6 21Z"/>
                    </svg>
                </button>
                <div class="av-progress" data-av="seek" role="slider" tabindex="0" aria-label="Song position" aria-valuemin="0" aria-valuemax="100" aria-valuenow="0">
                    <span class="av-progress__track"><span class="av-progress__fill"></span></span>
                    <span class="av-progress__position"><span class="av-progress__knob"></span></span>
                </div>
                <span class="av-time" aria-hidden="true"><b class="av-time__now">0:00</b><span class="av-time__sep">/</span><span class="av-time__dur"></span></span>
            </div>
        </div>`;
}

function lineHtml(line) {
    if (!line) return '';
    return line.words.map((w, i) => {
        const text = escapeHtml(w.text);
        return `<span class="av-word" data-w="${i}"><span class="av-word__base">${text}</span><span class="av-word__ink">${text}</span><span class="av-underline"></span></span>`;
    }).join(' ');
}

/** Where the iris opens from and closes back to: the music note that was pressed (or the screen's centre). */
function setOrigin(root, opener) {
    let x = window.innerWidth / 2;
    let y = window.innerHeight / 2;
    try {
        const r = opener?.getBoundingClientRect?.();
        if (r && r.width && opener.isConnected) { x = r.left + r.width / 2; y = r.top + r.height / 2; }
    } catch (_) { /* opener gone: open from the centre */ }
    root.style.setProperty('--ox', `${Math.round(x)}px`);
    root.style.setProperty('--oy', `${Math.round(y)}px`);
    // the iris must reach the farthest corner
    const far = Math.hypot(Math.max(x, window.innerWidth - x), Math.max(y, window.innerHeight - y));
    const r = Math.ceil(far + 40);
    root.style.setProperty('--or', `${r}px`);
    // the circle starts the size of the note (about 22px across its radius)
    root._portalStart = Math.max(0.004, 22 / r);
}

/**
 * The portal: a gold disk and rim grow from the note to fill the screen, then dissolve into the video
 * (closing runs it backwards). Only transform and opacity animate, so it stays on the GPU and never
 * redraws the page or the scene underneath. The stage appears/disappears while the disk covers it.
 */
function runPortal(root, opening) {
    const s0 = root._portalStart || 0.02;
    const disk = root.querySelector('.av-portal__disk');
    const ring = root.querySelector('.av-portal__ring');
    const grow = 'cubic-bezier(.65, 0, .25, 1)';
    // closing: the circle leaves the screen corners quickly, then settles gently onto the note
    const shrink = 'cubic-bezier(.25, .55, .3, 1)';
    const small = `scale(${s0})`;
    if (opening) {
        disk?.animate([
            { transform: small, opacity: 1, easing: grow },
            { transform: 'scale(1)', opacity: 1, offset: 0.44 },
            { transform: 'scale(1)', opacity: 1, offset: 0.5, easing: 'ease-out' },
            { transform: 'scale(1.03)', opacity: 0 },
        ], { duration: OPEN_MS, fill: 'both' });
        ring?.animate([
            { transform: small, opacity: 1, easing: grow },
            { transform: 'scale(1)', opacity: 0.9, offset: 0.44, easing: 'ease-out' },
            { transform: 'scale(1.05)', opacity: 0, offset: 0.62 },
            { transform: 'scale(1.05)', opacity: 0 },
        ], { duration: OPEN_MS, fill: 'both' });
    } else {
        disk?.animate([
            { transform: 'scale(1)', opacity: 0, easing: 'ease-in' },
            { transform: 'scale(1)', opacity: 1, offset: 0.28, easing: shrink },
            { transform: small, opacity: 1, offset: 0.94 },
            { transform: small, opacity: 0 },
        ], { duration: CLOSE_MS, fill: 'both' });
        ring?.animate([
            { transform: 'scale(1)', opacity: 0 },
            { transform: 'scale(1)', opacity: 1, offset: 0.28, easing: shrink },
            { transform: small, opacity: 1, offset: 0.94 },
            { transform: small, opacity: 0 },
        ], { duration: CLOSE_MS, fill: 'both' });
    }
}

function formatTime(sec) {
    const s = Math.max(0, Math.floor(sec || 0));
    return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}

/** Open the music video for one guild. Resolves once the stage is up (the song starts straight away). */
export async function openAnthemVideo(guildId, { opener = document.activeElement, lite: forceLite } = {}) {
    const guild = getGuildById(guildId);
    if (!guild?.anthem || !guild.anthemLyrics) return false;
    closeAnthemVideo({ immediate: true });

    // Fetch the scene before the iris opens, so the artwork is already in place on the first frame
    // (popping it in mid-animation flashed and redrew the whole screen). A slow network still opens
    // after a moment, and the scene then fades in on its own.
    const scenePromise = loadScene(guildId);
    const early = await Promise.race([scenePromise, new Promise(r => setTimeout(() => r(null), SCENE_WAIT_MS))]);

    const lite = typeof forceLite === 'boolean' ? forceLite : isLite();
    const still = prefersReducedMotion();
    const timing = getAnthemTiming(guildId) || {};
    const timeline = buildWordTimeline(guild.anthemLyrics, timing);

    const root = document.createElement('div');
    root.id = 'anthem-video';
    root.className = `av av--${guildId} av--opening${lite ? ' av--lite' : ''}${still ? ' av--still' : ''}`;
    setOrigin(root, opener);
    root.setAttribute('role', 'dialog');
    root.setAttribute('aria-modal', 'true');
    root.setAttribute('aria-labelledby', 'av-title');
    root.style.setProperty('--g1', guild.primary);
    root.style.setProperty('--g2', guild.secondary);
    root.style.setProperty('--glow', guild.glow || guild.primary);
    root.innerHTML = shellHtml(guild);
    document.body.appendChild(root);

    const $ = sel => root.querySelector(sel);
    const stage = $('.av-stage');
    const els = {
        scene: $('.av-scene'),
        vignette: $('.av-vignette'),
        reel: $('.av-reel'),
        layers: $('.av-layers'),
        shaker: $('.av-shaker'),
        fx: $('.av-fx'),
        flash: $('.av-flash'),
        countdown: $('.av-countdown'),
        countNum: $('.av-countdown__num'),
        fill: $('.av-progress__fill'),
        progress: $('.av-progress'),
        knob: $('.av-progress__position'),
        time: $('.av-time__now'),
        dur: $('.av-time__dur'),
        toggle: $('[data-av="toggle"]'),
    };
    if (!still) runPortal(root, true);
    const openTimer = setTimeout(() => root.classList.remove('av--opening'), still ? 0 : OPEN_MS);

    const audio = new Audio(guild.anthem);
    audio.preload = 'auto';
    audio.volume = VOLUME;

    const session = {
        guildId, root, stage, audio, opener, timeline, lite, still,
        cues: [], reached: new Set(), rafId: 0, lastT: -1, lineIdx: -2, wordIdx: -2, beat: -2, phase: '', countdown: -1,
        lastCT: -1, lastPerf: 0, idleTimer: 0, ended: false, cleanups: [() => clearTimeout(openTimer)],
        scene: null, tracks: new Set(), fx: null, lastPerfFrame: 0,
    };
    _session = session;

    // The scene is a separate chunk per guild; the karaoke runs even if it is still on its way.
    function mountScene(scene) {
        if (_session !== session || !scene || session.scene) return;
        els.layers.innerHTML = scene.render({ guild, lite });
        session.scene = scene;
        session.cues = resolveCues(scene.cues, timeline);
        // a 'finale' cue lets scenes move the camera and burst when the song's outro begins
        session.cues.push({ name: 'finale', at: timing.outroAt ?? timeline.end });
        session.cues.sort((a, b) => a.at - b.at);
        const cueAt = new Map(session.cues.map(c => [c.name, c.at]));
        if (!still) session.pose = scene.rig?.(els.layers, name => cueAt.get(name), lite);
        session.trails = still || lite ? [] : Array.from(els.layers.querySelectorAll('[data-trail]'), el => ({
            el, start: cueAt.get(el.dataset.trail) + Number(el.dataset.delay), duration: Number(el.dataset.duration),
        }));
        if (!still) {
            // Keep the tracks alive through the instrumental tail. Calling play()
            // on a finished animation rewinds it to the opening shot.
            const duration = Math.max(40, songDuration(), timeline.end + 2) + 1;
            const track = cameraTrack(scene.camera || [], cueAt, timing.bpm, duration);
            const addTrack = (el, frames) => {
                if (!el || !frames.length) return;
                const animation = el.animate(frames, { duration: duration * 1000, fill: 'both' });
                animation.pause();
                session.tracks.add(animation);
            };
            for (const el of els.layers.querySelectorAll('.avl')) {
                const d = Number(el.dataset.d);
                if (d === 0 || (lite && d < .2)) continue;
                addTrack(el, track.map(c => ({ transform: camTransform(c, d), offset: c.offset, easing: c.easing })));
            }
            for (const [selector, marks] of Object.entries(scene.motion || {})) {
                const el = els.layers.querySelector(selector);
                const frames = cameraTrack(marks, cueAt, timing.bpm, duration);
                addTrack(el, frames.map(c => ({
                    transform: `translate(${c.x}px,${c.y}px) scale(${c.z})`,
                    offset: c.offset, easing: c.easing,
                })));
            }
        }
        session.fx = createFx(els.fx, scene.fx || {}, { lite, still });
        session.fx.resize();
        session.reached = new Set();
        Array.from(stage.classList).filter(c => c.startsWith('cue-')).forEach(c => stage.classList.remove(c));
        session.settleNext = true;
        session.fx.setState(session.reached, session.phase || 'intro');
        stage.classList.add('av-stage--scene-ready');
    }

    // Build the short reel once. The queued, current and leaving styles use
    // transforms only for placement, so their unscaled geometry is shared.
    const lines = timeline.lines.map(line => {
        const el = document.createElement('div');
        el.className = 'av-line is-queued';
        el.dataset.section = line.section;
        el.innerHTML = lineHtml(line);
        const words = Array.from(el.children);
        words.forEach((word, i) => {
            const { start, end } = line.words[i];
            word.style.setProperty('--av-note', `${end - start}s`);
        });
        return { el, words, centers: [], height: 0 };
    });
    const spark = document.createElement('span');
    spark.className = 'av-spark';
    els.reel.append(...lines.map(line => line.el));

    function measureReel() {
        // Batch all reads before writes. No geometry reads at vocal attacks.
        for (const line of lines) {
            line.height = line.el.offsetHeight;
            const top = line.words[0]?.offsetTop || 0;
            line.centers = line.words.map(w => ({ x: w.offsetLeft + w.offsetWidth / 2, y: w.offsetTop - top }));
        }
        lines.forEach(({ el }, i) => {
            const next = lines[i + 1];
            el.style.setProperty('--nh', `${next ? Math.round(next.height * NEXT_SCALE + 4) : 0}px`);
        });
        session.redraw = true;
    }

    function setLine(idx, smooth) {
        const prev = session.lineIdx;
        session.lineIdx = idx;
        els.reel.classList.toggle('av-reel--instant', !smooth);
        lines.forEach(({ el, words }, i) => {
            const state = i === idx ? 'is-current' : i === idx + 1 ? 'is-next'
                : smooth && i === prev ? 'is-leaving' : 'is-queued';
            if (el.classList.contains(state)) return;
            el.className = 'av-line ' + state;
            // Only a rewind can put a previously sung line in the preview.
            // Avoid restyling all its descendants on normal line changes.
            if (state === 'is-next' && el.querySelector('.is-active, .is-sung')) {
                for (const word of words) {
                    word.className = 'av-word';
                    word.children[1].style.clipPath = '';
                }
            }
            if (state === 'is-leaving') {
                const last = words[words.length - 1];
                last?.classList.replace('is-active', 'is-sung');
                if (last) last.children[1].style.clipPath = '';
            }
        });
        lines[idx].el.appendChild(spark);
        if (!smooth) requestAnimationFrame(() => els.reel.classList.remove('av-reel--instant'));
    }

    // Mount both trees before the canvas measures its bounds. The first
    // geometry pass can then lay out the stage and reel together.
    if (early) mountScene(early);
    else scenePromise.then(mountScene).catch(err => console.warn('Anthem video scene failed to load:', err));
    measureReel();

    function updateDuration() {
        els.dur.textContent = formatTime(songDuration());
    }
    function songDuration() {
        return Number.isFinite(audio.duration) && audio.duration > 0 ? audio.duration : Math.max(39, timeline.end + 2);
    }

    function setWord(idx) {
        lines[session.lineIdx].words.forEach((w, i) => {
            w.classList.toggle('is-sung', i < idx);
            w.classList.toggle('is-active', i === idx);
            if (i !== idx) w.children[1].style.clipPath = '';
        });
    }

    function syncCues(t, jumped, stamp) {
        // Cue lists are sorted. Leave the DOM and particle emitters alone
        // between boundaries, including after a backward scrub.
        const next = session.cues[session.reached.size];
        if (jumped || session.settleNext || t < session.lastT || (next && t >= next.at) || session.fxPhase !== session.phase) {
            const now = new Set(cuesReached(session.cues, t));
            for (const name of session.reached) if (!now.has(name)) stage.classList.remove(`cue-${name}`);
            for (const name of now) {
                if (session.reached.has(name)) continue;
                stage.classList.add(`cue-${name}`);
                if (!jumped && !session.settleNext && !audio.paused) safeFx(() => fireMoment(name));
            }
            session.reached = now;
            session.fxPhase = session.phase;
            safeFx(() => session.fx?.setState(now, session.phase));
        }
        safeFx(() => syncTracks(t, jumped || session.settleNext));
        // Schedule the expensive joint pass against display timestamps, not
        // variable JS execution times. Poses still sample the actual audio.
        const due = session.nextPose ?? stamp;
        if (session.pose && (session.settleNext || session.lastT !== t) &&
            ((!lite && !session.economy) || jumped || audio.paused || t < session.lastT || stamp + 1 >= due)) {
            const interval = 1000 / 30;
            session.nextPose = (jumped || stamp - due >= interval ? stamp : due) + interval;
            const beats = (t - timing.beatOffset) * timing.bpm / 60;
            safeFx(() => session.pose(t, beats, 60 / timing.bpm));
        }
        // Use the song clock so a seek into a sweep reveals just the right arc.
        for (const trail of session.trails || []) {
            const p = (t - trail.start) / trail.duration;
            if (!(p > 0 && p < 1)) {
                if (trail.visible) trail.el.setAttribute('opacity', '0');
                trail.visible = false;
                continue;
            }
            trail.visible = true;
            trail.el.setAttribute('opacity', Math.min(1, p * 10, (1 - p) * 4).toFixed(3));
            trail.el.setAttribute('stroke-dashoffset', (1 - 2 * p).toFixed(4));
        }
    }

    /** One-shot moments on a cue: the camera shakes, light flashes, sparks burst. */
    function fireMoment(name) {
        const scene = session.scene;
        if (!scene || session.still) return;
        session.fx?.burst(name);
        const shake = scene.shakes?.[name];
        if (shake) {
            const k = shake;
            els.shaker.animate([
                { transform: 'none' }, { transform: `translate3d(${-k}px, ${k * 0.6}px, 0)` }, { transform: `translate3d(${k * 0.9}px, ${-k * 0.6}px, 0)` },
                { transform: `translate3d(${-k * 0.6}px, ${-k * 0.4}px, 0)` }, { transform: `translate3d(${k * 0.4}px, ${k * 0.4}px, 0)` }, { transform: 'none' },
            ], { duration: 60000 / timing.bpm, easing: 'ease-out' });
        }
        const flash = scene.flashes?.[name];
        if (flash) {
            els.flash.style.background = flash;
            els.flash.animate([{ opacity: 0 }, { opacity: 0.56, offset: 0.1 }, { opacity: 0 }], {
                duration: 90000 / timing.bpm, easing: 'ease-out',
            });
        }
    }

    function camTransform(cam, d) {
        const z = 1 + ((cam.z ?? 1) - 1) * d;
        return `translate3d(${((cam.x || 0) * d).toFixed(3)}%, ${((cam.y || 0) * d).toFixed(3)}%, 0) scale(${z.toFixed(4)})`;
    }

    // Let the compositor interpolate. Re-anchor all layers together on seeks,
    // playback changes or a discrepancy larger than two display frames.
    function syncTracks(t, jumped) {
        const first = session.tracks.values().next().value;
        if (!first) return;
        const ms = t * 1000;
        const rate = audio.playbackRate || 1;
        if (!jumped && Math.abs(first.currentTime - ms) < 34 && first.playbackRate === rate &&
            first.playState === (audio.paused ? 'paused' : 'running')) return;
        for (const animation of session.tracks) {
            if (animation.playbackRate !== rate) animation.playbackRate = rate;
            animation.currentTime = ms;
            if (audio.paused) animation.pause();
            else if (animation.playState !== 'running') animation.play();
        }
    }

    function syncBeat(t) {
        const { beat } = beatPhase(timing.bpm, timing.beatOffset, t);
        if (beat === session.beat) return;
        const jumped = Math.abs(beat - session.beat) > 1;
        session.beat = beat;
        if (beat < 0 || session.still || lite || session.economy) return;
        if (jumped) return; // seeking: wait for the next real beat
        const flip = beat % 2 === 0;
        stage.classList.toggle('beat-a', flip);
        stage.classList.toggle('beat-b', !flip);
        if (beat % 4 === 0) {
            const bar = Math.floor(beat / 4) % 2 === 0;
            stage.classList.toggle('bar-a', bar);
            stage.classList.toggle('bar-b', !bar);
        }
    }

    /**
     * After a seek, every cue passed on the way would replay its one-shot at once (lightning, bursts…).
     * Jump finite animations and transitions to their end so the scene simply *is* where the song is.
     */
    function settleAfterJump() {
        try {
            stage.getAnimations({ subtree: true }).forEach(anim => {
                if (session.tracks.has(anim)) return;
                const timing = anim.effect?.getComputedTiming?.();
                if (timing && Number.isFinite(timing.endTime)) anim.finish();
            });
        } catch (_) { /* older browsers: the scene catches up on its own */ }
    }

    /** Song time, smoothed between the browser's coarse currentTime updates. */
    function songTime() {
        const ct = audio.currentTime || 0;
        const now = performance.now();
        if (audio.paused || ct !== session.lastCT) {
            session.lastCT = ct;
            session.lastPerf = now;
            return ct;
        }
        return ct + Math.min(0.25, (now - session.lastPerf) / 1000) * (audio.playbackRate || 1);
    }

    // Effects are decoration: if one ever throws, the song, lyrics and controls must keep going.
    let fxWarned = false;
    function safeFx(fn) {
        try { fn(); } catch (err) {
            if (!fxWarned) { fxWarned = true; console.warn('[anthem video] effect skipped:', err); }
        }
    }

    // A projector may drive an older GPU even on a many-core desktop.
    // Only trim decoration after sustained slow frames, never on a single seek.
    let sampledMs = 0, sampledFrames = 0;
    function frame(stamp) {
        if (_session !== session) return;
        // schedule the next frame first, so a problem in this one can never freeze the video
        session.rafId = requestAnimationFrame(frame);
        const t = songTime();
        if (audio.paused && t === session.lastT && !session.settleNext && !session.redraw) return;
        session.redraw = false;
        const f = frameAt(timeline, t, 0);
        const phase = f.phase === 'sing' ? f.section : f.phase;
        if (phase !== session.phase) {
            session.phase = phase;
            stage.dataset.section = phase;
            stage.dataset.phase = f.phase;
        }
        stage.classList.toggle('is-finale', t >= (timing.outroAt ?? timeline.end));

        if (f.countdown !== session.countdown) {
            session.countdown = f.countdown;
            els.countNum.textContent = f.countdown > 0 ? String(f.countdown) : '';
            els.countdown.classList.toggle('is-tick', f.countdown > 0);
            if (!lite && f.countdown > 0 && els.countdown.getAnimations) {
                for (const tick of els.countdown.getAnimations({ subtree: true })) tick.currentTime = 0;
            }
        }

        const jumped = session.seekPending || (session.lastT >= 0 && (t < session.lastT - .06 || Math.abs(t - session.lastT) > SEEK_JUMP_SECONDS));
        session.seekPending = false;
        // Use the breath between lines to raise the next lyric. Its first
        // word still waits for the recorded consonant, even on fast pickups.
        const upcoming = timeline.lines[f.lineIdx + 1];
        const ready = f.lineIdx >= 0 && upcoming && t >= upcoming.start - .2 &&
            t >= timeline.lines[f.lineIdx].words.at(-1).end;
        const lineIdx = Math.max(0, f.lineIdx + (ready ? 1 : 0));
        if (lineIdx !== session.lineIdx) {
            session.wordIdx = -2;
            setLine(lineIdx, !jumped && lineIdx === session.lineIdx + 1 && !session.still);
            stage.dataset.line = String(lineIdx);
        }
        const wordIdx = ready ? -1 : f.wordIdx;
        if (wordIdx !== session.wordIdx) {
            session.wordIdx = wordIdx;
            setWord(wordIdx);
        }
        const { words, centers } = lines[lineIdx];
        const active = words[wordIdx];
        if (active) {
            active.children[1].style.clipPath = `inset(-1em ${((1 - f.wordProgress) * 100).toFixed(2)}% -1em -1em)`;
            if (!lite) active.lastElementChild.style.transform = `scaleX(${f.wordProgress.toFixed(3)})`;
        }

        // The bouncing spark arcs from the word being sung to the next one.
        if (centers.length) {
            const wi = Math.max(0, wordIdx);
            const p = wordIdx < 0 ? 0 : f.wordProgress;
            const from = centers[wi];
            const to = centers[Math.min(wi + 1, centers.length - 1)];
            // a wrapped line: drop to the next row at the end of the word, never slide across it
            const sameRow = from.y === to.y;
            const x = sameRow ? from.x + (to.x - from.x) * p : from.x;
            const hop = f.wordIdx < 0 || f.phase === 'outro' ? 0 : Math.sin(Math.PI * p) * SPARK_HOP_PX;
            const y = from.y - hop;
            spark.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0)`;
        }

        syncCues(t, jumped, stamp);
        syncBeat(t);
        if (jumped || (session.settleNext && t > SEEK_JUMP_SECONDS)) { settleAfterJump(); safeFx(() => session.fx?.clear()); }
        const dt = session.lastPerfFrame ? (stamp - session.lastPerfFrame) / 1000 : 0;
        session.lastPerfFrame = stamp;
        if (!lite && !still && !session.economy && !jumped && !audio.paused && dt > 0 && dt < .15) {
            sampledMs += dt * 1000;
            if (++sampledFrames >= 42) {
                if (sampledMs > 1500) {
                    session.economy = true;
                    root.classList.add('av--economy');
                    safeFx(() => session.fx?.conserve());
                }
                sampledMs = sampledFrames = 0;
            }
        }
        safeFx(() => session.fx?.tick(dt, audio.paused));
        session.settleNext = false;
        session.lastT = t;

        // The dock is transparent for most of the song.
        if (els.vignette.classList.contains('av--idle') && !audio.paused && !jumped) return;
        const dur = songDuration();
        const frac = Math.max(0, Math.min(1, t / dur));
        els.fill.style.transform = `scaleX(${frac.toFixed(4)})`;
        els.knob.style.transform = `translate3d(${((frac - 1) * 100).toFixed(2)}%,0,0)`;
        const pct = String(Math.round(frac * 100));
        if (els.progress.getAttribute('aria-valuenow') !== pct) els.progress.setAttribute('aria-valuenow', pct);
        const label = formatTime(t);
        if (els.time.textContent !== label) {
            els.time.textContent = label;
            els.progress.setAttribute('aria-valuetext', `${label} of ${els.dur.textContent}`);
        }
    }

    function setPausedUi(paused) {
        stage.classList.toggle('av--paused', paused);
        els.toggle.setAttribute('aria-label', paused ? 'Play' : 'Pause');
        els.toggle.classList.toggle('is-paused', paused);
        // CSS play-state covers loops. Camera moves, transitions, flashes and
        // shakes use the Web Animations clock and need an explicit pause.
        if (paused) {
            session.frozen = els.scene.getAnimations({ subtree: true })
                .filter(a => a.playState === 'running' && !a.animationName);
            session.frozen.forEach(a => a.pause());
        } else {
            for (const a of session.frozen || []) if (a.playState === 'paused') a.play();
            session.frozen = [];
        }
        if (paused) showControls(true);
    }

    function play() {
        if (session.ended) restart();
        stage.classList.remove('is-ended');
        audio.play().then(() => setPausedUi(false)).catch(() => setPausedUi(true));
    }
    function pause() { audio.pause(); setPausedUi(true); }
    function toggle() { if (audio.paused) play(); else pause(); }
    function seek(t) {
        session.seekPending = true;
        audio.currentTime = Math.max(0, Math.min(t, songDuration() - 0.05));
        session.ended = false;
        stage.classList.remove('is-ended');
        session.lastCT = -1;
    }
    function restart() {
        session.seekPending = true;
        session.ended = false;
        stage.classList.remove('is-ended');
        audio.currentTime = 0;
        session.lastCT = -1;
        if (audio.paused) audio.play().then(() => setPausedUi(false)).catch(() => setPausedUi(true));
    }
    function showControls(stick = false) {
        els.vignette.classList.remove('av--idle');
        clearTimeout(session.idleTimer);
        if (stick || audio.paused) return;
        session.idleTimer = setTimeout(() => {
            if (_session === session && !audio.paused && !stage.classList.contains('av--scrubbing')) els.vignette.classList.add('av--idle');
        }, CONTROLS_IDLE_MS);
    }

    const actions = { toggle, restart, close: () => closeAnthemVideo() };
    function onClick(e) {
        const btn = e.target.closest('[data-av]');
        if (!btn || btn.dataset.av === 'seek') return;
        actions[btn.dataset.av]?.();
        showControls();
    }
    // Scrub the song bar: press, drag, let go.
    function seekFromPointer(e) {
        const rect = els.progress.getBoundingClientRect();
        const frac = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
        seek(frac * songDuration());
    }
    function onSeekDown(e) {
        if (e.button > 0) return;
        els.progress.setPointerCapture?.(e.pointerId);
        stage.classList.add('av--scrubbing');
        seekFromPointer(e);
    }
    function onSeekMove(e) { if (stage.classList.contains('av--scrubbing')) seekFromPointer(e); }
    function onSeekUp() { stage.classList.remove('av--scrubbing'); showControls(); }
    function onKey(e) {
        if (_session !== session) return;
        const k = e.key;
        let handled = true;
        if (k === ' ' || k === 'k' || k === 'K') { if (!e.target.closest?.('button')) toggle(); else handled = false; }
        else if (k === 'Escape') closeAnthemVideo();
        else if (k === 'r' || k === 'R') restart();
        else if (k === 'ArrowLeft') seek((audio.currentTime || 0) - 5);
        else if (k === 'ArrowRight') seek((audio.currentTime || 0) + 5);
        else if (k === 'Tab') { trapFocus(e); handled = false; }
        else handled = false;
        if (handled) { e.preventDefault(); e.stopImmediatePropagation(); }
        showControls();
    }
    function trapFocus(e) {
        const focusables = Array.from(root.querySelectorAll('button, [tabindex="0"]')).filter(el => el.offsetParent !== null && getComputedStyle(el).visibility !== 'hidden');
        if (!focusables.length) return;
        const first = focusables[0];
        const last = focusables[focusables.length - 1];
        if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
        else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    }
    const onMove = () => showControls();
    root.addEventListener('pointerdown', onMove);
    root.addEventListener('focusin', onMove);
    const onResize = () => { measureReel(); session.fx?.resize(); session.redraw = true; };
    const onEnded = () => {
        session.ended = true;
        stage.classList.add('is-ended');
        setPausedUi(true);
        root.querySelector('.av-finale [data-av="restart"]')?.focus();
    };
    root.addEventListener('click', onClick);
    els.progress.addEventListener('pointerdown', onSeekDown);
    els.progress.addEventListener('pointermove', onSeekMove);
    els.progress.addEventListener('pointerup', onSeekUp);
    els.progress.addEventListener('pointercancel', onSeekUp);
    audio.addEventListener('loadedmetadata', updateDuration);
    root.addEventListener('pointermove', onMove);
    document.addEventListener('keydown', onKey, true);
    window.addEventListener('resize', onResize);
    audio.addEventListener('ended', onEnded);
    session.cleanups.push(() => {
        root.removeEventListener('click', onClick);
        audio.removeEventListener('loadedmetadata', updateDuration);
        root.removeEventListener('pointermove', onMove);
        root.removeEventListener('pointerdown', onMove);
        root.removeEventListener('focusin', onMove);
        document.removeEventListener('keydown', onKey, true);
        window.removeEventListener('resize', onResize);
        audio.removeEventListener('ended', onEnded);
    });

    updateDuration();
    document.fonts?.ready?.then(() => { if (_session === session) measureReel(); });
    session.rafId = requestAnimationFrame(frame);
    root.querySelector('[data-av="toggle"]')?.focus({ preventScroll: true });
    play();
    showControls();
    return true;
}

/** Close the music video and stop its song. */
export function closeAnthemVideo({ immediate = false } = {}) {
    const session = _session;
    if (!session) return;
    _session = null;
    cancelAnimationFrame(session.rafId);
    session.fx?.destroy();
    for (const animation of session.tracks) animation.cancel();
    clearTimeout(session.idleTimer);
    session.cleanups.forEach(fn => fn());

    const { audio, root } = session;
    const startV = audio.volume;
    const steps = 12;
    let step = 0;
    const fade = setInterval(() => {
        step++;
        audio.volume = Math.max(0, startV * (1 - step / steps));
        if (step >= steps) { clearInterval(fade); audio.pause(); audio.removeAttribute('src'); audio.load(); }
    }, immediate ? 1 : 40);

    if (immediate || session.still) root.remove();
    else {
        setOrigin(root, session.opener);
        root.classList.remove('av--opening');
        root.classList.add('av--closing');
        runPortal(root, false);
        setTimeout(() => root.remove(), CLOSE_MS);
    }
    try { session.opener?.focus?.({ preventScroll: true }); } catch (_) { /* opener may be gone */ }
}

/** Test/guidebook hook: the live session's song time controls. */
export function getAnthemVideoSession() {
    return _session ? { guildId: _session.guildId, audio: _session.audio, stage: _session.stage } : null;
}
