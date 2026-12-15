// ui/modals/raidCutscene.js — the Realm Raid cutscene player: a short letterboxed film over any
// screen (the projector included). The words and the order of the shots come from
// features/raidCutsceneCore.mjs#cutsceneScript; the director (features/raidCutscenes.js) decides
// when a class sees one. Loaded only when a film plays.
//
// Kept light for school laptops: one world of the Raid Hall's own drawings (sky, place, Eldhorn,
// shield, the class's band) moved by a camera that only changes transform and opacity; one-off
// effects instead of loops; captions outside the world so text stays sharp. The music is
// pre-recorded (assets/raid/cutscene/*.mp3, tools/raid-cutscene-music) and played with plain Web
// Audio: no synths run while a film plays. `lite` (weak devices) and reduced motion cut between
// shots instead of gliding and drop the particles, the shake and the flashes.
import '../../styles/realm_raid.css';
import '../../styles/raid_cutscene.css';
import { detectLowPowerTier } from '../../utils/devicePerformance.mjs';
import { isCeremonyMuted } from '../../audio.js';
import { bossSvg, bossFrontSvg, crackSvg } from '../../features/realmRaidArt.mjs';
import { heroSpriteSvg } from '../../features/realmRaidParty.mjs';
import { heroStandeeHtml, heroPicHtml } from '../../features/realmRaidHeroes.mjs';
import { skyHtml, stageHtml, esc } from './realmRaidView.mjs';
import { sceneHtml } from '../../features/realmRaidScene.mjs';
import { GOLD_COIN_HTML } from '../../utils/goldCoin.js';

const HOST_ID = 'raid-cutscene';
const MUSIC_KEY = 'gcq.raid.music';
const AUDIO_BASE = 'assets/raid/cutscene/';
/** Persistent cues: once a beat sets one, it stays for the rest of the film. */
const PERSIST = ['arrive', 'silhouette', 'shards', 'focus', 'march', 'crack1', 'crack2', 'shatter', 'bow', 'crown', 'cheer', 'leave'];
/** One-off cues: played again each time a beat asks. */
const KICKS = { flash: 700, shake: 520, clash: 1300 };
/** Where the camera looks: the world point at the centre of the screen and the zoom. */
const SHOTS = {
    sky: [800, 330, 1.3],
    far: [960, 470, 1.04],
    wide: [800, 520, 1],
    guardian: [1150, 470, 1.8],
    shield: [1150, 650, 1.55],
    shard: [1150, 660, 1.95],
    party: [560, 640, 1.42],
    clash: [820, 530, 1.05],
    farewell: [1050, 460, 1.15]
};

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

/**
 * Where the band's heroes stand (inside .rc-band__heroes, 430 x 300; all left of the cards): the class's top hero in front,
 * the next two beside and a step back, two more behind (like the Raid Hall's band).
 */
const BAND_SLOTS = [
    { x: 120, h: 232, y: 0, z: 5 },
    { x: 40, h: 192, y: 14, z: 4 },
    { x: 228, h: 192, y: 14, z: 4 },
    { x: -14, h: 158, y: 30, z: 3 },
    { x: 296, h: 158, y: 30, z: 3 }
];
function bandHtml(cls) {
    const front = (cls.front || []).slice(0, BAND_SLOTS.length);
    const art = cls.band?.[0] || { color: '#fbbf24', deep: '#92400e' };
    // The students' own avatars, each with their hero class's tool (never a drawn body). Before the
    // roster loads (or in a class with no students yet), the class's hero-class sprites stand in.
    const heroes = front.length
        ? front.map((h, k) => {
            const slot = BAND_SLOTS[k];
            return `<span class="rc-band__hero rc-band__hero--av rc-band__hero--${k}" style="--k:${k};--x:${slot.x}px;--h:${slot.h}px;--y:${slot.y}px;z-index:${slot.z}">${heroStandeeHtml(h)}<span class="rc-band__tag">${esc(h.name)}</span></span>`;
        }).join('')
        : (cls.band || []).slice(0, 3).map((b, k) => `<span class="rc-band__hero rc-band__hero--${k}" style="--k:${k};--art:${b.color};--art-deep:${b.deep}">${heroSpriteSvg(b)}</span>`).reverse().join('');
    return `<div class="rc-band${front.length ? ' rc-band--av' : ''}" style="--art:${art.color};--art-deep:${art.deep}">
        <span class="rc-band__spot" aria-hidden="true"></span>
        <span class="rc-band__flag" aria-hidden="true"><b>${esc(cls.logo)}</b></span>
        <div class="rc-band__heroes">${heroes}</div>
        <span class="rc-band__name">${esc(cls.name)}</span>
    </div>`;
}

