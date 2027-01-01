// Sound of Sixty-Four Strikes. Pure code, also runs in a worker: imports only from *.bake.ts files (or core/math.ts)
// @ts-nocheck
import {rnd} from '../core/num.bake.ts';
import {KIT_SR,boom,decay,filt,finish,mixIn,noiseArr,pitch} from '../engine/sound.bake.ts';
import {PACK} from '../engine/sample.bake.ts';
import {flutter,hump,swell,wsAir,wsLen,wsMix} from '../stances/weaving/air.bake.ts';
export const PM_SEAL={LEN:1.90,T0:.40}; // seconds: total length, how long the charge lasts before it bursts (exactly when the formation appears)
const pmModes=(s,f0,list,bend=0)=>{const y=new Float32Array(wsLen(s));for(const[k,g,tau,ph=0]of list){const m=Math.min(y.length,wsLen(tau*7)),d=Math.exp(-1/(tau*KIT_SR));let a=Math.cos(ph)*g,b=Math.sin(ph)*g,c=1,s=0;for(let i=0;i<m;i++){if(i%32===0&&(i===0||bend&&i<9000)){const q=2*Math.PI*f0*k*(1+bend*Math.exp(-i/KIT_SR/.028))/KIT_SR;c=Math.cos(q)*d;s=Math.sin(q)*d}const v=a*c-b*s;b=a*s+b*c;a=v;y[i]+=i<53?b*i/53:b}}return y}; // a struck object vibrating in several modes at once: [frequency multiple, loudness, decay time, phase]
const pmTaiko=(f0,v)=>pmModes(1.1,f0,[[1,1,.24*v+.05],[1.593,.55,.15*v+.03],[2.136,.34,.09*v+.02],[2.296,.25,.08*v+.02],[2.653,.18,.06],[2.918,.14,.05],[3.6,.10,.035]],.22); // round leather drumhead
function pmSealSide(c){
  const n=wsLen(PM_SEAL.LEN),o=new Float32Array(n),T=PM_SEAL.T0,add1=(x,g,at=0)=>mixIn(o,x,g,at),R=()=>rnd(0,6.28);
  // charge: a drum roll speeding up, a deep inhale swelling and then cut off dead
  const roll=pmTaiko(56,.35);[0,.105,.190,.255,.303,.338,.364].forEach((at,i)=>{const v=.24+.075*i;add1(pitch(roll,rnd(.98,1.03)),v,at+.004);add1(wsAir(.08,'low',700,240,.8,.05,hump(.003,.016)),v*.9,at+.004)});
  add1(wsAir(T,'low',150,620,.9,T,swell(T-.030,.007),flutter(19,.35)),2.0);add1(wsAir(T,'band',420,1700,1.1,T,swell(T-.026,.006),flutter(31,.4)),1.5);
  // burst: sharp woodblock, a real palm strike pitched down, great drum, short ringing bronze bell, compressed air rushing out
  add1(decay(filt(noiseArr(wsLen(.05)),'band',2500,.8),.0030),3.4,T);add1(wsAir(.3,'high',2400,2400,.7,0,hump(.0009,.026),flutter(190,.5)),1.35,T);add1(pmModes(.12,1180,[[1,.5,.012],[1.62,.42,.010],[2.41,.30,.008],[3.3,.18,.006]]),1.15,T);
  add1(pitch(PACK.a,.86),.95,T);add1(pitch(PACK.b,.70),.75,T);add1(pmTaiko(61,.80),1.25,T);
  add1(pmModes(1.4,174,[[1,.42,.26,1],[1.012,.36,.25,2],[1.83,.42,.25,R()],[1.857,.36,.24,R()],[2.71,.44,.22,R()],[2.744,.34,.21,R()],[3.94,.36,.19,R()],[3.99,.30,.18,R()],[5.38,.28,.15,R()],[5.45,.22,.14,R()],[6.93,.22,.12,R()],[8.77,.17,.09,R()],[11.2,.12,.06,R()],[14.1,.08,.045,R()]]),1.05,T+.002);
  add1(wsAir(.9,'low',5600,240,.7,.32,hump(.004,.115),flutter(24,.4)),1.15,T);add1(wsAir(.5,'band',950,320,.9,.3,hump(.012,.11),flutter(17,.5)),1.0,T);
  // tail: wind gliding away, shimmering like a breeze through distant clusters of wind chimes, only airiness that never becomes a note
  add1(wsAir(1.45,'band',1900,620,1.5,1.2,hump(.20,.30),flutter(8,.55),flutter(27,.3)),.48,T+.03);add1(wsAir(1.45,'band',620,1500,2.2,1.0,hump(.36,.26),flutter(6,.6)),.80,T+.03);
  for(const[f,g]of[[3150,1.5],[4400,1.9],[5900,2.1],[7700,2.0]])add1(wsAir(1.40,'band',f*rnd(.95,1.05),f*rnd(.95,1.12),11,1.2,hump(.26,.34),flutter(15,.95),flutter(43,.5)),g,T+.05);
  for(let i=0;i<n;i++)o[i]*=Math.min(1,(n-i)/(KIT_SR*.35));return o;
}
function pmSealSound(){const a=pmSealSide(0),b=pmSealSide(1),o=new Float32Array(a.length*2);o.set(a);o.set(b,a.length);return finish(o,1.7,.95)}
export const palmSound=k=>k==='seal'?pmSealSound():k==='poke'?wsMix(.15,1.8,[decay(filt(noiseArr(wsLen(.03)),'high',4200*rnd(.92,1.08),.8),.0022),2.4],[wsAir(.12,'band',7600,2600,1.6,.04,hump(.004,.012)),1.1],[pitch(PACK.a,rnd(1.72,1.88)),.85],[boom(wsLen(.09),300,150,.010,.016),.55]):wsMix(.22,1.7,[decay(filt(noiseArr(wsLen(.06)),'band',2300*rnd(.9,1.1),.8),.0065),2.2],[pitch(PACK.a,rnd(1.24,1.36)),1],[wsAir(.18,'band',4200,1100,1.1,.07,hump(.002,.026)),.7],[boom(wsLen(.16),200,92,.018,.034),.65]);
