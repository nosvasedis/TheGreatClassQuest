// features/anthemVideo/sceneKit.js — small helpers shared by the anthem music video scenes.
// Scenes are plain SVG strings drawn in a 1600×900 world; seeded randomness keeps every showing identical.

export const W = 1600;
export const H = 900;

export function lightning(cls, x, direction) {
    const rand = seeded(x);
    let path = 'M0 -50', branches = '';
    let dx = 0;
    for (let i = 0; i < 32; i++) {
        dx += (rand() - .56) * 55;
        const y = i * 14;
        path += `L${f(dx)} ${y}`;
        if (i % 6 === 2) {
            branches += `M${f(dx)} ${y}`;
            const sign = rand() > .5 ? 1 : -1;
            branches += times(10, () => `l${f(sign * rand() * 27)} ${f(rand() * 30 - 7)}`);
        }
    }
    return `<g transform="translate(${x} 0) scale(${direction} 1)" class="${cls}" fill="none" stroke-linejoin="round">
        <path d="${path}" stroke="#c1b6ff" stroke-width="31" opacity=".16"/>
        <path d="${path}" stroke="#d4d7ff" stroke-width="11" opacity=".56"/>
        <path d="${path}" stroke="#fff" stroke-width="4"/>
        <path d="${branches}" stroke="#fff6ff" stroke-width="2"/>
    </g>`;
}

/** Interpolate successive poses on the audio clock, including after a seek.
 * Each key is [seconds, ...channels]. Smoothstep eases into a held pose. */
export function poses(keys) {
    return t => {
        const i = keys.findIndex(key => key[0] > t);
        if (i <= 0) return keys[i === 0 ? 0 : keys.length - 1].slice(1);
        const a = keys[i - 1], b = keys[i];
        const u = (t - a[0]) / (b[0] - a[0]);
        const k = u * u * (3 - 2 * u);
        return a.slice(1).map((v, j) => v + (b[j + 1] - v) * k);
    };
}

// Keep joint pivots in the parent's local SVG coordinates.
export function joint(root, selector) {
    const node = root.querySelector(selector);
    let last;
    return transform => {
        if (transform !== last) node.setAttribute('transform', transform);
        last = transform;
    };
}

// Overscan keeps the painted edge outside the frame throughout the camera moves.
export function paintedSky(src) {
    return `<image class="avs-sky-art" href="${src}" x="-60" y="-35" width="1720" height="970" preserveAspectRatio="xMidYMid slice"/>`;
}

// A ribbon of light drawn in the same coordinate system as its subject.
// Normalized lengths let long and short curves arrive on the same lyric.
export function lightTrail(cue, path, color, duration, delay = 0) {
    return `<g data-trail="${cue}" data-duration="${duration}" data-delay="${delay}"
        fill="none" stroke-linecap="round" stroke-linejoin="round" stroke="${color}"
        stroke-dasharray="1 1" stroke-dashoffset="1" opacity="0">
        <path pathLength="1" d="${path}" stroke-width="20" opacity=".12"/>
        <path pathLength="1" d="${path}" stroke-width="7" opacity=".55"/>
        <path pathLength="1" d="${path}" stroke-width="2.5" stroke="#fffde2"/>
    </g>`;
}

export function starDial(radius, count, color) {
    return `<g class="avs-dial" fill="${color}" stroke="${color}">
        <circle r="${radius}" fill="none" stroke-width="1.5" opacity=".7"/>
        <circle r="${radius - 9}" fill="none" stroke-dasharray="2 7"/>
        ${times(count, i => `<g transform="rotate(${i * 360 / count}) translate(0 -${radius})">
            ${i % 4 ? '<path d="M0 -5V5" stroke-width="2"/>' : '<path d="M0 -17 Q2 -2 9 0 Q2 2 0 17 Q-2 2 -9 0 Q-2 -2 0 -17"/>'}
        </g>`)}
    </g>`;
}

