// Blast wave and metal sound. Pure code, also runs in a worker: only import from *.bake.ts files (or core/math.ts)
// @ts-nocheck
import {KIT_SR} from '../../engine/sound.bake.ts';
export const osWave=(n,s)=>{const y=new Float32Array(n),N=s*KIT_SR|0;for(let i=0;i<N;i++)y[i]=1-2*i/N;return y}; // N-shaped pressure wave: jumps up, drops down, bounces back
export const osPing=(n,f,list,at,v)=>{const y=new Float32Array(n),s=at*KIT_SR|0;for(const[r,g,tau]of list){const w=2*Math.PI*f*r/KIT_SR,p=r*5;for(let i=s;i<n&&i-s<tau*KIT_SR*7;i++)y[i]+=Math.sin((i-s)*w+p)*g*v*Math.exp(-(i-s)/KIT_SR/tau)*Math.min(1,(i-s)/20)}return y},OS_STEEL=[[1,.8,.05],[1.41,.9,.045],[1.97,1,.036],[2.58,.8,.028],[3.33,.6,.02],[4.27,.45,.014]];
