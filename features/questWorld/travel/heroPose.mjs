/**
 * How a small Living Hero stands, waves, cheers and runs on the Team Quest map: for one moment, which of its pictures
 * are shown and where each is, turned at its own joint. The joints are the ones of heroArt/element.css, as shares of
 * the hero's paper (its feet at 0.5, 0.94). A place is an affine map [a, b, c, d, e, f] on that paper. Pure.
 */
export const JOINT = { feet: [0.5, 0.94], sway: [0.5, 0.63], look: [0.5, 0.6], tail: [0.46, 0.78], armL: [0.4333, 0.662], armR: [0.5648, 0.6583], elbowL: [0.3528, 0.6463], elbowR: [0.65, 0.638], back: [0.5, 0.62] };
/** How far a raised arm turns at the shoulder and the elbow until it hangs down like the resting one; a bird's wing has no elbow. */
export const HANG = { L: [53, 70], R: [55, 65], wing: [85, 0] };
const RAD = Math.PI / 180;
const then = (m, n) => [m[0] * n[0] + m[2] * n[1], m[1] * n[0] + m[3] * n[1], m[0] * n[2] + m[2] * n[3], m[1] * n[2] + m[3] * n[3], m[0] * n[4] + m[2] * n[5] + m[4], m[1] * n[4] + m[3] * n[5] + m[5]];
/** Turned and stretched about a joint, then moved. */
export function about([x, y], { turn = 0, sx = 1, sy = 1, dx = 0, dy = 0 } = {}) {
    const c = Math.cos(turn * RAD); const s = Math.sin(turn * RAD); const a = c * sx; const b = s * sx; const p = -s * sy; const q = c * sy;
    return [a, b, p, q, x - a * x - p * y + dx, y - b * x - q * y + dy];
}
const wave = (t, seconds, late = 0) => Math.sin(((t / seconds) + late) * Math.PI * 2);
const hop = (v) => Math.max(0, Math.sin(v * Math.PI * 2));

/** Where the heroes stand round their fire: [across, down] from it, in map units, the nearest places first. */
const SEATS = [[-15, 9], [15, 8], [1, 14], [27, 1], [-30, 11], [29, 14], [14, -9], [-13, 21], [28, -9], [14, 23], [42, 5], [-42, 18]];
export const seatsRound = (many) => SEATS.slice(0, Math.max(0, many));

/** What a hero at the fire is doing by itself: mostly nothing; now and then a wave, a hop or a laugh, each at its own time. */
export function actOf(t, seed = 0) {
    const every = 15 + seed * 9; const turn = t / every + seed * 7.3; const inside = (turn % 1) * every; const long = 2.3;
    if (inside > long) return { act: '', actT: 0 };
    return { act: ['wave', 'hop', 'giggle', 'cheer', 'nod'][Math.floor(turn + seed * 11) % 5], actT: inside / long };
}

/** The hero's pictures from back to front: [[name, place]]. `run` 0–1 is how fast it runs; `facing` −1 … 1 turns its head; `wings`: its arms have no elbow. */
export function poseHero({ t = 0, seed = 0, act = '', actT = 0, run = 0, facing = 0, flat = false, wings = false } = {}) {
    const late = seed * 5.7; const joyful = Boolean(run) || ['cheer', 'wave', 'hop', 'dance', 'giggle'].includes(act);
    let rig = [1, 0, 0, 1, 0, 0];
    if (run) { const step = t * (2.5 + run * 1.1) + seed * 3; rig = about(JOINT.feet, { turn: Math.sin(step * Math.PI * 2) * 5, dy: -Math.abs(Math.sin(step * Math.PI * 2)) * 0.085, sy: 1 + 0.05 * Math.cos(step * Math.PI * 4) }); }
    else if (act === 'cheer' || act === 'hop') { const up = hop(actT * (act === 'hop' ? 2 : 3)); rig = about(JOINT.feet, { dy: -up * 0.12, sy: 1 + up * 0.03 - (up ? 0 : 0.02) }); }
    else if (act === 'dance') rig = about(JOINT.feet, { turn: wave(actT, 0.5) * 7, dy: -Math.abs(wave(actT, 0.5)) * 0.04 });
    else if (act === 'giggle') rig = about(JOINT.feet, { dy: -Math.abs(wave(actT, 0.16)) * 0.014 });
    const up = then(rig, about(JOINT.feet, { sy: 1 + wave(t, 3.6, late) * 0.011, sx: 1 - wave(t, 3.6, late) * 0.004 }));
    if (flat) return [['flat', up]];
    const sway = then(up, about(JOINT.sway, { turn: wave(t, 6.4, late) * 1.3 }));
    const nod = act === 'nod' ? Math.abs(wave(actT, 0.66)) * 0.016 : 0;
    const face = then(sway, about(JOINT.look, { turn: facing * 2.8, dx: facing * 0.013, dy: nod }));
    const lifted = act === 'cheer' || act === 'dance' || (run > 0.85 && seed > 0.6);
    const swing = run ? Math.sin((t * (2.5 + run * 1.1) + seed * 3) * Math.PI * 2) * 26 : wave(t, 3.6, late + 0.1) * 2.6;
    const blinks = !joyful && ((t + late * 3) % (4.4 + seed * 2)) < 0.14;
    // An arm goes up from the shoulder, moves from the elbow and hangs down again before the resting one is back.
    const lift = run ? 1 : Math.max(0, Math.min(1, Math.min(actT, 1 - actT) / 0.17)); const high = lift * lift * (3 - 2 * lift);
    const raise = (side, shoulder, hand) => {
        const s = side === 'L' ? 1 : -1; const [drop, fold] = HANG[wings ? 'wing' : side]; const own = wings ? shoulder + hand / 2 : shoulder;
        const upper = then(up, about(JOINT[`arm${side}`], { turn: s * (own * high - drop * (1 - high)) }));
        return [[`up${side}`, upper], [`fore${side}`, then(upper, about(JOINT[`elbow${side}`], { turn: s * (hand * high - fold * (1 - high)) }))]];
    };
    const pump = wave(actT, 0.33);
    const armL = act === 'wave' ? raise('L', -2, -10 + wave(actT, 0.24) * 14) : lifted ? raise('L', 3 + pump * 7, -22 + pump * 8) : [['armL', then(up, about(JOINT.armL, { turn: swing }))]];
    const armR = lifted ? raise('R', 3 + pump * 7, -22 + pump * 8) : [['armR', then(up, about(JOINT.armR, { turn: -swing }))]];
    const carry = then(up, about(JOINT.armR, { turn: lifted ? -(6 + pump * 4) * high : -swing }));
    const flap = then(rig, about(JOINT.back, { sx: 1 + wave(t, joyful ? 0.5 : 2.2, late) * 0.05 }));
    return [
        ['wings', flap], ['back', flap],
        ['tail', then(up, about(JOINT.tail, { turn: wave(t, joyful ? 0.45 : 3.4, late) * 6 }))],
        ['hairBack', sway], ['body', up],
        armL[0], armR[0], ['sleeve', carry],
        ['top', up], [`head-${joyful ? 'joy' : blinks ? 'blink' : 'rest'}`, face],
        ['hold', carry],
        ...armL.slice(1), ...armR.slice(1),
        ['relic', [1, 0, 0, 1, 0, wave(t, 4.6, late) * 0.012]]
    ];
}
