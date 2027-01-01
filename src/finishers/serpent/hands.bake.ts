// Bones and mesh of the hand-seal hands. Pure code, also runs in a worker: only import from *.bake.ts files (or core/math.ts)
// @ts-nocheck
import {clamp,lerp} from '../../core/num.bake.ts';
import {cap,ell,f32,netData,packMesh,root,smin} from '../../engine/mesh.bake.ts';
import {PALM} from '../../stances/hand.bake.ts';
import {add,cross,dot,len,mix3,mul,norm,sub} from '../../core/math.ts';
const AQ_FG=PALM.map(([x,z,s,l,r])=>({o:[x,.004,z],s,l:[.44,.32,.235].map(k=>k*l*1.05),r:[1.0,.93,.875,.77].map(k=>k*r*.93)})); // fingers slightly slimmer than makeHand so they can interlock
const AQ_TB={o:[.064,-.030,-.112],l:[.102,.084,.072],r:[.0440,.0425,.0385,.0315]}; // thumb: three segments starting from the wrist
export const AQ_WR={o:[0,-.002,-.12],l:.20,r:[.069,.079],arm:.0675}; // wrist joint, the wrist section continuous with the forearm; arm: radius where the forearm begins, sitting inside the wrist section before gradually emerging, so the seam does not show
/* Hand pose p: F bend of the three segments of the four fingers, S spread of each finger, T direction of the three thumb segments, c thumbnail facing outward (0) or forward (1), w direction from wrist to elbow.
   Returns P: 20 joints [x, y, z, radius], B: 17 bones, each bone with origin, direction, back side */
