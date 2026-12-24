// features/anthemVideo/scenes/grizzlyMight.js — "Stand together. Stand strong." A mountain forest before dawn:
// the roots glow, a tiny sprout breaks the soil, a wild river runs and winter snow falls while a bear and her
// cub huddle. In the chorus the whole sleuth walks in shoulder to shoulder, the camera pulls back to the
// mountain and the sun crests the peak; the finale stamps a ring of golden paw prints around the crest.
import '../../../styles/anthem_scenes/grizzly_might.css';
import { seeded, poses, joint, paintedSky, lightTrail, starDial, times, f, layer, wash } from '../sceneKit.js';
import pines from '../pines.webp';
import head from '../bear-head.webp';
import landscape from '../bear-range.webp';
import skyArt from '../aurora.webp';

// Line / word indices follow GUILDS.grizzly_might.anthemLyrics.
export const cues = [
    { name: 'roots', line: 0, word: 2 },
    { name: 'mountain', line: 0, word: 5 },
    { name: 'sings', line: 0, word: 9 },
    { name: 'strength', line: 1, word: 2 },
    { name: 'smallest', line: 1, word: 8 },
    { name: 'things', line: 1, word: 10 },
    { name: 'river', line: 2, word: 2 },
    { name: 'wild', line: 2, word: 4 },
    { name: 'winter', line: 2, word: 7 },
    { name: 'hold', line: 3, word: 1 },
    { name: 'other', line: 3, word: 4 },
    { name: 'song', line: 3, word: 8 },
    { name: 'chorus', line: 4 },
    { name: 'strong', line: 4, word: 3 },
    { name: 'shoulder1', line: 5, word: 0 },
    { name: 'shoulder2', line: 5, word: 2 },
    { name: 'belong', line: 5, word: 5 },
    { name: 'pullback', line: 6, word: 0 },
    { name: 'true', line: 6, word: 4 },
    { name: 'together', line: 7, word: 1 },
    { name: 'through', line: 7, word: 5 },
];

// A great bear in the northern lights. The pinpoints share the outline's
// vertices, so the travelling light joins them in order.
function northernBear() {
    const stars = [[-218,-34],[-164,-85],[-63,-91],[27,-126],[87,-110],[134,-81],[170,-94],[191,-58],[228,-28],[212,-2],[144,5],[101,46],[89,113],[131,144],[49,144],[25,44],[-89,31],[-140,95],[-109,131],[-184,128],[-177,60],[-204,24]];
    const path = 'M'+stars.map(([x,y])=>x+' '+y).join('L')+'Z';
    return `<g transform="translate(486 202) rotate(-8) scale(.8)">
        <g class="gr-guardian" opacity="0">
            <path d="${path}" fill="#91fff1" fill-opacity=".09" stroke="#adfafa" stroke-width="2"/>
            <path d="M-164 -85L-89 31L-63 -91L25 44L87 -110L101 46L134 -81L144 5L191 -58" fill="none" stroke="#aefbf8" opacity=".58"/>
            ${stars.map(([x,y],i)=>`<g transform="translate(${x} ${y})">
                <circle r="${i%3?16:31}" fill="url(#gr-glow)"/>
                <path d="M0 -10L2 -2L8 0L2 2L0 10L-2 2L-8 0L-2 -2Z" fill="#ffffec"/>
            </g>`).join('')}
            <circle cx="163" cy="-49" r="5" fill="#ffef9a"/>
        </g>
    </g>`;
}

function valley(lite) {
    const rand = seeded(945);
    return `<defs>
        <radialGradient id="gr-mist"><stop stop-color="#f3edff" stop-opacity=".58"/><stop offset="1" stop-color="#c9dbff" stop-opacity="0"/></radialGradient>
        <radialGradient id="gr-pad"><stop stop-color="#080611"/><stop offset="1" stop-color="#080611" stop-opacity="0"/></radialGradient>
    </defs>
    <g class="gr-mist">
        ${times(6,i=>`<ellipse cx="${i*335}" cy="${f(396+rand()*133)}" rx="${f(208+rand()*180)}" ry="${f(20+rand()*46)}" fill="url(#gr-mist)"/>`)}
    </g>
    <g class="gr-flock" opacity="0">
        ${times(lite?5:9,i=>`<g transform="translate(${-i*44} ${(i%2?1:-1)*i*13}) scale(${f(.47+rand()*.63)})">
            <path class="gr-bird" fill="#101321" stroke="#ffdfa1" stroke-width=".75"/>
        </g>`)}
    </g>`;
}

