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
import { playRaidSfx } from '../../features/realmRaidAudio.js';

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
export function playRaidCombo({ host, view, classId, lite = false, still = false, delay = 0, short = false, today = new Date() } = {}) {
    stopRaidCombo();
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
 * The boss HP bar starts where it stood before this class's strikes and drains with each one,
 * ending at the true value (when the shield isn't broken already).
 */
function hpDrain(host, view, plan) {
    const status = view.status || {};
    const hp = Number(status.hp) || 0;
    const noop = { step() {}, end() {} };
    if (!hp || status.broken || plan.total <= 0) return noop;
    const end = Math.max(0, hp - (Number(status.dealt) || 0)) / hp;
    const start = Math.min(1, end + plan.total / hp);
    if (start - end < 0.002) return noop;
    const bars = () => [...host.querySelectorAll('.rr-hp__fill, .rr-hp__ghost')];
    const set = (p, instant) => bars().forEach((bar) => {
        if (instant) bar.style.transition = 'none';
        bar.style.setProperty('--p', p.toFixed(4));
        if (instant) { void bar.offsetWidth; bar.style.transition = ''; }
    });
    set(start, true);
    let spent = 0;
    return {
        step(i) {
            spent += plan.moves[i]?.stars || 0;
            set(Math.max(end, start - (start - end) * (spent / plan.total)));
        },
        end() { set(end); }
    };
}
