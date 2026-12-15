// ui/modals/realmRaidCombo.js — the Raid Hall's opening attack (lazy, loaded by ui/modals/realmRaid.js).
//
// When the hall opens, or a class is picked, the chosen class's band steps up and strikes the shield
// with the hero arts its stars earned (features/realmRaidCombo.mjs plans it): each art has its own
// move, projectile, impact and sound. The boss HP bar drains as the strikes land, then the total.
// Before the raid the band gets ready; after it, it celebrates or salutes.
//
// Light on weak laptops: one layer of effects above the hall (outside its markup, so live
// re-renders don't cut a move short), transform and opacity only, Web Animations that clean up
// after themselves. The lite tier keeps the moves, numbers and sounds but no projectiles or sparks;
// reduced motion keeps only the words, numbers and sounds.
import '../../styles/realm_raid_combo.css';
import { comboPlan } from '../../features/realmRaidCombo.mjs';
import { playRaidSfx, hushRaidMusic } from '../../features/realmRaidAudio.js';
import { heroStandeeHtml, heroPicHtml, turnMs, attackCall, bossReaction, paradeGroups, groupMs } from '../../features/realmRaidHeroes.mjs';
import { castMove, bodyMove } from './realmRaidMoves.js';

const MOVE = {
    guardian: 'melee', paladin: 'dash', vanguard: 'melee', nomad: 'dash',
    sage: 'cast', scholar: 'cast', patron: 'cast', artificer: 'throw', adventurer: 'leap'
};

let current = null;

const esc = (v) => String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const fmt = (n) => (Math.round((Number(n) || 0) * 2) / 2).toLocaleString('en-GB', { maximumFractionDigits: 1 });

export function stopRaidCombo() {
    if (!current) return;
    const c = current;
    current = null;
    c.stopped = true;
    c.timers.forEach(clearTimeout);
    c.cleanup.forEach((fn) => { try { fn(); } catch (_) { /* gone */ } });
    c.layer.classList.add('is-leaving');
    setTimeout(() => c.layer.remove(), 300);
}

export function isRaidComboPlaying() {
    return Boolean(current);
}

/**
 * Plays the attack for `classId` over the hall in `host` (the .rr-host element).
 * `view` is the live raid view; `getView` gives the newest one. Options: lite, still (reduced
 * motion), delay (ms before the first move), short (a picked class: fewer moves, quicker).
 * Resolves when it ends or is stopped.
 */
export function playRaidCombo({ host, view, classId, lite = false, still = false, delay = 0, short = false, today = new Date(), battle = null, onSeen = null, mode = 'parade' } = {}) {
    stopRaidCombo();
    if (battle?.turns?.length && host) return playHeroBattle({ host, view, classId, lite, still, delay, battle, onSeen, mode });
    const plan = comboPlan(view, classId, { today, max: short ? 3 : 4 });
    if (!plan || !host) return Promise.resolve('none');
    const layer = document.createElement('div');
    layer.className = `rrc-layer rrc-tier--${plan.tier}${lite ? ' rrc-lite' : ''}${still ? ' rrc-still' : ''}`;
    layer.setAttribute('aria-hidden', 'true');
    document.body.appendChild(layer);
    const c = { layer, timers: [], cleanup: [() => host.classList.remove('rrc-on')], stopped: false };
    current = c;
    const at = (ms, fn) => c.timers.push(setTimeout(() => { if (!c.stopped && host.isConnected) fn(); }, ms));
    const q = (sel) => host.querySelector(sel);
    const unit = () => q(`.rr-unit[data-banner="${CSS.escape(classId)}"]`);
    const fx = !lite && !still;

    return new Promise((resolve) => {
        c.cleanup.push(() => resolve('stopped'));
        const finish = (ms) => at(ms, () => { stopRaidCombo(); resolve('done'); });
        const pace = still ? 900 : lite ? 820 : short ? 1050 : 1250;
        let t = delay;

        // The class's banner: its flag, its call, the source of its stars.
        at(t, () => {
            layer.insertAdjacentHTML('beforeend', `<div class="rrc-banner rrc-banner--${plan.mode}">
                <span class="rrc-banner__flag">${esc(plan.logo)}</span>
                <b>${esc(plan.title)}</b><small>${esc(plan.sub)}</small>
                <span class="rrc-banner__chips"></span></div>`);
            // Over the class card (which steps aside while its class attacks).
            const dock = q('.rr-dock')?.getBoundingClientRect();
            const banner = layer.querySelector('.rrc-banner');
            if (banner && dock?.width) {
                banner.classList.add('is-docked');
                banner.style.left = `${dock.left + dock.width / 2}px`;
                if (dock.height < window.innerHeight * 0.3) {
                    // A slim card (laptops, projectors): the banner stands in its place.
                    host.classList.add('rrc-on');
                    banner.style.bottom = `${Math.max(6, window.innerHeight - dock.bottom + 4)}px`;
                } else {
                    // A tall card (phones): the banner sits on its top edge, the card stays.
                    banner.style.bottom = 'auto';
                    banner.style.top = `${dock.top + 6}px`;
                }
            }
            rally(unit(), plan.mode === 'ready' ? 'rrc-ready' : 'rrc-rally');
            if (plan.mode === 'combo') playRaidSfx('rally', { tier: plan.tier });
        });

        if (plan.mode === 'combo') {
            const hp = hpDrain(host, view, plan);
            c.cleanup.push(() => hp.restore());
            t += short ? 500 : 750;
            plan.moves.forEach((move, i) => {
                const start = t + i * pace;
                at(start, () => strikeMove({ host, layer, unit: unit(), move, fx, still, pace, plan, i, classId }));
                at(start + Math.round(pace * 0.6), () => hp.step(i));
            });
            t += plan.moves.length * pace + 150;
            at(t, () => {
                const banner = layer.querySelector('.rrc-banner');
                banner?.insertAdjacentHTML('beforeend', `<span class="rrc-total">${esc(plan.totalLine)}</span>`);
                banner?.classList.add('is-total');
                rally(unit(), 'rrc-rally');
                if (fx) kick(q('.rr-field'), 'is-cam', 1150);
                playRaidSfx('combo', { big: plan.moves.some((m) => m.big), tier: plan.tier });
                hp.end();
            });
            finish(t + (short ? 1700 : 2300));
            return;
        }

        if (plan.mode === 'ready') {
            at(t + 250, () => { playRaidSfx('ready'); glint(q('.rr-stage__shield')); });
            at(t + 1100, () => rally(unit(), 'rrc-ready'));
            finish(t + 3000);
            return;
        }

        if (plan.mode === 'victory') {
            at(t + 200, () => { playRaidSfx('cheer', { legendary: plan.legendary }); cheer(unit(), 2600); });
            if (fx) [0, 1, 2, 3, 4, 5].forEach((k) => at(t + 250 + k * 330, () => firework(layer, plan.band[k % plan.band.length]?.color || '#fde68a', k)));
            else at(t + 300, () => firework(layer, '#fde68a', 0, true));
            finish(t + 3400);
            return;
        }

        // Held: the band salutes the Guardian, who bows back.
        at(t + 250, () => { playRaidSfx('salute'); rally(unit(), 'rrc-salute'); });
        at(t + 1300, () => kick(q('.rr-stage__guardian'), 'rrc-bow', 1400));
        finish(t + 3000);
    });
}

