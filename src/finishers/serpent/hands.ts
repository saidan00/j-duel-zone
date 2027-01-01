/* ───── Aqua Serpent, phần bàn tay: kết ấn thật nhanh, từng đốt ngón cử động liền mạch ─────
   Mỗi bàn tay là một lưới duy nhất (năm ngón, dựng ở dáng xoè). Mỗi khung hình tính xương (aqBones), shader đưa từng đỉnh theo xương rồi ép nó về đúng bề mặt của bàn tay ở dáng mới (tay() bên dưới, cùng kiểu khối với makeHand),
   nên gập tới đâu da vẫn tròn đầy, không bẹp ở khớp, và lúc nào cũng đúng năm ngón. Bóng ở khe tính cả bàn tay kia, chỗ hai tay đan nhau tự tối lại.
   Trục của bàn tay như mọi nơi: x phía ngón cái, y mu bàn tay, z hướng ngón tay */
// @ts-nocheck
import {clamp,lerp} from '../../core/base.ts';
import {baker,f32,kept} from '../../engine/bake.ts';
import {add,cross,dot,len,mat,mix3,mul,norm,sub} from '../../core/math.ts';
import {OBJ_FS,cap,draw,ell,gl,mesh,netData,objP,packMesh,program,root,smin} from '../../engine/webgl.ts';
import {view} from '../../engine/view.ts';
import {CUFF_MID,PALM,bareArm} from '../../stances/barehand.ts';
//@dung ngon
const AQ_FG=PALM.map(([x,z,s,l,r])=>({o:[x,.004,z],s,l:[.44,.32,.235].map(k=>k*l*1.05),r:[1.0,.93,.875,.77].map(k=>k*r*.93)})); // ngón thon hơn makeHand một chút để đan được vào nhau
const AQ_TB={o:[.064,-.030,-.112],l:[.102,.084,.072],r:[.0440,.0425,.0385,.0315]}; // ngón cái: ba đốt kể từ cổ tay
export const AQ_WR={o:[0,-.002,-.12],l:.20,r:[.069,.079],arm:.0675}; // khớp cổ tay, đoạn cổ tay liền với cẳng tay; arm: bán kính chỗ cẳng tay bắt đầu, nằm lọt trong đoạn cổ tay rồi mới lộ dần ra nên không thấy mối nối
/* Dáng tay p: F độ gập ba đốt của bốn ngón, S độ xoè từng ngón, T hướng ba đốt ngón cái, c móng ngón cái quay ra ngoài (0) hay ra trước (1), w hướng từ cổ tay về khuỷu.
   Trả về P: 20 khớp [x, y, z, bán kính], B: 17 xương, mỗi xương gốc, hướng, phía lưng */
