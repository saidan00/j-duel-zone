/* ───── Blazing Cyclone: crouch to wind up, the glove catches fire, an uppercut hook sweeps the bag up inside a swirling fire cyclone, and it blows apart at the top ───── */
// @ts-nocheck
import {vibrate} from '../ui/device.ts';
import {REDUCED,clamp,lerp,rnd} from '../core/base.ts';
import {Rt,opts} from '../ui/actions.ts';
import {add,mix3,mul,norm,sub} from '../core/math.ts';
import {BG_VS,BR,NOISE,gl,glc,program} from '../engine/webgl.ts';
import {project,pxPerUnit,view} from '../engine/view.ts';
import {hold,surface,target} from '../target/target.ts';
import {REACH,bez,blendPose,clonePose,gloveScale,hands,idlePose} from '../stances/hands.ts';
import {game,quake} from '../scenes/game.ts';
import {burstNo,stars} from '../engine/fx.ts';
import {burst,cueSound,flareSound,hitSound,live,tapSound,tone} from '../engine/audio.ts';
import {addFinisher,ease,endFinisher,fin,finalHit,freeHands,overlay,takeHands,soloHit} from './finisher.ts';
let grip;const BC={UP:.39,HIT:.47,D1:.64,D2:.88,D3:1.04,TOP:1.71,FL:1.75,GO:1.95,OUT:.45,ev:0,tap:0,n:0,hit:false,ko:false,cues:[]}; // seconds: swing up, hit the bag, three slams of rising strength, reach the top, glint, explode, fade out
const BC_FS=`#version 300 es
precision highp float; out vec4 o; uniform vec2 uRes; uniform vec4 uB,uG,uS; uniform float uT,uX,uIm,uFl; uniform highp int uPass;
// uB: bag center, bag radius (pixels), rotation amount of the scene; uG: glove, glove size (pixels), fire on the glove; uS: background darkness, cyclone thickness, how high the fire has climbed, how much is left; uX: burst; uIm: ink frame; uFl: glint on the glove
${NOISE}
vec3 fire(float k){ // k: 0 at the edge to 1 at the core, cut into flat cartoon bands
  vec3 c=mix(vec3(.17,.0,.13),vec3(.86,.03,.20),smoothstep(.07,.10,k)); c=mix(c,vec3(1.,.33,.06),smoothstep(.24,.28,k)); c=mix(c,vec3(1.,.76,.18),smoothstep(.47,.51,k)); return mix(c,vec3(1.,.98,.86),smoothstep(.74,.79,k));
}
vec4 cyclone(vec2 P,bool back){ // fire bands twisting around the bag; back: the half turn behind the bag
  vec2 q=(P-uB.xy)/uB.z; float h=q.y,H=clamp((h+3.6)/7.2,0.,1.),e=vn(vec2(h*2.3-uT*13.,q.x<0.?2.:9.))-.5;
  float W=(1.18+1.25*H*H+.13*sin(h*1.9-uT*8.))*(.35+.65*uS.y)*(1.+2.1*uX)*(1.+.22*e),s=(q.x-.20*sin(h*1.05-uT*6.)*uS.y)/W; if(abs(s)>=1.)return vec4(0);
  float th=asin(s); if(back)th=3.1415927-th;
  float ph=th+h*1.05-uT*12.,al=th*.9-uT*7.,n=fb(vec2(cos(ph),sin(ph))*.9+vec2(al*.55,h*1.5-uT*2.));
  float k=.5+.5*cos(ph*2.); k=k*.95+(n-.5)*1.25-.30; k+=.18*smoothstep(.75,1.,abs(s)); // the cyclone edge is thicker
  float climb=mix(-5.,5.2,uS.z)+1.3*(vn(vec2(q.x*2.1,uT*7.))-.5); k-=max(0.,h-climb)*1.1; k-=1.35*uX*uX+(1.-uS.w)*1.2; k=min(k,(1.-abs(s))*W*3.2); // the outer edge has an ink outline
  if(k<=0.)return vec4(0); vec3 c=fire(k); return vec4(back?c*vec3(.62,.50,.58):c,1.)*smoothstep(0.,.03,k);
}
void main(){
  vec2 P=gl_FragCoord.xy; float S=min(uRes.x,uRes.y),sd=floor(uT*18.); vec4 r=vec4(0);
  if(uPass==0){ // dark red sky, the scenery spins into curved horizontal smears around you, embers fly
    vec2 p=(P-uB.xy)/S; float l=length(p*vec2(1.,.55)); vec3 c=mix(vec3(.42,.035,.10),vec3(.060,.004,.050),smoothstep(.0,.62,l));
    c+=vec3(.55,.13,.02)*exp(-abs(p.x)*5.)*uS.y*.55;
    float y=p.y-p.x*p.x*.42+uT*.34*uB.w,ry=y*30.,k=floor(ry),x=p.x*(.9+.5*h1(k+2.))-uT*(3.2+2.6*h1(k+5.)),f=fract(x*.55+h1(k)),w=abs(fract(ry)-.5)*2.;
    float st=step(.46,h1(k+9.))*smoothstep(.0,.42,f)*smoothstep(.46,.43,f)*smoothstep(.62,.30,w/(.35+.65*h1(k+13.)))*uB.w; c=mix(c,mix(vec3(.80,.06,.16),vec3(1.,.55,.14),step(.80,h1(k+21.))),st*.72);
    vec2 g=vec2(p.x*7.-uT*2.4*uB.w,p.y*7.-uT*(1.6-5.*uB.w)),i=floor(g); float a=h2(i); c+=vec3(1.,.56,.16)*step(.74,a)*smoothstep(.16*fract(a*31.)+.03,.0,length(fract(g)-.5-.3*vec2(sin(uT*4.+a*40.),cos(uT*3.+a*70.))))*(.6+.4*sin(uT*22.+a*90.));
    if(uIm>.5){ // one ink beat at the moment of the hit: brush strokes shoot upward behind the bag, the bag and glove stay clearly visible
      vec2 e=(P-uG.xy)/S; float bk=e.x*34./(1.+.40*(e.y+.7))+.35*sin(e.y*3.),j=floor(bk),t=abs(fract(bk)-.5)*2.,len=.15+1.1*pow(h1(j+sd*1.9),1.3),wd=.98-.90*clamp((e.y+.8)/(len+.8),0.,1.),k=smoothstep(wd,wd-.12,t)*step(e.y,len);
      r=vec4(uIm>1.5?mix(vec3(.13,.0,.10),vec3(1.,.34,.10),k):mix(vec3(1.,.93,.72),vec3(.80,.03,.18),k),1.);
    }else{ r=vec4(c,1.)*uS.x*uS.w; vec4 b=cyclone(P,true); r=b+r*(1.-b.a); }
  }else if(uPass==1){ // the front half turn of the cyclone, then the fire around the glove
    float gx=abs(P.x-uB.x)/uB.z; r.rgb=vec3(.95,.22,.05)*.16*uS.y*uS.w*exp(-gx*gx*.9); // firelight reflected on the bag
    vec4 b=cyclone(P,false); r=b+r*(1.-b.a);
    if(uG.w>0.){
      vec2 q=(P-uG.xy)/uG.z; q.x+=.30*sin(q.y*1.5+uT*17.)*smoothstep(.2,-2.6,q.y); float n=fb(vec2(q.x*1.5,q.y*.85+uT*7.)),t=max(-q.y,0.);
      float x=length(vec2(q.x*(1.+.20*t),q.y>0.?q.y:q.y*.34)),k=(1.62-x+(n-.5)*1.5)*.78-.30*(1.-uG.w)*2.4; k=min(k,1.);
      r.rgb+=vec3(1.,.26,.06)*exp(-1.5*max(x-1.,0.))*.42*uG.w*(1.-r.a); if(k>0.){float a=smoothstep(0.,.03,k); r=mix(r,vec4(fire(k),1.),a);}
    }
  }else{ // on top of the hands: flame tongues lick across the glove, blast wave
    if(uG.w>0.){
      vec2 q=(P-uG.xy)/uG.z; float n=fb(vec2(q.x*2.2+3.,q.y*.75+uT*8.)),x=length(vec2(q.x*.95,(q.y+1.75)*(q.y<-1.75?.26:.92)));
      float k=(.92-x+(n-.5)*2.0)*.62-.84*(1.-uG.w); if(k>0.)r=vec4(fire(k*.92),1.)*smoothstep(0.,.03,k);
    }
    if(uX>0.){ vec2 e=(P-uB.xy)/S; float l=length(e); vec2 d=e/max(l,.001); float R=.10+1.15*uX,w=.24*(1.-uX)+.02,j=l*(1.-.34*(vn(d*3.1+sd*3.7)-.5)-.16*(vn(d*8.+sd*5.1)-.5)),k=(1.-abs(j-R)/w)*(1.05-.75*uX); // bursting ring of fire, jagged edge
      if(k>0.)r=mix(r,vec4(fire(k),1.),smoothstep(0.,.05,k)*smoothstep(1.,.80,uX)); r.rgb+=vec3(1.,.42,.12)*exp(-l*3.4)*(1.-uX)*(1.-uX)*.8; }
    if(uFl>0.){ vec2 f=(P-uG.xy-vec2(.42,.62)*uG.z)/S; float l=length(f),b=(exp(-abs(f.y)*300.)*exp(-abs(f.x)*3.4)+exp(-abs(f.x)*300.)*exp(-abs(f.y)*5.5))*1.25+exp(-l*30.)*1.5; b=clamp(b*uFl,0.,1.); r=vec4(mix(r.rgb,vec3(1.),b),max(r.a,b)); r.rgb+=vec3(1.,.62,.24)*exp(-l*8.)*.55*uFl; }
  }
  o=r;
}`;
const bcP=program(BG_VS,BC_FS);
function bcPass(pass){
  overlay(()=>{const u=bcP.u,k=glc.width/view.W,t=fin.t,g=t-BC.GO,h=hands[Rt].pose,b=project(target.body.pos),q=project(h.pos),z=pxPerUnit(h.pos[2])*gloveScale(h.pos[2]),x=clamp(g/BC.OUT,0,1);gl.useProgram(bcP.p);
    gl.uniform2f(u.uRes,glc.width,glc.height);gl.uniform4f(u.uB,b[0]*k,(view.H-b[1])*k,pxPerUnit(target.body.pos[2])*BR*k,ease(t,BC.UP-.05,BC.HIT+.08)*(1-x));
    gl.uniform4f(u.uG,q[0]*k,(view.H-q[1])*k,z*.215*k,ease(t,.16,.34)*(1-ease(g,.05,BC.OUT*.7)));gl.uniform4f(u.uS,ease(t,0,.18)*.97,ease(t,BC.HIT-.08,BC.HIT+.30),ease(t,.07,BC.HIT-.03)*.34+ease(t,BC.HIT-.03,BC.HIT+.50)*.66,1-ease(g,BC.OUT*.35,BC.OUT));
    gl.uniform1f(u.uT,t);gl.uniform1f(u.uX,g>0?1-Math.pow(1-x,2.2):0);const a=t-BC.HIT;gl.uniform1f(u.uIm,REDUCED?0:a>=0&&a<.10?(a<.05?1:2):0);const l=t-BC.FL;gl.uniform1f(u.uFl,l>0&&g<.06?ease(l,0,.05)*Math.exp(-Math.max(0,l-.05)*6):0);gl.uniform1i(u.uPass,pass)});
}
const bcCue=fn=>{if(live())BC.cues.push(cueSound(fn))};
function bcSlam(v){ // one slam: flash, shake, camera jolt, low sound
  game.flash=Math.max(game.flash,.5*v);game.kzTo=-.20-.14*v;game.kv-=1.6*v;if(opts.shake)game.quake=Math.max(game.quake,.60*v);bcCue(()=>{tone('sine',118,34,.004,.80*v,.34+.2*v);burst('lowpass',1500,120,.8,.75*v,.004,.26)});
}
const BC_EV=[ // [seconds, thing to do]
  [0,()=>bcCue(()=>{burst('lowpass',180,900,.8,.55,.33,.10);tone('sawtooth',48,120,.36,.14,.06);for(let i=0;i<9;i++)burst('highpass',rnd(2400,4800),2000,1.2,rnd(.08,.20),.001,rnd(.012,.04),rnd(-.5,.5),.07+i*.037)})], // crackling red-hot coals
  [.17,()=>{game.flash=Math.max(game.flash,.35);bcCue(()=>{burst('bandpass',420,2600,.9,.95,.05,.26);burst('lowpass',2200,240,.7,.80,.004,.34);tone('sine',150,52,.004,.5,.3)})}], // the glove bursts into flame
  [BC.UP,()=>{game.slow=1;game.kzTo=-.24;bcCue(()=>burst('bandpass',340,3400,1.1,.9,.11,.06,.2))}],
  [BC.HIT+.02,()=>bcCue(()=>{const T=BC.TOP-BC.HIT;for(let i=0;i<6;i++)burst('bandpass',rnd(520,760),rnd(1700,2600),1.3,.52+.05*i,.10,.14,i%2?.65:-.65,i*T/6); // each turn of the cyclone is one whoosh past the ear
    burst('lowpass',260,1500,.8,1.0,T*.9,.12);tone('sawtooth',58,176,T,.15,.07);tone('triangle',116,700,T,.10,.06)})],
  [BC.D1,()=>bcSlam(.35)],[BC.D2,()=>bcSlam(.55)],[BC.D3,()=>bcSlam(1)], // three slams while the bag flies up
  [BC.FL,()=>{for(const c of BC.cues)c.fade(.10);BC.cues=[];game.slow=.3;game.kzTo=-.44;flareSound()}] // one beat of silence, a "ting" glint like Punch Seriously, and only then the explosion
];
function bcBoom(){tone('sine',130,26,.004,1.2,1.1);tone('sawtooth',260,40,.006,.22,.7);burst('lowpass',6800,200,.7,1.3,.004,1.0);burst('bandpass',900,240,.8,.75,.02,.9);for(let i=0;i<9;i++)burst('highpass',rnd(2600,4600),2000,1,.26,.001,.04,rnd(-.7,.7),.08+i*.07)}
function bcArm(){ // path of the right hand: drops beside the hip, whips back up, then sticks to the bag and twists upward with it
  const t=fin.t,hh=view.tan*2.05,hw=hh*view.aR,r=t-BC.HIT,e=ease(t,BC.HIT,BC.TOP),a=.42*Math.sin(r*10)*ease(r,0,.2),y=lerp(-.66,.34,e),f=norm([-.10-.25*a,lerp(.80,1,e),lerp(-.60,-.34,e)]);
  const coil={pos:[Math.min(.36,hw*.60),-.93*hh,2.95],f:norm([-.16,.78,-.60]),u:norm([.30,.62,.72])},on={pos:sub(surface(a,y),mul(f,REACH-.12)),f,u:norm([.05+.4*a,-.5,-.86])};
  return{coil,on};
}
addFinisher({id:'blaze',hud:false,
  start(){Object.assign(BC,{ev:0,tap:0,n:0,hit:false,ko:false,cues:[]});grip=hold('blaze');game.slow=.35;game.kzTo=.10;takeHands()},
  skip(){if(fin.t<BC.TOP){for(const c of BC.cues)c.fade(.05);BC.cues=[];BC.ev=BC_EV.length;BC.hit=true;game.slow=1;fin.t=BC.GO-.12}},
  pose(h){
    const t=fin.t,idle=idlePose(h,game.time),g=t-BC.GO;
    if(h.s<0){const e=ease(t,0,.23),d=ease(t,BC.UP,BC.HIT+.07);h.pose.pos=add(mix3(h.from.pos,add(idle.pos,[.05,.10,-.06]),e),[-.10*d,-.95*d,.1*d]);blendPose(h,h.from,idle,e);return} // the left hand guards, then withdraws downward
    const{coil,on}=bcArm(),n=k=>Math.sin(t*k)*.010*ease(t,.13,BC.UP);
    if(t<BC.UP){const e=ease(t,0,.27);h.pose.pos=add(mix3(h.from.pos,coil.pos,e),[n(83),n(97),0]);blendPose(h,h.from,coil,e);return}
    const e=Math.pow(clamp((t-BC.UP)/(BC.HIT-BC.UP),0,1),1.5),c=coil.pos,b=on.pos;
    h.pose.pos=e<1?bez(c,[c[0]+.05,c[1]-.25,c[2]-.5],[b[0]+.10,b[1]-.75,b[2]+.35],b,e):add(b,[0,g>0?1.9*Math.min(g,.4):0,0]);blendPose(h,coil,on,Math.min(1,e*1.2));
  },
  cam(){ // crouch low to wind up, shoot up with the hook, the body leans with the spiral
    if(REDUCED)return;const t=fin.t,back=1-ease(t,BC.GO,BC.GO+BC.OUT),r=ease(t,BC.HIT-.05,BC.HIT+.17)*back,a=(t-BC.HIT)*10;
    view.cam[1]+=(-.26*ease(t,.03,.30)*(1-ease(t,BC.UP,BC.HIT+.12))+.42*ease(t,BC.HIT,BC.TOP))*back;view.cam[0]+=.16*Math.sin(a)*r;view.roll+=.11*Math.sin(a+.9)*r-.05*ease(t,.07,.33)*(1-ease(t,BC.UP,BC.HIT));
  },
  step(raw){
    const t=fin.t;while(BC.ev<BC_EV.length&&t>=BC_EV[BC.ev][0])BC_EV[BC.ev++][1]();
    if(t<BC.HIT){if(opts.shake)game.quake=Math.max(game.quake,.12*ease(t,.13,BC.UP));return}
    if(t>BC.D3&&t<BC.FL&&opts.shake)game.quake=Math.max(game.quake,.20+.42*ease(t,BC.D3,BC.FL)); // the shake builds up, then freezes
    const star=(r,life)=>{const h=hands[Rt].pose,p=project(add(h.pos,mul(h.f,.12)));stars.push({x:p[0],y:p[1],r:pxPerUnit(BR)*r,rot:rnd(0,6.28),n:burstNo(),t:0,life})};
    if(!BC.hit){BC.hit=true;soloHit(0,-.66,.19,[.02,.92,-.38],1.5,{fatal:true,effect:'burn'});star(1.05,.26);game.flash=1;game.stop=.11;quake(.8,10);hitSound('upper',2.3,.1);vibrate([90,30,420])}
    if(!BC.ko){
      const e=ease(t,BC.HIT,BC.TOP);grip.raise(.10+.62*e,15);grip.still({swing:.90}); // the cyclone sweeps the bag up and spins it fast
      if((BC.tap-=raw)<=0&&t>BC.D1+.14&&t<BC.TOP){BC.tap=.11;const a=rnd(-.4,.4),y=rnd(-.5,.5);soloHit(a,y,.10,[rnd(-.5,.5),.1,-.7],.12,{power:.5,effect:'burn'});star(rnd(.40,.56),.13);if(opts.shake)game.quake=Math.max(game.quake,.26);tapSound(BC.n++%2?'hook':'upper',rnd(-.5,.5))}
      if(t>=BC.GO){BC.ko=true;for(const c of BC.cues)c.fade(.12);if(live())bcBoom();game.kzTo=.10;finalHit(0,.20,'burn')}
    }
    if(t>=BC.GO+BC.OUT){for(const h of hands)h.pose=clonePose({...h.pose,pos:add(idlePose(h,game.time).pos,[0,-1.2,.1])});freeHands();endFinisher()}
  },
  sun(){const t=fin.t,h=.55+.45*ease(t,BC.UP,BC.D1);return{from:[.15,-.35,-.9],c:[1.15*h,.24*h,.08*h],air:[.270,.085,.070],k:ease(t,0,.18)*(1-ease(t-BC.GO,BC.OUT*.35,BC.OUT))}}, // the red glow behind
  lamp(){const t=fin.t,p=hands[Rt].pose.pos;return{at:[p[0]-.1,p[1],p[2]+.25,.75*ease(t,.16,BC.D1)*(1-ease(t,BC.GO,BC.GO+BC.OUT*.7))],c:[1,.36,.07]}},
  drawBack(){bcPass(0)},
  drawMid(){bcPass(1)},
  draw3D(o){const p=hands[Rt].pose.pos,k=ease(fin.t,.16,.34)*(1-ease(fin.t,BC.GO,BC.GO+BC.OUT*.7));gl.uniform4f(o.uGlow,p[0]-.10,p[1]-.30,p[2]+.32,k*(.55+.12*Math.sin(fin.t*41)));gl.uniform3f(o.uGlowC,1,.34,.07)}, // the fire lights up the glove and sleeve
  drawFront(){bcPass(2)},
  progs:[bcP],
  warm(){fin.t=BC.HIT+.4}
});

