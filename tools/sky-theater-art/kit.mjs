// tools/sky-theater-art/kit.mjs — the clay every Sky Theater visitor is made of: distance shapes that
// carry their own colour, and one soft studio light. A visitor (cast.mjs) only writes `M map(vec3 p)`.
// Space: x forward, y up, z towards the viewer. `T` runs 0…1 through the loop.
export const HEAD = `#version 300 es
precision highp float;
out vec4 o;
uniform vec2 uRes; uniform vec3 uView; uniform vec2 uTurn; uniform float uT; uniform float uNight;
#define TAU 6.2831853
float T; vec3 GLINT;
struct M { float d; vec3 c; float e; float s; }; // distance, colour, own light, shine
vec3 C(int h) { return pow(vec3((h >> 16) & 255, (h >> 8) & 255, h & 255) / 255., vec3(2.2)); }
vec3 DN(int a, int b) { return uNight > .5 ? C(b) : C(a); }
mat2 R(float a) { float c = cos(a), s = sin(a); return mat2(c, -s, s, c); }
float wav(float k, float ph) { return sin(TAU * (T * k + ph)); }
M mk(float d, vec3 c) { return M(d, c, 0., .25); }
M mk(float d, vec3 c, float e, float s) { return M(d, c, e, s); }
M U(M a, M b) { if (a.d < b.d) return a; return b; }
M SU(M a, M b, float k) { float h = clamp(.5 + .5 * (a.d - b.d) / k, 0., 1.); float g = smoothstep(.25, .75, h); return M(mix(a.d, b.d, h) - k * h * (1. - h), mix(a.c, b.c, g), mix(a.e, b.e, g), mix(a.s, b.s, g)); }
float smin(float a, float b, float k) { float h = clamp(.5 + .5 * (a - b) / k, 0., 1.); return mix(a, b, h) - k * h * (1. - h); }
float ell(vec3 p, vec3 r) { float k0 = length(p / r), k1 = length(p / (r * r)); return k0 * (k0 - 1.) / max(k1, 1e-4); }
float cone(vec3 p, vec3 a, vec3 b, float r1, float r2) {
  vec3 ba = b - a; float l2 = dot(ba, ba), rr = r1 - r2, a2 = l2 - rr * rr, il2 = 1. / l2; vec3 pa = p - a; float y = dot(pa, ba), z = y - l2;
  vec3 xx = pa * l2 - ba * y; float x2 = dot(xx, xx), y2 = y * y * l2, z2 = z * z * l2, k = sign(rr) * rr * rr * x2;
  if (sign(z) * a2 * z2 > k) return sqrt(x2 + z2) * il2 - r2; if (sign(y) * a2 * y2 < k) return sqrt(x2 + y2) * il2 - r1; return (sqrt(x2 * a2 * il2) + y * rr) * il2 - r1; }
float box(vec3 p, vec3 b, float r) { vec3 q = abs(p) - b + r; return length(max(q, 0.)) + min(max(q.x, max(q.y, q.z)), 0.) - r; }
float tor(vec3 p, float a, float b) { return length(vec2(length(p.xz) - a, p.y)) - b; }
float cyl(vec3 p, float h, float r, float k) { vec2 d = abs(vec2(length(p.xz), p.y)) - vec2(r, h) + k; return min(max(d.x, d.y), 0.) + length(max(d, 0.)) - k; }
float dot2(vec3 v) { return dot(v, v); }
float tri(vec3 p, vec3 a, vec3 b, vec3 c, float r) { vec3 ba = b - a, pa = p - a, cb = c - b, pb = p - b, ac = a - c, pc = p - c, n = cross(ba, ac);
  return sqrt((sign(dot(cross(ba, n), pa)) + sign(dot(cross(cb, n), pb)) + sign(dot(cross(ac, n), pc)) < 2.) ? min(min(dot2(ba * clamp(dot(ba, pa) / dot2(ba), 0., 1.) - pa), dot2(cb * clamp(dot(cb, pb) / dot2(cb), 0., 1.) - pb)), dot2(ac * clamp(dot(ac, pc) / dot2(ac), 0., 1.) - pc)) : dot(n, pa) * dot(n, pa) / dot2(n)) - r; }
float star2(vec2 p, float r, float rf) { const vec2 k1 = vec2(.809016994, -.587785252), k2 = vec2(-k1.x, k1.y); p.x = abs(p.x); p -= 2. * max(dot(k1, p), 0.) * k1; p -= 2. * max(dot(k2, p), 0.) * k2; p.x = abs(p.x); p.y -= r; vec2 ba = rf * vec2(-k1.y, k1.x) - vec2(0, 1); float h = clamp(dot(p, ba) / dot(ba, ba), 0., r); return length(p - ba * h) * sign(p.y * ba.x - p.x * ba.y); }
float slab(float d2, float y, float h, float r) { vec2 w = vec2(d2 + r, abs(y) - h + r); return min(max(w.x, w.y), 0.) + length(max(w, 0.)) - r; }
const vec3 INK = vec3(.012, .01, .045), BLUSH = vec3(1., .22, .3);
/** A bead of an eye with its glint. */
M eye(M m, vec3 p, vec3 at, float r) { vec3 q = p - at; M e = mk(ell(q, vec3(r * .92, r * 1.18, r * .92)), INK, 0., 1.); m = U(m, e); m = U(m, mk(length(q - GLINT * r * .86) - r * .36, vec3(1), .9, 0.)); return m; }
void blush(inout M m, vec3 p, vec3 at, float r) { m.c = mix(m.c, BLUSH, .55 * smoothstep(r, r * .3, length(p - at))); }
/** Puts p into a wing: z runs along the wing from its root, it bends as it beats. side = 1 near, -1 far. */
vec3 wingSpace(vec3 p, vec3 root, float side, float lift, float beat, float lag, float sweep) {
  p.z *= side; p -= root; float ph = TAU * T; float a = lift + beat * sin(ph); p.yz = vec2(p.y * cos(a) - p.z * sin(a), p.y * sin(a) + p.z * cos(a));
  float b = lag * sin(ph - 1.15); float z = max(p.z, 0.); p.y -= b * z * z; p.x += sweep * z; return p; }
/** A wing of plump feathers in three colours, span L. */
M feathers(vec3 q, float L, vec3 a, vec3 b, vec3 c) { q /= L; float k = 1.9; vec3 s = vec3(q.x, q.y * k, q.z); M m = mk(cone(s, vec3(.02, 0, 0), vec3(.06, 0, .62), .15, .1), a);
  for (int i = 0; i < 6; i++) { float f = float(i) / 5.; float ang = mix(1.45, .12, f); vec3 ro = vec3(.02 - .02 * f, -.04 - .012 * float(i), mix(.08, .62, f)); float len = mix(.36, .42, f); vec3 tip = ro + len * vec3(-sin(ang), 0, cos(ang)); m = SU(m, mk(cone(s, ro, tip, .1, .062), mix(b, c, smoothstep(.3, 1., clamp(dot(s - ro, tip - ro) / (len * len), 0., 1.)))), .035); }
  m.d *= L / k; return m; }
`;

