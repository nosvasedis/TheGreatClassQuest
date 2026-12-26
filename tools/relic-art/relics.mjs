// tools/relic-art/relics.mjs — the seventeen Legendary Artifacts as sculptures: thirteen on the shelf and the
// four old ones a child may still own. Each is one distance field, about two units tall and wide, facing us.

const POUCH = `
M pouch(vec3 p, vec3 cloth, vec3 trim, int kind) {
  float an = atan(p.x, p.z); float up = smoothstep(-.35, .32, p.y); float fold = sin(an * 11. + .7 * sin(an * 3.)) * .5 + .5 * sin(an * 7. + 2.);
  vec3 q = p + vec3(0, .3, 0); float sag = ell(q * vec3(1, q.y < 0. ? 1.12 : .94, 1), vec3(.74, .64, .6));
  float r = p.y < .4 ? mix(.52, .2, smoothstep(-.05, .4, p.y)) : .2 + .34 * smoothstep(.4, .82, p.y) ; float neck = max(length(p.xz * vec2(1., 1.1)) - r - .035 * fold * smoothstep(.36, .8, p.y), max(-p.y - .02, p.y - .78 - .05 * sin(an * 5.)));
  neck = max(neck, -max(length(p.xz * vec2(1., 1.1)) - r + .05, .46 - p.y)); float d = smin(sag, neck, .22) - .022 * fold * up * smoothstep(.5, .2, abs(p.y - .1)) ;
  M a = M(d * .8, cloth, 0., .55, 0., 0.); a.c *= .86 + .2 * smoothstep(-.4, .9, fold) * up + .1 * (1. - up); a.c = mix(a.c, cloth * .35, smoothstep(.45, .3, length(p.xz)) * step(.55, p.y));
  float hem = max(abs(length(p.xz * vec2(1., 1.1)) - r - .035 * fold) - .03, abs(p.y - .77 - .05 * sin(an * 5.)) - .035) * .7; a = U(a, metal(hem - .01, trim));
  for (int i = ZI; i < 2; i++) { vec3 c = p - vec3(0, .37 + .075 * float(i), 0); float tw = .012 * sin(an * 26. + 5. * float(i)); a = U(a, metal(length(vec2(length(c.xz * vec2(1., 1.1)) - .235, c.y)) - .046 - tw, trim)); }
  vec3 k = p - vec3(.1, .36, .25); a = U(a, metal(min(cone(k, vec3(0), vec3(.13, -.22, .16), .026, .026), cone(k, vec3(0), vec3(-.09, -.3, .2), .026, .026)), trim)); a = U(a, metal(tassel(k - vec3(.13, -.25, .17)), trim)); a = U(a, metal(tassel(k - vec3(-.09, -.33, .21)), trim)); a = U(a, metal(ball(k, .075), trim));
  vec3 s = p - vec3(-.1, -.3, .59); s.yz *= R(-.06); s.xz *= R(-.12); a = U(a, metal(min(ringZ(s, .27, .035), max(ball(s + vec3(0, 0, .5), .555), length(s.xy) - .27)), trim));
  if (kind == 0) a = U(a, jewel(ext(moonD(s.xy + vec2(.02, 0), .17), s.z - .06, .05, .03), vec3(.6, .82, 1.))); else a = U(a, jewel(star(s - vec3(0, 0, .055), .2, .1), vec3(1., .3, .22)));
  return a; }
M spill(vec3 p, vec3 c, float r, float tx, float tz) { p -= c; p.xy *= R(tz); p.yz *= R(tx); return coin(p, r); }`;

const CLOTHES = `
/** the hanging cloth both guild flags are cut from: d is its outline, z its wave */
M cloth(vec2 u, float z, float d, vec3 c) { M a = M(ext(d, z, .035, .03) * .75, c, 0., .5, 0., 0.); float hem = smoothstep(.012, -.004, abs(d + .055) - .028); a.d -= .014 * hem; gild(a, hem); return a; }`;

