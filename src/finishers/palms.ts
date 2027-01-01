/* ───── Sixty-Four Strikes: hai tay trần vào thế, trận bát quái sáng xanh lục hiện ra dưới sàn, 64 đòn trái phải luân phiên càng lúc càng nhanh, lúc chưởng lúc điểm chỉ, đòn cuối là một chưởng đẩy thẳng: sóng xung kích quét ngang màn hình, bao đứt xích bay tít ra xa rồi nổ giữa không trung ─────
   Hai kỹ thuật xen nhau không theo quy luật: chưởng (bàn tay mở, toé rộng, vệt dày) và điểm chỉ (ngón trỏ và ngón giữa duỗi thẳng, hai ngón kia cuộn lại, tia mảnh và sắc). Không có nắm đấm nào.
   Chỗ trúng nổ ra vành gai mực và hạt văng giống Wind (Spirit Weaving), chỉ thay màu; điểm chỉ thì vành nhỏ hơn chưởng và có thêm mũi kim
   64 chưởng ứng với 64 quẻ: mỗi chưởng thắp một quẻ ở vành ngoài, đủ tám chưởng thì sáng thêm một quẻ đơn. Chỉ có đúng hai tay, vệt sáng theo tay là dải năng lượng chứ không phải tay nhân bản */
// @ts-nocheck
import {REDUCED,clamp,lerp,rnd} from '../core/base.ts';
import {opts} from '../ui/actions.ts';
import {baker,later} from '../engine/bake.ts';
import {add,cross,dot,m3m,m3v,mix3,mul,norm,rotAxis,sub} from '../core/math.ts';
import {BG_VS,BR,NOISE,aniso,bgVAO,gl,glc,program} from '../engine/webgl.ts';
import {fx,project,pxPerUnit,view} from '../engine/view.ts';
import {bag,surface} from '../target/bag.ts';
import {CUFF_MID,bareArm,drawHand,handAt,makeHand} from '../stances/barehand.ts';
import {bez,clonePose,gloveScale,hands,idlePose,pushBag} from '../stances/hands.ts';
import {WV_VS} from '../stances/weaving/weaving.ts';
import {countHit,game,knockOut,quake} from '../scenes/game.ts';
import {burstNo,spawnFx,stars} from '../engine/fx.ts';
import {KIT_SR,PACK,ac,boom,burst,chainSound,cueSound,decay,filt,finish,firstMix,hall,hitSound,hits,isFirst,laterSounds,live,master,mixIn,noiseArr,pitch,room,takes,tapSound,tone} from '../engine/audio.ts';
import {flutter,hump,swell,wsAir,wsLen,wsMix} from '../stances/weaving/sound.ts';
import {gloveMat} from '../engine/render.ts';
import {addFinisher,ease,endFinisher,fin,freeHands,keep,overlay,takeHands} from './finisher.ts';
import {JP} from './punch/punch.ts';
import {rushSpot} from './rush.ts';
const PM={FORM:.40,FIRST:1.18,N:63,F:-1.52,Y:.10,at:[],n:0,ev:0,tap:0,hit:false,boom:false,hits:[],marks:[],flash:[],streak:[],pops:[],mote:[],debris:[],cues:[],hand:[],tex:null,kiss:null,spot:null,from:null,ring:0,pop:0,last:-9,wave:-9}; // giây: trận hiện, chưởng đầu; N: số chưởng dồn trước chưởng cuối; F: độ cao mặt sàn; Y: chỗ chưởng cuối
for(let i=0,t=PM.FIRST;i<PM.N;i++){PM.at.push(t);t+=.024+.128*Math.pow(1-Math.min(1,i/61),2.4)} // khoảng cách giữa hai đòn: từ 0,15 giây rút dần còn 0,02
PM.LAST=PM.at[PM.N-1];PM.GO=PM.LAST+.62;PM.HIT=PM.GO+.09;PM.OFF=PM.HIT+.13;PM.BOOM=PM.OFF+.92;PM.OUT=1.05; // đòn dồn cuối, đẩy chưởng kết, chạm bao, bao đứt xích bay đi, nổ trên không, tan
const PM_FAR=[.55,2.55,-15.5]; // chỗ bao nổ
const PM_CALL=[[2,'二掌'],[4,'四掌'],[8,'八掌'],[16,'十六掌'],[32,'三十二掌']]; // số chưởng cứ gấp đôi thì hiện một lần
const PM_GRN=[.04,.90,.27],PM_RINGS=[.05,.17,.31,.48,.70]; // chỗ để lại vòng khí trên đường bay

/* Trận bát quái vẽ sẵn bằng nét cong: vành 64 quẻ, tám quẻ đơn theo thứ tự Tiên Thiên (Càn ở trên, Khôn ở dưới), thái cực ở giữa. Kênh đỏ: nét, kênh lục: mảng dương */
function pmSeal(){
  if(PM.tex)return PM.tex;const Z=1536,cv=document.createElement('canvas');cv.width=cv.height=Z;const g=cv.getContext('2d'),T=2*Math.PI;
  g.fillStyle='#000';g.fillRect(0,0,Z,Z);g.globalCompositeOperation='lighter';g.setTransform(Z/2.1,0,0,Z/2.1,Z/2,Z/2);g.strokeStyle=g.fillStyle='#f00';g.lineCap='butt';
  const ring=(r,w)=>{g.lineWidth=w;g.beginPath();g.arc(0,0,r,0,T);g.stroke()},bar=(x0,x1,y,w)=>{g.lineWidth=w;g.beginPath();g.moveTo(x0,y);g.lineTo(x1,y);g.stroke()},turn=(a,fn)=>{g.save();g.rotate(a);fn();g.restore()};
  const oct=(r,w)=>{g.lineWidth=w;g.beginPath();for(let i=0;i<8;i++){const a=(i+.5)*T/8,k=r/Math.cos(T/16);g.lineTo(k*Math.sin(a),-k*Math.cos(a))}g.closePath();g.stroke()};
  ring(1,.014);ring(.977,.004);ring(.842,.006);ring(.815,.012);oct(.485,.009);oct(.462,.004);ring(.375,.012);ring(.402,.004);
  for(let i=0;i<64;i++)turn((i+.5)/64*T,()=>{for(let j=0;j<6;j++){const y=-(.862+.0185*j),h=.034*(.9+.02*j);if(i>>j&1)bar(-h,h,y,.0095);else{bar(-h,-.007,y,.0095);bar(.007,h,y,.0095)}}});
  const G=[[7,'乾'],[6,'巽'],[2,'坎'],[4,'艮'],[0,'坤'],[1,'震'],[5,'離'],[3,'兌']]; // bit 0 là hào dưới cùng, nằm gần tâm nhất
  g.textAlign='center';g.textBaseline='middle';g.font=JP.replace('$px','.088px');
  G.forEach(([b,s],i)=>{turn(i*T/8,()=>{for(let j=0;j<3;j++){const y=-(.535+.060*j);if(b>>j&1)bar(-.145,.145,y,.034);else{bar(-.145,-.026,y,.034);bar(.026,.145,y,.034)}}
    g.save();g.translate(0,-.748);g.scale(.01,.01);g.font=JP.replace('$px','9.2px');g.fillText(s,0,0);g.restore()});turn((i+.5)*T/8,()=>{g.lineWidth=.004;g.beginPath();g.moveTo(0,-.530);g.lineTo(0,-.812);g.stroke()})});
  const R=.345;g.lineWidth=.007;g.beginPath();g.arc(0,0,R,0,T);g.stroke();
  const half=()=>{g.beginPath();g.arc(0,0,R,-T/4,T/4);g.arc(0,R/2,R/2,T/4,-T/4,true);g.arc(0,-R/2,R/2,T/4,-T/4);g.closePath()};
  g.fillStyle='#0f0';half();g.fill();g.beginPath();g.arc(0,R/2,R*.15,0,T);g.fill();g.globalCompositeOperation='source-over';g.fillStyle='#000';g.beginPath();g.arc(0,-R/2,R*.15,0,T);g.fill();
  g.globalCompositeOperation='lighter';g.strokeStyle='#f00';half();g.stroke();for(const y of[-R/2,R/2]){g.beginPath();g.arc(0,y,R*.15,0,T);g.stroke()}
  const t=PM.tex=gl.createTexture();gl.activeTexture(gl.TEXTURE2);gl.bindTexture(gl.TEXTURE_2D,t);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,cv);gl.generateMipmap(gl.TEXTURE_2D);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);
  for(const k of[gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,k,gl.CLAMP_TO_EDGE);if(aniso)gl.texParameterf(gl.TEXTURE_2D,aniso.TEXTURE_MAX_ANISOTROPY_EXT,8);gl.activeTexture(gl.TEXTURE0);return t;
}

