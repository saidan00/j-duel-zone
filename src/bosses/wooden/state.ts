/* ───── Đấu thử: trạng thái trận ─────
   duel.s là trạng thái của luật (src/combat/rules.ts), chỉ commit() trong duel.ts được thay. duel.hp, duel.state... đọc thẳng từ đó, gán vào là báo lỗi.
   Phần còn lại là của hình: lò xo máy quay, tia lửa, màu lõi. Mất hết phần này trận vẫn đúng luật */
import {createDuel} from '../../combat/rules.ts';
import type {DuelState} from '../../combat/rules.ts';
import type {Duel} from './types.ts';
export const DU_TELL={fast:[.16,.52,1],heavy:[1,.10,.05]}; // màu chớp báo và nắm đấm lúc lấy đà: đòn nhanh xanh dương, đòn nặng đỏ
export const DU_HEFT={jab:15,hook:12,slam:8.5}; // độ nặng của lò xo lúc lấy đà
export const DU_HOT=[[1,.36,.05],[1,.07,.04]];
export const DU_AT=[.15,-.03,2.66]; // nắm đấm của nó chạm tay mình ở đâu (x nhân với bên)
export const duel={id:'duel',on:false,s:createDuel(),rate:1,raw:0,from:null,
  hot:[...DU_HOT[0]],core:1,white:0,crack:0,fist:[0,0],glow:[DU_TELL.fast,DU_TELL.fast],slow:0,cz:0,czTo:0,cr:0,lines:0,fx:[]} as unknown as Duel;
for(const k of Object.keys(duel.s))Object.defineProperty(duel,k==='status'?'state':k,{get:()=>duel.s[k as keyof DuelState],configurable:true});
