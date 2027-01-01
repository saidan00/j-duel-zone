// Embedded punch sounds, already decompressed. Pure code, also runs in the worker: imports only from *.bake.ts files (or core/math.ts)
// @ts-nocheck
import {clamp} from '../core/num.bake.ts';
/* The Refined style kit: mixed from three punch sounds on Pixabay (Pixabay Content License), trimmed, pitch shifted and with some of the sub-bass filtered out.
   a: "Punch" by soraatwod, b: "Hard Punch SFX" by DRAGON-STUDIO, c: "Power Punch" by Universfield */
const PACK_SRC={
  a:'@b64 hit-a.adpcm@',
  b:'@b64 hit-b.adpcm@',
  c:'@b64 hit-c.adpcm@'
};
/* The embedded sounds are ADPCM compressed (4 bits per sample) and the game decompresses them itself. Do not use AAC/MP3 with decodeAudioData:
   some machines running Edge lack the AAC decoder, so the sound is silent. Step size: 7·1.1^i, low nibble first */
const STEP=Array.from({length:89},(_,i)=>Math.round(7*Math.pow(1.1,i))),STEP_ADJ=[-1,-1,-1,-1,2,4,6,8];
export function unpack(b64){
  const b=atob(b64),x=new Float32Array(b.length*2);let p=0,i=0;
  for(let k=0;k<x.length;k++){const c=b.charCodeAt(k>>1)>>(k&1?4:0)&15,m=c&7;p=clamp(p+(c&8?-1:1)*STEP[i]*(m+.5)/4,-32768,32767);i=clamp(i+STEP_ADJ[m],0,88);x[k]=p/32768}return x;
}
export const PACK={};for(const k in PACK_SRC)PACK[k]=unpack(PACK_SRC[k]);