/** The class's heroes jump or brace once (all of them, or the one in front on phones). */
/** A hero's stars on the plate: ★ per star with ½ for a half (exact, never rounded up); big days as ★ ×n. */
function plateStars(n) {
    const v = Math.round((Number(n) || 0) * 2) / 2;
    if (v > 5) return `★ <small>×${fmt(v)}</small>`;
    return '★'.repeat(Math.floor(v)) + (v % 1 ? '½' : '');
}

function rally(unit, cls) {
    if (!unit) return;
    unit.querySelectorAll('.rr-unit__sprite').forEach((s) => kick(s, cls, 900));
}

function cheer(unit, ms) {
    if (!unit) return;
    unit.querySelectorAll('.rr-unit__sprite').forEach((s) => kick(s, 'rrc-cheer', ms));
}

function kick(el, cls, ms) {
    if (!el) return;
    el.classList.remove(cls);
    void el.offsetWidth;
    el.classList.add(cls);
    clearTimeout(el[`_rrc_${cls}`]);
    el[`_rrc_${cls}`] = setTimeout(() => el.classList.remove(cls), ms);
}

function glint(shield) {
    if (shield) kick(shield, 'rrc-glint', 1200);
}

/** The point at the middle of an element, in the layer's (the viewport's) pixels. */
function mid(el, fx = 0.5, fy = 0.5) {
    const r = el?.getBoundingClientRect();
    if (!r || !r.width) return null;
    return { x: r.left + r.width * fx, y: r.top + r.height * fy, w: r.width, h: r.height };
}

function piece(layer, cls, { x, y, color, text = '' }) {
    const el = document.createElement('span');
    el.className = cls;
    el.style.left = `${x}px`;
    el.style.top = `${y}px`;
    if (color) el.style.setProperty('--art', color);
    if (text) el.textContent = text;
    layer.appendChild(el);
    return el;
}

function fly(el, frames, opts) {
    const anim = el.animate(frames, { fill: 'both', ...opts });
    anim.onfinish = () => el.remove();
    return anim;
}

/** The hit landing: the shard flashes, Eldhorn flinches, the number pops, the art's own burst. */
function impact({ host, layer, to, move, fx, plan, i, classId }) {
    const art = move.art;
    const stage = host.querySelector('.rr-arena');
    stage?.classList.remove('is-struck');
    void stage?.offsetWidth;
    stage?.classList.add('is-struck');
    const shard = host.querySelector(`[data-shard="${CSS.escape(classId)}"]`);
    if (shard) kick(shard, 'is-hit', 600);
    if (fx) {
        if (move.big) {
            const flash = host.querySelector('.rr-flash');
            if (flash) { flash.classList.remove('is-on'); void flash.offsetWidth; flash.classList.add('is-on'); }
            kick(host.querySelector('.rr-field'), 'is-shake', 420);
        }
        burst(layer, to, art, move.big);
    } else if (to) {
        piece(layer, 'rrc-ring rrc-ring--lite', { ...to, color: art.color });
    }
    if (to) {
        const side = i % 2 ? 1 : -1;
        const num = piece(layer, `rrc-num${move.big ? ' is-big' : ''}`, { x: to.x + side * Math.max(70, to.w * 0.55), y: to.y - Math.max(40, to.h * 0.3), color: art.deep });
        num.innerHTML = `<i>${esc(art.icon)}</i>${fmt(move.stars)}${move.big ? `<small>${esc({ young: 'WOW!', mid: 'Super!', senior: 'Critical!' }[plan.tier])}</small>` : ''}`;
        setTimeout(() => num.remove(), 1500);
    }
    playRaidSfx('art', { sprite: art.sprite, step: 'hit', big: move.big });
}

/** Each art's own burst on the shield. */
function burst(layer, to, art, big) {
    if (!to) return;
    const ring = piece(layer, `rrc-ring rrc-ring--${art.sprite}`, { ...to, color: art.color });
    setTimeout(() => ring.remove(), 700);
    const n = big ? 12 : 8;
    const glyph = { guardian: '✚', sage: '✦', paladin: '✦', artificer: '✱', scholar: '◆', vanguard: '✦', nomad: '❯', patron: '♥', adventurer: '★' }[art.sprite] || '✦';
    const box = piece(layer, 'rrc-sparks', { ...to, color: art.color });
    for (let k = 0; k < n; k++) {
        const s = document.createElement('i');
        s.textContent = glyph;
        s.style.setProperty('--a', `${Math.round((360 / n) * k + (k % 2) * 9)}deg`);
        s.style.setProperty('--r', `${(big ? 6.5 : 4.8) + (k % 3) * 0.9}rem`);
        box.appendChild(s);
    }
    setTimeout(() => box.remove(), 950);
    if (art.sprite === 'paladin' || art.sprite === 'vanguard') {
        // Sword arcs across the shield: a cross for Battle Bond, four for the Four Arts.
        const angles = art.sprite === 'paladin' ? [-35, 35] : [-60, -20, 20, 60];
        angles.forEach((a, k) => {
            const arc = piece(layer, 'rrc-slash', { ...to, color: art.color });
            arc.style.setProperty('--rot', `${a}deg`);
            arc.style.animationDelay = `${k * 70}ms`;
            setTimeout(() => arc.remove(), 700 + k * 70);
        });
    }
}

/** One art: the hero steps out, the art flies, the hit lands. */
function strikeMove({ host, layer, unit, move, fx, still, pace, plan, i, classId }) {
    const art = move.art;
    const sprites = unit ? [...unit.querySelectorAll('.rr-unit__sprite')].filter((h) => h.getClientRects().length && getComputedStyle(h).display !== 'none') : [];
    const striker = move.finale ? null : (sprites.find((h) => h.dataset.sprite === art.sprite) || sprites.find((h) => h.classList.contains('rr-unit__sprite--0')) || sprites[0]);
    const kind = move.finale ? 'leap' : (MOVE[art.sprite] || 'melee');
    // The move's name, with its stars, in the banner.
    const chips = layer.querySelector('.rrc-banner__chips');
    if (chips) {
        const chip = document.createElement('span');
        chip.className = 'rrc-chip';
        chip.style.setProperty('--art', art.color);
        chip.style.setProperty('--art-deep', art.deep);
        chip.innerHTML = `<i>${esc(art.icon)}</i>${esc(move.label || art.art)} <b>${fmt(move.stars)}</b>`;
        chips.appendChild(chip);
    }
    if (move.finale) sprites.forEach((s) => kick(s, 'rrc-leap', 900));
    else if (striker) {
        striker.style.setProperty('--strike', art.color);
        kick(striker, 'is-striker', pace);
        kick(striker, `rrc-${kind}`, pace);
    }
    if (fx) {
        const aura = unit?.querySelector('.rr-unit__aura');
        if (aura) {
            aura.style.setProperty('--strike', art.color);
            kick(aura, 'rrc-surge', Math.round(pace * 0.75));
        }
    }
    playRaidSfx('art', { sprite: art.sprite, step: 'cast' });
    const aim = () => mid(host.querySelector(`[data-shard="${CSS.escape(classId)}"]`)) || mid(host.querySelector('.rr-stage__shield'));
    const to = aim();
    const from = mid(striker || sprites[0] || unit, 0.7, 0.4);
    const travel = still ? 0 : Math.round(pace * 0.42);
    const lead = still ? 150 : Math.round(pace * 0.2);
    if (fx && from && to) projectile(layer, art, from, to, { delay: lead, travel, finale: move.finale, big: move.big });
    if (!still && from && to && !fx) {
        // Lite: one plain orb, no trail.
        const orb = piece(layer, 'rrc-orb', { ...from, color: art.color, text: art.icon });
        fly(orb, [{ transform: 'translate(-50%,-50%) scale(.6)', opacity: 0 }, { transform: 'translate(-50%,-50%) scale(1)', opacity: 1, offset: 0.2 }, { transform: `translate(calc(-50% + ${to.x - from.x}px), calc(-50% + ${to.y - from.y}px)) scale(.9)`, opacity: 1 }], { duration: travel, delay: lead, easing: 'ease-in' });
    }
    setTimeout(() => {
        if (!host.isConnected || !layer.isConnected) return;
        impact({ host, layer, to: aim(), move, fx, plan, i, classId });
    }, lead + travel);
}

