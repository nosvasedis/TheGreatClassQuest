// tools/familiar-art/clay.mjs — the clay all Familiars are made of: distance shapes that remember which of the
// child's colours they take, one soft storybook light, and short soft fur. A species (species/*.mjs) writes its
// own rig(), head(), torso(), leg(), tail() and wing(); everything it can wear lives in wardrobe.mjs.
// Space: x to its left, y up, z where it looks. Feet at y = 0. The near side (towards us) is x < 0.
import { KIN_GLSL } from './kin.mjs';
import { WARDROBE } from './wardrobe.mjs';
import { SHAPES } from './shapes.mjs';

export const PART = { tail: 1, wingF: 2, legFF: 4, legFB: 8, body: 16, legNB: 32, legNF: 64, wingN: 128, head: 256 };

const LIB = `
#define TAU 6.2831853
struct M { float d; vec4 w; vec3 k; float e; float s; float f; }; // distance, child's colours, own colour, light of its own, shine, fur
const vec4 MAIN = vec4(1,0,0,0), SEC = vec4(0,1,0,0), BEL = vec4(0,0,1,0), ACC = vec4(0,0,0,1), NONE = vec4(0);
const vec3 INK = vec3(.012,.01,.03), GOLD = vec3(.95,.6,.13), WHITE = vec3(.96,.95,.93), PINK = vec3(1.,.36,.42);
mat2 R(float a) { float c = cos(a), s = sin(a); return mat2(c, -s, s, c); }
M mk(float d, vec4 w) { return M(d, w, vec3(0), 0., .22, FUR); }
M sm(float d, vec4 w, float s) { return M(d, w, vec3(0), 0., s, 0.); }
M fx(float d, vec3 k, float e, float s) { return M(d, NONE, k, e, s, 0.); }
M glow(float d, vec4 w, float e) { return M(d, w, vec3(0), e, .8, 0.); }
M U(M a, M b) { if (a.d < b.d) return a; return b; }
M SU(M a, M b, float k) { float h = clamp(.5 + .5 * (a.d - b.d) / k, 0., 1.); float g = smoothstep(.25, .75, h); return M(mix(a.d, b.d, h) - k * h * (1. - h), mix(a.w, b.w, g), mix(a.k, b.k, g), mix(a.e, b.e, g), mix(a.s, b.s, g), mix(a.f, b.f, g)); }
void dye(inout M m, vec4 w, float t) { m.w = mix(m.w, w, t); m.k *= 1. - t; }
void ink(inout M m, vec3 k, float t) { m.w *= 1. - t; m.k = mix(m.k, k, t); }
float smin(float a, float b, float k) { float h = clamp(.5 + .5 * (a - b) / k, 0., 1.); return mix(a, b, h) - k * h * (1. - h); }
float ell(vec3 p, vec3 r) { float k0 = length(p / r), k1 = length(p / (r * r)); return k0 * (k0 - 1.) / max(k1, 1e-4); }
float cone(vec3 p, vec3 a, vec3 b, float r1, float r2) {
  vec3 ba = b - a; float l2 = dot(ba, ba), rr = r1 - r2, a2 = l2 - rr * rr, il2 = 1. / l2; vec3 pa = p - a; float y = dot(pa, ba), z = y - l2;
  vec3 xx = pa * l2 - ba * y; float x2 = dot(xx, xx), y2 = y * y * l2, z2 = z * z * l2, k = sign(rr) * rr * rr * x2;
  if (sign(z) * a2 * z2 > k) return sqrt(x2 + z2) * il2 - r2; if (sign(y) * a2 * y2 < k) return sqrt(x2 + y2) * il2 - r1; return (sqrt(x2 * a2 * il2) + y * rr) * il2 - r1; }
float tor(vec3 p, float a, float b) { return length(vec2(length(p.xz) - a, p.y)) - b; }
float star(vec2 p, float r, float rf) { const vec2 k1 = vec2(.809016994, -.587785252), k2 = vec2(-k1.x, k1.y); p.x = abs(p.x); p -= 2. * max(dot(k1, p), 0.) * k1; p -= 2. * max(dot(k2, p), 0.) * k2; p.x = abs(p.x); p.y -= r; vec2 ba = rf * vec2(-k1.y, k1.x) - vec2(0, 1); float h = clamp(dot(p, ba) / dot(ba, ba), 0., r); return length(p - ba * h) * sign(p.y * ba.x - p.x * ba.y); }
float heart(vec2 p, float r) { p /= r; p.y += .55; p.x = abs(p.x); if (p.y + p.x > 1.) return (length(p - vec2(.25, .75)) - .3536) * r; return sqrt(min(dot(p - vec2(0, 1), p - vec2(0, 1)), dot(p - .5 * max(p.x + p.y, 0.), p - .5 * max(p.x + p.y, 0.)))) * sign(p.x - p.y) * r; }
float moon(vec2 p, float r) { return max(length(p) - r, r * .82 - length(p - vec2(r * .5, r * .18))); }
float slab(float d, float z, float h, float r) { vec2 w = vec2(d + r, abs(z) - h + r); return min(max(w.x, w.y), 0.) + length(max(w, 0.)) - r; }
float h31(vec3 p) { p = fract(p * vec3(.1031, .1030, .0973)); p += dot(p, p.yxz + 33.33); return fract((p.x + p.y) * p.z); }
vec3 h33(vec3 p) { p = fract(p * vec3(.1031, .1030, .0973)); p += dot(p, p.yxz + 33.33); return fract((p.xxy + p.yxx) * p.zyx); }
float vn(vec3 p) { vec3 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(mix(h31(i), h31(i + vec3(1,0,0)), f.x), mix(h31(i + vec3(0,1,0)), h31(i + vec3(1,1,0)), f.x), f.y), mix(mix(h31(i + vec3(0,0,1)), h31(i + vec3(1,0,1)), f.x), mix(h31(i + vec3(0,1,1)), h31(i + vec3(1,1,1)), f.x), f.y), f.z); }
/** nearest soft dot of a scattered field: distance to its centre, in cells */
float dots(vec3 p) { vec3 i = floor(p); float d = 9.; for (int x = -1; x < 2; x++) for (int y = -1; y < 2; y++) for (int z = -1; z < 2; z++) { vec3 c = i + vec3(x, y, z); d = min(d, length(p - c - .2 - .6 * h33(c))); } return d; }
float gem(vec3 p, vec3 a, vec3 b, float r) { vec3 d = normalize(b - a); vec3 u = normalize(cross(d, vec3(.3, .1, 1))), v = cross(d, u); vec3 q = vec3(dot(p - a, u), dot(p - a, d), dot(p - a, v)); float L = length(b - a); float t = clamp(q.y / L, 0., 1.); float w = r * (t < .62 ? mix(.75, 1., t / .62) : mix(1., .02, (t - .62) / .38)); float x = 0.; for (int i = 0; i < 3; i++) { float an = 1.0472 * float(i); x = max(x, abs(dot(q.xz, vec2(cos(an), sin(an))))); } return max(x - w, max(-q.y, q.y - L)) * .7; }
M ice(vec3 p, vec3 a, vec3 b, float r) { M m = glow(gem(p, a, b, r), ACC * .62, .25); m.k = vec3(.34, .37, .38); return m; }
/** a leaf from a to b, w wide, facing n */
float leaf(vec3 p, vec3 a, vec3 b, float w, vec3 n) { vec3 d = b - a; float L = length(d); d /= L; vec3 s = normalize(cross(d, n)); n = cross(s, d); vec3 q = vec3(dot(p - a, s), dot(p - a, d) / L, dot(p - a, n)); float t = clamp(q.y, 0., 1.); float hw = w * sqrt(max(sin(3.1416 * pow(t, .75)), 0.)) + .004; float qx = clamp(q.x, -w, w); float cup = q.z - .35 * qx * qx / w; return max(length(vec2(max(abs(q.x) - hw, 0.), max(abs(q.y - .5) - .5, 0.) * L)), abs(cup) - .012 - .1 * w) * .7 - .006; }
vec3 bez(vec3 a, vec3 b, vec3 c, float t) { return mix(mix(a, b, t), mix(b, c, t), t); }
/** a bent horn or limb: radius r1 to r2; .y is how far along */
vec2 bend(vec3 p, vec3 a, vec3 b, vec3 c, float r1, float r2) { vec2 o = vec2(1e3, 0); vec3 q = a; for (int i = 0; i < 7; i++) { float t0 = float(i) / 7., t = float(i + 1) / 7.; vec3 n = bez(a, b, c, t); float d = cone(p, q, n, mix(r1, r2, t0), mix(r1, r2, t)); if (d < o.x) o = vec2(d, t0 + clamp(dot(p - q, n - q) / dot(n - q, n - q), 0., 1.) / 7.); q = n; } return o; }
/** a round flower of five petals facing n */
M bloom(vec3 p, vec3 at, vec3 n, float r, vec4 w) { vec3 q = p - at; vec3 u = normalize(cross(n, vec3(.1, 1, .2))), v = cross(n, u); q = vec3(dot(q, u), dot(q, v), dot(q, n)); float a = atan(q.y, q.x); a = mod(a + .6283, 1.2566) - .6283; vec2 f = length(q.xy) * vec2(cos(a), sin(a)); M m = sm(ell(vec3(f - vec2(r * .56, 0), q.z - .25 * f.x), vec3(r * .5, r * .34, r * .16)), w, .15); return U(m, fx(ell(q - vec3(0, 0, r * .08), vec3(r * .26, r * .26, r * .2)), GOLD, 0., .3)); }
/** feathers: a fan of n quills from along the arm, span L; q.z runs out along the wing, q.y is thickness */
M plumes(vec3 q, float L, vec4 a, vec4 b, vec4 c, float n) { q /= L; float k = 1.7; vec3 s = vec3(q.x, q.y * k, q.z); M m = mk(cone(s, vec3(.04,0,0), vec3(.1,0,.6), .15, .09), a);
  for (float i = ZF; i < n; i++) { float f = i / (n - 1.); float an = mix(1.5, .16, f); vec3 ro = vec3(.02 - .02 * f, -.03 - .01 * i, mix(.06, .6, f)); float len = mix(.42, .56, f); vec3 tip = ro + len * vec3(-sin(an), 0, cos(an)); M g = mk(cone(s, ro, tip, .085, .05), mix(b, c, smoothstep(.55, .75, dot(s - ro, tip - ro) / dot(tip - ro, tip - ro)))); m = SU(m, g, .025); }
  for (float i = ZF; i < 5.; i++) { float f = i / 4.; float an = mix(1.4, .35, f); vec3 ro = vec3(.05, .05, mix(.05, .55, f)); m = SU(m, mk(cone(s, ro, ro + .24 * vec3(-sin(an), 0, cos(an)), .085, .05), mix(a, b, .25)), .03); }
  m.d *= L / k; return m; }
`;

