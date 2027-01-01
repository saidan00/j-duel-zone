/* ───────── Âm thanh tổng hợp (không cần file) ───────── */
// @ts-nocheck
import {clamp,rnd} from '../core/base.ts';
import {opts} from '../ui/actions.ts';
import {BAKES,bgJobs,kept,later} from './bake.ts';
import {KINDS} from '../stances/stance.ts';
import {KIT_SR} from './sound.bake.ts';
import {unpack} from './sample.bake.ts';
export {KIT_SR,boom,decay,filt,finish,mixIn,noiseArr,pitch} from './sound.bake.ts';
export {PACK,unpack} from './sample.bake.ts';
import {MIXES} from './kit.bake.ts';
const ROOM={decay:.075,wet:1.5};
export let ac=null,master,firstMix,noise,hits,hall,room; // firstMix: đường tiếng của bộ âm thanh đầu tiên; hits: đường riêng cho tiếng đấm, không qua bộ nén; hall: phòng vang
export function audioOn(){
  if(!opts.sound)return;
  if(ac){if(ac.state!=='running')ac.resume().catch(()=>{});return}
  const C=window.AudioContext||window.webkitAudioContext;if(!C)return;ac=new C();
  const comp=ac.createDynamicsCompressor(),clip=ac.createWaveShaper(),curve=new Float32Array(4097);
  comp.threshold.value=-7;comp.ratio.value=3;comp.attack.value=.014;comp.release.value=.14; // để lọt cú chát đầu tiên rồi mới nén
  for(let i=0;i<4097;i++){const x=(i/2048-1)*2,m=Math.abs(x);curve[i]=Math.sign(x)*(m<.7?m:.7+.29*Math.tanh((m-.7)/.29))}clip.curve=curve; // gọt đỉnh mềm, không vỡ tiếng
  master=ac.createGain();master.gain.value=.95;master.connect(comp);const half=ac.createGain();half.gain.value=.5;comp.connect(half);half.connect(clip);clip.connect(ac.destination);
  const sr=ac.sampleRate;noise=ac.createBuffer(1,sr,sr);const d=noise.getChannelData(0);for(let i=0;i<sr;i++)d[i]=Math.random()*2-1;
  const ir=ac.createBuffer(2,sr*1.5|0,sr);for(let c=0;c<2;c++){const b=ir.getChannelData(c);let lp=0;
    for(let i=0;i<b.length;i++){const t=i/sr,k=.75-.5*Math.min(1,t/1.1),v=(Math.random()*2-1)*Math.exp(-t/.30)*(t<.018?0:1);lp+=(v-lp)*k;b[i]=lp*.5}
    for(const[t,g]of[[.021,.85],[.034,-.65],[.049,.55],[.071,-.45],[.097,.36],[.136,.27]])b[(t*(c?1.09:1)*sr)|0]+=g} // tiếng dội từ tường
  hall=ac.createConvolver();hall.buffer=ir;const g=ac.createGain();g.gain.value=2.8;hall.connect(g);g.connect(half);
  const rr=ac.createBuffer(2,sr*.6|0,sr);for(let c=0;c<2;c++){const b=rr.getChannelData(c);let l1=0,l2=0; // vang mờ, tiếng cao tắt trước, không có tiếng dội rời
    for(let i=0;i<b.length;i++){const t=i/sr,k=.22*Math.exp(-t/.16)+.035,v=(Math.random()*2-1)*Math.exp(-t/ROOM.decay)*Math.min(1,Math.max(0,(t-.006)/.012));l1+=(v-l1)*k;l2+=(l1-l2)*k;b[i]=l2}}
  room=ac.createConvolver();room.buffer=rr;const rg=ac.createGain();rg.gain.value=ROOM.wet;room.connect(rg);rg.connect(half);
  const amb=ac.createGain();amb.gain.value=.06;master.connect(amb);amb.connect(hall);
  hits=ac.createGain();hits.gain.value=1.5;hits.connect(half);
  const c1=ac.createDynamicsCompressor();c1.threshold.value=-14;c1.ratio.value=5;c1.attack.value=.002;c1.release.value=.12;c1.connect(ac.destination);
  const i1=ac.createBuffer(2,sr*.42|0,sr);for(let c=0;c<2;c++){const b=i1.getChannelData(c);for(let i=0;i<b.length;i++)b[i]=(Math.random()*2-1)*Math.pow(1-i/b.length,3.2)}
  firstMix=ac.createGain();firstMix.gain.value=.9;firstMix.connect(c1);const r1=ac.createConvolver(),g1=ac.createGain();r1.buffer=i1;g1.gain.value=.16;firstMix.connect(r1);r1.connect(g1);g1.connect(c1);
}
let cue=null; // khi đang thu một chuỗi tiếng vào kênh riêng để có thể tắt giữa chừng
export const isFirst=()=>opts.kit==='first',bus=()=>cue||(isFirst()?firstMix:master); // bộ âm thanh chọn trong Cài đặt
// Chạm màn hình: trình duyệt chỉ cho bật tiếng khi nhấc ngón tay, không phải lúc vừa chạm
for(const t of['touchend','pointerup','click'])addEventListener(t,audioOn,{capture:true,passive:true});
const env=(g,t,a,v,d)=>{g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(Math.max(v,.0002),t+a);g.gain.exponentialRampToValueAtTime(.0001,t+a+d)};
export function burst(type,f0,f1,q,vol,a,d,pan=0,delay=0){
  const t=ac.currentTime+delay,s=ac.createBufferSource(),f=ac.createBiquadFilter(),g=ac.createGain(),p=ac.createStereoPanner?ac.createStereoPanner():ac.createGain();
  s.buffer=noise;s.loop=true;f.type=type;f.Q.value=q;f.frequency.setValueAtTime(f0,t);f.frequency.exponentialRampToValueAtTime(f1,t+a+d);if(p.pan)p.pan.value=pan;
  env(g,t,a,vol,d);s.connect(f);f.connect(g);g.connect(p);p.connect(bus());s.start(t,Math.random()*.5,a+d+.05);
}
export const live=()=>opts.sound&&ac&&ac.state==='running';
/* Bộ tiếng đấm và tiếng nổ: tính sẵn thành sóng âm lúc rảnh, khi đấm chỉ việc phát nên không trễ */
const UP_FIR=Array.from({length:12},(_,j)=>{const t=j+.5;return Math.sin(Math.PI*t)/(Math.PI*t)*(.5+.5*Math.cos(Math.PI*t/12))}); // bộ lọc nội suy, để tiếng 22 kHz không bị rè khi phát
export const up2x=x=>{const n=x.length,y=new Float32Array(n*2);for(let i=0;i<n;i++){let s=0;for(let j=0;j<12;j++)s+=UP_FIR[j]*((x[i-j]||0)+(x[i+1+j]||0));y[2*i]=x[i];y[2*i+1]=s}return y};
export const toBuf=x=>{const b=new(window.OfflineAudioContext||window.webkitOfflineAudioContext)(1,1,KIT_SR).createBuffer(1,x.length,KIT_SR);b.getChannelData(0).set(x);return b}; // không cần chờ người chơi chạm
/* Mỗi bộ âm thanh dựng khi cần: mỗi tiếng ba bản khác nhau để đấm dồn không bị lặp */