export const RELICS = {
    leg_aurum_silver: {
        family: 'purse', helpers: POUCH,
        map: `M a = pouch(p, vec3(.42, .56, .86), SILVER, 0); M c = spill(p, vec3(.62, -.83, .42), .2, .12, -.1); c.c = SILVER; a = U(a, c); c = spill(p, vec3(.8, -.66, .3), .18, .5, .75); c.c = SILVER; return U(a, c);`
    },
    leg_aurum: {
        family: 'purse', helpers: POUCH,
        map: `M a = pouch(p, vec3(.98, .6, .14), GOLD, 1); a = U(a, spill(p, vec3(.6, -.86, .5), .2, .1, -.06)); a = U(a, spill(p, vec3(.64, -.755, .47), .2, .16, .1)); a = U(a, spill(p, vec3(.86, -.62, .26), .2, .6, .9)); a = U(a, spill(p, vec3(-.66, -.84, .5), .19, .2, .12)); return U(a, spill(p, vec3(-.82, -.68, .3), .17, .5, -.9));`
    },
    leg_gilded: {
        family: 'purse', defs: '#define YAW .42',
        map: `float w = .09 * sin(p.y * 2.6 + .5); vec3 q = p - vec3(0, 0, w); M a = matte(ext(max(abs(q.x) - .54, abs(q.y) - .72), q.z, .035, .02) * .8, PAPER); a.c *= .92 + .1 * vn(p * 5.); float bd = abs(max(abs(q.x) - .43, abs(q.y) - .52)) - .016; if (q.z > 0. && max(abs(q.x) - .43, abs(q.y) - .52) < 0.) { vec3 night = mix(vec3(.42, .24, .72), vec3(.16, .16, .5), smoothstep(-.4, .5, q.y)); a.c = night; a.r = .5; for (int i = ZI; i < 9; i++) { float f = float(i); vec2 o = vec2(-.36 + .72 * h1(f + 2.), -.44 + .88 * h1(f * 3. + 7.)); float t = starD(q.xy - o, .035 + .03 * h1(f), .4); gild(a, smoothstep(.006, -.004, t)); } } if (q.z > 0.) { gild(a, smoothstep(.008, -.004, bd)); a.d -= .008 * smoothstep(.008, -.004, bd); }
  for (int i = ZI; i < 2; i++) { float s = i == 0 ? 1. : -1.; vec3 r = p - vec3(0, .74 * s, .07 * s + .03); r.y *= s; float l = length(r.yz); float an = atan(r.y, r.z); M roll = matte(max(l - .15 - .012 * an / PI, abs(r.x) - .57), PAPER * vec3(1., .96, .9)); roll.d -= .01; float sp = abs(fract(l * 16. - an / 6.283) - .5); if (abs(r.x) > .56) roll.c *= .62 + .5 * smoothstep(.1, .3, sp); a = U(a, roll); vec3 e = vec3(abs(r.x) - .62, r.yz); a = U(a, gold(min(max(length(e.yz) - .185, abs(e.x) - .035) - .012, min(cone(e, vec3(0), vec3(.12, 0, 0), .06, .05), ball(e - vec3(.18, 0, 0), .085))))); }
  vec3 s = q - vec3(0, .08, .07); s.xy *= R(.12); M st = gold(star(s, .42, .16)); a = U(a, st); a = U(a, jewel(ball(s - vec3(0, 0, .12), .075), vec3(1., .35, .3))); return a;`
    },
    leg_bulwark: {
        family: 'purse', defs: '#define YAW .38\n#define ZOOM 1.14',
        map: `vec3 q = p - vec3(0, .12, 0); float l = length(q.xy), an = atan(q.x, q.y) + .3; float k = floor(an / (PI / 4.)); float f = abs(mod(an, PI / 4.) - PI / 8.);
  M a = satin(ext(l - .72, q.z, .1, .03), mod(k, 2.) == 0. ? vec3(.08, .62, .42) : vec3(1., .95, .8)); float sp = (PI / 8. - f) * l; if (mod(k, 2.) != 0.) a.e = .3; a.d -= .03 * smoothstep(.05, .0, sp); gild(a, smoothstep(.026, .018, sp)); a.r = min(a.r, .3);
  a = U(a, gold(min(length(vec2(l - .76, q.z)) - .1, length(vec2(l - .62, q.z - .09)) - .025))); float bn = mod(an + PI / 16., PI / 8.) - PI / 16.; vec3 b = vec3(l * vec2(cos(bn), sin(bn)) - vec2(.77, 0), q.z - .1); float id = floor((an + PI / 16.) / (PI / 8.)); a = U(a, M(ball(b, mod(id, 2.) == 0. ? .052 : .04), mod(id, 2.) == 0. ? vec3(1., .3, .3) : vec3(1., .93, .7), 0., .1, mod(id, 2.) == 0. ? .1 : 1., mod(id, 2.) == 0. ? 1. : 0.));
  a = U(a, gold(ext(l - .27, q.z - .12, .07, .04))); vec3 c = q - vec3(0, .0, .21); a = U(a, jewel(puff(cloverD(c.xy, .24), c.z, .08, .07), vec3(.16, .85, .4)));
  a = U(a, gold(min(cone(p, vec3(-.24, .1, -.14), vec3(-.5, -.95, -.1), .06, .07), cone(p, vec3(.24, .1, -.14), vec3(.5, -.95, -.1), .06, .07)))); a = U(a, gold(box(p - vec3(0, -.95, 0), vec3(.62, .06, .26), .05)));
  vec3 t = p - vec3(0, .96, .14); return U(U(a, gold(ball(t - vec3(0, .02, -.02), .1))), jewel(ext(max(abs(t.x) * .86 + t.y * -.5 - .1, t.y - .02) , t.z - .06, .05, .02), vec3(1., .25, .3)));`
    },
    leg_glory_banner: {
        family: 'guild', helpers: CLOTHES, defs: '#define YAW .12\n#define PITCH .1\n#define ZOOM 1.1',
        map: `p.x -= .06; p.xy *= R(-.12); M a = metal(cone(p, vec3(-.62, -.96, 0), vec3(-.62, .74, 0), .045, .04), WOOD); a.m = 0.; a.r = .35; float tw = mod(p.y * 2. + atan(p.x + .62, p.z) / PI, 1.); gild(a, smoothstep(.3, .26, abs(tw - .5)));
  vec3 h = p - vec3(-.62, .86, 0); a = U(a, gold(min(max(abs(h.x) * 1.7 + abs(h.y) * .85 - .17, abs(h.z) * 1.6 + abs(h.x) + abs(h.y) * .7 - .16) * .5 - .02, min(ringY(h + vec3(0, .15, 0), .055, .035), ball(h + vec3(0, .22, 0), .06))))); a = U(a, gold(ball(p - vec3(-.62, -.96, 0), .075)));
  float x = p.x + .6; float sway = .13 * sin(x * 4.2 - .6) * smoothstep(0., .5, x); vec2 u = vec2(x, p.y - .22 + .07 * sin(x * 3.4) * x); float d = max(max(abs(u.y) - .47 + .15 * x, -x), .9 * (x - 1.46 + .6 * smoothstep(.32, 0., abs(u.y)) )); d = max(d, x - 1.5); M f = cloth(u, p.z - sway, d, vec3(.9, .13, .2)); f.c *= .82 + .3 * smoothstep(-.13, .13, sway); a = U(a, f);
  vec3 s = vec3(u - vec2(.45, 0), p.z - sway - .045); a = U(a, gold(star(s, .27, .1)));
  for (int i = ZI; i < 3; i++) a = U(a, gold(ringY(p - vec3(-.62, -.16 + .38 * float(i), 0), .06, .024))); vec3 t = p - vec3(-.55, .62, .08); return U(a, gold(min(tassel(t - vec3(-.02, -.62, .02)), cone(t, vec3(-.06, .02, -.05), vec3(-.02, -.58, .02), .018, .018))));`
    },
    leg_glory_chalice: {
        family: 'guild', defs: '#define PITCH .3\n#define YAW .2\n#define ZOOM 1.2',
        map: `float l = length(p.xz), an = atan(p.x, p.z); float y = p.y; float r = .62 * sqrt(clamp((y + .1) / .82, 0., 1.)) + .06 * smoothstep(.55, .75, y); float cup = max(l - r, max(y - .74, -.12 - y)); cup = max(cup, -max(l - r + .07, .02 - y)); float flute = smoothstep(.3, .0, y) * smoothstep(-.14, 0., y); M a = gold(cup * .62 - .012 - .014 * flute * abs(sin(an * 7.))); a = U(a, gold(ringY(p - vec3(0, .74, 0), .655, .04)));
  a.r = .2; float band = abs(y - .42) - .1; a.d -= .012 * smoothstep(.012, 0., abs(band) - .014) * step(.5, l);
  float n = mod(an + PI / 6., PI / 3.) - PI / 6.; float id = floor((an + PI / 6.) / (PI / 3.)); vec3 g = vec3(l * sin(n), y - .42, l * cos(n) - .535); a = U(a, gold(max(length(g.xy) - .115, abs(g.z) - .05) * .8)); a = U(a, jewel(ell(g - vec3(0, 0, .04), vec3(.088, .088, .07)), mod(id, 2.) == 0. ? vec3(1., .16, .26) : vec3(.3, .6, 1.)));
  M wine = lamp(max(l - r + .03, abs(y - .6) - .02), vec3(1., .5, .42)); wine.c = mix(vec3(1., .93, .7), vec3(1., .36, .4), smoothstep(0., .55, l + .05 * sin(an * 3. + l * 12.))); a = U(a, wine);
  a = U(a, gold(cone(p, vec3(0, -.1, 0), vec3(0, -.75, 0), .085, .075))); a = U(a, gold(ell(p + vec3(0, .36, 0), vec3(.2, .13, .2)) - .012 * sin(an * 10.))); a = U(a, jewel(ell(vec3(p.x, p.y + .36, p.z - .18), vec3(.07, .07, .05)), vec3(1., .16, .26))); a = U(a, gold(min(ringY(p + vec3(0, .16, 0), .1, .035), ringY(p + vec3(0, .56, 0), .09, .035))));
  float ft = -.98 + .3 * exp(-l * 5.) ; a = U(a, gold(max(max(y - ft, l - .5), -.99 - y) * .6 - .02 - .008 * abs(sin(an * 7.)))); a = U(a, gold(ringY(p + vec3(0, .96, 0), .5, .045)));
  vec3 h = vec3(abs(p.x), p.y, p.z); vec3 k = h - vec3(.64, .33, 0); float hd = length(k.xy) > .001 ? length(vec2(length(k.xy) - .29, k.z)) - .05 : .24; if (k.x < 0.) hd = min(length(k - vec3(0, .29, 0)), length(k + vec3(0, .29, 0))) - .05; a = U(a, gold(hd)); a = U(a, gold(cone(h, vec3(.64, .04, 0), vec3(.3, .02, 0), .05, .04))); return U(a, gold(ball(h - vec3(.95, .33, 0), .075)));`
    },
    leg_glory_crown: {
        family: 'guild', helpers: CLOTHES, defs: '#define YAW .22\n#define PITCH .1\n#define ZOOM 1.14',
        map: `M a = M(cone(p, vec3(0, -1.08, -.08), vec3(0, .7, -.08), .045, .045), WOOD, 0., .35, 0., 0.); a = U(a, gold(ball(p - vec3(0, -1.08, -.08), .075))); a = U(a, gold(cone(p, vec3(-.66, .56, 0), vec3(.66, .56, 0), .042, .042))); vec3 e = vec3(abs(p.x) - .72, p.y - .56, p.z); a = U(a, gold(ball(e, .085))); a = U(a, gold(tassel(e - vec3(-.0, -.12, 0))));
  float sway = .05 * sin(p.x * 6. + 1.) * smoothstep(.6, -.4, p.y) + .06 * sin(p.y * 4.); vec3 q = vec3(p.x, p.y, p.z - sway - .02); float d = max(max(abs(q.x) - .54, q.y - .53), -q.y - .82 + .5 * abs(abs(q.x) - .27) ); M f = cloth(q.xy, q.z, d, vec3(.86, .1, .18)); f.c *= .85 + 3. * (sway + .02); a = U(a, f);
  float sx = abs(q.x), sy = q.y + .06; float sd = max(sx - .32, sy - .32); sd = max(sd, length(vec2(sx + .16, max(-sy - .02, 0.))) - .48); M s = M(ext(sd, q.z - .05, .06, .035), vec3(.13, .3, .8), 0., .2, 0., 0.); float rim = smoothstep(.01, -.004, abs(sd + .035) - .03); s.d -= .02 * rim; gild(s, rim); a = U(a, s); a = U(a, gold(star(q - vec3(0, -.03, .12), .19, .09)));
  vec3 k = p - vec3(0, .79, -.04); float an = atan(k.x, k.z), l = length(k.xz); float zig = .13 + .12 * abs(mod(an + PI / 6., PI / 3.) - PI / 6.) * -1.9 + .12; float rr = .24 + .16 * k.y; M c = gold(max(abs(l - rr) - .026, max(-k.y - .09, k.y - zig)) * .6 - .008); a = U(a, c); a = U(a, gold(ringY(k + vec3(0, .08, 0), .235, .035))); a = U(a, satin(ell(k + vec3(0, .02, 0), vec3(.21, .15, .21)), vec3(.7, .06, .2))); float n = mod(an + PI / 6., PI / 3.) - PI / 6.; a = U(a, jewel(ball(vec3(l * sin(n), k.y - .245, l * cos(n) - .28), .042), vec3(.45, .75, 1.))); return U(a, jewel(ball(vec3(l * sin(n), k.y + .01, l * cos(n) - .262), .04), vec3(1., .2, .3)));`
    },
    leg_hourglass: {
        family: 'wayfinder', defs: '#define YAW .5\n#define PITCH .24',
        map: `float l = length(p.xz), an = atan(p.x, p.z); vec3 e = vec3(p.x, abs(p.y) - .86, p.z); M a = gold(drum(e, .07, .62, .04)); a = U(a, gold(drum(e - vec3(0, .1, 0), .045, .48, .035))); a = U(a, satin(drum(e + vec3(0, .075, 0), .03, .54, .02), vec3(.06, .5, .5))); a = U(a, gold(ringY(e + vec3(0, .02, 0), .63, .035 + .012 * sin(an * 24.)))); a = U(a, gold(ball(e - vec3(0, .17, 0), .09)));
  float n = mod(an, PI / 2.) - PI / 4.; vec3 c = vec3(l * sin(n), p.y, l * cos(n) - .52); float tw = atan(c.x, c.z); a = U(a, gold(max(length(c.xz) - .05 - .012 * sin(tw * 3. + p.y * 22.), abs(p.y) - .82) * .75)); a = U(a, jewel(ell(c, vec3(.085, .1, .085)), vec3(.15, .9, .8))); a = U(a, gold(min(ringY(c - vec3(0, .11, 0), .05, .028), ringY(c + vec3(0, .11, 0), .05, .028))));
  a = U(a, gold(ringY(p, .1, .04))); float y = p.y; float bulb = .4 * sqrt(clamp(1. - pow(abs(abs(y) - .42) / .42, 2.2), 0., 1.)); M s = M(max(l - min(bulb, .08 + max(y, 0.) * 1.1), max(y - .4 - .05 * sin(l * 9.), .03 - y)) * .7, vec3(1., .8, .35), 0., .7, .55, 0.); M s2 = s; s2.d = max(max(l - bulb, -y - .82), y + .42 + l * .75) * .7; s = U(s, s2); s.c *= .85 + .3 * vn(p * 40.); s = U(s, lamp(max(l - .02, max(y - .08, -y - .5)), vec3(1., .9, .55))); return U(a, s);`,
        glass: { tint: [0.6, 0.98, 0.94], map: `float l = length(p.xz); float y = abs(p.y); float r = .045 + .43 * sqrt(clamp(1. - pow(abs(y - .42) / .43, 2.2), 0., 1.)); return max(l - max(r, .06), y - .8) * .6;` }
    },
    leg_pathfinder: {
        family: 'wayfinder', defs: '#define YAW .3\n#define PITCH .72\n#define ZOOM 1.13',
        map: `float x = p.x; float fd = abs(mod(x + .3, .6) - .3); float base = .16 * (fd / .3) - .1; float y = p.y - base; float d = max(max(abs(x) - .9, abs(p.z) - .72), abs(y) - .035) * .8; vec2 u = p.xz; M a = matte(d - .008, PAPER); a.c *= .94 + .1 * vn(p * 5.); float land = vn(vec3(u * 2.3 + 4., 1.)) + .35 * vn(vec3(u * 6., 2.)); if (y > 0.) { ink(a, vec3(.62, .84, .46), smoothstep(.62, .66, land)); ink(a, vec3(.42, .78, .88), smoothstep(.5, .46, land)); float bd = abs(max(abs(x) - .82, abs(p.z) - .64)) - .014; gild(a, smoothstep(.008, -.004, bd)); float rv = abs(p.z - .12 * sin(x * 5.) - .28) - .035; ink(a, vec3(.28, .66, .95), smoothstep(.012, 0., rv)); }
  vec3 q = vec3(x, y, p.z); for (int i = ZI; i < 4; i++) { float f = float(i); vec3 c = q - vec3(-.62 + .19 * f - .02 * f * f, 0, -.36 + .13 * mod(f, 2.)); float h = .42 - .07 * f * step(1., f) + .04 * mod(f, 3.); float k = length(c.xz) + .03 * vn(c * 14.); M mt = matte((c.y - h + k * 1.75) * .45 , vec3(.5, .52, .62)); mt.d = max(mt.d, -c.y - .02); ink(mt, vec3(1.), smoothstep(h * .55, h * .62, c.y + .04 * sin(atan(c.x, c.z) * 5.))); a = U(a, mt); }
  for (int i = ZI; i < 6; i++) { float f = float(i); vec3 c = q - vec3(-.02 + .15 * mod(f, 3.) + .04 * f, 0, -.44 + .17 * floor(f / 3.)); a = U(a, matte(cone(c, vec3(0), vec3(0, .08, 0), .02, .02), WOOD)); a = U(a, satin(cone(c, vec3(0, .12, 0), vec3(0, .27, 0), .075, .012), mod(f, 2.) == 0. ? vec3(.18, .62, .34) : vec3(.3, .74, .38))); }
  for (int i = ZI; i < 9; i++) { float f = float(i); float s = f / 8.; vec3 c = q - vec3(-.7 + 1.24 * s, .03, .5 - .42 * s * s + .1 * sin(s * 7.)); a = U(a, M(ell(c, vec3(.05, .032, .034)), vec3(.95, .2, .22), 0., .35, 0., 0.)); }
  vec3 k = q - vec3(.68, .0, .04); a = U(a, gold(cone(k, vec3(0), vec3(0, .42, 0), .022, .018))); vec3 fl = k - vec3(.12, .34, 0); a = U(a, M(ext(max(abs(fl.y) - .1 + .35 * (fl.x + .1), abs(fl.x) - .13), fl.z - .02 * sin(fl.x * 14.), .022, .015), vec3(.95, .2, .24), 0., .4, 0., 0.)); a = U(a, gold(star((k - vec3(0, .48, 0)), .09, .05)));
  vec3 c = p - vec3(.52, .13, .52); c.yz *= R(-.25); a = U(a, gold(drum(c, .07, .3, .04))); M face = satin(drum(c - vec3(0, .055, 0), .03, .245, .01), vec3(1., .97, .88)); a = U(a, face); a = U(a, gold(ringY(c - vec3(0, .08, 0), .265, .035))); vec2 w = c.xz * R(.5); a = U(a, M(ext(abs(w.x) * 3. + abs(w.y) - .2, c.y - .11, .025, .01) * .35, w.y < 0. ? vec3(.95, .15, .2) : vec3(.05, .5, .5), 0., .2, 0., 0.)); return U(a, gold(ball(c - vec3(0, .13, 0), .035)));`
    },
    leg_quill: {
        family: 'story', defs: '#define YAW .2\n#define PITCH .16\n#define ZOOM 1.13',
        helpers: `vec3 bone(float t) { return vec3(-.2 + .5 * t + .42 * t * t, -.42 + 1.62 * t - .24 * t * t, .06 * sin(t * 3.)); }`,
        map: `vec3 q = p - vec3(-.22, -.62, 0); float an = atan(q.x, q.z), l = length(q.xz); float oc = l * cos(mod(an + PI / 8., PI / 4.) - PI / 8.); M a = jewel(smax(max(oc - .42, abs(q.y) - .3), oc * .75 + abs(q.y) * .75 - .44, .02), vec3(.42, .2, .9)); a = U(a, gold(ringY(q - vec3(0, -.3, 0), .37, .06))); a = U(a, gold(drum(q - vec3(0, .32, 0), .05, .27, .03))); a = U(a, gold(max(abs(length(q.xz) - .17) - .03, abs(q.y - .42) - .08))); a = U(a, gold(ringY(q - vec3(0, .5, 0), .18, .04))); a = U(a, lamp(drum(q - vec3(0, .43, 0), .02, .16, .01), vec3(.5, .3, 1.)));
  vec3 b = q - vec3(0, .02, .4); a = U(a, gold(star(b, .17, .1)));
  float t = clamp((p.y + .42) / 1.42, 0., 1.); for (int i = ZI; i < 4; i++) { vec3 c0 = bone(t); vec2 T0 = vec2(.5 + .84 * t, 1.62 - .48 * t); t = clamp(t + dot(p.xy - c0.xy, T0) / dot(T0, T0), 0., 1.); } vec3 c = bone(t); vec3 v = p - c; vec3 T = normalize(vec3(.5 + .84 * t, 1.62 - .48 * t, 0)); vec2 s = vec2(dot(v, vec3(T.y, -T.x, 0)), v.z); float side = sign(s.x); float w = .36 * pow(smoothstep(.2, .5, t), .7) * sqrt(clamp((1.02 - t) / .5, 0., 1.)) * (side < 0. ? 1.12 : .82); w = max(w, .001); float barb = t * 62. - abs(s.x) * 34.; float nick = .04 * smoothstep(.93, 1., sin(t * 19. + side * 1.4)) ; float d = max(abs(s.x) - w + nick, abs(s.y + .35 * s.x * s.x / .3 - .02) - .03 * (1. - .7 * abs(s.x) / max(w, .05)) - .0022 * sin(barb * 2.)); d = max(d, dot(v, T)); if (t < .2) d = length(v);
  M f = M(d * .5, mix(vec3(.55, .32, 1.), vec3(.98, .8, 1.), smoothstep(.15, 1., abs(s.x) / max(w, .05) * .45 + t * .62)), 0., .42, 0., 0.); f.c = mix(f.c, vec3(.45, .85, 1.), .5 * smoothstep(.75, 1., t)); f.c *= .96 + .05 * sin(barb * 2.); f.e = .1; a = U(a, f); return U(a, gold(ball(v, .034 - .022 * t) * .8));`
    },
    leg_mirror: {
        family: 'story', defs: '#define YAW .3\n#define PITCH .08\n#define ZOOM 1.24',
        map: `vec3 q = p - vec3(0, .13, 0); float o = length(q.xy * vec2(1.2, 1.)), an = atan(q.x, q.y); vec2 u = q.xy + vec2(0, .09); M a = M(ext(o - .6, q.z, .05, .03) * .75, mix(vec3(.36, .3, .92), vec3(.42, .86, 1.), smoothstep(-.6, .6, q.y + .25 * sin(q.x * 5. + 1.))), 0., .1, .22, 0.);
  ink(a, vec3(.93, .97, 1.), .75 * smoothstep(.02, .0, abs(q.x * .8 - q.y * .55 + .47) - .035)); float hd = length(u * vec2(.94, 1.)) - .29; float ear = max(abs(u.x + .19) - (.47 - u.y) * .5, .05 - u.y); float top = .33 + .13 * abs(mod(u.x, .11) - .055) / .055; float crown = max(max(u.y - top, .2 - u.y), max(-u.x, u.x - .23));
  float left = smoothstep(.006, -.006, u.x); ink(a, vec3(.98, .5, .16), smoothstep(.008, -.008, ear)); ink(a, mix(vec3(.9, .62, .44), vec3(1., .56, .2), left), smoothstep(.008, -.008, hd)); ink(a, vec3(1., .95, .86), left * smoothstep(.012, -.008, max(hd, length(u + vec2(.1, .22)) - .19))); gild(a, smoothstep(.008, -.008, crown)); ink(a, vec3(.1, .05, .18), smoothstep(.008, -.008, length((vec2(abs(u.x) - .115, u.y - .03)) * vec2(1.25, 1.)) - .045)); ink(a, vec3(.35, .1, .16), smoothstep(.008, -.006, max(abs(length(u - vec2(0, -.05)) - .09) - .012, u.y + .09)));
  a = U(a, gold((length(vec2(o - .655, q.z)) - .078 - .02 * cos(an * 22.)) * .6)); a = U(a, jewel(length(vec2(o - .59, q.z - .055)) * .8 - .016, vec3(.62, .3, 1.)));
  a = U(a, gold(star(q - vec3(0, .76, .07), .22, .12))); a = U(a, jewel(ball(q - vec3(0, .76, .2), .06), vec3(1., .3, .45)));
  for (int i = ZI; i < 2; i++) { float s = i == 0 ? 1. : -1.; vec3 c = q - vec3(.555 * s, .02, .06); a = U(a, gold(ball(c, .1))); a = U(a, jewel(ball(c - vec3(0, 0, .055), .068), i == 0 ? vec3(.15, .75, 1.) : vec3(.3, .9, .45))); }
  a = U(a, gold(cone(q, vec3(0, -.68, 0), vec3(0, -.8, 0), .13, .07))); a = U(a, satin(cone(q, vec3(0, -.8, 0), vec3(0, -1.08, 0), .062, .072), vec3(.42, .2, .85))); a = U(a, gold(ringY(q - vec3(0, -.84, 0), .065, .03))); a = U(a, gold(ringY(q - vec3(0, -1.08, 0), .07, .034))); return U(a, gold(ball(q - vec3(0, -1.16, 0), .085)));`
    },
    leg_protagonist: {
        family: 'story', defs: '#define YAW .34\n#define PITCH .06',
        map: `vec3 q = p - vec3(0, .06, 0); float x = abs(q.x); float curve = .55 * q.x * q.x + .16 * q.y * q.y; float z = q.z + curve - .28; float d = length(vec2(x * 1.02, max(-q.y, 0.) * .86 + max(q.y - .12, 0.) * 1.3 )) - .74; d = smax(d, x * .62 - q.y * .5 - .62, .2); vec2 e = vec2(x - .31, q.y - .14 - .22 * (x - .3)); float eye = length(e * vec2(1., 1.5)) - .2; eye = smax(eye, -e.y - .085, .04); float sm = abs(length(vec2(q.x, q.y - .02)) - .43) - .045 * smoothstep(.36, .0, x); sm = max(max(sm, q.y + .22), x - .33);
  float brow = smoothstep(.09, .0, abs(eye - .075) - .015) * smoothstep(-.02, .1, e.y); float nose = .17 * smoothstep(.13, .0, x) * smoothstep(-.22, -.08, q.y) * smoothstep(.34, .05, q.y); float cheek = .07 * exp(-20. * dot(vec2(x - .36, q.y + .2), vec2(x - .36, q.y + .2))); float h = .055 + nose + cheek + .045 * brow; float m0 = smax(smax(d, -eye, .03), -sm, .03); M a = gold(max(m0, max(z - h, -z - .05)) * .55 - .012);
  float half0 = smoothstep(-.012, .012, q.x + .03 * sin(q.y * 7.)); a.c = mix(a.c, vec3(.5, .26, .95), half0); a.m = 1. - half0; a.r = mix(.2, .18, half0); float rim = smoothstep(.012, -.004, min(abs(d + .03) - .03, min(abs(eye - .02) - .026, abs(sm - .012) - .022))); gild(a, rim); a.d -= .012 * rim; float seam = smoothstep(.02, .008, abs(q.x + .03 * sin(q.y * 7.))); gild(a, seam); a.d -= .008 * seam; float sw = abs(length(vec2(x - .47, q.y + .16)) - .09) - .012; gild(a, smoothstep(.008, -.004, sw) * half0);
  vec3 s = q - vec3(0, .6, .26); a = U(a, gold(star(s, .23, .1))); a = U(a, jewel(ell(s - vec3(0, 0, .09), vec3(.07, .07, .05)), vec3(.85, .4, 1.)));
  for (int i = ZI; i < 4; i++) { float f = float(i); float sd = f < 2. ? -1. : 1.; float k = mod(f, 2.); vec3 r = vec3(p.x * sd - .74, p.y - .2, p.z + .14); float len = 1.02 - .22 * k; float c = .1 + .12 * k + .11 * sin(r.y * 6. + k * 2.) - .16 * r.y * k; float rd = max(abs(r.x - c * smoothstep(.05, -.25, r.y)) - .065, max(r.y, -r.y - len + .7 * abs(r.x - c))); a = U(a, M(ext(rd, r.z - .07 * sin(r.y * 7. + k), .02, .015) * .55, mix(vec3(.62, .36, 1.), vec3(.98, .5, .85), k), 0., .35, 0., 0.)); } return a;`
    },
    leg_kindness: {
        family: 'heart', defs: '#define YAW .34\n#define PITCH .14',
        map: `vec3 q = p - vec3(0, -.24, 0); float d = heartD(q.xy, 1.1) - .05; M a = gold(puff(d, q.z, .3, .42) - .02); a.d = min(a.d, length(vec2(d + .03, q.z)) - .055); float d2 = heartD(q.xy - vec2(0, .02), .96); a = U(a, gold(length(vec2(d2, q.z - .25)) - .035)); vec3 g = q - vec3(0, .02, .17); a = U(a, jewel(puff(d2 + .02, g.z, .27, .34), vec3(1., .24, .46)));
  float an = atan(q.y, q.x); vec2 bq = q.xy; float bead = abs(fract(an * 5.5) - .5); a.d -= .0; float s = heartD(q.xy - vec2(0, .04), .3); a = U(a, gold(puff(s, q.z - .42, .08, .16)));
  a = U(a, gold(box(q - vec3(.0, .47, .05), vec3(.07, .09, .1), .05))); vec3 r = p - vec3(0, .42, 0); a = U(a, gold(ringZ(r, .12, .035)));
  for (int i = ZI; i < 18; i++) { float f = float(i); float sd = mod(f, 2.) * 2. - 1.; float k = floor(f / 2.); float t = (k + .6) / 9.; vec3 c = vec3(sd * (.1 + .74 * t), .54 + .5 * pow(t, .8) - .12 * sin(t * PI), -.02 - .12 * t); vec3 w = p - c; w.xy *= R(sd * (.75 - .35 * t)); if (mod(k, 2.) < .5) w.xz *= R(1.3); float L = length(vec2(length(vec2(w.x - clamp(w.x, -.03, .03), w.y)) - .045, w.z)) - .02; a = U(a, gold(L)); } return a;`
    },
    leg_compassion: {
        family: 'heart', defs: '#define YAW .24\n#define PITCH .08\n#define ZOOM 1.2',
        map: `vec3 q = p - vec3(0, -.06, 0); float l = length(q.xy); M a = gold(ext(l - .6, q.z, .1, .05)); a = U(a, gold(length(vec2(l - .58, q.z)) - .1)); float an = atan(q.x, q.y); float n = mod(an, PI / 12.) - PI / 24.; a = U(a, lamp(ball(vec3(l * sin(n), l * cos(n) - .585, q.z - .095), .026), vec3(1., .92, .75))); M in0 = satin(ext(l - .49, q.z - .06, .055, .02), vec3(1., .88, .86)); float ray = abs(mod(an, PI / 8.) - PI / 16.) * l; gild(in0, smoothstep(.016, .008, ray) * smoothstep(.3, .34, l)); a = U(a, in0);
  float d = heartD(q.xy - vec2(0, .0), .7); vec3 g = q - vec3(0, 0, .14); a = U(a, gold(length(vec2(d, g.z)) - .035)); a = U(a, jewel(puff(d + .01, g.z, .2, .26), vec3(1., .2, .4)));
  for (int i = ZI; i < 12; i++) { float f = float(i); float row = floor(f / 6.); float k = mod(f, 6.); vec3 w = vec3(abs(p.x) - .5, p.y + .08, p.z + .06 + .05 * row); float t = k / 5.; float ang = mix(1.18, -.38, t) + .06 * row; vec2 dir = vec2(cos(ang), sin(ang)); float L = mix(.78, .4, t) * (1. - .28 * row); vec2 o = vec2(0, .14 - .07 * k); vec2 v = w.xy - o; float y = dot(v, dir), x = dot(v, vec2(-dir.y, dir.x)) + .16 * y * y; float wd = .105 * sqrt(clamp(1. - pow(abs(y / L * 2. - 1.05), 3.), 0., 1.)); vec3 u = vec3(x, y - L * .5, w.z + .035 * k - .09 * row - .12 * y); float fd = ell(u, vec3(.105, L * .54, .045)); M e = M((fd - .0012 * sin(y * 70. - abs(x) * 60.)) * .7, mix(vec3(1., .97, .95), vec3(1., .7, .78), smoothstep(.25, 1., y / L) * .75), 0., .45, .06, 0.); a = U(a, e); }
  vec3 h = p - vec3(0, .68, 0); return U(a, gold(ringZ(h, .1, .035)));`
    },
    leg_clarity: {
        family: 'retired', defs: '#define YAW .3\n#define PITCH .14',
        map: `M a = jewel(shard(p, vec3(0, -.72, 0), vec3(.04, 1.02, 0), .34), vec3(.5, .8, 1.)); a = U(a, jewel(shard(p, vec3(.12, -.72, .1), vec3(.62, .32, .16), .2), vec3(.45, .95, .95))); a = U(a, jewel(shard(p, vec3(-.12, -.72, .1), vec3(-.6, .48, .1), .22), vec3(.66, .7, 1.))); a = U(a, jewel(shard(p, vec3(.05, -.72, .25), vec3(.24, -.02, .62), .15), vec3(.75, .92, 1.))); a = U(a, jewel(shard(p, vec3(-.1, -.72, .25), vec3(-.3, -.12, .56), .13), vec3(.5, .95, .9)));
  float an = atan(p.x, p.z); float l = length(p.xz); a = U(a, gold(ringY(p + vec3(0, .7, 0), .5, .075))); a = U(a, gold(drum(p + vec3(0, .86, 0), .1, .44 - .1 * p.y - .09, .04))); a = U(a, gold(drum(p + vec3(0, .99, 0), .045, .56, .035))); float n = mod(an + PI / 8., PI / 4.) - PI / 8.; vec3 c = vec3(l * sin(n), p.y + .62, l * cos(n) - .53); a = U(a, gold(cone(c, vec3(0, -.1, 0), vec3(0, .12, -.04), .055, .03))); return U(a, jewel(ball(vec3(c.x, p.y + .84, l * cos(n) - .52), .05), vec3(.3, .6, 1.)));`
    },
    leg_luck: {
        family: 'retired', defs: '#define YAW .25\n#define PITCH .16',
        map: `vec3 q = p + vec3(0, .32, 0); float l = length(p.xz); float w = .035 * sin(p.x * 7. + 1.); M a = M(max(ball(q, .56), p.y + .18 - w), vec3(.18, .85, .42), 0., .15, .35, .6); a.c = mix(vec3(.75, 1., .4), vec3(.08, .68, .42), smoothstep(-.1, -.85, p.y)); for (int i = ZI; i < 7; i++) { float f = float(i); a = U(a, lamp(ball(p - vec3(.36 * sin(f * 2.4), -.1 + .16 * h1(f) , .3 * cos(f * 2.4)), .03 + .02 * h1(f + 3.)), vec3(.9, 1., .65))); }
  vec3 c = p - vec3(0, -.3, .64); float cl = cloverD(c.xy, .32); a = U(a, gold(ext(cl - .035, c.z, .035, .025))); a = U(a, jewel(puff(cl, c.z - .02, .08, .08), vec3(.1, .8, .36))); a = U(a, gold(ball(c - vec3(0, 0, .075), .045)));
  a = U(a, gold(ringY(p - vec3(0, .34, 0), .22, .05))); a = U(a, gold(ringY(p - vec3(0, .66, 0), .24, .045))); a = U(a, matte(cone(p, vec3(0, .68, 0), vec3(0, .86, 0), .15, .17) , vec3(.78, .55, .34) * (.85 + .3 * vn(p * 16.)))); a = U(a, gold(ringY(p + vec3(0, .92, 0), .34, .07))); vec3 t = p - vec3(.24, .32, .1); return U(a, gold(min(cone(t, vec3(0), vec3(.14, -.18, .1), .018, .018), tassel(t - vec3(.14, -.2, .1)))));`,
        glass: { tint: [0.72, 1, 0.84], map: `float b = ball(p + vec3(0, .32, 0), .64); float n = max(length(p.xz) - .19 , max(-p.y, p.y - .68)); return smin(b, n, .16) * .8;` }
    },
    leg_banner: {
        family: 'retired', helpers: CLOTHES, defs: '#define YAW .1\n#define PITCH .1\n#define ZOOM 1.16',
        map: `p.y -= .0; vec3 o = p; p.xy *= R(-.2); vec3 q = p - vec3(0, .42, 0); float t = clamp((q.x + .95) / 1.9, 0., 1.); float r = .045 + .03 * t + .3 * pow(smoothstep(.62, 1., t), 2.2); float l = length(q.yz); float d = max(l - r, abs(q.x) - .95); d = max(d, -max(l - r + .035, .55 - q.x)); M a = gold(d * .6 - .01); a = U(a, gold(length(vec2(q.x - .95, l - .375)) - .035)); a = U(a, gold(length(vec2(q.x + .95, l - .07)) - .04)); for (int i = ZI; i < 4; i++) a = U(a, gold(length(vec2(q.x + .62 - .37 * float(i), l - .06)) - .035)); a = U(a, jewel(ball(q - vec3(.49, 0, .1), .07), vec3(.35, .65, 1.)));
  float sway = .06 * sin(p.x * 7.) * smoothstep(.4, -.4, p.y); vec3 k = vec3(p.x + .1, p.y, p.z - sway); float c = max(max(abs(k.x) - .42, k.y - .34), -k.y - .74 + .55 * abs(k.x)); M f = cloth(k.xy, k.z, c, vec3(.2, .42, .92)); f.c *= .88 + 2. * sway; a = U(a, f); a = U(a, gold(star(k - vec3(0, -.08, .045), .24, .1))); for (int i = ZI; i < 3; i++) a = U(a, gold(length(vec2(length(vec2(k.y - .39, p.z)) - .085, k.x + .32 - .32 * float(i))) - .024)); a = U(a, gold(tassel(p - vec3(-.1, -.76, .0)))); return a;`
    },
    leg_catalyst: {
        family: 'retired', defs: '#define YAW .3\n#define PITCH .12\n#define ZOOM 1.14',
        map: `vec3 q = p - vec3(0, .2, 0); vec3 s = q; s.xy *= R(.16); M a = M(star(s, .56, .3), vec3(1., .8, .3), 0., .12, .16, .35); a = U(a, jewel(ell(s - vec3(0, 0, .24), vec3(.12, .12, .09)), vec3(.45, .8, 1.)));
  for (int i = ZI; i < 2; i++) { vec3 r = q; float sd = i == 0 ? 1. : -1.; r.xy *= R(sd * .5); r.yz *= R(1.2); float l = length(r.xy); a = U(a, gold(length(max(abs(vec2(l - .8, r.z)) - vec2(.012, .035), 0.)) - .018)); float an = i == 0 ? .5 : 2.5; a = U(a, jewel(ball(r - .8 * vec3(cos(an), -sin(an), 0), .1), i == 0 ? vec3(.35, .7, 1.) : vec3(.72, .5, 1.))); }
  for (int i = ZI; i < 5; i++) { float f = float(i); a = U(a, gold(star(q - vec3(-.62 + .3 * f, .62 - .1 * mod(f * 2., 5.) + (f == 2. ? .2 : 0.), -.3), .07 + .02 * mod(f, 2.), .04))); }
  a = U(a, gold(cone(p, vec3(0, -.34, -.05), vec3(0, -.8, 0), .045, .07))); a = U(a, gold(ell(p + vec3(0, .62, 0), vec3(.13, .07, .13)))); a = U(a, satin(drum(p + vec3(0, .84, 0), .07, .3, .04), vec3(.2, .36, .8))); a = U(a, gold(ringY(p + vec3(0, .77, 0), .29, .03))); return U(a, gold(drum(p + vec3(0, .95, 0), .05, .44, .04)));`
    }
};
