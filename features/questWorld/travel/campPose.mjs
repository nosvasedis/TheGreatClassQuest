/**
 * How a Living Hero moves when it is seen close up at its class's fire: for one moment, which of its pictures are shown
 * and where each is, turned at its own joint. Same joints and places as heroPose.mjs. An act swells and settles, so one
 * always flows into the next. `side` −1 / 1: where the one it is about stands. Pure.
 */
import { about, HANG, JOINT as HERO } from './heroPose.mjs';

const JOINT = { feet: [0.5, 0.94], sway: [0.5, 0.63], look: [0.5, 0.6], tail: [0.46, 0.78], armL: HERO.armL, armR: HERO.armR, back: [0.5, 0.62] };
/** A teacher's own figure (functions/livingHero/teacher.mjs): longer legs, higher joints. */
const GROWN = { sway: [0.5, 0.49], look: [0.5, 0.475], armL: [0.4333, 0.5417], armR: [0.5648, 0.538], elbowL: [0.3731, 0.5213], elbowR: [0.6306, 0.5148] };
const GROWN_HANG = { L: [87, 65], R: [88, 60] };
const TAU = Math.PI * 2;
const then = (m, n) => [m[0] * n[0] + m[2] * n[1], m[1] * n[0] + m[3] * n[1], m[0] * n[2] + m[2] * n[3], m[1] * n[2] + m[3] * n[3], m[0] * n[4] + m[2] * n[5] + m[4], m[1] * n[4] + m[3] * n[5] + m[5]];
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const smooth = (v) => { const k = clamp(v); return k * k * (3 - 2 * k); };
const beat = (t, seconds, late = 0) => Math.sin((t / seconds + late) * TAU);
const leap = (v) => Math.max(0, Math.sin(v * TAU));

