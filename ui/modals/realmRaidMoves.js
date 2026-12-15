// ui/modals/realmRaidMoves.js — each hero class's own moves in the Raid battle (lazy, with
// ui/modals/realmRaidCombo.js).
//
// Every hero class moves differently, not just in another colour: the Guardian raises a wall of light
// that rolls along the ground, the Sage throws lightning and opens a star circle, the Scholar opens a
// book whose letters become a beam, the Artificer builds a machine in front of the class... Three
// attacks per class (by the hero's stars that day) and an ultimate that does something of its own.
//
// castMove(ctx) starts the move and returns the ms until the hit lands. Everything is a short Web
// Animation on a piece in the battle layer (transform and opacity, removed when done), so stopping
// the battle (the layer is cleared) cuts every move at once. Lite: one simple piece per move.
import '../../styles/realm_raid_moves.css';

const SVGNS = 'http://www.w3.org/2000/svg';

/** What the fighter's body does for each class's moves (CSS class rrb-act--…). */
export const BODY = {
    guardian: ['melee', 'slam', 'leap', 'raise'],
    sage: ['cast', 'cast', 'raise', 'raise'],
    paladin: ['dash', 'dash', 'raise', 'raise'],
    artificer: ['throw', 'cast', 'throw', 'raise'],
    scholar: ['cast', 'cast', 'raise', 'raise'],
    vanguard: ['melee', 'cast', 'dash', 'raise'],
    nomad: ['dash', 'vanish', 'vanish', 'vanish'],
    patron: ['cast', 'raise', 'raise', 'raise'],
    adventurer: ['throw', 'cast', 'raise', 'raise']
};

export function bodyMove(sprite, tier) {
    return (BODY[sprite] || BODY.adventurer)[Math.min(4, Math.max(1, tier)) - 1];
}

/**
 * ctx: { layer, sprite, tier, from {x,y} (the hero's hand), to {x,y,w,h} (the shield), ground (y of the
 * hero's feet), size (the hero's height, px), color, deep, icon, lite, speed, band (other heroes'
 * standee HTML for the Paladin's ultimate) }. Returns ms (already at speed) until the hit.
 */
export function castMove(ctx) {
    const sp = ctx.speed || 1;
    const k = makeKit(ctx);
    if (ctx.lite) return lite(ctx, k) / sp;
    const move = (MOVES[ctx.sprite] || MOVES.adventurer)[Math.min(4, Math.max(1, ctx.tier)) - 1];
    return move(ctx, k) / sp;
}

// ─── The kit: pieces and their animations ───────────────────────────────────

function makeKit(ctx) {
    const sp = ctx.speed || 1;
    const S = Math.max(70, ctx.size || 160);
    const put = (cls, { x, y, text = '', html = '', size, color = ctx.color, z } = {}) => {
        const el = document.createElement('span');
        el.className = `rm ${cls}`;
        el.style.left = `${x}px`;
        el.style.top = `${y}px`;
        el.style.setProperty('--art', color);
        el.style.setProperty('--deep', ctx.deep);
        if (size) el.style.setProperty('--s', `${Math.round(size)}px`);
        if (z) el.style.zIndex = z;
        if (html) el.innerHTML = html;
        else if (text) el.textContent = text;
        ctx.layer.appendChild(el);
        return el;
    };
    const play = (el, frames, ms, { delay = 0, easing = 'ease-out', keep = false } = {}) => {
        if (!el.animate) { if (!keep) el.remove(); return null; }
        const a = el.animate(frames, { duration: Math.max(1, ms) / sp, delay: delay / sp, easing, fill: 'both' });
        if (!keep) a.onfinish = () => el.remove();
        return a;
    };
    const svg = (inner, z) => {
        const el = document.createElementNS(SVGNS, 'svg');
        el.setAttribute('class', 'rm-svg');
        el.setAttribute('width', String(window.innerWidth));
        el.setAttribute('height', String(window.innerHeight));
        el.innerHTML = inner;
        el.style.setProperty('--art', ctx.color);
        if (z) el.style.zIndex = z;
        ctx.layer.appendChild(el);
        return el;
    };
    const T = (dx, dy, sc = 1, rot = 0) => `translate(-50%,-50%) translate(${dx}px, ${dy}px) scale(${sc}) rotate(${rot}deg)`;
    /** A piece flying from a to b (with an arc), landing at `at` ms. */
    const shoot = (el, a, b, { at, delay = 0, arc = 0, spin = 0, sc = [0.4, 1, 0.9] } = {}) => {
        const dx = b.x - a.x;
        const dy = b.y - a.y;
        return play(el, [
            { transform: T(0, 0, sc[0]), opacity: 0 },
            { transform: T(0, 0, sc[1]), opacity: 1, offset: 0.12 },
            { transform: T(dx * 0.5, dy * 0.5 + arc, sc[1], spin / 2), opacity: 1, offset: 0.55 },
            { transform: T(dx, dy, sc[2], spin), opacity: 1 }
        ], at - delay, { delay, easing: 'cubic-bezier(.45,0,.7,1)' });
    };
    const after = (ms, fn) => { const id = setTimeout(() => { if (ctx.layer.isConnected && (!ctx.alive || ctx.alive())) fn(); }, ms / sp); ctx.timers?.push(id); };
    return { S, put, play, svg, T, shoot, after };
}

// ─── Lite: one clear piece per move, the ultimate a big emblem ──────────────

const GLYPH = { guardian: '🛡️', sage: '✨', paladin: '⚔️', artificer: '⚙️', scholar: '📖', vanguard: '⚜️', nomad: '💨', patron: '💖', adventurer: '⭐' };

function lite(ctx, k) {
    const at = ctx.tier >= 4 ? 700 : 480;
    const el = k.put('rm-glyph', { ...ctx.from, text: ctx.tier >= 4 ? (ctx.icon || GLYPH[ctx.sprite]) : GLYPH[ctx.sprite] || '⭐', size: ctx.tier >= 4 ? k.S * 0.7 : k.S * 0.3 });
    k.shoot(el, ctx.from, ctx.to, { at, arc: -k.S * 0.4 });
    return at;
}

// ─── The moves ───────────────────────────────────────────────────────────────
// Each returns the ms (at speed 1) until its hit lands on the shield.