/** The art's projectile, from the striker to the shield. */
function projectile(layer, art, from, to, { delay, travel, finale, big }) {
    const dx = to.x - from.x;
    const dy = to.y - from.y;
    const sprite = finale ? 'adventurer' : art.sprite;
    const move = (el, arc = -60, spin = 0, scale = 1) => fly(el, [
        { transform: 'translate(-50%,-50%) scale(.3)', opacity: 0 },
        { transform: `translate(-50%,-50%) scale(${1.2 * scale})`, opacity: 1, offset: 0.15 },
        { transform: `translate(calc(-50% + ${dx * 0.5}px), calc(-50% + ${dy * 0.5 + arc}px)) scale(${1.1 * scale}) rotate(${spin / 2}deg)`, opacity: 1, offset: 0.55 },
        { transform: `translate(calc(-50% + ${dx}px), calc(-50% + ${dy}px)) scale(${0.9 * scale}) rotate(${spin}deg)`, opacity: 1 }
    ], { duration: travel, delay, easing: 'cubic-bezier(.45,0,.6,1)' });

    if (sprite === 'guardian') {
        // A wall of green light rolls along the ground and slams into the shield.
        const wave = piece(layer, 'rrc-wave', { ...from, color: art.color });
        fly(wave, [
            { transform: 'translate(-50%,-50%) scale(.4,.6)', opacity: 0 },
            { transform: 'translate(-50%,-50%) scale(1,1)', opacity: 1, offset: 0.2 },
            { transform: `translate(calc(-50% + ${dx}px), calc(-50% + ${dy}px)) scale(1.5,1.3)`, opacity: 0.9 }
        ], { duration: travel, delay, easing: 'cubic-bezier(.5,0,.8,1)' });
        move(piece(layer, 'rrc-orb rrc-orb--big', { ...from, color: art.color, text: art.icon }), -20, 0, 1.2);
    } else if (sprite === 'sage') {
        [0, 1, 2].forEach((k) => move(piece(layer, 'rrc-orb rrc-orb--glow', { ...from, color: art.color, text: k === 1 ? art.icon : '' }), [-140, -60, 30][k], 0, k === 1 ? 1 : 0.7));
    } else if (sprite === 'artificer') {
        [0, 1].forEach((k) => {
            const gear = piece(layer, 'rrc-orb', { ...from, color: art.color, text: '⚙️' });
            fly(gear, [
                { transform: 'translate(-50%,-50%) scale(.3) rotate(0)', opacity: 0 },
                { transform: `translate(calc(-50% + ${dx * 0.5}px), calc(-50% + ${dy * 0.5 - 110 + k * 70}px)) scale(1.2) rotate(360deg)`, opacity: 1, offset: 0.5 },
                { transform: `translate(calc(-50% + ${dx}px), calc(-50% + ${dy}px)) scale(1) rotate(720deg)`, opacity: 1 }
            ], { duration: travel, delay: delay + k * 90, easing: 'ease-in' });
        });
    } else if (sprite === 'scholar') {
        // A beam of cyan light, with runes riding it.
        const len = Math.hypot(dx, dy);
        const beam = piece(layer, 'rrc-beam', { ...from, color: art.color });
        beam.style.width = `${len}px`;
        beam.style.setProperty('--rot', `${Math.atan2(dy, dx)}rad`);
        fly(beam, [
            { transform: `rotate(${Math.atan2(dy, dx)}rad) scaleX(0)`, opacity: 1 },
            { transform: `rotate(${Math.atan2(dy, dx)}rad) scaleX(1)`, opacity: 1, offset: 0.7 },
            { transform: `rotate(${Math.atan2(dy, dx)}rad) scaleX(1)`, opacity: 0 }
        ], { duration: travel + 260, delay, easing: 'cubic-bezier(.2,.8,.3,1)' });
        ['A', 'B', 'C'].forEach((ch, k) => {
            const rune = piece(layer, 'rrc-rune', { ...from, color: art.color, text: ch });
            fly(rune, [
                { transform: 'translate(-50%,-50%) scale(.4)', opacity: 0 },
                { transform: `translate(calc(-50% + ${dx}px), calc(-50% + ${dy - 20 + k * 20}px)) scale(1.1)`, opacity: 1 }
            ], { duration: travel, delay: delay + k * 70, easing: 'ease-in' });
        });
    } else if (sprite === 'patron') {
        [0, 1, 2].forEach((k) => {
            const heart = piece(layer, 'rrc-orb rrc-orb--heart', { ...from, color: art.color, text: '💖' });
            fly(heart, [
                { transform: 'translate(-50%,-50%) scale(.3)', opacity: 0 },
                { transform: `translate(calc(-50% + ${-20 + k * 20}px), calc(-50% - 90px)) scale(1)`, opacity: 1, offset: 0.4 },
                { transform: `translate(calc(-50% + ${dx}px), calc(-50% + ${dy - 30 + k * 30}px)) scale(.9)`, opacity: 1 }
            ], { duration: travel, delay: delay + k * 80, easing: 'cubic-bezier(.4,0,.7,1)' });
        });
    } else if (sprite === 'nomad' || sprite === 'paladin') {
        // A dash: streaks of wind (Nomad) or blue light (Paladin) race to the shield.
        [0, 1, 2].forEach((k) => {
            const streak = piece(layer, 'rrc-streak', { x: from.x, y: from.y - 24 + k * 24, color: art.color });
            fly(streak, [
                { transform: 'translate(0,-50%) scaleX(.2)', opacity: 0 },
                { transform: `translate(${dx * 0.4}px,-50%) scaleX(1)`, opacity: 1, offset: 0.4 },
                { transform: `translate(${dx}px, calc(-50% + ${dy}px)) scaleX(.3)`, opacity: 0 }
            ], { duration: travel, delay: delay + k * 50, easing: 'ease-in' });
        });
    } else if (sprite === 'vanguard') {
        // The Four Arts: four blades, one from each side.
        [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([sx, sy], k) => {
            const blade = piece(layer, 'rrc-orb', { x: to.x + sx * 160, y: to.y + sy * 120, color: art.color, text: '⚜️' });
            fly(blade, [
                { transform: 'translate(-50%,-50%) scale(.4)', opacity: 0 },
                { transform: 'translate(-50%,-50%) scale(1.1)', opacity: 1, offset: 0.35 },
                { transform: `translate(calc(-50% + ${-sx * 160}px), calc(-50% + ${-sy * 120}px)) scale(.8) rotate(${sx * 180}deg)`, opacity: 1 }
            ], { duration: Math.round(travel * 0.8), delay: delay + 120 + k * 60, easing: 'ease-in' });
        });
    } else {
        // Star Strike (and the finale): shooting stars fall out of the sky.
        const n = finale || big ? 5 : 3;
        for (let k = 0; k < n; k++) {
            const sx = to.x - 260 - k * 40;
            const sy = Math.max(10, to.y - 360 + k * 18);
            const star = piece(layer, 'rrc-orb rrc-orb--star', { x: sx, y: sy, color: art.color, text: '⭐' });
            fly(star, [
                { transform: 'translate(-50%,-50%) scale(.4) rotate(0)', opacity: 0 },
                { transform: 'translate(-50%,-50%) scale(1)', opacity: 1, offset: 0.15 },
                { transform: `translate(calc(-50% + ${to.x - sx + (k - n / 2) * 14}px), calc(-50% + ${to.y - sy}px)) scale(.9) rotate(240deg)`, opacity: 1 }
            ], { duration: travel, delay: delay + k * 70, easing: 'cubic-bezier(.5,0,.9,.6)' });
        }
    }
}

