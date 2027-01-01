/* ───── Đấu thử: thân đối thủ ─────
   Một võ sĩ giáp gỗ ghép từ khối cứng, không có bộ xương bẻ da: mỗi khớp là một ma trận, mỗi khối một lưới dựng từ hàm khoảng cách.
   Thân mình nằm đúng khung toạ độ của bao cát (bag.pos, bag.M), nên nắm đấm và finisher nhắm vào bao thế nào thì nhắm vào nó thế ấy, không phải sửa từng đòn.
   Trục: x phải màn hình, y lên, z về phía người chơi. s: -1 tay bên trái màn hình, 1 bên phải */
// @ts-nocheck
import {clamp} from '../../core/base.ts';
import {baker,later} from '../../engine/bake.ts';
import {add,cross,dot,len,m3m,m3tv,m3v,m4m,mat,mul,norm,rotAxis,sub} from '../../core/math.ts';
import {HALF,LIGHT,NOISE,OBJ_VS,STAR_VS,cap,draw,ell,gl,keptMesh,netData,program,smin} from '../../engine/webgl.ts';
import {view} from '../../engine/view.ts';
import {bag,ko} from '../../target/bag.ts';
import {duel,ease,fin} from '../../late.ts';
//@dung vosi
const duTorsoSDF=(x,y,z)=>{const X=Math.abs(x);
  let b=smin(ell(x,y,z,0,.44,-.02,.56,.40,.37),ell(x,y,z,0,-.20,0,.39,.52,.34),.16);b=smin(b,cap(X,y,z,[0,.80,-.04],[.50,.64,-.03],.15,.16),.12); // ngực, bụng, vai
  b=smin(b,ell(X,y,z,.20,.46,.20,.24,.24,.20),.05);b=smin(b,cap(x,y,z,[0,.78,-.02],[0,1.0,0],.15,.13),.05); // hai mảng giáp ngực, cổ
  const r=((y+.72)%.15+.15)%.15/.15;if(y<.10)b-=.020*(1-r)*clamp((.10-y)*12,0,1); // giáp bụng xếp lớp
  const k=Math.hypot(x,y-.30),c=Math.max(k-.165,Math.abs(z-.36)-.085);b=smin(b,c,.02); // vành quanh lõi
  return Math.max(b,-(Math.max(k-.118,.385-z)));
};
const duHeadSDF=(x,y,z)=>{const X=Math.abs(x);
  let h=smin(ell(x,y,z,0,.06,-.01,.245,.25,.265),cap(x,y,z,[0,-.10,.07],[0,-.19,.11],.155,.095),.06); // mũ, mặt nạ
  const q=Math.hypot(x,z+.02),f=y+.02+.55*Math.max(0,q-.22)-.06*clamp(z*4,0,1),br=Math.max(Math.abs(f)-.022,q-.40,.20-q);h=smin(h,z>.10?Math.max(br,q-.315):br,.03); // vành mũ xoè, phía trước ngắn
  h=smin(h,cap(X,y,z,[.06,.17,.20],[.24,.36,.17],.042,.034),.03);h=smin(h,cap(X,y,z,[.24,.36,.17],[.27,.66,.10],.034,.006),.03); // sừng
  return Math.max(h,-(cap(X,y,z,[.045,-.030,.30],[.135,-.002,.25],.021,.030))); // khe mắt
};
const duPadSDF=(x,y,z)=>{let d=9; // giáp vai ba lớp, x là phía ngoài
  for(let i=0;i<3;i++){const e=ell(x,y,z,.02+i*.055,-.02-i*.13,0,.25+i*.015,.24,.27+i*.01),s=Math.max(Math.abs(e+.012)-.020,-(y+.10+i*.13),-(x+.10));d=Math.min(d,s)}return smin(d,ell(x,y,z,-.03,-.02,0,.17,.17,.17),.03)};
