// tools/sky-theater-art/cast.mjs — the visitors of the Sky Theater, sculpted. Each has a loop of
// `n` frames, the way it is turned to the viewer (`turn`, degrees) and the shape itself.
const visitor = (n, glsl, { turn = [32, 9], view = [0, 0, 1.25] } = {}) => ({ n, glsl, turn, view });

export const CAST = {
    whale: visitor(28, `
M map(vec3 p) {
  float b = wav(1., 0.); vec3 q = p; q.y -= .1 * smoothstep(0., -.9, p.x) * (1. + .9 * b) * 1.6 * smoothstep(.1, -1.1, p.x) ; q.y += .02 * b;
  vec3 top = DN(0x7fa8f0, 0x5a6fd8), belly = DN(0xfff4ea, 0xcfd6ff);
  float d = ell(q - vec3(.3, 0, 0), vec3(.62, .46, .46)); d = smin(d, cone(q, vec3(.1, .02, 0), vec3(-.82, .16, 0), .38, .07), .22);
  float lo = q.y + .16 - .1 * smoothstep(-.2, .9, q.x); M m = mk(d, mix(belly, top, smoothstep(-.05, .02, lo))); if (lo < 0.) m.d += .008 * sin(q.z * 46.) * smoothstep(0., -.06, lo) * smoothstep(-.3, .1, q.x); m.s = .4;
  vec3 f = q - vec3(-.84, .17, 0); f.z = abs(f.z); f.xy = f.xy * R(.35 * wav(1., -.12)); m = SU(m, mk(ell(vec3(f.xz * R(.62), f.y).xzy - vec3(-.1, 0, .2), vec3(.15, .05, .27)), top), .07);
  vec3 a = p - vec3(.22, -.2, 0); a.z = abs(a.z) - .36; a.yz = a.yz * R(.75 + .32 * wav(1., .2)); a.xz = a.xz * R(.6); m = SU(m, mk(ell(a - vec3(0, 0, .16), vec3(.13, .045, .27)), top * .92), .05);
  m = eye(m, p, vec3(.62, .02, .37), .055); m = eye(m, p, vec3(.62, .02, -.37), .055); vec3 z = vec3(p.xy, abs(p.z)); blush(m, z, vec3(.62, -.09, .4), .12);
  for (int i = 0; i < 6; i++) { float fi = float(i); vec3 s = vec3(.28 - .15 * fi, .33 - .035 * fi + .05 * sin(fi * 2.4), .24 - .02 * fi); float k = smoothstep(.055, .035, length(z - s) - .012 * sin(fi * 3.)); m.c = mix(m.c, DN(0xfff0b0, 0xfff3b0), k * smoothstep(.0, .05, lo)); m.e = max(m.e, uNight * k); }
  return m; }`, { turn: [30, 8] }),

    dove: visitor(16, `
M map(vec3 p) {
  p.y -= -.04 * wav(1., .0); vec3 w = DN(0xffffff, 0xdfe4ff), sh = DN(0xdbe6fb, 0xa9b4f2);
  M m = mk(cone(p, vec3(.16, 0, 0), vec3(-.34, -.03, 0), .25, .13), w); m = SU(m, mk(length(p - vec3(.44, .17, 0)) - .185, w), .12);
  for (int i = -2; i < 3; i++) { float f = float(i); m = SU(m, mk(cone(p * vec3(1, 1.7, 1), vec3(-.34, -.05, 0), vec3(-.84 + .03 * f * f, -.06, .13 * f), .07, .065) / 1.7, mix(w, sh, smoothstep(-.4, -.85, p.x))), .04); }
  m = U(m, mk(cone(p, vec3(.6, .14, 0), vec3(.71, .105, 0), .05, .014), C(0xffa53d)));
  m = eye(m, p, vec3(.52, .21, .145), .036); m = eye(m, p, vec3(.52, .21, -.145), .036); vec3 z = vec3(p.xy, abs(p.z)); blush(m, z, vec3(.5, .11, .16), .08);
  vec3 g = p - vec3(.7, .08, 0); m = U(m, mk(cone(g, vec3(0), vec3(.03, -.26, .16), .013, .01), C(0x7a9a4a)));
  for (int i = 0; i < 5; i++) { float f = float(i); vec3 c = mix(vec3(0), vec3(.03, -.26, .16), .22 + .19 * f); vec3 l = g - c; l.xy = l.xy * R(mod(f, 2.) < .5 ? .9 : -.9); m = U(m, mk(ell(l - vec3(mod(f, 2.) < .5 ? .055 : -.055, 0, 0), vec3(.07, .028, .03)), C(0x74c365))); }
  for (float s = -1.; s < 2.; s += 2.) m = SU(m, feathers(wingSpace(p, vec3(.1, .13, .1), s, .45, .78, .75, .1), .8, w, w, sh), .04);
  return m; }`),

    rocket: visitor(12, `
M map(vec3 p) {
  float r = length(p.xz); float y = p.y; M m; vec3 q = p; q.xz = q.xz * R(.5);
  float prof = .3 * sqrt(max(0., 1. - pow(abs((y - .02) / .86), 2.3))); float d = (r - prof) * .55; d = max(d, -(y + .52)); d = max(d, y - .87); vec3 body = DN(0xfffaf2, 0xe3e6ff), red = DN(0xff6f7d, 0xf0608f), gold = C(0xffc94d);
  vec3 c = body; c = mix(c, red, smoothstep(.42, .43, y)); c = mix(c, gold, smoothstep(.375, .38, y) * smoothstep(.43, .425, y)); c = mix(c, gold, smoothstep(-.32, -.325, y) * smoothstep(-.385, -.38, y)); m = mk(d, c, 0., .7);
  m = U(m, mk(length(p - vec3(0, .86, 0)) - .045, gold, .3, .8)); m = U(m, mk(cyl(p - vec3(0, -.56, 0), .06, .19 - .1 * (p.y + .5), .03), C(0x8a93b8), 0., .8));
  vec3 w = p - vec3(0, .12, .27); m = U(m, mk(length(vec2(length(w.xy) - .135, w.z)) - .034, gold, 0., .9)); m = U(m, mk(ell(w, vec3(.13, .13, .06)), DN(0x8fdcff, 0xffe59a), .25 + .7 * uNight, 1.));
  if (length(w.xy) < .13) { float ec = min(length((w.xy - vec2(-.045, .01)) * vec2(1., .8)), length((w.xy - vec2(.045, .01)) * vec2(1., .8))); m.c = mix(m.c, INK, smoothstep(.022, .016, ec)); m.c = mix(m.c, INK, smoothstep(.012, .007, abs(length(w.xy - vec2(0, -.015)) - .035)) * step(w.y, -.03)); }
  for (int i = 0; i < 3; i++) { vec3 f = p; f.xz = f.xz * R(TAU / 3. * float(i) + .52); f -= vec3(.24, -.42, 0); m = SU(m, mk(max(ell(f - vec3(.06, -.04, 0), vec3(.17, .3, .055)), -(f.y + .28)), red, 0., .6), .03); }
  float fl = 1. + .22 * wav(1., 0.) + .1 * wav(3., .2); vec3 h = p - vec3(.02 * wav(2., .1), -.62, 0); float t = clamp(-h.y / (.42 * fl), 0., 1.); m = U(m, mk(max((length(h.xz) - .15 * sqrt(max(0., 1. - t)) * (.75 + .6 * t)) * .5, max(h.y, -h.y - .41 * fl)), mix(C(0xfff6c4), C(0xff8a3c), smoothstep(.1, .85, t)), 1., 0.)); m = m;
  return m; }`, { turn: [0, 6], view: [0, -.08, 1.12] }),

    paperPlane: visitor(24, `
M map(vec3 p) {
  float roll = .42 * wav(1., 0.); p.yz = p.yz * R(roll); vec3 a = DN(0xffffff, 0xe6e9ff), b = DN(0xd8e8ff, 0xa8b2f4);
  vec3 z = vec3(p.xy, abs(p.z)); vec3 nose = vec3(.8, .02, 0), keel = vec3(-.62, -.3, 0), root = vec3(-.62, .02, .05), tip = vec3(-.72, .16, .56);
  M m = mk(tri(z, nose, root, tip, .012), a); m.c = mix(m.c, b, smoothstep(.0, .5, z.z) * .35);
  m = U(m, mk(tri(z, nose, root, keel, .012), b)); float st = smoothstep(.012, .004, abs(z.z - .3 * (.8 - z.x) * .72)) ; m.c = mix(m.c, DN(0x9dc4ff, 0x8a93ea), st * .7 * step(.0, z.y + .02));
  return m; }`, { turn: [24, 24], view: [0, 0, 1] }),

    biplane: visitor(12, `
M map(vec3 p) {
  vec3 red = DN(0xff7584, 0xe75f97), cream = DN(0xfff3d6, 0xd9dcff), gold = C(0xffc94d), wood = C(0xb9793f); vec3 z = vec3(p.xy, abs(p.z));
  M m = mk(cone(p, vec3(.38, -.02, 0), vec3(-.74, .1, 0), .24, .07), red, 0., .6); m.c = mix(m.c, cream, smoothstep(.02, .03, abs(p.x + .32)) < .5 ? 1. : 0.); m = SU(m, mk(cyl((p - vec3(.52, -.02, 0)).yxz, .07, .235, .05), gold, 0., .9), .03);
  m = U(m, mk(box(z - vec3(.2, -.17, .42), vec3(.17, .032, .44), .03), cream)); m = U(m, mk(box(z - vec3(.24, .42, .4), vec3(.19, .034, .52), .032), cream)); m.c = (abs(z.z - .72) < .07 && abs(p.x - .22) < .22 && abs(p.y - .12) > .2) ? red : m.c;
  m = U(m, mk(cone(z, vec3(.14, -.15, .58), vec3(.18, .4, .58), .017, .017), wood)); m = U(m, mk(cone(z, vec3(.3, -.15, .58), vec3(.34, .4, .58), .017, .017), wood)); m = U(m, mk(cone(z, vec3(.26, .1, .16), vec3(.28, .4, .22), .017, .017), wood));
  m = U(m, mk(box(z - vec3(-.7, .13, .17), vec3(.1, .024, .2), .022), cream)); vec3 f = p - vec3(-.72, .27, 0); m = SU(m, mk(ell(f, vec3(.13, .19, .035)), red), .03);
  m = U(m, mk(cone(z, vec3(.24, -.2, .12), vec3(.24, -.42, .2), .02, .02), wood)); vec3 wh = z - vec3(.24, -.44, .24); m = U(m, mk(cyl(wh.xzy, .035, .105, .03), C(0x4a4f7a))); m = U(m, mk(cyl(wh.xzy, .045, .045, .02), gold, 0., .9));
  vec3 h = p - vec3(-.06, .33, 0); vec3 hz = vec3(h.xy, abs(h.z)); vec3 fur = C(0xd79a63); m = U(m, mk(length(h) - .155, fur)); m = U(m, mk(length(hz - vec3(-.03, .13, .11)) - .055, fur)); m = SU(m, mk(ell(h - vec3(.13, -.04, 0), vec3(.075, .06, .075)), C(0xffe3bf)), .02); m = U(m, mk(length(h - vec3(.205, -.015, 0)) - .026, INK, 0., 1.)); m = eye(m, h, vec3(.115, .04, .085), .026); m = eye(m, h, vec3(.115, .04, -.085), .026);
  for (int i = 0; i < 4; i++) { float fi = float(i); vec3 a = vec3(-.13 - .13 * fi, .21 + .022 * fi * wav(1., -.16 * fi), .06 + .03 * fi * wav(1., -.2 * fi - .2)); float fj = fi + 1.; vec3 b = vec3(-.13 - .13 * fj, .21 + .022 * fj * wav(1., -.16 * fj), .06 + .03 * fj * wav(1., -.2 * fj - .2)); m = U(m, mk(cone(p, a, b, .034, .036), C(0x6fc7ff))); } m = U(m, mk(tor(p - vec3(-.06, .2, 0), .12, .042), C(0x6fc7ff)));
  vec3 pr = p - vec3(.63, -.02, 0); m = U(m, mk(length(pr) - .065, gold, 0., .9)); pr.yz = pr.yz * R(TAU * T / 1.5); for (int i = 0; i < 3; i++) { vec3 k = pr; k.yz = k.yz * R(TAU / 3. * float(i)); m = U(m, mk(ell(k - vec3(.02, .2, 0), vec3(.018, .19, .05)), mix(wood, cream, smoothstep(.3, .34, k.y)), 0., .6)); }
  return m; }`, { turn: [34, 10], view: [0, .05, 1.1] }),

    balloon: visitor(24, `
M map(vec3 p) {
  float r = length(p.xz), a = atan(p.z, p.x) + TAU / 6. * T; vec3 c1 = DN(0xff8fa3, 0x8f7bf0), c2 = DN(0xfff0cc, 0xffd98a), c3 = DN(0x7cc8ff, 0x5f7ff0), c4 = DN(0xffd166, 0xf29bd4); float s = mod(floor(a / TAU * 12. + 24.), 4.); float s2 = mod(floor(a / TAU * 12. + 24.), 2.);
  float y = p.y - .32; float prof = y > 0. ? .6 * sqrt(max(0., 1. - y * y / .3)) : mix(.6, .15, pow(clamp(-y / .7, 0., 1.), 1.55)); float d = y > 0. ? ell(p - vec3(0, .32, 0), vec3(.6, .55, .6)) : (r - prof) * .78; d = max(d, -(y + .7)); d -= .016 * abs(cos(a * 6.));
  vec3 c = s2 < .5 ? c1 : c2; if (abs(y + .02 + .035 * cos(a * 12.)) < .1) c = s2 < .5 ? c4 : c3; M m = mk(d, c, .32 * uNight * smoothstep(.5, -.6, y), .35); m = U(m, mk(tor(p - vec3(0, -.385, 0), .15, .025), c4, 0., .5)); m = U(m, mk(length(p - vec3(0, .89, 0)) - .045, c4, 0., .8));
  vec3 q = p - vec3(0, -.82, 0); vec3 z = vec3(abs(q.x), q.y, abs(q.z)); m = U(m, mk(cone(z, vec3(.1, .44, .1), vec3(.14, .1, .14), .009, .009), C(0x9a6a3c)));
  float bk = box(q, vec3(.185 + .03 * q.y, .13, .185 + .03 * q.y), .05); bk = max(bk, -box(q - vec3(0, .12, 0), vec3(.14, .12, .14), .04)); bk += .005 * sin(q.y * 95.) * sin((q.x + q.z) * 60.); m = U(m, mk(bk, C(0xd9975a))); m = U(m, mk(length(vec2(max(abs(q.x), abs(q.z)) - .185, q.y - .125)) * .8 - .024, C(0xb06c39)));
  vec3 h = q - vec3(.02, .2 + .014 * wav(1., .1), .02); m = U(m, mk(length(h) - .105, C(0xfff6ef))); vec3 hz = vec3(h.x, h.y, abs(h.z - .0)); m = U(m, mk(cone(vec3(h.x + .02, h.y, abs(h.z)), vec3(0, .08, .045), vec3(-.05, .25, .07), .03, .026), C(0xffd9df))); m = eye(m, h, vec3(.075, .015, .065), .02); m = eye(m, h, vec3(.098, .015, -.03), .02); blush(m, h, vec3(.06, -.03, .09), .05);
  float fl = 1. + .25 * wav(4., 0.); m = U(m, mk(ell(p - vec3(0, -.42, 0), vec3(.045, .09 * fl, .045)), C(0xffb03d), 1., 0.));
  return m; }`, { turn: [35, 4], view: [0, -.05, 1.12] }),

    owl: visitor(16, `
M map(vec3 p) {
  p.y += .05 * wav(1., 0.); vec3 b = DN(0xc79ae8, 0x8c78e6), bd = DN(0x9f6fd0, 0x6350c0), cr = DN(0xffeeda, 0xe6dcff), gold = C(0xffc94d); vec3 z = vec3(p.xy, abs(p.z));
  M m = mk(ell(p - vec3(-.06, -.16, 0), vec3(.34, .38, .32)), b); m = SU(m, mk(ell(p - vec3(.1, .2, 0), vec3(.33, .29, .34)), b), .1); float be = smoothstep(.3, .24, length((p - vec3(.24, -.2, 0)) * vec3(1, .85, 1.05))); m.c = mix(m.c, cr, be); m.c = mix(m.c, bd, be * .6 * smoothstep(.35, .6, sin(p.y * 34.) * sin(p.z * 26. + floor(p.y * 5.4) * 3.14)));
  m = SU(m, mk(cone(p * vec3(1, 1.6, 1), vec3(-.3, -.6, 0), vec3(-.66, -.72, 0), .1, .11) / 1.6, bd), .06);
  m = SU(m, mk(ell(z - vec3(.33, .23, .135), vec3(.09, .165, .155)), cr), .03); vec3 e = z - vec3(.4, .235, .135); m = U(m, mk(ell(e, vec3(.045, .1, .1)), C(0xffd54f), .15 + .5 * uNight, 1.)); m = U(m, mk(ell(e - vec3(.022, 0, -.012), vec3(.04, .068, .064)), INK, 0., 1.)); m = U(m, mk(length(e - vec3(.045, .035, .02)) - .021, vec3(1), 1., 0.));
  m = U(m, mk(cone(p, vec3(.42, .14, 0), vec3(.48, .05, 0), .042, .012), C(0xff9f43))); blush(m, z, vec3(.32, .06, .27), .1);
  vec3 t = p - vec3(.03, .44, 0); t.xy = t.xy * R(-.2); m = U(m, mk(cyl(t, .016, .3, .015), DN(0x6a7bea, 0x4e56c8), 0., .4)); float hc = cone(t, vec3(0, .0, 0), vec3(-.05, .3, 0), .185, .06); hc = min(hc, cone(t, vec3(-.05, .3, 0), vec3(-.17, .42, 0), .058, .03)); m = U(m, mk(max(hc, -t.y), DN(0x6a7bea, 0x4e56c8), 0., .4)); m = U(m, mk(length(t - vec3(-.18, .43, 0)) - .05, gold, .4, .5)); m = U(m, mk(tor(t - vec3(0, .035, 0), .185, .026), gold, 0., .7));
  m = U(m, mk(cone(z, vec3(.06, -.5, .1), vec3(.13, -.58, .1), .035, .03), C(0xff9f43)));
  for (float s = -1.; s < 2.; s += 2.) m = SU(m, feathers(wingSpace(p, vec3(-.04, .02, .24), s, .28, .74, .7, .1), .78, b, mix(b, bd, .4), bd), .04);
  return m; }`, { turn: [44, 8] }),

    pegasus: visitor(18, `
M map(vec3 p) {
  float g = wav(1., 0.); p.y += .035 * g; vec3 w = DN(0xffffff, 0xe3e7ff), sh = DN(0xe4e2fb, 0xb0b4f5), pk = DN(0xff9fc6, 0xd98cf0), vi = DN(0xb79cff, 0x8f8cff), bl = DN(0x86d3ff, 0x7bb8ff), gold = C(0xffcf5c); vec3 z = vec3(p.xy, abs(p.z));
  M m = mk(ell(p - vec3(-.12, -.08, 0), vec3(.4, .23, .21)), w); m = SU(m, mk(cone(p, vec3(.16, 0, 0), vec3(.42, .4, 0), .17, .115), w), .1); vec3 h = p - vec3(.47, .44, 0); m = SU(m, mk(cone(h, vec3(-.02, 0, 0), vec3(.2, -.11, 0), .145, .095), w), .05); m.c = mix(m.c, DN(0xffdfe6, 0xe6c9ff), smoothstep(.17, .25, h.x));
  m = U(m, mk(cone(vec3(h.xy, abs(h.z)), vec3(-.05, .1, .08), vec3(-.07, .23, .1), .045, .015), w)); vec3 k = h - vec3(.06, .13, 0); m = U(m, mk(cone(k, vec3(0), vec3(.13, .3, 0), .038, .006) + .004 * sin((k.y + k.x * .4) * 75.), gold, .25, .9));
  m = eye(m, h, vec3(.07, .03, .125), .037); m = eye(m, h, vec3(.07, .03, -.125), .037); blush(m, vec3(h.xy, abs(h.z)), vec3(.1, -.06, .13), .07); m = U(m, mk(length(vec3(h.xy, abs(h.z)) - vec3(.27, -.1, .05)) - .012, INK));
  for (int i = 0; i < 6; i++) { float f = float(i) / 5.; vec3 c = mix(vec3(.45, .62, 0), vec3(.02, .16, 0), f); c.x -= .03 + .03 * wav(1., -f * .6); vec3 col = i % 3 == 0 ? pk : i % 3 == 1 ? vi : bl; m = SU(m, mk(cone(p, c, c + vec3(-.14, -.05 + .03 * wav(1., -f), .02), .075, .035), col), .025); }
  for (int i = 0; i < 3; i++) { float f = float(i) - 1.; vec3 a = vec3(-.48, .0, 0), b2 = vec3(-.72, .08 + .05 * wav(1., .1), f * .05), c2 = vec3(-.92, -.12 + .09 * f + .07 * wav(1., -.1), f * .09); vec3 col = i == 0 ? pk : i == 1 ? vi : bl; m = SU(m, mk(min(cone(p, a, b2, .05, .085), cone(p, b2, c2, .085, .03)), col), .025); }
  for (int i = 0; i < 4; i++) { float s = i % 2 == 0 ? 1. : -1.; bool fr = i < 2; float ph = (fr ? 0. : .5) + (s > 0. ? .0 : .12); float a = (fr ? .55 : -.55) + .55 * wav(1., ph); vec3 r = vec3(fr ? .12 : -.36, -.18, .11 * s); vec3 kn = r + .22 * vec3(sin(a), -cos(a), 0); float a2 = a - .75 - .4 * wav(1., ph + .15); vec3 ft = kn + .2 * vec3(sin(a2), -cos(a2), 0); m = SU(m, mk(cone(p, r, kn, .085, .055), w), .04); m = SU(m, mk(cone(p, kn, ft, .052, .05), w), .02); m = U(m, mk(length(p - ft) - .062, gold, 0., .8)); }
  for (float s = -1.; s < 2.; s += 2.) m = SU(m, feathers(wingSpace(p, vec3(.0, .1, .12), s, .62, .66, .6, .22), .86, w, w, mix(sh, vi, .35)), .03);
  return m; }`, { turn: [28, 8], view: [0, .06, 1.25] }),

    kite: visitor(16, `
M map(vec3 p) {
  p.xz = p.xz * R(.3 * wav(1., 0.)); p.yz = p.yz * R(-.12 * wav(1., .25)); vec2 q = p.xy * R(.62); float bow = .16 * q.x * q.x; p.z += bow; q.y += .12; vec2 k = vec2(abs(q.x), q.y); float up = dot(k - vec2(0, .74), normalize(vec2(.62, .52))), dn = dot(k - vec2(0, -.86), normalize(vec2(1.02, -.6))); float d = max(up, dn) - .015;
  vec3 c = q.y > .2 ? (q.x < 0. ? DN(0xff8396, 0xa583f5) : DN(0xffcf5c, 0xffd479)) : (q.x < 0. ? DN(0x74c6ff, 0x6d8cf5) : DN(0x7fdca4, 0xe58fd8)); M m = mk(slab(d + .04, p.z, .03, .03) * .8, c, .12 * uNight, .4);
  m.c = mix(m.c, C(0xffffff), .85 * smoothstep(.02, .012, abs(d + .055)));
  m = U(m, mk(min(length(vec2(q.x, p.z - .03)) + max(0., abs(q.y + .06) - .74), length(vec2(q.y - .2, p.z - .03)) + max(0., abs(q.x) - .5)) - .018, C(0xffffff)));
  vec3 f = vec3(q.x, q.y - .06, p.z - .035); m = eye(m, f, vec3(-.14, 0, 0), .05); m = eye(m, f, vec3(.14, 0, 0), .05); float sm = abs(length(f.xy - vec2(0, -.03)) - .06); if (f.y < -.045 && f.z > -.03) m.c = mix(m.c, INK, smoothstep(.02, .012, sm)); if (f.z > -.03) { blush(m, vec3(abs(f.x), f.y, 0), vec3(.24, -.08, 0), .08); }
  vec2 t = q - vec2(0, -.78); m = U(m, mk(length(vec3(t, p.z)) - .05, C(0xffffff), 0., .6));
  return m; }`, { turn: [14, 4], view: [0, 0, 1.05] }),

    comet: visitor(20, `
M map(vec3 p) {
  float s = .17 * wav(1., 0.); vec2 q = p.xy * R(-.22 + s); float d = star2(q, .62, .5) - .15; M m = mk(slab(d, p.z, .2 - .11 * smoothstep(.2, .75, length(q)), .13) * .8, mix(C(0xffc02e), C(0xffe573), smoothstep(-.5, .5, q.y)), .22 + .3 * uNight, .6);
  vec3 f = vec3(q, p.z - .185); f.x -= .06; m = eye(m, f, vec3(-.14, .02, 0), .062); m = eye(m, f, vec3(.14, .02, 0), .062); blush(m, vec3(abs(f.x), f.y, 0), vec3(.26, -.09, 0), .09); float sm = abs(length(f.xy - vec2(0, -.05)) - .07); if (f.y < -.065 && f.z > -.05 ) { m.c = mix(m.c, C(0x8a3a2a), smoothstep(.026, .014, sm)); }
  return m; }`, { turn: [20, 4], view: [0, 0, .95] }),

    parrot: visitor(16, `
M map(vec3 p) {
  p.y += .04 * wav(1., 0.); vec3 r = DN(0xff7a7a, 0xe86aa6), y = C(0xffce54), b = DN(0x4fb9f7, 0x5a83f0), g = DN(0x63d39a, 0x4fbfb0), wh = DN(0xfff7ee, 0xe6e4ff);
  M m = mk(cone(p, vec3(.14, 0, 0), vec3(-.32, -.1, 0), .235, .12), r); m = SU(m, mk(length(p - vec3(.38, .22, 0)) - .215, r), .1);
  for (int i = -1; i < 2; i++) { float f = float(i); m = SU(m, mk(cone(p * vec3(1, 1.5, 1), vec3(-.3, -.17, 0), vec3(-.98 + .1 * abs(f), -.3 + .03 * wav(1., -.2), .1 * f), .075, .045) / 1.5, i == 0 ? b : i < 0 ? y : g), .03); }
  vec3 z = vec3(p.xy, abs(p.z)); m.c = mix(m.c, wh, smoothstep(.115, .1, length(z - vec3(.47, .22, .17)))); m = eye(m, p, vec3(.485, .235, .185), .04); m = eye(m, p, vec3(.485, .235, -.185), .04);
  vec3 k = p - vec3(.57, .2, 0); m = U(m, mk(max(ell(k - vec3(0, -.03, 0), vec3(.13, .13, .085)), -length(k - vec3(.06, -.17, 0)) + .1), y, 0., .7)); m = U(m, mk(ell(k - vec3(-.01, -.12, 0), vec3(.05, .04, .05)), C(0x5c5a80)));
  for (int i = 0; i < 3; i++) { float f = float(i); m = SU(m, mk(cone(p, vec3(.32 - .04 * f, .4, 0), vec3(.18 - .1 * f, .6 - .07 * f, 0), .05, .035), i == 0 ? y : i == 1 ? g : b), .03); }
  for (float s = -1.; s < 2.; s += 2.) m = SU(m, feathers(wingSpace(p, vec3(.08, .1, .12), s, .42, .82, .75, .12), .82, r, y, b), .03);
  return m; }`),

    airship: visitor(24, `
M map(vec3 p) {
  vec3 a = DN(0x8ec9ff, 0x6f7fe8), b = DN(0xfff6e2, 0xffe0a3), pk = DN(0xff9db0, 0xd884e0), gold = C(0xffcb57), wd = C(0xc98a52); vec3 q = p - vec3(0, .2, 0); float an = atan(q.z, q.y); float x = q.x / .95; float r = length(q.yz); float d = ell(q, vec3(.95, .4, .4)) - .01 * abs(cos(an * 5.));
  float sg = floor((an / TAU + .05) * 10.); vec3 c = mod(sg, 2.) < .5 ? a : b; c = abs(q.x - .04) < .13 ? pk : c; c = abs(abs(q.x - .04) - .145) < .018 ? gold : c; c = abs(q.x) > .78 ? gold : c; M m = mk(d, c, .16 * uNight, .5); vec3 zs = vec3(q.xy, abs(q.z)); float st = star2(vec2(q.x - .04, (q.y) ), .085, .45); if (q.z > .2 && st < 0.) { m.c = C(0xffffff); }
  for (int i = 0; i < 4; i++) { vec3 f = q; f.yz = f.yz * R(TAU / 4. * float(i) + .6); m = SU(m, mk(ell(f - vec3(-.83, .22, 0), vec3(.17, .2, .03)), pk), .03); }
  vec3 g = p - vec3(.06, -.42, 0); float hull = cone(g * vec3(1, 1.05, 1), vec3(-.22, 0, 0), vec3(.24, .02, 0), .125, .14); m = U(m, mk(max(hull, g.y - .06), wd, 0., .4)); m = U(m, mk(box(g - vec3(-.02, .075, 0), vec3(.3, .022, .14), .02), gold, 0., .8)); m = U(m, mk(box(g - vec3(-.04, .15, 0), vec3(.19, .075, .09), .03), DN(0xfff3df, 0xe2dfff))); vec3 w = vec3(mod(g.x + .065 + .09, .12) - .06, g.y - .155, abs(g.z) - .09); if (abs(g.x + .04) < .17) m = U(m, mk(length(w) - .034, DN(0x7ed4ff, 0xffdf85), .2 + .8 * uNight, 1.));
  vec3 z = vec3(p.xy, abs(p.z)); m = U(m, mk(cone(z, vec3(.26, -.34, .12), vec3(.4, -.1, .2), .008, .008), C(0x8a6a50))); m = U(m, mk(cone(z, vec3(-.2, -.34, .12), vec3(-.36, -.08, .2), .008, .008), C(0x8a6a50)));
  vec3 pr = g - vec3(-.4, .03, 0); m = U(m, mk(length(pr) - .04, gold, 0., .9)); pr.yz = pr.yz * R(TAU * T); m = U(m, mk(ell(pr, vec3(.014, .15, .035)), b)); m = U(m, mk(ell(pr, vec3(.014, .035, .15)), b));
  vec3 ln = p - vec3(.36, -.38, 0); m = U(m, mk(length(ln) - .04, C(0xffe08a), 1., 0.));
  return m; }`, { turn: [30, 4], view: [0, -.02, 1.02] }),

    ufo: visitor(20, `
M map(vec3 p) {
  p.xy = p.xy * R(.05 * wav(1., 0.)); float r = length(p.xz), a = atan(p.z, p.x); vec3 s1 = DN(0xc9d4ff, 0x9aa6f5), s2 = DN(0xb79cff, 0x7f6ce0), gold = C(0xffcb57);
  float d = ell(p - vec3(0, -.12, 0), vec3(.86, .2, .86)); M m = mk(d, mix(s2, s1, smoothstep(-.16, -.1, p.y)), 0., .9); m = SU(m, mk(ell(p - vec3(0, -.24, 0), vec3(.42, .15, .42)), s2, 0., .8), .06); m = U(m, mk(tor(p - vec3(0, -.0, 0), .43, .035), gold, 0., .9)); m = U(m, mk(ell(p - vec3(0, -.4, 0), vec3(.2, .045, .2)), C(0xfff0a8), 1., 0.));
  float n = 10.; float id = floor(a / TAU * n + .5); float aa = id * TAU / n; vec3 L = p - vec3(cos(aa) * .68, -.22, sin(aa) * .68); float on = .5 + .5 * cos(TAU * (id / 5. - T)); vec3 lc = mod(id + 20., 2.) < .5 ? C(0xffd85e) : C(0x7ff0d2); m = U(m, mk(length(L) - .06, mix(lc * .55, lc, on), .35 + .65 * on, .5));
  vec3 h = p - vec3(0, .2 + .012 * wav(1., .2), 0); vec3 g = DN(0x9fe88a, 0x86e39a); m = U(m, mk(ell(h, vec3(.25, .22, .23)), g)); vec3 an = vec3(h.x, h.y, abs(h.z)); m = U(m, mk(cone(an, vec3(0, .18, .08), vec3(-.02, .34, .16 + .02 * wav(1., .1)), .018, .014), g)); m = U(m, mk(length(an - vec3(-.02, .36, .17 + .02 * wav(1., .1))) - .042, C(0xffd85e), .5, .5));
  m = eye(m, h, vec3(.21, .02, .11), .058); m = eye(m, h, vec3(.21, .02, -.11), .058); blush(m, an, vec3(.17, -.07, .17), .07); float sm = abs(length(vec2(h.z, h.y + .05)) - .045); if (h.x > .15 && h.y < -.055) m.c = mix(m.c, INK, smoothstep(.016, .008, sm));
  return m; }
#define GLASS 1
float glass(vec3 p) { p.xy = p.xy * R(.05 * wav(1., 0.)); return max(ell(p - vec3(0, .0, 0), vec3(.43, .54, .43)), -p.y); }`, { turn: [52, 14], view: [0, .05, 1] }),

    dragon: visitor(20, `
M map(vec3 p) {
  p.y += .045 * wav(1., 0.); vec3 g = DN(0x72d6a0, 0x46b59b), gd = DN(0x47b98c, 0x2f8f8a), cr = DN(0xfff0c2, 0xe9e6b8), or = DN(0xffab6b, 0xe88ac0), iv = C(0xfff3dc); vec3 z = vec3(p.xy, abs(p.z));
  float tl = .06 * wav(1., -.25); vec3 t1 = vec3(-.42, -.18 + .3 * tl, 0), t2 = vec3(-.72, -.16 + tl, .04), t3 = vec3(-1.02, .02 + 2. * tl, .02); M m = mk(ell(p - vec3(-.08, -.1, 0), vec3(.37, .27, .25)), g); m = SU(m, mk(cone(p, vec3(-.25, -.13, 0), t1, .2, .13), g), .1); m = SU(m, mk(cone(p, t1, t2, .125, .075), g), .05); m = SU(m, mk(cone(p, t2, t3, .075, .035), g), .04);
  m = SU(m, mk(cone(p, vec3(.14, 0, 0), vec3(.36, .3, 0), .175, .125), g), .1); float bl = smoothstep(.03, -.02, p.y + .17 - .75 * max(0., p.x - .02)); if (p.x > -.5) m.c = mix(m.c, cr * (.92 + .08 * smoothstep(-.2, .2, sin((p.x + p.y * .6) * 55.))), bl * smoothstep(-.5, -.35, p.x));
  vec3 h = p - vec3(.45, .4, 0); vec3 hz = vec3(h.xy, abs(h.z)); m = SU(m, mk(ell(h, vec3(.21, .19, .19)), g), .06); m = SU(m, mk(ell(h - vec3(.2, -.06, 0), vec3(.17, .11, .135)), mix(g, cr, .25)), .06); m = U(m, mk(length(hz - vec3(.34, -.02, .055)) - .02, gd * .5)); float mo = abs(h.y + .1 - .12 * (h.x - .22) * (h.x - .22) * 5.); if (h.x > .1) m.c = mix(m.c, gd * .45, smoothstep(.012, .006, mo) * smoothstep(.1, .14, h.x));
  m = eye(m, h, vec3(.1, .06, .165), .05); m = eye(m, h, vec3(.1, .06, -.165), .05); blush(m, hz, vec3(.12, -.05, .16), .08); m = U(m, mk(cone(hz, vec3(-.06, .15, .09), vec3(-.17, .33, .12), .042, .014), iv)); m = SU(m, mk(ell(hz - vec3(-.14, .02, .19), vec3(.1, .055, .03)), or), .03);
  for (int i = 0; i < 6; i++) { float f = float(i) / 5.; vec3 a = f < .4 ? mix(vec3(.24, .36, 0), vec3(.02, .15, 0), f / .4) : mix(vec3(.02, .15, 0), vec3(-.55, -.06 + .5 * tl, 0), (f - .4) / .6); m = SU(m, mk(cone(p, a, a + vec3(-.07, .1, 0), .05, .012), or), .015); }
  vec3 s = p - t3; s.xy = s.xy * R(-.55 - 2. * tl); m = U(m, mk(max(max(abs(s.y) * .8 - (s.x + .27) * .62, abs(s.y) * .45 + s.x * .9 - .06), abs(s.z) - .022) * .75 - .018, or));
  for (int i = 0; i < 4; i++) { float sd = i % 2 == 0 ? .15 : -.15; float x = i < 2 ? .1 : -.24; float sw = .03 * wav(1., .3); m = SU(m, mk(cone(p, vec3(x, -.26, sd), vec3(x - .08 + sw, -.41, sd), .085, .06), g), .04); m = SU(m, mk(ell(p - vec3(x - .045 + sw, -.44, sd), vec3(.08, .045, .062)), gd), .02); }
  for (float sd = -1.; sd < 2.; sd += 2.) { vec3 q = wingSpace(p, vec3(-.02, .12, .14), sd, .6, .72, .55, .1) / .95; vec2 v = q.xz; vec2 A = vec2(.16, .02), B = vec2(.12, .92); float e = v.y; float top = v.x - mix(.12, .16, sin(clamp(e, 0., 1.) * 3.1)); float bot = -.46 + .52 * e * e; float sc = .1 * abs(sin(clamp(e, 0., 1.) * 3.1416 * 3.)); float mem = max(max(top, (bot + sc) - v.x), max(-e, e - .95)); M w = mk(slab(mem * .75, q.y, .014, .012) * .95, mix(or, C(0xffd49a), smoothstep(.9, .1, e)), .0, .2);
    w = SU(w, mk(cone(q, vec3(.12, 0, 0), vec3(.2, 0, .5), .05, .036) , gd), .015); w = SU(w, mk(cone(q, vec3(.2, 0, .5), vec3(.06, 0, .97), .036, .016), gd), .015); w = SU(w, mk(cone(q, vec3(.2, 0, .5), vec3(-.18, 0, .64), .028, .012), gd), .01); w = SU(w, mk(cone(q, vec3(.2, 0, .5), vec3(-.37, 0, .3), .028, .012), gd), .01); w.d *= .95; m = U(m, w); }
  return m; }`, { turn: [30, 9], view: [-.03, .08, 1.28] }),

    snowflake: visitor(24, `
M map(vec3 p) {
  p.xz = p.xz * R(.55 * wav(1., 0.)); p.xy = p.xy * R(TAU / 6. * T); float a = atan(p.y, p.x), s = TAU / 6.; a = abs(mod(a + s * .5, s) - s * .5); vec2 q = length(p.xy) * vec2(cos(a), sin(a)); vec3 c = DN(0xe9f7ff, 0xcfdcff), b = DN(0x9ad8ff, 0x8fa4ff);
  vec3 v = vec3(q, p.z); float d = cone(v, vec3(0), vec3(.82, 0, 0), .07, .05); for (int i = 0; i < 3; i++) { float x = .3 + .2 * float(i); float l = .25 - .055 * float(i); d = smin(d, cone(v, vec3(x, 0, 0), vec3(x + l * .55, l * .84, 0), .045, .032), .02); } d = smin(d, slab(max(q.x - .2, 0.) , p.z, .05, .03), .03);
  M m = mk(d, mix(b, c, smoothstep(.0, .8, length(p.xy))), .12 + .15 * uNight, 1.); m = U(m, mk(length(v - vec3(.86, 0, 0)) - .075, c, .2, 1.));
  return m; }`, { turn: [18, 6], view: [0, 0, 1.02] }),

    butterfly: visitor(16, `
M map(vec3 p) {
  p.y += .06 * wav(1., 0.); vec3 b = C(0x6a5a9a), c1 = DN(0xffa35c, 0xb58cff), c2 = DN(0xffe08a, 0x8fd8ff), c3 = DN(0xff7fa8, 0xf5a0e8); M m = mk(cone(p, vec3(.3, .05, 0), vec3(-.36, -.06, 0), .09, .045), b); m = SU(m, mk(length(p - vec3(.38, .1, 0)) - .125, b), .04); vec3 z = vec3(p.xy, abs(p.z)); m = eye(m, p, vec3(.45, .13, .085), .04); m = eye(m, p, vec3(.45, .13, -.085), .04); blush(m, z, vec3(.45, .05, .1), .06); m = U(m, mk(cone(z, vec3(.42, .2, .04), vec3(.56, .42, .12), .013, .012), b)); m = U(m, mk(length(z - vec3(.57, .44, .125)) - .035, c2, 0., .5));
  for (float s = -1.; s < 2.; s += 2.) { vec3 q = p; q.z *= s; q -= vec3(.06, .05, .05); float a = .82 + .72 * wav(1., 0.); q.yz = vec2(q.y * cos(a) - q.z * sin(a), q.y * sin(a) + q.z * cos(a)); vec2 v = q.xz; vec2 u = (v - vec2(.16, .42)) * R(-.35); float f = length(u / vec2(.3, .43)) - 1.; vec2 w = (v - vec2(-.24, .26)) * R(.55); float h = length(w / vec2(.23, .3)) - 1.; float d = smin(f * .3, h * .23, .05); float e = min(f, h); vec3 c = mix(f < h ? c1 : c3, c2, smoothstep(-.35, -.75, e)); c = mix(c, b, smoothstep(-.17, -.13, e)); if (e > -.14 && sin(atan(u.y, u.x) * 11.) > .55 && f < h) c = vec3(1); M wg = mk(slab(d, q.y, .02, .016) * .8, c, .1 * uNight, .3); m = U(m, wg); }
  return m; }`, { turn: [36, 16], view: [0, .1, 1.05] }),

    bee: visitor(12, `
M map(vec3 p) {
  p.y += .03 * wav(1., 0.); vec3 y = C(0xffcb45), k = C(0x5a4672); vec3 z = vec3(p.xy, abs(p.z)); M m = mk(ell(p - vec3(-.12, -.05, 0), vec3(.45, .34, .34)), y, 0., .4); m.c = mix(y, k, smoothstep(-.02, .02, sin((p.x + .12) * 17. + .7) - .15)); m = SU(m, mk(length(p - vec3(.32, .06, 0)) - .27, y, 0., .4), .05); m = U(m, mk(cone(p, vec3(-.52, -.07, 0), vec3(-.68, -.08, 0), .05, .006), k));
  m = eye(m, p, vec3(.5, .1, .165), .062); m = eye(m, p, vec3(.5, .1, -.165), .062); blush(m, z, vec3(.47, -.04, .2), .1); m = U(m, mk(cone(z, vec3(.36, .3, .08), vec3(.5, .52, .16), .018, .015), k)); m = U(m, mk(length(z - vec3(.51, .54, .165)) - .045, k)); float sm = abs(length(vec2(p.z, p.y + .0)) - .055); if (p.x > .5 && p.y < -.01) m.c = mix(m.c, INK, smoothstep(.02, .01, sm));
  for (float s = -1.; s < 2.; s += 2.) { vec3 q = p; q.z *= s; q -= vec3(-.02, .24, .08); float a = .95 + .5 * wav(2., 0.); q.yz = vec2(q.y * cos(a) - q.z * sin(a), q.y * sin(a) + q.z * cos(a)); q.xz = q.xz * R(.3); m = U(m, mk(ell(q - vec3(-.04, 0, .33), vec3(.2, .03, .34)), DN(0xe6f6ff, 0xc3cfff), .25, 1.)); vec3 q2 = q; q2.xz = q2.xz * R(.6); m = U(m, mk(ell(q2 - vec3(-.05, -.02, .22), vec3(.14, .025, .22)), DN(0xd3ecff, 0xaebcff), .2, 1.)); }
  return m; }`, { turn: [40, 8], view: [0, .1, 1.05] }),

    leaf: visitor(24, `
M map(vec3 p) {
  p.xz = p.xz * R(.7 * wav(1., 0.)); p.yz = p.yz * R(.35 * wav(1., .25)); p.z += .25 * p.x * p.x - .1 * p.y * p.y; vec2 q = p.xy; q.y += .12; float d = 9.; float vein = 9.;
  for (int i = 0; i < 5; i++) { float f = float(i) - 2.; float a = f * 1.02; float L = i == 2 ? .86 : (i == 1 || i == 3) ? .74 : .5; vec2 u = q * R(-a); u.y -= .02; vec2 w = vec2(abs(u.x), u.y); float lobe = max(dot(w - vec2(0, L), normalize(vec2(1., .46))), dot(w, normalize(vec2(1., -.52))) - .03); float k = max(dot(w - vec2(0, L * .74), normalize(vec2(.62, .8))), dot(w - vec2(0, L * .3), normalize(vec2(.55, -1.)))); k = max(k, w.x - .3); d = smin(d, lobe, .015); d = min(d, k + .02); vein = min(vein, abs(u.x) + max(0., u.y - L * .8) + max(0., -u.y)); }
  vec3 c = mix(DN(0xffa63d, 0xe88a6a), DN(0xf2604e, 0xb8559a), smoothstep(.1, .8, length(q))); c = mix(c, DN(0xffd98a, 0xffc9a0), smoothstep(.022, .008, vein) * .8); M m = mk(slab(d - .02, p.z, .03, .028) * .6, c, 0., .35); m = U(m, mk(cone(vec3(q, p.z), vec3(0, 0, 0), vec3(.1, -.62, .04), .026, .03), DN(0xb5653a, 0x8a4f7a)));
  return m; }`, { turn: [10, 6], view: [0, .04, 1.05] }),

    bat: visitor(14, `
M map(vec3 p) {
  p.y += .06 * wav(1., 0.); vec3 b = DN(0x8f7bd8, 0x7565d0), d1 = DN(0x6a58b0, 0x4b3f98), pk = C(0xffa9c4); vec3 z = vec3(p.xy, abs(p.z)); M m = mk(ell(p - vec3(0, 0, 0), vec3(.3, .29, .28)), b); m.c = mix(m.c, DN(0xd8ccff, 0xb9aef8), smoothstep(.2, .14, length((p - vec3(.24, -.12, 0)) * vec3(.8, 1, 1)))); m = SU(m, mk(cone(z, vec3(0, .2, .14), vec3(-.02, .46, .21), .1, .03), b), .03); m.c = mix(m.c, pk, smoothstep(.07, .05, length((z - vec3(.09, .32, .175)) * vec3(.8, .5, 1.))));
  m = eye(m, p, vec3(.24, .06, .125), .055); m = eye(m, p, vec3(.24, .06, -.125), .055); blush(m, z, vec3(.23, -.03, .17), .07); m = U(m, mk(cone(z, vec3(.275, -.055, .06), vec3(.285, -.1, .06), .013, .004), vec3(1), .3, 0.)); m = U(m, mk(cone(z, vec3(-.02, -.26, .08), vec3(0, -.34, .08), .04, .03), d1));
  for (float s = -1.; s < 2.; s += 2.) { vec3 q = wingSpace(p, vec3(.02, .05, .2), s, .25, .75, .7, .05) / .85; vec2 v = q.xz; float e = clamp(v.y, 0., 1.); float top = v.x - .1 - .14 * sin(e * 3.); float bot = -.34 + .36 * e * e + .11 * abs(sin(e * 3.1416 * 3.)); float mem = max(max(top, bot - v.x), max(-v.y, v.y - 1.)); M w = mk(slab(mem * .75, q.y, .016, .014) * .8, d1); w = SU(w, mk(cone(q, vec3(.1, 0, 0), vec3(.2, 0, .5), .045, .035), b), .02); w = SU(w, mk(cone(q, vec3(.2, 0, .5), vec3(.06, 0, 1.), .035, .015), b), .02); w = SU(w, mk(cone(q, vec3(.2, 0, .5), vec3(-.12, 0, .66), .024, .012), b), .015); w = SU(w, mk(cone(q, vec3(.2, 0, .5), vec3(-.22, 0, .33), .024, .012), b), .015); m = U(m, w); }
  return m; }`, { turn: [52, 6], view: [0, .06, 1.05] }),

    duck: visitor(20, `
M map(vec3 p) {
  float sw = .05 * wav(1., 0.); p.xy = p.xy * R(sw); vec3 y = DN(0xffd95e, 0xf3c980), or = C(0xff9a4a); vec3 q = p - vec3(0, -.45, 0); vec3 z = vec3(q.xy, abs(q.z)); M m = mk(ell(q - vec3(-.06, -.08, 0), vec3(.32, .25, .26)), y); m = SU(m, mk(cone(q, vec3(-.3, -.04, 0), vec3(-.44, .1, 0), .1, .035), y), .06); m = SU(m, mk(length(q - vec3(.14, .24, 0)) - .22, y), .05);
  m = U(m, mk(ell(q - vec3(.36, .2, 0), vec3(.11, .045, .1)), or, 0., .5)); m = eye(m, q, vec3(.27, .3, .155), .045); m = eye(m, q, vec3(.27, .3, -.155), .045); blush(m, z, vec3(.25, .19, .19), .08);
  float fk = .2 * wav(2., 0.); m = U(m, mk(ell(q - vec3(.02 + .1 * fk, -.35, .1), vec3(.1, .035, .07)), or)); m = U(m, mk(ell(q - vec3(.02 - .1 * fk, -.35, -.1), vec3(.1, .035, .07)), or));
  vec3 hd = vec3(.13, .02, .28); m = SU(m, mk(cone(q, vec3(-.06, .0, .22), hd, .085, .06), y * .96), .03); vec3 u = p - vec3(.04, .34, .1); m = U(m, mk(cone(p, vec3(.13, -.5, .3), vec3(.04, .78, .1), .016, .016), C(0xfff3dc)));
  float r = length(u.xz), a = atan(u.z, u.x) + TAU / 8. * T * 2.; float sc = abs(sin(a * 4.)); float dome = abs(length(u * vec3(1, 1.25, 1) - vec3(0, -.12, 0)) - .62) - .016; float cut = -(u.y - .04 - .05 * (1. - sc)); vec3 c = mod(floor(a / TAU * 8. + 16.), 2.) < .5 ? DN(0xff8096, 0xe57ad0) : DN(0xfff5e6, 0xe8e4ff); m = U(m, mk(max(dome * .75, cut * .8), c, .1 * uNight, .7)); m = U(m, mk(length(p - vec3(.04, .8, .1)) - .035, C(0xffcb57), 0., .8));
  return m; }`, { turn: [34, -4], view: [0, -.02, 1] }),

    treasure: visitor(24, `
M map(vec3 p) {
  float s = .07 * wav(1., 0.); p.xy = p.xy * R(s); vec3 wd = C(0xc07f4a), wd2 = C(0x9a5f38), gold = C(0xffc94d); vec3 u = p - vec3(0, .42, 0); float a = atan(u.z, u.x) + .4; float sc = abs(sin(a * 4.)); float dome = abs(length(u * vec3(1, 1.2, 1) - vec3(0, -.14, 0)) - .66) - .018 - .012 * sc; float st = mod(floor(a / TAU * 8. + 16.), 2.); vec3 c = st < .5 ? DN(0x8fb8ff, 0x7f86f0) : DN(0xfff4e0, 0xe3e3ff); M m = mk(max(dome * .75, -(u.y - .02 - .05 * (1. - sc)) * .8), c, .1 * uNight, .5);
  vec3 q = p - vec3(0, -.6, 0); vec3 z = vec3(abs(q.x), q.y, abs(q.z)); m = U(m, mk(cone(z, vec3(.24, .1, .16), vec3(.44, 1.06, .4), .009, .009), C(0xfff1d6)));
  M b = mk(box(q - vec3(0, -.12, 0), vec3(.34, .17, .23), .04), mix(wd, wd2, smoothstep(.6, .8, sin(q.y * 55.)))); b = U(b, mk(box(vec3(abs(q.x) - .24, q.y + .12, q.z), vec3(.035, .18, .24), .02), gold, 0., .9)); b = U(b, mk(box(q - vec3(0, .05, 0), vec3(.35, .03, .24), .02), gold, 0., .9)); m = U(m, b);
  vec3 l = q - vec3(0, .08, -.22); float op = .85 + .1 * wav(1., .1); l.yz = l.yz * R(-op); vec3 k = l - vec3(0, .0, .23); float lid = max(length(k.yz) - .23, -k.y); lid = max(lid, abs(k.x) - .34); lid = max(lid, -(length(k.yz) - .18)); m = U(m, mk(lid - .012, (abs(abs(k.x) - .24) < .035) ? gold : wd, 0., .6));
  float gl = 9.; for (int i = 0; i < 9; i++) { float f = float(i); vec3 g = vec3(.25 * sin(f * 2.4), .09 + .045 * sin(f * 5.1 + 1.) + .035 * (1. - abs(f - 4.) / 4.), .13 * cos(f * 3.7)); gl = min(gl, length(q - g) - .085); } m = U(m, mk(gl, C(0xffdb63), .45, 1.)); m = U(m, mk(box(q - vec3(0, .0, .245), vec3(.055, .065, .025), .02), gold, 0., 1.)); m = U(m, mk(length((q - vec3(.05, .19, .02)) * vec3(1, .8, 1)) - .06, C(0xff7fa0), .3, 1.));
  return m; }`, { turn: [-26, -10], view: [0, -.05, 1.12] })
};
