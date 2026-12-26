/**
 * The scroll the Team Quest map is kept on, drawn in code: a sheet of old
 * parchment with torn edges, rolled at both ends onto wooden rods with golden
 * caps. One canvas (WebGL2) over the map with a clear window where the map
 * shows. The sheet really rolls: the rods grow as paper winds onto them, the
 * back of the paper travels round each roll as far as the sheet moves, and the
 * rolls' shadow falls on the map.
 *
 * The same canvas gives the opening show (scrollShow.mjs has its timing): light
 * wells up round the seal, the ink drawing lies on the fresh paper, the painted
 * world washes over it like wet colour, and stars and petals ride the rolls out.
 * All of it is worked out on the graphics card from one clock.
 *
 * It is drawn only when it changes (a frame of the unrolling, a new size): an
 * open map costs nothing. Without WebGL2 the plain CSS scroll shows instead
 * (styles/team_quest_map_living.css, [data-paper='css']).
 */

import { SCROLL_BOX, scrollRolls } from './scrollGeometry.mjs';
import { BLOOM_END, OPENING, bloomDistance, openingAt, whenAt } from './scrollShow.mjs';

const VS = `#version 300 es
out vec2 vUv; void main(){ vec2 p=vec2((gl_VertexID<<1)&2,gl_VertexID&2); vUv=vec2(p.x,1.-p.y); gl_Position=vec4(p*2.-1.,0.,1.); }`;

// The paper itself, painted once: a tile of warm fibre, mottled and flecked.
const PAPER_FS = `#version 300 es
precision highp float; in vec2 vUv; out vec4 o;
float h(vec2 p,vec2 r){ p=mod(p,r); p=fract(p*vec2(.1031,.1130)+.17); p+=dot(p,p.yx+33.33); return fract((p.x+p.y)*p.x*7.13); }
float n(vec2 p,vec2 r){ vec2 i=floor(p),f=p-i; f=f*f*(3.-2.*f); return mix(mix(h(i,r),h(i+vec2(1,0),r),f.x),mix(h(i+vec2(0,1),r),h(i+1.,r),f.x),f.y); }
float f4(vec2 p,vec2 r){ float s=0.,a=.5; for(int i=0;i<5;i++){ s+=a*n(p,r); p=p*2.; r*=2.; a*=.5; } return s; }
void main(){ vec2 u=vUv;
  float wide=f4(u*4.,vec2(4.)), mid=f4(u*11.+wide,vec2(11.));
  float fibre=n(vec2(u.x*34.+mid*3.,u.y*420.),vec2(34.,420.))*.55+n(vec2(u.x*300.+mid*4.,u.y*26.),vec2(300.,26.))*.45;
  float grain=n(u*512.,vec2(512.));
  vec3 c=mix(vec3(.885,.755,.525),vec3(.975,.905,.745),smoothstep(.25,.72,wide));
  c=mix(c,vec3(.80,.63,.38),smoothstep(.56,.78,mid)*.34);
  c*=.93+.10*fibre+.05*grain;
  float fleck=smoothstep(.93,.99,n(u*vec2(150.,60.)+7.,vec2(150.,60.))); c=mix(c,vec3(.52,.34,.17),fleck*.34);
  o=vec4(c,fibre*.6+grain*.25+mid*.3); }`;

