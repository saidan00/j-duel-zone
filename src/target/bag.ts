/* ───────── Bag physics: double pendulum (chain + bag), twist, bounce, sag ───────── */
import {clamp,lerp} from '../core/base.ts';
import {add,m3m,m3tv,m3v,mat,mul,norm,tilt} from '../core/math.ts';
import {BH,BR,CHAIN,HALF} from '../engine/webgl.ts';
import {target} from './target.ts';
import type {Hit,HitResolved} from '../combat/events.ts';
import type {Body,Flight,Hold,Target} from './target.ts';
import type {Move} from './types.ts';
export interface Bag { a1:number[]; w1:number[]; a2:number[]; w2:number[]; tw:number; twv:number; y:number; vy:number; bend:number[]; bv:number[]; top:number[]; T:number[]; M:number[]; pos:number[]; lift:number; lv:number; move:number; fly:Flight|null }
export interface Ko { on:boolean; t:number; M:Float32Array|null; hit:number[] }
export interface Dent { p:number[]; d:number[]; a:number; v:number; hold:number }
import {chainSound,game,landSound} from '../late.ts';
export const G=22,INERTIA=(3*BR*BR+BH*BH)/12;
export const bag:Bag={a1:[0,0],w1:[0,0],a2:[0,0],w2:[0,0],tw:0,twv:0,y:0,vy:0,bend:[0,0],bv:[0,0],top:[0,0,0],T:[],M:[],pos:[0,0,0],lift:0,lv:0,move:0,fly:null}; // fly: the bag has come off the chain, {p: position, R: orientation, k: fragment scale-up, far: how much the bag was shrunk for distance; if present, stop drawing the chain}, set by the finisher every frame
export const ko:Ko={on:false,t:0,M:null,hit:[0,0,0]}; // the bag is breaking
export const dents:Dent[]=Array.from({length:6},()=>({p:[0,0,0],d:[0,0,0],a:0,v:0,hold:0}));export let dentI=0;
export const nextDent=()=>dents[dentI++%6];
export function stepBag(dt:number){
  for(let i=0;i<2;i++){
    const rel=bag.w2[i]-bag.w1[i],over=Math.max(0,Math.abs(bag.a2[i])-.9);
    const c2=G*HALF*(bag.a1[i]-bag.a2[i])/INERTIA-rel*2.4, c1=(-G*bag.a1[i]-HALF*c2)/CHAIN+rel*.8, damp=Math.exp(-(1+over*6)*dt);
    bag.w1[i]=(bag.w1[i]+c1*dt)*damp;bag.w2[i]=(bag.w2[i]+c2*dt)*damp;
    bag.a1[i]+=bag.w1[i]*dt;bag.a2[i]+=bag.w2[i]*dt;
    bag.bv[i]+=(-520*bag.bend[i]-11*bag.bv[i])*dt;bag.bend[i]+=bag.bv[i]*dt;
  }
  bag.twv+=(-10*bag.tw-1.5*bag.twv)*dt;bag.tw+=bag.twv*dt;
  if(bag.y>0||bag.vy>0){bag.vy-=17*dt;bag.y+=bag.vy*dt;
    if(bag.y<=0){bag.y=0;const v=-bag.vy;bag.vy=v>.5?v*.28:0;if(v>.5)chainSound(clamp(v*.35,.2,1))}}
  for(const d of dents){if(d.hold>0){d.hold-=dt;continue}d.v+=(-900*d.a-26*d.v)*dt;d.a+=d.v*dt}
}
export function stepLift(dt:number){ // pull the torn bag neck up, then lower a new bag
  if(!bag.move)return;
  if(bag.move>0){bag.lv+=24*dt;bag.lift=Math.min(LIFT,bag.lift+bag.lv*dt);return}
  bag.lv-=28*dt;bag.lift+=bag.lv*dt;
  if(bag.lift<=0){bag.lift=bag.lv=bag.move=0;bag.vy=1.3;bag.y=.001;bag.w1[0]=.25;game.shake=Math.max(game.shake,.5);landSound();game.busy=false;if(target.landed)target.landed()}
}
export const LIFT=4.2;
export function poseBag(){
  if(bag.fly){bag.T=bag.M=bag.fly.R;bag.pos=bag.fly.p;bag.top=add(bag.pos,m3v(bag.M,[0,HALF,0]))}else target.pose();
}
export function swingPose(){ // punching bag: hangs from the chain, swinging
  const T1=tilt(bag.a1[0],bag.a1[1]);bag.T=tilt(bag.a2[0],bag.a2[1]);
  bag.top=add([0,HALF+CHAIN+bag.y+bag.lift,0],m3v(T1,[0,-CHAIN,0]));
  bag.pos=add(bag.top,m3v(bag.T,[0,-HALF,0]));
  const c=Math.cos(bag.tw),s=Math.sin(bag.tw);bag.M=m3m(bag.T,[c,0,-s,0,1,0,s,0,c]);
}
export const bagSurface=(ang:number,y:number)=>add(bag.pos,m3v(bag.T,[BR*Math.sin(ang),y,BR*Math.cos(ang)]));
export const bagBody:Body={get pos(){return bag.pos},get T(){return bag.T},get M(){return bag.M},get tw(){return bag.tw},get anchor(){return[0,HALF+CHAIN+bag.lift,0]},get flying(){return!!bag.fly},get broken(){return ko.on},get moving(){return!!bag.move}};
function pushBag(c:{ang:number;y:number;dent:number;K?:Move},w:ArrayLike<number>,f:ArrayLike<number>,J:number,s:number){ // push, spin and dent the bag at point w along direction f
  const F=[f[0]*J,f[2]*J],hh=HALF-c.y;
  for(let i=0;i<2;i++){const d2=F[i]*(hh-HALF)/INERTIA;bag.w2[i]+=d2;bag.w1[i]+=(F[i]-HALF*d2)/CHAIN;bag.bv[i]+=F[i]*.75}
  const rx=w[0]-bag.pos[0],rz=w[2]-bag.pos[2];bag.twv=clamp(bag.twv+(rz*F[0]-rx*F[1])*3.4-(c.K&&c.K.twist?s*J*2.1*c.K.twist:0),-9,9); // a sideways sweeping attack spins the bag
  if(f[1]>.3)bag.vy+=J*f[1]*1.45;
  const cs=Math.cos(bag.tw),sn=Math.sin(bag.tw),un=(x:number,y:number,z:number)=>[x*cs-z*sn,y,x*sn+z*cs];
  const lf=m3tv(bag.T,c.K&&c.K.pull?mul(f,-1):f),d=nextDent();
  d.p=un(BR*Math.sin(c.ang),c.y,BR*Math.cos(c.ang));d.d=norm(un(lf[0]*.6-Math.sin(c.ang)*.6,lf[1]*.5,lf[2]*.6-Math.cos(c.ang)*.6));
  d.a=c.dent*1.15;d.v=0;d.hold=.04;
}
export function weigh(hit:Hit){ // actual force depends on whether the bag is coming in or moving away, then converted to intensity for effects. Only computes. Attacks with a preset push keep it
  if(hit.push!=null)return hit;const V=hit.speed!,f=hit.dir,hh=HALF-hit.spot!.y,vx=CHAIN*bag.w1[0]+hh*bag.w2[0],vz=CHAIN*bag.w1[1]+hh*bag.w2[1];
  const rel=clamp(V-(vx*f[0]+vz*f[2]),V*.4,V*1.8),J=.27*rel*hit.power*(hit.final?1.55:1);return{...hit,push:J,power:clamp(J/1.6,.4,3)};
}
export const takeForce=(e:HitResolved)=>{if(e.push)pushBag({...e.spot!,dent:e.dent!,K:e.cmd&&e.cmd.K},e.at,e.dir,e.push,e.side||1)}; // push 0: the attack deforms the body itself with crush(), no dent stroke
/* A finisher borrows the body (see Hold in target.ts) */
export function holdBag(by:string,wound:(w:{glow?:number;leak?:number})=>void=()=>{}):Hold{
  let on=true;const g=<A extends unknown[]>(fn:(...a:A)=>void)=>(...a:A)=>{if(on)fn(...a)};
  return{by,
    still:g(({swing:s=1,angle:a=1,spin:p=1,twist:t=1}:Parameters<Hold['still']>[0])=>{for(let i=0;i<2;i++){bag.w1[i]*=s;bag.w2[i]*=s;bag.a1[i]*=a;bag.a2[i]*=a}bag.twv*=p;bag.tw*=t}),
    sway:g((t:[number,number],f:[number,number])=>{for(let i=0;i<2;i++){bag.w1[i]+=t[i];bag.w2[i]+=f[i]}}),
    raise:g((y:number,spin:number)=>{bag.vy=(y-bag.y)*15;bag.y=Math.max(bag.y,.002);bag.twv=lerp(bag.twv,spin,.2)}),
    bend:g((z:number|null,v?:number)=>{if(z!=null)bag.bend[1]=z;if(v!=null)bag.bv[1]=v}),
    smooth:g(()=>{for(const d of dents)d.a=d.v=0}),
    fly:g((f:Flight,flat?:boolean)=>{bag.tw=bag.twv=0;if(flat)bag.bend=[0,0];bag.fly={...f}}),
    shards:g((k:number)=>{if(bag.fly)bag.fly.k=k}),
    wound:g(wound),
    release(){if(!on)return;on=false;if(!ko.on)bag.fly=null}, // if already broken, the fragments stay there until renew()
  };
}
/* Taken down, then replaced with a new one */
export function shatterBag(){
  ko.on=true;ko.t=0;ko.hit=[...dents[(dentI+5)%6].p];const k=bag.fly?bag.fly.k:1;ko.M=mat(mul(bag.M.slice(0,3),k),mul(bag.M.slice(3,6),k),mul(bag.M.slice(6,9),k),bag.pos);
}
export const leaveBag=()=>{bag.move=1;bag.lv=0};
export function renewBag(){
  ko.on=false;bag.fly=null;for(const k of['a1','w1','a2','w2','bend','bv'] as const)bag[k]=[0,0];bag.tw=bag.twv=bag.y=bag.vy=0;for(const d of dents)d.a=d.v=0;
  bag.lift=LIFT;bag.lv=0;bag.move=-1;
}
/** Shared pendulum body: the punching bag and the wooden boss both stand on it */
export const pendulum:Pick<Target,'body'|'surface'|'take'|'hold'|'shatter'|'leave'|'renew'>={body:bagBody,surface:bagSurface,take:takeForce,hold:by=>holdBag(by),shatter:shatterBag,leave:leaveBag,renew:renewBag};
