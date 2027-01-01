/* ───── Infernal Arrow: only after the right hand has formed the hand seal and gathered fire does the left hand reach out right in front of you, index and middle fingers spread in a V, thumb pointing slightly down; the right hand comes up behind the left fingertips, then with index and middle fingers straight and the thumb pressed against them pinches the flame and draws it back like a bowstring until it leaves the frame. The fire around the left hand gathers into an arrow shape; cut to the archer silhouette (the -tableau file), then the fire string snaps free, the mass of fire flies a long way into the bag and explodes into a sea of flames ─────
   All timings are seconds in fin.t, the sound in the -sound file reads the same timings (see IA) */
// @ts-nocheck
import {vibrate} from '../../ui/device.ts';
import {REDUCED,clamp,lerp,mixN,rnd} from '../../core/base.ts';
import {opts} from '../../ui/actions.ts';
import {later} from '../../engine/bake.ts';
import {add,dot,len,m3v,mix3,mul,norm,sub} from '../../core/math.ts';
import {BR,bgVAO,gl,glc} from '../../engine/webgl.ts';
import {spPx,view} from '../../engine/view.ts';
import {hold,surface,target} from '../../target/target.ts';
import {defeat} from '../../scenes/battle.ts';
import {CUFF_MID,bareArm,drawHand,handAt,makeHand} from '../../stances/barehand.ts';
import {clonePose,hands,idlePose} from '../../stances/hands.ts';
import {game,quake} from '../../scenes/game.ts';
import {gloveMat} from '../../engine/render.ts';
import {addFinisher,ease,endFinisher,fin,freeHands,keep,overlay,takeHands,soloHit} from '../finisher.ts';
import {osLineP,osLines,osSeg,osThrow} from '../../engine/lines.ts';
import {OSK,osGrab,osTarget} from '../shared/targets.ts';
import {osPostP} from '../shared/post.ts';
import {playTake} from '../shared/play.ts';
import {osHash} from '../orbital/hash.bake.ts';
import {IA,IA_SND,iaPow} from './sound.ts';
import {IA_N,iaArrowP,iaBlastP,iaFireP,iaFxP,iaRopeP} from './stage.ts';
import {IA_FIG,iaCutP,iaFig,iaFigP,iaTableau} from './tableau.ts';
const iaUp=t=>ease(t,.05,.46),iaOut=t=>ease(t,IA.GO+.09,IA.GO+.36);
export const IA_L=[[[2,4,3],[1,4,3],[80,98,60],[82,98,60]],[[.082,-.016,-.055],[.168,-.040,-.004],[.258,-.058,.034]],[.58,-1.15,.30,.35]], // left: index and middle split into a narrow V, about 20 degrees on screen, thumb extended
  IA_R=[[[0,3,2],[1,4,2],[80,98,60],[82,98,60]],[[.082,-.016,-.055],[.106,-.092,.006],[.030,-.128,.060]],[0,.06,.45,.40]], // right: index and middle straight, pressed close together
  IA_G=[[[3,4,3],[4,5,3],[80,98,60],[82,98,60]],[[.082,-.016,-.055],[.104,-.072,.042],[.066,-.062,.146]],[0,.06,.45,.40]],IA_PIN=[.063,-.020,.345],IA_GN=3; // right while gripping the fire string: index and middle still straight, thumb pressed against the side of the two fingers; where the fire string leaves the fingertips; number of steps from the seal shape to the gripping shape
