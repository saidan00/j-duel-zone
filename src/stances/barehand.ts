/* ───────── Bàn tay trần ─────────
   x = phía ngón cái, y = mu bàn tay, z = hướng ngón tay. Dùng chung cho Hyperblast, Hollow Purple, Thunder Spear, Sixty-Four Strikes, Spirit Weaving và Bare Knuckle */
// @ts-nocheck
import {clamp,lerp} from '../core/base.ts';
import {baker} from '../engine/bake.ts';
import {add,cross,dot,len,mat,mix3,mul,norm,sub} from '../core/math.ts';
import {ballMesh,cap,draw,ell,gl,keptMesh,mesh,netData,root,smin} from '../engine/webgl.ts';
import {armTube} from '../late.ts';
//@dung tay
export const PALM=[[.094,.112,.42,.225,.0360],[.032,.130,.13,.255,.0370],[-.033,.122,-.15,.235,.0350],[-.091,.097,-.46,.180,.0305]]; // [gốc x, gốc z, độ xoè, dài, bán kính] từ ngón trỏ tới ngón út
export const WRIST=[0,-.002,-.245],WRIST_R=.077,FIST_WRIST_R=.0829; // tâm và bán kính khớp cổ tay (nắm đấm thì cổ tay dày hơn), cẳng tay nối vào đây nên cổ tay gập hướng nào cũng liền
//@het
/* Bàn tay trần nắn được từng ngón: F = độ gập ba đốt của bốn ngón (độ), T = ba khớp ngón cái, close = ngón cái gập trước lòng bàn tay tới đâu (0 móng quay ra ngoài, 1 móng quay ra trước), S = độ xoè của từng ngón (0 là khép thẳng), arm = [cổ tay ngửa ra sau bao nhiêu radian, cẳng tay dài bao nhiêu] (không có thì cổ tay thẳng, ngắn). Trả về lưới cùng vị trí móng và nếp gập để shader vẽ */
//@dung tay
function handShape(F,T,close,S,arm){ // khung xương, móng, nếp gập (N, J, w0, w1) và hàm khối sdf
  const N={p:[],d:[],n:[],w:Array(5).fill(.0205)},J={p:[],d:[]},B=PALM.map(([x,z,s,l,r],i)=>{
    let a=0,p=[x,.006,z],d,n;const h=norm([s*S[i]*.68,0,1]),P=[p];
    [.44,.32,.23].forEach((k,q)=>{const a0=a;a+=F[i][q]*Math.PI/180;const m=(a0+a)/2;J.p.push(...p,r);J.d.push(h[0]*Math.cos(m),-Math.sin(m),h[2]*Math.cos(m));
      d=[h[0]*Math.cos(a),-Math.sin(a),h[2]*Math.cos(a)];n=[h[0]*Math.sin(a),Math.cos(a),h[2]*Math.sin(a)];p=add(p,mul(d,l*k));P.push(p)});
    N.p.push(...add(p,mul(d,.004)));N.d.push(...d);N.n.push(...n);return{P,r}});
  const[a,b,c]=T,td=norm(sub(c,b)),tw=mix3([.6,.3,.7],[.2,-.9,.5],close);N.p.push(...c);N.d.push(...td);N.n.push(...norm(sub(tw,mul(td,dot(tw,td)))));
  const w0=[0,-.002,-.12],w1=arm?add(w0,[0,Math.sin(arm[0])*arm[1],-Math.cos(arm[0])*arm[1]]):null; // cổ tay và đầu kia của cẳng tay
  const gather=(x,z)=>{let q=0;for(const[x0,z0]of PALM){const k=clamp((z+.15)/(z0+.15),0,1),d=(x-x0*lerp(.34,1,k))/.0130;q+=Math.exp(-d*d)*Math.min(1,k*3.2)*(z>z0?Math.exp(-(((z-z0)/.03)**2)):1)}return q}; // gân duỗi trên mu bàn tay, chụm dần về cổ tay
  const sdf=(x,y,z)=>{
    let h=smin(ell(x,y,z,0,.002,arm?.022:.015,arm?.126:.132,.053,arm?.142:.137),ell(x,y,z,arm?.004:.010,-.004,-.085,arm?.092:.100,.062,.099),.05),f=9;
    h=smin(h,arm?ell(x,y,z,.066,-.022,-.044,.051,.049,.083):ell(x,y,z,.080,-.022,-.040,.057,.049,.085),.03);h=smin(h,arm?ell(x,y,z,-.074,-.020,-.034,.041,.045,.090):ell(x,y,z,-.085,-.020,-.030,.045,.045,.092),.03); // có cẳng tay (arm) thì bàn tay thon về phía cổ tay, rộng nhất ở khớp gốc ngón
    h=smin(h,ell(x,y,z,.080,.012,.026,.032,.026,.060),.03); // khối cơ giữa ngón cái và ngón trỏ
    for(const{P,r}of B)f=Math.min(f,cap(x,y,z,P[0],P[1],r*1.06,r),cap(x,y,z,P[1],P[2],r,r*.94),cap(x,y,z,P[2],P[3],r*.94,r*.84)); // bán kính hai đốt khớp nhau tại khớp nên da liền
    for(const{P,r}of B)f=smin(f,root(x-P[0][0],y-.014,z-P[0][2]+.004)-r*1.04,.02);
    h=smin(h,f,.034);const t0=cap(x,y,z,a,b,.045,.039),t1=cap(x,y,z,b,c,.038,.032);h=smin(h,t0,.022);h=smin(h,t1,.008);
    if(y>0&&h<.05&&h>-.05&&z<.17)h-=.0034*Math.min(1,y/.02)*gather(x,z);
    if(arm)return smin(h,cap(x,y,z,w0,w1,.070,.072),.055);
    return smin(h,cap(x/1.12,y/.95,z,[0,-.002,-.13],WRIST,.074,WRIST_R),.045);
  };
  return{sdf,N,J,w0,w1};
}
function handData(F,T,close,S,arm){const{sdf,w1}=handShape(F,T,close,S,arm);return netData(sdf,arm?[-.24,-.30,Math.min(-.20,w1[2]-.09)]:[-.24,-.30,-.38],arm?[.29,Math.max(.12,w1[1]+.09),.42]:[.29,.12,.42],.0115,arm?.007:.012)}
//@het
baker('hand','toan luoi tay',handData);
export function makeHand(F,T,close=0,S=[1,1,1,1],arm=null){const a=[F,T,close,S,arm],{N,J,w0,w1}=handShape(...a);return{mesh:keptMesh('hand',a),N,J,w0,w1}}
export function drawHand(o,H,M){gl.uniform1i(o.uKind,5);gl.uniform3fv(o.uNp,H.N.p);gl.uniform3fv(o.uNd,H.N.d);gl.uniform3fv(o.uNn,H.N.n);gl.uniform1fv(o.uNw,H.N.w);gl.uniform4fv(o.uJp,H.J.p);gl.uniform3fv(o.uJd,H.J.d);gl.uniformMatrix4fv(o.uM,false,M);draw(H.mesh)}