const PARTS = `
M one(int b, vec3 p) {
  if (b == 1) { if (uVar > 2) return tailOf(TAILS[uVar - 3], p); return tail(p); } if (b == 2) return wing(p, 1.); if (b == 128) return wing(vec3(-p.x, p.yz), -1.);
  if (b == 4) return leg(p, 1., 1.); if (b == 8) return leg(p, 1., 0.); if (b == 64) return leg(p, -1., 1.); if (b == 32) return leg(p, -1., 0.);
  if (b == 16) return torso(p); float far = length(p - H) - 2.4 * hs; if (far > .25) return M(far, MAIN, vec3(0), 0., .2, 0.); HV = uVar % 3; EARK = uVar > 2 ? EARS[uVar - 3] : 0; M h = head((p - H) / hs, 0.); h.d *= hs; return h; }
M some(vec3 p, int set) { M m = M(1e3, MAIN, vec3(0), 0., .2, 0.); int b = 1; for (int i = ZI; i < 9; i++) { if ((set & b) != 0) m = U(m, one(b, p)); b = b << 1; } return m; }`;

export const PAINT = `mat3 V;
#ifdef WEAR
M shown(vec3 v) { return wear(uWear, V * v); }
float whole(vec3 v) { vec3 p = V * v; return min(some(p, uCast).d, wear(uWear, p).d); }
#else
M shown(vec3 v) { return some(V * v, uShow); }
float whole(vec3 v) { return some(V * v, uCast).d; }
#endif
float bare(vec3 v) { return some(V * v, uHold).d; }
vec3 nrm(vec3 p, float s) { vec3 n = vec3(0); for (int i = ZI; i < 4; i++) { vec3 e = .5773 * (2. * vec3(float(((i + 3) >> 1) & 1), float((i >> 1) & 1), float(i & 1)) - 1.); n += e * shown(p + e * s * 1.7).d; } return normalize(n); }
const vec3 L = vec3(-.4256, .7377, .5202);
float shadow(vec3 p) { float r = 1., t = .03; for (int i = ZI; i < 30; i++) { float h = whole(p + L * t); r = min(r, 7. * h / t); t += clamp(h, .02, .12); if (r < .01 || t > 2.) break; } return clamp(r, 0., 1.); }
float occ(vec3 p, vec3 n) { float ao = 0., k = 1.; for (int i = 1 + ZI; i < 6; i++) { float h = .05 * float(i); ao += k * (h - whole(p + n * h)); k *= .68; } return clamp(1. - 1.7 * ao, .16, 1.); }
/** lit: what the child's colours are multiplied by. fix: what is added on top. */
void light(vec3 p, vec3 n, M m, float fur, float sh, float ao, out vec3 lit, out vec3 fix) {
  float w = dot(n, L), ndv = max(n.z, 0.);
  vec3 key = vec3(1.24, 1.1, .92), sky = vec3(.38, .48, .74), und = vec3(.54, .37, .42);
  lit = key * smoothstep(-.42, 1., w) * sh + (sky * (.5 + .5 * n.y) + und * (.5 - .5 * n.y)) * ao; lit += .2 * (1. - ndv) * key * ao;
  float fr = pow(1. - ndv, 3.); float sp = max(dot(n, normalize(L + vec3(0, 0, 1))), 0.);
  vec3 add = vec3(.75, .85, 1.) * fr * .3 * (.4 + .6 * smoothstep(-.4, .8, n.y)) * ao; add += m.s * key * (.5 * pow(sp, 60.) + .14 * pow(sp, 12.)) * sh * (1. - fur);
  lit = mix(lit, vec3(1.12), m.e); add *= 1. - .5 * m.e; fix = m.k * lit + add; }
void main() { oLit = oTint = oFix = vec4(0);
  float cy = cos(uTurn), sy = sin(uTurn), cx = cos(uPitch), sx = sin(uPitch); V = mat3(cy, 0, -sy, 0, 1, 0, sy, 0, cy) * mat3(1, 0, 0, 0, cx, sx, 0, -sx, cx);
  FUR = uFur; rig();
#ifdef WEAR
  fitCollar();
  if (uWear < 0) { int i = int(gl_FragCoord.x); vec3 e = pose(vec3(0)); vec3 q = i == 0 ? NECK : i == 1 ? H + TOP * hs : i == 2 ? TAILR : i == 3 ? vec3(-WINGR.x, WINGR.yz) : i == 4 ? WINGR : i == 5 ? H + vec3(0, EYE.yz) * hs : i == 6 ? vec3(0, lg + .3 * th, .2) : vec3(0, lg + .3 * th, -bl - .03); oLit = vec4((transpose(V) * q).xy, 0, 1); return; }
#endif
  vec2 uv = (uTile.xy + gl_FragCoord.xy + uJitter - .5 * uRes) / uUnit + vec2(uCx, uCy); vec3 ro = vec3(uv, 4.); M m; float t = 0.; bool hit = false; float FL = .045 * hs;
  for (int i = 0; i < 260; i++) { m = shown(ro - vec3(0, 0, t)); float lim = FL * m.f; if (m.d < lim + .0008) { hit = true; break; } t += (m.d - lim) * .58 + .0002; if (t > 8.) break; }
#ifdef WEAR
  { float s = 0.; bool b = false; for (int i = 0; i < 200; i++) { float d = bare(ro - vec3(0, 0, s)); if (d < .001) { b = true; break; } s += d * .7; if (s > 8.) break; }
    if (b && (!hit || s < t + .004)) { if (uWear == 7 || uWear == 8 || (uWear >= 40 && uWear < 50) || uWear >= 100) return; vec3 p = ro - vec3(0, 0, s); float d = wear(uWear, V * p).d, r = 1., q = .02; for (int i = ZI; i < 16; i++) { float h = wear(uWear, V * (p + L * q)).d; r = min(r, 7. * h / q); q += clamp(h, .02, .08); } float a = .3 * (1. - clamp(r, 0., 1.)) + .32 * smoothstep(.1, 0., d); oLit = vec4(0, 0, 0, a); oFix = vec4(vec3(.05, .025, .05) * a, 0); return; } }
#endif
  if (!hit) return; vec3 p = ro - vec3(0, 0, t);
#ifdef MARK
  { for (int j = 0; j < 30; j++) { m = shown(p); p.z -= m.d * .7; } if (m.d > .02) return; vec3 w = V * p; float a = mark(uMark, w) * (uMark >= 17 ? dot(m.w, vec4(1)) : m.w.x); oLit = vec4(vec3(1.8 * a * a), 1); oTint = vec4(1, 0, 0, 1); }
#else
  float A = 0.; vec3 lit = vec3(0), fix = vec3(0); vec4 tint = vec4(0); float feather = 1.; float SH = -1., AO = 1.; 
#ifndef WEAR
{ vec3 w = V * p; feather = fade(w); if (feather < .01) return; }
  if (m.f > .02) { for (int i = 0; i < 44; i++) { m = shown(p); if (m.d < .0015 || m.f < .02) break; float fl = FL * m.f, h = clamp(m.d / fl, 0., 1.); vec3 n = nrm(p, .006); vec3 q = V * (p - n * m.d); q += vec3(0, 1., -.25) * h * h * fl * .9; vec3 g = q * (34. / hs); g += 1.5 * vn(q * 7.); vec3 id = floor(g); float dn = 9., rn = 0.; for (int x = 0; x < 8; x++) { vec3 c0 = id + vec3(x & 1, (x >> 1) & 1, (x >> 2) & 1) * sign(fract(g) - .5); vec3 rj = h33(c0); float dd = length(g - c0 - .5 - (rj - .5) * .6); if (dd < dn) { dn = dd; rn = rj.x; } } float den = smoothstep(0., .15, .62 * (1. - h * (.75 + .5 * rn)) - dn * .62);
      if (den > .01 && h < 1.) { vec3 l, f; if (SH < 0.) { SH = mix(.3, 1., shadow(p + n * .02)); AO = occ(p, n); } light(p, n, m, 1., SH, AO, l, f); float g2 = mix(.62, 1.1, h) * (.9 + .2 * rn), al = (1. - A) * den * .55; lit += al * l * g2 * dot(m.w, vec4(1)); tint += al * m.w; fix += al * f * g2; A += al; if (A > .97) break; }
      p.z -= max(.0022, (m.d - fl) * .6); if (m.d > fl * 1.05 && A < .02) { bool h2 = false; for (int j = 0; j < 90; j++) { m = shown(p); if (m.d < FL * m.f + .0008) { h2 = true; break; } p.z -= (m.d - FL * m.f) * .6 + .0003; if (p.z < -3.) break; } if (!h2) return; } if (p.z < -3.) break; }
    for (int j = 0; j < 60; j++) { m = shown(p); if (m.d < .001) break; p.z -= m.d * .6; if (p.z < -3.) break; } }
#endif
  if (A < .98 && m.d < .004) { vec3 n = nrm(p, .0015); vec3 l, f; if (SH < 0.) { SH = mix(.3, 1., shadow(p + n * .02)); AO = occ(p, n); } light(p, n, m, m.f > .05 ? 1. : 0., SH, AO, l, f); float g2 = m.f > .05 ? .74 : 1., al = 1. - A; lit += al * l * g2 * dot(m.w, vec4(1)); tint += al * m.w; fix += al * f * g2; A = 1.; }
  A *= feather; oLit = vec4(lit * feather, A); oTint = vec4(tint.xyz * feather, dot(tint, vec4(1)) * feather); oFix = vec4(fix * feather, 0);
#endif
}`;

