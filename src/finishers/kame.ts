/* ───── Hyperblast: take the gloves off, two bare hands cup an energy ball beside the hip, then put the wrists together and push straight out ───── */
// @ts-nocheck
import {vibrate} from '../ui/device.ts';
import {lerp,rnd} from '../core/base.ts';
import {opts} from '../ui/actions.ts';
import {later} from '../engine/bake.ts';
import {add,mix3,mul,norm,sub} from '../core/math.ts';
import {BG_VS,BR,NOISE,gl,glc,program} from '../engine/webgl.ts';
import {surface,target} from '../target/target.ts';
import {project,pxPerUnit,view} from '../engine/view.ts';
import {WRIST,bareArm,drawHand,handAt,makeHand} from '../stances/barehand.ts';
import {clonePose,hands,idlePose} from '../stances/hands.ts';
import {game,quake} from '../scenes/game.ts';
import {bigText} from '../engine/fx.ts';
import {ac,burst,bus,cueSound,live,toBuf,tone,unpack} from '../engine/audio.ts';
import {gloveMat} from '../engine/render.ts';
import {addFinisher,ease,endFinisher,fin,finalHit,freeHands,overlay,takeHands,tapHit} from './finisher.ts';
const KI_CH=1.72,KI_FIRE=.80,KI_OUT=.36; // seconds: gather, fire, fade out
const KI_WORDS=[['KA',.22],['ME',.58],['HA',.94],['ME',1.30]]; // shout syllables and when they appear
const KI_FS=`#version 300 es
precision highp float; out vec4 o; uniform vec2 uRes,uP0,uP1; uniform float uR0,uR1,uT,uC,uB,uF; uniform highp int uPass; // uP0: the ball, uP1: where it hits the bag, uC: how much has been gathered, uB: how far the beam has reached
${NOISE}
vec3 ki(float x){ // from a dark blue ink outline into a white core, cut into flat cartoon bands
  vec3 c=mix(vec3(.015,.04,.20),vec3(.08,.36,1.),1.-smoothstep(1.,1.04,x)); c=mix(c,vec3(.36,.82,1.),1.-smoothstep(.78,.82,x)); return mix(c,vec3(1.),1.-smoothstep(.54,.60,x));
}
void main(){
  vec2 q=gl_FragCoord.xy-uP0; float S=min(uRes.x,uRes.y),r=length(q),a=0.,sd=floor(uT*18.); vec3 c=vec3(0);
  if(uPass==0){ // the sky darkens, wind is sucked in
    float v=length(gl_FragCoord.xy-mix(uP0,uP1,.6))/S; a=min(1.,uC*uF*(.74+.24*smoothstep(.2,.9,v))); c=mix(vec3(.018,.030,.115),vec3(.03,.13,.36),uB)*a;
    float ak=(atan(q.y,q.x)/6.2831853+.5)*84.,k=floor(ak),pos=fract(h1(k)*7.-uT*(1.5+h1(k+3.)))*1.25+.05,rr=r/S;
    c+=vec3(.42,.84,1.)*step(.52,h1(k+11.))*smoothstep(.20,.04,abs(fract(ak)-.5))*smoothstep(pos-.01,pos+.01,rr)*smoothstep(pos+.20,pos+.02,rr)*uC*(1.-uB)*.9;
    vec2 e=gl_FragCoord.xy-uP1; float er=length(e)/S,bk=(atan(e.y,e.x)/6.2831853+.5)*110.,j=floor(bk),r0=.30+.45*h1(j*1.7+sd); // while firing: wind strokes radiate from the hit point
    c+=vec3(.45,.86,1.)*step(.55,h1(j+sd*1.3))*smoothstep(r0,r0+.03,er)*(1.-smoothstep(.28,.42,abs(fract(bk)-.5)))*uB*uF*.75;
    c+=vec3(.06,.26,.70)*exp(-2.*er)*uB*uF;
  }else if(uPass==1){ // the ball, the palm beam and the hit point merged into one shape with one outline
    if(uC<.01||uF<.10)discard;
    float R=uR0*(.12+.70*uC)*(1.+.05*sin(uT*47.))*(1.+.55*uB)*uF; vec2 d=q/max(r,.001);
    float x=r/max(R,.01)/(1.+.20*(vn(d*2.6+vec2(0.,uT*6.))-.5)+.16*(vn(d*7.-vec2(uT*9.,0.))-.5)), gl=.72*uC*exp(-1.25*max(x-1.,0.));
    if(uB>0.){
      vec2 ax=uP1-uP0; float L=max(length(ax),1.); vec2 e=ax/L; float s=dot(q,e)/L,h=dot(q,vec2(-e.y,e.x)),sg=h<0.?0.:7.;
      float w=mix(uR0*1.12,uR1*.92,clamp(s,0.,1.))*(.86+.26*vn(vec2(s*4.-uT*24.,sg+1.))+.05*sin(uT*90.))*uF, k=abs(h)/max(w,.01)+.24*(vn(vec2(h/w*6.+3.,s*3.-uT*20.))-.5);
      k+=8.*max(0.,max(-s,s-min(uB,1.))); x=min(x,k); gl=max(gl,.70*exp(-1.5*max(k-1.,0.)));
      vec2 t=gl_FragCoord.xy-uP1; float er=length(t)/uR1,hit=smoothstep(.85,1.,uB)*uF; vec2 td=t/max(length(t),.001);
      float sp=1.12+1.75*pow(vn(td*8.+sd*5.3),2.2)+.10*sin(uT*70.); k=er/max(sp*hit,.01); x=min(x,k*1.04); gl=max(gl,.80*hit*exp(-1.1*max(er-1.2,0.)));
    }
    float m=1.-smoothstep(1.09,1.13,x); c=ki(x)*m+(1.-m)*vec3(.10,.42,1.)*gl*uF; a=m;
  }else if(uPass==2){ // light and lightning over the hands
    float R=uR0*(.12+.70*uC)*(1.+.40*uB),u=r/max(R,.01),an=atan(q.y,q.x); c=vec3(.10,.42,1.)*exp(-.95*u)*.24*uC*uF;
    for(int i=0;i<4;i++){ float fi=float(i),a0=h1(fi*3.1+floor(uT*14.+fi*.37)*1.7)*6.2831853-3.1415927,rl=1.5+1.9*h1(fi+sd);
      float da=an-a0-(vn(vec2(u*3.2,fi*9.+sd))-.5)*.75-(vn(vec2(u*9.,fi*5.+sd))-.5)*.22; da=abs(mod(da+3.1415927,6.2831853)-3.1415927)*u;
      float g=smoothstep(.80,.95,u)*step(u,rl)*uC*uF,th=.050*(1.-u/rl)+.008,l=smoothstep(th,th*.45,da)*g; c=mix(c,vec3(.93,1.,1.),l); a=max(a,l); c+=(1.-l)*vec3(.20,.62,1.)*exp(-da*9.)*.40*g*(1.-u/rl); }
  }else{ // the red and white speed lines of Godspeed Barrage, radiating from the bag
    vec2 e=gl_FragCoord.xy-uP1; float er=length(e)/S,ak=(atan(e.y,e.x)/6.2831853+.5)*120.,k=floor(ak),f=abs(fract(ak)-.5)*2.,g=h1(k+sd*1.31),r0=.34+.42*h1(k*1.7+sd);
    float l=step(.45,g)*smoothstep(r0,r0+.03,er+.05*f)*(1.-smoothstep(.55,.75,f)); a=uC*(.55+.35*smoothstep(.2,.9,er)); c=mix(vec3(.36,.02,.06),vec3(.16,.0,.05),smoothstep(.2,.8,er))*a;
    c=mix(c,h1(k+4.)>.45?vec3(1.,.93,.90):vec3(1.,.36,.26),l*uC); a=max(a,l*uC);
  }
  o=vec4(c,a);
}`;
let kiMesh=null;const kiHand=()=>kiMesh||(kiMesh=makeHand([[-3,9,12],[-3,9,12],[-3,9,12],[-3,9,12]],[[.082,-.016,-.055],[.158,-.022,.024],[.206,-.022,.106]])); // spread hand, fingers slightly curled
later('kame',()=>{kiHand()},3);
export const kiP=program(BG_VS,KI_FS),beam={shot:false,ko:false,tap:0,cue:null,word:0};
const KI_HIT=[0,.20]; // angle and height where the palm strike hits the bag
function kiPose(s){ // pose of one hand (s=1 is the right hand): comes up from below the screen, gathers beside the right hip, then the two join and push out
  const d=2.2,hh=view.tan*d,hw=hh*view.aR,t=fin.t-KI_CH,up=ease(fin.t,.08,.36),b=t<-.10?0:t<.05?ease(t,-.10,.05):1,out=ease(t,KI_FIRE+.10,KI_FIRE+KI_OUT),c=ease(fin.t,0,KI_CH),q=.006*c+.012*b*(1-out),n=k=>Math.sin(fin.t*k+s*2)*q;
  const hip=[Math.min(.40,hw*.46),-.50*hh,5-d+.10*c],A={pos:s>0?add(hip,[.015,.185,.02]):add(hip,[-.035,-.165,.03]),f:s>0?[-.62,-.16,-.70]:[.60,.10,-.72],u:s>0?[.22,.93,.20]:[.16,-.92,.30]};
  const mid=[0,-.60*hh,5-d-.42-.10*Math.exp(-Math.max(t,0)*9)],B={pos:add(mid,[s*.150,.115,0]),f:[s*.62,.78,-.10],u:[s*.10,.16,.98]};
  const m=mix3(A.pos,B.pos,b);return{pos:[m[0]+n(83),m[1]-(1-up)*1.1*hh-out*1.2*hh+n(97),m[2]+n(71)],f:norm(mix3(A.f,B.f,b)),u:norm(mix3(A.u,B.u,b)),b};
}
const beamBall=()=>{const l=kiPose(-1),r=kiPose(1),c=mul(add(l.pos,r.pos),.5);return add(c,[0,lerp(-.005,.17,r.b),lerp(-.09,-.26,r.b)])};
export function kiPass(pass,c,b,f){ // coordinates in WebGL canvas pixels, origin at the bottom left corner
  overlay(()=>{const u=kiP.u,k=glc.width/view.W,A=beamBall(),B=surface(...KI_HIT),p=project(A),q=project(B);gl.useProgram(kiP.p);
    gl.uniform2f(u.uRes,glc.width,glc.height);gl.uniform2f(u.uP0,p[0]*k,(view.H-p[1])*k);gl.uniform2f(u.uP1,q[0]*k,(view.H-q[1])*k);gl.uniform1f(u.uR0,pxPerUnit(A[2])*.20*k);gl.uniform1f(u.uR1,pxPerUnit(B[2])*.42*k);
    gl.uniform1f(u.uT,fin.t);gl.uniform1f(u.uC,c);gl.uniform1f(u.uB,b);gl.uniform1f(u.uF,f);gl.uniform1i(u.uPass,pass)});
}
/* The "Ka-me-ha-me-haaa" shout: a synthesized voice, its time in the file matches fin.t */
const KI_VOICE='@b64 voice-kame.adpcm@';let kiVoice=null;
later('kame',()=>{kiVoice=toBuf(unpack(KI_VOICE))});
function kiShout(from,dur){if(!kiVoice)return;const s=ac.createBufferSource(),g=ac.createGain();s.buffer=kiVoice;g.gain.value=1.05;s.connect(g);g.connect(bus());s.start(0,from,dur)}
function kiCharge(){ // gathering sound: a rising whine, crackles
  const T=KI_CH*.95;kiShout(0,KI_CH);tone('sawtooth',52,430,T,.26,.08);tone('sine',170,1500,T,.16,.08);tone('triangle',340,2900,T,.08,.06);burst('bandpass',260,3800,1.6,.80,T,.08);burst('lowpass',240,700,.8,.55,.25,T);
  for(let i=0;i<14;i++)burst('highpass',rnd(2600,5200),rnd(1800,3000),1.2,rnd(.12,.28),.001,rnd(.015,.05),rnd(-.6,.6),.12+KI_CH*.85*Math.pow(i/14,.7)+rnd(0,.05));
}
function kiFire(){kiShout(KI_CH-.01,1.4);tone('sine',150,34,.004,1.1,.95);tone('sawtooth',620,66,.006,.22,.88);burst('lowpass',7000,300,.7,1.3,.004,.95);burst('bandpass',2600,500,1.2,.6,.01,.80);burst('bandpass',700,1500,.6,1.1,KI_FIRE*.92,.10);burst('lowpass',150,420,.8,1.2,KI_FIRE*.8,.2);for(let i=0;i<9;i++)burst('highpass',3400,2200,1,.32,.001,.04,rnd(-.6,.6),i*.085)}
const beamAt=()=>{const t=fin.t-KI_CH;return{c:ease(fin.t,.25,KI_CH*.94),b:t<0?0:Math.min(1,.12+t/.07),f:1-ease(t,KI_FIRE,KI_FIRE+KI_OUT*.8)}};
addFinisher({id:'kame',hud:false,
  get hands(){return fin.t<.20}, // the gloves slide down, the bare hands come up
  start(){Object.assign(beam,{shot:false,ko:false,tap:0,cue:null,word:0});game.slow=.35;game.kzTo=.16;takeHands();if(live())beam.cue=cueSound(kiCharge)},
  skip(){if(!beam.shot)fin.t=Math.max(fin.t,KI_CH-.10)},
  pose(h){const e=ease(fin.t,0,.20);h.pose.pos=add(h.from.pos,[0,-1.3*e,.1*e])},
  step(raw){
    const t=fin.t-KI_CH;while(beam.word<KI_WORDS.length&&fin.t>=KI_WORDS[beam.word][1]){beam.word++;if(opts.shake)game.quake=Math.max(game.quake,.16)}
    if(t<0){if(opts.shake)game.quake=Math.max(game.quake,.13*ease(fin.t,.3,KI_CH));return}
    if(!beam.shot){beam.shot=true;game.slow=1;game.flash=1;game.kzTo=-.22;quake(.6,7);if(beam.cue)beam.cue.fade(.04);if(live())kiFire();vibrate(500)}
    if(!beam.ko){
      if((beam.tap-=raw)<=0&&t>.05){beam.tap=.055;const a=rnd(-.25,.25),y=KI_HIT[1]+rnd(-.18,.18);tapHit(a,y,.13,[rnd(-.35,.35),.05,-.9],.16,{effect:'burn'});if(opts.shake)game.quake=Math.max(game.quake,.36)}
      if(t>=KI_FIRE){beam.ko=true;finalHit(...KI_HIT,'burn')}
    }
    if(t>=KI_FIRE+KI_OUT){for(const h of hands)h.pose=clonePose({...h.pose,pos:add(idlePose(h,game.time).pos,[0,-1.2,.1])});freeHands();endFinisher()}
  },
  sun(){const s=beamAt(),g=beamBall();return{from:sub(g,target.body.pos),c:[.16+.30*s.b,.50+.35*s.b,1.10+.3*s.b],air:[.085,.100,.210],k:.85*s.c*s.f}}, // the ball between the palms
  lamp(){const s=beamAt(),g=beamBall();return{at:[...g,(s.c*.55+s.b*.45)*s.f],c:[.10,.50,1]}},
  drawBack(){const s=beamAt();kiPass(0,s.c,s.b,s.f)},
  drawMid(){const s=beamAt();kiPass(1,s.c,s.b,s.f)},
  draw3D(o){
    const s=beamAt(),g=beamBall(),hh=view.tan*2.2;gl.uniform4f(o.uGlow,g[0],g[1],g[2],(s.c*.55+s.b*.35)*s.f);gl.uniform3f(o.uGlowC,.10,.50,1.);
    for(const k of[-1,1]){
      const p=kiPose(k),M=gloveMat({s:k,squash:0,pose:p}),w=handAt(M,WRIST),el=[lerp(k>0?w[0]+.42:w[0]-.62,k*.46,p.b),w[1]-lerp(k>0?.30:.36,.62,p.b),w[2]+lerp(.55,.80,p.b)];
      bareArm(o,M,el,add(el,mul(norm(sub(el,w)),1.4)));
      drawHand(o,kiHand(),M);
    }
    gl.uniform4f(o.uGlow,0,0,0,0);
  },
  drawFront(){const s=beamAt();kiPass(2,s.c,s.b,s.f)},
  draw2D(){ // KA ME HA ME in the four corners around the bag, HAAA! when firing
    const u=pxPerUnit(BR),c=project([0,.1,0]),dx=Math.min(u*1.25,view.W*.33),size=Math.min(u*.38,view.W*.155),t=fin.t-KI_CH,j=k=>Math.sin(fin.t*k)*size*.035;
    if(t<.02)KI_WORDS.forEach(([s,at],i)=>{const e=fin.t-at;if(e>0)bigText(s,{x:c[0]+(i<2?-dx:dx)+j(71+i*9),y:c[1]+(i%2?.10:-.52)*u+j(83+i*7),size},1+1.3*Math.exp(-e*16),i<2?-.12:.10,'#fff')});
    else if(t<KI_FIRE+.05)bigText('HAAA!',{x:c[0]+j(97)*2,y:Math.max(size*1.1,c[1]-u*1.02)+j(113)*2,size:Math.min(u*.62,view.W*.23)},(1+1.6*Math.exp(-t*15))*(1+.12*t),-.06,'#7fe3ff');
  },
  progs:[kiP],
  warm(){fin.t=KI_CH+.1}
});

