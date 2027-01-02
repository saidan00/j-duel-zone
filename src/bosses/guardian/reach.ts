/* ───── How the Guardian's blows reach the player ───── */
import {add,mix3} from '../../core/math.ts';
import {narrow} from './body.ts';
import {DU_AT} from '../shared/duel/state.ts';
/** at: where the hand is at the moment of contact, in the scene. With the shield the hand stays behind it, so that its edge (sweep) or its face (ram) meets the player's hand.
    via: the point the path bends through, as the rig has it, closer in on a narrow screen. A: where the hand started, T: where it lands */
export const reach={
  at:(k:string,s:number)=>k==='sweep'?[-.02,-.06,1.92]:k==='ram'?[-.05,-.10,1.86]:[s*(k==='grab'?.34:DU_AT[0]!),DU_AT[1]!+(k==='grab'?.06:0),DU_AT[2]!-(k==='grab'?.16:0)],
  via:(k:string,s:number,A:number[],T:number[])=>k==='grab'?[s*(narrow()?.72:1.45),.34,1.15]:k==='sweep'?[narrow()?-.72:-1.45,.20,1.05]:k==='hammer'?[s*.42,1.45,1.05]:add(mix3(A,T,.5),k==='ram'?[-.04,-.10,0]:[s*.30,.05,0]),
};
