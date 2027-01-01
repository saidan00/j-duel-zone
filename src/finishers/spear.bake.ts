// Bird sound of Thunder Spear. Pure code, also runs in a worker: imports only from *.bake.ts files (or core/math.ts)
// @ts-nocheck
import {rnd} from '../core/num.bake.ts';
import {KIT_SR} from '../engine/sound.bake.ts';
export function tsBirds(){
  const n=KIT_SR*2,ch=[new Float32Array(n),new Float32Array(n)];
  for(let q=0;q<28;q++){const f=rnd(2500,6600),gap=rnd(.045,.10),pan=rnd(.1,.9),v=rnd(.5,1)*Math.sqrt(3200/f);
    for(let t=rnd(0,gap);t<2;t+=gap*rnd(.85,1.2)){if(Math.random()<.14)continue;const m=rnd(.020,.044)*KIT_SR|0,s=t*KIT_SR|0,f0=f*rnd(1.15,1.5),f1=f*rnd(.72,.95);let ph=0;
      for(let i=0;i<m;i++){const k=i/m,e=Math.sin(Math.PI*k),y=(Math.sin(ph)+.35*Math.sin(2*ph))*e*e*v,j=(s+i)%n;ph+=2*Math.PI*(f0+(f1-f0)*k)/KIT_SR;ch[0][j]+=y*(1-pan);ch[1][j]+=y*pan}}}
  for(let i=0;i<220;i++){const s=Math.random()*n|0,m=rnd(.002,.010)*KIT_SR|0,v=rnd(1,4),pan=Math.random();let o=0;for(let j=0;j<m;j++){const w=Math.random()*2-1,y=(w-o)*Math.exp(-5*j/m)*v;o=w;ch[0][(s+j)%n]+=y*(1-pan);ch[1][(s+j)%n]+=y*pan}}
  let pk=0;for(const c of ch)for(let i=0;i<n;i++){c[i]=Math.tanh(c[i]*.30*(.74+.26*Math.tanh(4*Math.sin(2*Math.PI*100*i/KIT_SR))));pk=Math.max(pk,Math.abs(c[i]))}
  for(const c of ch)for(let i=0;i<n;i++)c[i]*=.9/pk;return ch;
}