const PM_FS=`#version 300 es
precision highp float; out vec4 o; uniform vec2 uRes; uniform vec3 uCam,uR[3],uH[8]; uniform vec4 uS,uG,uN,uW; uniform vec2 uHS; uniform sampler2D uTex; uniform float uT,uIm; uniform highp int uPass;
// uR: tia nhìn của mỗi điểm ảnh (theo x, theo y, gốc); uH: bốn điểm mỗi tay từ đầu ngón tới khuỷu và bán kính (pixel); uHS: khí quanh từng tay mạnh cỡ nào
// uS: nền tối, còn lại, cường độ, đã đánh bao nhiêu chưởng; uG: trận hiện tới đâu, góc xoay, bán kính trận, sóng lan trên sàn; uN: giây từ chưởng vừa rồi, trận đã khai mấy phần, giây từ lần gấp đôi, đang dồn lực
// uW: chỗ chưởng cuối (pixel), giây từ lúc chạm, giây từ lúc nổ; uIm: khung hình mực
${NOISE}
const vec3 DRK=vec3(.0,.17,.075),GRN=vec3(.04,.90,.27),LIT=vec3(.68,1.,.66); const float TAU=6.2831853;
mat2 rot(float a){float c=cos(a),s=sin(a);return mat2(c,s,-s,c);}
void put(inout vec4 a,vec3 c,float m){ a=vec4(mix(a.rgb,c,m),max(a.a,m)); }
vec4 seal(vec2 p,vec2 dx,vec2 dy){ // ánh sáng của trận tại điểm p (bán kính trận là 1); w: có nét hay không. Ba vành xoay ngược chiều nhau
  float r=length(p); if(r>1.045)return vec4(0); mat2 m=rot(r>.829?uG.y:r>.43?-uG.y*.75:uG.y*2.6); vec2 q=m*p,uv=q/2.1+.5; vec2 t=textureGrad(uTex,uv,m*dx/2.1,m*dy/2.1).rg; float h=textureLod(uTex,uv,4.6).r,b,an=fract(atan(q.x,-q.y)/TAU+1.);
  if(r>.829){ float i=floor(an*64.); b=mix(.34,1.25,step(i+.5,uS.w))+2.6*exp(-uN.x*11.)*step(abs(i+.5-uS.w+.5),.6); }
  else if(r>.43){ float i=floor(fract(an+.0625)*8.); b=smoothstep(i*.11,i*.11+.14,uN.y)*mix(.72,1.55,step((i+1.)*8.-.5,uS.w))+1.8*exp(-pow((uN.y-i*.11-.12)*9.,2.)); }
  else b=.95*smoothstep(.0,.25,uN.y);
  b*=1.+.5*exp(-uN.z*5.)+.6*uN.w; float E=uS.z;
  vec3 c=GRN*(t.r*b*(.95+.35*E)+h*b*(.45+.85*E)+t.g*(.20+.34*E)*b)+LIT*t.r*max(b*(.8+.5*E)-.75,0.)*.6; float z=max(c.g,1.); c=mix(c/z,vec3(.90,1.,.91),min((z-1.)*.42,.85)); // quá sáng thì ngả trắng, không ngả xanh ngọc
  return vec4(c,max(t.r,t.g*.6)*min(b,1.));
}
vec3 cel(float v){ vec3 c=mix(DRK,GRN,smoothstep(.20,.27,v)); c=mix(c,LIT,smoothstep(.50,.57,v)); return mix(c,vec3(1.),smoothstep(.76,.83,v)); }
void shock(inout vec4 r,vec2 q,float R,float w,float sd,float a){ // vành sóng: viền sẫm, thân xanh, mép trước trắng, có gai
  float l=length(q),an=atan(q.y,q.x),z=vn(vec2(cos(an),sin(an))*5.+sd)-.5,k=vn(vec2(cos(an),sin(an))*17.+sd*3.)-.5,O=R*(1.+.07*z),v=(l-(O-w*(1.+1.1*k+z)))/max(w*(1.+1.1*k+z),1.); if(w<.5)return;
  float m=smoothstep(.0,.05,v)*(1.-smoothstep(.97,1.,v))*a; r.rgb+=(1.-r.a)*GRN*.55*a*exp(-abs(l-O)/(w*1.6)); put(r,cel(v*.95),m);
}
float chain(vec2 P,int k,out float R){ // khoảng cách tới cánh tay (đầu ngón, lòng tay, cổ tay, khuỷu)
  float d=1e9; R=1.; for(int i=k;i<k+3;i++){ vec2 b=uH[i+1].xy-uH[i].xy,q=P-uH[i].xy; float t=clamp(dot(q,b)/max(dot(b,b),1.),0.,1.),w=mix(uH[i].z,uH[i+1].z,t),e=length(q-b*t)-w; if(e<d){d=e;R=w;} } return d;
}
void main(){
  vec2 P=gl_FragCoord.xy; float S=min(uRes.x,uRes.y),E=uS.z; vec4 r=vec4(0);
  if(uPass==0){ // đêm xanh lục, sàn tối, trận bát quái, màn sáng dựng lên từ vành trận, đốm sáng bay lên
    vec2 n=P/uRes*2.-1.,p=(P-uW.xy)/S; vec3 d=uR[0]*n.x+uR[1]*n.y+uR[2]; float l=length(p),form=uG.x;
    vec3 c=mix(vec3(.012,.062,.046),vec3(.003,.014,.016),smoothstep(.0,.95,l))+vec3(.0,.060,.030)*smoothstep(.45,.9,fb(p*2.2+vec2(uT*.10,-uT*.22)))*(.5+E);
    float k=(${PM.F}-uCam.y)/min(d.y,-.0015); vec2 w=uCam.xz+d.xz*k,s=w/uG.z,dx=dFdx(s),dy=dFdy(s); float fl=smoothstep(.0,-.02,d.y),D=length(w),sr=length(s);
    c=mix(c,vec3(.004,.022,.017)+vec3(.0,.085,.040)*exp(-D*.42)*form*(.6+E),fl*exp(-max(D-3.,0.)*.16));
    if(d.y<0.&&k<40.){
      float edge=form*1.16,rev=1.-smoothstep(edge-.10,edge,sr); c*=1.-.45*rev*step(sr,1.02); c*=1.-.45*exp(-D*D*3.2)*rev; vec4 z=seal(s,dx,dy); c+=z.rgb*rev;
      float f=(sr-edge)/.05; c+=mix(GRN,LIT,.6)*exp(-f*f)*1.5*step(form,.999)*step(.001,form); // mép sáng quét ra lúc trận hiện
      float wv=exp(-pow((sr-uN.z*3.4)/.085,2.))*exp(-uN.z*3.2); c+=mix(GRN,LIT,.4)*wv*1.2; // mỗi lần gấp đôi một vòng sóng nhỏ
      if(uG.w>0.){ float a=uG.w,y=(sr-a*3.8)/(.10+.25*a); c+=mix(GRN,vec3(1.),exp(-y*y*4.))*exp(-y*y)*exp(-a*2.6)*2.6; } // sóng nổ quét trên sàn
    }
    { float a=dot(d.xz,d.xz),b=dot(uCam.xz,d.xz),q=b*b-a*(dot(uCam.xz,uCam.xz)-uG.z*uG.z); // màn sáng: vách sau của ống trụ dựng trên vành trận
      if(q>0.){ float t=(-b+sqrt(q))/a; vec3 h=uCam+d*t; float y=h.y-(${PM.F}),an=atan(h.x,-h.z)/TAU+uG.y/TAU,st=vn(vec2(an*150.,uT*1.3))*.55+vn(vec2(an*46.,uT*.8+9.))*.6; if(y>0.&&t>0.)c+=GRN*pow(st,2.2)*exp(-y*(3.1-1.7*min(E,1.2)))*(.30+.95*E)*smoothstep(.7,1.,form); } }
    for(int i=0;i<2;i++){ float f=float(i); vec2 g=vec2(p.x*(8.+5.*f)+f*3.,p.y*(8.+5.*f)-uT*(1.6+1.3*f)*(1.+E)),j=floor(g); float h=h2(j+f*17.),z=length((fract(g)-.5-.3*(vec2(h2(j+3.),h2(j+7.))-.5))*vec2(1.,.45)); c+=mix(GRN,LIT,fract(h*91.))*step(.84-.10*E,h)*smoothstep(.09*fract(h*37.)+.03,.0,z)*form*(.35+.6*E); }
    float bk=(atan(p.y,p.x)/TAU+.5)*96.,j=floor(bk),sd=floor(uT*22.),fly=uW.z<0.?0.:smoothstep(.10,.20,uW.z)*(uW.w<0.?1.:exp(-uW.w*7.)),r0=(.40+.45*h1(j+sd*1.3))*(1.-.72*fly); // vệt tốc độ dày dần theo loạt chưởng
    c=mix(c,mix(GRN,LIT,step(.65,h1(j+3.))),step(1.-.42*clamp(E*1.2-.35,0.,1.)-.34*fly,h1(j+sd*2.1))*smoothstep(r0,r0+.45,l)*(1.-smoothstep(.10,.40,abs(fract(bk)-.5)))*(.60+.35*fly)*(1.-uN.w)*(1.-fl*.65));
    c*=1.-.45*uN.w*smoothstep(.1,.9,l);
    { float z=max(c.g,1.); c=mix(c/z,vec3(.90,1.,.91),min((z-1.)*.42,.85)); } r=vec4(c,1.);
    if(uW.w>=0.){ float z=exp(-uW.w*4.2); r.rgb+=GRN*z*(.20+1.1*exp(-l*2.4)); r.rgb=mix(r.rgb,LIT,z*.35*exp(-l*1.6)); } // bầu trời sáng rực theo vụ nổ
    if(uIm>.5){ float t=abs(fract(bk)-.5)*2.,r1=.15+.62*pow(h1(j+sd*2.3),1.5),q=smoothstep(.0,.04,l-r1-.25*t); r=vec4(uIm>1.5?mix(vec3(.0,.10,.05),LIT,q):mix(vec3(1.),vec3(.0,.09,.05),q),1.); }
    r*=uS.x*uS.y;
  }else if(uPass==1){ // giữa bao và tay: ấn bát quái dập lên bao, sóng nổ, rồi khí xanh bọc quanh bàn tay và cẳng tay
    float g=uW.z,b=uW.w; vec2 q=P-uW.xy;
    if(g>=0.){
      if(g<.60){ float R=S*(.18+.36*(1.-exp(-g*9.))+1.9*g*g); vec2 s=q/R*vec2(1.,-1.); vec4 z=seal(s,vec2(1./R,0.),vec2(0.,-1./R)); float a=(1.-smoothstep(.14,.44,g))*(1.-exp(-g*40.)); r.rgb+=z.rgb*a; r.a=max(r.a,z.a*a*.3); }
      float l=length(q)/S,R=.10+2.9*(1.-exp(-g*4.2)),t=abs(l-R)/(.020*exp(-g*2.)+.002); // sóng xung kích: vành dày cuộn sóng, vành thứ hai đuổi theo, dẫn đầu là một vòng mảnh trắng quét hết màn hình
      shock(r,q,S*(.10+1.85*(1.-exp(-g*3.4))),S*.20*exp(-g*2.3),floor(uT*16.),1.-smoothstep(.46,.74,g)); if(g>.08)shock(r,q,S*(.05+1.45*(1.-exp(-(g-.08)*3.4))),S*.11*exp(-g*2.6),floor(uT*16.)+5.,1.-smoothstep(.46,.74,g));
      r.rgb+=GRN*1.1*exp(-g*7.)*exp(-l*1.6); put(r,LIT,(1.-smoothstep(1.,1.6,t))*(1.-smoothstep(.30,.60,g))); put(r,vec3(1.),(1.-smoothstep(.4,.7,t))*(1.-smoothstep(.30,.60,g)));
    }
    if(b>=0.){ // nổ trên không: quả cầu khí đặc ruột bung ra ở chỗ bao vừa bay tới, rồi mới tới hai vành sóng
      float B=min(b/.72,1.),l=length(q),R=S*(.05+.36*(1.-pow(1.-B,4.))),st=floor(uT*15.); vec2 d=q/max(l,.001); float x=l/(R*(.66+.36*vn(d*2.8+st*1.7)+.28*vn(d*7.+st*3.1))),h=fb(q/S*8.+vec2(3.,-uT*1.5))-(B-.34)*1.25;
      r.rgb+=GRN*1.2*(1.-B)*exp(-l/S*3.); put(r,mix(DRK,cel(1.18-max(x,x*.55+B*.75)),smoothstep(.02,.05,h)),(1.-smoothstep(1.02,1.07,x))*smoothstep(-.03,.0,h));
      shock(r,q,S*(.12+2.1*(1.-exp(-b*3.6))),S*.20*exp(-b*2.6),floor(uT*16.)+7.,1.-smoothstep(.36,.60,b)); shock(r,q,S*(.04+1.35*(1.-exp(-max(b-.07,0.)*3.6))),S*.10*exp(-b*3.)*step(.07,b),floor(uT*16.)+3.,1.-smoothstep(.36,.60,b)); }
    if(uN.w>0.){ vec2 q=P-mix(uH[5].xy,uH[4].xy,.42),a=abs(q); float w=uN.w,l=length(q)/S,A=S*.40*w*(1.+.10*sin(uT*61.)),n=9.; if(a.x<A)n=a.y/(S*.020*w*(1.-a.x/A)+.4); if(a.y<A*1.2)n=min(n,a.x/(S*.020*w*(1.-a.y/(A*1.2))+.4)); // sao sáng phía trước lòng bàn tay lúc dồn lực, tia ló ra quanh bàn tay
      r.rgb+=GRN*w*.9*exp(-l*6.); put(r,GRN,1.-smoothstep(1.5,1.9,n)); put(r,LIT,1.-smoothstep(.95,1.25,n)); put(r,vec3(1.),1.-smoothstep(.55,.75,n)); }
    for(int i=0;i<2;i++){ float A=i==0?uHS.x:uHS.y; if(A<.02)continue; int k=i*4; float R=uH[k+1].z,Q; if(chain(P,k,Q)>R*7.)continue;
      vec2 e=vec2(P.x,P.y-uT*S*1.15); float n1=vn(e*vec2(1.,.62)/(R*.80)+float(i)*9.),n2=vn(e*vec2(1.,.55)/(R*.34)+float(i)*5.),lick=n1*.68+n2*.32; float d=chain(P-vec2((n1-.5)*R*.5,lick*R*(.45+.55*A)),k,Q),th=R*(.30+.42*A)*(.30+1.05*lick),v=1.-d/max(th,1.);
      r.rgb+=(1.-r.a)*GRN*.60*min(A,1.3)*exp(-max(d,0.)/(R*(.9+.5*A))); if(v>0.)put(r,mix(cel(min(v,1.)*.80),GRN*.66,smoothstep(.90,.99,v)),smoothstep(.0,.07,v)*min(A*1.5,1.)); }
    r*=uS.y;
  }else{ // trên cùng: ánh sáng quanh tay và loé lúc nổ
    for(int i=0;i<2;i++){ float A=i==0?uHS.x:uHS.y; if(A<.02)continue; int k=i*4; float R; float d=chain(P,k,R); if(d>R*2.)continue; r.rgb+=(1.-r.a)*GRN*.16*min(A,1.4)*exp(-max(d,0.)/(R*.8)); }
    if(uN.w>0.){ float l=length(P-uH[5].xy)/S; r.rgb+=GRN*uN.w*.50*exp(-l*5.5); }
    if(uW.w>=0.){ float l=length(P-uW.xy)/S,f=exp(-uW.w*9.); r.rgb+=mix(GRN,vec3(1.),.45)*f*(.35+.9*exp(-l*2.6)); r.a=max(r.a,f*.55*exp(-l*2.)); }
    r*=uS.y;
  }
  o=r;
}`;
const pmP=program(BG_VS,PM_FS);
const PM_SPOT_FS=`#version 300 es
precision highp float; in vec2 vQ,vC; out vec4 o; uniform highp int uK; uniform float uT,uP,uS,uI; // uK: 1 huyệt còn sáng trên bao, 2 điểm chỉ trúng: mũi kim dọc theo hướng đâm, 3 vòng khí trên đường bao bay; uP: tiến độ, uS: hạt ngẫu nhiên, uI: cường độ
${NOISE}
const vec3 DRK=vec3(.0,.17,.075),GRN=vec3(.04,.90,.27),LIT=vec3(.68,1.,.66);
void put(inout vec4 a,vec3 c,float m){ a=vec4(mix(a.rgb,c,m),max(a.a,m)); }
void main(){
  vec2 q=vQ; float l=length(q),an=atan(q.y,q.x)/6.2831853+.5,e=1.-pow(1.-uP,3.),f=1.-uP; vec4 r=vec4(0);
  if(uK==2){
    float L=.40+1.05*e,g=f*f,a=abs(q.x),b=abs(q.y),n=9.; if(a<L)n=min(n,b/((.060*g+.003)*(1.-a/L)+.0004)); if(b<L*.34)n=min(n,a/((.046*g+.003)*(1.-b/(L*.34))+.0004)); // một nét rất dài dọc hướng đâm, một nét ngắn cắt ngang
    for(int i=0;i<4;i++){ float z=(float(i)-1.5)*.17+(h1(float(i)+uS)-.5)*.10; vec2 v=vec2(cos(z),sin(z)); float s=dot(q,v),h=abs(dot(q,vec2(-v.y,v.x))),s0=.10+.55*e,s1=s0+.42*f*(.5+h1(float(i)*3.+uS)); if(s>s0&&s<s1)n=min(n,h/(.018*f*(1.-(s-s0)/(s1-s0))+.0004)); } // tia mảnh phụt ra phía sau chỗ đâm
    r.rgb+=GRN*(.95*f*exp(-l*6.)+.55*f*exp(-b*16.-a*1.6))*(1.-smoothstep(1.1,1.5,l)); put(r,DRK,1.-smoothstep(1.7,2.1,n)); put(r,GRN,1.-smoothstep(1.2,1.5,n)); put(r,LIT,1.-smoothstep(.75,1.,n)); put(r,vec3(1.),1.-smoothstep(.42,.6,n));
    float R=.07+.24*e,t=.020*f+.001,z=abs(l-R); put(r,LIT,(1.-smoothstep(t,t+.012,z))*f); put(r,vec3(1.),1.-smoothstep(.055*f,.075*f+.004,l));
  }else if(uK==3){ // vòng khí bao để lại trên đường bay
    float z=vn(vec2(cos(an*6.2831853),sin(an*6.2831853))*4.+uS)-.5,w=(.13*f*f+.012)*(1.+z),R=.44+.56*e,v=(l-R+w)/w,m=smoothstep(.0,.08,v)*(1.-smoothstep(.94,1.,v))*min(1.,f*2.); vec3 c=mix(DRK,GRN,smoothstep(.16,.24,v)); c=mix(c,LIT,smoothstep(.55,.63,v)); c=mix(c,vec3(1.),smoothstep(.80,.87,v));
    r.rgb+=GRN*.45*f*exp(-abs(l-R)*7.)*(1.-smoothstep(1.2,1.5,l)); put(r,c,m);
  }else{
    float p=1.+.18*sin(uT*17.+uS*6.),g=uI; r.rgb+=vec3(.03,.90,.22)*(.55+.45*g)*exp(-l*(3.6-1.2*g)/p)*(1.-smoothstep(1.,1.5,l)); put(r,GRN,(1.-smoothstep(.030,.055,abs(l-(.42+.25*g))))*(.55+.45*g)); put(r,LIT,1.-smoothstep(.20*p+.12*g,.25*p+.14*g,l)); put(r,vec3(1.),1.-smoothstep(.11*p+.12*g,.15*p+.13*g,l)); r*=min(1.,uP*8.);
  }
  o=r;
}`;
const PM_SKIN=[-.46,.04,-.10],pmSpotP=program(WV_VS,PM_SPOT_FS);
const pmRibP=program(`#version 300 es
in vec4 aC; uniform vec2 uRes; out vec2 vS; void main(){vS=aC.zw;gl_Position=vec4(aC.xy/uRes*2.-1.,0,1);}`,`#version 300 es
precision highp float; in vec2 vS; out vec4 o; uniform float uA; // vS: lệch ngang -1..1, dọc theo dải 0 (đuôi) .. 1 (đầu)
void main(){ float d=abs(vS.x),k=vS.y; vec3 c=mix(vec3(.04,.90,.27),vec3(.68,1.,.66),1.-smoothstep(.22,.42,d)); c=mix(c,vec3(1.),(1.-smoothstep(.10,.20,d))*smoothstep(.35,.9,k)); float a=(1.-smoothstep(.55,1.,d))*(.25+.75*k)*uA; o=vec4(c*a,a*.62); }`);
const pmRibVao=gl.createVertexArray(),pmRibBuf=gl.createBuffer();
gl.bindVertexArray(pmRibVao);gl.bindBuffer(gl.ARRAY_BUFFER,pmRibBuf);gl.enableVertexAttribArray(3);gl.vertexAttribPointer(3,4,gl.FLOAT,false,0,0);gl.bindVertexArray(null);

