/** The travelling view's drawing on the graphics card (travelView.js). */

const LENS = /* glsl */`
uniform vec3 uEye; uniform vec2 uMiddle; uniform vec3 uFrame; // frame: scale, width, height
const float FOCAL=${(450 / Math.tan(Math.PI / 12)).toFixed(5)};
vec3 there(vec2 s,float d){ return vec3((s.x-800.)*d/FOCAL,(450.-s.y)*d/FOCAL,d); }
vec4 seen(vec3 p,out float size){ float left=max(12.,p.z-uEye.z); vec2 q=(p.xy-uEye.xy)*(FOCAL/left); vec2 px=uFrame.x*(q-uMiddle); size=uFrame.x*p.z/left; return vec4(px/(uFrame.yz*.5),clamp(left/400.,0.,1.)*2.-1.,1.); }`;
const NOISE = /* glsl */`uniform sampler2D uNoise; float soft(vec2 p){ return texture(uNoise,p).r; }`;
const HASH = /* glsl */`float hash(vec2 p){ vec3 q=fract(vec3(p.xyx)*.1031); q+=dot(q,q.yzx+33.33); return fract((q.x+q.y)*q.z); }`;
/** One wind over the whole land: a gust is a broad front that crosses everything in its way, in order. `uGust`: its own clock, its strength. */
const WIND = /* glsl */`uniform vec2 uGust; float gust(vec2 w){ float f=sin(w.x*.045+w.y*.02-uGust.x*.62)*.5+.5; return (.25+.75*f*f*f)*uGust.y; }`;
const FULL = /* glsl */`#version 300 es
out vec2 vP; void main(){ vec2 p=vec2((gl_VertexID<<1)&2,gl_VertexID&2)*2.-1.; vP=p; gl_Position=vec4(p,1.,1.); }`;

export const LAND_VS = /* glsl */`#version 300 es
layout(location=0) in vec4 aSpot; // map x, map y, distance, how far along the road the nearest stretch is
uniform vec4 uPainted; ${LENS}
out vec2 vUv; out vec2 vWorld; out float vAlong; out vec2 vScreen;
void main(){ vec3 p=there(aSpot.xy,aSpot.z); float size; gl_Position=seen(p,size); vUv=(aSpot.xy-uPainted.xy)/uPainted.zw; vWorld=vec2(p.x,151.47-.45399*p.y-.89101*p.z); vAlong=aSpot.w; vScreen=gl_Position.xy; }`;

