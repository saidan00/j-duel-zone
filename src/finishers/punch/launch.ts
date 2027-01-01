/* ───── Sound of the bag punched away in Punch Seriously: a deep compressed-air blast, wind shrieking past, then the whole bag whipping past the ear and dropping in pitch as it speeds off ─────
   Baked into a waveform at idle time, using only filtered noise and one sub-bass beat, with no musical notes so it does not sound like a laser gun. Left and right channels follow each other in one array */
// @ts-nocheck
import {ac,firstMix,hall,hits,isFirst,laterSounds,live,takes} from '../../engine/audio.ts';
import {SPL} from './launch.bake.ts';
export {SPL} from './launch.bake.ts';
laterSounds('punch',['launch:go'],4);
export function spLaunch(){ // returns fade() to cut it off midway. Goes straight to the punch sound output, bypassing the compressor, so the blast is not flattened
  if(!live())return null;const b=takes('launch:go')[0],first=isFirst(),g=ac.createGain(),w=ac.createGain(),t=ac.currentTime+.003,v=first?1.3:.92;g.gain.value=v;w.gain.value=.20;g.connect(first?firstMix:hits);if(!first){g.connect(w);w.connect(hall)}
  for(const c of[0,1]){const s=ac.createBufferSource(),p=ac.createStereoPanner?ac.createStereoPanner():ac.createGain();s.buffer=b;if(p.pan)p.pan.value=c?.9:-.9;s.connect(p);p.connect(g);s.start(t,c*SPL.LEN,SPL.LEN)}
  return{fade(d=.1){const n=ac.currentTime;g.gain.setValueAtTime(v,n);g.gain.linearRampToValueAtTime(.0001,n+d)}};
}
