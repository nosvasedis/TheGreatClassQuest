/**
 * The Quest World's paint box: WebGL2 shaders for the ground, stone, tiles,
 * timber, leaves, water and crystal, and for the light that falls on them.
 *
 * The picture is made once (landRenderer.js): materials into a G-buffer, sun
 * shadows, soft contact shadow, then light, haze, reflections and lamplight.
 */

// The noise is read from a small table of random numbers: far quicker to compile
// and to run on a classroom laptop than working each number out.
export const NOISE = /* glsl */`
uniform sampler2D uNoise;
vec4 cellAt(vec2 i){ return texelFetch(uNoise,ivec2(i)&255,0); }
float hash1(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
float vnoise(vec2 p){ vec2 i=floor(p),f=p-i; f=f*f*(3.-2.*f); ivec2 c=ivec2(i)&255;
  float a=texelFetch(uNoise,c,0).r,b=texelFetch(uNoise,(c+ivec2(1,0))&255,0).r,d=texelFetch(uNoise,(c+ivec2(0,1))&255,0).r,e=texelFetch(uNoise,(c+1)&255,0).r;
  return mix(mix(a,b,f.x),mix(d,e,f.x),f.y); }
const mat2 TURN=mat2(1.6,1.2,-1.2,1.6);
float fbm3(vec2 p){ float s=vnoise(p)*.5; p=TURN*p+3.1; s+=vnoise(p)*.25; p=TURN*p+3.1; return s+vnoise(p)*.125; }
float fbm(vec2 p){ float s=fbm3(p); p=TURN*(TURN*(TURN*p+3.1)+3.1)+3.1; s+=vnoise(p)*.0625; p=TURN*p+3.1; return s+vnoise(p)*.03125; }
// distance to the nearest cell edge (x) and that cell's own number (y)
vec2 cells(vec2 p){ vec2 n=floor(p),f=p-n; float d1=8.,d2=8.,id=0.;
  for(int j=-1;j<=1;j++)for(int i=-1;i<=1;i++){ vec2 g=vec2(i,j); vec4 r=cellAt(n+g); float d=length(g+r.xy*.8+.1-f);
    if(d<d1){ d2=d1; d1=d; id=r.z; } else if(d<d2) d2=d; }
  return vec2(d2-d1,id); }
vec3 lin(vec3 c){ return pow(c,vec3(2.2)); }
`;

export const MATERIAL_VS = /* glsl */`#version 300 es
layout(location=0) in vec3 aPos; layout(location=1) in vec3 aNormal; layout(location=2) in vec4 aColour; layout(location=3) in vec2 aUv;
layout(location=4) in vec4 iPlace; layout(location=5) in vec4 iTint;
uniform mat4 uView; uniform bool uPlanted; uniform vec2 uLean;
out vec3 vPos; out vec3 vNormal; out vec3 vColour; out vec2 vUv; flat out int vMat; out vec3 vLocal;
void main(){
  vec3 p=aPos; vec3 n=aNormal; vec3 c=aColour.rgb;
  vMat=int(aColour.a*255.+.5); vLocal=aPos;
  if(uPlanted){
    float s=sin(iTint.x),k=cos(iTint.x); mat3 r=mat3(k,0,-s, 0,1,0, s,0,k);
    p=r*(p*iPlace.w); n=r*n; p+=iPlace.xyz;
    if(vMat!=4) c*=iTint.yzw;
  }
  vPos=p; vNormal=n; vColour=c; vUv=aUv; gl_Position=uView*vec4(p,1.);
}`;

export const SHADOW_FS = /* glsl */`#version 300 es
precision highp float; flat in int vMat; void main(){ if(vMat==6||vMat==13||vMat==9) discard; }`;