export const LAND_FS = /* glsl */`#version 300 es
precision highp float; in vec2 vUv; in vec2 vWorld; in float vAlong; in vec2 vScreen; out vec4 o;
uniform sampler2D uLand,uNext,uMoves; uniform float uT,uReached,uShade,uNight,uCalm,uMix,uWet,uFlash; uniform vec2 uGrade; uniform vec3 uSunHue,uMist; uniform vec4 uWash; ${NOISE} ${WIND} ${HASH}
void main(){
  vec4 m=texture(uMoves,vUv); vec2 uv=vUv; float g=gust(vWorld);
  if(uCalm<.5){
    vec2 w=vWorld*.055; vec2 wave=vec2(soft(w+uT*vec2(.011,.017)),soft(w*1.3-uT*vec2(.014,.009)+.4))-.5;
    uv+=wave*m.g*vec2(.0022,.0034);
    float sway=(soft(vWorld*.09+uGust.x*.05)-.5)*1.5+sin(uGust.x*2.1+vWorld.x*1.7+vWorld.y*.9)*.35; uv+=vec2(sway,sway*.25)*m.r*g*.00105;
  }
  vec4 c=texture(uLand,uv,-.55);
  // The next light of the day comes over the land like the light itself: slowly, and first where the sun is.
  if(uMix>0.) c=mix(c,texture(uNext,uv,-.55),smoothstep(0.,1.,clamp(uMix*1.5-vUv.x*.5,0.,1.)));
  if(c.a<.004) discard;
  if(uCalm<.5){
    float spark=soft(vWorld*vec2(.34,.62)+uT*vec2(.010,.026))*soft(vWorld*vec2(.27,.55)-uT*vec2(.013,.019)+.3); float patchy=smoothstep(.42,.68,soft(vWorld*.021+uT*.006)); c.rgb+=uSunHue*smoothstep(.36,.62,spark)*m.g*patchy*.5*(1.-uWet*.6);
    float fall=soft(vec2(vWorld.x*.16,vUv.y*2.6-uT*.42)); c.rgb=mix(c.rgb,c.rgb*.72+fall*.55,m.b*.75);
    // The gust shows on the leaves as it passes.
    c.rgb*=1.+m.r*(g-.55)*.13;
    // Rain on the lake and the river: rings that open and fade.
    if(uWet>.02&&m.g>.3){ vec2 q=vWorld*vec2(.95,1.7); vec2 at=floor(q); float r=hash(at); float age=fract(uT*(.7+r*.5)+r*9.); float ring=smoothstep(.11,.02,abs(length(fract(q)-.5)-age*.44))*(1.-age); c.rgb+=ring*step(r,uWet)*.34*(uMist+.2)*m.g; }
  }
  float cloud=smoothstep(.47,.66,soft(vWorld*.0042+uGust.x*vec2(-.0021,.0007))*.68+soft(vWorld*.011+uGust.x*vec2(-.004,.001))*.32); c.rgb*=1.-cloud*uShade*c.a;
  // What the weather does to the colours; lightning lifts all of it for a blink.
  c.rgb=mix(vec3(dot(c.rgb,vec3(.3,.59,.11))),c.rgb,uGrade.x)*uGrade.y; c.rgb=mix(c.rgb,uWash.rgb*c.a,uWash.a); c.rgb+=c.rgb*uFlash*vec3(.8,.9,1.25)+uFlash*.05*c.a;
  // Land nobody has reached sleeps in mist.
  float drift=soft(vWorld*.012+uT*vec2(.0035,.001))*.6+soft(vWorld*.03-uT*.004)*.4; float asleep=smoothstep(uReached+3.,uReached+17.,vAlong+(drift-.5)*16.);
  vec3 grey=vec3(dot(c.rgb,vec3(.3,.59,.11))); c.rgb=mix(c.rgb,mix(grey,uMist,.55+.3*drift)*c.a,asleep*.62);
  // The painting's own ends dissolve in the air.
  float brim=vUv.x+((soft(vec2(vUv.x*1.1,vUv.y*.55)+uT*.0012)-.5)*.10+(soft(vUv*vec2(3.1,1.9)-uT*.0021)-.5)*.045)*smoothstep(.2,.02,min(vUv.x,1.-vUv.x)); float ends=smoothstep(.02,.085,brim)*smoothstep(.98,.915,brim); c.rgb=mix(uMist*c.a,c.rgb,mix(.25,1.,ends));
  c.rgb*=1.-.17*smoothstep(.6,1.5,length(vScreen*vec2(.86,.92)));
  o=c*smoothstep(.012,.05,brim)*smoothstep(.988,.95,brim)*smoothstep(0.,.012,min(vUv.x,1.-vUv.x)); }`;

