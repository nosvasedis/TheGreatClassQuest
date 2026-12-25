// tools/sky-art/volume.mjs — grows a cloud as a real volume on the graphics card and records how light
// falls on it. Shared by render.mjs (the clouds of the sky) and tools/award-art/render.mjs (the heroes' clouds).
// window.cloud(recipe, width) in the opened page answers { data: PNG in base64, w, h }: red = first sun,
// green = second sun, blue = open sky, alpha = the cloud.

const NOISE = `
uint hs(uvec3 v){ v = v*1664525u+1013904223u; v.x+=v.y*v.z; v.y+=v.z*v.x; v.z+=v.x*v.y; v^=v>>16u; v.x+=v.y*v.z; return v.x; }
float h1(ivec3 p){ return float(hs(uvec3(p+4096)))/4294967295.; }
vec3 h3(ivec3 p){ return vec3(h1(p),h1(p+17),h1(p+59)); }
float vn(vec3 p){ ivec3 i=ivec3(floor(p)); vec3 f=fract(p); f=f*f*(3.-2.*f);
  return mix(mix(mix(h1(i),h1(i+ivec3(1,0,0)),f.x),mix(h1(i+ivec3(0,1,0)),h1(i+ivec3(1,1,0)),f.x),f.y),mix(mix(h1(i+ivec3(0,0,1)),h1(i+ivec3(1,0,1)),f.x),mix(h1(i+ivec3(0,1,1)),h1(i+ivec3(1,1,1)),f.x),f.y),f.z); }
float fbm(vec3 p){ float a=.5,s=0.; for(int i=0;i<5;i++){ s+=a*vn(p); p=p*2.03+7.1; a*=.5; } return s; }
float worley(vec3 p){ ivec3 i=ivec3(floor(p)); vec3 f=fract(p); float d=9.; for(int z=-1;z<=1;z++)for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){ ivec3 g=ivec3(x,y,z); vec3 r=vec3(g)+h3(i+g)-f; d=min(d,dot(r,r)); } return sqrt(d); }
float billow(vec3 p){ return (1.-worley(p))*.58+(1.-worley(p*2.1+3.))*.28+(1.-worley(p*4.3+9.))*.14; }`;

const GROW = `#version 300 es
precision highp float; precision highp int; out vec4 o;
uniform vec3 uBox, uRes; uniform float uZ, uSeed, uSoft, uGrain, uTorn, uWisp, uBend; uniform int uN; uniform vec4 uP[160]; uniform vec4 uSlab; uniform float uRound, uPearl;
${NOISE}
void main(){
  vec3 p = vec3(gl_FragCoord.xy/uRes.xy, uZ)*uBox; p.z -= uBox.z*.5; vec3 q = p + uSeed*3.1;
  if (uWisp>.5) {
    float x = p.x/uBox.x; float y = p.y - .5 - uBend*((x-.5)*.55 + (x-.5)*(x-.5)*.9 - .1) - .2*(vn(vec3(p.x*1.1,1.,uSeed))-.5);
    vec3 s = vec3(p.x*.8 + p.y*2.2, y*9., p.z*2.) + uSeed; s.y += 2.4*fbm(vec3(p.x*1.1,p.y*1.4,uSeed));
    float f = fbm(s)*.62 + fbm(s*vec3(2.6,3.,1.)+5.)*.38;
    float env = smoothstep(.02,.24,x)*smoothstep(.98,.7,x)*exp(-y*y*mix(60.,9.,smoothstep(.0,1.,x)));
    float d = smoothstep(.36,.8,f + env*.26 - .1)*env; o = vec4(d*.62*smoothstep(.3,.0,abs(p.z))); return;
  }
  vec3 w = p + (vec3(fbm(q*2.6),fbm(q*2.6+31.),fbm(q*2.6+57.))-.48)*mix(mix(.16,.34,uTorn),.03,uPearl);
  float d = 9.; for (int i=0;i<uN;i++){ vec3 e=w-uP[i].xyz; e.z*=.82; float s=length(e)-uP[i].w; float k=mix(.035,.009,uPearl); float h=clamp(.5+.5*(d-s)/k,0.,1.); d=mix(d,s,h)-k*h*(1.-h); }
  if (uPearl>.5) {
    /* An Award Stars cloud: the drawn outline as a soft pillow, with a calm heart where the words lie. */
    vec3 b = p - vec3(uSlab.xy,0.); vec2 r2 = abs(b.xy)-uSlab.zw+uRound; float flat2 = length(max(r2,0.))+min(max(r2.x,r2.y),0.)-uRound;
    vec2 e = vec2(max(flat2+.07,0.), abs(b.z)); float pillow = length(e)-.085; float k=.02; float h=clamp(.5+.5*(d-pillow)/k,0.,1.); d=mix(d,pillow,h)-k*h*(1.-h);
    float calm = 1.-smoothstep(.55,1.05,length((p.xy-vec2(uBox.x*.5,.47))/vec2(.36,.3)));
    float live = mix(1.,.12,calm);
    d -= (billow(q*11.)-.42)*.026*live; d -= (billow(q*24.+4.)-.42)*.01*live; d += (fbm(q*30.)-.47)*.012*live;
    o = vec4(smoothstep(.012,-.02,d)); return;
  }
  float up = smoothstep(.02,.4,p.y);
  float g = uGrain;
  d -= (billow(q*4.6*g)-.42)*mix(.1,.17,up)/g*(1.-uSoft*.35);
  d -= (billow(q*11.*g+4.)-.42)*mix(.02,.05,up)/g;
  d += (fbm(q*15.*g)-.47)*mix(.055,.03,up);
  if (uTorn>.5) { d += (fbm(q*vec3(2.6,5.5,4.))-.45)*.5; }
  else { float base = .08 + (fbm(vec3(p.x*3.4,uSeed,p.z*3.))-.5)*.13; float b = base-p.y+(fbm(q*9.)-.5)*.07; d = max(d,b); }
  float edge = mix(mix(.022,.05,uSoft),.12,uTorn); edge = mix(edge*1.8,edge,up);
  o = vec4(smoothstep(edge,-edge*1.6,d)*mix(1.,.6,uTorn));
}`;