/** Surface colour and relief for every material. */
export const MATERIAL_FS = /* glsl */`#version 300 es
precision highp float; precision highp int;
in vec3 vPos; in vec3 vNormal; in vec3 vColour; in vec2 vUv; flat in int vMat; in vec3 vLocal;
layout(location=0) out vec4 oColour; layout(location=1) out vec4 oNormal;
uniform sampler2D uMaps; uniform vec4 uLand; // x0,z0,1/width,1/depth
uniform float uSnow,uPeaks; uniform vec3 uGrass[3]; uniform float uDry; uniform bool uMirror; uniform bool uSprite;
${NOISE}
float snowAt(float y){ return max(uSnow,uPeaks*smoothstep(9.,19.,y+(vnoise(vec2(y*.7,3.))-.5)*2.)); }
vec4 maps(vec2 p){ return texture(uMaps,(p-uLand.xy)*uLand.zw); }
float rockRelief(vec3 p){ return fbm3(p.xz*.5+p.y*vec2(.42,-.31))*1.4+fbm3(vec2(p.x-p.z*.6,p.y*1.5)*.62)*.8+fbm3(p.zx*1.3+p.y*.9)*.35; }
vec3 bend(vec3 n,float h,float k){ // rocks the normal by the relief's slope across the screen
  vec3 dx=dFdx(vPos),dy=dFdy(vPos); vec3 r1=cross(dy,n),r2=cross(n,dx); float det=dot(dx,r1);
  vec3 g=sign(det)*(dFdx(h)*r1+dFdy(h)*r2); return normalize(n*max(abs(det),1e-9)-k*clamp(g/max(abs(det),1e-9),-2.,2.)*abs(det)); }
void main(){
  if(uMirror&&vPos.y<-.02) discard;
  vec3 n=normalize(vNormal); vec3 c=lin(vColour); float glow=0.; int mat=vMat; vec3 p=vPos;
  float snowable=1.; float relief=0.; if(mat==1||mat==15) relief=rockRelief(mat==1?p:p*1.35);
  if(mat==1){
    vec4 m=maps(p.xz); float road=m.r*8.; float shore=m.g*16.-6.; float square=m.b*8.-2.; float high=m.a*16.-6.;
    float broad=fbm(p.xz*.09+4.); float mid=fbm(p.xz*.42); float fine=vnoise(p.xz*5.3)*.55+vnoise(p.xz*11.)*.45;
    float steep=1.-n.y;
    // Meadow: three greens in drifts, dry tops where the year is late.
    vec3 g=mix(uGrass[1],uGrass[0],smoothstep(.3,.62,broad)); g=mix(g,uGrass[2],smoothstep(.45,.75,mid)*.65);
    g=mix(g,vec3(.52,.42,.13),uDry*smoothstep(.45,.8,fbm(p.xz*.2+9.))*.7);
    g*=.78+.44*fine; g*=mix(.82,1.08,smoothstep(.2,.7,mid));
    // Rock: warm bands low down, blue-grey towards the peaks.
    float band=fbm(vec2(p.x*.12+p.z*.12,p.y*.9+mid*2.2));
    vec3 warm=mix(vec3(.30,.225,.165),vec3(.56,.45,.35),band); vec3 cold=mix(vec3(.20,.215,.26),vec3(.50,.50,.55),band);
    vec3 rock=mix(warm,cold,smoothstep(9.,20.,p.y+mid*4.));
    rock*=.72+.5*relief*.55;
    float rocky=smoothstep(.17,.34,steep+(mid-.5)*.22);
    rocky=max(rocky,smoothstep(15.,21.,p.y+(mid-.5)*9.)*.85);
    c=mix(g,rock,rocky); n=bend(n,relief,mix(.05,.55,rocky));
    // Moss in the clefts, scree at the feet.
    c=mix(c,g*.7,rocky*smoothstep(.58,.8,fbm(p.xz*.7+p.y*.5))*(1.-smoothstep(9.,17.,p.y))*.7);
    // Shores: sand, wet at the water's edge.
    float beach=(1.-smoothstep(.5,1.5+mid*.9,shore))*(1.-smoothstep(1.3,2.4,p.y))*(1.-rocky);
    vec3 sand=mix(vec3(.69,.53,.33),vec3(.83,.70,.48),fine); sand*=mix(.52,1.,smoothstep(-.1,.55,shore));
    c=mix(c,sand,beach);
    if(shore<.05||high<-.1) c=mix(vec3(.62,.55,.38),vec3(.42,.42,.34),fine)*.9;
    // The village green and the citadel's court: trodden earth and old flags.
    float yard=1.-smoothstep(-.4,.7,square+(mid-.5)*1.4);
    vec2 slab=cells(p.xz*1.05); vec3 flag=mix(vec3(.62,.50,.35),vec3(.80,.68,.50),slab.y)*(.55+.45*smoothstep(.02,.12,slab.x));
    vec3 earth=mix(vec3(.55,.41,.25),vec3(.74,.60,.40),fbm(p.xz*.8)); earth*=.86+.24*fine;
    float paved=smoothstep(5.4,6.6,p.y);
    c=mix(c,mix(earth,flag,paved*.85+.15*smoothstep(.5,.7,mid)),yard); n=normalize(mix(n,vec3(0,1,0),yard*.8));
    // The road: worn cobbles between kerb stones.
    float wob=(vnoise(p.xz*1.6)-.5)*.22; float r=road+wob;
    float way=1.-smoothstep(1.28,1.42,r); float kerb=smoothstep(1.2,1.3,r)*(1.-smoothstep(1.62,1.76,r));
    vec2 cob=cells(p.xz*1.75); float edge=smoothstep(.02,.16,cob.x);
    vec3 stone=mix(vec3(.60,.47,.32),vec3(.86,.74,.55),cob.y); stone=mix(vec3(.40,.30,.19),stone,edge);
    stone=mix(stone,vec3(.78,.65,.46),(1.-smoothstep(.0,.8,abs(r-.45)))*.35);
    vec2 kc=cells(p.xz*1.15+31.); vec3 ks=mix(vec3(.45,.40,.35),vec3(.76,.70,.61),kc.y)*(.5+.5*smoothstep(.02,.14,kc.x));
    float verge=(1.-smoothstep(1.7,2.7,road+(mid-.5)*1.2))*(1.-yard);
    c=mix(c,mix(earth*.92,c,.35),verge*.75);
    c=mix(c,ks,kerb*(1.-yard*.7)); c=mix(c,stone,way);
    n=normalize(mix(n,normalize(vec3((hash1(vec2(cob.y))-.5)*.34*(2.-edge),1.,(hash1(vec2(cob.y,3.))-.5)*.34)),way*.9));
    snowable=1.-.86*way-.62*yard-.5*verge*(1.-way);
    // Snow on Silver Peaks all year, everywhere in winter.
    float peak=smoothstep(14.5,20.5,p.y+(fbm(p.xz*.23)-.5)*11.)*smoothstep(.52,.20,steep+(vnoise(p.xz*1.3+p.y)-.5)*.2);
    float white=max(peak,snowAt(p.y)*smoothstep(.55,.24,steep+(mid-.5)*.2)*smoothstep(-.1,.7,shore));
    white*=clamp(snowable+peak*.0,0.,1.);
    vec3 snow=mix(vec3(.50,.60,.76),vec3(.74,.78,.84),.25+.75*fbm(p.xz*.6));
    c=mix(c,snow,white); n=normalize(mix(n,normalize(vNormal),white*.72));
    snowable=0.;
  } else if(mat==2){
    vec2 q=vUv*vec2(1.12,2.); float row=floor(q.y); q.x+=mod(row,2.)*.5+hash1(vec2(row,3.))*.2; vec2 id=vec2(floor(q.x),row); vec2 f=fract(q);
    float e=min(min(f.x,1.-f.x)*.9,min(f.y,1.-f.y)*.5); float joint=smoothstep(.015,.075,e);
    float tone=hash1(id+.5); c*=mix(.80,1.14,tone)*(.86+.24*fbm3(p.xz*2.+p.y*2.)); c=mix(c*.55,c,joint);
    c*=mix(.84,1.,smoothstep(0.,2.4,vUv.y));
    if(length(vUv)>0.) n=normalize(n+vec3(hash1(id)-.5,hash1(id+4.)-.5,hash1(id+8.)-.5)*.12);
  } else if(mat==3){
    vec2 q=vUv*vec2(2.1,2.3); float row=floor(q.y); q.x+=mod(row,2.)*.5; vec2 id=vec2(floor(q.x),row); vec2 f=fract(q);
    float lip=f.y-.16-.18*pow(abs(f.x-.5)*2.,2.); float under=smoothstep(-.12,.06,lip);
    c*=mix(.68,1.24,hash1(id))*(.9+.2*vnoise(p.xz*4.)); c*=mix(.42,1.,under)*mix(1.12,.88,f.y); c*=.72+.28*smoothstep(.0,.09,min(f.x,1.-f.x));
    n=normalize(n+vec3((f.x-.5)*.3,0.,0.)+vec3(0,.12*(1.-f.y),0));
  } else if(mat==4){
    float grain=vnoise(vec2(vUv.x*1.3+vLocal.y*.6,(vUv.y+vLocal.x*.3)*16.)); c*=.72+.5*grain; c*=.9+.2*hash1(floor(p.xz*2.));
  } else if(mat==5){
    c*=.92+.16*vnoise(p.xz*3.+p.y*2.);
  } else if(mat==7){
    float f=vnoise(p.xy*1.7+p.z)*.5+.5; c=mix(c*.55,c*1.35+.03,f*smoothstep(-.4,.9,n.y+n.x*.4)+.22*vLocal.y*.2); glow=.20;
  } else if(mat==8){
    vec2 f=abs(fract(vUv*vec2(2.,3.))-.5); float lead=smoothstep(.44,.40,max(f.x,f.y)); vec3 day=mix(vec3(.10,.17,.26),vec3(.42,.60,.72),smoothstep(.1,1.,vUv.y+vUv.x*.35));
    vec3 tinted=lin(vColour); float stained=step(.35,abs(tinted.r-tinted.b)); day=mix(day,tinted*.8,stained); c=mix(vec3(.10,.07,.05),day,lead); glow=lead; snowable=0.;
  } else if(mat==9||mat==16){ glow=1.; snowable=mat==9?0.:.4; }
  else if(mat==10){ float s=fbm(vUv*1.7+p.xz*.4); c*=.80+.32*s; c=mix(c,c*vec3(.72,.62,.5),smoothstep(.55,.9,1.-vUv.y*.35)*.35*vnoise(vUv*3.)); }
  else if(mat==11){ c*=.94+.10*sin(p.x*7.+p.z*5.); }
  else if(mat==12){ c*=.82+.3*vnoise(p.xz*9.+p.y*4.); }
  else if(mat==14){ c*=.9+.3*vnoise(p.xz*6.); }
  else if(mat==15){ float band=fbm(vec2(p.x*.4+p.z*.4,p.y*1.4)); c*=.62+.72*band; c*=.8+.2*relief; n=bend(n,relief,.35); }
  if(mat!=1&&mat!=6&&mat!=13){
    float lay=snowAt(p.y)*snowable*(mat==3?smoothstep(.34,.56,normalize(vNormal).y+(fbm3(p.xz*.85+p.y*.3)-.45)*.62-.10):smoothstep(.42,.72,n.y+(vnoise(p.xz*2.6)-.5)*.3));
    if(mat==5) lay=snowAt(p.y)*smoothstep(.62,.95,n.y+(vnoise(p.xz*1.9+p.y*2.)-.5)*.75)*.94;
    if(mat==12) lay*=.8;
    if(mat==7) lay*=.25;
    c=mix(c,vec3(.655,.725,.835),lay);
    if(lay>.5&&mat==8) glow=0.;
  }
  oColour=vec4(pow(clamp(c,0.,1.),vec3(1./2.2)),float(mat)/255.); oNormal=vec4(n*.5+.5,glow);
}`;