const duUpSDF=(x,y,z)=>Math.min(smin(cap(x,y,z,[0,0,0],[0,0,.66],.120,.098),ell(x,y,z,0,0,.30,.135,.135,.25),.05),Math.max(Math.abs(z-.50)-.035,Math.hypot(x,y)-.130));
const duForeSDF=(x,y,z)=>{ // khuỷu ở z=0, cổ tay z=.70, tâm nắm đấm z=.92
  let g=cap(x,y,z,[0,0,0],[0,0,.68],.118,.150);g=smin(g,Math.max(Math.abs(z-.66)-.045,Math.hypot(x,y)-.185),.02);g=Math.min(g,Math.max(Math.abs(z-.16)-.03,Math.hypot(x,y)-.150));
  g=smin(g,cap(x,y,z,[0,.13,.20],[0,.15,.60],.030,.055),.03); // gân giáp trên mu tay
  let f=ell(x,y,z,0,0,.88,.190,.165,.175);for(let i=0;i<4;i++){const a=-.126+i*.084;f=smin(f,cap(x,y,z,[a,.075,.98],[a,-.085,1.02],.058,.052),.018)}
  f=smin(f,cap(x,y,z,[-.17,-.02,.86],[-.06,-.145,.99],.060,.050),.02);return smin(g,f,.03);
};
const duSkirtSDF=(x,y,z)=>{const q=Math.hypot(x,z),a=Math.atan2(x,z),t=clamp(-y/2.4,0,1),R=.36+.52*Math.pow(t,.8)+.030*Math.cos(a*9)*clamp(-y*3,0,1);return Math.max((q-R)*.8,y-.02,-y-2.4)};
const duData=k=>k==='torso'?netData(duTorsoSDF,[-.76,-.80,-.50],[.76,1.14,.56],.032):k==='head'?netData(duHeadSDF,[-.46,-.36,-.48],[.46,.72,.42],.021):k==='pad'?netData(duPadSDF,[-.26,-.50,-.34],[.48,.28,.34],.022)
  :k==='up'?netData(duUpSDF,[-.18,-.18,-.16],[.18,.18,.80],.022):k==='fore'?netData(duForeSDF,[-.28,-.26,-.16],[.28,.26,1.14],.019):netData(duSkirtSDF,[-1,-2.46,-1],[1,.08,1],.062);
//@het
baker('duel','toan luoi vosi',duData);
const DU_PARTS=['torso','head','pad','up','fore','skirt'],duMesh={};for(const k of DU_PARTS)later('duel',()=>{duMesh[k]=keptMesh('duel',[k])});