const SHINE = `#version 300 es
precision highp float; precision highp sampler3D; out vec4 o;
uniform sampler3D uD; uniform vec3 uBox; uniform vec2 uRes; uniform float uK; uniform vec3 uSunA, uSunB; uniform float uTilt;
float den(vec3 p){ vec3 t=vec3(p.xy,p.z+uBox.z*.5)/uBox; if(any(lessThan(t,vec3(0)))||any(greaterThan(t,vec3(1)))) return 0.; return texture(uD,t).r; }
float tau(vec3 p, vec3 l, float far, int n){ float s=0., t=0.; for(int i=0;i<n;i++){ float a=far*pow(float(i+1)/float(n),1.7); s+=den(p+l*(t+a)*.5)*(a-t); t=a; } return s*uK; }
/* Light that bounces inside: a sharp first pass and two that reach deeper and softer. */
float lit(float x){ return .5*exp(-x)+.32*exp(-x*.26)+.18*exp(-x*.07); }
void main(){
  vec2 uv=gl_FragCoord.xy/uRes; vec3 rd=normalize(vec3(0,uTilt,-1)); vec3 ro=vec3(uv*uBox.xy,uBox.z*.5); ro.y-=uTilt*uBox.z*.5;
  float T=1.; vec3 L=vec3(0); const int N=180; float ds=uBox.z/float(N); float j=fract(sin(dot(gl_FragCoord.xy,vec2(12.98,78.2)))*43758.5);
  vec3 kr=normalize(uSunA), kl=normalize(uSunB);
  for(int i=0;i<N;i++){ vec3 p=ro+rd*(float(i)+j)*ds; float d=den(p); if(d<.004) continue;
    float a=1.-exp(-d*uK*ds);
    float s=.5*exp(-tau(p,vec3(0,1,0),.7,10)*.3)+.3*exp(-tau(p,normalize(vec3(.5,.5,.7)),.4,7)*.4)+.2*exp(-tau(p,normalize(vec3(-.5,.5,.7)),.4,7)*.4);
    L+=T*a*vec3(lit(tau(p,kr,1.1,18)),lit(tau(p,kl,1.1,18)),s); T*=1.-a; if(T<.004) break; }
  float A=1.-T; vec2 e=min(uv,1.-uv)*uRes/uRes.y; A*=smoothstep(0.,.03,min(e.x,e.y)); o=vec4(A>0.?L/max(1.-T,1e-4):vec3(0),A);
}`;

