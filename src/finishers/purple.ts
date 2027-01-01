/* ───── Hollow Purple: bare hands, the blue orb 蒼 and the red orb 赫 swirl into each other to form the purple orb 茈, then a finger flick sends it off ───── */
// @ts-nocheck
import {vibrate} from '../ui/device.ts';
import {surface,target} from '../target/target.ts';
import {REDUCED,clamp,lerp,rnd} from '../core/base.ts';
import {opts} from '../ui/actions.ts';
import {later} from '../engine/bake.ts';
import {add,mix3,mul,norm,sub} from '../core/math.ts';
import {BG_VS,BR,NOISE,gl,glc,program} from '../engine/webgl.ts';
import {fx,project,pxPerUnit,view} from '../engine/view.ts';
import {WRIST,bareArm,drawHand,handAt,makeHand} from '../stances/barehand.ts';
import {clonePose,hands,idlePose} from '../stances/hands.ts';
import {game,quake} from '../scenes/game.ts';
import {ac,burst,bus,cueSound,live,toBuf,tone,unpack,up2x} from '../engine/audio.ts';
import {gloveMat} from '../engine/render.ts';
import {addFinisher,ease,endFinisher,fin,finalHit,freeHands,overlay,takeHands,tapHit} from './finisher.ts';
import {JP} from './shared/hud.ts';
const HP={A:.25,B:.86,JOIN:1.48,PU:2.08,GO:3.12,HOLD:.78,OUT:.42,shot:false,ko:false,ev:0,tap:0,cues:[],hand:null,voice:null}; // seconds: blue, red, merge, turn purple, flick, hold, fade out
const HP_FS=`#version 300 es
precision highp float; out vec4 o; uniform vec2 uRes,uP; uniform vec3 uA,uB,uC; uniform vec4 uS; uniform float uT,uFl,uIm; uniform highp int uPass;
// uA, uB, uC: center and radius of the blue, red and purple orbs (pixels); uP: fingertip; uS: background darkness, merging, fired, how much is left; uFl: glint at the fingertip; uIm: inverted-color frame at the flick
${NOISE}
mat2 rot(float a){float c=cos(a),s=sin(a);return mat2(c,s,-s,c);}
vec3 cel(float x,vec3 e,vec3 b,vec3 l){ vec3 c=mix(e,b,1.-smoothstep(1.,1.035,x)); c=mix(c,l,1.-smoothstep(.76,.80,x)); return mix(c,vec3(1.),1.-smoothstep(.46,.52,x)); }
void put(inout vec4 a,vec3 c,float m){ a=vec4(mix(a.rgb,c,m),max(a.a,m)); }
void main(){
  vec2 P=gl_FragCoord.xy; float S=min(uRes.x,uRes.y),sd=floor(uT*18.); vec4 r=vec4(0);
  if(uPass==0){ // the void: purple nebula, stars, blue and red light from both sides
    vec2 p=(P-uC.xy)/S; float l=length(p),an=atan(p.y,p.x),n=fb(p*2.3+vec2(uT*.12,3.)),mv=uS.y*(1.-uS.y)*4.;
    vec3 c=mix(vec3(.010,.004,.034),vec3(.15,.035,.33),smoothstep(.42,.86,n)*(.45+.55*max(uS.y,.25)));
    c+=vec3(.01,.17,.62)*exp(-length(P-uA.xy)/S*3.2)*min(uA.z/S*9.,1.)*.75+vec3(.66,.035,.05)*exp(-length(P-uB.xy)/S*3.2)*min(uB.z/S*9.,1.)*.75;
    vec2 g=p*30.,k=floor(g); float h=h2(k); c+=vec3(.80,.72,1.)*step(.90,h)*smoothstep(.16*fract(h*37.),.0,length(fract(g)-.5-.3*(vec2(h2(k+3.),h2(k+7.))-.5)))*(.4+.6*vn(vec2(uT*5.,h*90.)));
    float sp=sin(an*2.+log(l+.02)*5.5+uT*9.)*.5+.5; c+=mix(vec3(.05,.30,1.),vec3(1.,.12,.20),step(0.,sin(an+log(l+.02)*2.75+uT*4.5)))*pow(sp,7.)*mv*smoothstep(.03,.16,l)*smoothstep(1.,.25,l)*.85;
    c+=vec3(.40,.10,.85)*exp(-l*4.5)*uS.y*.55;
    vec2 e=P-uP; float er=length(e)/S,bk=(atan(e.y,e.x)/6.2831853+.5)*120.,j=floor(bk),r0=.26+.46*h1(j*1.7+sd);
    c+=mix(vec3(.72,.32,1.),vec3(1.),step(.8,h1(j+4.)))*step(.50,h1(j+sd*1.3))*smoothstep(r0,r0+.03,er)*(1.-smoothstep(.26,.42,abs(fract(bk)-.5)))*uS.z*uS.w*.9;
    r=vec4(c,1.)*uS.x*uS.w;
  }else if(uPass==1){
    vec3 gl=vec3(0);
    if(uA.z>.5){ vec2 q=(P-uA.xy)/uA.z; float l=length(q),an=atan(q.y,q.x); vec2 d=rot(l*2.6-uT*8.)*q/max(l,.001); // blue: sucks in, swirls
      float x=l/(1.+.18*(vn(d*2.5+9.)-.5)),sw=sin(an*3.+log(l+.05)*7.+uT*16.); vec3 c=cel(x,vec3(.01,.03,.22),vec3(.04,.30,1.),vec3(.34,.78,1.)); c=mix(c,vec3(.02,.12,.62),smoothstep(.55,.85,sw)*smoothstep(.42,.60,x)*step(x,1.)*.8);
      put(r,c,1.-smoothstep(1.07,1.12,x)); gl+=vec3(.05,.34,1.)*.75*exp(-1.25*max(x-1.,0.));
      for(int i=0;i<3;i++){ float fi=float(i),R=1.95-fract(uT*1.9+fi/3.)*.85,w=.035*(1.2-(R-1.1)); float gap=smoothstep(.25,.45,fract(an/6.2831853+fi*.37+uT*.9)); put(r,vec3(.62,.90,1.),smoothstep(w,w*.4,abs(l-R))*gap*smoothstep(1.95,1.6,R)); } }
    if(uB.z>.5){ vec2 q=(P-uB.xy)/uB.z; float l=length(q); vec2 d=q/max(l,.001); // red: pushes out, sharp spikes
      float x=l/(1.+.62*pow(vn(d*4.6+sd*3.1),3.)+.06*sin(uT*60.)); vec3 c=cel(x,vec3(.22,.0,.02),vec3(1.,.07,.08),vec3(1.,.56,.36));
      put(r,c,1.-smoothstep(1.07,1.12,x)); gl+=vec3(1.,.09,.06)*.75*exp(-1.25*max(x-1.,0.));
      float bk=(atan(q.y,q.x)/6.2831853+.5)*26.,j=floor(bk),r0=1.15+1.0*fract(h1(j)+uT*2.6); put(r,vec3(1.,.70,.52),step(.45,h1(j+5.))*smoothstep(r0,r0+.05,l)*smoothstep(r0+.38,r0+.05,l)*smoothstep(.22,.10,abs(fract(bk)-.5))*smoothstep(2.4,1.5,l)); }
    if(uC.z>.5){ vec2 q=(P-uC.xy)/uC.z; float l=length(q),big=uS.z; vec2 d=q/max(l,.001);
      float x=l/(1.+.13*(vn(d*3.+vec2(uT*5.,-uT*4.))-.5)+.10*(vn(d*9.-vec2(uT*11.,0.))-.5)); vec2 z=rot(l*2.2-uT*3.)*q;
      vec3 b=mix(vec3(.40,.05,.90),vec3(.10,.0,.34),smoothstep(.46,.62,fb(z*3.2+uT*.6))*.85); b=mix(b,vec3(.12,.22,1.),smoothstep(.55,1.,-q.x)*.6); b=mix(b,vec3(.95,.06,.42),smoothstep(.55,1.,q.x)*.6);
      vec3 c=cel(x,vec3(.055,.0,.17),b,vec3(.80,.36,1.)); float ve=abs(fb(z*4.5-uT)-.5); c=mix(c,vec3(1.,.90,1.),smoothstep(.022,.008,ve)*smoothstep(.40,.60,x)*step(x,.99)*.9);
      if(big>0.){ // trail of erased space, from the fingertip to the orb
        vec2 ax=uC.xy-uP; float L=max(length(ax),1.); vec2 e=ax/L,f=P-uP; float s=dot(f,e)/L,h=dot(f,vec2(-e.y,e.x)),w=mix(uC.z*.05,uC.z*.80,clamp(s,0.,1.))*(.80+.4*vn(vec2(s*5.-uT*26.,h<0.?1.:8.)));
        float k=abs(h)/max(w,1.)+9.*max(0.,max(-s,s-1.)); if(k<x){x=k;c=cel(k,vec3(.055,.0,.17),vec3(.40,.05,.90),vec3(.80,.36,1.));} }
      float m=(1.-smoothstep(1.07,1.11,x))*smoothstep(-.05,.05,vn(q*4.+uT)*.75+vn(q*11.)*.25+l*.25-1.3*(1.-uS.w)+.05); put(r,c,m); gl+=vec3(.50,.10,1.)*(.80+.25*big)*exp(-1.35*max(x-1.,0.))*uS.w;
      for(int i=0;i<3;i++){ float fi=float(i); vec2 e=rot(fi*1.05+.5+uT*(.7+.3*fi))*q*vec2(1.,3.1-fi*.5); float R=1.52+.20*fi,a=fract(atan(e.y,e.x)/6.2831853+uT*(1.7+.4*fi)+fi*.31),w=.055*a; // bright ring spinning around
        put(r,mix(vec3(.90,.45,1.),vec3(1.),a),smoothstep(w,w*.35,abs(length(e)-R))*step(.22,a)*(e.y>0.&&l<1.08?0.:1.)*uS.w); } }
    r.rgb+=(1.-r.a)*gl;
  }else{ // over the hands: purple light, lightning, glint, inverted-color frame
    vec2 q=P-uC.xy; float R=max(uC.z,1.),l=length(q),u=l/R,an=atan(q.y,q.x),on=step(.5,uC.z)*uS.w;
    r.rgb=vec3(.42,.10,1.)*exp(-1.1*u)*.26*on*(1.-uS.z);
    for(int i=0;i<5;i++){ float fi=float(i),a0=h1(fi*3.1+floor(uT*15.+fi*.37)*1.7)*6.2831853-3.1415927,rl=1.6+1.5*h1(fi+sd);
      float da=an-a0-(vn(vec2(u*3.4,fi*9.+sd))-.5)*.85-(vn(vec2(u*10.,fi*5.+sd))-.5)*.26; da=abs(mod(da+3.1415927,6.2831853)-3.1415927)*u;
      float g=smoothstep(.72,.95,u)*step(u,rl)*on*(1.-.5*uS.z)*mix(.0,1.,smoothstep(-.75,-.25,q.y/R)),th=.055*(1.-u/rl)+.007; put(r,vec3(1.,.93,1.),smoothstep(th,th*.45,da)*g); r.rgb+=(1.-r.a)*vec3(.66,.22,1.)*exp(-da*8.)*.45*g*(1.-u/rl); }
    if(uFl>0.){ vec2 f=(P-uP)/S; float fl=length(f),fa=atan(f.y,f.x),b=exp(-abs(f.y)*210.)*exp(-abs(f.x)*2.6)+exp(-fl*24.)*1.5+.55*smoothstep(.006,.0,abs(fl-.17*uFl))+pow(max(vn(vec2(fa*5.+20.,sd))-.35,0.),2.)*3.*exp(-fl*9.);
      r.rgb=mix(r.rgb,vec3(1.),clamp(b*uFl,0.,1.))+vec3(.55,.18,1.)*exp(-fl*7.)*.6*uFl; r.a=max(r.a,clamp(b*uFl,0.,1.)); }
    if(uIm>.5){ vec2 f=(P-uP)/S; float fl=length(f),bk=(atan(f.y,f.x)/6.2831853+.5)*64.,j=floor(bk),r0=.05+.55*pow(h1(j+sd*2.3),1.6),t=abs(fract(bk)-.5)*2.,k=smoothstep(.0,.03,fl-r0-.28*t); // ink spikes radiating from the fingertip
      vec3 hi=uIm>1.5?vec3(1.):vec3(.035,.0,.10),lo=uIm>1.5?vec3(.07,.0,.18):vec3(1.); r=vec4(mix(hi,lo,k),1.); }
  }
  o=r;
}`;
const hpP=program(BG_VS,HP_FS);
const HP_SET={
  open:[[[16,20,10],[20,24,12],[22,28,14],[18,24,12]],[[.082,-.016,-.055],[.160,-.034,.020],[.212,-.050,.098]]],
  hold:[[[4,88,62],[12,28,16],[17,34,20],[12,28,16]],[[.082,-.016,-.055],[.150,-.084,.058],[.114,-.140,.178]],1], // the thumb holds down the nail of the index finger
  flick:[[[-8,6,4],[12,28,16],[17,34,20],[12,28,16]],[[.082,-.016,-.055],[.160,-.060,.026],[.190,-.096,.112]]]};
