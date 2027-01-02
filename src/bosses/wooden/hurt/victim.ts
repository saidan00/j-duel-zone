/* ───── The boss while a finisher plays ─────
   The rules and the guard pose are paused then (game.busy), so the body belongs to these four layers. Each hears every hit, runs every frame, and may ask for a pose; the first one that does wins. While none does it sways, waiting for the blow */
import {holdBag} from '../../../target/bag.ts';
import {DU_STAND,duRig,duSet} from '../body.ts';
import {makeSway} from '../../shared/sway.ts';
import {duel} from '../../shared/duel/state.ts';
import {crush} from './crush.ts';
import {fling} from './fling.ts';
import {pierce} from './pierce.ts';
import {recoil} from './recoil.ts';
import {fresh,wrecked} from './state.ts';
import type {HitResolved} from '../../../combat/events.ts';
import type {Hold} from '../../../target/target.ts';
import type {Pose14} from '../body.ts';
export interface Layer {
  take?(e:HitResolved):void;
  /** dt: scene time, slower in slow motion. stiff: spring stiffness, 9 when it just stands */
  step(dt:number):(Pose14&{stiff?:number})|null;
  /** A new round, or the fight begins again */
  reset():void;
}
let posed=false;
const sway=makeSway(1.3,3.1),wave=(s:number,b:number)=>[s*.05,b*.014,0, s*.07,b*.010,-s*.02, 0,-s*.06, 0,b*.016,0, 0,-b*.016,0]; // as in its guard, a little less: the finisher has to hit it
const layers:Layer[]=[pierce,fling,crush,recoil];
export const victim={
  take(e:HitResolved){for(const l of layers)l.take?.(e)},
  step(dt:number,raw:number){let pose:ReturnType<Layer['step']>=null;for(const l of layers){const p=l.step(dt);pose??=p}const up=duel.state==='fin'; // not while the next one drops in, in its guard
    if(pose||posed||up){duRig.w=pose?.stiff??9;duSet(pose??DU_STAND)}posed=!!pose;if(up)sway.under(duRig,dt,raw,!!pose,wave);else sway.reset()},
  reset(){posed=false;sway.reset();Object.assign(wrecked,fresh());for(const l of layers)l.reset()},
  slump(){pierce.slump();return .42},
  /** The pendulum's own control, and what each call means for this body */
  hold(by:string):Hold{
    const h=holdBag(by,w=>pierce.wound(w));let on=true;
    return{...h,
      still(k){h.still(k);if(on)recoil.calm(k.swing??1)},
      sway(t,f){h.sway(t,f);if(on)recoil.sway(t,f)},
      raise(y,spin){h.raise(y,spin);if(on)fling.raise(y,spin)},
      bend(z,v){h.bend(z,v);if(on)crush.bend(z,v)},
      release(){on=false;h.release()}};
  },
};
