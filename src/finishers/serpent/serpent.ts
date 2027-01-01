/* ───── Aqua Serpent: hai tay trần kết ba mươi ấn trong ba giây, càng lúc càng nhanh; nước từ mặt hồ bị hút lên, xoắn quanh tay rồi tụ thành hình rồng; con rồng nước khổng lồ trồi lên sau lưng bao, cuộn mình gầm vang, vọt qua đầu mình rồi quành lại đâm thẳng vào bao ─────
   Máy quay đứng yên từ đầu tới cuối, chỉ rung; riêng màn hình dọc thì lùi ra và ngước lên từ lúc rồng trồi lên tới lúc rồng bay qua (aqPull). Mọi mốc giờ là giây theo fin.t. Kết ấn chiếm chừng một phần tư cả đòn và không được cắt bớt ấn nào */
// @ts-nocheck
import {REDUCED,clamp,lerp,rnd} from '../../core/base.ts';
import {opts} from '../../ui/actions.ts';
import {later} from '../../engine/bake.ts';
import {add,cross,dot,len,m3m,m3tv,m3v,mat,mix3,mul,norm,rotAxis,sub} from '../../core/math.ts';
import {BR,ballMesh,gl,glc,objP} from '../../engine/webgl.ts';
import {view} from '../../engine/view.ts';
import {bag,dents,surface} from '../../target/bag.ts';
import {handAt} from '../../stances/barehand.ts';
import {clonePose,hands,idlePose} from '../../stances/hands.ts';
import {countHit,game,knockOut,quake} from '../../scenes/game.ts';
import {addFinisher,ease,endFinisher,fin,freeHands,keep,overlay,takeHands} from '../finisher.ts';
import {spPx,spTarget} from '../punch/sky.ts';
import {OC,osBagMesh,osFrameSize,osGrab,osHash,osLineP,osLines,osSeg,osThrow} from '../orbital/orbital.ts';
import {AD,AQ_G,adCurve,adDraw,adEyeP,adEyes,adMeshes,adP,adPose,adRun,adTall,adWay,adX} from './dragon.ts';
import {AQ_HAND,AQ_SEALS,AQ_WR,aqBones,aqDrawHands,aqHandMesh,aqHandP} from './hands.ts';
import {aqCue,aqHush} from './sound.ts';
import {aqBlob,aqBlobP,aqBurst,aqBurstP,aqEye,aqFluid,aqLakeP,aqLayP,aqPost,aqPostP,aqPuff,aqPuffP,aqPuffs,aqTarget,aqWetP} from './stage.ts';
//@dung hinhnuoc
export const AQ={SEQ:['rat','ox','tiger','hare','dragon','serpent','horse','ram','monkey','bird','dog','boar','bird','ram','tiger','monkey','horse','hare','dog','ox','serpent','bird','dragon','boar','tiger','ram','rat','horse','dragon','serpent'],at:[],mv:[], // thứ tự các ấn: đủ mười hai con giáp rồi lặp lại nhanh dần, giây ấn khép lại, mất bao lâu để chuyển sang
  FIRST:.50,ev:0,seed:1,from:null,snd:[],keys:null,X:0,small:null,drops:0,ko:false,C:null,F:null,prev:[]};
{let t=AQ.FIRST;const n=AQ.SEQ.length;for(let i=0;i<n;i++){const g=i?.056+.100*Math.pow(1-(i-1)/(n-2),1.6):.34;if(i)t+=g;AQ.at.push(t);AQ.mv.push(Math.min(.20,g*.66))}}
AQ.LAST=AQ.at[AQ.at.length-1];AQ.PART=AQ.LAST+.24; // ấn cuối ghì lại một nhịp rồi hai tay tách ra
AQ.MASS=AQ.PART+.55;AQ.SHAPE=AQ.PART+1.05;AQ.EYES=AQ.PART+1.50;AQ.DIVE=AQ.PART+2.05;AQ.SINK=AQ.DIVE+.30; // khối nước tụ lại, thành hình rồng, mắt sáng, lao xuống hồ, chạm mặt hồ
AQ.RISE=AQ.SINK+.34;AQ.UP=AQ.RISE+1.42;AQ.ROAR=AQ.UP-.18;AQ.SLAM=AQ.UP+.72;AQ.REAR=AQ.SLAM+.12;AQ.GO=AQ.REAR+.30;AQ.PASS=AQ.GO+.42;AQ.GONEBY=AQ.PASS+.62;AQ.RUSH=AQ.GONEBY+.26;AQ.BY=AQ.RUSH+.20;AQ.HIT=AQ.BY+.36; // ... rồi bay về phía mình, đầu lướt qua trên đầu, đuôi khuất hẳn, lặng một nhịp, từ sau lưng phóng tới, đầu vượt qua mình, đâm vào bao
AQ.BOOM=AQ.HIT+.44;AQ.GONE=AQ.HIT+.62;AQ.LATE=.70;AQ.OUT=AQ.HIT+3.88; // khối nước nổ lớn, bao khuất hẳn, chữ K.O dập muộn thêm, hết
//@het
export const AQ_E=[1.2,-AQ_G,-4.35],aqE=()=>[AQ_E[0]*adX(),AQ_E[1],AQ_E[2]],AQ_D=norm([.030,.085,-1]),AQ_Y=.12; // chỗ rồng trồi lên, hướng bao bay, chỗ trúng trên bao
//@dung hinhnuoc
const aqN=(t=fin.t)=>{let i=0;while(i<AQ.at.length&&AQ.at[i]<=t)i++;return i}; // đã khép được mấy ấn
export const aqPow=t=>{const i=aqN(t),n=AQ.at.length,a=i?AQ.at[i-1]:0,b=i<n?AQ.at[i]:AQ.PART,k=(i+clamp((t-a)/(b-a),0,1))/(n+1);return t<AQ.PART?.80*Math.pow(clamp(k,0,1),1.5):Math.min(1,.80+.20*ease(t,AQ.PART,AQ.DIVE))}; // năng lượng 0..1, lên theo từng ấn
export const aqTick=t=>{const i=aqN(t);return i&&t<AQ.PART+.3?Math.exp(-(t-AQ.at[i-1])*26):0}; // vừa khép ấn xong: 1 rồi tắt nhanh
//@het

