// tools/familiar-art/wardrobe.mjs — eyes, coat markings and everything a Familiar can wear, fitted to any
// species by the places its rig() names: H and hs (head), EYE, TOP, NECK, NR (neck), CHEST, BACK, BROW.

/** Eyes (drawn over the head), the closed lids of a blink, then what it wears. The numbers are the shader's. */
export const EYES = { round: 40, big: 41, gem: 42, star: 43, happy: 44, moon: 45 };
export const LIDS = 46;
export const NECKWEAR = { scarf: 1, bell: 2, bandana: 3, gem: 4, bow: 5, sash: 10, satchel: 11, leafCape: 12, cape: 13, mantle: 14, scarfCape: 15, emblem: 30, bands: 16 };
export const HEADWEAR = { flower: 6, glasses: 7, monocle: 8, earring: 9, circlet: 17, laurel: 18, tiara: 19, starDiadem: 20, flowerCrown: 21, horned: 22, cowlick: 23, curl: 24, spikes: 25, floof: 26, antenna: 27, twinCurl: 28, leafy: 29 };
export const EMBLEMS = ['gem', 'star', 'moon', 'sun', 'heart', 'rune', 'leaf'];
/** Coat marks: 1-19 on the whole coat, 20-29 on the face. */
export const BODY_MARKS = { spots: 1, stripes: 2, scales: 3, stars: 4, swirl: 5, freckles: 6, runes: 7, socks: 8, saddle: 9, twoTone: 10, rosettes: 11, tigerBack: 12, constellation: 13, zigzag: 14, hearts: 15, bands: 16, bellyStar: 17 };
export const FACE_MARKS = { eyePatch: 20, star: 21, heart: 22, crescent: 23, diamond: 24, dots: 25, blaze: 26, freckles: 27, swirls: 28, whiskerStripes: 29, hearts: 30 };