/** Each act adds to a resting body: turn, dx, dy, sx, sy about the feet; lean of the chest; head; how high the arms are (0–1) and their swing. */
export const ACTS = Object.freeze({
    talk: (b, { t, s }) => { b.turn += beat(t, 2.9) * 1.8; b.swingL += beat(s, 1.25) * 15 + 9; b.swingR -= beat(s, 1.45, 0.3) * 12; b.headTurn += beat(s, 1.1) * 2.2; },
    explain: (b, { s, side }) => { b.turn += beat(s, 2.1) * 2.6; b[side > 0 ? 'armR' : 'armL'] = 0.62 + 0.38 * beat(s, 1.7); b.headTurn += beat(s, 0.9) * 2; },
    wave: (b, { s }) => { b.armL = 1; b.swingL += beat(s, 0.52) * 15; b.turn += beat(s, 1.04) * 1.6; },
    cheer: (b, { s }) => { const up = leap(s / 1.24); b.dy -= up * 0.12; b.sy += up * 0.03 - (up ? 0 : 0.02); b.armL = b.armR = 1; b.swingL += beat(s, 0.42) * 7; b.swingR -= beat(s, 0.42) * 7; b.merry = 1; },
    hop: (b, { s }) => { const up = leap(s / 0.96); b.dy -= up * 0.09; b.sy += up ? up * 0.03 : -0.03; b.merry = 1; },
    clap: (b, { s }) => { const c = Math.abs(beat(s, 0.72)); b.armL = b.armR = 0.86; b.swingL += 14 + c * 20; b.swingR -= 14 + c * 20; b.dy -= (1 - c) * 0.008; },
    giggle: (b, { s }) => { b.dy -= Math.abs(beat(s, 0.24)) * 0.013; b.headTurn += beat(s, 0.8) * 3; b.merry = 1; },
    laugh: (b, { s, side }) => { b.turn -= side * 4; b.dy -= Math.abs(beat(s, 0.26)) * 0.016; b.headY -= 0.012; b.swingL += 12; b.swingR -= 12; b.merry = 1; },
    nod: (b, { s }) => { b.headY += Math.max(0, beat(s, 0.62)) * 0.02; },
    sway: (b, { t }) => { b.turn += beat(t, 2.6) * 5.5; b.headTurn += beat(t, 2.6, -0.08) * 5; b.armL = 0.5 + 0.12 * beat(t, 1.3); b.merry = 0.4; },
    dance: (b, { t, seed }) => { const late = seed > 0.5 ? 0.5 : 0; b.turn += beat(t, 1.04, late) * 8; b.dy -= Math.abs(beat(t, 1.04)) * 0.045; b.armL = 0.6 + 0.4 * beat(t, 1.04, late); b.armR = 0.6 - 0.4 * beat(t, 1.04, late); b.headTurn -= beat(t, 1.04, late) * 5; b.merry = 1; },
    spin: (b, { s, long }) => { const k = smooth(s / Math.max(0.6, long - 0.1)); const c = Math.cos(k * TAU * 2); b.flip = Math.sign(c || 1) * Math.max(0.12, Math.abs(c)); b.dy -= Math.sin(k * Math.PI) * 0.05; b.armL = b.armR = 1; b.merry = 1; },
    proud: (b, { s }) => { b.sy += 0.045; b.sx += 0.02; b.headY -= 0.014; b.hold = 1; b.armR = 1; b.swingL += 16; b.turn += beat(s, 3) * 1.2; },
    stomp: (b, { s }) => { const up = leap(s / 1.1); b.dy -= up * 0.07; b.sy -= up ? 0 : 0.035; b.sx += up ? 0 : 0.03; b.swingL += 24; b.swingR -= 24; },
    roar: (b, { s }) => { b.sy += 0.06; b.sx += 0.06; b.armL = b.armR = 0.95; b.swingL += beat(s, 0.3) * 4; b.dx += beat(s, 0.13) * 0.004; b.headY -= 0.012; },
    lean: (b, { side }) => { b.turn += side * 6.5; b.headTurn += side * 4; },
    whisper: (b, { side, s }) => { b.turn += side * 9; b.headTurn += side * 5; b[side > 0 ? 'armR' : 'armL'] = 0.55; b.headY += Math.max(0, beat(s, 0.8)) * 0.006; },
    five: (b, { side, s }) => { const hit = smooth((s - 0.35) / 0.45); b.turn += side * (3 + hit * 6); b.dy -= Math.sin(clamp((s - 0.35) / 0.7) * Math.PI) * 0.09; b[side > 0 ? 'armR' : 'armL'] = 1; b[side > 0 ? 'swingR' : 'swingL'] += side * hit * 14; b.merry = 1; },
    raise: (b, { s }) => { b.armR = 1; b.hold = 1; b.dy -= Math.abs(beat(s, 1.2)) * 0.03; b.sy += 0.02; b.merry = 0.6; },
    bow: (b, { s, long }) => { const k = Math.sin(clamp(s / long) * Math.PI); b.sy -= k * 0.075; b.headY += k * 0.045; b.swingL += k * 30; b.swingR -= k * 30; },
    shiver: (b, { t }) => { b.dx += Math.sin(t * 46) * 0.0035; b.sy -= 0.02; b.swingL -= 9; b.swingR += 9; b.headY += 0.01; },
    sleep: (b, { t }) => { b.headTurn += 9 + beat(t, 5) * 2; b.headY += 0.022; b.turn += 2.4; b.sy -= 0.012; },
    warm: (b, { side, t }) => { b.turn += side * 3.4; b.swingL += -12 + beat(t, 1.9) * 4; b.swingR += 12 - beat(t, 2.1) * 4; b.headY += 0.006; },
    point: (b, { side }) => { b[side > 0 ? 'armR' : 'armL'] = 1; b[side > 0 ? 'swingR' : 'swingL'] += side * 16; b.headTurn += side * 5; b.headY -= 0.008; },
    look: (b, { side }) => { b.headY -= 0.014; b.headTurn += side * 4; b.sy += 0.012; },
    startle: (b, { s, side }) => { b.dy -= Math.sin(clamp(s / 0.42) * Math.PI) * 0.055; b.turn -= side * 4.5; b.sy += 0.03; b.armL = b.armR = 0.6; },
    power: (b, { s }) => { const down = Math.sin(clamp(s / 0.5) * Math.PI); const up = Math.sin(clamp((s - 0.46) / 0.9) * Math.PI); b.sy += up * 0.05 - down * 0.12; b.sx += down * 0.07; b.dy -= up * 0.17; b.armL = b.armR = smooth((s - 0.36) / 0.2); b.hold = b.armR; b.merry = 1; },
    munch: (b, { s, side }) => { b.turn += side * 2; b.headY += Math.abs(beat(s, 0.5)) * 0.008; b.armL = 0.5; b.merry = 0.3; },
    roast: (b, { side, t }) => { b.turn += side * 4.5; b[side > 0 ? 'swingR' : 'swingL'] -= side * 34; b.headTurn += side * 3; b.dy += beat(t, 3.1) * 0.002; }
});
export const RESTING = 'rest';

/**
 * The hero's pictures from back to front: [[name, place]]. `acts` = [{ act, s, long, side }] (one, or two that overlap);
 * `face` one of rest, joy, wow, fierce, tender, blink; `gaze` −1 … 1; `talk`: the mouth moves; `ease`: how lively it breathes.
 */
