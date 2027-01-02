/* ───── Sixty-Four Strikes: two bare hands take a stance, a glowing teal-green eight-trigram formation appears on the floor, 64 left and right moves alternate faster and faster, now a palm strike, now a finger strike, the last one is a straight pushing palm strike: a shockwave sweeps across the screen, the chain snaps, the bag flies far away and explodes in mid-air ─────
   The two techniques interleave with no fixed pattern: palm strike (open hand, wide splash, thick smear) and finger strike (index and middle fingers straight, the other two curled in, thin sharp streaks). There are no fists at all.
   Each hit bursts into a ring of ink spikes and flying particles like Wind (Spirit Weaving), only recolored; a finger strike has a smaller ring than a palm strike and an extra needle point
   The 64 palm strikes match the 64 hexagrams: each one lights a hexagram on the outer ring, and every eight light one more trigram. There are exactly two hands; the light smears following them are energy ribbons, not cloned hands */
// @ts-nocheck
import {vibrate} from '../ui/device.ts';
import {REDUCED,clamp,lerp,mixN,rnd} from '../core/base.ts';
import {opts} from '../ui/actions.ts';
import {later} from '../engine/bake.ts';
import {add,cross,dot,m3m,m3v,mix3,mul,norm,rotAxis,sub} from '../core/math.ts';
import {BG_VS,BR,HALF,NOISE,QUAD_VS,aniso,bgVAO,gl,glc,program} from '../engine/webgl.ts';
import {fx,project,pxPerUnit,view} from '../engine/view.ts';
import {hold,surface,target} from '../target/target.ts';
import {defeat} from '../scenes/battle.ts';
import {CUFF_MID,bareArm,drawHand,handAt,makeHand} from '../stances/barehand.ts';
import {bez,clonePose,gloveScale,hands,idlePose} from '../stances/hands.ts';
import {game,quake} from '../scenes/game.ts';
import {burstNo,spawnFx,stars} from '../engine/fx.ts';
import {ac,burst,chainSound,cueSound,hall,hitSound,hits,laterSounds,live,master,room,takes,tapSound,tone} from '../engine/audio.ts';
import {gloveMat} from '../engine/render.ts';
import {addFinisher,ease,endFinisher,fin,freeHands,keep,overlay,takeHands,soloHit} from './finisher.ts';
import {JP,rushSpot} from './shared/hud.ts';
import {PM_SEAL} from './palms.bake.ts';
const PM={FORM:.40,OPEN:1.08,NEAR:1.14,FIRST:1.77,N:63,Y:.10,base:[0,-HALF,0],deep:0,at:[],n:0,ev:0,tap:0,hit:false,boom:false,hits:[],marks:[],flash:[],streak:[],pops:[],mote:[],debris:[],cues:[],hand:[],tex:null,kiss:null,spot:null,from:null,ring:0,pop:0,last:-9,wave:-9}; // seconds: formation appears, is fully open, the camera starts to close in after holding still for a beat, first palm strike; N: number of palm strikes in the flurry before the last one; base: center of the formation on the floor, right under the target; deep: how much lower than the bag the target's feet are; Y: where the last palm strike lands
for(let i=0,t=PM.FIRST;i<PM.N;i++){PM.at.push(t);t+=.024+.128*Math.pow(1-Math.min(1,i/61),2.4)} // gap between two moves: from 0.15 seconds shrinking down to 0.02
PM.LAST=PM.at[PM.N-1];PM.GO=PM.LAST+.62;PM.HIT=PM.GO+.09;PM.OFF=PM.HIT+.13;PM.BOOM=PM.OFF+.92;PM.OUT=1.05; // last flurry move, push of the final palm strike, touches the bag, chain snaps and the bag flies off, explodes in the air, fade out
const PM_FAR=[.55,2.55,-15.5]; // where the bag explodes
const PM_CALL=[[2,'二掌'],[4,'四掌'],[8,'八掌'],[16,'十六掌'],[32,'三十二掌']]; // shown each time the number of palm strikes doubles
const PM_GRN=[.04,.90,.27],PM_RINGS=[.05,.17,.31,.48,.70]; // where air rings are left along the flight path

/* The eight-trigram formation, pre-drawn with curved strokes: a ring of 64 hexagrams, eight trigrams in Earlier Heaven order (Qian at the top, Kun at the bottom), taiji in the middle. Red channel: lines, green channel: yang areas */
function pmSeal(){
  if(PM.tex)return PM.tex;const Z=1536,cv=document.createElement('canvas');cv.width=cv.height=Z;const g=cv.getContext('2d'),T=2*Math.PI;
  g.fillStyle='#000';g.fillRect(0,0,Z,Z);g.globalCompositeOperation='lighter';g.setTransform(Z/2.1,0,0,Z/2.1,Z/2,Z/2);g.strokeStyle=g.fillStyle='#f00';g.lineCap='butt';
  const ring=(r,w)=>{g.lineWidth=w;g.beginPath();g.arc(0,0,r,0,T);g.stroke()},bar=(x0,x1,y,w)=>{g.lineWidth=w;g.beginPath();g.moveTo(x0,y);g.lineTo(x1,y);g.stroke()},turn=(a,fn)=>{g.save();g.rotate(a);fn();g.restore()};
  const oct=(r,w)=>{g.lineWidth=w;g.beginPath();for(let i=0;i<8;i++){const a=(i+.5)*T/8,k=r/Math.cos(T/16);g.lineTo(k*Math.sin(a),-k*Math.cos(a))}g.closePath();g.stroke()};
  ring(1,.014);ring(.977,.004);ring(.842,.006);ring(.815,.012);oct(.485,.009);oct(.462,.004);ring(.375,.012);ring(.402,.004);
  for(let i=0;i<64;i++)turn((i+.5)/64*T,()=>{for(let j=0;j<6;j++){const y=-(.862+.0185*j),h=.034*(.9+.02*j);if(i>>j&1)bar(-h,h,y,.0095);else{bar(-h,-.007,y,.0095);bar(.007,h,y,.0095)}}});
  const G=[[7,'乾'],[6,'巽'],[2,'坎'],[4,'艮'],[0,'坤'],[1,'震'],[5,'離'],[3,'兌']]; // bit 0 is the bottom line, the one closest to the center
  g.textAlign='center';g.textBaseline='middle';g.font=JP.replace('$px','.088px');
  G.forEach(([b,s],i)=>{turn(i*T/8,()=>{for(let j=0;j<3;j++){const y=-(.535+.060*j);if(b>>j&1)bar(-.145,.145,y,.034);else{bar(-.145,-.026,y,.034);bar(.026,.145,y,.034)}}
    g.save();g.translate(0,-.748);g.scale(.01,.01);g.font=JP.replace('$px','9.2px');g.fillText(s,0,0);g.restore()});turn((i+.5)*T/8,()=>{g.lineWidth=.004;g.beginPath();g.moveTo(0,-.530);g.lineTo(0,-.812);g.stroke()})});
  const R=.345;g.lineWidth=.007;g.beginPath();g.arc(0,0,R,0,T);g.stroke();
  const half=()=>{g.beginPath();g.arc(0,0,R,-T/4,T/4);g.arc(0,R/2,R/2,T/4,-T/4,true);g.arc(0,-R/2,R/2,T/4,-T/4);g.closePath()};
  g.fillStyle='#0f0';half();g.fill();g.beginPath();g.arc(0,R/2,R*.15,0,T);g.fill();g.globalCompositeOperation='source-over';g.fillStyle='#000';g.beginPath();g.arc(0,-R/2,R*.15,0,T);g.fill();
  g.globalCompositeOperation='lighter';g.strokeStyle='#f00';half();g.stroke();for(const y of[-R/2,R/2]){g.beginPath();g.arc(0,y,R*.15,0,T);g.stroke()}
  const t=PM.tex=gl.createTexture();gl.activeTexture(gl.TEXTURE2);gl.bindTexture(gl.TEXTURE_2D,t);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,cv);gl.generateMipmap(gl.TEXTURE_2D);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);
  for(const k of[gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,k,gl.CLAMP_TO_EDGE);if(aniso)gl.texParameterf(gl.TEXTURE_2D,aniso.TEXTURE_MAX_ANISOTROPY_EXT,8);gl.activeTexture(gl.TEXTURE0);return t;
}

