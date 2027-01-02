// Sounds of the Guardian: bronze, and the drum it carries as a shield. Pure code, also runs in the worker: imports only from *.bake.ts files (or core/math.ts)
import {rnd} from '../../core/num.bake.ts';
import {KIT_SR,boom,decay,filt,finish,mixIn,noiseArr} from '../../engine/sound.bake.ts';
export const GUARD_LEN={bell:.9,gong:1.5,gongopen:1.6,gongburst:2.0,clank:.5,skin:.45,edge:.14};
export type GuardSound=keyof typeof GUARD_LEN;
export function guardSound(k:GuardSound){
  const S=KIT_SR,n=GUARD_LEN[k]*S|0,o=new Float32Array(n),N=()=>noiseArr(n);
  // thick bronze: its partials do not fit together, and two nearly equal ones beat against each other
  const bronze=(f0:number,g:number,long:number,at=0)=>{const a=at*S|0;for(const[r,v,t]of[[1,1,1],[1.51,.55,.72],[2.03,.80,.55],[2.74,.60,.38],[3.62,.42,.24],[4.85,.30,.14],[6.3,.20,.08]]as const)for(const d of[.997,1.003]){const w=2*Math.PI*f0*r*d/S,p=rnd(0,6);for(let i=a;i<n;i++){const u=i-a;o[i]!+=g*v*.5*Math.sin(w*u+p)*Math.exp(-u/(t*long*S))*Math.min(1,u/14)}}};
  if(k==='bell'){bronze(233,.8,.26);mixIn(o,decay(filt(N(),'band',1500,1),.012),1.3);mixIn(o,boom(n,150,70,.02,.06),1);return finish(o,1.5)}
  if(k==='gong'){bronze(131,.9,.42);mixIn(o,boom(n,138,58,.05,.42),2.6);mixIn(o,decay(filt(N(),'low',900,.8),.03),1.8);return finish(o,1.9)}
  if(k==='gongopen'){bronze(131,.7,.5);bronze(349,.45,.3,.02);mixIn(o,boom(n,170,46,.07,.5),2.8);mixIn(o,decay(filt(N(),'band',2100,.8,500,.3),.14),1.7);return finish(o,2.1)}
  if(k==='gongburst'){bronze(110,.8,.6);mixIn(o,decay(N(),.010),2.6);mixIn(o,boom(n,180,32,.09,.6),3);for(let j=0;j<12;j++){const at=.06+.9*Math.pow(j/12,1.3)+rnd(0,.03);bronze(rnd(420,1150),.34*Math.exp(-at*2.4),.10,at)}mixIn(o,decay(filt(N(),'low',4200,.8,240,.8),.24),2);return finish(o,2.2,1)}
  if(k==='clank'){bronze(410,.5,.10);bronze(587,.35,.07,.07);const c=filt(N(),'band',620,2.2,1100,.3);for(let i=0;i<n;i++)c[i]!*=Math.sin(Math.PI*Math.min(1,i/S/.34));mixIn(o,c,1.2);return finish(o,1.3)}
  if(k==='skin'){mixIn(o,boom(n,190,92,.028,.13),2.4);mixIn(o,decay(filt(N(),'low',1700,.8),.012),1.5);bronze(262,.10,.16);return finish(o,1.6)}
  bronze(880,.5,.035);mixIn(o,decay(filt(N(),'band',3100,1.4),.007),1.5);return finish(o,1.3); // edge: a stick on the rim of the drum
}