export const SKY_VS = FULL;
export const SKY_FS = /* glsl */`#version 300 es
precision highp float; in vec2 vP; out vec4 o; ${LENS} ${NOISE} ${HASH}
uniform vec3 uTop,uLow,uSunHue; uniform vec4 uSun,uMoon,uBolt; uniform float uT,uNight,uStars,uCover,uFlash; // sun: map x, map y, size, glow; moon: x, y, size, age; bolt: x, seed, foot, light
void main(){ vec2 q=vP*uFrame.yz*.5/uFrame.x+uMiddle; vec2 s=vec2(800.+q.x*.94,450.-q.y);
  float h=smoothstep(330.,-150.,s.y); vec3 c=mix(uLow,uTop,pow(h,.85)); float d=distance(s,uSun.xy);
  c+=uSunHue*(exp(-d/150.)*.42+exp(-d/420.)*.24)*uSun.w; if(uSun.z>1.) c=mix(c,vec3(1.,.985,.93),smoothstep(uSun.z,uSun.z-3.,d));
  if(uStars>.01){ vec2 cell=floor(s/7.); vec2 r=vec2(hash(cell+3.),hash(cell+71.)); float star=step(.86,r.x)*(.35+.65*fract(r.y*7.3))*smoothstep(1.1+.7*fract(r.x*31.),.15,distance(fract(s/7.)*7.,2.+r.yy*3.*vec2(1.,.7))); c+=star*uStars*h*(.55+.45*sin(uT*1.7+r.y*60.)); }
  // The real moon of tonight: its lit side and the pale rest of the disc.
  if(uMoon.z>1.){ vec2 p=(s-uMoon.xy)/uMoon.z; float e=length(p); c+=vec3(.62,.70,1.)*(exp(-e*e*.16)*.20+exp(-e*.55)*.16);
    float w=sqrt(max(0.,1.-p.y*p.y)); float k=cos(6.28318*uMoon.w); float side=uMoon.w<.5?p.x-k*w:-p.x-k*w; float lit=smoothstep(-.07,.09,side); float disc=smoothstep(1.,.95,e);
    float marks=smoothstep(.44,.60,soft(p*.11+.3)); vec3 face=mix(vec3(1.,.985,.92),vec3(.84,.86,.93),marks*.55)*(1.-.12*e*e); c=mix(c,mix(c*.82+vec3(.05,.06,.12),face,lit),disc); }
  float wisp=soft(vec2(s.x*.0011+uT*.0006,s.y*.0052)); c+=uLow*smoothstep(.5,.75,wisp)*.13*(1.-uNight*.7);
  // Under a full cover the cloud hangs over everything, heavy and slow.
  if(uCover>.5){ float roof=soft(vec2(s.x*.0016+uT*.0009,s.y*.0060+uT*.0003))*.62+soft(vec2(s.x*.0041-uT*.0013,s.y*.0127))*.38; c=mix(c,mix(uLow,uTop,smoothstep(.36,.66,roof))*mix(1.05,.86,roof),(uCover-.5)*1.5*smoothstep(330.,60.,s.y)); }
  c+=uFlash*vec3(.34,.38,.52);
  if(uBolt.w>.01){ float way=(soft(vec2(s.y*.0043,uBolt.y))-.5)*190.+(soft(vec2(s.y*.021,uBolt.y+.3))-.5)*46.; float x=abs(s.x-uBolt.x-way); float down=smoothstep(uBolt.z,uBolt.z-14.,s.y); c+=(smoothstep(2.6,.5,x)*vec3(1.4,1.5,1.7)+exp(-x*.055)*vec3(.40,.44,.85))*down*uBolt.w;
    float fork=(soft(vec2(s.y*.009,uBolt.y+.61))-.5)*150.+(s.y-20.)*.42; float y=abs(s.x-uBolt.x-way*.4-fork); c+=smoothstep(1.7,.3,y)*vec3(1.,1.1,1.4)*smoothstep(20.,34.,s.y)*smoothstep(uBolt.z-28.,uBolt.z-60.,s.y)*uBolt.w*.8; }
  c*=1.-.2*smoothstep(.6,1.5,length(vP*vec2(.86,.92))); o=vec4(c,1.); }`;

