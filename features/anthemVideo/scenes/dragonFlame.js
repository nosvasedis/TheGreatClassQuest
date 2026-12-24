// features/anthemVideo/scenes/dragonFlame.js — "Fear nothing. Burn bright." A volcano under a red moon:
// a spark from the embers becomes a young dragon that learns to fly, stands tall, roars, then lights
// every torch on the walls, circles the moon and ends in a ring of flame around the crest.
import '../../../styles/anthem_scenes/dragon_flame.css';
import stone from '../wall.webp';
import torso from '../dragon-body.webp';
import membrane from '../dragon-wing.webp';
import { joint, poses, lightning, paintedSky, lightTrail, starDial, seeded, times, f, cloudPath, layer, wash } from '../sceneKit.js';
import { wing, wingMotion } from '../flight.js';
import head from '../dragon-head.webp';
import landscape from '../dragon-range.webp';
import skyArt from '../volcanic.webp';

// Line / word indices follow GUILDS.dragon_flame.anthemLyrics.
export const cues = [
    { name: 'embers', line: 0, word: 3 },
    { name: 'spark', line: 0, word: 5 },
    { name: 'hatch', line: 1, word: 3 },
    { name: 'fly', line: 1, word: 7 },
    { name: 'shadows', line: 2, word: 1 },
    { name: 'stand', line: 2, word: 7 },
    { name: 'heart', line: 3, word: 1 },
    { name: 'thunder', line: 3, word: 4 },
    { name: 'roar', line: 3, word: 6 },
    { name: 'chorus', line: 4 },
    { name: 'burn', line: 4, word: 2 },
    { name: 'flame', line: 5, word: 3 },
    { name: 'night', line: 5, word: 9 },
    { name: 'rise', line: 6, word: 2 },
    { name: 'ignite', line: 6, word: 4 },
    { name: 'bright', line: 7, word: 3 },
];

// The outer flame breaks into curling tongues. A shorter, hotter core
// follows the same flow, with the turbulence travelling away from the jaw.
function flamePath(time, index) {
    const length = 445 - index * 65;
    const edge = sign => {
        const points = [];
        for (let i = 0; i <= 56; i++) {
            const u = i / 56;
            const flow = 15 * u - time * 14;
            const heat = Math.sin(flow + sign) + .55 * Math.cos(flow * 2.7 + index);
            const thickness = (76 - index * 17) * Math.sin(Math.PI * u) * (.8 + .29 * heat);
            const x = length * u + Math.sin(flow * 2) * u * 12;
            const y = u * (12 * Math.sin(flow) - 42 * u) + sign * thickness;
            points.push(`${f(x)} ${f(y)}`);
        }
        return points;
    };
    return 'M' + edge(-1).concat(edge(1).reverse()).join('L') + 'Z';
}