function hpHands(k){const H=HP.hand||(HP.hand={});for(const n of k?[k]:Object.keys(HP_SET))H[n]||=makeHand(...HP_SET[n]);return H}
for(const n in HP_SET)later('purple',()=>{hpHands(n)},3);
function hpPose(s){ // s=-1 left hand, 1 right hand: turn the palm up to hold the orb, bring them together in the middle, then the right hand stretches out and forms the hand seal
  const d=2.2,hh=view.tan*d,hw=hh*view.aR,t=fin.t,up=ease(t,s<0?.04:.50,s<0?.34:.92),m=ease(t,HP.JOIN,HP.PU),k=ease(t,HP.PU-.02,HP.PU+.26),g=t-HP.GO,out=ease(g,HP.HOLD+.06,HP.HOLD+HP.OUT),q=.003+.008*m*(1-k)+(g>0&&g<HP.HOLD?.012:0),n=j=>Math.sin(t*j+s*2)*q;
  let pos=[s*lerp(Math.min(.64,hw*.60),.17,m),lerp(-.46,-.52,m)*hh,5-d-.12*m],f=[-s*lerp(.10,.30,m),lerp(.44,.60,m),-.86],u=[s*.14,-.86,-.46];
  if(s>0){const S=[.20,-.50*hh,5-d-.30];pos=mix3(pos,S,k);f=mix3(f,[-.40,.63,-.66],k);u=mix3(u,[.64,-.08,-.54],k);if(g>0){const r=Math.exp(-g*9);pos[2]+=.16*r;pos[1]+=.05*r;f[1]+=.25*r}}else pos[1]-=1.9*hh*ease(t,HP.PU,HP.PU+.30);
  return{pos:[pos[0]+n(83),pos[1]-(1-up)*1.6*hh-out*1.7*hh+n(97),pos[2]+n(71)],f:norm(f),u:norm(u)};
}
function hpBalls(){ // position and radius of the three orbs in world units
  const t=fin.t,l=hpPose(-1),r=hpPose(1),hh=view.tan*2.2,m=ease(t,HP.JOIN,HP.PU),over=p=>[p.pos[0]-p.u[0]*.21+p.f[0]*.12,p.pos[1]-p.u[1]*.21+p.f[1]*.12,p.pos[2]-p.u[2]*.12+p.f[2]*.12],mid=[0,-.06*hh,2.42];
  const spin=(p,a)=>{const v=sub(p,mid),c=Math.cos(a),s=Math.sin(a),k=1-m;return add(mid,[(v[0]*c-v[1]*s)*k,(v[0]*s+v[1]*c)*k,v[2]*k])},pop=(t0,d=.22)=>{const e=clamp((t-t0)/d,0,1);return e<=0?0:1+.35*Math.sin(e*Math.PI)-Math.pow(1-e,3)};
  const live=t<HP.PU?1:0,M=gloveMat({s:1,squash:0,pose:r}),tip=[0,1,2].map(i=>M[12+i]+M[i]*.112-M[4+i]*.115+M[8+i]*.185),k=ease(t,HP.PU,HP.PU+.26),calm=ease(t,HP.GO-.34,HP.GO-.06);
  return{a:spin(over(l),m*m*7.5),b:spin(over(r),m*m*7.5),ra:.125*pop(HP.A)*live*(1-.25*m),rb:.120*pop(HP.B)*live*(1-.25*m),c:mix3(mid,add(tip,mul([-.03,.26,-.05],1-calm)),k),rc:t<HP.PU?0:.165*pop(HP.PU,.3)*(1+.05*Math.sin(t*40))*(1-.72*calm),tip};
}
function hpPass(pass){
  overlay(()=>{const u=hpP.u,k=glc.width/view.W,b=hpBalls(),g=fin.t-HP.GO,px=(p,r)=>{const q=project(p);return[q[0]*k,(view.H-q[1])*k,r*pxPerUnit(p[2])*k]},tip=px(b.tip,0),hit=px(surface(0,.05),0);let c=px(b.c,b.rc);
    if(g>0){const e=Math.min(1,g/.15),q=1-Math.pow(1-e,2),x=ease(g,HP.HOLD,HP.HOLD+HP.OUT*.8);c=[lerp(tip[0],hit[0],q),lerp(tip[1],hit[1],q),pxPerUnit(BR)*k*(.08+1.30*q+.22*ease(g,.15,HP.HOLD))*(1+.45*x)]}
    gl.useProgram(hpP.p);gl.uniform2f(u.uRes,glc.width,glc.height);gl.uniform3fv(u.uA,px(b.a,b.ra));gl.uniform3fv(u.uB,px(b.b,b.rb));gl.uniform3fv(u.uC,c);gl.uniform2f(u.uP,tip[0],tip[1]);
    gl.uniform4f(u.uS,ease(fin.t,0,.24)*.97,ease(fin.t,HP.JOIN,HP.PU),g>0?Math.min(1,g/.08):0,1-ease(g,HP.HOLD,HP.HOLD+HP.OUT*.8));gl.uniform1f(u.uT,fin.t);
    gl.uniform1f(u.uFl,g>0?Math.exp(-g*7):ease(fin.t,HP.GO-.30,HP.GO-.02));gl.uniform1f(u.uIm,g<=0||g>.105||REDUCED?0:g<.05?1:2);gl.uniform1i(u.uPass,pass)});
}
/* The chant "Ao, Aka, Kyoshiki: Murasaki": a synthesized voice, its time in the file matches fin.t */
const HP_VOICE='@b64 voice-purple.adpcm@';
later('purple',()=>{HP.voice=toBuf(up2x(unpack(HP_VOICE)))});
const hpCue=fn=>{if(live())HP.cues.push(cueSound(fn))};
const HP_EV=[ // [seconds, thing to do]
  [0,()=>hpCue(()=>{tone('sine',46,62,2.7,.30,.10);tone('triangle',92,124,2.7,.07,.10);burst('lowpass',160,420,.8,.30,2.4,.3);if(HP.voice){const s=ac.createBufferSource(),g=ac.createGain();s.buffer=HP.voice;g.gain.value=1.15;s.connect(g);g.connect(bus());s.start(0)}})],
  [HP.A,()=>hpCue(()=>{tone('sine',1500,240,.02,.16,.42);tone('sine',760,180,.03,.20,.5);burst('bandpass',4200,420,1.6,.42,.16,.30,-.5)})], // blue: sucks in
  [HP.B,()=>hpCue(()=>{tone('sawtooth',110,520,.04,.11,.40);burst('bandpass',500,3600,1.4,.46,.03,.42,.5);for(let i=0;i<8;i++)burst('highpass',rnd(3000,5200),2400,1.2,rnd(.10,.24),.001,rnd(.015,.04),rnd(.2,.7),i*.055)})], // red: pushes out
  [HP.JOIN,()=>hpCue(()=>{tone('sawtooth',70,560,.56,.15,.06);tone('sawtooth',73,590,.56,.15,.06);tone('sine',300,1900,.56,.10,.05);burst('bandpass',400,4200,1.4,.55,.54,.08)})],
  [HP.PU,()=>{game.flash=1;game.kzTo=.10;if(opts.shake)game.quake=Math.max(game.quake,.42);hpCue(()=>{tone('sine',170,38,.004,.70,.6);burst('lowpass',2600,180,.8,.70,.004,.5);tone('sine',2093,2110,.05,.07,.80);tone('sine',3136,3150,.05,.04,.80)})}],
  [HP.GO-.32,()=>hpCue(()=>{tone('sine',900,4200,.24,.10,.04);burst('highpass',2400,7000,1,.22,.24,.03)})] // gather everything into the fingertip, then dead silence
];
function hpFire(){tone('sine',120,24,.004,1.2,1.25);tone('sine',62,30,.05,.7,1.3);tone('sawtooth',300,44,.006,.24,.9);tone('sine',1760,1480,.004,.16,.7);tone('sine',2637,2200,.004,.09,.6);
  burst('highpass',5200,2600,.9,.75,.001,.06);burst('lowpass',7600,220,.7,1.35,.004,1.15);burst('bandpass',1500,260,.9,.7,.02,1.0);burst('lowpass',120,480,.8,1.25,HP.HOLD*.85,.25);for(let i=0;i<8;i++)burst('highpass',3600,2200,1,.26,.001,.04,rnd(-.7,.7),.06+i*.085)}