/** The road's light: a warm glow as far as the first party has come, dots beyond, and lights that run ahead. */
export const ROAD_VS = /* glsl */`#version 300 es
layout(location=0) in vec4 aSpot; layout(location=1) in vec2 aSide; ${LENS} out float vAlong; out float vSide; out float vLength;
void main(){ float size; gl_Position=seen(there(aSpot.xy,aSpot.z),size); vAlong=aSpot.w; vSide=aSide.x; vLength=aSide.y; }`;
export const ROAD_FS = /* glsl */`#version 300 es
precision highp float; in float vAlong; in float vSide; in float vLength; out vec4 o; uniform float uT,uReached,uNight,uShow; uniform vec3 uLit; // lit: a stretch that is being shown, from, to, how much
vec3 hue(float a){ vec3 c=vec3(1.,.66,.32); c=mix(c,vec3(.55,.86,1.),smoothstep(27.,33.,a)); c=mix(c,vec3(1.,.83,.34),smoothstep(57.,63.,a)); c=mix(c,vec3(.83,.62,1.),smoothstep(82.,88.,a)); return mix(c,vec3(1.,.88,.56),step(100.,a)*smoothstep(100.,112.,a)); }
void main(){ float e=abs(vSide); vec3 c=hue(vAlong); float done=smoothstep(uReached+.35,uReached-.35,vAlong);
  float glow=exp(-e*e*5.)*.30+exp(-e*e*42.)*.42; float run=fract(vLength/210.-uT*.16); float light=pow(run,16.)*smoothstep(1.,.95,run)*exp(-e*e*18.)*1.2;
  float dot1=smoothstep(.30,.16,length(vec2((fract(vLength/11.)-.5)*1.1,vSide*.95))); float a=mix(dot1*.55,glow+light,done);
  float lit=uLit.z*smoothstep(uLit.x-.3,uLit.x+.3,vAlong)*smoothstep(uLit.y+.3,uLit.y-.3,vAlong); float head=uLit.z*exp(-abs(vAlong-uLit.y)*1.3)*step(vAlong,uLit.y+.2); a+=lit*exp(-e*e*7.)*.75+head*exp(-e*e*4.)*1.3;
  a*=uShow*mix(1.,1.25,uNight); o=vec4(mix(c,vec3(1.),clamp(light*.5*done+head*.6,0.,1.))*a,a*mix(.75,.25,done));
  // In the bright sky light alone would vanish: there the Way is a band of gold with a pale edge.
  if(vAlong>100.){ float band=smoothstep(.62,.40,e); float rim=smoothstep(1.,.55,e)*.55; vec3 gold=mix(vec3(1.,.70,.16),vec3(1.,.93,.62),exp(-e*e*16.)); gold=mix(gold,vec3(1.),light*.8); vec3 pale=vec3(1.,.97,.90); float on=max(band,rim)*done; float rest=max(rim*.7,dot1*.95)*(1.-done); float k=(on+rest)*uShow; o=vec4(mix(pale,gold,band*done)*k,k); } }`;

/** Everything small that moves: one drawing for all of it. Kinds: 0 a picture, 1 a flag, 2 a glow, 3 a hero's part, 4 confetti, 5 a star, 6 a ring of light, 7 a flame. */
export const PIECE_VS = /* glsl */`#version 300 es
layout(location=0) in vec4 iSpot; layout(location=1) in vec4 iShape; layout(location=2) in vec4 iPart; layout(location=3) in vec4 iTint; layout(location=4) in vec4 iPlane;
${LENS} out vec2 vUv; out vec2 vQ; flat out vec4 vTint; flat out float vKind; flat out float vSeed;
void main(){ vec2 q=vec2(gl_VertexID&1,gl_VertexID>>1); vQ=q; vUv=mix(iPart.xy,iPart.zw,q); vTint=iTint; vKind=iShape.w; vSeed=iSpot.w;
  vec2 c=(q-vec2(.5))*iShape.xy; float s=sin(iShape.z),k=cos(iShape.z); c=vec2(c.x*k-c.y*s,c.x*s+c.y*k); c=vec2(iPlane.x*c.x+iPlane.z*c.y,iPlane.y*c.x+iPlane.w*c.y);
  if(iSpot.z<=0.){ gl_Position=vec4(((iSpot.xy+c)/uFrame.yz*2.-1.)*vec2(1.,-1.),0.,1.); return; }
  float size; vec4 at=seen(there(iSpot.xy,iSpot.z),size); at.xy+=c*size/(uFrame.yz*.5)*vec2(1.,-1.); gl_Position=at; }`;
