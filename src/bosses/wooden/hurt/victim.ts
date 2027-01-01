/* ───── The boss while a finisher plays ─────
   The rules and the guard pose are paused then (game.busy), so the body belongs to these four layers. Each hears every hit, runs every frame, and may ask for a pose; the first one that does wins */
import {holdBag} from '../../../target/bag.ts';
import {DU_STAND,duRig,duSet} from '../body.ts';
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
const layers:Layer[]=[pierce,fling,crush,recoil];
export const victim={
  take(e:HitResolved){for(const l of layers)l.take?.(e)},
  step(dt:number){let pose:ReturnType<Layer['step']>=null;for(const l of layers){const p=l.step(dt);pose??=p}if(pose||posed){duRig.w=pose?.stiff??9;duSet(pose??DU_STAND)}posed=!!pose},
  reset(){posed=false;Object.assign(wrecked,fresh());for(const l of layers)l.reset()},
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
