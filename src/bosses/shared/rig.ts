/* ───── The skeleton of a boss made of rigid blocks ─────
   No skinned mesh: every joint is a matrix, every block a mesh of its own. The torso sits exactly in the bag's coordinate frame (bag.pos, bag.M), so fists and finishers that aim at the bag hit the boss with no change.
   A pose is a list of numbers, each a spring chasing its target, so changing stance is always smooth and has weight:
   0-2 root (x,y,z), 3-5 turn, bow, lean, 6-7 head (bow, look around), 8-10 and 11-13 the two fists in the torso's frame, from 14 on whatever that boss needs.
   Axes: x screen right, y up, z toward the player. Arm 0 (s -1) is the one on the left of the screen, which is the boss's own right arm; arm 1 (s 1) the other */
import {clamp,lerp} from '../../core/base.ts';
import {add,cross,dot,len,m3m,m3v,mat,mul,norm,rotAxis,sub} from '../../core/math.ts';
import {HALF} from '../../engine/webgl.ts';
import {bag} from '../../target/bag.ts';
import {CRUSH_VS} from './crush.ts';
export interface Pose14 { root?:number[]; turn?:number[]; head?:number[]; L?:number[]; R?:number[] }
/** One block: its mesh, its matrix in the torso's frame, and the arm it belongs to: 0 none, 1 or 2 */
export type Part=[string,Float32Array,number];
export interface Bones {
  rest:number[]; w:number;            // the guard pose, and how stiff the springs are in it
  hip:number[];                       // the point the torso turns around
  shoulder(s:number):number[];
  arm:[number,number];                // upper arm, forearm up to the middle of the fist
  elbow(s:number):number[];           // where the elbow points
  /** Shoulder armor is tied to the upper arm: it turns the way the arm has turned from the guard pose, a little less, and being heavy it arrives late and swings past.
      back: follows less when the arm is pulled behind, or the open side of the armor would face the player */
  pad:{follow:number;back:number;max:number;w:number;damp:number};
}
/** A frame that looks along z, as close to up as it can */
export const frame=(z:number[],up:number[])=>{z=norm(z);const x=norm(cross(up,z));return[x,cross(z,x),z]};
export function makeRig(B:Bones){
  const n=B.rest.length,[A1,A2]=B.arm,pad=B.pad;
  const rig={x:[...B.rest],v:new Array(n).fill(0) as number[],to:[...B.rest],w:B.w,pad:[0,0,0,0,0,0],padV:[0,0,0,0,0,0]}; // pad: how each shoulder armor is turned, left then right, as axis times angle
  /** Any part not mentioned goes back to the guard pose; the numbers from 14 on are left alone */
  const set=(o:Pose14)=>{const r=rig.to,g=B.rest;[o.root||g.slice(0,3),o.turn||g.slice(3,6),o.head||g.slice(6,8),o.L||g.slice(8,11),o.R||g.slice(11,14)].flat().forEach((v,i)=>r[i]=v)};
  function spring(dt:number,skip=-1){ // skip: the fist that is running its own path (0 left, 1 right, 2 both)
    for(let m=Math.max(1,Math.ceil(dt*240)),h=dt/m;m--;)for(let i=0;i<n;i++){if(skip>=0&&i>=8&&i<14&&(skip===2||(i>10?1:0)===skip))continue;
      const w=rig.w;rig.v[i]+=((rig.to[i]-rig.x[i])*w*w-rig.v[i]*w*1.5)*h;rig.x[i]+=rig.v[i]*h}
    pads(dt)}
  const kick=(i:number,...v:number[])=>v.forEach((k,j)=>rig.v[i+j]+=k);
  /** Put the torso in the scene. rise: how much higher than the pose says, spin: turned around the vertical axis, drawn only */
  function place(rise:number,spin:number){
    const x=rig.x,M=m3m(rotAxis([0,1,0],x[3]),m3m(rotAxis([1,0,0],x[4]),rotAxis([0,0,1],x[5])));
    const y=(bag.move>0?-bag.lift:bag.lift+bag.y*.5)+rise; // a new opponent drops from above
    bag.T=M;bag.M=spin?m3m(M,rotAxis([0,1,0],spin)):M;bag.pos=add(add([x[0],x[1]+y,x[2]],B.hip),m3v(M,mul(B.hip,-1)));bag.top=add(bag.pos,m3v(M,[0,HALF,0]))}
  /** The arm bends in two segments. S shoulder, E elbow, po: where the elbow points, k: how much the arm is stretched */
  function elbow(i:number,F:number[]){
    const s=i?1:-1,S=B.shoulder(s),d=sub(F,S),l=Math.max(len(d),.34),full=(A1+A2)*.995,k=Math.max(1,l/full),a=A1*k,b=A2*k; // when out of reach the arm stretches a little, too fast for the eye to notice
    const z=norm(d),cs=clamp((a*a+l*l-b*b)/(2*a*l),-1,1);let po=B.elbow(s);po=norm(sub(po,mul(z,dot(po,z))));
    return{s,S,E:add(S,add(mul(z,a*cs),mul(po,a*Math.sqrt(1-cs*cs)))),po,k}}
  const fist=(i:number)=>rig.x.slice(8+i*3,11+i*3);
  const upper=(i:number,F:number[])=>{const{S,E}=elbow(i,F);return norm(sub(E,S))},restArm=[0,1].map(i=>upper(i,B.rest.slice(8+i*3,11+i*3)));
  function pads(dt:number){
    const to=[0,1].flatMap(i=>{const A=upper(i,fist(i)),X=cross(restArm[i],A),l=len(X),f=lerp(pad.follow,pad.back,clamp((restArm[i][2]-A[2])*2.5,0,1));return l<1e-4?[0,0,0]:mul(X,Math.min(pad.max,Math.atan2(l,dot(restArm[i],A))*f)/l)}),{w,damp}=pad,{pad:p,padV:v}=rig;
    for(let m=Math.max(1,Math.ceil(dt*240)),h=dt/m;m--;)for(let j=0;j<6;j++){v[j]+=((to[j]-p[j])*w*w-v[j]*w*damp)*h;p[j]+=v[j]*h}}
  /** How far that shoulder armor is turned right now, 3x3 */
  const padTurn=(i:number)=>{const P=rig.pad.slice(i*3,i*3+3),q=len(P);return rotAxis(q<1e-4?[0,0,1]:mul(P,1/q),q)};
  return{rig,set,spring,kick,place,elbow,fist,padTurn};
}