function hpKanji(s,x,y,size,at,fill,edge,j=.03){ // j: tremble amount
  const e=fin.t-at;if(e<0)return;const step=Math.floor(fin.t*15),n=k=>{const v=Math.sin((step*3+k+size)*127.1)*43758.5;return v-Math.floor(v)-.5},k=1+1.5*Math.exp(-e*15);
  fx.setTransform(view.dpr,0,0,view.dpr,0,0);fx.translate(x+n(1)*size*j,y+n(2)*size*j);fx.rotate(-.05);fx.scale(k,k);fx.globalAlpha=Math.min(1,e/.05);
  fx.font=JP.replace('$',size);if('letterSpacing'in fx)fx.letterSpacing='0px';fx.textAlign='center';fx.textBaseline='middle';fx.lineJoin='round';
  [...s].forEach((c,i,a)=>{const v=(i-(a.length-1)/2)*size*1.04;fx.strokeStyle='#07010f';fx.lineWidth=size*.22;fx.strokeText(c,0,v);fx.strokeStyle=edge;fx.lineWidth=size*.08;fx.strokeText(c,0,v);fx.fillStyle=fill;fx.fillText(c,0,v)});fx.globalAlpha=1;
}
addFinisher({id:'purple',hud:false,
  get hands(){return fin.t<.20}, // the gloves slide down, the bare hands come up
  start(){hpHands();Object.assign(HP,{shot:false,ko:false,ev:0,tap:0,cues:[]});game.slow=.35;game.kzTo=.12;takeHands()},
  skip(){if(!HP.shot){for(const c of HP.cues)c.fade(.05);HP.cues=[];HP.ev=HP_EV.length;fin.t=Math.max(fin.t,HP.GO-.10)}},
  pose(h){const e=ease(fin.t,0,.20);h.pose.pos=add(h.from.pos,[0,-1.3*e,.1*e])},
  step(raw){
    while(HP.ev<HP_EV.length&&fin.t>=HP_EV[HP.ev][0])HP_EV[HP.ev++][1]();
    const g=fin.t-HP.GO;if(g<0){if(opts.shake)game.quake=Math.max(game.quake,.10*ease(fin.t,HP.JOIN,HP.PU)*(fin.t<HP.PU?1:0));return}
    if(!HP.shot){HP.shot=true;game.slow=1;game.kzTo=-.26;quake(.8,10);if(live())hpFire();vibrate([40,40,520])}
    if(!HP.ko){
      if((HP.tap-=raw)<=0&&g>.12){HP.tap=.06;const a=rnd(-.3,.3),y=rnd(-.2,.3);tapHit(a,y,.12,[rnd(-.35,.35),.05,-.9],.15,{effect:'crush'});if(opts.shake)game.quake=Math.max(game.quake,.42)}
      if(g>=HP.HOLD){HP.ko=true;finalHit(0,.05,'crush')}
    }
    if(g>=HP.HOLD+HP.OUT){for(const h of hands)h.pose=clonePose({...h.pose,pos:add(idlePose(h,game.time).pos,[0,-1.2,.1])});freeHands();endFinisher()}
  },
  sun(){ // blue from the left palm; after the two merge, purple from the one that is left
    const t=fin.t,b=hpBalls(),g=t-HP.GO,m=ease(t,HP.JOIN,HP.PU),a=Math.min(1,b.ra*8);const d=sub(m<1?b.a:b.c,target.body.pos);return{from:[d[0]*1.8,d[1],d[2]*.7],c:mix3([.10*a,.42*a,1.15*a],[.62,.20,1.15],m),air:[.065,.050,.130],k:ease(t,0,.24)*(1-ease(g,HP.HOLD,HP.HOLD+HP.OUT*.8))}},
  lamp(){const t=fin.t,b=hpBalls(),m=ease(t,HP.JOIN,HP.PU),p=t<HP.PU?b.b:b.c;return{at:[...p,t<HP.PU?.60*Math.min(1,b.rb*8):.60],c:mix3([1,.13,.08],[.55,.16,1],m)}},
  drawBack(){hpPass(0)},
  drawMid(){if(fin.t>=HP.PU)hpPass(1)},
  draw3D(o){
    const H=HP.hand;if(!H)return;const b=hpBalls(),t=fin.t,g=t-HP.GO,fade=1-ease(g,HP.HOLD,HP.HOLD+HP.OUT*.8);
    for(const s of t<HP.PU+.30?[-1,1]:[1]){
      const p=hpPose(s),h=s<0||t<HP.PU+.05?H.open:g<0?H.hold:H.flick,M=gloveMat({s,squash:0,pose:p}),w=handAt(M,WRIST),el=[w[0]+s*lerp(.34,.40,ease(t,HP.PU,HP.PU+.26)),w[1]-.62,w[2]+.62];
      const L=t<HP.PU?(s<0?b.a:b.b):b.c,C=t<HP.PU?(s<0?[.08,.42,1]:[1,.12,.08]):[.55,.16,1],I=(t<HP.PU?.75*Math.min(1,(s<0?b.ra:b.rb)*9):.55+(g>0?.35:0))*fade;
      gl.uniform4f(o.uGlow,L[0],L[1],L[2],I);gl.uniform3fv(o.uGlowC,C);
      bareArm(o,M,el,add(el,mul(norm(sub(el,w)),1.4)));drawHand(o,h,M);
    }
    gl.uniform4f(o.uGlow,0,0,0,0);
  },
  drawFront(){if(fin.t<HP.PU)hpPass(1);hpPass(2)}, // the two orbs rest on the palms, so they are drawn after the hands
  draw2D(){ // 蒼 on the left, 赫 on the right, then 虚式 and 茈
    const u=pxPerUnit(BR),c=project([0,.1,0]),dx=Math.min(u*1.28,view.W*.34),size=Math.min(u*.46,view.W*.19),t=fin.t,y=c[1]-u*.42;if(t>=HP.GO)return;
    if(t<HP.JOIN){hpKanji('蒼',c[0]-dx,y,size,HP.A,'#46b4ff','#fff');hpKanji('赫',c[0]+dx,y,size,HP.B,'#ff3b30','#fff')}
    else{hpKanji('虚式',c[0]-dx,y+size*.3,size*.92,HP.JOIN,'#fff','#8b3dff');const big=Math.min(size*1.7,view.W*.25);hpKanji('茈',Math.min(c[0]+dx,view.W-big*.64),y+size*.2,big,HP.PU+.06,'#b14dff','#fff')}
  },
  progs:[hpP],
  warm(){fin.t=HP.GO+.2}
});

