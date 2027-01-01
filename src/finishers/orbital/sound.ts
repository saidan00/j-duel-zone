/* ───── Tiếng của Orbital Energy Sphere ─────
   Bốn đoạn dựng sẵn lúc rảnh, mỗi đoạn hai kênh trái phải: charge (tụ lực, chạy song song với hình từ giây 0), hit (chạm bao), fly (bao văng đi), boom (nổ ở xa). Tiếng chính của hit, fly, boom nằm ngay mẫu đầu tiên và được gọi trong đúng khung hình có việc đó, nên không lệch hình.
   Gió xoáy quay theo osTurn(), nhịp siêu trầm đập theo OS.PULSE, tiếng huýt nhỏ dần theo quãng đường osRun() của bao */
// @ts-nocheck
import {clamp,lerp,rnd} from '../../core/base.ts';
import {baker} from '../../engine/bake.ts';
import {EARS,KIT_SR,PACK,ac,boom,decay,filt,firstMix,hall,hits,isFirst,laterSounds,live,mixIn,noiseArr,pitch,takes} from '../../engine/audio.ts';
import {crackle,flutter,hump,wsLen,wsShape} from '../../stances/weaving/sound.ts';
import {ease} from '../finisher.ts';
import {filtBy,gust} from '../punch/launch.ts';
import {OS,osBeat,osPower,osRun,osTurn} from '../../late.ts';
//@dung cautieng
const OS_SND={LEN:{charge:2.96,hit:2.2,fly:1.46,boom:4.6},GAIN:{charge:.70,hit:.92,fly:1.0,boom:1.36},HALL:{charge:.05,hit:.12,fly:.24,boom:.26},LOUD:{charge:.20,hit:.42,fly:.26,boom:.50},same:{}};
const osSame=(k,f)=>OS_SND.same[k]||(OS_SND.same[k]=f()); // phần trầm và cú nổ phải giống hệt ở hai tai thì mới chắc
//@het
//@dung gio
export const osWave=(n,s)=>{const y=new Float32Array(n),N=s*KIT_SR|0;for(let i=0;i<N;i++)y[i]=1-2*i/N;return y}; // sóng áp suất hình chữ N: bật lên, tụt xuống, bật lại
//@het
//@dung cautieng
//@het
//@dung gio
export const osPing=(n,f,list,at,v)=>{const y=new Float32Array(n),s=at*KIT_SR|0;for(const[r,g,tau]of list){const w=2*Math.PI*f*r/KIT_SR,p=r*5;for(let i=s;i<n&&i-s<tau*KIT_SR*7;i++)y[i]+=Math.sin((i-s)*w+p)*g*v*Math.exp(-(i-s)/KIT_SR/tau)*Math.min(1,(i-s)/20)}return y},OS_STEEL=[[1,.8,.05],[1.41,.9,.045],[1.97,1,.036],[2.58,.8,.028],[3.33,.6,.02],[4.27,.45,.014]];
//@het
//@dung cautieng
const OS_MAKE={
  charge(c,n){
    const o=new Float32Array(n),S=KIT_SR,end=OS.GO-.10,cut=t=>t<end?1:Math.exp(-(t-end)/.016),x=t=>clamp((t-OS.FULL+.15)/(end-OS.FULL+.15),0,1),pw=t=>osPower(Math.min(t,end));
    const hum=new Float32Array(n);let a=0;for(let i=0;i<n;i++){const t=i/S,p=pw(t);a+=2*Math.PI*(44+34*p)/S;hum[i]=(Math.sin(a)+.55*Math.sin(2.006*a+c*.5)+.28*Math.sin(3.01*a+c)+.12*Math.sin(5.02*a))*(.04*ease(t,0,.3)+.19*p)*(1+.22*Math.sin(t*34.5))*cut(t)}mixIn(o,hum,1); // tiếng ù nền
    const spin=(k,b)=>t=>.5+.5*Math.cos(osTurn(t)*2*Math.PI*k+c*Math.PI+b),s1=spin(1,0),s2=spin(-.62,1),s3=spin(2,.4); // không khí quay quanh quả cầu: lướt qua tai này rồi tới tai kia, mỗi vòng quay một lần "vù"
    mixIn(o,wsShape(filtBy(noiseArr(n),'band',t=>300+900*pw(t)+(180+1300*pw(t))*s1(t)**2,1.25),t=>(.10+.90*s1(t)**2.2)*(.04+.96*pw(t))*cut(t)),2.3);
    mixIn(o,wsShape(filtBy(noiseArr(n),'band',t=>1500+2300*pw(t)*s2(t)+600*s3(t),2.4),t=>(.15+.85*s2(t)**1.8)*(.03+.62*pw(t))*cut(t)),1.9);
    mixIn(o,wsShape(filtBy(noiseArr(n),'low',t=>150+520*pw(t),.8),t=>(.4+.6*s1(t))*.75*pw(t)**1.4*cut(t)),1.6);
    const z=new Float32Array(n);crackle(z,46,()=>lerp(OS.IGN,end-.02,Math.random()**.75),.75);crackle(z,150,()=>lerp(1.1,end-.02,Math.random()**.55),1.15);mixIn(o,filt(z,'high',1500,.7),1.45); // điện lách tách, càng về sau càng dày
    for(let i=0;i<34;i++){const at=lerp(OS.IGN+.05,end-.08,Math.random()**.7);mixIn(o,osPing(wsLen(.22),rnd(4200,9200),[[1,1,rnd(.015,.05)]],0,rnd(.012,.045)),1,at)} // lấp lánh rất nhỏ
    const pu=new Float32Array(n);OS.PULSE.forEach((p,i)=>mixIn(pu,osSame('pulse',()=>boom(wsLen(.6),92,40,.05,.12)),.24+.05*i,p));mixIn(o,wsShape(pu,cut),1); // nhịp siêu trầm
    const wh=new Float32Array(n),fq=t=>290*Math.pow(2,3.05*x(t)**1.35);let b=0;for(let i=0;i<n;i++){const t=i/S,q=x(t);if(!q)continue;b+=2*Math.PI*fq(t)*(1+.006*Math.sin(osTurn(t)*2*Math.PI+c))*(c?1.0025:.9975)/S;wh[i]=(Math.sin(b)+.42*Math.sin(2*b)+.20*Math.sin(3.003*b))*.17*q**1.4*cut(t)}mixIn(o,wh,1);
    mixIn(o,wsShape(filtBy(noiseArr(n),'band',fq,13),t=>x(t)**1.4*cut(t)),2.6);mixIn(o,wsShape(filtBy(noiseArr(n),'band',t=>700+6200*x(t)**2,.9),t=>.42*x(t)**2.4*cut(t)),1.2); // rít dâng cao, rồi nín bặt ngay trước cú đẩy
    mixIn(o,wsShape(filtBy(noiseArr(n),'band',t=>420+5200*clamp((t-OS.GO+.03)/.13,0,1)**2,1),t=>t<OS.GO-.03?0:clamp((t-OS.GO+.03)/.13,0,1)**1.6),2.2);return o; // bàn tay lao tới
  },
  hit(c,n){
    const o=new Float32Array(n),H=OS.OFF-OS.HIT;
    mixIn(o,osSame('hit',()=>{const m=new Float32Array(n),w=noiseArr(n);mixIn(m,filt(osWave(n,.026),'low',2600,.6),1.5);mixIn(m,filt(decay(w,.0045),'high',1300,.7),2.3);mixIn(m,filt(decay(w,.012),'band',2300,.7),1.5);
      mixIn(m,boom(n,185,46,.045,.20),1.7);mixIn(m,boom(n,92,36,.14,.36),.75);mixIn(m,boom(n,330,92,.035,.11),1.5);mixIn(m,pitch(PACK.b,.60),1.6);mixIn(m,pitch(PACK.a,.62),1.5);for(let i=0;i<n;i++)m[i]=Math.tanh(m[i]*.75)*1.35;return m}),1);
    mixIn(o,wsShape(filt(noiseArr(n),'low',8200,.8,150,.40),t=>Math.exp(-t/.15)*Math.min(1,t/.002)),3.9);mixIn(o,wsShape(filt(noiseArr(n),'band',520,.8,130,.7),hump(.05,.28)),2.2); // khối khí bị hất tung ra
    const creak=new Float32Array(n);let ph=0;for(let i=wsLen(.02);i<wsLen(H);i++){const t=i/KIT_SR;ph+=(150-95*t/H)*rnd(.4,1.6)/KIT_SR;if(ph>=1){ph-=1;creak[i]=rnd(.5,1)}}const hold=(a,b)=>t=>t>H?0:Math.min(1,t/.12)*(a+(b-a)*(t/H)**1.7)*(1+.9*osBeat(t)[0])*Math.min(1,(H-t)/.012); // tiếng gằn suốt lúc ghì, dồn lên theo từng nhịp nghiến rồi nín ngay khi bao bật đi
     // da bao bị vò nát: cọt kẹt dày, chậm dần vì càng nén càng cứng
    mixIn(o,wsShape(filt(creak,'band',620,1.5),(e=>t=>e(t)+hump(.03,.24)(t))(hold(.16,.42))),13);mixIn(o,wsShape(filt(noiseArr(n),'band',1150,1.0,480,.35),((e,k)=>t=>e(t)*(hump(.03,.13)(t)+k(t)))(flutter(150,.95),hold(.10,.30))),3.4); // cát bên trong bị nghiến
    mixIn(o,wsShape(filtBy(noiseArr(n),'band',t=>900+2300*(t/H)**2,1.8),t=>t>H?Math.exp(-(t-H)/.02)*.8:(.12+.68*(t/H)**1.6)*(.5+.5*Math.cos(osTurn(OS.HIT+t)*4*Math.PI+c*Math.PI))),1.15); // quả cầu vẫn quay, nghiến vào bao
    const th=new Float32Array(n);OS.GRIND.forEach((p,i)=>mixIn(th,osSame('grind',()=>boom(wsLen(.6),112,40,.05,.12)),.50+.14*i,p));mixIn(o,th,1); // mỗi nhịp nghiến một tiếng thụi trầm
    const st=new Float32Array(n);let sa=0;for(let i=0;i<wsLen(H);i++){const t=i/KIT_SR,q=t/H;sa+=2*Math.PI*(150+330*q**1.6)*(1+.012*Math.sin(t*61))/KIT_SR;st[i]=(Math.sin(sa)+.5*Math.sin(2.01*sa+c)+.25*Math.sin(3.02*sa))*.24*q**1.8*Math.min(1,(H-t)/.012)}mixIn(o,st,1);mixIn(o,wsShape(filtBy(noiseArr(n),'band',t=>420+2500*clamp(t/H,0,1)**2,1.1),t=>t>H?0:.9*(t/H)**2.2*Math.min(1,(H-t)/.012)),1.5); // sức ép dâng lên tới lúc xích đứt
    for(const[at,v]of[[.035,.5],[.14,.3],...OS.GRIND.map((p,i)=>[p+.015,.30+.07*i])])mixIn(o,osPing(wsLen(.4),rnd(2300,2900),OS_STEEL,0,v*.30),1,at+c*.004); // xích căng ra
    return o;
  },
  fly(c,n){
    const o=new Float32Array(n),S=KIT_SR,T=OS.BOOM-OS.OFF,far=t=>1/(1+osRun(t)/26);
    mixIn(o,osSame('off',()=>{const m=new Float32Array(n);mixIn(m,boom(n,170,52,.05,.12),1.25);mixIn(m,filt(osWave(n,.030),'low',1700,.6),1.1);mixIn(m,filt(decay(noiseArr(n),.006),'high',1500,.7),1.5);return m}),1);
    mixIn(o,osPing(wsLen(.6),2650,OS_STEEL,0,.55),1,c*.003);mixIn(o,osPing(wsLen(.6),3420,OS_STEEL,0,.34),1,.028);mixIn(o,osPing(wsLen(.6),2980,OS_STEEL,0,.22),1,.075); // xích đứt phựt
    const g=gust(n,22),w=filtBy(noiseArr(n),'band',t=>360+3000*Math.exp(-(((t-.09)/.13)**2))+750*Math.exp(-t/.45),.95),h=filt(noiseArr(n),'high',3900,.6),l=filtBy(noiseArr(n),'band',t=>95+230*Math.exp(-t/.3),.8);
    for(let i=0;i<n;i++){const t=i/S,k=1+.5*g[i],u=Math.min(1,t/.045);w[i]*=u*Math.exp(-Math.max(0,t-.07)/.33)*k*3.7;h[i]*=u*Math.exp(-t/.12)*.80*k;l[i]*=u*Math.exp(-t/.36)*2.2*(.62+.38*Math.cos(t*30+c*.6))} mixIn(o,w,1);mixIn(o,h,1);mixIn(o,l,1); // gió ào theo bao, phập phồng vì bao lộn vòng
    // tiếng huýt vút lên như huýt sáo gió: trượt lên hơn hai quãng tám, rung nhẹ, lẫn hơi gió, càng xa càng nhỏ và càng vang
    const q=t=>(1-Math.exp(-t/.62))/(1-Math.exp(-T/.62)),fq=t=>470*Math.pow(2,2.62*q(t))*(1+(.016-.008*q(t))*Math.sin(t*46)),wv=new Float32Array(n);let a=0;
    for(let i=0;i<n;i++){const t=i/S;a+=2*Math.PI*fq(t)/S;wv[i]=(Math.sin(a)+.20*Math.sin(2*a+.4)+.06*Math.sin(3*a))*ease(t,.03,.20)*(.30+.70*far(t))*.36}
    mixIn(wv,wsShape(filtBy(noiseArr(n),'band',fq,10),t=>ease(t,.02,.16)*(.25+.75*far(t))),1.35);const fade=t=>1-ease(t,T-.10,T-.01);wsShape(wv,fade);mixIn(o,wv,c?1.0:.82); // hơi lệch sang phải theo hướng bay
    const dim=filt(wv,'low',2300,.6);for(const[d,v]of c?[[.083,.30],[.151,.24],[.243,.18],[.347,.12]]:[[.097,.34],[.139,.26],[.271,.20],[.331,.14]]){const e=new Float32Array(n);mixIn(e,dim,1,d);mixIn(o,wsShape(e,t=>v*(.35+1.1*q(t))*fade(t)),1)}
    mixIn(o,osPing(wsLen(.36),4186,[[1,1,.07],[1.5,.55,.06],[2.01,.25,.04]],0,.10),1,OS.GLINT-OS.OFF+.10+c*.006); // chấm loé cuối trời
    return o;
  },
  boom(c,n){
    const o=new Float32Array(n),S=KIT_SR;
    mixIn(o,osSame('boom',()=>{const m=new Float32Array(n),w=noiseArr(n);mixIn(m,filt(osWave(n,.046),'low',1900,.6),1.8);mixIn(m,filt(decay(w,.006),'high',1000,.7),2.6);mixIn(m,filt(decay(w,.020),'band',1700,.7),1.6);
      mixIn(m,boom(n,128,32,.085,.55),1.9);mixIn(m,boom(n,64,27,.30,.95),1.0);mixIn(m,boom(n,290,80,.05,.20),1.6);mixIn(m,boom(n,105,31,.07,.34),1.2,.085);mixIn(m,boom(n,82,27,.09,.55),1.35,.30);mixIn(m,pitch(PACK.b,.48),2.0);for(let i=0;i<n;i++)m[i]=Math.tanh(m[i]*.62)*1.7;return m}),1); // nhịp thứ hai ở .30 giây là lúc sóng nổ dội tới mình
    mixIn(o,wsShape(filt(noiseArr(n),'low',9500,.8,85,1.7),(e=>t=>Math.min(1,t/.003)*Math.exp(-t/.52)*e(t))(flutter(21,.45))),5.4);mixIn(o,wsShape(filt(noiseArr(n),'band',760,.7,170,1.5),(e=>t=>hump(.03,.50)(t)*e(t))(flutter(15,.5))),3.6);
    mixIn(o,wsShape(filt(noiseArr(n),'band',300,.7,1100,.32),t=>t<.30?(t/.30)**2.5*.8:.8*Math.exp(-(t-.30)/.16)),1.6); // gió nổ quật tới
    [.15,.24,.36,.51,.69].forEach((at,i)=>{const m=wsLen(.5);mixIn(o,osSame('pop'+i,()=>boom(m,150-12*i,46,.045,.10)),.85-.13*i,at);mixIn(o,decay(filt(noiseArr(m),'low',2600,.8,320,.2),.075),1.15-.18*i,at+c*.007)}); // nổ dây chuyền
    const d=new Float32Array(n);crackle(d,210,()=>.12+2.1*Math.random()**1.7,1.7);mixIn(o,d,1.7);for(let i=0;i<26;i++){const at=.25+1.7*Math.random()**1.4;mixIn(o,osPing(wsLen(.2),rnd(500,1900),[[1,1,.012],[1.7,.6,.008]],0,rnd(.05,.20)*Math.exp(-at/1.1)),1,at)} // mảnh vỡ rơi lả tả
    for(const at of[.19,.33,.46,.68,.92,1.2,1.52,1.9]){const m=wsLen(rnd(.05,.13)),z=filt(noiseArr(m),'high',2400,.8),hz=rnd(70,150),v=1.7*Math.exp(-at/1.05)*rnd(.6,1);for(let i=0;i<m;i++)z[i]*=((i/S*hz)%1<.4?1:.12)*Math.sin(Math.PI*i/m);mixIn(o,z,v*(Math.random()<.5===!!c?1:.4),at+rnd(0,.03))} // phóng điện rè rè, nhảy bên này bên kia
    mixIn(o,wsShape(filt(noiseArr(n),'low',2100,.6,210,3.2),t=>Math.min(1,t/.10)*Math.exp(-t/.95)),2.6);mixIn(o,wsShape(filt(noiseArr(n),'band',420,.6,190,3),t=>Math.min(1,t/.25)*Math.exp(-t/1.35)),1.9); // vang dài và rộng
    const r=new Float32Array(n);for(const[k,g,tau]of[[1,1,1.5],[1.498,.7,1.35],[2.006,.55,1.2],[2.99,.32,1.0],[4.51,.20,.85],[17.9,.07,.8],[23.8,.05,.7],[31.7,.035,.6]]){const f=2*Math.PI*116*k*(c?1.0018:.9982)/S,p=k*3;for(let i=0;i<n;i++){const t=i/S;r[i]+=Math.sin(f*i+p)*g*Math.exp(-t/tau)*(1+.45*Math.sin(t*(38-5*t)+k+c))}}mixIn(o,wsShape(r,t=>ease(t,.10,.55)),.15); // dư âm điện ngân rồi tắt
    return o;
  }
};
function osBuild(id){ // id: tên đoạn và số kênh. Kênh trái đo độ to rồi kênh phải dùng lại đúng mức đó, để hai tai cân nhau
  const k=id.slice(0,-1),c=+id.slice(-1),n=wsLen(OS_SND.LEN[k]),o=OS_MAKE[k](c,n);
  if(!c||!OS_SND.same['g'+k]){const a=k==='charge'?wsLen(2.0):0,b=k==='charge'?wsLen(2.7):wsLen(k==='boom'?.6:.35);let m=0;for(let i=a;i<b;i++)m+=o[i]*o[i];OS_SND.same['g'+k]=OS_SND.LOUD[k]/Math.sqrt(m/(b-a))}
  const g=OS_SND.same['g'+k],f=KIT_SR*(k==='boom'?1.1:k==='charge'?.008:.10);for(let i=0;i<n;i++)o[i]=Math.tanh(o[i]*g*1.06)*.97*Math.min(1,(n-i)/f);return o;
}
const osPair=k=>[osBuild(k+0),osBuild(k+1)];
//@het
baker('orb','toan tieng nen goc gio khi cau cautieng',osPair);EARS.orb=k=>[k];
laterSounds('orbital',['charge','hit','fly','boom'].map(k=>'orb:'+k),10);
export function osPlay(k,at=0,K=OS_SND,id='orb:'){ // phát từ giây thứ at của đoạn. K, id: bộ đoạn của đòn khác cũng phát được. Trả về fade() để tắt giữa chừng và lag(): tiếng đang chạy trước hình bao nhiêu giây
  if(!live()||at>=K.LEN[k])return null;const b=[0,1].map(c=>takes(id+k+c)[0]),first=isFirst(),g=ac.createGain(),w=ac.createGain(),t=ac.currentTime+.003,v=K.GAIN[k]*(first?1.35:1);
  g.gain.setValueAtTime(at?.0001:v,t);if(at)g.gain.linearRampToValueAtTime(v,t+.02);w.gain.value=K.HALL[k];g.connect(first?firstMix:hits);if(!first){g.connect(w);w.connect(hall)}
  b.forEach((x,c)=>{const s=ac.createBufferSource(),p=ac.createStereoPanner?ac.createStereoPanner():ac.createGain();s.buffer=x;if(p.pan)p.pan.value=c?.95:-.95;s.connect(p);p.connect(g);s.start(t,at)});
  return{k,lag:f=>ac.currentTime-t+at-f,fade(d=.1){const n=ac.currentTime;g.gain.cancelScheduledValues(n);g.gain.setValueAtTime(v,n);g.gain.linearRampToValueAtTime(.0001,n+d)}};
}