/* Bàn tay tạc sẵn bằng tools/hands.mjs. Đọc theo đúng thứ tự tệp đó ghi: số điểm và số ô, khớp ngón và móng, vị trí, pháp tuyến gói bát diện, bóng khe, chỉ số ghi theo độ lệch */
export function bakedHand(s){
  const b=Uint8Array.from(atob(s),c=>c.charCodeAt(0)).buffer,[n,q]=new Uint32Array(b,0,2),j=new Float32Array(b,8,134),p=new Int16Array(b,544,n*3),e=new Int16Array(b,544+n*6,n*2),a=new Uint8Array(b,544+n*10,n),x=new Uint8Array(b,544+n*11),I=[],V=[];
  for(let i=0;i<n;i++){let u=e[i*2]/32767,v=e[i*2+1]/32767;const w=1-Math.abs(u)-Math.abs(v),t=Math.max(-w,0);u+=u<0?t:-t;v+=v<0?t:-t;V.push(...norm([u,v,w]))}
  for(let i=0,k=0,l=0;i<q;i++){const o=[0,0,0,0].map(()=>{let v=0,s=0,c;do{c=x[k++];v|=(c&127)<<s;s+=7}while(c>127);return l+=v&1?-(v+1)/2:v/2});I.push(o[0],o[1],o[2],o[0],o[2],o[3])}
  const J={p:[],d:[]},N={p:[],d:[],n:[],w:[]};for(let i=0;i<84;i+=7){J.p.push(...j.slice(i,i+4));J.d.push(...j.slice(i+4,i+7))}for(let i=84;i<134;i+=10){N.p.push(...j.slice(i,i+3));N.d.push(...j.slice(i+3,i+6));N.n.push(...j.slice(i+6,i+9));N.w.push(j[i+9])}
  return{mesh:mesh(Float32Array.from(p,v=>v/80000),V,I,Float32Array.from(a,v=>v/255)),N,J};
}
let fistHand=null;export const bareFist=()=>fistHand||(fistHand=bakedHand('@b64 fist.mesh@'));

