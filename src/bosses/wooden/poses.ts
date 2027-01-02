/* ───── Trial fight: the poses of boss 1 ─────
   Only where the body goes. show.ts takes them in the fight and adds sound and light, looks.ts shows them one at a time in the Test Lab */
import {view} from '../../engine/view.ts';
import type {AttackId} from '../../combat/rules.ts';
import type {Pose14} from '../shared/rig.ts';
export type Pose=Pose14&{turn:number[]};
/** Between attacks: both fists up, swaying. t: seconds */
export const idle=(t:number):Pose=>{const b=Math.sin(t*3.1);return{root:[Math.sin(t*1.3)*.07,b*.022,Math.sin(t*1.9)*.04],turn:[Math.sin(t*1.3)*.10,.06+b*.012,Math.sin(t*1.3)*-.03],head:[.04,-Math.sin(t*1.3)*.08],L:[-.27,.50+b*.02,.60],R:[.27,.56-b*.02,.54]}};
/** Winding up an attack. s: which fist, -1 or 1. A grab spreads both arms */
export function windUp(k:AttackId,s:number):Pose{
  if(k==='grab'){const x=view.aR<.8?.80:1.12,y=view.aR<.8?.98:.62; // a tall screen is too narrow for the full spread
    return{root:[0,.06,-.22],turn:[0,-.20,0],head:[-.16,0],L:[-x,y,.16],R:[x,y,.16]}}
  const F={[s<0?'L':'R']:k==='jab'?[s*.92,.50,-.02]:k==='hook'?[s*1.20,.30,.10]:[s*.46,1.52,-.20],[s<0?'R':'L']:k==='slam'?[-s*.16,1.44,-.06]:[-s*.24,.56,.62]};
  return{root:k==='slam'?[-s*.04,.10,-.34]:[s*.05,-.05,-.16],turn:k==='jab'?[s*.50,-.02,s*.04]:k==='hook'?[s*.82,.04,-s*.14]:[s*.14,-.30,0],head:k==='slam'?[-.10,0]:[.06,-s*(k==='hook'?.62:.38)],...F};
}
export const POSE={
  open:{root:[0,-.06,.10],turn:[0,.22,0],head:[.18,0],L:[-.40,.10,.42],R:[.42,.12,.40]}, // combo over, flank open
  shield:{root:[0,-.10,-.14],turn:[0,.16,0],head:[.16,0],L:[-.13,.74,.64],R:[.13,.70,.68]}, // guarding
  opened:{root:[0,-.04,-.10],turn:[0,-.12,.05],head:[-.12,0],L:[-.82,.56,.30],R:[.84,.40,.34]}, // its guard pushed open
  broken:{root:[0,-.34,.10],turn:[0,.46,.06],head:[.55,.12],L:[-.50,-.42,.30],R:[.52,-.46,.26]}, // posture broken
  roar:{root:[0,.10,.34],turn:[0,-.34,0],head:[-.38,0],L:[-1.02,.62,.20],R:[1.02,.62,.20]},
  beaten:{root:[0,-.30,.02],turn:[0,.34,.05],head:[.50,.10],L:[-.50,-.44,.24],R:[.52,-.48,.20]}, // out of health
} satisfies Record<string,Pose>;