/** A firework of the band's colours over the field (victory). */
function firework(layer, color, k, lite = false) {
    const x = window.innerWidth * (0.2 + ((k * 37) % 60) / 100);
    const y = window.innerHeight * (0.18 + ((k * 23) % 30) / 100);
    const box = piece(layer, 'rrc-sparks rrc-sparks--fw', { x, y, color });
    const n = lite ? 8 : 14;
    for (let i = 0; i < n; i++) {
        const s = document.createElement('i');
        s.textContent = '✦';
        s.style.setProperty('--a', `${Math.round((360 / n) * i)}deg`);
        s.style.setProperty('--r', `${6 + (i % 3)}rem`);
        box.appendChild(s);
    }
    setTimeout(() => box.remove(), 1300);
}

/**
 * The replay's own bar: a bright segment of this class's stars laid on the end of the live bar,
 * which drains with each strike. The live bar itself is never touched, so stars that arrive during a
 * replay move it as usual (the replay segment just follows its end), and a stop removes the segment.
 */
function hpDrain(host, view, plan) {
    const status = view.status || {};
    const hp = Number(status.hp) || 0;
    const noop = { step() {}, end() {}, restore() {} };
    if (!hp || status.broken || !(plan.total > 0)) return noop;
    let left = plan.total;
    const draw = (instant = false) => host.querySelectorAll('.rr-hp__track').forEach((track) => {
        let seg = track.querySelector('.rrc-hp-replay');
        let fresh = instant;
        if (!seg) {
            seg = document.createElement('span');
            seg.className = 'rrc-hp-replay';
            seg.setAttribute('aria-hidden', 'true');
            track.appendChild(seg);
            fresh = true;
        }
        const live = Math.max(0, Math.min(1, parseFloat(track.querySelector('.rr-hp__fill')?.style.getPropertyValue('--p')) || 0));
        const share = Math.max(0, Math.min(1 - live, left / hp));
        if (fresh) seg.style.transition = 'none';
        seg.style.setProperty('--a', live.toFixed(4));
        seg.style.setProperty('--r', share.toFixed(4));
        if (fresh) { void seg.offsetWidth; seg.style.transition = ''; }
    });
    draw(true);
    // Follows the live bar between strikes too (new stars, a re-render of the hall).
    const follow = setInterval(() => { if (host.isConnected) draw(); }, 400);
    return {
        step(i) { left = Math.max(0, left - (plan.moves[i]?.stars || 0)); draw(); },
        end() { left = 0; draw(); },
        restore() {
            clearInterval(follow);
            host.querySelectorAll('.rrc-hp-replay').forEach((seg) => seg.remove());
        }
    };
}


// ─── The hero battle ─────────────────────────────────────────────────────────
// Each hero who earned stars that day steps out of the class to the front and attacks the shield
// with their own class's move: three attacks per hero class by the day's stars, and an ultimate for
// more than 3. Eldhorn reacts to every hit.
//
// Two ways to watch:
// - 'parade' (the hall opens, a class is picked): made for the projector. A big class marches in
//   twos, threes or fours (about 15-20 s for a whole class); then the class strikes together: the
//   light gathers, the music holds its breath, and the shield cracks as the bar drops.
// - 'full' (the ⚔️ button): every hero has their own turn; the bar drops with each hit.
// The hero's name, move and stars sit in one fixed card under the top bar (never over the boss bar).
// Skip ends at once: every effect is cut, the real bar comes back and the total shows.