function worldHtml(script, ctx, { lite }) {
    const season = ctx.season;
    const kinds = script.kind;
    const ending = kinds === 'victory' || kinds === 'legendary' || kinds === 'held';
    const crown = kinds === 'legendary';
    const startMood = kinds === 'held' ? 'bow' : ending ? 'strain' : (ctx.school.mood || 'proud');
    const rows = [{ classId: '__all', share: 1, pct: 0 }];
    // The shield shows every class's shard, lit as far as that class has filled it.
    const shardRows = ctx.shardRows?.length ? ctx.shardRows : rows;
    const guardians = `<div class="rr-stage__guardian rc-g rc-g--before">${bossSvg(season.id, { mood: startMood, id: 'rcg1', title: season.title })}</div>
        ${ending ? `<div class="rr-stage__guardian rc-g rc-g--after">${bossSvg(season.id, { mood: 'bow', crown, id: 'rcg2', title: season.title, hands: false })}</div>` : ''}`;
    const fronts = `<div class="rr-stage__front rc-g rc-g--before">${bossFrontSvg(season.id, { id: 'rcgf', mood: startMood })}</div>`;
    return `<div class="rc-cam" data-shot="wide">
        ${skyHtml(season.id, { lite })}
        ${sceneHtml(season.id, { id: 'rcscene', lite })}
        <div class="rc-stagewrap">
            <div class="rr-stage rc-stage">
                ${stageHtml(season, {
                    rows: shardRows,
                    pct: ctx.school.pct,
                    broken: false,
                    focusId: ctx.cls.id,
                    prefix: 'rc',
                    lite,
                    guardians,
                    fronts,
                    ...(ctx.phase === 'herald' ? { coreBig: String(ctx.daysToStart), coreCap: ctx.daysToStart === 1 ? 'day' : 'days' } : {}),
                    extra: `<div class="rc-cracks">${crackSvg()}</div><span class="rc-shardglow" aria-hidden="true"></span>`
                })}
            </div>
            ${lite ? '' : `<div class="rc-burst" aria-hidden="true">${Array.from({ length: 14 }, (_, i) => `<i style="--a:${i * 25.7}deg;--i:${i}"></i>`).join('')}</div>`}
        </div>
        ${bandHtml(ctx.cls)}
    </div>`;
}

function hostHtml(script, ctx, { lite }) {
    const pips = script.beats.map((_, i) => `<i data-pip="${i}"></i>`).join('');
    return `<div class="rc-film rr-hall--${esc(ctx.season.id)} rc-tier--${esc(ctx.tier)}">
        <div class="rc-world"><div class="rc-shake">${worldHtml(script, ctx, { lite })}</div></div>
        <span class="rc-flash" aria-hidden="true"></span>
        <span class="rc-veil" aria-hidden="true"></span>
        <div class="rc-bar rc-bar--top" aria-hidden="true"></div>
        <div class="rc-bar rc-bar--bottom" aria-hidden="true"></div>
        <div class="rc-cards" aria-live="polite"></div>
        <div class="rc-sub" aria-live="polite">
            <span class="rc-sub__who"></span>
            <p class="rc-sub__text"></p>
            <div class="rc-sub__end"></div>
        </div>
        <div class="rc-ui">
            <span class="rc-pips" aria-hidden="true">${pips}</span>
            <button type="button" class="rc-skip" data-rc-skip>Skip <i class="fas fa-forward" aria-hidden="true"></i></button>
        </div>
        <button type="button" class="rc-next" data-rc-next aria-label="Next"></button>
    </div>`;
}

const WHO = {
    narrator: () => '<b class="rc-who__icon">✦</b><span>Realm Raid</span>',
    guardian: (ctx) => `<b class="rc-who__icon">${esc(ctx.season.emoji)}</b><span>${esc(ctx.season.guardian)}</span>`,
    class: (ctx) => `<b class="rc-who__icon">${esc(ctx.cls.logo)}</b><span>${esc(ctx.cls.name)}</span>`
};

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
 * the raid's classes for the shield). Resolves with 'done', 'skipped' or 'hall' when it closes.
 */
