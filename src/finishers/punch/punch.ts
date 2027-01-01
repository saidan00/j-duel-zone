/* ───── Punch Seriously: ánh mắt anime cắt ngang, câu thoại, rồi nắm đấm lao vào ống kính ───── */
// @ts-nocheck
import {clamp,lerp} from '../../core/base.ts';
import {opts} from '../../ui/actions.ts';
import {baker,later} from '../../engine/bake.ts';
import {m3m,m3tv,m3v,m4m,mat,mul,rotAxis} from '../../core/math.ts';
import {BG_VS,NOISE,cap,draw,ell,gl,glc,keptMesh,netData,program,root,smin} from '../../engine/webgl.ts';
import {fx,view} from '../../engine/view.ts';
import {game} from '../../scenes/game.ts';
import {burst,live,playVoice,tone,voice} from '../../engine/audio.ts';
import {addFinisher,fin,finalPunch,keep,overlay} from '../finisher.ts';
import {SP,spCam,spDraw2D,spP,spPass,spPose,spSky,spSkyP,spStep,spStruck,spT} from './sky.ts';
/* Cảnh anime cắt ngang trước cú K.O: vẽ hoàn toàn bằng shader. Cảnh 1 là đôi mắt, cảnh 2 là nắm đấm lao vào màn hình */
const CUT_A=.64,CUT_B=.80; // giây dành cho đôi mắt khi không có câu thoại, và cho nắm đấm. Có câu thoại thì cảnh mắt dài theo câu đó (cut.a)
const CUT_LIB=`#version 300 es
precision highp float; out vec4 o; uniform vec2 uRes,uBand; uniform float uT,uA,uK; // uA: lúc chuyển sang nắm đấm, uK: nhịp nhấn ở chữ 死
${NOISE}
mat2 rot(float a){float c=cos(a),s=sin(a);return mat2(c,s,-s,c);}
vec3 ramp(float i){
  vec3 c=mix(vec3(.018,.004,.022),vec3(.30,.0,.05),smoothstep(.02,.26,i));
  c=mix(c,vec3(.91,.07,.17),smoothstep(.22,.50,i)); c=mix(c,vec3(1.,.46,.48),smoothstep(.56,.80,i)); return mix(c,vec3(1.,.97,.94),smoothstep(.78,.98,i));
}
float ink(vec2 p,float n,float r0,float l,float sd){ // gai mực đen đâm vào tâm
  float a=(atan(p.y,p.x)/6.2831853+.5)*n,k=floor(a),f=abs(fract(a)-.5)*2.; return smoothstep(-.012,.012,length(p)-r0+l*h1(k+sd)*(1.-f));
}
#define A uA
const float B=${CUT_B.toFixed(2)};
float sdOf(){return floor(uT*15.)*3.17+1.;}
float rushOf(){return clamp(((uT-A)/B-.60)/.32,0.,1.);}
vec2 bandP(){return (gl_FragCoord.xy-vec2(uRes.x*.5,uBand.x))/(uBand.y*2.);}
float opening(){return 1.-pow(1.-clamp(uT/.12,0.,1.),3.);}
float band(vec2 p){ float ru=rushOf(); return abs(p.y-p.x*.055)-(.5*opening()+(vn(vec2(p.x*38.,sdOf()))-.5)*.020)*(1.+7.*ru*ru); } // <0 là trong khung
vec3 sparks(vec2 p,float t){ // tia sáng bắn ra từ tâm
  float r=length(p),n=74.,ak=(atan(p.y,p.x)/6.2831853+.5)*n,k=floor(ak),pos=fract(h1(k)*9.+t*2.6)*1.5+.30;
  return vec3(1.,.72,.72)*step(.66,h1(k+31.))*smoothstep(.16,.04,abs(fract(ak)-.5))*smoothstep(pos,pos+.05,r)*smoothstep(pos+.30,pos+.18,r)*.9;
}
float white(){return max(smoothstep(.040,.022,abs(uT-A-.01)),max(smoothstep(.93,1.,(uT-A)/B),smoothstep(.80,1.,rushOf())));}
`;
const CUT_FS=CUT_LIB+`
vec3 blaze(vec2 p,float t,float sd){ // nền sau nắm đấm: quầng đỏ bị gai mực đen đâm vào
  vec2 q=(p+(vec2(h1(sd),h1(sd+5.))-.5)*.03)/(1.+.22*t+.35*rushOf()); float r=length(q*vec2(.82,1.)); vec2 d=q/max(length(q),.001);
  float I=(.60*exp(-2.6*max(r-.44,0.))+.30*(vn(d*8.+vec2(r*1.3-t*3.,sd))-.5))*(.82+.30*t);
  I*=1.-ink(q,70.,.98,.60,sd); I*=1.-.92*ink(q,170.,.92,.44,sd+9.); I*=1.-.75*ink(q,240.,.80,.40,sd+21.);
  return ramp(clamp(I,0.,1.))+sparks(p,t);
}
vec3 eyes(vec2 p,float t,float sd,float asp){
  p*=max(1.,1.42/asp)/(1.+.15*t/A+.14*uK); p+=(vec2(h1(sd),h1(sd+3.))-.5)*(.010+.060*uK); p=rot(-.05)*p; p.y+=.035;
  float sx=abs(p.x),xx=(sx-.135)/.47,cx=clamp(xx,0.,1.),bow=sin(3.1416*cx);
  float I=.15+.24*smoothstep(-.7,.9,p.x+.35*p.y)+.12*(fb(p*vec2(3.,6.)+2.)-.5);
  I*=1.-.80*exp(-pow((sx-.36)/.30,2.)-pow((p.y-.08)/.14,2.));                                   // hốc mắt
  I+=.20*smoothstep(.055,.0,abs(p.x-.035))*smoothstep(.10,-.20,p.y); I*=1.-.75*smoothstep(.05,.0,abs(p.x+.065))*smoothstep(.16,-.12,p.y); // sống mũi
  float ha=abs(fract((p.x*.62+p.y)*30.+vn(p*8.+sd)*1.1)-.5)*2.; I*=mix(1.,.30,smoothstep(.08,-.08,ha-.66+I*1.7));                      // gạch bóng
  float cr=smoothstep(.016,.0,abs(sx-.055-.10*(p.y-.10)))*smoothstep(.09,.13,p.y)*smoothstep(.27,.20,p.y); I*=1.-.9*cr;      // nếp nhăn giữa mày
  float open=mix(.30,1.,smoothstep(.0,.22,t)), cor=-.058+.150*xx, lo=cor-.052*pow(bow,.75), up=cor+mix(.022,.098,open)*pow(max(bow,0.),.62)*(1.05-.25*xx);
  float ex=step(0.,xx)*step(xx,1.), eye=smoothstep(0.,.007,min(up-p.y,p.y-lo))*ex;
  float ye=.020, glow=exp(-9.*abs(p.y-ye))*exp(-5.*abs(sx-.36)), fl=max(smoothstep(.34,.04,A-t),.75*uK);
  I+=glow*(.30+.55*fl);
  I*=1.-smoothstep(.052,.036,abs(p.y-up-.026)*(1.+.4*xx))*smoothstep(-.06,.02,xx)*smoothstep(1.14,1.0,xx);                                     // mí trên
  float br=.112+.235*xx-.055*xx*xx+.012*(vn(vec2(p.x*60.,sd))-.5), bt=.058*(1.-.55*cx)+.022*(vn(vec2(p.x*85.,sd+4.))-.5);
  I=mix(I,.0,smoothstep(.010,-.010,abs(p.y-br)-bt)*smoothstep(-.16,-.10,xx)*smoothstep(1.22,1.05,xx));                                        // lông mày
  float hb=p.y-.385-.05*p.x*p.x; I=mix(I,.40+.20*(fb(vec2(p.x*3.+p.y*4.,p.y*16.))-.5)+.10*p.x,smoothstep(-.004,.004,hb)); I*=1.-smoothstep(.020,.008,abs(hb));  // băng đô
  vec3 c=ramp(clamp(I,0.,1.));
  float ir=length(vec2(sx-.372,p.y-.020)), w=ir<.026?1.:ir<.072?mix(.50,.36,smoothstep(.03,.07,ir)):1.; w=mix(w,.05,smoothstep(.010,.004,abs(ir-.074))); w=mix(w,1.,fl);
  c=mix(c,ramp(w),eye);
  c+=vec3(1.,.55,.55)*fl*(exp(-130.*abs(p.y-ye))*exp(-2.6*abs(sx-.36))+.35*exp(-26.*abs(p.y-ye))*exp(-5.*abs(sx-.36)));                      // loé sáng
  float row=floor(p.y*70.),lx=fract(h1(row+3.)+uT*(2.5+3.*h1(row))*(.5+h1(row+8.)))*3.4-1.7; // nét tốc độ
  c+=vec3(1.,.80,.80)*step(.80,h1(row+17.))*smoothstep(.20,.42,abs(p.y))*smoothstep(.5,.0,abs(p.x-lx))*smoothstep(.5,.2,abs(fract(p.y*70.)-.5))*.55;
  return c;
}
void main(){
  vec2 p=bandP(); float sd=sdOf(),op=opening(),e=band(p),ins=smoothstep(.003,-.003,e);
  vec3 c=vec3(.02,.0,.03);
  if(ins>0.)c=mix(c,uT<A?eyes(p,uT,sd,uRes.x/(uBand.y*2.)):blaze(p,(uT-A)/B,sd),ins);
  c=mix(c,vec3(1),smoothstep(.012,.007,abs(e-.004))*op); c=mix(c,vec3(1),white());
  float al=max(ins,.88*op); o=vec4(c*al,al);
}`;
/* Nắm đấm: lưới 3D (dựng từ fistSDF) nhìn từ phía mục tiêu, tô bằng dải màu anime. uHull=1 là lượt vẽ viền mực */
const FIST_VS=`#version 300 es
precision highp float; in vec3 aP,aN; in float aA; uniform mat4 uVP; uniform highp int uHull; out vec3 vN,vL; out float vA;
void main(){vN=aN;vL=aP;vA=aA;gl_Position=uVP*vec4(aP+aN*(uHull>0?.015:0.),1);}`;
const FIST_FS=CUT_LIB+`
in vec3 vN,vL; in float vA; uniform vec3 uEye; uniform highp int uHull;
void main(){
  vec2 p=bandP(); if(band(p)>-.002)discard;
  float t=(uT-A)/B,sd=sdOf(); vec3 n=normalize(vN),v=normalize(uEye-vL); float nv=dot(n,v); vec3 c;
  if(uHull>0){ if(nv>0.)discard; c=vec3(.012,.0,.018); }
  else{
    float x=vL.x,y=vL.y,z=vL.z; // ngón gần nhất: tâm, bề rộng, cao độ khớp
    vec4 f=x>.215?vec4(.325,.118,-.185,1.):x>-.005?vec4(.107,.124,-.210,2.):x>-.215?vec4(-.112,.118,-.195,3.):vec4(-.318,.104,-.150,4.);
    float u=(x-f.x)/f.y, th=smoothstep(-.262,-.285,y+.10*max(x-.30,0.))*step(-.10,x), fr=smoothstep(.02,.20,z)*(1.-th); // fr: mặt trước bốn ngón
    float st=vn(vec2(x*30.+f.w*7.,y*6.+sd*.37)),fl=vn(vec2(y*34.,f.w*5.+sd));
    float I=.03+.44*smoothstep(.16,.78,nv+.20*(st-.5))*mix(.12,1.,smoothstep(.20,.90,vA));
    I*=mix(.45,1.,smoothstep(-.55,.05,z));
    float lick=vn(vec2(x*46.+f.w*3.,y*15.-t*5.+sd)), core=1.-smoothstep(.02,.30+.62*(lick-.25),abs(u-.08-.20*(vn(vec2(y*7.+f.w*4.,2.))-.5))); // lõi trắng cháy dọc ngón, mép tua như lửa
    float span=smoothstep(f.z-.02,f.z+.12,y)*smoothstep(.27,.08,y)+.35*smoothstep(f.z-.10,f.z-.04,y)*smoothstep(f.z+.03,f.z-.01,y);
    I+=fr*span*core*smoothstep(.40,.85,nv)*(.30+.42*st+.18*t);
    I+=th*.34*smoothstep(.66,.97,nv+.16*(fl-.5))*(.5+.7*lick); I*=1.-.8*th*smoothstep(.010,.003,abs(x-.235-.25*(y+.36)))*smoothstep(.35,.6,nv); I+=0.+ (1.-fr)*(1.-th)*.14*smoothstep(.55,.9,nv)*step(0.,y);
    float row=vn(vec2(y*105.,f.w*5.+sd*1.3)); I*=1.-.88*fr*smoothstep(.62,.72,row)*smoothstep(.34,.98,abs(u)+.40*(row-.5)); // nét mực ngang mép ngón
    float bend=.020*u*u; for(int i=0;i<2;i++){float yy=f.z+.030+.040*float(i)+bend+.006*(fl-.5); I*=1.-.80*fr*smoothstep(.0075,.002,abs(y-yy))*smoothstep(.86-.22*float(i),.40,abs(u));} // nếp gập khớp
    I*=1.-.75*fr*smoothstep(.010,.003,abs(abs(u)-.42-.25*(y-.17)))*smoothstep(.14,.19,y)*smoothstep(.31,.25,y);             // gân khớp bàn
    I*=smoothstep(.02,.30,nv+.10*(row-.5)); I*=.84+.34*t;
    c=ramp(clamp(I,0.,1.));
  }
  c+=sparks(p,t)*.8; o=vec4(mix(c,vec3(1),white()),1);
}`;
const cutP=program(BG_VS,CUT_FS),fistP=program(FIST_VS,FIST_FS);
/* Nắm tay phải nhìn từ phía mục tiêu: x = phía ngón trỏ, y = mu bàn tay, z = về phía người xem */
//@dung nam
const fistSDF=(()=>{
  // [x, khớp bàn y z, khớp giữa y z, bán kính]
  const F=[[.325,.185,.130,-.185,.215,.112],[.107,.235,.165,-.210,.250,.118],[-.112,.200,.135,-.195,.220,.112],[-.318,.115,.055,-.150,.140,.098]];
  const slab=(x,y,z,A,B,r1,r2)=>{ // như cap() nhưng tiết diện vuông góc bo, cho ra mặt đốt ngón phẳng
    const by=B[1]-A[1],bz=B[2]-A[2],bx=B[0]-A[0],px=x-A[0],py=y-A[1],pz=z-A[2],t=clamp((px*bx+py*by+pz*bz)/(bx*bx+by*by+bz*bz),0,1);
    const gx=px-bx*t,g=root(py-by*t,pz-bz*t);return Math.sqrt(root(gx*gx,g*g))-lerp(r1,r2,t)};
  return(x,y,z)=>{
    let f=9,k=9;
    for(const[a,ky,kz,py,pz,r]of F){
      let d=slab(x,y,z,[a,ky,kz],[a*.985,py,pz],r*1.03,r*.95);                       // đốt gần: mặt trước nắm đấm
      d=smin(d,slab(x,y,z,[a*.985,py,pz],[a*.93,py-.045,pz-.30],r*.95,r*.88),.03);     // đốt giữa gập ra sau
      f=smin(f,d,.010);k=smin(k,root(x-a,y-ky-.012,z-kz+.030)-r*1.13,.05);       // khớp bàn nhô lên
    }
    let h=smin(ell(x,y,z,-.005,.030,-.24,.435,.225,.36),cap(x,y,z,[0,.0,-.40],[0,-.03,-1.15],.225,.255),.14);
    h=smin(h,ell(x,y,z,.25,-.14,-.20,.20,.17,.24),.08);                                // mô ngón cái
    h=smin(h,k,.07);
    let d=smin(h,f,.022);
    let t=cap(x,y,z,[.40,-.08,-.22],[.435,-.215,.05],.122,.112);                      // ngón cái ôm ngang dưới ngón trỏ và ngón giữa
    t=smin(t,cap(x,y,z,[.435,-.215,.05],[.245,-.350,.215],.110,.104),.030);
    t=smin(t,cap(x,y,z,[.245,-.350,.215],[.015,-.372,.225],.106,.086),.012);
    return smin(d,t,.014)+.010*Math.exp(-(((z+.74)/.03)**2));
  };
})();
const fistData=()=>netData(fistSDF,[-.50,-.52,-1.10],[.60,.42,.42],.024);
//@het
baker('fist','toan luoi nam',fistData);let fistMesh=null;later('punch',()=>{fistMesh=keptMesh('fist')},3);
const LINE=[['お',.13],['前',.30],['は',.62],['も',1.12],['う',1.30],['死',1.76],['ん',1.98],['で',2.22],['い',2.40],['る',2.58]],LINE_LEN=3.0; // chữ và lúc hiện, khớp với giọng có sẵn
const cut={done:false,line:true,a:LINE_LEN,k:0,scale:1,shi:0,said:0,flare:false,fist:false,src:null};
export const JP='900 $px "Hiragino Mincho ProN","Yu Mincho","Noto Serif JP","Noto Serif CJK JP","MS PMincho",serif';
function drawLine(){ // màn hình ngang: hai cột dọc hai bên mắt (đọc từ phải sang); màn hình dọc: hai hàng dưới khung
  if(!cut.line||fin.t>=cut.a)return;const W=view.W,H=view.H,bh=2*Math.min(H*.37,W*.44),cy=H*.48,asp=W/bh,wide=asp>1.65,step=Math.floor(fin.t*15);
  const side=(asp/2-.64)*bh,size=wide?Math.min(bh*.158,side*.74):Math.min(W*.165,(H-cy-bh/2)/2.9);
  LINE.forEach(([ch,at],i)=>{
    const e=fin.t-at*cut.scale;if(e<0)return;const r=i%5,col=i<5?0:1,big=ch==='死';let x,y;
    if(wide){x=W/2+(col?-1:1)*(.64*bh+side/2);y=cy+(r-2)*size*1.09-(x-W/2)*.055}else{x=W/2+(r-2)*size*1.09;y=cy+bh/2+size*(.95+col*1.18)}
    const n=k=>{const v=Math.sin((step*3+i*7+k)*127.1)*43758.5;return v-Math.floor(v)-.5},j=size*(.025+.22*cut.k),s=(e<.10?2.6-1.6*(e/.10):1)*(big?1.22+.35*cut.k:1);
    fx.setTransform(view.dpr,0,0,view.dpr,0,0);fx.translate(x+n(1)*j,y+n(2)*j);fx.rotate(n(3)*.03);fx.scale(s,s);
    fx.globalAlpha=Math.min(1,e/.05);fx.font=JP.replace('$',size);if('letterSpacing'in fx)fx.letterSpacing='0px';fx.textAlign='center';fx.textBaseline='middle';fx.lineJoin='round';
    fx.strokeStyle='#07010a';fx.lineWidth=size*.20;fx.strokeText(ch,0,0);
    if(big){fx.strokeStyle='#fff';fx.lineWidth=size*.07;fx.strokeText(ch,0,0)}fx.fillStyle=big?'#e8142b':'#fff';fx.fillText(ch,0,0);
  });
  fx.globalAlpha=1;
}
function drawFist(t){
  const W=glc.width,H=glc.height,bh=2*Math.min(H*.37,W*.44),asp=W/bh,sd=Math.floor(fin.t*15),j=k=>{const v=Math.sin((sd+k)*127.1)*43758.5453;return v-Math.floor(v)-.5};
  const ease=(a,b)=>{const x=clamp((t-a)/(b-a),0,1);return x*x*(3-2*x)},ru=clamp((t-.60)/.32,0,1),fit=Math.max(1,1.30/asp);
  // khoảng cách từ mắt tới mặt nắm đấm: lao tới, ghìm lại, rồi đâm thẳng vào ống kính
  const dist=lerp((1.62-1.05*(1-Math.pow(1-clamp(t/.16,0,1),3))-.06*ease(.16,.42)+.13*ease(.42,.60))*fit,.075,ru*ru*ru),tan=.66,sh=.012+.022*t;
  const R=m3m(rotAxis([0,0,1],-.30+.10*ru+j(1)*.03),m3m(rotAxis([1,0,0],.20-.12*ru),rotAxis([0,1,0],-.34+.22*ru)));
  const c=m3v(R,[.0,-.045,.30]),o=[-c[0]+lerp(-.18,-.05,ru)+j(2)*sh,-c[1]+j(3)*sh,-c[2]-dist]; // tâm mặt đấm nằm giữa khung
  const M=mat(R.slice(0,3),R.slice(3,6),R.slice(6,9),o),n=.02,f=6,P=new Float32Array(16),kx=bh/W/tan,ky=bh/H/tan;
  P[0]=kx;P[5]=ky;P[9]=-(2*.52-1);P[10]=(f+n)/(n-f);P[11]=-1;P[14]=2*f*n/(n-f);
  const u=fistP.u;gl.useProgram(fistP.p);gl.enable(gl.DEPTH_TEST);gl.clear(gl.DEPTH_BUFFER_BIT);
  gl.uniformMatrix4fv(u.uVP,false,m4m(P,M));gl.uniform3fv(u.uEye,m3tv(R,mul(o,-1)));gl.uniform2f(u.uRes,W,H);gl.uniform2f(u.uBand,H*.52,bh/2);gl.uniform1f(u.uT,fin.t);gl.uniform1f(u.uA,cut.a);
  gl.uniform1i(u.uHull,1);draw(fistMesh);gl.uniform1i(u.uHull,0);draw(fistMesh);
}
function cutSound(){if(live())burst('bandpass',500,4200,1,.55,.03,.12)} // xé khung
export function flareSound(){if(!live())return;tone('sine',2350,2330,.004,.20,.42);tone('sine',3530,3500,.004,.12,.34)} // mắt loé
function fistSound(){ // gầm dâng lên rồi tắt hẳn ngay trước cú đấm
  if(!live())return;const B=CUT_B;burst('lowpass',900,120,.7,1,.002,.25);tone('sawtooth',48,150,B*.82,.30,.05);burst('lowpass',160,3800,1.1,.95,B*.86,.05);burst('bandpass',700,5200,1.4,.35,B*.88,.04);
}
addFinisher({id:'punch',name:'Punch Seriously',hud:false,options:'lineOpts',
  start(){
    const line=cut.line=opts.line,v=line&&opts.sound&&voice.buf;cut.a=!line?CUT_A:v?LINE_LEN:2.3;cut.scale=cut.a/LINE_LEN;cut.shi=line?LINE[5][1]*cut.scale:Infinity;
    Object.assign(cut,{k:0,said:0,flare:false,fist:false,src:null,done:false});SP.t0=-1;fin.hold=true;finalPunch();game.slow=.10;cutSound();if(v)cut.src=playVoice();
  },
  skip(){const g=spT();if(g>=SP.OFF+.06&&g<SP.BOOM-.10){fin.t+=SP.BOOM-.10-g;return} // bao đang bay: tua tới lúc nổ
    if(g<0&&fin.t<cut.a+CUT_B-.26){cut.a=fin.t-CUT_B+.26;cut.flare=cut.fist=true}if(cut.src)cut.src.fade()},
  step(){
    const t=fin.t;cut.k=t>=cut.shi&&t<cut.a?Math.exp(-(t-cut.shi)*5.5):0;
    if(!cut.said&&t>=cut.shi){cut.said=1;if(navigator.vibrate&&document.body.dataset.input==='touch')navigator.vibrate(70)}
    if(!cut.flare&&t>=cut.a-.28){cut.flare=true;flareSound()}
    if(!cut.fist&&t>=cut.a){cut.fist=true;fistSound();if(cut.src)cut.src.fade(.5)}
    if(!cut.done&&t>=cut.a+CUT_B){cut.done=true;game.flash=1;fin.hold=false}
    spStep();
  },
  struck:spStruck,pose:spPose,cam:spCam,drawBack:spSky,drawMid(){spPass(1)},
  drawFront(){
    if(spT()>=0)spPass(2);if(cut.done)return;
    overlay(()=>{const u=cutP.u;gl.useProgram(cutP.p);gl.uniform2f(u.uRes,glc.width,glc.height);gl.uniform2f(u.uBand,glc.height*.52,Math.min(glc.height*.37,glc.width*.44));gl.uniform1f(u.uT,fin.t);gl.uniform1f(u.uA,cut.a);gl.uniform1f(u.uK,cut.k)});
    if(fin.t>=cut.a)drawFist((fin.t-cut.a)/CUT_B);
  },
  draw2D(){if(cut.done)spDraw2D();else drawLine()},
  progs:[cutP,fistP,spSkyP,spP],
  warm(){const a=keep(cut,'a','done'),b=keep(SP,'t0');cut.a=2;cut.done=false;fin.t=2.1;SP.t0=.3;return()=>{a();b()}} // vừa đang có nắm đấm lao tới, vừa đang nổ: đủ mọi shader
});