export const PIECE_FS = /* glsl */`#version 300 es
precision highp float; in vec2 vUv; in vec2 vQ; flat in vec4 vTint; flat in float vKind; flat in float vSeed; out vec4 o; uniform sampler2D uAtlas,uHeroes,uNoise; uniform vec3 uAir; uniform vec2 uGust; uniform float uT,uFlash;
void main(){
  if(vKind>2.5){
    if(vKind<3.5){ vec4 c=texture(uHeroes,vUv,-.4); o=vec4(c.rgb*vTint.rgb*uAir*(1.+uFlash*.7),c.a)*vTint.a; return; }
    if(vKind<4.5){ vec2 d=abs(vQ-.5); float a=smoothstep(.5,.42,max(d.x,d.y)); o=vec4(vTint.rgb*a,a)*vTint.a; return; }
    if(vKind<5.5){ vec2 d=abs(vQ-.5)*2.; float r=length(d); float ray=exp(-d.x*d.y*46.)*smoothstep(1.,.1,r); float a=(ray+exp(-r*r*14.)*.9)*vTint.a; o=vec4(mix(vTint.rgb,vec3(1.),exp(-r*r*20.))*a,a*vSeed); return; }
    // A fire: three tongues inside each other, licked upwards by the same rising air; the seed tells two fires apart, the tint its heat.
    if(vKind>6.5){ float x=(vQ.x-.5)*2.; float y=1.-vQ.y; float s=vSeed*3.7; float r1=texture(uNoise,vec2(x*.13+s,y*.17-uT*.31)).r-.5; float r2=texture(uNoise,vec2(x*.31-s,y*.34-uT*.62)).r-.5; float lick=(r1*1.5+r2*.9)*y*(1.15-.3*y); x+=lick*.95+sin(uT*2.3+s)*.05*y;
      float body=(1.-pow(y,1.25))*(.34+.66*smoothstep(0.,.24,y))*.78; float tongues=.5+.5*sin(vQ.x*13.+r1*7.+s); float edge=body*(1.-.42*tongues*y)-abs(x);
      float outer=smoothstep(-.02,.13,edge); float mid=smoothstep(.10,.27,edge-y*.10); float core=smoothstep(.25,.46,edge-y*.24);
      vec3 c=mix(vec3(.93,.24,.05),vec3(1.,.55,.10),mid); c=mix(c,vec3(1.,.90,.46),core); c=mix(c,vec3(1.,.40,.07),smoothstep(.45,.95,y)*(1.-core)*.6); c*=vTint.rgb; float a=outer*smoothstep(0.,.05,y)*smoothstep(1.,.8,y)*smoothstep(1.,.74,abs(vQ.x-.5)*2.)*vTint.a; o=vec4(c*a,a*mix(.72,.96,mid)); return; }
    float r=length(vQ-.5)*2.; float a=(smoothstep(.16,.0,abs(r-.82))*.8+smoothstep(.82,.2,r)*.10*step(r,.82))*vTint.a; o=vec4(vTint.rgb*a,a*vSeed); return; }
  if(vKind>1.5){ float d=length(vQ-.5)*2.; float a=exp(-d*d*4.5)*smoothstep(1.,.75,d)*vTint.a; o=vec4(vTint.rgb*a,a*max(.12,vSeed)); return; } // a glow's seed: how much it covers what is behind it
  if(vKind>.5){ float x=vQ.x; float ph=x*5.6-uGust.x*5.2+vSeed; float y=vQ.y-.5+sin(ph)*.13*x; float tail=.37-.05*x; float cut=1.-smoothstep(.0,.03,x-(.74+abs(y)*.7)); float a=smoothstep(tail,tail-.05,abs(y))*cut; vec3 c=vTint.rgb*(.88+.26*cos(ph)); o=vec4(c*uAir*a,a)*vTint.a; return; }
  vec4 c=texture(uAtlas,vUv,-.3); o=vec4(c.rgb*vTint.rgb*uAir*(1.+uFlash*.7),c.a)*vTint.a; }`;