const SCROLL_FS = `#version 300 es
precision highp float; in vec2 vUv; out vec4 o;
uniform vec4 uBox; uniform vec3 uRoll; uniform float uPx,uLift,uRound; uniform sampler2D uPaper,uInk; uniform float uBloom,uGlow,uHasInk,uT;
const float H=.5625, T=-.0145, B=.577;
const vec3 L=vec3(-.46,-.42,.78);
float r1(float i){ i=fract(i*.1031); i*=i+33.33; i*=i+i; return fract(i); }
float n1(float x){ float i=floor(x),f=x-i; f=f*f*(3.-2.*f); return mix(r1(i+500.),r1(i+501.),f)-.5; }
float r2d(vec2 p){ p=fract(p*vec2(.1031,.1130)+.17); p+=dot(p,p.yx+33.33); return fract((p.x+p.y)*p.x*7.13); }
float soft(vec2 p){ vec2 i=floor(p),f=p-i; f=f*f*(3.-2.*f); return mix(mix(r2d(i),r2d(i+vec2(1,0)),f.x),mix(r2d(i+vec2(0,1)),r2d(i+1.),f.x),f.y); }
// How far the torn edge wanders in or out at a place along the sheet.
float tear(float x,float s){ return n1(x*46.+s)*.0042+n1(x*170.+s*3.)*.0019+n1(x*520.+s)*.0009; }
vec4 over(vec4 a,vec4 b){ return a+b*(1.-a.a); }
float ramp(float a,float b,float x){ return clamp((x-a)/(b-a),0.,1.); }
vec3 paperAt(vec2 p,out float rough){ vec4 t=texture(uPaper,p*vec2(1.55)); rough=t.a; return t.rgb; }
vec3 aged(vec3 c,float d){ c=mix(vec3(.47,.29,.13),c,smoothstep(-.0004,.0052,d)); return mix(vec3(.80,.60,.34),c,.45+.55*smoothstep(.0,.014,d)); }
// The golden cap: its radius at a distance out from the roll's end.
float cap(float t){
  if(t<.0062) return .0222+.0016*sqrt(max(0.,1.-pow((t-.0031)/.0031,2.)));
  if(t<.0086) return .0135;
  if(t<.0200) return .0088+.0072*sqrt(max(0.,1.-pow((t-.0143)/.0058,2.)));
  if(t<.0218) return .0078+.0014*sqrt(max(0.,1.-pow((t-.0209)/.0009,2.)));
  return .0066*pow(max(0.,1.-(t-.0218)/.0082),.72); }
vec3 gold(vec3 n){
  float d=max(dot(n,normalize(L)),0.); vec3 r=reflect(vec3(0,0,-1),n);
  float sky=smoothstep(-.2,.9,-r.y), band=smoothstep(.05,.0,abs(r.x*.8+r.y*.5+.06));
  vec3 c=mix(vec3(.30,.13,.03),vec3(.86,.55,.14),smoothstep(.0,.7,d)); c=mix(c,vec3(1.,.87,.46),smoothstep(.62,.98,d)*.85);
  c+=vec3(.30,.24,.12)*sky*.55+vec3(1.,.93,.7)*pow(d,26.)*.75; return c*(1.-band*.22); }
void main(){
  vec2 p=uBox.xy+vUv*uBox.zw; float xl=uRoll.x,xr=uRoll.y,R=uRoll.z; vec4 c=vec4(0);
  // light wells up behind the sealed scroll: a soft halo and slow beams
  if(uGlow>.002){ vec2 v=p-vec2(.5,H*.5); float r=length(v*vec2(1.,.92)), a=atan(v.y,v.x);
    float beam=n1(a*3.5+uT*.32+40.)+n1(a*8.-uT*.5+90.)*.6; beam=smoothstep(-.12,.62,beam);
    float g=uGlow*(exp(-r*r/.020)*.75+beam*exp(-r/.17)*.85)*smoothstep(.56,.30,r); g=clamp(g,0.,.92);
    c=vec4(mix(vec3(1.,.74,.24),vec3(1.,.93,.66),clamp(exp(-r*r/.012)+beam*.25,0.,1.))*g,g); }
  // the whole scroll's shadow on the page
  float reach=.018; vec2 q=p-vec2(.003,.013);
  float sh=smoothstep(xl-R-reach,xl-R+reach*.6,q.x)*smoothstep(xr+R+reach,xr+R-reach*.6,q.x)*smoothstep(T-reach-.008,T+reach*.6,q.y)*smoothstep(B+reach+.008,B-reach*.6,q.y);
  c=over(vec4(vec3(.17,.09,.03)*.36*sh,.36*sh),c);
  // the flat of the sheet, with the window where the map shows
  float yt=T+tear(p.x,3.), yb=B+tear(p.x,11.), edge=min(p.y-yt,yb-p.y);
  float flatx=step(xl,p.x)*step(p.x,xr), on=flatx*smoothstep(-uPx,uPx*.4,edge);
  vec2 fr=abs(p-vec2(.5,H*.5))-vec2(.5,H*.5)+uRound; float hole=length(max(fr,0.))-uRound; // <0 inside the map
  float win=flatx*smoothstep(uPx,-uPx,hole);
  if(on>0.){ float rough; vec3 a=paperAt(p,rough); a=aged(a,edge);
    a=mix(a,vec3(.40,.23,.10),smoothstep(uPx*1.3,0.,abs(edge-.0068)-.00035)*.6); // an inked line runs round the map
    a*=1.-.38*exp(-max(hole,0.)/.0035)*(.35+.65*smoothstep(-.2,.8,(p.y-H*.5)/H+(p.x-.5)*.4+.25));
    a*=.98+.05*(rough-.5); c=over(vec4(a,1.)*on,c); }
  // inside the window: the ink drawing, until the colours have washed past
  vec4 inside=vec4(0);
  if(uBloom<1.&&win>0.){ vec2 m=(p-vec2(.5,H*.5))*vec2(1.,1.25); float r2;
    float s=uBloom-length(m)-(soft(p*5.+3.)-.5)*.26-(soft(p*15.+soft(p*7.)*2.)-.5)*.11-(soft(p*52.)-.5)*.028;   // >0: the wash has passed here
    float cover=1.-smoothstep(-.002,.034,s);
    float pale=(1.-smoothstep(.0,.17,s))*(1.-cover);                        // wet colour arrives pale, then deepens
    vec3 a=paperAt(p,r2)*vec3(1.02,1.01,.99); vec2 uv=vec2(p.x,p.y/H); a*=1.-.20*smoothstep(.25,.72,length((uv-.5)*vec2(1.,.9)));
    vec4 k=texture(uInk,uv)*uHasInk; a=a*(1.-k.a)+k.rgb;
    float damp=smoothstep(-.055,-.004,s)*cover; a=mix(a,a*vec3(1.,.86,.62),damp*.55);   // the paper darkens just ahead of it
    inside=vec4(a*cover,cover); inside=over(vec4(vec3(1.,.97,.88)*pale*.5,pale*.5),inside);
    float live=smoothstep(.0,.05,uBloom)*smoothstep(1.,.80,uBloom);
    float rim=(exp(-pow((s-.012)/.011,2.))*.95+exp(-pow((s-.016)/.045,2.))*.42)*live; inside=over(vec4(vec3(1.,.86,.42)*rim,rim),inside); }
  c=mix(c,inside,win);
  // the rolls' shadow on the sheet and the map, longer while the paper is lifted
  float dl=(p.x-xl-R)/R, dr=(xr-R-p.x)/R; float inY=smoothstep(T-.004,T+.01,p.y)*smoothstep(B+.004,B-.01,p.y)*flatx;
  float fall=(.50*exp(-max(dl,0.)/(.62+uLift*.9))+.36*exp(-max(dr,0.)/(.42+uLift*.8)))*inY;
  c=over(vec4(vec3(.13,.07,.02)*fall,fall),c);
  // the paper rises to meet each roll: a lit lip that follows it
  float lip=(exp(-pow((dl-1.5-uLift)/.55,2.))*.5+exp(-pow((dr-1.3-uLift)/.5,2.))*.75)*inY*(.10+.34*uLift);
  c=over(vec4(vec3(1.,.95,.80)*lip,lip),c);
  for(int i=0;i<2;i++){ float side=i==0?-1.:1., xc=i==0?xl:xr, d=(p.x-xc)/R;
    // caps first: they sit behind the paper's rolled edge
    float t=max(T-.0025-p.y,p.y-B-.0025);
    if(t>0.&&t<.0305){ float r=cap(t), k=(p.x-xc)/max(r,1e-4), a=smoothstep(uPx,-uPx,abs(p.x-xc)-r);
      if(a>0.){ float slope=(cap(t+.0004)-cap(t-.0004))/.0008; float up=p.y<0.?-1.:1.; k=clamp(k,-1.,1.);
        vec3 nn=normalize(vec3(k,-slope*up*.9,sqrt(1.-k*k)+.02)); vec3 g=gold(nn)*(1.-.55*exp(-t/.0012));
        g*=1.-.35*smoothstep(.0013,.0,abs(t-.0074)); float gem=length(vec2(p.x-xc,(t-.0143)*1.02))-.0046;
        vec2 e=vec2(p.x-xc,(p.y<0.?-t:t)+(p.y<0.?.0143:-.0143))/.0046;
        vec3 em=mix(vec3(.02,.30,.18),vec3(.20,.86,.52),clamp(.55+.5*e.y-.2*e.x,0.,1.))+vec3(.9,1.,.92)*smoothstep(.42,.12,length(e-vec2(-.34,-.38)));
        g=mix(g,vec3(.28,.13,.03),smoothstep(.0013,.0002,gem)); g=mix(g,em,smoothstep(uPx*.7,-uPx*.7,gem));
        c=over(vec4(clamp(g,0.,1.),1.)*a,c); } }
    float ad=abs(d); if(ad<1.+uPx/R*2.){ float dd=clamp(d,-1.,1.), th=asin(dd), nz=sqrt(1.-dd*dd);
      float along=xc+side*R*(3.14159-side*th);                                       // the piece of the sheet showing here
      float bow=(1.-nz)*.0032, top=T-.0025+tear(along,3.)*.7+bow, bot=B+.0025+tear(along,11.)*.7-bow, e=min(p.y-top,bot-p.y);
      float a=smoothstep(uPx,-uPx,(ad-1.)*R)*smoothstep(-uPx,uPx*.4,e);
      if(a>0.){ float rough; vec3 pc=paperAt(vec2(along*1.,p.y+.37),rough); pc=aged(pc*vec3(.95,.90,.82),e+.0015);
        vec3 N=normalize(vec3(dd,(rough-.5)*.10,nz)); float li=max(dot(N,normalize(L)),0.);
        float shade=.34+.80*li; shade*=1.-.30*smoothstep(.72,1.,ad)-(.10*smoothstep(.3,1.,dd));
        pc*=shade; pc+=vec3(1.,.93,.76)*pow(li,18.)*.13; pc+=vec3(.24,.15,.07)*pow(ad,7.)*.35;
        float wound=smoothstep(.0052,.0,e); pc*=1.-wound*.28*(.5+.5*sin(th*30.+R*900.));  // layers at the rolled end
        c=over(vec4(clamp(pc,0.,1.),1.)*a,c); } }
  }
  // light escaping between the rolls as they part
  if(uGlow>.002){ float gap=max(xr-xl-2.*R,0.); float ax=max(abs(p.x-.5)-gap*.5,0.);
    float seam=exp(-pow(ax/(.0035+gap*.05),2.))+exp(-ax/.02)*.42; seam*=smoothstep(T-.03,T+.03,p.y)*smoothstep(B+.03,B-.03,p.y)*uGlow*exp(-gap*7.);
    seam=clamp(seam*(.72+.5*exp(-pow((p.y-H*.5)/.16,2.))),0.,1.); c=over(vec4(vec3(1.,.95,.74)*seam,seam),c); }
  o=c; }`;

