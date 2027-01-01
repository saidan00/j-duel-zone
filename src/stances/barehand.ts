/* ───────── Bare hand ─────────
   x = thumb side, y = back of the hand, z = finger direction. Shared by Hyperblast, Hollow Purple, Thunder Spear, Sixty-Four Strikes, Spirit Weaving and Bare Knuckle */
// @ts-nocheck
import {clamp,lerp} from '../core/base.ts';
import {cross,dot,len,mat,mul,norm,sub} from '../core/math.ts';
import {ballMesh,draw,gl,keptMesh,mesh} from '../engine/webgl.ts';
import {armTube} from '../late.ts';
import {WRIST,WRIST_R} from './hand.bake.ts';
export {FIST_WRIST_R,PALM,WRIST,WRIST_R} from './hand.bake.ts';
import {handShape} from './hand.bake.ts';
/* Bare hand with each finger posable: F = bend of the three joints of the four fingers (degrees), T = three thumb joints, close = how far the thumb folds in front of the palm (0 nail facing out, 1 nail facing forward), S = spread of each finger (0 is closed straight), arm = [how many radians the wrist tilts back, forearm length] (if absent the wrist is straight and short). Returns the mesh with nail and crease positions for the shader */

export function makeHand(F,T,close=0,S=[1,1,1,1],arm=null){const a=[F,T,close,S,arm],{N,J,w0,w1}=handShape(...a);return{mesh:keptMesh('hand',a),N,J,w0,w1}}
export function drawHand(o,H,M){gl.uniform1i(o.uKind,5);gl.uniform3fv(o.uNp,H.N.p);gl.uniform3fv(o.uNd,H.N.d);gl.uniform3fv(o.uNn,H.N.n);gl.uniform1fv(o.uNw,H.N.w);gl.uniform4fv(o.uJp,H.J.p);gl.uniform3fv(o.uJd,H.J.d);gl.uniformMatrix4fv(o.uM,false,M);draw(H.mesh)}


/* Hand pre-sculpted with tools/hands.mjs. Read in exactly the order that file writes: point and cell counts, finger joints and nails, positions, octahedral-packed normals, crevice shading, indices stored as deltas */
export function bakedHand(s){
  const b=Uint8Array.from(atob(s),c=>c.charCodeAt(0)).buffer,[n,q]=new Uint32Array(b,0,2),j=new Float32Array(b,8,134),p=new Int16Array(b,544,n*3),e=new Int16Array(b,544+n*6,n*2),a=new Uint8Array(b,544+n*10,n),x=new Uint8Array(b,544+n*11),I=[],V=[];
  for(let i=0;i<n;i++){let u=e[i*2]/32767,v=e[i*2+1]/32767;const w=1-Math.abs(u)-Math.abs(v),t=Math.max(-w,0);u+=u<0?t:-t;v+=v<0?t:-t;V.push(...norm([u,v,w]))}
  for(let i=0,k=0,l=0;i<q;i++){const o=[0,0,0,0].map(()=>{let v=0,s=0,c;do{c=x[k++];v|=(c&127)<<s;s+=7}while(c>127);return l+=v&1?-(v+1)/2:v/2});I.push(o[0],o[1],o[2],o[0],o[2],o[3])}
  const J={p:[],d:[]},N={p:[],d:[],n:[],w:[]};for(let i=0;i<84;i+=7){J.p.push(...j.slice(i,i+4));J.d.push(...j.slice(i+4,i+7))}for(let i=84;i<134;i+=10){N.p.push(...j.slice(i,i+3));N.d.push(...j.slice(i+3,i+6));N.n.push(...j.slice(i+6,i+9));N.w.push(j[i+9])}
  return{mesh:mesh(Float32Array.from(p,v=>v/80000),V,I,Float32Array.from(a,v=>v/255)),N,J};
}

