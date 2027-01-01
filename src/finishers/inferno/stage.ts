/* ───── Infernal Arrow, the fire part: smoky dark background, fire licking around the hand and arrow, the arrow body, the explosion ─────
   The file is numbered 79b to come after the 79-* files: it reuses the 3D noise OS_N3, the half-resolution image osTarget() and the light strokes osLines() of Orbital Energy Sphere */
// @ts-nocheck
import {BG_VS,NOISE,program} from '../../engine/webgl.ts';
import {OS_N3} from '../shared/targets.ts';
export const IA_HEAT=`vec3 burn(float h){ vec3 c=mix(vec3(.10,.008,.004),vec3(.56,.035,.008),smoothstep(.0,.26,h)); c=mix(c,vec3(.98,.25,.022),smoothstep(.20,.50,h)); c=mix(c,vec3(.99,.62,.13),smoothstep(.46,.82,h)); return mix(c,vec3(.99,.94,.76),smoothstep(.80,1.22,h)); }`; // deep red, orange, golden yellow, near white
/* Fire: each source is a segment with differently sized ends; flames lick upward, torn into wisps by noise. The wrapping band (uW) spirals around the forearm or the arrow body */
export const IA_N=12,IA_FIRE=`#version 300 es
precision highp float; out vec4 o; uniform vec4 uE[${IA_N*2}],uW[6],uWk[3],uK; uniform highp int uN0; uniform sampler2D uN; // uE: (x, y, radius, strength) and (x, y, radius, how high the fire reaches); uW: wrap axis, uWk: strength, number of turns, speed, how far it has wrapped; uK: frame size, seconds, rise speed, how much is left
${OS_N3}
${IA_HEAT}
void main(){
  vec2 P=gl_FragCoord.xy,u=P/uK.x; float t=uK.y,v=t*uK.z;
  float a=n3(vec3(u.x*6.5,u.y*3.6-v*1.5,t*.8)),b=n3(vec3(u.x*14.+3.,u.y*7.5-v*3.1+a*1.4,t*1.3+5.));
  vec2 Q=P+uK.x*vec2((a-.5)*.075+(b-.5)*.045,(b-.5)*.05); float m=-2.,s=0.;
  for(int i=0;i<uN0;i++){ vec4 A=uE[i*2],B=uE[i*2+1]; vec2 d=B.xy-A.xy,e=Q-A.xy; float k=clamp(dot(e,d)/max(dot(d,d),1.),0.,1.),r=mix(A.z,B.z,k); e-=d*k; e.y*=e.y>0.?B.w:1.25; float f=A.w*1.12-length(e)/r; m=max(m,f); s+=max(f,0.)*.35; }
  for(int i=0;i<3;i++){ vec4 K=uWk[i]; if(K.x<=.01)continue; vec4 A=uW[i*2],B=uW[i*2+1]; vec2 d=B.xy-A.xy; float L=max(length(d),1.),R=max(A.z,B.z);
    for(int s=0;s<4;s++){ vec2 e=Q-vec2(0.,float(s)*R*.22)-A.xy; float q=dot(e,d)/(L*L),h=dot(e,vec2(-d.y,d.x))/L,r=mix(A.z,B.z,clamp(q,0.,1.)),g=smoothstep(-.10,.05,q)*smoothstep(K.w+.10,K.w-.10,q)*K.x; if(g<.02)continue; // s: the fire gets thinner the higher it goes
      for(int j=0;j<2;j++){ float p=q*K.y*6.2832-t*K.z+float(j)*3.1416; m=max(m,g*(.80+.12*cos(p))*smoothstep(-.45,.35,cos(p))-abs(h-sin(p)*r*1.05)/(r*.80)-float(s)*.20); } } }
  if(m<-.95){o=vec4(0);return;}
  float c=n3(vec3(u.x*31.,u.y*17.-v*6.2+b,t*2.1+9.)),d=n3(vec3(u*62.-vec2(0.,v*9.),t*3.)),h=m+min(s,.45)+(a-.5)*.85+(1.-abs(b*2.-1.)-.55)*.62+(.42-abs(c*2.-1.))*.42+(d-.5)*.34;
  float al=smoothstep(.02,.34,h); vec3 f=burn(h*.92+.10*c); f+=vec3(.55,.08,.01)*smoothstep(-.55,.1,h)*(1.-al)*.35; // faint red glow beyond the edge
  o=vec4(f*max(al,smoothstep(-.55,.1,h)*.35),al*.80)*uK.w;
}`;
/* Fire arrow: no distinct shaft or barbs, just a mass of fire bulging at the fingertips and tapering to a sharp point; behind, it splits into two flame tongues hugging both sides of the hand */
const IA_ARROW=`#version 300 es
precision highp float; out vec4 o; uniform vec3 uA,uB; uniform vec4 uS; uniform float uCel; uniform sampler2D uN; // uCel: 1 paints flat color areas with outlines like anime art; uA: fire root (pixels), half width; uB: sharp point, 1 is gathering, 2 is flying (solid fire tail); uS: heat, seconds, how much is left, light beam in the core
${OS_N3}
${IA_HEAT}
void main(){
  vec2 P=gl_FragCoord.xy,d=uB.xy-uA.xy,w=P-uA.xy; float D=max(length(d),1.),R=uA.z,t=uS.y; vec2 e=d/D,q=vec2(dot(w,e),dot(w,vec2(-e.y,e.x)))/R; float u=q.x*R/D,b=max(-q.x,0.),k=1.-smoothstep(-.05,.95,u); // q: measured in half widths; k: 0 at the point, 1 at the root
  float a=n3(vec3(q.x*.9+t*2.6,q.y*1.2+3.,t*.8))-.5,c=n3(vec3(q.x*2.1+t*5.6,q.y*2.6+a*1.6,t*1.5+5.))-.5,f=n3(vec3(q.x*4.6+t*10.,q.y*5.4+c*1.4,t*2.4+9.))-.5; // noise drifting backward
  float y=abs(q.y+(a*.75+c*.35)*k),fl=clamp(uB.z-1.,0.,1.),W=pow(clamp(1.-u,0.,1.),1.55)*mix(1.,clamp(1.-b*.48,0.,1.),fl),body=W*1.02-y-smoothstep(.0,.85,b)*1.5*(1.-fl),tong=-9.; float sd=(q.y>0.?1.:-1.)*smoothstep(0.,.35,abs(q.y)); for(int j=0;j<4;j++){ float J=float(j),n=.5+sd*(fract(sin(J*12.99+1.7)*43758.5)-.5),l=1.05+.95*n,yc=.16+.24*J+b*(.10+.20*J+.10*n)+sin(b*4.2-t*8.5+J*2.1+sd*1.9)*.13*b; tong=max(tong,(.21+.05*n)*(1.-b/l)-abs(y-yc)); } tong-=smoothstep(-.1,1.0,q.x)*1.3+fl*.22; // four tongues on each side, of different lengths, wavering; sd goes to 0 on the center axis so the seam does not show
  float h=max(body,tong)*1.35+(c*.85+f*.55)*k*mix(.58,.30,smoothstep(.1,.9,b)),z=mix(.05,.50,k); // the edge is clean at the point and frays into tongues at the root
  float al=smoothstep(0.,mix(.02,.10,k),h),cell=(1.-abs(c*2.4))*.34-abs(f)*.55; vec3 col=burn(max(.27,clamp(h/z,0.,1.35)*.50+.22+(cell*1.2-.13)*k+uS.x*.15+fl*.12-.09*smoothstep(.22,-.25,u))); // red at the rim, orange then yellow inside, mottled like real fire
  col=mix(col,vec3(1.,.97,.86),smoothstep(.55,.0,y/(W+.02))*smoothstep(.10,.55,u)*step(u,1.)*uS.x*.50);
  float g=exp(-max(-h,0.)*2.6)*smoothstep(2.4,1.2,max(length(q-vec2(clamp(q.x,0.,D/R),0.)),0.)); vec3 gl=vec3(.98,.25,.03)*g*.42*(.5+.5*uS.x); float s=length(P-mix(uA.xy,uB.xy,.4))/R; gl+=vec3(1.,.78,.42)*uS.w*exp(-s*s*5.)*1.5; // glow and core just ignited
  if(uCel>.5){ float H=h+max(0.,.9-abs(q.y)*1.6)*k*.5-.25*smoothstep(.0,1.2,b); col=mix(vec3(.10,.004,.004),vec3(.80,.075,.012),smoothstep(.05,.07,h)); col=mix(col,vec3(1.,.36,.03),smoothstep(.26,.285,H)); col=mix(col,vec3(1.,.74,.20),smoothstep(.60,.63,H)); col=mix(col,vec3(1.,.97,.84),smoothstep(1.02,1.05,H)); al=smoothstep(0.,.02,h); gl*=.55; }
  o=vec4(mix(gl,col,al),clamp(al*.96+gl.r*.25,0.,1.))*uS.z;
}`;
/* Band of fire pulled out by the gripping right hand: narrow at the hand, widening then dissolving into the mass of fire, with fire grain running along the band */
const IA_ROPE=`#version 300 es
precision highp float; out vec4 o; uniform vec3 uA,uB; uniform vec4 uS; uniform float uCel; uniform sampler2D uN; // uCel: 1 like the arrow, down to -1 is the fire trail behind the arrow, with the far end fading; uA: where the hand grips (pixels), half width; uB: root of the fire mass, half width; uS: heat, seconds, how much is left, frame size
${OS_N3}
${IA_HEAT}
void main(){
  vec2 d=uB.xy-uA.xy,w=gl_FragCoord.xy-uA.xy; float D=max(length(d),1.),t=uS.y; vec2 e=d/D; float X=dot(w,e),Y=dot(w,vec2(-e.y,e.x)),u=X/D,k=clamp(u,0.,1.),W=mix(uA.z,uB.z,k*k)*(1.+.9*smoothstep(.72,1.,k)),x=X/uS.w,y=Y/W;
  float a=n3(vec3(x*5.+t*2.2,y*.55+2.,t*.9))-.5,c=n3(vec3(x*11.+t*5.,y*1.5+a*1.5,t*1.6+6.))-.5,f=n3(vec3(x*24.+t*10.,y*3.4+c*1.2,t*2.6+3.))-.5; // noise flowing from the fire mass toward the hand
  float q=abs(y+a*.55+c*.25),h=1.-q+(c*1.05+f*.70),fade=smoothstep(1.06,.80,u)*smoothstep(-.05,.03+.60*max(-uCel,0.),u),al=smoothstep(.02,.26,h);
  vec3 col=burn(max(.27,.24+clamp(h,0.,1.3)*.50+f*.45-abs(c)*.35+uS.x*.14)); float g=exp(-max(abs(y)-.6,0.)*1.7)*smoothstep(3.,1.6,abs(y))*.34;
  if(uCel>.5){ col=mix(vec3(.10,.004,.004),vec3(.88,.10,.015),smoothstep(.16,.20,h)); col=mix(col,vec3(1.,.50,.06),smoothstep(.48,.52,h)); col=mix(col,vec3(1.,.93,.66),smoothstep(.86,.90,h)); al=smoothstep(.02,.05,h); }
  o=vec4(mix(vec3(.98,.24,.03)*g,col,al),max(al*.93,g*.3))*uS.z*fade;
}`;
/* Ray-marched explosion: white core, rolling fire in gold, orange and deep red, cooling into thick black smoke billowing high */
const IA_BLAST=`#version 300 es
precision highp float; out vec4 o; uniform vec2 uAt; uniform vec4 uK; uniform sampler2D uN; const mat3 TILT=mat3(.72,.53,-.45,-.30,.82,.49,.63,-.22,.75); // uAt: center (pixels); uK: frame size, seconds since the explosion, seed, how much is left
${OS_N3}
${IA_HEAT}
void main(){
  float b=uK.y,g=1.-pow(1.-min(b/.55,1.),3.6),R=.10+.42*g+.055*b,sd=uK.z; vec2 q=(gl_FragCoord.xy-uAt)/uK.x; q.y-=.055*b*b*.6+.03*b; q.x/=1.+.10*b; q/=R; float l2=dot(q,q); if(l2>2.1){o=vec4(0);return;}
  float z0=sqrt(2.1-l2),T=1.,h=.090,old=smoothstep(.30,1.3,b),s=-z0+h*fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715)))); vec3 C=vec3(0);
  for(int i=0;i<32;i++){ if(s>z0)break; vec3 p=vec3(q,s); float l=length(p); vec3 e=p/max(l,.01);
    float lob=.56+.58*n3(e*1.8+sd)+.30*n3(e*4.3-sd); if(l>lob+.80){s+=h*1.6;continue;} // take long steps well outside the fire mass
    vec3 n=TILT*(p*(2.7-.6*g)+vec3(0.,-b*.50,b*.10))+sd; n+=(n3(n*.8+3.)-.5)*.8; float a=n3(n),c1=abs(n3(n*1.7+4.)*2.-1.),c2=abs(n3(n*3.7+1.)*2.-1.),c3=abs(n3(n*8.1+7.)*2.-1.),puff=c1*.52+c2*.31+c3*.17; // puff: 0 in the crease between two lobes, large on the back of a lobe, so the mass billows like cauliflower
    float f=(lob-l)*1.55+(a-.5)*1.5+(puff-.40)*1.75-.02-3.*smoothstep(1.12,1.42,l); f-=smoothstep(1.5,3.9,b)*(.15+1.7*smoothstep(.66,.32,a)); // thins out into clumps, then dissolves
    if(f>0.){ float al=1.-exp(-f*h*mix(20.,12.,old)),t=1.50-l*.92-b*(.80+.25*l)+(.40-puff)*mix(.8,1.7,old)+(a-.5)*1.3+.7*exp(-b*9.); // the backs of the lobes cool into smoke first, the creases still glow red
      float rim=clamp(.10+puff*1.25+e.y*.26-e.x*.12,0.,1.); vec3 fire=burn(t)*(.82+.35*puff+.7*smoothstep(.85,1.35,t)),sm=mix(vec3(.010,.008,.009),mix(vec3(.150,.120,.108),vec3(.235,.200,.188),old),rim*rim)+vec3(.95,.24,.05)*(exp(-b*1.05)*(.05+.40*smoothstep(1.05,.15,l))+.075*exp(-b*.35)*smoothstep(.5,-.9,e.y))*(1.15-rim); // black smoke, its underside lit by the fire color
      C+=T*al*mix(sm,fire,smoothstep(.04,.36,t)); T*=1.-al; if(T<.03){T=0.;break;} }
    s+=h; }
  o=vec4(C,1.-T)*uK.w;
}`;
const IA_FX=`#version 300 es
precision highp float; out vec4 o; uniform vec2 uRes; uniform highp int uPass; uniform vec4 uK,uL,uB; uniform sampler2D uM; // uK: darkness, how much is left, seconds, frame size; uL: fire lamp (pixels), brightness, -; uB: explosion point (pixels), seconds since the explosion (negative means not yet), seed
${NOISE}
float streak(vec2 q,float n,float r0,float ln,float den,float sd){ float a=(atan(q.y,q.x)/6.2831853+.5)*n,k=floor(a),h=h1(k+sd),l=length(q),r=r0+ln*h1(k*3.1+sd); return step(1.-den,h)*smoothstep(r,r+.30,l)*(1.-smoothstep(.10,.5,abs(fract(a)-.5)/(.35+.65*smoothstep(r,r+1.2,l)))); }
void main(){
  vec2 P=gl_FragCoord.xy; float S=uK.w,t=uK.z,b=uB.z;
  if(uPass==0){ // the room sinks into smoky darkness, with only the firelight left
    vec2 p=(P-.5*uRes)/S; float n=fb(p*1.9+vec2(t*.05,-t*.11)+3.),k=smoothstep(.34,.86,n*.55+fb(p*4.1+vec2(-t*.06,-t*.24)+n*1.6)*.55),l=length(P-uL.xy)/S; vec3 c=mix(vec3(.022,.013,.018),vec3(.115,.058,.052),k);
    c+=vec3(.98,.27,.045)*uL.z*(.16+.84*k)*(.62*exp(-l*3.2)+.26*exp(-l*1.05)); c*=1.-.55*smoothstep(.35,1.15,length(p)); o=vec4(c,1.)*uK.x*uK.y; return; }
  if(uPass==1){ vec2 U=P/uRes,z=.75/vec2(textureSize(uM,0)); o=(texture(uM,U+z*vec2(1,.5))+texture(uM,U+z*vec2(-.5,1))+texture(uM,U+z*vec2(-1,-.5))+texture(uM,U+z*vec2(.5,-1)))*.25*uK.y; return; } // composite the half-resolution fire image over
  vec2 q=(P-uB.xy)/S; float l=length(q); vec3 c=vec3(0); float a=0.;
  float w=exp(-b*17.),R=.05+1.75*(1.-exp(-b*3.0)),n=vn(vec2(atan(q.y,q.x)*4.,b*3.))*.6+.4*vn(vec2(atan(q.y,q.x)*13.,2.)),x=(l-R*(1.+.03*(n-.5)))/(.05+.16*b),m=smoothstep(.10,-.06,x)*exp(min(x,0.)*2.4)*(.45+.55*n)*(1.-smoothstep(.25,.85,b));
  c+=mix(vec3(.98,.42,.10),vec3(1.,.93,.78),smoothstep(-.8,0.,x))*m*.85; a+=m*.45; // circular shockwave
  float k=streak(q/.30,310.,.30,2.4*(1.-exp(-b*8.)),.34,uB.w)*(1.-smoothstep(.03,.26,b)); c+=vec3(1.,.70,.32)*k*.60; a+=k*.3;
  c+=vec3(1.,.95,.84)*(w*2.2*exp(-l*2.1)+exp(-b*30.)*.7)+vec3(.98,.40,.10)*exp(-b*3.4)*exp(-l*2.3)*.55; a+=w; o=vec4(c,clamp(a,0.,1.))*uK.y;
}`;
export const iaFireP=program(BG_VS,IA_FIRE),iaArrowP=program(BG_VS,IA_ARROW),iaRopeP=program(BG_VS,IA_ROPE),iaBlastP=program(BG_VS,IA_BLAST),iaFxP=program(BG_VS,IA_FX);
