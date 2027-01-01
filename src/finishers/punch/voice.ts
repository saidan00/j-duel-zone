// @ts-nocheck
import {later} from '../../engine/bake.ts';
import {ac,bus,live,toBuf,unpack,up2x} from '../../engine/audio.ts';
/* Spoken line of Punch Seriously, embedded in the file */
export const voice={buf:null};
later('punch',()=>{voice.buf=toBuf(up2x(unpack(VOICE)))});
export function playVoice(){
  if(!live()||!voice.buf)return null;const s=ac.createBufferSource(),g=ac.createGain();s.buffer=voice.buf;s.connect(g);g.connect(bus());s.start(0);
  return{fade(t=.12){const n=ac.currentTime;g.gain.setValueAtTime(g.gain.value,n);g.gain.linearRampToValueAtTime(.0001,n+t);s.stop(n+t+.02)}};
}
const VOICE='@b64 voice-punch.adpcm@';
