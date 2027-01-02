/* ───── Boss 1: its poses ─────
   Only where the body goes. duel.ts hands them to the fight, ../shared/duel/show.ts takes them and adds sound and light, looks.ts shows them one at a time in the Test Lab */
import {view} from '../../engine/view.ts';
import type {Pose14} from '../shared/rig.ts';
export type Pose=Pose14&{turn:number[]};
export type Attack='jab'|'hook'|'slam'|'grab';
/** Between attacks: both fists up, swaying. t: seconds */
export const idle=(t:number):Pose=>{const b=Math.sin(t*3.1);return{root:[Math.sin(t*1.3)*.07,b*.022,Math.sin(t*1.9)*.04],turn:[Math.sin(t*1.3)*.10,.06+b*.012,Math.sin(t*1.3)*-.03],head:[.04,-Math.sin(t*1.3)*.08],L:[-.27,.50+b*.02,.60],R:[.27,.56-b*.02,.54]}};
/** Winding up an attack. s: which fist, -1 or 1. A grab spreads both arms */
export function windUp(k:Attack,s:number):Pose{
  if(k==='grab'){const x=view.aR<.8?.80:1.12,y=view.aR<.8?.98:.62; // a tall screen is too narrow for the full spread
    return{root:[0,.06,-.22],turn:[0,-.20,0],head:[-.16,0],L:[-x,y,.16],R:[x,y,.16]}}
  const F={[s<0?'L':'R']:k==='jab'?[s*.92,.50,-.02]:k==='hook'?[s*1.20,.30,.10]:[s*.46,1.52,-.20],[s<0?'R':'L']:k==='slam'?[-s*.16,1.44,-.06]:[-s*.24,.56,.62]};
  return{root:k==='slam'?[-s*.04,.10,-.34]:[s*.05,-.05,-.16],turn:k==='jab'?[s*.50,-.02,s*.04]:k==='hook'?[s*.82,.04,-s*.14]:[s*.14,-.30,0],head:k==='slam'?[-.10,0]:[.06,-s*(k==='hook'?.62:.38)],...F};
}
/** Throwing it. The fist itself follows its path, see reach in duel.ts */
export const swing=(k:Attack,s:number):Pose=>k==='grab'?{root:[0,-.06,1.02],turn:[0,.34,0],head:[-.16,0]}:
  {root:[s*.02,k==='slam'?-.10:-.04,k==='slam'?1.12:.98],turn:k==='jab'?[-s*.52,.24,0]:k==='hook'?[-s*.60,.20,s*.10]:[-s*.10,.50,0],head:k==='slam'?[-.25,0]:[-.10,s*.36],[s<0?'R':'L']:k==='slam'?[-s*.30,.30,.70]:[-s*.34,.34,.40]};
/** A quick hit interrupted this arm */
export const stopped=(s:number):Pose=>({root:[s*.06,-.02,-.16],turn:[s*.45,-.14,s*.08],head:[-.10,s*.3],L:[-.50,.16,.36],R:[.50,.18,.36]});
/** After a perfect dodge. lean: which way the player went */
export const slipped=(grab:boolean,lean:number):Pose=>grab?{root:[0,-.26,.62],turn:[lean*.20,.52,0],head:[.42,.1],L:[-.34,-.05,.62],R:[.34,-.10,.58]}:{root:[0,-.14,.34],turn:[lean*.15,.34,0],head:[.28,0],L:[-.42,.04,.44],R:[.44,.06,.42]};
export const POSE={
  open:{root:[0,-.06,.10],turn:[0,.22,0],head:[.18,0],L:[-.40,.10,.42],R:[.42,.12,.40]}, // combo over, flank open
  shield:{root:[0,-.10,-.14],turn:[0,.16,0],head:[.16,0],L:[-.13,.74,.64],R:[.13,.70,.68]}, // guarding
  opened:{root:[0,-.04,-.10],turn:[0,-.12,.05],head:[-.12,0],L:[-.82,.56,.30],R:[.84,.40,.34]}, // its guard pushed open
  broken:{root:[0,-.34,.10],turn:[0,.46,.06],head:[.55,.12],L:[-.50,-.42,.30],R:[.52,-.46,.26]}, // posture broken
  roar:{root:[0,.10,.34],turn:[0,-.34,0],head:[-.38,0],L:[-1.02,.62,.20],R:[1.02,.62,.20]},
  charge:{root:[0,-.22,-.05],turn:[0,.52,0],head:[.5,0],L:[-.20,.12,.52],R:[.20,.12,.52]}, // gathering itself before the roar
  lost:{root:[0,.04,.20],turn:[0,-.08,0],head:[-.12,0],L:[-.52,-.10,.28],R:[.52,-.10,.28]}, // the player is down
  beaten:{root:[0,-.30,.02],turn:[0,.34,.05],head:[.50,.10],L:[-.50,-.44,.24],R:[.52,-.48,.20]}, // out of health
} satisfies Record<string,Pose>;