const MOVES = {
    guardian: [
        // Shield Bash: the hero rushes in behind a shield of light that slams the shield.
        (c, k) => {
            const el = k.put('rm-shieldfx', { ...c.from, html: shieldSvg(), size: k.S * 0.55 });
            k.shoot(el, c.from, c.to, { at: 460, delay: 120, sc: [0.6, 1, 1.15] });
            return 460;
        },
        // Bulwark Wave: the hero strikes the ground, a wall of light rises and rolls to the shield.
        (c, k) => {
            const y = c.ground - k.S * 0.32;
            const wall = k.put('rm-wall', { x: c.from.x + k.S * 0.25, y, size: k.S * 0.62 });
            k.play(wall, [
                { transform: k.T(0, k.S * 0.3, 0.5) + ' scaleY(.1)', opacity: 0 },
                { transform: k.T(0, 0, 1), opacity: 1, offset: 0.25 },
                { transform: k.T((c.to.x - c.from.x) * 0.6, 0, 1.05), opacity: 1, offset: 0.7 },
                { transform: k.T(c.to.x - c.from.x - k.S * 0.25, c.to.y - y, 1.25), opacity: 0.9 }
            ], 760, { easing: 'cubic-bezier(.5,0,.75,1)' });
            for (let i = 0; i < 4; i++) dust(c, k, c.from.x + k.S * (0.3 + i * 0.45), c.ground, 180 + i * 110);
            return 760;
        },
        // Fortress Slam: the hero leaps and slams; pillars of light burst up, one after another, to the shield.
        (c, k) => {
            ring(c, k, { x: c.from.x, y: c.ground }, 220, k.S * 1.2, true);
            const n = 4;
            for (let i = 1; i <= n; i++) {
                const x = c.from.x + (c.to.x - c.from.x) * (i / n);
                const y = i === n ? c.to.y + c.to.h * 0.2 : c.ground;
                const p = k.put('rm-pillar', { x, y: y - k.S * 0.3, size: k.S * (0.5 + i * 0.12) });
                k.play(p, [
                    { transform: k.T(0, k.S * 0.3) + ' scaleY(0)', opacity: 0 },
                    { transform: k.T(0, 0) + ' scaleY(1.1)', opacity: 1, offset: 0.35 },
                    { transform: k.T(0, 0) + ' scaleY(1)', opacity: 1, offset: 0.7 },
                    { transform: k.T(0, -k.S * 0.1) + ' scaleY(1.2)', opacity: 0 }
                ], 520, { delay: 260 + i * 130 });
                dust(c, k, x, c.ground, 280 + i * 130);
            }
            return 260 + n * 130 + 180;
        },
        // Aegis of Dawn: a great dome of dawn light rises behind the hero, the sun climbs, then the
        // dome sweeps forward and presses onto the shield.
        (c, k) => {
            const dome = k.put('rm-dome', { x: c.from.x - k.S * 0.15, y: c.ground - k.S * 0.45, size: k.S * 1.9, z: 0 });
            const sun = k.put('rm-sun', { x: c.from.x - k.S * 0.15, y: c.ground - k.S * 0.2, size: k.S * 0.7, z: 0 });
            k.play(sun, [
                { transform: k.T(0, 0, 0.4), opacity: 0 },
                { transform: k.T(0, -k.S * 0.9, 1), opacity: 1, offset: 0.55 },
                { transform: k.T(c.to.x - c.from.x, c.to.y - c.ground + k.S * 0.2, 1.3), opacity: 0 }
            ], 1500);
            k.play(dome, [
                { transform: k.T(0, 0, 0.3), opacity: 0 },
                { transform: k.T(0, 0, 1), opacity: 1, offset: 0.4 },
                { transform: k.T(0, 0, 1.04), opacity: 1, offset: 0.62 },
                { transform: k.T(c.to.x - c.from.x - k.S * 0.1, c.to.y - c.ground + k.S * 0.45, 0.62) + ' scaleX(.75)', opacity: 1, offset: 0.9 },
                { transform: k.T(c.to.x - c.from.x - k.S * 0.1, c.to.y - c.ground + k.S * 0.45, 0.7) + ' scaleX(.4)', opacity: 0 }
            ], 1500, { easing: 'cubic-bezier(.5,0,.5,1)' });
            return 1330;
        }
    ],
    sage: [
        // Spark Bolt: a zig-zag of lightning from the staff to the shield.
        (c, k) => { bolt(c, k, c.from, c.to, 120, 0); return 300; },
        // Arcane Orbs: three orbs circle the hero, then fly one after another.
        (c, k) => {
            [0, 1, 2].forEach((i) => {
                const a = (i / 3) * Math.PI * 2;
                const r = k.S * 0.35;
                const o = k.put('rm-orb', { x: c.from.x, y: c.from.y, size: k.S * 0.2 });
                const ox = Math.cos(a) * r;
                const oy = Math.sin(a) * r * 0.6;
                k.play(o, [
                    { transform: k.T(0, 0, 0.2), opacity: 0 },
                    { transform: k.T(ox, oy, 1), opacity: 1, offset: 0.25 },
                    { transform: k.T(-oy * 1.4, ox * 0.6, 1), opacity: 1, offset: 0.5 },
                    { transform: k.T(c.to.x - c.from.x, c.to.y - c.from.y + (i - 1) * k.S * 0.12, 0.8), opacity: 1 }
                ], 760 + i * 120, { easing: 'cubic-bezier(.4,0,.8,1)' });
            });
            return 1000;
        },
        // Starfall Spell: a star circle opens over the shield and stars fall out of it.
        (c, k) => {
            const top = { x: c.to.x, y: Math.max(40, c.to.y - k.S * 1.25) };
            const circle = k.put('rm-sigil', { ...top, html: sigilSvg(), size: k.S * 1.1 });
            k.play(circle, [
                { transform: k.T(0, 0, 0.2) + ' rotateX(70deg)', opacity: 0 },
                { transform: k.T(0, 0, 1, 90) + ' rotateX(70deg)', opacity: 1, offset: 0.3 },
                { transform: k.T(0, 0, 1, 260) + ' rotateX(70deg)', opacity: 1, offset: 0.8 },
                { transform: k.T(0, 0, 1.2, 320) + ' rotateX(70deg)', opacity: 0 }
            ], 1300);
            for (let i = 0; i < 6; i++) {
                const s = k.put('rm-glyph rm-glyph--star', { x: top.x + (i - 2.5) * k.S * 0.16, y: top.y, text: '✦', size: k.S * 0.22 });
                k.shoot(s, { x: top.x + (i - 2.5) * k.S * 0.16, y: top.y }, { x: c.to.x + (i - 2.5) * k.S * 0.06, y: c.to.y }, { at: 900 + i * 60, delay: 450 + i * 60, spin: 200 });
            }
            return 900;
        },
        // Wish of a Thousand Stars: the sky fills with stars; they all wish together and stream down
        // in a spiral onto the shield.
        (c, k) => {
            const W = window.innerWidth;
            const n = 28;
            for (let i = 0; i < n; i++) {
                const x = W * (0.08 + 0.84 * ((i * 37) % n) / n);
                const y = 40 + ((i * 53) % 9) * (k.S * 0.12);
                const s = k.put('rm-glyph rm-glyph--star', { x, y, text: i % 3 ? '✦' : '⭐', size: k.S * (i % 3 ? 0.14 : 0.2) });
                k.play(s, [
                    { transform: k.T(0, 0, 0), opacity: 0 },
                    { transform: k.T(0, 0, 1.2), opacity: 1, offset: 0.12 },
                    { transform: k.T(0, 0, 0.9), opacity: 0.8, offset: 0.3 },
                    { transform: k.T(0, 0, 1.1), opacity: 1, offset: 0.48 },
                    { transform: k.T((c.to.x - x) * 0.6 + Math.sin(i) * k.S * 0.6, (c.to.y - y) * 0.6 + Math.cos(i) * k.S * 0.4, 0.9, 180), opacity: 1, offset: 0.78 },
                    { transform: k.T(c.to.x - x, c.to.y - y, 0.6, 360), opacity: 1 }
                ], 1500 + (i % 5) * 40, { delay: (i % 7) * 40, easing: 'ease-in-out' });
            }
            return 1560;
        }
    ],
    paladin: [
        // Bright Slash: one crescent of light flies from the sword.
        (c, k) => { slash(c, k, 0, -18); return 420; },
        // Twin Blades: two crescents that cross on the shield.
        (c, k) => { slash(c, k, 0, -40); slash(c, k, 110, 40); return 540; },
        // Oath Strike: a giant sword of light comes down from the sky in front of the shield.
        (c, k) => {
            const x = c.to.x - c.to.w * 0.15;
            const sword = k.put('rm-bigsword', { x, y: c.to.y - k.S * 0.3, html: swordSvg(), size: k.S * 1.3 });
            k.play(sword, [
                { transform: k.T(0, -window.innerHeight * 0.7, 1), opacity: 0 },
                { transform: k.T(0, -window.innerHeight * 0.45, 1), opacity: 1, offset: 0.3, easing: 'cubic-bezier(.7,0,1,1)' },
                { transform: k.T(0, 0, 1), opacity: 1, offset: 0.62 },
                { transform: k.T(0, 0, 1), opacity: 1, offset: 0.86 },
                { transform: k.T(0, -k.S * 0.1, 1.1), opacity: 0 }
            ], 1250, { easing: 'linear' });
            k.after(760, () => ring(c, k, { x, y: c.to.y + c.to.h * 0.3 }, 0, k.S * 1.3, true));
            return 780;
        },
        // Battle Bond Blade: the hero's classmates appear beside them as bright shadows, light links
        // them all, and a sword made of all their light swings down onto the shield.
        (c, k) => {
            const band = (c.band || []).slice(0, 4);
            band.forEach((html, i) => {
                const side = i % 2 ? 1 : -1;
                const g = k.put('rm-ghost', { x: c.from.x - k.S * 0.3 + side * k.S * (0.35 + Math.floor(i / 2) * 0.3), y: c.ground - k.S * 0.42, html, size: k.S * 0.7 });
                k.play(g, [
                    { transform: k.T(0, k.S * 0.2, 0.6), opacity: 0 },
                    { transform: k.T(0, 0, 1), opacity: 0.85, offset: 0.2 },
                    { transform: k.T(0, -k.S * 0.05, 1), opacity: 0.85, offset: 0.8 },
                    { transform: k.T(0, -k.S * 0.1, 1), opacity: 0 }
                ], 1700, { delay: i * 90 });
                const link = k.put('rm-link', { x: c.from.x - k.S * 0.3 + side * k.S * (0.35 + Math.floor(i / 2) * 0.3), y: c.ground - k.S * 0.5, size: k.S * 0.1 });
                k.play(link, [
                    { transform: k.T(0, 0, 0.5), opacity: 0 },
                    { transform: k.T(0, 0, 1), opacity: 1, offset: 0.3 },
                    { transform: k.T(c.from.x - (c.from.x - k.S * 0.3 + side * k.S * (0.35 + Math.floor(i / 2) * 0.3)), -k.S * 0.9, 0.6), opacity: 1 }
                ], 700, { delay: 350 + i * 80 });
            });
            const sword = k.put('rm-bigsword rm-bigsword--bond', { x: c.from.x + k.S * 0.2, y: c.from.y - k.S * 1.1, html: swordSvg(), size: k.S * 1.5 });
            sword.style.transformOrigin = '50% 92%';
            k.play(sword, [
                { transform: k.T(0, 0, 0.2, -10), opacity: 0 },
                { transform: k.T(0, 0, 1, -10), opacity: 1, offset: 0.45 },
                { transform: k.T(0, 0, 1.05, -25), opacity: 1, offset: 0.62 },
                { transform: k.T((c.to.x - c.from.x) * 0.75, c.to.y - c.from.y + k.S * 0.5, 1.1, 120), opacity: 1, offset: 0.9 },
                { transform: k.T((c.to.x - c.from.x) * 0.8, c.to.y - c.from.y + k.S * 0.55, 1.15, 130), opacity: 0 }
            ], 1700, { easing: 'cubic-bezier(.5,0,.6,1)' });
            k.after(1500, () => { slash(c, k, 0, -30, true); });
            return 1540;
        }
    ],
    artificer: [
        // Gear Toss: two spinning gears thrown in arcs.
        (c, k) => {
            [0, 1].forEach((i) => k.shoot(k.put('rm-glyph rm-glyph--gear', { ...c.from, html: gearSvg(), size: k.S * 0.3 }), c.from, c.to, { at: 560 + i * 110, delay: i * 110, arc: -k.S * (0.7 - i * 0.35), spin: 720 }));
            return 560;
        },
        // Spark Drill: a drill appears, spins up, and bores into the shield with a trail of sparks.
        (c, k) => {
            const d = k.put('rm-drill', { x: c.from.x + k.S * 0.25, y: c.from.y, html: drillSvg(), size: k.S * 0.5 });
            const ang = Math.atan2(c.to.y - c.from.y, c.to.x - c.from.x) * 180 / Math.PI;
            k.play(d, [
                { transform: k.T(0, 0, 0.3, ang), opacity: 0 },
                { transform: k.T(0, 0, 1, ang), opacity: 1, offset: 0.25 },
                { transform: k.T(-k.S * 0.08, 0, 1, ang), opacity: 1, offset: 0.45, easing: 'cubic-bezier(.6,0,1,1)' },
                { transform: k.T(c.to.x - c.from.x - k.S * 0.45, c.to.y - c.from.y, 1, ang), opacity: 1, offset: 0.85 },
                { transform: k.T(c.to.x - c.from.x - k.S * 0.4, c.to.y - c.from.y, 1.05, ang), opacity: 0 }
            ], 1000, { easing: 'linear' });
            for (let i = 0; i < 6; i++) {
                const x = c.from.x + (c.to.x - c.from.x) * (0.25 + i * 0.12);
                const y = c.from.y + (c.to.y - c.from.y) * (0.25 + i * 0.12);
                spark(c, k, x, y, 500 + i * 50);
            }
            return 860;
        },
        // Clockwork Cannon: the parts fly in and click together in front of the class; it fires a
        // great cog-ball and kicks back in a puff of smoke.
        (c, k) => {
            const at = { x: c.from.x + k.S * 0.45, y: c.ground - k.S * 0.25 };
            const parts = [
                ['rm-part rm-part--barrel', -k.S * 0.9, -k.S * 1.1],
                ['rm-part rm-part--wheel', -k.S * 1.2, k.S * 0.2],
                ['rm-part rm-part--wheel rm-part--back', k.S * 0.1, -k.S * 1.3],
                ['rm-part rm-part--gear', k.S * 0.9, -k.S * 0.9]
            ];
            const box = k.put('rm-cannon', { ...at, size: k.S * 0.8, html: '<span class="rm-cannon__in"></span>' });
            k.play(box, [{ opacity: 1 }, { opacity: 1 }], 1500);
            parts.forEach(([cls, dx, dy], i) => {
                const p = k.put(cls, { x: at.x + dx, y: at.y + dy, size: k.S * 0.8, html: cls.includes('gear') ? gearSvg() : '' });
                k.play(p, [
                    { transform: k.T(0, 0, 0.6, -90), opacity: 0 },
                    { transform: k.T(0, 0, 0.9, -40), opacity: 1, offset: 0.2 },
                    { transform: k.T(-dx, -dy, 1, 0), opacity: 1, offset: 0.55 },
                    { transform: k.T(-dx, -dy, 1, 0), opacity: 1, offset: 0.9 },
                    { transform: k.T(-dx - k.S * 0.12, -dy, 1, -4), opacity: 0 }
                ], 1500, { delay: i * 90, easing: 'cubic-bezier(.3,.7,.4,1)' });
            });
            k.after(880, () => {
                puff(c, k, at.x + k.S * 0.4, at.y - k.S * 0.06);
                k.shoot(k.put('rm-cogball', { x: at.x + k.S * 0.4, y: at.y - k.S * 0.06, html: gearSvg(), size: k.S * 0.36 }), { x: at.x + k.S * 0.4, y: at.y - k.S * 0.06 }, c.to, { at: 340, spin: 540, arc: -k.S * 0.25 });
            });
            return 1220;
        },
        // Grand Machine: a great machine is built in front of the class piece by piece, its eyes
        // light up, and its giant fist flies onto the shield.
        (c, k) => {
            const base = { x: c.from.x - k.S * 0.1, y: c.ground - k.S * 0.75 };
            const pieces = [
                ['rm-mech rm-mech--legs', 0, k.S * 0.55],
                ['rm-mech rm-mech--body', 0, 0],
                ['rm-mech rm-mech--head', 0, -k.S * 0.62],
                ['rm-mech rm-mech--arm', k.S * 0.55, -k.S * 0.05]
            ];
            pieces.forEach(([cls, dx, dy], i) => {
                const p = k.put(cls, { x: base.x + dx, y: base.y + dy, size: k.S, z: 0 });
                k.play(p, [
                    { transform: k.T(0, -window.innerHeight * 0.6), opacity: 0 },
                    { transform: k.T(0, 0) + ' scaleY(.9)', opacity: 1, offset: 0.18 },
                    { transform: k.T(0, 0), opacity: 1, offset: 0.24 },
                    { transform: k.T(0, 0), opacity: 1, offset: 0.9 },
                    { transform: k.T(0, 0), opacity: 0 }
                ], 2000, { delay: i * 200, easing: 'cubic-bezier(.5,0,.9,.6)' });
                k.after(i * 200 + 360, () => dust(c, k, base.x + dx, base.y + dy + k.S * 0.25, 0));
            });
            k.after(1050, () => {
                const fist = k.put('rm-fist', { x: base.x + k.S * 0.75, y: base.y - k.S * 0.05, size: k.S * 0.55, text: '🤜' });
                k.shoot(fist, { x: base.x + k.S * 0.75, y: base.y - k.S * 0.05 }, c.to, { at: 420, sc: [0.8, 1.1, 1.4] });
                for (let i = 0; i < 4; i++) spark(c, k, base.x + k.S * 0.75 + i * k.S * 0.3, base.y, 60 + i * 60);
            });
            return 1470;
        }
    ],
    scholar: [
        // Rune Shot: a glowing rune flies to the shield.
        (c, k) => { k.shoot(k.put('rm-rune', { ...c.from, text: 'ᚱ', size: k.S * 0.3 }), c.from, c.to, { at: 480, arc: -k.S * 0.15, spin: 360 }); return 480; },
        // Word Beam: the hero's book opens; its letters stream out and join into a beam.
        (c, k) => {
            const book = k.put('rm-book', { x: c.from.x + k.S * 0.1, y: c.from.y - k.S * 0.12, text: '📖', size: k.S * 0.38 });
            k.play(book, [{ transform: k.T(0, 0, 0.2) + ' scaleX(.1)', opacity: 0 }, { transform: k.T(0, 0, 1), opacity: 1, offset: 0.2 }, { transform: k.T(0, 0, 1), opacity: 1, offset: 0.85 }, { transform: k.T(0, 0, 0.8), opacity: 0 }], 1300);
            'LIGHT'.split('').forEach((ch, i) => k.shoot(k.put('rm-rune rm-rune--letter', { x: c.from.x + k.S * 0.1, y: c.from.y - k.S * 0.2, text: ch, size: k.S * 0.2 }), { x: c.from.x + k.S * 0.1, y: c.from.y - k.S * 0.2 }, c.to, { at: 700 + i * 50, delay: 200 + i * 70, arc: -k.S * (0.2 + (i % 2) * 0.2) }));
            k.after(640, () => beam(c, k, { x: c.from.x + k.S * 0.1, y: c.from.y - k.S * 0.15 }, c.to, 0.16, 520));
            return 720;
        },
        // Book of Light: a giant book opens high over the shield; its pages flutter and a column of
        // light falls from it.
        (c, k) => {
            const top = { x: c.to.x, y: Math.max(50, c.to.y - k.S * 1.2) };
            const book = k.put('rm-book rm-book--giant', { ...top, text: '📖', size: k.S * 0.9 });
            k.play(book, [
                { transform: k.T(0, -k.S * 0.3, 0.3) + ' scaleX(.1)', opacity: 0 },
                { transform: k.T(0, 0, 1), opacity: 1, offset: 0.3 },
                { transform: k.T(0, 0, 1.05), opacity: 1, offset: 0.85 },
                { transform: k.T(0, -k.S * 0.1, 1.1), opacity: 0 }
            ], 1500);
            for (let i = 0; i < 5; i++) {
                const pg = k.put('rm-page', { x: top.x, y: top.y, size: k.S * 0.18 });
                k.play(pg, [
                    { transform: k.T(0, 0, 0.5), opacity: 0 },
                    { transform: k.T((i - 2) * k.S * 0.3, -k.S * 0.25, 1, (i - 2) * 30), opacity: 1, offset: 0.3 },
                    { transform: k.T((i - 2) * k.S * 0.45, k.S * 0.4, 0.8, (i - 2) * 80), opacity: 0 }
                ], 1100, { delay: 380 + i * 60 });
            }
            const col = k.put('rm-column', { x: c.to.x, y: (top.y + c.to.y) / 2, size: k.S * 0.7 });
            col.style.height = `${Math.max(40, c.to.y - top.y)}px`;
            k.play(col, [
                { transform: 'translate(-50%,-50%) scaleY(0)', transformOrigin: '50% 0', opacity: 0 },
                { transform: 'translate(-50%,-50%) scaleY(1)', opacity: 1, offset: 0.35 },
                { transform: 'translate(-50%,-50%) scaleX(1.3)', opacity: 0 }
            ], 700, { delay: 640 });
            return 880;
        },
        // The Great Library: books circle the hero, open one by one and each sends a ray; the rays
        // join into one great beam of knowledge.
        (c, k) => {
            const n = 8;
            const ctr = { x: c.from.x - k.S * 0.15, y: c.from.y - k.S * 0.2 };
            const spots = [];
            for (let i = 0; i < n; i++) {
                const a = (i / n) * Math.PI * 2;
                const p = { x: ctr.x + Math.cos(a) * k.S * 0.75, y: ctr.y + Math.sin(a) * k.S * 0.45 };
                spots.push(p);
                const b = k.put('rm-book', { x: ctr.x, y: ctr.y, text: ['📕', '📗', '📘', '📙'][i % 4], size: k.S * 0.26 });
                k.play(b, [
                    { transform: k.T(0, 0, 0.2), opacity: 0 },
                    { transform: k.T(p.x - ctr.x, p.y - ctr.y, 1), opacity: 1, offset: 0.25 },
                    { transform: k.T(p.x - ctr.x, p.y - ctr.y - k.S * 0.05, 1.1), opacity: 1, offset: 0.85 },
                    { transform: k.T(p.x - ctr.x, p.y - ctr.y, 0.6), opacity: 0 }
                ], 1900, { delay: i * 60 });
            }
            spots.forEach((p, i) => k.after(650 + i * 70, () => beam(c, k, p, { x: c.to.x, y: c.to.y }, 0.05, 700)));
            k.after(1250, () => beam(c, k, ctr, c.to, 0.34, 700));
            return 1330;
        }
    ],
    vanguard: [
        // Quick Thrust: one lunge of the spear: a long bright line to the shield.
        (c, k) => { beam(c, k, c.from, c.to, 0.1, 460, 'rm-beam--spear'); for (let i = 0; i < 3; i++) spark(c, k, c.to.x - k.S * 0.1, c.to.y + (i - 1) * 14, 200 + i * 40); return 220; },
        // Four Winds: four wind blades curl in from four sides.
        (c, k) => {
            [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([sx, sy], i) => {
                const st = { x: c.to.x + sx * k.S * 1.1, y: c.to.y + sy * k.S * 0.8 };
                const w = k.put('rm-crescent rm-crescent--wind', { ...st, size: k.S * 0.5 });
                k.play(w, [
                    { transform: k.T(0, 0, 0.4, sx * 90), opacity: 0 },
                    { transform: k.T(0, 0, 1, sx * 140), opacity: 1, offset: 0.3 },
                    { transform: k.T(c.to.x - st.x, c.to.y - st.y, 0.8, sx * 400), opacity: 1 }
                ], 600, { delay: 150 + i * 90, easing: 'cubic-bezier(.5,0,.9,1)' });
            });
            return 750 + 30;
        },
        // Banner Charge: the banner is planted, the hero charges across the field in a cloud of dust.
        (c, k) => {
            const fx0 = c.from.x - k.S * 1.05;
            const flag = k.put('rm-banner', { x: fx0, y: c.ground - k.S * 0.55, html: bannerSvg(c.color), size: k.S * 0.9, z: 1 });
            k.play(flag, [{ transform: k.T(0, -k.S * 0.6, 1), opacity: 0 }, { transform: k.T(0, 0, 1), opacity: 1, offset: 0.15 }, { transform: k.T(0, 0, 1), opacity: 1, offset: 0.9 }, { transform: k.T(0, 0, 1), opacity: 0 }], 1500);
            k.after(130, () => dust(c, k, fx0, c.ground, 0));
            for (let i = 0; i < 6; i++) dust(c, k, c.from.x + (c.to.x - c.from.x) * (i / 6), c.ground, 300 + i * 70);
            ghosts(c, k, 3, 340);
            for (let i = 0; i < 3; i++) {
                const st = k.put('rm-streak rm-streak--wide', { x: c.from.x, y: c.from.y + (i - 1) * k.S * 0.18, size: k.S });
                k.play(st, [{ transform: 'translate(0,-50%) scaleX(.1)', opacity: 0 }, { transform: `translate(${(c.to.x - c.from.x) * 0.45}px,-50%) scaleX(1)`, opacity: 1, offset: 0.5 }, { transform: `translate(${c.to.x - c.from.x - k.S}px, calc(-50% + ${c.to.y - c.from.y}px)) scaleX(.3)`, opacity: 0 }], 480, { delay: 300 + i * 50, easing: 'ease-in' });
            }
            return 780;
        },
        // Storm of Four Arts: fire, water, leaf and light orbit the hero, then spin into one storm
        // that rolls onto the shield.
        (c, k) => {
            const els = ['🔥', '💧', '🍃', '✨'];
            els.forEach((e, i) => {
                const o = k.put('rm-glyph rm-glyph--element', { ...c.from, text: e, size: k.S * 0.3 });
                const frames = [{ transform: k.T(0, 0, 0.2), opacity: 0 }];
                for (let s = 1; s <= 6; s++) {
                    const a = (i / 4) * Math.PI * 2 + s * 1.1;
                    frames.push({ transform: k.T(Math.cos(a) * k.S * 0.55, Math.sin(a) * k.S * 0.35, 1), opacity: 1, offset: (s / 6) * 0.7 });
                }
                frames.push({ transform: k.T(c.to.x - c.from.x, c.to.y - c.from.y, 0.8, 720), opacity: 1 });
                k.play(o, frames, 1500, { delay: i * 40, easing: 'linear' });
            });
            const storm = k.put('rm-storm', { ...c.from, size: k.S * 0.9 });
            k.play(storm, [
                { transform: k.T(0, 0, 0.2), opacity: 0 },
                { transform: k.T(0, 0, 1, 360), opacity: 0.9, offset: 0.65 },
                { transform: k.T(c.to.x - c.from.x, c.to.y - c.from.y, 1.3, 1080), opacity: 1, offset: 0.95 },
                { transform: k.T(c.to.x - c.from.x, c.to.y - c.from.y, 1.5, 1100), opacity: 0 }
            ], 1580, { easing: 'cubic-bezier(.4,0,.7,1)' });
            return 1500;
        }
    ],
    nomad: [
        // Wind Step: the hero dashes in a blink, leaving shadows of themself along the way.
        (c, k) => {
            ghosts(c, k, 4, 0);
            for (let i = 0; i < 3; i++) {
                const s = k.put('rm-streak', { x: c.from.x, y: c.from.y + (i - 1) * k.S * 0.15, size: k.S });
                k.play(s, [{ transform: 'translate(0,-50%) scaleX(.1)', opacity: 0 }, { transform: `translate(${(c.to.x - c.from.x) * 0.5}px,-50%) scaleX(1)`, opacity: 1, offset: 0.5 }, { transform: `translate(${c.to.x - c.from.x - k.S}px, calc(-50% + ${c.to.y - c.from.y}px)) scaleX(.2)`, opacity: 0 }], 420, { delay: i * 40, easing: 'ease-in' });
            }
            return 380;
        },
        // Comet Dash: the hero becomes a comet with a long tail.
        (c, k) => { ghosts(c, k, 2, 0); comet(c, k, [c.from, { x: (c.from.x + c.to.x) / 2, y: Math.min(c.from.y, c.to.y) - k.S * 0.5 }, c.to], 560, 60, '', 0.45); return 640; },
        // Road Runner: a road of light draws itself to the shield, footprints run along it, the comet follows.
        (c, k) => {
            const mx = (c.from.x + c.to.x) / 2;
            const d = `M${c.from.x},${c.ground} Q${mx},${c.ground + k.S * 0.15} ${c.to.x - c.to.w * 0.2},${c.to.y + c.to.h * 0.2}`;
            const road = k.svg(`<path class="rm-road" d="${d}" pathLength="100"/>`);
            k.play(road, [{ opacity: 1 }, { opacity: 1, offset: 0.85 }, { opacity: 0 }], 1400);
            for (let i = 1; i <= 5; i++) {
                const t = i / 6;
                const x = (1 - t) * (1 - t) * c.from.x + 2 * (1 - t) * t * mx + t * t * (c.to.x - c.to.w * 0.2);
                const y = (1 - t) * (1 - t) * c.ground + 2 * (1 - t) * t * (c.ground + k.S * 0.15) + t * t * (c.to.y + c.to.h * 0.2);
                const f = k.put('rm-step', { x, y: y - 6, text: '👣', size: k.S * 0.14 });
                k.play(f, [{ opacity: 0, transform: k.T(0, 0, 0.4) }, { opacity: 1, transform: k.T(0, 0, 1), offset: 0.2 }, { opacity: 0, transform: k.T(0, 0, 1) }], 800, { delay: 300 + i * 80 });
            }
            k.after(650, () => comet(c, k, [{ x: c.from.x, y: c.ground - k.S * 0.2 }, { x: mx, y: c.ground - k.S * 0.05 }, c.to], 420));
            return 1080;
        },
        // The Endless Road: a road of light loops across the whole sky; the hero rides it as a comet
        // all the way round and lands on the shield.
        (c, k) => {
            const W = window.innerWidth;
            const top = Math.max(60, c.to.y - k.S * 1.6);
            const pts = [c.from, { x: W * 0.2, y: top }, { x: W * 0.5, y: top - k.S * 0.3 }, { x: W * 0.8, y: top + k.S * 0.2 }, { x: c.to.x + k.S * 0.6, y: c.to.y - k.S * 0.7 }, c.to];
            const d = `M${pts[0].x},${pts[0].y} C${pts[1].x},${pts[1].y} ${pts[2].x},${pts[2].y} ${pts[3].x},${pts[3].y} S${pts[4].x},${pts[4].y} ${pts[5].x},${pts[5].y}`;
            const road = k.svg(`<path class="rm-road rm-road--sky" d="${d}" pathLength="100"/>`);
            k.play(road, [{ opacity: 1 }, { opacity: 1, offset: 0.85 }, { opacity: 0 }], 1900);
            k.after(500, () => comet(c, k, pts, 1000));
            return 1520;
        }
    ],
    patron: [
        // Kind Heart: one heart floats over and bursts on the shield.
        (c, k) => { k.shoot(k.put('rm-glyph rm-glyph--heart', { ...c.from, text: '💖', size: k.S * 0.3 }), c.from, c.to, { at: 620, arc: -k.S * 0.6 }); return 620; },
        // Heart Rain: hearts fall from the sky over the shield.
        (c, k) => {
            for (let i = 0; i < 9; i++) {
                const sx = c.to.x + ((i * 47) % 200) - 100;
                const sy = Math.max(10, c.to.y - k.S * 1.4 - (i % 3) * 30);
                k.shoot(k.put('rm-glyph rm-glyph--heart', { x: sx, y: sy, text: i % 3 ? '💗' : '💖', size: k.S * 0.2 }), { x: sx, y: sy }, { x: c.to.x + (i - 4) * 10, y: c.to.y }, { at: 640 + i * 50, delay: 160 + i * 50 });
            }
            return 700;
        },
        // Helping Hands: glowing hands rise out of the ground under the shield and push it back.
        (c, k) => {
            [-1, 1].forEach((side, i) => {
                const h = k.put('rm-hand', { x: c.to.x + side * c.to.w * 0.35, y: c.to.y + c.to.h * 0.35, text: side < 0 ? '🫲' : '🫱', size: k.S * 0.55 });
                k.play(h, [
                    { transform: k.T(0, k.S * 0.6, 0.4), opacity: 0 },
                    { transform: k.T(0, 0, 1), opacity: 1, offset: 0.45 },
                    { transform: k.T(side * -k.S * 0.12, -k.S * 0.08, 1.15), opacity: 1, offset: 0.65 },
                    { transform: k.T(0, 0, 1), opacity: 0 }
                ], 1300, { delay: 120 + i * 80, easing: 'cubic-bezier(.3,1.4,.5,1)' });
            });
            for (let i = 0; i < 5; i++) k.shoot(k.put('rm-glyph rm-glyph--heart', { ...c.from, text: '💗', size: k.S * 0.14 }), c.from, { x: c.to.x + (i - 2) * 16, y: c.to.y + c.to.h * 0.3 }, { at: 700, delay: i * 60, arc: -k.S * 0.3 });
            return 800;
        },
        // Gift of Light: a great gift drops in front of the shield, its ribbon unties, the lid flies
        // and a fountain of light and hearts bursts out over the shield.
        (c, k) => {
            const at = { x: c.to.x - c.to.w * 0.6, y: c.to.y + c.to.h * 0.08 };
            const box = k.put('rm-gift', { ...at, html: giftSvg(), size: k.S * 0.8 });
            k.play(box, [
                { transform: k.T(0, -window.innerHeight * 0.7, 1), opacity: 0 },
                { transform: k.T(0, 0, 1) + ' scaleY(.85)', opacity: 1, offset: 0.3 },
                { transform: k.T(0, 0, 1), opacity: 1, offset: 0.38 },
                { transform: k.T(0, 0, 1.06, -3), opacity: 1, offset: 0.6 },
                { transform: k.T(0, 0, 1.06, 3), opacity: 1, offset: 0.7 },
                { transform: k.T(0, 0, 1), opacity: 1, offset: 0.9 },
                { transform: k.T(0, 0, 0.9), opacity: 0 }
            ], 2000, { easing: 'cubic-bezier(.5,0,.6,1)' });
            k.after(620, () => dust(c, k, at.x, at.y + k.S * 0.35, 0));
            k.after(1250, () => {
                const glow = k.put('rm-fountain', { x: at.x, y: at.y - k.S * 0.3, size: k.S * 1.1 });
                k.play(glow, [{ transform: k.T(0, k.S * 0.3, 0.2) + ' scaleY(.2)', opacity: 0 }, { transform: k.T(0, -k.S * 0.3, 1), opacity: 1, offset: 0.35 }, { transform: k.T(0, -k.S * 0.4, 1.3), opacity: 0 }], 800);
                for (let i = 0; i < 10; i++) {
                    const h = k.put('rm-glyph rm-glyph--heart', { ...at, text: i % 2 ? '💖' : '✨', size: k.S * 0.2 });
                    k.shoot(h, at, { x: c.to.x + (i - 5) * 14, y: c.to.y }, { at: 420 + i * 30, delay: i * 30, arc: -k.S * (0.6 + (i % 3) * 0.3) });
                }
            });
            return 1600;
        }
    ],
    adventurer: [
        // Star Strike: one star thrown.
        (c, k) => { k.shoot(k.put('rm-glyph rm-glyph--star', { ...c.from, text: '⭐', size: k.S * 0.28 }), c.from, c.to, { at: 520, arc: -k.S * 0.4, spin: 360 }); return 520; },
        // Shooting Stars: three stars dive out of the sky with tails.
        (c, k) => {
            for (let i = 0; i < 3; i++) comet(c, k, [{ x: c.to.x - k.S * (1.6 + i * 0.3), y: Math.max(20, c.to.y - k.S * (1.5 - i * 0.2)) }, { x: c.to.x - k.S * 0.6, y: c.to.y - k.S * 0.7 }, { x: c.to.x + (i - 1) * 14, y: c.to.y }], 520, i * 110, '⭐');
            return 740;
        },
        // Star Burst: a big star swells over the hero and bursts into a shower of stars.
        (c, k) => {
            const top = { x: c.from.x, y: c.from.y - k.S * 0.75 };
            const big = k.put('rm-glyph rm-glyph--star', { ...top, text: '🌟', size: k.S * 0.55 });
            k.play(big, [{ transform: k.T(0, 0, 0.1), opacity: 0 }, { transform: k.T(0, 0, 1.3, 90), opacity: 1, offset: 0.7 }, { transform: k.T(0, 0, 1.8, 120), opacity: 0 }], 650);
            for (let i = 0; i < 10; i++) k.shoot(k.put('rm-glyph rm-glyph--star', { ...top, text: i % 2 ? '✦' : '⭐', size: k.S * 0.24 }), top, { x: c.to.x + (i - 4) * 12, y: c.to.y + ((i % 3) - 1) * 12 }, { at: 1040 + i * 35, delay: 560 + i * 35, arc: -k.S * (0.4 + (i % 4) * 0.2), spin: 300 });
            return 1050;
        },
        // Supernova: a small star lands on the shield and swells until it fills the sky with light,
        // then bursts into a ring.
        (c, k) => {
            const star = k.put('rm-nova', { ...c.to, size: k.S * 0.4 });
            k.play(star, [
                { transform: k.T(0, 0, 0.1), opacity: 0 },
                { transform: k.T(0, 0, 1), opacity: 1, offset: 0.2 },
                { transform: k.T(0, 0, 0.8), opacity: 1, offset: 0.3 },
                { transform: k.T(0, 0, 2.6), opacity: 1, offset: 0.8 },
                { transform: k.T(0, 0, 5.5), opacity: 0 }
            ], 1600, { easing: 'linear' });
            k.shoot(k.put('rm-glyph rm-glyph--star', { ...c.from, text: '⭐', size: k.S * 0.25 }), c.from, c.to, { at: 330, arc: -k.S * 0.5 });
            return 1300;
        }
    ]
};

