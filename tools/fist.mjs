// Tạc nắm đấm trần rồi ghi thành lưới sẵn src/data/fist.mesh, game chỉ việc đọc ra vẽ. Chạy: node tools/fist.mjs, rồi node build.mjs
// Trục: x phía ngón cái, y mu bàn tay, z hướng đấm. Số trong S đã khớp với ảnh mẫu (viền tay và độ sáng tối của cả hai tay)
import {writeFileSync} from 'node:fs';
const S={
  finger:[ // khớp gốc, khớp giữa, khớp đầu, đầu ngón, bán kính, phần thịt phồng giữa hai khớp; từ ngón trỏ tới ngón út
    [[.0896,.0203,.0932],[.1161,-.0925,.1096],[.1003,-.0659,.0938],[.0919,-.0266,.0627],.0398,.116],
    [[.0332,.0191,.1173],[.0320,-.0860,.1520],null,null,.0395,.07],
    [[-.0326,.0161,.1056],[-.0300,-.0880,.1360],null,null,.0388,.07],
    [[-.0764,-.0069,.0884],[-.0850,-.0860,.1060],null,null,.0355,.07]],
  thumb:[[.070,-.040,-.125],[.1140,-.0655,-.0399],[.1325,-.1151,.0204],[.0280,-.1460,.0941]],thumbR:[.0474,.0510,.0492,.0414],
  thenar:[[.0846,-.0091,-.0688],.0607,.060,.0857],heel:[[-.0801,-.0255,-.0371],.0461,.056,.0965],web:[[.1024,-.0085,-.0031],.0405,.0571,.0549],palm:[[0,-.050,.030],.084,.0400,.058],
  wrist:[[0,-.002,-.160],[0,-.002,-.245],.0829]
};
/* ── Khối ── */
const smin=(a,b,k)=>{const h=k-Math.abs(a-b);if(h<=0)return a<b?a:b;const t=h/k;return(a<b?a:b)-t*t*t*k/6}; // nối bậc ba: độ cong đổi êm nên da không loang sáng tối
const ell=(x,y,z,[c,rx,ry,rz])=>{x-=c[0];y-=c[1];z-=c[2];const X=x/rx,Y=y/ry,Z=z/rz,a=Math.sqrt(X*X+Y*Y+Z*Z),p=X/rx,q=Y/ry,r=Z/rz,b=Math.sqrt(p*p+q*q+r*r);return b<1e-6?-Math.min(rx,ry,rz):a*(a-1)/b};
const seg=(x,y,z,A,B,r1,r2,g=0)=>{const bx=B[0]-A[0],by=B[1]-A[1],bz=B[2]-A[2],px=x-A[0],py=y-A[1],pz=z-A[2];let t=(px*bx+py*by+pz*bz)/(bx*bx+by*by+bz*bz);t=t<0?0:t>1?1:t;const u=px-bx*t,v=py-by*t,w=pz-bz*t;return Math.sqrt(u*u+v*v+w*w)-(r1+(r2-r1)*t+g*4*t*(1-t))};
const F=S.finger.map(([m,q,d,t,r,g],i)=>{d=d||[q[0]*.95,q[1]-.016,q[2]-.082];t=t||[d[0],d[1]+.052,d[2]-.004];return{m,q,d,t,r,g,crease:i?.010:.0112,carpal:[m[0]*.42,-.004,-.1396]}});
function fist(x,y,z){
  let b=9,k=9,f=9;
  for(const a of F)b=smin(b,seg(x,y,z,a.carpal,[a.m[0]*.97,a.m[1]-.012,a.m[2]-.022],.0498,.0488),.075); // bốn xương bàn tay bọc thịt dày, nên mu bàn tay đầy và không thấy gân
  b=smin(b,ell(x,y,z,S.thenar),.06);b=smin(b,ell(x,y,z,S.heel),.06);b=smin(b,ell(x,y,z,S.palm),.05);
  b=smin(b,ell(x,y,z,S.web),.0197); // cơ giữa ngón cái và ngón trỏ, gờ của nó che một phần hõm dưới ngón trỏ
  for(const a of F)k=smin(k,seg(x,y,z,[a.m[0],a.m[1]+.0052,a.m[2]-.016],[a.m[0],a.m[1]+.0092,a.m[2]],a.r*1.046,a.r*1.068),.0300); // gò khớp gốc ngón, tròn và liền nhau
  b=smin(b,k,.0451);
  for(const{m,q,d,t,r,g,crease}of F){ // đốt gốc, rồi hai đốt sau gập sát lại, chỗ gập là một nếp
    const a=seg(x,y,z,m,q,r*1.04,r*.98,r*g),e=smin(seg(x,y,z,q,d,r*.98,r*.93,r*.06),seg(x,y,z,d,t,r*.92,r*.80),.024);f=smin(f,smin(a,e,crease),.009);
  }
  const u=y<-.035?0:y>.012?1:(y+.035)/.047;b=smin(b,f,.0118+.0182*u*u*(3-2*u)); // phía mu thì ngón liền vào bàn tay, bên dưới thì tách hẳn cho kẽ rõ
  const[a0,a1,a2,a3]=S.thumb,[r0,r1,r2,r3]=S.thumbR;
  b=smin(b,smin(seg(x,y,z,a0,a1,r0,r1,.002),seg(x,y,z,a1,a2,r1,r2,.001),.03),.0390);b=smin(b,seg(x,y,z,a2,a3,r2,r3,.002),.015);
  const[w0,w1,wr]=S.wrist;return smin(b,seg(x/1.10,y/.96,z,w0,w1,wr+.001,wr),.075);
}
/* ── Lưới (surface nets), pháp tuyến lấy thẳng từ khối, bóng khe dò theo nhiều hướng quanh pháp tuyến ── */
const nz=v=>{const l=Math.hypot(...v)||1;return v.map(a=>a/l)},cell=.008,lo=[-.25,-.26,-.36],hi=[.25,.15,.29],[nx,ny,nw]=lo.map((a,i)=>Math.ceil((hi[i]-a)/cell)+1),at=(x,y,z)=>x+nx*(y+ny*z);
const V=new Float64Array(nx*ny*nw),ID=new Int32Array(nx*ny*nw).fill(-1),P=[],N=[],A=[],Q=[];
for(let z=0;z<nw;z++)for(let y=0;y<ny;y++)for(let x=0;x<nx;x++)V[at(x,y,z)]=fist(lo[0]+x*cell,lo[1]+y*cell,lo[2]+z*cell);
const grad=([x,y,z],e=.0045)=>{const a=fist(x+e,y-e,z-e),b=fist(x-e,y-e,z+e),k=fist(x-e,y+e,z-e),d=fist(x+e,y+e,z+e);return nz([a-b-k+d,-a-b+k+d,-a+b-k+d])};
const dirs=[[0,0,1]];for(const[deg,n]of[[28,6],[56,10],[76,12]])for(let i=0;i<n;i++){const a=deg*Math.PI/180,b=(i+(deg>50?.5:0))/n*2*Math.PI;dirs.push([Math.sin(a)*Math.cos(b),Math.sin(a)*Math.sin(b),Math.cos(a)])}
function shadow(p,g){ // 1 là thoáng, 0 là kín trong khe
  const u=Math.abs(g[1])>.9?nz([0,g[2],-g[1]]):nz([g[2],0,-g[0]]),w=[g[1]*u[2]-g[2]*u[1],g[2]*u[0]-g[0]*u[2],g[0]*u[1]-g[1]*u[0]];let s=0,W=0;
  for(const r of dirs){const D=[0,1,2].map(i=>u[i]*r[0]+w[i]*r[1]+g[i]*r[2]);let o=1;for(const h of[.012,.026,.05,.09,.15])o=Math.min(o,Math.max(0,fist(...p.map((v,i)=>v+g[i]*.004+D[i]*h))/(h*(.25+.55*r[2]))));s+=o*(.35+r[2]);W+=.35+r[2]}
  s/=W;return s<.6?s*(.5+.5*s/.6):s; // khe sâu thì tối thêm
}
const E=[[0,1],[2,3],[4,5],[6,7],[0,2],[1,3],[4,6],[5,7],[0,4],[1,5],[2,6],[3,7]];
for(let z=0;z<nw-1;z++)for(let y=0;y<ny-1;y++)for(let x=0;x<nx-1;x++){
  const v=E.length&&Array.from({length:8},(_,k)=>V[at(x+(k&1),y+(k>>1&1),z+(k>>2))]),s=[0,0,0];let q=0;
  for(const[a,b]of E)if((v[a]<0)!==(v[b]<0)){const t=v[a]/(v[a]-v[b]);[0,1,2].forEach(i=>{const m=a>>i&1;s[i]+=m+((b>>i&1)-m)*t});q++}
  if(!q)continue;let p=[x,y,z].map((v,i)=>lo[i]+(v+s[i]/q)*cell);for(let r=0;r<2;r++){const g=grad(p),d=fist(...p)*.7;p=p.map((v,i)=>v-g[i]*d)}
  ID[at(x,y,z)]=P.length;P.push(p);N.push(grad(p));A.push(shadow(p,N.at(-1)));
}
for(let z=1;z<nw-1;z++)for(let y=1;y<ny-1;y++)for(let x=1;x<nx-1;x++){const s=V[at(x,y,z)]<0,g=(i,j,k)=>ID[at(x-i,y-j,z-k)];
  if(s!==V[at(x+1,y,z)]<0)Q.push([g(0,1,1),g(0,0,1),g(0,0,0),g(0,1,0)]);if(s!==V[at(x,y+1,z)]<0)Q.push([g(1,0,1),g(0,0,1),g(0,0,0),g(1,0,0)]);if(s!==V[at(x,y,z+1)]<0)Q.push([g(1,1,0),g(0,1,0),g(0,0,0),g(1,0,0)])}
