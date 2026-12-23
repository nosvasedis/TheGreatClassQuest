// ui/modals/raidCutscene.js — the Realm Raid film player: a short story over any screen (the
// projector included). The words and the order of the shots come from
// features/raidCutsceneCore.mjs#cutsceneScript; features/raidCutscenes.js plays one only when the
// teacher pressed for it. Loaded only when a film plays.
//
// Kept light for school laptops: the Raid Hall's own painted world, with a camera that moves each layer
// by a different amount (transform and opacity only) and captions outside it, so text stays sharp. The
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

const HOST_ID = 'raid-cutscene';
const MUSIC_KEY = 'gcq.raid.music';
const AUDIO_BASE = 'assets/raid/cutscene/';
/** Persistent cues: once a beat sets one, it stays for the rest of the film. */
const PERSIST = ['arrive', 'silhouette', 'shards', 'focus', 'march', 'crack1', 'crack2', 'shatter', 'bow', 'crown', 'cheer', 'leave'];
/** One-off cues: played again each time a beat asks. */
const KICKS = { flash: 800, shake: 620, clash: 1000 };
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
    return `<div class="rc-film rr-hall--${esc(ctx.season.id)}">
        <div class="rc-world rr-worldbox">${filmWorld(script, ctx, { lite })}</div>
        <canvas class="rr-fx" aria-hidden="true"></canvas>
        <span class="rc-flash" aria-hidden="true"></span>
        <span class="rc-veil" aria-hidden="true"></span>
        <span class="rc-shade" aria-hidden="true"></span>
        ${bandHtml(ctx.cls)}
        <div class="rc-cards"></div>
        <div class="rc-sub" aria-live="polite"></div>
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

/** One caption: who speaks, the words (they light up one by one, already in place), and the last button. */
function lineHtml(beat, ctx) {
    const words = String(beat.text || '').split(/\s+/).filter(Boolean);
    const step = Math.min(60, 2000 / Math.max(1, words.length));
    return `<div class="rc-line rc-line--${esc(beat.who || 'narrator')}" style="--word:${step.toFixed(0)}ms">
        ${beat.who && beat.who !== 'narrator' ? `<span class="rc-sub__who">${(WHO[beat.who] || WHO.narrator)(ctx)}</span>` : ''}
        <p class="rc-sub__text">${words.map((w, i) => `<span style="--w:${i}">${esc(w)}</span>`).join(' ')}</p>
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
    const shield = root.querySelector('.eld-shield');
    const layers = Object.entries(DEPTH).map(([name, depth]) => ({ name, depth, el: root.querySelector(`.eld-place--${name}`) }));
    const pane = shieldPanes(ctx.shardRows || []).find((p) => p.classId === ctx.cls.id);
    const cards = root.querySelector('.rc-cards');
    const sub = root.querySelector('.rc-sub');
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

    const refit = () => { if (index >= 0 && !closed) { fit(); shot(script.beats[index]); } };
    window.addEventListener('resize', refit);

    const kick = (cls, ms) => {
        if (lite) return;
        film.classList.remove(`kick-${cls}`);
        void film.offsetWidth;
        film.classList.add(`kick-${cls}`);
        setTimeout(() => film.classList.remove(`kick-${cls}`), ms);
    };

    /** Room taken at the bottom by the words, and the card made small enough to stand whole above them. */
    let subHeight = 0;
    const fit = () => {
        const h = root.clientHeight || window.innerHeight;
        subHeight = line ? h - line.getBoundingClientRect().top + root.getBoundingClientRect().top : h * 0.2;
        film.style.setProperty('--sub', `${Math.round(subHeight)}px`);
        if (!slot) return;
        slot.style.bottom = `${Math.round(subHeight + h * 0.02)}px`;
        const card = slot.firstElementChild;
        if (!card) return;
        for (const zoom of [1, 0.9, 0.8, 0.72, 0.64, 0.56]) {
            card.style.zoom = zoom;
            // Big titles are taller than their line, which is not the same as being cut off.
            const whole = /--(title|shard)/.test(card.className) || card.scrollHeight <= card.clientHeight + 1;
            if (whole && card.scrollWidth <= card.clientWidth + 1 && card.getBoundingClientRect().height <= slot.clientHeight + 1) break;
        }
    };

    /** Points the camera: Eldhorn on the left when a card needs the right, above it on tall screens. */
    const shot = (beat) => {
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
            const under = subHeight + (slot?.firstElementChild ? slot.firstElementChild.getBoundingClientRect().height + h * 0.04 : 0);
            const room = Math.max(h * 0.2, h - under - top);
            sy = (top + room / 2) / h;
            if (name === 'shard' || name === 'guardian') zoom = Math.min(zoom, 1.25);
            else if (name !== 'sky' && name !== 'far') { fy = 0.5; zoom = Math.min(name === 'clash' ? 0.94 : 0.88, room / (size * 0.94)); }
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
        aim(x, y, zoom, size);
        film.dataset.shot = name;
    };

    /** Moves Eldhorn to x, y at this zoom; the place follows, each layer by its own amount. */
    const aim = (x, y, zoom, size) => {
        const w = root.clientWidth || window.innerWidth;
        const h = root.clientHeight || window.innerHeight;
        stage.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px) scale(${zoom.toFixed(4)})`;
        // How far his middle moved from where he stands.
        const dx = x + (zoom * size) / 2 - size / 2;
        const dy = y + (zoom * size) / 2 - size / 2;
        layers.forEach(({ name: layer, depth, el }) => {
            const k = 1.02 + Math.max(0, zoom - 0.9) * depth * 0.6;
            const clamp = (v, room) => Math.min(0, Math.max(-room, v));
            const px = clamp((w - k * w) / 2 + dx * depth * 0.3, k * w - w);
            const py = layer === 'near' ? Math.max(h - k * h, h - k * h + dy * 0.25) : clamp((h - k * h) / 2 + dy * depth * 0.3, k * h - h);
            el.style.transform = `translate(${px.toFixed(1)}px, ${py.toFixed(1)}px) scale(${k.toFixed(3)})`;
        });
    };

    /** The new words and card take over from the old ones: out softly, then in, each in its own place. */
    const speak = (beat) => {
        [line, slot].forEach((old) => { if (old) fadeOut(old, 260); });
        sub.insertAdjacentHTML('beforeend', lineHtml(beat, ctx));
        line = sub.lastElementChild;
        slot = null;
        if (beat.card) {
            cards.insertAdjacentHTML('beforeend', `<div class="rc-slot rc-slot--${esc(beat.card.type)}${beat.shot === 'sky' ? ' is-centre' : ''}">${cardHtml(beat.card, ctx)}</div>`);
            slot = cards.lastElementChild;
            fadeIn(slot, { delay: CARD_IN, y: reduced ? 0 : 16, ms: 650 });
        }
        const words = line.querySelectorAll('.rc-sub__text span').length;
        if (reduced || lite) { line.classList.add('is-whole'); wordsEnd = 0; }
        else wordsEnd = performance.now() + 300 + Math.min(60 * words, 2000);
        fadeIn(line, { delay: 220, y: 0, ms: 420 });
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
        film.style.setProperty('--glide', `${ms}ms`);
        aim(there.left - (w - size) / 2, there.top - (h * 1.06 - size), there.width / size, size);
    };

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
        // The hall is drawn behind the film first: the screen under it never shows through.
        if (onLeave) await Promise.race([Promise.resolve().then(onLeave).catch(() => {}), new Promise((r) => setTimeout(r, 1800))]);
        // Painting the hall costs a few frames: the camera sets off only after them (timed out in a hidden tab).
        if (onLeave) await new Promise((r) => { setTimeout(r, 400); requestAnimationFrame(() => requestAnimationFrame(() => requestAnimationFrame(r))); });
        root.removeAttribute('id');
        const ms = how === 'skipped' ? 520 : 950;
        settle(ms);
        setTimeout(() => {
            root.classList.remove('is-open');
            setTimeout(() => root.remove(), 620);
        }, reduced ? 0 : ms * 0.45);
        resolve(how);
    };

    /** What the picture shows from this beat on. */
    const paint = (beat, set) => {
        PERSIST.forEach((f) => film.classList.toggle(`fx-${f}`, set.has(f)));
        film.classList.toggle('fx-spot', (beat.fx || []).includes('spot'));
        film.classList.toggle('is-cut', reduced);
        film.dataset.card = beat.card?.type || '';
        shot(beat);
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
        (beat.fx || []).forEach((f) => { if (KICKS[f]) kick(f, KICKS[f]); });
        speak(beat);
        fit();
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
    film.classList.add('is-cut');
    fit();
    shot(script.beats[0]);
    const needsTap = sound && !sound.running && !(navigator.userActivation?.hasBeenActive && sound.ctx.state === 'running');
    // The curtain rises on a picture that is already painted.
    const ready = picturesReady(root, 900).then(() => { if (!closed) root.classList.add('is-open'); });
    if (needsTap) {
        Promise.race([sound.resume(), new Promise((r) => setTimeout(r, 350))]).then(() => {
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