export function aqBones(p){
  const P=[],B=[];
  AQ_FG.forEach((f,i)=>{const h=norm([f.s*p.S[i]*.68,0,1]);let a=0,q=f.o;P.push([...q,f.r[0]]);
    for(let k=0;k<3;k++){a+=p.F[i][k]*Math.PI/180;const c=Math.cos(a),s=Math.sin(a),d=[h[0]*c,-s,h[2]*c];B.push(q,d,[h[0]*s,c,h[2]*s]);q=add(q,mul(d,f.l[k]));P.push([...q,f.r[k+1]])}});
  let q=AQ_TB.o;const tw=mix3([.6,.45,.45],[.15,-.9,.5],p.c);P.push([...q,AQ_TB.r[0]]);
  for(let k=0;k<3;k++){const d=norm(p.T[k]),r=norm(AQ_REST.T[k]),x=cross(r,d),n=norm(sub([.6,.45,.45],mul(r,dot([.6,.45,.45],r))));B.push(q,d,add(add(mul(n,dot(r,d)),cross(x,n)),mul(x,dot(x,n)/(1+dot(r,d)))));q=add(q,mul(d,AQ_TB.l[k]));P.push([...q,AQ_TB.r[k+1]])}
  B.push([0,0,0],[0,0,1],[0,1,0]);const w=norm(p.w),y=norm(sub([0,1,0],mul(w,w[1])));B.push(AQ_WR.o,w,y);
  const e=norm(p.T[2]);return{P,B,nail:norm(sub(tw,mul(e,dot(tw,e))))}; // the thumb skin rotates along the shortest path from the spread pose so it does not twist, while the nail rotates by c
}
const AQ_REST={F:[[2,4,3],[2,4,3],[2,4,3],[2,4,3]],S:[1.55,1.5,1.6,1.45],T:[[.74,-.36,.57],[.76,-.32,.57],[.70,-.28,.66]],c:0,w:[0,0,-1]};
/* Hand primitives, used in two places: building the spread-pose mesh (JS) and pulling vertices onto the surface (shader). Change one side and you must change the other */
export const AQ_ELL=[[0,.000,.022,.122,.049,.140],[.004,-.004,-.085,.090,.058,.099],[.066,-.022,-.044,.047,.044,.080],[-.074,-.018,-.034,.039,.041,.088],[.078,.008,.022,.030,.024,.058]],AQ_ELK=[0,.05,.03,.03,.03];
function aqSDF(P,w){
  const sg=(x,y,z,i)=>cap(x,y,z,P[i],P[i+1],P[i][3],P[i+1][3]),e1=add(AQ_WR.o,mul(w,AQ_WR.l));
  return(x,y,z)=>{
    let h=9;AQ_ELL.forEach((e,i)=>{const d=ell(x,y,z,...e);h=i?smin(h,d,AQ_ELK[i]):d});h=smin(h,cap(x,y,z,AQ_WR.o,e1,...AQ_WR.r),.055);
    let f=9,k=9;for(let i=0;i<4;i++){const a=P[i*4];f=Math.min(f,sg(x,y,z,i*4),sg(x,y,z,i*4+1),sg(x,y,z,i*4+2));k=Math.min(k,root(x-a[0],y-a[1]-.009,z-a[2]+.004)-a[3]*1.03)}
    f=smin(f,k,.02);h=smin(h,f,.034);h=smin(h,sg(x,y,z,16),.030);return smin(h,Math.min(sg(x,y,z,17),sg(x,y,z,18)),.016);
  };
}
const AQ_HAND_CELL=.0100; // hand mesh grid cell size
export function aqHandData(){ // spread-pose mesh, each vertex remembers its coordinates relative to its two nearest bones
  const{P,B}=aqBones(AQ_REST),{P:V,I}=netData(aqSDF(P,[0,0,-1]),[-.30,-.17,-.33],[.38,.13,.47],AQ_HAND_CELL,.004),n=V.length/3,L0=[],L1=[],W=[],ID=[],R=[],sm=(a,b,x)=>{x=clamp((x-a)/(b-a),0,1);return x*x*(3-2*x)};
  const loc=(b,p)=>{const o=B[b*3],d=B[b*3+1],y=B[b*3+2],q=sub(p,o);return[dot(q,cross(y,d)),dot(q,y),dot(q,d)]};
  for(let i=0;i<n;i++){
    const p=[V[i*3],V[i*3+1],V[i*3+2]];let best=9,id=5,q=0,lat=0; // which finger is nearest, and which segment of that finger
    for(let c=0;c<5;c++)for(let k=0;k<3;k++){const a=P[c*4+k],b=P[c*4+k+1],d=sub(b,a),L=dot(d,d),t=dot(sub(p,a),d)/L,u=clamp(t,k?0:-.6,1),e=len(sub(p,add(a,mul(d,u))))-lerp(a[3],b[3],clamp(u,0,1));if(e<best){best=e;id=c;q=k+(k<2?u:clamp(t,0,1));lat=len(sub(p,add(a,mul(d,t))))/a[3]}}
    let b0=16,b1=16,w=0,wp=1-sm(-.10,-.16,p[2]); // the finger's two bones and the ratio between them; wp: how much it stays fixed relative to the palm
    if(id<4){const s=q*AQ_FG[id].l[0],j=Math.min(2,Math.round(q));if(j)b0=id*3+j-1;else b0=id*3;b1=id*3+j;w=j?sm(j-.24,j+.24,q):0;wp=1-sm(-.03,.045,s)*(q<.5?1-sm(1.02,1.5,lat)*(1-sm(.30,.5,q)):1)}
    else if(id===4&&q>.05&&best<.05){const j=clamp(Math.round(q),1,2);b0=11+j;b1=12+j;w=sm(j-.26,j+.26,q);wp=1-sm(.05,.58,q)*(1-sm(.006,.034,best)*(1-sm(1.05,1.45,q)));q*=1-wp}else id=5;
    if(id<5&&wp>.985){id=5;b0=b1=16}if(id===5)q=0;
    L0.push(...loc(b0,p));L1.push(...loc(b1,p));W.push(b0,b1,w,Math.max(0,q));ID.push(id);R.push(...p,wp)}
  return{...packMesh(L0,L1,I,ID),W:f32(W),R:f32(R)};
}