function playHeroBattle({ host, view, classId, lite, still, delay, battle, onSeen, mode = 'parade' }) {
    const layer = document.createElement('div');
    layer.className = `rrc-layer rrb-layer rrc-tier--${battle.tier}${lite ? ' rrc-lite' : ''}${still ? ' rrc-still' : ''}`;
    layer.setAttribute('aria-hidden', 'true');
    document.body.appendChild(layer);
    const c = { layer, timers: [], cleanup: [], stopped: false, speed: 1, skip: false, wake: new Set(), anims: new Set(), turnNo: 0, bubble: null };
    current = c;
    const fx = !lite && !still;
    const turns = battle.turns;
    const parade = mode !== 'full';
    const groups = parade ? paradeGroups(turns) : turns.map((t) => [t]);
    const solo = groups.every((g) => g.length === 1);
    const total = turns.reduce((sum, t) => sum + t.stars, 0);
    // In the parade the bar holds still until the class strikes together; in the full battle it drops hit by hit.
    const hp = hpDrain(host, view, { total, moves: turns });
    c.cleanup.push(() => hp.restore(), () => resetStage(host, c), () => host.classList.remove('rrc-on', 'rrb-on'));
    const live = () => !c.stopped && host.isConnected;
    const go = () => live() && !c.skip;
    // Sleeps wake early on Skip and on stop; ms are at normal speed.
    const sleep = (ms) => new Promise((resolve) => {
        if (!go()) { resolve(); return; }
        const done = () => { c.wake.delete(done); resolve(); };
        c.wake.add(done);
        c.timers.push(setTimeout(done, Math.max(0, ms / c.speed)));
    });
    c.at = (realMs, fn) => { const n = c.turnNo; c.timers.push(setTimeout(() => { if (go() && c.turnNo === n) fn(); }, Math.max(0, realMs))); };
    c.later = (ms, fn) => c.at(ms / c.speed, fn);
    const seen = new Set();
    const markSeen = (turn) => { if (!seen.has(turn.studentId)) { seen.add(turn.studentId); onSeen?.(turn); } };

    return new Promise((resolve) => {
        c.cleanup.push(() => resolve('stopped'));
        (async () => {
            await sleep(delay);
            if (!go()) return;
            host.classList.add('rrb-on');
            const top = topPanel(host, layer, battle, turns.length);
            top.addEventListener('click', (event) => {
                const btn = event.target.closest('[data-rrb]');
                if (!btn || btn.disabled) return;
                event.stopPropagation();
                if (btn.dataset.rrb === 'fast') {
                    c.speed = c.speed === 1 ? 2 : 1;
                    btn.setAttribute('aria-pressed', String(c.speed > 1));
                    btn.classList.toggle('is-on', c.speed > 1);
                } else {
                    btn.disabled = true;
                    cut(host, c);
                }
            });
            rally(unitOf(host, classId), 'rrc-rally');
            playRaidSfx('rally', { tier: battle.tier });
            await sleep(800);
            let done = 0;
            for (let g = 0; g < groups.length && go(); g++) {
                const group = groups[g];
                const count = top.querySelector('.rrb-head__count b');
                if (count) count.textContent = String(Math.min(turns.length, done + group.length));
                if (group.length === 1) await heroTurn({ c, host, layer, top, turn: group[0], i: done, fx, still, lite, classId, battle, sleep, go, hp: parade ? null : hp });
                else await groupTurn({ c, host, layer, top, group, i: done, fx, still, lite, classId, battle, sleep, go });
                if (go()) group.forEach(markSeen);
                done += group.length;
            }
            if (!live()) return;
            const skipped = c.skip;
            turns.forEach(markSeen);
            c.skip = false;
            c.speed = 1;
            const fast = top.querySelector('[data-rrb="fast"]');
            if (fast) fast.disabled = true;
            // Skip stays on through the class's strike together, until the total shows.
            if (parade && !skipped && total > 0) {
                await together({ c, host, layer, top, view, classId, battle, turns, fx, still, lite, sleep, hp, solo });
                if (!live()) return;
            } else {
                hp.end();
                showTotal(host, layer, top, battle, classId, fx);
                playRaidSfx('combo', { big: turns.some((t) => t.tier >= 3), tier: battle.tier });
            }
            c.skip = false;
            top.querySelectorAll('[data-rrb]').forEach((b) => { b.disabled = true; });
            await sleep(2800);
            if (!live()) return;
            stopRaidCombo();
            resolve('done');
        })().catch((error) => { console.warn('Raid battle stopped:', error); stopRaidCombo(); resolve('error'); });
    });
}

function unitOf(host, classId) {
    return host.querySelector(`.rr-unit[data-banner="${CSS.escape(classId)}"]`);
}

/** Skip: every effect stops now, the stage is put back, and the battle goes straight to its total. */
function cut(host, c) {
    if (c.skip || c.stopped) return;
    c.skip = true;
    c.turnNo += 1;
    c.timers.forEach(clearTimeout);
    c.timers = [];
    [...c.wake].forEach((wake) => wake());
    c.layer.querySelectorAll(':scope > :not(.rrb-top)').forEach((el) => el.remove());
    resetStage(host, c);
}

/** Puts the field back as it was: no faded heroes, Eldhorn still, his own words, no flash or shake. */
function resetStage(host, c) {
    c.anims.forEach((a) => { try { a.cancel(); } catch (_) { /* gone */ } });
    c.anims.clear();
    host.querySelectorAll('.rrb-away').forEach((el) => el.classList.remove('rrb-away'));
    host.querySelectorAll('.rr-field.is-shake, .rr-field.is-cam').forEach((el) => el.classList.remove('is-shake', 'is-cam'));
    host.querySelector('.rr-flash')?.classList.remove('is-on');
    const bubble = host.querySelector('.rr-bubble');
    if (bubble?.dataset.said) {
        clearTimeout(bubble._rrbBack);
        bubble.textContent = bubble.dataset.said;
        delete bubble.dataset.said;
    }
}

/** The fixed card under the top bar: the battle's name, the count, 2x and Skip, then the heroes up now. */
function topPanel(host, layer, battle, n) {
    layer.insertAdjacentHTML('beforeend', `<div class="rrb-top">
        <div class="rrb-head">
            <span class="rrb-head__flag">⚔️</span>
            <span class="rrb-head__text"><b>${esc(battle.title)}</b><small>${esc(battle.sub)}</small></span>
            <span class="rrb-head__count"><b>0</b>/${n}</span>
            <button type="button" class="rrb-btn" data-rrb="fast" aria-pressed="false" title="Faster">⏩</button>
            <button type="button" class="rrb-btn" data-rrb="skip" title="Skip to the end">Skip ⏭</button>
        </div>
        <div class="rrb-cards"></div>
    </div>`);
    const top = layer.querySelector('.rrb-top');
    top._host = host;
    placeTop(top);
    // The top bar may still be sliding in with the hall's opening: place the card again once it has.
    setTimeout(() => { if (top.isConnected) placeTop(top); }, 700);
    return top;
}

/** Just under the top bar (where it really is now), or at the bottom on phones. */
function placeTop(top) {
    const host = top._host;
    if (window.innerWidth <= 640) { top.classList.add('is-bottom'); return; }
    const hud = host?.querySelector('.rr-hud')?.getBoundingClientRect();
    const field = host?.querySelector('.rr-field')?.getBoundingClientRect();
    top.style.top = `${Math.round(Math.max((hud?.bottom || 60), (field?.top || 0) + 40) + 8)}px`;
}

function setCards(top, list, tier) {
    placeTop(top);
    const box = top.querySelector('.rrb-cards');
    if (!box) return;
    box.classList.toggle('is-many', list.length > 2);
    box.innerHTML = list.map((t) => `<span class="rrb-card${t.ultimate ? ' is-ult' : ''}" style="--art:${t.art.color};--art-deep:${t.art.deep}">
        <span class="rrb-card__pic">${heroPicHtml({ id: t.studentId, name: t.name, avatar: t.avatar })}</span>
        <span class="rrb-card__txt"><b>${esc(t.name)}</b><span>${t.ultimate ? `${esc(attackCall(t, tier))} ` : ''}${esc(t.move)}</span><i>${plateStars(t.stars)}</i></span>
    </span>`).join('');
}

/** Where the heroes fight: before the shield, under the card, feet on the ground. */
function arena(host, top, n = 1, shrink = 1) {
    const field = host.querySelector('.rr-field')?.getBoundingClientRect();
    const shield = mid(host.querySelector('.rr-stage__shield'));
    if (!field || !shield) return null;
    const topR = top.getBoundingClientRect();
    const ceiling = top.classList.contains('is-bottom') ? (host.querySelector('.rr-hud')?.getBoundingClientRect().bottom || field.top) : topR.bottom;
    const floor = top.classList.contains('is-bottom') ? Math.min(field.bottom, topR.top) : field.bottom;
    const room = Math.max(80, floor - ceiling - 14);
    // The whole group must fit between the field's left edge and the shield.
    const across = Math.max(60, shield.x - shield.w * 0.5 - field.left);
    const fitW = across / (n * 0.98 + 0.45);
    const H = Math.max(64, Math.min(room * 0.86, window.innerHeight * 0.32, 260, fitW * 1.2) * shrink);
    const W = H * 100 / 120;
    const front = Math.max(field.left + W * 0.7, shield.x - shield.w * 0.5 - W * 1.25);
    const y = Math.max(ceiling + 8, Math.min(floor - H - 6, shield.y - H * 0.45));
    const spots = [];
    for (let i = 0; i < n; i++) {
        spots.push({ x: Math.max(field.left + W * 0.1, front - W * 0.1 - i * W * 0.98), y: y + (i % 2) * Math.min(18, H * 0.08) });
    }
    return { field, shield, H, W, spots };
}

