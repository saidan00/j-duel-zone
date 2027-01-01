// Waveform filtering and mixing, shared by all sounds. Pure code, also runs in the worker: imports only from *.bake.ts files (or core/math.ts)
// @ts-nocheck
export const KIT_SR=44100;
export const noiseArr=n=>{const a=new Float32Array(n);for(let i=0;i<n;i++)a[i]=Math.random()*2-1;return a};
export function filt(x,type,f0,q=.7,f1=f0,sweep=0){ // 2-pole filter; f0→f1 over sweep seconds
  const y=new Float32Array(x.length);let a=0,b=0,g,k=1/q,a1,a2,a3;
  for(let i=0;i<x.length;i++){
    if(i%32===0&&(i===0||sweep)){const u=sweep?Math.min(1,i/KIT_SR/sweep):0;g=Math.tan(Math.PI*Math.min(.45,f0*Math.pow(f1/f0,u)/KIT_SR));a1=1/(1+g*(g+k));a2=g*a1;a3=g*a2}
    const v3=x[i]-b,v1=a1*a+a2*v3,v2=b+a2*a+a3*v3;a=2*v1-a;b=2*v2-b;y[i]=type==='low'?v2:type==='band'?v1*k:x[i]-k*v1-v2;
  }return y;
}
export const decay=(x,tau,at=0)=>{const s=at*KIT_SR|0,y=new Float32Array(x.length);for(let i=s;i<x.length;i++){const t=(i-s)/KIT_SR;y[i]=x[i]*Math.exp(-t/tau)*Math.min(1,t/.0004)}return y};
export const mixIn=(o,x,g,at=0)=>{const s=at*KIT_SR|0;for(let i=0;i<x.length&&i+s<o.length;i++)o[i+s]+=x[i]*g};
export const finish=(o,drive,pk=.98)=>{let m=0;for(const v of o)m=Math.max(m,Math.abs(v));let k=0;for(let i=0;i<o.length;i++){o[i]=Math.tanh(o[i]/m*drive);k=Math.max(k,Math.abs(o[i]))}
  const n=o.length,f=KIT_SR*.03;for(let i=0;i<n;i++)o[i]*=pk/k*Math.min(1,(n-i)/f);return o};
export const boom=(n,f0,f1,bend,tau)=>{const y=new Float32Array(n);let ph=0;for(let i=0;i<n;i++){const t=i/KIT_SR;ph+=2*Math.PI*(f1+(f0-f1)*Math.exp(-t/bend))/KIT_SR;y[i]=Math.sin(ph)*Math.exp(-t/tau)*Math.min(1,t/.001)}return y};
export const pitch=(x,rate)=>{const y=new Float32Array(x.length/rate|0);for(let i=0;i<y.length;i++){const p=i*rate,j=p|0,f=p-j;y[i]=x[j]+((x[j+1]||0)-x[j])*f}return y};
