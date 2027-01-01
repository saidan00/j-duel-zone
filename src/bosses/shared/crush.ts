/* ───── A boss's body squeezed out of shape ─────
   CRUSH_VS goes into the vertex shader of a boss made of rigid blocks. p and n are in the torso's frame, the same frame as the bag's, so the numbers keep the layout of the finisher's crush().
   uCr: the 16 numbers of crush() in BAG_VS (engine/webgl.ts), uCr[1].w 0 means not squeezed. uSw: how many radians the surface is wrung around the hit.
   armor() is the boss's own reading of those numbers: only the front of the body caves in (fists held out in front stay whole), the plates buckle into a crater with a raised lip, and the two ends tip toward the player rigidly so the head keeps its shape */
import {CRUSH} from '../../engine/webgl.ts';
export const CRUSH_VS=`uniform vec4 uCr[4]; uniform float uSw;
${CRUSH}
vec3 armor(vec3 p,vec3 n){
  vec3 C=uCr[0].xyz,F=uCr[1].xyz,H=normalize(vec3(F.x,0,F.z)),X=cross(vec3(0,1,0),H); float D=uCr[0].w,R=uCr[1].w,W=uCr[2].w,sd=uCr[3].w;
  vec3 d=p-C; float z=dot(d,F),x=dot(d,X),s=d.y,l=length(vec2(x,s)),q=l/R,a=atan(x,s),m=smoothstep(-.55,-.25,z),g=exp(-q*q*.95),out_=smoothstep(-.10,.45,-dot(n,F));
  float lip=exp(-(q-1.3)*(q-1.3)*6.)*out_; // plates at the rim of the crater are shoved out
  vec3 r=p+m*(F*D*g*mix(.30,1.,1.-smoothstep(.10,.75,z))-F*D*.30*lip+(X*x+vec3(0,s,0))*D*.40*exp(-q*q*.7));
  float w=smoothstep(.20,.65,q)*exp(-max(q-1.15,0.)*2.2)*m*out_,c=fold(a*7./6.2831853+.16*sin(a*3.+sd)+.06*sin(q*5.+sd*2.)); // radial buckles: the swirl below winds them into a drain
  r+=n*W*w*(.028-.085*c); K=clamp(W*w*c*1.15+g*m*out_*D*1.3,0.,1.);
  float e=(l-uCr[2].y)/.13; r+=n*uCr[2].z*m*(exp(-e*e)-.5*exp(-(e+1.8)*(e+1.8))); // shock wave running outward
  if(uSw!=0.){ vec3 v=r-C,o=v-F*dot(v,F); float t=uSw*exp(-q*q*.95)*m*(1.-smoothstep(.50,.85,abs(p.x)))*smoothstep(-.70,-.25,p.y),co=cos(t),si=sin(t); r+=o*(co-1.)+cross(F,o)*si; }
  float k=clamp(-s-.75,0.,2.2),tw=uCr[3].x*k,co=cos(tw),si=sin(tw); r.xz=vec2(co*r.x+si*r.z,-si*r.x+co*r.z); r-=H*uCr[3].y*k*k*.45; // the armor skirt wrings and whips
  float th=uCr[2].x,an=th*smoothstep(0.,.85,abs(s))*(s>0.?1.:-.45),ca=cos(an),sa=sin(an),u=dot(r,H),y=r.y-C.y; // beyond .85 from the hit the turn is the same everywhere: head and hips move as solid pieces
  return r+H*(u*ca-y*sa-u+th*.25*exp(-s*s*1.3))+vec3(0,u*sa+y*ca-y,0);
}
vec3 deform(vec3 p,vec3 n){ return armor(p,n); }
`;
/** What the body is squeezed by this frame: v is uCr, swirl is uSw */
export interface Squeeze { v: ArrayLike<number>; swirl: number }