const iaGrab=t=>ease(t,IA.CORE-.30,IA.CORE-.02),iaTipR=t=>mix3([.060,0,.36],IA_PIN,iaGrab(t)); // how far gripped; where the fire clings to the right hand
const iaBack=t=>IA.BACK*(ease(t,.35,IA.FULL+.2)-.12*ease(t,IA.GO+.10,IA.HIT)-.43*ease(t,IA.HIT-.03,IA.HIT+.16)-.45*ease(t,IA.HIT+IA.CLR,IA.HIT+IA.CLR+.95)); // the camera pulls back from the bag while gathering fire so the arrow has distance to fly, stays almost still watching it fly, rushes in at the explosion, waits for the smoke to clear and show the torn bag (IA.CLR), and only then returns. Both hands pull back with it
const IA_LOW=.15; // lower the camera this much per unit pulled back: the bag rises a little higher and the arrow's path on screen gets longer
export const iaMesh=i=>IA.hand[i]||(IA.hand[i]=i?makeHand(...mixN(IA_R,IA_G,(i-1)/IA_GN).slice(0,2),1,mixN(IA_R,IA_G,(i-1)/IA_GN)[2],[.10,.13]):makeHand(IA_L[0],IA_L[1],.3,IA_L[2],[.04,.13])); // 0: left, the rest: right, step by step
const iaHandR=t=>iaMesh(1+Math.round(iaGrab(t)*IA_GN));
for(let i=0;i<=IA_GN+1;i++)later('inferno',()=>{iaMesh(i)},3);
const IA_E=[0,.22,BR]; // hit point, held fixed so the aiming hand does not shake with the bag
const IA_TILT=[Math.cos(Math.PI/5),Math.sin(Math.PI/5)],iaTilt=v=>[v[0]*IA_TILT[0]-v[1]*IA_TILT[1],v[0]*IA_TILT[1]+v[1]*IA_TILT[0],v[2]]; // rotate the left hand up 36 degrees around the view direction, thumb pointing at 4 o'clock
function iaLeft(t){ // only after the right hand has gathered fire does the left hand reach out right in front of you, stretched straight toward the bag
  const e=ease(t,IA.FULL-.02,IA.CORE-.08),d=lerp(1.70,2.30,e),hh=view.tan*d,w=iaPow(t),o=iaOut(t),r=t>IA.GO?Math.exp(-(t-IA.GO)*11):0,q=(.0012+.0050*w)*(t<IA.GO?1:0);
  const pos=[-.21-.25*o,-IA_LOW*iaBack(t)-.56*hh-1.7*hh*(1-e)-2.1*hh*o,5+iaBack(t)-d+.16*r+.35*o],f=norm(sub(IA_E,pos));
  return{pos:add(pos,[Math.sin(t*83)*q,Math.sin(t*97)*q,Math.sin(t*71)*q]),f:iaTilt(norm([f[0]+.46,f[1]-.10-.12*(1-e),f[2]])),u:iaTilt(norm([.86,.06,.50]))}; // thumb pointing slightly down, toward 4 o'clock; the hand angles to the right so the index finger is not hidden and the whole V is always visible
}
function iaRight(t){ // form the seal in front of the chest, move it behind the left fingertips, draw the fire strand back like a bowstring until it leaves the frame, and it does not come back in
  const at=(d,x,m,y,f,u)=>{const hh=view.tan*d,hw=hh*view.aR;return{pos:[Math.min(m,hw*x),hh*y-IA_LOW*iaBack(t),5+iaBack(t)-d],f:norm(f),u:norm(u)}},mx=(A,B,e)=>({pos:mix3(A.pos,B.pos,e),f:norm(mix3(A.f,B.f,e)),u:norm(mix3(A.u,B.u,e))});
  const l=iaLeft(clamp(t,IA.CORE,IA.GO)),tip=add(l.pos,mul(l.f,.36)),w=iaPow(t),A=at(2.05,.46,.34,-.42,[-.10,.97,-.20],[.50,.05,-.86]),B=at(2.05,.44,.32,-.38,[-.20,.95,-.24],[.60,.05,-.80]);
  const C={pos:tip,f:norm([-.42,.30,-.86]),u:norm([.80,.52,-.21])},h1=view.tan*.95,D={pos:[.36,-h1-.42-IA_LOW*iaBack(t),5+iaBack(t)-.95],u:C.u};D.f=norm(sub(tip,D.pos));C.pos=add(tip,sub(tip,handAt(iaM(1,C),IA_PIN))); // the right fingertips touch exactly where the fire is at the left fingertips
  let p=mx(A,B,ease(t,IA.IGN,IA.FULL));p=mx(p,C,ease(t,IA.FULL,IA.CORE));p=mx(p,D,ease(t,IA.CORE+.06,IA.DRAWN+.16));
  const hh=view.tan*2.05,q=(.0012+.0060*w)*(t<IA.GO?1:0);p.pos=add(p.pos,[Math.sin(t*91+2)*q,Math.sin(t*79)*q-1.9*hh*(1-iaUp(t-.08)),Math.sin(t*67)*q]);return p;
}
export const iaM=(s,p)=>gloveMat({s,squash:0,pose:p}),IA_TIP=[.068,.004,.350],IA_TIPS=[[.130,.004,.330],[.006,.004,.380]]; // between the two fingertips, then the tips of the left hand's index and middle fingers
function iaArrow(t){ // a: tail, b: point, L: length, m: how far it has taken shape, h: how hot
  const l=iaLeft(clamp(t,IA.CORE,IA.GO)),a0=add(handAt(iaM(-1,l),IA_TIP),mul(l.f,-.03)),m=ease(t,IA.CORE+.12,IA.DRAWN+.12),L=.12+1.48*m,h=.62+.50*ease(t,IA.CORE,IA.HUSH);const f=norm(sub(IA_E,a0));if(t<=IA.GO)return{a:a0,b:add(a0,mul(f,L)),L,m,h}; // always aim at the bag, not along the tilt of the hand
  const R=len(sub(IA_E,a0))-L,e=(t-IA.GO)/(IA.HIT-IA.GO),s=R*Math.pow(clamp(e,0,1),1.25);return{a:add(a0,mul(f,s)),b:add(a0,mul(f,s+L)),o:a0,L,m,h:1.15};
}
const iaSize=()=>Math.min(glc.height,glc.width*1.5),iaNight=t=>ease(t,.15,1.5),iaFade=t=>1-ease(t,IA.HIT+IA.OUT-.75,IA.HIT+IA.OUT-.10);
function iaLight(t){ // the main light source right now: where, how strong
  const b=t-IA.HIT;if(b>=0)return{p:[0,.1+.12*b,.3],v:2.6*Math.exp(-b*1.5)+.35*Math.exp(-b*.5)};const fl=.86+.14*Math.sin(t*31)*Math.sin(t*17+1);
  const r=iaRight(t),R=handAt(iaM(1,r),[.02,-.06,.10]),A=iaArrow(t),k=ease(t,IA.FULL,IA.CORE+.1);return{p:mix3(R,mix3(A.a,A.b,t>IA.GO?.8:.35),k),v:(.55*iaPow(t)+.45*ease(t,IA.CORE,IA.HUSH)+(t>IA.GO?.35:0))*fl};
}