export const TAIL = `
mat3 VIEW;
M at(vec3 v) { return map(VIEW * v); }
vec3 nrm(vec3 p) { vec2 e = vec2(.0012, -.0012); return normalize(e.xyy * at(p + e.xyy).d + e.yyx * at(p + e.yyx).d + e.yxy * at(p + e.yxy).d + e.xxx * at(p + e.xxx).d); }
float shade(vec3 p, vec3 l) { float r = 1., t = .03; for (int i = 0; i < 26; i++) { float h = at(p + l * t).d; r = min(r, 7. * h / t); t += clamp(h, .02, .12); if (r < .01 || t > 1.8) break; } return clamp(r, 0., 1.); }
void main() {
  T = uT; float cy = cos(uTurn.x), sy = sin(uTurn.x), cx = cos(uTurn.y), sx = sin(uTurn.y);
  VIEW = mat3(cy, 0, -sy, 0, 1, 0, sy, 0, cy) * mat3(1, 0, 0, 0, cx, sx, 0, -sx, cx);
  GLINT = VIEW * normalize(vec3(-.38, .55, .75));
  vec2 uv = (gl_FragCoord.xy * 2. - uRes) / uRes.y * uView.z + uView.xy; vec3 ro = vec3(uv, 3.), rd = vec3(0, 0, -1); float t = 0.; M m; bool hit = false;
  for (int i = 0; i < 190; i++) { m = at(ro + rd * t); if (m.d < .0009) { hit = true; break; } t += m.d * .62; if (t > 6.) break; }
  if (!hit) { o = vec4(0); return; }
  vec3 p = ro + rd * t, n = nrm(p); float ndv = max(n.z, 0.);
  vec3 L = uNight > .5 ? normalize(vec3(.35, .8, .5)) : normalize(vec3(-.42, .78, .52));
  float w = dot(n, L), dif = smoothstep(-.35, 1., w), sh = mix(.45, 1., shade(p + n * .012, L)); float ao = 0.; float k = 1.; for (int i = 1; i < 6; i++) { float h = .045 * float(i); ao += k * (h - at(p + n * h).d); k *= .68; } ao = clamp(1. - 1.7 * ao, .25, 1.);
  vec3 key = uNight > .5 ? vec3(1.12, 1.14, 1.5) : vec3(1.62, 1.46, 1.24), sky = uNight > .5 ? vec3(.46, .46, .86) : vec3(.52, .66, .95), under = uNight > .5 ? vec3(.46, .34, .6) : vec3(.62, .42, .5);
  vec3 lit = key * dif * sh + (sky * (.5 + .5 * n.y) + under * (.5 - .5 * n.y)) * ao;
  vec3 col = m.c * lit; col += m.c * m.c * .22 * (1. - ndv) * key; // light bleeding through the clay
  float fr = pow(1. - ndv, 3.2); col += (uNight > .5 ? vec3(.5, .52, 1.1) : vec3(.75, .85, 1.)) * fr * .42 * (.35 + .65 * smoothstep(-.4, .8, n.y));
  vec3 H = normalize(L + vec3(0, 0, 1)); col += m.s * key * (.5 * pow(max(dot(n, H), 0.), 60.) + .16 * pow(max(dot(n, H), 0.), 12.)) * sh;
  col = mix(col, m.c * (uNight > .5 ? 1.55 : 1.18) + .06, m.e);
  col = col / (1. + max(max(col.r, col.g), col.b) * .16) * 1.06; col = pow(clamp(col, 0., 1.), vec3(1. / 2.2)); float g = dot(col, vec3(.3, .59, .11)); col = clamp(mix(vec3(g), col, 1.08), 0., 1.);
  o = vec4(col, 1.);
}`;