const SND_KIT={raw:{},buf:{},queued:{},n:{}};
/* id là 'bộ:tên', bộ là tên đã khai ở bakes.ts. Gọi lại cùng id là thêm một bản khác.
   Tiếng tách hai tai (EARS): hàm dựng trả về cả cặp [trái, phải] vì hai tai dùng chung nhiều lớp; id không có đuôi 0 hay 1, cất ra thành 'bộ:tên0' và 'bộ:tên1'. EARS[bộ](tên): các tham số cho hàm dựng */
export const EARS={};
function makeSound(id,n=0){ // n: bản thứ mấy
  const[kit,k]=id.split(':'),R=SND_KIT.raw;
  if(EARS[kit]){if(!R[id+0])kept(kit,EARS[kit](k)).forEach((x,c)=>R[id+c]=[x]);return}
  const x=kept(kit,[k],n);(R[id]=R[id]||[]).push(x)}
export const laterSounds=(id,l,w)=>{for(const s of l){const n=SND_KIT.n[s]=(SND_KIT.n[s]??-1)+1;later(id,()=>{makeSound(s,n)},w,true)}}; // id: finisher hay thế cần tới, l: tên các tiếng, lặp lại tên là thêm một bản khác
export function queueKit(kit){if(BAKES[kit]&&!SND_KIT.queued[kit]){SND_KIT.queued[kit]=true;laterSounds('',[...Object.keys(MIXES).flatMap(k=>[k,k,k]),'blast'].map(k=>kit+':'+k))}bgJobs()}
export function takes(id){if(!SND_KIT.raw[id])makeSound(EARS[id.split(':')[0]]?id.slice(0,-1):id);const r=SND_KIT.raw[id],l=SND_KIT.buf[id]=SND_KIT.buf[id]||[];
  while(l.length<r.length){const a=r[l.length],b=ac.createBuffer(1,a.length,KIT_SR);b.getChannelData(0).set(a);l.push(b)}return l}
