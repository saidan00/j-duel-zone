/* Every hit of a finisher jolts the body where it lands: it flinches, twists and throws its arms, and while the hits keep coming it reels */
import {m3tv,sub} from '../../../core/math.ts';
import {bag} from '../../../target/bag.ts';
import {CAP,capped,ease,hurt,jolt} from '../../shared/recoil.ts';
import {DU_STAND,duKick,duRig} from '../body.ts';
import {duSparks} from '../../shared/duel/show.ts';
import {duel} from '../../shared/duel/state.ts';
import {wrecked} from './state.ts';
import type {Effect} from '../../../combat/events.ts';
import type {Pose14} from '../body.ts';
import type {Layer} from './victim.ts';
const HIP=-.90,STIFF=14;
const WOOD=[.75,.62,.40],CHIP:Partial<Record<Effect,number[]>>={burn:[1,.45,.10],shock:[.45,.70,1],crush:[.72,.45,1],freeze:[.75,.92,1]};
// reeling: leaning back, chin up, both arms torn off the hips, half raised and open, unevenly
const REEL={root:[0,-.03,-.13],turn:[.07,-.22,.08],head:[-.34,.12],L:[-.98,.34,.46],R:[.90,.02,.72]};
const stand=[[0,0,0],DU_STAND.turn!,DU_STAND.head!,DU_STAND.L!,DU_STAND.R!],reel=[REEL.root,REEL.turn,REEL.head,REEL.L,REEL.R];
const out=stand.map(a=>[...a]),pose:Pose14&{stiff:number}={root:out[0],turn:out[1],head:out[2],L:out[3],R:out[4],stiff:STIFF};
const MAX=[CAP.root,CAP.root,CAP.root,CAP.turn,CAP.turn,CAP.turn,CAP.head,CAP.head,CAP.arm,CAP.arm,CAP.arm,CAP.arm,CAP.arm,CAP.arm];
let pain=0,n=0;
export const recoil:Layer&{calm(k:number):void;sway(top:[number,number],foot:[number,number]):void}={
  take(e){
    if(!e.push||wrecked.hole)return; // another layer deforms the body for this one; run through, it must stay on the axis of the hole
    const k=jolt(m3tv(bag.T,sub(e.at,bag.pos)),m3tv(bag.T,e.dir),e.push,HIP,++n);
    duKick(0,...k.root);duKick(3,...k.turn);duKick(6,...k.head);duKick(8,...k.L);duKick(11,...k.R);
    for(let i=0;i<14;i++)duRig.v[i]=capped(duRig.v[i],MAX[i]);
    pain=hurt(pain,k.j);
    if(duel.white<.10)duel.white=Math.min(.10,duel.white+(e.tap?.02:.05)); // faint: dozens of hits a second would bleach it
    if(n%(e.tap?5:2)===0)duSparks(e.at,e.tap?3:5,1.6,CHIP[e.effect]||WOOD,k.side);
  },
  step(dt){
    if(!(pain=ease(pain,dt)))return null;
    const w=Math.min(1,pain*1.6);for(let i=0;i<out.length;i++)for(let j=0;j<out[i].length;j++)out[i][j]=stand[i][j]+(reel[i][j]-stand[i][j])*w;
    return pose;
  },
  /** A finisher holds it still to aim. Mild: some call this on every frame between hits */
  calm(k){const m=.5+.5*k;for(let i=0;i<6;i++)duRig.v[i]*=m;pain*=m},
  /** Same momenta as the pendulum takes: [x,z] of the top and of the foot, the foot swinging out tips the top the other way */
  sway(t,f){duKick(0,(t[0]+f[0])*.6,0,(t[1]+f[1])*.6);duKick(4,-f[1],f[0])},
  reset(){pain=0;n=0},
};
