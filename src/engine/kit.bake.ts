// The Refined style sound kit. Pure code, also runs in the worker: imports only from *.bake.ts files (or core/math.ts)
// @ts-nocheck
import {rnd} from '../core/num.bake.ts';
import {KIT_SR,boom,decay,filt,finish,mixIn,noiseArr,pitch} from './sound.bake.ts';
import {PACK} from './sample.bake.ts';
function makeMix(k){
  const n=k.len*KIT_SR|0,f=KIT_SR*.05,o=new Float32Array(n),t=rnd(.97,1.03);for(const[id,rate,g]of k.mix)mixIn(o,pitch(PACK[id],rate*t*rnd(.985,1.015)),g*rnd(.9,1.1));
  mixIn(o,filt(o,'high',1700,.7),k.air);const y=filt(o,'high',k.cut,.8);for(let i=0;i<n;i++)y[i]*=Math.min(1,(n-i)/f);return finish(y,k.drive);
}
export const MIXES={ // mix: [sound, pitch, volume]; cut: filter out below this (Hz); air: extra brightness
  straight:{len:.27,mix:[['a',1.10,1],['c',1.15,.30]],            cut:125,air:.25,drive:1.7},
  hook:    {len:.34,mix:[['a',.99,1], ['c',1,.50]],               cut:110,air:.25,drive:1.8},
  upper:   {len:.48,mix:[['a',.88,1], ['b',.95,.45],['c',.9,.30]],cut:85, air:.35,drive:1.9},
  body:    {len:.36,mix:[['a',.82,1], ['b',.85,.60]],             cut:75, air:.35,drive:1.9}
};
function makeKiBlast(){ // palm-blast style explosion: a falling screech, a boom, then a long trembling roar of energy
  const S=KIT_SR,n=S*3|0,o=new Float32Array(n);
  mixIn(o,decay(noiseArr(n),.007),3);mixIn(o,pitch(PACK.b,.72),2.4);mixIn(o,pitch(PACK.a,.7),1.6);let ph=0;const pew=new Float32Array(n);
  for(let i=0;i<S*.55;i++){const t=i/S;ph+=(110+2300*Math.exp(-t/.085))/S;pew[i]=((ph%1)*2-1)*Math.exp(-t/.13)*Math.min(1,t/.002)}mixIn(o,filt(pew,'low',3800,.8),1.1);
  mixIn(o,boom(n,190,38,.09,.55),2.6);mixIn(o,boom(n,95,42,.2,.8),1.2,.05);
  const roar=filt(noiseArr(n),'low',7500,.9,240,1.7),mid=filt(noiseArr(n),'band',2600,1,420,1.3),g=new Float32Array(n);
  for(let i=0;i<n;i++){const t=i/S,d=(.0028-.0016*Math.cos(t*2.6))*S,j=i-d|0,x=roar[i]*1.2+mid[i]*1.5;g[i]=x+(j>=0?.55*(roar[j]*1.2+mid[j]*1.5)+.2*g[j]:0)}
  for(let i=0;i<n;i++){const t=i/S;o[i]+=g[i]*1.5*Math.min(1,t/.012)*(t<.35?1:Math.exp(-(t-.35)/.62))*(.72+.28*Math.sin(t*6.283*(22-3*t)))}
  for(const[at,v]of[[.24,.8],[.43,.6],[.70,.42]]){const m=S*.5|0;mixIn(o,boom(m,150,48,.05,.13),v*1.6,at);mixIn(o,decay(filt(noiseArr(m),'low',2400,.8,300,.2),.09),v*2,at)} // chain explosions
  return finish(o,2.6,1);
}
export const kitSound=k=>k==='blast'?makeKiBlast():makeMix(MIXES[k]);
