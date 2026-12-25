/**
 * The light on a cloud. A cloud picture (assets/sky-clouds, made by tools/sky-art/render.mjs) is not
 * a photo but a record of how light falls on it: red = sun from the upper right, green = sun from
 * the upper left, blue = open sky above, alpha = the cloud. This file mixes the colours of the hour
 * and the weather into that record, so one small picture serves every sky.
 *
 * No DOM here: it is unit tested (tests/sky-clouds.test.mjs). features/skyClouds.js paints with it.
 */

/** sulk: how much of the sun a heavy sky swallows. sun: where the sun strikes. body: soft white. shade: the underside. rim: thin edges the light shines through. haze: the air in front of far clouds. */
const FAIR = {
    dawn: { sun: '#fff3df', body: '#ffd3cf', shade: '#b493cf', rim: '#ffd9b0', glow: 0.5, haze: '#f7c3cf' },
    day: { sun: '#ffffff', body: '#e6effc', shade: '#8fb0e2', rim: '#ffffff', glow: 0.25, haze: '#a9d6fd' },
    golden: { sun: '#fff4cf', body: '#ffd0a0', shade: '#c08aa6', rim: '#ffe08a', glow: 0.7, haze: '#ffcf9f' },
    twilight: { sun: '#ffb7b4', body: '#a884c4', shade: '#46408c', rim: '#ff9fa8', glow: 0.6, haze: '#7a63ab' },
    night: { sun: '#a9baf0', body: '#5468ab', shade: '#1f2a60', rim: '#dfe7ff', glow: 0.5, haze: '#2c3a80' }
};

/** Weather by day, then the same weather after dark. */
const HEAVY = {
    grey: [{ sun: '#f3f6fa', body: '#c3cddb', shade: '#7c8ba3', rim: '#ffffff', glow: 0.2, haze: '#aab6c6', sulk: 0.15 }, { sun: '#7888a8', body: '#465470', shade: '#1b2438', rim: '#a9b8d6', glow: 0.25, haze: '#2f3b55' }],
    rain: [{ sun: '#ccd5e0', body: '#94a1b5', shade: '#4f5d75', rim: '#e6edf5', glow: 0.25, haze: '#8190a6', sulk: 0.3 }, { sun: '#5f6f90', body: '#354360', shade: '#121a2c', rim: '#8797b8', glow: 0.2, haze: '#24304a', sulk: 0.3 }],
    storm: [{ sun: '#a9b4c8', body: '#5b667e', shade: '#1f2639', rim: '#dbe4f4', glow: 0.4, haze: '#475166', sulk: 0.45 }, { sun: '#5a668a', body: '#2c3552', shade: '#0b1022', rim: '#8a97c4', glow: 0.3, haze: '#191f36', sulk: 0.4 }],
    snow: [{ sun: '#ffffff', body: '#e3eaf4', shade: '#9fb0c9', rim: '#ffffff', glow: 0.25, haze: '#c5d2e2' }, { sun: '#b2c1dc', body: '#5f7196', shade: '#26334f', rim: '#dbe6fa', glow: 0.3, haze: '#3a4866' }],
    fog: [{ sun: '#fbfcfd', body: '#dde4ea', shade: '#adb9c6', rim: '#ffffff', glow: 0.15, haze: '#cfd8df' }, { sun: '#7f8c9e', body: '#525f71', shade: '#2b3645', rim: '#a4b0c0', glow: 0.2, haze: '#3d4958' }],
    ice: [{ sun: '#effcff', body: '#b0d2dc', shade: '#5c8896', rim: '#ffffff', glow: 0.35, haze: '#90bac6' }, { sun: '#7fbdcb', body: '#2f5f6d', shade: '#0d252d', rim: '#c0f0fa', glow: 0.35, haze: '#1c434e' }]
};

/** A low sun still warms the clouds that let some of it through. */
const WARMTH = { grey: 0.45, rain: 0.25, storm: 0.18, snow: 0.45, fog: 0.4, ice: 0.3 };

const rgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
const mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);

/** Names one light, so a finished cloud can be kept and used again. */
export const cloudLightKey = (scene) => `${scene?.light || 'day'}-${scene?.tone || 'fair'}-${scene?.isNight ? 1 : 0}`;

/** The colours for one scene (resolveSkyScene). Unknown words mean a fair day. */
export function cloudLight(scene = {}) {
    const fair = FAIR[scene.light] || FAIR.day;
    const pair = HEAVY[scene.tone];
    const own = pair ? pair[scene.isNight ? 1 : 0] : fair;
    const warm = pair && ['dawn', 'golden', 'twilight'].includes(scene.light) ? WARMTH[scene.tone] : 0;
    const out = { glow: own.glow + (fair.glow - own.glow) * warm, dim: 1 - (own.sulk || 0) };
    for (const k of ['sun', 'body', 'shade', 'rim', 'haze']) out[k] = mix(rgb(own[k]), rgb(fair[k]), warm);
    return out;
}

const curve = (lo, hi) => Float32Array.from({ length: 256 }, (_, i) => { const t = Math.min(1, Math.max(0, (i / 255 - lo) / (hi - lo))); return t * t * (3 - 2 * t); });
const SUN = curve(0.1, 0.8);
const SKY = curve(0.05, 0.85);
/** Thin edge: strongest where the cloud is half see-through. */
const EDGE = Float32Array.from({ length: 256 }, (_, i) => { const a = i / 255; return 4 * a * (1 - a); });

/**
 * Lights the pixels of one cloud in place. `flipped`: the page mirrors this cloud, so it takes the
 * other sun and is lit from the same side as its neighbours. `far` (0 to 1): how much air lies before it.
 */
export function paintCloudLight(px, light, { flipped = false, far = 0 } = {}) {
    const side = flipped ? 1 : 0;
    const { sun, body, shade, rim, glow, haze, dim } = light;
    const air = far * 0.62;
    for (let i = 0; i < px.length; i += 4) {
        const a = px[i + 3];
        if (!a) continue;
        const s = SUN[px[i + side]] * dim;
        const o = SKY[px[i + 2]];
        const e = EDGE[a] * glow * (0.35 + 0.65 * s);
        for (let c = 0; c < 3; c += 1) {
            let v = shade[c] + (body[c] - shade[c]) * o;
            v += (sun[c] - v) * s;
            v += (rim[c] - v) * e;
            px[i + c] = v + (haze[c] - v) * air;
        }
    }
    return px;
}