const DU_FS=LIGHT+NOISE+`
in vec3 vW,vN,vL,vLN; in float vA; uniform vec3 uCam,uHot,uFist,uLampC; uniform int uPart; uniform vec4 uK,uLamp; // uK: lõi và mắt sáng cỡ nào, loé trắng khi trúng, nứt, nắm đấm nung; uLamp: đèn của finisher
const vec3 INK=vec3(.030,.030,.082),RED=vec3(.42,.012,.020),GOLD=vec3(.80,.44,.12);
float ln(float d,float w){return smoothstep(w,w*.35,abs(d));}
void main(){
  vec3 n=normalize(vN),v=normalize(uCam-vW),a=INK; float rough=.34,sp=.06,ao=mix(.30,1.,vA),hot=0.,g=0.; vec3 p=vL;
  if(uPart==0){ float k=length(p.xy-vec2(0.,.30)); bool f=p.z>.1;
    if(p.y<.10){ float r=fract((p.y+.72)/.15); g=ln(r-.93,.07); float c=ln(fract(p.x*9.)-.5,.16)*step(r,.84)*step(.16,r); a=mix(a,RED,c); ao*=.62+.38*smoothstep(0.,.22,r); }
    g=max(g,ln(p.y-.10,.020)); if(p.y>.80){a=vec3(.03);rough=.9;g=0.;}
    if(f){ g=max(g,smoothstep(.175,.165,k)*smoothstep(.112,.122,k)); if(k<.125){hot=1.;a=vec3(.02);g=0.;} g=max(g,ln(abs(p.x)-.02-.0*p.y,.010)*step(.50,p.y)*step(p.y,.78)); }
  }else if(uPart==1){ float X=abs(p.x); float horn=step(.16,p.y)*step(.0,p.z)*step(.10,X+p.y*.30-.03)*step(.10,length(p.xy-vec2(0.,.06))-.16);
    if(p.z>.06&&p.y<.05&&length(p.xz)<.30){ a=RED; rough=.28; float m=ln(p.y+.165+.25*X*X,.012)*step(X,.085); a=mix(a,vec3(.01),m); g=ln(p.y+.085-.30*X,.007)*step(.03,X)*step(X,.14);
      vec2 e=vec2(X-.090,p.y+.016-(X-.09)*.31); hot=smoothstep(1.25,.8,length(e/vec2(.070,.026)))*step(.16,p.z); }
    else { g=ln(length(p.xz)-.385,.018); float s=ln(fract((atan(p.x,p.z)/6.2831853+.5)*14.)-.5,.10); ao*=1.-.35*s*step(.05,p.y); }
    if(horn>.5){g=1.;} }
  else if(uPart==2){ float r=fract((p.y+.63)/.13); g=ln(r-.90,.10)*step(0.,p.x+.08); a=mix(a,RED,ln(fract(p.z*9.)-.5,.18)*step(.2,r)*step(r,.78)*step(0.,p.x)); }
  else if(uPart==3){ if(abs(p.z-.50)<.040){a=vec3(.10,.10,.13);sp=.25;} else { float w=vn(vec2(p.z*3.,atan(p.y,p.x)*5.))*.6+vn(vec2(p.z*9.,atan(p.y,p.x)*19.))*.4; a=mix(vec3(.30,.13,.045),vec3(.62,.34,.15),w); rough=.62;sp=.03; } }
  else if(uPart==4){ if(p.z>.735){ a=vec3(.060,.058,.085); rough=.30; sp=.22; // thép tối: màu đỏ để dành báo đòn nặng
      ao*=mix(.6,1.,smoothstep(.0,.35,vA)); hot=uK.w*smoothstep(.72,1.05,p.z); } else { g=max(ln(p.z-.66,.030),ln(p.z-.16,.022)); a=mix(a,RED,ln(fract(p.z*8.)-.5,.14)*step(p.y,-.02)*step(.2,p.z)*step(p.z,.58)); } }
  else { float s=cos(atan(p.x,p.z)*9.); a=mix(RED*.55,INK*1.3,smoothstep(-.35,.05,s)); rough=mix(.9,.45,smoothstep(-.35,.05,s)); float r=fract(-p.y/.30); g=ln(r-.94,.03)*smoothstep(-.1,.2,s); ao*=.55+.45*smoothstep(-.5,.4,s); }
  a=mix(a,GOLD,g); rough=mix(rough,.30,g); sp=mix(sp,.45,g);
  float lit=hot; if(uPart==0)lit*=uK.x*(.75+.25*vn(p.xy*18.+uK.x)); else if(uPart==1)lit*=uK.x*1.1;
  vec3 c=shade(a,n,v,rough,sp,ao);
  if(uK.z>0.){ float q=abs(vn(p.xy*6.5+p.z*4.)-.5),w=ln(q,.030+.02*uK.z)*smoothstep(1.02-uK.z,1.25-uK.z,vn(p.yz*3.1+p.x*2.)+.25); c+=uHot*w*2.2*uK.z; } // giáp nứt dần khi sắp vỡ thế
  if(uLamp.w>0.){vec3 l=uLamp.xyz-vW; float d=length(l); c+=uLampC*uLamp.w*(.25+.75*max(dot(n,l/d),0.))*.5/(.35+2.*d*d);}
  float rim=1.-max(dot(n,v),0.); c+=mix(vec3(.30,.38,.95),uHot,.35)*pow(rim,3.)*.55*ao; // viền sáng tách khỏi nền tối
  if(uPart==4){c*=1.-.88*lit;c+=uFist*lit*(.85+1.3*rim);}else c+=uHot*lit*2.1+vec3(1.,.9,.75)*max(0.,lit-.9)*.7; c=mix(c,vec3(2.4),uK.y*(.08+.92*rim*rim));
  o=vec4(tone(c),1.);
}`;
/* Một ô vuông đặt quanh một điểm: chớp báo đòn, vành sóng, loé chạm */
const DU_Q_FS=`#version 300 es
precision highp float; in vec2 vP; out vec4 o; uniform vec4 uS; uniform vec3 uC; // uS: kiểu, tuổi 0..1, góc, đậm
void main(){ float c=cos(uS.z),s=sin(uS.z),l=length(vP),a=0.,w=0.; vec2 p=mat2(c,s,-s,c)*vP; float k=1.-uS.y;
  if(uS.x<.5){ float e=exp(-l*9.),q=1.5+6.*uS.y,x=exp(-abs(p.x)*34.-abs(p.y)*q),y=exp(-abs(p.y)*34.-abs(p.x)*q); a=clamp(e*1.2+(x+y)*1.25,0.,1.)*min(1.,k*1.6); w=clamp(e*1.8+(x+y-.25)*.9,0.,1.); }
  else if(uS.x<1.5){ float R=.96*(1.-pow(k,3.)),t=.008+.050*k; a=smoothstep(t,0.,abs(l-R)-.004)*k; w=smoothstep(t*.5,0.,abs(l-R)); }
  else { a=exp(-l*l*5.)*k*k; w=exp(-l*l*12.); }
  a*=uS.w*smoothstep(1.,.86,l); o=vec4(mix(uC,vec3(1.),w)*a,a*.55); }`;