/** The names of the numbers every form sets; a species adds its own. */
export const BASE = { hs: [0.5, 0.49, 0.46, 0.435, 0.415], neck: [-0.05, 0.03, 0.14, 0.24, 0.34], bl: [0.16, 0.28, 0.39, 0.46, 0.51], lg: [0.08, 0.16, 0.24, 0.31, 0.36], ey: [1.22, 1.14, 1.05, 0.98, 0.93], th: [0.78, 0.87, 0.96, 1.03, 1.09], bw: [0.76, 0.87, 0.94, 1.01, 1.07], form: [1, 2, 3, 4, 5] };

/** The four-legged body most species share, from the numbers above. */
export const QUAD = `
void quadRig() { float by = lg + .3 * th; H = vec3(0, by + .05 + neck + .62 * hs, .34 + .1 * hs); NECK = vec3(0, by + .2 + .5 * neck, .22 + .04 * hs); NR = .24 * bw + .02; CHEST = vec3(0, by + .02, .17 + .27 * bw); BACK = vec3(0, by + .3 * bw, -bl * .45); EYE = vec3(.42, -.02, .72); EYER = ey * 1.32; EYAW = .36; TOP = vec3(0, .84, .05); BROW = 1.; TAILR = vec3(0, by + .06, -bl - .16); WINGR = vec3(.15 * bw, by + .24, -.13); }
M quadTorso(vec3 p) { vec3 a = vec3(abs(p.x), p.yz); float by = lg + .3 * th; M m = mk(cone(p, vec3(0, by + .04, .1), vec3(0, by, -bl), .3 * bw, .27 * bw), MAIN); m = SU(m, mk(ell(p - vec3(0, by + .05, .17), vec3(.3, .34, .27) * bw), MAIN), .1);
  m = SU(m, mk(cone(p, vec3(0, by + .12, .16), H - vec3(0, .25 * hs, .14), .25 * bw, .22 * hs + .08), MAIN), .12); m = SU(m, mk(ell(a - vec3(.15 * bw, by - .06, -bl), vec3(.16 * bw, .2 * bw, .2 * bw)), MAIN), .06);
  dye(m, BEL, smoothstep(.02, .14, p.z - .13 - .42 * a.x) * step(p.y, by + .6)); dye(m, BEL, smoothstep(by - .14 * bw, by - .25 * bw, p.y)); return m; }
M quadLeg(vec3 p, float side, float front, float rad, vec4 foot, float toes) { p.x *= side; float by = lg + .3 * th; float z = front > .5 ? .2 : -bl - .03; vec3 hip = vec3(.17 * bw, by - .02, z), ft = vec3(.185 * bw, .075, z + front * .03); LEGY = by - .02; M m = mk(cone(p, hip, ft, (front > .5 ? .125 : .15) * bw * rad, .084 * rad), mix(foot, MAIN, smoothstep(.13, .24, p.y + .02 * sin(p.x * 40.)))); m = SU(m, mk(ell(p - ft - vec3(0, -.01, .05), vec3(.098, .066, .125) * mix(1., rad, .7)), foot), .03);
  if (toes > .5) { float toe = min(abs(p.x - ft.x - .03), abs(p.x - ft.x + .03)); m.w *= 1. - .5 * smoothstep(.009, .003, toe) * step(ft.z + .1, p.z) * step(p.y, .1) * step(.02, p.y); } return m; }`;