/* Muscled forearm, with a sleeve wrapping that muscle mass. Both are lathed from the same profile: x thumb side, y back-of-hand side (in wrist radii), z from wrist (0) to elbow (1) */
const armShape=(u,a,soft=1)=>{ // a: angle around the forearm. soft: how sharply muscles show, blurred through fabric
  const hump=(c,w)=>Math.exp(-(((u-c)/w)**2)),at=(deg,w)=>{let d=a*180/Math.PI-deg;d-=360*Math.round(d/360);return Math.exp(-((d/w)**2))},S=(p,q)=>{const x=clamp((u-p)/(q-p),0,1);return x*x*(3-2*x)};
  let R=1+.32*S(.02,.44)-.10*S(.62,1);
  R+=soft*(.25*at(36,33)*hump(.44,.23)+.17*at(106,24)*hump(.40,.22)+.22*at(246,46)*hump(.44,.25)-.09*at(73,10)*hump(.38,.20)-.09*at(140,10)*hump(.40,.20)-.10*at(170,14)*hump(.42,.26)); // brachioradialis, extensor group, flexor group, two grooves between the muscle masses
  if(soft===1)R+=S(0,.07)*(.07*at(150,24)*hump(.07,.05)+.045*(at(258,8)+at(282,8))*hump(.12,.10)+.04*at(96,18)*hump(.12,.12)); // ulnar styloid, tendons on the inner and outer wrist
  return[R*lerp(1.12,1.03,S(0,.35))*Math.cos(a),R*lerp(.95,1,S(0,.35))*Math.sin(a)];
};
function lathe(rows,at,ao){ // at(i): [u, extra widening, muscle definition]. Normals are computed for a forearm about 8 wrist radii long
  const C=44,K=8,pt=(i,j)=>{const[u,add,soft]=at(i),a=j/C*2*Math.PI,[x,y]=armShape(u,a,soft),l=Math.hypot(x,y);return[x*(1+add/l),y*(1+add/l),u*K]},P=[],N=[],A=[],I=[];
  for(let i=0;i<=rows;i++)for(let j=0;j<=C;j++){const p=pt(i,j),n=norm(cross(sub(pt(i,j+1),pt(i,j-1)),sub(pt(Math.min(rows,i+1),j),pt(Math.max(0,i-1),j))));const R=q=>{const s=at(i),v=armShape(s[0],(j+q)/C*2*Math.PI,s[2]);return Math.hypot(v[0],v[1])},dip=(R(-2)+R(2))/2-R(0);P.push(p[0],p[1],p[2]/K);N.push(n[0],n[1],n[2]/K);A.push(ao(p[2]/K)*(1-clamp(dip*5,0,.45))); // the groove between two muscle masses is darker
    
    if(i<rows&&j<C){const a=i*(C+1)+j,b=a+C+1;I.push(a,b,a+1,b,b+1,a+1)}}
  return mesh(P,N,I,A);
}
const HEM=[[.030,-.02],[.004,.04],[0,.085],[.004,.112],[.014,.12]],SLEEVE_R=1.34; // sleeve hem; radius at elbow and upper arm
const cuffAt=(c,soft)=>({fore:lathe(Math.ceil(8+c*70),i=>{const u=i/Math.ceil(8+c*70)*(c+.07);return[u,-.12*clamp((u-c)/.03,0,1),1]},u=>1-.55*clamp((u-c+.07)/.07,0,1)*clamp(c/.2,0,1)), // exposed skin, darkening near the sleeve hem and tucking in. soft: how much muscle shows through the fabric
  sleeve:lathe(HEM.length-1+26,i=>{const k=(i-HEM.length+1)/26;return i<HEM.length?[c+HEM[i][0],HEM[i][1],soft]:[lerp(c+.014,1,k),.12,lerp(soft,.35,k)]},()=>1)});
export const CUFF=cuffAt(-.01,.5),CUFF_MID=cuffAt(.33,.95); // sleeve down to the wrist; sleeve to mid-forearm (Sixty-Four Strikes)
function limbMat(M,w,el,wr){ // place the forearm from wrist w (radius wr) to elbow el, back face turning with hand M
  const X=[M[0],M[1],M[2]],r=wr*len(X),z=sub(el,w),d=norm(z),x=norm(sub(X,mul(d,dot(X,d)))),y=cross(d,x);return{r,m:mat(mul(x,r),mul(y,dot(y,[M[4],M[5],M[6]])<0?-r:r),z,w)};
}
function drawSleeve(o,A,el,sh,cuff){const r=SLEEVE_R*A.r;gl.uniform1i(o.uKind,1);gl.uniformMatrix4fv(o.uM,false,A.m);draw(cuff.sleeve);gl.uniformMatrix4fv(o.uM,false,mat([r*1.01,0,0],[0,r*1.01,0],[0,0,r*1.01],el));draw(ballMesh);armTube(o,el,sh,r)}
export const handAt=(M,p)=>[0,1,2].map(i=>M[12+i]+M[i]*p[0]+M[4+i]*p[1]+M[8+i]*p[2]); // where point p of hand M is in the scene
export function bareArm(o,M,el,sh,skin,cloth,wrist=WRIST,cuff=CUFF,wr=WRIST_R){ // the arm joined to hand M: bare forearm, sleeve, elbow el, shoulder sh. skin, cloth: separate reflected light colors on skin and fabric. cuff: how far the sleeve reaches. wr: wrist radius
  const A=limbMat(M,handAt(M,wrist),el,wr);if(skin)gl.uniform3fv(o.uGlowC,skin);gl.uniform1i(o.uKind,7);gl.uniformMatrix4fv(o.uM,false,A.m);draw(cuff.fore);if(cloth)gl.uniform3fv(o.uGlowC,cloth);drawSleeve(o,A,el,sh,cuff);
}