/* ── Hai tay ── mỗi mốc là tư thế trong cảnh của cả hai tay; giữa hai mốc thì cổ tay xoay theo cung ngắn nhất, ngón trỏ đi trước, ngón út theo sau */
const aqMir=h=>({...h,p:[-h.p[0],h.p[1],h.p[2]],f:[-h.f[0],h.f[1],h.f[2]],u:[-h.u[0],h.u[1],h.u[2]]});
const AQ_OPEN={F:[[4,12,7],[6,14,8],[8,16,9],[10,16,9]],S:[1.25,1.2,1.3,1.35],T:[[.66,-.16,.73],[.70,-.10,.70],[.66,-.04,.75]],c:0},AQ_CLAW={F:[[2,34,22],[4,38,24],[6,38,24],[6,34,22]],S:[1.5,1.4,1.5,1.6],T:[[.62,-.34,.71],[.55,-.38,.74],[.34,-.42,.84]],c:.25};
function aqSeal(name,k){ // một ấn, đặt trước ngực
  const q=AQ_SEALS[name],hh=view.tan*2.12,c=[0,-.50*hh,5-2.12],G=m3m(rotAxis([0,1,0],q.g[1]),m3m(rotAxis([1,0,0],q.g[0]),rotAxis([0,0,1],q.g[2]))),put=(h,s)=>({p:add(c,mul(m3v(G,h.p),k)),f:m3v(G,h.f),u:m3v(G,h.u),F:h.F,S:h.S,T:h.T,c:h.c,e:add(c,mul([s*q.e[0],q.e[1],q.e[2]],k)),k});
  return[put(q.L||aqMir(q.R),-1),put(q.R,1)];
}
function aqFree(x,y,d,f,u,sh,e=[.62,-.95,.78],k=Math.min(1.12,view.tan*view.aR*4)){ // hai tay tách rời, đối xứng. x, y theo khung hình, d: cách mắt bao xa
  const hh=view.tan*d,hw=hh*view.aR,X=Math.min(x,hw*.60),p=[X,y*hh,5-d],R={p,f:norm(f),u:norm(u),...sh,e:add(p,e),k};return[{...aqMir(R),e:[-R.e[0],R.e[1],R.e[2]]},R];
}
function aqKeys(){ // danh sách mốc: [giây tới nơi, chuyển trong bao lâu, tư thế hai tay, tách ra xa nhau giữa đường bao nhiêu]
  const X=view.aR*1e3+view.tan;if(AQ.keys&&AQ.X===X)return AQ.keys;AQ.X=X;const K=[],low=aqFree(.40,-2.1,2.2,[-.1,.9,-.3],[.6,.1,.7],AQ_OPEN);
  K.push([0,0,low,0],[.30,.28,aqFree(.30,-.62,2.12,[-.16,.96,-.22],[.72,.10,.62],AQ_OPEN),0]);AQ.SEQ.forEach((s,i)=>K.push([AQ.at[i],AQ.mv[i],aqSeal(s,Math.min(1.20+.06*i/AQ.SEQ.length,view.tan*view.aR*4.1)),.050+.030*(1-i/AQ.SEQ.length)]));
  K.push([AQ.PART+.34,.34,aqFree(.47,-.66,2.30,[-.10,.72,-.69],[.20,.68,.70],AQ_OPEN),.05],[AQ.MASS+.25,.55,aqFree(.54,-.62,2.62,[-.16,.84,-.52],[.10,.52,.84],AQ_OPEN),0],[AQ.EYES+.2,.6,aqFree(.58,-.60,2.60,[-.12,.92,-.36],[.10,.38,.92],AQ_CLAW),0]);
  K.push([AQ.SINK,.26,aqFree(.52,-.78,2.72,[-.10,.52,-.85],[.12,.84,.52],AQ_OPEN),0],[AQ.UP-.35,.95,aqFree(.70,-.74,2.52,[-.02,.95,-.30],[.10,.32,.94],AQ_CLAW),0],[AQ.SLAM,.6,aqFree(.66,-.78,2.50,[-.06,.92,-.38],[.10,.40,.91],AQ_CLAW),0]);
  K.push([AQ.PASS,.34,aqFree(.62,-.92,2.30,[-.10,.86,-.50],[.16,.50,.85],AQ_CLAW),0],[AQ.RUSH-.04,.40,aqFree(.56,-.80,2.10,[-.10,.90,-.42],[.16,.45,.88],AQ_CLAW),0],[AQ.HIT-.08,.24,aqFree(.40,-.62,2.90,[-.10,.93,-.35],[.10,.36,.93],AQ_OPEN),0],[AQ.HIT+.30,.27,aqFree(.74,-2.6,1.9,[.05,.75,-.66],[.2,.7,.68],AQ_OPEN),0]);return AQ.keys=K; // đâm trúng là rút tay ngay, ra khỏi khung hình
}
const aqQ=h=>{const f=norm(h.f),u=norm(sub(h.u,mul(f,dot(h.u,f)))),x=cross(u,f);return[...x,...u,...f]};
function aqSpin(A,B,e){ // xoay từ A tới B theo cung ngắn nhất
  const R=m3m(B,[A[0],A[3],A[6],A[1],A[4],A[7],A[2],A[5],A[8]]),a=Math.acos(clamp((R[0]+R[4]+R[8]-1)/2,-1,1));if(a<1e-4)return B;let v=[R[5]-R[7],R[6]-R[2],R[1]-R[3]];if(len(v)<1e-3)v=[1,0,0];return m3m(rotAxis(norm(v),a*e),A);
}
function aqHand(t){ // hai tay ở giây t: [{s, M, p, el, sh}]
  const K=aqKeys();let i=1;while(i<K.length-1&&K[i][0]-K[i][1]*0<=t)i++;let[T1,m,B,gap]=K[i];const A=K[i-1][2],x=clamp((t-(T1-m))/m,0,1),late=t>=K[K.length-1][0],seal=i>=2&&i<2+AQ.SEQ.length,pw=aqPow(t);
  const curve=v=>{v=clamp(v,0,1);return seal?v*v*v*(v*(v*6-15)+10):v*v*(3-2*v)},e=late?1:curve(x),mid=Math.sin(Math.PI*e);
  const last=K[i-1],dt=t-last[0],kick=i>2&&i<=3+AQ.SEQ.length&&x<=0?Math.exp(-dt*52)*Math.sin(dt*140)*.010:0; // khép ấn xong hai tay còn dội nhẹ vào nhau
  return[-1,1].map((s,j)=>{const a=A[j],b=B[j],R=aqSpin(aqQ(a),aqQ(b),e),k=lerp(a.k,b.k,e),jit=(t>AQ.PART&&t<AQ.HIT?.003+.006*ease(t,AQ.PART,AQ.EYES):.0012+.0030*pw)*(late?0:1),p=add(mix3(a.p,b.p,e),[s*gap*mid*k+s*kick+Math.sin(t*61+s)*jit*.6+.006*Math.sin(t*1.7+s),-.03*gap*mid+Math.sin(t*73+s*2)*jit*.6+.008*Math.sin(t*2.1),gap*mid*.5+Math.sin(t*53)*jit*.4]);
    const fe=q=>late?1:curve(clamp((x-.045*q)/(1-.135),0,1)),loose=seal&&i>2?.30*mid:0,rel=AQ_OPEN; // các ngón gập lần lượt; giữa đường các ngón hé ra để không vướng tay kia
    const F=a.F.map((f,q)=>f.map((v,n)=>lerp(lerp(v,b.F[q][n],fe(q)),rel.F[q][n],loose))),S=a.S.map((v,q)=>lerp(v,b.S[q],fe(q))),T=a.T.map((v,n)=>norm(mix3(norm(mix3(v,b.T[n],fe(1))),rel.T[n],loose))),c=lerp(a.c,b.c,e),M=mat(mul(R.slice(0,3),s*k),mul(R.slice(3,6),k),mul(R.slice(6,9),k),p);
    const w0=handAt(M,AQ_WR.o),E=mix3(a.e,b.e,e),d=norm(sub(E,w0)),w=norm(m3tv([...M.slice(0,3),...M.slice(4,7),...M.slice(8,11)].map(v=>v/k),d));const g=aqPull(t),ca=Math.cos(AQ_CAM.tilt*g),sa=Math.sin(AQ_CAM.tilt*g),rot=v=>[v[0],v[1]*ca-v[2]*sa,v[1]*sa+v[2]*ca],go=v=>add(rot(sub(v,[0,0,5])),[0,0,5+AQ_CAM.back*g]); // hai tay đi theo máy quay
    return{s,M:g?mat(rot(M.slice(0,3)),rot(M.slice(4,7)),rot(M.slice(8,11)),go(p)):M,k,p:{F,S,T,c,w},el:go(add(w0,mul(d,1.05*k))),sh:go([s*.72,-1.95,5.5])}});
}
const AQ_CAM={back:2.6,tilt:.18}; // màn hình dọc: bao che gần hết con rồng, nên lúc rồng trồi lên máy quay lùi ra và ngước lên, bao nhỏ lại và tụt xuống dưới
const aqPull=t=>adTall()*ease(t,AQ.SINK,AQ.RISE+.50)*(1-ease(t,AQ.PASS+.05,AQ.RUSH-.06));
const aqTip=(h,c)=>{const b=aqBones(h.p).P[c*4+3];return handAt(h.M,b)};

