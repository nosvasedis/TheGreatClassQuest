/**
 * The heavens behind the Crystal Sky, painted once per light (landRenderer.js `sky-aether-…`):
 * the glow of the hour, veils of coloured mist, the ringed world, stars, and the river of
 * starlight that follows the Starward Way. Clouds and far isles are laid over it by
 * worldPainter.js (skyScape.mjs says where).
 */

import { NOISE } from './landShaders.js';

/** How many points of the Way the river of stars follows. */
export const RIVER_POINTS = 44;

export const AETHER_FS = /* glsl */`#version 300 es
precision highp float; in vec2 vUv; out vec4 o; ${NOISE}
uniform vec3 uTop,uMid,uLow,uGlow,uVeilA,uVeilB; uniform float uNight; uniform vec2 uWay[${RIVER_POINTS}]; uniform vec4 uWorld;
vec3 sphere(vec2 q,float r,out float a){ float d=length(q)/r; a=smoothstep(1.,.985,d); float z=sqrt(max(0.,1.-d*d)); vec3 n=vec3(q/r,z);
  float sun=clamp(dot(n,normalize(vec3(.55,.62,.55)))*1.1+.12,0.,1.); vec2 t=mat2(.94,.34,-.34,.94)*q/r;
  float band=fbm(vec2(t.x*1.1+4.,t.y*6.+fbm3(t*2.4)*1.6)); vec3 c=mix(vec3(.62,.60,.98),vec3(1.,.80,.90),smoothstep(.25,.68,band)); c=mix(c,vec3(1.,.96,.86),smoothstep(.55,.85,band)*.7);
  c*=mix(vec3(.46,.44,.86),vec3(1.12),sun); c+=vec3(.55,.75,1.)*pow(1.-z,2.6)*.55; return c; }
void main(){
  vec2 p=vec2(vUv.x*1600.,(1.-vUv.y)*900.); float y=p.y/900.;
  vec3 c=mix(uTop,uMid,smoothstep(.0,.52,y)); c=mix(c,uLow,smoothstep(.40,.86,y));
  // The light gathers round the Palace and wells up out of the Portal.
  float pal=length((p-vec2(1390.,130.))/vec2(520.,380.)); c=mix(c,uGlow,exp(-pal*pal*2.2)*.72);
  float port=length((p-vec2(1000.,860.))/vec2(560.,330.)); c=mix(c,mix(uGlow,vec3(1.,.86,1.),.5),exp(-port*port*2.4)*.62);
  // Veils of coloured mist, folded over one another.
  vec2 q=p/900.; vec2 w=vec2(fbm3(q*1.6+3.),fbm3(q*1.6+17.)); float v1=fbm(q*1.5+w*1.9+1.), v2=fbm(q*2.1-w*1.7+9.), v3=fbm(q*4.2+w*3.2+5.);
  c=mix(c,uVeilA,smoothstep(.44,.80,v1)*.62); c=mix(c,uVeilB,smoothstep(.46,.82,v2)*.55);
  c+=mix(uVeilA,vec3(1.),.45)*pow(smoothstep(.40,.78,v3)*smoothstep(.36,.70,v1),2.)*.34;
  // Rays that fan from the Palace.
  vec2 ra=p-vec2(1390.,60.); float an=atan(ra.y,-ra.x); float beam=smoothstep(.42,.80,vnoise(vec2(an*13.,3.)))*.6+smoothstep(.5,.9,vnoise(vec2(an*31.,8.)))*.4;
  c+=uGlow*beam*exp(-length(ra)/760.)*smoothstep(60.,240.,length(ra))*mix(.30,.16,uNight);
  // The river of stars along the Way.
  float d=1e5,along=0.; for(int i=0;i<${RIVER_POINTS - 1};i++){ vec2 a=uWay[i],b=uWay[i+1]-a; float h=clamp(dot(p-a,b)/dot(b,b),0.,1.); float e=length(p-a-b*h); if(e<d){ d=e; along=(float(i)+h)/${(RIVER_POINTS - 1).toFixed(1)}; } }
  float curl=fbm(p/88.+w*2.4); float wide=46.+58.*curl; float river=exp(-d*d/(wide*wide)); float vein=pow(smoothstep(.34,.72,fbm(p/46.+w*4.)),1.5);
  vec3 hue=mix(mix(vec3(.55,.95,1.),vec3(1.,.66,.92),smoothstep(.12,.5,along)),vec3(1.,.90,.62),smoothstep(.55,1.,along));
  c=mix(c,mix(hue,vec3(1.),.42),river*(.30+.50*vein)); c+=hue*river*vein*mix(.16,.34,uNight);
  // The ringed world, half lost in the light.
  vec2 g=vec2(p.x-uWorld.x,uWorld.y-p.y); float r=uWorld.z; float ball; vec3 bc=sphere(g,r,ball); float keep=uWorld.w;
  c+=mix(vec3(.62,.72,1.),uGlow,.4)*exp(-max(0.,length(g)/r-1.)*3.4)*.26*step(1.,length(g)/r+.02);
  vec2 t=mat2(.951,.309,-.309,.951)*g; vec2 e=vec2(t.x,t.y/.24); float rr=length(e)/r; float ring=smoothstep(1.28,1.34,rr)*smoothstep(2.16,2.08,rr)*(1.-.75*smoothstep(.022,.0,abs(rr-1.74)))*(.45+.55*vnoise(vec2(rr*34.,2.)));
  vec3 rc=mix(vec3(1.,.86,.80),vec3(.80,.80,1.),smoothstep(1.4,2.1,rr)); float front=step(t.y,0.);
  c=mix(c,rc,min(1.,ring*(1.-front)*(1.-ball)*1.05*keep)); float fade=mix(.62,1.,smoothstep(-1.,.5,g.y/r)); c=mix(c,bc,ball*keep*fade); c=mix(c,rc,min(1.,ring*front*1.2*keep));
  // Stars: many small ones, more in the river; a few that shine with a cross.
  for(int k=0;k<3;k++){ float s=k==0?6.:k==1?13.:46.; vec2 u=p/s+float(k)*31.; vec4 n=cellAt(floor(u)); vec2 f=fract(u)-.5-(n.yz-.5)*.7; float far=mix(k==0?.95:.88,.66,river); if(k==2) far=.80;
    float on=step(mix(far,far-.07,uNight),n.x); float l=length(f)*s; float star=smoothstep(k==0?1.0:k==1?1.7:2.2,.0,l); if(k==2){ star+=(smoothstep(1.1,0.,abs(f.x)*s)*smoothstep(13.,0.,abs(f.y)*s)+smoothstep(1.1,0.,abs(f.y)*s)*smoothstep(13.,0.,abs(f.x)*s))*.8; star+=exp(-l*l/60.)*.35; }
    c+=vec3(1.,.98,.94)*star*on*(1.-ball*keep*.9)*mix(.55,1.,n.w)*mix(.55+river*.5,1.,uNight)*smoothstep(.98,.6,y); }
  c+=(hash1(gl_FragCoord.xy)-.5)/200.; o=vec4(clamp(c,0.,1.),1.); }`;