/* Hai dáng tay: chưởng là bàn tay mở, cổ tay ngửa ra sau; điểm chỉ thì cổ tay gần như thẳng. Cẳng tay liền với bàn tay nên cổ tay gập đúng khớp */
const PM_ARM=.13,PM_OPEN=[[[1,2,1],[1,2,1],[1,2,1],[2,2,1]],[[.072,-.022,-.062],[.117,-.042,.014],[.105,-.057,.106]],[-.10,0,-.17,-.14]], // chưởng: bốn ngón duỗi thẳng khép kín, đầu ngón hơi chụm cho khỏi hở, ngón cái dựng dọc mép lòng bàn tay, đầu ngón ngả vào gốc ngón trỏ
  PM_TIPS=[[[1,3,2],[1,3,2],[68,92,52],[74,94,54]],[[.082,-.016,-.055],[.104,-.098,.012],[.018,-.128,.066]],[.06,-.10,.6,.5]]; // điểm chỉ: trỏ và giữa khép sát duỗi thẳng, áp út và út cuộn hờ, ngón cái gác lên hai ngón cuộn
export const PM_SET=[[0,.42],[0,.88],[0,1.40],[.36,.62],[.70,.48],[1,.50],[1,.14]],pmMixN=(a,b,k)=>Array.isArray(a)?a.map((x,i)=>pmMixN(x,b[i],k)):lerp(a,b,k); // [0 bàn tay mở .. 1 điểm chỉ, cổ tay ngửa]: ba mức chưởng, hai dáng giữa chừng khi đổi kỹ thuật, hai mức điểm chỉ
function pmHands(k){
  const mk=i=>{if(PM.hand[i])return;const[F,T,S]=pmMixN(PM_OPEN,PM_TIPS,PM_SET[i][0]);PM.hand[i]=makeHand(F,T,PM_SET[i][0],S,[PM_SET[i][1],PM_ARM])};
  if(k!=null)return mk(k);PM_SET.forEach((_,i)=>mk(i));
}
PM_SET.forEach((_,i)=>later('palms',()=>{pmHands(i)},3));later('palms',()=>{pmSeal()});

