// Sounds of Orbital Energy Sphere. Pure code, also runs in a worker: only import from *.bake.ts files (or core/math.ts)
// @ts-nocheck
import {clamp,ease,lerp,rnd} from '../../core/num.bake.ts';
import {KIT_SR,boom,decay,filt,mixIn,noiseArr,pitch} from '../../engine/sound.bake.ts';
import {PACK} from '../../engine/sample.bake.ts';
import {crackle,flutter,hump,wsLen,wsShape} from '../../stances/weaving/air.bake.ts';
import {filtBy,gust} from '../punch/wind.bake.ts';
import {OS,osBeat,osPower,osRun,osTurn} from './timing.bake.ts';
import {OS_STEEL,osPing,osWave} from './wave.bake.ts';
export const OS_SND={LEN:{charge:2.96,hit:2.2,fly:1.46,boom:4.6},GAIN:{charge:.70,hit:.92,fly:1.0,boom:1.36},HALL:{charge:.05,hit:.12,fly:.24,boom:.26},LOUD:{charge:.20,hit:.42,fly:.26,boom:.50},same:{}};
const osSame=(k,f)=>OS_SND.same[k]||(OS_SND.same[k]=f()); // the low end and the blast must be identical in both ears to sound solid
const OS_MAKE={
  charge(c,n){
    const o=new Float32Array(n),S=KIT_SR,end=OS.GO-.10,cut=t=>t<end?1:Math.exp(-(t-end)/.016),x=t=>clamp((t-OS.FULL+.15)/(end-OS.FULL+.15),0,1),pw=t=>osPower(Math.min(t,end));
    const hum=new Float32Array(n);let a=0;for(let i=0;i<n;i++){const t=i/S,p=pw(t);a+=2*Math.PI*(44+34*p)/S;hum[i]=(Math.sin(a)+.55*Math.sin(2.006*a+c*.5)+.28*Math.sin(3.01*a+c)+.12*Math.sin(5.02*a))*(.04*ease(t,0,.3)+.19*p)*(1+.22*Math.sin(t*34.5))*cut(t)}mixIn(o,hum,1); // background hum
    const spin=(k,b)=>t=>.5+.5*Math.cos(osTurn(t)*2*Math.PI*k+c*Math.PI+b),s1=spin(1,0),s2=spin(-.62,1),s3=spin(2,.4); // air circling the sphere: sweeps past one ear then the other, one "whoosh" per revolution
    mixIn(o,wsShape(filtBy(noiseArr(n),'band',t=>300+900*pw(t)+(180+1300*pw(t))*s1(t)**2,1.25),t=>(.10+.90*s1(t)**2.2)*(.04+.96*pw(t))*cut(t)),2.3);
    mixIn(o,wsShape(filtBy(noiseArr(n),'band',t=>1500+2300*pw(t)*s2(t)+600*s3(t),2.4),t=>(.15+.85*s2(t)**1.8)*(.03+.62*pw(t))*cut(t)),1.9);
    mixIn(o,wsShape(filtBy(noiseArr(n),'low',t=>150+520*pw(t),.8),t=>(.4+.6*s1(t))*.75*pw(t)**1.4*cut(t)),1.6);
    const z=new Float32Array(n);crackle(z,46,()=>lerp(OS.IGN,end-.02,Math.random()**.75),.75);crackle(z,150,()=>lerp(1.1,end-.02,Math.random()**.55),1.15);mixIn(o,filt(z,'high',1500,.7),1.45); // crackling electricity, denser as it goes on
    for(let i=0;i<34;i++){const at=lerp(OS.IGN+.05,end-.08,Math.random()**.7);mixIn(o,osPing(wsLen(.22),rnd(4200,9200),[[1,1,rnd(.015,.05)]],0,rnd(.012,.045)),1,at)} // very faint shimmer
    const pu=new Float32Array(n);OS.PULSE.forEach((p,i)=>mixIn(pu,osSame('pulse',()=>boom(wsLen(.6),92,40,.05,.12)),.24+.05*i,p));mixIn(o,wsShape(pu,cut),1); // sub-bass pulse
    const wh=new Float32Array(n),fq=t=>290*Math.pow(2,3.05*x(t)**1.35);let b=0;for(let i=0;i<n;i++){const t=i/S,q=x(t);if(!q)continue;b+=2*Math.PI*fq(t)*(1+.006*Math.sin(osTurn(t)*2*Math.PI+c))*(c?1.0025:.9975)/S;wh[i]=(Math.sin(b)+.42*Math.sin(2*b)+.20*Math.sin(3.003*b))*.17*q**1.4*cut(t)}mixIn(o,wh,1);
    mixIn(o,wsShape(filtBy(noiseArr(n),'band',fq,13),t=>x(t)**1.4*cut(t)),2.6);mixIn(o,wsShape(filtBy(noiseArr(n),'band',t=>700+6200*x(t)**2,.9),t=>.42*x(t)**2.4*cut(t)),1.2); // rising whine, then cuts off right before the push
    mixIn(o,wsShape(filtBy(noiseArr(n),'band',t=>420+5200*clamp((t-OS.GO+.03)/.13,0,1)**2,1),t=>t<OS.GO-.03?0:clamp((t-OS.GO+.03)/.13,0,1)**1.6),2.2);return o; // the hand lunging
  },
  hit(c,n){
    const o=new Float32Array(n),H=OS.OFF-OS.HIT;
    mixIn(o,osSame('hit',()=>{const m=new Float32Array(n),w=noiseArr(n);mixIn(m,filt(osWave(n,.026),'low',2600,.6),1.5);mixIn(m,filt(decay(w,.0045),'high',1300,.7),2.3);mixIn(m,filt(decay(w,.012),'band',2300,.7),1.5);
      mixIn(m,boom(n,185,46,.045,.20),1.7);mixIn(m,boom(n,92,36,.14,.36),.75);mixIn(m,boom(n,330,92,.035,.11),1.5);mixIn(m,pitch(PACK.b,.60),1.6);mixIn(m,pitch(PACK.a,.62),1.5);for(let i=0;i<n;i++)m[i]=Math.tanh(m[i]*.75)*1.35;return m}),1);
    mixIn(o,wsShape(filt(noiseArr(n),'low',8200,.8,150,.40),t=>Math.exp(-t/.15)*Math.min(1,t/.002)),3.9);mixIn(o,wsShape(filt(noiseArr(n),'band',520,.8,130,.7),hump(.05,.28)),2.2); // the air mass being flung out
    const creak=new Float32Array(n);let ph=0;for(let i=wsLen(.02);i<wsLen(H);i++){const t=i/KIT_SR;ph+=(150-95*t/H)*rnd(.4,1.6)/KIT_SR;if(ph>=1){ph-=1;creak[i]=rnd(.5,1)}}const hold=(a,b)=>t=>t>H?0:Math.min(1,t/.12)*(a+(b-a)*(t/H)**1.7)*(1+.9*osBeat(t)[0])*Math.min(1,(H-t)/.012); // a growl throughout the pin, building with each grinding beat, then stops the moment the bag launches
     // the bag's skin being crushed: dense creaking, slowing down because the harder it is compressed the stiffer it gets
    mixIn(o,wsShape(filt(creak,'band',620,1.5),(e=>t=>e(t)+hump(.03,.24)(t))(hold(.16,.42))),13);mixIn(o,wsShape(filt(noiseArr(n),'band',1150,1.0,480,.35),((e,k)=>t=>e(t)*(hump(.03,.13)(t)+k(t)))(flutter(150,.95),hold(.10,.30))),3.4); // sand inside being ground
    mixIn(o,wsShape(filtBy(noiseArr(n),'band',t=>900+2300*(t/H)**2,1.8),t=>t>H?Math.exp(-(t-H)/.02)*.8:(.12+.68*(t/H)**1.6)*(.5+.5*Math.cos(osTurn(OS.HIT+t)*4*Math.PI+c*Math.PI))),1.15); // the sphere still spinning, grinding into the bag
    const th=new Float32Array(n);OS.GRIND.forEach((p,i)=>mixIn(th,osSame('grind',()=>boom(wsLen(.6),112,40,.05,.12)),.50+.14*i,p));mixIn(o,th,1); // one low thud per grinding beat
    const st=new Float32Array(n);let sa=0;for(let i=0;i<wsLen(H);i++){const t=i/KIT_SR,q=t/H;sa+=2*Math.PI*(150+330*q**1.6)*(1+.012*Math.sin(t*61))/KIT_SR;st[i]=(Math.sin(sa)+.5*Math.sin(2.01*sa+c)+.25*Math.sin(3.02*sa))*.24*q**1.8*Math.min(1,(H-t)/.012)}mixIn(o,st,1);mixIn(o,wsShape(filtBy(noiseArr(n),'band',t=>420+2500*clamp(t/H,0,1)**2,1.1),t=>t>H?0:.9*(t/H)**2.2*Math.min(1,(H-t)/.012)),1.5); // pressure rising until the chain snaps
    for(const[at,v]of[[.035,.5],[.14,.3],...OS.GRIND.map((p,i)=>[p+.015,.30+.07*i])])mixIn(o,osPing(wsLen(.4),rnd(2300,2900),OS_STEEL,0,v*.30),1,at+c*.004); // chain straining
    return o;
  },
  fly(c,n){
    const o=new Float32Array(n),S=KIT_SR,T=OS.BOOM-OS.OFF,far=t=>1/(1+osRun(t)/26);
    mixIn(o,osSame('off',()=>{const m=new Float32Array(n);mixIn(m,boom(n,170,52,.05,.12),1.25);mixIn(m,filt(osWave(n,.030),'low',1700,.6),1.1);mixIn(m,filt(decay(noiseArr(n),.006),'high',1500,.7),1.5);return m}),1);
    mixIn(o,osPing(wsLen(.6),2650,OS_STEEL,0,.55),1,c*.003);mixIn(o,osPing(wsLen(.6),3420,OS_STEEL,0,.34),1,.028);mixIn(o,osPing(wsLen(.6),2980,OS_STEEL,0,.22),1,.075); // chain snaps
    const g=gust(n,22),w=filtBy(noiseArr(n),'band',t=>360+3000*Math.exp(-(((t-.09)/.13)**2))+750*Math.exp(-t/.45),.95),h=filt(noiseArr(n),'high',3900,.6),l=filtBy(noiseArr(n),'band',t=>95+230*Math.exp(-t/.3),.8);
    for(let i=0;i<n;i++){const t=i/S,k=1+.5*g[i],u=Math.min(1,t/.045);w[i]*=u*Math.exp(-Math.max(0,t-.07)/.33)*k*3.7;h[i]*=u*Math.exp(-t/.12)*.80*k;l[i]*=u*Math.exp(-t/.36)*2.2*(.62+.38*Math.cos(t*30+c*.6))} mixIn(o,w,1);mixIn(o,h,1);mixIn(o,l,1); // wind rushing after the bag, fluttering because the bag is tumbling
    // a whistle soaring like wind whistling: slides up more than two octaves, slight vibrato, mixed with breathy wind, quieter and more reverberant the farther it goes
    const q=t=>(1-Math.exp(-t/.62))/(1-Math.exp(-T/.62)),fq=t=>470*Math.pow(2,2.62*q(t))*(1+(.016-.008*q(t))*Math.sin(t*46)),wv=new Float32Array(n);let a=0;
    for(let i=0;i<n;i++){const t=i/S;a+=2*Math.PI*fq(t)/S;wv[i]=(Math.sin(a)+.20*Math.sin(2*a+.4)+.06*Math.sin(3*a))*ease(t,.03,.20)*(.30+.70*far(t))*.36}
    mixIn(wv,wsShape(filtBy(noiseArr(n),'band',fq,10),t=>ease(t,.02,.16)*(.25+.75*far(t))),1.35);const fade=t=>1-ease(t,T-.10,T-.01);wsShape(wv,fade);mixIn(o,wv,c?1.0:.82); // slightly to the right, following the flight direction
    const dim=filt(wv,'low',2300,.6);for(const[d,v]of c?[[.083,.30],[.151,.24],[.243,.18],[.347,.12]]:[[.097,.34],[.139,.26],[.271,.20],[.331,.14]]){const e=new Float32Array(n);mixIn(e,dim,1,d);mixIn(o,wsShape(e,t=>v*(.35+1.1*q(t))*fade(t)),1)}
    mixIn(o,osPing(wsLen(.36),4186,[[1,1,.07],[1.5,.55,.06],[2.01,.25,.04]],0,.10),1,OS.GLINT-OS.OFF+.10+c*.006); // the flash dot at the horizon
    return o;
  },
  boom(c,n){
    const o=new Float32Array(n),S=KIT_SR;
    mixIn(o,osSame('boom',()=>{const m=new Float32Array(n),w=noiseArr(n);mixIn(m,filt(osWave(n,.046),'low',1900,.6),1.8);mixIn(m,filt(decay(w,.006),'high',1000,.7),2.6);mixIn(m,filt(decay(w,.020),'band',1700,.7),1.6);
      mixIn(m,boom(n,128,32,.085,.55),1.9);mixIn(m,boom(n,64,27,.30,.95),1.0);mixIn(m,boom(n,290,80,.05,.20),1.6);mixIn(m,boom(n,105,31,.07,.34),1.2,.085);mixIn(m,boom(n,82,27,.09,.55),1.35,.30);mixIn(m,pitch(PACK.b,.48),2.0);for(let i=0;i<n;i++)m[i]=Math.tanh(m[i]*.62)*1.7;return m}),1); // the second beat at .30 seconds is when the blast wave reaches the viewer
    mixIn(o,wsShape(filt(noiseArr(n),'low',9500,.8,85,1.7),(e=>t=>Math.min(1,t/.003)*Math.exp(-t/.52)*e(t))(flutter(21,.45))),5.4);mixIn(o,wsShape(filt(noiseArr(n),'band',760,.7,170,1.5),(e=>t=>hump(.03,.50)(t)*e(t))(flutter(15,.5))),3.6);
    mixIn(o,wsShape(filt(noiseArr(n),'band',300,.7,1100,.32),t=>t<.30?(t/.30)**2.5*.8:.8*Math.exp(-(t-.30)/.16)),1.6); // blast wind slams in
    [.15,.24,.36,.51,.69].forEach((at,i)=>{const m=wsLen(.5);mixIn(o,osSame('pop'+i,()=>boom(m,150-12*i,46,.045,.10)),.85-.13*i,at);mixIn(o,decay(filt(noiseArr(m),'low',2600,.8,320,.2),.075),1.15-.18*i,at+c*.007)}); // chain explosions
    const d=new Float32Array(n);crackle(d,210,()=>.12+2.1*Math.random()**1.7,1.7);mixIn(o,d,1.7);for(let i=0;i<26;i++){const at=.25+1.7*Math.random()**1.4;mixIn(o,osPing(wsLen(.2),rnd(500,1900),[[1,1,.012],[1.7,.6,.008]],0,rnd(.05,.20)*Math.exp(-at/1.1)),1,at)} // debris raining down
    for(const at of[.19,.33,.46,.68,.92,1.2,1.52,1.9]){const m=wsLen(rnd(.05,.13)),z=filt(noiseArr(m),'high',2400,.8),hz=rnd(70,150),v=1.7*Math.exp(-at/1.05)*rnd(.6,1);for(let i=0;i<m;i++)z[i]*=((i/S*hz)%1<.4?1:.12)*Math.sin(Math.PI*i/m);mixIn(o,z,v*(Math.random()<.5===!!c?1:.4),at+rnd(0,.03))} // sputtering electric discharge, jumping from side to side
    mixIn(o,wsShape(filt(noiseArr(n),'low',2100,.6,210,3.2),t=>Math.min(1,t/.10)*Math.exp(-t/.95)),2.6);mixIn(o,wsShape(filt(noiseArr(n),'band',420,.6,190,3),t=>Math.min(1,t/.25)*Math.exp(-t/1.35)),1.9); // long, wide echo
    const r=new Float32Array(n);for(const[k,g,tau]of[[1,1,1.5],[1.498,.7,1.35],[2.006,.55,1.2],[2.99,.32,1.0],[4.51,.20,.85],[17.9,.07,.8],[23.8,.05,.7],[31.7,.035,.6]]){const f=2*Math.PI*116*k*(c?1.0018:.9982)/S,p=k*3;for(let i=0;i<n;i++){const t=i/S;r[i]+=Math.sin(f*i+p)*g*Math.exp(-t/tau)*(1+.45*Math.sin(t*(38-5*t)+k+c))}}mixIn(o,wsShape(r,t=>ease(t,.10,.55)),.15); // lingering electric ring that dies away
    return o;
  }
};
function osBuild(id){ // id: segment name and channel count. The left channel measures loudness and the right channel reuses that level, so both ears stay balanced
  const k=id.slice(0,-1),c=+id.slice(-1),n=wsLen(OS_SND.LEN[k]),o=OS_MAKE[k](c,n);
  if(!c||!OS_SND.same['g'+k]){const a=k==='charge'?wsLen(2.0):0,b=k==='charge'?wsLen(2.7):wsLen(k==='boom'?.6:.35);let m=0;for(let i=a;i<b;i++)m+=o[i]*o[i];OS_SND.same['g'+k]=OS_SND.LOUD[k]/Math.sqrt(m/(b-a))}
  const g=OS_SND.same['g'+k],f=KIT_SR*(k==='boom'?1.1:k==='charge'?.008:.10);for(let i=0;i<n;i++)o[i]=Math.tanh(o[i]*g*1.06)*.97*Math.min(1,(n-i)/f);return o;
}
export const osPair=k=>[osBuild(k+0),osBuild(k+1)];