// The forward and rear views fill the angle where the profile disappears.
// The two wings project separately across the shoulder line.
function bankView() {
    return `<g class="dr-keel" opacity="0">
        <defs>
            <radialGradient id="dr-scale"><stop stop-color="#ec8741"/><stop offset=".48" stop-color="#a82a12"/><stop offset="1" stop-color="#380c13"/></radialGradient>
        </defs>
        <clipPath id="dr-keel-clip"><ellipse cy="-19" rx="49" ry="62"/></clipPath>
        <clipPath id="dr-claw"><rect x="34" y="21" width="72" height="65"/></clipPath>
        ${[-1,1].map(side=>`<g transform="scale(${side*.72} .92) translate(-23 0)">
            <use href="#dr-trunk" clip-path="url(#dr-claw)"/>
        </g>`).join('')}
        <ellipse cy="-19" rx="49" ry="62" fill="url(#dr-scale)"/>
        ${times(9,i=>`<path d="M-31 ${-55+i*10}q31 23 62 0l-6 10q-24 17 -49 0Z" fill="url(#dr-tail)" stroke="#da7939"/>`)}
        <g clip-path="url(#dr-keel-clip)" opacity=".55"><use href="#dr-trunk" transform="translate(0 -29) scale(.8 1.65)"/></g>
        <g class="dr-crown">
            ${[-1,1].map(side=>`<g transform="scale(${side} 1)">
                <path d="M12 -70C68 -93 38 -113 83 -140Q64 -107 65 -94L30 -52Z" fill="url(#dr-fire)" stroke="#ffd398"/>
                ${times(4,i=>`<path d="M24 ${-68+i*10}l${42-i*4} -24 -34 39Z" fill="url(#dr-tail)" stroke="#f59142"/>`)}
            </g>`).join('')}
            <path d="M0 -102L41 -77L32 -40L17 -13H-17L-32 -40L-41 -77Z" fill="url(#dr-scale)"/>
            <clipPath id="dr-poll"><path d="M0 -102L41 -77L32 -40L17 -13H-17L-32 -40L-41 -77Z"/></clipPath>
            <g clip-path="url(#dr-poll)"><use href="#dr-trunk" transform="translate(0 -62) scale(.9 1.45)"/></g>
            ${times(6,i=>`<path d="M-19 ${i*10-80}l19 -26 19 26 -19 -9Z" fill="url(#dr-tail)" stroke="#da7939"/>`)}
            <g class="dr-front">
                ${[-1,1].map(side=>`<g transform="scale(${side} 1)">
                    <path d="M5 -59L35 -74L29 -57L13 -47Z" fill="#260610"/>
                    <path d="M11 -57L29 -66Q25 -48 11 -57" fill="#ffef80"/>
                    <circle cx="21" cy="-58" r="13" fill="url(#dr-glow)"/>
                    <path d="M4 -62L44 -87L31 -68Z" fill="#d3531a" stroke="#ffbb65"/>
                </g>`).join('')}
                <path d="M0 -70L24 -29L17 -15Q0 -7 -17 -15L-24 -29Z" fill="url(#dr-scale)" stroke="#fa923b"/>
                <path d="M-17 -33l10 5 -4 5ZM17 -33l-10 5 4 5Z" fill="#23070e"/>
            </g>
        </g>
    </g>`;
}

function turnRig(root) {
    const trunk = joint(root, '.dr-trunk-pose'), tail = joint(root, '.dr-tail-pose');
    const near = joint(root, '.dr-port'), far = joint(root, '.dr-starboard');
    const skull = joint(root, '.dr-head-pose'), crown = joint(root, '.dr-crown');
    const ribs = root.querySelector('.dr-trunk-pose');
    const profile = root.querySelector('.dr-head-pose'), keel = root.querySelector('.dr-keel');
    const face = root.querySelector('.dr-front');
    const ramp = v => Math.min(1, Math.max(0, v));
    const yaw = p => {
        const arc = x => { const u = ramp(x); return u*u*(3-2*u); };
        return Math.PI * (arc((p-.27)/.38) + arc((p-.75)/.25));
    };
    let last;
    return lap => {
        if (last === lap) return;
        last = lap;
        const angle = yaw(lap), side = Math.cos(angle), depth = Math.sin(angle);
        const look = Math.cos(yaw(lap+.021)), rudder = Math.cos(yaw(lap-.038));
        const forward = ramp((.74-Math.abs(look))/.33);
        // Keep the rib cage round even when viewed head on.
        const width = Math.sign(side)*Math.hypot(.46, .888*side);
        trunk(`scale(${f(width,3)} 1)`);
        tail(`translate(${f(-69*side)} 0) scale(${f(rudder,3)} 1) translate(69 0)`);
        skull(`translate(${f(59*side)} 0) scale(${f(look,3)} 1) translate(-59 0)`);
        crown(`translate(${f(96*look)} ${f(-17*depth)}) rotate(${f(look*21)})`);
        ribs.setAttribute('opacity', f(ramp((Math.abs(side)-.06)/.32),3));
        profile.setAttribute('opacity', f(1-forward,3));
        keel.setAttribute('opacity', f(forward,3));
        face.setAttribute('opacity', depth>0?'1':'0');
        const span = Math.abs(depth);
        near(`translate(${f(27*side-27*span)} -15) scale(${f(side+.94*span,3)} 1)`);
        far(`translate(${f(40*side+27*span)} -27) scale(${f(.86*side-.94*span,3)} .94)`);
    };
}

