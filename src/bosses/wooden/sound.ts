/* ───── Trial fight: sound. Impact sounds are baked in the worker; the music is drums layered by the hype meter, scheduled a few beats ahead so it does not depend on frames ───── */
import {clamp,rnd} from '../../core/base.ts';
import {duel} from './state.ts';
import {ac,firstMix,hall,hits,isFirst,laterSounds,live,room,takes} from '../../engine/audio.ts';
import {DU_LEN} from './sound.bake.ts';
import type {DuSound} from './sound.bake.ts';
(laterSounds as (id:string,l:string[],w?:number)=>void)('duel',Object.keys(DU_LEN).map(k=>'duelsnd:'+k));
export function duPlay(k:DuSound,gain=1,pan=0,rate=1){ // called inside if(live())
  const s=(ac as unknown as AudioContext).createBufferSource(),g=(ac as unknown as AudioContext).createGain(),w=(ac as unknown as AudioContext).createGain(),out=isFirst()?firstMix:hits,big=/perfect|break|roar|fall/.test(k);s.buffer=takes('duelsnd:'+k)[0];s.playbackRate.value=rate;g.gain.value=gain*.85;w.gain.value=big?.22:.12;s.connect(g);
  if((ac as unknown as AudioContext).createStereoPanner){const p=(ac as unknown as AudioContext).createStereoPanner();p.pan.value=clamp(pan,-.8,.8);g.connect(p);p.connect(out)}else g.connect(out);g.connect(w);w.connect(big?hall:room);s.start();
}
/* Music: 132 beats per minute, each step a sixteenth note. Layer 0 sparse drums, layer 1 adds rim taps, layer 2 adds bass, layer 3 (high hype or phase two) driving, with a harsh chord */
const DU_VOL=.13,DU_SONG:{bus:GainNode|null;next:number;i:number;quiet:number;on?:boolean}={bus:null,next:0,i:0,quiet:0},DU_STEP=60/132/4;
const DU_PAT:Record<string,string[]>={low:['x.......x.......','x.....x.x.......','x.....x.x...x...','x..x..x.x..x..x.'],taiko:['....x.......x...','....x.......x.x.','....x..x....x.x.','..x.x..xx.x.x.xx'],rim:['................','..x...x...x...x.','x.xx..x.x.xx..x.','x.xxx.x.x.xxx.xx'],hat:['................','................','x.x.x.x.x.x.x.x.','xxxxxxxxxxxxxxxx'],bass:['................','................','x.x.x.x.x.x.x.x.','xxx.xxx.xxx.xxxx'],stab:['................','................','................','x..x..........x.']};
const DU_NOTE=[1,1,1.189,.891]; // one bass note per bar
export function duSong(){
  const M=DU_SONG,D=duel;if(!live()||document.hidden)return;const t=(ac as unknown as AudioContext).currentTime;
  if(!M.bus){M.bus=(ac as unknown as AudioContext).createGain();M.bus.gain.value=0;M.bus.connect(isFirst()?firstMix:hits)}
  const hush=D.state==='finish'||D.state==='lose';
  if(!M.on){M.on=true;M.i=0;M.next=t+.05;M.bus.gain.cancelScheduledValues(t);M.bus.gain.setValueAtTime(DU_VOL,t)}
  if(M.next<t-.2)M.next=t+.03; // the tab was just hidden: skip the missed part
  while(M.next<t+.13){const k=M.i%16,bar=(M.i/16|0)%4,l=D.state==='stag'?3:D.hype>72||D.phase>1&&D.hype>35?3:D.hype>38||D.phase>1?2:D.hype>12||D.n>2?1:0;
    const hit=(id:string,g:number,r=1)=>{const s=(ac as unknown as AudioContext).createBufferSource(),a=(ac as unknown as AudioContext).createGain();s.buffer=takes('duelsnd:'+id)[0];s.playbackRate.value=r;a.gain.value=g;s.connect(a);a.connect(M.bus!);s.start(M.next)};
    if(hush){if(k===0)hit('low',1.25,.8);else if(k===3)hit('low',.8,.8)} // only the heartbeat is left
    else{for(const id of['low','taiko','rim','hat','bass','stab'])if(DU_PAT[id][l][k]==='x')hit(id,({low:1.1,taiko:.85,rim:.30,hat:.14,bass:.62,stab:.34} as Record<string,number>)[id]*(k%4?.82:1),id==='bass'||id==='stab'?DU_NOTE[bar]:rnd(.98,1.02))}
    M.i++;M.next+=DU_STEP*(hush?1.15:1)}
}
export function duDuck(to:number,sec:number){const b=DU_SONG.bus;if(!b)return;const t=(ac as unknown as AudioContext).currentTime,g=b.gain;g.cancelScheduledValues(t);g.setValueAtTime(Math.max(.0001,DU_VOL*to),t);g.setValueAtTime(Math.max(.0001,DU_VOL*to),t+sec*.6);g.linearRampToValueAtTime(DU_VOL,t+sec)} // the music drops away, then rushes back
export function duSongStop(){const M=DU_SONG;M.on=false;if(M.bus&&ac){const t=(ac as unknown as AudioContext).currentTime;M.bus.gain.cancelScheduledValues(t);M.bus.gain.setTargetAtTime(0,t,.05)}}
