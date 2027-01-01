// Time marks and curves of the sphere, read by both picture and sound. Pure code, also runs in a worker: only import from *.bake.ts files (or core/math.ts)
// @ts-nocheck
import {clamp,ease,lerp} from '../../core/num.bake.ts';
import {norm} from '../../core/math.ts';
export const OS={IGN:.34,FULL:1.62,GO:2.84,HIT:2.95,OFF:4.10,GLINT:5.19,BOOM:5.49,OUT:3.05,LATE:.60,Y:.12,V:105,ACC:.30,D:norm([.040,.108,-1]), // sphere ignites, is full, hand pushes, touches the bag, chain snaps and bag flies off, flash at the horizon, explosion, all gone, the K.O text slams down later than usual; Y: hit point; V: bag speed when far, ACC: how long to reach that speed; D: strike direction
  PULSE:[.95,1.35,1.69,1.98,2.21,2.39,2.53,2.64,2.73],GRIND:[.30,.56,.78,.95,1.07],RINGS:[1.6,5.5,14,30,58]}; // PULSE: the sphere's throbbing beats, the sub-bass hits on exactly these beats; GRIND: while pinning, the sphere gathers force and grinds into the bag beat by beat, faster and faster (seconds since the hit); RINGS: where air rings are left along the flight path
const OS_TURN=(()=>{const a=[0];for(let i=0;i<1700;i++){const t=i/240,w=1.1+2.3*ease(t,OS.IGN,OS.FULL)+2.8*ease(t,OS.FULL,OS.GO)+1.6*ease(t,OS.HIT,OS.HIT+.1);a.push(a[i]+w/240)}return a})(); // how many turns the sphere has made, faster and faster. The swirling wind sound also reads this table, so picture and sound spin in time
export const osTurn=t=>{const x=clamp(t*240,0,OS_TURN.length-1.01),i=x|0;return lerp(OS_TURN[i],OS_TURN[i+1],x-i)};
export const osBeat=g=>{let v=0,s=g;for(const p of OS.GRIND)if(g>=p){v+=Math.exp(-(g-p)*11);s=g-p}return[Math.min(1.2,v),s]}; // while pinning: how strong the current grinding beat is, how long since the latest beat
export const osPower=t=>.08*ease(t,OS.IGN,OS.IGN+.2)+.52*ease(t,OS.IGN+.1,OS.FULL)+.40*ease(t,OS.FULL,OS.GO-.1); // 0 to 1
export const osRun=f=>f<=0?0:OS.V*(f-OS.ACC*(1-Math.exp(-f/OS.ACC))); // after the chain snaps: accelerates gradually instead of shooting off at once
