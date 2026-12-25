// Veilshade: a wisp of night that learns to be a cat, with a tail of smoke and the moon on its brow.
export default {
    fur: 0.55, eye: 5, frame: [1.45, 2, 2.5, 2.95, 3.4], cx: [-0.06, -0.2, -0.24, -0.28, -0.32],
    look: { mz: [0.1, 0.2, 0.3, 0.4, 0.45], er: [0.6, 0.86, 1, 1.12, 1.2], tl: [0.4, 0.86, 1.06, 1.22, 1.4], bw: [0.76, 0.76, 0.8, 0.85, 0.9], lg: [0.2, 0.2, 0.31, 0.4, 0.47] },
    glsl: `
vec3 EARRING;
vec3 pose(vec3 q) { q.xy *= R(.07); q.yz *= R(-.03); return q; }
void rig() { quadRig(); if (form < 1.5) { H = vec3(0, .66, .02); NECK = vec3(0, .42, .02); NR = .22; } EYE = vec3(.4, -.04, .74); EARRING = vec3(-.86, .4, .0); }
M head(vec3 q, float t) { q = pose(q); vec3 a = vec3(abs(q.x), q.yz); M m;
  if (form < 1.5) { m = sm(ell(q, vec3(.98, .9, .9)), MAIN, .4); vec2 b = bend(q, vec3(0, .55, -.1), vec3(.05, 1.25, -.2), vec3(-.55, 1.35, -.1), .5, .04); m = SU(m, sm(b.x, mix(MAIN, SEC, smoothstep(.3, .9, b.y)), .4), .2); }
  else { m = mk(ell(q, vec3(.98, .84, .84)), MAIN); m = SU(m, mk(ell(a - vec3(.42, -.3, .36), vec3(.44, .32, .42)), MAIN), .22); m = SU(m, mk(ell(a - vec3(.14, -.32, .8 + .1 * mz), vec3(.2, .15, .16)), mix(BEL, MAIN, .35)), .08); }
  float w = a.x; vec2 mo = vec2(a.x, q.y) - vec2(.1, -.4); ink(m, vec3(.75, .6, .85) * .6, smoothstep(.022, .006, max(abs(length(mo) - .1), mo.y)) * step(.6, q.z) * .8); if (form > 1.5) m = U(m, fx(ell(q - vec3(0, -.2, .95 + .1 * mz), vec3(.075, .05, .05)), vec3(.8, .3, .45), 0., .8)); ink(m, PINK, .22 * smoothstep(.22, .04, length(a - vec3(.66, -.26, .6))));
  if (form > 1.5) { vec3 e = a - vec3(.54, .46, -.02); e.xy *= R(.32); e.xz *= R(.3); vec3 es = e * vec3(1., 1., 2.2); float eo = cone(es, vec3(0), vec3(.03, .9 * er, 0), .4, .03) / 2.2; vec3 ei = (e - vec3(0, .02, .14)) * vec3(1., 1., 2.); float in1 = cone(ei, vec3(0, .02, 0), vec3(.03, .75 * er, 0), .29, .02) / 2.; M ear = mk(-smin(-eo, in1, .03), MAIN); ear.f *= .5; dye(ear, SEC, smoothstep(.05, -.01, in1) * step(0., e.z) * .9);
    if (uVar == 2) { ear = SU(ear, glow(slab(star(e.xy - vec2(.03, 1.02 * er), .2, .45), e.z, .05, .03), ACC, .5), .02); } if (form > 3.5) ear = SU(ear, mk(cone(e, vec3(.02, .8 * er, 0), vec3(.1, 1.34 * er, -.05), .08, .008), SEC), .04); m = SU(m, ear, .06);
    if (form > 3.5) { float f = min(cone(a, vec3(.7, -.3, .1), vec3(1.18, -.52, -.05), .24, .02), cone(a, vec3(.6, -.5, .15), vec3(.92, -.9, .05), .2, .02)); m = SU(m, mk(f, mix(MAIN, SEC, .5)), .08); } }
  if (uVar == 1) { vec2 b = bend(a, vec3(.2, .74, .1), vec3(.72, 1.05, .1), vec3(.42, 1.55 + .1 * form, .15), .1, .015); m = U(m, glow(b.x, ACC, .35)); }
  vec3 k = q - vec3(0, .46, .76); k.yz *= R(-.45); if (form > 1.5) m = U(m, glow(slab(moon(k.xy, .15 + .012 * form), k.z, .05, .03), ACC, .6));
  if (form > 4.5) { vec3 d = q - vec3(0, .5, -.72); m = U(m, glow(slab(moon(d.xy * R(1.57), 1.3), d.z, .06, .04), ACC, .45)); }
  return m; }
M tail(vec3 p) { float by = lg + .3 * th; if (form < 1.5) return mk(1e3, MAIN); float n = form > 4.5 ? 3. : form > 3.5 ? 2. : 1.; M m = mk(1e3, MAIN); for (float i = ZF; i < n; i++) { float f = i - (n - 1.) * .5; vec3 q = p; q.x += .0; q -= vec3(0, by + .1, -bl - .16); q.xy *= R(f * .75 - .12); vec3 B = tl * vec3(-.12, .2, -.75), C = tl * vec3(-.1, .98, -.42); vec2 b = bend(q, vec3(0), B, C, .085 * bw, .1 * tl); M g = mk(b.x + .02 * sin(b.y * 16. + p.y * 9.) * b.y, mix(MAIN, SEC, smoothstep(.35, 1., b.y))); g.f = max(g.f, .4) * (1. - .8 * b.y); vec2 z = (q - C).zy * R(.4); g = SU(g, sm(bend(q, C, C + tl * vec3(0, .26, .1), C + tl * vec3(.05, .14, .34), .1 * tl, .02).x, SEC, .3), .05); g = SU(g, sm(bend(q, bez(vec3(0), B, C, .6), C + tl * vec3(0, -.1, -.3), C + tl * vec3(0, .14, -.34), .08 * tl, .012).x, SEC, .3), .06); m = U(m, g); } return m; }
M torso(vec3 p) { if (form < 1.5) { vec2 b = bend(p, vec3(0, .46, 0), vec3(0, .12, -.05), vec3(-.05, .1, -.42), .24, .02); M m = sm(b.x + .012 * sin(b.y * 14.), mix(MAIN, SEC, smoothstep(.3, 1., b.y)), .4); vec3 a = vec3(abs(p.x), p.yz); m = SU(m, sm(cone(a, vec3(.17, .36, .08), vec3(.31, .3, .2), .07, .05), MAIN, .4), .05); m = SU(m, sm(bend(p, vec3(0, .26, 0), vec3(.1, .02, .1), vec3(.24, .16, .02), .12, .012).x, SEC, .3), .06); return m; }
  M m = quadTorso(p); dye(m, MAIN, .45 * m.w.z); if (form > 2.5) { float by = lg + .3 * th; float s = dots(p * 9.); ink(m, vec3(1., .95, .8), smoothstep(.09, .04, s) * smoothstep(by - .1, by + .2, p.y) * .85); m.e = max(m.e, .6 * smoothstep(.09, .04, s)); } 
  if (form > 3.5) { float by = lg + .3 * th; for (int i = ZI; i < 5; i++) { float t = -1. + .5 * float(i); vec3 d = vec3(sin(t), 0, cos(t)); vec3 c0 = vec3(0, by + .28, .14); m = SU(m, mk(cone(p, c0 + d * .18, c0 + d * .36 - vec3(0, .24, 0), .13, .02), mix(MAIN, SEC, .5)), .06); } } return m; }
M leg(vec3 p, float s, float f) { if (form < 1.5) { return mk(1e3, MAIN); } M m = quadLeg(p, s, f, .9, MAIN, 1.); dye(m, SEC, .7 * smoothstep(.12, .05, p.y)); return m; }
M wing(vec3 p, float s) { if (form < 4.5) return mk(1e3, MAIN); float by = lg + .3 * th; vec3 q = p - vec3(.16 * bw, by + .24, -.14); q.xy *= R(-.95); q.zy *= R(-.25); M m = plumes(q.zyx * vec3(1, 1, 1), 1.1, MAIN, SEC, SEC, 6.); m.f *= .4; return m; }
M extra(int id, vec3 p) { return mk(1e3, MAIN); }`
};