/* ── Rồng nhỏ mới tụ, rồi rồng lớn ── */
const aqSmall=()=>AQ.small||(AQ.small=adCurve([...Array.from({length:15},(_,i)=>{const a=-1.2-(14-i)*.62,r=.46-.10*i/14;return[Math.sin(a)*r,-.40+.030*i,1.55+Math.cos(a)*r*.8]}),[.34,.16,1.72],[.20,.36,1.98],[-.02,.62,1.70],[-.05,.74,1.05],[.38,.50,.35],[.95,-.05,-1.2],[1.16,-.95,-3.1],[1.2,-2.0,-4.35],[1.2,-4.0,-4.6]]));
export function aqSerpent(t){ // con rồng đang ở đâu lúc này: chưa có thì null
  if(t>AQ.SHAPE-.02&&t<AQ.SINK+.10){const w=aqSmall(),hold=w.mark[16]+.02,s=hold-.75*(1-ease(t,AQ.SHAPE,AQ.EYES+.1))+(t>AQ.DIVE?Math.pow((t-AQ.DIVE)/(AQ.SINK-AQ.DIVE),1.9)*(w.mark[22]-hold):0);
    return{s,t,way:w.on,k:.34,len:9.2,wob:.7,a:ease(t,AQ.SHAPE,AQ.EYES),look:.55*ease(t,AQ.SHAPE+.2,AQ.EYES)*(1-ease(t,AQ.DIVE-.05,AQ.DIVE+.08)),jaw:.18+.62*ease(t,AQ.EYES+.10,AQ.EYES+.28)*(1-ease(t,AQ.DIVE-.06,AQ.DIVE+.06)),lit:.25+.5*ease(t,AQ.EYES,AQ.EYES+.2),eye:ease(t,AQ.EYES-.12,AQ.EYES+.10),lake:-AQ_G,dry:true}}
  if(t<AQ.RISE||t>AQ.HIT+.34||t>AQ.GONEBY+.25&&t<AQ.RUSH)return null;const W=adWay().mark,V=adRun().mark;
  if(t>=AQ.RUSH){ // từ ngay sau lưng phóng thẳng tới: đầu vượt qua mình rồi đâm vào bao, thân còn ào qua trên đầu dồn hết vào đó
    const x=t<AQ.BY?lerp(V[2]+2,V[4],(t-AQ.RUSH)/(AQ.BY-AQ.RUSH)):lerp(V[4],V[7],clamp((t-AQ.BY)/(AQ.HIT-AQ.BY),0,1)**1.12),s=t>AQ.HIT?V[7]+(t-AQ.HIT)*44:x;
    return{s,t,way:adRun().on,k:.72,hk:1.22,mane:.62,thin:lerp(.80,1.15,ease(t,AQ.HIT-.04,AQ.HIT+.10)),len:30,wob:.55,a:1-ease(t,AQ.HIT+.10,AQ.HIT+.34),look:0,jaw:.95,lit:.35,eye:.8,lake:-AQ_G,headless:t>AQ.HIT+.015,cut:t>AQ.HIT?(s-V[7])/.72:0,run:clamp((t-AQ.RUSH)/(AQ.HIT-AQ.RUSH)*1.3,.02,1),roll:Math.PI*(1-.40*ease(t,AQ.BY-.02,AQ.HIT)),big:true}}
  const s0=W[2],H=W[13],up=clamp((t-AQ.RISE)/(AQ.UP-AQ.RISE),0,1),rear=ease(t,AQ.REAR,AQ.GO-.04),fly=t>AQ.GO?t-AQ.GO:0,r=clamp((t-AQ.ROAR)/.62,0,1),roar=ease(t,AQ.ROAR-.05,AQ.ROAR+.10)*(1-ease(t,AQ.ROAR+.62,AQ.SLAM+.05)),P=AQ.PASS-AQ.GO,dP=W[16]-H;
  let s=lerp(s0,H,1-Math.pow(1-up,1.75))+.22*Math.sin((t-AQ.UP)*1.6)*ease(t,AQ.UP-.2,AQ.UP+.3)*(1-rear)-1.15*rear*(1-ease(t,AQ.GO,AQ.GO+.10));if(fly)s+=fly<P?dP*Math.pow(fly/P,1.9):dP+dP*1.9/P*(fly-P); // bay về phía mình, càng lúc càng nhanh
  return{s,t,k:1,a:1,look:.62*ease(t,AQ.UP-.45,AQ.UP)*(1-ease(t,AQ.GO-.02,AQ.GO+.10)),aim:[-2.3*adX()+adTall(),-.7,3.4],jaw:.20+.80*roar+.65*ease(t,AQ.GO-.06,AQ.GO+.08),lit:.05+.22*roar+.22*rear,eye:ease(t,AQ.RISE+.45,AQ.RISE+.9)*(.85+.35*roar+.4*rear),off:[0,.05*Math.sin(t*2.2)+.30*rear*(1-ease(fly,0,P)),-.55*rear*(1-ease(fly,0,.2))+.10*roar*Math.sin(t*46)*.3],wob:1-.4*ease(t,AQ.GO,AQ.GO+.1),hk:.9+.45*adX()+.35*adTall(),lake:-AQ_G,tail:lerp(40,26,ease(t,AQ.GO,AQ.PASS+.2)),big:true};
}

