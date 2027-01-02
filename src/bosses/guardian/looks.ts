/* ───── The Guardian as a model to look at ─────
   The buttons of the Test Lab (looks in target/target.ts): the real poses of the fight, held still, with the color of the tell. "lands" is the moment an attack reaches the player.
   Nothing here runs in the game: only a button of the lab switches it on */
import {setGray} from '../../engine/webgl.ts';
import {attackOf} from '../../combat/rules.ts';
import {DU_TELL,duel} from '../shared/duel/state.ts';
import {look,rig,setPose,toRig} from './body.ts';
import {POSE,SWING,idle,windUp} from './poses.ts';
import {reach} from './reach.ts';
import type {Pose} from './body.ts';
import type {Attack} from './poses.ts';
const NAMES:Record<string,Attack>={Punch:'punch',Sweep:'sweep',Ram:'ram',Hammer:'hammer',Grab:'grab'},HELD:Record<string,Pose>={'Shield up':POSE.shield,'Shield open':POSE.opened,Open:POSE.open,Stagger:POSE.broken,Beaten:POSE.beaten};
let pose='',yaw=0;
/** Somebody is looking at it as a model right now */
export const shown=()=>!!pose&&duel.state==='finish';
export const undress=()=>{pose='';yaw=0;look.twoTo=0};
/** Every frame while it waits for a finisher, after the fight has set its own pose and light */
export function dress(t:number){
  if(!pose)return;const D=duel,hit=pose.endsWith(' lands'),k=NAMES[pose.replace(' lands','')],tell=k&&DU_TELL[attackOf(D.s,k).type],p:Pose=k?hit?SWING[k]:windUp(k):HELD[pose]??idle(t),[a,b,c]=p.turn??[0,.05,0];
  rig.w=9;setPose({...p,turn:[a!+yaw,b!,c!]});look.ringsTo=pose==='Shield up'?2:0;D.crack=pose==='Stagger'?1:0;D.core=1;
  if(hit)for(const s of k==='grab'?[-1,1]:[k==='sweep'||k==='ram'?-1:1]){const T=toRig(reach.at(k!,s)),i=s<0?8:11;for(let j=0;j<3;j++)rig.to[i+j]=T[j]!}
  for(const i of[0,1]){const on=!!tell&&(k==='grab'||(i===0)===(k==='sweep'||k==='ram'));D.fist[i]=on?1:0;if(on)D.glow[i]=tell}
  if(k==='grab'){D.gray=.72;setGray(.72)}
}
export const looks={
  Phase:{'1':()=>{look.twoTo=0},'2':()=>{look.twoTo=1}},
  Side:{Front:()=>{yaw=0},'Its left':()=>{yaw=-Math.PI/2},Back:()=>{yaw=Math.PI},'Its right':()=>{yaw=Math.PI/2}},
  Pose:Object.fromEntries(['Stand',...Object.keys(HELD),...Object.keys(NAMES).flatMap(k=>[k,k+' lands'])].map(k=>[k,()=>{pose=k}])),
};
