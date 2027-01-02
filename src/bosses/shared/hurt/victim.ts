/* ───── A boss while a finisher plays ─────
   The rules and the guard pose are paused then (game.busy), so the body belongs to these layers: the boss's own first, then fling, crush and recoil, which work on every skeleton of ../rig.ts. Each hears every hit, runs every frame, and may ask for a pose; the first one that does wins. While none does it sways, waiting for the blow */
import {holdBag} from '../../../target/bag.ts';
import {makeSway} from '../sway.ts';
import {duel} from '../duel/state.ts';
import {makeCrush} from './crush.ts';
import {makeFling} from './fling.ts';
import {makeRecoil} from './recoil.ts';
import {fresh} from './state.ts';
import type {HitResolved} from '../../../combat/events.ts';
import type {Hold} from '../../../target/target.ts';
import type {makeRig,Pose14} from '../rig.ts';
import type {CrushNumbers} from './crush.ts';
import type {FlingNumbers} from './fling.ts';
import type {RecoilNumbers} from './recoil.ts';
import type {Wrecked} from './state.ts';
export interface Layer {
  take?(e:HitResolved):void;
  /** dt: scene time, slower in slow motion. stiff: spring stiffness, 9 when it just stands */
  step(dt:number):(Pose14&{stiff?:number})|null;
  /** A new round, or the fight begins again */
  reset():void;
}
/** What the layers move: the skeleton of that boss, and what its body.ts reads to draw */
export interface Flesh {
  rig:ReturnType<typeof makeRig>['rig']; kick:ReturnType<typeof makeRig>['kick']; set(p:Pose14):void;
  wrecked:Wrecked;
  stand:Required<Omit<Pose14,'root'>>; // braced, while nothing else happens to it
  sway:[number,number]; wave(s:number,b:number):number[]; // its sway, see makeSway: as in its guard, a little less, because the finisher has to hit it
  recoil:RecoilNumbers; crush:CrushNumbers; fling:FlingNumbers;
}
export function makeVictim(b:Flesh,own:(Layer&{wound?(w:{glow?:number;leak?:number}):void})|null=null){
let posed=false;
const {rig,wrecked}=b,sway=makeSway(...b.sway),crush=makeCrush(b),fling=makeFling(b),recoil=makeRecoil(b);
const layers:Layer[]=[...own?[own]:[],fling,crush,recoil];
return{
  take(e:HitResolved){for(const l of layers)l.take?.(e)},
  step(dt:number,raw:number){let pose:ReturnType<Layer['step']>=null;for(const l of layers){const p=l.step(dt);pose??=p}const up=duel.state==='fin'; // not while the next one drops in, in its guard
    if(pose||posed||up){rig.w=pose?.stiff??9;b.set(pose??b.stand)}posed=!!pose;if(up)sway.under(rig,dt,raw,!!pose,b.wave);else sway.reset()},
  reset(){posed=false;sway.reset();Object.assign(wrecked,fresh());for(const l of layers)l.reset()},
  /** The pendulum's own control, and what each call means for this body */
  hold(by:string):Hold{
    const h=holdBag(by,w=>own?.wound?.(w));let on=true;
    return{...h,
      still(k){h.still(k);if(on)recoil.calm(k.swing??1)},
      sway(t,f){h.sway(t,f);if(on)recoil.sway(t,f)},
      raise(y,spin){h.raise(y,spin);if(on)fling.raise(y,spin)},
      bend(z,v){h.bend(z,v);if(on)crush.bend(z,v)},
      release(){on=false;h.release()}};
  },
}}