// ─── Small parts shared by the moves ────────────────────────────────────────

function dust(c, k, x, y, delay) {
    const d = k.put('rm-dust', { x, y, size: k.S * 0.3 });
    k.play(d, [{ transform: k.T(0, 0, 0.3), opacity: 0 }, { transform: k.T(0, -k.S * 0.05, 1), opacity: 0.8, offset: 0.3 }, { transform: k.T(0, -k.S * 0.12, 1.5), opacity: 0 }], 600, { delay });
}

/** Shadows of the hero (their own standee, see-through) left along the dash to the shield. */
function ghosts(c, k, n, delay) {
    if (!c.heroHtml) return;
    const H = k.S;
    for (let i = 1; i <= n; i++) {
        const t = i / (n + 1);
        const x = c.from.x - H * 0.4 + (c.to.x - c.from.x - H * 0.4) * t;
        const y = c.ground - H * 0.5 + (c.to.y - c.ground + H * 0.3) * t * 0.5;
        const g = k.put('rm-ghost rm-ghost--dash', { x, y, html: c.heroHtml, size: H });
        k.play(g, [{ transform: k.T(0, 0, 1) + ' skewX(-12deg)', opacity: 0 }, { transform: k.T(0, 0, 1) + ' skewX(-12deg)', opacity: 0.55, offset: 0.15 }, { transform: k.T(H * 0.2, 0, 1) + ' skewX(-12deg)', opacity: 0 }], 520, { delay: delay + i * 55 });
    }
}