function dragon() {
    return `<g class="dr-path avs-mover"><g class="dr-orbit avs-mover"><g class="dr-flight">
        <defs>
            <image id="dr-trunk" href="${torso}" x="-135" y="-58" width="244" height="142"/>
            <linearGradient id="dr-blend" x2="0" y2="1">
                <stop offset=".76" stop-color="white"/><stop offset=".98" stop-color="black"/>
            </linearGradient>
            <mask id="dr-collar" maskUnits="userSpaceOnUse" x="20" y="-165" width="212" height="170">
                <path d="M20 -165H232V-56H111Q126 -16 78 2H20Z" fill="url(#dr-blend)"/>
            </mask>
            <clipPath id="dr-chest"><path d="M-140 -60H125V27Q62 44 -12 42T-140 31Z"/></clipPath>
            <clipPath id="dr-legs"><rect x="-140" y="27" width="265" height="64"/></clipPath>
            <image id="dr-face" href="${head}" x="24" y="-160" width="198" height="153"/>
            <clipPath id="dr-skull"><path d="M24 -160H224V-96L173 -114 162 -85 150 -54 134 -20 Q72 14 24 -28Z"/></clipPath>
            <clipPath id="dr-chin"><path d="M151 -113L180 -109 190 -96 208 -87 208 -49 158 -52Z"/></clipPath>
        </defs>
        <g class="dr-starboard" transform="translate(40 -27) scale(.86 .94)" opacity=".83">${wing('dr-far', membrane, 294, 188, -152)}</g>
        <g class="dr-tail-pose"><g class="dr-tail">
            <path d="M-59 -20 C-173 -23 -170 96 -317 30 C-194 117 -135 30 -69 27Z" fill="url(#dr-tail)" stroke="#681725" stroke-width="2"/>
            <path d="M-82 14Q-195 100 -279 49" stroke="#fdad53" fill="none" stroke-width="1.5"/>
            ${times(16, i => {
                const u = i/16, x = -98 - u*192;
                const y = -14 + 63*Math.sin(u*2.15);
                return `<g transform="translate(${x} ${f(y)}) rotate(${f(-29*Math.cos(u*2.15))}) scale(${f(1-u*.72)})">
                    <path d="M6 4Q-9 -2 -19 -15Q-16 0 -7 8Z" fill="url(#dr-tail)" stroke="#d88a46"/>
                    <path d="M3 5Q-4 19 -16 21Q-5 25 6 14" fill="#db6434" opacity=".55"/>
                </g>`;
            })}
        </g></g>
        <g class="dr-trunk-pose"><g class="dr-legs"><use href="#dr-trunk" clip-path="url(#dr-legs)"/></g>
        <use href="#dr-trunk" clip-path="url(#dr-chest)"/>
        <circle class="dr-heart" cx="50" cy="-4" r="32" fill="url(#dr-glow)"/></g>
        <g class="dr-head-pose">
        <g transform="translate(-24 14)"><g class="dr-neck">
            <g class="dr-jaw"><use href="#dr-face" clip-path="url(#dr-chin)"/></g>
            <use href="#dr-face" mask="url(#dr-collar)" clip-path="url(#dr-skull)"/>
            <ellipse class="dr-eye" cx="184" cy="-123" rx="10" ry="6" fill="url(#dr-glow)"/>
            <g transform="translate(204 -95)">
                <g class="dr-firejet">
                    <ellipse cx="176" rx="272" ry="131" fill="url(#dr-glow)"/>
                    ${['url(#dr-outer)','url(#dr-fire)','#ffda52','#fffbc6'].map((color, i) =>
                        `<path class="dr-tongue" d="${flamePath(0, i)}" fill="${color}" opacity="${.7 + .1*i}"/>`).join('')}
                </g>
            </g>
        </g></g>
        </g>
        ${bankView()}
        <g class="dr-port" transform="translate(27 -15)">${wing('dr-near', membrane, 294, 188, -152)}</g>
    </g></g></g>`;
}

