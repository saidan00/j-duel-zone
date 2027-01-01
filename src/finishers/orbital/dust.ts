/* ───── Orbital Energy Sphere, dirt dust and explosion part: the strike drives a huge stream of compressed air close to the ground, throwing dirt and sand into two rolling walls of dust that drift to both sides along the strike direction; at the end of the flight path is a blue-white explosion ─────
   The dust is ray-marched at half resolution then laid over the forest, stopping at trunks or the ground according to the depth of the forest image. Shares the noise image SKY.tex with Punch Seriously. Units are scene units */
// @ts-nocheck
import {BG_VS,program} from '../../engine/webgl.ts';
import {OS_N3} from '../shared/targets.ts';
const OS_DUST=`#version 300 es
precision highp float; out vec4 o; uniform vec2 uRes; uniform vec4 uV,uS,uB,uL,uE,uRg; uniform vec3 uO,uP,uD; uniform mat3 uAx; uniform sampler2D uN,uW;
// uV: horizontal, vertical view angle, frame offset, per-frame noise; uS: low-lying dust while charging, swirl, suck-in, seed; uB: seconds since the hit, since the bag flew off (negative means not yet), remaining, how bright the sky is
// uL: energy sphere, brightness; uE: explosion point, brightness; uP, uD: hit point and strike direction; uW, uRg: forest image and how far it covers, the alpha channel is depth
${OS_N3}
const float G=1.60; // the ground is at y = -G, equal to OW.G in the forest file
const mat3 TILT=mat3(.72,.53,-.45,-.30,.82,.49,.63,-.22,.75); // rotate the noise grid so the dust does not show horizontal and vertical rows
float burst(float t){return sqrt(t/(t+.055))*(1.-.12*exp(-pow((t-.26)/.12,2.)))+.13*log(1.+2.4*t);} // bursts almost instantly, gets pulled back a little, then expands slower and slower
vec2 turn(vec2 v,float a){float c=cos(a),s=sin(a);return vec2(c*v.x-s*v.y,s*v.x+c*v.y);}
vec4 dens(vec3 p,int n){ // x: positive means inside the dust; y: near the wall; z: seconds since the wave swept past; w: like x but without fine detail, for computing light and shade
  float L=-p.z,h=p.y+G,ed=0.,T=0.,cut=9.,wisp=-9.,sc=1.,f; vec3 q=p; float cx=uP.x+uD.x*(uP.z-p.z)/(-uD.z);
  if(uB.x<0.){ // before the strike: a thin layer of dust along the ground, swirled toward the sphere
    float dz=uO.z-p.z; vec2 e=uO.xy+(uL.xy-uO.xy)*dz/(uO.z-uL.z),r=p.xy-e; float g=length(r)/dz; r=turn(r,uS.y*.45*exp(-g*3.4))*(1.+uS.z*exp(-g*2.6)); q.xy=e+r;
    f=min((uS.x*(.35+1.25*exp(-g*3.))-h)*1.1,.10)-.34; if(f<-1.)return vec4(f,0.,0.,f);
    vec3 b=TILT*q*.42+uS.w; f+=(n3(b)-.5)*1.5+(bil(b*2.7+3.)-.22)*.8; return vec4(f*.55,0.,0.,f*.55);
  }
  float x=p.x-cx,sg=x<0.?-1.:1.,a=abs(x),j=(n3(vec3(L*.13+sg*3.7+uS.w,h*.17,sg*5.+9.))-.5)*2.,t1=max(uB.x-L/230.+.018*j,0.),t2=uB.y<0.?0.:max(uB.y-L/300.+.02*j,0.); T=t1; if(T<=0.)return vec4(-.6,0.,0.,-.6);
  float tb=1.-exp(-T*6.),b1=1.-exp(-t1*8.),b2=1.-exp(-t2*3.6),big=n3(vec3(L*.045+sg*9.,uS.w,3.)),old=smoothstep(1.8,5.5,T),Ta=t2>0.?.25+t2:T; // Ta: age of the dust, when the second wave sweeps past the dust rises again, thick once more
  // each side gets thrown in its own way
  float w=((1.5+.018*L)*burst(t1)*.62+(1.55+.115*L)*burst(t2)*step(1e-4,t2))*(1.+.50*j+.55*(big-.5)+.13*sg)+1.9*tb*(n3(vec3(L*.33-sg*4.,h*.36+2.,uS.w+T*.5))-.5); w=max(w*clamp(uRg.w/.62,.40,1.),.02); // the gap widens on the same timing as before
  float pl=n3(vec3(L*.19+sg*5.3,uS.w*2.+T*.30,sg*2.)),H=((1.7+.040*L)*b1+(2.5+.16*L)*b2)*(.40+1.25*pl)*(1.+.10*T)*(1.-.30*old),W=(2.4+.05*L)*b1+(4.6+.10*L)*b2+.35*T; // H, W: how high and thick the walls are; pl: where it spurts high or low
  float d=a-w-.20*h*b2,lump=0.; if(d<-2.2&&h>1.7)return vec4(-min(-d*.5,2.5),0.,Ta,-1.);
  if(h<H*1.7+1.5){ vec3 g=TILT*vec3(a-1.6*T,h-1.1*T-1.3*b2,p.z+3.*tb+1.5*T)+sg*7.+uS.w; lump=((n3(g*.50)-.5)*(2.6+.03*L)+(bil(g*1.05+4.)-.24)*(1.3+.02*L))*tb*clamp(uRg.w/.62,.55,1.); d=min(d+lump,a*1.1-.45); } // the wall swells into billows, with some places bulging out and some caving in
  float u=d/W;
  float lay=(.38+1.60*n3(vec3(p.x*.42-sg*T*.8,p.z*.42,uS.w+T*.4)))*(.6+.5*b2)*smoothstep(0.,2.5,5.+30.*(1.-exp(-t1*2.4))-a)*mix(1.,.45,smoothstep(12.,30.,L))*mix(.74*smoothstep(.12,.70,T)*smoothstep(.2,w*.85,a),1.,smoothstep(-.3,.7,d)),top=H*smoothstep(-.03,.20,u)*exp(-max(u-.42,0.)*1.05)+lay+lump*.8*smoothstep(0.,.2,u); // lay: a low layer of dust spread all over the forest floor
  f=(top-h)*mix(.85,.55,b2); if(f<-1.15&&d>.6)return vec4(f,0.,Ta,f);
  float k=max(d,0.); ed=exp(-k/2.1)*tb; cut=max(d*.75+.10,(top-h)*1.3-.05); sc=1./(.62+.50*b2+.16*T);
  vec2 c=vec2(.40*W,.60*H),r=vec2(d,h)-c; r=turn(r,(.7+.8*b2+.10*T)*(1.+.5*j)*exp(-dot(r,r)/(H*H*.60+.8))); // rolling: the foot is pushed out, the crest folds back in
  q=vec3(sg*(r.x+c.x-.8*T),r.y+c.y-.9*T-1.6*b2,p.z+3.2*tb*(.4+.6*ed)+1.5*T); // the dust rises while being dragged along the strike direction
  if(d<.5&&Ta<.8){ vec3 g=vec3(p.x*1.1,p.y*1.4,p.z*.32+Ta*16.); wisp=(n3(g)-.5)*2.+(bil(g*2.7+3.)-.22)*1.2-.10-Ta*2.0-.75*max(h-.35-.9*b2,0.); } // topsoil is scraped up, shot lengthwise in the gap, then dissipates
  vec3 b=TILT*q*.52*sc+vec3(uS.w*3.,uS.w,0.); b+=(n3(b*1.3+T*.22)-.5)*vec3(.85,-.65,.55); float g0; f=min(f,.42)+(n3(b)-.5)*1.50+(bil(b*2.3+3.1)-.24)*(1.60+.30*ed)-.10-.30*old;
  f=min(f,cut+(n3(b*3.1+7.)-.5)*1.1*min(1.,cut*.5+.7)); g0=max(f,wisp);
  if(n>2){ vec3 m=TILT*(q*2.5*sc+uS.w); float nr=smoothstep(36.,7.,uO.z-p.z); f+=(bil(m)-.22)*(.72+.25*ed)+(bil(m*2.3+1.3)-.22)*(.36+.16*ed+.12*nr); if(nr>0.)f+=(bil(m*5.1+4.)-.22)*(.20+.12*ed)*nr; }
  return vec4(max(f,wisp),ed,Ta,g0);
}
void main(){
  vec2 u=gl_FragCoord.xy/uRes*2.-1.; vec3 dv=uAx*vec3(u.x*uV.x,(u.y-uV.z)*uV.y,-1.),d=normalize(dv); float t=(uO.z-uP.z+.1)/max(-d.z,.2),T=1.; vec3 C=vec3(0); float l=.4; int nl=0;
  vec2 A=dv.xy/-dv.z; float zs=exp2(texture(uW,vec2(A.x/uRg.x*.5+.5,(A.y-uRg.y)/(uRg.z-uRg.y))).a*7.),end=min(zs,42.)/max(-d.z,.2); // stops on reaching a trunk or the ground, so the dust can pass in front of and behind trunks
  t+=(.12+.026*t)*fract(52.9829189*fract(dot(gl_FragCoord.xy+uV.w*5.588,vec2(.06711056,.00583715))));
  for(int i=0;i<64;i++){ if(t>end)break; vec3 p=uO+d*t; float h=.11+.024*t; vec4 m=dens(p,4); if(m.x<=0.){t+=max(h*.9,-m.x*1.05);continue;} h=min(h,end-t+.05);
    float cx=uP.x+uD.x*(uP.z-p.z)/(-uD.z); vec3 K=normalize(vec3(-.46,.80,.26)+(uB.x<0.?vec3(0.):vec3(sign(cx-p.x)*.34,.0,-.16))); // sunlight from the upper left coming through the canopy, plus light cast from the gap onto the two walls
    if((nl++&1)==0||T>.92)l=(m.w-dens(p+K*.42,2).w)*.95; // the sun direction changes slowly, so it is recomputed only every two steps
    float s=l; l=clamp(.34+l+(m.x-m.w)*.62,0.,1.); l=mix(l,smoothstep(.18,.82,l),.6*exp(-max(m.z-.6,0.)*1.2))*mix(.55,1.,smoothstep(-G,1.2,p.y));
    float v=n3(p*vec3(.21,.33,.13)+uS.w*2.),oc=smoothstep(.52,.80,n3(p*vec3(.37,.45,.2)+5.)); vec3 a=mix(vec3(.098,.072,.052),mix(vec3(.330,.262,.188),vec3(.325,.295,.260),v),smoothstep(0.,.52,l)); a=mix(a,mix(vec3(.665,.565,.420),vec3(.625,.580,.510),v),smoothstep(.46,1.,l)); a=mix(a,a*vec3(1.12,.98,.74),oc*.42); // dark brown, warm grey, beige, with a touch of ochre
    a=mix(a,vec3(.40,.47,.40),(1.-exp(-t*.011))*.55)*uB.w; // far away it shifts toward the forest mist
    vec3 e=uL.xyz-p; float q=length((p.xy-uO.xy)/(uO.z-p.z)-(uL.xy-uO.xy)/(uO.z-uL.z)); a+=uL.w*(a*.7+.10)*(vec3(.10,.42,.98)*exp(-q*3.2)*(.40+.95*l)+vec3(.40,.70,.90)*exp(-q*9.)*l); // the sphere casts light onto the dust
    a+=vec3(.42,.35,.25)*m.y*exp(-m.z*9.)*.6*step(0.,uB.x); // flashes while compressed
    if(uE.w>0.){ vec3 r=uE.xyz-p; float z=length(r); a+=uE.w*(a*.8+.06)*(vec3(.10,.50,.98)*(.25+1.1*l)*exp(-z*.012)+vec3(.45,.70,.85)*l*l*exp(-z*.03)); }
    float al=1.-exp(-smoothstep(0.,.30+.95*smoothstep(.45,1.5,m.z),m.x)*h*mix(4.2,2.5,smoothstep(.5,1.5,m.z))*mix(1.,.42,smoothstep(1.2,5.2,p.y+G)*smoothstep(.35,1.2,m.z))); C+=T*al*a; T*=1.-al; l=s; if(T<.05){C/=1.-T;T=0.;break;} t+=h; }
  o=vec4(C,1.-T);
}`;
const OS_BOOM=`#version 300 es
precision highp float; out vec4 o; uniform vec2 uRes,uAt; uniform vec4 uK; uniform sampler2D uN; const mat3 TILT=mat3(.72,.53,-.45,-.30,.82,.49,.63,-.22,.75); // uAt: center (0..1); uK: how many pixels one unit is, seconds since the explosion, seed, remaining
${OS_N3}
vec3 heat(float h){ vec3 c=mix(vec3(.045,.055,.17),vec3(.05,.13,.52),smoothstep(.05,.22,h)); c=mix(c,vec3(.03,.36,1.),smoothstep(.22,.40,h)); c=mix(c,vec3(.24,.80,1.),smoothstep(.44,.60,h)); return mix(c,vec3(1.),smoothstep(.66,.86,h)); }
void main(){ // ray-marched plasma mass: bursts out violently, breaks into clumps, then cools into dark blue smoke
  vec2 q=(gl_FragCoord.xy-uAt*uRes)/uK.x; float b=uK.y,g=1.-pow(1.-min(b/.60,1.),4.),R=.10+.50*g+.075*b; q/=R; float l2=dot(q,q); if(l2>1.85)discard;
  float z0=sqrt(1.85-l2),T=1.; vec3 C=vec3(0); float h=.085,s=-z0+h*fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
  for(int i=0;i<34;i++){ if(s>z0)break; vec3 p=vec3(q,s); float l=length(p); vec3 e=p/max(l,.01),n=TILT*(p*(2.7-.8*g)+vec3(.0,-b*.30,b*.18))+uK.z;
    float lob=.46+.62*n3(e*1.9+uK.z)+.36*n3(e*4.7-uK.z),k=n3(n)*.54+n3(n*2.3+4.)*.29+n3(n*5.1+1.)*.17,k2=n3(n*1.6+11.)*.55+n3(n*4.4+3.)*.30+n3(n*9.7)*.15,f=(lob-l)*1.35+(k-.52)*2.3-.10-3.*smoothstep(1.02,1.34,l); // lob: rays reach out to different distances
    f-=smoothstep(.22,1.75,b)*(.42+2.1*smoothstep(.66,.40,k)); // the inside hollows out gradually, leaving only clumps
    if(f>0.){ float al=1.-exp(-f*h*mix(17.,9.,smoothstep(.2,1.2,b))),t=1.20-l*.70-b*.40+(k2-.5)*2.6+.5*exp(-b*8.),vein=pow(1.-bil(n*1.25+uK.z*2.),9.)*(1.-smoothstep(1.3,2.2,b)); float up=.55+.45*clamp(e.y*.7+.5-(k-.5),0.,1.);
      vec3 c=heat(t)*mix(1.,up,smoothstep(.45,.15,t)); c=mix(c,mix(vec3(.10,.13,.34),vec3(.52,.64,.94),up*up),smoothstep(.34,.10,t)*smoothstep(.35,.95,b)); c+=vec3(.20,.72,.98)*vein*(1.4-.6*l); C+=T*al*c*(1.+.6*smoothstep(.7,1.,t)); T*=1.-al; if(T<.03)break; }
    s+=h; }
  o=vec4(C,1.-T)*uK.w;
}`;
export const osDustP=program(BG_VS,OS_DUST),osBoomP=program(BG_VS,OS_BOOM);