function spark(c, k, x, y, delay) {
    const s = k.put('rm-spark', { x, y, size: k.S * 0.08 });
    k.play(s, [{ transform: k.T(0, 0, 0.2), opacity: 0 }, { transform: k.T(0, 0, 1), opacity: 1, offset: 0.2 }, { transform: k.T((delay % 3 - 1) * 20, 26, 0.3), opacity: 0 }], 420, { delay });
}

function puff(c, k, x, y) {
    for (let i = 0; i < 4; i++) {
        const p = k.put('rm-puff', { x, y, size: k.S * 0.3 });
        k.play(p, [{ transform: k.T(0, 0, 0.3), opacity: 0.9 }, { transform: k.T(-20 - i * 14, -14 - i * 8, 1.4), opacity: 0 }], 700, { delay: i * 40 });
    }
}

function ring(c, k, at, delay, size, ground = false) {
    const r = k.put(`rm-ring${ground ? ' rm-ring--ground' : ''}`, { ...at, size });
    k.play(r, [{ transform: k.T(0, 0, 0.1), opacity: 1 }, { transform: k.T(0, 0, 1), opacity: 0 }], 600, { delay });
}

/** A beam of light from a to b; `thick` is its width as a share of the hero's height. */
function beam(c, k, a, b, thick, ms, extra = '') {
    const len = Math.hypot(b.x - a.x, b.y - a.y);
    const ang = Math.atan2(b.y - a.y, b.x - a.x);
    const el = k.put(`rm-beam ${extra}`, { x: a.x, y: a.y });
    el.style.width = `${len}px`;
    el.style.height = `${Math.max(4, k.S * thick)}px`;
    k.play(el, [
        { transform: `translateY(-50%) rotate(${ang}rad) scaleX(0)`, opacity: 1 },
        { transform: `translateY(-50%) rotate(${ang}rad) scaleX(1)`, opacity: 1, offset: 0.4 },
        { transform: `translateY(-50%) rotate(${ang}rad) scaleX(1) scaleY(1.3)`, opacity: 0 }
    ], ms, { easing: 'cubic-bezier(.2,.8,.3,1)' });
}

