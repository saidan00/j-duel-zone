// Wind, bubbles, popping embers: sound baking tools. Pure code, also runs in the worker: imports only from *.bake.ts files (or core/math.ts)
// @ts-nocheck
import {clamp,lerp,rnd} from '../../core/num.bake.ts';
import {KIT_SR,filt,finish,mixIn,noiseArr} from '../../engine/sound.bake.ts';
export const wsLen=s=>s*KIT_SR|0;
export const wsShape=(x,f)=>{for(let i=0;i<x.length;i++)x[i]*=f(i/KIT_SR);return x};
export const hump=(a,d)=>t=>t<a?Math.sin(Math.PI/2*t/a)**2:Math.exp(-(t-a)/d); // rises over a seconds then decays by d
export const swell=(a,d)=>t=>t<a?(t/a)**2:Math.exp(-(t-a)/d); // swells gradually, for forming the hand sign
export const flutter=(hz,k)=>{const v=Array.from({length:64},Math.random);return t=>{const p=t*hz,i=p|0,f=p-i;return 1-k*lerp(v[i%64],v[(i+1)%64],f*f*(3-2*f))}}; // random fluttering hz times per second, depth k
export const wsAir=(s,type,f0,f1,q,sweep,...env)=>wsShape(filt(noiseArr(wsLen(s)),type,f0,q,f1,sweep),t=>env.reduce((a,e)=>a*e(t),1));
export function bubbles(o,n,at,f0,f1,v){ // each bubble is a very short "plop"; big bubbles are low and ring long, pitch creeps up as they rise
  for(let i=0;i<n;i++){const s=wsLen(at()),f=f0*Math.pow(f1/f0,Math.random()),tau=clamp(13/f,.003,.035),up=rnd(2,16),g=v*rnd(.35,1)*Math.pow(f0/f,.35),m=Math.min(o.length-s,wsLen(tau*6));let ph=0;
    for(let j=0;j<m;j++){const t=j/KIT_SR;ph+=2*Math.PI*f*(1+up*t)/KIT_SR;o[s+j]+=Math.sin(ph)*g*Math.exp(-t/tau)*Math.min(1,t/.0008)}}
}
export function crackle(o,n,at,v){ // popping embers: mostly tiny, occasionally one loud
  for(let i=0;i<n;i++){const s=wsLen(at()),m=Math.min(o.length-s,wsLen(rnd(.0015,.009))),w=2*Math.PI*rnd(900,4600)/KIT_SR,g=v*(.12+.88*Math.random()**4);for(let j=0;j<m;j++)o[s+j]+=((Math.random()*2-1)*.7+Math.sin(j*w)*.5)*Math.exp(-5*j/m)*g}
}
export const wsMix=(s,drive,...parts)=>{const o=new Float32Array(wsLen(s));for(const[x,g,at]of parts)typeof x==='function'?x(o):mixIn(o,x,g,at||0);return finish(o,drive,.95)};