let lastPick=-1;
function playKit(k,gain,wet,rate=1,pan=0,delay=0){
  const l=takes(opts.kit+':'+k);let i=Math.random()*l.length|0;if(l.length>1&&i===lastPick)i=(i+1)%l.length;lastPick=i;
  const s=ac.createBufferSource(),g=ac.createGain(),w=ac.createGain(),t=ac.currentTime+delay;s.buffer=l[i];s.playbackRate.value=rate;g.gain.value=gain;w.gain.value=wet;s.connect(g);
  if(ac.createStereoPanner){const q=ac.createStereoPanner();q.pan.value=pan*.6;g.connect(q);q.connect(hits)}else g.connect(hits);g.connect(w);w.connect(k==='blast'?hall:room);s.start(t);
}
/* Bộ âm thanh đầu tiên: tiếng "bụp" nhẹ và gọn, tổng hợp ngay lúc đấm */
function firstHit(tone,p,pan){
  const t=ac.currentTime,o=ac.createOscillator(),g=ac.createGain(),k=tone*rnd(.93,1.07),v=clamp(.45+.3*p,.4,1.1);
  o.frequency.setValueAtTime(165*k,t);o.frequency.exponentialRampToValueAtTime(48*k,t+.11);env(g,t,.003,v,.17+.09*p);o.connect(g);g.connect(firstMix);o.start(t);o.stop(t+.7);
  burst('lowpass',1500*k,260,.7,.85*v,.002,.09,pan);burst('bandpass',2600*k,1300,.9,.42*v,.001,.03,pan);
}
function firstKO(){ // bụp trầm, vải rách, cát đổ
  const t=ac.currentTime,o=ac.createOscillator(),g=ac.createGain();
  o.frequency.setValueAtTime(150,t);o.frequency.exponentialRampToValueAtTime(24,t+.55);env(g,t,.003,1.7,.95);o.connect(g);g.connect(firstMix);o.start(t);o.stop(t+1.1);
  burst('highpass',2600,900,.6,1.2,.001,.06);burst('lowpass',900,70,.8,1.5,.002,.5);
  burst('lowpass',5200,180,.6,1.3,.002,.42);for(let i=0;i<7;i++)burst('bandpass',rnd(1400,3400),rnd(500,1100),1.6,.6,.004,rnd(.05,.12),rnd(-.6,.6),.03+i*rnd(.03,.05));
  burst('highpass',2600,5200,.4,.26,.18,1.5,0,.12);chainSound(1);
}
export function hitSound(kind,p,pan,tone1=KINDS[kind].tone,p1=p){if(!live())return;if(KINDS[kind].hit)KINDS[kind].hit(p,pan);else if(isFirst())firstHit(tone1,p1,pan);else playKit(kind,clamp(.36+.13*p,.36,.75),clamp(.16+.12*p,.2,.55),rnd(.95,1.06)*(p>2?.84:1),pan)}
export function tapSound(kind,pan){if(!live())return;if(isFirst())firstHit(KINDS[kind].tone,.3,pan);else playKit(kind,.30,.2,rnd(1.05,1.28),pan)} // tiếng đấm nhỏ cho loạt đấm dồn
export function cueSound(fn){const g=ac.createGain();g.connect(bus());cue=g;fn();cue=null;return{fade(t=.1){const n=ac.currentTime;g.gain.setValueAtTime(1,n);g.gain.linearRampToValueAtTime(.0001,n+t)}}}
export function koSound(wait=.15){if(!live())return;if(isFirst())firstKO();else{playKit('blast',1.15,.62,1,0,wait);chainSound(1)}} // cú đấm chát trước, hình khựng một nhịp (wait giây) rồi bao mới nổ
export const tone=(type,f0,f1,a,v,d)=>{const t=ac.currentTime,o=ac.createOscillator(),g=ac.createGain();o.type=type;o.frequency.setValueAtTime(f0,t);o.frequency.exponentialRampToValueAtTime(f1,t+a+d);env(g,t,a,v,d);o.connect(g);g.connect(bus());o.start(t);o.stop(t+a+d+.05)};
/* Câu thoại của Punch Seriously, nhúng sẵn trong file */
export const voice={buf:null};
later('punch',()=>{voice.buf=toBuf(up2x(unpack(VOICE)))});
export function playVoice(){
  if(!live()||!voice.buf)return null;const s=ac.createBufferSource(),g=ac.createGain();s.buffer=voice.buf;s.connect(g);g.connect(bus());s.start(0);
  return{fade(t=.12){const n=ac.currentTime;g.gain.setValueAtTime(g.gain.value,n);g.gain.linearRampToValueAtTime(.0001,n+t);s.stop(n+t+.02)}};
}
const VOICE='@b64 voice-punch.adpcm@';
export const windSound=()=>{if(live())burst('bandpass',220,760,1.4,.30,.2,.06,.3)},strikeSound=()=>{if(live())burst('bandpass',900,3600,1,.7,.02,.06,.2)};
export function whoosh(tone,s,p){if(live())if(isFirst())burst('bandpass',380*tone,1500*tone,1.3,.13+.05*p,.05,.08,s*.4);else burst('bandpass',650*tone,4300*tone,1.8,.30+.08*p,.05,.05,s*.4)}
export function landSound(){chainSound(1);hitSound('body',1.2,0,.6,.7)} // bao mới rơi xuống, xích căng lại
export function chainSound(v){if(!live())return;for(let i=0,n=3+Math.round(v*4);i<n;i++)burst('bandpass',rnd(3200,6800),rnd(2800,5200),16,.55*v,.001,rnd(.04,.12),rnd(-.3,.3),i*rnd(.018,.045))}