export const duP=program(OBJ_VS,DU_FS),duQuadP=program(STAR_VS,DU_Q_FS);

/* ── Tư thế ──
   14 số: gốc (x,y,z), xoay (ngang, cúi, nghiêng), đầu (cúi, ngoái), nắm đấm trái và phải theo khung thân. Mỗi số là một lò xo đuổi theo đích, nên đổi thế lúc nào cũng mượt và có sức nặng;
   riêng lúc tung đòn thì nắm đấm chạy theo đường định sẵn để chạm đúng giờ */
export const DU_REST=[0,0,0, 0,.06,0, .05,0, -.27,.50,.60, .27,.56,.54];
export const duRig={x:[...DU_REST],v:new Array(14).fill(0),to:[...DU_REST],w:11,M:[1,0,0,0,1,0,0,0,1],pos:[0,0,0]};
const DU_HIP=[0,-.90,0],duSh=s=>[s*.56,.63,-.02];
export function duSet(o){ // o: {root, turn, head, L, R}: phần nào không nói tới thì về thế thủ
  const r=duRig.to;[o.root||[0,0,0],o.turn||[0,.06,0],o.head||[.05,0],o.L||DU_REST.slice(8,11),o.R||DU_REST.slice(11,14)].flat().forEach((v,i)=>r[i]=v)}
export function duSpring(dt,skip=-1){ // skip: nắm đấm đang chạy theo đường riêng (0 trái, 1 phải)
  for(let n=Math.max(1,Math.ceil(dt*240)),h=dt/n;n--;)for(let i=0;i<14;i++){if(skip>=0&&i>=8+skip*3&&i<11+skip*3)continue;
    const w=duRig.w;duRig.v[i]+=((duRig.to[i]-duRig.x[i])*w*w-duRig.v[i]*w*1.5)*h;duRig.x[i]+=duRig.v[i]*h}}