const PM_FS=`#version 300 es
precision highp float; out vec4 o; uniform vec2 uRes; uniform vec3 uCam,uR[3],uH[8]; uniform vec4 uS,uG,uN,uW; uniform vec2 uHS; uniform sampler2D uTex; uniform float uT,uIm; uniform highp int uPass;
// uCam: camera, measured from the center of the formation, so the floor is y = 0; uR: view ray of each pixel (per x, per y, origin); uH: four points per hand from fingertips to elbow, with radii (pixels); uHS: how strong the energy around each hand is
// uS: background darkness, how much is left, intensity, how many palm strikes have landed; uG: how far the formation has appeared, rotation angle, formation radius, wave spreading on the floor; uN: seconds since the last palm strike, how much of the formation has unfolded, seconds since the last doubling, charging up
// uW: where the last palm strike lands (pixels), seconds since contact, seconds since the explosion; uIm: ink frame
${NOISE}
const vec3 DRK=vec3(.0,.17,.075),GRN=vec3(.04,.90,.27),LIT=vec3(.68,1.,.66); const float TAU=6.2831853;
mat2 rot(float a){float c=cos(a),s=sin(a);return mat2(c,s,-s,c);}
void put(inout vec4 a,vec3 c,float m){ a=vec4(mix(a.rgb,c,m),max(a.a,m)); }
vec4 seal(vec2 p,vec2 dx,vec2 dy){ // light of the formation at point p (formation radius is 1); w: whether there is a line. Three rings rotating in opposite directions
  float r=length(p); if(r>1.045)return vec4(0); mat2 m=rot(r>.829?uG.y:r>.43?-uG.y*.75:uG.y*2.6); vec2 q=m*p,uv=q/2.1+.5; vec2 t=textureGrad(uTex,uv,m*dx/2.1,m*dy/2.1).rg; float h=textureLod(uTex,uv,4.6).r,b,an=fract(atan(q.x,-q.y)/TAU+1.);
  if(r>.829){ float i=floor(an*64.); b=mix(.34,1.25,step(i+.5,uS.w))+2.6*exp(-uN.x*11.)*step(abs(i+.5-uS.w+.5),.6); }
  else if(r>.43){ float i=floor(fract(an+.0625)*8.); b=smoothstep(i*.11,i*.11+.14,uN.y)*mix(.72,1.55,step((i+1.)*8.-.5,uS.w))+1.8*exp(-pow((uN.y-i*.11-.12)*9.,2.)); }
  else b=.95*smoothstep(.0,.25,uN.y);
  b*=1.+.5*exp(-uN.z*5.)+.6*uN.w; float E=uS.z;
  vec3 c=GRN*(t.r*b*(.95+.35*E)+h*b*(.45+.85*E)+t.g*(.20+.34*E)*b)+LIT*t.r*max(b*(.8+.5*E)-.75,0.)*.6; float z=max(c.g,1.); c=mix(c/z,vec3(.90,1.,.91),min((z-1.)*.42,.85)); // when too bright, shift toward white, not toward turquoise
  return vec4(c,max(t.r,t.g*.6)*min(b,1.));
}
vec3 cel(float v){ vec3 c=mix(DRK,GRN,smoothstep(.20,.27,v)); c=mix(c,LIT,smoothstep(.50,.57,v)); return mix(c,vec3(1.),smoothstep(.76,.83,v)); }
void shock(inout vec4 r,vec2 q,float R,float w,float sd,float a){ // wave ring: dark outline, green body, white leading edge, spiked
  float l=length(q),an=atan(q.y,q.x),z=vn(vec2(cos(an),sin(an))*5.+sd)-.5,k=vn(vec2(cos(an),sin(an))*17.+sd*3.)-.5,O=R*(1.+.07*z),v=(l-(O-w*(1.+1.1*k+z)))/max(w*(1.+1.1*k+z),1.); if(w<.5)return;
  float m=smoothstep(.0,.05,v)*(1.-smoothstep(.97,1.,v))*a; r.rgb+=(1.-r.a)*GRN*.55*a*exp(-abs(l-O)/(w*1.6)); put(r,cel(v*.95),m);
}
float chain(vec2 P,int k,out float R){ // distance to the arm (fingertips, palm, wrist, elbow)
  float d=1e9; R=1.; for(int i=k;i<k+3;i++){ vec2 b=uH[i+1].xy-uH[i].xy,q=P-uH[i].xy; float t=clamp(dot(q,b)/max(dot(b,b),1.),0.,1.),w=mix(uH[i].z,uH[i+1].z,t),e=length(q-b*t)-w; if(e<d){d=e;R=w;} } return d;
}
void main(){
  vec2 P=gl_FragCoord.xy; float S=min(uRes.x,uRes.y),E=uS.z; vec4 r=vec4(0);
  if(uPass==0){ // teal-green night, dark floor, eight-trigram formation, a curtain of light rising from the formation ring, glowing motes floating up
    vec2 n=P/uRes*2.-1.,p=(P-uW.xy)/S; vec3 d=uR[0]*n.x+uR[1]*n.y+uR[2]; float l=length(p),form=uG.x;
    vec3 c=mix(vec3(.012,.062,.046),vec3(.003,.014,.016),smoothstep(.0,.95,l))+vec3(.0,.060,.030)*smoothstep(.45,.9,fb(p*2.2+vec2(uT*.10,-uT*.22)))*(.5+E);
    float k=-uCam.y/min(d.y,-.0015); vec2 w=uCam.xz+d.xz*k,s=w/uG.z,dx=dFdx(s),dy=dFdy(s); float fl=smoothstep(.0,-.02,d.y),D=length(w),sr=length(s);
    c=mix(c,vec3(.004,.022,.017)+vec3(.0,.085,.040)*exp(-D*.42)*form*(.6+E),fl*exp(-max(D-3.,0.)*.16));
    if(d.y<0.&&k<40.){
      float edge=form*1.16,rev=1.-smoothstep(edge-.10,edge,sr); c*=1.-.45*rev*step(sr,1.02); c*=1.-.45*exp(-D*D*3.2)*rev; vec4 z=seal(s,dx,dy); c+=z.rgb*rev;
      float f=(sr-edge)/.05; c+=mix(GRN,LIT,.6)*exp(-f*f)*1.5*step(form,.999)*step(.001,form); // bright edge sweeping outward as the formation appears
      float wv=exp(-pow((sr-uN.z*3.4)/.085,2.))*exp(-uN.z*3.2); c+=mix(GRN,LIT,.4)*wv*1.2; // one small wave ring at each doubling
      if(uG.w>0.){ float a=uG.w,y=(sr-a*3.8)/(.10+.25*a); c+=mix(GRN,vec3(1.),exp(-y*y*4.))*exp(-y*y)*exp(-a*2.6)*2.6; } // blast wave sweeping across the floor
    }
    { float a=dot(d.xz,d.xz),b=dot(uCam.xz,d.xz),q=b*b-a*(dot(uCam.xz,uCam.xz)-uG.z*uG.z); // curtain of light: the back wall of a cylinder standing on the formation ring
      if(q>0.){ float t=(-b+sqrt(q))/a; vec3 h=uCam+d*t; float y=h.y,an=atan(h.x,-h.z)/TAU+uG.y/TAU,st=vn(vec2(an*150.,uT*1.3))*.55+vn(vec2(an*46.,uT*.8+9.))*.6; if(y>0.&&t>0.)c+=GRN*pow(st,2.2)*exp(-y*(3.1-1.7*min(E,1.2)))*(.30+.95*E)*smoothstep(.7,1.,form); } }
    for(int i=0;i<2;i++){ float f=float(i); vec2 g=vec2(p.x*(8.+5.*f)+f*3.,p.y*(8.+5.*f)-uT*(1.6+1.3*f)*(1.+E)),j=floor(g); float h=h2(j+f*17.),z=length((fract(g)-.5-.3*(vec2(h2(j+3.),h2(j+7.))-.5))*vec2(1.,.45)); c+=mix(GRN,LIT,fract(h*91.))*step(.84-.10*E,h)*smoothstep(.09*fract(h*37.)+.03,.0,z)*form*(.35+.6*E); }
    float bk=(atan(p.y,p.x)/TAU+.5)*96.,j=floor(bk),sd=floor(uT*22.),fly=uW.z<0.?0.:smoothstep(.10,.20,uW.z)*(uW.w<0.?1.:exp(-uW.w*7.)),r0=(.40+.45*h1(j+sd*1.3))*(1.-.72*fly); // speed smears get denser with the flurry of palm strikes
    c=mix(c,mix(GRN,LIT,step(.65,h1(j+3.))),step(1.-.42*clamp(E*1.2-.35,0.,1.)-.34*fly,h1(j+sd*2.1))*smoothstep(r0,r0+.45,l)*(1.-smoothstep(.10,.40,abs(fract(bk)-.5)))*(.60+.35*fly)*(1.-uN.w)*(1.-fl*.65));
    c*=1.-.45*uN.w*smoothstep(.1,.9,l);
    { float z=max(c.g,1.); c=mix(c/z,vec3(.90,1.,.91),min((z-1.)*.42,.85)); } r=vec4(c,1.);
    if(uW.w>=0.){ float z=exp(-uW.w*4.2); r.rgb+=GRN*z*(.20+1.1*exp(-l*2.4)); r.rgb=mix(r.rgb,LIT,z*.35*exp(-l*1.6)); } // the sky lights up with the explosion
    if(uIm>.5){ float t=abs(fract(bk)-.5)*2.,r1=.15+.62*pow(h1(j+sd*2.3),1.5),q=smoothstep(.0,.04,l-r1-.25*t); r=vec4(uIm>1.5?mix(vec3(.0,.10,.05),LIT,q):mix(vec3(1.),vec3(.0,.09,.05),q),1.); }
    r*=uS.x*uS.y;
  }else if(uPass==1){ // between the bag and the hands: the trigram seal stamps onto the bag, blast wave, then green energy wraps the hands and forearms
    float g=uW.z,b=uW.w; vec2 q=P-uW.xy;
    if(g>=0.){
      if(g<.60){ float R=S*(.18+.36*(1.-exp(-g*9.))+1.9*g*g); vec2 s=q/R*vec2(1.,-1.); vec4 z=seal(s,vec2(1./R,0.),vec2(0.,-1./R)); float a=(1.-smoothstep(.14,.44,g))*(1.-exp(-g*40.)); r.rgb+=z.rgb*a; r.a=max(r.a,z.a*a*.3); }
      float l=length(q)/S,R=.10+2.9*(1.-exp(-g*4.2)),t=abs(l-R)/(.020*exp(-g*2.)+.002); // shockwave: a thick rolling ring, a second ring chasing it, led by a thin white circle that sweeps the whole screen
      shock(r,q,S*(.10+1.85*(1.-exp(-g*3.4))),S*.20*exp(-g*2.3),floor(uT*16.),1.-smoothstep(.46,.74,g)); if(g>.08)shock(r,q,S*(.05+1.45*(1.-exp(-(g-.08)*3.4))),S*.11*exp(-g*2.6),floor(uT*16.)+5.,1.-smoothstep(.46,.74,g));
      r.rgb+=GRN*1.1*exp(-g*7.)*exp(-l*1.6); put(r,LIT,(1.-smoothstep(1.,1.6,t))*(1.-smoothstep(.30,.60,g))); put(r,vec3(1.),(1.-smoothstep(.4,.7,t))*(1.-smoothstep(.30,.60,g)));
    }
    if(b>=0.){ // explosion in the air: a solid ball of energy bursts out where the bag has just arrived, followed by two wave rings
      float B=min(b/.72,1.),l=length(q),R=S*(.05+.36*(1.-pow(1.-B,4.))),st=floor(uT*15.); vec2 d=q/max(l,.001); float x=l/(R*(.66+.36*vn(d*2.8+st*1.7)+.28*vn(d*7.+st*3.1))),h=fb(q/S*8.+vec2(3.,-uT*1.5))-(B-.34)*1.25;
      r.rgb+=GRN*1.2*(1.-B)*exp(-l/S*3.); put(r,mix(DRK,cel(1.18-max(x,x*.55+B*.75)),smoothstep(.02,.05,h)),(1.-smoothstep(1.02,1.07,x))*smoothstep(-.03,.0,h));
      shock(r,q,S*(.12+2.1*(1.-exp(-b*3.6))),S*.20*exp(-b*2.6),floor(uT*16.)+7.,1.-smoothstep(.36,.60,b)); shock(r,q,S*(.04+1.35*(1.-exp(-max(b-.07,0.)*3.6))),S*.10*exp(-b*3.)*step(.07,b),floor(uT*16.)+3.,1.-smoothstep(.36,.60,b)); }
    if(uN.w>0.){ vec2 q=P-mix(uH[5].xy,uH[4].xy,.42),a=abs(q); float w=uN.w,l=length(q)/S,A=S*.40*w*(1.+.10*sin(uT*61.)),n=9.; if(a.x<A)n=a.y/(S*.020*w*(1.-a.x/A)+.4); if(a.y<A*1.2)n=min(n,a.x/(S*.020*w*(1.-a.y/(A*1.2))+.4)); // bright star in front of the palm while charging, rays peeking out around the hand
      r.rgb+=GRN*w*.9*exp(-l*6.); put(r,GRN,1.-smoothstep(1.5,1.9,n)); put(r,LIT,1.-smoothstep(.95,1.25,n)); put(r,vec3(1.),1.-smoothstep(.55,.75,n)); }
    for(int i=0;i<2;i++){ float A=i==0?uHS.x:uHS.y; if(A<.02)continue; int k=i*4; float R=uH[k+1].z,Q; if(chain(P,k,Q)>R*7.)continue;
      vec2 e=vec2(P.x,P.y-uT*S*1.15); float n1=vn(e*vec2(1.,.62)/(R*.80)+float(i)*9.),n2=vn(e*vec2(1.,.55)/(R*.34)+float(i)*5.),lick=n1*.68+n2*.32; float d=chain(P-vec2((n1-.5)*R*.5,lick*R*(.45+.55*A)),k,Q),th=R*(.30+.42*A)*(.30+1.05*lick),v=1.-d/max(th,1.);
      r.rgb+=(1.-r.a)*GRN*.60*min(A,1.3)*exp(-max(d,0.)/(R*(.9+.5*A))); if(v>0.)put(r,mix(cel(min(v,1.)*.80),GRN*.66,smoothstep(.90,.99,v)),smoothstep(.0,.07,v)*min(A*1.5,1.)); }
    r*=uS.y;
  }else{ // topmost: light around the hands and the flash at the explosion
    for(int i=0;i<2;i++){ float A=i==0?uHS.x:uHS.y; if(A<.02)continue; int k=i*4; float R; float d=chain(P,k,R); if(d>R*2.)continue; r.rgb+=(1.-r.a)*GRN*.16*min(A,1.4)*exp(-max(d,0.)/(R*.8)); }
    if(uN.w>0.){ float l=length(P-uH[5].xy)/S; r.rgb+=GRN*uN.w*.50*exp(-l*5.5); }
    if(uW.w>=0.){ float l=length(P-uW.xy)/S,f=exp(-uW.w*9.); r.rgb+=mix(GRN,vec3(1.),.45)*f*(.35+.9*exp(-l*2.6)); r.a=max(r.a,f*.55*exp(-l*2.)); }
    r*=uS.y;
  }
  o=r;
}`;
const pmP=program(BG_VS,PM_FS);
const PM_SPOT_FS=`#version 300 es
precision highp float; in vec2 vQ,vC; out vec4 o; uniform highp int uK; uniform float uT,uP,uS,uI; // uK: 1 pressure point still glowing on the bag, 2 finger strike hit: a needle point along the thrust direction, 3 air ring on the bag's flight path; uP: progress, uS: random seed, uI: intensity
${NOISE}
const vec3 DRK=vec3(.0,.17,.075),GRN=vec3(.04,.90,.27),LIT=vec3(.68,1.,.66);
void put(inout vec4 a,vec3 c,float m){ a=vec4(mix(a.rgb,c,m),max(a.a,m)); }
void main(){
  vec2 q=vQ; float l=length(q),an=atan(q.y,q.x)/6.2831853+.5,e=1.-pow(1.-uP,3.),f=1.-uP; vec4 r=vec4(0);
  if(uK==2){
    float L=.40+1.05*e,g=f*f,a=abs(q.x),b=abs(q.y),n=9.; if(a<L)n=min(n,b/((.060*g+.003)*(1.-a/L)+.0004)); if(b<L*.34)n=min(n,a/((.046*g+.003)*(1.-b/(L*.34))+.0004)); // one very long stroke along the thrust direction, one short stroke across it
    for(int i=0;i<4;i++){ float z=(float(i)-1.5)*.17+(h1(float(i)+uS)-.5)*.10; vec2 v=vec2(cos(z),sin(z)); float s=dot(q,v),h=abs(dot(q,vec2(-v.y,v.x))),s0=.10+.55*e,s1=s0+.42*f*(.5+h1(float(i)*3.+uS)); if(s>s0&&s<s1)n=min(n,h/(.018*f*(1.-(s-s0)/(s1-s0))+.0004)); } // thin streaks spurting out behind the point of the thrust
    r.rgb+=GRN*(.95*f*exp(-l*6.)+.55*f*exp(-b*16.-a*1.6))*(1.-smoothstep(1.1,1.5,l)); put(r,DRK,1.-smoothstep(1.7,2.1,n)); put(r,GRN,1.-smoothstep(1.2,1.5,n)); put(r,LIT,1.-smoothstep(.75,1.,n)); put(r,vec3(1.),1.-smoothstep(.42,.6,n));
    float R=.07+.24*e,t=.020*f+.001,z=abs(l-R); put(r,LIT,(1.-smoothstep(t,t+.012,z))*f); put(r,vec3(1.),1.-smoothstep(.055*f,.075*f+.004,l));
  }else if(uK==3){ // air ring the bag leaves along its flight path
    float z=vn(vec2(cos(an*6.2831853),sin(an*6.2831853))*4.+uS)-.5,w=(.13*f*f+.012)*(1.+z),R=.44+.56*e,v=(l-R+w)/w,m=smoothstep(.0,.08,v)*(1.-smoothstep(.94,1.,v))*min(1.,f*2.); vec3 c=mix(DRK,GRN,smoothstep(.16,.24,v)); c=mix(c,LIT,smoothstep(.55,.63,v)); c=mix(c,vec3(1.),smoothstep(.80,.87,v));
    r.rgb+=GRN*.45*f*exp(-abs(l-R)*7.)*(1.-smoothstep(1.2,1.5,l)); put(r,c,m);
  }else{
    float p=1.+.18*sin(uT*17.+uS*6.),g=uI; r.rgb+=vec3(.03,.90,.22)*(.55+.45*g)*exp(-l*(3.6-1.2*g)/p)*(1.-smoothstep(1.,1.5,l)); put(r,GRN,(1.-smoothstep(.030,.055,abs(l-(.42+.25*g))))*(.55+.45*g)); put(r,LIT,1.-smoothstep(.20*p+.12*g,.25*p+.14*g,l)); put(r,vec3(1.),1.-smoothstep(.11*p+.12*g,.15*p+.13*g,l)); r*=min(1.,uP*8.);
  }
  o=r;
}`;
const PM_SKIN=[-.46,.04,-.10],pmSpotP=program(QUAD_VS,PM_SPOT_FS);
const pmRibP=program(`#version 300 es
in vec4 aC; uniform vec2 uRes; out vec2 vS; void main(){vS=aC.zw;gl_Position=vec4(aC.xy/uRes*2.-1.,0,1);}`,`#version 300 es
precision highp float; in vec2 vS; out vec4 o; uniform float uA; // vS: sideways offset -1..1, position along the ribbon 0 (tail) .. 1 (head)
void main(){ float d=abs(vS.x),k=vS.y; vec3 c=mix(vec3(.04,.90,.27),vec3(.68,1.,.66),1.-smoothstep(.22,.42,d)); c=mix(c,vec3(1.),(1.-smoothstep(.10,.20,d))*smoothstep(.35,.9,k)); float a=(1.-smoothstep(.55,1.,d))*(.25+.75*k)*uA; o=vec4(c*a,a*.62); }`);
const pmRibVao=gl.createVertexArray(),pmRibBuf=gl.createBuffer();
gl.bindVertexArray(pmRibVao);gl.bindBuffer(gl.ARRAY_BUFFER,pmRibBuf);gl.enableVertexAttribArray(3);gl.vertexAttribPointer(3,4,gl.FLOAT,false,0,0);gl.bindVertexArray(null);

