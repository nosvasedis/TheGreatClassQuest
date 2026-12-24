// ui/modals/raidCutscene.js — the Realm Raid film player: a short story over any screen (the
// projector included). The words and the order of the shots come from
// features/raidCutsceneCore.mjs#cutsceneScript; features/raidCutscenes.js plays one only when the
// teacher pressed for it. Loaded only when a film plays.
//
// Kept smooth on school laptops by doing all the work before the curtain rises: raidBake.js paints the
// Raid Hall's world into finished pictures, and every caption and card is laid out and measured. While
// the film plays, things only move and fade (transform and opacity, on the graphics card), and the app
// underneath rests. The camera has weight: a press in the middle of a move bends it, never restarts it. The
// music is pre-recorded (assets/raid/cutscene/*.mp3, tools/raid-cutscene-music) and played with plain
// Web Audio: no synths run while a film plays. Words and cards cross-fade; the camera glides and never
// stands quite still. `lite` (weak devices) keeps the glide without the extras; reduced motion dips
// through the dark between shots. At the end the camera settles where the Raid Hall has Eldhorn, so the
// film melts into the hall behind it.
import '../../styles/realm_raid_world.css';
import '../../styles/realm_raid.css';
import '../../styles/raid_cutscene.css';
import { detectLowPowerTier } from '../../utils/devicePerformance.mjs';
import { isCeremonyMuted } from '../../audio.js';
import { shieldPanes } from '../../features/realmRaidArt.mjs';
import { heroPicHtml, toolSvg } from '../../features/realmRaidHeroes.mjs';
import { heroArt } from '../../features/realmRaidBattle.mjs';
import { worldHtml } from '../../features/realmRaidScene.mjs';
import { escapeHtml as esc } from '../../utils/html.mjs';
import { GOLD_COIN_HTML } from '../../utils/goldCoin.js';
import { fadeIn, fadeOut, picturesReady } from './raidMotion.js';
import { bakeFilm, releasePictures } from './raidBake.js';

const HOST_ID = 'raid-cutscene';
const MUSIC_KEY = 'gcq.raid.music';
const AUDIO_BASE = 'assets/raid/cutscene/';
/** Persistent cues: once a beat sets one, it stays for the rest of the film. */
const PERSIST = ['arrive', 'silhouette', 'shards', 'focus', 'march', 'crack1', 'crack2', 'shatter', 'bow', 'crown', 'cheer', 'leave'];
/** One-off cues: played again each time a beat asks. */
const KICKS = {
    flash: (film) => light(film, 1100),
    shake: (film) => quake(film),
    clash: (film) => { light(film, 1000); quake(film); }
};
const light = (film, ms) => film.querySelector('.rc-flash').animate([{ opacity: 0 }, { opacity: 0.55, offset: 0.18 }, { opacity: 0 }], { duration: ms, easing: 'ease-out' });
const quake = (film) => film.querySelector('.rc-world').animate(
    [[0, 0], [-7, 4], [6, -4], [-4, -2], [3, 2], [0, 0]].map(([x, y]) => ({ transform: `translate(${x}px, ${y}px)` })),
    { duration: 600 }
);
/**
 * Where the camera looks: a point of Eldhorn's picture (0 to 1 across and down), the zoom, and how far
 * down the screen that point sits. `shard` looks at the class's own pane instead.
 */
const SHOTS = {
    sky: [0.5, 0.2, 1.12, 0.62],
    far: [0.5, 0.5, 0.52, 0.5],
    wide: [0.5, 0.48, 0.8, 0.42],
    guardian: [0.5, 0.36, 1.6, 0.4],
    shield: [0.5, 0.5, 0.82, 0.44],
    shard: [0.5, 0.5, 1.75, 0.42],
    party: [0.5, 0.42, 0.78, 0.35],
    clash: [0.5, 0.42, 1, 0.4],
    farewell: [0.5, 0.5, 0.6, 0.44]
};
/** How much each layer of the place follows the camera. */
const DEPTH = { sky: 0.15, far: 0.4, mid: 0.7, near: 1.3 };

/** Words and cards come in once the camera is on its way (the strikes card is timed to it in the CSS). */
const CARD_IN = 450;
const GLIDE = 'cubic-bezier(.45, 0, .15, 1)';
/** How long a camera move takes to come to rest, and how often its path is drawn out. */
const TRAVEL = 2700;
const STEP = 30;
/** Longest the film waits behind its curtain for its pictures. */
const CURTAIN_MS = 6000;

let current = null;

function reducedMotion() {
    try { return window.matchMedia('(prefers-reduced-motion: reduce)').matches; } catch { return false; }
}

function soundWanted() {
    if (isCeremonyMuted()) return false;
    try { return localStorage.getItem(MUSIC_KEY) !== 'off'; } catch { return true; }
}

// ─── Sound (plain Web Audio, pre-recorded files) ─────────────────────────────