function rig(root, at, lite) {
    const near = wingMotion(root, 'dr-near', 294, lite);
    const far = wingMotion(root, 'dr-far', 294, lite);
    const body = joint(root, '.dr-flight'), neck = joint(root, '.dr-neck');
    const turn = turnRig(root);
    const orbit = joint(root, '.dr-orbit');
    const jaw = joint(root, '.dr-jaw'), fire = joint(root, '.dr-firejet');
    const tail = joint(root, '.dr-tail'), legs = joint(root, '.dr-legs');
    const flames = root.querySelectorAll('.dr-tongue');
    let lastFlame = -1;
    const flight = poses([[at('hatch'), .2], [at('fly'), 1], [at('stand'), 1],
        [at('stand') + 1, 0], [at('chorus') - .4, 0], [at('chorus') + .5, 1]]);
    const roar = poses([[at('thunder'), 0], [at('roar'), 1], [at('chorus'), 0]]);
    const jets = [['chorus', 'burn'], ['flame', 'night'], ['bright', 'finale']]
        .map(([from, to]) => [at(from), at(to) - at(from)]);
    return (t, beats) => {
        if (t < at('hatch')) return;
        const [air] = flight(t), [call] = roar(t);
        const phase = beats * Math.PI;
        const lap = Math.max(0, Math.min(1, (t - at('rise')) / (at('bright') - at('rise') - .6)));
        // Fly towards the ledge, then pitch the nose towards the audience to land.
        const landing = Math.min(1, Math.max(0, (t-at('stand')+1.25)/1.35));
        turn(landing < 1 ? .65+.35*landing : lap);
        const theta = lap * 2 * Math.PI;
        const depth = 1 - Math.cos(theta);
        const bank = Math.sin(theta);
        const roll = -10*bank + 19*Math.sin(theta*2)*depth - 19*Math.sin(Math.PI*landing);
        orbit(`translate(${f(263*depth)} ${f(-88*bank-depth*23)}) rotate(${f(roll)}) scale(${f(1-depth*.21,3)})`);
        const flap = 4 + 30 * air - 10*depth;
        const pitch = Math.sin(phase - .45) * air;
        let jet = 0;
        for (const [start, duration] of jets) {
            const p = (t - start) / duration;
            jet = Math.max(jet, Math.min(1, p * 5, (1 - p) * 3.5));
        }
        body(`translate(0 ${f(air * Math.cos(phase) * 15 - 16)}) rotate(${f(pitch * 4 - 5 * call)})`);
        near(phase, flap, -14 + 24 * air, .69 + .31 * air);
        far(phase + .36, flap, 26 + 18 * air - 15*depth, .74+.12*depth);
        legs(`rotate(${f(air * (5 + pitch * 2))} -8 32)`);
        tail(`rotate(${f(Math.sin(phase * .5 - .7) * (4 + 7 * air))} -70 0)`);
        neck(`rotate(${f(5 + 3 * Math.cos(phase) - 16 * call - 3 * jet)} 83 -38)`);
        jaw(`rotate(${f(-25 * (1 - Math.max(call, jet)))} 169 -108)`);
        fire(`scale(${f(jet * (1 + .06 * Math.sin(phase * 7)), 3)} ${f(jet, 3)})`);
        if (jet > 0 && !lite && Math.abs(t - lastFlame) >= .033) {
            flames.forEach((path, i) => path.setAttribute('d', flamePath(t, i)));
            lastFlame = t;
        }
    };
}

function basalt(lite) {
    const random = seeded(724);
    const rim = 'M-500 620L-20 611L38 591L99 601L186 580L266 586L312 581L375 590L450 589L489 606L474 637L438 650L452 677L398 719L310 1080H-500Z';
    return `<defs>
        <clipPath id="dr-cliff"><path d="${rim}"/></clipPath>
        <linearGradient id="dr-rock" x2=".12" y2="1">
            <stop stop-color="#773322"/><stop offset=".08" stop-color="#33161b"/>
            <stop offset=".27" stop-color="#180e18"/><stop offset="1" stop-color="#070309"/>
        </linearGradient>
    </defs>
    <path d="M22 628L359 608L587 658L636 1120H20Z" fill="#100711"/>
    <path d="${rim}" fill="url(#dr-rock)" stroke="#ff9850" stroke-width="2"/>
    <g clip-path="url(#dr-cliff)">
        ${times(lite?46:96, i=>{
            const x = f(random()*600-80), y = f(581+random()**2*125);
            const w = f(8+random()*54);
            return `<g transform="translate(${x} ${y}) skewX(-17)">
                <path d="M0 0l${w} -6 -11 31 -32 48Z" fill="${i%3?'#100814':'#632528'}" opacity=".58"/>
                <path d="M0 0l${w} -6 -15 5Z" fill="${i%4?'#b74a2b':'#ffc276'}" opacity=".67"/>
            </g>`;
        })}
        <path d="M-50 619L128 604L249 592L356 599L507 590V565H-50Z" fill="#ec8843" opacity=".58"/>
        <ellipse cx="355" cy="593" rx="105" ry="9" fill="#190c11" opacity=".76"/>
    </g>`;
}