/* ── Fire ── */
const IAF={e:new Float32Array(IA_N*8),w:new Float32Array(24),k:new Float32Array(12),n:0,q:0,box:null};
function iaSrc(a,b,r0,r1,v,rise=.42){ // one fire source between two points in the scene; a small rise makes the flames reach high
  if(IAF.n>=IA_N||v<=.02)return;const A=spPx(a),B=spPx(b),k=OSK.w/glc.width,i=IAF.n++*8,R=[r0*A[2],r1*B[2]];IAF.e.set([A[0]*k,A[1]*k,Math.max(1,R[0]*k),v,B[0]*k,B[1]*k,Math.max(1,R[1]*k),rise],i);iaBox(A,R[0]*2.6/rise*.6);iaBox(B,R[1]*2.6/rise*.6);
}
function iaWrap(a,b,r0,r1,v,turns,sp,to=1){if(IAF.q>=3||v<=.02)return;const A=spPx(a),B=spPx(b),k=OSK.w/glc.width,i=IAF.q++;IAF.w.set([A[0]*k,A[1]*k,r0*A[2]*k,0,B[0]*k,B[1]*k,r1*B[2]*k,0],i*8);IAF.k.set([v,turns,sp,to],i*4);iaBox(A,r0*A[2]*2.6);iaBox(B,r1*B[2]*2.6)}
function iaBox(p,r){const m=r+iaSize()*.09,b=IAF.box||(IAF.box=[1e9,1e9,-1e9,-1e9]);b[0]=Math.min(b[0],p[0]-m);b[1]=Math.min(b[1],p[1]-m);b[2]=Math.max(b[2],p[0]+m);b[3]=Math.max(b[3],p[1]+m)}
function iaFlames(t){ // declare the fire sources of this moment
  const b=t-IA.HIT;
  if(b<0){
    const r=iaRight(t),M=iaM(1,r),H=IA.hand[1],w=handAt(M,H.w0),el=iaElbow(1,w,r),palm=handAt(M,[.0,-.075,.05]),ft=handAt(M,iaTipR(t)),on=ease(t,IA.IGN+.10,IA.FULL-.15),fl=.92+.08*Math.sin(t*23),off=1-ease(t,IA.CORE+.12,IA.DRAWN-.14),join=ease(t,IA.CORE-.25,IA.CORE);
    iaSrc(w,mix3(w,el,.40),.045,.030,ease(t,IA.IGN+.45,IA.FULL)*off*.48*(1-.6*ease(t,IA.CORE-.2,IA.CORE+.3)),.42);iaSrc(palm,handAt(M,[.03,-.04,.16]),.055+.055*on,.040+.030*on,on*fl*off*(1-.72*join),.40);const grip=ease(t,IA.CORE-.1,IA.CORE+.2);iaSrc(ft,add(ft,mul(sub(w,ft),.28-.18*grip)),.030-.006*grip,.030-.010*grip,ease(t,IA.IGN,IA.IGN+.3)*(.8-.25*grip)*(1-ease(t,IA.DRAWN-.12,IA.DRAWN)),.45); // the fire at the three gripping fingers is smaller so it does not hide them
    iaWrap(add(w,mul(sub(w,el),.12)),mix3(w,el,.46),.080,.088,ease(t,IA.IGN+.30,IA.FULL)*off*.92,1.15,6+4*on,ease(t,IA.IGN+.30,IA.FULL+.2)*1.1); // stop drawing once the hand has left the frame
    if(t>IA.CORE-.30){const c=ease(t,IA.CORE-.1,IA.CORE+.35);if(t<IA.GO){const F=iaM(-1,iaLeft(t));for(const p of IA_TIPS){const q=handAt(F,p);iaSrc(q,add(q,[0,.02,0]),.034+.014*c,.026,c*fl*.85,.42)} // one flame on each left fingertip; once it flies, iaRope() draws the fire trail
      }
    }
  }else{ // embers: the edges of the remaining bag shell catch fire, a few clumps float around the explosion
    const v=ease(b,.35,.9)*(1-ease(b,1.75,2.9));if(v<=0)return;
    if(!target.body.moving)for(let i=0;i<4;i++){const a=i*.62-.95,p=add(target.body.pos,m3v(target.body.M,[Math.sin(a)*BR*.9,.93+.04*Math.sin(a*5),Math.cos(a)*BR*.9]));iaSrc(p,add(p,[.05,.03,0]),.085+.03*Math.sin(i*5),.060,v*(.60+.12*Math.sin(t*9+i*2)),.26)}
    for(let i=0;i<6;i++){const h=j=>osHash(i*7.7+IA.seed+j*13),a=i*1.047+h(1),r=.55+.75*h(2),q=b+.2*h(3),p=[Math.cos(a)*r*(1+.10*q),Math.sin(a)*r*.75+.10-.16*q*q*h(4),.3+.7*h(5)];iaSrc(p,add(p,[.10*(h(8)-.5),.05,0]),.075+.060*h(6),.055,.66*v*(1-ease(b,1.2+.8*h(7),2.0+.9*h(7))),.27)}
  }
}
function iaFire(){ // draw the fire or explosion into a half-resolution image, then composite it over
  const t=fin.t,b=t-IA.HIT;if(t<IA.IGN)return;osTarget();IAF.n=IAF.q=0;IAF.box=null;IAF.k.fill(0);iaFlames(t);const boom=b>=0&&b<IA.CLR+.05;if(!boom&&!IAF.box){gl.bindFramebuffer(gl.FRAMEBUFFER,null);return} // osTarget() may have just bound a new framebuffer
  const k=OSK.w/glc.width,S=iaSize(),X=IAF.box&&[Math.max(0,IAF.box[0]*k|0),Math.max(0,IAF.box[1]*k|0),Math.min(OSK.w,Math.ceil(IAF.box[2]*k)),Math.min(OSK.h,Math.ceil(IAF.box[3]*k))];
  gl.bindFramebuffer(gl.FRAMEBUFFER,OSK.fb);gl.viewport(0,0,OSK.w,OSK.h);gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT);gl.disable(gl.DEPTH_TEST);gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);gl.bindVertexArray(bgVAO);
  if(boom){const u=iaBlastP.u,p=spPx(IA_E);gl.useProgram(iaBlastP.p);gl.uniform1i(u.uN,4);gl.uniform2f(u.uAt,p[0]*k,p[1]*k);gl.uniform4f(u.uK,S*k,b,IA.seed,1-ease(b,1.25,IA.CLR+.05));gl.drawArrays(gl.TRIANGLES,0,3)}
  if(X&&X[2]>X[0]&&X[3]>X[1]){const u=iaFireP.u;gl.enable(gl.SCISSOR_TEST);gl.scissor(X[0],X[1],X[2]-X[0],X[3]-X[1]);gl.useProgram(iaFireP.p);gl.uniform1i(u.uN,4);gl.uniform1i(u.uN0,IAF.n);gl.uniform4fv(u.uE,IAF.e);gl.uniform4fv(u.uW,IAF.w);gl.uniform4fv(u.uWk,IAF.k);gl.uniform4f(u.uK,S*k,t,1+.5*iaPow(t),1);gl.drawArrays(gl.TRIANGLES,0,3);gl.disable(gl.SCISSOR_TEST)}
  gl.disable(gl.BLEND);gl.enable(gl.DEPTH_TEST);gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.viewport(0,0,glc.width,glc.height);
  if(!boom){gl.enable(gl.SCISSOR_TEST);gl.scissor(X[0]/k|0,X[1]/k|0,Math.ceil((X[2]-X[0])/k),Math.ceil((X[3]-X[1])/k))}iaPass(1);gl.disable(gl.SCISSOR_TEST);
}
function iaPass(pass){
  const t=fin.t,l=iaLight(t),L=spPx(l.p),B=spPx(IA_E),u=iaFxP.u;overlay(()=>{gl.useProgram(iaFxP.p);gl.uniform1i(u.uPass,pass);gl.uniform1i(u.uM,5);gl.uniform2f(u.uRes,glc.width,glc.height);gl.uniform4f(u.uK,iaNight(t),iaFade(t),t,iaSize());gl.uniform4f(u.uL,L[0],L[1],l.v,0);gl.uniform4f(u.uB,B[0],B[1],t-IA.HIT,IA.seed)});
}
function iaShaftPx(t,A){ // the two ends of the arrow on screen. Seen from behind the arrow is foreshortened, so in flight stretch it along the flight path to keep the arrow shape readable
  const a=spPx(A.a),b=spPx(A.b),fly=ease(t,IA.GO,IA.GO+.10);let D=Math.hypot(b[0]-a[0],b[1]-a[1]);if(fly>0){const o=spPx(A.o),q=Math.hypot(b[0]-o[0],b[1]-o[1])||1,w=Math.max(D,.62*a[2]*fly);a[0]=b[0]-(b[0]-o[0])/q*w;a[1]=b[1]-(b[1]-o[1])/q*w;D=w}return{a,b,D,fly};
}
function iaShaft(){ // the arrow-shaped mass of fire, drawn before the hands so the hands cover it
  const t=fin.t;if(!IA.dry&&(t<IA.CORE-.12||t>=IA.HIT))return;const A=iaArrow(t),{a,b,D,fly}=iaShaftPx(t,A),u=iaArrowP.u,R=Math.max(2,Math.min((.07+(t>IA.GO?.28:.25)*A.m)*a[2],D*lerp(.80,.42,fly))),m=R*3,on=ease(t,IA.CORE-.12,IA.CORE+.08),x0=Math.max(0,Math.min(a[0],b[0])-m|0),y0=Math.max(0,Math.min(a[1],b[1])-m|0),x1=Math.min(glc.width,Math.max(a[0],b[0])+m),y1=Math.min(glc.height,Math.max(a[1],b[1])+m);if(x1<=x0||y1<=y0)return;
  gl.enable(gl.SCISSOR_TEST);gl.scissor(x0,y0,x1-x0,y1-y0);overlay(()=>{gl.useProgram(iaArrowP.p);gl.uniform1f(u.uCel,0);gl.uniform1i(u.uN,4);gl.uniform3f(u.uA,a[0],a[1],R);gl.uniform3f(u.uB,b[0],b[1],1+ease(t,IA.GO,IA.GO+.05));gl.uniform4f(u.uS,A.h,t,on,(1-A.m)*(.7+.3*Math.sin(t*47)))});gl.disable(gl.SCISSOR_TEST);
}
function iaRope(){ // the band of fire joining the right hand to the mass of fire, drawn in front of the left hand. Once released, the string end follows the arrow and becomes a long fire trail tapering behind it
  const t=fin.t,v=ease(t,IA.CORE-.16,IA.CORE+.10);if(!IA.dry&&v<=.01)return;const A=iaArrow(t),k=ease(t,IA.GO-.02,IA.GO+.07),go=t>IA.GO,P=iaShaftPx(t,A),b=go?mix3(P.a,P.b,.30*P.fly):spPx(A.a);let tl=A.a;if(go){const f=norm(sub(A.b,A.a));tl=sub(A.a,mul(f,clamp((view.cam[2]-1.8-A.a[2])/-f[2],0,Math.min(4.6,len(sub(A.a,A.o))))))} // the trail stops a little short of the lens
  const a=spPx(k<1?mix3(handAt(iaM(1,iaRight(t)),iaTipR(t)),tl,k):tl);if(go&&dot(sub(b,a),sub(P.b,P.a))<=0)return;
  const u=iaRopeP.u,g=.45+.55*ease(t,IA.CORE,IA.DRAWN),fl=1+.07*Math.sin(t*37),ra=Math.max(2,lerp(.034,.010,k)*a[2]*g*fl),rb=Math.max(3,lerp(.062,.085,P.fly)*b[2]*g*fl),m=Math.max(ra,rb*2)*3,x0=Math.max(0,Math.min(a[0],b[0])-m|0),y0=Math.max(0,Math.min(a[1],b[1])-m|0),x1=Math.min(glc.width,Math.max(a[0],b[0])+m),y1=Math.min(glc.height,Math.max(a[1],b[1])+m);if(x1<=x0||y1<=y0)return;
  gl.enable(gl.SCISSOR_TEST);gl.scissor(x0,y0,x1-x0,y1-y0);overlay(()=>{gl.useProgram(iaRopeP.p);gl.uniform1f(u.uCel,go?-k:0);gl.uniform1i(u.uN,4);gl.uniform3f(u.uA,a[0],a[1],ra);gl.uniform3f(u.uB,b[0],b[1],rb);gl.uniform4f(u.uS,A.h,t,IA.dry?1:v,iaSize())});gl.disable(gl.SCISSOR_TEST);
}