/** What falls and drifts between the eye and the land, and the dusk that falls round a great moment. */
export const GLASS_VS = FULL;
export const GLASS_FS = /* glsl */`#version 300 es
precision highp float; in vec2 vP; out vec4 o; ${LENS} ${NOISE} ${HASH}
uniform vec4 uFall,uDusk,uBow; uniform vec3 uMist; uniform vec2 uDrift; uniform float uT,uFlash,uNight,uLite; // fall: rain, snow, fog, slant; dusk: x, y, radius, how dark; bow: map x, y, radius, how bright
void over(inout vec4 a,vec3 c,float k){ a=vec4(c*k,k)+a*(1.-k); }
float drops(vec2 p,float wide,float fast,float seed){ p.x-=p.y*uFall.w; float col=floor(p.x/wide); float r=hash(vec2(col,seed)); float tall=wide*(9.+6.*r); float y=p.y/tall-uT*fast*(.8+.4*r)+r*17.; float k=hash(vec2(col,floor(y)+seed*7.)); float fx=(fract(p.x/wide)-.2-.6*k)*wide; float f=fract(y); return step(k,uFall.x*.78)*smoothstep(1.35,.25,abs(fx))*smoothstep(.25,.86,f)*smoothstep(1.,.93,f); }
float flakes(vec2 p,float size,float fast,float seed){ p-=vec2(uT*uFall.w*60.+sin(uT*.5+seed)*22.,uT*fast); vec2 at=floor(p/size); float k=hash(at+seed*13.); vec2 c=vec2(.25)+.5*vec2(k,hash(at+seed*29.+7.)); c.x+=sin(uT*(.7+k)+k*40.)*.12; return step(k,.35+uFall.y*.55)*smoothstep(.085+.05*k,.02,length(fract(p/size)-c)); }
void main(){ vec2 px=(vP*vec2(.5,-.5)+.5)*uFrame.yz; vec4 a=vec4(0.);
  if(uBow.w>.01){ vec2 q=vP*uFrame.yz*.5/uFrame.x+uMiddle; vec2 s=vec2(800.+q.x*.97,450.-q.y); float d=distance(s,uBow.xy)-uBow.z; float k=d/30.; vec3 c=clamp(vec3(1.5-abs(k-.86)*3.2,1.35-abs(k-.52)*3.,1.5-abs(k-.16)*3.2),0.,1.); c.r+=smoothstep(.2,0.,abs(k-.02))*.35; float in1=smoothstep(0.,.22,k)*smoothstep(1.,.78,k); float hang=smoothstep(uBow.y,uBow.y-260.,s.y); a=vec4(c*in1,in1*.25)*uBow.w*.42*hang; }
  if(uFall.z>.01){ vec2 w=(px-uDrift*.35)/uFrame.z; float f=soft(w*vec2(.21,.40)+uT*vec2(.0062,.0004))*.6+soft(w*vec2(.55,.92)-uT*vec2(.0104,-.0012))*.4; float bank=smoothstep(.34,.72,f); float k=uFall.z*(.16+.62*bank)*(.55+.45*smoothstep(.25,.95,abs(vP.y)))*(1.-uNight*.35); over(a,uMist*(1.+uFlash*.5),k); }
  if(uFall.x>.01){ vec2 p=px-uDrift*.5; float r=drops(p,15.,2.1,1.)*.5; if(uLite<.5) r+=drops(p*1.0+vec2(40.,9.),25.,1.75,2.)*.62+drops(px-uDrift+vec2(11.,70.),47.,1.5,3.)*.8; over(a,mix(vec3(.80,.87,.97),vec3(.62,.70,.95),uNight*.7)*(1.+uFlash),min(.62,r*(.42-.10*uNight))); }
  if(uFall.y>.01){ float f=flakes(px-uDrift*.35,34.,46.,1.)*.7+flakes(px-uDrift*.6,62.,72.,2.)*.9; if(uLite<.5) f+=flakes(px-uDrift*.25,21.,33.,3.)*.5+flakes(px-uDrift*1.1,120.,118.,4.)*.75; over(a,mix(vec3(1.),vec3(.74,.80,.98),uNight*.6),min(.92,f)); }
  if(uDusk.w>.004){ float d=distance(px,uDusk.xy)/max(1.,uDusk.z); over(a,vec3(.045,.03,.14),uDusk.w*mix(smoothstep(.55,1.75,d),1.,.12)); }
  o=a; }`;

