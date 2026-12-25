// Emberfang, the little dragon: round snout, leather wings, a warm belly and a tail that ends in flame.
export default {
    fur: 0, eye: 0, frame: [1.62, 2.1, 2.55, 2.95, 3.3], cx: [-0.1, -0.2, -0.26, -0.32, -0.36],
    look: { hn: [0.35, 0.6, 0.85, 1.05, 1.25], ws: [0.42, 0.7, 1.02, 1.36, 1.72], tl: [0.5, 0.8, 1, 1.15, 1.3], sp: [3, 5, 6, 7, 8], neck: [-0.04, 0.07, 0.24, 0.38, 0.5] },
    glsl: `
vec3 EARRING;
vec3 pose(vec3 q) { q.xy *= R(.06); q.yz *= R(-.04); return q; }
void rig() { quadRig(); EARRING = vec3(-1.02, -.1, -.1); }
void scaly(inout M m, vec3 p) { vec2 g = vec2(atan(p.x, p.y - .3) * 6., p.z * 14.); g.x += .5 * mod(floor(g.y), 2.); vec2 f = fract(g) - vec2(.5, 0.); m.w *= 1. - .1 * smoothstep(.12, .0, abs(length(f * vec2(1., .8)) - .52)); m.s = .5; }
M head(vec3 q, float t) { q = pose(q); vec3 a = vec3(abs(q.x), q.yz);
  M m = mk(ell(q, vec3(.96, .86, .88)), MAIN); m = SU(m, mk(ell(a - vec3(.44, -.28, .3), vec3(.48, .42, .5)), MAIN), .25); m = SU(m, mk(ell(q - vec3(0, -.3, .84), vec3(.46, .3, .4)), MAIN), .22); dye(m, BEL, smoothstep(-.3, -.42, q.y - .05 * a.x) * step(.1, q.z)); 
  m = SU(m, mk(ell(a - vec3(.17, -.13, 1.12), vec3(.11, .09, .1)), MAIN), .06); ink(m, INK, smoothstep(.055, .035, length((a - vec3(.18, -.11, 1.2)) * vec3(1., 1.3, .6))));
  float w = a.x; float smile = abs(q.y + .43 - .42 * w * w); ink(m, INK * 2., smoothstep(.022, .008, smile) * step(.72, q.z) * smoothstep(.5, .44, w) * .85); ink(m, PINK, .3 * smoothstep(.24, .04, length(a - vec3(.68, -.26, .6))));
  m = U(m, fx(cone(a, vec3(.3, -.4, 1.02), vec3(.31, -.5, 1.05), .045, .008), WHITE, 0., .8));
  M fr = mk(1e3, SEC); for (int i = ZI; i < 3; i++) { float f = float(i); fr = SU(fr, sm(cone(a * vec3(1., 1., 1.5), vec3(.78, .02 - .18 * f, -.1), vec3(1.12 + .08 * hn - .06 * f, .2 - .34 * f, -.45), .13, .02) / 1.5, SEC, .4), .06); } m = SU(m, fr, .05);
  float hk = hn; vec2 h = vec2(1e3, 0); if (uVar == 1) h = bend(a, vec3(.42, .6, -.05), vec3(1.15 * hk + .2, .95 * hk + .2, -.35), vec3(.95 * hk + .25, .3, .25), .17, .03); else if (uVar == 2) h = bend(a, vec3(.36, .68, .05), vec3(.4, .85 + .2 * hk, .05), vec3(.44, .9 + .3 * hk, 0.), .15, .05); else h = bend(a, vec3(.4, .62, -.02), vec3(.62, 1. + .3 * hk, -.1 - .3 * hk), vec3(.42, .95 + .85 * hk, -.35 - .4 * hk), .16, .025);
  M hm = sm(h.x + .008 * sin(h.y * 34.), ACC, .7); hm.w *= .75 + .4 * h.y; m = SU(m, hm, .02);
  if (uVar == 2) for (int i = ZI; i < 4; i++) { float f = float(i); m = SU(m, sm(cone(q * vec3(1.6, 1, 1), vec3(0, .8 - .1 * f, .3 - .34 * f), vec3(0, 1.12 + .22 * hk - .16 * f, .1 - .42 * f), .15, .015) / 1.6, SEC, .4), .03); }
  if (form > 3.5) { vec3 k = q - vec3(0, .5, .74); k.yz *= R(-.5); m = U(m, glow((abs(k.x) * 1.2 + abs(k.y) * .75 + abs(k.z) * 1.4 - .16) * .5, ACC, .5)); }
  return m; }
M spikes(vec3 p, M m) { float by = lg + .3 * th; int n = int(sp); for (int i = ZI; i < n; i++) { float f = float(i) / float(n - 1); vec3 c = mix(vec3(0, by + .46 + neck * .6, -.02), vec3(0, by + .22 * bw, -bl - .14), f); float s = (.1 + .05 * sin(3.14 * f)) * (.8 + .12 * form); m = SU(m, sm(cone(p * vec3(1.7, 1, 1), c, c + vec3(0, s, -s * .7), .07, .008) / 1.7, SEC, .5), .02); } return m; }
M tail(vec3 p) { float by = lg + .3 * th; vec3 a0 = vec3(0, by - .04, -bl - .1), b0 = vec3(-.1, .12, -bl - .55 * tl - .2), c0 = vec3(-.32 * tl, by + .5 * tl, -bl - .72 * tl); vec2 b = bend(p, a0, b0, c0, .2 * bw, .045); M m = mk(b.x, MAIN); scaly(m, p); 
  for (int i = ZI; i < 5; i++) { float t = .12 + .17 * float(i); vec3 c = bez(a0, b0, c0, t); m = SU(m, sm(cone(p * vec3(1.7, 1, 1), (c + vec3(0, .11 * (1. - t), -.04)) * vec3(1., 1, 1), (c + vec3(0, .11 * (1. - t) + .1, -.14)), .05, .008) / 1.7, SEC, .5), .02); }
  vec3 e = c0; vec3 q = p - e; float fl = .16 + .05 * form; float d = 1e3; if (uVar == 1) { for (int i = ZI; i < 6; i++) { float t = float(i) * 1.047; d = min(d, cone(q, vec3(0, .02, 0), vec3(cos(t) * fl * .9, .08 + .05 * sin(t * 2.), sin(t) * fl * .9), .055, .008)); } return SU(m, sm(smin(d, length(q) - fl * .4, .05), ACC, .6), .03); }
  if (uVar == 0) { vec3 z = q * vec3(1., 1., 2.); d = max(cone(z, vec3(0, .1 * fl, 0), vec3(0, 1.5 * fl, 0), fl * .75, .01), -cone(z, vec3(0, -.4 * fl, 0), vec3(0, -.2 * fl, 0), fl * .5, .1 * fl)) * .5; return SU(m, sm(d, SEC, .5), .03); }
  M f1 = glow(cone(q, vec3(0, .02, 0), vec3(-.03, 2.4 * fl, -.04), fl * .7, .012), SEC, .45); f1 = SU(f1, glow(cone(q, vec3(.03, .02, 0), vec3(.13, 1.6 * fl, .03), fl * .45, .01), SEC, .45), .05); f1 = SU(f1, glow(cone(q, vec3(-.03, .02, 0), vec3(-.18, 1.7 * fl, .02), fl * .45, .01), SEC, .45), .05); ink(f1, vec3(1., .86, .4), .75 * smoothstep(fl * 1.1, .0, length(q - vec3(0, .06, .05)))); return SU(m, f1, .03); }
M torso(vec3 p) { M m = quadTorso(p); vec3 a = vec3(abs(p.x), p.yz); scaly(m, p); float by = lg + .3 * th; if (m.w.z > .5) m.w *= 1. - .22 * smoothstep(.35, .5, abs(fract((p.y + .3 * p.z) * 11.) - .5)); return spikes(p, m); }
M leg(vec3 p, float s, float f) { M m = quadLeg(p, s, f, 1.12, MAIN, 0.); p.x *= s; vec3 ft = vec3(.185 * bw, .05, (f > .5 ? .23 : -bl - .03) + .15); for (int i = ZI; i < 3; i++) { float t = float(i) - 1.; m = U(m, sm(cone(p, ft + vec3(.055 * t, 0, -.01 * abs(t)), ft + vec3(.06 * t, -.025, .06 - .01 * abs(t)), .028, .008), ACC, .8)); } m.s = .5; return m; }
M wing(vec3 p, float s) { p.x *= 1.; float by = lg + .3 * th; vec3 q = (p - vec3(.14 * bw, by + .24, -.12)) / ws; q.xy *= R(form > 3.5 ? -.62 : -.42); q.yz *= R(.2); q.xz *= R(.35); vec3 e = vec3(.18, .62, -.1); float arm = cone(q, vec3(0), e, .055, .042); M m = sm(arm, MAIN, .4); vec3 tips[4] = vec3[4](vec3(.5, 1.1, -.2), vec3(.58, .86, -.6), vec3(.5, .5, -.82), vec3(.3, .2, -.72)); float mem = 1e3;
  for (int i = ZI; i < 4; i++) { m = SU(m, sm(cone(q, e, tips[i], .046, .014), MAIN, .4), .015); }
  vec3 n = normalize(cross(tips[0] - e, tips[3] - e)); vec3 u = normalize(tips[1] - e), v = cross(n, u); vec3 r = q - e; vec2 z = vec2(dot(r, u), dot(r, v)); float ang = atan(z.y, z.x), len = length(z); float ed = 0.; float a0 = atan(dot(tips[0] - e, v), dot(tips[0] - e, u)), a3 = atan(dot(tips[3] - e, v), dot(tips[3] - e, u)); float lo = min(a0, a3), hi = max(a0, a3); float f = clamp((ang - a0) / (a3 - a0), 0., 1.); float sc = abs(sin(f * 9.42)); float maxl = mix(.5, .72, sin(f * 3.14)) - .1 * sc; vec3 bodyp = vec3(0); float inner = max(dot(q - e, normalize(vec3(.5, -.62, -.1))), 0.);
  float d = max(max(len - maxl, (lo - ang) * len), (ang - hi) * len); d = length(vec2(max(d, 0.), max(abs(dot(r, n) - .1 * len * len + .03) - .008, 0.))) - .006; M sk = sm(d * .7, SEC, .25); sk.w = mix(SEC, SEC * .75, sc * .3); m = SU(m, sk, .02); m = U(m, sm(cone(q, e, e + vec3(-.02, .13, .06), .035, .006), ACC, .8)); m.d *= ws * .85; return m; }
M extra(int id, vec3 p) { return mk(1e3, MAIN); }`
};