export const SCREEN_VS = /* glsl */`#version 300 es
out vec2 vUv; void main(){ vec2 p=vec2((gl_VertexID<<1)&2,gl_VertexID&2); vUv=p; gl_Position=vec4(p*2.-1.,0.,1.); }`;

/** Contact shadow: how closed-in each spot is, near (eaves, trunks) and wide (valleys). */
export const AO_FS = /* glsl */`#version 300 es
precision highp float; in vec2 vUv; out vec4 o; uniform sampler2D uDepth,uNormal; uniform mat4 uView,uUnview; 
float hash1(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
vec3 at(vec2 uv,float d){ vec4 q=uUnview*vec4(vec3(uv,d)*2.-1.,1.); return q.xyz/q.w; }
void main(){ float d=textureLod(uDepth,vUv,0.).r; if(d>=1.){ o=vec4(1); return; }
  vec3 p=at(vUv,d); vec3 n=normalize(textureLod(uNormal,vUv,0.).xyz*2.-1.);
  float a=hash1(gl_FragCoord.xy)*6.283; float occ=0.,sum=0.;
  for(int i=0;i<22;i++){ float k=(float(i)+.5)/22.; float t=a+float(i)*2.399963; float z=1.-k*.92; float s=sqrt(1.-z*z);
    vec3 h=vec3(cos(t)*s,sin(t)*s,z); vec3 u=normalize(abs(n.y)<.9?cross(n,vec3(0,1,0)):cross(n,vec3(1,0,0))); vec3 v=cross(n,u);
    float R=(i%2==0)?1.5:5.2; vec3 q=p+n*.06+(u*h.x+v*h.y+n*h.z)*R*mix(.15,1.,k);
    vec4 c=uView*vec4(q,1.); vec3 e=c.xyz/c.w*.5+.5; float w=(i%2==0)?1.:.8; sum+=w;
    if(e.x<0.||e.x>1.||e.y<0.||e.y>1.) continue;
    float sd=textureLod(uDepth,e.xy,0.).r; if(sd>=1.) continue; vec3 sp=at(e.xy,sd); float gap=distance(sp,p);
    if(sd<e.z-.00002) occ+=w*smoothstep(R*2.2,R*.6,gap); }
  o=vec4(clamp(1.-occ/sum*1.35,0.,1.)); }`;
