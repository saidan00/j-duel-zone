/* ───────── Vật lý bao: con lắc kép (xích + bao), xoắn, nảy, võng ───────── */
// @ts-nocheck
import {clamp} from '../core/base.ts';
import {add,m3m,m3v,tilt} from '../core/math.ts';
import {BH,BR,CHAIN,HALF} from '../engine/webgl.ts';
import {chainSound,duLand,duPoseBag,duel,game,landSound} from '../late.ts';
export const G=22,INERTIA=(3*BR*BR+BH*BH)/12;
export const bag={a1:[0,0],w1:[0,0],a2:[0,0],w2:[0,0],tw:0,twv:0,y:0,vy:0,bend:[0,0],bv:[0,0],top:[0,0,0],T:[],M:[],pos:[0,0,0],lift:0,lv:0,move:0,fly:null}; // fly: bao đã đứt khỏi xích, {p: vị trí, R: hướng xoay, k: phóng to mảnh vỡ, far: đã thu nhỏ bao nhiêu vì ở xa, có thì thôi vẽ dây xích}, finisher tự đặt mỗi khung hình
export const ko={on:false,t:0,M:null,hit:[0,0,0]}; // bao đang vỡ
export const dents=Array.from({length:6},()=>({p:[0,0,0],d:[0,0,0],a:0,v:0,hold:0}));export let dentI=0;
export const nextDent=()=>dents[dentI++%6];
export function stepBag(dt){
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
export function stepLift(dt){ // kéo cổ bao rách lên, rồi thả bao mới xuống
  if(!bag.move)return;
  if(bag.move>0){bag.lv+=24*dt;bag.lift=Math.min(LIFT,bag.lift+bag.lv*dt);return}
  bag.lv-=28*dt;bag.lift+=bag.lv*dt;
  if(bag.lift<=0){bag.lift=bag.lv=bag.move=0;bag.vy=1.3;bag.y=.001;bag.w1[0]=.25;game.shake=Math.max(game.shake,.5);landSound();game.busy=false;duLand()}
}
export const LIFT=4.2;
export function poseBag(){
  if(bag.fly){bag.T=bag.M=bag.fly.R;bag.pos=bag.fly.p;bag.top=add(bag.pos,m3v(bag.M,[0,HALF,0]));return}
  if(duel.on){duPoseBag();return}
  const T1=tilt(bag.a1[0],bag.a1[1]);bag.T=tilt(bag.a2[0],bag.a2[1]);
  bag.top=add([0,HALF+CHAIN+bag.y+bag.lift,0],m3v(T1,[0,-CHAIN,0]));
  bag.pos=add(bag.top,m3v(bag.T,[0,-HALF,0]));
  const c=Math.cos(bag.tw),s=Math.sin(bag.tw);bag.M=m3m(bag.T,[c,0,-s,0,1,0,s,0,c]);
}
export const surface=(ang,y)=>add(bag.pos,m3v(bag.T,[BR*Math.sin(ang),y,BR*Math.cos(ang)]));