function torches(lite) {
    const n = lite ? 7 : 10;
    const gap = 900 / (n - 1);
    return times(n, i => {
        const x = 600 + i * gap;
        return `
        <g transform="translate(${f(x)} 600)">
            <path d="M-5 41V-1H5V41M0 26L-18 17V-4M0 26L18 17V-4" stroke="#311018" stroke-width="4" fill="#521e17"/>
            <path d="M-15 0 L15 0 L10 11 L-10 11 Z" fill="url(#dr-tail)" stroke="#1a0606" stroke-width="2"/>
            <g class="dr-torch" style="--i:${i}">
                <ellipse class="dr-torch__glow" cx="0" cy="-16" rx="40" ry="40" fill="url(#dr-glow)"/>
                <path class="dr-torch__flame" d="M0 2 C-15 -1 -19 -20 -10 -32Q-9 -21 -4 -21Q5 -30 -4 -56Q12 -44 9 -19L15 -28Q22 -7 0 2 Z" fill="url(#dr-fire)"/>
                <path class="dr-torch__flame" d="M0 0 C-7 -6 -6 -18 0 -30 C6 -18 7 -6 0 0 Z" fill="#fff6d0"/>
            </g>
        </g>`;
    });
}

function wall() {
    return times(3, i => `<image href="${stone}" x="${500 + 523 * i}" y="612" width="578" height="305" preserveAspectRatio="none"/>`);
}

function bursts() {
    const at = [[380, 190], [800, 120], [1120, 250], [600, 260]];
    return at.map(([x, y], k) => `
        <g transform="translate(${x} ${y})"><g class="dr-burst" style="--i:${k}">
            ${times(16, i => {
                const a = (i / 16) * Math.PI * 2;
                const r1 = i % 2 ? 22 : 14;
                const r2 = i % 2 ? 58 : 80;
                return `<line x1="${f(Math.cos(a) * r1)}" y1="${f(Math.sin(a) * r1)}" x2="${f(Math.cos(a) * r2)}" y2="${f(Math.sin(a) * r2)}" style="stroke:${i % 2 ? '#fde68a' : 'var(--g2)'}" stroke-width="${i % 2 ? 4 : 6}" stroke-linecap="round"/>`;
            })}
            <circle r="16" fill="url(#dr-glow)"/><circle r="7" fill="#fff7d6"/>
        </g></g>`).join('');
}

function flameRing(lite) {
    const n = lite ? 10 : 16;
    return times(n, i => {
        const a = (i / n) * 360;
        return `<g transform="rotate(${f(a)}) translate(0 -178)"><path class="dr-ring__flame" style="animation-delay:-${f(i * 0.13, 2)}s" d="M0 6 C-20 -6 -16 -42 0 -66 C16 -42 20 -6 0 6 Z" fill="url(#dr-fire)"/></g>`;
    });
}

