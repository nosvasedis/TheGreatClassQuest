// tools/relic-art/clay.mjs — what every Legendary Artifact is sculpted from: metal, velvet, paper, enamel, gems
// and glass, lit by one warm lamp with the relic family's aurora shining from both sides. Form comes from
// light only: no outlines. relics.mjs holds the shapes, render.mjs paints them.

import { AURORA, AURORA_GLSL } from '../../features/relicAuroraCore.mjs';

const LIB = `precision highp float; precision highp int;
layout(location=0) out vec4 oLit; layout(location=1) out vec4 oTint; layout(location=2) out vec4 oFix;
uniform vec2 uRes, uJitter; uniform vec4 uTile; uniform int ZI;
/** d distance, c colour, m metal, r rough, e own light, g gem */
struct M { float d; vec3 c; float m; float r; float e; float g; };
const float PI = 3.14159265;
const vec3 GOLD = vec3(1., .74, .3), SILVER = vec3(.86, .9, .98), PAPER = vec3(.98, .9, .72), WOOD = vec3(.5, .29, .17);
float h1(float n) { return fract(sin(n * 127.1) * 43758.5453); }
float h3(vec3 p) { return fract(sin(dot(p, vec3(127.1, 311.7, 74.7))) * 43758.5453); }
float vn(vec3 p) { vec3 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); vec2 o = vec2(0, 1); return mix(mix(mix(h3(i), h3(i + o.yxx), f.x), mix(h3(i + o.xyx), h3(i + o.yyx), f.x), f.y), mix(mix(h3(i + o.xxy), h3(i + o.yxy), f.x), mix(h3(i + o.xyy), h3(i + o.yyy), f.x), f.y), f.z); }
mat2 R(float a) { float c = cos(a), s = sin(a); return mat2(c, -s, s, c); }
float smin(float a, float b, float k) { float h = max(k - abs(a - b), 0.) / k; return min(a, b) - h * h * k * .25; }
float smax(float a, float b, float k) { return -smin(-a, -b, k); }
M U(M a, M b) { if (b.d < a.d) return b; return a; }
M gold(float d) { return M(d, GOLD, 1., .22, 0., 0.); }
M metal(float d, vec3 c) { return M(d, c, 1., .22, 0., 0.); }
M matte(float d, vec3 c) { return M(d, c, 0., .85, 0., 0.); }
M satin(float d, vec3 c) { return M(d, c, 0., .4, 0., 0.); }
M jewel(float d, vec3 c) { return M(d, c, 0., .05, .12, 1.); }
M lamp(float d, vec3 c) { return M(d, c, 0., .5, 1., 0.); }
void ink(inout M a, vec3 c, float k) { a.c = mix(a.c, c, k); }
/** turns a spot of any material to gold leaf */
void gild(inout M a, float k) { a.c = mix(a.c, GOLD, k); a.m = mix(a.m, 1., k); a.r = mix(a.r, .24, k); a.g *= 1. - k; a.e *= 1. - k; }
float ball(vec3 p, float r) { return length(p) - r; }
float ell(vec3 p, vec3 r) { float k = length(p / r); return k * (k - 1.) / length(p / (r * r)); }
float box(vec3 p, vec3 b, float r) { vec3 q = abs(p) - b + r; return length(max(q, 0.)) + min(max(q.x, max(q.y, q.z)), 0.) - r; }
float cone(vec3 p, vec3 a, vec3 b, float r1, float r2) { vec3 ba = b - a; float h = clamp(dot(p - a, ba) / dot(ba, ba), 0., 1.); return length(p - a - ba * h) - mix(r1, r2, h); }
/** a rounded drum around y */
float drum(vec3 p, float h, float r, float e) { vec2 d = vec2(length(p.xz) - r, abs(p.y) - h) + e; return min(max(d.x, d.y), 0.) + length(max(d, 0.)) - e; }
/** a ring lying around y, or facing us */
float ringY(vec3 p, float R0, float r) { return length(vec2(length(p.xz) - R0, p.y)) - r; }
float ringZ(vec3 p, float R0, float r) { return length(vec2(length(p.xy) - R0, p.z)) - r; }
/** a flat drawing given a rounded thickness */
float ext(float d, float z, float h, float r) { vec2 w = vec2(d + r, abs(z) - h + r); return min(max(w.x, w.y), 0.) + length(max(w, 0.)) - r; }
/** a cushioned drawing: thick in the middle, thin at its edge */
float puff(float d, float z, float h, float w) { float k = clamp(-d / w, 0., 1.); return max(d, abs(z) - h * sqrt(k * (2. - k))) * .6; }
float line(vec2 p, vec2 a, vec2 b) { vec2 q = p - a, e = b - a; return length(q - e * clamp(dot(q, e) / dot(e, e), 0., 1.)); }
float starD(vec2 p, float r, float k) { float a = atan(p.x, p.y); a = abs(mod(a + PI / 5., PI / 2.5) - PI / 5.); vec2 q = length(p) * vec2(sin(a), cos(a)); vec2 A = vec2(0, r), B = k * r * vec2(sin(PI / 5.), cos(PI / 5.)); vec2 e = B - A; float s = dot(q - A, normalize(vec2(-e.y, e.x))); return s; }
/** a five-pointed star with a ridge down every arm */
float star(vec3 p, float r, float h) { float d = starD(p.xy, r, .5); return max(d, abs(p.z) - h * clamp(-d / (r * .42), 0., 1.) - .012) * .62 - .012; }
float heartD(vec2 p, float r) { p /= r; p.y += .55; p.x = abs(p.x); float d; if (p.y + p.x > 1.) d = sqrt(dot(p - vec2(.25, .75), p - vec2(.25, .75))) - sqrt(2.) / 4.; else { vec2 a = p - vec2(0, 1.); float t = .5 * max(p.x + p.y, 0.); vec2 b = p - t; d = sqrt(min(dot(a, a), dot(b, b))) * sign(p.x - p.y); } return d * r; }
float cloverD(vec2 p, float r) { float d = 1e3; for (int i = ZI; i < 4; i++) { vec2 q = p * R(PI / 4. + PI / 2. * float(i)); d = min(d, heartD(q - vec2(0, r * .52), r * .62)); } return d; }
float moonD(vec2 p, float r) { return max(length(p) - r, r * .82 - length(p - vec2(r * .48, r * .2))); }
/** a cut stone facing us */
float cut(vec3 p, float r, float h) { float a = atan(p.y, p.x); float n = PI / 4.; a = abs(mod(a + n * .5, n) - n * .5); float x = length(p.xy) * cos(a); return max(max(x - r, (x * .8 + abs(p.z) * .75) - r * .92), abs(p.z) - h) * .8; }
/** a six-sided crystal from a to b */
float shard(vec3 p, vec3 a, vec3 b, float r) { vec3 d = b - a; float L = length(d); d /= L; vec3 u = normalize(cross(d, vec3(.3, .1, 1.))), v = cross(d, u); vec3 q = vec3(dot(p - a, u), dot(p - a, d), dot(p - a, v)); float x = 0.; for (int i = ZI; i < 3; i++) { float n = PI / 3. * float(i) + .2; x = max(x, abs(dot(q.xz, vec2(cos(n), sin(n))))); } float t = q.y / L; return max(max(x - r * mix(.72, 1., clamp(t / .66, 0., 1.)), (x + (q.y - L) * (r / (.34 * L))) * .82), -q.y) * .8 - .006; }
/** a coin lying in the plane of p.xz */
M coin(vec3 p, float r) { float l = length(p.xz); float d = drum(p, .045, r, .02); d = min(d, max(abs(l - r * .86) - .025, abs(p.y) - .06)); M a = gold(d); float s = starD(p.xz, r * .56, .5); a.d -= .02 * smoothstep(.01, -.02, s); return a; }
float tassel(vec3 p) { float d = ball(p, .06); float t = clamp(-p.y / .26, 0., 1.); float r = .05 + .035 * t; return min(d, max(length(p.xz) - r - .008 * sin(atan(p.x, p.z) * 9.), max(p.y, -p.y - .28)) * .7); }
`;