function createSound(seasonId, script) {
    const want = soundWanted() && typeof window.AudioContext === 'function';
    if (!want) return null;
    let ctx;
    try { ctx = new AudioContext({ latencyHint: 'playback' }); } catch { return null; }
    const master = ctx.createGain();
    master.gain.value = 0.9;
    master.connect(ctx.destination);
    const names = new Set();
    script.beats.forEach((b) => {
        if (b.bed) names.add(b.bed === 'theme' ? `theme-${seasonId}` : b.bed);
        if (b.sting) names.add(`sting-${b.sting}`);
        if (b.card?.type === 'strikes') names.add('sting-strike');
    });
    const buffers = new Map();
    const loading = new Map();
    const load = (name) => {
        if (!loading.has(name)) {
            loading.set(name, fetch(`${AUDIO_BASE}${name}.mp3`)
                .then((r) => (r.ok ? r.arrayBuffer() : Promise.reject(new Error(r.status))))
                .then((data) => ctx.decodeAudioData(data))
                .then((buffer) => { buffers.set(name, buffer); return buffer; })
                .catch(() => null));
        }
        return loading.get(name);
    };
    names.forEach(load);
    let bed = null; // { name, src, gain }
    const fade = (gain, to, seconds) => {
        const t = ctx.currentTime;
        gain.gain.cancelScheduledValues(t);
        gain.gain.setValueAtTime(gain.gain.value, t);
        gain.gain.linearRampToValueAtTime(to, t + seconds);
    };
    return {
        ctx,
        get running() { return ctx.state === 'running'; },
        resume() { return ctx.resume().catch(() => {}); },
        async bed(key) {
            const name = key === 'theme' ? `theme-${seasonId}` : key;
            if (bed?.name === name) return;
            const old = bed;
            bed = { name, src: null, gain: ctx.createGain() };
            const mine = bed;
            if (old) { fade(old.gain, 0, 0.9); setTimeout(() => { try { old.src?.stop(); } catch { /* gone */ } }, 1000); }
            const buffer = await load(name);
            if (!buffer || bed !== mine || ctx.state === 'closed') return;
            const src = ctx.createBufferSource();
            src.buffer = buffer;
            src.loop = true;
            mine.src = src;
            mine.gain.gain.value = 0;
            src.connect(mine.gain).connect(master);
            src.start();
            fade(mine.gain, 0.55, 0.9);
        },
        async sting(key) {
            const buffer = await load(`sting-${key}`);
            if (!buffer || ctx.state === 'closed') return;
            const src = ctx.createBufferSource();
            src.buffer = buffer;
            const g = ctx.createGain();
            g.gain.value = 0.95;
            src.connect(g).connect(master);
            src.start();
            // The music steps back while the sting plays.
            if (bed?.gain) {
                const t = ctx.currentTime;
                bed.gain.gain.cancelScheduledValues(t);
                bed.gain.gain.setValueAtTime(bed.gain.gain.value, t);
                bed.gain.gain.linearRampToValueAtTime(0.18, t + 0.12);
                bed.gain.gain.setValueAtTime(0.18, t + Math.max(0.3, buffer.duration - 0.8));
                bed.gain.gain.linearRampToValueAtTime(0.55, t + buffer.duration + 0.4);
            }
        },
        /** One hero's strike on the strikes card: short, a little higher for bigger moves; the music stays. */
        async hit(rate = 1, at = 0) {
            const buffer = await load('sting-strike');
            // Too late (the file came in slowly): skip it rather than pile every strike up at once.
            if (!buffer || ctx.state === 'closed' || (at && at < ctx.currentTime - 0.05)) return null;
            const src = ctx.createBufferSource();
            src.buffer = buffer;
            src.playbackRate.value = rate;
            const g = ctx.createGain();
            g.gain.value = 0.7;
            src.connect(g).connect(master);
            src.start(Math.max(ctx.currentTime, at));
            return src;
        },
        close(seconds = 0.6) {
            if (ctx.state === 'closed') return;
            fade(master, 0, seconds);
            setTimeout(() => { ctx.close().catch(() => {}); }, seconds * 1000 + 80);
        }
    };
}

// ─── Markup ──────────────────────────────────────────────────────────────────

/** The class's own heroes at the bottom of the picture, its top hero in the middle. */
function bandHtml(cls) {
    const order = [3, 1, 0, 2, 4];
    const heroes = (cls.front || []).slice(0, 5);
    return `<div class="rc-band" aria-hidden="true">${order.filter((k) => heroes[k]).map((k) => {
        const h = heroes[k];
        const art = heroArt(h.heroClass);
        return `<span class="rc-hero" style="--k:${k};--art:${art.color};--art-deep:${art.deep}">
            <svg class="rc-hero__tool" viewBox="-4 -4 48 108">${toolSvg(art.sprite, art.color, art.deep)}</svg>
            <span class="rc-hero__pic">${heroPicHtml(h)}</span><b>${esc(h.name)}</b></span>`;
    }).join('')}</div>`;
}

