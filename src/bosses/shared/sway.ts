/* ───── A living boss never stands still ─────
   The slow sway of its body, as two waves to add to whatever pose it is in: waiting, braced for a finisher, or beaten. It goes on through a finisher and freezes where it is with the blow that decides it ('last-blow').
   It runs on real time. Nearly every finisher slows the scene to a third or less, and a sway slowed with it looks like a statue */
import {lerp} from '../../core/base.ts';
import {battle} from '../../scenes/battle.ts';
import {game as shared} from '../../scenes/game.ts';
const game=shared as unknown as {busy:boolean;stop:number};
/** side, breath: how fast each wave runs, radians a second */
export function makeSway(side:number,breath:number){
  let t=0,dead=false,k=0,was:number[]=[];battle.on('last-blow',()=>{dead=true});
  const step=(dt:number,raw:number)=>{if(!game.busy)dead=false; // the next one stands there
    const own=game.busy&&!(game.stop>0)?Math.min(raw,.05):dt;if(!dead)t+=own; // a hit stop still holds everything
    return{own,s:Math.sin(t*side),b:Math.sin(t*breath)}};
  return{
    /** Returns the time step for the springs of the pose, which would be too slow for the sway in slow motion. s, b: the two waves, -1 to 1 */
    step,
    /** For a body with reactions of its own. Lays the sway on the body itself, past the springs, so the reactions keep their timing and their slow motion. Call it every frame right after the pose was set.
        reacting: a reaction has the body, the sway makes room and comes back when it is over. wave: how far each number of the pose goes. After the last blow the body stays exactly where it was hit: a hand may be stuck in it */
    under(rig:{x:number[];to:number[]},dt:number,raw:number,reacting:boolean,wave:(s:number,b:number)=>number[]){
      const{own,s,b}=step(dt,raw);if(!dead)k=lerp(k,reacting?0:1,1-Math.exp(-own*(reacting?10:2.5)));
      const now=wave(s,b).map(v=>v*k);now.forEach((v,i)=>{rig.x[i]+=v-(was[i]??0);rig.to[i]+=v});was=now},
    reset(){t=k=0;dead=false;was=[]},
  };
}