// The camera follows the story: close on the crater, up with the young dragon, onto the crag where it
// stands, a snap back on the roar, wide for the chorus, then in for the last "burn bright".
export const camera = [
    { cue: 'start', x: 0, y: 4, z: 1.3 },
    { cue: 'spark', x: 0, y: 7, z: 1.42, beats: 3 },
    { cue: 'hatch', x: 0, y: 6, z: 1.22, beats: 2.5, ease: 'cubic-bezier(.2, .8, .2, 1)' },
    { cue: 'fly', x: 7, y: 10, z: 1.14, beats: 2 },
    { cue: 'shadows', x: 14, y: -1, z: 1.24, beats: 4 },
    { cue: 'stand', x: 30, y: -10, z: 1.42, beats: 2, ease: 'cubic-bezier(.2, .9, .3, 1)' },
    { cue: 'heart', x: 34, y: -13, z: 1.55, beats: 2.5 },
    { cue: 'roar', x: 4, y: 0, z: 1.06, beats: 1, ease: 'cubic-bezier(.1, .9, .2, 1)' },
    { cue: 'chorus', x: 0, y: 2, z: 1.0, beats: 2, ease: 'cubic-bezier(.16, 1, .3, 1)' },
    { cue: 'flame', x: -3, y: 6, z: 1.12, beats: 3 },
    { cue: 'night', x: 0, y: 0, z: 0.96, beats: 3 },
    { cue: 'ignite', x: 0, y: 2, z: 1.06, beats: 1, ease: 'cubic-bezier(.1, .9, .2, 1)' },
    { cue: 'bright', x: -2, y: 7, z: 1.16, beats: 2.5 },
    { cue: 'finale', x: 0, y: 0, z: 1.0, beats: 2.5 },
];
export const shakes = { thunder: 6, roar: 16, chorus: 7, ignite: 10, finale: 6 };
export const flashes = {
    thunder: 'radial-gradient(circle at 85% 15%, #fff6d8, rgba(255, 220, 160, 0.4) 40%, transparent 75%)',
    roar: 'radial-gradient(circle at 30% 55%, #ffd36b, rgba(255, 110, 30, 0.45) 45%, transparent 80%)',
    chorus: 'radial-gradient(circle at 50% 50%, #ffcf7a, rgba(255, 80, 20, 0.35) 55%, transparent 85%)',
    ignite: 'radial-gradient(circle at 50% 30%, #fff1c2, rgba(255, 120, 40, 0.4) 50%, transparent 85%)',
};
const FIRE = ['#ffb347', '#ffd36b', '#ff7a1a', '#fff1a8'];
export const fx = {
    stars: { count: 70, bottom: 430, color: '#ffe0c4', fade: { chorus: 0.55, night: 1, finale: 0.7 } },
    emitters: [
        { type: 'rise', x: [200, 1400], y: [910, 930], rate: 9, size: [1.4, 3.6], life: [4, 7.5], speed: [70, 140], spread: 0.35, sway: 26, colors: FIRE, boost: { embers: 1.6, chorus: 2.8, finale: 3.4 } },
        { type: 'rise', x: [770, 830], y: [426, 440], rate: 5, size: [1.4, 3.4], life: [1.2, 2.4], speed: [90, 220], spread: 0.55, gravity: 90, colors: FIRE, on: 'embers', boost: { chorus: 2.2 } },
        { type: 'rise', kind: 'flake', x: [780, 820], y: [420, 430], rate: 1.6, size: [16, 30], life: [6, 9], speed: [30, 55], spread: 0.25, sway: 18, wind: -14, colors: ['#3b1418', '#4a1c1c'] },
    ],
    bursts: [
        { cue: 'spark', at: [800, 424], count: 26, colors: FIRE, size: [1.5, 3.5], speed: [60, 170], life: [0.7, 1.5], drag: 1.2, gravity: 60 },
        { cue: 'hatch', at: [800, 400], count: 46, colors: FIRE, size: [1.5, 4], speed: [120, 320], life: [0.6, 1.4], drag: 1.6 },
        { cue: 'roar', at: [470, 500], count: 60, colors: FIRE, size: [1.8, 4.6], speed: [180, 460], life: [0.6, 1.4], drag: 1.4, angle: -0.2, spread: 0.6 },
        { cue: 'chorus', at: [800, 432], count: 80, colors: FIRE, size: [1.8, 5], speed: [260, 620], life: [1, 2.2], drag: 0.6, gravity: 380, angle: -Math.PI / 2, spread: 0.6 },
        { cue: 'flame', at: [900, 240], count: 46, colors: FIRE, size: [1.6, 4.2], speed: [200, 520], life: [0.5, 1.2], drag: 1.6, angle: 0, spread: 0.35 },
        { cue: 'ignite', at: [380, 190], count: 34, colors: ['#fde68a', '#fff1a8', '#ffb347'], size: [1.4, 3.4], speed: [120, 300], life: [0.8, 1.6], drag: 1.2, gravity: 80 },
        { cue: 'ignite', at: [1120, 250], count: 34, colors: ['#fde68a', '#fff1a8', '#ffb347'], size: [1.4, 3.4], speed: [120, 300], life: [0.8, 1.6], drag: 1.2, gravity: 80 },
        { cue: 'bright', at: [990, 240], count: 56, colors: FIRE, size: [1.8, 4.6], speed: [220, 560], life: [0.6, 1.3], drag: 1.6, angle: 0, spread: 0.4 },
        { cue: 'finale', at: [800, 360], count: 110, colors: FIRE, size: [1.6, 4.4], speed: [160, 520], life: [0.9, 2], drag: 1.1 },
    ],
};

