// tools/quiet-dragon-art/caveShader.mjs — the lair under Mount Hush, sculpted as distance fields.
// uMode 0: the cavern behind the dragon (its roof opening stays see-through, the app's sky shows there);
// 1: the rocks and crystals in front, at the edges; 2: a tunnel arch with its torch, for the way in.
// The same cavern is lit three ways (uMoon, uGold, uEmber), so the app can fade between them.
export const CAVE_FRAG = `#version 300 es
precision highp float; precision highp int;
out vec4 outColor;
uniform vec2 uRes, uJitter; uniform vec4 uTile; uniform int uMode; uniform float uMoon, uGold, uEmber, uSeed, uExp;
#define PI 3.14159265
float hash3(vec3 p){ p=fract(p*.3183099+.1); p*=17.; return fract(p.x*p.y*p.z*(p.x+p.y+p.z)); }
float noise(vec3 x){ vec3 i=floor(x),f=fract(x); f=f*f*(3.-2.*f); return mix(mix(mix(hash3(i),hash3(i+vec3(1,0,0)),f.x),mix(hash3(i+vec3(0,1,0)),hash3(i+vec3(1,1,0)),f.x),f.y),mix(mix(hash3(i+vec3(0,0,1)),hash3(i+vec3(1,0,1)),f.x),mix(hash3(i+vec3(0,1,1)),hash3(i+vec3(1,1,1)),f.x),f.y),f.z); }
float fbm(vec3 p){ float a=.5,s=0.; for(int i=0;i<5;i++){ s+=a*noise(p); p=p*2.02+vec3(3.1,1.7,2.3); a*=.5; } return s; }
float ridge(vec3 p){ float a=.5,s=0.; for(int i=0;i<4;i++){ s+=a*(1.-abs(noise(p)*2.-1.)); p=p*2.1+vec3(1.3,4.1,2.7); a*=.5; } return s; }
float smin(float a,float b,float k){ float h=max(k-abs(a-b),0.)/k; return min(a,b)-h*h*k*.25; }
float smax(float a,float b,float k){ return -smin(-a,-b,k); }
mat2 rot(float a){ float c=cos(a),s=sin(a); return mat2(c,-s,s,c); }
float rock(vec3 p){ vec3 q=p+vec3(uSeed*7.); float strata=ridge(vec3(q.x*.35,q.y*.9,q.z*.35)); return 1.5*(fbm(q*.42)-.5)+.55*(strata-.5)+.13*(ridge(q*1.7)-.5); }
int gMat; vec3 gCol;
float cone(vec3 p,vec3 a,float h,float r){ vec3 q=p-a; float y=clamp(-q.y/h,0.,1.); q.x+=.12*sin(q.y*2.+a.x*5.); float rr=r*pow(1.-y,1.35)+.02; rr*=1.+.12*sin(q.y*5.+a.x*3.); float d=length(q.xz)-rr; d=max(d,-q.y-h); return d*.72; }
float prism(vec3 p,vec3 a,vec3 dir,float h,float r){ vec3 q=p-a; float y=dot(q,dir); q-=dir*y; vec3 s=normalize(cross(dir,vec3(.3,.1,1.))),t=cross(dir,s); vec2 k=vec2(dot(q,s),dot(q,t)); float ang=atan(k.y,k.x); ang=mod(ang+PI/6.,PI/3.)-PI/6.; float rr=cos(ang)*length(k); float body=max(rr-r*(.85+.15*y/h),-y); float tip=dot(vec2(rr,y-h),normalize(vec2(1.,.55))); return max(body,tip)*.85; }
void crystal(vec3 p,vec3 at,float s,vec3 col,float turn,inout float d){ vec3 q=p-at; if(length(q)>s*3.4){ d=min(d,length(q)-s*3.); return; } q.xz*=rot(turn); q/=s; float c=prism(q,vec3(0.),normalize(vec3(.06,1.,.05)),2.,.32); c=min(c,prism(q,vec3(.2,0.,.1),normalize(vec3(.55,1.,.2)),1.35,.24)); c=min(c,prism(q,vec3(-.2,0.,.1),normalize(vec3(-.6,1.,.15)),1.5,.25)); c=min(c,prism(q,vec3(.1,0.,.3),normalize(vec3(.3,1.,.8)),.9,.18)); c=min(c,prism(q,vec3(-.3,0.,.25),normalize(vec3(-1.1,1.,.5)),.85,.15)); c*=s; if(c<d){ d=c; gMat=1; gCol=col; } }
const vec3 TEAL=vec3(.10,.85,.86), VIOLET=vec3(.52,.28,1.);
const vec3 HOLE=vec3(4.2,7.4,-5.8); 
float map(vec3 p){
  float d=1e4; gMat=0;
  if(uMode==0){
    float r=rock(p);
    vec3 q=p-vec3(0.,1.2,5.); float k=length(q/vec3(14.,6.5,15.)); float room=(1.-k)*7.2+r; 
    vec3 h=p-HOLE; h.xz-=vec2(.20,-.1)*h.y; float hole=length(h.xz*vec2(.8,1.))-2.25-.55*(fbm(p*.8+4.)-.5)*2.; hole=max(hole,-(p.y-3.2)); vec3 w0=p-vec3(0.,.9,11.); vec3 wd=normalize(vec3(4.35,6.7,-7.)-vec3(0.,.9,11.)); vec3 wq=w0-wd*dot(w0,wd); float win=length(wq*vec3(.72,1.12,.9))-2.05-1.3*(fbm(p*vec3(.9,.9,.4)+7.)-.5); win=max(win,-(dot(w0,wd)-13.)); hole=smin(hole,win,.6); d=smax(room,-hole,.5);
    float floorD=p.y+2.75-.55*fbm(vec3(p.xz*.55,2.))-.25*smoothstep(3.,8.,abs(p.x)); d=smin(d,floorD,.9);
    // hanging and standing stone
    float s=1e4; s=min(s,cone(p,vec3(-6.3,7.4,-3.),4.6,.9)); s=min(s,cone(p,vec3(-4.3,7.8,-4.),3.8,.66)); s=min(s,cone(p,vec3(-2.7,7.8,-6.),2.7,.5)); s=min(s,cone(p,vec3(-8.2,5.8,-3.),3.3,.7)); s=min(s,cone(p,vec3(-.9,8.,-7.),3.4,.55)); s=min(s,cone(p,vec3(7.9,7.2,-3.),4.2,.8)); s=min(s,cone(p,vec3(-5.6,7.,-3.),2.3,.42)); s=min(s,cone(p,vec3(9.6,5.6,-2.4),2.6,.6)); s=min(s,cone(p,vec3(.9,8.2,-5.),1.7,.33)); s=min(s,cone(p,vec3(-3.6,7.6,-4.),1.5,.3));
    vec3 u=p; u.y=-u.y; s=min(s,cone(u,vec3(-7.2,3.,-5.4),2.5,.8)); s=min(s,cone(u,vec3(7.4,3.,-6.),2.9,.85)); s=min(s,cone(u,vec3(-5.6,3.,-6.6),1.5,.5)); s=min(s,cone(u,vec3(5.7,3.,-6.9),1.4,.45)); 
    d=smin(d,s+.10*(noise(p*3.)-.5),.5);
    float w=p.y+2.32; if(w<d){ d=w; gMat=2; }
    crystal(p,vec3(-5.5,-2.3,-3.8),.78,TEAL,.4,d); crystal(p,vec3(5.6,-2.3,-3.6),.72,VIOLET,1.7,d); crystal(p,vec3(-8.6,-2.35,-5.2),.95,VIOLET,2.4,d); crystal(p,vec3(8.8,-2.35,-5.4),1.,TEAL,.9,d); crystal(p,vec3(-2.9,-2.3,-7.2),.5,TEAL,2.9,d); crystal(p,vec3(2.6,-2.3,-7.6),.46,VIOLET,.2,d);
  } else if(uMode==1){
    float r=rock(p*1.3)*.6; float a=length((p.xz-vec2(-8.7-.25*sin(p.y*.7),1.5)))-1.75-.9*smoothstep(-1.5,-4.6,p.y)-.5*smoothstep(1.5,5.,p.y); float b=length((p.xz-vec2(8.8+.3*sin(p.y*.6+1.),1.5)))-1.7-1.*smoothstep(-1.4,-4.6,p.y)-.6*smoothstep(1.5,5.,p.y); d=min(a,b)+r;
    float s=length((p-vec3(-6.7,-5.,2.6))/vec3(1.9,1.35,1.4))-1.; s=min(s,length((p-vec3(6.8,-5.1,2.5))/vec3(2.,1.4,1.4))-1.); d=smin(d,s*1.2+r*.6,.6);
    d=min(d,cone(p,vec3(-7.4,6.2,2.),2.6,.62)); d=min(d,cone(p,vec3(-6.1,6.3,2.),1.7,.42)); d=min(d,cone(p,vec3(7.3,6.2,2.),3.,.66)); d=min(d,cone(p,vec3(6.1,6.3,2.),1.5,.38)); d*=.8;
    crystal(p,vec3(-6.5,-4.1,3.2),.74,TEAL,.5,d); crystal(p,vec3(6.6,-4.1,3.2),.7,VIOLET,2.2,d); crystal(p,vec3(-7.7,-3.3,2.9),.42,VIOLET,1.2,d); crystal(p,vec3(7.8,-3.3,2.9),.45,TEAL,.1,d);
  } else {
    float r=rock(p*1.15)*.75; vec2 q=p.xy/vec2(1.42,1.); float a=atan(q.y,q.x); float hr=2.55+.32*sin(a*3.+uSeed)+.2*sin(a*5.+uSeed*2.3); float hole=length(q)-hr; float z=abs(p.z+1.1)-1.1; d=smax(z,-hole+r*.55,.7)+r*.5; d=min(d,length(vec2(max(-hole,0.),0.))+1e3);
    for(int i=0;i<7;i++){ float f=float(i); float x=-2.4+.8*f+.25*sin(f*4.+uSeed); float yy=2.35+.25*sin(f*2.+uSeed)-abs(x)*.12; d=smin(d,cone(p,vec3(x,yy+.3,-.8),.65+.5*fract(sin(f*7.7+uSeed)*9.),.21),.22); }
    vec3 t=p-vec3(4.55,-.1,.55); float handle=max(length(t.xz+vec2(0.,.0))-.10-.05*t.y,abs(t.y+.35)-.55); if(handle*.8<d){ d=handle*.8; gMat=3; } float ring=length(vec2(length(t.xz)-.17,(t.y-.12)*.8))-.05; float ring2=length(vec2(length(t.xz)-.13,(t.y+.45)*.8))-.04; ring=min(ring,ring2); if(ring<d){ d=ring; gMat=4; }
  }
  return d*.72; }
vec3 nrm(vec3 p){ vec2 k=vec2(1.,-1.); float e=.006; return normalize(k.xyy*map(p+k.xyy*e)+k.yyx*map(p+k.yyx*e)+k.yxy*map(p+k.yxy*e)+k.xxx*map(p+k.xxx*e)); }
float shadow(vec3 o,vec3 dir,float mx,int n){ float r=1.,t=.08; for(int i=0;i<n;i++){ float h=map(o+dir*t); r=min(r,10.*h/t); t+=clamp(h,.06,.8); if(r<.01||t>mx) break; } return clamp(r,0.,1.); }
float ao(vec3 p,vec3 n){ float o=0.,s=1.; for(int i=0;i<5;i++){ float h=.08+.32*float(i); o+=(h-min(map(p+n*h),h))*s; s*=.7; } return clamp(1.-.62*o,0.,1.); }
vec3 aces(vec3 x){ return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.); }
const vec3 MDIR=normalize(vec3(.20,1.,-.12));
vec3 pt(vec3 p,vec3 n,vec3 at,vec3 col,float fall){ vec3 l=at-p; float d2=dot(l,l); return col*max(dot(n,normalize(l))*.8+.2,0.)/(1.+d2*fall); }
vec3 light(vec3 p,vec3 n,vec3 rd,out float mo){
  float occ=ao(p,n); vec3 c=vec3(.030,.030,.085)*(.6+.4*n.y)*occ; mo=0.;
  if(uMode==0){ mo=max(dot(n,MDIR),0.)*shadow(p+n*.05,MDIR,14.,46); c+=vec3(1.6,1.9,2.7)*mo*uMoon;
    c+=vec3(.20,.24,.46)*uMoon*occ*max(dot(n,normalize(vec3(3.,4.,-4.)-p))*.7+.3,0.)/(1.+.018*dot(p-vec3(3.,3.,-4.),p-vec3(3.,3.,-4.)));
    c+=occ*(pt(p,n,vec3(-5.4,-1.1,-3.),TEAL*1.25,.34)+pt(p,n,vec3(5.5,-1.1,-2.9),VIOLET*1.25,.34)+pt(p,n,vec3(-8.,-.6,-2.6),VIOLET*.8,.5)+pt(p,n,vec3(8.3,-.6,-3.2),TEAL*.8,.5)+pt(p,n,vec3(-2.8,-1.6,-6.4),TEAL*.5,.5)+pt(p,n,vec3(2.6,-1.6,-6.8),VIOLET*.5,.5));
    c+=occ*uGold*(pt(p,n,vec3(0.,-1.4,.6),vec3(5.2,2.8,.2),.17)+pt(p,n,vec3(-3.,-1.8,-1.),vec3(2.4,1.25,.08),.2)+pt(p,n,vec3(3.,-1.8,-1.),vec3(2.4,1.25,.08),.2));
    c+=occ*uEmber*(pt(p,n,vec3(-2.4,1.6,1.),vec3(5.4,1.35,.35),.05)); }
  else if(uMode==1){ c+=occ*(pt(p,n,vec3(-6.1,-3.,3.6),TEAL*1.5,.42)+pt(p,n,vec3(6.2,-3.,3.6),VIOLET*1.6,.42)); c+=occ*vec3(.20,.24,.50)*max(dot(n,normalize(vec3(-sign(p.x)*.9,.35,-.5))),0.)*1.5; c+=occ*vec3(.50,.22,.07)*max(dot(n,normalize(vec3(-sign(p.x)*.9,-.5,-.2))),0.)*.7; }
  else { c+=occ*pt(p,n,vec3(4.55,.62,1.35),vec3(5.2,2.1,.55),.26)*mix(.35,1.,shadow(p+n*.05,normalize(vec3(4.55,.62,1.35)-p),length(vec3(4.55,.62,1.35)-p),24)); c+=occ*vec3(.16,.2,.52)*max(dot(n,normalize(vec3(-.5,.6,.5))),0.)*.55; c+=occ*vec3(.10,.42,.5)*pow(max(1.-abs(n.z),0.),2.)*.5; }
  return c; }
vec3 surf(vec3 p,vec3 rd,int mat,vec3 cc){ vec3 n=nrm(p); float mo;
  if(mat==1){ float f=pow(1.-max(dot(n,-rd),0.),2.); float in1=noise(p*4.+n*2.); vec3 c=cc*cc*(.25+1.1*in1)+cc*.16+mix(cc,vec3(.8,.95,1.),.4)*f*.5+cc*pow(max(n.y,0.),2.)*.4; c+=vec3(1.)*pow(max(dot(reflect(rd,n),normalize(vec3(.3,.9,.3))),0.),40.)*.9; c*=.5+1.0*noise(vec3(p.x*7.,p.y*1.6,p.z*7.)); return c*.95; }
  vec3 b=vec3(0.); float e=.03; if(mat==0){ float r0=fbm(p*5.); b=vec3(fbm((p+vec3(e,0,0))*5.)-r0,fbm((p+vec3(0,e,0))*5.)-r0,fbm((p+vec3(0,0,e))*5.)-r0)/e; b-=n*dot(b,n); n=normalize(n-b*.10); }
  vec3 alb=mix(vec3(.16,.15,.34),vec3(.40,.33,.56),smoothstep(.25,.75,fbm(p*.9))); alb*=.55+.75*ridge(p*vec3(.5,1.5,.5)); alb=mix(alb,vec3(.20,.36,.40),smoothstep(.55,.75,fbm(p*.8+9.))*smoothstep(-.1,.7,n.y)*.6);
  if(mat==3) alb=vec3(.28,.14,.07); if(mat==4) alb=vec3(.7,.48,.22);
  vec3 l=light(p,n,rd,mo); vec3 c=alb*l; vec3 h=normalize(MDIR-rd); c+=vec3(1.2,1.4,2.)*pow(max(dot(n,h),0.),24.)*mo*.18*uMoon; return c; }
void main(){
  vec2 px=gl_FragCoord.xy+uTile.xy+uJitter; vec2 uv=(px*2.-uRes)/uRes.x; vec3 ro,ta; float hw;
  if(uMode==0){ ro=vec3(0.,.9,11.); ta=vec3(0.,1.75,-4.); hw=.80; } else if(uMode==1){ ro=vec3(0.,0.,17.); ta=vec3(0.,0.,0.); hw=.545; } else { ro=vec3(0.,0.,12.); ta=vec3(0.); hw=.57; }
  vec3 f=normalize(ta-ro),r=normalize(cross(f,vec3(0.,1.,0.))),u=cross(r,f); vec3 rd=normalize(f+r*uv.x*hw+u*uv.y*hw);
  float t=uMode==0?1.:7.; bool hit=false; for(int i=0;i<220;i++){ float h=map(ro+rd*t); if(h<.0018*t){ hit=true; break; } t+=h; if(t>34.) break; }
  vec3 col=vec3(0.); float alpha=1.; vec3 p=ro+rd*t;
  if(hit){ map(p); int m=gMat; vec3 cc=gCol;
    if(m==2){ vec3 n=normalize(vec3(.05*(noise(vec3(p.xz*vec2(2.,5.),1.))-.5),1.,.07*(noise(vec3(p.xz*vec2(2.,5.),7.))-.5))); vec3 rr=reflect(rd,n); float s=.05; bool h2=false; vec3 o=p+n*.04; for(int i=0;i<90;i++){ float h=map(o+rr*s); if(h<.004*s+.001){ h2=true; break; } s+=max(h,.02); if(s>26.) break; } vec3 rc=vec3(.10,.13,.30); if(h2){ vec3 q=o+rr*s; map(q); int m2=gMat; rc=m2==2?vec3(.02):surf(q,rr,m2,gCol); } float fr=.28+.72*pow(1.-max(dot(n,-rd),0.),3.); float mo; vec3 l=light(p,n,rd,mo); col=rc*fr+vec3(.02,.05,.10)*l+vec3(.6,.75,1.1)*mo*.10*uMoon; }
    else col=surf(p,rd,m,cc); }
  else { alpha=0.; }
  if(uMode==0){ // moonlight hanging in the air
    float dt=.42,acc=0.; float j=hash3(vec3(px,1.)); float te=min(t,24.); for(int i=0;i<52;i++){ float s=2.+(float(i)+j)*dt; if(s>te) break; vec3 q=ro+rd*s; vec3 top=q+MDIR*((HOLE.y-q.y)/MDIR.y)-HOLE; float rr=length(top.xz*vec2(.8,1.)); float an=atan(top.z,top.x); float v=smoothstep(2.5,1.1,rr)*(.35+1.1*noise(vec3(an*3.,rr*2.4,2.)))*smoothstep(-2.6,-1.6,q.y)*smoothstep(9.,5.5,q.y); acc+=v*dt*(.55+.9*fbm(q*.55)); }
    vec3 beam=vec3(.42,.54,.98)*acc*.085*uMoon; if(hit){ col+=beam; float fog=1.-exp(-max(t-9.,0.)*.022); col=mix(col,vec3(.045,.045,.13)*(1.+uGold*vec3(1.5,.5,-.3)+uEmber*vec3(1.6,.1,-.3)),fog); } else { col=beam*2.5; alpha=clamp(max(max(beam.r,beam.g),beam.b)*1.1,0.,.5); } }
  if(uMode==0){ float e=length(uv*vec2(.9,1.25)-vec2(.08,.05)); col*=mix(1.,.22,smoothstep(.45,1.15,e)); } col*=uExp; outColor=vec4(pow(aces(col),vec3(1./2.2)),alpha); }`;