const PAINT = `
#ifndef HAS_GLASS
float glass(vec3 p) { return 1e3; } const vec3 GLASS = vec3(1);
#endif
#ifndef YAW
#define YAW .32
#endif
#ifndef PITCH
#define PITCH .2
#endif
#ifndef ZOOM
#define ZOOM 1.12
#endif
const vec3 KEY = normalize(vec3(-.55, .74, .52));
vec3 turn(vec3 p) { p.yz *= R(-PITCH); p.xz *= R(YAW); return p; }
M look(vec3 p) { M a = map(turn(p)); a.d *= .72; return a; }
float shell(vec3 p) { return glass(turn(p)) * .72; }
vec3 nrm(vec3 p) { vec3 n = vec3(0); for (int i = ZI; i < 4; i++) { vec3 k = .5773 * (2. * vec3(float(((i + 3) >> 1) & 1), float((i >> 1) & 1), float(i & 1)) - 1.); n += k * look(p + k * .004).d; } return normalize(n); }
vec3 nrmG(vec3 p) { vec3 n = vec3(0); for (int i = ZI; i < 4; i++) { vec3 k = .5773 * (2. * vec3(float(((i + 3) >> 1) & 1), float((i >> 1) & 1), float(i & 1)) - 1.); n += k * shell(p + k * .004); } return normalize(n); }
/** the room the metal mirrors: a big soft window, a thin one, and the aurora on both sides */
vec3 room(vec3 d, float r) {
  float w = .06 + r * .5; vec3 c = mix(vec3(.36, .25, .24), vec3(.8, .78, .86), smoothstep(-.8, .7, d.y));
  c += vec3(2.1, 1.95, 1.7) * smoothstep(.72 - w, .72 + w, dot(d, KEY)) ;
  c += vec3(.9, .85, .85) * smoothstep(w, 0., abs(d.x - .62) - .07) * smoothstep(-.5, .3, d.y);
  c += AA * .95 * smoothstep(.1, 1., d.x) * smoothstep(.9, -.4, d.y) + AB * .85 * smoothstep(.2, 1., -d.x) * smoothstep(.7, -.6, d.y);
  return c; }
void main() {
  oTint = oFix = vec4(0); vec2 px = ((gl_FragCoord.xy + uTile.xy + uJitter) / uRes * 2. - 1.) * ZOOM; vec3 rd = vec3(0, 0, -1), ro = vec3(px, 4.);
  float t = 1.; M a; bool hit = false; for (int i = ZI; i < 260; i++) { a = look(ro + rd * t); if (a.d < .0012) { hit = true; break; } t += a.d; if (t > 7.) break; }
  vec3 c = vec3(0); float al = 0.;
  if (hit) { vec3 p = ro + rd * t, n = nrm(p); float ao = 0., k = 1.; for (int i = ZI + 1; i < 6; i++) { float h = .055 * float(i); ao += k * (h - look(p + n * h).d / .72); k *= .62; } ao = clamp(1. - .95 * ao, .16, 1.);
    float sh = 1., s = .05; for (int i = ZI; i < 36; i++) { float h = look(p + n * .012 + KEY * s).d; sh = min(sh, 16. * h / s); s += clamp(h, .025, .16); if (sh < .01 || s > 2.6) break; } sh = clamp(sh, 0., 1.);
    vec3 al0 = a.c * a.c * .72 + a.c * .28; float nv = max(dot(n, -rd), 0.), fr = pow(1. - nv, 4.); vec3 rf = reflect(rd, n);
    float wrap = smoothstep(-.35, 1., dot(n, KEY)); vec3 soft = al0 * (vec3(1.42, 1.28, 1.08) * wrap * mix(.22, 1., sh) + mix(vec3(.42, .3, .32), vec3(.46, .52, .68), .5 + .5 * n.y) * ao);
    vec3 side = AA * pow(clamp(.5 + .75 * n.x - .3 * n.z, 0., 1.), 3.) + AB * pow(clamp(.5 - .75 * n.x - .3 * n.z, 0., 1.), 3.); soft += side * (.22 + .5 * al0) * ao * .8;
    float gl = pow(max(dot(rf, KEY), 0.), mix(90., 9., a.r)); soft += (1. - a.r) * vec3(1.2, 1.12, 1.) * gl * .75 * sh + fr * room(rf, .6) * .32 * ao * (1. - .4 * a.r);
    vec3 mir = mix(al0, vec3(1.), fr * .5) * room(rf, a.r) * mix(.45, 1., ao) * mix(.8, 1., sh) + al0 * .16 * wrap;
    if (a.g > .01) { vec3 q = turn(p); vec3 rr = refract(rd, n, .62); float f = .5 + .5 * sin(dot(rr, vec3(2.2, 3.1, 1.7)) * 2. + dot(q, vec3(1.7, 2.6, 1.2))); float deep = .45 + .9 * f * f; vec3 j = al0 * deep * (.75 + .6 * wrap) + al0 * a.c * 1.3 * pow(max(dot(rr, -KEY), 0.), 2.); j += room(rf, .05) * (.12 + .8 * fr) + vec3(1.2) * pow(max(dot(rf, KEY), 0.), 70.); soft = mix(soft, j, a.g); }
    c = mix(soft, mir, a.m); c = mix(c, a.c * a.c * 1.5 + a.c * .25, a.e * (1. - a.g * .5)); al = 1.; }
  float tg = 1.; bool hg = false; for (int i = ZI; i < 160; i++) { float d = shell(ro + rd * tg); if (d < .0012) { hg = true; break; } tg += d; if (tg > 7. || tg > t) break; }
  if (hg && tg < t) { vec3 p = ro + rd * tg, n = nrmG(p); float nv = max(dot(n, -rd), 0.), fr = pow(1. - nv, 2.4); vec3 rf = reflect(rd, n); vec3 g = GLASS * GLASS; float w = .2 + .7 * fr; vec3 s = room(rf, .05) * (.1 + .75 * fr) + vec3(1.5) * smoothstep(.93, .96, dot(rf, KEY)); c = c * mix(vec3(1), GLASS, .45) * (1. - .45 * fr) * al + g * w + s; float ga = clamp(w * .75 + dot(s, vec3(.3)), 0., 1.); al = max(al, ga); if (!hit) c /= max(al, .3); }
  if (al < .003) return; c = c * 1.12 / (1. + max(c.r, max(c.g, c.b)) * .2); c = pow(max(c, 0.), vec3(.5)); float gy = dot(c, vec3(.3, .59, .11)); oLit = vec4(clamp(mix(vec3(gy), c, 1.14), 0., 1.) * al, al); }`;

const vec = (c) => `vec3(${c.map((n) => n.toFixed(3)).join(',')})`;
export function relicShader({ family, defs = '', helpers = '', map, glass }) {
    const [a, b] = AURORA[family];
    return `#version 300 es
${defs}
${LIB}
const vec3 AA = ${vec(a)}, AB = ${vec(b)};
${helpers}
M map(vec3 p) { ${map} }
${glass ? `#define HAS_GLASS\nconst vec3 GLASS = ${vec(glass.tint)}; float glass(vec3 p) { ${glass.map} }` : ''}
${PAINT}`;
}

/** One still moment of the aurora, for computers that do not run the live one. */
export function auroraShader(family) {
    const [a, b] = AURORA[family];
    return `#version 300 es
${LIB}
${AURORA_GLSL}
void main() { oTint = oFix = vec4(0); vec4 c = aurora((gl_FragCoord.xy + uTile.xy + uJitter) / uRes * 2. - 1., 3., ${vec(a)}, ${vec(b)}); oLit = vec4(c.rgb * c.a, c.a); }`;
}