/* ── Particles: positions computed directly from time ── */
const IC={red:[.80,.10,.02],org:[1,.36,.05],gold:[1,.70,.20],wht:[1,.93,.74]};
function iaSparks(){
  const t=fin.t,b=t-IA.HIT,w=iaPow(t);
  if(b<0){
    const r=iaRight(t),M=iaM(1,r),ft=handAt(M,iaTipR(t)),palm=handAt(M,[0,-.07,.06]),l=iaLeft(Math.min(t,IA.GO)),A=iaArrow(t),hh=view.tan*2.2,on=ease(t,IA.IGN-.25,IA.IGN+.25)*(1-ease(t,IA.GO,IA.GO+.1));
    for(let i=0,n=34+70*w|0;i<n&&on>0;i++){const T=.9+.9*osHash(i),x=(t+osHash(i*3)*7)/T,k=Math.floor(x),e=x-k;if(t-e*T<IA.IGN-.25)continue;const h=j=>osHash(i*5.3+k*1.9+j*17),o=h(0)<.62||t<IA.CORE?palm:l.pos,a=h(1)*6.283,R=(.10+.34*h(2)),at=q=>[o[0]+Math.cos(a+q*2.2)*R*(.5+q),o[1]-.10+Math.sin(a)*.12+(.18+.55*h(3))*q*hh,o[2]+Math.sin(a+q*2.2)*R*.7+.05];const c=at(e),d=at(Math.max(0,e-.05)),al=on*Math.min(1,e*6)*(1-e)**.7*(.55+.45*Math.sin(t*(11+9*h(4))+i));osSeg(spPx(d),spPx(c),.0012,.0026+.0042*h(5)**2,h(6)<.45?IC.gold:IC.org,al,.8,.25)} // embers rising around the two hands
    const g=ease(t,IA.IGN-.30,IA.IGN)*(1-ease(t,IA.FULL-.2,IA.FULL+.1));for(let i=0;i<46&&g>0;i++){const T=.45+.25*osHash(i),x=(t+osHash(i*7)*5)/T,k=Math.floor(x),e=x-k,h=j=>osHash(i*3.1+k*2.7+j*11),a0=h(1)*6.283,R=.10+.26*h(2),at=q=>{const m=(1-q)**1.4,a=a0+q*3.4;return spPx([ft[0]+Math.cos(a)*R*m,ft[1]+(h(3)-.3)*.30*m,ft[2]+Math.sin(a)*R*m])};osSeg(at(Math.max(0,e-.14)),at(e),.0006,.0034,h(4)<.4?IC.gold:IC.org,g*Math.min(1,e*4)*.9,.7,.2)} // energy gathering around the right fingertips
    const cv=ease(t,IA.CORE-.15,IA.CORE+.15)*(1-ease(t,IA.HUSH-.10,IA.HUSH+.03));for(let i=0;i<72&&cv>0;i++){const T=lerp(.55,.30,w)*(.7+.6*osHash(i)),x=(t+osHash(i*3+4)*9)/T,k=Math.floor(x),e=x-k,h=j=>osHash(i*7.3+k*1.7+j*31),c=mix3(A.a,A.b,h(6)*.8),a0=h(1)*6.283,R=.12+.40*h(2),at=q=>{const m=(1-q)**1.3,a=a0+q*(1.4+1.6*w);return spPx([c[0]+Math.cos(a)*R*m,c[1]+Math.sin(a)*R*m,c[2]+(h(3)-.3)*.6*m])};let q=at(Math.max(0,e-.18));for(const s of[.145,.11,.075,.04,0]){const p=at(Math.max(0,e-s));osSeg(q,p,.0008+.002*(.2-s)*5,.0010+.002*(.26-s)*5,h(5)<.4?IC.gold:h(5)<.85?IC.org:IC.wht,cv*(1-.55*A.m)*Math.min(1,e*4)*.9,.75,.2);q=p}} // fire being sucked into the body of the arrow
    const v=t-IA.GO;if(v>0&&A.o){const f=norm(sub(A.b,A.a));for(let i=0;i<150;i++){const h=j=>osHash(i*4.9+j*23),t0=h(1)*(IA.HIT-IA.GO),q=v-t0;if(q<0||q>.22)continue;const s=mix3(A.o,IA_E,Math.pow(t0/(IA.HIT-IA.GO),1.25)*.8),a=h(2)*6.283,V=.5+2.6*h(3),at=x=>[s[0]+Math.cos(a)*V*x,s[1]+Math.sin(a)*V*x+.4*x,s[2]-(3+6*h(4))*x],p=at(q);if(p[2]>view.cam[2]-1)continue;osSeg(spPx(at(Math.max(0,q-.03))),spPx(p),.001,.004+.005*h(5),h(6)<.5?IC.gold:IC.org,(1-q/.22),.9,.2)}}
    return;
  }
  const fd=iaFade(t);
  for(let i=0;i<460;i++){const h=j=>osHash(i*5.3+IA.seed+j*23),life=.35+1.15*h(1)**1.6;if(b>life||b<=0)continue;const a=h(2)*6.283,el=h(3)*1.1-.35,V=(3.5+17*h(4)**1.7),p=osThrow([0,.08,.2],.018+.026*h(5),b,[Math.cos(a)*V,Math.sin(a)*V*.92+1,el*V*.45],3.2,1.7,.45);if(!p)continue;const k=1-(b/life)**2;osSeg(p[0],p[1],.0008,.0045+.0075*h(6)**2,h(7)<.25?IC.wht:h(7)<.65?IC.gold:IC.org,k*fd,.95,.18)} // fire streaks lashing out in every direction
  for(let i=0;i<64;i++){const h=j=>osHash(i*9.1+IA.seed*3+j*19),life=1.1+1.7*h(1);if(b>life)continue;const a=h(2)*6.283,V=1.6+6.2*h(3)**1.3,o=[Math.cos(a)*.3,(h(4)-.5)*1.6,.3],v=[Math.cos(a)*V,(1.0+4.6*h(5))*(h(6)<.8?1:-.5),(h(7)-.25)*3.4],at=x=>{const u=(1-Math.exp(-1.1*x))/1.1;return[o[0]+v[0]*u,o[1]+v[1]*u-2.6*x*x,o[2]+v[2]*u]},p=at(b);if(p[2]>4.2||p[1]<-3)continue;const k=Math.min(1,(life-b)*3)*fd,s=.016+.030*h(8),P=spPx(p),rt=b*(5+12*h(9))+i,dx=Math.cos(rt)*s*P[2],dy=Math.sin(rt)*s*P[2];let q=null;
    for(let j=0;j<=4;j++){const c=at(Math.max(0,b-.13*(1-j/4)));if(c[2]>4.2){q=null;continue}const z=spPx([c[0],c[1]+.05*(1-j/4),c[2]]);if(q)osSeg(q,z,s*(.15+.22*(j-1)),s*(.15+.22*j),j>3?IC.gold:j>1?IC.org:IC.red,k*(.25+.18*j)*Math.exp(-b*.35),j>3?.5:0,.8);q=z} // burning pieces of bag falling, trailing flames
    osSeg([P[0]-dx,P[1]-dy,P[2]],[P[0]+dx*.6,P[1]+dy*.6,P[2]],s*.34,s*.12,IC.gold,k*(.35+.65*Math.exp(-b*.9)),.7,.25)}
  for(let i=0;i<210;i++){const h=j=>osHash(i*6.7+IA.seed*5+j*29),T0=.25+.9*h(1),q=b-T0,life=1.3+1.6*h(2);if(q<0||q>life)continue;const x=(h(3)-.5)*5.2,y=(h(4)-.45)*2.8,z=(h(5)-.2)*3.2,at=c=>[x+.16*Math.sin(c*(1.3+h(6))+i)+.05*x*c,y+(h(7)<.55?.22:-.30)*c+.05*Math.sin(c*3+i),z],p=at(q);if(p[2]>4)continue;const k=Math.min(1,q*4)*(1-q/life)*fd*(.45+.55*Math.sin(t*(5+9*h(8))+i));osSeg(spPx(at(q-.02)),spPx(p),.003,.0055+.010*h(9)**2,h(6)<.4?IC.gold:IC.org,k,.6,.3)} // red embers hanging, flickering
}
function iaHeat(){ // heat haze shimmering around the fire; at the explosion the wave ring bends the whole scene
  const t=fin.t,b=t-IA.HIT,S=iaSize(),w=glc.width,h=glc.height,u=osPostP.u;let o=[0,0,1,0],r=[0,0,0,0],bl=0,X=null;
  if(b<0){const l=iaLight(t),p=spPx(l.p),R=(.085+.05*iaPow(t))*p[2],v=.55*ease(t,IA.IGN+.1,IA.FULL)+.45*ease(t,IA.CORE,IA.HUSH);if(v<.02)return;o=[p[0],p[1],R,v];X=[p[0]-R*4.7,p[1]-R*4.7,p[0]+R*4.7,p[1]+R*4.7]}
  else{if(b>.95||REDUCED)return;const p=spPx(IA_E);r=[p[0],p[1],S*(.05+1.75*(1-Math.exp(-b*3))),S*.075*(1-ease(b,.35,.95))];bl=.16*Math.exp(-b/.11);X=[0,0,w,h]}
  X=[Math.max(0,X[0]|0),Math.max(0,X[1]|0),Math.min(w,X[2]|0),Math.min(h,X[3]|0)];const W=X[2]-X[0],H=X[3]-X[1];if(W<2||H<2)return;osGrab([X[0],X[1],W,H]);
  const c=spPx(IA_E);gl.enable(gl.SCISSOR_TEST);gl.scissor(X[0]+1,X[1]+1,W-2,H-2);gl.disable(gl.DEPTH_TEST);gl.useProgram(osPostP.p);gl.bindVertexArray(bgVAO);gl.uniform1i(u.uSc,6);gl.uniform2f(u.uRes,w,h);gl.uniform1f(u.uT,t);gl.uniform4f(u.uO,...o);gl.uniform4f(u.uR1,...r);gl.uniform4f(u.uR2,0,0,0,0);gl.uniform4f(u.uBl,c[0],c[1],bl,S);gl.drawArrays(gl.TRIANGLES,0,3);gl.enable(gl.DEPTH_TEST);gl.disable(gl.SCISSOR_TEST);
}

