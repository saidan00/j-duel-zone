/* ───── A boss fight: sound. Impact sounds are baked in the worker; the music is drums layered by the hype meter, scheduled a few beats ahead so it does not depend on frames ───── */
import {clamp,rnd} from '../../../core/base.ts';
import {duel} from './state.ts';
import {ac,hall,hits,laterSounds,live,room,takes} from '../../../engine/audio.ts';
import {DU_LEN} from './sound.bake.ts';
import type {DuSound} from './sound.bake.ts';
import type {Song} from './types.ts';
/** Queue the shared sounds for the boss whose package was just loaded, once */
let queued=false;export const duSounds=(id:string)=>{if(!queued)(laterSounds as (id:string,l:string[],w?:number)=>void)(id,Object.keys(DU_LEN).map(k=>'duelsnd:'+k));queued=true};
const LIKE:Record<string,DuSound>={clink:'block',opened:'break',down:'break'}; // moments that only some bosses give a sound of their own
const clip=(k:string)=>takes(k.includes(':')?k:'duelsnd:'+(LIKE[k]??k))[0];
export function duPlay(k:string,gain=1,pan=0,rate=1){ // called inside if(live())
  k=duel.who.cue?.[k]??k;
  const s=(ac as unknown as AudioContext).createBufferSource(),g=(ac as unknown as AudioContext).createGain(),w=(ac as unknown as AudioContext).createGain(),big=/perfect|break|opened|down|roar|fall|boom|gong/.test(k);s.buffer=clip(k);s.playbackRate.value=rate;g.gain.value=gain*.85;w.gain.value=big?.22:.12;s.connect(g);
  if((ac as unknown as AudioContext).createStereoPanner){const p=(ac as unknown as AudioContext).createStereoPanner();p.pan.value=clamp(pan,-.8,.8);g.connect(p);p.connect(hits)}else g.connect(hits);g.connect(w);w.connect(big?hall:room);s.start();
}
/* Music, each step a sixteenth note. A boss may bring its own (song). Layer 0 sparse drums, layer 1 adds rim taps, layer 2 adds bass, layer 3 (high hype or phase two) driving, with a harsh chord */
const DU_SONG:{bus:GainNode|null;next:number;i:number;quiet:number;on?:boolean}={bus:null,next:0,i:0,quiet:0};
const PLAIN:Song={bpm:132,vol:.13,bass:[1,1,1.189,.891],drums:{
  low:{gain:1.1,on:['x.......x.......','x.....x.x.......','x.....x.x...x...','x..x..x.x..x..x.']},
  taiko:{gain:.85,on:['....x.......x...','....x.......x.x.','....x..x....x.x.','..x.x..xx.x.x.xx']},
  rim:{gain:.30,on:['................','..x...x...x...x.','x.xx..x.x.xx..x.','x.xxx.x.x.xxx.xx']},
  hat:{gain:.14,on:['................','................','x.x.x.x.x.x.x.x.','xxxxxxxxxxxxxxxx']},
  bass:{gain:.62,note:true,on:['................','................','x.x.x.x.x.x.x.x.','xxx.xxx.xxx.xxxx']},
  stab:{gain:.34,note:true,on:['................','................','................','x..x..........x.']}}};
const song=()=>duel.who.song??PLAIN,stepOf=()=>60/song().bpm/4;
export function duSong(){
  const M=DU_SONG,D=duel;if(!live()||document.hidden)return;const t=(ac as unknown as AudioContext).currentTime;
  if(!M.bus){M.bus=(ac as unknown as AudioContext).createGain();M.bus.gain.value=0;M.bus.connect(hits)}
  const hush=D.state==='finish'||D.state==='lose';
  if(!M.on){M.on=true;M.i=0;M.next=t+.05;M.bus.gain.cancelScheduledValues(t);M.bus.gain.setValueAtTime(song().vol,t)}
  if(M.next<t-.2)M.next=t+.03; // the tab was just hidden: skip the missed part
  while(M.next<t+.13){const k=M.i%16,bar=(M.i/16|0)%4,l=D.state==='stag'?3:D.hype>72||D.phase>1&&D.hype>35?3:D.hype>38||D.phase>1?2:D.hype>12||D.n>2?1:0;
    const hit=(id:string,g:number,r=1)=>{const s=(ac as unknown as AudioContext).createBufferSource(),a=(ac as unknown as AudioContext).createGain();s.buffer=clip(id);s.playbackRate.value=r;a.gain.value=g;s.connect(a);a.connect(M.bus!);s.start(M.next)};
    if(hush){if(k===0)hit('low',1.25,.8);else if(k===3)hit('low',.8,.8)} // only the heartbeat is left
    else{const{drums,bass}=song();for(const id in drums){const{on,gain,note}=drums[id]!;if(on[l]![k]==='x')hit(id,gain*(k%4?.82:1),note?bass[bar]:rnd(.98,1.02))}}
    M.i++;M.next+=stepOf()*(hush?1.15:1)}
}
export function duDuck(to:number,sec:number){const b=DU_SONG.bus;if(!b)return;const t=(ac as unknown as AudioContext).currentTime,g=b.gain;g.cancelScheduledValues(t);g.setValueAtTime(Math.max(.0001,song().vol*to),t);g.setValueAtTime(Math.max(.0001,song().vol*to),t+sec*.6);g.linearRampToValueAtTime(song().vol,t+sec)} // the music drops away, then rushes back
export function duSongStop(){const M=DU_SONG;M.on=false;if(M.bus&&ac){const t=(ac as unknown as AudioContext).currentTime;M.bus.gain.cancelScheduledValues(t);M.bus.gain.setTargetAtTime(0,t,.05)}}
