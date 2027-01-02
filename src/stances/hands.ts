/* ───────── Two hands ───────── */
// @ts-nocheck
import {clamp,lerp,rnd} from '../core/base.ts';
import {L,Rt} from '../ui/actions.ts';
import {takeHand} from './turn.ts';
import {add,dot,m3tv,mix3,mul,norm,sub} from '../core/math.ts';
import {BR,CHAIN,HALF} from '../engine/webgl.ts';
import {surface,target} from '../target/target.ts';
import {strike} from '../scenes/battle.ts';
import {KINDS,fin,game,stance,strikeSound,swapPose,whoosh,windSound} from '../late.ts';
// the glove grows as it reaches farther, so it stays clearly visible on touching the bag
export const gloveScale=z=>lerp(1.42,1.02,clamp((z-.6)/2.1,0,1)), REACH=.315*1.42;
const side=h=>h===L?-1:1;
const WIND=.085; // in-game seconds; it is in slow motion at this point, so about 0.25 seconds in real life
export const hands=[L,Rt].map(i=>({i,s:side(i),phase:'idle',t:0,pose:null,from:null,cmd:null,queue:null,squash:0,smear:null}));
export const idlePose=(h,t)=>stance.idle(h,t);
function contactPose(h){ // pose on touching the bag, follows the swinging bag
  const c=h.cmd,p=surface(c.ang,c.y),{f,u}=c.K.contact(h.s),n=norm(f);
  return{point:p,pos:sub(p,mul(n,REACH-c.dent)),f:n,u:norm(u)};
}
export const clonePose=p=>({pos:[...p.pos],f:[...p.f],u:[...p.u]});
export function throwPunch(i,kind,o={}){
  const h=hands[i],K=KINDS[kind],power=(o.power||1)*(i===Rt&&kind==='straight'?1.2:1);
  h.cmd={kind,K,power,speed:o.speed||1,force:o.force,final:o.final,dent:clamp(.085*power,.07,.19),
    ang:o.aim?o.aim.ang:h.s*K.ang+rnd(-.09,.09),y:o.aim?o.aim.y:K.y+rnd(-.07,.07)};
  h.from=clonePose(h.pose);h.phase=o.final?'wind':'out';h.t=0;h.queue=null;
  if(o.final){game.kzTo=.26;if(!fin.hold)windSound()}else if(K.go)K.go(h,power);else whoosh(K.tone,h.s,power);
}
const punching=h=>h.phase==='out'||h.phase==='hold'||(h.phase==='back'&&h.t<h.cmd.K.back*.22);
export function requestPunch(i,kind,o){if(punching(hands[i]))hands[i].queue=[kind,o];else throwPunch(i,kind,o)}
const turn={next:L,at:-9};
/* Which hand throws the next punch, see turn.ts. want: it must be this hand, mixed: 1 to 3 in a row from one hand */
export const nextHand=(want,mixed)=>takeHand(turn,hands.map(h=>punching(h)?h.queue?2:1:0),performance.now()/1000,want,mixed?Math.random:undefined);
export function bez(a,b,c,d,t){const u=1-t,A=u*u*u,B=3*u*u*t,C=3*u*t*t,D=t*t*t;return[0,1,2].map(i=>A*a[i]+B*b[i]+C*c[i]+D*d[i])}
export function blendPose(h,a,b,e){ // rotate the wrist, going around the outside when the back of the hand flips over
  h.pose.f=norm(mix3(a.f,b.f,e));let u=mix3(a.u,b.u,e);
  if(dot(a.u,b.u)<0)u=add(u,[h.s*Math.sin(Math.PI*e)*.9,0,0]);h.pose.u=norm(u);
}
export function stepHand(h,dt,time){
  const idle=idlePose(h,time);h.t+=dt;h.squash=Math.max(0,h.squash-dt*9);
  if(h.phase==='idle'){h.pose=idle;return}
  if(h.phase==='swap'){swapPose(h,idle);return}
  if(h.phase==='fin'){if(fin.cur&&fin.cur.pose)fin.cur.pose(h);return}
  if(h.phase==='guard'){target.guardPose(h);return}
  const c=h.cmd,K=c.K,s=h.s;
  if(h.phase==='wind'){ // finishing blow: pull the hand back to wind up before lashing out
    const p=Math.min(h.t/WIND,1),e=1-Math.pow(1-p,3);
    h.pose.pos=mix3(h.from.pos,add(idle.pos,[s*.15,-.03,.46]),e);blendPose(h,h.from,{f:norm([-s*.12,.36,-.92]),u:idle.u},e);
    if(p>=1&&!fin.hold){h.from=clonePose(h.pose);h.phase='out';h.t=0;game.slow=1;game.kzTo=-.34;strikeSound()}
  }else if(h.phase==='out'&&K.cast){ // casting: the hand forms the move's seal, then launches when time is up
    const p=Math.min(h.t/(K.out/c.speed),1);K.cast(h,p,idle);
    if(p>=1){h.phase='back';h.t=0;h.from=clonePose(h.pose);K.release(h,c)}
  }else if(h.phase==='out'){
    const p=Math.min(h.t/(K.out/c.speed),1),e=Math.pow(p,c.final?2.3:1.7),to=contactPose(h),a=h.from.pos,b=to.pos,[c1,c2]=K.path(s,a,b,c.power);
    h.pose.pos=bez(a,c1,c2,b,e);blendPose(h,h.from,to,Math.min(1,e*1.25));
    if(c.final)h.smear={a:1,pts:[.86,.72,.58,.44,.30].map(k=>bez(a,c1,c2,b,e*k))}; // the smear follows the glove
    if(p>=1)land(h,to);
  }else if(h.phase==='hold'){
    const to=contactPose(h);h.pose=to;if(h.t>.04){h.phase='back';h.t=0;h.from=clonePose(to)}
  }else{
    const p=Math.min(h.t/K.back,1),e=1-Math.pow(1-p,2.6);
    h.pose.pos=add(mix3(h.from.pos,idle.pos,e),mul(K.recoil?K.recoil(s):[s*.10,0,0],Math.sin(Math.PI*e)));blendPose(h,h.from,idle,e);
    if(h.queue&&p>.22){const[k,o]=h.queue;throwPunch(h.i,k,{...o,speed:1.35})}else if(p>=1)h.phase='idle'; // when punches pile up the hand is faster
  }
}
/* A stance's ordinary hit: c the move being thrown, w contact point, f direction, from where the sparks bloom. The target computes the real force from hand speed (K.V) */
export const moveHit=(c,w,f,from=w)=>({move:c.kind,by:'player',type:c.K.type||'fast',at:w,dir:f,power:c.power,speed:c.K.V,effect:c.K.effect||'blunt',final:!!c.final,spot:{ang:c.ang,y:c.y},dent:c.dent,cmd:c,from:add(from,mul(f,.10))});
function land(h,to){
  const c=h.cmd,w=to.point,f=to.f;h.phase='hold';h.t=0;
  if(w[2]<-1.15&&!c.force){h.phase='back';h.from=clonePose(h.pose);return} // the bag flew too far: missed punch
  h.squash=1;strike({...moveHit(c,w,f,h.pose.pos),side:h.s});
}

