/* ───── Sounds of Aqua Serpent ─────
   Six segments baked at idle time, each with left and right channels, chained following the AQ marks: seals (hand seals, runs alongside the picture from second 0), gather (drawing water, gathering into a dragon, diving into the lake), rise (the big dragon rises, roars, lashes its body), pass (flies toward the viewer, rushes overhead then vanishes behind), rush (shoots in from behind), hit (stab lands, explosion, water falls then silence).
   Each seal's sound takes its time directly from AQ.at and AQ.mv so it matches every movement. Sound effects only, no music */
// @ts-nocheck
import {clamp} from '../../core/base.ts';
import {add,len,sub} from '../../core/math.ts';
import {EARS,laterSounds} from '../../engine/audio.ts';
import {playTake} from '../shared/play.ts';
import {adOn} from './dragon.ts';
import {aqSerpent} from './serpent.ts';
import {AQ} from './timing.bake.ts';
import {AQ_SND} from './sound.bake.ts';

/* Where the dragon head is relative to the ears while shooting in from behind: how close, which side, whether still behind or not. Computed here and passed in as a parameter, because the flight path (aqSerpent) is computed from game state, which the sound bake file cannot reach */
function aqRushPath(){const T=AQ.HIT-AQ.RUSH,N=48;return Array.from({length:N+1},(_,i)=>{const q=aqSerpent(AQ.RUSH+T*Math.min(.999,i/N)),p=sub(add(q.way?q.way(q.s):adOn(q.s),[0,0,0]),[0,0,5]),d=len(p);return{near:Math.max(1/(1+(d/2.6)**2),i/N>(AQ.BY-AQ.RUSH)/(AQ.HIT-AQ.RUSH)?.62:0),pan:clamp(p[0]/Math.max(d,.6)*1.3,-.9,.9),back:p[2]>0?1:0}})}
EARS.aqua=k=>k==='rush'?[k,aqRushPath()]:[k];
laterSounds('serpent',['seals','gather','rise','pass','rush','hit'].map(k=>'aqua:'+k),16);
export const aqCue=(k,at=0)=>{const c=playTake(k,at,AQ_SND,'aqua:');if(c)AQ.snd.push(c)},aqHush=d=>{for(const c of AQ.snd)c.fade(d);AQ.snd=[]};