/* ── Nước ── vị trí tính thẳng từ thời gian nên tua hay khựng đều đúng */
//@dung bam
export const aqH=osHash;
//@het
const aqMassAt=()=>[0,-.10,1.62];
function aqDroplets(){ // lúc kết ấn: giọt nước nhỏ hiện dần quanh hai tay, lơ lửng xoay, mỗi lần khép ấn thì giật nảy ra
  const t=fin.t,pw=aqPow(t),n=Math.min(1,Math.max(0,(aqN(t)-2)/(AQ.SEQ.length-4))),out=ease(t,AQ.PART,AQ.PART+.6);if(n<=0||t>AQ.MASS+.3)return;const c=[0,-.46*view.tan*2.12,2.9],tick=aqTick(t),hw=Math.min(1,view.tan*2.12*view.aR/.95);
  for(let i=0,N=10+92*Math.pow(n,1.4)|0;i<N;i++){const h=j=>aqH(i*7.7+j*31),born=ease(n*20,h(0)*18,h(0)*18+1.4);if(born<=0)continue;const a=h(1)*6.283+t*(.5+1.3*h(2))*(1+1.6*pw),r=(.30+.46*h(3)-.10*pw)*(1+.13*tick*h(4)),y=(h(5)-.42)*.78+.05*Math.sin(t*(1.6+2*h(6))+i),at=q=>{const b=a+q*(.9+pw)*1.2;return spPx([c[0]+Math.cos(b)*r*hw,c[1]+y+q*.12,c[2]+Math.sin(b)*r*.75])},sz=(.0055+.017*h(7)*h(7)+.004*h(8))*born*(1+.35*tick)*(1-out);aqBlob(at(-.05-.05*pw),at(0),sz*.45,sz,.08)}
  const m=Math.max(0,(n-.42)/.58)*(1-out);if(m>0)for(let k=0;k<3;k++){const L=2.0+2.3*m,a0=t*(3.2+2.4*pw)*(k%2?-1:1)+k*2.1,N=22;let q=null;for(let j=0;j<=N;j++){const e=j/N,a=a0-L*(1-e)*(k%2?-1:1),r=(.42+.09*k)*(1+.05*Math.sin(a*3+t*6)),p=spPx([c[0]+Math.cos(a)*r*hw,c[1]+.10*(k-1)+.13*Math.sin(a+k*2.1+t*.7),c[2]+Math.sin(a)*r*.8]),w=.0135*m*Math.sin(Math.PI*Math.min(1,e*1.05))**.6*(.7+.5*Math.sin(j*1.3+t*9+k));if(q)aqBlob(q,p,w,w,.12);q=p}} // ba dải nước mảnh lượn quanh hai tay
}
function aqStreams(front){ // hút nước: vòi nước vọt lên từ mặt hồ và hai bên, xoắn quanh tay rồi đổ vào khối nước trước mặt. front: khúc nằm trước bao
  const t=fin.t,g=t-AQ.PART,fade=1-ease(t,AQ.EYES,AQ.DIVE-.05);if(g<0||fade<=0)return;const C=aqMassAt(),H=aqHand(t),X=adX();
  for(let i=0;i<13;i++){const h=j=>aqH(i*9.1+j*17),T0=.02+.52*h(0),go=(g-T0)/.62;if(go<=0)continue;const s=i%2?1:-1,hand=H[i%2],A=[s*(1.0+3.4*h(1))*X,-AQ_G-.05,i<9?3.0-6.4*h(2):-1.5-4*h(2)],ph=handAt(hand.M,[0,0,.12]),rs=.16+.10*h(3),turns=1.1+1.1*h(4),W=(.030+.040*h(5))*fade*ease(go,0,.4),n=40;
    const at=e=>{const f=clamp(e,0,1);if(f<.46){const q=f/.46,z=ease(q),up=Math.sin(q*Math.PI*.5);return[lerp(A[0],ph[0]+s*rs,z)+.22*Math.sin(q*5+i+t*3)*(1-q),lerp(A[1],ph[1]-.16,up**1.4),lerp(A[2],ph[2],z)]}const q=(f-.46)/.54,a=(s>0?0:Math.PI)+s*q*turns*6.283,r=rs*(1-.4*q),m=ease(q,.42,1),b=[ph[0]+Math.cos(a)*r,ph[1]-.16+.36*q,ph[2]+Math.sin(a)*r*.9];return mix3(b,[C[0]+Math.cos(a*.7+i)*.16*(1-m),C[1]+Math.sin(a*.7+i)*.16*(1-m),C[2]],m)};
    const head=Math.min(1,go);let q=null,qz=0;for(let j=0;j<=n;j++){const e=head*j/n,w=at(e),k=1+.5*Math.sin(e*34-t*17+i*2),p=spPx(w),r=W*k*(j===n&&go<1?.7:1)*(e<.05?1.9:1);if(q&&(w[2]>-.1)===front)aqBlob(q,p,r,r,.10+.35*aqH(j*3.1+i+Math.floor(t*14))*(go<1&&j>n-5?1:.45));q=p}
    if(front)for(let j=0;j<5;j++){const e=(t*1.4+aqH(i*3+j))%1*head,w=at(e),d=spPx(add(w,[.09*Math.sin(j*9+i),.07*Math.cos(j*7+t*5),0]));aqBlob(d,d,.012,.012,.3)}}
}
function aqMass(){ // khối nước lớn dần giữa hai tay, phập phồng, rồi nhường chỗ cho hình rồng
  const t=fin.t,g=ease(t,AQ.PART+.30,AQ.SHAPE+.15),off=1-ease(t,AQ.SHAPE+.05,AQ.EYES);if(g<=0||off<=0)return;const C=aqMassAt(),R=(.10+.36*g)*(.35+.65*off);
  for(let i=0;i<44;i++){const h=j=>aqH(i*5.9+j*13),a=h(0)*6.283+t*(1.6+3*h(1)),b=(h(2)-.5)*2.6+t*.9*(h(3)-.5),r=R*(.25+.75*h(4))*(1+.12*Math.sin(t*9+i)),p=[C[0]+Math.cos(a)*Math.cos(b)*r*1.15,C[1]+Math.sin(b)*r*.95,C[2]+Math.sin(a)*Math.cos(b)*r],q=spPx(p),z=R*(.20+.26*h(5));aqBlob(q,q,z,z,h(6)<.25?.35:.04,.42)}
}
function aqDrips(){ // nước chảy, bắn và rơi từ thân rồng xuống hồ
  const t=fin.t,P=AD.pts;if(!P||t<AQ.RISE||t>AQ.HIT)return;const N=P.length,E=aqE(),on=ease(t,AQ.RISE+.1,AQ.RISE+.5)*(1-ease(t,AQ.PASS+.1,AQ.GONEBY+.1));if(on>0)
  for(let i=0;i<110;i++){const h=j=>aqH(i*6.7+j*11),T=.30+.35*h(0),x=t/T+h(1),k=Math.floor(x),e=x-k,a=(h(2)+k*.618)*6.283,r=.55+.55*h(3)+.75*e,p=[E[0]+Math.cos(a)*r,E[1]+(.10+.75*h(4)**2)*4*e*(1-e),E[2]+Math.sin(a)*r],z=(.035+.085*h(5))*on*(1-.6*e);aqBlob(spPx(p),spPx(add(p,[Math.cos(a)*.06,.05*(1-2*e),0])),z,z*.8,.55+.4*h(6),.8)} // chỗ thân xuyên qua mặt hồ, nước sủi trắng quanh chân
  if(AQ.D)for(let i=0;i<380;i++){const T=.55+.6*aqH(i*3.3),x=(t+aqH(i)*7)/T,k=Math.floor(x),e=(x-k)*T,h=j=>aqH(i*7.1+k*2.3+j*19),a=P[(h(0)*(N*.80))|0];if(a[1]<-AQ_G+.1||a[2]>2.5)continue;const v=[(h(1)-.5)*1.6,.3+1.1*h(2),(h(3)-.5)*1.2],r=.55,at=q=>[a[0]+(h(4)-.5)*r+v[0]*q,a[1]-.35+v[1]*q-4.6*q*q,a[2]+.3+v[2]*q],p=at(e);if(p[1]<-AQ_G)continue;const z=(.010+.030*h(5)**3)*(1-.4*e/T);aqBlob(spPx(at(Math.max(0,e-.035))),spPx(p),z*.5,z,.05+.25*h(6))}
}
function aqMist(){ // sương cuốn theo dòng nước: toả ra từ thân, trôi lại phía sau; và luồng sương từ sau lưng ào tới trước khi nó lao qua
  const t=fin.t,P=AD.pts,D=AQ.D;if(D&&P&&t<AQ.HIT+.1){const N=P.length,big=D.q.big?1:.34,fly=ease(t,AQ.GO,AQ.PASS);for(let i=0;i<(big===1?52:18);i++){const T=.8+.7*aqH(i*2.3),x=t/T+aqH(i*7.1),k=Math.floor(x),e=x-k,h=j=>aqH(i*5.3+k*3.7+j*13),j=(h(0)**1.2*(N-8))|0,a=P[j],b=P[Math.min(N-1,j+6)];if(a[1]<-AQ_G)continue;
      const w=h(1)*6.283,r=big*(.55+.5*h(2)),p=[lerp(a[0],b[0],e)+Math.cos(w)*r,lerp(a[1],b[1],e)+Math.sin(w)*r-.25*big*e,lerp(a[2],b[2],e)+(h(3)-.5)*r];aqPuff(p,big*(.55+.95*h(4))*(.6+.9*e),Math.sin(Math.PI*e)*.24*(big===1?1:.5),.75+.4*h(5),h(6)*9)}}
  const E=aqE(),b=ease(t,AQ.RISE,AQ.RISE+.4)*(1-ease(t,AQ.PASS+.3,AQ.GONEBY+.4));if(b>0)for(let i=0;i<16;i++){const T=1.3+aqH(i),x=t/T+aqH(i*3),k=Math.floor(x),e=x-k,h=j=>aqH(i*9.7+k*2.1+j*7),w=h(0)*6.283,r=.5+1.9*e;aqPuff([E[0]+Math.cos(w)*r,E[1]+.25+.5*e*h(1),E[2]+Math.sin(w)*r],.7+.9*e,Math.sin(Math.PI*e)*.42*b,.8,h(2)*9)} // chân cột nước
  const g=ease(t,AQ.GONEBY-.10,AQ.RUSH)*(1-ease(t,AQ.HIT-.02,AQ.HIT+.15));if(g>0)for(let i=0;i<34;i++){const T=.34+.22*aqH(i),x=t/T+aqH(i*4),k=Math.floor(x),e=x-k,h=j=>aqH(i*6.1+k*1.9+j*11),w=h(0)*6.283,m=1-e,r=.35+1.15*h(1),v=ease(t,AQ.RUSH,AQ.BY);aqPuff([Math.cos(w)*r*(.45+.55*m)*(1+.3*m),Math.sin(w)*r*(.4+.6*m)*.8+AQ_Y*e,lerp(4.3,.5-1.2*(1-v),e)],.35+.55*h(2),Math.min(1,e*4)*m**.7*g*(.10+.10*v),.95,h(3)*9)}
}
function aqCrown(T0,c,n,vu,vr,R,life=1.5){ // vương miện nước: nước hất lên quanh một điểm trên mặt hồ rồi rơi xuống
  const q=fin.t-T0;if(q<=0||q>life)return;for(let i=0;i<n;i++){const h=j=>aqH(i*4.3+T0*9+j*23),a=h(0)*6.283,v=vu*(.35+.75*h(1)),w=vr*(.3+.9*h(2)),at=s=>[c[0]+Math.cos(a)*(R*(.5+.5*h(3))+w*s),c[1]+v*s-5.2*s*s,c[2]+Math.sin(a)*(R*(.5+.5*h(3))+w*s)],p=at(q);if(p[1]<c[1]-.05)continue;const z=(.018+.070*h(4)**3)*(1-.35*q/life)*(R>.5?1.25:.7);aqBlob(spPx(at(Math.max(0,q-.055))),spPx(p),z*.5,z,.08+.35*h(5))}
}
function aqSpray(){ // lúc bao bị đâm: nước văng ra mọi phía, nhiều giọt bay sát mắt, rồi mưa nước rơi
  const t=fin.t;for(const[T0,n,vm,o]of[[AQ.HIT,330,1,[0,AQ_Y,.55]],[AQ.BOOM,420,1.15,[0,-.2,-.9]]]){const q=t-T0;if(q<=0||q>2.3)continue;for(let i=0;i<n;i++){const h=j=>aqH(i*5.7+T0+AQ.seed+j*21),life=.7+1.6*h(0);if(q>life)continue;const a=h(1)*6.283,sp=(3.2+12*h(2)**1.7)*vm,z=(h(3)-.22)*8.5,D=1.9,at=s=>{const u=(1-Math.exp(-D*s))/D;return[o[0]+Math.cos(a)*sp*u,o[1]+(Math.sin(a)*.8+.42)*sp*u-3.4*s*s,o[2]+z*u]},p=at(q),b=at(Math.max(0,q-.030));if(p[2]>view.cam[2]-.35||b[2]>view.cam[2]-.35||p[1]<-AQ_G)continue;const r=(.016+.058*h(4)**2.4)*(1-.45*q/life);aqBlob(spPx(b),spPx(p),r*.55,r,.18+.7*h(5)*(q<.5?1:.6))}}
}
function aqMistLines(){ // bụi nước nhỏ li ti: nét sáng mảnh
  const t=fin.t,pw=aqPow(t);
  if(t<AQ.PART+.25){const k=aqTick(t),i0=aqN(t),q=i0?(t-AQ.at[i0-1])*2:1;if(i0>1&&q<.22){const c=[0,-.46*view.tan*2.12,2.95],P=spPx(c);for(let i=0,n=8+26*pw|0;i<n;i++){const h=j=>aqH(i*3.9+i0*7.7+j*29),a=h(0)*6.283,v=.9+2.1*h(1),at=s=>{const r=.17+v*s*(1-1.6*s);return[P[0]+Math.cos(a)*r*P[2],P[1]+(Math.sin(a)*r*.8-1.1*s*s)*P[2],P[2]]};osSeg(at(Math.max(0,q-.035)),at(q),.0007,.0036+.003*h(2),h(3)<.5?OC.ice:OC.cya,(1-q/.22)*.95,.8,.2)}}} // khép ấn: tia nước li ti toé ra
  if(t>AQ.PART&&t<AQ.EYES+.2){const C=aqMassAt(),on=ease(t,AQ.PART,AQ.PART+.3)*(1-ease(t,AQ.EYES-.1,AQ.EYES+.2));for(let i=0;i<150;i++){const T=.45+.35*aqH(i),x=(t+aqH(i*3)*5)/T,k=Math.floor(x),e=x-k,h=j=>aqH(i*7.3+k*1.7+j*31),r0=1.0+2.6*h(0),a0=h(1)*6.283,z0=(h(2)-.4)*3.2,at=q=>{const m=Math.pow(1-q,1.3),r=.12+r0*m,a=a0+2.4*q*q;return spPx([C[0]+Math.cos(a)*r,C[1]+Math.sin(a)*r*.8,C[2]+z0*m])};osSeg(at(Math.max(0,e-.07)),at(e),.0006,.0026+.0026*h(3),h(4)<.5?OC.ice:OC.cya,on*Math.min(1,e*3)*(1-ease(e,.9,1))*.55,.6,.3)}}
  const g=ease(t,AQ.RUSH,AQ.RUSH+.12)*(1-ease(t,AQ.HIT+.05,AQ.HIT+.22));if(g>0){const D=[0,AQ_Y,.3];for(let i=0;i<70;i++){const T=.10+.10*aqH(i),x=(t+aqH(i*5)*3)/T,k=Math.floor(x),e=x-k,h=j=>aqH(i*6.1+k*2.9+j*13),a=h(0)*6.283,r=.55+1.7*h(1),at=q=>{const m=1-q;return[Math.cos(a)*r*(.22+.78*m),D[1]+Math.sin(a)*r*(.22+.78*m)*.8,lerp(4.4,.2,q)]},p=at(e),b=at(Math.max(0,e-.20));if(b[2]>4.5)continue;osSeg(spPx(b),spPx(p),.0006,.0030+.004*h(2),h(3)<.5?OC.ice:OC.cya,g*(1-e)*Math.min(1,r*.8)*.70,.7,.4)}} // gió nước rít từ sau lưng tới bao
  for(const[T0,n,o,R]of[[AQ.HIT,360,[0,AQ_Y,.5],1],[AQ.BOOM,480,[0,-.1,-.8],1.2]]){const q=t-T0;if(q>0&&q<1.5)for(let i=0;i<n;i++){const h=j=>aqH(i*5.1+T0+j*19),life=.25+1.1*h(0)**1.4;if(q>life)continue;const a=h(1)*6.283,v=(6+20*h(2)**1.5)*R,p=osThrow(o,.020+.02*h(3),q,[Math.cos(a)*v,Math.sin(a)*v*.9+2,(h(4)-.2)*v*.7],3.4,3.0);if(p)osSeg(p[0],p[1],.001,.006+.008*h(5),h(6)<.7?OC.ice:OC.cya,(1-(q/life)**2)*.9,.4,.5)}}
  const rain=ease(t,AQ.BOOM+.45,AQ.BOOM+.9)*(1-ease(t,AQ.OUT-1.3,AQ.OUT-.4));if(rain>0)for(let i=0;i<210*rain;i++){const T=.55+.3*aqH(i*2),x=(t+aqH(i*7)*4)/T,k=Math.floor(x),e=x-k,h=j=>aqH(i*8.3+k*3.1+j*17),z=3.6-9*h(0),X=(h(1)-.5)*(5-z)*view.tan*view.aR*2.3,y=q=>3.4-q*(3.4+AQ_G)*(.6+.4*q),a=spPx([X,y(Math.max(0,e-.05)),z]),b=spPx([X+.01,y(e),z]);osSeg(a,b,.0012,.0042,OC.ice,.5*rain,0,.4)} // nước hất lên cao rơi lại thành mưa
}

