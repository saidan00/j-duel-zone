/* ───── A boss's body squeezed out of shape ─────
   CRUSH_VS goes into the vertex shader of a boss made of rigid blocks. p and n are in the torso's frame, the same frame as the bag's, so a finisher's crush() numbers work unchanged.
   uCr: the 16 numbers of crush() in BAG_VS (engine/webgl.ts), uCr[1].w 0 means not squeezed. uSw: how many radians the surface is wrung around the hit */
import {CRUSH} from '../../engine/webgl.ts';
export const CRUSH_VS=`uniform vec4 uCr[4]; uniform float uSw;
${CRUSH}
vec3 deform(vec3 p,vec3 n){
  if(uSw!=0.){ vec3 F=uCr[1].xyz,d=p-uCr[0].xyz,a=F*dot(d,F),r=d-a; float q=dot(r,r)/(uCr[1].w*uCr[1].w),w=uSw*exp(-q*.9),c=cos(w),s=sin(w); p+=r*(c-1.)+cross(F,r)*s; }
  return crush(p,n);
}
`;
/** What the body is squeezed by this frame: v is uCr, swirl is uSw */
export interface Squeeze { v: ArrayLike<number>; swirl: number }
