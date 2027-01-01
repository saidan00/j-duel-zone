/* ───── Bare fist and arm, shared by Bare Knuckle and Spirit Weaving ───── */
// @ts-nocheck
import {lerp} from '../core/base.ts';
import {add,mix3,mul,sub} from '../core/math.ts';
import {gl} from '../engine/webgl.ts';
import {gloveMat} from '../engine/render.ts';
import {gloveScale} from './hands.ts';
import {CUFF,FIST_WRIST_R,WRIST,WRIST_R,bakedHand,bareArm,handAt} from './barehand.ts';
let fistHand=null;export const bareFist=()=>fistHand||(fistHand=bakedHand('@b64 fist.mesh@'));
export const wvFist=(h,at=h.pose.pos,k=1)=>{const M=gloveMat(h,add(at,mul(h.pose.f,.13*k*gloveScale(at[2]))));for(let i=0;i<12;i++)if(i%4<3)M[i]*=1.07;return M}; // the bare fist is shorter than the glove, so push it forward to reach the bag
export function wvSign(h){ // what pose the hand is in
  const c=h.cmd;if(!c||h.phase==='idle'||h.phase==='swap')return'relax';
  const K=c.K;if(h.phase==='fin'||!K.cast)return h.phase==='back'&&h.t>K.back*.5?'relax':'fist';
  if(h.phase==='out')return h.t/(K.out/c.speed)<K.a?K.sign[0]:K.sign[1];
  if(typeof K.sign[2]==='function')return K.sign[2](h); // hand sign changing over time
  return h.t<K.back*.12?K.sign[1]:h.t<K.back*.62?K.sign[2]:'relax';
}
export function wvArm(o,h,M,grip,wr=lerp(WRIST_R,FIST_WRIST_R,grip),rest=null){ // the arm joined to hand M, wr: wrist radius, rest: how far the elbow is from the wrist at rest. bend: wrist slightly bent, forearm angled outward; for a fist (grip 1) the wrist is straight
  const f=h.pose.f,w=handAt(M,WRIST),bend=h.bend=lerp(h.bend??1,1-grip,.3);bareArm(o,M,add(w,mix3(add(mul(f,-.56),[h.s*.05,-.12,.08]),rest||[h.s*.24,-.52,.30],rest?bend:bend*.6)),[h.s*.66,-1.80,3.75],null,null,WRIST,CUFF,wr);
}
export function wvReach(o,h){const M=wvFist(h),w=handAt(M,WRIST);bareArm(o,M,sub(w,mul(h.pose.f,.66)),sub(w,mul(h.pose.f,3.2)),null,null,WRIST,CUFF,FIST_WRIST_R)} // arm stretched straight behind the fist
export function wvSmear(o,h,s){ // smear of the finishing blow, s: the stance being drawn
  if(!h.smear)return;gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);h.smear.pts.forEach((q,i)=>{gl.uniform1f(o.uAlpha,h.smear.a*(.42-.07*i));s.fist(o,h,q)});gl.disable(gl.BLEND);gl.uniform1f(o.uAlpha,1);
}