/** The upright body of the birds: an egg on two feet, the head sunk softly into it. */
export const BIRD = `
void birdRig() { UPR = 1.; float by = lg + .44 * th; H = vec3(0, by + .3 * th + neck + .5 * hs, .08 + .12 * neck); NECK = vec3(0, by + .27 * th + neck * .5, .06); NR = .27 * bw; CHEST = vec3(0, by, .36 * bw); BACK = vec3(0, by + .15, -.3 * bw); EYE = vec3(.4, .02, .74); EYER = ey * 1.32; EYAW = .36; TOP = vec3(0, .86, .02); BROW = .95; TAILR = vec3(0, by - .22 * th, -.26 * bw); WINGR = vec3(.3 * bw, by + .2 * th, -.06); }
M birdTorso(vec3 p) { vec3 a = vec3(abs(p.x), p.yz); float by = lg + .44 * th; M m = mk(ell(p - vec3(0, by, 0), vec3(.4 * bw, .47 * th, .4 * bw)), MAIN); m = SU(m, mk(cone(p, vec3(0, by + .1, 0), H - vec3(0, .2 * hs, 0), .33 * bw, .3 * hs + .06), MAIN), .12); dye(m, BEL, smoothstep(.02, .1, p.z - .1 - .6 * a.x * a.x / bw - .1 * a.x) * smoothstep(by + .42 * th, by + .3 * th, p.y)); return m; }
M birdLeg(vec3 p, float s, float f, vec4 w) { p.x *= s; LEGY = lg + .14; if (f < .5) return mk(1e3, w); vec3 hip = vec3(.16 * bw, lg + .14, .02), ft = vec3(.17 * bw, .06, .05); M m = sm(cone(p, hip, ft, .05, .04), w, .4); for (int i = ZI; i < 3; i++) { float t = float(i) - 1.; m = SU(m, sm(cone(p, ft, ft + vec3(.085 * t, -.03, .17 - .03 * abs(t)), .045, .028), w, .4), .02); m = U(m, fx(cone(p, ft + vec3(.085 * t, -.03, .17 - .03 * abs(t)), ft + vec3(.1 * t, -.045, .225 - .03 * abs(t)), .022, .006), INK * 4., 0., .7)); } m = SU(m, sm(cone(p, ft, ft + vec3(0, -.03, -.09), .035, .02), w, .4), .02); return m; }`;

