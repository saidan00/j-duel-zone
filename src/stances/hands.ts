/* ───────── Hai tay ───────── */
// @ts-nocheck
import {clamp,lerp,rnd} from '../core/base.ts';
import {L,Rt} from '../ui/actions.ts';
import {add,dot,m3tv,mix3,mul,norm,sub} from '../core/math.ts';
import {BR,CHAIN,HALF} from '../engine/webgl.ts';
import {INERTIA,bag,nextDent,surface} from '../target/bag.ts';
import {KINDS,duHand,fin,game,onHit,stance,strikeSound,swapPose,whoosh,windSound} from '../late.ts';
// găng phóng to dần khi vươn xa, để lúc chạm bao vẫn thấy rõ
export const gloveScale=z=>lerp(1.42,1.02,clamp((z-.6)/2.1,0,1)), REACH=.315*1.42;
const side=h=>h===L?-1:1;
const WIND=.085; // giây trong game, lúc này đang quay chậm nên ngoài đời khoảng 0,25 giây
export const hands=[L,Rt].map(i=>({i,s:side(i),phase:'idle',t:0,pose:null,from:null,cmd:null,queue:null,squash:0,smear:null}));
export const idlePose=(h,t)=>stance.idle(h,t);
function contactPose(h){ // tư thế lúc chạm bao, bám theo bao đang đung đưa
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
export function requestPunch(i,kind,o){
  const h=hands[i];
  if(h.phase==='out'||h.phase==='hold'||(h.phase==='back'&&h.t<h.cmd.K.back*.22))h.queue=[kind,o];else throwPunch(i,kind,o);
}
export function bez(a,b,c,d,t){const u=1-t,A=u*u*u,B=3*u*u*t,C=3*u*t*t,D=t*t*t;return[0,1,2].map(i=>A*a[i]+B*b[i]+C*c[i]+D*d[i])}
export function blendPose(h,a,b,e){ // xoay cổ tay, đi vòng ra ngoài khi mu bàn tay lật ngược
  h.pose.f=norm(mix3(a.f,b.f,e));let u=mix3(a.u,b.u,e);
  if(dot(a.u,b.u)<0)u=add(u,[h.s*Math.sin(Math.PI*e)*.9,0,0]);h.pose.u=norm(u);
}
export function stepHand(h,dt,time){
  const idle=idlePose(h,time);h.t+=dt;h.squash=Math.max(0,h.squash-dt*9);
  if(h.phase==='idle'){h.pose=idle;return}
  if(h.phase==='swap'){swapPose(h,idle);return}
  if(h.phase==='fin'){if(fin.cur&&fin.cur.pose)fin.cur.pose(h);return}
  if(h.phase==='guard'){duHand(h);return}
  const c=h.cmd,K=c.K,s=h.s;
  if(h.phase==='wind'){ // cú kết: thu tay về lấy đà rồi mới quất
    const p=Math.min(h.t/WIND,1),e=1-Math.pow(1-p,3);
    h.pose.pos=mix3(h.from.pos,add(idle.pos,[s*.15,-.03,.46]),e);blendPose(h,h.from,{f:norm([-s*.12,.36,-.92]),u:idle.u},e);
    if(p>=1&&!fin.hold){h.from=clonePose(h.pose);h.phase='out';h.t=0;game.slow=1;game.kzTo=-.34;strikeSound()}
  }else if(h.phase==='out'&&K.cast){ // niệm phép: tay kết ấn theo đòn, hết giờ thì phóng đi
    const p=Math.min(h.t/(K.out/c.speed),1);K.cast(h,p,idle);
    if(p>=1){h.phase='back';h.t=0;h.from=clonePose(h.pose);K.release(h,c)}
  }else if(h.phase==='out'){
    const p=Math.min(h.t/(K.out/c.speed),1),e=Math.pow(p,c.final?2.3:1.7),to=contactPose(h),a=h.from.pos,b=to.pos,[c1,c2]=K.path(s,a,b,c.power);
    h.pose.pos=bez(a,c1,c2,b,e);blendPose(h,h.from,to,Math.min(1,e*1.25));
    if(c.final)h.smear={a:1,pts:[.86,.72,.58,.44,.30].map(k=>bez(a,c1,c2,b,e*k))}; // vệt nhoè theo găng
    if(p>=1)land(h,to);
  }else if(h.phase==='hold'){
    const to=contactPose(h);h.pose=to;if(h.t>.04){h.phase='back';h.t=0;h.from=clonePose(to)}
  }else{
    const p=Math.min(h.t/K.back,1),e=1-Math.pow(1-p,2.6);
    h.pose.pos=add(mix3(h.from.pos,idle.pos,e),mul(K.recoil?K.recoil(s):[s*.10,0,0],Math.sin(Math.PI*e)));blendPose(h,h.from,idle,e);
    if(h.queue&&p>.22){const[k,o]=h.queue;throwPunch(h.i,k,{...o,speed:1.35})}else if(p>=1)h.phase='idle'; // đấm dồn thì tay nhanh hơn
  }
}
export function pushBag(c,w,f,J,s){ // đẩy, xoay và làm lõm bao tại điểm w theo hướng f
  const F=[f[0]*J,f[2]*J],hh=HALF-c.y;
  for(let i=0;i<2;i++){const d2=F[i]*(hh-HALF)/INERTIA;bag.w2[i]+=d2;bag.w1[i]+=(F[i]-HALF*d2)/CHAIN;bag.bv[i]+=F[i]*.75}
  const rx=w[0]-bag.pos[0],rz=w[2]-bag.pos[2];bag.twv=clamp(bag.twv+(rz*F[0]-rx*F[1])*3.4-(c.K&&c.K.twist?s*J*2.1*c.K.twist:0),-9,9); // đòn quệt ngang làm bao xoay
  if(f[1]>.3)bag.vy+=J*f[1]*1.45;
  const cs=Math.cos(bag.tw),sn=Math.sin(bag.tw),un=(x,y,z)=>[x*cs-z*sn,y,x*sn+z*cs];
  const lf=m3tv(bag.T,c.K&&c.K.pull?mul(f,-1):f),d=nextDent();
  d.p=un(BR*Math.sin(c.ang),c.y,BR*Math.cos(c.ang));d.d=norm(un(lf[0]*.6-Math.sin(c.ang)*.6,lf[1]*.5,lf[2]*.6-Math.cos(c.ang)*.6));
  d.a=c.dent*1.15;d.v=0;d.hold=.04;
}
export function impact(c,w,f,s){ // lực thật tuỳ bao đang lao tới hay đang lùi ra; trả về độ mạnh để làm hiệu ứng
  const V=c.K.V,hh=HALF-c.y,vx=CHAIN*bag.w1[0]+hh*bag.w2[0],vz=CHAIN*bag.w1[1]+hh*bag.w2[1];
  const rel=clamp(V-(vx*f[0]+vz*f[2]),V*.4,V*1.8),J=.27*rel*c.power*(c.final?1.55:1);pushBag(c,w,f,J,s);return clamp(J/1.6,.4,3);
}
function land(h,to){
  const c=h.cmd,w=to.point,f=to.f;h.phase='hold';h.t=0;
  if(w[2]<-1.15&&!c.force){h.phase='back';h.from=clonePose(h.pose);return} // bao văng xa quá: đấm hụt
  h.squash=1;onHit(w,f,impact(c,w,f,h.s),c,h);
}