function filmWorld(script, ctx, { lite }) {
    const ending = ['victory', 'legendary', 'held'].includes(script.kind);
    return worldHtml(ctx.season, {
        rows: ctx.shardRows || [], pct: ctx.school.pct, focusId: ctx.cls.id, id: 'rcfilm', lite,
        legendary: script.kind === 'legendary',
        mood: ending ? 'strain' : ctx.school.mood || 'proud'
    });
}

function hostHtml(script, ctx, { lite }) {
    return `<span class="rc-curtain" aria-hidden="true">${esc(ctx.season.emoji)}</span>
    <div class="rc-film rr-hall--${esc(ctx.season.id)}">
        <div class="rc-world rr-worldbox">${filmWorld(script, ctx, { lite })}</div>
        <canvas class="rr-fx" aria-hidden="true"></canvas>
        <span class="rc-flash" aria-hidden="true"></span>
        <span class="rc-veil" aria-hidden="true"></span>
        <span class="rc-shade" aria-hidden="true"></span>
        ${bandHtml(ctx.cls)}
        <div class="rc-cards"></div>
        <div class="rc-sub"></div>
        <p class="rc-say" aria-live="polite"></p>
        <div class="rc-ui">
            <span class="rc-pips" aria-hidden="true">${script.beats.map((_, i) => `<i data-pip="${i}"></i>`).join('')}</span>
            <button type="button" class="rc-skip" data-rc-skip>Skip <i class="fas fa-forward" aria-hidden="true"></i></button>
        </div>
    </div>`;
}

const WHO = {
    narrator: () => '<b class="rc-who__icon">✦</b><span>Realm Raid</span>',
    guardian: (ctx) => `<b class="rc-who__icon">${esc(ctx.season.emoji)}</b><span>${esc(ctx.season.guardian)}</span>`,
    class: (ctx) => `<b class="rc-who__icon">${esc(ctx.cls.logo)}</b><span>${esc(ctx.cls.name)}</span>`
};

/** The words in small groups that light up one after the other (few pieces, so weak laptops keep up). */
function phrases(text) {
    const words = String(text || '').split(/\s+/).filter(Boolean);
    const size = Math.max(2, Math.ceil(words.length / 7));
    const out = [];
    for (let i = 0; i < words.length; i += size) out.push(words.slice(i, i + size).join(' '));
    return out;
}

/** One caption: who speaks, the words (already in place, they light up in groups), and the last button. */
function lineHtml(beat, ctx) {
    return `<div class="rc-line rc-line--${esc(beat.who || 'narrator')} is-off">
        ${beat.who && beat.who !== 'narrator' ? `<span class="rc-sub__who">${(WHO[beat.who] || WHO.narrator)(ctx)}</span>` : ''}
        <p class="rc-sub__text">${phrases(beat.text).map((w, i) => `<span style="--w:${i}">${esc(w)}</span>`).join(' ')}</p>
        ${beat.end ? '<button type="button" class="rc-cmd" data-rc-close>Continue <i class="fas fa-play" aria-hidden="true"></i></button>' : ''}
    </div>`;
}

/** Time between two heroes on the strikes card: slower for a few, quicker for a big class. */
const strikeStep = (n) => Math.round(Math.max(260, Math.min(700, 6500 / Math.max(1, n))));

const fmt = (n) => (Math.round((Number(n) || 0) * 2) / 2).toLocaleString('en-GB', { maximumFractionDigits: 1 });

