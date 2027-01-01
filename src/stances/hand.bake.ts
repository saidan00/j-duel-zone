// Bare hand solid and mesh. Pure code, also runs in the worker: imports only from *.bake.ts files (or core/math.ts)
// @ts-nocheck
import {clamp,lerp} from '../core/num.bake.ts';
import {cap,ell,netData,root,smin} from '../engine/mesh.bake.ts';
import {add,dot,mix3,mul,norm,sub} from '../core/math.ts';
export const PALM=[[.094,.112,.42,.225,.0360],[.032,.130,.13,.255,.0370],[-.033,.122,-.15,.235,.0350],[-.091,.097,-.46,.180,.0305]]; // [base x, base z, spread, length, radius] from index to little finger
export const WRIST=[0,-.002,-.245],WRIST_R=.077,FIST_WRIST_R=.0829; // center and radius of the wrist joint (a fist has a thicker wrist); the forearm joins here, so the wrist stays seamless however it bends
export function handShape(F,T,close,S,arm){ // skeleton, nails, creases (N, J, w0, w1) and the sdf solid function
  const N={p:[],d:[],n:[],w:Array(5).fill(.0205)},J={p:[],d:[]},B=PALM.map(([x,z,s,l,r],i)=>{
    let a=0,p=[x,.006,z],d,n;const h=norm([s*S[i]*.68,0,1]),P=[p];
    [.44,.32,.23].forEach((k,q)=>{const a0=a;a+=F[i][q]*Math.PI/180;const m=(a0+a)/2;J.p.push(...p,r);J.d.push(h[0]*Math.cos(m),-Math.sin(m),h[2]*Math.cos(m));
      d=[h[0]*Math.cos(a),-Math.sin(a),h[2]*Math.cos(a)];n=[h[0]*Math.sin(a),Math.cos(a),h[2]*Math.sin(a)];p=add(p,mul(d,l*k));P.push(p)});
    N.p.push(...add(p,mul(d,.004)));N.d.push(...d);N.n.push(...n);return{P,r}});
  const[a,b,c]=T,td=norm(sub(c,b)),tw=mix3([.6,.3,.7],[.2,-.9,.5],close);N.p.push(...c);N.d.push(...td);N.n.push(...norm(sub(tw,mul(td,dot(tw,td)))));
  const w0=[0,-.002,-.12],w1=arm?add(w0,[0,Math.sin(arm[0])*arm[1],-Math.cos(arm[0])*arm[1]]):null; // the wrist and the other end of the forearm
  const gather=(x,z)=>{let q=0;for(const[x0,z0]of PALM){const k=clamp((z+.15)/(z0+.15),0,1),d=(x-x0*lerp(.34,1,k))/.0130;q+=Math.exp(-d*d)*Math.min(1,k*3.2)*(z>z0?Math.exp(-(((z-z0)/.03)**2)):1)}return q}; // extensor tendons on the back of the hand, converging toward the wrist
  const sdf=(x,y,z)=>{
    let h=smin(ell(x,y,z,0,.002,arm?.022:.015,arm?.126:.132,.053,arm?.142:.137),ell(x,y,z,arm?.004:.010,-.004,-.085,arm?.092:.100,.062,.099),.05),f=9;
    h=smin(h,arm?ell(x,y,z,.066,-.022,-.044,.051,.049,.083):ell(x,y,z,.080,-.022,-.040,.057,.049,.085),.03);h=smin(h,arm?ell(x,y,z,-.074,-.020,-.034,.041,.045,.090):ell(x,y,z,-.085,-.020,-.030,.045,.045,.092),.03); // with a forearm (arm) the hand tapers toward the wrist, widest at the base knuckles
    h=smin(h,ell(x,y,z,.080,.012,.026,.032,.026,.060),.03); // muscle mass between thumb and index finger
    for(const{P,r}of B)f=Math.min(f,cap(x,y,z,P[0],P[1],r*1.06,r),cap(x,y,z,P[1],P[2],r,r*.94),cap(x,y,z,P[2],P[3],r*.94,r*.84)); // the radii of two segments match at the joint, so the skin is seamless
    for(const{P,r}of B)f=smin(f,root(x-P[0][0],y-.014,z-P[0][2]+.004)-r*1.04,.02);
    h=smin(h,f,.034);const t0=cap(x,y,z,a,b,.045,.039),t1=cap(x,y,z,b,c,.038,.032);h=smin(h,t0,.022);h=smin(h,t1,.008);
    if(y>0&&h<.05&&h>-.05&&z<.17)h-=.0034*Math.min(1,y/.02)*gather(x,z);
    if(arm)return smin(h,cap(x,y,z,w0,w1,.070,.072),.055);
    return smin(h,cap(x/1.12,y/.95,z,[0,-.002,-.13],WRIST,.074,WRIST_R),.045);
  };
  return{sdf,N,J,w0,w1};
}
export function handData(F,T,close,S,arm){const{sdf,w1}=handShape(F,T,close,S,arm);return netData(sdf,arm?[-.24,-.30,Math.min(-.20,w1[2]-.09)]:[-.24,-.30,-.38],arm?[.29,Math.max(.12,w1[1]+.09),.42]:[.29,.12,.42],.0115,arm?.007:.012)}