export const BLUR_FS = /* glsl */`#version 300 es
precision highp float; in vec2 vUv; out vec4 o; uniform sampler2D uFrom; uniform vec2 uStep;
void main(){ vec4 s=vec4(0); for(int y=-2;y<2;y++)for(int x=-2;x<2;x++) s+=texture(uFrom,vUv+(vec2(x,y)+.5)*uStep); o=s/16.; }`;

const MAX_LAMPS = 40;
/** The light: sun and shadow, sky and bounce, haze, water, crystals, lamps and windows. */
export const LIGHT_FS = /* glsl */`#version 300 es
precision highp float; precision highp int; precision highp sampler2DShadow;
in vec2 vUv; out vec4 o;
uniform sampler2D uColour,uNormal,uDepth,uAo,uMaps,uMirror; uniform sampler2DShadow uShadow;
uniform mat4 uUnview,uSunView; uniform vec3 uEye; uniform vec4 uLand;
uniform vec3 uSunDir,uSun,uSkyLight,uBounce,uHaze,uSkyTop,uSkyLow,uDeep,uShallow; uniform float uSoft,uLamps,uSnow,uNight,uSheen;
uniform vec4 uLamp[${MAX_LAMPS}]; uniform int uLampCount; uniform bool uIsMirror,uSprite; uniform float uFar;
uniform vec4 uTile; // the window of the map this picture shows: x, y, width, height
${NOISE}
vec3 at(vec2 uv,float d){ vec4 q=uUnview*vec4(vec3(uv,d)*2.-1.,1.); return q.xyz/q.w; }
float sunlight(vec3 p,vec3 n){ vec4 s=uSunView*vec4(p+n*.16+uSunDir*.05,1.); vec3 q=s.xyz/s.w*.5+.5; if(q.x<0.||q.x>1.||q.y<0.||q.y>1.||q.z>1.) return 1.;
  float a=hash1(gl_FragCoord.xy+.7)*6.283; float r=uSoft; float l=0.; for(int i=0;i<16;i++){ float t=a+float(i)*2.399963; float k=sqrt((float(i)+.5)/16.)*r; l+=texture(uShadow,vec3(q.xy+vec2(cos(t),sin(t))*k,q.z-.0006)); } return l/16.; }
vec3 skyIn(vec3 d){ return mix(uSkyLow,uSkyTop,smoothstep(0.,.75,d.y)); }
vec3 tone(vec3 c){ c=max(vec3(0),c); c=(c*(2.51*c+.03))/(c*(2.43*c+.59)+.14); return clamp(c,0.,1.); }
void main(){
  float d=textureLod(uDepth,vUv,0.).r;
  if(d>=1.){
    // Beyond the land: far ranges fading into the live sky (the sky itself shows through).
    if(uIsMirror||uSprite){ o=vec4(0); return; }
    vec2 q=uTile.xy+vec2(vUv.x,1.-vUv.y)*uTile.zw; vec4 acc=vec4(0);
    for(int i=0;i<3;i++){ float k=float(i); float s=.0042+.0022*k; float big=fbm(vec2(q.x*s+k*13.7,k*5.)); float jag=abs(vnoise(vec2(q.x*(.021+.008*k)+k*9.,2.))-.5)+.5*abs(vnoise(vec2(q.x*(.05+.01*k),7.))-.5);
      float line=mix(262.,352.,k*.5)+ (.55-big)*mix(230.,150.,k*.5)+jag*mix(44.,20.,k*.5)+smoothstep(980.,1600.,q.x)*mix(120.,40.,k*.5)-24.;
      float inside=smoothstep(-1.2,1.2,q.y-line); float depth=q.y-line;
      float lit=smoothstep(.35,.75,vnoise(vec2(q.x*.045+depth*.03*sign(uSunDir.x)+k*3.,depth*.05)));
      vec3 hue=mix(uHaze,uSkyTop*.75+uHaze*.12,.52-.2*k); hue=mix(hue,uSun*.16+uHaze*.78,lit*.42*exp(-depth*.02)); hue=mix(hue,vec3(.95)*uHaze+uSun*.05,(1.-smoothstep(6.,26.,depth+jag*20.))*.5);
      float a=inside*mix(.42,.72,k*.5)*mix(1.,.28,smoothstep(20.,170.,depth)); 
      acc=mix(acc,vec4(tone(hue),1.),a); if(k==0.) acc=vec4(tone(hue)*a,a); else acc=vec4(acc.rgb,max(acc.a,a)); }
    float a=clamp(acc.a,0.,1.); o=vec4(a>0.?min(acc.rgb,vec3(a)):vec3(0),a); return; }
  vec4 g=textureLod(uColour,vUv,0.); vec4 h=textureLod(uNormal,vUv,0.); int mat=int(g.a*255.+.5); vec3 base=lin(g.rgb); vec3 n=normalize(h.xyz*2.-1.); vec3 p=at(vUv,d);
  vec3 v=normalize(uEye-p); if(mat==10&&dot(n,v)<0.) n=-n; float ao=texture(uAo,vUv).r; float ndl=dot(n,uSunDir); float sh=1.;
  bool leaf=(mat==5||mat==12); float lam=leaf?smoothstep(-.45,1.,ndl):max(ndl,0.);
  if(lam>0.) sh=sunlight(p,n);
  float up=n.y*.5+.5; vec3 ambient=mix(uBounce,uSkyLight,up)*mix(.32,1.,ao);
  vec3 c=base*(uSun*lam*sh+ambient);
  if(leaf){ float through=pow(max(dot(-v,uSunDir),0.),2.); c+=base*uSun*(.10+.55*through)*sh*mix(.4,1.,ao); }
  if(mat==14||mat==3||mat==8||mat==15){ vec3 r=reflect(-v,n); float s=pow(max(dot(r,uSunDir),0.),mat==14?18.:26.); c+=uSun*s*sh*(mat==14?.9:mat==8?.8:.10); c+=skyIn(r)*(mat==14?.35*base:mat==8?.10*vec3(1):vec3(0)); }
  if(mat==7){ vec3 r=reflect(-v,n); float f=pow(1.-max(dot(n,v),0.),3.); c+=base*uSkyLight*.35; c+=mix(uSkyLow,vec3(.95,.8,1.),.5)*f*.75; c+=uSun*pow(max(dot(r,uSunDir),0.),40.)*1.4; c+=base*(.22+.55*uNight); }
  if(mat==9){ c=base*(.86+.10*uNight)+uSun*.06; }
  // Windows and lanterns kindle as the light goes.
  if(mat==8){ float seed=hash1(floor(p.xz*.7)+floor(p.y*.4)); vec3 warm=mix(vec3(1.7,.82,.26),vec3(1.9,1.15,.5),seed); bool stained=abs(base.r-base.b)>.2; if(stained) warm=base*3.2; c=mix(c,warm*mix(.75,1.15,seed),h.a*uLamps*step(.12,seed+.0)); }
  if(mat==16){ c=mix(c,vec3(2.3,1.45,.55),max(.22,uLamps)); }
  vec4 m=vec4(1); float sd=9.; if(!uSprite){ m=texture(uMaps,(p.xz-uLand.xy)*uLand.zw); sd=m.g*16.-6.; }
  if(mat==6){
    bool level=p.y<.5; float depth=level?clamp(-sd,0.,6.):1.1;
    vec2 w=p.xz; vec2 flow=vec2(fbm3(w*.9+3.)-.5,fbm3(w*.9+19.)-.5)*.13+vec2(vnoise(w*vec2(2.1,4.4))-.5,vnoise(w*vec2(2.3,4.1)+9.)-.5)*.10; vec3 wn=normalize(vec3(flow.x,1.,flow.y));
    vec3 bed=mix(uShallow,uDeep,smoothstep(.2,3.4,depth+fbm(w*.25)*1.2-.4)); float net=cells(w*.85+flow*3.).x; bed+=uShallow*.55*smoothstep(.16,.0,net)*exp(-depth*.85)*sh; 
    vec3 r=reflect(-v,wn); r.y=abs(r.y); vec3 sky=skyIn(r); float f=.05+.62*pow(1.-max(dot(wn,v),0.),3.2);
    vec4 mir=vec4(0); if(level&&!uIsMirror){ vec2 uv=vUv+vec2(flow.x*.055,flow.y*.09); mir=texture(uMirror,vec2(uv.x,uv.y)); }
    vec3 refl=mix(sky,mir.rgb*mir.rgb*1.15,mir.a); float fm=mix(f,max(f,.42),mir.a);
    c=bed*(uSun*.62*mix(.45,1.,sh)+uSkyLight*.85); c=mix(c,refl,fm*uSheen);
    vec3 gl=normalize(vec3((vnoise(w*vec2(3.7,7.))-.5)*.62,1.,(vnoise(w*vec2(3.1,8.)+5.)-.5)*.62)); float spark=pow(max(dot(reflect(-v,gl),normalize(uSunDir*vec3(1.,.72,-1.))),0.),90.); c+=uSun*spark*1.6*sh;
    float ripple=smoothstep(.56,.64,vnoise(w*vec2(.9,3.6)+fbm3(w*.5)*2.)); c+=uSkyLight*.10*ripple;
    if(level){ float edge=-sd+ (fbm3(w*2.2)-.5)*.5; float foam=smoothstep(.34,.10,edge)+.55*smoothstep(.10,.0,abs(edge-.62))*step(.42,vnoise(w*1.6)); if(sd<1.) c=mix(c,(uSun*.7+uSkyLight)*.92,clamp(foam,0.,1.)*.8);
      float froth=smoothstep(8.,2.,distance(p.xz,vec2(13.2,7.4)))*smoothstep(.38,.62,fbm(w*1.4)); c=mix(c,(uSun*.7+uSkyLight),froth*.8); }
    if(uSnow>.5&&level){ float ice=smoothstep(1.5,.1,-sd+fbm(w*.6)*1.4-.3); c=mix(c,vec3(.80,.91,.98)*(uSun*.7*sh+uSkyLight*.9),ice*.62*step(sd,.9)); }
  }
  if(mat==13){ vec2 u=vec2(p.x*2.6,p.y*.35); float s=fbm(vec2(u.x*2.4,u.y))*.6+vnoise(vec2(p.x*9.,p.y*.8))*.55; vec3 body=mix(uDeep*1.5+.1,vec3(1.),smoothstep(.32,.72,s)); c=body*(uSun*.75*mix(.6,1.,sh)+uSkyLight*.95); float mist=smoothstep(3.2,.2,p.y); c=mix(c,(uSun*.7+uSkyLight),mist*.7); }
  // Lamplight pools on the ground and up the walls.
  if(uLamps>0.){ for(int i=0;i<uLampCount;i++){ vec3 l=uLamp[i].xyz-p; float q=dot(l,l); if(q<150.){ float a=1./(1.+q*.16)*smoothstep(150.,20.,q); float k=max(dot(normalize(l),n)*.75+.25,0.); c+=base*vec3(1.75,.88,.32)*a*k*uLamps*uLamp[i].w*mix(.4,1.,ao); } } }
  // Haze: the far hills pale into the air.
  float far=length(p-uEye); float haze=(1.-exp(-max(0.,far-138.)*.0105))*uFar; haze*=mix(1.,.55,smoothstep(6.,26.,p.y)); if(uSprite) haze=0.;
  float valley=uSprite?0.:smoothstep(6.,0.,p.y)*smoothstep(150.,215.,far)*.25*uFar;
  c=mix(c,uHaze,clamp(haze+valley,0.,.82));
  c=tone(c*.98); float l=dot(c,vec3(.3,.59,.11)); c=mix(vec3(l),c,.94);
  o=vec4(clamp(c,0.,1.),1.);
  if(uIsMirror) o.rgb=sqrt(max(o.rgb,0.));
}`;

