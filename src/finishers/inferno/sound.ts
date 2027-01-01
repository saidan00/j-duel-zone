/* ───── Tiếng của Infernal Arrow ─────
   Ba đoạn dựng sẵn, mỗi đoạn hai kênh trái phải: charge (nhen lửa và nén, chạy song song với hình từ giây 0, có tiếng xé khung của cảnh cắt, lặng đi ngay trước lúc phóng), shot (phóng, mũi tên vụt đi), blast (nổ, rồi tàn lửa).
   Mốc giờ đọc thẳng từ IA nên khớp với hình */
// @ts-nocheck
import {clamp,lerp} from '../../core/base.ts';
import {baker} from '../../engine/bake.ts';
import {EARS,KIT_SR,PACK,boom,decay,filt,laterSounds,mixIn,noiseArr,pitch} from '../../engine/audio.ts';
import {crackle,flutter,hump,wsLen,wsShape} from '../../stances/weaving/sound.ts';
import {ease} from '../finisher.ts';
import {filtBy} from '../punch/launch.ts';
import {osWave} from '../orbital/sound.ts';
//@dung cunglua
export const IA={IGN:.62,FULL:1.62,CORE:2.26,DRAWN:3.06,CUT:3.10,HUSH:4.15,GO:4.37,HIT:4.83,BACK:5.0,CLR:2.15,OUT:4.71,LATE:2.15,ev:0,seed:1,hand:[],snd:[]}; // tàn lửa đầu tiên, lửa quấn kín cẳng tay, chạm đầu ngón trái nhen lõi, kéo hết sợi lửa và mũi tên nên hình, cắt sang cảnh bóng người, hết cảnh cắt và lặng đi, phóng, trúng, lùi bao xa, khói tan (từ lúc trúng), hết (từ lúc trúng), chữ K.O dập xuống muộn hơn thường lệ
export const iaPow=t=>.12*ease(t,IA.IGN-.25,IA.IGN)+.38*ease(t,IA.IGN,IA.FULL)+.50*ease(t,IA.CORE-.1,IA.CUT+.3); // 0 tới 1
export const IA_SND={LEN:{charge:IA.GO+.06,shot:.95,blast:4.7},GAIN:{charge:.80,shot:1.15,blast:1.46},HALL:{charge:.10,shot:.18,blast:.30},LOUD:{charge:.20,shot:.40,blast:.50},WIN:{charge:[3.1,4.1],shot:[0,.25],blast:[0,.7]},same:{}};
const iaSame=(k,f)=>IA_SND.same[k]||(IA_SND.same[k]=f()); // phần trầm giống hệt ở hai tai thì mới chắc
const IA_MAKE={
  charge(c,n){
    const o=new Float32Array(n),S=KIT_SR,cut=t=>t<IA.HUSH?1:Math.exp(-(t-IA.HUSH)/.022),w=t=>iaPow(Math.min(t,IA.HUSH)),q=t=>clamp((t-IA.CORE)/(IA.HUSH-IA.CORE),0,1),f1=flutter(17,.55),f2=flutter(46,.45),f3=flutter(7,.4),sp=k=>t=>.5+.5*Math.cos((t*2.2+1.9*t*t*.55)*k*Math.PI+c*Math.PI);
    mixIn(o,iaSame('rum',()=>{const z=filt(noiseArr(n),'low',84,1.1);let p=0;for(let i=0;i<n;i++){const t=i/S,v=w(t);p+=2*Math.PI*(34+24*v)/S;z[i]=(z[i]*3.2+Math.sin(p)*.55+.25*Math.sin(2*p+.5))*(.16*ease(t,.1,.7)+1.0*v)*cut(t)}return z}),1); // ầm ì từ lòng đất
    mixIn(o,wsShape(filtBy(noiseArr(n),'low',t=>240+1250*w(t)**1.2,.75),t=>1.5*w(t)*f1(t)*f3(t)*cut(t)),2.0); // lửa gầm
    mixIn(o,wsShape(filtBy(noiseArr(n),'band',t=>420+1500*w(t)*sp(1)(t),1.3),t=>w(t)**1.2*(.15+.85*sp(1)(t)**2)*cut(t)),2.5); // lửa cuộn quanh tay, lượn từ tai này qua tai kia
    mixIn(o,wsShape(filt(noiseArr(n),'high',3200,.7),t=>.20*w(t)*f2(t)*cut(t)),1);
    const z=new Float32Array(n);crackle(z,60,()=>lerp(IA.IGN-.2,IA.HUSH,Math.random()**.8),.85);crackle(z,110,()=>lerp(IA.CORE,IA.HUSH,Math.random()**.7),1.15);mixIn(o,z,.95);
    for(const[at,v]of[[IA.IGN-.05,.35],[IA.IGN+.12,.6],[IA.IGN+.34,.45],[IA.CORE,1.1]]){const m=wsLen(.5);mixIn(o,wsShape(filt(noiseArr(m),'low',1500,.8,240,.22),hump(.012,.085)),v*1.8,at);mixIn(o,iaSame('pop'+at,()=>boom(m,120,46,.05,.11)),v*.55,at)} // phụt: lửa bén
    let a=0;const h=new Float32Array(n);for(let i=0;i<n;i++){const t=i/S,k=q(t);if(!k||t>IA.HUSH+.1)continue;a+=2*Math.PI*190*Math.pow(2,3.7*k**1.25)*(1+.010*Math.sin(t*41)+.018*(f1(t)-.7))*(c?1.004:.996)/S;h[i]=(Math.sin(a)+.45*Math.sin(2.01*a+c)+.22*Math.sin(3.02*a))*.17*k**1.5*(.7+.3*f2(t))*cut(t)}mixIn(o,h,1); // rít cao dần, chập chờn như sắp vỡ
    mixIn(o,wsShape(filtBy(noiseArr(n),'band',t=>190*Math.pow(2,3.7*q(t)**1.25),9),t=>q(t)**1.4*cut(t)),1.8);
    mixIn(o,wsShape(filtBy(noiseArr(n),'band',t=>500+4200*clamp((t-IA.CORE)/(IA.DRAWN-IA.CORE),0,1)**2,2.2),t=>t<IA.CORE+.05||t>IA.DRAWN?0:Math.sin(Math.PI*(t-IA.CORE-.05)/(IA.DRAWN-IA.CORE-.05))*f2(t)),.75); // kéo căng sợi lửa
    {const m=wsLen(.6),z=filtBy(noiseArr(m),'band',t=>520*Math.pow(8,Math.min(1,t/.16)),1);mixIn(o,wsShape(z,hump(.012,.10)),2.4,IA.CUT);mixIn(o,iaSame('cut',()=>boom(m,150,40,.045,.20)),1.1,IA.CUT)} // khung tranh xé ngang
    mixIn(o,wsShape(filt(noiseArr(n),'band',5200,8),t=>t<IA.HUSH?0:.05),1);return o; // gần như im bặt
  },
  shot(c,n){
    const o=new Float32Array(n),T=IA.HIT-IA.GO;
    mixIn(o,iaSame('crack',()=>{const z=new Float32Array(n),w=noiseArr(n);mixIn(z,filt(osWave(n,.020),'low',2400,.6),1.2);mixIn(z,filt(decay(w,.006),'high',1500,.7),2.0);mixIn(z,filt(decay(w,.030),'band',900,.7),1.9);mixIn(z,boom(n,210,44,.035,.13),1.9);mixIn(z,pitch(PACK.b,.70),1.0);return z}),1); // khí nén bật tung
    mixIn(o,wsShape(filtBy(noiseArr(n),'band',t=>480+3300*Math.exp(-t/(T*.62)),.8),t=>Math.min(1,t/.006)*Math.exp(-t/(T*.75))),3.6);mixIn(o,wsShape(filtBy(noiseArr(n),'low',t=>300+900*Math.exp(-t/(T*.7)),.9),t=>Math.min(1,t/.012)*Math.exp(-t/(T*.8))),2.4); // mũi tên vụt đi, cao độ tụt xuống
    let a=0;const h=new Float32Array(n);for(let i=0;i<n;i++){const t=i/KIT_SR;a+=2*Math.PI*(t<.05?1150:1150*Math.pow(.42,Math.min(1,(t-.05)/(T*.8))))*(c?1.006:.994)/KIT_SR;h[i]=(Math.sin(a)+.4*Math.sin(2*a))*.16*Math.min(1,t/.01)*Math.exp(-t/(T*.42))}mixIn(o,h,1);
    const z=new Float32Array(n);crackle(z,46,()=>.02+T*1.3*Math.random(),1.2);mixIn(o,z,1);return o;
  },
  blast(c,n){
    const o=new Float32Array(n),f1=flutter(15,.5),f2=flutter(37,.4),f3=flutter(6,.45);
    mixIn(o,iaSame('boom',()=>{const z=new Float32Array(n),w=noiseArr(n);mixIn(z,filt(osWave(n,.042),'low',2100,.6),1.8);mixIn(z,filt(decay(w,.005),'high',1200,.7),2.8);mixIn(z,filt(decay(w,.028),'band',1500,.7),2.1);mixIn(z,boom(n,142,31,.075,.52),2.3);mixIn(z,boom(n,66,25,.30,1.05),1.25);mixIn(z,boom(n,310,78,.045,.16),1.4);mixIn(z,pitch(PACK.b,.52),1.6);for(let i=0;i<n;i++)z[i]=Math.tanh(z[i]*.9);return z}),1.35);
    mixIn(o,wsShape(filt(noiseArr(n),'low',9200,.8,130,1.5),t=>Math.min(1,t/.003)*Math.exp(-t/.50)*f1(t)),5.6);mixIn(o,wsShape(filt(noiseArr(n),'band',620,.65,210,1.6),t=>hump(.05,.55)(t)*f2(t)),3.0); // lửa gầm cuộn ra
    mixIn(o,wsShape(filtBy(noiseArr(n),'band',t=>300+2600*Math.exp(-(((t-.13)/.09)**2)),.8),t=>hump(.12,.14)(t)),1.9); // sóng xung kích quật qua
    [[.17,1.1],[.31,.75],[.50,.95],[.78,.55],[1.12,.42]].forEach(([at,v],i)=>{const m=wsLen(.7);mixIn(o,iaSame('sec'+i,()=>boom(m,150-14*i,42,.05,.14)),v,at);mixIn(o,decay(filt(noiseArr(m),'low',2900-300*i,.8,260,.25),.10),v*1.35*(i%2===c?1.15:.8),at)}); // nổ dây chuyền
    const z=new Float32Array(n);crackle(z,190,()=>.10+2.4*Math.random()**1.6,1.8);crackle(z,120,()=>1.0+3.3*Math.random(),.62);mixIn(o,z,1.15); // mảnh vụn lách tách
    mixIn(o,wsShape(filt(noiseArr(n),'low',900,.7),t=>ease(t,.5,1.2)*Math.exp(-Math.max(0,t-1.2)/1.0)*f1(t)*f3(t)),1.0); // lửa tàn liu riu
    mixIn(o,iaSame('deep',()=>{const y=filt(noiseArr(n),'low',72,1.2);let p=0;for(let i=0;i<n;i++){const t=i/KIT_SR,e=ease(t,.1,.6)*Math.exp(-t/1.25)*(1-ease(t,3.4,4.65));p+=2*Math.PI*(35-3*t/4.7)/KIT_SR;y[i]=(y[i]*3.4+.40*Math.sin(p))*e}return y}),1.5);return o; // ầm ì lắng xuống
  }
};
function iaBuild(id){ // tên đoạn và số kênh; kênh trái đo độ to, kênh phải dùng lại đúng mức đó
  const k=id.slice(0,-1),c=+id.slice(-1),n=wsLen(IA_SND.LEN[k]),o=IA_MAKE[k](c,n),M=IA_SND.same;if(!M['g'+k]){const[a,b]=IA_SND.WIN[k].map(wsLen);let m=0;for(let i=a;i<b;i++)m+=o[i]*o[i];M['g'+k]=IA_SND.LOUD[k]/Math.sqrt(m/(b-a))}
  const g=M['g'+k],f=KIT_SR*(k==='charge'?.008:k==='shot'?.25:.5);for(let i=0;i<n;i++)o[i]=Math.tanh(o[i]*g*1.06)*.97*Math.min(1,(n-i)/f);return o;
}
const iaPair=k=>[iaBuild(k+0),iaBuild(k+1)];
//@het
baker('inferno','toan tieng nen goc gio khi cunglua',iaPair);EARS.inferno=k=>[k];
laterSounds('inferno',['charge','shot','blast'].map(k=>'inferno:'+k),10);