/* Cẳng tay có cơ, và tay áo ôm theo khối cơ đó. Cả hai tiện theo cùng một biên dạng: x phía ngón cái, y phía mu bàn tay (tính theo bán kính cổ tay), z từ cổ tay (0) tới khuỷu (1) */
const armShape=(u,a,soft=1)=>{ // a: góc quanh cẳng tay. soft: cơ hằn rõ tới đâu, qua lớp vải thì mờ đi
  const hump=(c,w)=>Math.exp(-(((u-c)/w)**2)),at=(deg,w)=>{let d=a*180/Math.PI-deg;d-=360*Math.round(d/360);return Math.exp(-((d/w)**2))},S=(p,q)=>{const x=clamp((u-p)/(q-p),0,1);return x*x*(3-2*x)};
  let R=1+.32*S(.02,.44)-.10*S(.62,1);
  R+=soft*(.25*at(36,33)*hump(.44,.23)+.17*at(106,24)*hump(.40,.22)+.22*at(246,46)*hump(.44,.25)-.09*at(73,10)*hump(.38,.20)-.09*at(140,10)*hump(.40,.20)-.10*at(170,14)*hump(.42,.26)); // cơ cánh tay quay, nhóm duỗi, nhóm gấp, hai rãnh giữa các khối cơ
  if(soft===1)R+=S(0,.07)*(.07*at(150,24)*hump(.07,.05)+.045*(at(258,8)+at(282,8))*hump(.12,.10)+.04*at(96,18)*hump(.12,.12)); // mỏm xương trụ, gân mặt trong và mặt ngoài cổ tay
  return[R*lerp(1.12,1.03,S(0,.35))*Math.cos(a),R*lerp(.95,1,S(0,.35))*Math.sin(a)];
};
function lathe(rows,at,ao){ // at(i): [u, nới thêm bao nhiêu, độ hằn cơ]. Pháp tuyến tính cho cẳng tay dài khoảng 8 lần bán kính cổ tay
  const C=44,K=8,pt=(i,j)=>{const[u,add,soft]=at(i),a=j/C*2*Math.PI,[x,y]=armShape(u,a,soft),l=Math.hypot(x,y);return[x*(1+add/l),y*(1+add/l),u*K]},P=[],N=[],A=[],I=[];
  for(let i=0;i<=rows;i++)for(let j=0;j<=C;j++){const p=pt(i,j),n=norm(cross(sub(pt(i,j+1),pt(i,j-1)),sub(pt(Math.min(rows,i+1),j),pt(Math.max(0,i-1),j))));const R=q=>{const s=at(i),v=armShape(s[0],(j+q)/C*2*Math.PI,s[2]);return Math.hypot(v[0],v[1])},dip=(R(-2)+R(2))/2-R(0);P.push(p[0],p[1],p[2]/K);N.push(n[0],n[1],n[2]/K);A.push(ao(p[2]/K)*(1-clamp(dip*5,0,.45))); // rãnh giữa hai khối cơ thì tối hơn
    
    if(i<rows&&j<C){const a=i*(C+1)+j,b=a+C+1;I.push(a,b,a+1,b,b+1,a+1)}}
  return mesh(P,N,I,A);
}
const HEM=[[.030,-.02],[.004,.04],[0,.085],[.004,.112],[.014,.12]],SLEEVE_R=1.34; // mép tay áo; bán kính khuỷu và bắp tay
const cuffAt=(c,soft)=>({fore:lathe(Math.ceil(8+c*70),i=>{const u=i/Math.ceil(8+c*70)*(c+.07);return[u,-.12*clamp((u-c)/.03,0,1),1]},u=>1-.55*clamp((u-c+.07)/.07,0,1)*clamp(c/.2,0,1)), // phần da lộ ra, sát mép tay áo thì tối dần rồi thu vào trong. soft: cơ hằn qua lớp vải tới đâu
  sleeve:lathe(HEM.length-1+26,i=>{const k=(i-HEM.length+1)/26;return i<HEM.length?[c+HEM[i][0],HEM[i][1],soft]:[lerp(c+.014,1,k),.12,lerp(soft,.35,k)]},()=>1)});
