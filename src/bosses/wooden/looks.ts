/* ───── Trial fight: boss 1 as a model to look at ─────
   The buttons of the Test Lab (looks in target/target.ts). The poses are the real ones of the fight, held still, with the color of the tell on the fists that strike.
   Nothing here runs in the game: only a button of the lab switches it on */
import {setGray} from '../../engine/webgl.ts';
import {TUNING} from '../../combat/rules.ts';
import {duRig,duSet} from './body.ts';
import {POSE,idle,windUp} from './poses.ts';
import {DU_HOT,DU_TELL,duel} from './state.ts';
import type {AttackId} from '../../combat/rules.ts';
import type {Pose} from './poses.ts';
const WIND:Record<string,AttackId>={Jab:'jab',Hook:'hook',Slam:'slam',Grab:'grab'},HELD:Record<string,Pose>={Guard:POSE.shield,'Guard broken':POSE.opened,Open:POSE.open,Stagger:POSE.broken,Roar:POSE.roar,Beaten:POSE.beaten};
let pose='',phase=1,yaw=0;
/** 0 while nobody is looking, otherwise the phase it is shown in */
export const shown=()=>pose?phase:0;
export const undress=()=>{pose='';phase=1;yaw=0};
/** Every frame while it waits for a finisher, after the fight has set its own pose and light */
export function dress(t:number){
  if(!pose)return;const D=duel,k=WIND[pose],tell=k&&DU_TELL[TUNING.attacks[k].type],p=k?windUp(k,1):HELD[pose]??idle(t),hurt=pose==='Stagger'||pose==='Beaten';
  duRig.w=9;duSet({...p,turn:[p.turn[0]!+yaw,p.turn[1]!,p.turn[2]!]});
  D.hot=[...DU_HOT[phase-1]!];D.crack=hurt?1:0;if(!hurt)D.core=1+.15*Math.sin(t*3);
  for(const i of[0,1]){const on=!!tell&&(i===1||k==='grab');D.fist[i]=on?1:0;if(on)D.glow[i]=tell}
  if(k==='grab'){D.gray=.72;setGray(.72)}
}
export const looks={
  Phase:{'1':()=>{phase=1},'2':()=>{phase=2}},
  Side:{Front:()=>{yaw=0},'Its left':()=>{yaw=-Math.PI/2},Back:()=>{yaw=Math.PI},'Its right':()=>{yaw=Math.PI/2}},
  Pose:Object.fromEntries(['Stand',...Object.keys(WIND),...Object.keys(HELD)].map(k=>[k,()=>{pose=k}])),
};