// The stars, petals and dust of the show: each point's whole flight is a formula of the clock.
const RIDERS = 230; const SPARKS = 54; const FOUNTAIN = 22; const DUST = 40; const PLACES = 5;
const POINTS = RIDERS + SPARKS + FOUNTAIN * PLACES + DUST;
const BITS_VS = `#version 300 es
precision highp float;
uniform vec4 uBox; uniform float uT,uWide; uniform float uOpenAt[33]; uniform vec4 uTimes; uniform vec3 uPlace[${PLACES}]; uniform vec3 uPetal[3];
out vec4 vCol; out vec3 vTurn; flat out int vKind;
float h(float n){ n=fract(n*.1031+.071); n*=n+33.33; n*=n+n; return fract(n); }
float openAt(float t){ float k=clamp(t/uTimes.w,0.,1.)*32.; int i=int(min(floor(k),31.)); return mix(uOpenAt[i],uOpenAt[i+1],k-float(i)); }
void main(){
  int id=gl_VertexID; float n=float(id); float a=h(n+1.),b=h(n+211.),c=h(n+431.),d=h(n+653.); const float H=.5625;
  float born=0.,life=1.; vec2 p=vec2(.5),v=vec2(0); float size=1.,fall=0.; vec3 col=mix(vec3(1.,.80,.30),vec3(1.,.96,.76),d); vKind=0;
  if(id<${RIDERS}){ // riders: whirled off the rolls as the paper runs out
    float side=id%2==0?-1.:1.; born=uTimes.y+pow(a,.8)*uTimes.z*.86; life=.95+c*.95;
    float x=.4660-.4945*openAt(born); p=vec2(side<0.?x+.016:1.-x-.016,mix(-.01,H+.01,b));
    float s1=max(0.,openAt(born+.05)-openAt(born-.05))*9.; v=vec2(-side*(.05+.13*d)+side*s1*.10,-.035-.10*c); fall=.045+.05*d; size=.6+1.1*c*c;
    if(id%5<2){ vKind=1; col=uPetal[id%3]; fall=.03; size=1.15+.65*c; life+=.55; } }
  else if(id<${RIDERS + SPARKS}){ // the seal, melted into stars
    float w=a*6.2832; born=uTimes.x-.05+b*.09; life=.7+c*.75; v=vec2(cos(w),sin(w))*(.10+.34*d*d); fall=.12; size=.75+1.35*b*b; p=vec2(.5,H*.5)+vec2(cos(w),sin(w))*.016; }
  else if(id<${RIDERS + SPARKS + FOUNTAIN * PLACES}){ // each realm greets the colours
    int q=(id-${RIDERS + SPARKS})/${FOUNTAIN}; born=uPlace[q].z+b*.20; if(uPlace[q].z<0.) born=-99.; life=.75+c*.6; float w=(a-.5)*2.3; p=uPlace[q].xy+vec2((d-.5)*.03,0.); v=vec2(sin(w),-cos(w))*(.16+.20*c); fall=.34; size=.6+1.05*d*d; }
  else { // the rolls come to rest
    float side=id%2==0?-1.:1.; vKind=2; born=uTimes.y+uTimes.z*.86+b*.22; life=.7+c*.5; p=vec2(side<0.?-.012:1.012,mix(.0,H,a)); v=vec2(-side*(.04+.09*d),-.02-.05*c); fall=.02; size=1.4+2.*d; col=vec3(1.,.90,.68); }
  float t=uT-born, k=t/life;
  if(k<=0.||k>=1.||uT<0.){ gl_Position=vec4(3.,3.,0.,1.); gl_PointSize=0.; return; }
  float drag=(1.-exp(-t*2.6))/2.6; p+=v*drag+vec2(0.,fall*t*t*.5); if(vKind==1) p.x+=sin(t*3.2+a*6.)*.011;
  float in1=smoothstep(0.,.12,k), out1=1.-smoothstep(vKind==2?.2:.55,1.,k), wink=vKind==0?.62+.38*sin(uT*(9.+9.*d)+a*6.):1.;
  vCol=vec4(col,in1*out1*wink*(vKind==2?.42:1.)); vTurn=vec3(t*(1.4+2.6*b)*(a<.5?-1.:1.)+a*6.,.45+.55*abs(sin(t*(2.+2.*c)+b*6.)),0.);
  vec2 q=(p-uBox.xy)/uBox.zw; gl_Position=vec4(q.x*2.-1.,1.-q.y*2.,0.,1.);
  gl_PointSize=clamp(size*uWide*.0185*(vKind==2?1.4:vKind==0?.5+.5*in1*(1.-k*.45):.85),1.,150.); }`;