/* Máy quay chỉ cúi nhìn trận rồi chúi theo đòn, vẫn là mắt người chơi. Hai tay đặt theo máy quay này nên đi cùng đầu */
function pmCam(t){
  const K=[[0,0,5,0]],go=(a,b,...to)=>{const e=ease(t,a,b),p=K[0];K[0]=p.map((v,i)=>lerp(v,to[i],e))};
  if(REDUCED)go(.10,.60,0,.62,4.6,.15);else{go(.08,.56,0,1.02,4.80,.300);go(PM.FIRST-.36,PM.FIRST+.08,0,.74,4.50,.180);go(PM.FIRST,PM.LAST,0,.70,4.16,.172);go(PM.LAST,PM.GO-.10,0,.66,4.66,.165);go(PM.GO-.02,PM.HIT+.02,0,.58,3.92,.140)}
  go(PM.OFF-.02,PM.OFF+.42,0,.66,4.40,-.045);go(PM.BOOM+.50,PM.BOOM+PM.OUT,0,0,5,0); // ngẩng lên nhìn theo bao, rồi trở về
  const[x,y,z,q]=K[0],c=Math.cos(q),s=Math.sin(q);return{p:[x,y,z],q,X:[1,0,0],U:[0,c,-s],B:[0,s,c]};
}
const pmTurn=(C,v)=>add(add(mul(C.X,v[0]),mul(C.U,v[1])),mul(C.B,v[2])),pmMix=(A,B,e)=>({pos:mix3(A.pos,B.pos,e),a:norm(mix3(A.a,B.a,e)),g:norm(mix3(A.g,B.g,e)),th:lerp(A.th,B.th,e),m:lerp(A.m,B.m,e)});
/* Tư thế một tay: pos lòng bàn tay, a hướng từ cổ tay về khuỷu, g phía mu của cẳng tay, th cổ tay ngửa bao nhiêu, m từ bàn tay mở (0) tới điểm chỉ (1) */
function pmPoseAt(C,s,xf,xm,yf,z,a,g,th,m=0){const hh=view.tan*z,hw=hh*view.aR;return{pos:add(C.p,pmTurn(C,[s*Math.min(xm,hw*xf),yf*hh,-z])),a:norm(pmTurn(C,[s*a[0],a[1],a[2]])),g:norm(pmTurn(C,[s*g[0],g[1],g[2]])),th,m}}
const pmScale=z=>lerp(1.24,1.0,clamp((z-.5)/2,0,1));
function pmFrame(p){ // từ hướng cẳng tay suy ra hướng ngón và mu bàn tay, theo lưới có dáng gần nhất
  const i=p.m<.18?(p.th<.65?0:p.th<1.14?1:2):p.m<.53?3:p.m<.85?4:p.th>.32?5:6,b=PM_SET[i][1],c=Math.cos(b),n=Math.sin(b),e=norm(sub(p.g,mul(p.a,dot(p.g,p.a))));return{i,f:add(mul(p.a,-c),mul(e,n)),u:add(mul(p.a,n),mul(e,c))};
}
function pmTouch(C,s,ang,y,tau,sink=0){ // lòng bàn tay áp vào bao, cẳng tay thẳng về phía vai
  const P=surface(ang,y),N=m3v(bag.T,[Math.sin(ang),0,Math.cos(ang)]),S=add(C.p,pmTurn(C,[s*.52,-1.30,-.35])),p={pos:P,a:norm(add(norm(sub(S,P)),mul(N,Math.min(.6,Math.abs(ang))))),g:[s*Math.sin(tau),Math.cos(tau),.05],th:1.40,m:0},{f,u}=pmFrame(p),z=pmScale(P[2]); // đánh bên hông thì cẳng tay đi từ ngoài vào cho lòng tay áp đúng mặt cong
  p.pos=add(P,add(mul(u,.062*z-sink),mul(N,Math.max(0,-dot(f,N))*.33*z)));return p; // ngón tay nghiêng về phía bao thì lùi tay ra, không cho ngón chui vào bao
}
const PM_TIP=[.053,.004,.403]; // chỗ giữa hai đầu ngón của dáng điểm chỉ
function pmPoke(C,s,ang,y,tau,yaw,sink=.02){ // hai đầu ngón chạm bao. Cẳng tay đi chéo từ ngoài vào, ngón cái hướng lên, nên mắt thấy hai ngón duỗi xếp trên dưới và hai ngón kia cuộn lại
  const P=surface(ang,y),p={pos:P,a:norm(pmTurn(C,[s*yaw,-.16-.26*y,.85])),g:pmTurn(C,[s*Math.sin(tau),Math.cos(tau),.12]),th:.14,m:1},{f,u}=pmFrame(p),z=pmScale(P[2]),x=mul(cross(u,f),s);
  p.pos=add(P,add(mul(add(add(mul(x,PM_TIP[0]),mul(u,PM_TIP[1])),mul(f,PM_TIP[2])),-z),mul(f,sink)));return p;
}
const pmReach=(C,h)=>h.tip?pmPoke(C,h.s,h.ang,h.y,h.tau,h.yaw):pmTouch(C,h.s,h.ang,h.y,h.tau);
function pmHand(s,t){ // tay trái s=-1, tay phải s=1. Chỉ phụ thuộc t nên lùi t lại là ra đường tay vừa đi qua, dùng để vẽ vệt
  const C=pmCam(t),r=s>0,ready=r?pmPoseAt(C,s,.50,.38,-.52,2.02,[.42,-.72,.55],[.30,.50,.80],.42):pmPoseAt(C,s,.46,.36,-.26,2.50,[.34,-.78,.52],[.12,.50,.85],.84);
  if(t<PM.FIRST-.30){ // đưa lên, hai tay vẽ hai vòng cung ngược nhau rồi dừng ở thế thủ
    const e=ease(t,.34,1.0),w=2*Math.PI*e,q=.26*Math.sin(Math.PI*e);ready.pos=add(ready.pos,pmTurn(C,[s*q*Math.sin(w)*.9*clamp(view.aR/1.3,.25,1),q*(r?-Math.cos(w):Math.cos(w)),0]));ready.th=lerp(.42,ready.th,ease(t,.6,1.0));
    ready.pos=add(ready.pos,mul(C.U,-1.7*view.tan*2.2*(1-ease(t,.05,.36))));return ready}
  const cham=(k=0)=>pmPoseAt(C,s,.62,.46,-.50+k,2.02,[.30,-.62,.72],[.22,.75,.62],.62),H=PM.hits,touch=i=>pmReach(C,H[i]),guard=(m,k=0)=>pmMix(cham(k),pmPoseAt(C,s,.66,.50,-.40+k,2.06,[.50,-.50,.70],[.86,.46,.22],.50,1),m);
  const first=r?1:0;let i=first;while(i<PM.N&&PM.at[i]<=t)i+=2;const p=i-2,A=p>=first?touch(p):null; // p: chưởng vừa rồi, i: chưởng kế của tay này
  if(i<PM.N){
    const n=PM.at[i],B=touch(i),out=Math.pow(clamp((t-(n-.10))/.10,0,1),1.8);if(!A)return pmMix(pmMix(ready,guard(B.m),ease(t,n-.30,n-.10)),B,out);
    const T=n-PM.at[p],u=(t-PM.at[p])/T,h0=Math.min(.030/T,.22),so=clamp(.095/T,.32,.55),amp=clamp(T/.28,.36,1),w=u<h0?0:u<1-so?1-Math.pow(1-(u-h0)/(1-so-h0),2):1-Math.pow((u-1+so)/so,1.8);
    const q=pmMix(A,B,ease(u,h0,1-so*.45)),v=lerp(A.m,B.m,ease(u,h0+.06,1-so*.9)),m=pmMix(q,guard(v,q.pos[1]*.10),w*amp);m.m=v;m.pos=add(m.pos,mul(pmTurn(C,H[u<.5?p:i].arc),Math.sin(Math.PI*w)*Math.sqrt(amp)));return m;
  }
  const k=ease(t,PM.GO-.40,PM.GO-.05),j=(.004+.010*k)*(t<PM.GO?1:0),sh=[Math.sin(t*83+s)*j,Math.sin(t*97)*j,0]; // dồn lực thì tay run nhẹ
  const pull=r?pmPoseAt(C,s,.62,.52,-.46,1.92,[.40,-.52,.76],[.10,.80,.58],1.10):pmPoseAt(C,s,.40,.30,-.34,2.60,[.32,-.70,.64],[.10,.62,.78],.90),G=pmMix(A,pull,ease(t,PM.at[p]+.03,PM.LAST+.34));G.pos=add(G.pos,sh);
  if(t<PM.GO)return G;
  const e=Math.pow(clamp((t-PM.GO)/(PM.HIT-PM.GO),0,1),1.7),g=t-PM.HIT,down=ease(t,PM.BOOM+.30,PM.BOOM+PM.OUT-.12);let R;
  if(r){R=pmMix(G,PM.kiss||pmLast64(C),e);if(g>0&&t<PM.BOOM){const q=ease(g,.16,.62),j=.008*Math.exp(-g*3);R.pos=add(R.pos,[Math.sin(t*88)*j+.10*q,Math.sin(t*101)*j-.30*q,-.10*ease(g,.10,.20)+.42*q])}}else R=pmMix(G,pmPoseAt(C,s,.80,.66,-.86,1.95,[.36,-.60,.72],[.35,.62,.70],.42),ease(t,PM.GO-.02,PM.HIT+.10)),R.pos=add(R.pos,mul(C.U,-.55*view.tan*2*ease(t,PM.OFF,PM.OFF+.45))); // tay trái thu về hông lấy lực
  R.pos=add(R.pos,add(mul(C.U,-1.7*view.tan*2.2*down),mul(C.B,.5*down)));return R;
}
const pmLast64=C=>pmTouch(C,1,0,PM.Y,.10,.05); // đòn thứ 64: chưởng tay phải vào giữa bao
function pmFly(u){ // đường bao bay, u từ 0 tới 1: vọt đi thật nhanh, vút lên, lộn nhiều vòng về phía sau, tới đỉnh thì nổ
  const A=PM.from,e=1-Math.pow(1-u,2.1),up=Math.sin(Math.min(1,u*1.05)*Math.PI/2);return{p:[lerp(A.p[0],PM_FAR[0],e),lerp(A.p[1],PM_FAR[1],up),lerp(A.p[2],PM_FAR[2],e)],R:m3m(rotAxis(norm([1,.10,.22]),-10.5*Math.pow(u,.85)),A.R),k:2.3};
}
const pmMat=(s,p)=>{const F=pmFrame(p),h={s,squash:0,pose:{pos:p.pos,f:F.f,u:F.u}},M=gloveMat(h),k=pmScale(p.pos[2])/gloveScale(p.pos[2]);for(let i=0;i<12;i++)if(i%4<3)M[i]*=k;return{M,i:F.i,z:pmScale(p.pos[2])}};

const pmHeat=t=>.10+.90*Math.pow(clamp(PM.n/PM.N,0,1),1.25)*(t<PM.BOOM?1:1-ease(t,PM.BOOM,PM.BOOM+.4)*.6); // cường độ tăng theo số chưởng
const pmCount=()=>PM.n+(PM.hit?1:0),pmGather=t=>ease(t,PM.LAST+.06,PM.GO-.06)*(1-ease(t,PM.GO,PM.HIT));
const pmPx=p=>{const m=view.VP,w=Math.max(.2,m[3]*p[0]+m[7]*p[1]+m[11]*p[2]+m[15]);return[((m[0]*p[0]+m[4]*p[1]+m[8]*p[2]+m[12])/w*.5+.5)*glc.width,((m[1]*p[0]+m[5]*p[1]+m[9]*p[2]+m[13])/w*.5+.5)*glc.height,glc.height*view.k/(2*view.tan*w)]}; // pixel trên canvas WebGL, và một đơn vị ở đó dài bao nhiêu pixel
const pmRadius=()=>clamp(view.tan*5*view.aR*.80,1.55,2.55); // màn hình dọc thì trận nhỏ lại cho vừa
const pmAura=(s,t)=>ease(t,s<0?.30:.36,.80)*(.42+.75*pmHeat(t))*(1+(s>0?.75:.10)*pmGather(t)+(s>0&&t>=PM.GO?.55*(1-ease(t,PM.OFF,PM.BOOM)):0))*(1-ease(t,PM.BOOM+.2,PM.BOOM+PM.OUT-.1));
function pmPass(pass){
  const seal=pmSeal();gl.activeTexture(gl.TEXTURE2);gl.bindTexture(gl.TEXTURE_2D,seal);gl.activeTexture(gl.TEXTURE0);
  overlay(()=>{const u=pmP.u,t=fin.t,[X,Y,Z]=view.axes,k=view.tan/view.k,E=pmHeat(t),c=pmPx(pass===0&&PM.hit&&!PM.boom?bag.pos:PM.spot||surface(0,PM.Y)),im=t-PM.HIT,H=[];
    for(const s of[-1,1]){const p=pmHand(s,t),{M,z}=pmMat(s,p),at=v=>handAt(M,v),e=add(at([0,0,-.12]),mul(p.a,(PM_ARM+.22)*z));for(const[q,r]of[[at([.05*p.m,0,lerp(.30,.46,p.m)]),lerp(.060,.012,p.m)],[at([.02*p.m,0,lerp(.05,.07,p.m)]),lerp(.125,.098,p.m)],[at([0,0,-.12]),.078],[e,.105]]){const a=pmPx(q);H.push(a[0],a[1],r*z*a[2])}}
    gl.useProgram(pmP.p);gl.uniform2f(u.uRes,glc.width,glc.height);gl.uniform1i(u.uTex,2);gl.uniform3fv(u.uCam,view.cam);gl.uniform3fv(u.uR,[...mul(X,view.tan*view.aR),...mul(Y,k),...sub(mul(Y,-(1-view.k)*k),Z)]);gl.uniform3fv(u.uH,H);gl.uniform2f(u.uHS,pmAura(-1,t),pmAura(1,t));
    gl.uniform4f(u.uS,ease(t,0,.24)*.98,1-ease(t,PM.BOOM+.52,PM.BOOM+PM.OUT),E,pmCount());
    const boom=t-PM.BOOM,g=t-PM.HIT;gl.uniform4f(u.uG,clamp((t-PM.FORM)/.46,0,1)**.7,REDUCED?0:.16*t+.05*Math.max(0,t-PM.FIRST)**2+.7*pmGather(t)*(t-PM.LAST),pmRadius(),boom>=0?boom+.02:g>=0?g+.02:0);
    gl.uniform4f(u.uN,t-PM.last,ease(t,PM.FORM+.20,PM.FIRST-.10)*1.02,Math.min(9,t-PM.wave),pmGather(t));gl.uniform4f(u.uW,c[0],c[1],PM.hit?g:-1,PM.boom?boom:-1);
    gl.uniform1f(u.uT,t);gl.uniform1f(u.uIm,REDUCED||im<0||im>=.10?0:im<.05?1:2);gl.uniform1i(u.uPass,pass)});
}
function pmRibbon(pts,w,a){ // dải năng lượng đi qua các điểm trong thế giới, đầu tiên là đuôi
  const n=pts.length;if(n<2||a<=.01)return;const q=pts.map(pmPx),v=[];q.forEach((p,i)=>{const b=q[Math.max(0,i-1)],c=q[Math.min(n-1,i+1)],x=c[0]-b[0],y=c[1]-b[1],l=Math.hypot(x,y)||1,k=i/(n-1),r=w*p[2]*Math.pow(k,.7)*Math.min(1,(1-k)*3.5+.06)**.7;v.push(p[0]-y/l*r,p[1]+x/l*r,1,k,p[0]+y/l*r,p[1]-x/l*r,-1,k)});
  gl.uniform1f(pmRibP.u.uA,a);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(v),gl.DYNAMIC_DRAW);gl.drawArrays(gl.TRIANGLE_STRIP,0,n*2);
}
const pmRibs=fn=>{gl.disable(gl.DEPTH_TEST);gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);gl.useProgram(pmRibP.p);gl.uniform2f(pmRibP.u.uRes,glc.width,glc.height);gl.bindVertexArray(pmRibVao);gl.bindBuffer(gl.ARRAY_BUFFER,pmRibBuf);fn();gl.disable(gl.BLEND);gl.enable(gl.DEPTH_TEST)};
const pmSpots=fn=>{gl.disable(gl.DEPTH_TEST);gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);const u=pmSpotP.u;gl.useProgram(pmSpotP.p);gl.uniform2f(u.uRes,glc.width,glc.height);gl.uniform1f(u.uT,fin.t);gl.bindVertexArray(bgVAO);
  fn((k,p,r,prog,seed,I,ext=1.5,to=null)=>{const q=pmPx(p);let ax=[1,0];if(to){const b=pmPx(to),x=b[0]-q[0],y=b[1]-q[1],l=Math.hypot(x,y);if(l>1)ax=[x/l,y/l]}gl.uniform1i(u.uK,k);gl.uniform4f(u.uQ,q[0],q[1],...ax);gl.uniform4f(u.uX,ext,ext,ext,0);gl.uniform1f(u.uR,r*q[2]);gl.uniform1f(u.uP,prog);gl.uniform1f(u.uS,seed);gl.uniform1f(u.uI,I);gl.drawArrays(gl.TRIANGLE_STRIP,0,4)});gl.disable(gl.BLEND);gl.enable(gl.DEPTH_TEST)};
