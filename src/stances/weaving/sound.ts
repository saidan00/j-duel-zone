/* ───────── Sounds of the four Spirit Weaving spells ─────────
   Three sounds per spell: 0 hand sign, 1 launch, 2 hitting the bag. Modeled on how the real sounds arise: wind is a stream of air whistling past an edge, water is hundreds of bubbles rising and bursting,
   fire is a fluttering roar plus crackling embers, silk is a cord whipping through the air then biting into leather, with no ringing note. Baked into waveforms while idle, several variants per sound to avoid repetition */
// @ts-nocheck
import {clamp,rnd} from '../../core/base.ts';
import {ac,firstMix,hits,isFirst,laterSounds,live,room,takes} from '../../engine/audio.ts';
export {bubbles,crackle,flutter,hump,swell,wsAir,wsLen,wsMix,wsShape} from './air.bake.ts';
import {WS_MAKE} from './sound.bake.ts';

laterSounds('weaving',Object.keys(WS_MAKE).flatMap(k=>(k.endsWith('2')?[k,k,k]:[k,k]).map(k=>'weave:'+k)));
const WS_GAIN={wind:[.16,.31,.68],water:[.24,.34,.70],fire:[.32,.44,.78],wire:[.14,.32,.52]},wsLast={}; // loudness of the three sounds
export function wvSnd(kind,i,pan=0,p=1){ // p: strength, used only for the hit sound
  if(!live())return;const l=takes('weave:'+kind+i);let n=Math.random()*l.length|0;if(l.length>1&&n===wsLast[kind+i])n=(n+1)%l.length;wsLast[kind+i]=n;
  const first=isFirst(),s=ac.createBufferSource(),g=ac.createGain(),w=ac.createGain(),q=ac.createStereoPanner?ac.createStereoPanner():ac.createGain();s.buffer=l[n];s.playbackRate.value=rnd(.95,1.06)*(p>2?.86:1);
  g.gain.value=WS_GAIN[kind][i]*(i===2?clamp(.72+.26*p,.72,1.5):1)*(first?.6:1);w.gain.value=i===2?.30:.18;if(q.pan)q.pan.value=pan*.6;s.connect(g);g.connect(q);q.connect(first?firstMix:hits);if(!first){g.connect(w);w.connect(room)}s.start();
}