export async function openSculptor(chromium) {
const browser = await chromium.launch({ channel: 'chromium', args: ['--use-angle=vulkan', '--ignore-gpu-blocklist', '--enable-gpu', '--disable-gpu-watchdog'] });
const page = await browser.newPage();
await page.evaluate(({ GROW, SHINE }) => {
    const c = new OffscreenCanvas(8, 8); const gl = c.getContext('webgl2');
    gl.getExtension('EXT_color_buffer_float');
    const build = (fs) => { const p = gl.createProgram(); for (const [t, s] of [[gl.VERTEX_SHADER, '#version 300 es\nvoid main(){ vec2 a=vec2((gl_VertexID<<1)&2,gl_VertexID&2); gl_Position=vec4(a*2.-1.,0,1);}'], [gl.FRAGMENT_SHADER, fs]]) { const sh = gl.createShader(t); gl.shaderSource(sh, s); gl.compileShader(sh); if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(sh)); gl.attachShader(p, sh); } gl.linkProgram(p); return p; };
    const grow = build(GROW); const shine = build(SHINE); const at = (p, k) => gl.getUniformLocation(p, k);
    window.cloud = ({ w, p, seed, soft, grain, torn, wisp, bend, slab = null, round = 0, sunA = [0.62, 0.74, 0.5], sunB = [-0.62, 0.74, 0.5], tilt = 0.1, depth: D = 1.3, thick }, width) => {
        const N = slab ? 420 : 224; const res = [Math.min(720, Math.round(N * w)), N, slab ? 180 : 200];
        const tex = gl.createTexture(); gl.bindTexture(gl.TEXTURE_3D, tex); gl.texStorage3D(gl.TEXTURE_3D, 1, gl.R16F, ...res);
        for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_R, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_3D, k, v);
        const fb = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, fb); gl.useProgram(grow); gl.viewport(0, 0, res[0], res[1]);
        gl.uniform3f(at(grow, 'uBox'), w, 1, D); gl.uniform3f(at(grow, 'uRes'), ...res);
        for (const [k, v] of Object.entries({ uSeed: seed, uSoft: soft, uGrain: grain, uTorn: torn, uWisp: wisp, uBend: bend })) gl.uniform1f(at(grow, k), v);
        if (p.length > 160) throw new Error(`too many heads: ${p.length}`);
        gl.uniform1f(at(grow, 'uPearl'), slab ? 1 : 0); gl.uniform4f(at(grow, 'uSlab'), ...(slab || [0, 0, 0, 0])); gl.uniform1f(at(grow, 'uRound'), round);
        gl.uniform1i(at(grow, 'uN'), p.length); gl.uniform4fv(at(grow, 'uP'), p.flat());
        for (let z = 0; z < res[2]; z += 1) { gl.framebufferTextureLayer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, tex, 0, z); gl.uniform1f(at(grow, 'uZ'), (z + 0.5) / res[2]); gl.drawArrays(gl.TRIANGLES, 0, 3); }
        const W = width * 2; const H = Math.round(W / w);
        const out = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, out); gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGBA8, W, H);
        const fo = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, fo); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, out, 0);
        gl.useProgram(shine); gl.viewport(0, 0, W, H); gl.bindTexture(gl.TEXTURE_3D, tex); gl.uniform3f(at(shine, 'uBox'), w, 1, D); gl.uniform2f(at(shine, 'uRes'), W, H); gl.uniform1f(at(shine, 'uK'), thick || (wisp ? 7 : torn ? 15 : 34)); gl.uniform3f(at(shine, 'uSunA'), ...sunA); gl.uniform3f(at(shine, 'uSunB'), ...sunB); gl.uniform1f(at(shine, 'uTilt'), tilt);
        gl.enable(gl.SCISSOR_TEST); for (let y = 0; y < H; y += 32) { gl.scissor(0, y, W, 32); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.finish(); } gl.disable(gl.SCISSOR_TEST);
        const px = new Uint8ClampedArray(W * H * 4); gl.readPixels(0, 0, W, H, gl.RGBA, gl.UNSIGNED_BYTE, px);
        for (const t of [tex, out]) gl.deleteTexture(t); for (const f of [fb, fo]) gl.deleteFramebuffer(f);
        const im = new ImageData(W, H); for (let y = 0; y < H; y += 1) im.data.set(px.subarray((H - 1 - y) * W * 4, (H - y) * W * 4), y * W * 4);
        const big = new OffscreenCanvas(W, H); big.getContext('2d').putImageData(im, 0, 0);
        const s = document.createElement('canvas'); s.width = width; s.height = Math.round(H / 2); const g = s.getContext('2d'); g.imageSmoothingQuality = 'high'; g.drawImage(big, 0, 0, s.width, s.height);
        return { data: s.toDataURL('image/png').split(',')[1], w: s.width, h: s.height };
    };
}, { GROW, SHINE });
return { browser, page };
}