// Combine the blades of each colour in one path and bend whole tufts.
function alpineGrass(lite) {
    const rand = seeded(7281);
    return `<g transform="translate(0 614)">
        ${['#263e2b','#486332','#b9ac58','#edc57d'].map((color,j)=>`<path class="gr-blades" fill="${color}" d="${times((lite?115:240)-j*29,()=>{
            const x = rand()*1620, y = Math.abs(x-800)*.04+rand()*42-15;
            const h = 4+rand()**3*32;
            return `M${f(x)} ${f(y)}q-2 -9 ${f(rand()*21-12)} -${f(h)}l3 ${f(h)}Z`;
        })}"/>`).join('')}
        ${[-1,1].map(side=>`<g transform="translate(800 0) scale(${side} 1)">
            ${times(lite?8:16,i=>`<g transform="translate(${f(200+i*34+rand()*31)} ${f(32+rand()*25)}) scale(${f(.34+rand())})">
                <path d="M0 0Q-5 -21 8 -40M0 -6Q9 -25 22 -21Q11 -8 0 -6" fill="#819947" stroke="#8ca342" stroke-width="2"/>
                <path d="M7 -38Q-17 -44 -9 -50Q-3 -55 6 -46Q1 -60 10 -61Q19 -62 12 -46Q25 -57 28 -48Q27 -39 7 -38" fill="${i%3?'#fbca5a':'#c3abed'}"/>
                <circle cx="8" cy="-41" r="5" fill="#aa5321"/>
            </g>`)}
        </g>`).join('')}
    </g>`;
}

function bear(n) {
    return `<g class="gr-bear gr-bear--${n} avs-mover">
        <ellipse rx="147" ry="23" fill="url(#gr-pad)" opacity=".86"/>
        <g transform="scale(${n === 3 || n === 4 ? -1 : 1} 1)">
            <g class="gr-hind"><use href="#gr-art" clip-path="url(#gr-back-legs)"/></g>
            <g class="gr-fore"><use href="#gr-art" clip-path="url(#gr-front-legs)"/></g>
            <g class="gr-chest">
                <use href="#gr-art" clip-path="url(#gr-trunk)"/>
                <g class="gr-head"><use href="#gr-art" clip-path="url(#gr-face)"/></g>
            </g>
        </g>
    </g>`;
}

function rig(root, at, lite) {
    const flock = joint(root, '.gr-flock');
    const birds = root.querySelectorAll('.gr-bird');
    const flight = root.querySelector('.gr-flock');
    const guardian = root.querySelector('.gr-guardian');
    const light = poses([[at('mountain'),0],[at('sings'),.88],[at('strength'),1],[at('smallest'),0]]);
    const roots = root.querySelector('.gr-filaments');
    const mist = joint(root, '.gr-mist');
    const grasses = root.querySelectorAll('.gr-blades');
    let landscapeAt = -1, flockVisible = false;
    const currents = root.querySelectorAll('.gr-current');
    const sprout = joint(root, '.gr-stalk');
    const bears = Array.from(root.querySelectorAll('.gr-bear'), (el, i) => ({
        moves: motion['.gr-bear--' + (i + 1)].slice(1).map(m => ({
            at: at(m.cue), lead: m.lead, length: m.beats,
        })),
        chest: joint(el, '.gr-chest'), head: joint(el, '.gr-head'),
        fore: joint(el, '.gr-fore'), hind: joint(el, '.gr-hind'),
    }));
    return (t, beats, beatSeconds) => {
        if (Math.abs(t-landscapeAt) >= (lite ? .064 : .032)) {
            landscapeAt = t;
            const [brightness] = light(t);
            const u = (t-at('sings'))/8;
            const sun = (t-at('pullback'))/9;
            const p = sun >= 0 ? sun : u;
            const inFlight = p > 0 && p < 1;
            if (inFlight || flockVisible) flight.setAttribute('opacity', f(Math.max(0, Math.min(1,p*8,(1-p)*6)),2));
            flockVisible = inFlight;
            if (inFlight) {
                flock(`translate(${f(100+1800*p)} ${f(462-282*p-59*Math.sin(6*p))})`);
                birds.forEach((bird,i)=>{
                    const y = f(17*Math.sin(9*t+i*2.7));
                    bird.setAttribute('d',`M-8 1Q-9 -4 -28 ${y}Q-12 ${y} 0 -3Q14 ${y} 26 ${y}Q9 -5 5 -1L13 2H1L-14 6Z`);
                });
            }
            if (brightness || guardian.getAttribute('opacity')!=='0') guardian.setAttribute('opacity',String(brightness));
            if (!lite) mist(`translate(${f(72*Math.sin(t*.37))} ${f(11*Math.cos(t*.66))})`);
            grasses.forEach((el,i)=>{ if (!lite || i === 2) el.setAttribute('transform',`skewX(${f(8*Math.sin(t*2.7+i*.42)+4*Math.cos(t*4.2))})`); });
            const growth = Math.min(1,Math.max(0,(t-at('roots')+.3)/1.62));
            if (growth < 1 || roots.getAttribute('stroke-dashoffset')!=='0') roots.setAttribute('stroke-dashoffset',String(1-growth));
        }
        if (t >= at('river') && t === landscapeAt) {
            const surge = Math.max(0, Math.min(t, at('hold')) - at('wild'));
            const flow = (t - at('river'))*43 + surge*62;
            currents.forEach((g,i)=>g.setAttribute('stroke-dashoffset', f(-flow*(1+i*.36))));
        }
        if (t >= at('smallest') && t <= at('winter')+1) sprout(`rotate(${f(4*Math.sin(beats*1.6))})`);
        bears.forEach(({ moves, chest, head, fore, hind }, i) => {
            if (t < moves[0].at - moves[0].lead * beatSeconds) return;
            let walk = 0;
            for (const move of moves) {
                const p = ((t - move.at) / beatSeconds + move.lead) / move.length;
                if (p > 0 && p < 1) walk = Math.sin(Math.PI * p);
            }
            const step = (beats * (i === 1 ? 1.4 : 1) + i * .37) * Math.PI * 2;
            const sway = !lite && t>at('chorus') ? .11*Math.sin(beats*.63+i) : 0;
            const swing = Math.sin(step)*walk+sway;
            const breath = Math.sin(beats * (.87+i*.034) + i * 1.8);
            const look = Math.max(0, 1-Math.abs(t-at('strong')-.07*i)/.83)
                + Math.max(0,1-Math.abs(t-at('through')+.12*i)/1.45);
            const nuzzle = i===1 ? Math.max(0,1-Math.abs(t-at('belong'))/1.26) : 0;
            fore(`rotate(${f(swing * 10)} 50 -75)`);
            hind(`rotate(${f(-swing * 10)} -75 -75)`);
            chest(`translate(0 ${f(2 * breath - 5 * Math.abs(swing))})`);
            const huddle = i < 2 ? Math.max(0, Math.min(1, (t - at('other')) / beatSeconds, (at('chorus') - t) / beatSeconds)) : 0;
            head(`rotate(${f(4 * breath + huddle * 10 - 13*look + 11*nuzzle + (lite ? 0 : 4 * swing))} 49 -128)`);
        });
    };
}

// Sample a widening bend once. Highlights follow the same banks at several
// depths, so the rapids accelerate without changing phase on a seek.
function river(lite) {
    const point = (u, lane) => {
        const width = 2 + 88*u*u;
        const bend = 913 + 52*Math.sin(6*u) - 154*u**4;
        const chop = u*(2*Math.sin(41*u+lane) + 1.4*Math.cos(83*u-lane));
        return `${f(bend + lane*width + chop)} ${f(455 + 202*u)}`;
    };
    const channel = lane => Array.from({length: 90}, (_,i)=>point(i/89,lane));
    const banks = `M${channel(-1).join('L')}L${channel(1).reverse().join('L')}Z`;
    const lanes = lite ? 4 : 12;
    return `<g class="gr-river-wrap">
        <defs>
            <linearGradient id="gr-stream" x2="0" y2="1">
                <stop stop-color="#949ac0" stop-opacity="0"/><stop offset=".18" stop-color="#93b9ce"/>
                <stop offset=".39" stop-color="#316287"/><stop offset=".56" stop-color="#8ecdd2"/>
                <stop offset=".66" stop-color="#22647a"/><stop offset="1" stop-color="#0c2731"/>
            </linearGradient>
            <clipPath id="gr-channel"><path d="${banks}"/></clipPath>
        </defs>
        <path d="${banks}" fill="url(#gr-stream)" stroke="#163144" stroke-width="5" stroke-opacity=".48"/>
        <g clip-path="url(#gr-channel)" fill="none" stroke-linecap="round">
            ${times(lite?24:48,i=>`<path d="M715 ${487+i*(lite?6:3)}h305" stroke="${i%3?'#fff5dc':'#053044'}" opacity="${f(.1+.08*Math.sin(i))}" stroke-width="${1+i%3}" stroke-dasharray="${i%9+5} 6 18 2"/>`)}
            ${[0,1].map(n=>`<g class="gr-current" stroke="#d7faff">
                ${times(lanes,i=>`<path d="M${channel((i+.5)*2/lanes-1).join('L')}" opacity="${f(.24+.19*Math.cos(i*3+n))}" stroke-width="${n?1.4:2.6}" stroke-dasharray="${4+i*2} ${13+i} 2 6 5 ${22+i*3}"/>`)}
            </g>`).join('')}
        </g>
        ${times(lite?15:30,i=>{
            const u = .17 + (i*17%31)*.023;
            const side = i%2?1:-1;
            return `<g transform="translate(${point(u,side*(i % 7 === 0 ? .37 : 1))}) scale(${f(u*(.68+.46*Math.cos(i)))})">
                <path d="M-23 0Q-16 -21 5 -14L18 -8L24 1Q0 6 -23 0" fill="#19283b"/>
                <path d="M-20 -4L-9 -15L7 -15L17 -8L-4 -9Z" fill="#77829a"/>
                <path d="M-28 1Q-9 7 28 1M-15 9L9 8" stroke="#ceefff" stroke-width="2.5" fill="none"/>
            </g>`;
        })}
    </g>`;
}

function forest(y, gap, size) {
    return [-1, 1].map(side => `<g transform="translate(800 ${y}) scale(${side} 1)">
        ${times(6, i => {
            const h = size * (1 + .26 * Math.sin(i * 5));
            return `<image href="${pines}" x="${gap + i * size * .72}" y="${-h}" width="${h * 1.16}" height="${h}"/>`;
        })}
    </g>`).join('');
}

function notes(prefix) {
    const spots = [[260, 520], [420, 470], [1180, 500], [1320, 460], [600, 440], [1000, 430]];
    return spots.map(([x, y], i) => `
        <g transform="translate(${x} ${y})"><g class="gr-note ${prefix}" style="--i:${i}">
            <ellipse cx="0" cy="0" rx="9" ry="7" transform="rotate(-20)" fill="#fde68a"/>
            <rect x="6.5" y="-34" width="3.5" height="34" fill="#fde68a"/>
            <path d="M10 -34 Q24 -28 20 -14" stroke="#fde68a" stroke-width="3.5" fill="none" stroke-linecap="round"/>
        </g></g>`).join('');
}

function paw(i, n, radius) {
    const a = (i / n) * Math.PI * 2 - Math.PI / 2;
    const x = Math.cos(a) * radius;
    const y = Math.sin(a) * radius;
    const rot = (a * 180) / Math.PI + 90;
    return `<g transform="translate(${f(x)} ${f(y)}) rotate(${f(rot)})"><g class="gr-paw" style="--i:${i}">
        <path d="M-17 12 C-20 -2 -8 -4 0 -4 C8 -4 20 -2 17 12 C14 22 -14 22 -17 12 Z" fill="#fcd34d" stroke="#b45309" stroke-width="2"/>
        <ellipse cx="-17" cy="-11" rx="5.5" ry="7" transform="rotate(-20 -17 -11)" fill="#fcd34d" stroke="#b45309" stroke-width="2"/><ellipse cx="-6" cy="-19" rx="6" ry="7.5" fill="#fcd34d" stroke="#b45309" stroke-width="2"/>
        <ellipse cx="6" cy="-19" rx="6" ry="7.5" fill="#fcd34d" stroke="#b45309" stroke-width="2"/><ellipse cx="17" cy="-11" rx="5.5" ry="7" transform="rotate(20 17 -11)" fill="#fcd34d" stroke="#b45309" stroke-width="2"/>
    </g></g>`;
}

// The camera: from the roots up the mountain, down to the smallest sprout, along the wild river,
// in to the huddling bears, wide for the chorus, then a long pull back as the sun crests the peak.
export const camera = [
    { cue: 'start', x: 0, y: -10, z: 1.45 },
    { cue: 'roots', x: 0, y: -23, z: 1.52, beats: 1.6 },
    { cue: 'mountain', x: 0, y: 12, z: 1.3, beats: 3 },
    { cue: 'sings', x: 0, y: 6, z: 1.12, beats: 2 },
    { cue: 'strength', x: 0, y: 14, z: 1.32, beats: 2.5 },
    { cue: 'smallest', x: 0, y: -24, z: 1.75, beats: 2, ease: 'cubic-bezier(.3, 0, .1, 1)' },
    { cue: 'river', x: 10, y: -6, z: 1.3, beats: 1.75 },
    { cue: 'wild', x: 14, y: -8, z: 1.38, beats: 1.5 },
    { cue: 'winter', x: 0, y: 0, z: 1.12, beats: 3 },
    { cue: 'hold', x: 20, y: -10, z: 1.42, beats: 2.5 },
    { cue: 'other', x: 23, y: -12, z: 1.58, beats: 2.5 },
    { cue: 'song', x: 10, y: -6, z: 1.25, beats: 1.75 },
    { cue: 'chorus', x: 0, y: -3, z: 1.04, beats: 2, ease: 'cubic-bezier(.16, 1, .3, 1)' },
    { cue: 'strong', x: 0, y: -6, z: 1.12, beats: 1, ease: 'cubic-bezier(.1, .9, .2, 1)' },
    { cue: 'shoulder1', x: 0, y: -7, z: 1.18, beats: 3 },
    { cue: 'belong', x: 0, y: -4, z: 1.08, beats: 2 },
    { cue: 'pullback', x: 0, y: -4, z: 0.93, beats: 6, ease: 'cubic-bezier(.4, 0, .2, 1)' },
    { cue: 'through', x: 0, y: -3, z: 1.03, beats: 1.65 },
    { cue: 'finale', x: 0, y: 0, z: 1.0, beats: 2.5 },
];
export const shakes = { wild: 5, strong: 13, shoulder2: 6, finale: 5 };
export const flashes = {
    strong: 'radial-gradient(ellipse at 50% 75%, rgba(255, 240, 200, 0.9), rgba(253, 230, 138, 0.25) 45%, transparent 80%)',
    through: 'radial-gradient(circle at 50% 15%, #fff7d1, rgba(252, 211, 77, 0.45) 40%, transparent 80%)',
};
const GOLD = ['#fde68a', '#fcd34d', '#fff7d1'];
export const fx = {
    stars: { count: 80, bottom: 400, color: '#e0e7ff', fade: { chorus: 0.25, pullback: 0.08, through: 0 } },
    emitters: [
        { type: 'wander', x: [-200, 1800], y: [480, 700], rate: 2.6, size: [1.6, 3], life: [4, 7], speed: [6, 22], blink: 5, colors: ['#d9f99d', '#fef08a'], off: 'winter' },
        { type: 'wander', x: [-200, 1800], y: [480, 700], rate: 2.4, size: [1.6, 3], life: [4, 7], speed: [6, 22], blink: 5, colors: ['#d9f99d', '#fef08a'], on: 'hold', off: 'pullback' },
        { type: 'fall', kind: 'flake', x: [-400, 2000], y: [-60, -20], angle: Math.PI / 2, spread: 0.2, rate: 34, size: [2, 5.5], life: [9, 13], speed: [45, 95], sway: 34, colors: ['#ffffff', '#e0f2fe'], on: 'winter', off: 'chorus' },
        { type: 'rise', x: [-200, 1800], y: [600, 760], rate: 4, size: [1.4, 3], life: [5, 9], speed: [14, 40], sway: 20, colors: GOLD, on: 'chorus', boost: { pullback: 1.8, through: 2.6 } },
    ],
    bursts: [
        { cue: 'roots', at: [800, 650], count: 30, colors: GOLD, size: [1.4, 3.2], speed: [40, 140], life: [1, 2], drag: 1.4, angle: -Math.PI / 2, spread: 1.4, jitter: 260 },
        { cue: 'things', at: [800, 584], count: 34, colors: ['#bbf7d0', '#fef08a', '#fff'], size: [1.4, 3.4], speed: [60, 200], life: [0.8, 1.6], drag: 1.5 },
        { cue: 'wild', at: [700, 640], count: 34, colors: ['#b2f3ef', '#e0f2fe', '#fff'], size: [1.4, 3.6], speed: [120, 300], life: [0.6, 1.2], drag: 1.2, gravity: 400, angle: -Math.PI / 2, spread: 0.9 },
        { cue: 'strong', at: [800, 612], count: 46, kind: 'flake', colors: ['#d6c3a5', '#c8b08a'], size: [6, 14], speed: [80, 260], life: [0.8, 1.5], drag: 2, gravity: 120, angle: -Math.PI / 2, spread: 1.5, jitter: 300 },
        { cue: 'through', at: [800, 140], count: 70, colors: GOLD, size: [1.6, 4], speed: [140, 420], life: [1, 2], drag: 1.2 },
        { cue: 'finale', at: [800, 360], count: 100, colors: GOLD, size: [1.6, 4.4], speed: [160, 520], life: [0.9, 2], drag: 1.1 },
    ],
};

export function render({ lite = false } = {}) {
    const S = 'avs-grizzly';

    const defs = `<defs>
        <linearGradient id="gr-sky" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stop-color="#070a24"/><stop offset="0.5" stop-color="#1b1a48"/><stop offset="0.8" stop-color="#3a2656"/><stop offset="1" stop-color="#5b2f4a"/>
        </linearGradient>
        <linearGradient id="gr-aurora" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#5eead4" stop-opacity="0"/><stop offset="0.6" stop-color="#5eead4" stop-opacity="0.45"/><stop offset="1" stop-color="#a7f3d0" stop-opacity="0"/></linearGradient>
        <radialGradient id="gr-sun"><stop offset="0" stop-color="#fff7d1"/><stop offset="0.6" stop-color="#fcd34d"/><stop offset="1" stop-color="#f59e0b"/></radialGradient>
        <radialGradient id="gr-glow"><stop offset="0" stop-color="#fde68a" stop-opacity="0.85"/><stop offset="1" stop-color="#f59e0b" stop-opacity="0"/></radialGradient>
        <linearGradient id="gr-ray" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stop-color="#ffe7a8" stop-opacity="0.55"/><stop offset="1" stop-color="#fff3c4" stop-opacity="0"/></linearGradient>
        <linearGradient id="gr-leaf" x2=".28" y2="1"><stop stop-color="#f8ee8a"/><stop offset=".48" stop-color="#77b64a"/><stop offset="1" stop-color="#174932"/></linearGradient>
        <linearGradient id="gr-meadow" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1d3b26"/><stop offset="1" stop-color="#0a1810"/></linearGradient>
    </defs>`;
    const sky = `${defs}<rect x="-700" y="-500" width="3000" height="1900" fill="url(#gr-sky)"/>${paintedSky(skyArt)}`;
    const aurora = `<g class="gr-aurora">
            <path class="gr-aurora__band" d="M-500 160 C0 60 300 220 600 120 C900 20 1200 200 1500 90 C1700 20 1900 120 2100 80 L2100 260 C1800 300 1600 220 1400 290 C1100 380 900 230 600 300 C300 370 100 260 -500 330 Z" fill="url(#gr-aurora)"/>
            ${lite ? '' : '<path class="gr-aurora__band gr-aurora__band--b" d="M-500 220 C100 120 400 260 700 180 C1000 100 1300 250 1600 160 C1800 110 1900 170 2100 150 L2100 300 C1700 340 1400 280 1100 350 C800 420 500 300 200 360 C0 400 -200 330 -500 360 Z" fill="url(#gr-aurora)" opacity="0.7"/>'}
        </g>
        ${northernBear()}
        <g transform="translate(1330 130)"><g class="gr-moon">
            <circle r="70" fill="url(#gr-glow)" opacity="0.4"/>
            <path d="M0 -38 A38 38 0 1 0 0 38 A24 38 0 1 1 0 -38 Z" fill="#fef3c7"/>
        </g></g>
        <g transform="translate(800 120)"><g class="gr-rays">
            ${times(lite ? 8 : 14, i => `<path d="M-14 0 L14 0 L0 -700 Z" transform="rotate(${f((i / (lite ? 8 : 14)) * 360)})" fill="url(#gr-ray)" opacity="0.6"/>`)}
        </g></g>
        <g transform="translate(800 120)"><g class="gr-sun avs-mover">
            <circle r="150" fill="url(#gr-glow)"/>
            ${starDial(96,32,"#fff4bf")}
            <circle r="72" fill="url(#gr-sun)"/>
        </g></g>`;
    const mountain = `<image href="${landscape}" x="-340" y="143" width="2280" height="540" preserveAspectRatio="none"/>
        ${valley(lite)}
        <ellipse class="gr-rim" cx="824" cy="214" rx="365" ry="180" fill="url(#gr-glow)"/>`;
    const mid = `<g class="gr-midforest">${forest(610, 415, 178)}</g>
        ${river(lite)}`;
    const meadow = `<path d="M-700 640 C-300 610 -100 600 200 620 C400 610 500 604 700 596 C900 596 1100 606 1400 620 C1700 600 2000 610 2300 630 L2300 1400 L-700 1400 Z" fill="url(#gr-meadow)"/>
        <path d="M-700 640 C-300 610 -100 600 200 620 C400 610 500 604 700 596 C900 596 1100 606 1400 620 C1700 600 2000 610 2300 630" stroke="#3f6b45" stroke-width="3" fill="none" opacity="0.7"/>
        ${alpineGrass(lite)}
        <g class="gr-filaments" fill="none" stroke="#ffe485" stroke-dasharray="1" stroke-dashoffset="1" stroke-linecap="round">
            ${[-1,1].map(side=>`<g transform="translate(800 598) scale(${side} 1)">
                ${times(6,i=>`<path pathLength="1" d="M0 0Q${i*19} 25 ${87+i*21} ${i*9+12}T${221+i*35} ${88-i*9}q32 -24 74 7t132 -3" stroke-width="${i%2?1.4:3}" opacity=".72"/>`)}
            </g>`).join('')}
        </g>
        <g fill="none" stroke="#f6af66" opacity=".52">
            ${[-1,1].map(side => `<g transform="translate(800 601) scale(${side} 1)">
                <path d="M0 0Q35 40 122 39T291 72Q334 69 375 91 M81 37C92 56 73 86 118 132 M176 42Q226 17 293 33 M233 55Q251 113 320 131" stroke-width="4"/>
                ${lightTrail('roots','M0 0Q35 40 122 39T291 72L375 70','#ffce60',2.4)}
            </g>`).join('')}
        </g>
        <ellipse class="gr-roots" cx="800" cy="640" rx="590" ry="78" fill="url(#gr-glow)"/>`;
    const bears = `<defs>
        <image id="gr-art" href="${head}" x="-125" y="-190" width="250" height="194"/>
        <clipPath id="gr-trunk"><path d="M-125 -190H48L35 -142 66 -109 125 -98V-63H-125Z"/></clipPath>
        <clipPath id="gr-face"><path d="M35 -190H125V-89L56 -100 24 -137Z"/></clipPath>
        <clipPath id="gr-back-legs"><rect x="-125" y="-78" width="105" height="84"/></clipPath>
        <clipPath id="gr-front-legs"><rect x="-20" y="-78" width="145" height="84"/></clipPath>
    </defs><g class="gr-notes">${notes('gr-note--a')}${notes('gr-note--b')}</g>
        ${lightTrail('together', 'M330 570 Q473 380 800 454 T1270 530', '#ffdc71', 2.3)}
        <g class="gr-family">${[1, 2, 3, 4, 5].map(bear).join('')}</g>
        <g transform="translate(800 618)">
            <g class="gr-sprout">
                <ellipse cx="0" cy="-20" rx="40" ry="40" fill="url(#gr-glow)" opacity="0.6"/>
                <g class="gr-stalk">
                    <path d="M-2 0Q-6 -26 5 -51Q-2 -19 2 0" fill="#a2bc55"/>
                    ${[-1,1].map(side=>`<g transform="translate(${side*2} ${-33-side*10}) scale(${side} 1)">
                        <path d="M0 0Q4 -19 36 -14Q25 9 0 0" fill="url(#gr-leaf)"/>
                        <path d="M0 0L32 -13M12 -5l5 -7M19 -8l9 1" stroke="#dcf398" fill="none"/>
                    </g>`).join('')}
                </g>
                <ellipse cx="0" cy="2" rx="12" ry="5" fill="#5b3a1e"/>
            </g>
            <g class="gr-sparkle">${times(8, i => `<path d="M0 -6 L1.6 -1.6 L6 0 L1.6 1.6 L0 6 L-1.6 1.6 L-6 0 L-1.6 -1.6 Z" transform="rotate(${i * 45}) translate(0 -46)" fill="#fef08a"/>`)}</g>
        </g>
        <g transform="translate(800 360)"><g class="gr-pawring">${times(lite ? 6 : 10, i => paw(i, lite ? 6 : 10, 196))}</g></g>`;
    const front = `<g class="gr-frontforest">${forest(702, 541, 244)}</g>
        <path d="M-700 700 C-300 680 0 700 300 690 C380 690 420 720 490 810 L750 1400 L-700 1400 Z M1110 810 C1180 720 1220 690 1300 690 C1600 700 1900 680 2300 700 L2300 1400 L850 1400 Z" fill="#06120b"/>`;
    return [
        layer(S, 'sky', 0.05, sky),
        wash('gr-dawn', 0.05),
        layer(S, 'aurora', 0.12, aurora),
        layer(S, 'mountain', 0.4, mountain),
        layer(S, 'mid', 0.74, mid),
        layer(S, 'meadow', 0.88, meadow),
        layer(S, 'bears', 1, bears),
        layer(S, 'front', 1.18, front),
        wash('gr-cold', 0),
        wash('gr-warmth', 0),
    ].join('');
}

// Movement lengths and anticipation are in beats, relative to the sung cue.
const motion = {
    '.gr-bear--1': [
        { cue: 'start', x: -200, y: 612, z: 1 },
        { cue: 'hold', x: 513, y: 612, z: 1, beats: 3.25, lead: 0.95 },
        { cue: 'chorus', x: 564, y: 606, z: 1, beats: 2.25, lead: 0.5 },
        { cue: 'shoulder2', x: 638, y: 612, z: 1, beats: 2.3, lead: 0.95 },
    ],
    '.gr-bear--2': [
        { cue: 'start', x: -330, y: 612, z: 0.56 },
        { cue: 'hold', x: 696, y: 612, z: 0.56, beats: 3.25, lead: 0.95 },
        { cue: 'other', x: 656, y: 616, z: 0.54, beats: 1.65, lead: 0.3 },
        { cue: 'chorus', x: 800, y: 633, z: 0.56, beats: 2.25, lead: 0.5 },
    ],
    '.gr-bear--3': [
        { cue: 'start', x: 1900, y: 612, z: 1 },
        { cue: 'chorus', x: 1036, y: 606, z: 1, beats: 4, lead: 0.95 },
        { cue: 'shoulder2', x: 962, y: 612, z: 1, beats: 2.3, lead: 0.95 },
    ],
    '.gr-bear--4': [
        { cue: 'start', x: 2050, y: 612, z: 0.81 },
        { cue: 'chorus', x: 1300, y: 606, z: 0.81, beats: 4, lead: 0.95 },
        { cue: 'shoulder1', x: 1171, y: 602, z: 0.81, beats: 2.3, lead: 0.95 },
    ],
    '.gr-bear--5': [
        { cue: 'start', x: -360, y: 612, z: 0.81 },
        { cue: 'chorus', x: 300, y: 606, z: 0.81, beats: 4, lead: 0.95 },
        { cue: 'shoulder1', x: 429, y: 602, z: 0.81, beats: 2.3, lead: 0.95 },
    ],
};

export default { rig, motion, cues, render, camera, shakes, flashes, fx };
