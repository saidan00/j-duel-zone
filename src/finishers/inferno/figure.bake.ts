// Mesh of the archer silhouette. Pure code, also runs in a worker: imports only from *.bake.ts files (or core/math.ts)
// @ts-nocheck
import {cap,ell,netData,smin} from '../../engine/mesh.bake.ts';
const IA_HAIR=[[[.02,.74,.0],[.30,.98,.05],.13],[[-.10,.72,.04],[.04,1.02,.0],.11],[[.12,.70,.08],[.50,.88,.12],.13],[[.14,.64,-.08],[.52,.98,-.14],.12],[[.18,.56,.06],[.60,.68,.05],.13],[[.18,.48,-.02],[.54,.48,-.06],.12],[[.14,.40,.08],[.42,.32,.10],.10],[[-.18,.68,.05],[-.30,.80,.05],.07]]; // [root, tip, root radius]: tufts of hair flicked back
const iaHeadSDF=(x,y,z)=>{
  let h=smin(ell(x,y,z,.02,.54,0,.265,.27,.215),cap(x,y,z,[-.09,.40,0],[-.175,.285,0],.125,.072),.09);h=smin(h,cap(x,y,z,[-.245,.50,0],[-.285,.435,0],.022,.034),.05); // skull, jaw, nose
  let g=9;for(const[a,b,r]of IA_HAIR)g=smin(g,cap(x,y,z,a,b,r,.004),.03);h=smin(h,g,.03);
  return smin(h,cap(x,y,z,[.07,.34,0],[.13,.0,0],.120,.150),.08);
};
const iaTorsoSDF=(x,y,z)=>{ // built separately from the head: coarser mesh, the neck is in both so they join seamlessly
  let b=smin(ell(x,y,z,.13,-.40,.02,.285,.43,.40),cap(x,y,z,[-.01,-.15,.40],[.28,-.13,-.36],.165,.165),.16);b=smin(b,cap(x,y,z,[.12,.02,.0],[.02,-.10,.34],.10,.08),.10);b=smin(b,cap(x,y,z,[.14,.02,.0],[.27,-.09,-.32],.10,.08),.10); // rib cage, shoulders, trapezius
  b=smin(b,cap(x,y,z,[.07,.34,0],[.13,.0,0],.120,.150),.06);b=smin(b,ell(x,y,z,-.075,-.33,.17,.13,.17,.20),.07);b=smin(b,ell(x,y,z,.15,-.98,0,.205,.42,.275),.14);b=smin(b,ell(x,y,z,.16,-1.55,0,.27,.36,.33),.12);b=smin(b,cap(x,y,z*.86,[.16,-1.6,0],[.24,-2.9,0],.25,.30),.12);return b;
};
const iaUpSDF=(x,y,z)=>smin(smin(ell(x,y,z,0,.012,.07,.172,.178,.235),cap(x,y,z,[0,0,.05],[0,0,.86],.135,.108),.07),smin(ell(x,y,z,.0,.055,.44,.095,.105,.25),ell(x,y,z,.0,-.060,.40,.10,.105,.28),.04),.05), // upper arm: deltoid, biceps, triceps
  iaLoSDF=(x,y,z)=>smin(cap(x,y,z,[0,0,0],[0,0,.78],.108,.082),smin(ell(x,y,z,.030,.028,.20,.105,.095,.25),ell(x,y,z,-.035,-.015,.22,.095,.095,.27),.05),.06);
export const iaFigData=k=>k==='head'?netData(iaHeadSDF,[-.42,-.02,-.34],[1.06,1.10,.34],.029):k==='torso'?netData(iaTorsoSDF,[-.34,-2.80,-.62],[.70,.36,.68],.042):k==='up'?netData(iaUpSDF,[-.26,-.26,-.24],[.26,.26,1.04],.030):netData(iaLoSDF,[-.22,-.22,-.18],[.22,.22,.92],.027);