export function playRaidCutscene(script, ctx, { lite: forceLite = null, onOpenHall = null } = {}) {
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
    const cam = root.querySelector('.rc-cam');
    const cards = root.querySelector('.rc-cards');
    const who = root.querySelector('.rc-sub__who');
    const text = root.querySelector('.rc-sub__text');
    const endBox = root.querySelector('.rc-sub__end');
    const sound = createSound(ctx.season.id, script);
    let index = -1;
    let timer = 0;
    let typing = 0;
    let closed = false;
    let hits = [];
    let resolve;
    // Each hero's tile on the strikes card lands with its own little strike (timed to the card's
    // CSS steps; an ultimate rings higher). Scheduled on the audio clock, stopped on the next beat.
    const strikeSounds = (card) => {
        const list = card.heroes || [];
        const step = strikeStep(list.length) / 1000;
        const t0 = sound.ctx.currentTime + 0.25;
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

    const fit = () => {
        const k = Math.max(window.innerWidth / 1600, window.innerHeight / 900);
        world.style.setProperty('--k', k.toFixed(4));
    };
    fit();
    window.addEventListener('resize', fit);

    const kick = (cls, ms) => {
        if (lite && cls !== 'clash') return;
        film.classList.remove(`kick-${cls}`);
        void film.offsetWidth;
        film.classList.add(`kick-${cls}`);
        setTimeout(() => film.classList.remove(`kick-${cls}`), ms);
    };

    const shot = (name) => {
        let [x, y, z] = SHOTS[name] || SHOTS.wide;
        // A tall screen (a phone) sees a narrow slice of the place: keep the subject in it.
        const tall = window.innerWidth / window.innerHeight < 1.05;
        if (tall && (name === 'wide' || name === 'clash' || name === 'far' || name === 'sky' || name === 'farewell')) { x = 1120; z = Math.max(z, 1.1); }
        if (tall && name === 'party') { x = 420; z = 1.25; }
        cam.dataset.shot = name;
        cam.style.transform = `translate(800px, 450px) scale(${z}) translate(${-x}px, ${-y}px)`;
    };

    const type = (line) => {
        cancelAnimationFrame(typing);
        text.textContent = '';
        if (reduced || lite) { text.textContent = line; return; }
        const started = performance.now();
        const step = () => {
            const n = Math.min(line.length, Math.floor((performance.now() - started) / 28));
            text.textContent = line.slice(0, n);
            if (n < line.length) typing = requestAnimationFrame(step);
            else typing = 0;
        };
        typing = requestAnimationFrame(step);
    };

    const beatMs = (beat) => {
        const words = String(beat.text || '').length;
        let ms = 1900 + words * (ctx.tier === 'young' ? 62 : 52);
        if (beat.card?.type === 'names') ms += Math.min(3000, (beat.card.names?.length || 0) * 90);
        if (beat.card?.type === 'stakes' || beat.card?.type === 'spoils') ms += 1500;
        if (beat.card?.type === 'strikes') {
            const n = beat.card.heroes?.length || 0;
            return Math.min(16000, Math.max(ms, 600 + n * strikeStep(n) + 2600));
        }
        return Math.max(4200, Math.min(15000, ms));
    };

    const close = (how = 'done') => {
        if (closed) return;
        closed = true;
        clearTimeout(timer);
        cancelAnimationFrame(typing);
        stopHits();
        document.removeEventListener('keydown', onKey, true);
        window.removeEventListener('resize', fit);
        sound?.close(how === 'skipped' ? 0.3 : 0.8);
        root.classList.remove('is-open');
        setTimeout(() => root.remove(), 420);
        if (current?.root === root) current = null;
        resolve(how);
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
        PERSIST.forEach((f) => film.classList.toggle(`fx-${f}`, set.has(f)));
        (beat.fx || []).forEach((f) => { if (KICKS[f]) kick(f, KICKS[f]); });
        film.classList.toggle('fx-spot', (beat.fx || []).includes('spot'));
        film.classList.toggle('is-cut', lite || reduced);
        if ((lite || reduced) && i > 0) kick('cut', 360);
        shot(beat.shot);
        root.querySelectorAll('[data-pip]').forEach((p, k) => { p.classList.toggle('is-on', k === i); p.classList.toggle('is-past', k < i); });
        cards.innerHTML = cardHtml(beat.card, ctx);
        who.innerHTML = (WHO[beat.who] || WHO.narrator)(ctx);
        film.dataset.who = beat.who || 'narrator';
        type(beat.text || '');
        if (sound) {
            if (beat.bed) sound.bed(beat.bed);
            if (beat.sting) sound.sting(beat.sting);
            stopHits();
            if (beat.card?.type === 'strikes') hits = strikeSounds(beat.card);
        }
        endBox.innerHTML = beat.end
            ? `${onOpenHall ? '<button type="button" class="rc-cmd rc-cmd--gold" data-rc-hall><span aria-hidden="true">⚔️</span> Open the Raid Hall</button>' : ''}<button type="button" class="rc-cmd" data-rc-close>Continue <i class="fas fa-play" aria-hidden="true"></i></button>`
            : '';
        if (beat.end) endBox.querySelector('[data-rc-close]')?.focus({ preventScroll: true });
        timer = setTimeout(() => (beat.end ? close('done') : go(i + 1)), beatMs(beat) + (beat.end ? 9000 : 0));
    };

    const next = () => {
        if (typing) { cancelAnimationFrame(typing); typing = 0; text.textContent = script.beats[index]?.text || ''; return; }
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
        if (event.target.closest('[data-rc-hall]')) { close('hall'); onOpenHall?.(); return; }
        if (event.target.closest('[data-rc-close]')) { close('done'); return; }
        if (event.target.closest('[data-rc-begin]') || root.classList.contains('is-waiting')) { begin(); return; }
        if (event.target.closest('[data-rc-next], .rc-film')) next();
    });

    // Without a tap yet, the browser keeps sound asleep: the film waits on its title, one tap away.
    let begun = false;
    function begin() {
        if (begun) return;
        begun = true;
        root.classList.remove('is-waiting');
        root.querySelector('.rc-gate')?.remove();
        sound?.resume();
        go(0);
    }
    shot(script.beats[0].shot);
    const needsTap = sound && !sound.running && !(navigator.userActivation?.hasBeenActive && sound.ctx.state === 'running');
    requestAnimationFrame(() => root.classList.add('is-open'));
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
        setTimeout(begin, lite ? 120 : 380);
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