/** What stands where: the distance from the eye in red and green (0 = open sky), the material in blue. */
export const RELIEF_FS = /* glsl */`#version 300 es
precision highp float; in vec2 vUv; out vec4 o; uniform sampler2D uColour,uDepth; uniform vec2 uRange;
void main(){ float d=textureLod(uDepth,vUv,0.).r; float z=2.*uRange.x*uRange.y/(uRange.x+uRange.y-(d*2.-1.)*(uRange.y-uRange.x)); float v=d>=1.?0.:clamp(z/uRange.y,0.,1.)*65535.;
  float high=floor(v/256.); o=vec4(high/255.,(v-high*256.)/255.,textureLod(uColour,vUv,0.).a,1.); }`;

/** Ink and wash: the same land as a cartographer's drawing, on clear ground. */
export const INK_FS = /* glsl */`#version 300 es
precision highp float; precision highp int; in vec2 vUv; out vec4 o; uniform sampler2D uColour,uNormal,uDepth,uAo,uMaps; uniform vec4 uLand; uniform vec2 uPx; uniform vec3 uSunDir; uniform mat4 uUnview; uniform float uScale;
${NOISE}
float z(vec2 uv){ float d=textureLod(uDepth,uv,0.).r; vec4 q=uUnview*vec4(vec3(uv,d)*2.-1.,1.); return d>=1.?400.:-q.z/q.w+q.y/q.w*-.5; }
void main(){ vec2 j=(vec2(vnoise(vUv*vec2(420.,240.)),vnoise(vUv*vec2(420.,240.)+40.))-.5)*uPx*2.4; vec2 uv=vUv+j; float w=1.15*uScale;
  float d=textureLod(uDepth,uv,0.).r; vec3 n=textureLod(uNormal,uv,0.).xyz; int mat=int(textureLod(uColour,uv,0.).a*255.+.5);
  float e=0.; float zc=z(uv); vec2 off[4]=vec2[4](vec2(1,0),vec2(0,1),vec2(-1,0),vec2(0,-1));
  for(int i=0;i<4;i++){ vec2 q=uv+off[i]*uPx*w; float dz=abs(z(q)-zc); vec3 nn=textureLod(uNormal,q,0.).xyz; int mm=int(textureLod(uColour,q,0.).a*255.+.5); bool soft=(mat==5||mat==12||mat==1);
    e+=smoothstep(soft?1.7:.55,soft?4.5:1.5,dz)*.6; if(!soft) e+=smoothstep(.16,.42,distance(n,nn))*.45; if(mm!=mat&&(mat==6||mm==6||mat==1)) e+=.18; }
  if(d>=1.&&e<.05){ o=vec4(0); return; }
  vec3 N=normalize(n*2.-1.); float shade=1.-clamp(dot(N,uSunDir)*.75+.32,0.,1.); float ao=1.-texture(uAo,vUv).r; vec2 px=vUv/uPx/uScale; float tone=d>=1.?0.:shade*.75+ao*.75; vec4 base=textureLod(uColour,uv,0.); float lum=dot(base.rgb,vec3(.3,.59,.11));
  tone+=(.62-lum)*.4; float jitter=(vnoise(px*.05)-.5)*7.;
  float h1=smoothstep(.55,.95,sin((px.x+px.y)*1.05+jitter)*.5+.5); float h2=smoothstep(.55,.95,sin((px.x-px.y)*1.05+jitter)*.5+.5);
  float ink=clamp(e,0.,1.)*.92; if(mat!=6) { ink=max(ink,h1*smoothstep(.34,.8,tone)*.5); ink=max(ink,h2*smoothstep(.66,1.05,tone)*.55); }
  else { float wave=smoothstep(.82,.97,sin(px.y*.42+sin(px.x*.055)*2.2+vnoise(px*.03)*5.)*.5+.5)*step(.45,vnoise(px*vec2(.018,.05))); ink=max(ink,wave*.42); }
  if(mat==1&&d<1.){ vec4 q=uUnview*vec4(vec3(uv,d)*2.-1.,1.); q/=q.w; float r=texture(uMaps,(q.xz-uLand.xy)*uLand.zw).r*8.+(vnoise(q.xz*1.4)-.5)*.16; float wide=max(fwidth(r),.02)*1.1*uScale;
    float side=1.-smoothstep(wide*.6,wide*1.5,abs(r-1.45)); float rut=(1.-smoothstep(wide*.4,wide*1.1,abs(r-.62)))*step(.45,vnoise(q.xz*1.1)); ink=mix(ink,ink*.35,1.-smoothstep(1.2,1.5,r)); ink=max(ink,max(side*.85,rut*.3)); }
  ink*=.78+.35*vnoise(px*.7); float wash=d>=1.?0.:(.05+tone*.17); vec3 sepia=mix(vec3(.42,.25,.12),vec3(.23,.13,.07),ink); float a=clamp(ink+wash*(1.-ink),0.,1.); o=vec4(sepia*a,a); }`;