export function aqBones(p){
  const P=[],B=[];
  AQ_FG.forEach((f,i)=>{const h=norm([f.s*p.S[i]*.68,0,1]);let a=0,q=f.o;P.push([...q,f.r[0]]);
    for(let k=0;k<3;k++){a+=p.F[i][k]*Math.PI/180;const c=Math.cos(a),s=Math.sin(a),d=[h[0]*c,-s,h[2]*c];B.push(q,d,[h[0]*s,c,h[2]*s]);q=add(q,mul(d,f.l[k]));P.push([...q,f.r[k+1]])}});
  let q=AQ_TB.o;const tw=mix3([.6,.45,.45],[.15,-.9,.5],p.c);P.push([...q,AQ_TB.r[0]]);
  for(let k=0;k<3;k++){const d=norm(p.T[k]),r=norm(AQ_REST.T[k]),x=cross(r,d),n=norm(sub([.6,.45,.45],mul(r,dot([.6,.45,.45],r))));B.push(q,d,add(add(mul(n,dot(r,d)),cross(x,n)),mul(x,dot(x,n)/(1+dot(r,d)))));q=add(q,mul(d,AQ_TB.l[k]));P.push([...q,AQ_TB.r[k+1]])}
  B.push([0,0,0],[0,0,1],[0,1,0]);const w=norm(p.w),y=norm(sub([0,1,0],mul(w,w[1])));B.push(AQ_WR.o,w,y);
  const e=norm(p.T[2]);return{P,B,nail:norm(sub(tw,mul(e,dot(tw,e))))}; // da ngón cái xoay theo đường ngắn nhất từ dáng xoè nên không bị vặn, còn móng quay theo c
}
const AQ_REST={F:[[2,4,3],[2,4,3],[2,4,3],[2,4,3]],S:[1.55,1.5,1.6,1.45],T:[[.74,-.36,.57],[.76,-.32,.57],[.70,-.28,.66]],c:0,w:[0,0,-1]};
/* Khối của bàn tay, dùng ở hai nơi: dựng lưới dáng xoè (JS) và ép đỉnh về bề mặt (shader). Sửa một bên thì sửa cả bên kia */
const AQ_ELL=[[0,.000,.022,.122,.049,.140],[.004,-.004,-.085,.090,.058,.099],[.066,-.022,-.044,.047,.044,.080],[-.074,-.018,-.034,.039,.041,.088],[.078,.008,.022,.030,.024,.058]],AQ_ELK=[0,.05,.03,.03,.03];
function aqSDF(P,w){
  const sg=(x,y,z,i)=>cap(x,y,z,P[i],P[i+1],P[i][3],P[i+1][3]),e1=add(AQ_WR.o,mul(w,AQ_WR.l));
  return(x,y,z)=>{
    let h=9;AQ_ELL.forEach((e,i)=>{const d=ell(x,y,z,...e);h=i?smin(h,d,AQ_ELK[i]):d});h=smin(h,cap(x,y,z,AQ_WR.o,e1,...AQ_WR.r),.055);
    let f=9,k=9;for(let i=0;i<4;i++){const a=P[i*4];f=Math.min(f,sg(x,y,z,i*4),sg(x,y,z,i*4+1),sg(x,y,z,i*4+2));k=Math.min(k,root(x-a[0],y-a[1]-.009,z-a[2]+.004)-a[3]*1.03)}
    f=smin(f,k,.02);h=smin(h,f,.034);h=smin(h,sg(x,y,z,16),.030);return smin(h,Math.min(sg(x,y,z,17),sg(x,y,z,18)),.016);
  };
}
const AQ_HAND_CELL=.0100; // cỡ ô lưới bàn tay
function aqHandData(){ // lưới dáng xoè, mỗi đỉnh nhớ toạ độ của nó theo hai xương gần nhất
  const{P,B}=aqBones(AQ_REST),{P:V,I}=netData(aqSDF(P,[0,0,-1]),[-.30,-.17,-.33],[.38,.13,.47],AQ_HAND_CELL,.004),n=V.length/3,L0=[],L1=[],W=[],ID=[],R=[],sm=(a,b,x)=>{x=clamp((x-a)/(b-a),0,1);return x*x*(3-2*x)};
  const loc=(b,p)=>{const o=B[b*3],d=B[b*3+1],y=B[b*3+2],q=sub(p,o);return[dot(q,cross(y,d)),dot(q,y),dot(q,d)]};
  for(let i=0;i<n;i++){
    const p=[V[i*3],V[i*3+1],V[i*3+2]];let best=9,id=5,q=0,lat=0; // ngón nào gần nhất, đang ở đoạn thứ mấy của ngón đó
    for(let c=0;c<5;c++)for(let k=0;k<3;k++){const a=P[c*4+k],b=P[c*4+k+1],d=sub(b,a),L=dot(d,d),t=dot(sub(p,a),d)/L,u=clamp(t,k?0:-.6,1),e=len(sub(p,add(a,mul(d,u))))-lerp(a[3],b[3],clamp(u,0,1));if(e<best){best=e;id=c;q=k+(k<2?u:clamp(t,0,1));lat=len(sub(p,add(a,mul(d,t))))/a[3]}}
    let b0=16,b1=16,w=0,wp=1-sm(-.10,-.16,p[2]); // hai xương của ngón và tỉ lệ giữa chúng; wp: đứng yên theo lòng bàn tay mấy phần
    if(id<4){const s=q*AQ_FG[id].l[0],j=Math.min(2,Math.round(q));if(j)b0=id*3+j-1;else b0=id*3;b1=id*3+j;w=j?sm(j-.24,j+.24,q):0;wp=1-sm(-.03,.045,s)*(q<.5?1-sm(1.02,1.5,lat)*(1-sm(.30,.5,q)):1)}
    else if(id===4&&q>.05&&best<.05){const j=clamp(Math.round(q),1,2);b0=11+j;b1=12+j;w=sm(j-.26,j+.26,q);wp=1-sm(.05,.58,q)*(1-sm(.006,.034,best)*(1-sm(1.05,1.45,q)));q*=1-wp}else id=5;
    if(id<5&&wp>.985){id=5;b0=b1=16}if(id===5)q=0;
    L0.push(...loc(b0,p));L1.push(...loc(b1,p));W.push(b0,b1,w,Math.max(0,q));ID.push(id);R.push(...p,wp)}
  return{...packMesh(L0,L1,I,ID),W:f32(W),R:f32(R)};
}
//@het
baker('serpenthand','toan luoi tay ngon',aqHandData);export const AQ_HAND={m:null,n:0};
export function aqHandMesh(){
  if(AQ_HAND.m)return AQ_HAND.m;const d=kept('serpenthand');
  const m=mesh(d.P,d.N,d.I,d.A),l=4; /* chỗ của aR, gán sẵn trong compileProg */ gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ARRAY_BUFFER,d.W,gl.STATIC_DRAW);gl.enableVertexAttribArray(3);gl.vertexAttribPointer(3,4,gl.FLOAT,false,0,0);gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ARRAY_BUFFER,d.R,gl.STATIC_DRAW);gl.enableVertexAttribArray(l);gl.vertexAttribPointer(l,4,gl.FLOAT,false,0,0);AQ_HAND.n=d.P.length/3;return AQ_HAND.m=m;
}
export const aqHandP=program(`#version 300 es
precision highp float; precision highp int;
in vec3 aP,aN; in float aA; in vec4 aC,aR; // aP, aN: toạ độ theo xương thứ nhất, thứ hai; aR: chỗ của đỉnh ở dáng xoè, đứng yên theo lòng bàn tay mấy phần; aA: thuộc ngón nào (5 là lòng bàn tay); aC: hai xương, tỉ lệ, đang ở đoạn thứ mấy của ngón
uniform mat4 uVP,uM,uTo; uniform vec4 uF[40]; uniform ivec2 uIt; uniform vec3 uBc,uBh; uniform vec3 uB[51],uW,uW2; // uF: khớp tay này rồi khớp tay kia, uIt: số lần đo mặt da, số mẫu bóng khe, uBc, uBh: hộp bao tay kia, uTo: từ tay này sang toạ độ tay kia, uW: hướng cẳng tay
out vec3 vW,vN,vL,vLN; out float vA,vF; // vF: đoạn cổ tay mờ dần vào cẳng tay
float smin(float a,float b,float k){float h=max(k-abs(a-b),0.)/k;return min(a,b)-h*h*k*.25;}
float ell(vec3 p,vec3 c,vec3 r){p-=c;float a=length(p/r),b=length(p/(r*r));return b<1e-5?-min(r.x,min(r.y,r.z)):a*(a-1.)/b;}
float cap(vec3 p,vec4 a,vec4 b){vec3 d=b.xyz-a.xyz,q=p-a.xyz;float t=clamp(dot(q,d)/dot(d,d),0.,1.);return length(q-d*t)-mix(a.w,b.w,t);}
float bent(vec3 p,int j){ vec4 a=uF[j],b=uF[j+1],c=uF[j+2]; float k=.022*(1.-dot(normalize(b.xyz-a.xyz),normalize(c.xyz-b.xyz)))+1e-4; return smin(cap(p,a,b),cap(p,b,c),min(k,.018)); } // hai đốt liền nhau: duỗi thẳng thì nối trơn, càng gập thịt trong khớp càng đùn vào nhau
float palm(vec3 p,vec3 w){ float h=${AQ_ELL.map(e=>`ell(p,vec3(${e.slice(0,3).map(v=>v.toFixed(3))}),vec3(${e.slice(3).map(v=>v.toFixed(3))}))`).reduce((a,b,i)=>`smin(${a},${b},${AQ_ELK[i].toFixed(3)})`)};
  const vec3 o=vec3(${AQ_WR.o.map(v=>v.toFixed(3))}); return smin(h,cap(p,vec4(o,${AQ_WR.r[0]}),vec4(o+w*${AQ_WR.l},${AQ_WR.r[1]})),.055); }
int ID; float Q; // đỉnh đang xét thuộc ngón nào, đoạn thứ mấy
float skinD(vec3 p){ // bề mặt mà đỉnh này thuộc về: ngón của nó trọn vẹn, ngón khác chỉ tính đốt gốc, càng ra xa lòng bàn tay thì càng không dính với gì khác
  float far=ID<4?smoothstep(.22,.75,Q)*.3:ID==4?smoothstep(1.2,1.8,Q)*.3:0.,h=9.,f=9.,k=9.;
  if(far<.29){ h=palm(p,uW); for(int i=0;i<4;i++){ vec4 a=uF[i*4]; f=min(f,cap(p,a,uF[i*4+1])+(i==ID?0.:far)); k=min(k,length(p-a.xyz-vec3(0.,.009,-.004))-a.w*1.03+(i==ID?0.:far)); } if(ID==4)f+=smoothstep(.85,1.25,Q)*.3; }
  if(ID<4){ int j=ID*4; f=min(f,min(bent(p,j),bent(p,j+1))); }
  if(far<.29){ f=smin(f,k,.02); h=smin(h+far,f,.034); if(ID>=4)h=smin(h,cap(p,uF[16],uF[17]),.030); else h=smin(h,cap(p,uF[16],uF[17])+far,.030); }else h=f;
  if(ID==4){ float t=bent(p,17); h=far<.29?smin(h,t,.016):min(t,cap(p,uF[16],uF[17])); }else if(ID==5)h=smin(h,cap(p,uF[17],uF[18]),.016);
  return h; }
float fullD(vec3 p,int o,vec3 w){ float d=palm(p,w); for(int i=o;i<o+20;i++)if((i&3)<3)d=min(d,cap(p,uF[i],uF[i+1])); return d; } // cả bàn tay (o=0: tay này, o=20: tay kia), để tính bóng khe
const vec3 TET[4]=vec3[4](vec3(1,-1,-1),vec3(-1,-1,1),vec3(-1,1,-1),vec3(1,1,1));
void main(){
  ID=int(aA+.5); Q=aC.w; int a=int(aC.x+.5)*3,b=int(aC.y+.5)*3; const float e=.0035;
  vec3 p=mix(mix(uB[a]+cross(uB[a+2],uB[a+1])*aP.x+uB[a+2]*aP.y+uB[a+1]*aP.z,uB[b]+cross(uB[b+2],uB[b+1])*aN.x+uB[b+2]*aN.y+uB[b+1]*aN.z,aC.z),aR.xyz,aR.w),n;
  vec3 g=vec3(0); float sum=0.; for(int i=0;i<uIt.x;i++){ vec3 k=TET[i&3]; float d=skinD(p+k*e); g+=k*d; sum+=d; if((i&3)==3){ float l=max(length(g),1e-9); n=g/l; p-=n*clamp(sum*.25/clamp(l/(4.*e),.6,1.2),-.05,.05); g=vec3(0); sum=0.; } } // uIt là uniform để trình dịch không trải vòng lặp: skinD chỉ bị chép ra một lần. Chia cho độ dốc để hai vòng đã tới mặt
  float ao=0.,m=1.; for(int i=0;i<uIt.y;i++){ int o=i&1; float h=i<2?.025:.07; vec3 q=p+n*h; bool near=true; if(o==1){ q=(uTo*vec4(q,1)).xyz; vec3 d=abs(q-uBc)-uBh; near=max(d.x,max(d.y,d.z))<h+.02; } // tay kia: q ở xa hộp bao của nó thì không che được gì
    if(near){ float d=fullD(q,o*20,o==1?uW2:uW); m=o==1?min(m,d):d; } if(o==1)ao+=clamp(m/h,0.,1.)*.5; }
  ao=mix(ao,1.,smoothstep(-.02,.10,dot(p-vec3(0.,0.,-.12),uW))); // cổ tay: sáng bằng cẳng tay nối vào nó
  vec4 w=uM*vec4(p,1); vW=w.xyz; vN=mat3(uM)*n; vL=p; vLN=n; vA=ao; float wr=dot(p-vec3(0.,0.,-.12),uW); if(ID<5)wr=-1.; vF=1.-smoothstep(.05,.15,wr); gl_Position=uVP*w; gl_Position.z-=.0012*smoothstep(-.01,.04,wr)*gl_Position.w;
}`,OBJ_FS.replace('in float vA;','in float vA,vF;').replace('o=vec4(tone(c)*uAlpha,uAlpha)','if(vF<.004)discard; o=vec4(tone(c),1)*uAlpha*vF').replace('float pm=','float pm=smoothstep(-.090,-.076,vL.y)*').replace('nail*.85','nail*.6'),true); // đường chỉ tay chỉ nằm trên lòng bàn tay, không in lên ngón đang gập
const aqMat=(s,p,k)=>{const f=norm(p.f),u=norm(sub(p.u,mul(f,dot(p.u,f)))),x=mul(cross(u,f),s);return mat(mul(x,k),mul(u,k),mul(f,k),p.p)}; // p: chỗ đặt, f: hướng ngón, u: phía mu
function aqTo(A,B){ // từ toạ độ bàn tay A sang toạ độ bàn tay B (hai ma trận vuông góc, phóng đều)
  const kb=dot([B[0],B[1],B[2]],[B[0],B[1],B[2]]),R=[0,1,2].map(i=>[B[i*4],B[i*4+1],B[i*4+2]]),d=[A[12]-B[12],A[13]-B[13],A[14]-B[14]],o=new Float32Array(16);
  for(let c=0;c<3;c++)for(let r=0;r<3;r++)o[c*4+r]=dot([A[c*4],A[c*4+1],A[c*4+2]],R[r])/kb;for(let r=0;r<3;r++)o[12+r]=dot(d,R[r])/kb;o[15]=1;return o;
}
function aqBox(P,w){ // hộp bao một bàn tay trong toạ độ của nó: [tâm, nửa cạnh]
  const lo=[-.12,-.075,-.20],hi=[.12,.07,.17],put=(p,r)=>{for(let k=0;k<3;k++){lo[k]=Math.min(lo[k],p[k]-r);hi[k]=Math.max(hi[k],p[k]+r)}}; // sẵn có: các khối của lòng bàn tay
  for(const p of P)put(p,p[3]*1.05);put(AQ_WR.o,AQ_WR.r[0]);put(add(AQ_WR.o,mul(w,AQ_WR.l)),AQ_WR.r[1]);return[mix3(lo,hi,.5),mul(sub(hi,lo),.5)];
}
export function aqDrawHands(o,H,glow,gc,cloth){ // H: hai tay [{s, M, p: dáng, el: khuỷu, sh: vai}]. o: chỗ nhận số của objP, để vẽ cẳng tay và tay áo
  const m=aqHandMesh(),B=H.map(h=>aqBones(h.p)),u=aqHandP.u,w=H.map(h=>norm(h.p.w));
  gl.useProgram(objP.p);gl.uniform4f(o.uGlow,...glow);for(const h of H)bareArm(o,h.M,h.el,h.sh,gc,cloth||gc,AQ_WR.o,CUFF_MID,AQ_WR.arm);gl.uniform4f(o.uGlow,0,0,0,0);gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA); // cẳng tay vẽ trước, đoạn cổ tay của bàn tay mờ dần đè lên nên không thấy mối nối
  gl.useProgram(aqHandP.p);gl.uniformMatrix4fv(u.uVP,false,view.VP);gl.uniform3fv(u.uCam,view.cam);gl.uniform1i(u.uGrain,0);gl.uniform1f(u.uAlpha,1);gl.uniform1i(u.uKind,5);gl.uniform4f(u.uGlow,...glow);gl.uniform3fv(u.uGlowC,gc);gl.uniform1fv(u.uNw,[.0150,.0155,.0148,.0126,.0180]);
  H.forEach((h,i)=>{const b=B[i],c=B[1-i],N=[[],[],[]],J=[[],[]];
    for(let f=0;f<5;f++){const k=(f*3+2)*3,tip=b.P[f*4+3],d=b.B[k+1];N[0].push(...add(tip,mul(d,.006)));N[1].push(...d);N[2].push(...(f<4?b.B[k+2]:b.nail))}
    for(let f=0;f<4;f++)for(let q=0;q<3;q++){const d=b.B[(f*3+q)*3+1],e=q?b.B[(f*3+q-1)*3+1]:[0,0,1];J[0].push(...b.P[f*4+q]);J[1].push(...norm(add(d,e)))}
    gl.uniform3fv(u.uNp,N[0]);gl.uniform3fv(u.uNd,N[1]);gl.uniform3fv(u.uNn,N[2]);gl.uniform4fv(u.uJp,J[0]);gl.uniform3fv(u.uJd,J[1]);
    gl.uniformMatrix4fv(u.uM,false,h.M);gl.uniformMatrix4fv(u.uTo,false,aqTo(h.M,H[1-i].M));{const x=aqBox(c.P,w[1-i]);gl.uniform4fv(u.uF,[...b.P,...c.P].flat());gl.uniform2i(u.uIt,8,4);gl.uniform3fv(u.uBc,x[0]);gl.uniform3fv(u.uBh,x[1])}gl.uniform3fv(u.uB,b.B.flat());gl.uniform3fv(u.uW,w[i]);gl.uniform3fv(u.uW2,w[1-i]);draw(m)});gl.disable(gl.BLEND);gl.useProgram(objP.p);
}
/* Mười hai ấn theo mười hai con giáp, nhìn từ phía người chơi, đã tính sẵn cho các đầu ngón chạm đúng chỗ, ngón đan nhau mà không xuyên vào nhau, khớp nào cũng trong tầm gập của tay thật. Toạ độ quanh chỗ hai tay gặp nhau, đơn vị là cỡ bàn tay.
   p: chỗ đặt, f: hướng ngón, u: phía mu, F, S, T, c như aqBones; g: cả ấn nghiêng, xoay, lật; e: khuỷu tay phải. Không có L thì tay trái là ảnh gương của tay phải */
