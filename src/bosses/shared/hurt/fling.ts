/* Swept up and whirled, or flung away: the arms trail behind (this body has no legs) */
import {clamp,lerp} from '../../../core/base.ts';
import {ease} from '../../../core/num.bake.ts';
import {bag} from '../../../target/bag.ts';
import type {Flesh,Layer} from './victim.ts';
/** Fist positions in the torso frame, left then right: six numbers. flail: how wildly the arms beat, rise: added height per unit of raise(y); the bag frame already adds .5 */
export interface FlingNumbers { whirl:number[]; blown:number[]; limp:number[]; flail:number; stiff:number; rise:number }
/** Of boss 1, and the start for any other */
export const FLING:FlingNumbers={
  whirl:[-1.80,1.30,.30, 1.90,.40,.50],  // thrown out and up by the spin, unevenly
  blown:[-1.75,1.20,1.00, 1.65,-.05,1.20], // just launched: folded around the belly, arms trailing toward the player
  limp:[-2.15,1.50,.15, 2.30,.05,.25],   // far away: wide open
  flail:.32, stiff:18,
  rise:.65,
};
/* held: raise() keeps it above 0. w: turning speed. goal: the full turn it unwinds to. t: seconds whirled. air: seconds flying */
export function makeFling({wrecked,fling:FL}:Flesh):Layer&{raise(y:number,spin:number):void}{
let held=0,y=0,want=0,w=0,goal:number|null=null,t=0,air=0;
const arms=(a:number[],k:number,c:number)=>[0,1].map(i=>{const p=c*(i?14:17)+i*2.4,s=i?1:-1,j=i*3;
  return[a[j]+s*k*.5*Math.cos(p*.7),a[j+1]+k*Math.sin(p),a[j+2]+k*.8*Math.cos(p)]});
return{
  raise(h,spin){held=2;y=h;want=spin},
  reset(){held=y=want=w=t=air=0;goal=null},
  step(dt){
    const up=held>0&&!!held--,k=(s:number)=>1-Math.exp(-dt/s);
    wrecked.rise=lerp(wrecked.rise,up?y*FL.rise:0,k(.1));
    if(up){goal=null;w+=(want-w)*k(.05);wrecked.spin+=w*dt}
    else if(wrecked.spin){ // let go without breaking: never stays turned
      goal??=Math.round((wrecked.spin+w*.12)/6.2831853)*6.2831853;
      for(let n=Math.ceil(dt*240),h=dt/n;n--;){w+=((goal-wrecked.spin)*144-w*24)*h;wrecked.spin+=w*h}
      if(Math.abs(goal-wrecked.spin)<.01&&Math.abs(w)<.1){wrecked.spin=w=0;goal=null}}
    const launched=!!bag.fly&&bag.pos[2]<-.9;
    air=launched?air+dt:0;t=up?t+dt:0;
    wrecked.flare=launched?-.7+.12*Math.sin(air*31):lerp(wrecked.flare,up?clamp(Math.abs(w)/15,0,1):0,k(.08));
    if(launched){
      const limp=Math.min(ease(air,.2,.7),clamp((-bag.pos[2]/(bag.fly!.far||1)-2)/8,0,1)),a=FL.blown.map((v,i)=>lerp(v,FL.limp[i],limp)),[L,R]=arms(a,FL.flail,air);
      return{head:[.75-.3*limp+.2*Math.sin(air*13),.35*Math.sin(air*11)],L,R,stiff:FL.stiff};
    }
    if(!up)return null;
    const[L,R]=arms(FL.whirl,.16,t);
    return{turn:[0,-.10,.16*Math.sin(t*9)],head:[-.35,.45+.15*Math.sin(t*12)],L,R,stiff:16};
  },
}}