const BITS_FS = `#version 300 es
precision mediump float; in vec4 vCol; in vec3 vTurn; flat in int vKind; out vec4 o;
void main(){ vec2 q=gl_PointCoord*2.-1.; float a; vec3 c=vCol.rgb;
  if(vKind==2){ a=exp(-dot(q,q)*3.2)-.04; }
  else { float s=sin(vTurn.x),k=cos(vTurn.x); if(vKind==1){ q=mat2(k,-s,s,k)*q; q.x/=vTurn.y; // a petal turning in the air
      float r=length(vec2(q.x*1.5,q.y*.95)+vec2(0.,q.x*q.x*.5)); a=1.-smoothstep(.70,.84,r); c*=.82+.26*smoothstep(-.6,.6,-q.y+q.x*.4); c=mix(c,vec3(1.),.22*(1.-smoothstep(.0,.10,abs(q.x)))); }
    else { q=abs(q); float star=exp(-pow(q.x*q.y*34.,.55)*1.25)*smoothstep(1.,.1,max(q.x,q.y)); float core=exp(-dot(q,q)*22.); a=max(star*.95,core); a+=exp(-dot(q,q)*5.)*.22; c=mix(c,vec3(1.,.99,.93),clamp(core*1.5+star*.3,0.,1.)); } }
  a=clamp(a,0.,1.)*vCol.a; o=vec4(c*a,a); }`;