export const AQ_SEALS={
  rat:{g:[-.2,-.15,0],e:[.6,-.84,.62],R:{p:[.046,.165,-.066],f:[-.863,.502,-.052],u:[.099,.067,-.993],F:[[56,80,46],[63,89,51],[63,87,52],[65,88,52]],S:[.1,.1,.1,.1],T:[[.62,-.3,.72],[.45,-.45,.77],[.1,-.62,.78]],c:.8},
    L:{p:[-.06,-.143,.052],f:[.209,.975,-.073],u:[-.706,.098,-.702],F:[[-4,4,2],[13,4,3],[75,98,58],[80,93,57]],S:[.25,.01,.3,.29],T:[[.46,-.51,.73],[.05,-.71,.71],[-.76,-.46,.46]],c:1}}, // Tý: tay trái dựng trỏ và giữa, tay phải ôm lấy hai ngón đó
  ox:{g:[-.12,.3,0],e:[.66,-.8,.6],R:{p:[.227,-.007,-.007],f:[-.88,.45,-.155],u:[.33,.341,-.88],F:[[-9,4,3],[17,6,4],[23,12,5],[-14,3,3]],S:[0,.5,1.12,1.62],T:[[.62,-.3,.72],[.42,-.42,.8],[.2,-.45,.87]],c:.3},
    L:{p:[-.089,-.165,-.048],f:[-.039,.997,-.065],u:[-.999,-.039,.004],F:[[2,3,2],[8,3,2],[70,99,58],[80,93,56]],S:[1.5,-1.05,.29,.29],T:[[.46,-.51,.73],[.05,-.71,.71],[-.76,-.46,.46]],c:1}}, // Sửu: tay phải nằm ngang, đan qua hai ngón trái dựng đứng
  tiger:{g:[.42,.3,0],e:[.54,-1.05,.45],R:{p:[.054,.016,-.006],f:[.128,.91,-.395],u:[.982,-.061,.178],F:[[20,13,5],[40,97,46],[31,68,44],[42,107,50]],S:[.05,1.17,1.33,1.51],T:[[.44,-.26,.86],[.08,-.14,.99],[-.07,-.1,.99]],c:0},
    L:{p:[-.118,-.002,-.062],f:[-.131,.921,-.366],u:[-.991,-.108,.083],F:[[16,13,6],[52,88,46],[75,106,47],[62,90,46]],S:[.28,.82,1.04,1.5],T:[[.41,-.22,.89],[.14,-.12,.98],[.06,-.07,1]],c:0}}, // Dần: hai ngón trỏ dựng chụm đầu, ba ngón kia đan nhau
  hare:{g:[-.1,-.18,0],e:[.66,-.78,.6],R:{p:[.089,.121,-.035],f:[-.942,.336,-.01],u:[.122,.314,-.941],F:[[80,97,59],[83,97,58],[72,98,58],[10,3,2]],S:[.19,.2,.2,.8],T:[[.56,-.5,.66],[.11,-.68,.73],[-.9,-.37,.21]],c:1},
    L:{p:[-.108,-.111,.014],f:[.942,.328,-.071],u:[-.171,.288,-.942],F:[[10,3,2],[72,98,58],[83,96,58],[80,93,56]],S:[.4,.2,.2,.18],T:[[.81,-.1,.58],[.94,0,.34],[.99,.05,.1]],c:0}}, // Mão: ngón út phải duỗi ngang, dưới là ngón trỏ trái, ngón cái trái dựng
  dragon:{g:[.1,.3,0],e:[.8,-.34,.62],R:{p:[.114,-.018,.007],f:[-.037,-.321,-.947],u:[.965,-.257,.05],F:[[62,90,46],[56,91,46],[68,90,46],[7,2,1]],S:[1.3,.92,1,1.75],T:[[.62,-.57,.54],[.79,-.55,.28],[.85,-.51,.13]],c:0},
    L:{p:[-.13,-.068,-.057],f:[.168,-.377,-.911],u:[-.957,-.284,-.059],F:[[42,68,37],[45,108,49],[34,77,43],[17,13,7]],S:[1.37,.89,1,1.73],T:[[.72,-.62,.31],[.82,-.57,.08],[.84,-.52,-.14]],c:0}}, // Thìn: các ngón đan nhau, hai ngón cái chụm ở trên, hai ngón út chụm ở dưới
  serpent:{g:[.62,.28,0],e:[.54,-1.1,.35],R:{p:[.077,.056,.012],f:[.216,.869,-.445],u:[.964,-.118,.237],F:[[47,77,42],[45,75,41],[49,105,50],[62,95,49]],S:[1.32,.9,1.02,1.47],T:[[.69,-.09,.72],[.43,-.24,.87],[.04,-.48,.87]],c:.5},
    L:{p:[-.1,-.01,-.006],f:[-.16,.932,-.326],u:[-.985,-.131,.109],F:[[67,93,46],[70,90,46],[65,100,46],[62,90,46]],S:[1.26,.91,1.02,1.5],T:[[.58,-.05,.82],[.32,-.23,.92],[.02,-.43,.9]],c:.5}}, // Tỵ: mười ngón đan nhau, nắm lại
  horse:{g:[-.1,0,0],e:[.72,-.66,.58],R:{p:[.224,-.034,-.006],f:[-.901,.432,.028],u:[.011,.088,-.996],F:[[-1,3,2],[37,39,18],[43,41,19],[32,34,16]],S:[1.42,.49,.81,1.1],T:[[.8,-.3,.52],[.6,-.48,.64],[.05,-.55,.83]],c:.6},
    L:{p:[-.239,-.034,.006],f:[.87,.492,-.041],u:[-.007,-.07,-.998],F:[[4,6,4],[34,36,17],[35,36,17],[32,34,16]],S:[1.29,.52,.76,1.1],T:[[.8,-.3,.52],[.6,-.48,.64],[.05,-.55,.83]],c:.6}}, // Ngọ: hai ngón trỏ chụm thành mái nhà, các ngón kia chạm đốt
  ram:{g:[-.05,-.5,0],e:[.54,-.89,.7],R:{p:[.067,-.033,.01],f:[.148,.967,-.207],u:[.985,-.124,.123],F:[[15,11,4],[15,8,3],[77,100,58],[80,92,57]],S:[-.05,-.08,.31,.29],T:[[.57,-.25,.78],[.29,-.28,.91],[.05,-.15,.99]],c:.3},
    L:{p:[-.082,.037,-.035],f:[.138,.959,-.246],u:[-.987,.154,.045],F:[[5,5,2],[9,6,2],[48,72,38],[50,72,38]],S:[.31,-.01,.6,1],T:[[.38,-.22,.9],[.14,-.1,.99],[.01,.01,1]],c:0}}, // Mùi: trỏ và giữa hai tay dựng áp nhau, hai ngón còn lại gập
  monkey:{g:[.62,0,0],e:[.72,-.58,.62],R:{p:[.085,.092,-.007],f:[-.949,-.023,-.314],u:[.125,.887,-.444],F:[[16,26,14],[6,16,12],[4,16,12],[26,28,16]],S:[.61,.2,.19,.81],T:[[.59,-.54,.59],[.3,-.75,.58],[.05,-.81,.59]],c:.8},
    L:{p:[-.09,-.096,.025],f:[.913,-.104,-.396],u:[.009,-.962,.272],F:[[16,26,14],[14,20,12],[4,15,12],[24,30,17]],S:[.6,.2,.2,.97],T:[[.59,-.55,.58],[.31,-.74,.6],[.05,-.81,.59]],c:.8}}, // Thân: hai bàn tay úp vào nhau, nằm ngang ngược chiều
  bird:{g:[-.1,.22,0],e:[.54,-.89,.7],R:{p:[.183,.003,.004],f:[-.323,.937,-.131],u:[.943,.305,-.135],F:[[9,13,10],[3,8,8],[65,92,50],[15,15,8]],S:[.73,.5,.6,1.39],T:[[.78,-.37,.5],[.46,-.59,.66],[.06,-.66,.75]],c:.5}}, // Dậu: trỏ, giữa, út và cái chụm đầu, áp út gập
  dog:{g:[.34,.1,0],e:[.68,-.7,.6],R:{p:[.033,-.051,.006],f:[-.974,-.065,-.218],u:[.066,.836,-.545],F:[[81,96,64],[82,97,65],[80,97,65],[77,94,63]],S:[.08,.1,.1,.07],T:[[.57,-.5,.65],[.11,-.68,.72],[-.9,-.38,.2]],c:1},
    L:{p:[-.025,.087,.006],f:[.988,-.074,-.136],u:[.023,.938,-.346],F:[[8,8,5],[8,8,5],[8,8,5],[8,8,5]],S:[-.05,0,-.15,-.1],T:[[.55,-.12,.82],[.25,0,.97],[.12,.05,.99]],c:0}}, // Tuất: tay trái xoè úp lên nắm đấm phải
  boar:{g:[.1,0,0],e:[.8,-.02,.7],R:{p:[.176,-.025,-.027],f:[-.341,-.775,-.532],u:[.07,.543,-.837],F:[[32,62,30],[20,56,30],[28,56,30],[30,54,30]],S:[-.5,-.04,-.1,-.1],T:[[.51,-.21,.83],[.1,-.14,.99],[-.22,-.06,.97]],c:.6}} // Hợi: hai cổ tay gập, mười ngón chúc xuống, ngón trỏ kề nhau
};