function cardHtml(card, ctx) {
    if (!card) return '';
    if (card.type === 'title') {
        return `<div class="rc-card rc-card--title">${card.kicker ? `<small>${esc(card.kicker)}</small>` : ''}<b>${esc(card.big)}</b>${card.sub ? `<span>${esc(card.sub)}</span>` : ''}</div>`;
    }
    if (card.type === 'shard') {
        return `<div class="rc-card rc-card--shard"><span class="rc-card__logo">${esc(card.logo)}</span><span><small>${esc(card.title)}</small><b>${card.share > 0 ? `${fmt(card.share)} ★` : '★'}</b></span></div>`;
    }
    if (card.type === 'names') {
        // Every hero by name, never "+N": the list shrinks to fit instead.
        const names = card.names || [];
        const size = names.length > 24 ? 'is-many' : names.length > 14 ? 'is-some' : '';
        return `<div class="rc-card rc-card--names ${size}">
            <p class="rc-names__head"><span>${esc(card.logo)}</span>${esc(card.title)}</p>
            <ul>${names.map((n, i) => `<li style="--i:${i}" class="${card.lit && n.stars > 0 ? 'is-lit' : ''}"><span class="rc-names__pic">${heroPicHtml(n)}</span>${esc(n.name)}</li>`).join('')}</ul>
        </div>`;
    }
    if (card.type === 'strikes') {
        // Every hero who struck, one at a time (weakest first, the biggest move last), like the
        // Raid Hall's spotlight. Never "+N": the tiles shrink instead.
        const heroes = card.heroes || [];
        const size = heroes.length > 18 ? 'is-many' : heroes.length > 8 ? 'is-some' : '';
        return `<div class="rc-card rc-card--strikes ${size}" style="--step:${strikeStep(heroes.length)}ms">
            <p class="rc-names__head"><span>${esc(card.logo)}</span>${esc(card.title)}<small>${esc(card.when)} · ${fmt(card.total)} ★</small></p>
            <ol>${heroes.map((h, i) => `<li style="--i:${i}" class="rc-strike${h.ultimate ? ' is-ult' : ''}">
                <span class="rc-strike__pic">${heroPicHtml(h)}</span>
                <span class="rc-strike__txt"><b>${esc(h.name)}</b><small>${esc(h.icon)} ${esc(h.move)}</small></span>
                <span class="rc-strike__stars">${fmt(h.stars)}★</span>
            </li>`).join('')}</ol>
        </div>`;
    }
    if (card.type === 'road') {
        return `<ol class="rc-card rc-card--road">${(card.week || []).map((d) => `<li class="is-${esc(d.when)}${d.rest ? ' is-rest' : ''}${card.day && d.n === card.day ? ' is-today' : ''}" style="--i:${d.n}">
            <b>${esc(d.label)}</b><span>${d.rest ? '☾' : d.when === 'past' ? '⚔️' : d.n === card.day ? '★' : d.n}</span><small>${esc(new Date(d.date).getDate())}</small>
        </li>`).join('')}</ol>`;
    }
    if (card.type === 'stakes') {
        return `<div class="rc-card rc-card--stakes"><ul>${card.items.map((it, i) => `<li style="--i:${i}"><span class="rc-stake__icon">${esc(it.icon)}</span><b>${esc(it.big)}</b><small>${esc(it.small)}</small></li>`).join('')}</ul>${card.foot ? `<p>${esc(card.foot)}</p>` : ''}</div>`;
    }
    if (card.type === 'meter') {
        const p = Math.max(0, Math.min(1.2, Number(card.pct) || 0));
        return `<div class="rc-card rc-card--meter"><small>${esc(card.label)}</small><span class="rc-meter"><span style="--p:${Math.min(1, p).toFixed(4)}"></span></span><b>${Math.floor(p * 100)}%</b></div>`;
    }
    if (card.type === 'spoils') {
        return `<ul class="rc-card rc-card--spoils">${card.items.map((it, i) => `<li style="--i:${i}"><span class="rc-spoil__icon">${it.icon === 'gold' ? GOLD_COIN_HTML : esc(it.icon)}</span><b>${esc(it.big)}</b><small>${esc(it.small)}</small></li>`).join('')}</ul>`;
    }
    return '';
}

// ─── The player ──────────────────────────────────────────────────────────────

/**
 * Plays one film. `script` from cutsceneScript, `ctx` from cutsceneContext (plus `shardRows`,
 * the raid's classes for the shield). `onLeave` puts the next screen behind the film before it fades.
 * Resolves with 'done' or 'skipped' when it closes.
 */
