// Sculpts the bare hands and writes them as ready meshes into src/data, so the game only reads and draws them. Run: node tools/hands.mjs, then node build.mjs
//   fist.mesh   fist (Bare Knuckle, Spirit Weaving, Godspeed Barrage)
//   spear.mesh  spear hand (Thunder Spear): same bone, palm and wrist sizes as the fist, five fingers straight and pressed together
// Axes: x toward the thumb, y the back of the hand, z along the fingers. The numbers in S were fitted to reference images (outline and shading of both hands)
import {writeFileSync} from 'node:fs';
const S={
  finger:[ // base joint, middle joint, end joint, fingertip, radius, flesh bulge between two joints; from index to little finger
    [[.0896,.0203,.0932],[.1161,-.0925,.1096],[.1003,-.0659,.0938],[.0919,-.0266,.0627],.0398,.116],
    [[.0332,.0191,.1173],[.0320,-.0860,.1520],null,null,.0395,.07],
    [[-.0326,.0161,.1056],[-.0300,-.0880,.1360],null,null,.0388,.07],
    [[-.0764,-.0069,.0884],[-.0850,-.0860,.1060],null,null,.0355,.07]],
  thumb:[[.070,-.040,-.125],[.1140,-.0655,-.0399],[.1325,-.1151,.0204],[.0280,-.1460,.0941]],thumbR:[.0474,.0510,.0492,.0414],
  thenar:[[.0846,-.0091,-.0688],.0607,.060,.0857],heel:[[-.0801,-.0255,-.0371],.0461,.056,.0965],web:[[.1024,-.0085,-.0031],.0405,.0571,.0549],palm:[[0,-.050,.030],.084,.0400,.058],
  wrist:[[0,-.002,-.160],[0,-.002,-.245],.0829]
};
/* ── Shapes ── */
const smin=(a,b,k)=>{const h=k-Math.abs(a-b);if(h<=0)return a<b?a:b;const t=h/k;return(a<b?a:b)-t*t*t*k/6}; // cubic blend: curvature changes smoothly so the skin shading does not blotch
const ell=(x,y,z,[c,rx,ry,rz])=>{x-=c[0];y-=c[1];z-=c[2];const X=x/rx,Y=y/ry,Z=z/rz,a=Math.sqrt(X*X+Y*Y+Z*Z),p=X/rx,q=Y/ry,r=Z/rz,b=Math.sqrt(p*p+q*q+r*r);return b<1e-6?-Math.min(rx,ry,rz):a*(a-1)/b};
const seg=(x,y,z,A,B,r1,r2,g=0)=>{const bx=B[0]-A[0],by=B[1]-A[1],bz=B[2]-A[2],px=x-A[0],py=y-A[1],pz=z-A[2];let t=(px*bx+py*by+pz*bz)/(bx*bx+by*by+bz*bz);t=t<0?0:t>1?1:t;const u=px-bx*t,v=py-by*t,w=pz-bz*t;return Math.sqrt(u*u+v*v+w*w)-(r1+(r2-r1)*t+g*4*t*(1-t))};
const F=S.finger.map(([m,q,d,t,r,g],i)=>{d=d||[q[0]*.95,q[1]-.016,q[2]-.082];t=t||[d[0],d[1]+.052,d[2]-.004];return{m,q,d,t,r,g,crease:i?.010:.0112,carpal:[m[0]*.42,-.004,-.1396]}});
function fist(x,y,z){
  let b=9,k=9,f=9;
  for(const a of F)b=smin(b,seg(x,y,z,a.carpal,[a.m[0]*.97,a.m[1]-.012,a.m[2]-.022],.0498,.0488),.075); // four hand bones under thick flesh, so the back of the hand is full and shows no tendons
  b=smin(b,ell(x,y,z,S.thenar),.06);b=smin(b,ell(x,y,z,S.heel),.06);b=smin(b,ell(x,y,z,S.palm),.05);
  b=smin(b,ell(x,y,z,S.web),.0197); // muscle between thumb and index finger; its ridge partly covers the hollow under the index finger
  for(const a of F)k=smin(k,seg(x,y,z,[a.m[0],a.m[1]+.0052,a.m[2]-.016],[a.m[0],a.m[1]+.0092,a.m[2]],a.r*1.046,a.r*1.068),.0300); // knuckle mounds, round and continuous
  b=smin(b,k,.0451);
  for(const{m,q,d,t,r,g,crease}of F){ // base phalanx, then the other two folded tight, the fold being a crease
    const a=seg(x,y,z,m,q,r*1.04,r*.98,r*g),e=smin(seg(x,y,z,q,d,r*.98,r*.93,r*.06),seg(x,y,z,d,t,r*.92,r*.80),.024);f=smin(f,smin(a,e,crease),.009);
  }
  const u=y<-.035?0:y>.012?1:(y+.035)/.047;b=smin(b,f,.0118+.0182*u*u*(3-2*u)); // on the back the fingers merge into the hand, underneath they separate fully so the gaps are clear
  const[a0,a1,a2,a3]=S.thumb,[r0,r1,r2,r3]=S.thumbR;
  b=smin(b,smin(seg(x,y,z,a0,a1,r0,r1,.002),seg(x,y,z,a1,a2,r1,r2,.001),.03),.0390);b=smin(b,seg(x,y,z,a2,a3,r2,r3,.002),.015);
  const[w0,w1,wr]=S.wrist;return smin(b,seg(x/1.10,y/.96,z,w0,w1,wr+.001,wr),.075);
}
/* ── Spear hand ──
   Four fingers extended, slightly bent for a firm hand, the middle finger bent a bit more so the three tips are nearly level. Each finger lies against its neighbour: the axes are exactly the sum of radii minus the pressed flesh (PRESS) apart, so there is no gap */
