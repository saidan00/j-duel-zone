/* ───── Nắm tay trần và cánh tay, dùng chung cho Bare Knuckle và Spirit Weaving ───── */
// @ts-nocheck
import {lerp} from '../core/base.ts';
import {add,mix3,mul,sub} from '../core/math.ts';
import {gl} from '../engine/webgl.ts';
import {gloveMat} from '../engine/render.ts';
import {gloveScale} from './hands.ts';
import {CUFF,FIST_WRIST_R,WRIST,WRIST_R,bakedHand,bareArm,handAt} from './barehand.ts';
let fistHand=null;export const bareFist=()=>fistHand||(fistHand=bakedHand('@b64 fist.mesh@'));
export const wvFist=(h,at=h.pose.pos,k=1)=>{const M=gloveMat(h,add(at,mul(h.pose.f,.13*k*gloveScale(at[2]))));for(let i=0;i<12;i++)if(i%4<3)M[i]*=1.07;return M}; // nắm tay trần ngắn hơn găng nên đẩy tới trước cho chạm bao
export function wvSign(h){ // tay đang ở thế nào
  const c=h.cmd;if(!c||h.phase==='idle'||h.phase==='swap')return'relax';
  const K=c.K;if(h.phase==='fin'||!K.cast)return h.phase==='back'&&h.t>K.back*.5?'relax':'fist';
  if(h.phase==='out')return h.t/(K.out/c.speed)<K.a?K.sign[0]:K.sign[1];
  if(typeof K.sign[2]==='function')return K.sign[2](h); // thế tay đổi dần theo thời gian
  return h.t<K.back*.12?K.sign[1]:h.t<K.back*.62?K.sign[2]:'relax';
}
export function wvArm(o,h,M,grip,wr=lerp(WRIST_R,FIST_WRIST_R,grip),rest=null){ // cánh tay nối vào bàn tay M, wr: bán kính cổ tay, rest: khuỷu cách cổ tay bao xa lúc nghỉ. bend: cổ tay gập nhẹ, cẳng tay đi chéo ra ngoài; nắm đấm (grip 1) thì cổ tay thẳng
  const f=h.pose.f,w=handAt(M,WRIST),bend=h.bend=lerp(h.bend??1,1-grip,.3);bareArm(o,M,add(w,mix3(add(mul(f,-.56),[h.s*.05,-.12,.08]),rest||[h.s*.24,-.52,.30],rest?bend:bend*.6)),[h.s*.66,-1.80,3.75],null,null,WRIST,CUFF,wr);
}
export function wvReach(o,h){const M=wvFist(h),w=handAt(M,WRIST);bareArm(o,M,sub(w,mul(h.pose.f,.66)),sub(w,mul(h.pose.f,3.2)),null,null,WRIST,CUFF,FIST_WRIST_R)} // cánh tay duỗi thẳng ra sau nắm đấm
export function wvSmear(o,h,s){ // vệt nhoè của cú kết, s: thế đang vẽ
  if(!h.smear)return;gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);h.smear.pts.forEach((q,i)=>{gl.uniform1f(o.uAlpha,h.smear.a*(.42-.07*i));s.fist(o,h,q)});gl.disable(gl.BLEND);gl.uniform1f(o.uAlpha,1);
}