/* ── Cảnh hồ ── */
const aqShow=t=>ease(t,.30,AQ.at[8]),aqFade=t=>1-ease(t,AQ.OUT-.62,AQ.OUT-.06);
const aqCovers=t=>aqShow(t)>=.999&&aqFade(t)>=1; // cảnh hồ đã hiện hết và chưa tàn thì tô đặc cả màn hình (cùng điều kiện với uSh.z, uK.w trong AQ_LAKE)
function aqScene(){
  spTarget();aqTarget();const t=fin.t,u=aqLakeP.u,E=aqE(),X=adX(),glow=ease(t,AQ.PART,AQ.EYES)*.10+ease(t,AQ.SINK-.05,AQ.RISE-.02)*(1-ease(t,AQ.RISE+.2,AQ.RISE+1.3))*.95+.10*ease(t,AQ.RISE,AQ.UP)*(1-ease(t,AQ.HIT,AQ.HIT+.6)),c=spPx([0,-.36,2.9]),D=AQ.D;
  const ring=(T0,c,v,am,life)=>{const q=t-T0;return q<=0||q>life?[0,0,0,0]:[c[0],c[2],.3+v*q,am*(1-q/life)**1.3]},slam=[-1.5*X,0,-5.9],dg=[];for(let i=0;i<10;i++){const p=D&&D.q.big&&AD.pts&&t<AQ.HIT?AD.pts[Math.min(AD.N-1,2+i*11)]:null;dg.push(...p?[p[0],p[1],p[2],p[1]>-AQ_G+.1?.62:0]:[0,0,0,0])}
  overlay(()=>{if(aqCovers(t))gl.disable(gl.BLEND);gl.useProgram(aqLakeP.p);aqEye(u);gl.uniform2f(u.uRes,glc.width,glc.height);gl.uniform4f(u.uK,t,aqPow(t)*(1-.45*ease(t,AQ.BOOM+.8,AQ.OUT)),ease(t,AQ.UP-.9,AQ.UP)*.35*(t<AQ.HIT?1:0)+ease(t,AQ.BOOM+.4,AQ.BOOM+.9)*(1-ease(t,AQ.OUT-1.2,AQ.OUT-.3)),aqFade(t));
    gl.uniform4f(u.uE,E[0],E[2],glow,ease(t,AQ.RISE-.08,AQ.RISE+.25)*(1-ease(t,AQ.HIT+.9,AQ.OUT-.4))*.95);gl.uniform4f(u.uB,bag.pos[0],bag.pos[1],bag.pos[2],t<AQ.HIT+.05?1:0);
    gl.uniform4fv(u.uRp,[...ring(AQ.SINK,E,2.4,.55,1.0),...ring(AQ.RISE,E,3.6,1.0,2.2),...ring(AQ.SLAM,slam,4.2,1.0,2.0),...ring(AQ.HIT+.02,[0,0,0],6.2,1.25,2.8)]);gl.uniform4fv(u.uDg,dg);gl.uniform4f(u.uSh,c[0],c[1],aqShow(t),Math.exp(-Math.max(0,t-AQ.RISE)*3)*(t>AQ.RISE?.8:0)+(t>AQ.HIT?1.4*Math.exp(-(t-AQ.HIT)*3):0))});
}
const aqLight=t=>{const p=t<AQ.PART+.4?[0,-.36,2.75]:t<AQ.DIVE?aqMassAt():null;return p}; // chỗ nước phát sáng gần tay