export function shaderFor(species, kind = 'skin') {
    const names = [...new Set([...Object.keys(BASE), ...Object.keys(species.look)])];
    return `#version 300 es
#define ${kind.toUpperCase()}
precision highp float; layout(location=0) out vec4 oLit; layout(location=1) out vec4 oTint; layout(location=2) out vec4 oFix;
uniform vec2 uRes, uJitter; uniform vec4 uTile; uniform int ZI, uShow, uCast, uHold, uWear, uMark, uVar; uniform float ZF, uCx, uCy, uUnit, uTurn, uPitch, uFur, uCrack, uEmblem;
uniform float ${names.join(', ')};
// BULK: a cape lies on the body itself; what stands on the back (gems) comes through it
float BULK = 0.;
float FUR = 0., LEGY = 1e3, NR, EYER, EYAW, BROW, UPR = 0.; vec3 H, NECK, CHEST, BACK, EYE, TOP, TAILR, WINGR;
${LIB}
${QUAD}
${BIRD}
const int EARS[9] = int[9](${species.ears.join(', ')}); const int TAILS[5] = int[5](${species.tails.join(', ')}); const float TAILK = ${(species.tailSize || 1).toFixed(2)};
${SHAPES}
${species.glsl}
${kind === 'skin' ? '' : KIN_GLSL + WARDROBE}
${species.fade || 'float fade(vec3 p) { if ((uShow & 108) == 0) return 1.; one(uShow, p); return mix(1., smoothstep(LEGY + .03, LEGY - .09, p.y), smoothstep(.13, .03, torso(p).d)); }'.replace('one(uShow, p);', 'leg(p, 1., 1.);')}
${PARTS}
${PAINT}`;
}
/** The numbers of one form as uniforms. */
export const numbers = (species, form) => Object.fromEntries(Object.entries({ ...BASE, ...species.look }).map(([k, v]) => [k, Array.isArray(v) ? v[form - 1] : v]));

