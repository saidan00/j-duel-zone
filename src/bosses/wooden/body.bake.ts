// Wooden fighter meshes. Pure code, also runs in the worker: imports only from *.bake.ts files (or core/math.ts)
import {clamp} from '../../core/num.bake.ts';
import {cap,ell,netData,smin} from '../../engine/mesh.bake.ts';
export const duTorsoSDF=(x:number,y:number,z:number)=>{const X=Math.abs(x);
  let b=smin(ell(x,y,z,0,.44,-.02,.56,.40,.37),ell(x,y,z,0,-.20,0,.39,.52,.34),.16);b=smin(b,cap(X,y,z,[0,.80,-.04],[.50,.64,-.03],.15,.16),.12); // chest, belly, shoulders
  b=smin(b,ell(X,y,z,.20,.46,.20,.24,.24,.20),.05);b=smin(b,cap(x,y,z,[0,.78,-.02],[0,1.0,0],.15,.13),.05); // two chest armor plates, neck
  const r=((y+.72)%.15+.15)%.15/.15;if(y<.10)b-=.020*(1-r)*clamp((.10-y)*12,0,1); // layered belly armor
  const k=Math.hypot(x,y-.30),c=Math.max(k-.165,Math.abs(z-.36)-.085);b=smin(b,c,.02); // rim around the core
  return Math.max(b,-(Math.max(k-.118,.385-z)));
};
const duHeadSDF=(x:number,y:number,z:number)=>{const X=Math.abs(x);
  let h=smin(ell(x,y,z,0,.06,-.01,.245,.25,.265),cap(x,y,z,[0,-.10,.07],[0,-.19,.11],.155,.095),.06); // hat, mask
  const q=Math.hypot(x,z+.02),f=y+.02+.55*Math.max(0,q-.22)-.06*clamp(z*4,0,1),br=Math.max(Math.abs(f)-.022,q-.40,.20-q);h=smin(h,z>.10?Math.max(br,q-.315):br,.03); // flared hat brim, short at the front
  h=smin(h,cap(X,y,z,[.06,.17,.20],[.24,.36,.17],.042,.034),.03);h=smin(h,cap(X,y,z,[.24,.36,.17],[.27,.66,.10],.034,.006),.03); // horns
  return Math.max(h,-(cap(X,y,z,[.045,-.030,.30],[.135,-.002,.25],.021,.030))); // eye slits
};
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
export const duData=(k:string)=>k==='torso'?netData(duTorsoSDF,[-.76,-.80,-.50],[.76,1.14,.56],.032):k==='head'?netData(duHeadSDF,[-.46,-.36,-.48],[.46,.72,.42],.021):k==='pad'?netData(duPadSDF,[-.26,-.50,-.34],[.48,.28,.34],.022)
  :k==='up'?netData(duUpSDF,[-.18,-.18,-.16],[.18,.18,.80],.022):k==='fore'?netData(duForeSDF,[-.28,-.26,-.16],[.28,.26,1.14],.019):netData(duSkirtSDF,[-1,-2.46,-1],[1,.08,1],.062);
