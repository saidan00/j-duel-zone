/* ───────── Math ───────── */
import {lerp} from './num.bake.ts';
type Vec=ArrayLike<number>; // read only: accepts plain arrays, Float32Array, Vec3
type V3=[number,number,number];
const V=(x:number,y:number,z:number)=>[x,y,z];
export const add=(a:Vec,b:Vec):V3=>[a[0]+b[0],a[1]+b[1],a[2]+b[2]], sub=(a:Vec,b:Vec):V3=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]];
export const mul=(a:Vec,s:number):V3=>[a[0]*s,a[1]*s,a[2]*s], dot=(a:Vec,b:Vec)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
export const cross=(a:Vec,b:Vec):V3=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
export const len=(a:Vec)=>Math.hypot(a[0],a[1],a[2]), norm=(a:Vec):V3=>{const l=len(a)||1;return[a[0]/l,a[1]/l,a[2]/l]};
export const mix3=(a:Vec,b:Vec,t:number):V3=>[lerp(a[0],b[0],t),lerp(a[1],b[1],t),lerp(a[2],b[2],t)];
export const m3v=(m:Vec,v:Vec):V3=>[m[0]*v[0]+m[3]*v[1]+m[6]*v[2],m[1]*v[0]+m[4]*v[1]+m[7]*v[2],m[2]*v[0]+m[5]*v[1]+m[8]*v[2]];
export const m3tv=(m:Vec,v:Vec):V3=>[m[0]*v[0]+m[1]*v[1]+m[2]*v[2],m[3]*v[0]+m[4]*v[1]+m[5]*v[2],m[6]*v[0]+m[7]*v[1]+m[8]*v[2]];
export const m3m=(a:Vec,b:Vec):number[]=>[...m3v(a,[b[0],b[1],b[2]]),...m3v(a,[b[3],b[4],b[5]]),...m3v(a,[b[6],b[7],b[8]])];
export const mat=(x:Vec,y:Vec,z:Vec,p:Vec)=>new Float32Array([x[0],x[1],x[2],0,y[0],y[1],y[2],0,z[0],z[1],z[2],0,p[0],p[1],p[2],1]);
export function m4m(a:Vec,b:Vec){const o=new Float32Array(16);for(let c=0;c<4;c++)for(let r=0;r<4;r++){let s=0;for(let k=0;k<4;k++)s+=a[k*4+r]*b[c*4+k];o[c*4+r]=s}return o}
export function rotAxis(u:readonly number[],a:number){const c=Math.cos(a),s=Math.sin(a),t=1-c,[x,y,z]=u;
  return[t*x*x+c,t*x*y+s*z,t*x*z-s*y, t*x*y-s*z,t*y*y+c,t*y*z+s*x, t*x*z+s*y,t*y*z-s*x,t*z*z+c]}
// rotate so that the vertical axis (0,-1,0) tilts by (ax,az) radians
export function tilt(ax:number,az:number){const a=Math.hypot(ax,az);return a<1e-6?[1,0,0,0,1,0,0,0,1]:rotAxis([-az/a,0,ax/a],a)}