/* ── Diễn biến ── */
const aqRun=f=>f<=.05?0:62*(f-.05-.11*(1-Math.exp(-(f-.05)/.11)));
function aqBag(t){ // bao bị đâm văng đi, vừa lộn vừa nhỏ dần rồi mất hút trong màn nước
  const f=t-AQ.HIT,A=AQ.from,w=add(A.p,mul(AQ_D,.35*(1-Math.exp(-f/.02))+aqRun(f))),r=sub(w,view.cam),k=Math.min(1,22/len(r)),z=k*(1-ease(f,.42,AQ.GONE-AQ.HIT)),R=m3m(rotAxis(norm([1,.24,.30]),-17*Math.max(0,f-.01)),A.R);bag.tw=bag.twv=0;bag.bend=[0,0];bag.fly={p:add(view.cam,mul(r,k)),R:R.map(v=>v*Math.max(z,1e-4)),k:1,far:z};
}
const AQ_EV=[ // [giây, việc cần làm]
  [0,()=>aqCue('seals',fin.t)],
  [AQ.PART,()=>{aqCue('gather');game.flash=Math.max(game.flash,.35);if(opts.shake)game.quake=Math.max(game.quake,.30)}],
  [AQ.EYES,()=>{if(opts.shake)game.quake=Math.max(game.quake,.25)}],
  [AQ.SINK,()=>quake(.30,4)],
  [AQ.RISE,()=>{aqHush(.10);aqCue('rise');quake(.95,12)}],
  [AQ.ROAR,()=>quake(.55,8)],
  [AQ.SLAM,()=>quake(.85,12)],
  [AQ.GO,()=>{aqCue('pass');quake(.5,8)}],
  [AQ.PASS,()=>quake(1.0,14)], // cả dòng nước ào qua trên đầu
  [AQ.RUSH,()=>{aqHush(.10);aqCue('rush');game.slow=1}],
  [AQ.BY,()=>quake(1.1,16)],
  [AQ.HIT,()=>{const h=surface(0,AQ_Y);AQ.from={p:[...bag.pos],R:[...bag.M],hit:h};AQ.C=m3tv(bag.M,sub(h,bag.pos));AQ.F=norm(m3tv(bag.M,AQ_D));for(const d of dents)d.a=d.v=0;aqHush(.02);aqCue('hit');countHit();quake(1.7,26);if(navigator.vibrate&&document.body.dataset.input==='touch')navigator.vibrate([190,40,520])}],
  [AQ.BOOM,()=>quake(1.6,24)],
  [AQ.GONE,()=>{aqBag(AQ.GONE);bag.fly.k=1e-4;AQ.ko=true;knockOut({late:AQ.LATE,mute:true});game.slow=1;game.kz=game.kv=0;game.wave=0;game.flash=0;game.stop=0}]
];
addFinisher({id:'serpent',name:'Aqua Serpent',lead:0,hud:false,
  get hands(){return fin.t<.12}, // hai tay của thế đang dùng tụt xuống, tay trần đưa lên
  start(){aqHandMesh();adMeshes();osBagMesh();Object.assign(AQ,{ev:0,seed:rnd(1,9),from:null,snd:[],ko:false,D:null});AD.pts=null;game.slow=.35;game.kzTo=0;takeHands()},
  skip(){const t=fin.t,to=t<AQ.PART-.1?AQ.PART-.02:t<AQ.RISE-.15?AQ.RISE-.05:t<AQ.GO-.12?AQ.GO-.05:t<AQ.RUSH-.15?AQ.RUSH-.05:0;if(!to)return;aqHush(.06);while(AQ.ev<AQ_EV.length&&AQ_EV[AQ.ev][0]<to)AQ.ev++;fin.t=to;if(to<AQ.PART)aqCue('seals',to)}, // bấm nữa thì tua tới đoạn kế tiếp
  pose(h){const e=ease(fin.t,0,.16);h.pose.pos=add(h.from.pos,[0,-1.4*e,.1*e])},
  cam(){game.heat*=1-ease(fin.t,0,.5);const g=aqPull(fin.t);view.cam[2]+=AQ_CAM.back*g;view.pitch-=AQ_CAM.tilt*g},
  step(raw){
    const t=fin.t;while(AQ.ev<AQ_EV.length&&t>=AQ_EV[AQ.ev][0])AQ_EV[AQ.ev++][1]();const q=aqSerpent(t);AQ.D=q?adPose(q):null;
    if(t<AQ.PART-.2&&AQ.snd[0]&&Math.abs(AQ.snd[0].lag(t))>.045){aqHush(.03);aqCue('seals',t)} // máy khựng làm hình chậm hơn tiếng thì chỉnh lại cho khớp từng ấn
    if(t<AQ.HIT){const k=Math.exp(-raw*5);for(let i=0;i<2;i++){bag.w1[i]*=k;bag.w2[i]*=k;bag.a1[i]*=k;bag.a2[i]*=k}bag.twv*=k;bag.tw*=k;const w=aqPow(t);if(!REDUCED){bag.w2[0]+=Math.sin(t*2.6)*.5*w*raw*(t>AQ.PART?4:1);if(t>AQ.RISE)bag.w1[1]+=.9*raw*Math.sin(t*3.1)}
      if(opts.shake)game.quake=Math.max(game.quake,.035*aqTick(t)*(.4+w)+(t>AQ.PART?.05*w:0)+.20*ease(t,AQ.SINK,AQ.RISE)*(1-ease(t,AQ.RISE,AQ.RISE+.1))+(t>AQ.RISE&&t<AQ.UP?.12:0)+.22*ease(t,AQ.GO,AQ.PASS)*(1-ease(t,AQ.PASS+.3,AQ.GONEBY))+.10*ease(t,AQ.GONEBY,AQ.RUSH)+.34*ease(t,AQ.RUSH,AQ.HIT));return}
    if(!AQ.ko)aqBag(t);if(opts.shake&&t<AQ.HIT+1.2)game.quake=Math.max(game.quake,.55*Math.exp(-(t-AQ.HIT)*2.6));
    if(t>=AQ.OUT){for(const h of hands)h.pose=clonePose({...h.pose,pos:add(idlePose(h,game.time).pos,[0,-1.2,.1])});freeHands();endFinisher()}
  },
  lamp(){const t=fin.t;if(t>AQ.HIT+.4)return null;const p=aqLight(t),b=t>AQ.RISE;return{at:p?[p[0],p[1],p[2]-1.0,(t<AQ.PART?.10+.35*aqPow(t)*(1+aqTick(t)):.50)]:b?[.8,1.7,-1.4,.75*ease(t,AQ.RISE,AQ.UP)]:[.9,-1.2,-1.6,.9*ease(t,AQ.SINK,AQ.RISE)],c:[.10,.62,.95]}},
  crush(){const f=fin.t-AQ.HIT;if(!AQ.from||f<0||f>.6)return null;const r=Math.exp(-f/.16);return{v:[...AQ.C,.46*(1-Math.exp(-(f+.01)/.012))*r+.03,...AQ.F,.40,.62*r,f*6,.12*Math.exp(-f/.12),r,.4*Math.sin(f*14)*r,.3*r,0,2.4],mesh:osBagMesh()}},
  get rope(){return aqPull(fin.t)?7:4.6}, // máy quay ngước lên thì dây xích phải dài thêm cho khỏi hở đầu
  sand:false,
  covers:()=>aqCovers(fin.t),
  drawBack(){aqScene();aqFluid(()=>aqStreams(false),1,[0,0,0])},
  drawMid(){
    const t=fin.t,E=aqE(),D=AQ.D;if(D){osGrab();adDraw(D);if(!D.q.headless)adEyes(D,D.q.eye||0)}if(t>AQ.SHAPE&&t<AQ.HIT+.15)aqPuffs(aqMist);
    const r=t-AQ.RISE;if(r>0&&r<1.9)aqBurst(add(E,[0,.1,0]),2.5,r*.95,AQ.seed,{tall:1.75,floor:-AQ_G,speed:4.6,z:E[2]+1.2,fade:1-ease(r,1.2,1.9)});
    const P=aqLight(t),L=P?spPx(P):[0,0,0];aqFluid(()=>{aqStreams(true);aqMass()},1,[L[0],L[1],.9]);
    if(t>AQ.SINK&&t<AQ.HIT+.5){const X=adX();aqFluid(()=>{aqDrips();aqCrown(AQ.SINK,E,70,3.4,1.0,.25,1.0);aqCrown(AQ.RISE,E,170,8.2,2.6,.9,1.9);aqCrown(AQ.SLAM,[-1.5*X,-AQ_G,-5.7],130,5.6,2.6,1.2,1.5)},1,[0,0,0],-1)}
  },
  draw3D(o){
    const t=fin.t;if(t<.03||t>AQ.HIT+.31)return;const p=aqLight(t),k=aqPow(t);AQ.H=aqHand(t);const nt=aqShow(t);gl.useProgram(aqHandP.p);gl.uniform3f(aqHandP.u.uDim,.52*nt,.34*nt,.22*nt);gl.useProgram(objP.p);gl.uniform3f(o.uDim,.52*nt,.34*nt,.22*nt);const g=p?[p[0],p[1]+.10,p[2]-.12,(t<AQ.PART?.10+.42*k+.30*aqTick(t)*k:.55)]:[0,1.4,.6,.75*ease(t,AQ.RISE,AQ.UP)];aqDrawHands(o,AQ.H,g,[.02,.42,.72],[.04,.40,.75]);gl.uniform3f(o.uDim,0,0,0);
  },
  drawFront(){
    const t=fin.t,S=osFrameSize();aqFluid(()=>{aqDroplets();aqSpray()},1,(p=>p?[...spPx(p).slice(0,2),.5]:[0,0,0])(t<AQ.PART+.4?aqLight(t):null));osLines(aqMistLines);
    const h=t-AQ.HIT,b=t-AQ.BOOM,mist=h>0?Math.max(.97*ease(h,.20,.36)*(1-ease(h,.42,.66)),.45*ease(b,.12,.26)*(1-ease(b,.28,.95))):0;if(h>0&&h<.75)aqBurst([0,AQ_Y,.35],2.5,h,AQ.seed+2,{speed:9,flat:.8,thick:20,hole:.95*ease(h,.0,.07)*(1-.35*ease(h,.1,.4)),fade:1-ease(h,.34,.75),cover:mist});if(b>0&&b<2.5)aqBurst([0,-.55,-1.1],3.7,b*.92,AQ.seed+5,{speed:5.5,tall:1.35,floor:-AQ_G,fade:(1-ease(b,1.0,2.0)),cover:mist,thick:28});
    const hit=spPx(AQ.from?AQ.from.hit:surface(0,AQ_Y)),bl=REDUCED?0:Math.max(.055*ease(t,AQ.PASS-.15,AQ.PASS+.1)*(1-ease(t,AQ.GONEBY-.3,AQ.GONEBY)),.15*ease(t,AQ.RUSH+.02,AQ.HIT)*(h<0?1:0),h>=0?.20*Math.exp(-h/.10):0,b>0?.09*Math.exp(-b/.12):0),r=t-AQ.RISE,s=t-AQ.SLAM,wv=(q,v,m,l)=>q>0&&q<l?[(.06+v*(1-Math.exp(-q*3.2)))*S,m*(1-q/l)*S]:[0,0],A=h>0?wv(h,2.8,.080,.9):s>0?wv(s,2.2,.030,.7):wv(r,2.4,.040,.8),B=b>0?wv(b,2.9,.065,1):[0,0],Ec=h>0?hit:spPx(s>0?[0,-1,-4]:aqE());
    const wet=h>0?ease(h,.05,.25)*(1-ease(h,1.3,2.9)):.42*ease(t,AQ.PASS-.05,AQ.PASS+.25)*(1-ease(t,AQ.RUSH,AQ.HIT)),fl=h>=0?.92*Math.exp(-h/.045)+(b>0?.45*Math.exp(-b/.06):0):0;if(t>AQ.PART&&(bl>.001||A[1]||B[1]||wet>0||mist>0||fl>.01))aqPost({r1:[Ec[0],Ec[1],...A],r2:[hit[0],hit[1],...B],blur:[hit[0],hit[1],bl],lens:[wet,mist,REDUCED?fl*.4:fl]});
  },
  progs:[aqHandP,aqLakeP,adP,adEyeP,aqBlobP,aqWetP,aqPuffP,aqBurstP,aqLayP,aqPostP,osLineP],
  warm(){const a=keep(AQ,'seed','from','C','F','D'),b=keep(AQ_HAND,'m'),c=keep(AD,'jaw','head');AQ.seed=1;AQ_HAND.m||=ballMesh;AD.jaw||=ballMesh;AD.head=[0,1,2,3].map(i=>AD.head[i]||ballMesh);fin.t=AQ.HIT+.02;AQ.from={p:[0,0,0],R:[1,0,0,0,1,0,0,0,1],hit:[0,AQ_Y,BR]};AQ.C=[0,AQ_Y,BR];AQ.F=[0,0,-1];AQ.D=adPose({...aqSerpent(AQ.UP),headless:false});return()=>{a();b();c()}} // vẽ nháp chỉ cần chạy qua các shader, lưới chưa dựng thì tạm thế bằng quả cầu
});
[aqHandMesh,...[0,1,2,3,4,5].map(i=>()=>adMeshes(i)),osBagMesh].forEach(f=>later('serpent',()=>{f()},6)); // dựng sẵn từng phần
