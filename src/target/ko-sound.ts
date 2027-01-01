/* ───── Sound of the K.O text slamming down, fighting game style: wind screeching in, then all at once a straight bass punch, clanging steel and bursting gas. Short, tight, no voice, no music ───── */
import {ac,firstMix,hall,hits,isFirst,laterSounds,live,takes} from '../engine/audio.ts';
export {KO_HIT} from './ko-sound.bake.ts';
laterSounds('',['ko:slam'],2);
export function koSlamSound(){
  if(!live())return;const s=(ac as unknown as AudioContext).createBufferSource(),g=(ac as unknown as AudioContext).createGain(),first=isFirst();s.buffer=takes('ko:slam')[0];g.gain.value=first?1.08:.84;s.connect(g);g.connect(first?firstMix:hits);
  if(!first){const w=(ac as unknown as AudioContext).createGain();w.gain.value=.16;g.connect(w);w.connect(hall)}s.start((ac as unknown as AudioContext).currentTime+.002);
}