export function poseCamp({ t = 0, seed = 0, acts = [], face = 'rest', gaze = [0, 0], talk = false, holds = false, wings = false, still = false, grown = false } = {}) {
    const J = grown ? { ...JOINT, ...GROWN } : JOINT; const limb = grown ? GROWN : HERO; const hang = grown ? GROWN_HANG : HANG;
    const late = seed * 5.7; const time = still ? 0 : t;
    const b = { turn: 0, dx: 0, dy: 0, sx: 1, sy: 1, lean: 0, headTurn: 0, headY: 0, armL: 0, armR: 0, swingL: beat(time, 3.6, late + 0.1) * 2.6, swingR: -beat(time, 3.6, late + 0.1) * 2.6, hold: 0, merry: 0, flip: 1 };
    acts.forEach(({ act, s, long = 2, side = 1 }) => {
        const play = ACTS[act]; if (!play || still) return;
        const own = { ...b, armL: 0, armR: 0, hold: 0, merry: 0, flip: 1 }; play(own, { t: time, s, long, side, seed });
        const k = Math.min(smooth(s / 0.26), smooth((long - s) / 0.34)); if (k <= 0) return;
        Object.keys(b).forEach((name) => { if (['armL', 'armR', 'hold', 'merry'].includes(name)) b[name] = Math.max(b[name], own[name] * k); else if (name === 'flip') b.flip = own.flip === 1 ? b.flip : own.flip; else b[name] += (own[name] - b[name]) * k; });
    });
    // A grown-up moves with less bounce.
    if (grown) { b.dy *= 0.4; b.turn *= 0.6; b.headTurn *= 0.7; b.headY *= 0.7; b.sy = 1 + (b.sy - 1) * 0.5; b.sx = 1 + (b.sx - 1) * 0.5; }
    const rig = about(JOINT.feet, { turn: b.turn, dx: b.dx, dy: b.dy, sx: b.sx * b.flip, sy: b.sy });
    const up = then(rig, about(JOINT.feet, { sy: 1 + beat(time, 3.6, late) * 0.011, sx: 1 - beat(time, 3.6, late) * 0.004 }));
    const sway = then(up, about(J.sway, { turn: beat(time, 6.4, late) * 1.2 + b.lean }));
    const head = then(sway, about(J.look, { turn: b.headTurn + gaze[0] * 2.4, dx: gaze[0] * 0.011, dy: b.headY + gaze[1] * 0.007 }));
    const features = then(head, [1, 0, 0, 1, gaze[0] * 0.005, gaze[1] * 0.0035]); const front = then(head, [1, 0, 0, 1, gaze[0] * 0.002, gaze[1] * 0.0012]);
    // Unfold the same two joints as the walking figure. Only the hand
    // waves at full extension. Wings turn as one piece.
    const arm = (letter, way) => {
        const lift = clamp(b[`arm${letter}`]);
        const swing = b[`swing${letter}`];
        const pivot = limb[`arm${letter}`];
        if (!lift) return [`arm${letter}`, then(up, about(pivot, { turn: swing }))];
        const [drop, fold] = hang[wings ? 'wing' : letter];
        const wrist = wings ? 0 : swing * lift * 0.6;
        const upper = then(up, about(pivot, { turn: swing - wrist - way * drop * (1 - lift) }));
        const fore = wings ? null : then(upper, about(limb[`elbow${letter}`], { turn: wrist - way * fold * (1 - lift) }));
        return [`up${letter}`, upper, fore];
    };
    const left = arm('L', 1); const right = holds ? null : arm('R', -1); const lift = Math.max(b.hold, b.armR);
    const carry = then(up, about(J.armR, { turn: -lift * 22 + b.swingR * (1 - lift) * 0.5 }));
    const flap = then(rig, about(JOINT.back, { sx: 1 + beat(time, 2.2 - b.merry * 1.7, late) * 0.05 }));
    const blinks = face === 'rest' && !still && ((time + late * 3) % (3.6 + seed * 2.6)) < 0.13;
    const mouth = talk && !still && beat(time, 0.31, late) + beat(time, 0.47, late) * 0.7 > -0.15;
    const shown = blinks ? 'blink' : face !== 'rest' ? (talk && face === 'fierce' && !mouth ? 'rest' : face) : mouth ? 'talk' : gaze[0] > 0.34 ? 'right' : gaze[0] < -0.34 ? 'left' : 'rest';
    return [
        ['wings', flap], ['back', flap], ['tail', then(up, about(JOINT.tail, { turn: beat(time, 3.4 - b.merry * 2.9, late) * (5 + b.merry * 4) }))],
        ['hairBack', sway], ['body', up], left, ...(right ? [right] : []), ['sleeve', carry],
        ['top', up], ['head', head], [`f-${shown}`, features], ['front', front],
        ['hold', carry],
        ...(left[2] ? [['foreL', left[2]]] : []), ...(right?.[2] ? [['foreR', right[2]]] : []),
        ['relic', [1, 0, 0, 1, 0, beat(time, 4.6, late) * 0.012]]
    ].map(([name, m]) => [name, m]);
}
