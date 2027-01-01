// Fist mesh of Punch Seriously. Pure code, also runs in a worker: imports only from *.bake.ts files (or core/math.ts)
// @ts-nocheck
import {clamp,lerp} from '../../core/num.bake.ts';
import {cap,ell,netData,root,smin} from '../../engine/mesh.bake.ts';
/* Right fist seen from the target: x = index finger side, y = back of the hand, z = toward the viewer */
const fistSDF=(()=>{
  // [x, knuckle y z, middle joint y z, radius]
  const F=[[.325,.185,.130,-.185,.215,.112],[.107,.235,.165,-.210,.250,.118],[-.112,.200,.135,-.195,.220,.112],[-.318,.115,.055,-.150,.140,.098]];
  const slab=(x,y,z,A,B,r1,r2)=>{ // like cap() but with a rounded-square cross section, giving flat finger segment faces
    const by=B[1]-A[1],bz=B[2]-A[2],bx=B[0]-A[0],px=x-A[0],py=y-A[1],pz=z-A[2],t=clamp((px*bx+py*by+pz*bz)/(bx*bx+by*by+bz*bz),0,1);
    const gx=px-bx*t,g=root(py-by*t,pz-bz*t);return Math.sqrt(root(gx*gx,g*g))-lerp(r1,r2,t)};
  return(x,y,z)=>{
    let f=9,k=9;
    for(const[a,ky,kz,py,pz,r]of F){
      let d=slab(x,y,z,[a,ky,kz],[a*.985,py,pz],r*1.03,r*.95);                       // proximal segment: front face of the fist
      d=smin(d,slab(x,y,z,[a*.985,py,pz],[a*.93,py-.045,pz-.30],r*.95,r*.88),.03);     // middle segment folding back
      f=smin(f,d,.010);k=smin(k,root(x-a,y-ky-.012,z-kz+.030)-r*1.13,.05);       // raised knuckle
    }
    let h=smin(ell(x,y,z,-.005,.030,-.24,.435,.225,.36),cap(x,y,z,[0,.0,-.40],[0,-.03,-1.15],.225,.255),.14);
    h=smin(h,ell(x,y,z,.25,-.14,-.20,.20,.17,.24),.08);                                // thumb mound
    h=smin(h,k,.07);
    let d=smin(h,f,.022);
    let t=cap(x,y,z,[.40,-.08,-.22],[.435,-.215,.05],.122,.112);                      // the thumb wraps across below the index and middle fingers
    t=smin(t,cap(x,y,z,[.435,-.215,.05],[.245,-.350,.215],.110,.104),.030);
    t=smin(t,cap(x,y,z,[.245,-.350,.215],[.015,-.372,.225],.106,.086),.012);
    return smin(d,t,.014)+.010*Math.exp(-(((z+.74)/.03)**2));
  };
})();
export const fistData=()=>netData(fistSDF,[-.50,-.52,-1.10],[.60,.42,.42],.024);
