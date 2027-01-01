// Meshing from distance functions (surface nets). Pure code, also runs in the worker: imports only from *.bake.ts files (or core/math.ts)
// @ts-nocheck
import {clamp,lerp} from '../core/num.bake.ts';
import {mul,norm,sub} from '../core/math.ts';
export const f32=a=>a instanceof Float32Array?a:new Float32Array(a),u32=a=>a instanceof Uint32Array?a:new Uint32Array(a);
export const packMesh=(P,N,I,A)=>({P:f32(P),N:f32(N),I:u32(I),A:f32(A)}); // compact the mesh into typed arrays
export const root=(a,b,c=0)=>Math.sqrt(a*a+b*b+c*c); // Math.hypot is much slower when called hundreds of thousands of times
export const smin=(a,b,k)=>{const h=Math.max(k-Math.abs(a-b),0)/k;return Math.min(a,b)-h*h*k*.25};
export const ell=(x,y,z,cx,cy,cz,rx,ry,rz)=>{x-=cx;y-=cy;z-=cz;const a=root(x/rx,y/ry,z/rz),b=root(x/rx/rx,y/ry/ry,z/rz/rz);return b<1e-6?-Math.min(rx,ry,rz):a*(a-1)/b};
export const cap=(x,y,z,A,B,r1,r2)=>{const bx=B[0]-A[0],by=B[1]-A[1],bz=B[2]-A[2],px=x-A[0],py=y-A[1],pz=z-A[2];
  const t=clamp((px*bx+py*by+pz*bz)/(bx*bx+by*by+bz*bz),0,1);return root(px-bx*t,py-by*t,pz-bz*t)-lerp(r1,r2,t)};
export function netData(sdf,mn,mx,c,e=.003){ // returns the mesh still as number arrays: P points, N normals, A crevice shading, I triangles. e: sampling distance for normals, larger gives softer shading at folds
  const n=mn.map((a,i)=>Math.ceil((mx[i]-a)/c)+1),[nx,ny,nz]=n;
  const F=new Float32Array(nx*ny*nz),ID=new Int32Array(nx*ny*nz).fill(-1),at=(x,y,z)=>x+nx*(y+ny*z);
  const S=4,far=c*S*1.6; // split into 4x4x4 blocks: a block far from the surface does not need every point computed
  for(let Z=0;Z<nz;Z+=S)for(let Y=0;Y<ny;Y+=S)for(let X=0;X<nx;X+=S){
    const h=(S-1)/2,q=sdf(mn[0]+(X+h)*c,mn[1]+(Y+h)*c,mn[2]+(Z+h)*c),skip=Math.abs(q)>far;
    for(let z=Z;z<Math.min(nz,Z+S);z++)for(let y=Y;y<Math.min(ny,Y+S);y++)for(let x=X;x<Math.min(nx,X+S);x++)F[at(x,y,z)]=skip?q:sdf(mn[0]+x*c,mn[1]+y*c,mn[2]+z*c)}
  const P=[],N=[],A=[],I=[],E=[[0,1],[2,3],[4,5],[6,7],[0,2],[1,3],[4,6],[5,7],[0,4],[1,5],[2,6],[3,7]];
  const grad=(x,y,z)=>{const a=sdf(x+e,y-e,z-e),b=sdf(x-e,y-e,z+e),k=sdf(x-e,y+e,z-e),d=sdf(x+e,y+e,z+e);return norm([a-b-k+d,-a-b+k+d,-a+b-k+d])};
  for(let z=0;z<nz-1;z++)for(let y=0;y<ny-1;y++)for(let x=0;x<nx-1;x++){
    const v=[];let m=0;for(let k=0;k<8;k++){v[k]=F[at(x+(k&1),y+(k>>1&1),z+(k>>2))];if(v[k]<0)m|=1<<k}
    if(m===0||m===255)continue;
    let s=[0,0,0],q=0;for(const[a,b]of E)if((v[a]<0)!==(v[b]<0)){const t=v[a]/(v[a]-v[b]);
      s[0]+=lerp(a&1,b&1,t);s[1]+=lerp(a>>1&1,b>>1&1,t);s[2]+=lerp(a>>2,b>>2,t);q++}
    let p=[mn[0]+(x+s[0]/q)*c,mn[1]+(y+s[1]/q)*c,mn[2]+(z+s[2]/q)*c],g=grad(...p);
    p=sub(p,mul(g,sdf(...p)*.8));g=grad(...p);
    ID[at(x,y,z)]=P.length/3;P.push(...p);N.push(...g);
    let ao=0;for(const h of[.02,.045,.09])ao+=clamp(sdf(p[0]+g[0]*h,p[1]+g[1]*h,p[2]+g[2]*h)/h,0,1)/3;A.push(ao);
  }
  const quad=(a,b,c,d)=>{if(a>=0&&b>=0&&c>=0&&d>=0)I.push(a,b,c,a,c,d)};
  for(let z=1;z<nz-1;z++)for(let y=1;y<ny-1;y++)for(let x=1;x<nx-1;x++){
    const s=F[at(x,y,z)]<0,g=(i,j,k)=>ID[at(x-i,y-j,z-k)];
    if(s!==F[at(x+1,y,z)]<0)quad(g(0,1,1),g(0,0,1),g(0,0,0),g(0,1,0));
    if(s!==F[at(x,y+1,z)]<0)quad(g(1,0,1),g(0,0,1),g(0,0,0),g(1,0,0));
    if(s!==F[at(x,y,z+1)]<0)quad(g(1,1,0),g(0,1,0),g(0,0,0),g(1,0,0));
  }
  return packMesh(P,N,I,A);
}