/** Shrinks the big picture to its shown size, warms the bright parts, lifts the lamps. */
export const FINISH_FS = /* glsl */`#version 300 es
precision highp float; in vec2 vUv; out vec4 o; uniform sampler2D uFrom,uBloom; uniform vec2 uPx; uniform float uGlow,uCrisp;
void main(){ vec2 uv=vec2(vUv.x,vUv.y); vec4 s=vec4(0); for(int y=0;y<2;y++)for(int x=0;x<2;x++) s+=texture(uFrom,uv+(vec2(x,y)-.5)*uPx*.5); s*=.25;
  vec4 a=texture(uFrom,uv+vec2(uPx.x*1.1,0))+texture(uFrom,uv-vec2(uPx.x*1.1,0))+texture(uFrom,uv+vec2(0,uPx.y*1.1))+texture(uFrom,uv-vec2(0,uPx.y*1.1)); a*=.25;
  vec3 c=s.rgb+(s.rgb-a.rgb)*uCrisp*step(.99,s.a); vec3 b=texture(uBloom,uv).rgb; c+=b*b*uGlow*s.a; o=vec4(clamp(c,0.,s.a>.001?max(s.a,.0):0.),s.a); }`;

/** A bank of cloud with body: light gathers on its crown and drains to blue below. */
export const CLOUD_FS = /* glsl */`#version 300 es
precision highp float; in vec2 vUv; out vec4 o; uniform float uSeed; uniform vec4 uPuff[9]; uniform sampler2D uNoise;
float n3(vec3 x){ vec3 i=floor(x),f=x-i; f=f*f*(3.-2.*f); ivec2 c=ivec2(i.xy+vec2(37.,17.)*i.z);
  vec2 a=texelFetch(uNoise,c&255,0).ra,b=texelFetch(uNoise,(c+ivec2(1,0))&255,0).ra,d=texelFetch(uNoise,(c+ivec2(0,1))&255,0).ra,e=texelFetch(uNoise,(c+1)&255,0).ra;
  vec2 v=mix(mix(a,b,f.x),mix(d,e,f.x),f.y); return mix(v.x,v.y,f.z); }
float smin(float a,float b,float k){ float h=clamp(.5+.5*(b-a)/k,0.,1.); return mix(b,a,h)-k*h*(1.-h); }
float shape(vec3 p){ float d=9.; for(int i=0;i<9;i++) d=smin(d,length(p-uPuff[i].xyz)-uPuff[i].w,.05); return max(d,-(p.y+.40)*.9); }
float dens(vec3 p){ float d=shape(p); if(d>.2) return 0.; vec3 q=p*5.2+uSeed; float n=n3(q)*.115+n3(q*2.1+3.)*.06+n3(q*4.4+7.)*.032; return clamp((-d+n-.105)*15.,0.,1.); }
void main(){ vec2 q=(vUv*2.-1.)*vec2(1.55,.78); vec3 sun=normalize(vec3(-.55,.78,-.42)); float T=1.; vec3 L=vec3(0);
  float j=fract(52.98*fract(dot(gl_FragCoord.xy,vec2(.0671,.00584))));
  for(int i=0;i<40;i++){ vec3 p=vec3(q,-.62+(float(i)+j)*.031); float d=dens(p); if(d>.002){ float s=dens(p+sun*.05)+dens(p+sun*.12)*1.4+dens(p+sun*.24)*1.8; float lit=exp(-s*.62);
    vec3 c=mix(vec3(.56,.66,.86),vec3(1.,.985,.95),lit*.9+.1); c=mix(c,vec3(.66,.74,.91),smoothstep(-.05,-.42,p.y)*.55); float a=1.-exp(-d*1.25); L+=T*a*c; T*=1.-a; if(T<.01) break; } }
  float a=1.-T; vec3 c=L/max(a,.001); a=smoothstep(.02,.92,a); o=vec4(c*a,a); }`;

