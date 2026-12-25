// features/relicAuroraCore.mjs — the aurora behind a Legendary Artifact, as one small shader (pure text, no DOM).
// ui/core/relicAurora.js runs it live in the app; tools/relic-art/ paints one still moment of it for weak computers.

/** The two aurora colours of each relic family. */
export const AURORA = {
    purse: [[1, 0.72, 0.2], [0.86, 0.42, 1]],
    guild: [[1, 0.36, 0.42], [1, 0.72, 0.3]],
    wayfinder: [[0.2, 0.92, 0.78], [0.35, 0.6, 1]],
    story: [[0.66, 0.46, 1], [0.3, 0.82, 1]],
    heart: [[1, 0.45, 0.68], [0.72, 0.55, 1]],
    retired: [[0.45, 0.72, 1], [0.62, 0.95, 0.85]],
};

/** `vec4 aurora(p, t, A, B)`: p runs from -1 to 1, t is seconds; gives colour and strength (not premultiplied). */
export const AURORA_GLSL = `
float auH(vec2 p) { p = fract(p * vec2(.1031, .1130)); p += dot(p, p.yx + 33.33); return fract((p.x + p.y) * p.x); }
float auN(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(auH(i), auH(i + vec2(1, 0)), f.x), mix(auH(i + vec2(0, 1)), auH(i + 1.), f.x), f.y); }
/** one curtain: a bright hem that folds back on itself, and rays climbing from it */
float auVeil(vec2 p, float f, float t) {
  float x = p.x + .1 * sin(p.y * 2.2 + f + t * .5) + .07 * sin(t * .23 + f * 2.);
  float base = -.5 + .24 * f + .17 * sin(x * (2.3 + .5 * f) + f * 2.4 + t * (.42 - .1 * f)) + .06 * sin(x * 6.1 + f * 4. - t * .8);
  float up = p.y - base; float tall = .32 + .16 * sin(x * 2.9 + f * 1.7 + t * .6) + .1 * auN(vec2(x * 5. + t * .4, f * 7.));
  float fold = .35 + .95 * pow(.5 + .5 * sin(x * (4.3 + f) + f * 5. - t * (.7 + .15 * f)), 2.);
  float rays = .5 + .7 * auN(vec2(x * 17. + t * .55, up * .8 + f * 9.)) * (.55 + .6 * auN(vec2(x * 40. - t * .9, f * 5.)));
  return smoothstep(-.05, .03, up) * exp(-max(up, 0.) / tall) * fold * rays + .55 * exp(-abs(up) * 34.) * fold; }
vec4 aurora(vec2 p, float t, vec3 A, vec3 B) {
  vec3 sum = vec3(0); float all = 0.;
  for (int i = 0; i < 4; i++) { float f = float(i) * .75; float v = auVeil(i == 1 || i == 3 ? vec2(-p.x, p.y) : p, f, t) * .8; vec3 k = mix(A, B, clamp(.5 + .7 * sin(f * 2.1 + p.x * 1.8 + t * .35) + .5 * p.y, 0., 1.)); sum += k * v; all += v; }
  float halo = .4 * exp(-dot(p, p) * 3.4); sum += mix(A, B, .5 + .5 * p.y) * halo; all += halo;
  vec3 c = sum / max(all, 1e-3); c = mix(c, vec3(1), .5 * smoothstep(1.1, 2.6, all));
  return vec4(sqrt(c * .3 + c * c * .7), clamp(1. - exp(-all * 1.5), 0., .94) * smoothstep(.97, .32, length(p))); }`;