/* ── Timeline ── */
const iaElbow=(s,w,p)=>add(w,s<0?[-.28,-.36,.90]:norm(add(mul(p.f,-1),[.10,-.20,.16]))); // elbows: the left arm stretches straight out, the right arm folds back
const iaCue=(k,at=0)=>{const c=playTake(k,at,IA_SND,'inferno:');if(c)IA.snd.push(c)},iaHush=d=>{for(const c of IA.snd)c.fade(d);IA.snd=[]};
const iaBuzz=p=>{vibrate(p)};
const IA_EV=[ // [seconds, thing to do]
  [0,()=>iaCue('charge',fin.t)],
  [IA.IGN+.12,()=>{game.flash=Math.max(game.flash,.18)}],
  [IA.CORE,()=>{game.flash=Math.max(game.flash,.35);if(opts.shake)game.quake=Math.max(game.quake,.24)}],
  [IA.GO,()=>{iaHush(.04);iaCue('shot');game.slow=1;game.kzTo=-.10;game.kv+=2.6;quake(.75,9);iaBuzz([40,20,120])}],
  [IA.HIT,()=>{soloHit(0,IA_E[1],.19,[0,.12,-.99],2.2,{effect:'burn'});iaCue('blast');defeat({late:IA.LATE,mute:true});game.stop=0;game.kzTo=0;game.kz=.05;game.kv=5.2;quake(1.9,26);iaBuzz([190,40,620])}],
  [IA.HIT+.17,()=>quake(1.2,14)],[IA.HIT+.50,()=>{if(opts.shake)game.quake=Math.max(game.quake,.5)}],
  [IA.HIT+1.56,()=>{game.slow=1}] // later blasts; end the slow motion (defeat() waits until after LATE to restore it, too long)
];
const iaCovered=t=>!IA.dry&&t>IA.CUT+.15&&t<IA.HUSH; // the cutscene covers the whole screen: no need to draw the main scene underneath
addFinisher({id:'inferno',hud:false,sand:false,
  rope:9,get hands(){return fin.t<.20}, // the current stance's hands slide down, bare hands come up
  start(){for(let i=0;i<=IA_GN+1;i++)iaMesh(i);for(const k in IA_FIG)iaFig(k);Object.assign(IA,{ev:0,seed:rnd(1,9),snd:[],grip:hold('inferno')});game.slow=.35;game.kzTo=0;takeHands()},
  skip(){if(fin.t>=IA.GO-.12)return;iaHush(.05);IA.ev=IA_EV.findIndex(e=>e[0]===IA.GO);fin.t=IA.GO-.07}, // skip ahead to just before the release
  pose(h){const e=ease(fin.t,0,.20);h.pose.pos=add(h.from.pos,[0,-1.3*e,.1*e])},
  cam(){game.heat*=1-ease(fin.t,0,.5);const b=iaBack(fin.t);view.cam[2]+=b;view.cam[1]-=IA_LOW*b},
  step(raw){
    const t=fin.t;while(IA.ev<IA_EV.length&&t>=IA_EV[IA.ev][0])IA_EV[IA.ev++][1]();
    if(t<IA.HUSH-.1&&IA.snd[0]&&Math.abs(IA.snd[0].lag(t))>.07){iaHush(.03);iaCue('charge',t)} // if frame stalls leave the visuals behind the sound, adjust to resync
    if(t<IA.HIT){const k=Math.exp(-raw*5);IA.grip.still({swing:k,angle:k,spin:k,twist:k});if(opts.shake)game.quake=Math.max(game.quake,t<IA.HUSH?.03*iaPow(t)+.11*ease(t,IA.CORE,IA.HUSH):t<IA.GO?.01:.2);return}
    if(opts.shake&&t<IA.HIT+1.6)game.quake=Math.max(game.quake,.34*Math.exp(-(t-IA.HIT)*1.9));
    if(t>=IA.HIT+IA.OUT){for(const h of hands)h.pose=clonePose({...h.pose,pos:add(idlePose(h,game.time).pos,[0,-1.2,.1])});freeHands();endFinisher()}
  },
  covers(){return iaNight(fin.t)>=1&&iaFade(fin.t)>=1},
  sun(){const t=fin.t,l=iaLight(t),v=Math.max(.35,Math.min(1.2,l.v));return{from:sub(t<IA.HIT?l.p:[.3,-.6,1.2],target.body.pos),c:[1.1*v,.40*v,.10*v],air:[.110,.070,.062],k:iaNight(t)*iaFade(t),skin:.85}}, // only the fire in the hand lights this place
  lamp(){const t=fin.t,l=iaLight(t);if(t<IA.IGN)return null;return{at:[...(t<IA.HIT?l.p:[0,.1,1.0]),t<IA.HIT?.75*l.v*(t>IA.GO?.8:1):Math.min(1.4,l.v*.72)*iaFade(t)],c:[1,.36,.07]}},
  drawBack(){if(!iaCovered(fin.t))iaPass(0)},
  drawMid(){const t=fin.t;if(iaCovered(t))return;if(t>=IA.GO)iaFire();if(IA.dry||t>IA.GO&&t<IA.HIT)iaRope();if(t<IA.HIT||IA.dry)iaShaft();if(t>=IA.HIT)osLines(iaSparks)},
  draw3D(o){
    const t=fin.t;if(t<.03||t>IA.GO+.40||iaCovered(t))return;const l=iaLight(t),n=.42*iaNight(t);gl.uniform3f(o.uDim,n,n*1.08,n*1.12);
    for(const s of[-1,1]){if(s<0?t<IA.FULL-.02:t>IA.CUT+.06)continue;const p=s<0?iaLeft(t):iaRight(t),M=iaM(s,p),H=s<0?iaMesh(0):iaHandR(t),w=handAt(M,H.w0),el=iaElbow(s,w,p);gl.uniform4f(o.uGlow,l.p[0],l.p[1],l.p[2]+(s<0?.12:.06),(s<0?.95:.75)*l.v);bareArm(o,M,el,add(el,mul(norm(add(sub(el,w),[s*.2,-.3,.5])),1.5)),[.95,.27,.03],[1,.30,.05],H.w0,CUFF_MID);gl.uniform3f(o.uGlowC,.95,.27,.03);drawHand(o,H,M)}
    gl.uniform4f(o.uGlow,0,0,0,0);gl.uniform3f(o.uDim,0,0,0);
  },
  drawFront(){const t=fin.t;if(iaCovered(t)){iaTableau();return}if(t<IA.GO)iaFire();if(t<IA.HIT){if(t<=IA.GO)iaRope();osLines(iaSparks)}else iaPass(2);iaHeat();iaTableau()},
  progs:[iaFireP,iaArrowP,iaRopeP,iaBlastP,iaFxP,iaCutP,iaFigP,osLineP,osPostP],
  warm(){const a=keep(IA,'seed','dry');fin.t=IA.HIT+.9;IA.seed=3;IA.dry=true;return a} // explosion, embers and waves; dry: the dry run also draws the arrow
});
