/* ───── Đấu thử: tiếng. Tiếng va dựng sẵn ở luồng phụ; nhạc là trống dồn lớp theo thanh hype, xếp lịch trước vài nhịp nên không phụ thuộc khung hình ───── */
// @ts-nocheck
import {clamp,rnd} from '../../core/base.ts';
import {baker} from '../../engine/bake.ts';
import {duel} from './duel.ts';
import {KIT_SR,ac,boom,decay,filt,finish,firstMix,hall,hits,isFirst,laterSounds,live,mixIn,noiseArr,room,takes} from '../../engine/audio.ts';
//@dung dau
const DU_LEN={parry:.55,perfect:1.5,block:.30,break:1.7,hurt:.45,fall:1.3,roar:2.1,charge:1.05,tell:.28,swing:.34,heave:.75,creak:.30,raise:.16,taiko:.70,low:1.0,rim:.10,hat:.07,bass:.24,stab:.55};
function duSound(k){
  const S=KIT_SR,n=DU_LEN[k]*S|0,o=new Float32Array(n),N=()=>noiseArr(n),env=(x,f)=>{for(let i=0;i<n;i++)x[i]*=f(i/S);return x};
  const ring=(f0,list,g,at=0)=>{const a=at*S|0;for(const[r,v,t]of list)for(const d of[.9985,1.0017]){const w=2*Math.PI*f0*r*d/S,p=rnd(0,6);for(let i=a;i<n;i++){const u=i-a;o[i]+=g*v*.5*Math.sin(w*u+p)*Math.exp(-u/(t*S))*Math.min(1,u/10)}}}; // kim loại: nhiều âm lệch nhau, âm cao tắt trước
  const steel=[[1,.7,.16],[1.47,.9,.14],[2.09,1,.11],[2.83,.9,.085],[3.71,.7,.06],[5.02,.5,.045],[6.4,.35,.03]];
  if(k==='parry'){ring(1480,steel,.8);mixIn(o,decay(filt(N(),'high',3200,.8),.006),2.6);mixIn(o,decay(filt(N(),'band',1800,.8),.022),1.3);mixIn(o,boom(n,210,75,.02,.06),1.5);return finish(o,1.7)}
  if(k==='perfect'){ring(1870,steel.map(([a,b,c])=>[a,b,c*2.6]),.75);ring(3740,[[1,.5,.5],[1.5,.35,.4]],.5,.01);mixIn(o,decay(filt(N(),'high',3600,.8),.007),3.2);mixIn(o,boom(n,260,58,.03,.10),2.4);mixIn(o,boom(n,92,36,.18,.42),1.7,.015);mixIn(o,env(filt(N(),'band',5200,1.2,1400,.9),t=>Math.exp(-t/.28)*Math.min(1,t/.05)),.5);return finish(o,1.8)}
  if(k==='block'){mixIn(o,boom(n,170,62,.025,.07),2.2);mixIn(o,decay(filt(N(),'low',900,.8),.035),2.6);mixIn(o,decay(filt(N(),'band',2400,1),.010),.9);ring(620,steel.slice(0,4).map(([a,b,c])=>[a,b,c*.3]),.25);return finish(o,1.9)}
  if(k==='break'){ring(980,steel.map(([a,b,c])=>[a,b,c*1.6]),.55);mixIn(o,decay(N(),.010),3);mixIn(o,boom(n,210,34,.07,.50),3);for(let j=0;j<16;j++){const at=.03+.5*Math.pow(j/16,1.5)+rnd(0,.02),g=.9*Math.exp(-at*4);ring(rnd(1700,5200),[[1,1,.035],[1.6,.7,.025]],g*.7,at)}mixIn(o,env(filt(N(),'low',5200,.8,260,.8),t=>Math.exp(-t/.26)*Math.min(1,t/.003)),2.2);return finish(o,2.3,1)}
  if(k==='hurt'){mixIn(o,boom(n,150,44,.03,.13),3);mixIn(o,decay(filt(N(),'low',1500,.8,300,.15),.05),2.6);mixIn(o,decay(N(),.004),1.2);return finish(o,2.4,1)}
  if(k==='fall'){mixIn(o,boom(n,120,32,.06,.35),3);mixIn(o,env(filt(N(),'low',900,.8,160,.8),t=>Math.exp(-t/.22)),2);mixIn(o,boom(n,75,40,.05,.15),2,.32);return finish(o,2,1)}
  if(k==='roar'){let a=0,b=0;const g=new Float32Array(n);for(let i=0;i<n;i++){const t=i/S,f=(62+38*Math.exp(-t/.25))*(1+.05*Math.sin(t*41)+.03*Math.sin(t*97));a+=f/S;b+=f*1.503/S;g[i]=((a%1)*2-1)+.7*((b%1)*2-1)}const w=t=>Math.min(1,t/.05)*(t<1?1:Math.exp(-(t-1)/.28));
    mixIn(o,env(filt(g,'band',480,1.3,300,1.6),w),2);mixIn(o,env(filt(g,'band',1250,2,800,1.6),w),1.2);mixIn(o,env(filt(N(),'band',900,.7,420,1.6),w),1.3);mixIn(o,boom(n,170,30,.10,.7),2.6);return finish(o,2.8,1)}
  if(k==='charge'){let a=0;const g=new Float32Array(n);for(let i=0;i<n;i++){const t=i/S;a+=(46+150*Math.pow(t/1.05,2.4))/S;g[i]=(a%1)*2-1}mixIn(o,env(filt(g,'low',300,1.2,2600,1),t=>Math.pow(t/1.05,1.6)),1.4);mixIn(o,env(filt(N(),'band',300,1.1,4200,1),t=>Math.pow(t/1.05,2.4)),1.6);for(let i=0;i<n;i++)o[i]*=Math.min(1,(n-i)/(.012*S));return finish(o,1.5)}
  if(k==='tell'){ring(2640,[[1,1,.07],[1.5,.7,.05],[2.02,.5,.035]],.9);mixIn(o,decay(filt(N(),'high',5200,.8),.010),.5);return finish(o,1.1)}
  if(k==='swing'){mixIn(o,env(filt(N(),'band',500,1.2,3400,.13),t=>Math.pow(Math.min(1,t/.11),2)*(t<.11?1:Math.exp(-(t-.11)/.045))),2);mixIn(o,env(filt(N(),'low',420,.9),t=>Math.pow(Math.min(1,t/.11),2)*(t<.11?1:Math.exp(-(t-.11)/.05))),1.5);return finish(o,1.4)}
  if(k==='heave'){mixIn(o,env(filt(N(),'band',190,1.6,620,.7),t=>Math.sin(Math.PI*Math.min(1,t/.75))),2);mixIn(o,env(filt(N(),'band',95,1.3),t=>Math.sin(Math.PI*Math.min(1,t/.75))),2);return finish(o,1.4)}
  if(k==='creak'){let a=0;const g=new Float32Array(n);for(let i=0;i<n;i++){const t=i/S;a+=(70+120*t)*(1+.3*Math.sin(t*150))/S;g[i]=(a%1)<.08?1:0}mixIn(o,env(filt(g,'band',900,4),t=>Math.sin(Math.PI*t/.30)),2);return finish(o,1.2)}
  if(k==='raise'){mixIn(o,env(filt(N(),'band',700,1.2,2200,.09),t=>Math.sin(Math.PI*Math.min(1,t/.12))),2);return finish(o,1.1)}
  if(k==='taiko'){mixIn(o,boom(n,148,66,.035,.20),2.6);mixIn(o,boom(n,300,150,.012,.03),1);mixIn(o,decay(filt(N(),'low',1300,.8),.016),1.6);return finish(o,1.7)}
  if(k==='low'){mixIn(o,boom(n,96,41,.06,.36),2.8);mixIn(o,decay(filt(N(),'low',520,.8),.05),1.6);return finish(o,1.9)}
  if(k==='rim'){ring(880,[[1,1,.018],[2.31,.8,.012]],1);mixIn(o,decay(filt(N(),'band',2600,1.2),.008),1.6);return finish(o,1.4)}
  if(k==='hat'){mixIn(o,decay(filt(N(),'high',7200,.8),.016),1);return finish(o,1)}
  if(k==='bass'){let a=0;const g=new Float32Array(n);for(let i=0;i<n;i++){a+=55/S;g[i]=(a%1)*2-1}mixIn(o,env(filt(g,'low',900,1.8,160,.16),t=>Math.exp(-t/.11)*Math.min(1,t/.003)),2);return finish(o,1.5)}
  for(const f of[110,164.8,220,261.6])for(const d of[.994,1.006]){let a=rnd(0,1);const g=new Float32Array(n);for(let i=0;i<n;i++){a+=f*d/S;g[i]=(a%1)*2-1}mixIn(o,env(filt(g,'low',3200,1,500,.4),t=>Math.exp(-t/.17)*Math.min(1,t/.004)),.5)}return finish(o,1.8); // stab
}
//@het
baker('duelsnd','toan tieng dau',duSound);laterSounds('duel',Object.keys(DU_LEN).map(k=>'duelsnd:'+k));
export function duPlay(k,gain=1,pan=0,rate=1){ // gọi trong if(live())
  const s=ac.createBufferSource(),g=ac.createGain(),w=ac.createGain(),out=isFirst()?firstMix:hits,big=/perfect|break|roar|fall/.test(k);s.buffer=takes('duelsnd:'+k)[0];s.playbackRate.value=rate;g.gain.value=gain*.85;w.gain.value=big?.22:.12;s.connect(g);
  if(ac.createStereoPanner){const p=ac.createStereoPanner();p.pan.value=clamp(pan,-.8,.8);g.connect(p);p.connect(out)}else g.connect(out);g.connect(w);w.connect(big?hall:room);s.start();
}
/* Nhạc: 132 nhịp một phút, mỗi bước là một nốt móc kép. Lớp 0 trống thưa, lớp 1 thêm gõ vành, lớp 2 thêm bass, lớp 3 (hype cao hay giai đoạn hai) dồn dập và có hợp âm chói */
const DU_VOL=.13,DU_SONG={bus:null,next:0,i:0,quiet:0},DU_STEP=60/132/4;
const DU_PAT={low:['x.......x.......','x.....x.x.......','x.....x.x...x...','x..x..x.x..x..x.'],taiko:['....x.......x...','....x.......x.x.','....x..x....x.x.','..x.x..xx.x.x.xx'],rim:['................','..x...x...x...x.','x.xx..x.x.xx..x.','x.xxx.x.x.xxx.xx'],hat:['................','................','x.x.x.x.x.x.x.x.','xxxxxxxxxxxxxxxx'],bass:['................','................','x.x.x.x.x.x.x.x.','xxx.xxx.xxx.xxxx'],stab:['................','................','................','x..x..........x.']};
const DU_NOTE=[1,1,1.189,.891]; // mỗi ô nhịp một nốt bass
export function duSong(){
  const M=DU_SONG,D=duel;if(!live()||document.hidden)return;const t=ac.currentTime;
  if(!M.bus){M.bus=ac.createGain();M.bus.gain.value=0;M.bus.connect(isFirst()?firstMix:hits)}
  const hush=D.state==='finish'||D.state==='lose';
  if(!M.on){M.on=true;M.i=0;M.next=t+.05;M.bus.gain.cancelScheduledValues(t);M.bus.gain.setValueAtTime(DU_VOL,t)}
  if(M.next<t-.2)M.next=t+.03; // thẻ vừa bị ẩn: bỏ qua phần lỡ
  while(M.next<t+.13){const k=M.i%16,bar=(M.i/16|0)%4,l=D.state==='stag'?3:D.hype>72||D.phase>1&&D.hype>35?3:D.hype>38||D.phase>1?2:D.hype>12||D.n>2?1:0;
    const hit=(id,g,r=1)=>{const s=ac.createBufferSource(),a=ac.createGain();s.buffer=takes('duelsnd:'+id)[0];s.playbackRate.value=r;a.gain.value=g;s.connect(a);a.connect(M.bus);s.start(M.next)};
    if(hush){if(k===0)hit('low',1.25,.8);else if(k===3)hit('low',.8,.8)} // chỉ còn nhịp tim
    else{for(const id of['low','taiko','rim','hat','bass','stab'])if(DU_PAT[id][l][k]==='x')hit(id,{low:1.1,taiko:.85,rim:.30,hat:.14,bass:.62,stab:.34}[id]*(k%4?.82:1),id==='bass'||id==='stab'?DU_NOTE[bar]:rnd(.98,1.02))}
    M.i++;M.next+=DU_STEP*(hush?1.15:1)}
}
export function duDuck(to,sec){const b=DU_SONG.bus;if(!b)return;const t=ac.currentTime,g=b.gain;g.cancelScheduledValues(t);g.setValueAtTime(Math.max(.0001,DU_VOL*to),t);g.setValueAtTime(Math.max(.0001,DU_VOL*to),t+sec*.6);g.linearRampToValueAtTime(DU_VOL,t+sec)} // nhạc hụt đi rồi ập lại
export function duSongStop(){const M=DU_SONG;M.on=false;if(M.bus&&ac){const t=ac.currentTime;M.bus.gain.cancelScheduledValues(t);M.bus.gain.setTargetAtTime(0,t,.05)}}