/** Deterministic random numbers (mulberry32). */
export function seeded(seed = 1) {
    let a = seed >>> 0;
    return () => {
        a = (a + 0x6D2B79F5) >>> 0;
        let t = a;
        t = Math.imul(t ^ (t >>> 15), t | 1);
        t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
}

/** Build `n` pieces of markup. */
export function times(n, fn) {
    let out = '';
    for (let i = 0; i < n; i++) out += fn(i);
    return out;
}

/** Fixed-precision number for SVG attributes. */
export function f(n, digits = 1) {
    return Number(n).toFixed(digits);
}

/** Open the scene's SVG: covers the screen, centred, with the karaoke band kept clear by each scene's layout. */
export function svgOpen(className) {
    return `<svg class="avs ${className}" viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMid slice" xmlns="http://www.w3.org/2000/svg" focusable="false">`;
}

/** A twinkling star field (CSS animates `.avs-twinkle`). */
export function starField(rand, count, { top = 0, bottom = 520, minR = 0.8, maxR = 2.4, color = '#fff' } = {}) {
    return times(count, () => {
        const x = rand() * W;
        const y = top + rand() * (bottom - top);
        const r = minR + rand() * (maxR - minR);
        const d = (rand() * 4).toFixed(2);
        const dur = (2.4 + rand() * 3).toFixed(2);
        return `<circle class="avs-twinkle" cx="${f(x)}" cy="${f(y)}" r="${f(r, 2)}" fill="${color}" style="animation-delay:-${d}s;animation-duration:${dur}s"/>`;
    });
}

/**
 * Rising particles (embers, sparks, motes). Each sits in a `<g>` placed with an attribute transform
 * so the CSS animation (`riseClass`) can move it with transform alone.
 */
export function risingParticles(rand, count, { className = 'avs-rise', yStart = 920, spread = W, x0 = 0, minR = 2, maxR = 5, colors = ['#fff'], minDur = 5, maxDur = 9, drift = 60 } = {}) {
    return times(count, (i) => {
        const x = x0 + rand() * spread;
        const r = minR + rand() * (maxR - minR);
        const dur = minDur + rand() * (maxDur - minDur);
        const delay = rand() * dur;
        const dx = (rand() - 0.5) * 2 * drift;
        const color = colors[i % colors.length];
        return `<g transform="translate(${f(x)} ${f(yStart)})"><circle class="${className}" r="${f(r, 2)}" fill="${color}" style="--dx:${f(dx)}px;animation-duration:${f(dur, 2)}s;animation-delay:-${f(delay, 2)}s"/></g>`;
    });
}

/**
 * A soft cloud made of overlapping round puffs (one path, so it paints in one go).
 * `puffs` are [dx, dy, r] relative to (x, y); the base is flattened at y + flat.
 */
export function cloudPath(x, y, puffs, flat = 0) {
    const circles = puffs.map(([dx, dy, r]) => {
        const cx = x + dx;
        const cy = y + dy;
        return `M${f(cx - r)} ${f(cy)} a${f(r)} ${f(r)} 0 1 0 ${f(r * 2)} 0 a${f(r)} ${f(r)} 0 1 0 ${f(-r * 2)} 0 Z`;
    }).join(' ');
    if (!flat) return circles;
    const xs = puffs.map(([dx, , r]) => [x + dx - r, x + dx + r]).flat();
    const minX = Math.min(...xs);
    const maxX = Math.max(...xs);
    return `${circles} M${f(minX + 10)} ${f(y)} V${f(y + flat)} H${f(maxX - 10)} V${f(y)} Z`;
}

/** A tiered pine (three stacked skirts and a trunk). */
export function pineTree(x, y, h, color) {
    const w = h * 0.46;
    const tier = (top, bottom, half) => `M${f(x)} ${f(top)} L${f(x + half)} ${f(bottom)} Q${f(x)} ${f(bottom - h * 0.05)} ${f(x - half)} ${f(bottom)} Z`;
    return `<path d="${tier(y - h, y - h * 0.58, w * 0.5)} ${tier(y - h * 0.8, y - h * 0.3, w * 0.75)} ${tier(y - h * 0.56, y - h * 0.06, w)} M${f(x - h * 0.03)} ${f(y - h * 0.1)} h${f(h * 0.06)} v${f(h * 0.12)} h${f(-h * 0.06)} Z" fill="${color}"/>`;
}

/**
 * One depth layer of a scene: its own SVG on its own GPU layer. `d` is the depth the camera uses
 * (0 = pinned to the screen, 0.1 = far sky, 1 = the action, >1 = foreground that sweeps past).
 */
export function layer(scene, name, d, inner) {
    return `<div class="avl avl--${name}" data-d="${d}">${svgOpen(scene)}${inner}</svg></div>`;
}

/** A full-screen wash (light, shadow, dawn) as a plain element: its fades run on the GPU, not in the SVG. */
export function wash(className, d = 0) {
    return `<div class="avl avw ${className}" data-d="${d}"></div>`;
}