export function playRaidCutscene(script, ctx, { lite: forceLite = null, onLeave = null } = {}) {
    if (!script?.beats?.length) return Promise.resolve('done');
    current?.close('skipped');
    const reduced = reducedMotion();
    const lite = forceLite ?? (detectLowPowerTier() || reduced);
    const root = document.createElement('div');
    root.id = HOST_ID;
    root.className = `rc-host rc-kind--${script.kind}${lite ? ' rc-lite' : ''}${reduced ? ' rc-still' : ''}${script.kind === 'opening' ? ' rc-entrance' : ''}`;
    root.setAttribute('role', 'dialog');
    root.setAttribute('aria-modal', 'true');
    root.setAttribute('aria-label', `${ctx.season.name}: a short story`);
    root.innerHTML = hostHtml(script, ctx, { lite });
    document.body.appendChild(root);

    const film = root.querySelector('.rc-film');
    const world = root.querySelector('.rc-world');
    const stage = root.querySelector('.eld-stage');
    const stag = root.querySelector('.eld-stag');
    let shield = root.querySelector('.eld-shield');
    // Every caption and card is made now, out of sight, so a new beat only has to show them.
    root.querySelector('.rc-sub').innerHTML = script.beats.map((beat) => lineHtml(beat, ctx)).join('');
    root.querySelector('.rc-cards').innerHTML = script.beats.map((beat) => (beat.card
        ? `<div class="rc-slot rc-slot--${esc(beat.card.type)}${beat.shot === 'sky' ? ' is-centre' : ''} is-off">${cardHtml(beat.card, ctx)}</div>` : '<i hidden></i>')).join('');
    const lines = [...root.querySelector('.rc-sub').children];
    const slots = [...root.querySelector('.rc-cards').children].map((el) => (el.hidden ? null : el));
    const say = root.querySelector('.rc-say');
    const layers = Object.entries(DEPTH).map(([name, depth]) => ({ name, depth, el: null }));
    const findLayers = () => { layers.forEach((l) => { l.el = root.querySelector(`.eld-place--${l.name}`); }); shield = root.querySelector('.eld-shield'); };
    findLayers();
    const pane = shieldPanes(ctx.shardRows || []).find((p) => p.classId === ctx.cls.id);
    const veil = root.querySelector('.rc-veil');
    const place = root.querySelector('.eld-world');
    // The camera breathes: a very slow push that carries on through every shot.
    const drift = lite ? null : place.animate([{ transform: 'scale(1)' }, { transform: 'scale(1.035) translateY(-.5%)' }], { duration: 15000, direction: 'alternate', iterations: Infinity, easing: 'ease-in-out' });
    const sound = createSound(ctx.season.id, script);
    let index = -1;
    let timer = 0;
    let wordsEnd = 0;
    let line = null;
    let slot = null;
    let veiled = 0;
    let closed = false;
    let hits = [];
    let resolve;
    // Each hero's tile on the strikes card lands with its own little strike (timed to the card's
    // CSS steps; an ultimate rings higher). Scheduled on the audio clock, stopped on the next beat.
    const strikeSounds = (card) => {
        const list = card.heroes || [];
        const step = strikeStep(list.length) / 1000;
        const t0 = sound.ctx.currentTime + CARD_IN / 1000 + 0.25;
        const out = [];
        list.forEach((h, i) => {
            const rate = h.ultimate ? 1.26 : 0.9 + Math.min(3, h.stars) * 0.06 + (i % 3) * 0.02;
            sound.hit(rate, t0 + i * step).then((src) => {
                if (!src) return;
                if (out.stopped) { try { src.stop(); } catch { /* done */ } } else out.push(src);
            });
        });
        return out;
    };
    const stopHits = () => {
        hits.stopped = true;
        hits.forEach((src) => { try { src.stop(); } catch { /* done */ } });
        hits = [];
    };
    const done = new Promise((r) => { resolve = r; });

    const refit = () => { if (!closed) { fitAll(); shot(script.beats[Math.max(0, index)], 0); } };
    window.addEventListener('resize', refit);

    /** Room taken at the bottom by each beat's words, and its card made small enough to stand whole above them. */
    let room = [];
    const fitAll = () => {
        const h = root.clientHeight || window.innerHeight;
        const top = root.getBoundingClientRect().top;
        const under = lines.map((el) => h - el.getBoundingClientRect().top + top);
        slots.forEach((el, i) => { if (el) el.style.bottom = `${Math.round(under[i] + h * 0.02)}px`; });
        room = slots.map((el, i) => {
            const card = el?.firstElementChild;
            if (!card) return { under: under[i], card: 0 };
            for (const zoom of [1, 0.9, 0.8, 0.72, 0.64, 0.56]) {
                card.style.zoom = zoom;
                // Big titles are taller than their line, which is not the same as being cut off.
                const whole = /--(title|shard)/.test(card.className) || card.scrollHeight <= card.clientHeight + 1;
                if (whole && card.scrollWidth <= card.clientWidth + 1 && card.getBoundingClientRect().height <= el.clientHeight + 1) break;
            }
            return { under: under[i], card: card.getBoundingClientRect().height };
        });
    };

    /** Points the camera: Eldhorn on the left when a card needs the right, above it on tall screens. */
    const shot = (beat, ms = TRAVEL) => {
        const { under: subHeight, card: cardHeight } = room[script.beats.indexOf(beat)] || { under: 0, card: 0 };
        film.style.setProperty('--sub', `${Math.round(subHeight)}px`);
        const name = SHOTS[beat.shot] ? beat.shot : 'wide';
        let [fx, fy, zoom, sy] = SHOTS[name];
        const w = root.clientWidth || window.innerWidth;
        const h = root.clientHeight || window.innerHeight;
        const tall = w / h < 1.05;
        // The stage is a square standing on the ground (see .eld-stage in realm_raid_world.css).
        const size = Math.min(h, w) * 1.04;
        if (name === 'shard' && pane) {
            const a = (pane.mid * Math.PI) / 180;
            fx = 0.5 + Math.cos(a) * 0.428;
            fy = 0.5 + Math.sin(a) * 0.428;
        }
        if (tall) {
            // Eldhorn has the space between the buttons and the card (or the words).
            const top = 60;
            const free = Math.max(h * 0.2, h - subHeight - (cardHeight ? cardHeight + h * 0.04 : 0) - top);
            sy = (top + free / 2) / h;
            if (name === 'shard' || name === 'guardian') zoom = Math.min(zoom, 1.25);
            else if (name !== 'sky' && name !== 'far') { fy = 0.5; zoom = Math.min(name === 'clash' ? 0.94 : 0.88, free / (size * 0.94)); }
        } else {
            // Low screens: the words take more of the picture, so he stands higher and smaller.
            const k = Math.min(1, (h - subHeight) / h / 0.76);
            sy *= k;
            if (name !== 'sky' && name !== 'far') zoom *= k;
        }
        const sx = beat.card && !tall && name !== 'sky' ? 0.31 : 0.5;
        const left = (w - size) / 2;
        const top = h * 1.06 - size;
        const x = sx * w - left - zoom * fx * size;
        const y = sy * h - top - zoom * fy * size;
        aim({ x, y, zoom }, size, ms);
        film.dataset.shot = name;
    };

    // ── The camera: a weight on a spring. A new aim keeps the speed it already has, so it never jerks. ──
    let move = null; // { from, speed, to, w, t0 }
    const whereAt = (t) => {
        const out = { pos: {}, speed: {} };
        const e = Math.exp(-move.w * t);
        for (const k of ['x', 'y', 'zoom']) {
            const a = move.from[k] - move.to[k];
            const b = move.speed[k] + move.w * a;
            out.pos[k] = move.to[k] + (a + b * t) * e;
            out.speed[k] = (b - move.w * (a + b * t)) * e;
        }
        return out;
    };

    /** Where Eldhorn and each layer of the place are when the camera is at { x, y, zoom }. */
    const placed = ({ x, y, zoom }, size, w, h) => {
        // How far his middle moved from where he stands.
        const dx = x + (zoom * size) / 2 - size / 2;
        const dy = y + (zoom * size) / 2 - size / 2;
        const clamp = (v, spare) => Math.min(0, Math.max(-spare, v));
        const at = (px, py, k) => `translate3d(${px.toFixed(2)}px, ${py.toFixed(2)}px, 0) scale(${k.toFixed(5)})`;
        return [at(x, y, zoom), ...layers.map(({ name: layer, depth }) => {
            const k = 1.02 + Math.max(0, zoom - 0.9) * depth * 0.6;
            const px = clamp((w - k * w) / 2 + dx * depth * 0.3, k * w - w);
            const py = layer === 'near' ? Math.max(h - k * h, h - k * h + dy * 0.25) : clamp((h - k * h) / 2 + dy * depth * 0.3, k * h - h);
            return at(px, py, k);
        })];
    };

    let glides = [];
    /** Sends the camera to `to`; its whole path is handed to the graphics card at once. */
    const aim = (to, size, ms) => {
        const w = root.clientWidth || window.innerWidth;
        const h = root.clientHeight || window.innerHeight;
        const els = [stage, ...layers.map((l) => l.el)];
        const last = glides;
        const end = placed(to, size, w, h);
        // The page's own animation clock, so the new move starts on the very frame the old one ends.
        const clock = document.timeline.currentTime ?? performance.now();
        const now = move && ms > 0 ? whereAt((clock - move.t0) / 1000) : null;
        // The path is drawn with a sharp-enough spring that what is left at the end is less than a pixel.
        move = { from: now?.pos || to, speed: now?.speed || { x: 0, y: 0, zoom: 0 }, to, w: 9500 / Math.max(ms, 1), t0: clock };
        glides = [];
        if (now && !reduced) {
            const frames = [];
            const count = Math.ceil(ms / STEP);
            for (let i = 0; i < count; i++) frames.push(placed(whereAt((i * ms) / count / 1000).pos, size, w, h));
            frames.push(end);
            glides = els.map((el, k) => {
                const glide = el.animate(frames.map((f) => ({ transform: f[k] })), { duration: ms });
                glide.startTime = clock;
                return glide;
            });
        }
        els.forEach((el, k) => { el.style.transform = end[k]; });
        last.forEach((a) => a.cancel());
    };

    /** The new words and card take over from the old ones: out softly, then in, each in its own place. */
    const hide = (el) => {
        if (!el) return;
        el.inert = true;
        const out = el.animate([{ opacity: getComputedStyle(el).opacity }, { opacity: 0 }], { duration: 260, easing: 'ease-out', fill: 'forwards' });
        out.onfinish = () => { el.classList.add('is-off'); el.classList.remove('is-live'); out.cancel(); };
    };
    const speak = (beat, i) => {
        hide(line);
        hide(slot);
        line = lines[i];
        slot = slots[i];
        if (slot) {
            slot.classList.replace('is-off', 'is-live');
            fadeIn(slot, { delay: CARD_IN, y: reduced ? 0 : 16, ms: 650 });
        }
        if (reduced || lite) { line.classList.add('is-whole'); wordsEnd = 0; }
        else wordsEnd = performance.now() + 300 + line.querySelectorAll('.rc-sub__text span').length * 230;
        line.classList.replace('is-off', 'is-live');
        fadeIn(line, { delay: 220, y: 0, ms: 420 });
        say.textContent = beat.text || '';
    };

    const beatMs = (beat) => {
        const words = String(beat.text || '').length;
        let ms = 2300 + words * (ctx.tier === 'young' ? 62 : 52);
        if (beat.card?.type === 'names') ms += Math.min(3000, (beat.card.names?.length || 0) * 90);
        if (beat.card?.type === 'stakes' || beat.card?.type === 'spoils') ms += 1500;
        if (beat.card?.type === 'strikes') {
            const n = beat.card.heroes?.length || 0;
            return Math.min(16000, Math.max(ms, 1050 + n * strikeStep(n) + 2600));
        }
        return Math.max(4200, Math.min(15000, ms));
    };

    /** The camera settles where the Raid Hall behind the film has Eldhorn, so one becomes the other. */
    const settle = (ms) => {
        const there = document.querySelector('#realm-raid-hall .rr-worldbox .eld-stage')?.getBoundingClientRect();
        if (!there?.width || reduced) return;
        const w = root.clientWidth;
        const h = root.clientHeight;
        const size = Math.min(h, w) * 1.04;
        const at = getComputedStyle(place).transform;
        drift?.cancel();
        if (at !== 'none') place.animate([{ transform: at }, { transform: 'none' }], { duration: ms, easing: GLIDE });
        aim({ x: there.left - (w - size) / 2, y: there.top - (h * 1.06 - size), zoom: there.width / size }, size, ms);
    };

    let opened = false; // the curtain has risen
    const close = async (how = 'done') => {
        if (closed) return;
        closed = true;
        clearTimeout(timer);
        clearTimeout(veiled);
        stopHits();
        document.removeEventListener('keydown', onKey, true);
        window.removeEventListener('resize', refit);
        sound?.close(how === 'skipped' ? 0.5 : 1);
        if (current?.root === root) current = null;
        film.classList.add('is-leaving');
        document.documentElement.classList.remove('is-raid-story');
        // The hall is drawn behind the film first: the screen under it never shows through.
        if (onLeave) await Promise.race([Promise.resolve().then(onLeave).catch(() => {}), new Promise((r) => setTimeout(r, 1800))]);
        const hallBehind = document.getElementById('realm-raid-hall');
        // Nothing but the app behind the film: it wakes now. Behind the hall it can wake later, unseen.
        if (!hallBehind) document.documentElement.classList.remove('is-raid-film');
        // Painting the hall costs a few frames: the camera sets off only after them (timed out in a hidden tab).
        if (opened) await new Promise((r) => { setTimeout(r, 400); requestAnimationFrame(() => requestAnimationFrame(() => requestAnimationFrame(r))); });
        root.removeAttribute('id');
        const ms = how === 'skipped' ? 520 : 950;
        settle(ms);
        setTimeout(() => {
            root.classList.remove('is-open');
            setTimeout(() => {
                root.remove();
                releasePictures();
                setTimeout(() => { if (!current) document.documentElement.classList.remove('is-raid-film'); }, 500);
            }, 620);
        }, reduced ? 0 : ms * 0.45);
        resolve(how);
    };

    /** What the picture shows from this beat on. */
    const paint = (beat, set) => {
        PERSIST.forEach((f) => film.classList.toggle(`fx-${f}`, set.has(f)));
        film.classList.toggle('fx-spot', (beat.fx || []).includes('spot'));
        film.dataset.card = beat.card?.type || '';
        shot(beat, set.has('leave') ? 5000 : TRAVEL);
        shield.classList.toggle('is-broken', set.has('shatter'));
        world.firstElementChild.classList.toggle('is-broken', set.has('shatter'));
        if (set.has('bow')) stag.className = stag.className.replace(/eld-stag--(proud|brace|strain)/, 'eld-stag--bow');
    };

    const go = (i) => {
        if (closed) return;
        if (i >= script.beats.length) { close('done'); return; }
        index = i;
        root.dataset.beat = String(i);
        clearTimeout(timer);
        const beat = script.beats[i];
        // Cues set so far stay set (the shield, once broken, stays broken).
        const set = new Set(script.beats.slice(0, i + 1).flatMap((b) => b.fx || []).filter((f) => PERSIST.includes(f)));
        const breaks = set.has('shatter') && !shield.classList.contains('is-broken');
        if (!lite) (beat.fx || []).forEach((f) => KICKS[f]?.(film));
        speak(beat, i);
        clearTimeout(veiled);
        if (reduced && i > 0) {
            // No gliding: the picture dips into the dark, changes, and comes back.
            veil.animate([{ opacity: 0 }, { opacity: 1, offset: 0.42 }, { opacity: 1, offset: 0.5 }, { opacity: 0 }], { duration: 900, easing: 'ease-in-out' });
            veiled = setTimeout(() => paint(beat, set), 410);
        } else paint(beat, set);
        if (breaks && (beat.fx || []).includes('flash') && !lite && !reduced) {
            import('./realmRaidStrikes.js').then((mod) => mod.shatterFx(closed ? null : root, { raid: { season: ctx.season } })).catch(() => {});
        }
        root.querySelectorAll('[data-pip]').forEach((p, k) => { p.classList.toggle('is-on', k === i); p.classList.toggle('is-past', k < i); });
        if (sound) {
            if (beat.bed) sound.bed(beat.bed);
            if (beat.sting) sound.sting(beat.sting);
            stopHits();
            if (beat.card?.type === 'strikes') hits = strikeSounds(beat.card);
        }
        if (beat.end) line.querySelector('[data-rc-close]')?.focus({ preventScroll: true });
        timer = setTimeout(() => (beat.end ? close('done') : go(i + 1)), beatMs(beat) + (beat.end ? 9000 : 0));
    };

    const next = () => {
        // Still appearing: the first press shows the whole line, the next one moves on.
        if (performance.now() < wordsEnd) { wordsEnd = 0; line?.classList.add('is-whole'); return; }
        if (script.beats[index]?.end) { close('done'); return; }
        go(index + 1);
    };

    function onKey(event) {
        if (event.key === 'Escape') { event.preventDefault(); event.stopPropagation(); close('skipped'); return; }
        if ((event.key === ' ' || event.key === 'Enter' || event.key === 'ArrowRight') && !event.target?.closest?.('button')) {
            event.preventDefault();
            event.stopPropagation();
            if (root.classList.contains('is-waiting')) begin();
            else next();
        }
    }
    document.addEventListener('keydown', onKey, true);

    root.addEventListener('click', (event) => {
        if (event.target.closest('[data-rc-skip]')) { close('skipped'); return; }
        if (event.target.closest('[data-rc-close]')) { close('done'); return; }
        if (event.target.closest('[data-rc-begin]') || root.classList.contains('is-waiting')) { begin(); return; }
        if (event.target.closest('.rc-film')) next();
    });

    // Without a tap yet, the browser keeps sound asleep: the film waits on its title, one tap away.
    let begun = false;
    function begin() {
        if (begun) return;
        begun = true;
        root.classList.remove('is-waiting');
        const gate = root.querySelector('.rc-gate');
        if (gate) fadeOut(gate, 400);
        sound?.resume();
        go(0);
    }
    // The words need their real typeface before they can be measured.
    const prepare = async () => {
        // The dark comes down first; under it the app rests and the pictures are painted.
        await new Promise((r) => { requestAnimationFrame(() => { root.classList.add('is-open'); setTimeout(r, reduced ? 0 : 340); }); setTimeout(r, 700); });
        if (closed) return;
        document.documentElement.classList.add('is-raid-film', 'is-raid-story');
        const cues = new Set(script.beats.flatMap((b) => b.fx || []));
        await Promise.race([
            Promise.all([
                picturesReady(root.querySelector('.rc-cards'), 2500),
                document.fonts?.ready,
                cues.has('shatter') && !lite ? import('./realmRaidStrikes.js') : null,
                bakeFilm(place, { season: ctx.season.id, lite, dark: script.kind === 'herald', cracksComing: cues.has('crack2') ? 3 : cues.has('crack1') ? 1 : 0 })
            ]),
            new Promise((r) => setTimeout(r, CURTAIN_MS))
        ]).catch(() => {});
        if (closed) return;
        findLayers();
        fitAll();
        shot(script.beats[0], 0);
        // The whole picture is shown once behind the curtain, so the graphics card has met every piece of it.
        film.classList.add('is-set');
        await new Promise((r) => setTimeout(r, lite ? 450 : 320));
        if (closed) return;
        opened = true;
        film.classList.add('is-up');
        fadeOut(root.querySelector('.rc-curtain'), reduced ? 400 : 1000);
    };
    const needsTap = sound && !sound.running && !(navigator.userActivation?.hasBeenActive && sound.ctx.state === 'running');
    const ready = prepare();
    if (needsTap) {
        Promise.all([ready, Promise.race([sound.resume(), new Promise((r) => setTimeout(r, 350))])]).then(() => {
            if (begun || closed) return;
            if (sound.running) { begin(); return; }
            root.classList.add('is-waiting');
            film.insertAdjacentHTML('beforeend', `<button type="button" class="rc-gate" data-rc-begin>
                <span class="rc-gate__emoji" aria-hidden="true">${esc(ctx.season.emoji)}</span>
                <small>Realm Raid</small><b>${esc(ctx.season.name)}</b>
                <span class="rc-gate__play"><i class="fas fa-play" aria-hidden="true"></i> Tap to begin</span>
            </button>`);
            root.querySelector('.rc-gate')?.focus({ preventScroll: true });
        });
    } else {
        ready.then(() => setTimeout(begin, 420));
    }

    current = { root, close };
    return done;
}

export function isRaidCutscenePlaying() {
    return Boolean(current);
}

export function closeRaidCutscene() {
    current?.close('skipped');
}