/* Two hand shapes: the palm strike is an open hand with the wrist bent back; the finger strike keeps the wrist almost straight. The forearm is one piece with the hand, so the wrist bends at the right joint */
const PM_ARM=.13,PM_OPEN=[[[1,2,1],[1,2,1],[1,2,1],[2,2,1]],[[.072,-.022,-.062],[.117,-.042,.014],[.105,-.057,.106]],[-.10,0,-.17,-.14]], // palm strike: four fingers straight and closed together, tips slightly pinched so there is no gap, thumb upright along the edge of the palm, its tip leaning into the base of the index finger
  PM_TIPS=[[[1,3,2],[1,3,2],[68,92,52],[74,94,54]],[[.082,-.016,-.055],[.104,-.098,.012],[.018,-.128,.066]],[.06,-.10,.6,.5]]; // finger strike: index and middle fingers straight and pressed together, ring and little fingers loosely curled, thumb resting on the two curled fingers
export const PM_SET=[[0,.42],[0,.88],[0,1.40],[.36,.62],[.70,.48],[1,.50],[1,.14]]; // [0 open hand .. 1 finger strike, wrist bend]: three palm strike levels, two in-between shapes while switching technique, two finger strike levels
function pmHands(k){
  const mk=i=>{if(PM.hand[i])return;const[F,T,S]=mixN(PM_OPEN,PM_TIPS,PM_SET[i][0]);PM.hand[i]=makeHand(F,T,PM_SET[i][0],S,[PM_SET[i][1],PM_ARM])};
  if(k!=null)return mk(k);PM_SET.forEach((_,i)=>mk(i));
}
PM_SET.forEach((_,i)=>later('palms',()=>{pmHands(i)},3));later('palms',()=>{pmSeal()});