export function render({ lite = false } = {}) {
    const S = 'avs-dragon';
    const defs = `<defs>
        <linearGradient id="dr-sky" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stop-color="#0d0208"/><stop offset="0.45" stop-color="#2c0712"/><stop offset="0.75" stop-color="#5c1414"/><stop offset="1" stop-color="#a1361a"/>
        </linearGradient>
        <radialGradient id="dr-horizon" cx="0.5" cy="1" r="0.6"><stop offset="0" stop-color="#ff6a1f" stop-opacity="0.75"/><stop offset="0.5" stop-color="#c2311a" stop-opacity="0.3"/><stop offset="1" stop-color="#5c1414" stop-opacity="0"/></radialGradient>
        <radialGradient id="dr-moon" cx="0.38" cy="0.35" r="0.75">
            <stop offset="0" stop-color="#ffe9c4"/><stop offset="0.5" stop-color="#ffa45c"/><stop offset="0.9" stop-color="#d9452b"/><stop offset="1" stop-color="#b3301f"/>
        </radialGradient>
        <radialGradient id="dr-glow"><stop offset="0" stop-color="#ffc061" stop-opacity="0.95"/><stop offset="0.45" stop-color="#ff7a1f" stop-opacity="0.35"/><stop offset="1" stop-color="#ff5a1f" stop-opacity="0"/></radialGradient>
        <linearGradient id="dr-outer">
            <stop stop-color="#fff5c3"/><stop offset=".52" stop-color="#ff6612"/><stop offset="1" stop-color="#ff3400" stop-opacity=".1"/>
        </linearGradient>
        <linearGradient id="dr-fire" x1="0" y1="1" x2="1" y2="0">
            <stop offset="0" stop-color="#fff1a8"/><stop offset="0.35" stop-color="#ffb02e"/><stop offset="0.8" stop-color="#f4511e"/><stop offset="1" stop-color="#b91c1c"/>
        </linearGradient>
        <linearGradient id="dr-tail" x2="0" y2="1"><stop stop-color="#f8ae55"/><stop offset=".24" stop-color="#982315"/><stop offset=".75" stop-color="#47111c"/><stop offset="1" stop-color="#d87a29"/></linearGradient>
        <linearGradient id="dr-stone" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2a0d10"/><stop offset="1" stop-color="#0e0306"/></linearGradient>
    </defs>`;
    const sky = `${defs}
        <rect x="-500" y="-400" width="2600" height="1700" fill="url(#dr-sky)"/>${paintedSky(skyArt)}
        <rect x="-500" y="300" width="2600" height="460" fill="url(#dr-horizon)"/>
        ${lightning('dr-bolt', 1360, 1)}
        <g transform="translate(1200 200)">
            ${starDial(134, 32, "#ffc677")}
            <circle class="dr-moon-halo av-pulse" r="230" fill="url(#dr-glow)" opacity="0.4"/>
            <circle r="104" fill="url(#dr-moon)"/>
            <path d="M62 -84 A104 104 0 0 1 62 84 A120 120 0 0 0 62 -84 Z" fill="#7a1a10" opacity="0.35"/>
            <circle cx="-34" cy="-24" r="17" fill="#d9583a" opacity="0.45"/><circle cx="30" cy="30" r="24" fill="#d9583a" opacity="0.35"/><circle cx="16" cy="-50" r="9" fill="#d9583a" opacity="0.45"/><circle cx="-48" cy="36" r="8" fill="#d9583a" opacity="0.4"/>
            <circle r="104" fill="none" stroke="#ffd8a8" stroke-width="2" opacity="0.5"/>
        </g>
        <g class="dr-clouds" fill="#3b0c14" opacity="0.85">
            <path class="dr-cloud" d="${cloudPath(260, 150, [[0, 0, 40], [50, -14, 52], [110, -4, 42], [160, 6, 30]], 20)}"/>
            <path class="dr-cloud dr-cloud--b" d="${cloudPath(980, 250, [[0, 0, 30], [44, -12, 42], [96, -2, 36], [140, 8, 24]], 16)}"/>
            <path class="dr-cloud" d="${cloudPath(-180, 280, [[0, 0, 34], [50, -10, 46], [100, 0, 32]], 14)}"/>
        </g>
        <g class="dr-bursts">${bursts()}</g>`;
    const volcano = `
        <g class="dr-volcano">
            <image href="${landscape}" x="-440" y="376" width="2480" height="450" preserveAspectRatio="none"/>
            <ellipse class="dr-crater av-bar-pulse" cx="800" cy="436" rx="150" ry="60" fill="url(#dr-glow)" style="--flash:0.95"/>
            <ellipse cx="800" cy="429" rx="206" ry="104" fill="url(#dr-glow)" opacity=".55"/>
            ${lightTrail('embers', 'M452 698L601 580 634 575 687 498 737 483 766 439', '#ff5418', 2.1)}
            ${lightTrail('embers', 'M1110 700L1006 602 967 596 930 518 854 440', '#ff8431', 2.1)}
            ${times(7, i => lightTrail('hatch', `M800 435 Q${510+i*98} ${-60+Math.abs(i-3)*64} ${260+i*180} 590`, i%2 ? '#ff6017' : '#ffc352', 1.65, i*.055))}
            <ellipse class="dr-lava" cx="800" cy="440" rx="162" ry="76" fill="url(#dr-glow)"/>
        </g>
        <circle class="dr-spark" cx="800" cy="420" r="10" fill="#fff1a8"/>`;
    const wallLayer = `<g class="dr-wall">${wall()}${torches(lite)}</g>
        <path d="M1600 666 H2100 V1200 H1600 Z" fill="url(#dr-stone)"/>`;
    const hero = `
        ${lightTrail("rise", "M710 298 C710 164 1262 120 1262 250 S710 414 710 298", "#ff8c24", 3.8)}
        ${lightTrail("burn", "M50 670 Q800 563 1550 670", "#ff8c24", 2)}
        <g transform="translate(531 416)" class="dr-waves">
            ${times(3, i => `<circle class="dr-wave" style="--i:${i}" r="40" fill="none" stroke="#ffd36b" stroke-width="6"/>`)}
        </g>
        ${basalt(lite)}
        ${dragon()}
        <g transform="translate(800 360)"><g class="dr-ring"><g class="dr-ring__spin">${flameRing(lite)}</g></g></g>`;
    const fg = `<path d="M-500 1200 L-500 830 C-200 800 0 840 200 820 C400 800 500 860 700 880 L760 1200 Z M1100 1200 L1160 860 C1300 830 1500 850 1700 820 C1900 800 2000 830 2100 840 L2100 1200 Z" fill="#070104"/>
        <path d="M-500 830 C-200 800 0 840 200 820 C400 800 500 860 700 880 M1160 860 C1300 830 1500 850 1700 820" stroke="#ff7a2a" stroke-width="2.5" fill="none" opacity="0.35"/>`;
    return [
        layer(S, 'sky', 0.08, sky),
        layer(S, 'volcano', 0.55, volcano),
        wash('dr-warm', 0),
        layer(S, 'wall', 0.85, wallLayer),
        wash('dr-shadow', 0),
        layer(S, 'hero', 1, hero),
        layer(S, 'fg', 1.3, fg),
    ].join('');
}

// Movement lengths and anticipation are in beats, relative to the sung cue.
const motion = {
    '.dr-path': [
        { cue: 'start', x: 800, y: 440, z: 0.08 },
        { cue: 'hatch', x: 800, y: 389, z: 0.55, beats: 2, lead: 0 },
        { cue: 'fly', x: 560, y: 290, z: 0.8, beats: 2.5, lead: 1.3 },
        { cue: 'stand', x: 364, y: 548, z: 0.92, beats: 3, lead: 2 },
        { cue: 'chorus', x: 710, y: 298, z: 1.05, beats: 2.5, lead: 1.8 },
        { cue: 'bright', x: 720, y: 291, z: 1.12, beats: 2, lead: 1.6 },
        { cue: 'finale', x: 1270, y: 184, z: 0.6, beats: 3, lead: 0.2 },
    ],
};

export default { rig, motion, cues, render, camera, shakes, flashes, fx };
