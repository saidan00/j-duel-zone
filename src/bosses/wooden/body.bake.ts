// Wooden fighter meshes. Pure code, also runs in the worker: imports only from *.bake.ts files (or core/math.ts)
import {clamp} from '../../core/num.bake.ts';
import {cap,ell,netData,root,smin} from '../../engine/mesh.bake.ts';
import {both,headData} from './head.bake.ts';
export const duTorsoSDF=(x:number,y:number,z:number)=>{const X=Math.abs(x);
  let b=smin(ell(x,y,z,0,.44,-.02,.56,.40,.37),ell(x,y,z,0,-.20,0,.39,.52,.34),.16);b=smin(b,cap(X,y,z,[0,.80,-.04],[.50,.64,-.03],.15,.16),.12); // chest, belly, shoulders
  b=smin(b,ell(X,y,z,.20,.46,.20,.24,.24,.20),.05);b=smin(b,cap(x,y,z,[0,.78,-.02],[0,1.0,0],.15,.13),.05); // two chest armor plates, neck
  const r=((y+.72)%.15+.15)%.15/.15;if(y<.10)b-=.020*(1-r)*clamp((.10-y)*12,0,1); // layered belly armor
  const k=Math.hypot(x,y-.30),c=Math.max(k-.165,Math.abs(z-.36)-.085);b=smin(b,c,.02); // rim around the core
  return Math.max(b,-(Math.max(k-.118,.385-z)));
};
/* Throat guard: three curved plates hanging over the top of the chest in U shapes. Part of the body and not of the head, or it would sink into the chest when the head turns */
const duGorgetSDF=(x:number,y:number,z:number)=>{const t=duTorsoSDF(x,y,z),r=root(x*1.06,y-.93),f=Math.max(0,(r-.14)/.064)%1;return Math.max(both(t-.012-.015*Math.min(f/.70,(1-f)/.30),Math.max(.14-r,r-.331,-z),.008),-t-.02)};
const duPadSDF=(x:number,y:number,z:number)=>{let d=9; // three-layer shoulder armor, x points outward
  for(let i=0;i<3;i++){const e=ell(x,y,z,.02+i*.055,-.02-i*.13,0,.25+i*.015,.24,.27+i*.01),s=Math.max(Math.abs(e+.012)-.020,-(y+.10+i*.13),-(x+.10));d=Math.min(d,s)}return smin(d,ell(x,y,z,-.03,-.02,0,.17,.17,.17),.03)};
const duUpSDF=(x:number,y:number,z:number)=>Math.min(smin(cap(x,y,z,[0,0,0],[0,0,.66],.120,.098),ell(x,y,z,0,0,.30,.135,.135,.25),.05),Math.max(Math.abs(z-.50)-.035,Math.hypot(x,y)-.130));
const duForeSDF=(x:number,y:number,z:number)=>{ // elbow at z=0, wrist z=.70, fist center z=.92
  let g=cap(x,y,z,[0,0,0],[0,0,.68],.118,.150);g=smin(g,Math.max(Math.abs(z-.66)-.045,Math.hypot(x,y)-.185),.02);g=Math.min(g,Math.max(Math.abs(z-.16)-.03,Math.hypot(x,y)-.150));
  g=smin(g,cap(x,y,z,[0,.13,.20],[0,.15,.60],.030,.055),.03); // armor ridges on the back of the hand
  let f=ell(x,y,z,0,0,.88,.190,.165,.175);for(let i=0;i<4;i++){const a=-.126+i*.084;f=smin(f,cap(x,y,z,[a,.075,.98],[a,-.085,1.02],.058,.052),.018)}
  f=smin(f,cap(x,y,z,[-.17,-.02,.86],[-.06,-.145,.99],.060,.050),.02);return smin(g,f,.03);
};
const duSkirtSDF=(x:number,y:number,z:number)=>{const q=Math.hypot(x,z),a=Math.atan2(x,z),t=clamp(-y/2.4,0,1),R=.36+.52*Math.pow(t,.8)+.030*Math.cos(a*9)*clamp(-y*3,0,1);return Math.max((q-R)*.8,y-.02,-y-2.4)};
export const duData=(k:string)=>k==='torso'?netData(duTorsoSDF,[-.76,-.80,-.50],[.76,1.14,.56],.032):k==='head'?headData():k==='gorget'?netData(duGorgetSDF,[-.36,.55,-.04],[.36,.96,.42],.0125,.006):k==='pad'?netData(duPadSDF,[-.26,-.50,-.34],[.48,.28,.34],.022)
  :k==='up'?netData(duUpSDF,[-.18,-.18,-.16],[.18,.18,.80],.022):k==='fore'?netData(duForeSDF,[-.28,-.26,-.16],[.28,.26,1.14],.019):netData(duSkirtSDF,[-1,-2.46,-1],[1,.08,1],.062);
