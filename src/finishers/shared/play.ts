// @ts-nocheck
import {ac,firstMix,hall,hits,isFirst,live,takes} from '../../engine/audio.ts';
export function playTake(k,at,K,id){ // play from second at of the segment. K, id: which move's segment set. Returns fade() to cut off midway and lag(): how many seconds the sound is running ahead of the picture
  if(!live()||at>=K.LEN[k])return null;const b=[0,1].map(c=>takes(id+k+c)[0]),first=isFirst(),g=ac.createGain(),w=ac.createGain(),t=ac.currentTime+.003,v=K.GAIN[k]*(first?1.35:1);
  g.gain.setValueAtTime(at?.0001:v,t);if(at)g.gain.linearRampToValueAtTime(v,t+.02);w.gain.value=K.HALL[k];g.connect(first?firstMix:hits);if(!first){g.connect(w);w.connect(hall)}
  b.forEach((x,c)=>{const s=ac.createBufferSource(),p=ac.createStereoPanner?ac.createStereoPanner():ac.createGain();s.buffer=x;if(p.pan)p.pan.value=c?.95:-.95;s.connect(p);p.connect(g);s.start(t,at)});
  return{k,lag:f=>ac.currentTime-t+at-f,fade(d=.1){const n=ac.currentTime;g.gain.cancelScheduledValues(n);g.gain.setValueAtTime(v,n);g.gain.linearRampToValueAtTime(.0001,n+d)}};
}