const PRESS=.0085,SPEAR=(()=>{
  const R=[.0385,.0352,.0325,.0272],rad=(f,z)=>{const Z=f.P.map(p=>p[2]);let i=0;while(i<2&&z>Z[i+1])i++;const t=Math.max(0,Math.min(1,(z-Z[i])/(Z[i+1]-Z[i])));return[f.R[i]+(f.R[i+1]-f.R[i])*t,f.P[i][0]+(f.P[i+1][0]-f.P[i][0])*t,f.P[i][1]+(f.P[i+1][1]-f.P[i][1])*t]};
  const L=[ // finger root, three phalanx lengths, three joint bend angles, finger size
    [[.0860,.0095,.0960],[.112,.070,.049],[2,5,4],1],[[.0300,.0125,.1160],[.118,.080,.053],[2,10,7],1],[[-.0275,.0095,.1060],[.110,.074,.051],[2,6,5],.97],[[-.0770,-.0010,.0850],[.086,.054,.043],[2,5,4],.88]
  ].map(([m,l,a,k])=>{const P=[m];let g=0,p=m;l.forEach((d,i)=>{g+=a[i]*Math.PI/180;p=[p[0],p[1]-Math.sin(g)*d,p[2]+Math.cos(g)*d];P.push(p)});return{P,R:R.map(r=>r*k)}});
  L[1].P.forEach((p,i)=>p[0]-=[0,.002,.004,.006][i]);
  for(const[a,b,s]of[[1,0,1],[1,2,-1],[2,3,-1]])L[b].P.forEach((p,i)=>{if(!i)return;const[r,x,y]=rad(L[a],p[2]),d=r+L[b].R[i]-PRESS;p[0]=x+s*Math.sqrt(Math.max(0,d*d-(p[1]-y)**2))});
  return{finger:L,thumb:[[.066,-.040,-.125],[.1090,-.0430,-.0240],[.1300,-.0390,.0600],[.1275,-.0285,.1380]],thumbR:[.0474,.0465,.0415,.0350]}; // thumb extended along the edge of the palm, tip resting on the base of the index finger
})();
function spear(x,y,z){
  let b=9,k=9,f=9;const G=SPEAR.finger;
  F.forEach((a,i)=>{const m=G[i].P[0];b=smin(b,seg(x,y,z,a.carpal,[m[0]*.97,m[1]-.012,m[2]-.022],.0475,.0465),.075)});
  b=smin(b,ell(x,y,z,[[.0800,-.0220,-.0700],.056,.052,.084]),.06);b=smin(b,ell(x,y,z,S.heel),.06);b=smin(b,ell(x,y,z,[[0,-.030,.020],.084,.032,.075]),.05);
  b=smin(b,ell(x,y,z,[[.0930,-.0120,-.0040],.038,.050,.056]),.04); // muscle between thumb and index finger, bunches up when the thumb presses in
  for(const{P:[m],R:[r]}of G)k=smin(k,seg(x,y,z,[m[0],m[1]+.001,m[2]-.018],[m[0],m[1]+.0035,m[2]],r*1.02,r*1.03),.034);
  b=smin(b,k,.045);
  for(const{P,R:[r0,r1,r2,r3]}of G)f=smin(f,smin(smin(seg(x,y,z,P[0],P[1],r0,r1,.0014),seg(x,y,z,P[1],P[2],r1,r2,.0012),.010),seg(x,y,z,P[2],P[3],r2,r3,.0014),.010),.006); // phalanx shafts are fleshy, joints only slightly larger
  b=smin(b,f,.030);
  const[a0,a1,a2,a3]=SPEAR.thumb,[r0,r1,r2,r3]=SPEAR.thumbR;
  b=smin(b,smin(seg(x,y,z,a0,a1,r0,r1,.002),seg(x,y,z,a1,a2,r1,r2,.001),.03),.030);b=smin(b,seg(x,y,z,a2,a3,r2,r3,.002),.010);
  const[w0,w1,wr]=S.wrist;return smin(b,seg(x/1.10,y/.96,z,w0,w1,wr+.001,wr),.075);
}
const nz=v=>{const l=Math.hypot(...v)||1;return v.map(a=>a/l)};
/* ── Mesh (surface nets), normals taken straight from the shape, crevice shadow probed in many directions around the normal. joints: twelve joints [point, radius, previous point, next point]; nails: five nails [point, finger direction, nail face direction, half width], null is a nail that does not show ── */
function bake(file,shape,hi,joints,nails){
const cell=.008,lo=[-.25,-.26,-.36],[nx,ny,nw]=lo.map((a,i)=>Math.ceil((hi[i]-a)/cell)+1),at=(x,y,z)=>x+nx*(y+ny*z);
const V=new Float64Array(nx*ny*nw),ID=new Int32Array(nx*ny*nw).fill(-1),P=[],N=[],A=[],Q=[];
for(let z=0;z<nw;z++)for(let y=0;y<ny;y++)for(let x=0;x<nx;x++)V[at(x,y,z)]=shape(lo[0]+x*cell,lo[1]+y*cell,lo[2]+z*cell);
const grad=([x,y,z],e=.0045)=>{const a=shape(x+e,y-e,z-e),b=shape(x-e,y-e,z+e),k=shape(x-e,y+e,z-e),d=shape(x+e,y+e,z+e);return nz([a-b-k+d,-a-b+k+d,-a+b-k+d])};
const dirs=[[0,0,1]];for(const[deg,n]of[[28,6],[56,10],[76,12]])for(let i=0;i<n;i++){const a=deg*Math.PI/180,b=(i+(deg>50?.5:0))/n*2*Math.PI;dirs.push([Math.sin(a)*Math.cos(b),Math.sin(a)*Math.sin(b),Math.cos(a)])}
function shadow(p,g){ // 1 is open, 0 is closed inside a crevice
  const u=Math.abs(g[1])>.9?nz([0,g[2],-g[1]]):nz([g[2],0,-g[0]]),w=[g[1]*u[2]-g[2]*u[1],g[2]*u[0]-g[0]*u[2],g[0]*u[1]-g[1]*u[0]];let s=0,W=0;
  for(const r of dirs){const D=[0,1,2].map(i=>u[i]*r[0]+w[i]*r[1]+g[i]*r[2]);let o=1;for(const h of[.012,.026,.05,.09,.15])o=Math.min(o,Math.max(0,shape(...p.map((v,i)=>v+g[i]*.004+D[i]*h))/(h*(.25+.55*r[2]))));s+=o*(.35+r[2]);W+=.35+r[2]}
  s/=W;return s<.6?s*(.5+.5*s/.6):s; // deep crevices get darker still
}
const E=[[0,1],[2,3],[4,5],[6,7],[0,2],[1,3],[4,6],[5,7],[0,4],[1,5],[2,6],[3,7]];
for(let z=0;z<nw-1;z++)for(let y=0;y<ny-1;y++)for(let x=0;x<nx-1;x++){
  const v=E.length&&Array.from({length:8},(_,k)=>V[at(x+(k&1),y+(k>>1&1),z+(k>>2))]),s=[0,0,0];let q=0;
  for(const[a,b]of E)if((v[a]<0)!==(v[b]<0)){const t=v[a]/(v[a]-v[b]);[0,1,2].forEach(i=>{const m=a>>i&1;s[i]+=m+((b>>i&1)-m)*t});q++}
  if(!q)continue;let p=[x,y,z].map((v,i)=>lo[i]+(v+s[i]/q)*cell);for(let r=0;r<2;r++){const g=grad(p),d=shape(...p)*.7;p=p.map((v,i)=>v-g[i]*d)}
  ID[at(x,y,z)]=P.length;P.push(p);N.push(grad(p));A.push(shadow(p,N.at(-1)));
}
for(let z=1;z<nw-1;z++)for(let y=1;y<ny-1;y++)for(let x=1;x<nx-1;x++){const s=V[at(x,y,z)]<0,g=(i,j,k)=>ID[at(x-i,y-j,z-k)];
  if(s!==V[at(x+1,y,z)]<0)Q.push([g(0,1,1),g(0,0,1),g(0,0,0),g(0,1,0)]);if(s!==V[at(x,y+1,z)]<0)Q.push([g(1,0,1),g(0,0,1),g(0,0,0),g(1,0,0)]);if(s!==V[at(x,y,z+1)]<0)Q.push([g(1,1,0),g(0,1,0),g(0,0,0),g(1,0,0)])}
/* In deep crevices the mesh is coarser than the fold, so normals jump and look jagged: average with neighbouring points, more the more closed the crevice is */
const near=P.map(()=>new Set());for(const q of Q)q.forEach((a,i)=>{near[a].add(q[(i+1)%4]);near[a].add(q[(i+3)%4])});
for(let r=0;r<4;r++){const n2=[],a2=[],p2=[];P.forEach((p,i)=>{const L=[...near[i]],mean=T=>T===A?L.reduce((s,j)=>s+A[j],0)/L.length:[0,1,2].map(k=>L.reduce((s,j)=>s+T[j][k],0)/L.length),w=Math.min(.85,Math.max(.06,(.62-A[i])*2.4)),mix=(a,b,w)=>a.map((v,k)=>v+(b[k]-v)*w);
  n2.push(nz(mix(N[i],mean(N),w)));a2.push(A[i]+(mean(A)-A[i])*Math.max(.3,w));p2.push(mix(p,mean(P),w>.3?w*.6:0))});N.splice(0,N.length,...n2);A.splice(0,A.length,...a2);P.splice(0,P.length,...p2)}
/* ── Write: header (point count, quad count), joints and nails for the shader, positions, octahedral-packed normals, crevice shadow, then delta-encoded indices ── */
const J=[],dirOf=(a,b)=>nz(b.map((v,i)=>v-a[i]));for(const[p,r,from,to]of joints){const u=dirOf(p,to),v=from?dirOf(from,p):[0,0,0];J.push(...p,r,...nz(u.map((c,i)=>c+v[i])))}
for(const q of nails)if(q){const[p,d,n,w]=q,t=nz(d),k=n.reduce((s,v,i)=>s+v*t[i],0);J.push(...p,...t,...nz(n.map((v,i)=>v-t[i]*k)),w)}else J.push(9,9,9,9,9,9,9,9,9,.02);
const oct=([x,y,z])=>{const s=Math.abs(x)+Math.abs(y)+Math.abs(z);x/=s;y/=s;z/=s;if(z<0){const X=x;x=(1-Math.abs(y))*(X<0?-1:1);y=(1-Math.abs(X))*(y<0?-1:1)}return[x,y].map(v=>Math.round(v*32767))},ix=[];let last=0;
for(const q of Q)for(const i of q){const d=i-last;let v=d<0?-2*d-1:2*d;last=i;while(v>127){ix.push(v&127|128);v>>=7}ix.push(v)}
const parts=[new Uint32Array([P.length,Q.length]),new Float32Array(J),new Int16Array(P.flat().map(v=>Math.round(v*80000))),new Int16Array(N.flatMap(oct)),new Uint8Array(A.map(v=>Math.round(Math.min(1,v)*255))),new Uint8Array(ix)].map(a=>Buffer.from(a.buffer)),out=Buffer.concat(parts);
writeFileSync(new URL('../src/data/'+file,import.meta.url),out);console.log(file+': '+P.length+' points, '+Q.length*2+' triangles, '+Math.round(out.length/1024)+' KB');
}
bake('fist.mesh',fist,[.25,.15,.29],F.flatMap(({m,q,d,t,r})=>[[m,r,null,q],[q,r,m,d],[d,r,q,t]]),[null,null,null,null,[S.thumb[3],S.thumb[3].map((v,i)=>v-S.thumb[2][i]),[.10,-.72,.62],.0205]]);
bake('spear.mesh',spear,[.25,.15,.45],SPEAR.finger.flatMap(({P,R})=>[0,1,2].map(i=>[P[i],R[i],i?P[i-1]:null,P[i+1]])),[...SPEAR.finger.map(({P:[,,a,b],R:[,,,r]},f)=>{const d=b.map((v,i)=>v-a[i]);return[b.map((v,i)=>v+nz(d)[i]*.004-(f===3&&i===0?.0022:0)),d,[0,1,0],r*(f===3?.54:.61)]}),[SPEAR.thumb[3],SPEAR.thumb[3].map((v,i)=>v-SPEAR.thumb[2][i]),[.80,.55,0],.0205]]);
