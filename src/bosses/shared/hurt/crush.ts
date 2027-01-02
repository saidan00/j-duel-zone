/* Squeezed: dented, wrung and folded around the hit. Two sources: the finisher's own crush() numbers, or, for a move that only folds the body through bend(), a crater made here where the last hit landed */
import {clamp,lerp} from '../../../core/base.ts';
import {m3tv,norm,sub} from '../../../core/math.ts';
import {fin} from '../../../finishers/finisher.ts';
import {bag} from '../../../target/bag.ts';
import {duel} from '../duel/state.ts';
import type {DrawHooks} from '../../../target/types.ts';
import type {Pose14} from '../rig.ts';
import type {Squeeze} from '../crush.ts';
import type {Flesh,Layer} from './victim.ts';
/* How the finisher's numbers, made for the bag, are scaled to this body. FOLD: radians of fold per unit of bend() */
/** swirl: how many radians the surface winds up around the hit. air: doubled over, arms out, the breath knocked out of it */
export interface CrushNumbers { swirl:number; L:number[]; R:number[] }
const DENT=.95,WIDE=1.35,FOLD=1.7,WIND=.45,GONE=-.9,DOUBLED=.85; // WIND: seconds the swirl takes to build up; GONE: the body is launched once it is this far back
const SNAP=[[6,.3],[8,-.2],[10,.25],[11,.2],[13,.25]];
const CHEST=[0,.16,.42],INTO=[0,0,-1];
export function makeCrush({rig,kick,wrecked,crush:{swirl:SWIRL,L,R}}:Flesh):Layer&{bend(z:number|null,v?:number):void}{
let at=CHEST,dir=INTO,z=0,zv=0,crater=0,hold=0,clock=0,held=0,sw=0,sv=0,on=false;
const v=new Float32Array(16),out:Squeeze={v,swirl:0};
const pinned=()=>bag.pos[2]>GONE,away=()=>!!bag.fly&&!pinned(); // away: flying off, doubled over
/* Called while drawing. F: the finisher playing */
wrecked.squeeze=(F:DrawHooks):Squeeze|null=>{
  const c=F.crush&&F.crush();
  if(c){v.set(c.v);v[3]*=DENT;v[7]*=WIDE;v[8]*=.9;v[10]*=.8}
  else if(crater>.004||Math.abs(z)>.004||away())v.set([...at,crater,...dir,.55,away()?Math.max(DOUBLED,-z*FOLD):-z*FOLD,clock*4,.09*Math.exp(-clock/.15),clamp(crater*3,0,1),0,0,0,2.4]);
  else return null;
  out.swirl=sw;return out;
}
return{
  take(e){const p=m3tv(bag.M,sub(e.at,bag.pos));at=[clamp(p[0],-.25,.25),clamp(p[1],-.3,.6),.42];dir=norm(m3tv(bag.M,e.dir))},
  bend(to,speed){if(to!=null){z=to;if(to<-.05){crater=.42;hold=.16;clock=0}}if(speed!=null)zv=speed},
  reset(){at=CHEST;dir=INTO;z=zv=crater=hold=clock=held=sw=sv=0;on=false},
  step(dt){
    for(let n=Math.ceil(dt*240),h=dt/n;n-->0;){zv+=(-520*z-11*zv)*h;z+=zv*h} // the same spring as the bag's bend
    if((hold-=dt)<=0)crater*=Math.exp(-dt/.3);clock+=dt;
    const c=(fin.cur as DrawHooks|null)?.crush?.(),D=c?c.v[3]*DENT:crater,press=pinned()?clamp((D-.08)/.25,0,1):0;
    if(press>0&&c){held+=dt;const to=SWIRL*(1-.7*Math.exp(-held/WIND)),k=1-Math.exp(-dt*30),was=sw;sw=lerp(sw,to,k);sv=dt>0?Math.min(0,(sw-was)/dt):0}
    else{held=0;for(let n=Math.ceil(dt*240),h=dt/n;n-->0;){sv+=(-300*sw-14*sv)*h;sw+=sv*h}} // lets go: unwinds fast and swings a little past
    if(press<=0){if(D<.04)on=false;return null}
    if(!on){on=true;duel.white=Math.max(duel.white,.55);kick(6,7,0);kick(8,-4,0,11);kick(11,4,0,11);
      for(const[i,k]of SNAP)rig.x[i]+=k} // first contact: the air is punched out of it. SNAP moves it at once, the picture may freeze on this frame
    duel.crack=Math.max(duel.crack,.6+.7*press);
    const t=clock*47,j=.035*press,w=Math.sin(t)*j,u=Math.sin(t*1.31+2)*j;
    const pose:Pose14&{stiff:number}={turn:[w*.5,.08,u*.6],head:[.62+u*2,w*2],L:[L[0]+w,L[1]+u,L[2]],R:[R[0]+u,R[1]+w,R[2]],stiff:16};
    return pose;
  },
}}