/** The Crystal Sky's northern lights, star dust and far veils of colour, on clear ground. */
export const AURORA_FS = /* glsl */`#version 300 es
precision highp float; in vec2 vUv; out vec4 o; ${NOISE}
vec3 band(vec2 p,float base,float wave,float seed,vec3 low,vec3 mid,vec3 high,out float a){
  float bend=(fbm3(vec2(p.x*1.3+seed,seed))-.45)*wave+sin(p.x*2.1+seed)*.05; float y=p.y-base-bend; // up is positive
  float pleat=fbm(vec2(p.x*7.+fbm3(vec2(p.x*2.,seed))*3.,seed+y*.35)); float ray=.35+.9*smoothstep(.22,.75,pleat);
  ray*=.75+.5*vnoise(vec2(p.x*70.+y*4.,seed)); float tall=.17+.24*fbm3(vec2(p.x*2.7+seed*2.,4.));
  float up=smoothstep(-.018,.012,y)*exp(-max(y,0.)/tall); a=up*ray*smoothstep(.0,.16,vUv.x)*smoothstep(1.,.84,vUv.x);
  return mix(mix(low,mid,smoothstep(0.,.16,y)),high,smoothstep(.12,.42,y)); }
void main(){ vec2 p=vec2(vUv.x*1.7778,vUv.y); vec3 c=vec3(0); float t=0.,a;
  float n=fbm(p*1.7+2.), m=fbm(p*2.9+n*1.6+9.); float neb=smoothstep(.42,.86,n*.6+m*.55)*smoothstep(.12,.45,vUv.y);
  vec3 nebC=mix(vec3(.96,.55,.86),vec3(.45,.62,1.),smoothstep(.35,.65,m)); c+=nebC*neb*.42; t+=neb*.42;
  vec3 b=band(p,.62,.34,3.7,vec3(.52,1.,.78),vec3(.42,.80,1.),vec3(.70,.50,1.),a); c+=b*a*.72; t+=a*.72;
  b=band(p,.74,.28,9.2,vec3(.60,.98,.95),vec3(.64,.62,1.),vec3(1.,.55,.86),a); c+=b*a*.5; t+=a*.5;
  b=band(p,.50,.20,15.4,vec3(.55,1.,.85),vec3(.55,.72,1.),vec3(.80,.55,1.),a); c+=b*a*.32; t+=a*.32;
  vec2 g=vUv*vec2(1600.,900.)/5.; vec4 r=cellAt(floor(g)); vec2 q=fract(g)-.5-(r.yz-.5)*.6; float dust=step(.90-.10*neb,r.x)*smoothstep(.30*r.w+.08,0.,length(q))*(.35+.65*r.w)*smoothstep(.18,.4,vUv.y);
  c+=vec3(dust); t+=dust; t=min(t,1.); o=vec4(min(c,vec3(1.)),t); }`;

export { MAX_LAMPS };