export const WARDROBE = `
/** eye space: x, y in units of the eye, z out of it */
vec3 eyeSpace(vec3 p) { vec3 q = (p - H) / hs; q = pose(q); float sx = q.x < 0. ? -1. : 1.; vec3 g = vec3(abs(q.x), q.yz) - EYE; g.xz *= R(EYAW); g /= EYER; g.x *= sx; return g; }
M eyes(int id, vec3 p) {
  vec3 g = eyeSpace(p); float sx = (p.x - H.x) < 0. ? -1. : 1.; float k = EYER * hs;
  if (id == 44) { float d = abs(length(g.xy * vec2(1., .92) - vec2(0, -.08)) - .19); d = max(length(vec2(d, g.z - .1 + .5 * g.x * g.x)) - .036, -.02 - g.y); return fx(d * k * .8, INK * 1.5, 0., .3); }
  if (id == 46) { float d = ell(g + vec3(0, 0, .004), vec3(.216, .266, .142)); M m = M(d * k, MAIN * .82, vec3(0), 0., .12, 0.); float c = abs(length((g.xy - vec2(0, .1)) * vec2(1., 1.15)) - .24); ink(m, INK * 1.5, smoothstep(.034, .012, c) * smoothstep(.0, -.04, g.y)); return m; }
  vec2 r2 = vec2(.205, .255); float d = ell(g, vec3(r2, .13)) * k; vec2 u = g.xy / r2; float r = length(u);
  float pu = id == 41 ? .6 : id == 42 ? .3 : id == 45 ? .5 : .62; vec2 pw = id == 42 ? vec2(1.9, .75) : vec2(1.12, .95);
  vec4 w = MAIN * mix(1.5, .3, smoothstep(-.75, .5, u.y)); vec3 kk = vec3(.05); if (id == 42) { float f = abs(fract(atan(u.y, u.x) / TAU * 8.) - .5); w *= .75 + 1.1 * f; }
  M m = M(d, w, kk, .25, 1., 0.); m.k += .16 * smoothstep(.2, .0, abs(length(u - vec2(0, .1)) - .72)) * smoothstep(-.1, -.6, u.y);
  ink(m, INK, max(smoothstep(.8, .92, r), smoothstep(pu, pu - .1, length(u * pw))));
  float gl = max(smoothstep(.29, .25, length(u - vec2(-.28, .36))), smoothstep(.15, .11, length(u - vec2(.32, -.4))));
  if (id == 41) gl = max(gl, smoothstep(.12, .08, length(u - vec2(.3, .42)))); if (id == 43) gl = max(smoothstep(.03, -.02, star(u - vec2(-.2, .28), .42, .42)), smoothstep(.02, -.02, star(u - vec2(.34, -.36), .2, .42))); if (id == 45) gl = max(smoothstep(.03, -.02, moon((u - vec2(-.1, .16)) * vec2(-1, 1), .44)), smoothstep(.12, .08, length(u - vec2(.36, -.42))));
  m.w *= 1. - gl; m.k = mix(m.k, vec3(1), gl); m.e = .25 + .75 * gl; float lid = smoothstep(.62, .74, u.y + .1 * u.x * sx); m.w *= 1. - lid; m.k = mix(m.k, INK * 1.6, lid); m.e *= 1. - lid; return m; }
/** Where a collar sits: just under the chin, tilted up behind; FRONT is the spot on the chest where a pendant hangs. */
vec3 WAIST, FRONT;
void fitCollar() { WAIST = vec3(0, min(NECK.y, H.y - .8 * hs - .02), NECK.z); float s = 1.4; vec3 d = normalize(vec3(0, -.3, 1)); for (int i = ZI; i < 30; i++) s -= torso(WAIST + d * s).d * .8; FRONT = WAIST + d * s; }
vec3 collar(vec3 p) { vec3 q = p - WAIST; q.yz *= R(-.3); return q; }
/** a band of height h lying t thick on the body */
float band(vec3 p, float y, float h, float t) { return length(vec2(max(abs(torso(p).d - t) - t * .5, 0.), max(abs(y) - h, 0.))) - t * .5; }
vec4 KEY = vec4(1, 0, 0, 0);
M symbol(vec2 u, float z, int id, float r) { float d; if (id == 0) d = (abs(u.x) * 1.2 + abs(u.y) - r) * .65; else if (id == 1) d = star(u, r * 1.1, .45); else if (id == 2) d = moon(u, r); else if (id == 3) { float a = atan(u.y, u.x); d = min(length(u) - r * .55, max(abs(length(u) - r * .85) - r * .2, abs(mod(a + .3927, .7854) - .3927) * length(u) - r * .12)); } else if (id == 4) d = heart(u, r); else if (id == 5) d = min(max(abs(u.x) - r * .13, abs(u.y) - r), abs(max(abs(u.x) * .9 + abs(u.y - r * .35), 0.) - r * .5) - r * .12); else { vec2 v = u * R(-.6); d = max(length(v - vec2(r * .7, 0)), length(v + vec2(r * .7, 0))) - r * 1.2; } return glow(slab(d, z, .022, .012), ACC, .35); }
M wear(int id, vec3 p) {
  if (id >= 40 && id < 50) return eyes(id, p); vec3 c = collar(p); vec3 h = pose((p - H) / hs); vec3 a = vec3(abs(h.x), h.yz); vec3 up = h - TOP; M m = M(1e3, KEY, vec3(0), 0., .1, 0.); float an = atan(c.x, c.z);
  if (id == 1) { float rib = .5 + .5 * sin(c.y * 90. + an * 3.); m = sm(band(p, c.y, .035, .05) * .8, KEY, .05); m.d += .006 * rib; vec3 q = p - FRONT - vec3(-.11, -.01, -.02); q.xy *= R(-.18); float L = clamp((FRONT.y - .12) * .5, .06, .15); M s = sm(length(max(abs(q - vec3(0, -L - .02, .02)) - vec3(.055, L, .008), 0.)) - .022, KEY, .05); s.w *= .82 + .18 * rib; ink(s, WHITE, smoothstep(.004, -.004, abs(q.y + 2. * L - .04) - .02)); return SU(m, s, .03); }
  if (id == 2) { m = sm(band(p, c.y, .02, .018) * .8, KEY, .5); vec3 q = p - FRONT - vec3(0, -.06, .05); M b = fx(max(length(q) - .062, -(abs(q.y + .015) - .006)), GOLD, .08, 1.); ink(b, INK, smoothstep(.012, .008, abs(q.y + .015))); return U(m, b); }
  if (id == 3) { m = sm(band(p, c.y, .025, .03) * .8, KEY, .08); vec3 q = p - FRONT - vec3(0, .02, .03); float d = slab(max(abs(q.x) * .82 - (q.y + .24) * .57 - .02, q.y - .03), q.z + .6 * q.x * q.x, .016, .01); M t = sm(d * .8, KEY, .08); ink(t, WHITE, smoothstep(.022, .016, length(fract(q.xy * 11. + .5) - .5) / 11.)); return SU(m, t, .02); }
  if (id == 4) { m = fx(band(p, c.y, .006, .012) * .8, GOLD, .05, 1.); vec3 q = p - FRONT - vec3(0, -.07, .04); float d = (abs(q.x) * 1.15 + abs(q.y) * .8 + abs(q.z) * 1.6 - .075) * .5; return U(m, glow(d, KEY * 1.1, .4)); }
  if (id == 5) { m = sm(band(p, c.y, .016, .016) * .8, KEY, .2); vec3 q = p - FRONT - vec3(0, -.01, .05); vec3 b = vec3(abs(q.x), q.yz); float loop1 = ell(b - vec3(.095, .02, 0), vec3(.09, .062 + .03 * smoothstep(.05, .15, b.x), .04)); loop1 = max(loop1, -ell(b - vec3(.11, .02, .035), vec3(.045, .03, .03))); M l = sm(loop1, KEY, .2); l = SU(l, sm(cone(b, vec3(.02, -.03, 0), vec3(.08, -.16, .01), .018, .034), KEY * .85, .2), .02); l = SU(l, sm(length(q) - .042, KEY * .9, .2), .012); return U(m, l); }
  if (id == 30) { m = fx(band(p, c.y, .012, .012) * .8, GOLD, .05, 1.); vec3 q = p - FRONT - vec3(0, -.08, .04); float d = length(q.xy); M b = fx(slab(d - .085, q.z, .018, .012), GOLD, .05, 1.); b = U(b, symbol(q.xy, q.z - .02, int(uEmblem), .052)); return U(m, b); }
  if (id == 10) { vec3 q = p - vec3(0, CHEST.y + .02, -.02); q.xy *= R(.62); m = sm(max(abs(torso(p).d - .012) - .012, abs(q.y) - .04) * .8, KEY, .1); ink(m, GOLD, smoothstep(.004, -.004, abs(abs(q.y) - .031) - .006)); return m; }
  if (id == 11) { vec3 q = p - vec3(0, CHEST.y + .05, -.05); q.xy *= R(-.75); m = sm(max(abs(torso(p).d - .01) - .01, abs(q.y) - .02) * .8, KEY * .5, .1); m.k = vec3(.12, .06, .025); vec3 b = p - vec3(-.32 * bw - .03, CHEST.y - .06, -.1); float d = length(max(abs(b) - vec3(.035, .075, .1), 0.)) - .025; M s = fx(d, vec3(.36, .17, .06), 0., .15); s.k *= mix(1., .7, step(b.y, .0) * step(-.012, b.y)); ink(s, GOLD, step(length(b.yz - vec2(-.02, 0)), .02)); return U(m, s); }
  if (id >= 12 && id <= 15) { float len = id == 14 ? .24 : id == 15 ? .5 : .42 + .06 * form; vec3 q = p - (NECK + vec3(0, .03, -.02)); m = fx(band(p, c.y, .012, .018) * .8, GOLD, .05, .9); float back = -q.z; float along = length(vec2(max(back, 0.), min(q.y, 0.))); float sag = id == 15 ? .35 : .95; vec3 b = vec3(q.x, q.y + .02 + sag * max(back - .16 * bw, 0.) * .42, q.z);
    float side = .26 * bw + .12 * along; BULK = 1.; float body0 = torso(p).d; BULK = 0.; float th0 = abs(body0 - .035 - .05 * along - .012 * sin(q.x * 26.) * smoothstep(.05, .3, along)) - .012; float d = max(th0, max(-(back + .02), along - len)); d = max(d, id == 15 ? abs(q.x) - .1 : -(q.y + .02 * along) - (id == 12 ? .32 : .26) * bw); M k = sm(d * .7, KEY, .08); if (id == 12) { k.w *= .8 + .35 * smoothstep(.2, .6, vn(p * 14.)); k.d += .01 * vn(p * 16.); } else ink(k, GOLD, smoothstep(.03, .022, len - along)); return U(m, k); }
  if (id == 6) { m = bloom(h, TOP + vec3(-.52, -.12, .3), normalize(vec3(-.55, .3, .75)), .22, KEY); m.d *= hs; return m; }
  if (id == 7 || id == 8) { vec3 g = eyeSpace(p); if (id == 8 && h.x > 0.) return m; float r = length(g.xy * vec2(1., .92)); float ring = length(vec2(r - .285, g.z - .12)) - .022; m = fx(ring, id == 8 ? GOLD : vec3(.09, .05, .05), .0, .9); if (id == 7) { m = U(m, fx(cone(vec3(abs(h.x), h.yz), vec3(0, EYE.y + .06, EYE.z + .3 * EYER * .7), vec3(EYE.x - .22 * EYER, EYE.y + .03, EYE.z + .2 * EYER), .03, .03) / EYER, vec3(.09, .05, .05), 0., .9)); } else { vec3 t = g - vec3(-.2, -.3, .14); m = U(m, fx(length(vec3(t.x + .1 * t.y, max(abs(t.y + .22) - .22, 0.), t.z)) - .012, GOLD, .05, .9)); } m.d *= EYER * hs; return m; }
  if (id == 9) { vec3 q = h - EARRING; q.x = -abs(q.x); m = fx((length(vec2(length(h.xy - EARRING.xy + vec2(0, .07)) - .075, h.z - EARRING.z)) - .02) * hs, GOLD, .08, 1.); return m; }
  if (id >= 17 && id <= 22) { vec3 q = h - vec3(0, TOP.y - .19, TOP.z); q.yz *= R(-.1); float R0 = .7 * BROW; float ba = atan(q.x, q.z); float d = 1e3; m = fx(length(vec2(length(q.xz) - R0, max(abs(q.y) - .045, 0.))) - .022, GOLD, .06, 1.); if (id == 18 || id == 21) m = fx(length(vec2(length(q.xz) - R0, q.y)) - .025, id == 18 ? GOLD : vec3(.12, .34, .08), .04, .5);
    float n = id == 17 ? 8. : id == 18 ? 16. : id == 21 ? 9. : 7.; float s = TAU / n; float ia = floor(ba / s + .5); float la = ba - ia * s; vec3 f = vec3(sin(la) * length(q.xz), q.y, cos(la) * length(q.xz) - R0); float front = max(cos(ia * s), 0.);
    if (id == 17) { m = U(m, glow(length(f - vec3(0, 0, .03)) - .042, ACC, .4)); }
    else if (id == 18) { m = U(m, fx(leaf(f, vec3(-.03, .0, .02), vec3(.07, .17, .06), .055, vec3(0, 0, 1)), GOLD, .06, .8)); }
    else if (id == 19) { float hgt = .1 + .3 * front * front; m = U(m, fx(cone(f, vec3(0, .03, 0), vec3(0, hgt, .02), .045, .012), GOLD, .06, 1.)); m = U(m, glow(length(f - vec3(0, hgt + .03, .02)) - .034, ACC, .5)); }
    else if (id == 20) { float hgt = .13 + .22 * front * front; m = U(m, fx(cone(f, vec3(0), vec3(0, hgt, .01), .02, .012), GOLD, .06, 1.)); m = U(m, glow(slab(star(f.xy - vec2(0, hgt + .06), .07 + .05 * front, .45), f.z, .024, .014), ACC, .45)); }
    else if (id == 21) { float kk = mod(ia + 90., 3.); m = U(m, bloom(f, vec3(0, .02, .03), vec3(0, .25, 1), .13, kk < .5 ? KEY * 0. + ACC : kk < 1.5 ? SEC : BEL)); m = U(m, fx(leaf(f, vec3(.05, 0, .01), vec3(.17, .1, .03), .04, vec3(0, 0, 1)), vec3(.14, .4, .1), 0., .2)); }
    else { vec3 z = vec3(abs(q.x), q.yz); vec2 b = bend(z, vec3(R0 * .8, .02, R0 * .4), vec3(R0 * 1.35, .28, R0 * .5), vec3(R0 * 1.05, .62, R0 * .35), .075, .012); m = U(m, fx(b.x + .008 * sin(b.y * 60.), GOLD, .05, .9)); m = U(m, glow(length(q - vec3(0, .06, R0)) - .06, ACC, .45)); }
    m.d *= hs; return m; }
  if (id >= 23 && id <= 29) { vec4 w = mix(MAIN, SEC, .55); float d = 1e3; vec3 q = up; 
    if (id == 23) { d = min(bend(q, vec3(0, -.06, .1), vec3(.02, .22, .16), vec3(.24, .3, .2), .085, .02).x, bend(q, vec3(0, -.06, .02), vec3(-.05, .2, .02), vec3(.1, .36, .04), .08, .02).x); }
    else if (id == 24 || id == 28) { if (id == 28) q.x = abs(q.x) - .1; vec2 b = q.xy - vec2(.02, .16); float r = length(b), th1 = atan(b.y, b.x); float sp = abs(mod(r - .022 * th1, .138) - .069); d = max(length(vec2(sp, q.z - .1)) - .045, r - .2); d = smin(d, cone(q, vec3(.03, -.1, .08), vec3(.17, .1, .1), .07, .05), .04); }
    else if (id == 25) { for (int i = ZI; i < 5; i++) { float f = float(i) - 2.; d = smin(d, cone(q, vec3(.09 * f, -.08, .08), vec3(.17 * f, .28 - .05 * f * f, .06), .085, .008), .03); } }
    else if (id == 26) { for (int i = ZI; i < 6; i++) { float t = float(i) * 1.05; d = smin(d, length(q - vec3(.13 * cos(t), .07 + .02 * sin(t * 3.), .08 + .13 * sin(t))) - .115, .05); } d = smin(d, length(q - vec3(0, .17, .08)) - .11, .05); }
    else if (id == 27) { vec2 b = bend(q, vec3(0, -.05, .08), vec3(-.03, .25, .08), vec3(.1, .4, .14), .03, .018); m = sm(b.x, MAIN * .8, .3); m = U(m, glow(slab(star(q.xy - vec2(.11, .47), .13, .45), q.z - .14, .045, .03), ACC, .55)); m.d *= hs; return m; }
    else { m = fx(min(leaf(q, vec3(0, -.05, .08), vec3(-.28, .26, .14), .1, vec3(0, .2, 1)), leaf(q, vec3(0, -.05, .08), vec3(.28, .3, .1), .11, vec3(0, .2, 1))), vec3(.2, .5, .12), 0., .3); m = U(m, fx(leaf(q, vec3(0, -.05, .08), vec3(.02, .42, .08), .1, vec3(0, .2, 1)), vec3(.32, .62, .16), 0., .3)); m.d *= hs; return m; }
    return sm(d * hs * .9, w, .12); }
  if (id == 16) { float d = 1e3; for (int i = ZI; i < 4; i++) { int b = i == 0 ? 4 : i == 1 ? 8 : i == 2 ? 64 : 32; if ((uHold & b) == 0) continue; float l = leg(vec3(i < 2 ? p.x : p.x, p.yz), i < 2 ? 1. : -1., mod(float(i), 2.) < .5 ? 1. : 0.).d; d = min(d, length(vec2(max(abs(l - .012) - .008, 0.), max(abs(p.y - .2 - .02 * form * (1. - UPR) + .06 * UPR) - .022 - .006 * form, 0.))) - .008); } return fx(d * .8, GOLD, .06, 1.); }
  if (id >= 50) return kin(id, p);
  return extra(id, p); }
float mark(int id, vec3 p) {
  vec3 h = pose((p - H) / hs); bool hd = uShow == 256; vec3 q = hd ? h * hs * .9 + vec3(0, .7, .2) : p; float a = 0.; float along = !hd && (uShow == 1 || UPR > .5) ? q.y : q.z; float back = hd ? smoothstep(.15, .5, h.y) * smoothstep(.75, .3, h.z) : smoothstep(.02, .16, p.y - CHEST.y);
  vec3 ball = hd ? vec3(vec2(atan(h.x, h.z), asin(clamp(normalize(h).y, -1., 1.))) * hs * .9, .03) : q;
  if (id == 1) a = smoothstep(.34, .29, dots(q * 7.) );
  else if (id == 2) a = smoothstep(.1, .3, sin(along * 24. + 3. * vn(q * 6.) + (hd ? h.y * 5. : 0.))) * back;
  else if (id == 3) { vec2 g = vec2(atan(q.x, q.y - .2) * 5., q.z * 13.); g.x += .5 * mod(floor(g.y), 2.); vec2 f = fract(g) - vec2(.5, 0.); a = .85 * smoothstep(.09, .02, abs(length(f * vec2(1., .8)) - .52)) * smoothstep(-.1, .05, p.y - CHEST.y + .1); }
  else if (id == 4 || id == 15) { vec3 i = floor(ball * 6.); vec3 o = ball * 6. - i - .5 - .25 * (h33(i) - .5); float s = mix(.22, .34, h31(i + 7.)); vec2 u = hd ? o.xy : o.zy; float d = id == 4 ? star(u, s, .42) : heart(u * vec2(1, 1), s * 1.1); a = smoothstep(.04, -.02, d) * step(.35, h31(i + 3.)); }
  else if (id == 5) { vec2 u = hd ? vec2(abs(h.x) - .62, h.y - .05) * vec2(.8, 1.) * .5 : p.zy - vec2(-bl * .55, CHEST.y + .04); float r = length(u), t = atan(u.y, u.x); a = smoothstep(.45, .6, abs(fract(r * 9. - t / TAU) - .5) * 2.) * smoothstep(.27, .24, r); if (hd) a = 0.; }
  else if (id == 6) a = smoothstep(.25, .2, dots(q * 15.)) * step(.45, vn(q * 5.));
  else if (id == 7) { vec3 i = floor(ball * 5.); vec2 u = (hd ? ball.xy : q.zy) * 5. - (hd ? i.xy : i.zy) - .5; float s = h31(i); float d = min(max(abs(u.x) - .035, abs(u.y) - .3), abs(abs(u.x * (s > .5 ? 1. : -1.)) + abs(u.y - .12) - .16) - .03); if (s > .66) d = min(abs(length(u) - .22) - .035, max(abs(u.y) - .035, abs(u.x) - .3)); a = smoothstep(.03, -.01, d) * step(.4, h31(i + 5.)); }
  else if (id == 8) a = hd ? 0. : smoothstep(.02, -.02, p.y - .24 - .05 * th + .02 * sin(p.x * 50. + p.z * 40.));
  else if (id == 9) a = hd ? 0. : smoothstep(.0, .05, p.y - CHEST.y + .04 * vn(p * 14.)) * smoothstep(.06, -.02, p.z) * step(-bl - .16, p.z);
  else if (id == 10) a = hd ? smoothstep(-.02, .02, h.x) : smoothstep(-.03, .03, p.x + .02 * sin(p.z * 30.));
  else if (id == 11) { float d = dots(q * 5.6); a = smoothstep(.08, .03, abs(d - .3)) * step(.32, vn(q * 26.)) * back; }
  else if (id == 12) { float s = along * 17. + 1.4 * vn(q * 5.); float w = hd ? smoothstep(.2, .7, h.y) * smoothstep(.8, .2, h.z) : smoothstep(.0, .3, p.y - CHEST.y + .06); a = smoothstep(.75 - .5 * w, .9 - .5 * w, abs(sin(s))) * smoothstep(0., .15, w); }
  else if (id == 13) { vec3 g = q * 5.; vec3 i = floor(g); vec3 c = .5 + .3 * (h33(i) - .5); float d = length(g - i - c); a = smoothstep(.17, .11, d); for (int k0 = 0; k0 < 2; k0++) { vec3 e = k0 == 0 ? vec3(0, 0, 1) : vec3(0, 1, 0); vec3 b = e + .5 + .3 * (h33(i + e) - .5); vec3 f = g - i; vec3 ab = b - c; float t = clamp(dot(f - c, ab) / dot(ab, ab), 0., 1.); a = max(a, .9 * smoothstep(.075, .035, length(f - c - ab * t)) * step(.45, h31(i + e * 3.))); } }
  else if (id == 14) { float z = abs(fract((hd ? h.x * 1.6 : p.z * 4.6)) - .5) * .13; float y = hd ? h.y - .45 : p.y - CHEST.y - .02; a = smoothstep(.022, .012, abs(y - z + .02)) + smoothstep(.022, .012, abs(y - z - .06)); }
  else if (id == 17) { vec3 c = p - CHEST; a = hd ? 0. : smoothstep(.012, -.008, star(c.xy - vec2(0, .02), .13, .45)) * step(0., p.z); } else if (id == 16) a = hd ? 0. : smoothstep(.02, -.02, abs(p.z + bl * .5) - .05) + smoothstep(.02, -.02, abs(p.z + bl * .5 - .19) - .025) + smoothstep(.02, -.02, abs(p.z + bl * .5 + .17) - .025);
  if (id >= 20) { vec3 b = vec3(abs(h.x), h.yz); float f = step(0., h.z); vec2 u = h.xy - vec2(0, TOP.y - .36);
    if (id == 20) a = f * smoothstep(1.02, .94, length((h.xy - vec2(-EYE.x, EYE.y + .03)) / (vec2(.34, .42) * EYER * .85)));
    else if (id == 21) a = f * smoothstep(.01, -.01, star(u, .17, .42)); else if (id == 22) a = f * smoothstep(.01, -.01, heart(u, .19)); else if (id == 23) a = f * smoothstep(.01, -.01, moon(u, .15)); else if (id == 24) a = f * smoothstep(.01, -.01, abs(u.x) * 1.5 + abs(u.y) - .19);
    else if (id == 25) a = f * smoothstep(.01, -.01, min(length(u - vec2(0, .1)), min(length(u - vec2(-.13, -.02)), length(u - vec2(.13, -.02)))) - .052); else if (id == 26) a = f * smoothstep(.02, -.02, abs(h.x) - .1 * smoothstep(-.2, .5, h.y) - .025);
    else { vec2 c = b.xy - vec2(EYE.x + .2, EYE.y - .32); if (id == 30) a = f * smoothstep(.01, -.01, heart(c, .11)); else if (id == 27) a = f * smoothstep(.01, -.01, min(length(c), min(length(c - vec2(.1, .06)), length(c - vec2(.08, -.08)))) - .03); else if (id == 28) { float r = length(c), t = atan(c.y, c.x); a = f * smoothstep(.45, .6, abs(fract(r * 8. - t / TAU) - .5) * 2.) * smoothstep(.17, .15, r); } else a = f * smoothstep(.012, -.008, abs(fract(c.y * 9.) - .5) / 9. - .022) * step(abs(c.y), .165) * smoothstep(.04, .07, c.x); } }
  return clamp(a, 0., 1.); }
`;
