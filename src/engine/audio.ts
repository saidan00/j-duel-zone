/* ───────── Synthesized audio (no files needed) ───────── */
// @ts-nocheck
import {clamp,rnd} from '../core/base.ts';
import {opts} from '../ui/actions.ts';
import {NOT_YET,bgJobs,kept,later} from './bake.ts';
import {KINDS} from '../stances/stance.ts';
import {KIT_SR} from './sound.bake.ts';
import {unpack} from './sample.bake.ts';
export {KIT_SR,boom,decay,filt,finish,mixIn,noiseArr,pitch} from './sound.bake.ts';
export {PACK,unpack} from './sample.bake.ts';
import {MIXES} from './kit.bake.ts';
const ROOM={decay:.075,wet:1.5};
let out=null; // the last volume before the speakers
export let ac=null,master,noise,hits,hall,room; // hits: a separate path for punch sounds that skips the compressor; hall: reverb room
export function audioOn(){
  if(!opts.sound)return;
  if(ac){if(ac.state!=='running')ac.resume().catch(()=>{});return}
  const C=window.AudioContext||window.webkitAudioContext;if(!C)return;ac=new C();
  const comp=ac.createDynamicsCompressor(),clip=ac.createWaveShaper(),curve=new Float32Array(4097);
  comp.threshold.value=-7;comp.ratio.value=3;comp.attack.value=.014;comp.release.value=.14; // let the first sharp hit through before compressing
  for(let i=0;i<4097;i++){const x=(i/2048-1)*2,m=Math.abs(x);curve[i]=Math.sign(x)*(m<.7?m:.7+.29*Math.tanh((m-.7)/.29))}clip.curve=curve; // soft peak clipping, no distortion
  master=ac.createGain();master.gain.value=.95;master.connect(comp);const half=out=ac.createGain();half.gain.value=.5;comp.connect(half);half.connect(clip);clip.connect(ac.destination);
  const sr=ac.sampleRate;noise=ac.createBuffer(1,sr,sr);const d=noise.getChannelData(0);for(let i=0;i<sr;i++)d[i]=Math.random()*2-1;
  const ir=ac.createBuffer(2,sr*1.5|0,sr);for(let c=0;c<2;c++){const b=ir.getChannelData(c);let lp=0;
    for(let i=0;i<b.length;i++){const t=i/sr,k=.75-.5*Math.min(1,t/1.1),v=(Math.random()*2-1)*Math.exp(-t/.30)*(t<.018?0:1);lp+=(v-lp)*k;b[i]=lp*.5}
    for(const[t,g]of[[.021,.85],[.034,-.65],[.049,.55],[.071,-.45],[.097,.36],[.136,.27]])b[(t*(c?1.09:1)*sr)|0]+=g} // echoes off the walls
  hall=ac.createConvolver();hall.buffer=ir;const g=ac.createGain();g.gain.value=2.8;hall.connect(g);g.connect(half);
  const rr=ac.createBuffer(2,sr*.6|0,sr);for(let c=0;c<2;c++){const b=rr.getChannelData(c);let l1=0,l2=0; // diffuse reverb, high frequencies die first, no discrete echoes
    for(let i=0;i<b.length;i++){const t=i/sr,k=.22*Math.exp(-t/.16)+.035,v=(Math.random()*2-1)*Math.exp(-t/ROOM.decay)*Math.min(1,Math.max(0,(t-.006)/.012));l1+=(v-l1)*k;l2+=(l1-l2)*k;b[i]=l2}}
  room=ac.createConvolver();room.buffer=rr;const rg=ac.createGain();rg.gain.value=ROOM.wet;room.connect(rg);rg.connect(half);
  const amb=ac.createGain();amb.gain.value=.06;master.connect(amb);amb.connect(hall);
  hits=ac.createGain();hits.gain.value=1.5;hits.connect(half);
}
let cue=null; // while recording a sound sequence into its own channel so it can be cut off midway
export const bus=()=>cue||master;
// Touch screens: the browser only allows sound to start when the finger is lifted, not at the moment of touch
for(const t of['touchend','pointerup','click'])addEventListener(t,audioOn,{capture:true,passive:true});
const env=(g,t,a,v,d)=>{g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(Math.max(v,.0002),t+a);g.gain.exponentialRampToValueAtTime(.0001,t+a+d)};
export function burst(type,f0,f1,q,vol,a,d,pan=0,delay=0){
  const t=ac.currentTime+delay,s=ac.createBufferSource(),f=ac.createBiquadFilter(),g=ac.createGain(),p=ac.createStereoPanner?ac.createStereoPanner():ac.createGain();
  s.buffer=noise;s.loop=true;f.type=type;f.Q.value=q;f.frequency.setValueAtTime(f0,t);f.frequency.exponentialRampToValueAtTime(f1,t+a+d);if(p.pan)p.pan.value=pan;
  env(g,t,a,vol,d);s.connect(f);f.connect(g);g.connect(p);p.connect(bus());s.start(t,Math.random()*.5,a+d+.05);
}
/** Silence everything at once, or let sound back in once what was cut off has died away */
export const mute=on=>{if(!out)return;const n=ac.currentTime;out.gain.cancelScheduledValues(n);out.gain.setTargetAtTime(on?0:.5,on?n:n+.8,on?.03:.2)};
export const live=()=>opts.sound&&ac&&ac.state==='running';
/* Punch and explosion sounds: computed into waveforms ahead of time while idle, so a punch only has to play them and there is no delay */
const UP_FIR=Array.from({length:12},(_,j)=>{const t=j+.5;return Math.sin(Math.PI*t)/(Math.PI*t)*(.5+.5*Math.cos(Math.PI*t/12))}); // interpolation filter, so 22 kHz sound does not crackle when played
export const up2x=x=>{const n=x.length,y=new Float32Array(n*2);for(let i=0;i<n;i++){let s=0;for(let j=0;j<12;j++)s+=UP_FIR[j]*((x[i-j]||0)+(x[i+1+j]||0));y[2*i]=x[i];y[2*i+1]=s}return y};
export const toBuf=x=>{const b=new(window.OfflineAudioContext||window.webkitOfflineAudioContext)(1,1,KIT_SR).createBuffer(1,x.length,KIT_SR);b.getChannelData(0).set(x);return b}; // no need to wait for the player to touch
/* Three variants per punch sound so rapid punches do not repeat */

