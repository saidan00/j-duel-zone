// @ts-nocheck
import {BH,BR,HALF,grid} from '../../engine/webgl.ts';
let mesh=null;export const osBagMesh=()=>mesh||(mesh=(()=>{ // same profile as bagMesh but several times finer so the wrinkles are clear
  const c=.085,L=[BR-c,c*Math.PI/2,BH-2*c],T=2*(L[0]+L[1])+L[2],pf=u=>{let s=u*T,m=1;if(s>T/2){s=T-s;m=-1}if(s<L[0])return[s,-HALF*m,0,-m];s-=L[0];if(s<L[1]){const a=s/c;return[BR-c+c*Math.sin(a),(-HALF+c-c*Math.cos(a))*m,Math.sin(a),-Math.cos(a)*m]}return[BR,(-HALF+c+s-L[1])*m,1,0]};
  return grid(176,168,(u,v)=>{const q=pf(u),a=v*2*Math.PI+Math.PI,s=Math.sin(a),k=Math.cos(a);return[[q[0]*s,q[1],q[0]*k],[q[2]*s,q[3],q[2]*k]]})})());
