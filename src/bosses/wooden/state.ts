/* ───── Trial fight: fight state ─────
   duel.s is the rules' state (src/combat/rules.ts), only commit() in duel.ts may replace it. duel.hp, duel.state... read straight from it; assigning to them throws.
   The rest belongs to the visuals: camera springs, sparks, core color. Lose all of it and the fight still follows the rules */
import {createDuel} from '../../combat/rules.ts';
import type {DuelState} from '../../combat/rules.ts';
import type {Duel} from './types.ts';
export const DU_TELL={fast:[.16,.52,1],heavy:[1,.10,.05]}; // color of the tell and the fist during wind-up: fast attack blue, heavy attack red
export const DU_HEFT={jab:15,hook:12,slam:8.5}; // spring stiffness during wind-up
export const DU_HOT=[[1,.36,.05],[1,.07,.04]];
export const DU_AT=[.15,-.03,2.66]; // where its fist touches the player's hand (x times the side)
export const duel={id:'duel',on:false,s:createDuel(),rate:1,raw:0,from:null,
  hot:[...DU_HOT[0]],core:1,white:0,crack:0,fist:[0,0],glow:[DU_TELL.fast,DU_TELL.fast],slow:0,cz:0,czTo:0,cr:0,lines:0,fx:[]} as unknown as Duel;
for(const k of Object.keys(duel.s))Object.defineProperty(duel,k==='status'?'state':k,{get:()=>duel.s[k as keyof DuelState],configurable:true});
