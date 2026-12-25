// Frostpaw, the fox of the northern lights. Its tails multiply and ice grows into its crown.
import { EARS, TAILS } from '../../../features/familiarArt/shapes.mjs';
export default {
    ears: EARS.frostpaw, tails: TAILS.frostpaw,
    fur: 0.8,
    look: { mz: [0.25, 0.4, 0.62, 0.82, 0.98], er: [0.72, 0.86, 1, 1.1, 1.18], nt: [1, 1, 2, 4, 7], tl: [0.48, 0.78, 0.98, 1.12, 1.26], ruff: [0, 0, 1, 1.6, 2.2] },
    glsl: `
vec3 EARRING;
vec3 pose(vec3 q) { q.xy *= R(.07); q.yz *= R(-.06); return q; }
void rig() { quadRig(); EARRING = vec3(-.9, .3, .05); }
M head(vec3 q, float t) { q = pose(q); vec3 a = vec3(abs(q.x), q.yz);
  M m = mk(ell(q, vec3(1., .87, .88)), MAIN); m = SU(m, mk(ell(a - vec3(.5, -.3, .28), vec3(.5, .4, .48)), BEL), .3);
  float tf = min(cone(a, vec3(.7, -.28, .1), vec3(1.2, -.4, -.12), .3, .04), cone(a, vec3(.62, -.45, .12), vec3(.98, -.78, -.02), .26, .035)); m = SU(m, mk(tf, BEL), .12);
  m = SU(m, mk(cone(q, vec3(0, -.24, .55), vec3(0, -.31, .78 + .3 * mz), .42, .2), mix(BEL, MAIN, smoothstep(-.12, .02, q.y - .1 * q.z))), .22);
  dye(m, BEL, smoothstep(.13, .06, length((a.xy - vec2(.36, .4)) * vec2(1., 1.5))) * step(0., q.z)); dye(m, SEC, smoothstep(.02, -.02, abs(q.x) - .13 * smoothstep(1., .3, q.y) * smoothstep(.12, .5, q.y)) * step(0., q.z));
  vec2 mo = vec2(a.x, q.y) - vec2(.1, -.42); ink(m, INK * 2., smoothstep(.022, .006, max(abs(length(mo) - .1), mo.y)) * step(.7, q.z) * .85); ink(m, PINK, .35 * smoothstep(.24, .04, length(a - vec3(.72, -.25, .55))));
  if (EARK > 0) m = SU(m, earOf(EARK, q, a, vec3(.52, .5, -.02), .3, .92 * er), .07); else { float len = HV == 1 ? 1.32 : 1.; vec3 e = a - vec3(.52, .5, -.02); e.xy *= R(HV == 1 ? .42 : .3); e.xz *= R(.32); vec3 es = e * vec3(1., 1., 2.1); float eo = cone(es, vec3(0), vec3(.02, .92 * er * len, 0), .4, .045) / 2.1; vec3 ei = (e - vec3(0, .02, .15)) * vec3(1., 1., 2.); float in1 = cone(ei, vec3(0, .02, 0), vec3(.02, .78 * er * len, 0), .29, .02) / 2.;
  M ear = mk(-smin(-eo, in1, .03), mix(MAIN, SEC, smoothstep(.45, .85, e.y / er / len))); ear.f *= .5; float inn = smoothstep(.05, -.01, in1) * step(0., e.z); dye(ear, BEL, inn); ink(ear, PINK, inn * .4); if (HV == 2) ear = SU(ear, mk(min(cone(e, vec3(.02, .8 * er, 0), vec3(.1, 1.28 * er, -.03), .09, .012), min(cone(e, vec3(.1, .1, .1), vec3(-.02, .42, .2), .1, .02), cone(e, vec3(.02, .0, .1), vec3(-.12, .3, .2), .1, .02))), mix(BEL, SEC, step(.7 * er, e.y))), .05);
  m = SU(m, ear, .07); } m = U(m, fx(ell(q - vec3(0, -.165, .99 + .3 * mz), vec3(.12, .085, .075)), INK, 0., 1.));
  if (form > 2.5) { vec3 k = q - vec3(0, .47, .77); k.yz *= R(-.5); m = U(m, glow((abs(k.x) * 1.25 + abs(k.y) * .8 + abs(k.z) * 1.4 - .15) * .5, ACC * 1.1, .5)); }
  if (form > 3.5) for (int i = ZI; i < 3; i++) { float f = float(i); m = U(m, ice(a, vec3(.2 * f, .74 - .08 * f, -.02), vec3(.34 * f, 1.2 + .14 * (form - 3.) - .2 * f, -.16), .1 - .015 * f)); }
  return m; }
M tail(vec3 p) { M m = mk(1e3, MAIN); vec3 root = vec3(0, lg + .3 * th + .06, -bl - .16); int n = int(nt); for (int i = ZI; i < n; i++) { float f = n == 1 ? -.32 : mix(-1., 1., float(i) / float(n - 1)); float an = f * (n == 1 ? 1. : .34 + .13 * float(n)); vec3 q = p - root; q.xy *= R(an); q.z += .06 * abs(f);
    vec3 a = vec3(0); float bd = 1e3, bt = 0.; for (int j = 0; j < 9; j++) { float t = float(j + 1) / 9.; float fat = uVar == 1 ? .19 : uVar == 2 ? .285 : .235; vec3 b = tl * (uVar == 1 ? vec3(2.2, 1.06, 1.) : uVar == 2 ? vec3(-1.2, .88, 1.1) : vec3(1)) * vec3(.2 * sin(t * 3.1) * (f < 0. ? -1. : 1.) * .8, .95 * t + .1 * sin(t * 3.), -.42 * sin(t * 2.5)); float r0 = tl * fat * pow(sin(3.14159 * pow((t - .111) * .93 + .06, .8)), .8) + .02, r1 = tl * fat * pow(max(sin(3.14159 * pow(t * .93 + .06, .8)), 0.), .8) + .006; float d = cone(q, a, b, r0, r1); float h = clamp(.5 + .5 * (bd - d) / .05, 0., 1.); bt = mix(bt, t - .11 + .11 * clamp(dot(q - a, b - a) / dot(b - a, b - a), 0., 1.), h); bd = smin(bd, d, .05); a = b; }
    vec4 c = mix(MAIN, SEC, smoothstep(.5, .62, bt + .05 * sin(atan(q.z, q.x) * 7.))); c = mix(c, BEL, smoothstep(.8, .88, bt + .04 * sin(atan(q.z, q.x) * 6.))); if (uVar == 1) c = mix(c, BEL, smoothstep(.04, .02, abs(bt - .36))); if (uVar == 2) c = mix(c, SEC, smoothstep(.05, .03, abs(bt - .3))); M g = mk(bd, c); g.f *= 1.4; m = U(m, g); } return m; }
M torso(vec3 p) { M m = quadTorso(p); vec3 a = vec3(abs(p.x), p.yz); float by = lg + .3 * th; if (uVar == 1) dye(m, SEC, smoothstep(.02, .06, p.y - by - .1 - .03 * sin(p.z * 30.)) * smoothstep(.02, -.04, p.z) * .9); if (uVar == 2) { for (int i = 0; i < 3; i++) dye(m, SEC, smoothstep(.035, .02, abs(p.z + .1 + .15 * float(i))) * smoothstep(by - .05, by + .12, p.y)); } if (ruff > .5) for (int i = 0; i < 4; i++) { float t = -.2 + float(i) * .62; vec3 d = vec3(sin(t), 0, cos(t)); vec3 c0 = vec3(0, by + .3, .16); m = SU(m, mk(cone(a, c0 + d * .18, c0 + d * (.36 + .05 * ruff) - vec3(0, (uVar == 1 ? .34 : .2) + .05 * ruff, 0), uVar == 2 ? .19 : .15, uVar == 2 ? .09 : .03), uVar == 2 ? SEC : BEL), .06); }
  if (form > 4.5) for (int i = ZI; i < 3; i++) { float f = float(i); m = U(m, ice(a, vec3(.2 * bw, by + .2, -.1 - .14 * f), vec3(.42 + .12 * f, by + .62 - .12 * f, -.2 - .2 * f), .075)); } return m; }
M leg(vec3 p, float s, float f) { return quadLeg(p, s, f, 1., SEC, 1.); }
M wing(vec3 p, float s) { return mk(1e3, MAIN); }
M extra(int id, vec3 p) { return mk(1e3, MAIN); }`
};
