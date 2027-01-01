// Hand seal time marks of Aqua Serpent. Pure code, also runs in a worker: only import from *.bake.ts files (or core/math.ts)
// @ts-nocheck
import {clamp,ease} from '../../core/num.bake.ts';
import {osHash} from '../orbital/hash.bake.ts';
export const AQ={SEQ:['rat','ox','tiger','hare','dragon','serpent','horse','ram','monkey','bird','dog','boar','bird','ram','tiger','monkey','horse','hare','dog','ox','serpent','bird','dragon','boar','tiger','ram','rat','horse','dragon','serpent'],at:[],mv:[], // order of the seals: all twelve zodiac animals then repeating faster, the second each seal closes, how long the transition to it takes
  FIRST:.50};
{let t=AQ.FIRST;const n=AQ.SEQ.length;for(let i=0;i<n;i++){const g=i?.056+.100*Math.pow(1-(i-1)/(n-2),1.6):.34;if(i)t+=g;AQ.at.push(t);AQ.mv.push(Math.min(.20,g*.66))}}
AQ.LAST=AQ.at[AQ.at.length-1];AQ.PART=AQ.LAST+.24; // the last seal is held for one beat then the hands separate
AQ.MASS=AQ.PART+.55;AQ.SHAPE=AQ.PART+1.05;AQ.EYES=AQ.PART+1.50;AQ.DIVE=AQ.PART+2.05;AQ.SINK=AQ.DIVE+.30; // water mass gathers, takes dragon shape, eyes light up, dives into the lake, touches the lake surface
AQ.RISE=AQ.SINK+.34;AQ.UP=AQ.RISE+1.42;AQ.ROAR=AQ.UP-.18;AQ.SLAM=AQ.UP+.72;AQ.REAR=AQ.SLAM+.12;AQ.GO=AQ.REAR+.30;AQ.PASS=AQ.GO+.58;AQ.GONEBY=AQ.PASS+.62;AQ.RUSH=AQ.GONEBY+.26;AQ.BY=AQ.RUSH+.20;AQ.HIT=AQ.BY+1.05; // ... then flies toward the viewer, head skims overhead, tail vanishes completely, one beat of silence, shoots in from behind, head passes the viewer, flies the whole way over the lake, stabs into the bag
AQ.BOOM=AQ.HIT+.44;AQ.GONE=AQ.HIT+.62;AQ.LATE=.70;AQ.OUT=AQ.HIT+3.88; // big water mass explodes, bag fully hidden, the K.O text slams later than usual, end
export const aqBack=t=>(3*ease(t,AQ.SINK,AQ.RISE+.50)+3*ease(t,AQ.GO,AQ.RUSH-.06))*(1-ease(t,AQ.HIT-.10,AQ.HIT+.16)); // how far the camera stands back from its usual place: once when the dragon rises so all of it fits, again while it flies at the viewer so it then has a long way to fly to the bag; rushes in at the stab
export const aqN=t=>{let i=0;while(i<AQ.at.length&&AQ.at[i]<=t)i++;return i}; // how many seals have closed
export const aqPow=t=>{const i=aqN(t),n=AQ.at.length,a=i?AQ.at[i-1]:0,b=i<n?AQ.at[i]:AQ.PART,k=(i+clamp((t-a)/(b-a),0,1))/(n+1);return t<AQ.PART?.80*Math.pow(clamp(k,0,1),1.5):Math.min(1,.80+.20*ease(t,AQ.PART,AQ.DIVE))}; // energy 0..1, rising with each seal
export const aqTick=t=>{const i=aqN(t);return i&&t<AQ.PART+.3?Math.exp(-(t-AQ.at[i-1])*26):0}; // just closed a seal: 1 then fades fast
export const aqH=osHash;