const SND_KIT={raw:{},buf:{},n:{}};
/* id is 'kit:name', kit is a name declared in bakes.ts. Calling again with the same id adds another variant.
   Sounds split between the two ears (EARS): the bake function returns the pair [left, right] because both ears share many layers; the id has no 0 or 1 suffix, and they are stored as 'kit:name0' and 'kit:name1'. EARS[kit](name): the arguments for the bake function */
export const EARS={};
function makeSound(id,n=0){ // n: which variant
  const[kit,k]=id.split(':'),R=SND_KIT.raw;
  if(EARS[kit]){if(!R[id+0])kept(kit,EARS[kit](k)).forEach((x,c)=>R[id+c]=[x]);return}
  const x=kept(kit,[k],n);(R[id]=R[id]||[]).push(x)}
export const laterSounds=(id,l,w)=>{for(const s of l){const n=SND_KIT.n[s]=(SND_KIT.n[s]??-1)+1;later(id,()=>{makeSound(s,n)},w,true)}}; // id: the finisher or stance that needs them, l: sound names, repeating a name adds another variant
export function queueKit(){laterSounds('',[...Object.keys(MIXES).flatMap(k=>[k,k,k]),'blast'].map(k=>'refined:'+k));bgJobs()} // the punch and explosion sounds, called once at load
let hush=null; // not baked yet and the bake code has not arrived either (pressed Play and punched right away): stay silent, better than freezing
export function takes(id){if(!SND_KIT.raw[id])try{makeSound(EARS[id.split(':')[0]]?id.slice(0,-1):id)}catch(e){if(e!==NOT_YET)throw e;return[hush||=ac.createBuffer(1,1,KIT_SR)]}const r=SND_KIT.raw[id],l=SND_KIT.buf[id]=SND_KIT.buf[id]||[];
  while(l.length<r.length){const a=r[l.length],b=ac.createBuffer(1,a.length,KIT_SR);b.getChannelData(0).set(a);l.push(b)}return l}
let lastPick=-1;
function playKit(k,gain,wet,rate=1,pan=0,delay=0){
  const l=takes('refined:'+k);let i=Math.random()*l.length|0;if(l.length>1&&i===lastPick)i=(i+1)%l.length;lastPick=i;
  const s=ac.createBufferSource(),g=ac.createGain(),w=ac.createGain(),t=ac.currentTime+delay;s.buffer=l[i];s.playbackRate.value=rate;g.gain.value=gain;w.gain.value=wet;s.connect(g);
  if(ac.createStereoPanner){const q=ac.createStereoPanner();q.pan.value=pan*.6;g.connect(q);q.connect(hits)}else g.connect(hits);g.connect(w);w.connect(k==='blast'?hall:room);s.start(t);
}
export function hitSound(kind,p,pan){if(!live())return;if(KINDS[kind].hit)KINDS[kind].hit(p,pan);else playKit(kind,clamp(.36+.13*p,.36,.75),clamp(.16+.12*p,.2,.55),rnd(.95,1.06)*(p>2?.84:1),pan)}
export function tapSound(kind,pan){if(live())playKit(kind,.30,.2,rnd(1.05,1.28),pan)} // small punch sound for rapid punch bursts
export function cueSound(fn){const g=ac.createGain();g.connect(bus());cue=g;fn();cue=null;return{fade(t=.1){const n=ac.currentTime;g.gain.setValueAtTime(1,n);g.gain.linearRampToValueAtTime(.0001,n+t)}}}
export function koSound(wait=.15){if(!live())return;playKit('blast',1.15,.62,1,0,wait);chainSound(1)} // the sharp punch first, the frame holds for one beat (wait seconds), then the bag explodes
export const tone=(type,f0,f1,a,v,d)=>{const t=ac.currentTime,o=ac.createOscillator(),g=ac.createGain();o.type=type;o.frequency.setValueAtTime(f0,t);o.frequency.exponentialRampToValueAtTime(f1,t+a+d);env(g,t,a,v,d);o.connect(g);g.connect(bus());o.start(t);o.stop(t+a+d+.05)};
export const windSound=()=>{if(live())burst('bandpass',220,760,1.4,.30,.2,.06,.3)},strikeSound=()=>{if(live())burst('bandpass',900,3600,1,.7,.02,.06,.2)};
export function whoosh(tone,s,p){if(live())burst('bandpass',650*tone,4300*tone,1.8,.30+.08*p,.05,.05,s*.4)}
export function landSound(){chainSound(1);hitSound('body',1.2,0)} // the new bag drops in, the chain snaps taut
export function chainSound(v){if(!live())return;for(let i=0,n=3+Math.round(v*4);i<n;i++)burst('bandpass',rnd(3200,6800),rnd(2800,5200),16,.55*v,.001,rnd(.04,.12),rnd(-.3,.3),i*rnd(.018,.045))}
export function flareSound(){if(!live())return;tone('sine',2350,2330,.004,.20,.42);tone('sine',3530,3500,.004,.12,.34)} // eyes flash
