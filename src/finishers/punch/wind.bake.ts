// Frequency-sweeping filter and wind gusts. Pure code, also runs in a worker: imports only from *.bake.ts files (or core/math.ts)
// @ts-nocheck
import {clamp} from '../../core/num.bake.ts';
import {KIT_SR,filt,noiseArr} from '../../engine/sound.bake.ts';
export function filtBy(x,type,fAt,q){ // like filt, but the frequency follows the function fAt(seconds)
  const y=new Float32Array(x.length),k=1/q;let a=0,b=0,a1,a2,a3;
  for(let i=0;i<x.length;i++){
    if(i%32===0){const g=Math.tan(Math.PI*clamp(fAt(i/KIT_SR),20,KIT_SR*.45)/KIT_SR);a1=1/(1+g*(g+k));a2=g*a1;a3=g*a2}
    const v3=x[i]-b,v1=a1*a+a2*v3,v2=b+a2*a+a3*v3;a=2*v1-a;b=2*v2-b;y[i]=type==='low'?v2:type==='band'?v1*k:x[i]-k*v1-v2;
  }return y;
}
export const gust=(n,f)=>{const y=filt(noiseArr(n),'low',f,.6);let m=0;for(const v of y)m+=v*v;m=1/Math.sqrt(m/n);for(let i=0;i<n;i++)y[i]=clamp(y[i]*m*.5,-1,1);return y}; // wind gusts: slow random fluctuation, from -1 to 1
export const shape=(x,fn)=>{for(let i=0;i<x.length;i++)x[i]*=fn(i/KIT_SR);return x};