/** The way through the Portal: its light swells out of it, carries the class along, and opens on the other side. `uGo`: how far (0–1), up or down, and where the Portal stands on the screen. */
export const PASS_FS = /* glsl */`#version 300 es
precision highp float; in vec2 vP; out vec4 o; ${LENS} ${NOISE} ${HASH}
uniform vec4 uGo; uniform float uT,uLite;
void main(){ vec2 px=(vP*vec2(.5,-.5)+.5)*uFrame.yz; float p=uGo.x; vec2 mid=mix(uGo.zw,uFrame.yz*.5,smoothstep(.05,.45,p)); vec2 d=(px-mid)/uFrame.z; float r=length(d)+1e-4; float a=atan(d.y,d.x); vec2 way=d/r;
  float open=smoothstep(0.,.36,p); float wob=(soft(way*.23+uT*.05)-.5); float reach=pow(open,1.7)*2.3; float edge=reach+wob*.34*open; float in1=smoothstep(edge,edge-.10-.2*open,r);
  float out1=smoothstep(.66,1.,p); float hole=out1*out1*2.4; float rim=hole+wob*.5*out1; float left=mix(1.,smoothstep(rim-.30*out1-.02,rim+.03,r),step(.001,out1)); float k=in1*left;
  if(k<.003){ o=vec4(0.); return; }
  float fly=uT*1.5*uGo.y+p*3.*uGo.y; float z=.20/(r+.02); float turn=a+z*.42+uT*.22+p*2.2*uGo.y; vec2 ring=vec2(cos(turn),sin(turn));
  float silk=soft(ring*.17+vec2(z*.13+fly*.10,z*.05+.2)); float vein=soft(ring*.46+vec2(.7-z*.10,z*.21+fly*.19));
  vec3 c=mix(vec3(.20,.12,.56),vec3(.62,.44,1.),smoothstep(.28,.68,silk)); c=mix(c,vec3(1.,.70,.93),smoothstep(.52,.78,vein)*.55); c=mix(c,vec3(1.,.87,.55),smoothstep(.62,.80,silk*.6+vein*.4)*.8);
  c*=.72+.5*smoothstep(0.,.9,r);
  // Stars run past, long as they come near.
  int many=uLite>.5?1:3; for(int i=0;i<many;i++){ float n=26.+float(i)*22.; float u=(a+uT*.05*float(i+1))/6.28318*n; float cell=floor(u); float h=hash(vec2(mod(cell+n,n),float(i)*7.)); float w=fract(h*9.+fly*(.42+.5*h)); float at=.03+1.25*w*w*w; float tall=.015+.42*w*w; float s=smoothstep(tall,0.,abs(r-at))*smoothstep(.5,.0,abs(fract(u)-.5)*(1.1+.8*h))*smoothstep(0.,.12,w)*smoothstep(1.,.9,w); c+=s*mix(vec3(.75,.88,1.),vec3(1.,.90,.62),h)*(1.1+h); }
  float heart=exp(-r*r*mix(26.,5.,smoothstep(.2,.6,p))); c=mix(c,vec3(1.,.985,.93),heart*(.6+.4*open)); c+=exp(-abs(r-edge)*9.)*(1.-open)*vec3(1.2,1.,1.5)+exp(-abs(r-rim)*11.)*out1*vec3(1.1,.95,.8);
  c=mix(c,vec3(1.,.99,.96),exp(-pow((p-.64)*13.,2.))*.72);
  o=vec4(c*k,k); }`;
