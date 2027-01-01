// Glove mesh. Pure code, also runs in the worker: imports only from *.bake.ts files (or core/math.ts)
// @ts-nocheck
import {cap,ell,netData,smin} from './mesh.bake.ts';
/* Glove: an SDF solid then meshed with surface nets. x = thumb side, y = back of the hand, z = punch direction */
const gloveSDF=(()=>{
  return(x,y,z)=>{
    let d=smin(ell(x,y,z,-.005,.018,.0,.158,.130,.225),ell(x,y,z,-.012,.022,.130,.176,.150,.160),.09);
    d=smin(d,cap(x,y,z,[-.095,-.080,.105],[.070,-.080,.110],.083,.083),.045);
    const th=smin(cap(x,y,z,[.085,-.020,-.125],[.178,-.022,.000],.058,.064),cap(x,y,z,[.178,-.022,.000],[.158,-.040,.135],.064,.056),.03);
    d=smin(d,th,.020);
    let c=cap(x,y*1.06,z,[0,0,-.10],[0,0,-.40],.108,.140);
    const e=-(z+.37);c=Math.max(c,e)+Math.max(0,.015-Math.abs(c-e))*.3;
    d=smin(d,c,.05);
    return d+.007*Math.exp(-(((z+.175)/.022)**2))+.003*Math.exp(-(((z+.315)/.020)**2));
  };
})();
export const gloveData=()=>netData(gloveSDF,[-.27,-.24,-.41],[.29,.24,.34],.0125);