/* The camera only looks down at the formation and then dips along with the moves, it is still the player's eyes. For a target whose feet are lower than the bag (PM.deep) it first steps back until the feet are in the frame, and stays a little higher and farther (near) so the far half of the formation still shows. The two hands are placed relative to this camera, so they move with the head */
function pmCam(t){
  const K=[[0,0,5,0]],go=(a,b,...to)=>{const e=ease(t,a,b),p=K[0];K[0]=p.map((v,i)=>lerp(v,to[i],e))};
  if(REDUCED)go(.10,.60,0,.62,4.6,.15);else{const d=PM.deep,near=(a,b,y,z,q)=>go(a,b,0,y+.17*d,z+.25*d,q+.035*d);go(.05,PM.FORM+.46,0,1.02+.33*d,4.80+1.85*d,.300-.015*d);near(PM.NEAR,PM.FIRST+.05,.74,4.50,.180);near(PM.FIRST,PM.LAST,.70,4.16,.172);near(PM.LAST,PM.GO-.10,.66,4.66,.165);near(PM.GO-.02,PM.HIT+.02,.58,3.92,.140)}
  go(PM.OFF-.02,PM.OFF+.42,0,.66,4.40,-.045);go(PM.BOOM+.50,PM.BOOM+PM.OUT,0,0,5,0); // look up after the bag, then return
  const[x,y,z,q]=K[0],c=Math.cos(q),s=Math.sin(q);return{p:[x,y,z],q,X:[1,0,0],U:[0,c,-s],B:[0,s,c]};
}
const pmTurn=(C,v)=>add(add(mul(C.X,v[0]),mul(C.U,v[1])),mul(C.B,v[2])),pmMix=(A,B,e)=>({pos:mix3(A.pos,B.pos,e),a:norm(mix3(A.a,B.a,e)),g:norm(mix3(A.g,B.g,e)),th:lerp(A.th,B.th,e),m:lerp(A.m,B.m,e)});
/* Pose of one hand: pos palm, a direction from wrist to elbow, g the back side of the forearm, th how far the wrist is bent back, m from open hand (0) to finger strike (1) */
function pmPoseAt(C,s,xf,xm,yf,z,a,g,th,m=0){const hh=view.tan*z,hw=hh*view.aR;return{pos:add(C.p,pmTurn(C,[s*Math.min(xm,hw*xf),yf*hh,-z])),a:norm(pmTurn(C,[s*a[0],a[1],a[2]])),g:norm(pmTurn(C,[s*g[0],g[1],g[2]])),th,m}}
const pmScale=z=>lerp(1.24,1.0,clamp((z-.5)/2,0,1));
function pmFrame(p){ // from the forearm direction derive the finger and back-of-hand directions, using the mesh with the closest shape
  const i=p.m<.18?(p.th<.65?0:p.th<1.14?1:2):p.m<.53?3:p.m<.85?4:p.th>.32?5:6,b=PM_SET[i][1],c=Math.cos(b),n=Math.sin(b),e=norm(sub(p.g,mul(p.a,dot(p.g,p.a))));return{i,f:add(mul(p.a,-c),mul(e,n)),u:add(mul(p.a,n),mul(e,c))};
}
function pmTouch(C,s,ang,y,tau,sink=0){ // palm pressed onto the bag, forearm straight toward the shoulder
  const P=surface(ang,y),N=m3v(target.body.T,[Math.sin(ang),0,Math.cos(ang)]),S=add(C.p,pmTurn(C,[s*.52,-1.30,-.35])),p={pos:P,a:norm(add(norm(sub(S,P)),mul(N,Math.min(.6,Math.abs(ang))))),g:[s*Math.sin(tau),Math.cos(tau),.05],th:1.40,m:0},{f,u}=pmFrame(p),z=pmScale(P[2]); // when striking the side, the forearm comes in from outside so the palm sits flat on the curved surface
  p.pos=add(P,add(mul(u,.062*z-sink),mul(N,Math.max(0,-dot(f,N))*.33*z)));return p; // if the fingers lean toward the bag, move the hand back so they do not sink into it
}
const PM_TIP=[.053,.004,.403]; // the spot between the two fingertips of the finger strike shape
function pmPoke(C,s,ang,y,tau,yaw,sink=.02){ // the two fingertips touch the bag. The forearm comes in at a slant from outside, thumb up, so you see the two straight fingers stacked and the other two curled
  const P=surface(ang,y),p={pos:P,a:norm(pmTurn(C,[s*yaw,-.16-.26*y,.85])),g:pmTurn(C,[s*Math.sin(tau),Math.cos(tau),.12]),th:.14,m:1},{f,u}=pmFrame(p),z=pmScale(P[2]),x=mul(cross(u,f),s);
  p.pos=add(P,add(mul(add(add(mul(x,PM_TIP[0]),mul(u,PM_TIP[1])),mul(f,PM_TIP[2])),-z),mul(f,sink)));return p;
}
const pmReach=(C,h)=>h.tip?pmPoke(C,h.s,h.ang,h.y,h.tau,h.yaw):pmTouch(C,h.s,h.ang,h.y,h.tau);
function pmHand(s,t){ // left hand s=-1, right hand s=1. Depends only on t, so stepping t back gives the path the hand just travelled, used to draw smears
  const C=pmCam(t),r=s>0,ready=r?pmPoseAt(C,s,.50,.38,-.52,2.02,[.42,-.72,.55],[.30,.50,.80],.42):pmPoseAt(C,s,.46,.36,-.26,2.50,[.34,-.78,.52],[.12,.50,.85],.84);
  if(t<PM.FIRST-.30){ // raise up, the two hands draw two arcs in opposite directions and stop in the guard pose
    const e=ease(t,.34,1.0),w=2*Math.PI*e,q=.26*Math.sin(Math.PI*e);ready.pos=add(ready.pos,pmTurn(C,[s*q*Math.sin(w)*.9*clamp(view.aR/1.3,.25,1),q*(r?-Math.cos(w):Math.cos(w)),0]));ready.th=lerp(.42,ready.th,ease(t,.6,1.0));
    ready.pos=add(ready.pos,mul(C.U,-1.7*view.tan*2.2*(1-ease(t,.05,.36))));return ready}
  const cham=(k=0)=>pmPoseAt(C,s,.62,.46,-.50+k,2.02,[.30,-.62,.72],[.22,.75,.62],.62),H=PM.hits,touch=i=>pmReach(C,H[i]),guard=(m,k=0)=>pmMix(cham(k),pmPoseAt(C,s,.66,.50,-.40+k,2.06,[.50,-.50,.70],[.86,.46,.22],.50,1),m);
  const first=r?1:0;let i=first;while(i<PM.N&&PM.at[i]<=t)i+=2;const p=i-2,A=p>=first?touch(p):null; // p: the last palm strike, i: the next palm strike of this hand
  if(i<PM.N){
    const n=PM.at[i],B=touch(i),out=Math.pow(clamp((t-(n-.10))/.10,0,1),1.8);if(!A)return pmMix(pmMix(ready,guard(B.m),ease(t,n-.30,n-.10)),B,out);
    const T=n-PM.at[p],u=(t-PM.at[p])/T,h0=Math.min(.030/T,.22),so=clamp(.095/T,.32,.55),amp=clamp(T/.28,.36,1),w=u<h0?0:u<1-so?1-Math.pow(1-(u-h0)/(1-so-h0),2):1-Math.pow((u-1+so)/so,1.8);
    const q=pmMix(A,B,ease(u,h0,1-so*.45)),v=lerp(A.m,B.m,ease(u,h0+.06,1-so*.9)),m=pmMix(q,guard(v,q.pos[1]*.10),w*amp);m.m=v;m.pos=add(m.pos,mul(pmTurn(C,H[u<.5?p:i].arc),Math.sin(Math.PI*w)*Math.sqrt(amp)));return m;
  }
  const k=ease(t,PM.GO-.40,PM.GO-.05),j=(.004+.010*k)*(t<PM.GO?1:0),sh=[Math.sin(t*83+s)*j,Math.sin(t*97)*j,0]; // the hands tremble slightly while charging
  const pull=r?pmPoseAt(C,s,.62,.52,-.46,1.92,[.40,-.52,.76],[.10,.80,.58],1.10):pmPoseAt(C,s,.40,.30,-.34,2.60,[.32,-.70,.64],[.10,.62,.78],.90),G=pmMix(A,pull,ease(t,PM.at[p]+.03,PM.LAST+.34));G.pos=add(G.pos,sh);
  if(t<PM.GO)return G;
  const e=Math.pow(clamp((t-PM.GO)/(PM.HIT-PM.GO),0,1),1.7),g=t-PM.HIT,down=ease(t,PM.BOOM+.30,PM.BOOM+PM.OUT-.12);let R;
  if(r){R=pmMix(G,PM.kiss||pmLast64(C),e);if(g>0&&t<PM.BOOM){const q=ease(g,.16,.62),j=.008*Math.exp(-g*3);R.pos=add(R.pos,[Math.sin(t*88)*j+.10*q,Math.sin(t*101)*j-.30*q,-.10*ease(g,.10,.20)+.42*q])}}else R=pmMix(G,pmPoseAt(C,s,.80,.66,-.86,1.95,[.36,-.60,.72],[.35,.62,.70],.42),ease(t,PM.GO-.02,PM.HIT+.10)),R.pos=add(R.pos,mul(C.U,-.55*view.tan*2*ease(t,PM.OFF,PM.OFF+.45))); // the left hand pulls back to the hip to gather force
  R.pos=add(R.pos,add(mul(C.U,-1.7*view.tan*2.2*down),mul(C.B,.5*down)));return R;
}
const pmLast64=C=>pmTouch(C,1,0,PM.Y,.10,.05); // move 64: right palm strike into the middle of the bag
function pmFly(u){ // flight path of the bag, u from 0 to 1: shoots off very fast, soars, tumbles backward several times, explodes at the apex
  const A=PM.from,e=1-Math.pow(1-u,2.1),up=Math.sin(Math.min(1,u*1.05)*Math.PI/2);return{p:[lerp(A.p[0],PM_FAR[0],e),lerp(A.p[1],PM_FAR[1],up),lerp(A.p[2],PM_FAR[2],e)],R:m3m(rotAxis(norm([1,.10,.22]),-10.5*Math.pow(u,.85)),A.R),k:2.3};
}
const pmMat=(s,p)=>{const F=pmFrame(p),h={s,squash:0,pose:{pos:p.pos,f:F.f,u:F.u}},M=gloveMat(h),k=pmScale(p.pos[2])/gloveScale(p.pos[2]);for(let i=0;i<12;i++)if(i%4<3)M[i]*=k;return{M,i:F.i,z:pmScale(p.pos[2])}};