/** Petals in spring, warm blossom in summer, leaves in autumn, snow in winter. */
const PETALS = {
    spring: [1, .72, .84, 1, .86, .92, .93, .62, .80],
    summer: [1, .84, .36, .62, .82, .36, 1, .62, .46],
    autumn: [.92, .50, .16, .80, .28, .14, .96, .74, .24],
    winter: [1, 1, 1, .84, .93, 1, .93, .97, 1]
};

const compile = (gl, fs, vs = VS) => {
    const program = gl.createProgram();
    [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]].forEach(([type, source]) => {
        const shader = gl.createShader(type);
        gl.shaderSource(shader, source);
        gl.compileShader(shader);
        gl.attachShader(program, shader);
        if (!gl.isContextLost() && !gl.getShaderParameter(shader, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(shader));
    });
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(program) || 'The scroll could not be drawn.');
    return program;
};
const PAPER_SIZE = 1024;

/**
 * Draws the scroll into the map's `[data-quest-scroll]` canvas.
 * @returns {{ draw(open: number, show?: object): void, opening(options: object): void }}
 *   open 0 (rolled) → 1. While it moves, `show` is one moment of scrollShow.mjs
 *   ({ lift, bloom, glow }) with `ms`, the time since the opening began.
 */
export function mountQuestScroll(root) {
    if (root.__questScroll) return root.__questScroll;
    const canvas = root.querySelector('[data-quest-scroll]');
    if (!canvas) return null;
    let gl = null;
    let scroll = null;
    let where = {};
    let bits = null;
    let bitsAt = {};
    let inkTexture = null;
    let inkFrom = null;
    let last = { open: 0, show: null };
    const plain = () => { root.dataset.paper = 'css'; };

    const prepare = () => {
        const paper = compile(gl, PAPER_FS);
        scroll = compile(gl, SCROLL_FS);
        gl.bindVertexArray(gl.createVertexArray());
        const texture = gl.createTexture();
        gl.bindTexture(gl.TEXTURE_2D, texture);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, PAPER_SIZE, PAPER_SIZE, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
        const frame = gl.createFramebuffer();
        gl.bindFramebuffer(gl.FRAMEBUFFER, frame);
        gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, texture, 0);
        gl.viewport(0, 0, PAPER_SIZE, PAPER_SIZE);
        gl.disable(gl.BLEND);
        gl.useProgram(paper);
        gl.drawArrays(gl.TRIANGLES, 0, 3);
        gl.bindFramebuffer(gl.FRAMEBUFFER, null);
        gl.deleteFramebuffer(frame);
        gl.deleteProgram(paper);
        gl.generateMipmap(gl.TEXTURE_2D);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.MIRRORED_REPEAT);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.MIRRORED_REPEAT);
        gl.useProgram(scroll);
        where = Object.fromEntries(['uBox', 'uRoll', 'uPx', 'uLift', 'uRound', 'uInk', 'uBloom', 'uGlow', 'uHasInk', 'uT'].map((name) => [name, gl.getUniformLocation(scroll, name)]));
        gl.uniform4f(where.uBox, ...SCROLL_BOX);
        gl.uniform1i(where.uInk, 1);
        gl.activeTexture(gl.TEXTURE1);
        inkTexture = gl.createTexture();
        gl.bindTexture(gl.TEXTURE_2D, inkTexture);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4));
        inkFrom = null;
        bits = null;
        gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    };

    /** Lays the pen drawing of the land (or the Crystal Sky) on the paper, if it is ready. */
    const layInk = async () => {
        const sky = root.dataset.view === 'sky';
        const drawn = root.querySelector(sky ? '.tq-living-map__ink-sky' : '.tq-living-map__ink img');
        if (!drawn || inkFrom === drawn) return;
        let picture = drawn;
        if (sky) {
            const copy = drawn.cloneNode(true);
            copy.setAttribute('xmlns', 'http://www.w3.org/2000/svg');
            copy.setAttribute('width', '1600');
            copy.setAttribute('height', '900');
            picture = new Image();
            picture.src = `data:image/svg+xml,${encodeURIComponent(copy.outerHTML)}`;
            await picture.decode();
        }
        if (!picture.complete || !picture.naturalWidth || !gl || gl.isContextLost()) return;
        gl.activeTexture(gl.TEXTURE1);
        gl.bindTexture(gl.TEXTURE_2D, inkTexture);
        gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, picture);
        gl.generateMipmap(gl.TEXTURE_2D);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
        inkFrom = drawn;
    };

    /**
     * Gets the show ready: the ink on the paper and the stars' flights.
     * `places` are where a fountain springs as the colours arrive ([x, y] in map widths).
     */
    const opening = ({ tier = 'full', season = 'summer', places = [] } = {}) => {
        if (!gl || gl.isContextLost()) return;
        layInk().catch(() => {});
        if (tier !== 'full') { bits = null; return; }
        try {
            const c = OPENING.full;
            bits = bits || compile(gl, BITS_FS, BITS_VS);
            gl.useProgram(bits);
            bitsAt = Object.fromEntries(['uBox', 'uT', 'uWide', 'uOpenAt', 'uTimes', 'uPlace', 'uPetal'].map((name) => [name, gl.getUniformLocation(bits, name)]));
            gl.uniform4f(bitsAt.uBox, ...SCROLL_BOX);
            gl.uniform4f(bitsAt.uTimes, c.melt / 1000, c.part / 1000, c.open / 1000, c.total / 1000);
            gl.uniform1fv(bitsAt.uOpenAt, Array.from({ length: 33 }, (_, i) => openingAt((c.total * i) / 32).open));
            gl.uniform3fv(bitsAt.uPetal, PETALS[season] || PETALS.summer);
            gl.uniform3fv(bitsAt.uPlace, Array.from({ length: PLACES }, (_, i) => (places[i]
                ? [...places[i], whenAt(openingAt, 'bloom', Math.min(BLOOM_END, bloomDistance(...places[i]) + 0.03), c.total) / 1000]
                : [0, 0, -1])).flat());
        } catch (error) {
            console.warn('The scroll opens without its stars on this device.', error);
            bits = null;
        }
    };

    let size = { wide: 0, tall: 0 };
    const draw = (open, show = null) => {
        last = { open, show };
        const { lift = 0, glow = 0, bloom = open >= 1 ? BLOOM_END : 0, ms = -1 } = show || {};
        if (!gl || gl.isContextLost()) return;
        // Its size is known from the last change of it: asking the page every frame would lay the whole page out again.
        if (!size.wide || !size.tall) size = { wide: canvas.clientWidth, tall: canvas.clientHeight };
        const { wide, tall } = size;
        if (!wide || !tall) return;
        // Weak machines draw it at the page's own size; the rest a little finer.
        const fine = Math.min(root.dataset.fx === 'lite' ? 1 : 1.75, window.devicePixelRatio || 1, 2560 / wide);
        const w = Math.round(wide * fine);
        const h = Math.round(tall * fine);
        if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
        gl.viewport(0, 0, w, h);
        gl.disable(gl.BLEND);
        gl.useProgram(scroll);
        const { left, right, radius } = scrollRolls(open);
        const map = wide / SCROLL_BOX[2];
        gl.uniform3f(where.uRoll, left, right, radius);
        gl.uniform1f(where.uPx, SCROLL_BOX[2] / w);
        gl.uniform1f(where.uLift, lift);
        gl.uniform1f(where.uRound, 24 / map);
        gl.uniform1f(where.uGlow, glow);
        gl.uniform1f(where.uBloom, bloom >= BLOOM_END ? 2 : bloom);
        gl.uniform1f(where.uHasInk, inkFrom ? 1 : 0);
        gl.uniform1f(where.uT, Math.max(0, ms) / 1000);
        gl.drawArrays(gl.TRIANGLES, 0, 3);
        if (!bits || ms < 0) return;
        gl.enable(gl.BLEND);
        gl.useProgram(bits);
        gl.uniform1f(bitsAt.uT, ms / 1000);
        gl.uniform1f(bitsAt.uWide, w / SCROLL_BOX[2]);
        gl.drawArrays(gl.POINTS, 0, POINTS);
    };

    try {
        gl = canvas.getContext('webgl2', { alpha: true, premultipliedAlpha: true, antialias: false, depth: false, powerPreference: 'high-performance' });
        if (!gl) throw new Error('WebGL2 is not available');
        prepare();
        delete root.dataset.paper;
    } catch (error) {
        console.warn('The map scroll is drawn plainly on this device.', error);
        gl = null;
        plain();
    }
    canvas.addEventListener('webglcontextlost', (event) => { event.preventDefault(); plain(); });
    canvas.addEventListener('webglcontextrestored', () => {
        try {
            prepare();
            delete root.dataset.paper;
            draw(last.open);
        } catch { plain(); }
    });
    if (gl && typeof ResizeObserver !== 'undefined') new ResizeObserver(() => { size = { wide: canvas.clientWidth, tall: canvas.clientHeight }; draw(last.open, last.show); }).observe(canvas);
    root.__questScroll = { draw, opening, ready: layInk };
    draw(root.dataset.scroll === 'open' ? 1 : 0);
    return root.__questScroll;
}
