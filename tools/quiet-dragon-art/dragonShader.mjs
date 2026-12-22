// tools/quiet-dragon-art/dragonShader.mjs — the Quiet Dragon and its hoard, sculpted as distance fields.
// One shader draws every pose and every layer: the pose (spine, legs, wings, head, light) comes in as
// uniforms from poses.mjs, and uShow / uHold choose which parts are painted and which only hide what is
// behind them. Light and shadow always see the whole scene, so the layers fit together exactly.
export const PART = { pile: 1, body: 2, tip: 4, legs: 8, wing: 16, farWing: 32, head: 64, treasure: 128, neck: 256 };
export const MAX = { spine: 40, spikes: 22, limbs: 32, claws: 26 };

export const DRAGON_FRAG = `#version 300 es
precision highp float;
precision highp int;
out vec4 outColor;
uniform vec2 uRes, uJitter;
uniform vec4 uTile;            // x, y offset
uniform vec3 uCam, uTarget; uniform float uHalfW;
uniform int uShow, uHold, uScene, uTreasure;
uniform int uSpineN; uniform vec4 uSpine[${MAX.spine}]; uniform vec4 uUp[${MAX.spine}]; uniform vec3 uTan[${MAX.spine}]; // w = scale rows so far
uniform float uTipAt, uNeckAt;
uniform int uSpikeN; uniform vec4 uSpikeA[${MAX.spikes}]; uniform vec4 uSpikeB[${MAX.spikes}]; uniform vec4 uSpikeS[${MAX.spikes}];
uniform int uLimbN; uniform vec4 uLimbA[${MAX.limbs}]; uniform vec4 uLimbB[${MAX.limbs}];
uniform int uClawN; uniform vec4 uClawA[${MAX.claws}]; uniform vec4 uClawB[${MAX.claws}];
uniform vec3 uWing[9]; uniform vec3 uFar[9];   // shoulder, elbow, wrist, five finger tips, body anchor
uniform float uSag;
uniform vec3 uHeadPos; uniform mat3 uHeadRot; uniform float uHeadS, uJaw, uLid, uBrow, uGlow, uSmile, uPupil;
uniform vec3 uGaze;
uniform vec3 uKeyDir, uKeyCol, uRimDir, uRimCol, uSky, uGround, uFillDir, uFillCol;
uniform float uSeed, uExp;

#define PI 3.14159265
float hash1(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
vec2 hash2(vec2 p){ return vec2(hash1(p),hash1(p+17.7)); }
float hash3(vec3 p){ p=fract(p*.3183099+.1); p*=17.; return fract(p.x*p.y*p.z*(p.x+p.y+p.z)); }
float noise(vec3 x){ vec3 i=floor(x),f=fract(x); f=f*f*(3.-2.*f);
  return mix(mix(mix(hash3(i),hash3(i+vec3(1,0,0)),f.x),mix(hash3(i+vec3(0,1,0)),hash3(i+vec3(1,1,0)),f.x),f.y),
             mix(mix(hash3(i+vec3(0,0,1)),hash3(i+vec3(1,0,1)),f.x),mix(hash3(i+vec3(0,1,1)),hash3(i+vec3(1,1,1)),f.x),f.y),f.z); }
float fbm(vec3 p){ float a=.5,s=0.; for(int i=0;i<4;i++){ s+=a*noise(p); p=p*2.03+3.1; a*=.5; } return s; }
float smin(float a,float b,float k){ float h=max(k-abs(a-b),0.)/k; return min(a,b)-h*h*k*.25; }
float smax(float a,float b,float k){ return -smin(-a,-b,k); }
mat2 rot(float a){ float c=cos(a),s=sin(a); return mat2(c,-s,s,c); }
float sdEll(vec3 p,vec3 r){ float k0=length(p/r),k1=length(p/(r*r)); return k0*(k0-1.)/max(k1,1e-4); }
float sdCone2(vec3 p,vec3 a,vec3 b,float ra,float rb){ vec3 pa=p-a,ba=b-a; float h=clamp(dot(pa,ba)/dot(ba,ba),0.,1.); return length(pa-ba*h)-mix(ra,rb,h); }
// Curved horn: a quadratic curve sampled as short tapering pieces. Returns distance and position along it.
vec2 sdHorn(vec3 p,vec3 a,vec3 c,vec3 b,float ra,float rb){
  vec2 best=vec2(1e5,0.); vec3 q=a;
  for(int i=1;i<=7;i++){ float t=float(i)/7.; vec3 n=mix(mix(a,c,t),mix(c,b,t),t); vec3 pa=p-q,ba=n-q; float h=clamp(dot(pa,ba)/dot(ba,ba),0.,1.);
    float tt=(float(i)-1.+h)/7.; float d=length(pa-ba*h)-mix(ra,rb,pow(tt,.85)); if(d<best.x) best=vec2(d,tt); q=n; }
  return best; }

// ── what was hit (written by map when gTrack is on) ──
int gPart; int gMat; vec4 gUV; bool gTrack=false;
#define HIT(dd,part,mat,uv) if(dd<d){ d=dd; if(gTrack){ gPart=part; gMat=mat; gUV=uv; } }

// ── the hoard ──
float pileH(vec2 x){
  float ax=abs(x.x-.1);
  float h=.05-.012*ax*ax-1.9*smoothstep(4.2,6.6,ax)-7.*smoothstep(5.6,7.9,ax)-.055*max(x.y,0.)*max(x.y,0.)-.16*max(x.y-2.2,0.);
  h+=.16*(noise(vec3(x*.9,uSeed))-.5)+.1*(noise(vec3(x*2.1,3.+uSeed))-.5);
  return h-.12; }
float sdCoin(vec3 p,float r,float t){ vec2 d=vec2(length(p.xz)-r,abs(p.y)-t); return length(max(d,0.))+min(max(d.x,d.y),0.)-.008; }
vec3 coinLocal(vec3 p,vec2 id,float layer,out vec2 rnd){
  rnd=hash2(id+layer*31.7); vec2 rr=hash2(id*1.7+layer*11.3+5.);
  vec2 c=(id+.5+(rnd-.5)*.7)*.27+layer*vec2(.13,.09);
  vec3 q=p-vec3(c.x,pileH(c)+.015+rr.x*.075,c.y);
  q.xy*=rot((rnd.x-.5)*1.5); q.zy*=rot((rnd.y-.5)*1.5); return q; }
float sdPile(vec3 p,out vec4 uv){
  float base=p.y-pileH(p.xz)+.03; uv=vec4(0.);
  if(base>.55) return base*.75;
  float d=base*.75;
  for(int l=0;l<2;l++){ vec2 g=(p.xz-float(l)*vec2(.13,.09))/.27; vec2 id=floor(g);
    for(int i=-1;i<=1;i++) for(int j=-1;j<=1;j++){ vec2 k=id+vec2(i,j),rnd; vec3 q=coinLocal(p,k,float(l),rnd);
      float dd=sdCoin(q,.155,.017); if(dd<d){ d=dd; uv=vec4(q.xz/.155,rnd.x,1.); } } }
  return d*.8; }

// ── the eight treasures ──
float sdBox(vec3 p,vec3 b,float r){ vec3 q=abs(p)-b+r; return length(max(q,0.))+min(max(q.x,max(q.y,q.z)),0.)-r; }
float sdGem(vec3 p,float s){ p/=s; p.y-=.12; float a=atan(p.z,p.x),n=8.; a=mod(a+PI/n,2.*PI/n)-PI/n; float r=length(p.xz); vec2 q=vec2(cos(a)*r,p.y);
  float crown=dot(q-vec2(.62,.0),normalize(vec2(.55,.8))); float pav=dot(q-vec2(.62,.0),normalize(vec2(.8,-.62))); float table=p.y-.3; return max(max(crown,pav),table)*s*.9; }
float sdTorus(vec3 p,vec2 t){ return length(vec2(length(p.xz)-t.x,p.y))-t.y; }
void treasure(int k,vec3 p,inout float d){
  float dd; vec4 z=vec4(0.);
  if(k==1){ // a spilling stack of great coins
    for(int i=0;i<7;i++){ vec3 q=p-vec3(.05*sin(float(i)*2.3),.06+float(i)*.085,.04*cos(float(i)*1.7)); dd=sdCoin(q,.3,.034); HIT(dd,${PART.treasure},20,vec4(q.xz/.3,.5,1.)) }
    vec3 q=p-vec3(.52,.2,.12); q.xy*=rot(-.95); dd=sdCoin(q,.3,.034); HIT(dd,${PART.treasure},20,vec4(q.xz/.3,.5,1.))
    q=p-vec3(-.42,.1,.3); q.xy*=rot(.5); q.zy*=rot(.5); dd=sdCoin(q,.3,.034); HIT(dd,${PART.treasure},20,vec4(q.xz/.3,.5,1.)) }
  else if(k==2){ vec3 q=p-vec3(0.,.28,0.); q.xy*=rot(.35); q.yz*=rot(.5); dd=sdGem(q,.62); HIT(dd,${PART.treasure},21,z) }
  else if(k==3){ // goblet
    vec3 q=p; q.xy*=rot(-.22); float r=length(q.xz); float cup=sdEll(q-vec3(0.,.72,0.),vec3(.3,.34,.3)); cup=max(cup,q.y-.84); cup=max(cup,-sdEll(q-vec3(0.,.8,0.),vec3(.255,.3,.255)));
    dd=min(cup,max(r-.045-.05*exp(-pow((q.y-.28)*14.,2.)),abs(q.y-.22)-.2)); dd=smin(dd,max(length(vec2(r,(q.y+.0)*3.))-.24,-q.y),.06); HIT(dd*.8,${PART.treasure},20,vec4(0.))
    float a=atan(q.z,q.x); a=mod(a+PI/6.,PI/3.)-PI/6.; vec3 g=vec3(cos(a)*r-.3,q.y-.68,sin(a)*r); dd=length(g)-.055; HIT(dd,${PART.treasure},24,z) }
  else if(k==4){ vec3 q=p-vec3(0.,.24,0.); q.xy*=rot(-.4); q.yz*=rot(.55); dd=sdGem(q,.56); HIT(dd,${PART.treasure},22,z) }
  else if(k==5){ // treasure chest, lid ajar with light inside
    vec3 q=p-vec3(0.,.3,0.); q.xz*=rot(.42); q.xy*=rot(.06);
    float box=sdBox(q,vec3(.62,.32,.4),.03); box=max(box,-sdBox(q-vec3(0.,.1,0.),vec3(.55,.34,.33),.02)); HIT(box,${PART.treasure},25,vec4(q,1.))
    vec3 l=q-vec3(0.,.32,-.4); l.yz*=rot(.62); l.z-=.4; float lid=max(length(vec2(l.y,l.z))-.4,-l.y); lid=max(lid,abs(l.x)-.62); lid=max(lid,-max(length(vec2(l.y,l.z))-.33,abs(l.x)-.55)); HIT(lid,${PART.treasure},25,vec4(l,2.))
    vec3 s=vec3(abs(abs(q.x)-.42),q.yz); dd=sdBox(s,vec3(.045,.335,.415),.01); dd=max(dd,-sdBox(q-vec3(0.,.1,0.),vec3(.7,.34,.33),.02)); HIT(dd,${PART.treasure},20,z)
    s=vec3(abs(abs(l.x)-.42)-.045,l.yz); dd=max(max(abs(length(vec2(l.y,l.z))-.4)-.02,-l.y),s.x); HIT(dd,${PART.treasure},20,z)
    dd=sdBox(q-vec3(0.,.2,.41),vec3(.1,.12,.03),.02); HIT(dd,${PART.treasure},20,z)
    dd=sdEll(q-vec3(0.,.16,0.),vec3(.52,.2,.32)); vec3 c=q*9.; dd-=.03*sin(c.x*1.7)*sin(c.z*2.)*sin(c.y); HIT(dd*.7,${PART.treasure},26,z) }
  else if(k==6){ vec3 q=p-vec3(0.,.3,0.); q.xy*=rot(-.3); q.yz*=rot(.6); dd=sdGem(q,.7); HIT(dd,${PART.treasure},23,z) }
  else if(k==7){ // crown
    vec3 q=p-vec3(0.,.12,0.); q.xy*=rot(-.24); q.yz*=rot(.3); float r=length(q.xz); float R=.46+.12*q.y; float a=atan(q.z,q.x); float aa=mod(a+PI/5.,2.*PI/5.)-PI/5.;
    float top=.24+.38*pow(max(0.,1.-abs(aa)*1.7),1.1); dd=max(abs(r-R)-.03,max(q.y-top,-q.y-.02)); HIT(dd*.6,${PART.treasure},20,z)
    dd=sdTorus(q-vec3(0.,.03,0.),vec2(.47,.055)); HIT(dd,${PART.treasure},20,z)
    vec3 g=vec3(cos(aa)*r,q.y,sin(aa)*r); dd=length(g-vec3(.54,.66,0.))-.07; HIT(dd,${PART.treasure},27,z)
    dd=sdEll(g-vec3(.5,.2,0.),vec3(.05,.09,.07)); HIT(dd,${PART.treasure},24,z)
    float bb=mod(a,2.*PI/5.)-PI/5.; g=vec3(cos(bb)*r,q.y,sin(bb)*r); dd=length(g-vec3(.5,.16,0.))-.045; HIT(dd,${PART.treasure},22,z) }
  else if(k==8){ // the moonstone: a glowing orb in a golden cradle
    vec3 q=p-vec3(0.,.5,0.); dd=length(q)-.36; HIT(dd,${PART.treasure},28,z)
    dd=sdTorus(p-vec3(0.,.2,0.),vec2(.26,.055)); HIT(dd,${PART.treasure},20,z)
    float a=atan(p.z,p.x),r=length(p.xz); a=mod(a+PI/4.,PI/2.)-PI/4.; vec3 g=vec3(cos(a)*r,p.y,sin(a)*r); dd=sdHorn(g,vec3(.24,.05,0.),vec3(.52,.32,0.),vec3(.34,.72,0.),.055,.02).x; HIT(dd,${PART.treasure},20,z)
    dd=max(length(vec2(length(p.xz),(p.y-.02)*2.))-.34,-p.y); HIT(dd,${PART.treasure},20,z) }
}
uniform vec4 uSpot[9];  // treasure places: xyz, turn

// ── one wing ──
void wing(vec3 p,vec3 w[9],int part,inout float d){
  float dd=sdCone2(p,w[0],w[1],.19,.13); dd=smin(dd,sdCone2(p,w[1],w[2],.13,.105),.08); HIT(dd,part,4,vec4(0.))
  dd=sdHorn(p,w[2],w[2]+vec3(-.08,.3,.05),w[2]+vec3(-.02,.52,.1),.085,.008).x; HIT(dd,part,3,vec4(.5))
  for(int i=0;i<5;i++){ vec3 a=w[2],b=w[3+i],m=mix(a,b,.5)+normalize(cross(b-a,vec3(0.,0.,1.))+1e-4)*.0; dd=sdCone2(p,a,b,.075,.018); HIT(dd,part,4,vec4(0.)) }
  for(int i=0;i<5;i++){ vec3 A=w[3+i]-w[2],B=w[4+i]-w[2],q=p-w[2]; vec3 n=normalize(cross(A,B)); if(n.z<0.) n=-n; float pn=dot(q,n); q-=pn*n;
    float aa=dot(A,A),ab=dot(A,B),bb=dot(B,B),qa=dot(q,A),qb=dot(q,B),det=aa*bb-ab*ab; float u=(bb*qa-ab*qb)/det,v=(aa*qb-ab*qa)/det; float s=u+v,t=clamp(v/max(s,1e-3),0.,1.);
    float arch=sin(PI*t); float lim=1.-.2*arch; pn-=uSag*arch*clamp(s,0.,1.); float L=min(length(A),length(B)); float inn=max(max(-u,-v)*L*.6,(s-lim)*L*.9);
    dd=length(vec2(max(inn,0.),pn))-.016; dd*=.62; HIT(dd,part,5,vec4(s,t,float(i),arch)) } }

// ── the head (local: z forward, y up, |x| mirrored) ──
void head(vec3 wp,inout float d){
  vec3 p=(wp-uHeadPos)*uHeadRot/uHeadS; float S=uHeadS; float far=length(p-vec3(0.,.3,0.))-2.3; if(far>.4){ if(far*S<d&&!gTrack) d=min(d,far*S); return; }
  vec3 q=vec3(abs(p.x),p.yz); float dd;
  // skull, muzzle, cheeks
  float sk=sdEll(p-vec3(0.,.06,-.12),vec3(.56,.5,.66));
  vec3 m=p; m.y*=1.12; float mz=sdCone2(m,vec3(0.,.0,.3),vec3(0.,-.07,1.12),.42,.3)*.92; sk=smin(sk,mz,.28);
  sk=smin(sk,sdEll(p-vec3(0.,.05,1.24),vec3(.35,.175,.2)),.16);                       // nose
  sk=smin(sk,sdEll(q-vec3(.38,-.12,.02),vec3(.27,.27,.38)),.18);                      // cheeks
  float brow=sdCone2(q,vec3(.23,.37+uBrow*.09,.58),vec3(.5,.43-uBrow*.05,.02),.075,.13); sk=smin(sk,brow,.12);
  sk=smin(sk,sdCone2(p,vec3(0.,.33,.55),vec3(0.,.2,1.1),.07,.05),.18);                 // bridge
  sk=smax(sk,-(length((q-vec3(.17,.13,1.41))*vec3(1.,1.3,.8))-.058),.05);              // nostrils
  sk=smax(sk,-(length(q-vec3(.41,.17,.36))-.215),.05);                                 // sockets
  // lower jaw, hinged
  vec3 j=p-vec3(0.,-.16,-.1); j.yz*=rot(-uJaw); j+=vec3(0.,-.16,-.1); vec3 jq=vec3(abs(j.x),j.yz);
  float jw=sdCone2(j*vec3(1.,1.15,1.),vec3(0.,-.36,.05),vec3(0.,-.42,1.02),.32,.2)*.9; jw=smin(jw,sdEll(j-vec3(0.,-.4,1.08),vec3(.17,.12,.14)),.1);
    if(uJaw>.02){ sk=smax(sk,-(sdEll(p-vec3(0.,-.27,.75),vec3(.3,.16,.62))),.05); jw=smax(jw,-(sdEll(j-vec3(0.,-.2,.72),vec3(.25,.15,.56))),.05); }
  if(uJaw<.1){ float lineY=q.y+.30-.16*smoothstep(.75,.15,q.z)*(.45+uSmile); float cut=length(vec2(lineY,0.))-.012; sk=smax(sk,-smax(cut,-(q.z-.12),.04),.03); }
  float hd=uJaw>.02?smin(sk,jw,.05):smin(sk,jw,.035);
  HIT(hd*S*.85,${PART.head},(jw<sk-.004)?2:1,vec4(p,jw<sk?1.:0.))
  // eye and lids
  vec3 ec=vec3(.405,.17,.35); float eye=length(q-ec)-.2; HIT(eye*S,${PART.head},6,vec4((p-vec3(sign(p.x)*ec.x,ec.yz))/.2,sign(p.x)))
  vec3 e=q-ec; vec3 ax=normalize(vec3(.75,.1,.62)); // where the eye looks out of the head
  vec3 up=normalize(vec3(-.08,1.,-.12)-ax*dot(vec3(-.08,1.,-.12),ax)); float ang=atan(dot(e,up),dot(e,ax));
  float upper=.13-uLid*.0, open=uLid; float lidD=length(e)-.226; float across=dot(e,cross(up,ax))/.2; float cutU=mix(-.42,.55,open)+uSmile*(.22-.42*across*across), cutL=mix(mix(-.42,-.6,open),-.26-.38*across*across,uSmile);
  float lu=smax(lidD,-(ang-cutU)*.2,.02), ll=smax(lidD,(ang-cutL)*.2,.02); float lid=min(lu,ll); float sag=ang+.30+.5*pow(abs(dot(e,cross(up,ax)))/.2,2.)*-.32; if(open<.02) lid=lidD+.02*exp(-pow(sag*13.,2.));
  HIT(lid*S*.85,${PART.head},7,vec4(open<.02?sag:ang,cutU,dot(e,up),length(e)))
  // horns
  vec2 h=sdHorn(q,vec3(.27,.4,-.22),vec3(.5,1.02,-.55),vec3(.62,1.2,-1.55),.165,.012); h.x-=.007*sin(h.y*52.)*(1.-h.y); HIT(h.x*S*.85,${PART.head},3,vec4(h.y,0.,0.,0.))
  h=sdHorn(q,vec3(.5,.16,-.34),vec3(.85,.3,-.62),vec3(1.02,.34,-1.1),.09,.01); HIT(h.x*S*.9,${PART.head},3,vec4(h.y,0.,0.,0.))
  h=sdHorn(q,vec3(.48,-.24,-.2),vec3(.72,-.36,-.42),vec3(.86,-.36,-.78),.075,.01); HIT(h.x*S*.9,${PART.head},3,vec4(h.y,0.,0.,0.))
  h=sdHorn(p,vec3(0.,.16,1.1),vec3(0.,.38,1.12),vec3(0.,.5,1.0),.085,.012); HIT(h.x*S*.9,${PART.head},3,vec4(h.y,0.,0.,0.))
  for(int i=0;i<3;i++){ float f=float(i); vec3 b=vec3(0.,.44+.06*f,.34-.27*f); dd=sdCone2(p,b,b+vec3(0.,.17+.05*f,-.13),.07,.008); HIT(dd*S*.9,${PART.head},3,vec4(.4)) }
  // cheek fin between the lower horns
  { vec3 A=vec3(.98,.33,-1.02)-vec3(.46,-.04,-.22),B=vec3(.82,-.36,-.7)-vec3(.46,-.04,-.22),v=q-vec3(.46,-.04,-.22); vec3 n=normalize(cross(A,B)); float pn=dot(v,n); v-=pn*n; float aa=dot(A,A),ab=dot(A,B),bb=dot(B,B),qa=dot(v,A),qb=dot(v,B),det=aa*bb-ab*ab; float u=(bb*qa-ab*qb)/det,w=(aa*qb-ab*qa)/det,s=u+w,t=clamp(w/max(s,1e-3),0.,1.);
    pn-=.05*sin(PI*t*3.)*s*.5; dd=length(vec2(max(max(max(-u,-w)*.6,(s-(1.-.22*abs(sin(PI*t*2.))))*.7),0.),pn))-.014; HIT(dd*S*.65,${PART.head},5,vec4(s,t*2.,0.,.5)) }
  // fangs, and the whole row when the mouth is open
  dd=sdCone2(q,vec3(.2,-.2,1.12),vec3(.205,-.36,1.15),.038,.006); HIT(dd*S,${PART.head},8,vec4(0.))
  if(uJaw>.1){ for(int i=0;i<5;i++){ float f=float(i); vec3 b=vec3(.24+.02*f,-.19,.95-.16*f); dd=sdCone2(q,b,b+vec3(0.,-.12,.01),.032,.005); HIT(dd*S,${PART.head},8,vec4(0.)) b=vec3(.17+.016*f,-.27,1.02-.17*f); dd=sdCone2(jq,b,b+vec3(0.,.13,0.),.032,.005); HIT(dd*S,${PART.head},8,vec4(0.)) }
    dd=sdEll(j-vec3(0.,-.31,.62),vec3(.15,.05,.45)); HIT(dd*S*.8,${PART.head},9,vec4(0.)) }
}

float map(vec3 p,int mask){
  float d=1e4,dd; vec4 uv;
  if((mask&${PART.pile})!=0){ dd=sdPile(p,uv); HIT(dd,${PART.pile},10,uv) }
  if((mask&${PART.body | PART.tip | PART.neck})!=0){
    float best=1e4; int bi=0; float bh=0.;
    for(int i=0;i<uSpineN-1;i++){ vec3 pa=p-uSpine[i].xyz,ba=uSpine[i+1].xyz-uSpine[i].xyz; float h=clamp(dot(pa,ba)/dot(ba,ba),0.,1.); float e=length(pa-ba*h)-mix(uSpine[i].w,uSpine[i+1].w,h);
      float at=float(i)+h; int part=at<uNeckAt?${PART.neck}:(at>uTipAt?${PART.tip}:${PART.body}); if((mask&part)==0) continue; if(e<best){ best=e; bi=i; bh=h; } }
    if(best<1e3){ float at=float(bi)+bh; int part=at<uNeckAt?${PART.neck}:(at>uTipAt?${PART.tip}:${PART.body}); 
      if(gTrack&&best*.92<d){ vec3 c=mix(uSpine[bi].xyz,uSpine[bi+1].xyz,bh),t=normalize(mix(uTan[bi],uTan[bi+1],bh)),u=mix(uUp[bi].xyz,uUp[bi+1].xyz,bh); u=normalize(u-t*dot(u,t)); vec3 s=cross(t,u),q=normalize(p-c); gUV=vec4(atan(dot(q,s),dot(q,u)),mix(uUp[bi].w,uUp[bi+1].w,bh)+dot(p-c,t)/mix(uSpine[bi].w,uSpine[bi+1].w,bh),at,0.); d=best*.92; gPart=part; gMat=0; }
      d=min(d,best*.92); }
    for(int i=0;i<uSpikeN;i++){ int part=int(uSpikeS[i].w); if((mask&part)==0) continue; vec3 q=p-uSpikeA[i].xyz; if(dot(q,q)>1.6) { d=min(d,length(q)-.95); continue; } q+=uSpikeS[i].xyz*dot(q,uSpikeS[i].xyz)*1.2; vec3 b=uSpikeB[i].xyz-uSpikeA[i].xyz; float h=clamp(dot(q,b)/dot(b,b),0.,1.); dd=(length(q-b*h)-mix(uSpikeA[i].w,uSpikeB[i].w,h))*.45; HIT(dd,part,3,vec4(h,0.,0.,0.)) } }
  if((mask&${PART.legs})!=0){ float l=1e4; for(int i=0;i<uLimbN;i++) l=smin(l,sdCone2(p,uLimbA[i].xyz,uLimbB[i].xyz,uLimbA[i].w,uLimbB[i].w),.09); HIT(l*.9,${PART.legs},4,vec4(1.))
    for(int i=0;i<uClawN;i++){ dd=sdCone2(p,uClawA[i].xyz,uClawB[i].xyz,uClawA[i].w,uClawB[i].w); HIT(dd,${PART.legs},3,vec4(.6)) } }
  if((mask&${PART.wing})!=0) wing(p,uWing,${PART.wing},d);
  if((mask&${PART.farWing})!=0) wing(p,uFar,${PART.farWing},d);
  if((mask&${PART.head})!=0) head(p,d);
  if((mask&${PART.treasure})!=0){ vec4 s=uSpot[uTreasure]; vec3 q=p-s.xyz; if(length(q)>1.6) d=min(d,length(q)-1.25); else { q.xz*=rot(s.w); treasure(uTreasure,q,d); } }
  return d; }

vec3 normalAt(vec3 p,int mask,float e){ vec2 k=vec2(1.,-1.); return normalize(k.xyy*map(p+k.xyy*e,mask)+k.yyx*map(p+k.yyx*e,mask)+k.yxy*map(p+k.yxy*e,mask)+k.xxx*map(p+k.xxx*e,mask)); }
float shadow(vec3 o,vec3 dir,int mask){ float r=1.,t=.05; for(int i=0;i<60;i++){ float h=map(o+dir*t,mask); r=min(r,9.*h/t); t+=clamp(h,.03,.35); if(r<.004||t>7.) break; } r=clamp(r,0.,1.); return r*r*(3.-2.*r); }
float ao(vec3 p,vec3 n,int mask){ float o=0.,s=1.; for(int i=0;i<6;i++){ float h=.03+.17*float(i); o+=(h-min(map(p+n*h,mask),h))*s; s*=.72; } return clamp(1.-.95*o,0.,1.); }

// Overlapping dragon scales. q.x runs round the body (whole numbers = one scale), q.y towards the tail.
vec3 scales(vec2 q){ for(int j=-1;j<=1;j++){ float row=floor(q.y)+float(j); float x=q.x+.5*mod(row,2.); float c=floor(x); float lx=x-c-.5,ly=q.y-row; float edge=1.2-.75*pow(abs(lx)*2.,2.1);
    if(ly<edge&&ly>-.62){ float t=(ly+.6)/(edge+.6); float h=.35+.65*t; h-=.55*smoothstep(.12,0.,(edge-ly))+.0; h+=.16*exp(-pow(lx*9.,2.))*t; return vec3(h,hash1(vec2(c,row)),t); } } return vec3(0.,.5,0.); }
float relief(vec4 uv,int mat,vec3 p,out vec3 info){ info=vec3(0.,.5,0.);
  if(mat==0){ float back=abs(uv.x)/PI; info=scales(vec2(uv.x/(2.*PI)*26.,uv.y*3.6)); float plate=smoothstep(.70,.735,back); float r=uv.y*2.6; float pl=fract(r); float ph=.25+.75*smoothstep(0.,.75,pl)-.8*smoothstep(.86,1.,pl); return mix(info.x*.028,ph*.05,plate); }
  if(mat==1||mat==2){ vec3 q=(p-uHeadPos)*uHeadRot/uHeadS; float a=atan(q.x,q.y+.1); info=scales(vec2(a/(2.*PI)*30.,-q.z*9.+3.)); float k=smoothstep(1.12,.55,q.z); info.yz=mix(vec2(.5,.62),info.yz,k); if(mat==2) k*=.35; return info.x*.016*k; }
  if(mat==4){ info=scales(vec2(atan(p.x-floor(p.x),p.z)*3.+p.x*5.,p.y*7.+p.z*3.)); return info.x*.012; }
  return 0.; }

vec3 env(vec3 r){ // what polished things see: the moonlit roof opening, violet rock, the glow of the hoard
  float m=smoothstep(.86,.99,dot(r,normalize(uKeyDir))); vec3 c=mix(uGround*.9,uSky*1.1,smoothstep(-.5,.7,r.y)); c+=uKeyCol*m*1.7; c+=uRimCol*.5*smoothstep(.6,1.,dot(r,normalize(uRimDir))); c+=uFillCol*.8*smoothstep(.5,1.,dot(r,normalize(uFillDir))); c+=vec3(1.,.62,.22)*.5*smoothstep(.2,.0,abs(r.y+.05)); return c; }
vec3 aces(vec3 x){ return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.); }

vec3 shade(vec3 p,vec3 rd,int part,int mat,vec4 uv,int prim){
  const int ALL=${PART.pile | PART.body | PART.tip | PART.neck | PART.legs | PART.wing | PART.farWing | PART.head};
  int lit=part==${PART.treasure}?(ALL|${PART.treasure}):ALL; if(uScene==1) lit=${PART.pile | PART.treasure};
  vec3 n=normalAt(p,prim,.0025); vec3 info; float b0=relief(uv,mat,p,info);
  if(mat<=2||mat==4){ float e=.006; vec3 g=vec3(0.); vec3 inf; bool was=gTrack; 
    for(int i=0;i<3;i++){ vec3 o=vec3(0.); o[i]=e; gTrack=true; map(p+o,prim); int m2=gMat; vec4 u2=gUV; gTrack=was; g[i]=(m2==mat)?(relief(u2,mat,p+o,inf)-b0)/e:0.; }
    g=clamp(g,-6.,6.); g-=n*dot(g,n); n=normalize(n-g*(mat==0?.62:.8)); }
  vec3 alb=vec3(.1),emi=vec3(0.); float gloss=24.,spec=.35,metal=0.,sss=0.; vec3 v=-rd;
  float grain=fbm(p*3.);
  vec3 hide=mix(vec3(.018,.15,.18),vec3(.05,.36,.37),info.z*.75+info.y*.35); hide=mix(hide,vec3(.06,.2,.36),smoothstep(.45,.7,grain)*.5);
  vec3 cream=mix(vec3(.62,.40,.17),vec3(.95,.76,.44),.5+.5*grain);
  if(mat==0){ float back=abs(uv.x)/PI; float plate=smoothstep(.70,.735,back); hide*=mix(.62,1.15,smoothstep(.0,.35,back)); hide=mix(hide,vec3(.09,.12,.33),smoothstep(.2,.0,back)*.55); float pl=fract(uv.y*2.6); alb=mix(hide,cream*mix(.75,1.05,pl),plate); gloss=mix(46.,20.,plate); spec=mix(.75,.25,plate); }
  else if(mat==1||mat==2){ vec3 q=(p-uHeadPos)*uHeadRot/uHeadS; alb=mix(hide,hide*vec3(1.25,1.2,1.1)+vec3(.01,.03,.03),smoothstep(.4,1.2,q.z)); float under=smoothstep(-.32,-.46,q.y+(mat==2?0.:.12)); if(mat==2) alb=mix(alb,cream,smoothstep(-.3,-.42,uv.y)*.95); alb=mix(alb,vec3(.09,.12,.33),smoothstep(.35,.6,q.y)*.4); gloss=40.; spec=.6;
    if(uJaw>.05){ float in1=smoothstep(.02,.0,length((q-vec3(0.,-.29,.72))/vec3(.27,.2,.6))-1.); alb=mix(alb,vec3(.35,.03,.05),in1); emi+=vec3(1.6,.45,.08)*uGlow*in1*smoothstep(1.2,.1,q.z); } 
    alb*=mix(.35,1.,smoothstep(.0,.03,abs(length((vec3(abs(q.x),q.yz)-vec3(.17,.13,1.41))*vec3(1.,1.3,.8))-.03)+.012)); }
  else if(mat==3){ float t=uv.x; alb=mix(vec3(.42,.20,.05),vec3(1.,.74,.32),smoothstep(0.,.75,t)); alb*=.85+.15*sin(t*46.); gloss=60.; spec=.8; sss=.25; }
  else if(mat==4){ alb=uv.x>.5?hide*.95:mix(vec3(.11,.07,.30),vec3(.24,.17,.50),grain); gloss=36.; spec=.5; }
  else if(mat==5){ float s=uv.x; alb=mix(vec3(.17,.09,.42),vec3(.42,.16,.48),smoothstep(.2,1.,s)); alb*=.8+.4*fbm(vec3(uv.y*9.+uv.z*7.,s*3.,2.)); float veins=smoothstep(.06,.0,abs(fract(uv.y*3.+.25*sin(s*7.+uv.z))-.5)*.4); alb=mix(alb,vec3(.6,.3,.6),veins*.18); gloss=22.; spec=.3; sss=1.; }
  else if(mat==6){ vec3 g=normalize(vec3(uGaze.x*1.,uGaze.y,uGaze.z)); g.x*=1.; vec3 dir=normalize(vec3(uv.w*.72,.02,.66)+uGaze); vec3 e=normalize(uv.xyz); float a=acos(clamp(dot(e,dir),-1.,1.)); vec3 ux=normalize(cross(vec3(0.,1.,0.),dir)); float sx=dot(e,ux),sy=dot(e,cross(dir,ux)); float iris=smoothstep(.86,.82,a); float pup=smoothstep(.03,.0,length(vec2(sx*mix(3.4,1.05,uPupil),sy*mix(1.,.9,uPupil)))-.52); 
    vec3 ir=mix(vec3(1.,.78,.2),vec3(.95,.28,.03),smoothstep(.2,.85,a))*(.75+.5*noise(vec3(atan(sy,sx)*9.,a*4.,1.))); alb=mix(vec3(.75,.62,.42),ir,iris); alb=mix(alb,vec3(.01),pup*iris); emi+=ir*iris*(1.-pup)*uGlow*1.5; emi+=ir*iris*(1.-pup)*.18; emi+=vec3(1.5)*smoothstep(.17,.13,length(vec2(sx+.20,sy-.24))); emi+=vec3(.5)*smoothstep(.09,.06,length(vec2(sx-.18,sy+.2)))*uPupil; gloss=240.; spec=1.6; }
  else if(mat==7){ alb=hide*1.12+vec3(.015,.035,.035); if(uLid<.02) alb*=mix(.12,1.,smoothstep(.0,.075,abs(uv.x))); else { alb*=mix(.25,1.,smoothstep(0.,.10,abs(uv.x-uv.y))); } gloss=44.; spec=.6; }
  else if(mat==8){ alb=vec3(1.,.93,.78); gloss=80.; spec=.8; sss=.3; }
  else if(mat==9){ alb=vec3(.75,.16,.2); emi+=vec3(1.,.2,.03)*uGlow*.35; gloss=60.; spec=.8; }
  else if(mat==10||mat==20){ float r=length(uv.xy); alb=mix(vec3(.92,.47,.08),vec3(1.,.64,.17),uv.z); if(uv.w>.5){ alb*=mix(.62,1.,smoothstep(.0,.07,abs(r-.76))); float st=cos(atan(uv.y,uv.x)*5.)*.12+.36; alb*=mix(.72,1.,smoothstep(.0,.05,abs(r-st))); } else if(mat==10) alb*=.35; metal=1.; gloss=70.; spec=1.; }
  else if(mat>=21&&mat<=24||mat==27){ vec3 c=mat==21?vec3(.06,.42,1.):mat==22?vec3(.05,.85,.38):mat==27?vec3(.95,.92,1.):vec3(1.,.07,.25); alb=c*.4; float f=pow(1.-max(dot(n,v),0.),2.); vec3 rr=refract(rd,n,.62); vec3 sh3=floor(vec3(dot(p,normalize(vec3(1.,.5,.2))),dot(p,normalize(vec3(-.6,1.,.3))),dot(p,normalize(vec3(.2,-.5,1.))))*6.5+n*3.); float k1=hash3(sh3+rr*.001); emi+=mat==27?c*.35:c*c*(.10+.35*k1)+c*pow(k1,3.)*1.0+(c*.5+.5)*smoothstep(.90,.97,k1)*.8; emi+=env(reflect(rd,n))*.45*(f+.14); gloss=200.; spec=2.2; }
  else if(mat==25){ float pl=abs(fract(uv.y*6.)-.5); alb=mix(vec3(.23,.09,.035),vec3(.42,.19,.07),fbm(vec3(uv.x*2.,uv.y*14.,uv.z*2.))); alb*=mix(.35,1.,smoothstep(.0,.09,pl)); gloss=24.; spec=.3; }
  else if(mat==26){ alb=vec3(1.,.66,.2); emi+=vec3(1.,.55,.12)*.55; metal=.7; gloss=60.; spec=1.; }
  else if(mat==28){ float f=pow(1.-max(dot(n,v),0.),1.6); float sw=fbm(p*5.+n); alb=vec3(.3,.5,.8)*.25; emi+=mix(vec3(.08,.62,.85),vec3(.42,.22,.95),smoothstep(.38,.6,sw))*(.35+1.1*sw*sw)+vec3(.5,.85,1.)*f*.6; gloss=180.; spec=2.; }

  vec3 o=p+n*.02; float occ=ao(p,n,lit); float sh=shadow(o,uKeyDir,lit); float nl=max(dot(n,uKeyDir),0.); float wrap=max((dot(n,uKeyDir)+.35)/1.35,0.);
  vec3 dif=uKeyCol*mix(nl,wrap,.25)*sh; dif+=uFillCol*max(dot(n,uFillDir)*.7+.3,0.)*occ; dif+=uSky*(.55+.45*n.y)*occ; dif+=uGround*(.55-.45*n.y)*mix(.35,1.,occ);
  float fr=pow(1.-max(dot(n,v),0.),3.5); vec3 rim=uRimCol*fr*max(dot(n,uRimDir)*.6+.5,0.)*mix(.3,1.,occ);
  vec3 h=normalize(uKeyDir+v),h2=normalize(uFillDir+v); float sp=pow(max(dot(n,h),0.),gloss)*sh+.35*pow(max(dot(n,h2),0.),gloss*.6)*occ;
  vec3 col;
  if(metal>.5){ vec3 r=reflect(rd,n); col=alb*(env(r)*mix(.35,1.15,occ)*1.15+dif*.32)+alb*uKeyCol*pow(max(dot(n,h),0.),gloss)*sh*2.6; }
  else col=alb*dif+(uKeyCol*sp*.24+env(reflect(rd,n))*(.04+.22*fr)*mix(.3,1.,occ))*spec;
  if(sss>0.){ float back=max(dot(-n,uKeyDir),0.)*.7+max(dot(rd,uKeyDir)*.5+.5,0.)*.35; col+=alb*uKeyCol*back*sss*(mat==5?vec3(1.35,.75,1.1):vec3(1.,.7,.4))*.8*mix(.35,1.,sh); }
  col+=rim*(metal>.5?.4:1.)+emi; return col; }

void main(){
  vec2 px=gl_FragCoord.xy+uTile.xy+uJitter; vec2 uv=(px*2.-uRes)/uRes.x;
  vec3 f=normalize(uTarget-uCam),r=normalize(cross(f,vec3(0.,1.,0.))),u=cross(r,f); float D=length(uTarget-uCam); vec3 rd=normalize(f*D+r*uv.x*uHalfW+u*uv.y*uHalfW);
  int prim=uShow|uHold; float t=D-6.5; bool hit=false; gTrack=false;
  for(int i=0;i<260;i++){ float h=map(uCam+rd*t,prim); if(h<.0009){ hit=true; break; } t+=h*.8; if(t>D+7.) break; }
  outColor=vec4(0.); if(!hit) return; vec3 p=uCam+rd*t; gTrack=true; map(p,prim); gTrack=false; int part=gPart,mat=gMat; vec4 guv=gUV; if((part&uShow)==0) return;
  vec3 c=shade(p,rd,part,mat,guv,prim); c*=uExp; c=aces(c); float lum=dot(c,vec3(.3,.59,.11)); c=max(mix(vec3(lum),c,1.12),0.); c=pow(c,vec3(1./2.2)); outColor=vec4(c,1.);
}`;