function pmStar(w,k,life){const q=pmPx(w),z=glc.width/view.W;stars.push({x:q[0]/z,y:view.H-q[1]/z,r:q[2]/z*k,rot:rnd(0,6.28),n:burstNo(),t:0,life,tint:PM_GRN})} // vành gai mực, k: bán kính theo đơn vị thế giới
function pmBurst(w,power,k,life,dots=true){if(dots){spawnFx(w,power,{K:{tint:PM_GRN,dot:'#c9ffd2'}},w);stars.pop()}pmStar(w,(.64+.14*power)*k,life)} // chỗ trúng nổ y như Wind: vành gai và hạt văng, cỡ tính theo máy quay của cảnh này
const pmPoint=(s,t)=>{const p=pmHand(s,t);return p.m<.5?p.pos:add(p.pos,mul(pmFrame(p).f,.38*pmScale(p.pos[2])))}; // đầu vệt: lòng bàn tay, hoặc hai đầu ngón
const pmMark=m=>{const a=m.a+(bag.fly?0:bag.tw),p=surface(a,m.y);return dot(m3v(bag.T,[Math.sin(a),0,Math.cos(a)]),norm(sub(view.cam,p)))>.10?p:null}; // huyệt đã điểm xoay theo bao, khuất ra sau thì thôi

/* Tiếng: chưởng là bàn tay mở nên chát và dày, có hơi gió quét theo; điểm chỉ thì ngắn, mảnh và cao hơn, nghe như mũi nhọn chọc vào da. Không có nốt nhạc nào ngân */
/* Tiếng trận bát quái khai mở, chỉ mô phỏng nhạc khí và gió thật, không có tiếng điện tử: trống đại rung dồn cùng hơi hít sâu, lặng một khắc, rồi phách gỗ, trống và chuông đồng cùng bật ra, cuối cùng là gió lướt qua sân đền.
   Hai kênh trái phải nằm nối nhau trong một mảng để cân độ to cùng lúc */
