// Gemshell, the crystal tortoise: slow, smiling, with a mountain of gems on its back.
export default {
    fur: 0, eye: 0, frame: [1.5, 1.95, 2.4, 2.8, 3.25], cx: [-0.04, -0.08, -0.1, -0.12, -0.14],
    look: { hs: [0.47, 0.44, 0.42, 0.41, 0.4], neck: [-0.12, -0.04, 0.04, 0.1, 0.16], bl: [0.26, 0.4, 0.52, 0.6, 0.68], lg: [0.05, 0.1, 0.14, 0.17, 0.2], bw: [1, 1.12, 1.24, 1.34, 1.44], sh: [0.4, 0.52, 0.64, 0.73, 0.82], cs: [0.12, 0.24, 0.42, 0.56, 0.78], ey: [1.2, 1.12, 1.05, 1, 0.98] },
    glsl: `
vec3 EARRING;
vec3 pose(vec3 q) { q.xy *= R(.06); q.yz *= R(-.04); return q; }
void rig() { quadRig(); H = vec3(0, lg + .3 * th + .12 + neck + .35 * hs, .34 + .28 * bw * .5 + .5 * hs); NECK = mix(vec3(0, lg + .3 * th, .3), H, .35); NR = .2 * bw; EARRING = vec3(-.92, -.1, .0); }
M head(vec3 q, float t) { q = pose(q); vec3 a = vec3(abs(q.x), q.yz); M m = sm(ell(q, vec3(.96, .88, .92)), MAIN, .45); m = SU(m, sm(ell(a - vec3(.42, -.3, .36), vec3(.46, .38, .48)), MAIN, .45), .25); m = SU(m, sm(ell(q - vec3(0, -.24, .8), vec3(.42, .28, .26)), MAIN, .45), .16); dye(m, BEL, smoothstep(-.32, -.46, q.y) * step(0., q.z)); float w = a.x; ink(m, INK * 2., smoothstep(.024, .008, abs(q.y + .38 - .42 * w * w)) * step(.5, q.z) * smoothstep(.56, .5, w) * .9); ink(m, INK, smoothstep(.035, .02, length(a - vec3(.1, -.12, 1.04)))); ink(m, PINK, .42 * smoothstep(.24, .04, length(a - vec3(.68, -.22, .56)))); dye(m, SEC, .7 * smoothstep(.3, .24, dots(q * 3.2 + 4.)) * smoothstep(.3, .5, q.y));
  if (uVar == 1) { m = U(m, ice(q, vec3(0, .74, .2), vec3(0, 1.16 + .12 * form, .1), .13)); m = U(m, ice(a, vec3(.18, .7, .12), vec3(.32, .98 + .06 * form, .02), .09)); }
  if (uVar == 2) { vec3 b = vec3(0, .8, .1); m = U(m, fx(min(leaf(q, b, b + vec3(.4, .3, .05), .13, vec3(0, .5, 1)), leaf(q, b, b + vec3(-.38, .34, .08), .13, vec3(0, .5, 1))), vec3(.2, .48, .12), 0., .3)); } 
  if (form > 3.5) for (int i = ZI; i < 2; i++) { float f = float(i); m = U(m, ice(a, vec3(.62 + .16 * f, .42 - .34 * f, -.15), vec3(.98 + .24 * f, .82 - .38 * f, -.42), .1)); }
  return m; }
M tail(vec3 p) { float by = lg + .2 * th; vec2 b = bend(p, vec3(0, by, -bl - .25 * bw), vec3(0, by - .06, -bl - .4 * bw), vec3(-.05, by + .12, -bl - .5 * bw), .1 * bw, .015); return sm(b.x, MAIN, .45); }
M torso(vec3 p) { vec3 a = vec3(abs(p.x), p.yz); float by = lg + .3 * th; vec3 c = vec3(0, by - .02, -bl * .42); vec3 r = vec3(.42 * bw, sh * .8, bl * .62 + .3 * bw); M m = sm(cone(p, c + vec3(0, 0, .2), H - vec3(0, .15 * hs, .2 * hs), .22 * bw, .4 * hs), MAIN, .45); m = SU(m, sm(ell(p - c + vec3(0, .06, 0), vec3(r.x * .92, .2, r.z * .92)), BEL, .4), .03);
  vec3 q = p - c; float dome = max(ell(q, r), -q.y - .01); float rim = length(vec2((length(q.xz / r.xz) - 1.) * min(r.x, r.z), q.y)) - .062 * bw * .8; M s = sm(dome, SEC, .75);
  vec3 n = normalize(q / r); vec2 u = n.xz / (1. + n.y) * 3.1; vec2 k = vec2(1., 1.732); vec2 h1 = mod(u, k) - k * .5, h2 = mod(u - k * .5, k) - k * .5; vec2 g = dot(h1, h1) < dot(h2, h2) ? h1 : h2; vec2 ab = abs(g); float hex = max(dot(ab, normalize(k)), ab.x); float edge = smoothstep(.41, .47, hex); s.d += .022 * edge * bw; s.w = mix(SEC, SEC * .5, edge); dye(s, ACC, .5 * smoothstep(.26, .22, hex)); m = SU(m, s, .01); m = SU(m, sm(rim * .8, mix(SEC, BEL, .55), .5), .02);
  if (uVar == 2) { float ms = smoothstep(.5, .62, vn(p * 6.) + .55 * (n.y - .55)); vec3 grn = mix(vec3(.13, .33, .07), vec3(.32, .55, .15), vn(p * 24.)); ink(m, grn, ms * step(.0, q.y)); m.d -= .02 * ms * step(0., q.y); }
  float N = form < 1.5 ? 1. : form < 2.5 ? 3. : form < 3.5 ? 5. : 7.; for (float i = ZF; i < N; i++) { float f = i == 0. ? 0. : 1.; float an = i * 1.047 * (N < 4. ? 2. : N < 6. ? 1.5 : 1.) + .5; vec3 d = normalize(vec3(f * .62 * cos(an), 1., f * .62 * sin(an))); vec3 b = c + r * d / length(d) * .92; float L = cs * (i == 0. ? 1. : .62 + .14 * sin(i * 2.4)); m = U(m, ice(p, b, b + d * L + vec3(0, .04, 0), .06 + .11 * cs * (i == 0. ? 1. : .7))); m = U(m, ice(p, b + vec3(.05, -.02, .04), b + (d + vec3(.45, -.2, .35)) * L * .55, .04 + .06 * cs)); }
  if (uVar == 2 && form > 1.5) m = U(m, bloom(p, c + r * normalize(vec3(-.6, .75, .45)), normalize(vec3(-.6, .7, .6)), .1, ACC)); return m; }
M leg(vec3 p, float s, float f) { p.x *= s; float by = lg + .3 * th; LEGY = by - .08; float z = f > .5 ? .2 : -bl - .1; vec3 hip = vec3(.3 * bw, by - .08, z), ft = vec3(.36 * bw, .09, z + .04); M m = sm(cone(p, hip, ft, .13 * bw, .105 * bw), MAIN, .45); dye(m, SEC, .6 * smoothstep(.3, .24, dots(p * 11.))); for (int i = ZI; i < 3; i++) { float t = float(i) - 1.; m = SU(m, sm(ell(p - ft - vec3(.075 * t * bw, -.05, .085 * bw), vec3(.036, .04, .036)), BEL, .7), .01); } m.d = max(m.d, -p.y); return m; }
M wing(vec3 p, float s) { return mk(1e3, MAIN); }
M extra(int id, vec3 p) { return mk(1e3, MAIN); }`
};
