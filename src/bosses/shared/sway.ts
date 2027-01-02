/* ───── A living boss never stands still ─────
   The slow sway of its body, as two waves to add to whatever pose it is in: waiting, braced for a finisher, or beaten. It goes on through a finisher and freezes where it is with the blow that decides it ('last-blow').
   It runs on real time. Nearly every finisher slows the scene to a third or less, and a sway slowed with it looks like a statue */
import {battle} from '../../scenes/battle.ts';
import {game as shared} from '../../scenes/game.ts';
const game=shared as unknown as {busy:boolean;stop:number};
/** side, breath: how fast each wave runs, radians a second */
export function makeSway(side:number,breath:number){
  let t=0,dead=false;battle.on('last-blow',()=>{dead=true});
  return{
    /** Returns the time step for the springs of the pose, which would be too slow for the sway in slow motion. s, b: the two waves, -1 to 1 */
    step(dt:number,raw:number){if(!game.busy)dead=false; // the next one stands there
      const own=game.busy&&!(game.stop>0)?Math.min(raw,.05):dt;if(!dead)t+=own; // a hit stop still holds everything
      return{own,s:Math.sin(t*side),b:Math.sin(t*breath)}},
    reset(){t=0;dead=false},
  };
}