//@dung chuong
const PM_SEAL={LEN:1.90,T0:.40}; // giây: dài bao lâu, dồn khí bao lâu thì bung (đúng lúc trận hiện)
const pmModes=(s,f0,list,bend=0)=>{const y=new Float32Array(wsLen(s));for(const[k,g,tau,ph=0]of list){const m=Math.min(y.length,wsLen(tau*7)),d=Math.exp(-1/(tau*KIT_SR));let a=Math.cos(ph)*g,b=Math.sin(ph)*g,c=1,s=0;for(let i=0;i<m;i++){if(i%32===0&&(i===0||bend&&i<9000)){const q=2*Math.PI*f0*k*(1+bend*Math.exp(-i/KIT_SR/.028))/KIT_SR;c=Math.cos(q)*d;s=Math.sin(q)*d}const v=a*c-b*s;b=a*s+b*c;a=v;y[i]+=i<53?b*i/53:b}}return y}; // vật bị gõ rung theo nhiều cách một lúc: [bội số, độ to, tắt sau bao lâu, pha]
const pmTaiko=(f0,v)=>pmModes(1.1,f0,[[1,1,.24*v+.05],[1.593,.55,.15*v+.03],[2.136,.34,.09*v+.02],[2.296,.25,.08*v+.02],[2.653,.18,.06],[2.918,.14,.05],[3.6,.10,.035]],.22); // mặt trống da tròn
function pmSealSide(c){
  const n=wsLen(PM_SEAL.LEN),o=new Float32Array(n),T=PM_SEAL.T0,add1=(x,g,at=0)=>mixIn(o,x,g,at),R=()=>rnd(0,6.28);
  // dồn khí: trống rung nhanh dần, hơi hít sâu dâng lên rồi nín bặt
  const roll=pmTaiko(56,.35);[0,.105,.190,.255,.303,.338,.364].forEach((at,i)=>{const v=.24+.075*i;add1(pitch(roll,rnd(.98,1.03)),v,at+.004);add1(wsAir(.08,'low',700,240,.8,.05,hump(.003,.016)),v*.9,at+.004)});
  add1(wsAir(T,'low',150,620,.9,T,swell(T-.030,.007),flutter(19,.35)),2.0);add1(wsAir(T,'band',420,1700,1.1,T,swell(T-.026,.006),flutter(31,.4)),1.5);
  // bung: phách gỗ sắc, tay chưởng thật hạ giọng, trống đại, chuông đồng ngân ngắn, khí nén ập ra
  add1(decay(filt(noiseArr(wsLen(.05)),'band',2500,.8),.0030),3.4,T);add1(wsAir(.3,'high',2400,2400,.7,0,hump(.0009,.026),flutter(190,.5)),1.35,T);add1(pmModes(.12,1180,[[1,.5,.012],[1.62,.42,.010],[2.41,.30,.008],[3.3,.18,.006]]),1.15,T);
  add1(pitch(PACK.a,.86),.95,T);add1(pitch(PACK.b,.70),.75,T);add1(pmTaiko(61,.80),1.25,T);
  add1(pmModes(1.4,174,[[1,.42,.26,1],[1.012,.36,.25,2],[1.83,.42,.25,R()],[1.857,.36,.24,R()],[2.71,.44,.22,R()],[2.744,.34,.21,R()],[3.94,.36,.19,R()],[3.99,.30,.18,R()],[5.38,.28,.15,R()],[5.45,.22,.14,R()],[6.93,.22,.12,R()],[8.77,.17,.09,R()],[11.2,.12,.06,R()],[14.1,.08,.045,R()]]),1.05,T+.002);
  add1(wsAir(.9,'low',5600,240,.7,.32,hump(.004,.115),flutter(24,.4)),1.15,T);add1(wsAir(.5,'band',950,320,.9,.3,hump(.012,.11),flutter(17,.5)),1.0,T);
  // đuôi: gió lướt đi, lấp lánh như gió lùa qua chùm chuông gió ở xa, chỉ có hơi chứ không thành nốt
  add1(wsAir(1.45,'band',1900,620,1.5,1.2,hump(.20,.30),flutter(8,.55),flutter(27,.3)),.48,T+.03);add1(wsAir(1.45,'band',620,1500,2.2,1.0,hump(.36,.26),flutter(6,.6)),.80,T+.03);
  for(const[f,g]of[[3150,1.5],[4400,1.9],[5900,2.1],[7700,2.0]])add1(wsAir(1.40,'band',f*rnd(.95,1.05),f*rnd(.95,1.12),11,1.2,hump(.26,.34),flutter(15,.95),flutter(43,.5)),g,T+.05);
  for(let i=0;i<n;i++)o[i]*=Math.min(1,(n-i)/(KIT_SR*.35));return o;
}
function pmSealSound(){const a=pmSealSide(0),b=pmSealSide(1),o=new Float32Array(a.length*2);o.set(a);o.set(b,a.length);return finish(o,1.7,.95)}
const palmSound=k=>k==='seal'?pmSealSound():k==='poke'?wsMix(.15,1.8,[decay(filt(noiseArr(wsLen(.03)),'high',4200*rnd(.92,1.08),.8),.0022),2.4],[wsAir(.12,'band',7600,2600,1.6,.04,hump(.004,.012)),1.1],[pitch(PACK.a,rnd(1.72,1.88)),.85],[boom(wsLen(.09),300,150,.010,.016),.55]):wsMix(.22,1.7,[decay(filt(noiseArr(wsLen(.06)),'band',2300*rnd(.9,1.1),.8),.0065),2.2],[pitch(PACK.a,rnd(1.24,1.36)),1],[wsAir(.18,'band',4200,1100,1.1,.07,hump(.002,.026)),.7],[boom(wsLen(.16),200,92,.018,.034),.65]);
//@het
baker('palm','toan tieng nen goc khi chuong',palmSound);
laterSounds('palms',['seal','slap','slap','slap','slap','poke','poke','poke','poke'].map(k=>'palm:'+k));
let pmLast=-1;
function pmSlap(v,rate,pan,kind='slap'){
  if(!live())return;const l=takes('palm:'+kind);let n=Math.random()*l.length|0;if(l.length>1&&n===pmLast)n=(n+1)%l.length;pmLast=n;const first=isFirst(),s=ac.createBufferSource(),g=ac.createGain(),w=ac.createGain(),q=ac.createStereoPanner?ac.createStereoPanner():ac.createGain();
  s.buffer=l[n];s.playbackRate.value=rate*rnd(.96,1.05);g.gain.value=v*(first?.7:1);w.gain.value=.26;if(q.pan)q.pan.value=pan*.7;s.connect(g);g.connect(q);q.connect(first?firstMix:hits);if(!first){g.connect(w);w.connect(room)}s.start();
}
const pmCue=fn=>{if(live())PM.cues.push(cueSound(fn))};
function pmAwake(v){ // trận thức dậy: tiếng rộng hai bên, vang xa như trong điện thờ
  if(!live())return;const b=takes('palm:seal')[0],first=isFirst(),g=ac.createGain(),w=ac.createGain(),t=ac.currentTime+.005;if(first)v*=.6;g.gain.value=v;w.gain.value=.16;g.connect(first?firstMix:master);if(!first){g.connect(w);w.connect(hall)}
  for(const c of[0,1]){const s=ac.createBufferSource(),q=ac.createStereoPanner?ac.createStereoPanner():ac.createGain();s.buffer=b;if(q.pan)q.pan.value=c?.85:-.85;s.connect(q);q.connect(g);s.start(t,c*PM_SEAL.LEN,PM_SEAL.LEN)}
  PM.cues.push({fade(d=.1){const n=ac.currentTime;g.gain.setValueAtTime(v,n);g.gain.linearRampToValueAtTime(.0001,n+d)}});
}
const PM_EV=[ // [giây, việc cần làm]
  [PM.FORM-PM_SEAL.T0,()=>pmAwake(.88)], // dồn khí lúc hai tay vào thế, bung ra đúng lúc trận hiện dưới sàn
  [PM.FORM,()=>{game.flash=Math.max(game.flash,.45);if(opts.shake)game.quake=Math.max(game.quake,.34)}],
  [PM.FIRST-.12,()=>{game.slow=.9;game.kzTo=-.08;pmCue(()=>{const T=PM.LAST-PM.FIRST+.1;burst('lowpass',130,1300,.8,.50,T,.16);burst('bandpass',420,2900,1,.30,T,.12);tone('sine',46,92,T,.24,.12)})}], // nền gió dâng theo loạt chưởng
  [PM.LAST+.08,()=>{game.kzTo=.16;pmCue(()=>{const T=PM.GO-PM.LAST-.20;burst('bandpass',260,4200,1.1,.85,T,.03);burst('lowpass',140,900,.8,.70,T,.03);tone('sine',54,150,T,.40,.03)})}], // hút hết khí về tay rồi im bặt một nhịp
  [PM.GO,()=>{game.slow=1;game.kzTo=-.40;pmCue(()=>burst('bandpass',520,5400,1,1.1,.07,.05,.2))}]
];
function pmStrike(i){ // một chưởng trong loạt dồn
  const h=PM.hits[i],k=i/PM.N,w=surface(h.ang,h.y),call=PM_CALL.some(c=>c[0]===i+1),f=norm([-h.s*.30,.03,-.95]),t=PM.at[i];PM.pop=1;PM.last=t;countHit();
  pushBag({ang:h.ang,y:h.y,dent:h.tip?.045+.02*k:.085+.04*k},w,[f[0]*1.5,f[1],f[2]*.5],lerp(.32,.15,k)*(call?1.5:1)*(h.tip?.75:1.15),h.s);
  if(h.tip){ // điểm chỉ: hai tia thẳng, mảnh, song song theo hai ngón, và mũi kim xuyên dọc hướng đâm
    const p=pmPoke(pmCam(t),h.s,h.ang,h.y,h.tau,h.yaw),{f:d,u}=pmFrame(p),x=cross(u,d),L=rnd(2.0,2.8),e=norm(add(d,pmTurn(pmCam(t),[-h.s*rnd(.10,.45),rnd(-.34,.10),0])));PM.streak.push({t,k,tip:true,pts:[-1,1].map(j=>Array.from({length:12},(_,i)=>add(w,add(mul(x,j*(.024+.03*(1-i/11))),mul(e,lerp(-L,.10,i/11))))))});
    PM.flash.push({k:2,a:h.ang,y:h.y,d,t,r:lerp(.50,.64,k)*(call?1.25:1),life:lerp(.25,.16,k),seed:rnd(1,9)});
  }else{const C=pmCam(t),o=rnd(.75,1.5),b=add(w,[0,0,.05]),a=add(b,pmTurn(C,[h.s*o,rnd(-.75,.10)+.2*(h.y<0?1:0),rnd(.9,1.5)])),c=add(mix3(a,b,.55),pmTurn(C,[h.s*rnd(.10,.35),rnd(.10,.45),.2]));PM.streak.push({t,k,pts:Array.from({length:14},(_,j)=>bez(a,c,c,b,j/13))});} // chưởng: vệt dày quét vòng theo tay từ ngoài vào, toé rộng
  pmBurst(w,h.tip?.5:.9,(h.tip?.62:1)*(call?1.3:1),lerp(.22,.14,k),i<18||call||i%4===0);PM.marks.push({a:h.ang-bag.tw,y:h.y,t,tip:h.tip,seed:rnd(1,9)});
  game.shake=Math.min(.95,game.shake+.16+.06*k);game.flash=Math.min(.40,game.flash+.07+.06*k);if(opts.shake)game.quake=Math.max(game.quake,.06+.16*k);
  const pan=clamp(w[0]*1.6,-.8,.8),gap=(PM.at[i+1]||9)-t;if(gap>.045||i%2===0)pmSlap(lerp(.25,.33,k)*(call?1.35:1)*(h.tip?1.05:1),lerp(.94,h.tip?1.12:1.18,k),pan,h.tip?'poke':'slap');if(gap>.075&&live())burst('bandpass',h.tip?2600:900,h.tip?7200:4600,h.tip?2:1.5,.22,h.tip?.018:.03,h.tip?.022:.04,h.s*.4);
  if(call){PM.wave=t;game.flash=Math.max(game.flash,.42);tapSound(i>9?'upper':'hook',pan);}
  if(navigator.vibrate&&document.body.dataset.input==='touch'&&(gap>.045||i%4===0))navigator.vibrate(12);
}
function pmPlan(){ // chỗ chạm của từng chưởng: hai cú đầu ngay ngực bao, sau đó rải đều khắp thân, tay nào thiên về bên đó
  const rows=[];while(rows.length<PM.N){const r=[-.66,-.42,-.18,.06,.30,.54,.76];for(let i=r.length;i>1;){const j=Math.random()*i--|0;[r[i],r[j]]=[r[j],r[i]]}if(rows.length&&Math.abs(r[0]-rows[rows.length-1])<.1)r.reverse();rows.push(...r)}
  // chưởng hay điểm chỉ: mỗi tay tự đổi kỹ thuật sau một quãng ngắn dài bất kỳ, nên hai tay lệch nhịp và không đoán trước được. Đánh càng nhanh quãng càng dài một chút cho mắt kịp nhận ra dáng tay
  const now=[0,1].map(()=>({tip:false,n:1+Math.random()*2.4|0})),kinds=[];
  for(let i=0;i<PM.N;i++){const q=now[i%2],k=i/PM.N;if(q.n--<=0){q.tip=!q.tip;q.n=(Math.random()*lerp(q.tip?1.5:2.1,q.tip?2.6:3.4,k))|0}if(i===4&&!kinds.includes(true))Object.assign(q,{tip:true,n:0});if(kinds.length>3&&kinds.slice(-4).every(v=>v===q.tip))Object.assign(q,{tip:!q.tip,n:0});kinds.push(q.tip)}
  return Array.from({length:PM.N},(_,i)=>{const s=i%2?1:-1,y=i<2?.22-.16*i:rows[i]+rnd(-.09,.09),low=clamp((.15-y)/.8,0,1);if(kinds[i])return{s,y,tip:true,ang:s*rnd(-.22,.40),tau:rnd(1.0,1.45),yaw:rnd(.46,.74),arc:[s*rnd(.04,.16),rnd(-.05,.08),0]};return{s,y,tip:false,ang:i<2?s*.22:s*rnd(-.14,.56),tau:i<2?.12:rnd(-.18,.34)+low*rnd(.45,.95),arc:[s*rnd(.22,.46),rnd(-.10,.26),0]}}); // đánh thấp thì ngón tay xoay ngang ra ngoài
}
/* Mười chữ số viết bút lông, vẽ sẵn bằng nét: mỗi điểm là [x, y, nửa bề rộng nét], ô chữ cao 100. Ấn bút xuống thì nét phình, nhấc bút thì nét vuốt nhọn */
const PM_BRUSH=[
  [66,[[45,5,1.5],[29,8,7],[14,28,13],[10,54,14.5],[17,80,13],[34,95,9],[51,82,10],[59,54,13],[54,25,12],[40,8,7],[27,3,1]]],
  [46,[[3,34,.8],[13,26,5],[27,13,10],[33,6,12]],[[22,-1,3],[33,9,14],[31,30,11],[30,56,10],[31,78,12.5],[30,92,11],[24,107,.8]]],
  [76,[[5,33,1.5],[11,18,10],[28,6,9],[45,10,13],[50,28,13],[38,50,8.5],[20,72,5],[3,93,5.5]],[[1,92,5],[18,83,8],[38,89,13],[57,93,13],[70,86,5],[80,73,.5]]],
  [66,[[3,20,1.2],[14,9,8.5],[34,4,9],[47,15,12.5],[40,32,8],[22,46,2.5]],[[20,46,2.5],[40,45,8],[55,60,14],[49,82,14.5],[31,96,10],[12,94,6],[-2,80,.6]]],
  [77,[[41,-4,1.5],[37,7,11],[27,29,8],[14,50,5.5],[1,66,6.5]],[[-1,67,6],[18,63,6],[42,62,8],[62,61,9.5],[80,50,.6]],[[39,30,2],[48,39,12.5],[47,60,11],[46,82,12.5],[34,108,.6]]],
  [71,[[18,3,4],[20,12,9],[16,28,7],[10,47,5]],[[9,47,4],[27,37,7],[47,46,12.5],[55,66,15],[43,88,13],[23,97,8],[4,92,4],[-5,80,.6]],[[13,10,6],[32,12,8.5],[52,10,11],[64,4,6],[76,-9,.5]]],
  [66,[[57,-4,.6],[43,8,8],[23,31,11],[11,59,14],[18,85,12.5],[36,94,9],[53,82,12],[53,65,11],[40,54,6],[25,62,3],[15,75,.8]]],
  [66,[[0,29,.8],[7,13,9.5],[27,13,7],[47,8,10.5],[57,9,12]],[[50,3,6],[57,13,12.5],[45,34,9],[34,58,10],[28,80,13.5],[17,106,.6]]],
  [66,[[53,17,5],[39,5,8],[21,12,10.5],[18,27,12],[34,43,11],[52,61,13],[52,81,13],[35,95,9.5],[15,86,10.5],[12,69,9.5],[27,50,5.5],[46,33,6.5],[56,17,7],[53,3,.8]]],
  [66,[[51,19,5],[36,5,8],[17,15,12],[13,34,13],[27,48,8.5],[43,39,5.5],[52,21,5]],[[49,1,2.5],[55,14,12],[53,37,12.5],[47,62,12],[36,85,10.5],[13,107,.6]]]
];
const PM_HAN={ // bảy chữ Hán của các hàng chữ bên trái, cùng một cây bút, ô vuông 100
  二:[100,[[21,31,3],[28,29,8.5],[50,29,6],[69,25,8.5],[77,28,5.5]],[[1,75,4],[10,73,10.5],[42,74,7],[82,69,10.5],[95,73,6.5]]],
  三:[100,[[19,15,3],[26,14,7.5],[50,15,5.5],[71,11,8],[79,14,5.5]],[[23,48,2.5],[30,46,7],[52,46,5],[69,43,7],[76,46,5]],[[0,82,4],[10,80,10],[42,80,6.5],[84,75,10],[97,79,6]]],
  十:[100,[[0,47,4],[10,45,10.5],[45,43,7],[84,38,10.5],[96,42,6.5]],[[43,-3,2],[50,5,12.5],[50,32,9.5],[50,66,10],[49,86,9.5],[47,109,.6]]],
  八:[104,[[35,20,2.5],[40,29,10],[34,50,9],[21,73,7.5],[1,95,.8]],[[50,6,1.5],[60,13,8],[66,36,8.5],[77,61,12],[90,80,14],[107,86,.8]]],
  六:[100,[[43,-4,1.5],[51,3,8.5],[57,14,9.5],[56,20,5]],[[0,42,4],[10,40,10],[45,38,6.5],[84,33,10.5],[96,37,6.5]],[[34,53,2.5],[38,59,9.5],[29,77,7.5],[8,101,.8]],[[57,52,2],[66,59,9],[78,76,12],[88,91,12],[91,97,6]]],
  四:[100,[[8,18,2.5],[14,25,8.5],[16,52,7.5],[20,80,8.5],[20,89,6]],[[14,23,5],[45,20,6.5],[76,15,9],[88,18,10.5],[86,46,8.5],[82,78,9.5],[81,90,6]],[[38,25,3],[41,33,6.5],[37,50,5.5],[25,65,.8]],[[59,22,3],[61,32,6.5],[60,46,6],[66,55,6.5],[75,54,1.5]],[[20,82,4],[48,80,6.5],[80,77,5]]],
  掌:[106,[[49,-13,1.8],[52,-7,6.3],[51,8,4]],[[27,-8,1.4],[34,-2,6.2],[37,6,3]],[[77,-12,5.4],[69,0,4.4],[61,8,.8]],[[9,13,1.8],[11,19,6],[4,33,2.2]],[[12,18,3.8],[50,13.5,4.3],[84,10.5,6],[93,13,6.6],[84,29,.8]],[[31,26,2],[34,30.5,4.6],[37,45,3.6]],[[33,28.5,3],[60,25,4.2],[67,27,5.2],[63,43,3.6]],[[37,43.5,3],[63,41,3.4]],[[76,51,5.4],[52,56.5,4.2],[22,61.5,.8]],[[13,75,2.6],[21,73,5.6],[52,71,3.8],[79,67.5,5.8],[87,70,3.6]],[[-3,91,3],[7,89.5,6.8],[50,87.5,4.4],[92,83,7.4],[103,86.5,4.6]],[[47,55,2.6],[52,61,6.2],[53.5,82,5.8],[52,102,6.8],[46,110,5],[31,101,.6]]]
};
function pmGlyph([W,...strokes],q,han){ // một chữ thành ảnh: mask (mực trắng) và back (viền mực đen, mép lục), khung rộng hơn chữ PAD mỗi bên
  const NIB=.70,R=()=>(q=(q*48271)%2147483647)/2147483647,rr=(a,b)=>a+(b-a)*R(),Z=2.6,PAD=20,cv=()=>{const c=document.createElement('canvas');c.width=(W+PAD*2)*Z;c.height=(100+PAD*2)*Z;return c};
  const c=cv(),g=c.getContext('2d');g.scale(Z,Z);g.translate(PAD,PAD);g.fillStyle=g.strokeStyle='#fff';g.lineCap='round';
  for(const S0 of strokes){
    const wb=han?.5:1,S=S0.map(([x,y,w])=>[x+rr(-wb,wb),y+rr(-wb,wb),w*rr(.95,1.06)]),len=S0.reduce((a,s,i)=>i?a+Math.hypot(s[0]-S0[i-1][0],s[1]-S0[i-1][1]):0,0),fat=han?Math.max(...S0.map(s=>s[2]))/13:1,n=S.length-1,P=[],at=i=>S[Math.max(0,Math.min(n,i))];
    for(let i=0;i<n;i++)for(let j=0;j<26;j++){const t=j/26,[a,b,e,f]=[at(i-1),at(i),at(i+1),at(i+2)];P.push([0,1,2].map(k=>k===2?b[2]+(e[2]-b[2])*t*t*(3-2*t):.5*(2*b[k]+(e[k]-a[k])*t+(2*a[k]-5*b[k]+4*e[k]-f[k])*t*t+(3*b[k]-a[k]-3*e[k]+f[k])*t*t*t)))}P.push(S[n]);
    const N=P.length,V=P.map((p,i)=>{const a=P[Math.max(0,i-1)],b=P[Math.min(N-1,i+1)],x=b[0]-a[0],y=b[1]-a[1],l=Math.hypot(x,y)||1;return[-y/l,x/l]}),E=P.map((p,i)=>{const k=V[i][0]*.6967-V[i][1]*.7174;return p[2]*Math.sqrt(k*k+(1-k*k)*NIB*NIB)}),off=(i,o)=>[P[i][0]+V[i][0]*E[i]*o,P[i][1]+V[i][1]*E[i]*o]; // E: nửa bề rộng thật của nét theo hướng đang đi
    const nz=()=>{const v=Array.from({length:N/5+3|0},R);return i=>{const p=i/5,k=p|0,f=p-k;return v[k]+(v[k+1]-v[k])*f-.5}},nl=nz(),nr=nz();
    for(let i=0;i<N;i++){const[x,y,w]=P[i],l=w*(1+.13*nl(i)),r=w*(1+.13*nr(i));g.beginPath();g.ellipse(x+V[i][0]*(l-r)/2,y+V[i][1]*(l-r)/2,Math.max(.8,(l+r)/2),Math.max(.7,(l+r)/2*NIB),-.8,0,6.2832);g.fill()} // thân nét: đầu bút bầu dục nằm nghiêng ấn liên tiếp
    const line=(o,a,b,w,cut)=>{g.globalCompositeOperation=cut?'destination-out':'source-over';for(let i=a;i<b&&i<N-1;i++){const k=Math.sin(Math.PI*(i-a+.5)/(b-a)),[x,y]=off(i,o),[X,Y]=off(i+1,o);g.lineWidth=Math.max(.05,w*k);g.beginPath();g.moveTo(x,y);g.lineTo(X,Y);g.stroke()}g.globalCompositeOperation='source-over'};
    for(let k=0;k<4;k++){const a=N*rr(.1,.6)|0;line((k%2?1:-1)*rr(.96,1.06),a,a+N*rr(.2,.5)|0,rr(.8,1.5)*fat)} // lông bút toè ra hai mép
    if(N>70&&(!han||len>42))for(let k=0;k<5;k++){const a=N*rr(.52,.72)|0;line(-.72+.36*k+rr(-.10,.10),a,a+N*rr(.18,.40)|0,rr(.9,2.2)*fat,true)} // phi bạch: cuối nét bút cạn mực, để hở những sợi trắng
  }
  if(!han)for(let k=0;k<2;k++){const a=rr(.5,2.6),e=rr(.84,.98);g.beginPath();g.arc(W/2+Math.cos(a)*W*.55*e,50+Math.sin(a)*56*e,rr(.8,2),0,6.2832);g.fill()} // mực văng
  const back=cv(),b=back.getContext('2d'),ink=(col,r)=>{let t=cv(),x=t.getContext('2d');x.drawImage(c,0,0);x.globalCompositeOperation='source-in';x.fillStyle=col;x.fillRect(0,0,t.width,t.height);
    for(let k=0;k<3;k++){const o=cv(),y=o.getContext('2d');for(let i=0;i<14;i++)y.drawImage(t,Math.cos((i+k/3)/14*6.2832)*r/3*Z,Math.sin((i+k/3)/14*6.2832)*r/3*Z);y.drawImage(t,0,0);t=o}b.drawImage(t,0,0)}; // nở chữ ra ba lượt, mỗi lượt một phần ba bề dày, cho viền đặc và tròn, đầu nét nhọn không bị lấm tấm
  ink('#04130a',han?8:9);ink('#12b850',han?1.9:2.3);return{mask:c,back,w:W,Z,PAD};
}
const PM_NUM={ink:null,cv:null,n:0,w:0}; // ink: chữ số hàng đơn vị và hàng chục (hai bản viết khác nhau, để 11, 22, 33 không giống hệt)
const pmInk=()=>PM_NUM.ink||(PM_NUM.ink=[0,1].map(v=>Array.from({length:v?7:10},(_,d)=>pmGlyph(PM_BRUSH[d],(v+1)*7919+d*104729+1))));
function pmNumber(n,x,y,h,k){ // số đếm chưởng, cao h: mực trắng ngả dần sang lục, càng nhiều chưởng càng xanh. Chỉ vẽ lại khi số đổi
  const L=[...String(n)].map((c,i,a)=>pmInk()[a.length-1-i][+c]),{Z,PAD}=L[0],N=PM_NUM;
  if(N.n!==n||!N.cv){N.n=n;const c=N.cv=N.cv||document.createElement('canvas');N.w=L.reduce((a,l)=>a+l.w+7,-7);c.width=(N.w+PAD*2)*Z;c.height=L[0].mask.height;const g=c.getContext('2d'),each=q=>{let X=0;for(const l of L){g.drawImage(l[q],X*Z,0);X+=l.w+7}};
    each('mask');g.globalCompositeOperation='source-in';const G=g.createLinearGradient(0,PAD*Z,0,(PAD+100)*Z);G.addColorStop(.25,'#fff');G.addColorStop(1,n>PM.N?'#c9ffd2':['#e4ffe9','#b4ffc4','#7dffa0','#45f584'][Math.min(3,n/16|0)]);g.fillStyle=G;g.fillRect(0,0,c.width,c.height);g.globalCompositeOperation='destination-over';each('back')}
  const e=h/100;fx.setTransform(view.dpr,0,0,view.dpr,0,0);fx.translate(Math.min(x,view.W-(N.w/2+13)*e*k),y);fx.rotate(-.06);fx.scale(k*e,k*e);fx.globalAlpha=1;fx.drawImage(N.cv,-N.w/2-PAD,-50-PAD,N.w+PAD*2,100+PAD*2);
}
const PM_TXT={ink:null,cv:null,s:''},pmHan=()=>PM_TXT.ink||(PM_TXT.ink=Object.fromEntries(Object.entries(PM_HAN).map(([c,g],i)=>[c,pmGlyph(g,i*7919+31,true)])));
function pmCall(s,x,y,size,at,fill,j){ // một hàng chữ dọc viết bút lông: bật ra từ to về nhỏ lúc at rồi rung nhẹ, j: độ rung
  const e=fin.t-at;if(e<0)return;const L=[...s].map(c=>pmHan()[c]),{Z,PAD}=L[0],N=PM_TXT,D=119,H=D*(L.length-1)+100+PAD*2,W=104+PAD*2;
  if(N.s!==s){N.s=s;const c=N.cv=N.cv||document.createElement('canvas');c.width=W*Z;c.height=H*Z;const g=c.getContext('2d'),put=(q,l,i)=>g.drawImage(q,(104-l.w)/2*Z,i*D*Z);
    L.forEach((l,i)=>put(l.back,l,i));L.forEach((l,i)=>{const t=document.createElement('canvas'),q=t.getContext('2d');t.width=l.mask.width;t.height=l.mask.height;q.drawImage(l.mask,0,0);q.globalCompositeOperation='source-in';const G=q.createLinearGradient(0,PAD*Z,0,(PAD+100)*Z);G.addColorStop(.3,'#fff');G.addColorStop(1,fill);q.fillStyle=G;q.fillRect(0,0,t.width,t.height);put(t,l,i)})}
  size=Math.min(size,(view.H-16)/(H-PAD)*104);const half=(H-PAD)/2*size/104+4;y=clamp(y,half,view.H-half); // màn hình thấp thì chữ nhỏ lại cho đủ hàng
  const step=Math.floor(fin.t*15),n=k=>{const v=Math.sin((step*3+k+size)*127.1)*43758.5;return v-Math.floor(v)-.5},k=(1+1.5*Math.exp(-e*15))*size/104;
  fx.setTransform(view.dpr,0,0,view.dpr,0,0);fx.translate(x+n(1)*size*j,y+n(2)*size*j);fx.rotate(-.05);fx.scale(k,k);fx.globalAlpha=Math.min(1,e/.05);fx.drawImage(N.cv,-W/2,-H/2,W,H);fx.globalAlpha=1;
}
addFinisher({id:'palms',name:'Sixty-Four Strikes',lead:0,hud:false,
  get hands(){return fin.t<.20}, // hai tay của thế đang dùng tụt xuống, tay trần đưa lên
  start(){pmHands();pmSeal();Object.assign(PM,{n:0,ev:0,tap:0,hit:false,boom:false,hits:pmPlan(),marks:[],flash:[],streak:[],pops:[],cues:[],pop:0,last:-9,wave:-9,kiss:null,spot:null,from:null,ring:0,debris:[],
    mote:Array.from({length:46},(_,i)=>({ring:i%2,a:rnd(0,6.28),r:rnd(.45,1),d:rnd(0,.24),m:Math.random()*PM.N|0,s:rnd(-1,1)}))});game.slow=.35;game.kzTo=.10;takeHands()},
  skip(){if(fin.t<PM.GO-.16){for(const c of PM.cues)c.fade(.05);PM.cues=[];PM.ev=PM_EV.length-1;for(let i=PM.n;i<PM.N;i++)PM.marks.push({a:PM.hits[i].ang,y:PM.hits[i].y,t:PM.GO-.3,tip:PM.hits[i].tip,seed:rnd(1,9)});PM.n=PM.N;fin.t=PM.GO-.14}},
  pose(h){const e=ease(fin.t,0,.20);h.pose.pos=add(h.from.pos,[0,-1.3*e,.1*e])},
  cam(){const c=pmCam(fin.t);view.cam[1]+=c.p[1];view.cam[2]+=c.p[2]-5;view.pitch=c.q;if(!REDUCED){const t=fin.t,g=ease(t,PM.FIRST,PM.LAST)*(1-ease(t,PM.LAST,PM.LAST+.2));view.roll+=.012*Math.sin(t*9)*g+(-.05*pmGather(t)+.03*ease(t,PM.GO,PM.HIT)*(1-ease(t,PM.BOOM,PM.BOOM+.3)))}},
  lit(){const t=fin.t;return[.05,.95,.38,ease(t,PM.FORM,PM.FORM+.5)*(.30+.75*pmHeat(t)+.35*pmGather(t)+(PM.boom?2.2*Math.exp(-(t-PM.BOOM)*3):0))*(1-ease(t,PM.BOOM+.5,PM.BOOM+PM.OUT))]},
  step(raw){
    const t=fin.t;while(PM.ev<PM_EV.length&&t>=PM_EV[PM.ev][0])PM_EV[PM.ev++][1]();
    while(PM.n<PM.N&&t>=PM.at[PM.n])pmStrike(PM.n++);
    PM.pop*=Math.exp(-raw*14);PM.flash=PM.flash.filter(f=>t-f.t<f.life);PM.pops=PM.pops.filter(q=>t<q.t||pmStar(q.p,q.k,.26));PM.streak=PM.streak.filter(f=>t-f.t<.20);
    if(t<PM.HIT){const k=Math.exp(-raw*(t<PM.FIRST||t>PM.LAST?5:2.6));for(let i=0;i<2;i++){bag.w1[i]*=k;bag.w2[i]*=k}bag.twv*=k;if(t>PM.LAST){const q=Math.exp(-raw*4);for(let i=0;i<2;i++){bag.a1[i]*=q;bag.a2[i]*=q}} // giữ bao trước mặt, lúc dồn lực thì bao treo gần như đứng yên
      if(opts.shake&&t>PM.LAST)game.quake=Math.max(game.quake,.20*pmGather(t));return}
    const w=surface(0,PM.Y);
    if(!PM.hit){ // đòn thứ 64, chưởng thẳng vào giữa bao: hình khựng lại, bao gập quanh lòng bàn tay
      PM.hit=true;PM.last=PM.wave=t;PM.pop=1;PM.spot=w;PM.kiss=pmLast64(pmCam(PM.HIT));countHit();pmBurst(w,3,1.45,.30);pushBag({ang:0,y:PM.Y,dent:.19},w,[0,0,-1],1.2,1);bag.bend[1]=-.26;game.flash=1;game.stop=.12;quake(1.25,18);hitSound('upper',2.8,0,.5,1.8);pmSlap(1.05,.74,0);
      if(live()){tone('sine',124,24,.004,1.4,1.05);burst('highpass',7000,1800,.8,1.0,.001,.08);burst('lowpass',6400,120,.8,1.6,.004,.85);burst('bandpass',900,220,.7,.9,.03,.70)} // sóng xung kích gầm lên rồi lan đi
      if(navigator.vibrate&&document.body.dataset.input==='touch')navigator.vibrate([140,50,120,480,420]);
    }
    if(!PM.boom&&t>=PM.OFF){ // xích đứt, bao bay tít ra xa, mỗi quãng để lại một vòng khí
      if(!PM.from){PM.from={p:[...bag.pos],R:[...bag.M]};bag.tw=bag.twv=0;bag.bv[1]=-3;game.kzTo=.10;if(live()){chainSound(1);burst('highpass',5200,2400,1.2,.5,.001,.05);burst('bandpass',3400,260,1.1,1.0,.05,.80);burst('lowpass',900,110,.8,.8,.04,.80);burst('lowpass',420,190,.8,.75,.50,.45);burst('bandpass',620,300,.9,.40,.62,.30)}} // tiếng vút xa dần, trầm dần, gió vẫn ù ù tới lúc nổ
      const u=Math.min(1,(t-PM.OFF)/(PM.BOOM-PM.OFF));bag.fly=pmFly(u);if(opts.shake)game.quake=Math.max(game.quake,.42*(1-u));
      while(PM.ring<PM_RINGS.length&&u>=PM_RINGS[PM.ring]){const k=PM.ring++;PM.flash.push({k:3,p:pmFly(PM_RINGS[k]).p,t,r:1.5+.42*k,life:.50+.05*k,seed:rnd(1,9)})}
      if(u>=1){ // nổ giữa không trung
        PM.boom=true;PM.spot=[...bag.pos];for(const c of PM.cues)c.fade(.1);knockOut({});game.flash=1;
        PM.debris=Array.from({length:26},(_,i)=>{const a=i/26*6.2831853+rnd(-.12,.12),v=rnd(10,24);return{v:[Math.cos(a)*v,Math.sin(a)*v+2,rnd(0,10)],w:rnd(.06,.13),life:rnd(.50,.95)}});
        for(let i=0;i<7;i++){const a=rnd(0,6.28),d=rnd(1.6,3.8);PM.pops.push({p:add(PM.spot,[Math.cos(a)*d,Math.sin(a)*d,rnd(-.5,1.5)]),t:t+.08+i*.034,k:rnd(1.4,2.5)})} // nổ dây chuyền quanh quả cầu lửa
        if(live()){tone('sine',96,22,.006,1.3,1.5);burst('lowpass',5200,140,.7,1.3,.01,1.5);for(let i=0;i<6;i++)burst('lowpass',1500,240,.8,.42,.004,.16,rnd(-.6,.6),.14+i*.075)}
      }
    }
    if(t>=PM.BOOM+PM.OUT){for(const h of hands)h.pose=clonePose({...h.pose,pos:add(idlePose(h,game.time).pos,[0,-1.2,.1])});freeHands();endFinisher()}
  },
  drawBack(){pmPass(0)},
  drawMid(){
    const t=fin.t,swell=ease(t,PM.OFF,PM.BOOM),gone=PM.boom;
    if(!gone)pmSpots(spot=>{for(const m of PM.marks){const p=pmMark(m);if(p)spot(1,p,(m.tip?.046:.072)+.075*swell+.02*pmGather(t),Math.min(1,t-m.t+.02),m.seed,Math.min(1,.10+swell+.35*pmGather(t)))}});
    pmRibs(()=>{
      for(const q of PM.streak){const a=clamp((t-q.t)/.20,0,1);if(q.tip)for(const l of q.pts)pmRibbon(l.slice(Math.min(7,a*8|0)),(.017+.006*q.k)*(1-a*.5),1-a*a);else pmRibbon(q.pts.slice(Math.min(10,a*11|0)),(.130+.06*q.k)*(1-a*.5),(1-a*a)*(.70+.30*q.k))}
      if(t<PM.BOOM)for(const s of[-1,1]){const L=t<PM.FIRST-.2?.22:.075;pmRibbon(Array.from({length:18},(_,j)=>pmPoint(s,Math.max(0,t-L*(1-j/17)))),t<PM.FIRST-.2?.085:lerp(.150,.030,pmHand(s,t).m),(t<PM.FIRST-.2?.85:1)*ease(t,.28,.50)*(t>PM.HIT?1-ease(t,PM.HIT,PM.HIT+.12):1))}
      if(PM.from&&!PM.boom){const u=(t-PM.OFF)/(PM.BOOM-PM.OFF);for(let i=0;i<5;i++)pmRibbon(Array.from({length:22},(_,j)=>{const q=Math.max(0,u-.26*(1-j/21)),a=q*13+i*1.2566,d=.62*(.35+.65*j/21);return add(pmFly(q).p,[Math.cos(a)*d,Math.sin(a)*d,0])}),.085,.85*ease(u,0,.10))} // đuôi sao chổi: năm dải khí xoắn quanh đường bay
      for(const d of PM.debris){const e=t-PM.BOOM,at=q=>add(PM.spot,[d.v[0]*q*(1-.3*q),d.v[1]*q*(1-.3*q)-5*q*q,d.v[2]*q]);if(e>0&&e<d.life)pmRibbon(Array.from({length:9},(_,j)=>at(Math.max(0,e-.16*(1-j/8)))),d.w*1.6,1-(e/d.life)**2)} // mảnh khí văng toé ra, kéo vệt
      if(t>PM.LAST&&t<PM.GO+.02&&!PM.hit){const to=pmPoint(1,t),R=pmRadius(); // khí từ trận và từ các huyệt trên bao dồn về lòng bàn tay phải
        for(const m of PM.mote){const src=m.ring?[Math.sin(m.a)*m.r*R,PM.F,-Math.cos(m.a)*m.r*R]:PM.marks[m.m]&&pmMark(PM.marks[m.m]);if(!src)continue;const T0=PM.LAST+.06+m.d,at=q=>{const e=clamp((q-T0)/.30,0,1)**2,p=mix3(src,to,e),b=Math.sin(Math.PI*e);return add(p,[m.s*.45*b,(m.ring?.35:.15)*b,.2*b])},k=(t-T0)/.30;if(k<=0||k>=1.1)continue;pmRibbon(Array.from({length:8},(_,j)=>at(t-.075*(1-j/7))),.026,Math.min(1,k*4)*(1-ease(k,.95,1.1)))}}
    });
    pmSpots(spot=>{for(const f of PM.flash){if(t<f.t)continue;const p=f.p||surface(f.a,f.y);spot(f.k,p,f.r,(t-f.t)/f.life,f.seed,1,1.5,f.d&&add(p,mul(f.d,.5)))}});
    pmPass(1);
  },
  draw3D(o){
    const t=fin.t;if(!PM.hand[6]||t<.04||t>PM.BOOM+PM.OUT-.06)return;
    for(const s of[-1,1]){
      const p=pmHand(s,t),{M,i,z}=pmMat(s,p),H=PM.hand[i],w0=handAt(M,H.w0),el=add(w0,mul(p.a,1.02*z)),C=pmCam(t),sh=add(C.p,pmTurn(C,[s*.62,-1.75,-.55])),l=handAt(M,[0,.32,.10]),A=pmAura(s,t);
      gl.uniform4f(o.uGlow,...l,Math.min(A,.85)*.60);bareArm(o,M,el,sh,PM_SKIN,[.03,.85,.32],H.w0,CUFF_MID);gl.uniform3fv(o.uGlowC,PM_SKIN);drawHand(o,H,M); // khí hắt lên da: bớt đỏ cho ngả xanh chứ không cháy trắng
    }
    gl.uniform4f(o.uGlow,0,0,0,0);
  },
  drawFront(){pmPass(2)},
  draw2D(){ // bên trái: số chưởng cứ gấp đôi thì một hàng chữ; bên phải: đếm từng chưởng
    const t=fin.t,u=pxPerUnit(BR),c=project([0,.1,0]),dx=Math.min(u*1.42,view.W*.35),size=Math.min(u*.42,view.W*.15),n=pmCount();if(t>PM.BOOM+.05)return;
    if(!PM.hit){let k=-1;PM_CALL.forEach((q,i)=>{if(PM.n>=q[0])k=i});if(k>=0){const[v,s]=PM_CALL[k];pmCall(s,clamp(c[0]-dx,size*.7,view.W),clamp(c[1]-u*.25,size*2.2,view.H),size*(1+.05*k),PM.at[v-1],['#e4ffe9','#d2ffdb','#b4ffc4','#94ffb0','#7dffa0'][k],.015+.012*k)}}
    else pmCall('六十四掌',clamp(c[0]-dx,size*.85,view.W),clamp(c[1]-u*.10,size*2.9,Math.max(size*2.9,view.H-size*3.1)),size*1.30,PM.HIT,'#c9ffd2',.05);
    if(n){const q=rushSpot(),z=q.size*(PM.hit?1.45:1);pmNumber(n,q.x+u*.12,q.y,z*1.02,1+.28*PM.pop)}
  },
  progs:[pmP,pmSpotP,pmRibP],
  warm(){const a=keep(PM,'hits','marks','flash','streak');pmInk();pmHan();PM.hits=pmPlan();PM.marks=[{a:0,y:0,t:0,seed:1}];PM.flash=[2,3].map(k=>({k,a:0,y:0,t:PM.FIRST,r:.4,life:9,seed:1}));PM.streak=[{t:PM.FIRST,k:0,pts:[[0,0,1],[0,.2,.6]]}];fin.t=PM.FIRST+.05;return a}
});