/** A hero at the front: their standee (own avatar + class tool), their name at their feet. */
function makeFighter(layer, host, turn, spot, H, W) {
    const art = turn.art;
    const el = document.createElement('div');
    el.className = `rrb-fighter rrb-fighter--${art.sprite} rrb-tier-${turn.tier}`;
    el.style.cssText = `left:${spot.x}px;top:${spot.y}px;width:${W}px;height:${H}px;--art:${art.color};--art-deep:${art.deep}`;
    el.innerHTML = `<span class="rrb-fighter__aura"></span><span class="rrb-fighter__hero">${heroStandeeHtml({ id: turn.studentId, name: turn.name, avatar: turn.avatar, heroClass: turn.heroClass })}</span><span class="rrb-tag">${esc(turn.name)}</span>`;
    layer.appendChild(el);
    return el;
}

/** The hop from the hero's place in the class to the front (and back). */
function hop(c, host, classId, turn, fighter, spot, H, W, { back = false, still = false } = {}) {
    const unit = unitOf(host, classId);
    const own = unit?.querySelector(`.rr-unit__sprite[data-hero="${CSS.escape(turn.studentId)}"]`);
    const startEl = own || unit?.querySelector('.rr-unit__sprite--0') || unit;
    const r = startEl?.getBoundingClientRect();
    if (!back) own?.classList.add('rrb-away');
    if (still || !r?.width) return own;
    const dx = r.left + r.width / 2 - (spot.x + W / 2);
    const dy = r.top + r.height - (spot.y + H);
    const sc = Math.max(0.2, Math.min(1, r.height / H));
    const away = `translate(${dx}px, ${dy}px) scale(${sc})`;
    const frames = back
        ? [{ transform: 'none', opacity: 1 }, { transform: away, opacity: 0 }]
        : [{ transform: away, opacity: 0.4 }, { transform: `translate(${dx * 0.5}px, ${dy * 0.5 - H * 0.35}px) scale(${(sc + 1) / 2})`, opacity: 1, offset: 0.5 }, { transform: 'none', opacity: 1 }];
    fighter.animate(frames, { duration: (back ? 380 : 480) / c.speed, easing: back ? 'ease-in' : 'cubic-bezier(.3,.6,.3,1)', fill: back ? 'forwards' : 'backwards' });
    return own;
}

/** One hero's own turn: steps out, calls the move (an ultimate dims the hall and charges), strikes. */
async function heroTurn({ c, host, layer, top, turn, i, fx, still, lite, classId, battle, sleep, go, hp }) {
    c.turnNo += 1;
    const myTurn = c.turnNo;
    setCards(top, [turn], battle.tier);
    const place = arena(host, top, 1);
    const to = shardAim(host, classId);
    if (!place || !to) return;
    const { H, W } = place;
    const spot = place.spots[0];
    const art = turn.art;
    const fighter = makeFighter(layer, host, turn, spot, H, W);
    const own = hop(c, host, classId, turn, fighter, spot, H, W, { still });
    playRaidSfx('whoosh');
    await sleep(turn.ultimate ? 620 : 480);
    if (!go()) return;
    fighter.classList.add('is-called');
    const from = { x: spot.x + W * 0.8, y: spot.y + H * 0.42 };
    let dim = null;
    if (turn.ultimate) {
        dim = document.createElement('div');
        dim.className = `rrb-dim${fx ? '' : ' is-plain'}`;
        dim.style.setProperty('--art', art.color);
        dim.innerHTML = `<span class="rrb-dim__rays"></span><b class="rrb-dim__call">${esc(attackCall(turn, battle.tier))}</b><small class="rrb-dim__move">${esc(turn.move)}</small>`;
        layer.insertBefore(dim, fighter);
        fighter.classList.add('is-ult');
        playRaidSfx('ultimate', { sprite: art.sprite });
        if (fx) charge(layer, from, art.color);
        await sleep(1300);
        if (!go()) return;
    } else {
        playRaidSfx('art', { sprite: art.sprite, step: 'cast', tier: turn.tier });
        await sleep(turn.tier >= 3 ? 380 : 260);
        if (!go()) return;
    }
    dim?.classList.add('is-cast');
    const hitIn = strike(c, host, layer, { turn, fighter, from, to, H, fx, still, lite, classId, myTurn });
    c.at(hitIn, () => {
        dim?.classList.add('is-strike');
        land(c, host, layer, { turn, i, fx, still, classId, battle });
        hp?.step(i);
    });
    const used = (turn.ultimate ? 620 + 1300 : 480 + (turn.tier >= 3 ? 380 : 260)) + hitIn * c.speed;
    await sleep(Math.max(700, turnMs(turn.tier) - used - 380));
    if (!go()) return;
    if (dim) { dim.classList.add('is-leaving'); setTimeout(() => dim.remove(), 400); }
    fighter.classList.add('is-leaving');
    hop(c, host, classId, turn, fighter, spot, H, W, { back: true, still });
    await sleep(360);
    own?.classList.remove('rrb-away');
    fighter.remove();
}

/** A group of the parade: the heroes step out together and strike one after another. */
async function groupTurn({ c, host, layer, top, group, i, fx, still, lite, classId, battle, sleep, go }) {
    c.turnNo += 1;
    const myTurn = c.turnNo;
    setCards(top, group, battle.tier);
    const place = arena(host, top, group.length, group.length > 2 ? 0.8 : 0.9);
    const to = shardAim(host, classId);
    if (!place || !to) return;
    const { H, W } = place;
    const fighters = group.map((turn, k) => {
        const spot = place.spots[k];
        const el = makeFighter(layer, host, turn, spot, H, W);
        el.style.zIndex = String(3 - Math.min(2, k));
        return { turn, el, spot, own: hop(c, host, classId, turn, el, spot, H, W, { still }) };
    });
    playRaidSfx('whoosh');
    await sleep(500);
    if (!go()) return;
    fighters.forEach(({ turn, el, spot }, k) => c.later(k * 280, () => {
        el.classList.add('is-called');
        if (turn.ultimate) el.classList.add('is-ult');
        playRaidSfx(turn.ultimate ? 'ultimate' : 'art', { sprite: turn.art.sprite, step: 'cast', tier: turn.tier, quick: true });
        const from = { x: spot.x + W * 0.8, y: spot.y + H * 0.42 };
        const hitIn = strike(c, host, layer, { turn, fighter: el, from, to, H, fx, still, lite, classId, myTurn });
        c.at(hitIn, () => land(c, host, layer, { turn, i: i + k, fx, still, classId, battle }));
    }));
    await sleep(Math.max(900, groupMs(group) - 500 - 380));
    if (!go()) return;
    fighters.forEach(({ turn, el, spot }) => { el.classList.add('is-leaving'); hop(c, host, classId, turn, el, spot, H, W, { back: true, still }); });
    await sleep(360);
    fighters.forEach(({ el, own }) => { own?.classList.remove('rrb-away'); el.remove(); });
}