/** A zig-zag bolt drawn from a to b. */
function bolt(c, k, a, b, delay) {
    const n = 7;
    const pts = [];
    for (let i = 0; i <= n; i++) {
        const t = i / n;
        const off = i === 0 || i === n ? 0 : (i % 2 ? 1 : -1) * k.S * 0.12;
        const nx = -(b.y - a.y);
        const ny = b.x - a.x;
        const l = Math.hypot(nx, ny) || 1;
        pts.push(`${(a.x + (b.x - a.x) * t + (nx / l) * off).toFixed(1)},${(a.y + (b.y - a.y) * t + (ny / l) * off).toFixed(1)}`);
    }
    const el = k.svg(`<polyline class="rm-bolt" points="${pts.join(' ')}" pathLength="100"/><polyline class="rm-bolt rm-bolt--core" points="${pts.join(' ')}" pathLength="100"/>`);
    k.play(el, [{ opacity: 0 }, { opacity: 1, offset: 0.1 }, { opacity: 1, offset: 0.6 }, { opacity: 0 }], 520, { delay });
}

/** A crescent of light from the hero's sword. */
function slash(c, k, delay, tilt, big = false) {
    const el = k.put(`rm-crescent${big ? ' rm-crescent--big' : ''}`, { ...c.from, size: k.S * (big ? 1.2 : 0.6) });
    const dx = c.to.x - c.from.x;
    const dy = c.to.y - c.from.y;
    k.play(el, [
        { transform: k.T(0, 0, 0.4, tilt), opacity: 0 },
        { transform: k.T(dx * 0.15, dy * 0.15, 1, tilt), opacity: 1, offset: 0.2 },
        { transform: k.T(dx, dy, 1.15, tilt), opacity: 1, offset: 0.85 },
        { transform: k.T(dx + 20, dy, 1.3, tilt), opacity: 0 }
    ], 480, { delay, easing: 'cubic-bezier(.4,0,.8,1)' });
}