const pmHeat=t=>.10+.90*Math.pow(clamp(PM.n/PM.N,0,1),1.25)*(t<PM.BOOM?1:1-ease(t,PM.BOOM,PM.BOOM+.4)*.6); // intensity rises with the number of palm strikes
const pmCount=()=>PM.n+(PM.hit?1:0),pmGather=t=>ease(t,PM.LAST+.06,PM.GO-.06)*(1-ease(t,PM.GO,PM.HIT));
const pmPx=p=>{const m=view.VP,w=Math.max(.2,m[3]*p[0]+m[7]*p[1]+m[11]*p[2]+m[15]);return[((m[0]*p[0]+m[4]*p[1]+m[8]*p[2]+m[12])/w*.5+.5)*glc.width,((m[1]*p[0]+m[5]*p[1]+m[9]*p[2]+m[13])/w*.5+.5)*glc.height,glc.height*view.k/(2*view.tan*w)]}; // pixel on the WebGL canvas, and how many pixels one unit spans there
const pmForm=t=>clamp((t-PM.FORM)/.46,0,1)**.7; // how far the formation has spread from its center
/* The formation lies under the target's foot and follows it, because the flurry pushes the target back: the two centers always coincide */
const pmFoot=()=>{const p=add(target.body.pos,m3v(target.body.T,target.foot));return[p[0],target.foot[1],p[2]]}; // the floor stays level, only its center moves
const pmRadius=()=>clamp(view.tan*5*view.aR*.80,1.55,2.55)*(1+.42*PM.deep); // in portrait the formation shrinks to fit. Farther down it is larger, so its far side still shows while the camera is close
const pmAura=(s,t)=>ease(t,s<0?.30:.36,.80)*(.42+.75*pmHeat(t))*(1+(s>0?.75:.10)*pmGather(t)+(s>0&&t>=PM.GO?.55*(1-ease(t,PM.OFF,PM.BOOM)):0))*(1-ease(t,PM.BOOM+.2,PM.BOOM+PM.OUT-.1));
function pmPass(pass){
  const seal=pmSeal();gl.activeTexture(gl.TEXTURE2);gl.bindTexture(gl.TEXTURE_2D,seal);gl.activeTexture(gl.TEXTURE0);
  overlay(()=>{const u=pmP.u,t=fin.t,[X,Y,Z]=view.axes,k=view.tan/view.k,E=pmHeat(t),c=pmPx(pass===0&&PM.hit&&!PM.boom?target.body.pos:PM.spot||surface(0,PM.Y)),im=t-PM.HIT,H=[];
    for(const s of[-1,1]){const p=pmHand(s,t),{M,z}=pmMat(s,p),at=v=>handAt(M,v),e=add(at([0,0,-.12]),mul(p.a,(PM_ARM+.22)*z));for(const[q,r]of[[at([.05*p.m,0,lerp(.30,.46,p.m)]),lerp(.060,.012,p.m)],[at([.02*p.m,0,lerp(.05,.07,p.m)]),lerp(.125,.098,p.m)],[at([0,0,-.12]),.078],[e,.105]]){const a=pmPx(q);H.push(a[0],a[1],r*z*a[2])}}
    gl.useProgram(pmP.p);gl.uniform2f(u.uRes,glc.width,glc.height);gl.uniform1i(u.uTex,2);gl.uniform3fv(u.uCam,sub(view.cam,PM.base));gl.uniform3fv(u.uR,[...mul(X,view.tan*view.aR),...mul(Y,k),...sub(mul(Y,-(1-view.k)*k),Z)]);gl.uniform3fv(u.uH,H);gl.uniform2f(u.uHS,pmAura(-1,t),pmAura(1,t));
    gl.uniform4f(u.uS,ease(t,0,.24)*.98,1-ease(t,PM.BOOM+.52,PM.BOOM+PM.OUT),E,pmCount());
    const boom=t-PM.BOOM,g=t-PM.HIT;gl.uniform4f(u.uG,pmForm(t),REDUCED?0:.16*t+.05*Math.max(0,t-PM.FIRST)**2+.7*pmGather(t)*(t-PM.LAST),pmRadius(),boom>=0?boom+.02:g>=0?g+.02:0);
    gl.uniform4f(u.uN,t-PM.last,ease(t,PM.FORM+.20,PM.OPEN)*1.02,Math.min(9,t-PM.wave),pmGather(t));gl.uniform4f(u.uW,c[0],c[1],PM.hit?g:-1,PM.boom?boom:-1);
    gl.uniform1f(u.uT,t);gl.uniform1f(u.uIm,REDUCED||im<0||im>=.10?0:im<.05?1:2);gl.uniform1i(u.uPass,pass)});
}
function pmRibbon(pts,w,a){ // energy ribbon through points in the world, the first one is the tail
  const n=pts.length;if(n<2||a<=.01)return;const q=pts.map(pmPx),v=[];q.forEach((p,i)=>{const b=q[Math.max(0,i-1)],c=q[Math.min(n-1,i+1)],x=c[0]-b[0],y=c[1]-b[1],l=Math.hypot(x,y)||1,k=i/(n-1),r=w*p[2]*Math.pow(k,.7)*Math.min(1,(1-k)*3.5+.06)**.7;v.push(p[0]-y/l*r,p[1]+x/l*r,1,k,p[0]+y/l*r,p[1]-x/l*r,-1,k)});
  gl.uniform1f(pmRibP.u.uA,a);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(v),gl.DYNAMIC_DRAW);gl.drawArrays(gl.TRIANGLE_STRIP,0,n*2);
}
const pmRibs=fn=>{gl.disable(gl.DEPTH_TEST);gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);gl.useProgram(pmRibP.p);gl.uniform2f(pmRibP.u.uRes,glc.width,glc.height);gl.bindVertexArray(pmRibVao);gl.bindBuffer(gl.ARRAY_BUFFER,pmRibBuf);fn();gl.disable(gl.BLEND);gl.enable(gl.DEPTH_TEST)};
const pmSpots=fn=>{gl.disable(gl.DEPTH_TEST);gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);const u=pmSpotP.u;gl.useProgram(pmSpotP.p);gl.uniform2f(u.uRes,glc.width,glc.height);gl.uniform1f(u.uT,fin.t);gl.bindVertexArray(bgVAO);
  fn((k,p,r,prog,seed,I,ext=1.5,to=null)=>{const q=pmPx(p);let ax=[1,0];if(to){const b=pmPx(to),x=b[0]-q[0],y=b[1]-q[1],l=Math.hypot(x,y);if(l>1)ax=[x/l,y/l]}gl.uniform1i(u.uK,k);gl.uniform4f(u.uQ,q[0],q[1],...ax);gl.uniform4f(u.uX,ext,ext,ext,0);gl.uniform1f(u.uR,r*q[2]);gl.uniform1f(u.uP,prog);gl.uniform1f(u.uS,seed);gl.uniform1f(u.uI,I);gl.drawArrays(gl.TRIANGLE_STRIP,0,4)});gl.disable(gl.BLEND);gl.enable(gl.DEPTH_TEST)};
function pmStar(w,k,life){const q=pmPx(w),z=glc.width/view.W;stars.push({x:q[0]/z,y:view.H-q[1]/z,r:q[2]/z*k,rot:rnd(0,6.28),n:burstNo(),t:0,life,tint:PM_GRN})} // ring of ink spikes, k: radius in world units
function pmBurst(w,power,k,life,dots=true){if(dots){spawnFx(w,power,{K:{tint:PM_GRN,dot:'#c9ffd2'}},w);stars.pop()}pmStar(w,(.64+.14*power)*k,life)} // the hit bursts exactly like Wind: spiked ring and flying particles, sized for this scene's camera
const pmPoint=(s,t)=>{const p=pmHand(s,t);return p.m<.5?p.pos:add(p.pos,mul(pmFrame(p).f,.38*pmScale(p.pos[2])))}; // smear head: the palm, or the two fingertips
const pmMark=m=>{const a=m.a+(target.body.flying?0:target.body.tw),p=surface(a,m.y);return dot(m3v(target.body.T,[Math.sin(a),0,Math.cos(a)]),norm(sub(view.cam,p)))>.10?p:null}; // the struck pressure points turn with the bag, and are dropped once they rotate out of sight behind it

/* Sound: a palm strike is an open hand, so it is a crisp, thick slap with a sweep of air; a finger strike is short, thin and higher, like a sharp point jabbing skin. No musical note rings on */
/* Sound of the eight-trigram formation opening, simulating only real instruments and wind, nothing electronic: a great drum rolling up with a deep inhale, a moment of silence, then woodblock, drum and bronze bell burst out together, and finally wind sweeping through a temple courtyard.
   The left and right channels sit back to back in one array so their loudness is balanced together */