export const CUFF=cuffAt(-.01,.5),CUFF_MID=cuffAt(.33,.95); // tay áo dài tới cổ tay; tay áo tới giữa cẳng tay (Sixty-Four Strikes)
function limbMat(M,w,el,wr){ // đặt cẳng tay từ cổ tay w (bán kính wr) tới khuỷu el, mặt mu quay theo bàn tay M
  const X=[M[0],M[1],M[2]],r=wr*len(X),z=sub(el,w),d=norm(z),x=norm(sub(X,mul(d,dot(X,d)))),y=cross(d,x);return{r,m:mat(mul(x,r),mul(y,dot(y,[M[4],M[5],M[6]])<0?-r:r),z,w)};
}
function drawSleeve(o,A,el,sh,cuff){const r=SLEEVE_R*A.r;gl.uniform1i(o.uKind,1);gl.uniformMatrix4fv(o.uM,false,A.m);draw(cuff.sleeve);gl.uniformMatrix4fv(o.uM,false,mat([r*1.01,0,0],[0,r*1.01,0],[0,0,r*1.01],el));draw(ballMesh);armTube(o,el,sh,r)}
export const handAt=(M,p)=>[0,1,2].map(i=>M[12+i]+M[i]*p[0]+M[4+i]*p[1]+M[8+i]*p[2]); // điểm p của bàn tay M nằm ở đâu trong cảnh
export function bareArm(o,M,el,sh,skin,cloth,wrist=WRIST,cuff=CUFF,wr=WRIST_R){ // cánh tay nối vào bàn tay M: cẳng tay trần, tay áo, khuỷu el, vai sh. skin, cloth: màu ánh sáng hắt riêng lên da và lên vải. cuff: tay áo dài tới đâu. wr: bán kính cổ tay
  const A=limbMat(M,handAt(M,wrist),el,wr);if(skin)gl.uniform3fv(o.uGlowC,skin);gl.uniform1i(o.uKind,7);gl.uniformMatrix4fv(o.uM,false,A.m);draw(cuff.fore);if(cloth)gl.uniform3fv(o.uGlowC,cloth);drawSleeve(o,A,el,sh,cuff);
}