/** A comet (a glowing head with a tail) along a path of points. */
function comet(c, k, pts, ms, delay = 0, text = '', size = 0.3) {
    const el = k.put('rm-comet', { ...pts[0], size: k.S * size, text });
    const frames = pts.map((p, i) => {
        const nx = pts[Math.min(pts.length - 1, i + 1)];
        const pv = pts[Math.max(0, i - 1)];
        const ang = Math.atan2(nx.y - pv.y, nx.x - pv.x) * 180 / Math.PI;
        return { transform: k.T(p.x - pts[0].x, p.y - pts[0].y, i === 0 ? 0.5 : 1, ang), opacity: i === 0 ? 0 : 1, offset: i / (pts.length - 1) };
    });
    k.play(el, frames, ms, { delay, easing: 'linear' });
}

// ─── Drawn things ───────────────────────────────────────────────────────────

function shieldSvg() {
    return '<svg viewBox="0 0 60 70"><path d="M4,10 C4,6 56,6 56,10 L56,32 C56,54 30,66 30,66 C30,66 4,54 4,32 Z" fill="color-mix(in srgb, var(--art) 55%, #fff)" fill-opacity=".85" stroke="#fff" stroke-width="3"/><path d="M30,12 L30,58 M12,30 L48,30" stroke="#fff" stroke-width="5" stroke-linecap="round"/></svg>';
}
function sigilSvg() {
    return '<svg viewBox="-50 -50 100 100"><circle r="46" fill="none" stroke="var(--art)" stroke-width="3"/><circle r="38" fill="none" stroke="#fff" stroke-width="1.6" stroke-dasharray="4 5"/><path d="M0,-38 L22,30 L-36,-12 L36,-12 L-22,30 Z" fill="none" stroke="#fde68a" stroke-width="2.4"/><circle r="10" fill="#fff" opacity=".8"/></svg>';
}
function swordSvg() {
    return '<svg viewBox="0 0 40 120"><path d="M20,2 L28,14 L28,82 L12,82 L12,14 Z" fill="#fff" fill-opacity=".92" stroke="var(--art)" stroke-width="3"/><path d="M20,10 L20,78" stroke="var(--art)" stroke-width="2"/><path d="M2,82 L38,82 L38,90 L2,90 Z" fill="#fde68a" stroke="var(--art)" stroke-width="2.4"/><rect x="16" y="90" width="8" height="20" rx="3" fill="#fde68a"/><circle cx="20" cy="114" r="5" fill="var(--art)"/></svg>';
}
function gearSvg() {
    return '<svg viewBox="-50 -50 100 100"><g fill="#d6d3d1" stroke="#1b1630" stroke-width="4"><path d="M-8,-48 L8,-48 L10,-34 L22,-29 L33,-38 L44,-27 L35,-16 L40,-4 L48,-2 L48,14 L35,16 L30,28 L38,38 L27,49 L16,40 L4,44 L2,48 L-14,48 L-16,35 L-28,30 L-38,38 L-49,27 L-40,16 L-44,4 L-48,2 L-48,-14 L-35,-16 L-30,-28 L-38,-38 L-27,-49 L-16,-40 L-4,-44 Z"/></g><circle r="16" fill="var(--art)" stroke="#1b1630" stroke-width="4"/><circle r="6" fill="#1b1630"/></svg>';
}
function drillSvg() {
    return '<svg viewBox="0 0 100 50"><rect x="2" y="12" width="30" height="26" rx="5" fill="var(--art)" stroke="#1b1630" stroke-width="3"/><path d="M32,6 L98,25 L32,44 Z" fill="#cbd5e1" stroke="#1b1630" stroke-width="3"/><path d="M44,10 L52,40 M60,15 L66,36 M76,20 L80,31" stroke="#64748b" stroke-width="3"/></svg>';
}
function bannerSvg(color) {
    return `<svg viewBox="0 0 60 120"><path d="M10,4 L10,118" stroke="#7c4a1e" stroke-width="5"/><path class="rm-banner__cloth" d="M12,8 L58,14 L48,34 L58,54 L12,58 Z" fill="${color}" stroke="#1b1630" stroke-width="3"/><path d="M30,24 c-3,0 -5,4 -3,7 c-4,-1 -6,3 -3,5 l6,0 l6,0 c3,-2 1,-6 -3,-5 c2,-3 0,-7 -3,-7 Z" fill="#fde68a"/></svg>`;
}
function giftSvg() {
    return '<svg viewBox="0 0 100 100"><rect x="10" y="40" width="80" height="56" rx="6" fill="var(--art)" stroke="#1b1630" stroke-width="4"/><rect x="4" y="26" width="92" height="18" rx="4" fill="color-mix(in srgb, var(--art) 70%, #fff)" stroke="#1b1630" stroke-width="4"/><rect x="44" y="26" width="12" height="70" fill="#fde68a" stroke="#1b1630" stroke-width="3"/><path d="M50,26 C36,8 22,14 30,24 Z M50,26 C64,8 78,14 70,24 Z" fill="#fde68a" stroke="#1b1630" stroke-width="3"/></svg>';
}
