// features/ceremonyGuildCrown.js — "The Guild of the Month": the Crown Race Chapter that just
// ended, crowned. Four guild banners hang in a row; their places are told from the last one
// up, a drumroll, then the winning banner takes the crown, its champion crest rises and a short
// instrumental of its anthem plays (the chorus, voices taken out). The watching class's
// members of the winning guild are all named.
//
// Used two ways, both loaded on demand with their stylesheet:
//   • inside the Ceremony of the Month (features/ceremony.js runs the steps on its timeline);
//   • on its own over the Guild Hall, once per device, in the first days of a new month
//     (openGuildCrownOverlay).
// Data: guildCrownCore.mjs (pure). Sound effects: ceremonyAudio.js. Particles: ui/ceremonyFx.js.

import '../styles/ceremony_guild_crown.css';
import * as state from '../state.js';
import { db, collection, getDocs } from '../firebase.js';
import { PUBLIC_DATA_PATH } from '../utils/tenant.mjs';
import { GUILDS } from './guilds.js';
import { buildGuildCrown, classHasGuildMembers, guildCrownLine, GUILD_ANTHEM_EXCERPTS } from './guildCrownCore.mjs';
import { getFirstCrownChapter } from './guildScoring.js';

const esc = (value) => String(value ?? '').replace(/[<&>"']/g, (ch) => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;', '"': '&quot;', "'": '&#39;' }[ch]));
const ORDINAL = ['', '1st', '2nd', '3rd', '4th'];

// ─── Data ────────────────────────────────────────────────────────────────────

/** All four guild docs: the live listener's copy when the Guild Hall has it, else one read. */
async function readGuildScores() {
    const cached = state.get('allGuildScores') || {};
    if (Object.keys(cached).length) return cached;
    const snap = await getDocs(collection(db, `${PUBLIC_DATA_PATH}/guild_scores`));
    const all = {};
    snap.docs.forEach((d) => { all[d.id] = { id: d.id, ...d.data() }; });
    return all;
}

/**
 * The crowning for one month ("2026-11" or "m2026_11"). `classId` names the watching class
 * (its members of the winning guild are named); null for the whole school.
 * Resolves null when there is nothing to crown or the class has no guild members.
 */
export async function loadGuildCrown({ monthKey, classId = null } = {}) {
    const students = state.get('allStudents') || [];
    if (classId && !classHasGuildMembers(students, classId)) return null;
    const schoolYearKey = state.getActiveSchoolYearKey();
    const allGuildScores = await readGuildScores();
    return buildGuildCrown({
        allGuildScores,
        students,
        monthKey,
        schoolYearKey,
        firstKey: getFirstCrownChapter(schoolYearKey),
        classId,
    });
}

// ─── Markup ──────────────────────────────────────────────────────────────────

let crownIds = 0;
function crownSvg(cls = 'gcr-crown') {
    const id = `gcr-gold-${++crownIds}`;
    return `<svg class="${cls}" viewBox="0 0 120 84" aria-hidden="true">
        <defs><linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stop-color="#fff7c2"/><stop offset=".45" stop-color="#fbbf24"/><stop offset="1" stop-color="#b45309"/>
        </linearGradient></defs>
        <path d="M12 66 L7 22 L35 43 L60 9 L85 43 L113 22 L108 66 Z" fill="url(#${id})" stroke="#7c3a03" stroke-width="3.5" stroke-linejoin="round"/>
        <rect x="11" y="62" width="98" height="15" rx="5" fill="url(#${id})" stroke="#7c3a03" stroke-width="3.5"/>
        <circle cx="60" cy="9" r="6.5" fill="#fef3c7" stroke="#7c3a03" stroke-width="2.5"/>
        <circle cx="7" cy="22" r="5.5" fill="#fef3c7" stroke="#7c3a03" stroke-width="2.5"/>
        <circle cx="113" cy="22" r="5.5" fill="#fef3c7" stroke="#7c3a03" stroke-width="2.5"/>
        <circle cx="60" cy="69.5" r="5" fill="#dc2626" stroke="#7c3a03" stroke-width="2"/>
        <circle cx="35" cy="69.5" r="3.8" fill="#2563eb" stroke="#7c3a03" stroke-width="1.8"/>
        <circle cx="85" cy="69.5" r="3.8" fill="#059669" stroke="#7c3a03" stroke-width="1.8"/>
        <path d="M22 60 L20 34 M98 60 L100 34" stroke="#fff7c2" stroke-width="3" stroke-linecap="round" opacity=".55"/>
    </svg>`;
}

function guildVars(gid) {
    const g = GUILDS[gid] || {};
    return `--g1:${g.primary || '#6366f1'};--g2:${g.secondary || '#a5b4fc'};--gg:${g.glow || '#c7d2fe'}`;
}

function emblemHtml(gid, cls) {
    const g = GUILDS[gid] || {};
    return g.emblem
        ? `<img class="${cls}" src="${esc(g.emblem)}" alt="" draggable="false" decoding="async">`
        : `<span class="${cls} ${cls}--emoji">${esc(g.emoji || '🛡️')}</span>`;
}

function bannerHtml(row, i, maxPerMember) {
    const fill = maxPerMember > 0 ? Math.max(0.04, Math.min(1, row.perMember / maxPerMember)) : 0;
    const place = row.place ? ORDINAL[row.place] || `#${row.place}` : '—';
    const crowns = row.crowns ? `<span class="gcr-ban__crowns">+${row.crowns}<i class="fas fa-crown" aria-hidden="true"></i></span>` : '';
    return `<li class="gcr-ban" data-guild="${esc(row.guildId)}" data-place="${row.place || 0}" style="${guildVars(row.guildId)};--i:${i};--p:${fill.toFixed(3)}">
        <span class="gcr-ban__rod" aria-hidden="true"><i></i><i></i></span>
        <div class="gcr-ban__cloth">
            <span class="gcr-ban__shine" aria-hidden="true"></span>
            ${crownSvg('gcr-crown gcr-ban__crown')}
            <span class="gcr-ban__seal">${emblemHtml(row.guildId, 'gcr-ban__emblem')}</span>
            <b class="gcr-ban__name">${esc(row.name)}</b>
            <span class="gcr-ban__place" aria-label="Place">${esc(place)}</span>
            <span class="gcr-ban__meter" aria-hidden="true"><span class="gcr-ban__fill"></span></span>
            <span class="gcr-ban__glory">${row.place ? `<b class="gcr-count" data-to="${row.perMember}">0</b> Glory each` : 'No Glory yet'}</span>
            ${crowns}
        </div>
        <span class="gcr-ban__tail" aria-hidden="true"></span>
    </li>`;
}

function championHtml(row, heroes, className) {
    const g = GUILDS[row.guildId] || {};
    const facts = [
        `<span class="gcr-fact gcr-fact--crowns"><i class="fas fa-crown" aria-hidden="true"></i><b>+${row.placeCrowns}</b> Crowns</span>`,
        row.unity ? '<span class="gcr-fact gcr-fact--unity"><i class="fas fa-handshake-angle" aria-hidden="true"></i><b>+1</b> Unity Seal</span>' : '',
        `<span class="gcr-fact gcr-fact--glory"><i class="fas fa-bolt" aria-hidden="true"></i><b>${row.perMember}</b> Glory each</span>`,
        `<span class="gcr-fact gcr-fact--year"><i class="fas fa-flag" aria-hidden="true"></i>Crown Race <b>${row.crownsAfter}</b></span>`,
    ].filter(Boolean).join('');
    const heroChips = heroes.length
        ? `<div class="gcr-heroes">
            <p class="gcr-heroes__label"><i class="fas fa-star" aria-hidden="true"></i> ${esc(className || 'Our class')} in ${esc(g.name || row.name)}</p>
            <ul class="gcr-heroes__list">${heroes.map((h, i) => `<li class="gcr-hero" style="--i:${i}"><b>${esc(h.name)}</b>${h.glory > 0 ? `<small>${h.glory}</small>` : ''}</li>`).join('')}</ul>
        </div>`
        : '';
    return `<div class="gcr-champ" data-guild="${esc(row.guildId)}" style="${guildVars(row.guildId)}">
        <div class="gcr-champ__crest">
            <span class="gcr-champ__halo" aria-hidden="true"></span>
            <span class="gcr-champ__ring" aria-hidden="true"></span>
            ${emblemHtml(row.guildId, 'gcr-champ__emblem')}
            ${crownSvg('gcr-crown gcr-champ__crown')}
        </div>
        <div class="gcr-champ__text">
            <p class="gcr-champ__kicker">Guild of the Month</p>
            <h3 class="gcr-champ__name">${esc(g.name || row.name)}</h3>
            <p class="gcr-champ__motto">“${esc(g.motto || '')}”</p>
            <div class="gcr-champ__facts">${facts}</div>
            ${heroChips}
        </div>
    </div>`;
}

function standingsStripHtml(rows) {
    return `<ol class="gcr-strip" aria-label="Chapter places">${rows.map((row) => `<li class="gcr-strip__item" data-place="${row.place || 0}" style="${guildVars(row.guildId)}">
        <span class="gcr-strip__place">${row.place ? esc(ORDINAL[row.place] || row.place) : '—'}</span>
        ${emblemHtml(row.guildId, 'gcr-strip__emblem')}
        <b>${esc(row.name)}</b>
        ${row.crowns ? `<span class="gcr-strip__crowns">+${row.crowns}<i class="fas fa-crown" aria-hidden="true"></i></span>` : ''}
    </li>`).join('')}</ol>`;
}

/** The scene. `variant` 'night' (arena, Guild Hall) or 'day' (Growth Festival garden). */
export function guildCrownHtml(crown, { className = '', variant = 'night' } = {}) {
    const maxPerMember = Math.max(0, ...crown.rows.map((r) => r.perMember || 0));
    // Banners hang in the guilds' own order so the row gives nothing away.
    const order = ['dragon_flame', 'grizzly_might', 'owl_wisdom', 'phoenix_rising'];
    const banners = order.map((gid) => crown.rows.find((r) => r.guildId === gid)).filter(Boolean);
    const tie = crown.winners.length > 1;
    const winnerRows = crown.winners.map((gid) => crown.rows.find((r) => r.guildId === gid));
    const lead = winnerRows[0];
    return `<div class="gcr gcr--${variant === 'day' ? 'day' : 'night'}${tie ? ' gcr--tie' : ''}" style="${guildVars(lead.guildId)}" data-winners="${crown.winners.length}">
        <span class="gcr__glow" aria-hidden="true"></span>
        <span class="gcr__rays" aria-hidden="true"></span>
        <header class="gcr__head">
            <span class="gcr__kicker"><i class="fas fa-shield-halved" aria-hidden="true"></i> The Crown Race · ${esc(crown.monthName)} Chapter</span>
            <h2 class="gcr__title">The Guild of <span>${esc(crown.monthName)}</span></h2>
            <p class="gcr__sub">The Chapter is sealed. Which banner will wear the crown?</p>
        </header>
        <div class="gcr__body">
            <ol class="gcr__banners">${banners.map((row, i) => bannerHtml(row, i, maxPerMember)).join('')}</ol>
            <section class="gcr__crowned" aria-live="polite">
                ${tie ? '<p class="gcr__cochamps"><i class="fas fa-crown" aria-hidden="true"></i> Co-Champions</p>' : ''}
                <div class="gcr__champs">${winnerRows.map((row) => championHtml(row, crown.classHeroes?.[row.guildId] || [], className)).join('')}</div>
                <div class="gcr__after">
                    <div class="gcr__anthem" aria-hidden="true"><span class="gcr__eq"><i></i><i></i><i></i><i></i><i></i></span><span class="gcr__anthem-label">${esc(winnerRows.map((r) => r.name).join(' & '))} anthem</span></div>
                    ${standingsStripHtml(crown.rows)}
                </div>
            </section>
        </div>
    </div>`;
}

// ─── Anthem excerpt ──────────────────────────────────────────────────────────

let anthemAudio = null;
let anthemFade = 0;
let anthemQueue = [];
let anthemDone = null;

function fadeTo(audio, to, ms, then) {
    cancelAnimationFrame(anthemFade);
    const from = audio.volume;
    const start = performance.now();
    const step = (now) => {
        const t = Math.min(1, (now - start) / Math.max(1, ms));
        try { audio.volume = Math.max(0, Math.min(1, from + (to - from) * t)); } catch (_) { /* gone */ }
        if (t < 1) anthemFade = requestAnimationFrame(step);
        else then?.();
    };
    anthemFade = requestAnimationFrame(step);
}

function playNextExcerpt(volume) {
    const gid = anthemQueue.shift();
    const url = gid && GUILD_ANTHEM_EXCERPTS[gid];
    if (!url) { const done = anthemDone; anthemDone = null; anthemAudio = null; done?.(); return; }
    const audio = new Audio(url);
    anthemAudio = audio;
    audio.preload = 'auto';
    audio.volume = 0;
    audio.addEventListener('ended', () => { if (anthemAudio === audio) playNextExcerpt(volume); }, { once: true });
    audio.addEventListener('error', () => { if (anthemAudio === audio) playNextExcerpt(volume); }, { once: true });
    audio.play().then(() => fadeTo(audio, volume, 900)).catch(() => { if (anthemAudio === audio) playNextExcerpt(volume); });
}

/** Play the winners' anthem excerpts one after another; `onEnd` runs when the last one ends. */
export function playGuildAnthemExcerpt(guildIds = [], { volume = 0.85, onEnd = null } = {}) {
    stopGuildAnthemExcerpt({ fade: 0 });
    anthemQueue = guildIds.filter((gid) => GUILD_ANTHEM_EXCERPTS[gid]);
    anthemDone = onEnd;
    playNextExcerpt(volume);
}

/** Warm the browser cache so the excerpt starts on the crown, not a beat later. */
export function preloadGuildAnthemExcerpt(guildIds = []) {
    guildIds.forEach((gid) => {
        const url = GUILD_ANTHEM_EXCERPTS[gid];
        if (!url) return;
        try { const a = new Audio(); a.preload = 'auto'; a.src = url; } catch (_) { /* no audio */ }
    });
}

export function stopGuildAnthemExcerpt({ fade = 700 } = {}) {
    const audio = anthemAudio;
    anthemQueue = [];
    anthemDone = null;
    anthemAudio = null;
    if (!audio) return;
    const end = () => { try { audio.pause(); audio.src = ''; } catch (_) { /* gone */ } };
    if (fade > 0) fadeTo(audio, 0, fade, end);
    else { cancelAnimationFrame(anthemFade); end(); }
}

// ─── Timeline steps ──────────────────────────────────────────────────────────
// hooks: { fx, sfx(name), drumroll(on, { crash }), herald(text), pointOf(el), muted(), musicOff(), musicBack() }

function countUp(el, to, fast) {
    if (!el) return;
    const target = Number(to) || 0;
    if (fast || target <= 0) { el.textContent = String(target); return; }
    const start = performance.now();
    const decimals = String(target).includes('.') ? 1 : 0;
    const step = (now) => {
        const t = Math.min(1, (now - start) / 1000);
        const eased = 1 - Math.pow(1 - t, 3);
        el.textContent = t < 1 ? (target * eased).toFixed(decimals) : String(target);
        if (t < 1 && el.isConnected) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
}

const PLACE_SFX = { 2: 'medal_silver', 3: 'medal_bronze', 4: 'stamp' };

function tellBanner(box, row, hooks, fast) {
    const el = box.querySelector(`.gcr-ban[data-guild="${row.guildId}"]`);
    if (!el) return;
    el.classList.add('is-told');
    countUp(el.querySelector('.gcr-count'), row.perMember, fast);
    if (fast) return;
    hooks.sfx?.(row.place ? (PLACE_SFX[row.place] || 'stamp') : 'drop');
    if (row.place) {
        const p = hooks.pointOf?.(el.querySelector('.gcr-ban__place'));
        if (p) hooks.fx?.burst(p.x, p.y, { colors: [GUILDS[row.guildId]?.glow || '#fff', '#ffffff'], count: 26, speed: 170 });
    }
}

/** Opening: the banners drop in, then every place but first is told, last place first. */
export function guildCrownRevealSteps(box, crown, hooks = {}) {
    const others = crown.rows.filter((r) => !crown.winners.includes(r.guildId)).reverse();
    const steps = [
        { at: 80, run: (fast) => {
            box.classList.add('is-open');
            if (!fast) { hooks.sfx?.('grand_unfurl'); hooks.fx?.stars?.({ count: 26, colors: ['#fde68a', '#fef3c7', '#ffffff'], duration: 1800 }); }
        } },
    ];
    others.forEach((row, i) => steps.push({ at: 1500 + i * 1250, run: (fast) => tellBanner(box, row, hooks, fast) }));
    steps.push({ at: 1500 + others.length * 1250, run: () => {
        box.classList.add('is-waiting');
        hooks.herald?.(crown.winners.length > 1 ? 'Two banners still wait…' : 'One banner still waits…');
    } });
    return steps;
}

/** The crowning: drumroll, the crown drops on the winner, the champion rises with its anthem. */
export function guildCrownCrownSteps(box, crown, hooks = {}) {
    const winners = crown.rows.filter((r) => crown.winners.includes(r.guildId));
    const colors = winners.flatMap((r) => [GUILDS[r.guildId]?.primary, GUILDS[r.guildId]?.glow]).filter(Boolean).concat(['#fde68a', '#ffffff']);
    return [
        { at: 60, run: (fast) => {
            box.classList.add('is-drumroll');
            hooks.herald?.('');
            hooks.musicOff?.();
            if (!fast) hooks.drumroll?.(true);
        } },
        { at: 2500, run: (fast) => {
            box.classList.remove('is-drumroll');
            box.classList.add('is-won');
            hooks.drumroll?.(false, { crash: !fast });
            winners.forEach((row) => {
                tellBanner(box, row, hooks, true);
                const el = box.querySelector(`.gcr-ban[data-guild="${row.guildId}"]`);
                el?.classList.add('is-winner');
                if (fast || !el) return;
                const p = hooks.pointOf?.(el.querySelector('.gcr-ban__seal'));
                if (p) hooks.fx?.burst(p.x, p.y, { colors, count: 120, speed: 360, ring: true });
            });
            if (!fast) hooks.sfx?.('grand_crown');
        } },
        { at: 3900, run: (fast) => {
            box.classList.add('is-crowned');
            hooks.herald?.(guildCrownLine(crown));
            if (!hooks.muted?.()) {
                box.classList.add('is-singing');
                playGuildAnthemExcerpt(crown.winners, {
                    onEnd: () => { box.classList.remove('is-singing'); hooks.musicBack?.(); },
                });
            } else {
                hooks.musicBack?.();
            }
            if (fast) return;
            hooks.fx?.confetti?.({ count: 140, colors, duration: 2200 });
            hooks.fx?.fireworks?.({ count: 5, colors, spread: 2600 });
        } },
        { at: 4700, run: () => box.classList.add('is-heroes') },
    ];
}

// ─── On its own, over the Guild Hall ─────────────────────────────────────────

const SEEN_KEY = 'gcq.guildCrownSeen';

export function guildCrownSeenKey() {
    try { return localStorage.getItem(SEEN_KEY); } catch (_) { return null; }
}

function markSeen(key) {
    try { localStorage.setItem(SEEN_KEY, key); } catch (_) { /* private mode */ }
}

let overlay = null;

/** Opens the crowning over the Guild Hall. Resolves when it is closed. */
export async function openGuildCrownOverlay(crown, { markKey = crown?.key, className = '' } = {}) {
    if (!crown || overlay) return;
    if (markKey) markSeen(markKey);
    const [{ createCeremonyFx }, audio] = await Promise.all([
        import('../ui/ceremonyFx.js'),
        import('../ceremonyAudio.js'),
    ]);
    audio.prepareCeremonyAudio('guild').catch(() => {});
    preloadGuildAnthemExcerpt(crown.winners);

    const root = document.createElement('div');
    root.className = 'gcr-overlay';
    root.setAttribute('role', 'dialog');
    root.setAttribute('aria-modal', 'true');
    root.setAttribute('aria-label', `The Guild of ${crown.monthName}`);
    root.innerHTML = `
        <div class="gcr-overlay__sky" aria-hidden="true"><i></i><i></i><i></i></div>
        <div class="gcr-overlay__fx" aria-hidden="true"></div>
        <div class="gcr-overlay__bar">
            <button type="button" class="gcr-overlay__btn" data-act="close" aria-label="Close"><i class="fas fa-xmark" aria-hidden="true"></i></button>
            <button type="button" class="gcr-overlay__btn" data-act="sound" aria-label="Sound on or off"><i class="fas fa-volume-high" aria-hidden="true"></i></button>
        </div>
        <div class="gcr-overlay__stage">${guildCrownHtml(crown, { variant: 'night', className })}</div>
        <p class="gcr-overlay__herald" aria-live="polite"></p>
        <div class="gcr-overlay__controls"><button type="button" class="gcr-overlay__action" disabled><span>The banners are hung…</span></button></div>`;
    document.body.appendChild(root);
    overlay = root;
    const fx = createCeremonyFx(root.querySelector('.gcr-overlay__fx'), { className: 'gcr-overlay__canvas' });
    const box = root.querySelector('.gcr');
    const action = root.querySelector('.gcr-overlay__action');
    const herald = root.querySelector('.gcr-overlay__herald');
    const soundBtn = root.querySelector('[data-act="sound"]');
    const paintSound = () => {
        const off = audio.isCeremonyAudioMuted();
        soundBtn.innerHTML = `<i class="fas ${off ? 'fa-volume-xmark' : 'fa-volume-high'}" aria-hidden="true"></i>`;
    };
    paintSound();

    let timers = [];
    let pending = [];
    let onDone = null;
    const run = (steps, done) => {
        pending = steps.map((s) => ({ ...s, done: false }));
        onDone = done;
        timers = pending.map((s) => setTimeout(() => { if (!s.done) { s.done = true; s.run(false); if (pending.every((x) => x.done)) { const d = onDone; onDone = null; d?.(); } } }, s.at));
    };
    const skip = () => {
        if (!pending.some((s) => !s.done)) return false;
        timers.forEach(clearTimeout);
        pending.filter((s) => !s.done).forEach((s) => { s.done = true; s.run(true); });
        const d = onDone; onDone = null; d?.();
        return true;
    };
    const hooks = {
        fx,
        sfx: (name) => audio.playCeremonySfx(name),
        drumroll: (on, { crash = true } = {}) => (on ? audio.startCeremonyDrumroll(2.4) : audio.stopCeremonyDrumroll({ crash })),
        herald: (text) => { herald.textContent = text || ''; herald.classList.toggle('is-on', Boolean(text)); },
        pointOf: (el) => fx.pointOf(el),
        muted: () => audio.isCeremonyAudioMuted(),
    };
    const setAction = (label, handler) => {
        action.querySelector('span').textContent = label;
        action.disabled = !handler;
        action.onclick = () => { if (skip()) return; handler?.(); };
    };

    return new Promise((resolve) => {
        const close = () => {
            if (!overlay) return;
            timers.forEach(clearTimeout);
            stopGuildAnthemExcerpt({ fade: 400 });
            audio.stopCeremonyDrumroll({ crash: false });
            document.removeEventListener('keydown', onKey, true);
            root.classList.add('is-closing');
            setTimeout(() => { fx.destroy?.(); root.remove(); }, 420);
            overlay = null;
            resolve();
        };
        const onKey = (e) => {
            if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); close(); }
            else if ((e.key === ' ' || e.key === 'Enter') && !e.repeat && document.activeElement?.tagName !== 'BUTTON') { e.preventDefault(); action.click(); }
        };
        document.addEventListener('keydown', onKey, true);
        root.querySelector('[data-act="close"]').onclick = close;
        soundBtn.onclick = () => {
            audio.toggleCeremonyAudioMute();
            if (audio.isCeremonyAudioMuted()) { stopGuildAnthemExcerpt({ fade: 200 }); box.classList.remove('is-singing'); }
            paintSound();
        };
        requestAnimationFrame(() => root.classList.add('is-open'));
        run(guildCrownRevealSteps(box, crown, hooks), () => {
            setAction('👑 Crown the Guild of the Month', () => {
                setAction('The drums roll…', null);
                action.onclick = () => skip();
                action.disabled = false;
                run(guildCrownCrownSteps(box, crown, hooks), () => setAction('Close', close));
            });
        });
        setAction('The banners are hung…', null);
        action.disabled = false;
        action.onclick = () => skip();
    });
}

/**
 * The Guild Hall calls this on open: in the first two weeks of a month, a teacher who has not
 * seen last month's crowning on this device sees it once.
 */
export async function maybeCrownLastChapterInHall(now = new Date()) {
    if ((state.get('currentUserRole') || 'teacher') !== 'teacher' || overlay) return false;
    const { hallCrownChapterKey } = await import('./guildCrownCore.mjs');
    const key = hallCrownChapterKey(now, guildCrownSeenKey());
    if (!key) return false;
    const classId = state.get('globalSelectedClassId') || null;
    const crown = await loadGuildCrown({ monthKey: key, classId }).catch(() => null);
    if (!crown) { markSeen(key); return false; }
    const className = classId ? ((state.get('allSchoolClasses') || []).find((c) => c.id === classId)?.name || '') : '';
    await openGuildCrownOverlay(crown, { markKey: key, className });
    return true;
}