function shardAim(host, classId) {
    return mid(host.querySelector(`[data-shard="${CSS.escape(classId)}"]`)) || mid(host.querySelector('.rr-stage__shield'));
}

/** The hero's body moves and their class's move flies; returns the real ms until it lands. */
function strike(c, host, layer, { turn, fighter, from, to, H, fx, still, lite, classId, myTurn }) {
    const art = turn.art;
    kick(fighter, `rrb-act--${bodyMove(art.sprite, turn.tier)}`, 1200 / c.speed);
    const aura = unitOf(host, classId)?.querySelector('.rr-unit__aura');
    if (aura && fx) { aura.style.setProperty('--strike', art.color); kick(aura, 'rrc-surge', 700); }
    if (still) return 150;
    const ground = parseFloat(fighter.style.top) + H;
    const band = turn.ultimate && art.sprite === 'paladin'
        ? [...(unitOf(host, classId)?.querySelectorAll('.rr-unit__sprite') || [])].map((s) => s.innerHTML).filter(Boolean).slice(0, 4)
        : [];
    return castMove({
        layer, sprite: art.sprite, tier: turn.tier, from, to, ground, size: H, color: art.color, deep: art.deep, icon: art.icon,
        lite, speed: c.speed, band, heroHtml: fighter.querySelector('.rrb-fighter__hero')?.innerHTML || '', timers: c.timers, alive: () => !c.stopped && !c.skip && c.turnNo === myTurn
    });
}

/** The hit: the burst grows with the attack, the number is the hero's stars, Eldhorn reacts. */
function land(c, host, layer, { turn, i, fx, still, classId, battle }) {
    const to = shardAim(host, classId);
    if (!to) return;
    const art = turn.art;
    const big = turn.tier >= 3;
    const shard = host.querySelector(`[data-shard="${CSS.escape(classId)}"]`);
    if (shard && !still) kick(shard, 'is-hit', 600);
    if (fx) {
        burst(layer, to, art, big);
        if (turn.tier >= 2) {
            const ring = piece(layer, 'rrc-ring', { ...to, color: art.color });
            ring.style.animationDelay = '90ms';
            ring.style.width = ring.style.height = turn.ultimate ? '16rem' : '11rem';
            setTimeout(() => ring.remove(), 800);
        }
        if (big) {
            const flash = host.querySelector('.rr-flash');
            if (flash) { flash.classList.remove('is-on'); void flash.offsetWidth; flash.classList.add('is-on'); }
            kick(host.querySelector('.rr-field'), 'is-shake', 420);
        }
        if (turn.ultimate) {
            const emblem = piece(layer, 'rrb-emblem', { ...to, color: art.color, text: art.icon });
            setTimeout(() => emblem.remove(), 1200);
        }
    } else if (!still) {
        const ring = piece(layer, 'rrc-ring rrc-ring--lite', { ...to, color: art.color });
        setTimeout(() => ring.remove(), 600);
    }
    const side = i % 2 ? 1 : -1;
    const num = piece(layer, `rrc-num${big ? ' is-big' : ''}${turn.ultimate ? ' is-ult' : ''}`, { x: to.x + side * Math.max(70, to.w * 0.55), y: to.y - Math.max(40, to.h * 0.3) - (i % 3) * 18, color: art.deep });
    num.innerHTML = `<i>${esc(art.icon)}</i>+${fmt(turn.stars)}${turn.ultimate ? '<small>ULTIMATE!</small>' : big ? '<small>Critical!</small>' : ''}`;
    setTimeout(() => num.remove(), 1600);
    playRaidSfx('art', { sprite: art.sprite, step: 'hit', big, tier: turn.tier });
    react(c, host, turn.tier, battle.tier, i, still);
}

/** Light gathering into the hero before an ultimate. */
function charge(layer, at, color) {
    for (let k = 0; k < 10; k++) {
        const a = (k / 10) * Math.PI * 2;
        const r = 140 + (k % 3) * 30;
        const p = piece(layer, 'rrb-mote', { x: at.x + Math.cos(a) * r, y: at.y + Math.sin(a) * r, color });
        fly(p, [
            { transform: 'translate(-50%,-50%) scale(.4)', opacity: 0 },
            { transform: 'translate(-50%,-50%) scale(1)', opacity: 1, offset: 0.3 },
            { transform: `translate(calc(-50% + ${-Math.cos(a) * r}px), calc(-50% + ${-Math.sin(a) * r}px)) scale(.3)`, opacity: 0.9 }
        ], { duration: 1100, delay: k * 35, easing: 'cubic-bezier(.5,0,.8,.6)' });
    }
}

/**
 * The class strikes together (the parade's ending): light rises from every hero of the class and
 * gathers over them, the music holds its breath, then the light flies and the shield cracks: the
 * crack, the bar's drop and the sound land on the same frame. Then the total.
 */
async function together({ c, host, layer, top, view, classId, battle, turns, fx, still, lite, sleep, hp, solo }) {
    const unit = unitOf(host, classId);
    const u = mid(unit?.querySelector('.rr-unit__sprite--0') || unit, 0.5, 0.2);
    const to = shardAim(host, classId);
    const shield = mid(host.querySelector('.rr-stage__shield'));
    const row = view.rows.find((r) => r.classId === classId);
    const box = top.querySelector('.rrb-cards');
    if (box) {
        box.classList.remove('is-many');
        box.innerHTML = `<span class="rrb-card rrb-card--class"><span class="rrb-card__pic rrb-card__pic--logo">${esc(row?.logo || '⚔️')}</span>
            <span class="rrb-card__txt"><b>${esc(row?.name || battle.title)}</b><span>${esc({ young: 'All together!', mid: 'All together now!', senior: 'As one' }[battle.tier])}</span><i>${solo ? '' : `${turns.length} heroes`}</i></span></span>`;
    }
    rally(unit, 'rrc-rally');
    if (!still && u) {
        const orb = piece(layer, 'rrb-gather', { x: u.x, y: u.y - Math.max(60, u.h * 0.6), color: '#fde68a' });
        c.orb = orb;
        if (fx) {
            const sprites = [...(unit?.querySelectorAll('.rr-unit__sprite') || [])].map((s) => mid(s, 0.5, 0.4)).filter(Boolean);
            const sources = sprites.length ? sprites : [u];
            for (let k = 0; k < 14; k++) {
                const s = sources[k % sources.length];
                const color = turns[k % turns.length]?.art.color || '#fde68a';
                const m = piece(layer, 'rrb-mote', { x: s.x + ((k * 29) % 40) - 20, y: s.y, color });
                fly(m, [
                    { transform: 'translate(-50%,-50%) scale(.4)', opacity: 0 },
                    { transform: 'translate(-50%,-50%) scale(1)', opacity: 1, offset: 0.25 },
                    { transform: `translate(calc(-50% + ${u.x - s.x}px), calc(-50% + ${u.y - Math.max(60, u.h * 0.6) - s.y}px)) scale(.5)`, opacity: 0.9 }
                ], { duration: 1000, delay: k * 50, easing: 'cubic-bezier(.4,0,.7,1)' });
            }
        }
    }
    playRaidSfx('gather');
    hushRaidMusic(1.35, 0.95);
    // Skip during the strike together: straight to the total (cut() has already cleared the effects).
    const bail = () => {
        if (c.stopped) return true;
        if (!c.skip) return false;
        host.classList.remove('rrb-hush');
        hp.end();
        if (!layer.querySelector('.rrb-total')) {
            showTotal(host, layer, top, battle, classId, fx);
            playRaidSfx('combo', { big: true, tier: battle.tier });
        }
        return true;
    };
    await sleep(1300);
    if (bail()) return;
    // The held breath: everything waits.
    host.classList.add('rrb-hush');
    c.cleanup.push(() => host.classList.remove('rrb-hush'));
    await sleep(700);
    if (bail()) return;
    // The light flies.
    const orb = c.orb;
    if (orb && to && !still) {
        orb.classList.add('is-go');
        fly(orb, [
            { transform: 'translate(-50%,-50%) scale(1)' },
            { transform: `translate(calc(-50% + ${to.x - parseFloat(orb.style.left)}px), calc(-50% + ${to.y - parseFloat(orb.style.top)}px)) scale(.7)` }
        ], { duration: 280, easing: 'cubic-bezier(.6,0,1,1)' });
    }
    await sleep(still ? 0 : 280);
    if (bail()) return;
    // The crack: sound, bar and crack together.
    host.classList.remove('rrb-hush');
    playRaidSfx('crack');
    hp.end();
    if (shield) crackShield(layer, shield, to, still);
    if (fx) {
        const flash = host.querySelector('.rr-flash');
        if (flash) { flash.classList.remove('is-on'); void flash.offsetWidth; flash.classList.add('is-on'); }
        kick(host.querySelector('.rr-field'), 'is-shake', 520);
        burst(layer, to, { sprite: 'adventurer', color: '#fde68a' }, true);
    }
    react(c, host, 4, battle.tier, 0, still);
    await sleep(380);
    if (bail()) return;
    showTotal(host, layer, top, battle, classId, fx);
    playRaidSfx('combo', { big: true, tier: battle.tier });
}

