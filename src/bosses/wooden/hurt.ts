/* ───── Boss 1 while a finisher plays: its numbers for ../shared/hurt/, and a layer of its own, pierce.ts ───── */
import {FLING} from '../shared/hurt/fling.ts';
import {makeVictim} from '../shared/hurt/victim.ts';
import {DU_STAND,duKick,duRig,duSet,wrecked} from './body.ts';
import {pierce} from './pierce.ts';
export const victim={...makeVictim({rig:duRig,kick:duKick,set:duSet,wrecked,stand:DU_STAND,
  sway:[1.3,3.1],wave:(s,b)=>[s*.05,b*.014,0, s*.07,b*.010,-s*.02, 0,-s*.06, 0,b*.016,0, 0,-b*.016,0],
  recoil:{hip:-.90,stiff:14,chip:[.75,.62,.40],heavy:1,reel:{root:[0,-.03,-.13],turn:[.07,-.22,.08],head:[-.34,.12],L:[-.98,.34,.46],R:[.90,.02,.72]}},
  crush:{swirl:2.3,L:[-.86,-.12,1.02],R:[.86,-.12,1.02]},fling:FLING,
},pierce),slump(){pierce.slump();return .42}};