laterSounds('palms',['seal','slap','slap','slap','slap','poke','poke','poke','poke'].map(k=>'palm:'+k));
let pmLast=-1;
function pmSlap(v,rate,pan,kind='slap'){
  if(!live())return;const l=takes('palm:'+kind);let n=Math.random()*l.length|0;if(l.length>1&&n===pmLast)n=(n+1)%l.length;pmLast=n;const s=ac.createBufferSource(),g=ac.createGain(),w=ac.createGain(),q=ac.createStereoPanner?ac.createStereoPanner():ac.createGain();
  s.buffer=l[n];s.playbackRate.value=rate*rnd(.96,1.05);g.gain.value=v;w.gain.value=.26;if(q.pan)q.pan.value=pan*.7;s.connect(g);g.connect(q);q.connect(hits);g.connect(w);w.connect(room);s.start();
}
const pmCue=fn=>{if(live())PM.cues.push(cueSound(fn))};
function pmAwake(v){ // the formation awakens: a sound wide on both sides, reverberating far as in a temple hall
  if(!live())return;const b=takes('palm:seal')[0],g=ac.createGain(),w=ac.createGain(),t=ac.currentTime+.005;g.gain.value=v;w.gain.value=.16;g.connect(master);g.connect(w);w.connect(hall);
  for(const c of[0,1]){const s=ac.createBufferSource(),q=ac.createStereoPanner?ac.createStereoPanner():ac.createGain();s.buffer=b;if(q.pan)q.pan.value=c?.85:-.85;s.connect(q);q.connect(g);s.start(t,c*PM_SEAL.LEN,PM_SEAL.LEN)}
  PM.cues.push({fade(d=.1){const n=ac.currentTime;g.gain.setValueAtTime(v,n);g.gain.linearRampToValueAtTime(.0001,n+d)}});
}
const PM_EV=[ // [seconds, thing to do]
  [PM.FORM-PM_SEAL.T0,()=>pmAwake(.88)], // charge while the hands take the stance, burst exactly when the formation appears on the floor
  [PM.FORM,()=>{game.flash=Math.max(game.flash,.45);if(opts.shake)game.quake=Math.max(game.quake,.34)}],
  [PM.FIRST-.12,()=>{game.slow=.9;game.kzTo=-.08;pmCue(()=>{const T=PM.LAST-PM.FIRST+.1;burst('lowpass',130,1300,.8,.50,T,.16);burst('bandpass',420,2900,1,.30,T,.12);tone('sine',46,92,T,.24,.12)})}], // wind bed swelling with the flurry of palm strikes
  [PM.LAST+.08,()=>{game.kzTo=.16;pmCue(()=>{const T=PM.GO-PM.LAST-.20;burst('bandpass',260,4200,1.1,.85,T,.03);burst('lowpass',140,900,.8,.70,T,.03);tone('sine',54,150,T,.40,.03)})}], // suck all the energy back into the hands, then one beat of dead silence
  [PM.GO,()=>{game.slow=1;game.kzTo=-.40;pmCue(()=>burst('bandpass',520,5400,1,1.1,.07,.05,.2))}]
];
function pmStrike(i){ // one palm strike in the flurry
  const h=PM.hits[i],k=i/PM.N,w=surface(h.ang,h.y),call=PM_CALL.some(c=>c[0]===i+1),f=norm([-h.s*.30,.03,-.95]),t=PM.at[i];PM.pop=1;PM.last=t;
  soloHit(h.ang,h.y,h.tip?.045+.02*k:.085+.04*k,[f[0]*1.5,f[1],f[2]*.5],lerp(.32,.15,k)*(call?1.5:1)*(h.tip?.75:1.15),{at:w,side:h.s,power:.6});
  if(h.tip){ // finger strike: two thin straight streaks running parallel to the two fingers, and a needle point piercing along the thrust direction
    const p=pmPoke(pmCam(t),h.s,h.ang,h.y,h.tau,h.yaw),{f:d,u}=pmFrame(p),x=cross(u,d),L=rnd(2.0,2.8),e=norm(add(d,pmTurn(pmCam(t),[-h.s*rnd(.10,.45),rnd(-.34,.10),0])));PM.streak.push({t,k,tip:true,pts:[-1,1].map(j=>Array.from({length:12},(_,i)=>add(w,add(mul(x,j*(.024+.03*(1-i/11))),mul(e,lerp(-L,.10,i/11))))))});
    PM.flash.push({k:2,a:h.ang,y:h.y,d,t,r:lerp(.50,.64,k)*(call?1.25:1),life:lerp(.25,.16,k),seed:rnd(1,9)});
  }else{const C=pmCam(t),o=rnd(.75,1.5),b=add(w,[0,0,.05]),a=add(b,pmTurn(C,[h.s*o,rnd(-.75,.10)+.2*(h.y<0?1:0),rnd(.9,1.5)])),c=add(mix3(a,b,.55),pmTurn(C,[h.s*rnd(.10,.35),rnd(.10,.45),.2]));PM.streak.push({t,k,pts:Array.from({length:14},(_,j)=>bez(a,c,c,b,j/13))});} // palm strike: a thick smear sweeping in from outside along the hand, splashing wide
  pmBurst(w,h.tip?.5:.9,(h.tip?.62:1)*(call?1.3:1),lerp(.22,.14,k),i<18||call||i%4===0);PM.marks.push({a:h.ang-target.body.tw,y:h.y,t,tip:h.tip,seed:rnd(1,9)});
  game.shake=Math.min(.95,game.shake+.16+.06*k);game.flash=Math.min(.40,game.flash+.07+.06*k);if(opts.shake)game.quake=Math.max(game.quake,.06+.16*k);
  const pan=clamp(w[0]*1.6,-.8,.8),gap=(PM.at[i+1]||9)-t;if(gap>.045||i%2===0)pmSlap(lerp(.25,.33,k)*(call?1.35:1)*(h.tip?1.05:1),lerp(.94,h.tip?1.12:1.18,k),pan,h.tip?'poke':'slap');if(gap>.075&&live())burst('bandpass',h.tip?2600:900,h.tip?7200:4600,h.tip?2:1.5,.22,h.tip?.018:.03,h.tip?.022:.04,h.s*.4);
  if(call){PM.wave=t;game.flash=Math.max(game.flash,.42);tapSound(i>9?'upper':'hook',pan);}
  if(gap>.045||i%4===0)vibrate(12);
}
function pmPlan(){ // contact point of each palm strike: the first two right at the bag's chest, then spread evenly over the body, each hand favoring its own side
  const rows=[];while(rows.length<PM.N){const r=[-.66,-.42,-.18,.06,.30,.54,.76];for(let i=r.length;i>1;){const j=Math.random()*i--|0;[r[i],r[j]]=[r[j],r[i]]}if(rows.length&&Math.abs(r[0]-rows[rows.length-1])<.1)r.reverse();rows.push(...r)}
  // palm or finger strike: each hand switches technique on its own after a stretch of random length, so the two hands fall out of step and cannot be predicted. The faster the strikes, the slightly longer the stretch, so the eye can catch the hand shape
  const now=[0,1].map(()=>({tip:false,n:1+Math.random()*2.4|0})),kinds=[];
  for(let i=0;i<PM.N;i++){const q=now[i%2],k=i/PM.N;if(q.n--<=0){q.tip=!q.tip;q.n=(Math.random()*lerp(q.tip?1.5:2.1,q.tip?2.6:3.4,k))|0}if(i===4&&!kinds.includes(true))Object.assign(q,{tip:true,n:0});if(kinds.length>3&&kinds.slice(-4).every(v=>v===q.tip))Object.assign(q,{tip:!q.tip,n:0});kinds.push(q.tip)}
  return Array.from({length:PM.N},(_,i)=>{const s=i%2?1:-1,y=i<2?.22-.16*i:rows[i]+rnd(-.09,.09),low=clamp((.15-y)/.8,0,1);if(kinds[i])return{s,y,tip:true,ang:s*rnd(-.22,.40),tau:rnd(1.0,1.45),yaw:rnd(.46,.74),arc:[s*rnd(.04,.16),rnd(-.05,.08),0]};return{s,y,tip:false,ang:i<2?s*.22:s*rnd(-.14,.56),tau:i<2?.12:rnd(-.18,.34)+low*rnd(.45,.95),arc:[s*rnd(.22,.46),rnd(-.10,.26),0]}}); // for low strikes the fingers turn sideways, pointing outward
}
/* Ten brush-written digits, pre-drawn as strokes: each point is [x, y, half stroke width], the character box is 100 tall. Pressing the brush down swells the stroke, lifting it tapers the stroke */
const PM_BRUSH=[
  [66,[[45,5,1.5],[29,8,7],[14,28,13],[10,54,14.5],[17,80,13],[34,95,9],[51,82,10],[59,54,13],[54,25,12],[40,8,7],[27,3,1]]],
  [46,[[3,34,.8],[13,26,5],[27,13,10],[33,6,12]],[[22,-1,3],[33,9,14],[31,30,11],[30,56,10],[31,78,12.5],[30,92,11],[24,107,.8]]],
  [76,[[5,33,1.5],[11,18,10],[28,6,9],[45,10,13],[50,28,13],[38,50,8.5],[20,72,5],[3,93,5.5]],[[1,92,5],[18,83,8],[38,89,13],[57,93,13],[70,86,5],[80,73,.5]]],
  [66,[[3,20,1.2],[14,9,8.5],[34,4,9],[47,15,12.5],[40,32,8],[22,46,2.5]],[[20,46,2.5],[40,45,8],[55,60,14],[49,82,14.5],[31,96,10],[12,94,6],[-2,80,.6]]],
  [77,[[41,-4,1.5],[37,7,11],[27,29,8],[14,50,5.5],[1,66,6.5]],[[-1,67,6],[18,63,6],[42,62,8],[62,61,9.5],[80,50,.6]],[[39,30,2],[48,39,12.5],[47,60,11],[46,82,12.5],[34,108,.6]]],
  [71,[[18,3,4],[20,12,9],[16,28,7],[10,47,5]],[[9,47,4],[27,37,7],[47,46,12.5],[55,66,15],[43,88,13],[23,97,8],[4,92,4],[-5,80,.6]],[[13,10,6],[32,12,8.5],[52,10,11],[64,4,6],[76,-9,.5]]],
  [66,[[57,-4,.6],[43,8,8],[23,31,11],[11,59,14],[18,85,12.5],[36,94,9],[53,82,12],[53,65,11],[40,54,6],[25,62,3],[15,75,.8]]],
  [66,[[0,29,.8],[7,13,9.5],[27,13,7],[47,8,10.5],[57,9,12]],[[50,3,6],[57,13,12.5],[45,34,9],[34,58,10],[28,80,13.5],[17,106,.6]]],
  [66,[[53,17,5],[39,5,8],[21,12,10.5],[18,27,12],[34,43,11],[52,61,13],[52,81,13],[35,95,9.5],[15,86,10.5],[12,69,9.5],[27,50,5.5],[46,33,6.5],[56,17,7],[53,3,.8]]],
  [66,[[51,19,5],[36,5,8],[17,15,12],[13,34,13],[27,48,8.5],[43,39,5.5],[52,21,5]],[[49,1,2.5],[55,14,12],[53,37,12.5],[47,62,12],[36,85,10.5],[13,107,.6]]]
];
const PM_HAN={ // the seven Chinese characters of the text columns on the left, same brush, 100 square box
  二:[100,[[21,31,3],[28,29,8.5],[50,29,6],[69,25,8.5],[77,28,5.5]],[[1,75,4],[10,73,10.5],[42,74,7],[82,69,10.5],[95,73,6.5]]],
  三:[100,[[19,15,3],[26,14,7.5],[50,15,5.5],[71,11,8],[79,14,5.5]],[[23,48,2.5],[30,46,7],[52,46,5],[69,43,7],[76,46,5]],[[0,82,4],[10,80,10],[42,80,6.5],[84,75,10],[97,79,6]]],
  十:[100,[[0,47,4],[10,45,10.5],[45,43,7],[84,38,10.5],[96,42,6.5]],[[43,-3,2],[50,5,12.5],[50,32,9.5],[50,66,10],[49,86,9.5],[47,109,.6]]],
  八:[104,[[35,20,2.5],[40,29,10],[34,50,9],[21,73,7.5],[1,95,.8]],[[50,6,1.5],[60,13,8],[66,36,8.5],[77,61,12],[90,80,14],[107,86,.8]]],
  六:[100,[[43,-4,1.5],[51,3,8.5],[57,14,9.5],[56,20,5]],[[0,42,4],[10,40,10],[45,38,6.5],[84,33,10.5],[96,37,6.5]],[[34,53,2.5],[38,59,9.5],[29,77,7.5],[8,101,.8]],[[57,52,2],[66,59,9],[78,76,12],[88,91,12],[91,97,6]]],
  四:[100,[[8,18,2.5],[14,25,8.5],[16,52,7.5],[20,80,8.5],[20,89,6]],[[14,23,5],[45,20,6.5],[76,15,9],[88,18,10.5],[86,46,8.5],[82,78,9.5],[81,90,6]],[[38,25,3],[41,33,6.5],[37,50,5.5],[25,65,.8]],[[59,22,3],[61,32,6.5],[60,46,6],[66,55,6.5],[75,54,1.5]],[[20,82,4],[48,80,6.5],[80,77,5]]],
  掌:[106,[[49,-13,1.8],[52,-7,6.3],[51,8,4]],[[27,-8,1.4],[34,-2,6.2],[37,6,3]],[[77,-12,5.4],[69,0,4.4],[61,8,.8]],[[9,13,1.8],[11,19,6],[4,33,2.2]],[[12,18,3.8],[50,13.5,4.3],[84,10.5,6],[93,13,6.6],[84,29,.8]],[[31,26,2],[34,30.5,4.6],[37,45,3.6]],[[33,28.5,3],[60,25,4.2],[67,27,5.2],[63,43,3.6]],[[37,43.5,3],[63,41,3.4]],[[76,51,5.4],[52,56.5,4.2],[22,61.5,.8]],[[13,75,2.6],[21,73,5.6],[52,71,3.8],[79,67.5,5.8],[87,70,3.6]],[[-3,91,3],[7,89.5,6.8],[50,87.5,4.4],[92,83,7.4],[103,86.5,4.6]],[[47,55,2.6],[52,61,6.2],[53.5,82,5.8],[52,102,6.8],[46,110,5],[31,101,.6]]]
};
function pmGlyph([W,...strokes],q,han){ // one character to images: mask (white ink) and back (black ink outline, green rim), the frame is PAD wider than the character on each side
  const NIB=.70,R=()=>(q=(q*48271)%2147483647)/2147483647,rr=(a,b)=>a+(b-a)*R(),Z=2.6,PAD=20,cv=()=>{const c=document.createElement('canvas');c.width=(W+PAD*2)*Z;c.height=(100+PAD*2)*Z;return c};
  const c=cv(),g=c.getContext('2d');g.scale(Z,Z);g.translate(PAD,PAD);g.fillStyle=g.strokeStyle='#fff';g.lineCap='round';
  for(const S0 of strokes){
    const wb=han?.5:1,S=S0.map(([x,y,w])=>[x+rr(-wb,wb),y+rr(-wb,wb),w*rr(.95,1.06)]),len=S0.reduce((a,s,i)=>i?a+Math.hypot(s[0]-S0[i-1][0],s[1]-S0[i-1][1]):0,0),fat=han?Math.max(...S0.map(s=>s[2]))/13:1,n=S.length-1,P=[],at=i=>S[Math.max(0,Math.min(n,i))];
    for(let i=0;i<n;i++)for(let j=0;j<26;j++){const t=j/26,[a,b,e,f]=[at(i-1),at(i),at(i+1),at(i+2)];P.push([0,1,2].map(k=>k===2?b[2]+(e[2]-b[2])*t*t*(3-2*t):.5*(2*b[k]+(e[k]-a[k])*t+(2*a[k]-5*b[k]+4*e[k]-f[k])*t*t+(3*b[k]-a[k]-3*e[k]+f[k])*t*t*t)))}P.push(S[n]);
    const N=P.length,V=P.map((p,i)=>{const a=P[Math.max(0,i-1)],b=P[Math.min(N-1,i+1)],x=b[0]-a[0],y=b[1]-a[1],l=Math.hypot(x,y)||1;return[-y/l,x/l]}),E=P.map((p,i)=>{const k=V[i][0]*.6967-V[i][1]*.7174;return p[2]*Math.sqrt(k*k+(1-k*k)*NIB*NIB)}),off=(i,o)=>[P[i][0]+V[i][0]*E[i]*o,P[i][1]+V[i][1]*E[i]*o]; // E: true half width of the stroke in the current direction of travel
    const nz=()=>{const v=Array.from({length:N/5+3|0},R);return i=>{const p=i/5,k=p|0,f=p-k;return v[k]+(v[k+1]-v[k])*f-.5}},nl=nz(),nr=nz();
    for(let i=0;i<N;i++){const[x,y,w]=P[i],l=w*(1+.13*nl(i)),r=w*(1+.13*nr(i));g.beginPath();g.ellipse(x+V[i][0]*(l-r)/2,y+V[i][1]*(l-r)/2,Math.max(.8,(l+r)/2),Math.max(.7,(l+r)/2*NIB),-.8,0,6.2832);g.fill()} // stroke body: a tilted oval brush tip stamped repeatedly
    const line=(o,a,b,w,cut)=>{g.globalCompositeOperation=cut?'destination-out':'source-over';for(let i=a;i<b&&i<N-1;i++){const k=Math.sin(Math.PI*(i-a+.5)/(b-a)),[x,y]=off(i,o),[X,Y]=off(i+1,o);g.lineWidth=Math.max(.05,w*k);g.beginPath();g.moveTo(x,y);g.lineTo(X,Y);g.stroke()}g.globalCompositeOperation='source-over'};
    for(let k=0;k<4;k++){const a=N*rr(.1,.6)|0;line((k%2?1:-1)*rr(.96,1.06),a,a+N*rr(.2,.5)|0,rr(.8,1.5)*fat)} // brush hairs splaying out at both edges
    if(N>70&&(!han||len>42))for(let k=0;k<5;k++){const a=N*rr(.52,.72)|0;line(-.72+.36*k+rr(-.10,.10),a,a+N*rr(.18,.40)|0,rr(.9,2.2)*fat,true)} // flying white: the brush runs dry at the end of the stroke, leaving white fibers
  }
  if(!han)for(let k=0;k<2;k++){const a=rr(.5,2.6),e=rr(.84,.98);g.beginPath();g.arc(W/2+Math.cos(a)*W*.55*e,50+Math.sin(a)*56*e,rr(.8,2),0,6.2832);g.fill()} // ink splatter
  const back=cv(),b=back.getContext('2d'),ink=(col,r)=>{let t=cv(),x=t.getContext('2d');x.drawImage(c,0,0);x.globalCompositeOperation='source-in';x.fillStyle=col;x.fillRect(0,0,t.width,t.height);
    for(let k=0;k<3;k++){const o=cv(),y=o.getContext('2d');for(let i=0;i<14;i++)y.drawImage(t,Math.cos((i+k/3)/14*6.2832)*r/3*Z,Math.sin((i+k/3)/14*6.2832)*r/3*Z);y.drawImage(t,0,0);t=o}b.drawImage(t,0,0)}; // grow the character in three rounds, a third of the thickness each, so the outline is solid and round and sharp stroke ends do not get speckled
  ink('#04130a',han?8:9);ink('#12b850',han?1.9:2.3);return{mask:c,back,w:W,Z,PAD};
}
const PM_NUM={ink:null,cv:null,n:0,w:0}; // ink: units and tens digits (two differently written versions, so 11, 22, 33 do not look identical)
const pmInk=()=>PM_NUM.ink||(PM_NUM.ink=[0,1].map(v=>Array.from({length:v?7:10},(_,d)=>pmGlyph(PM_BRUSH[d],(v+1)*7919+d*104729+1))));
function pmNumber(n,x,y,h,k){ // palm strike counter, height h: white ink shading into green, greener as the count grows. Redrawn only when the number changes
  const L=[...String(n)].map((c,i,a)=>pmInk()[a.length-1-i][+c]),{Z,PAD}=L[0],N=PM_NUM;
  if(N.n!==n||!N.cv){N.n=n;const c=N.cv=N.cv||document.createElement('canvas');N.w=L.reduce((a,l)=>a+l.w+7,-7);c.width=(N.w+PAD*2)*Z;c.height=L[0].mask.height;const g=c.getContext('2d'),each=q=>{let X=0;for(const l of L){g.drawImage(l[q],X*Z,0);X+=l.w+7}};
    each('mask');g.globalCompositeOperation='source-in';const G=g.createLinearGradient(0,PAD*Z,0,(PAD+100)*Z);G.addColorStop(.25,'#fff');G.addColorStop(1,n>PM.N?'#c9ffd2':['#e4ffe9','#b4ffc4','#7dffa0','#45f584'][Math.min(3,n/16|0)]);g.fillStyle=G;g.fillRect(0,0,c.width,c.height);g.globalCompositeOperation='destination-over';each('back')}
  const e=h/100;fx.setTransform(view.dpr,0,0,view.dpr,0,0);fx.translate(Math.min(x,view.W-(N.w/2+13)*e*k),y);fx.rotate(-.06);fx.scale(k*e,k*e);fx.globalAlpha=1;fx.drawImage(N.cv,-N.w/2-PAD,-50-PAD,N.w+PAD*2,100+PAD*2);
}
const PM_TXT={ink:null,cv:null,s:''},pmHan=()=>PM_TXT.ink||(PM_TXT.ink=Object.fromEntries(Object.entries(PM_HAN).map(([c,g],i)=>[c,pmGlyph(g,i*7919+31,true)])));
function pmCall(s,x,y,size,at,fill,j){ // a vertical column of brush text: pops from large to small at time at, then trembles slightly, j: tremble amount
  const e=fin.t-at;if(e<0)return;const L=[...s].map(c=>pmHan()[c]),{Z,PAD}=L[0],N=PM_TXT,D=119,H=D*(L.length-1)+100+PAD*2,W=104+PAD*2;
  if(N.s!==s){N.s=s;const c=N.cv=N.cv||document.createElement('canvas');c.width=W*Z;c.height=H*Z;const g=c.getContext('2d'),put=(q,l,i)=>g.drawImage(q,(104-l.w)/2*Z,i*D*Z);
    L.forEach((l,i)=>put(l.back,l,i));L.forEach((l,i)=>{const t=document.createElement('canvas'),q=t.getContext('2d');t.width=l.mask.width;t.height=l.mask.height;q.drawImage(l.mask,0,0);q.globalCompositeOperation='source-in';const G=q.createLinearGradient(0,PAD*Z,0,(PAD+100)*Z);G.addColorStop(.3,'#fff');G.addColorStop(1,fill);q.fillStyle=G;q.fillRect(0,0,t.width,t.height);put(t,l,i)})}
  size=Math.min(size,(view.H-16)/(H-PAD)*104);const half=(H-PAD)/2*size/104+4;y=clamp(y,half,view.H-half); // on a short screen the text shrinks so the whole column fits
  const step=Math.floor(fin.t*15),n=k=>{const v=Math.sin((step*3+k+size)*127.1)*43758.5;return v-Math.floor(v)-.5},k=(1+1.5*Math.exp(-e*15))*size/104;
  fx.setTransform(view.dpr,0,0,view.dpr,0,0);fx.translate(x+n(1)*size*j,y+n(2)*size*j);fx.rotate(-.05);fx.scale(k,k);fx.globalAlpha=Math.min(1,e/.05);fx.drawImage(N.cv,-W/2,-H/2,W,H);fx.globalAlpha=1;
}
addFinisher({id:'palms',lead:0,hud:false,
  get hands(){return fin.t<.20}, // the current stance's hands slide down, bare hands come up
  start(){pmHands();pmSeal();Object.assign(PM,{grip:hold('palms'),n:0,ev:0,tap:0,hit:false,boom:false,hits:pmPlan(),marks:[],flash:[],streak:[],pops:[],cues:[],pop:0,last:-9,wave:-9,kiss:null,spot:null,from:null,ring:0,debris:[],base:pmFoot(),deep:Math.max(0,-HALF-target.foot[1]),
    mote:Array.from({length:46},(_,i)=>({ring:i%2,a:rnd(0,6.28),r:rnd(.45,1),d:rnd(0,.24),m:Math.random()*PM.N|0,s:rnd(-1,1)}))});game.slow=.35;game.kzTo=.10;takeHands()},
  skip(){if(fin.t<PM.GO-.16){for(const c of PM.cues)c.fade(.05);PM.cues=[];PM.ev=PM_EV.length-1;for(let i=PM.n;i<PM.N;i++)PM.marks.push({a:PM.hits[i].ang,y:PM.hits[i].y,t:PM.GO-.3,tip:PM.hits[i].tip,seed:rnd(1,9)});PM.n=PM.N;fin.t=PM.GO-.14}},
  pose(h){const e=ease(fin.t,0,.20);h.pose.pos=add(h.from.pos,[0,-1.3*e,.1*e])},
  cam(){const c=pmCam(fin.t);view.cam[1]+=c.p[1];view.cam[2]+=c.p[2]-5;view.pitch=c.q;if(!REDUCED){const t=fin.t,g=ease(t,PM.FIRST,PM.LAST)*(1-ease(t,PM.LAST,PM.LAST+.2));view.roll+=.012*Math.sin(t*9)*g+(-.05*pmGather(t)+.03*ease(t,PM.GO,PM.HIT)*(1-ease(t,PM.BOOM,PM.BOOM+.3)))}},
  sun(){const t=fin.t,h=ease(t,PM.FORM,PM.FORM+.5)*(.55+.55*pmHeat(t));return{from:[0,-.80,.35],c:[.06*h,1.05*h,.42*h],air:[.045,.125,.085],k:ease(t,0,.24)*(1-ease(t,PM.BOOM+.52,PM.BOOM+PM.OUT))}}, // the formation on the floor shines upward
  lit(){const t=fin.t;return[.05,.95,.38,ease(t,PM.FORM,PM.FORM+.5)*(.30+.75*pmHeat(t)+.35*pmGather(t)+(PM.boom?2.2*Math.exp(-(t-PM.BOOM)*3):0))*(1-ease(t,PM.BOOM+.5,PM.BOOM+PM.OUT))]},
  step(raw){
    const t=fin.t;if(!PM.from)PM.base=mix3(PM.base,pmFoot(),1-Math.exp(-raw*12)); // smoothed, so the formation glides instead of shaking with every strike
    while(PM.ev<PM_EV.length&&t>=PM_EV[PM.ev][0])PM_EV[PM.ev++][1]();
    while(PM.n<PM.N&&t>=PM.at[PM.n])pmStrike(PM.n++);
    PM.pop*=Math.exp(-raw*14);PM.flash=PM.flash.filter(f=>t-f.t<f.life);PM.pops=PM.pops.filter(q=>t<q.t||pmStar(q.p,q.k,.26));PM.streak=PM.streak.filter(f=>t-f.t<.20);
    if(t<PM.HIT){const k=Math.exp(-raw*(t<PM.FIRST||t>PM.LAST?5:2.6));PM.grip.still({swing:k,spin:k,angle:t>PM.LAST?Math.exp(-raw*4):1}); // hold the bag in front, while charging the bag hangs almost still
      if(opts.shake&&t>PM.LAST)game.quake=Math.max(game.quake,.20*pmGather(t));return}
    const w=surface(0,PM.Y);
    if(!PM.hit){ // move 64, a straight palm strike into the middle of the bag: the picture freezes, the bag folds around the palm
      PM.hit=true;PM.last=PM.wave=t;PM.pop=1;PM.spot=w;PM.kiss=pmLast64(pmCam(PM.HIT));pmBurst(w,3,1.45,.30);soloHit(0,PM.Y,.19,[0,0,-1],1.2,{at:w,fatal:true});PM.grip.bend(-.26);game.flash=1;game.stop=.12;quake(1.25,18);hitSound('upper',2.8,0);pmSlap(1.05,.74,0);
      if(live()){tone('sine',124,24,.004,1.4,1.05);burst('highpass',7000,1800,.8,1.0,.001,.08);burst('lowpass',6400,120,.8,1.6,.004,.85);burst('bandpass',900,220,.7,.9,.03,.70)} // the shockwave roars and spreads
      vibrate([140,50,120,480,420]);
    }
    if(!PM.boom&&t>=PM.OFF){ // the chain snaps, the bag flies far away, leaving an air ring at each stretch
      if(!PM.from){PM.from={p:[...target.body.pos],R:[...target.body.M]};PM.grip.bend(null,-3);game.kzTo=.10;if(live()){chainSound(1);burst('highpass',5200,2400,1.2,.5,.001,.05);burst('bandpass',3400,260,1.1,1.0,.05,.80);burst('lowpass',900,110,.8,.8,.04,.80);burst('lowpass',420,190,.8,.75,.50,.45);burst('bandpass',620,300,.9,.40,.62,.30)}} // a whoosh receding and dropping in pitch, the wind keeps howling until the explosion
      const u=Math.min(1,(t-PM.OFF)/(PM.BOOM-PM.OFF));PM.grip.fly(pmFly(u));if(opts.shake)game.quake=Math.max(game.quake,.42*(1-u));
      while(PM.ring<PM_RINGS.length&&u>=PM_RINGS[PM.ring]){const k=PM.ring++;PM.flash.push({k:3,p:pmFly(PM_RINGS[k]).p,t,r:1.5+.42*k,life:.50+.05*k,seed:rnd(1,9)})}
      if(u>=1){ // explosion in mid-air
        PM.boom=true;PM.spot=[...target.body.pos];for(const c of PM.cues)c.fade(.1);defeat();game.flash=1;
        PM.debris=Array.from({length:26},(_,i)=>{const a=i/26*6.2831853+rnd(-.12,.12),v=rnd(10,24);return{v:[Math.cos(a)*v,Math.sin(a)*v+2,rnd(0,10)],w:rnd(.06,.13),life:rnd(.50,.95)}});
        for(let i=0;i<7;i++){const a=rnd(0,6.28),d=rnd(1.6,3.8);PM.pops.push({p:add(PM.spot,[Math.cos(a)*d,Math.sin(a)*d,rnd(-.5,1.5)]),t:t+.08+i*.034,k:rnd(1.4,2.5)})} // chain explosions around the fireball
        if(live()){tone('sine',96,22,.006,1.3,1.5);burst('lowpass',5200,140,.7,1.3,.01,1.5);for(let i=0;i<6;i++)burst('lowpass',1500,240,.8,.42,.004,.16,rnd(-.6,.6),.14+i*.075)}
      }
    }
    if(t>=PM.BOOM+PM.OUT){for(const h of hands)h.pose=clonePose({...h.pose,pos:add(idlePose(h,game.time).pos,[0,-1.2,.1])});freeHands();endFinisher()}
  },
  drawBack(){pmPass(0)},
  drawMid(){
    const t=fin.t,swell=ease(t,PM.OFF,PM.BOOM),gone=PM.boom;
    if(!gone)pmSpots(spot=>{for(const m of PM.marks){const p=pmMark(m);if(p)spot(1,p,(m.tip?.046:.072)+.075*swell+.02*pmGather(t),Math.min(1,t-m.t+.02),m.seed,Math.min(1,.10+swell+.35*pmGather(t)))}});
    pmRibs(()=>{
      for(const q of PM.streak){const a=clamp((t-q.t)/.20,0,1);if(q.tip)for(const l of q.pts)pmRibbon(l.slice(Math.min(7,a*8|0)),(.017+.006*q.k)*(1-a*.5),1-a*a);else pmRibbon(q.pts.slice(Math.min(10,a*11|0)),(.130+.06*q.k)*(1-a*.5),(1-a*a)*(.70+.30*q.k))}
      if(t<PM.BOOM)for(const s of[-1,1]){const L=t<PM.FIRST-.2?.22:.075;pmRibbon(Array.from({length:18},(_,j)=>pmPoint(s,Math.max(0,t-L*(1-j/17)))),t<PM.FIRST-.2?.085:lerp(.150,.030,pmHand(s,t).m),(t<PM.FIRST-.2?.85:1)*ease(t,.28,.50)*(t>PM.HIT?1-ease(t,PM.HIT,PM.HIT+.12):1))}
      if(PM.from&&!PM.boom){const u=(t-PM.OFF)/(PM.BOOM-PM.OFF);for(let i=0;i<5;i++)pmRibbon(Array.from({length:22},(_,j)=>{const q=Math.max(0,u-.26*(1-j/21)),a=q*13+i*1.2566,d=.62*(.35+.65*j/21);return add(pmFly(q).p,[Math.cos(a)*d,Math.sin(a)*d,0])}),.085,.85*ease(u,0,.10))} // comet tail: five bands of energy twisting around the flight path
      for(const d of PM.debris){const e=t-PM.BOOM,at=q=>add(PM.spot,[d.v[0]*q*(1-.3*q),d.v[1]*q*(1-.3*q)-5*q*q,d.v[2]*q]);if(e>0&&e<d.life)pmRibbon(Array.from({length:9},(_,j)=>at(Math.max(0,e-.16*(1-j/8)))),d.w*1.6,1-(e/d.life)**2)} // fragments of energy flung out, trailing smears
      if(t>PM.LAST&&t<PM.GO+.02&&!PM.hit){const to=pmPoint(1,t),R=pmRadius(); // energy from the formation and from the pressure points on the bag converges into the right palm
        for(const m of PM.mote){const src=m.ring?add(PM.base,[Math.sin(m.a)*m.r*R,0,-Math.cos(m.a)*m.r*R]):PM.marks[m.m]&&pmMark(PM.marks[m.m]);if(!src)continue;const T0=PM.LAST+.06+m.d,at=q=>{const e=clamp((q-T0)/.30,0,1)**2,p=mix3(src,to,e),b=Math.sin(Math.PI*e);return add(p,[m.s*.45*b,(m.ring?.35:.15)*b,.2*b])},k=(t-T0)/.30;if(k<=0||k>=1.1)continue;pmRibbon(Array.from({length:8},(_,j)=>at(t-.075*(1-j/7))),.026,Math.min(1,k*4)*(1-ease(k,.95,1.1)))}}
    });
    pmSpots(spot=>{for(const f of PM.flash){if(t<f.t)continue;const p=f.p||surface(f.a,f.y);spot(f.k,p,f.r,(t-f.t)/f.life,f.seed,1,1.5,f.d&&add(p,mul(f.d,.5)))}});
    pmPass(1);
  },
  draw3D(o){
    const t=fin.t;if(!PM.hand[6]||t<.04||t>PM.BOOM+PM.OUT-.06)return;
    for(const s of[-1,1]){
      const p=pmHand(s,t),{M,i,z}=pmMat(s,p),H=PM.hand[i],w0=handAt(M,H.w0),el=add(w0,mul(p.a,1.02*z)),C=pmCam(t),sh=add(C.p,pmTurn(C,[s*.62,-1.75,-.55])),l=handAt(M,[0,.32,.10]),A=pmAura(s,t);
      gl.uniform4f(o.uGlow,...l,Math.min(A,.85)*.60);bareArm(o,M,el,sh,PM_SKIN,[.03,.85,.32],H.w0,CUFF_MID);gl.uniform3fv(o.uGlowC,PM_SKIN);drawHand(o,H,M); // energy light on the skin: less red so it turns green instead of burning to white
    }
    gl.uniform4f(o.uGlow,0,0,0,0);
  },
  drawFront(){pmPass(2)},
  draw2D(){ // left: a text column each time the palm strike count doubles; right: every palm strike counted
    const t=fin.t,u=pxPerUnit(BR),c=project([0,.1,0]),dx=Math.min(u*1.42,view.W*.35),size=Math.min(u*.42,view.W*.15),n=pmCount();if(t>PM.BOOM+.05)return;
    if(!PM.hit){let k=-1;PM_CALL.forEach((q,i)=>{if(PM.n>=q[0])k=i});if(k>=0){const[v,s]=PM_CALL[k];pmCall(s,clamp(c[0]-dx,size*.7,view.W),clamp(c[1]-u*.25,size*2.2,view.H),size*(1+.05*k),PM.at[v-1],['#e4ffe9','#d2ffdb','#b4ffc4','#94ffb0','#7dffa0'][k],.015+.012*k)}}
    else pmCall('六十四掌',clamp(c[0]-dx,size*.85,view.W),clamp(c[1]-u*.10,size*2.9,Math.max(size*2.9,view.H-size*3.1)),size*1.30,PM.HIT,'#c9ffd2',.05);
    if(n){const q=rushSpot(),z=q.size*(PM.hit?1.45:1);pmNumber(n,q.x+u*.12,q.y,z*1.02,1+.28*PM.pop)}
  },
  progs:[pmP,pmSpotP,pmRibP],
  warm(){const a=keep(PM,'hits','marks','flash','streak');pmInk();pmHan();PM.hits=pmPlan();PM.marks=[{a:0,y:0,t:0,seed:1}];PM.flash=[2,3].map(k=>({k,a:0,y:0,t:PM.FIRST,r:.4,life:9,seed:1}));PM.streak=[{t:PM.FIRST,k:0,pts:[[0,0,1],[0,.2,.6]]}];fin.t=PM.FIRST+.05;return a}
});