/* Trong khe sâu, lưới thưa hơn nếp gập nên pháp tuyến nhảy răng cưa: trung bình với các điểm kề, khe càng kín thì trung bình càng nhiều */
const near=P.map(()=>new Set());for(const q of Q)q.forEach((a,i)=>{near[a].add(q[(i+1)%4]);near[a].add(q[(i+3)%4])});
for(let r=0;r<4;r++){const n2=[],a2=[],p2=[];P.forEach((p,i)=>{const L=[...near[i]],mean=T=>T===A?L.reduce((s,j)=>s+A[j],0)/L.length:[0,1,2].map(k=>L.reduce((s,j)=>s+T[j][k],0)/L.length),w=Math.min(.85,Math.max(.06,(.62-A[i])*2.4)),mix=(a,b,w)=>a.map((v,k)=>v+(b[k]-v)*w);
  n2.push(nz(mix(N[i],mean(N),w)));a2.push(A[i]+(mean(A)-A[i])*Math.max(.3,w));p2.push(mix(p,mean(P),w>.3?w*.6:0))});N.splice(0,N.length,...n2);A.splice(0,A.length,...a2);P.splice(0,P.length,...p2)}
/* ── Ghi: đầu tệp (số điểm, số ô), khớp và móng ngón cái cho shader, vị trí, pháp tuyến gói bát diện, bóng khe, rồi chỉ số ghi theo độ lệch ── */
const J=[];for(const{m,q,d,t,r}of F)[[m,q,m],[q,d,m],[d,t,q]].forEach(([p,to,from])=>J.push(...p,r,...nz(nz(to.map((v,i)=>v-p[i])).map((v,i)=>v+(p===m?0:nz(p.map((v,i)=>v-from[i]))[i])))));
const c=S.thumb[3],td=nz(c.map((v,i)=>v-S.thumb[2][i])),tw=[.10,-.72,.62],dt=tw.reduce((s,v,i)=>s+v*td[i],0);J.push(...c,...td,...nz(tw.map((v,i)=>v-td[i]*dt)));
const oct=([x,y,z])=>{const s=Math.abs(x)+Math.abs(y)+Math.abs(z);x/=s;y/=s;z/=s;if(z<0){const X=x;x=(1-Math.abs(y))*(X<0?-1:1);y=(1-Math.abs(X))*(y<0?-1:1)}return[x,y].map(v=>Math.round(v*32767))},ix=[];let last=0;
for(const q of Q)for(const i of q){const d=i-last;let v=d<0?-2*d-1:2*d;last=i;while(v>127){ix.push(v&127|128);v>>=7}ix.push(v)}
const parts=[new Uint32Array([P.length,Q.length]),new Float32Array(J),new Int16Array(P.flat().map(v=>Math.round(v*80000))),new Int16Array(N.flatMap(oct)),new Uint8Array(A.map(v=>Math.round(Math.min(1,v)*255))),new Uint8Array(ix)].map(a=>Buffer.from(a.buffer)),out=Buffer.concat(parts);
writeFileSync(new URL('../src/data/fist.mesh',import.meta.url),out);console.log(P.length+' điểm, '+Q.length*2+' tam giác, '+Math.round(out.length/1024)+' KB');