export const duKick=(i,...v)=>v.forEach((k,j)=>duRig.v[i+j]+=k);
export function duPoseBag(){ // gọi trong poseBag() khi không có finisher nào đang tự đặt bao
  const x=duRig.x,M=m3m(rotAxis([0,1,0],x[3]),m3m(rotAxis([1,0,0],x[4]),rotAxis([0,0,1],x[5])));
  const y=bag.move>0?-bag.lift:bag.lift+bag.y*.5; // bị đâm xuyên thì sụm xuống; đối thủ mới thì từ trên rơi xuống
  bag.T=bag.M=M;bag.pos=add(add([x[0],x[1]+y,x[2]],DU_HIP),m3v(M,mul(DU_HIP,-1)));bag.top=add(bag.pos,m3v(M,[0,HALF,0]));
}
/* Ma trận từng khối theo khung thân. Tay gập theo hai đoạn, khuỷu chĩa ra ngoài và xuống */
const DU_L1=.66,DU_L2=.92;
const duFrame=(z,up)=>{z=norm(z);const x=norm(cross(up,z));return[x,cross(z,x),z]};
function duParts(){
  const x=duRig.x,T=duRig.M,out=[['torso',mat([1,0,0],[0,1,0],[0,0,1],[0,0,0]),0]];
  const H=m3m(rotAxis([0,1,0],x[7]),rotAxis([1,0,0],x[6]));out.push(['head',mat(H.slice(0,3),H.slice(3,6),H.slice(6,9),[0,1.10,.03]),0]);
  const un=v=>fin.cur||bag.fly?v:m3tv(bag.M,v);{const X=un([1,0,0]),Y=un([0,1,0]),Z=un([0,0,1]);out.push(['skirt',mat(X,Y,Z,[0,-.62,0]),0])} // vạt giáp buông thẳng dù thân nghiêng
  for(const i of[0,1]){const s=i?1:-1,S=duSh(s),F=[x[8+i*3],x[9+i*3],x[10+i*3]];let d=sub(F,S),l=Math.max(len(d),.34);const full=(DU_L1+DU_L2)*.995,k=Math.max(1,l/full),a=DU_L1*k,b=DU_L2*k; // với quá tầm thì tay dài ra chút, mắt không kịp thấy
    const z=norm(d),cs=clamp((a*a+l*l-b*b)/(2*a*l),-1,1);let po=[s*.80,-.75,-.25];po=norm(sub(po,mul(z,dot(po,z))));
    const E=add(S,add(mul(z,a*cs),mul(po,a*Math.sqrt(1-cs*cs)))),U=duFrame(sub(E,S),[0,1,.01]),W=duFrame(sub(F,E),norm(sub([0,1,0],mul(po,.55)))),m=(f,p,kz)=>mat(mul(f[0],s),f[1],mul(f[2],kz),p);
    out.push(['up',m(U,S,k),i+1],['fore',m(W,E,k),i+1]);
    const q=ease(U[2][1],-.5,1)*.9,R=rotAxis([0,0,1],s*q);out.push(['pad',mat(mul(R.slice(0,3),s),R.slice(3,6),R.slice(6,9),add(S,[s*.03,.06,0])),i+1])}
  return out;
}
export const duFist=i=>add(bag.pos,m3v(bag.M,duRig.x.slice(8+i*3,11+i*3))); // nắm đấm đang ở đâu trong cảnh
/* Mảnh giáp văng ra lúc bị kết liễu: chụp lại từng khối rồi cho bay theo đường ném, không lưu gì theo khung hình */
let duDebris=null;export const duHash=i=>{const v=Math.sin(i*127.1+11.7)*43758.5453;return v-Math.floor(v)};
function duBurst(){const k=len(ko.M.slice(0,3)),hit=[ko.hit[0],clamp(ko.hit[1],-.6,.9),ko.hit[2]];duDebris=duParts().map(([part,m,arm],i)=>{const c=[m[12],m[13],m[14]],d=norm(add(sub(c,mul(hit,.7)),[(duHash(i)-.5)*.8,.35+duHash(i+9)*.5,-.25]));
  return{part,m,arm,c,v:mul(d,k*(2.6+2.6*duHash(i+20))),ax:norm([duHash(i+3)-.5,duHash(i+5)-.5,duHash(i+7)-.5]),w:5+9*duHash(i+13),k}})}
export function duDraw(F){
  const u=duP.u,B=mat(bag.M.slice(0,3),bag.M.slice(3,6),bag.M.slice(6,9),bag.pos);gl.useProgram(duP.p);gl.uniformMatrix4fv(u.uVP,false,view.VP);gl.uniform3fv(u.uCam,view.cam);gl.uniform3fv(u.uHot,duel.hot);
  const l=F.lamp&&F.lamp();gl.uniform4fv(u.uLamp,l?l.at:[0,0,0,0]);gl.uniform3fv(u.uLampC,l?l.c:[0,0,0]);
  const put=(part,m,arm)=>{gl.uniform1i(u.uPart,DU_PARTS.indexOf(part));if(arm)gl.uniform3fv(u.uFist,duel.glow[arm-1]);gl.uniform4f(u.uK,duel.core,duel.white,duel.crack,arm?duel.fist[arm-1]:0);gl.uniformMatrix4fv(u.uM,false,m);draw(duMesh[part])};
  if(ko.on){if(!duDebris)duBurst();const t=ko.t;for(const q of duDebris){const R=rotAxis(q.ax,q.w*t),K=ko.M,r=i=>[q.m[i],q.m[i+1],q.m[i+2]],g=v=>m3v([K[0],K[1],K[2],K[4],K[5],K[6],K[8],K[9],K[10]],v),p=add(add([K[12],K[13],K[14]],g(q.c)),add(mul(q.v,t),[0,-4.9*t*t*q.k,0]));
      put(q.part,mat(g(m3v(R,r(0))),g(m3v(R,r(4))),g(m3v(R,r(8))),p),q.arm)}}
  else{duDebris=null;if(bag.move>0&&bag.lift>3.5)return;for(const[part,m,arm]of duParts())put(part,m4m(B,m),arm)}
}