/* ── Coming apart: remember where each block is, then fly it along a throw path, storing nothing per frame ── */
export interface Shard { part:string; m:Float32Array; arm:number; c:number[]; v:number[]; ax:number[]; w:number; k:number }
export const hash=(i:number)=>{const v=Math.sin(i*127.1+11.7)*43758.5453;return v-Math.floor(v)};
/** parts: the blocks as they stand, K: the body's matrix at that moment, at: where it was hit, in the torso's frame */
export function burst(parts:Part[],K:Float32Array,at:number[]):Shard[]{const k=len(K.slice(0,3)),hit=[at[0],clamp(at[1],-.6,.9),at[2]];
  return parts.map(([part,m,arm],i)=>{const c=[m[12],m[13],m[14]],d=norm(add(sub(c,mul(hit,.7)),[(hash(i)-.5)*.8,.35+hash(i+9)*.5,-.25]));
    return{part,m,arm,c,v:mul(d,k*(2.6+2.6*hash(i+20))),ax:norm([hash(i+3)-.5,hash(i+5)-.5,hash(i+7)-.5]),w:5+9*hash(i+13),k}})}
/** Where that piece is t seconds later, in the scene */
export function thrown(q:Shard,K:Float32Array,t:number){const R=rotAxis(q.ax,q.w*t),r=(i:number)=>[q.m[i],q.m[i+1],q.m[i+2]],g=(v:number[])=>m3v([K[0],K[1],K[2],K[4],K[5],K[6],K[8],K[9],K[10]],v);
  return mat(g(m3v(R,r(0))),g(m3v(R,r(4))),g(m3v(R,r(8))),add(add([K[12],K[13],K[14]],g(q.c)),add(mul(q.v,t),[0,-4.9*t*t*q.k,0])))}
export const ONE=mat([1,0,0],[0,1,0],[0,0,1],[0,0,0]);

/* uB: the torso in the scene, uL: this block in the torso's frame. Squeezing happens between the two, so it runs across all blocks.
   cloth: uniforms and functions, bend: code that moves p and n while they are still on the part itself, for parts that are not rigid */
export const bodyVS=(cloth='',bend='')=>`#version 300 es
precision highp float;
in vec3 aP,aN; in float aA; uniform mat4 uVP,uB,uL; out vec3 vW,vN,vL,vQ; out float vA,vK; // vQ: position in the torso's frame, before squeezing
${CRUSH_VS}${cloth}
void main(){
  vec3 p=aP,n=aN; ${bend}p=(uL*vec4(p,1)).xyz; n=mat3(uL)*n; vL=aP; vQ=p; vA=aA; vK=0.;
  if(uCr[1].w>0.){ n=normalize(n); vec3 t=cross(vec3(0,1,0),n); t=dot(t,t)<1e-4?vec3(1,0,0):normalize(t); vec3 b=cross(n,t),o=deform(p,n); vK=K; n=cross(deform(p+t*.012,n)-o,deform(p+b*.012,n)-o); p=o; }
  vec4 w=uB*vec4(p,1); vW=w.xyz; vN=mat3(uB)*n; gl_Position=uVP*w;
}`;
export const BODY_VS=bodyVS();