/** Bright cracks over the shield where the class's light hit (they fade; the shield's own art stays). */
function crackShield(layer, shield, at, still) {
    const cx = at?.x ?? shield.x;
    const cy = at?.y ?? shield.y;
    const r = Math.min(shield.w, shield.h) * 0.42;
    const lines = [];
    for (let k = 0; k < 7; k++) {
        const a = (k / 7) * Math.PI * 2 + 0.3;
        let x = cx;
        let y = cy;
        let d = `M${x.toFixed(1)},${y.toFixed(1)}`;
        for (let s = 1; s <= 3; s++) {
            const rr = (r * s) / 3;
            const wob = (s % 2 ? 0.22 : -0.18) * (k % 2 ? 1 : -1);
            x = cx + Math.cos(a + wob) * rr;
            y = cy + Math.sin(a + wob) * rr;
            d += ` L${x.toFixed(1)},${y.toFixed(1)}`;
        }
        lines.push(`<path d="${d}" pathLength="100"/>`);
    }
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    svg.setAttribute('class', `rrb-crack${still ? ' is-still' : ''}`);
    svg.setAttribute('width', String(window.innerWidth));
    svg.setAttribute('height', String(window.innerHeight));
    svg.innerHTML = `<g>${lines.join('')}</g>`;
    layer.appendChild(svg);
    setTimeout(() => svg.remove(), 2600);
}

function showTotal(host, layer, top, battle, classId, fx) {
    layer.querySelectorAll('.rrb-fighter, .rrb-dim').forEach((el) => el.remove());
    top.querySelector('.rrb-cards')?.replaceChildren();
    layer.insertAdjacentHTML('beforeend', `<div class="rrb-total"><small>${esc(battle.title)}</small><b>${esc(battle.totalLine)}</b></div>`);
    const total = layer.querySelector('.rrb-total');
    const field = host.querySelector('.rr-field')?.getBoundingClientRect();
    if (total && field) total.style.top = `${Math.round(field.top + field.height * 0.5)}px`;
    cheer(unitOf(host, classId), 2400);
    if (fx) kick(host.querySelector('.rr-field'), 'is-cam', 1150);
}

/** Eldhorn reacts to the hit: a nudge, a recoil, a stagger, or a reel for an ultimate. */
const REACT = {
    1: [[0, 0, 0], [6, 0, 0.8], [0, 0, 0]],
    2: [[0, 0, 0], [16, -2, 2], [-4, 0, -0.5], [0, 0, 0]],
    3: [[0, 0, 0], [26, -4, 3.5], [10, 0, -1], [16, 0, 1], [0, 0, 0]],
    4: [[0, 0, 0], [42, -8, 6], [22, 0, -3], [30, -2, 2], [8, 0, 0], [0, 0, 0]]
};

/** Plays on top of whatever the element is already doing (its breathing, the opening). */
function addAnim(c, el, frames, opts) {
    let a;
    try { a = el.animate(frames, { ...opts, composite: 'add' }); } catch { a = el.animate(frames, opts); }
    c.anims.add(a);
    a.onfinish = () => c.anims.delete(a);
    return a;
}

function react(c, host, tier, wordsTier, k, still = false) {
    // Reduced motion: Eldhorn only speaks (no recoil, no wobble, no flash).
    if (!still) {
        const steps = REACT[tier] || REACT[1];
        const frames = steps.map(([x, y, r]) => ({ transform: `translate(${x}px, ${y}px) rotate(${r}deg)` }));
        const duration = [0, 450, 600, 750, 1050][tier] || 500;
        host.querySelectorAll('.rr-stage__guardian, .rr-stage__front').forEach((el) => addAnim(c, el, frames, { duration, easing: 'ease-out' }));
        if (tier >= 3) {
            host.querySelectorAll('.rr-stage__shield').forEach((el) => addAnim(c, el, [{ transform: 'rotate(0)' }, { transform: 'rotate(-6deg) scale(.97)' }, { transform: 'rotate(4deg)' }, { transform: 'rotate(0)' }], { duration: 700, easing: 'ease-out' }));
        }
        const arenaEl = host.querySelector('.rr-arena');
        if (tier === 4 && arenaEl) {
            const a = arenaEl.animate([{ filter: 'none' }, { filter: 'brightness(1.5) saturate(1.2)', offset: 0.2 }, { filter: 'none' }], { duration: 1000 });
            c.anims.add(a);
        }
    }
    const bubble = host.querySelector('.rr-bubble');
    if (bubble) {
        if (!bubble.dataset.said) bubble.dataset.said = bubble.textContent;
        bubble.textContent = `“${bossReaction(tier, wordsTier, k)}”`;
        if (!still) kick(bubble, 'rrb-say', 1400);
        clearTimeout(bubble._rrbBack);
        bubble._rrbBack = setTimeout(() => {
            if (bubble.isConnected && bubble.dataset.said) { bubble.textContent = bubble.dataset.said; delete bubble.dataset.said; }
        }, 1600);
    }
    if (tier >= 3) c.at(120, () => playRaidSfx('react', { tier }));
}