/** The clay and its uniforms alone, for things that are not animals (the eggs). */
export const BASE_LIB = `precision highp float; layout(location=0) out vec4 oLit; layout(location=1) out vec4 oTint; layout(location=2) out vec4 oFix;
uniform vec2 uRes, uJitter; uniform vec4 uTile; uniform int ZI, uShow, uCast, uHold, uWear, uMark, uVar; uniform float ZF, uCx, uCy, uUnit, uTurn, uPitch, uFur, uCrack, uEmblem; float FUR = 0.;
${LIB}`;

const TURN = { uTurn: -0.52, uPitch: 0.1 };
/** Readies the three programs of a species. */
export const ready = (studio, name, species, kinds = ['skin', 'wear', 'mark']) => Promise.all(kinds.map((k) => studio.compile(`${name}.${k}`, shaderFor(species, k))));
/** Where a form sits: middle x, middle y and size of the square that just holds it (all three heads, feet on the floor). */
export async function frameOf(studio, program, species, form) {
    const N = 96; const wide = 6.4; const box = [1e9, 1e9, -1e9, -1e9];
    for (const uVar of [0, 1, 2]) { const r = await studio.draw({ key: 'frame', program: `${program}.mark`, w: N, h: N, aa: 1, u: { i: { ZI: 0, uShow: 511, uCast: 16, uHold: 0, uWear: 0, uMark: 1, uVar }, f: { ...numbers(species, form), ...TURN, ZF: 0, uUnit: N / wide, uCx: 0, uCy: 2.1, uFur: 0, uEmblem: 0 } } }); if (!r) continue; const k = wide / N; box[0] = Math.min(box[0], r.x * k - wide / 2); box[2] = Math.max(box[2], (r.x + r.w) * k - wide / 2); box[3] = Math.max(box[3], 2.1 + wide / 2 - r.y * k); box[1] = Math.min(box[1], 2.1 + wide / 2 - (r.y + r.h) * k); }
    const size = Math.max(box[2] - box[0], box[3] - box[1]) * 1.02; return [(box[0] + box[2]) / 2, box[1] + size / 2, size];
}
/** Everything one layer's picture needs, in a w-pixel square whose frame may be shrunk (fill < 1) to leave air for crowns and capes. */
export const layerUniforms = (species, form, [cx, cy, size], w, i, fill = 1) => ({ i: { ZI: 0, uShow: 0, uCast: i.uShow === 16 ? 415 : i.uShow === 96 || i.uShow === 32 || i.uShow === 64 ? i.uShow : i.uShow === 128 ? 128 : i.uShow === 2 ? 2 : 511, uHold: 0, uWear: 0, uMark: 0, uVar: 0, ...i }, f: { ...numbers(species, form), ...TURN, ZF: 0, uUnit: (w * fill) / size, uCx: cx, uCy: cy, uFur: species.fur * (form < 4 ? 1 : 0.85), uEmblem: i.emblem || 0 } });
export const eggUniforms = (kind, w, i) => ({ i: { ZI: 0, uShow: i.uShow, uCast: 1, uHold: 0, uWear: 0, uMark: 0, uVar: kind }, f: { ...TURN, ZF: 0, uUnit: w / 1.62, uCx: 0, uCy: 0.66, uFur: 0.4, uCrack: i.crack || 0, uEmblem: 0 } });
