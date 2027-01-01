/* ───────── WebGL ───────── */
// @ts-nocheck
import {$,clamp,lerp,rnd} from '../core/base.ts';
import {opts} from '../ui/actions.ts';
import {tr} from '../core/lang.ts';
import {JOBS,baker,boot,f32,jobsFirst,kept,later,u32} from './bake.ts';
import {add,len,mul,norm,sub} from '../core/math.ts';
import {game,perf} from '../late.ts';
export const AA=!!opts.aa,glc=$('#gl'), gl=glc.getContext('webgl2',{antialias:AA,alpha:false,powerPreference:'high-performance'}); // khử răng cưa chỉ chọn được ngay lúc này, đổi trong Cài đặt thì phải tải lại trang
if(!gl){document.body.innerHTML='<p style="padding:32px;font-size:18px;line-height:1.5">'+tr('noGl')+'</p>';throw new Error('WebGL2 required')}
export const BR=.42, BH=2.5, HALF=BH/2, CHAIN=1.4, SWIVEL=.42;

export const LIGHT=`#version 300 es
precision highp float;
out vec4 o;
vec3 env(vec3 d,float r){
  vec3 c=mix(vec3(.05,.045,.09),vec3(.60,.60,.82),smoothstep(-.8,.95,d.y));
  vec2 h=normalize(d.xz+1e-4); float s=.03+r*.32;
  float band=smoothstep(-.85,-.1,d.y)*(1.-smoothstep(.7,1.,d.y));
  float a=smoothstep(.90-s,.90+s,dot(h,vec2(-.985,.17)));
  float b=smoothstep(.95-s,.95+s,dot(h,vec2(.97,-.24)));
  float k=smoothstep(.93-s,.93+s,dot(d,normalize(vec3(-.35,.72,.6))));
  return c+band*(a*vec3(2.1,2.1,2.5)+b*vec3(1.5,1.45,2.))+k*vec3(3.4,3.2,3.1);
}
float diffuse(vec3 n){return max(dot(n,normalize(vec3(-.42,.68,.6))),0.)*.95+max(dot(n,normalize(vec3(.85,.1,.35))),0.)*.28;}
vec3 ambient(vec3 n){return mix(vec3(.20,.18,.30),vec3(.62,.62,.74),n.y*.5+.5);}
vec3 shade(vec3 alb,vec3 n,vec3 v,float rough,float spec,float ao){
  float fr=spec+(1.-spec)*pow(1.-max(dot(n,v),0.),5.)*(1.-rough*.75);
  return alb*(diffuse(n)+ambient(n))*ao+env(reflect(-v,n),rough)*fr*ao;
}
vec3 skin(vec3 alb,vec3 n,vec3 v,float rough,float ao){ // da: sáng ấm phía đèn chính, ngả tím nhạt phía khuất, khe sâu bị che khỏi đèn chính nên tối hẳn. Số khớp theo ảnh mẫu
  float a=max((dot(n,normalize(vec3(-.42,.68,.6)))-.117)/.883,0.)*.95*smoothstep(-.05,.70,ao),b=max((dot(n,normalize(vec3(.85,.1,.35)))-.117)/.883,0.)*.28,s=mix(.23,1.,ao),f=.015+.985*pow(1.-max(dot(n,v),0.),5.)*(1.-rough*.75);
  vec3 l=a*vec3(1.01,.98,1.02)+b*vec3(.33,.63,.82)+mix(vec3(.23,.26,.43),vec3(.64,.60,.73),n.y*.5+.5);
  return alb*l*pow(vec3(s),vec3(1.04,1.11,1.04))+env(reflect(-v,n),rough)*f*s;
}
vec3 tone(vec3 c){c=(c*(2.51*c+.03))/(c*(2.43*c+.59)+.14);return pow(clamp(c,0.,1.),vec3(1./2.2));}
`;
export const NOISE=`float h1(float n){return fract(sin(n*127.1+.7)*43758.5453);}
float h2(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+1.),f.x),f.y);}
float fb(vec2 p){return vn(p)*.55+vn(p*2.1+7.)*.29+vn(p*4.3+3.)*.16;}`; // nhiễu dùng chung cho các shader
const BAG_VS=`#version 300 es
precision highp float;
in vec3 aP,aN; uniform mat4 uVP,uM; uniform vec4 uD[6],uCr[4]; uniform vec3 uDd[6]; uniform vec2 uBend;
out vec3 vW,vN,vT,vB,vL; out float vK; float K=0.; // K: đang nằm sâu trong nếp nhăn tới đâu
float fold(float x){ x=abs(fract(x)-.5)*2.; return x*x*x*x; } // nếp gấp: đáy nhọn, lưng tròn
vec3 crush(vec3 p,vec3 n){ // bao bị ép bằng lực cực mạnh. uCr: [chỗ trúng, lõm sâu], [hướng lực, bán kính vết lõm], [góc gập thân, sóng ép đã chạy bao xa, sóng cao, độ nhăn], [vặn đáy, đáy văng, -, hạt]. Mọi thứ theo toạ độ bao
  vec3 C=uCr[0].xyz,F=uCr[1].xyz,H=normalize(vec3(F.x,0,F.z)),X=cross(vec3(0,1,0),H); float D=uCr[0].w,R=uCr[1].w,W=uCr[2].w,sd=uCr[3].w;
  vec3 d=p-C,r=p; float z=dot(d,F),x=dot(d,X),s=d.y,q=length(vec2(x,s))/R,a=atan(x,s),f=1.-smoothstep(.12,.74,z),m=smoothstep(-.10,.45,-dot(n,F)),g=exp(-q*q*.95);
  r+=F*D*g*mix(.36,1.,f)+X*x*D*1.75*exp(-q*q*.42)+vec3(0,s,0)*D*.42*exp(-q*q*.8)*f; // mặt trước lõm sâu, mặt sau bị đẩy phồng ra ít hơn, hai bên hông bè ra vì ruột bao bị dồn
  float w=smoothstep(.50,.92,q)*exp(-max(q-.92,0.)*1.35)*m*(.62+.38*sin(a*5.+sd*3.)),c=fold(a*13./6.2831853+.34*sin(a*3.+sd)+.22*sin(q*4.+sd*2.)); // nếp toả ra quanh miệng vết lõm
  float t=abs(s),b=fold((t+.07*cos(x*4.2)+.025*sin(x*13.+sd+s*3.))*5.6+sd),v=smoothstep(.34,.52,t)*exp(-max(t-.52,0.)*2.1)*m; // nếp ngang ở phía bị gập
  r+=n*W*(w*(.020-.075*c)+v*(.012-.052*b)); K=clamp(W*(w*c*1.1+v*b*.85),0.,1.);
  float e=length(vec2(s,${BR}*acos(clamp(-dot(normalize(p.xz+1e-4),H.xz),-1.,1.))))-uCr[2].y; e/=.13; r+=n*uCr[2].z*(exp(-e*e)-.5*exp(-(e+1.8)*(e+1.8))); // sóng ép chạy từ chỗ trúng ra hai đầu
  float k=max(-s-.05,0.),tw=uCr[3].x*k,co=cos(tw),si=sin(tw); r.xz=vec2(co*r.x+si*r.z,-si*r.x+co*r.z);
  float th=uCr[2].x,h=sqrt(s*s+.18),an=th*s/h,y=s-(1.-cos(th))*(s-.4243*atan(s/.4243)),u=dot(r,H); // thân cong quanh chỗ trúng mà không dài ra: tâm lùi theo lực, hai đầu gập về phía mình
  return X*dot(r,X)+vec3(0,C.y+y+(r.y-p.y),0)-H*(sin(th)*(h-.4243)-uCr[3].y*k*k)+u*(H*cos(an)+vec3(0,sin(an),0));
}
vec3 q(vec3 p,vec3 n){
  vec3 r=p;
  for(int i=0;i<6;i++){float a=uD[i].w; vec3 d=p-uD[i].xyz; float d2=dot(d,d),g=exp(-d2/.042),g2=exp(-d2/.17);
    r+=uDd[i]*a*g+n*a*.42*max(g2-g,0.);}
  float y=p.y/1.25; r.xz+=uBend*(1.-y*y); return uCr[1].w>0.?crush(p,n)+r-p:r;
}
void main(){
  vec3 t=cross(vec3(0,1,0),aN); t=dot(t,t)<1e-4?vec3(1,0,0):normalize(t); vec3 b=cross(aN,t);
  vec3 p0=q(aP,aN); vK=K; vec3 pt=q(aP+t*.012,aN)-p0,pb=q(aP+b*.012,aN)-p0; mat3 m=mat3(uM);
  vN=m*normalize(cross(pt,pb)); vT=m*normalize(pt); vB=m*normalize(pb); vL=aP;
  vec4 w=uM*vec4(p0,1); vW=w.xyz; gl_Position=uVP*w;
}`;
const BAG_FS=LIGHT+NOISE+`
in vec3 vW,vN,vT,vB,vL; in float vK; uniform vec3 uCam,uGl[2],uOrbC; uniform sampler2D uGrain,uDecal; uniform int uMode,uTorn,uHurt; uniform vec4 uBox,uEmb[4],uHo[2],uLit,uOrb; uniform sampler2D uDmg; // uHo: lỗ thủng, xem punchHole trong src/target/damage.ts: điểm trên trục và bán kính (0 là không có), hướng trục và độ sáng điện còn sót
float holeR(float a){return 1.+.10*sin(a*3.+1.)+.07*sin(a*7.+2.6)+.045*sin(a*13.+.4);} // mép lởm chởm, cùng công thức với holeR trong src/target/damage.ts
void main(){
  float hd=9.,ha=0.; // khoảng cách tới mép lỗ, góc quanh trục lỗ
  if(uHo[0].w>0.){
    vec3 D=uHo[1].xyz,q=vL-uHo[0].xyz,X=normalize(cross(vec3(0,1,0),D)); float z=dot(q,D); q-=D*z; ha=atan(dot(q,cross(D,X)),dot(q,X)); hd=length(q)-uHo[0].w*holeR(ha);
    if(uTorn==2){ // thành lỗ: cát nén, vành ngoài cháy đen, càng sâu càng tối
      vec3 k=normalize(vN),s=mix(vec3(.50,.35,.19),vec3(.86,.68,.42),vn(vec2(ha*26.,z*150.)))*mix(.20,1.,exp(-z*2.4)); s=mix(vec3(.045,.032,.028),s,smoothstep(.0,.08,z-.05*vn(vec2(cos(ha),sin(ha))*4.)));
      o=vec4(tone(s*(diffuse(k)+ambient(k))*.85+vec3(.04,.34,1.1)*uHo[1].w*(.30+.9*exp(-z*9.))),1); return;
    }
    if(hd<0.)discard;
  }
  float ang=atan(vL.x,vL.z),y=vL.y,ay=abs(y); vec2 uv=vec2(ang*${BR},y);
  vec3 g=texture(uGrain,uv*3.0315).xyz*2.-1.;
  float groove=smoothstep(.016,0.,abs(ay-1.0)), side=smoothstep(.45,.5,length(vL.xz)/${BR}*.5);
  float stitch=(smoothstep(.008,.004,abs(ay-1.03))+smoothstep(.008,.004,abs(ay-.97)))*smoothstep(.28,.36,abs(fract(ang*22.)-.5)*-1.+.72)*side;
  vec3 n=normalize(normalize(vN)+(vT*g.x+vB*g.y)*.30+vB*sign(y)*(ay>1.?-1.:1.)*groove*.55);
  vec3 v=normalize(uCam-vW);
  if(uTorn>0&&dot(vN,v)<0.){ // mặt trong mảnh rách: lớp vải lót
    vec3 k=-normalize(vN); float weave=.88+.12*sin(uv.x*260.)*sin(uv.y*260.);
    o=vec4(tone(vec3(.42,.33,.22)*weave*(diffuse(k)+ambient(k))*.9)*mix(vec3(1.),uOrbC*1.6+.08,min(uOrb.w,1.)),1); return;
  }
  float ao=mix(.55,1.,smoothstep(-1.3,-.3,y))*(1.-groove*.6)*(1.-.72*vK);
  for(int i=0;i<2;i++){vec3 d=vW-uGl[i]; ao*=1.-.72*exp(-dot(d,d)/.075);}
  vec3 col=tone(shade(mix(vec3(.012,.011,.016),vec3(.13,.12,.16),stitch),n,v,.46,.034,ao));
  if(uMode>0){
    vec2 st; float in1=1.;
    float fold=abs(ang)>1.5707963?sign(ang)*3.14159265-ang:ang; // nửa sau soi gương nửa trước
    if(uMode==2) st=vec2(mix(sin(fold),fold,.5)/2.5707963+.5,.5-y/${BH.toFixed(2)});
    else{ st=vec2((${BR}*mix(sin(ang),ang,.5)-uBox.x)/uBox.z*.5+.5,.5-(y-uBox.y)/uBox.w*.5);
      vec2 k=step(vec2(0),st)*step(st,vec2(1)); in1=k.x*k.y*step(abs(ang),2.3); }
    vec4 p=texture(uDecal,st)*in1;
    vec3 pn=normalize(normalize(vN)+(vT*g.x+vB*g.y)*.07);
    float li=.40+.62*diffuse(pn)+.22*ambient(pn).g; li*=mix(1.,ao,.75);
    vec3 sp=env(reflect(-v,pn),.5)*(.018+.10*pow(1.-max(dot(pn,v),0.),4.))*ao;
    col=col*(1.-p.a)+p.rgb*li+sp*p.a;
  }
  if(uHurt>0&&ay<1.24){ // vết hư do phép để lại, xem src/target/damage.ts
    vec2 h=vec2(ang/6.2831853+.5,y/${BH.toFixed(2)}+.5); vec4 m=texture(uDmg,h);
    if(max(max(m.r,m.g),max(m.b,m.a))>.004){
      const float E=1.6/1024.; vec4 mx=texture(uDmg,h+vec2(E,0))-texture(uDmg,h-vec2(E,0)),my=texture(uDmg,h+vec2(0,E))-texture(uDmg,h-vec2(0,E));
      float a=fb(uv*10.),b=fb(uv*36.),burn=clamp(m.r*1.3-.22*b,0.,1.),d=m.g*1.12-(.50+.62*smoothstep(.30,.75,a)+.14*(b-.5)); // d>0: da đã rách; chỗ a cao thì dai, không rách hết cả bao
      vec2 g2=vec2(mx.g+.5*mx.b,my.g+.5*my.b); vec3 k=normalize(n+(vT*g2.x+vB*g2.y)*1.1);
      float wet=m.a*(1.-burn); vec3 wn=normalize(normalize(vN)+(vT*g.x+vB*g.y)*.06-(vT*mx.a+vB*my.a)*1.4); // ướt: sẫm và bóng
      col=mix(col,col*.70,wet)+tone(env(reflect(-v,wn),.06)*(.05+.5*pow(1.-max(dot(wn,v),0.),4.))*ao)*wet*.8;
      col=mix(col,tone(shade(mix(vec3(.16,.15,.165),vec3(.30,.28,.30),b),k,v,.95,.02,ao)),m.b*(1.-.75*burn)*.92); // xước: lộ cốt da nhạt màu
      vec3 ch=mix(vec3(.16,.075,.030),vec3(.016,.012,.011),smoothstep(.10,.42,burn)); ch=mix(ch,vec3(.24,.225,.215),smoothstep(.62,.80,b)*smoothstep(.35,.75,burn)*.55); // cháy: viền nâu, lõi than, lốm đốm tro
      col=mix(col,tone(shade(ch,k,v,1.,.008,ao)),smoothstep(.03,.22,burn));
      float rim=smoothstep(-.10,-.01,d)*step(.02,m.g); col=mix(col,tone(shade(mix(vec3(.36,.33,.34),vec3(.03,.02,.018),burn),k,v,.9,.02,ao)),rim*.9); // mép rách sờn
      float in2=smoothstep(.0,.035,d); vec3 fill=mix(vec3(.62,.44,.24),vec3(.86,.68,.42),vn(uv*190.))*(.62+.38*smoothstep(.02,.35,d))*(1.-.6*clamp(my.g*3.,0.,1.))*mix(1.,.16,smoothstep(.15,.6,burn)); // bên trong: cát, mép trên đổ bóng
      col=mix(col,tone(fill*(diffuse(normalize(vN))+ambient(n))*.80*ao),in2);
      float heat=0.; for(int i=0;i<4;i++){ vec2 e=vec2((ang-uEmb[i].x)*${BR},y-uEmb[i].y)/uEmb[i].z; heat+=uEmb[i].w*exp(-dot(e,e)*1.4); }
      float cr=1.-smoothstep(.0,.05+.10*heat,abs(a-.5)); col+=(vec3(1.,.30,.04)*cr*1.3+vec3(1.,.62,.18)*cr*cr*heat+vec3(.8,.16,.02)*rim*(1.-in2))*heat*smoothstep(.06,.30,burn); // than còn đỏ
    }
  }
  if(hd<.42){ // quanh miệng lỗ: da cháy, mép sờn, hình sét hằn toả ra, còn sáng điện rồi nguội dần
    float b=fb(uv*36.),e=uHo[1].w,z=0.; col=mix(col,tone(shade(mix(vec3(.030,.024,.024),vec3(.011,.009,.011),b),n,v,.95,.01,ao)),(1.-smoothstep(.015,.11,hd+.07*(fb(uv*13.)-.5)))*.94);
    col=mix(col,tone(shade(mix(vec3(.22,.19,.18),vec3(.42,.38,.36),b),n,v,.9,.02,ao)),1.-smoothstep(.004,.013,hd));
    for(int i=0;i<2;i++){ float f=float(i),N=9.+8.*f,k=(ha/6.2831853+.5)*N+(vn(vec2(cos(ha),sin(ha))*3.+hd*11.+f*7.)-.5)*1.5,ln=(.30-.15*f)*(.45+.75*h1(mod(floor(k),N)+f*20.)),w=.0045*(1.-hd/ln)+.0006;
      z=max(z,(1.-smoothstep(w,w+.003,abs(fract(k)-.5)/N*6.2831853*(hd+uHo[0].w)))*step(hd,ln)); }
    col=mix(col,tone(shade(vec3(.30,.29,.33),n,v,.9,.02,ao)),z*.55*(1.-min(e,1.)))+(vec3(.10,.50,1.)*z*1.6+vec3(.6,.85,1.)*z*e+vec3(.03,.22,.9)*exp(-hd*14.)*.8)*e;
  }
  if(uLit.w>0.)col+=uLit.rgb*uLit.w*exp(-(y+1.25)*.95)*(.10+.95*pow(1.-max(dot(n,v),0.),2.)); // ánh sáng hắt từ dưới sàn lên, viền bao sáng nhất
  if(uOrb.w>0.){ vec3 l=uOrb.xyz-vW; float d=dot(l,l); l/=sqrt(d); col+=uOrbC*uOrb.w*(.16*max(dot(n,l),0.)+1.1*pow(max(dot(reflect(-v,n),l),0.),14.)+.10*pow(1.-max(dot(n,v),0.),3.))*(1.-.6*vK)/(.22+d*.55); } // quả cầu năng lượng ở gần: uOrb: vị trí, độ sáng
  o=vec4(col,1);
}`;
const SHARD_VS=`#version 300 es
precision highp float;
in vec3 aP,aN; in vec4 aC; uniform mat4 uVP,uM; uniform float uT; uniform vec3 uHit;
out vec3 vW,vN,vT,vB,vL; out float vK;
void main(){ vK=0.; // mỗi mảnh bay và xoay quanh tâm riêng (aC.xyz), hạt ngẫu nhiên aC.w
  vec3 r=fract(sin(vec3(aC.w*12.99,aC.w*78.23,aC.w*37.72))*43758.55)*2.-1., rad=normalize(vec3(aC.x,0,aC.z)+1e-3), dh=aC.xyz-uHit;
  float near=exp(-dot(dh,dh)/.45), a=uT*(2.5+5.*abs(r.x))*sign(r.y), c=cos(a), s=sin(a);
  vec3 v=rad*(2.4+near*2.4+r.y*.7)+vec3(r.x*.9,1.5+r.y*1.3+near*1.1,r.z*.5), k=normalize(r+vec3(.01,0,0));
  mat3 R=mat3(c)+(1.-c)*outerProduct(k,k)+s*mat3(0,k.z,-k.y,-k.z,0,k.x,k.y,-k.x,0);
  vec3 t=cross(vec3(0,1,0),aN); t=dot(t,t)<1e-4?vec3(1,0,0):normalize(t); mat3 m=mat3(uM)*R;
  vN=m*aN; vT=m*t; vB=m*cross(aN,t); vL=aP;
  vec3 w=(uM*vec4(aC.xyz+R*(aP-aC.xyz),1)).xyz+mat3(uM)*v*(1.-exp(-1.3*uT))/1.3; w.y-=4.6*uT*uT;
  vW=w; gl_Position=uVP*vec4(w,1);
}`;
const SAND_VS=`#version 300 es
precision highp float;
in vec3 aP,aN; uniform mat4 uVP,uM; uniform float uT,uPx; uniform vec3 uHit; uniform highp int uDust; out vec4 vC;
void main(){
  vec3 rad=normalize(vec3(aP.x,0,aP.z)+1e-3); float e=fract(aN.x*7.3+aN.z*3.1), near=exp(-dot(aP-uHit,aP-uHit)/.5), t=max(uT-(uDust>0?0.:.10*e),0.);
  vec3 v=rad*(.35+1.9*e*(.35+near))+aN*vec3(.75,.8,.75)+vec3(0,.5+1.6*near*e,0); float size;
  vec3 w=(uM*vec4(aP,1)).xyz;
  if(uDust>0){ w+=v*.8*(1.-exp(-2.2*t))/2.2+vec3(0,-.25*t,0); size=.50+.85*(1.-exp(-2.*t))+.2*e; vC=vec4(.87,.76,.59,.62*smoothstep(0.,.03,uT)*exp(-2.2*t)); }
  else{ w+=v*(1.-exp(-1.5*t))/1.5; w.y-=4.4*t*t; size=.020+.030*e; vC=vec4(mix(vec3(.72,.54,.31),vec3(.97,.84,.60),fract(e*5.7)),1); }
  gl_Position=uVP*vec4(w,1); gl_PointSize=size*uPx/gl_Position.w;
}`;
const SAND_FS=`#version 300 es
precision highp float; in vec4 vC; out vec4 o; uniform highp int uDust;
void main(){ vec2 d=gl_PointCoord*2.-1.; float r=dot(d,d); if(r>1.)discard;
  if(uDust>0){float a=vC.a*(1.-r)*(1.-r); o=vec4(vC.rgb*a,a);} else o=vec4(vC.rgb*(1.06-.30*(d.y*.5+.5)-.18*r),1); }`;
export const OBJ_VS=`#version 300 es
precision highp float;
in vec3 aP,aN; in float aA; uniform mat4 uVP,uM; out vec3 vW,vN,vL,vLN; out float vA;
void main(){vec4 w=uM*vec4(aP,1);vW=w.xyz;vN=mat3(uM)*aN;vL=aP;vLN=aN;vA=aA;gl_Position=uVP*w;}`;
export const OBJ_FS=LIGHT+`
in vec3 vW,vN,vL,vLN; in float vA; uniform vec3 uCam; uniform float uAlpha; uniform int uKind; uniform mat4 uM; uniform vec4 uGlow,uJp[12]; uniform vec3 uGlowC,uDim,uNp[5],uNd[5],uNn[5],uJd[12]; uniform float uNw[5]; uniform sampler2D uGrain;
void main(){
  vec3 n=normalize(vN),v=normalize(uCam-vW),c;
  if(uKind==0){ // găng
    vec3 w=pow(abs(vLN),vec3(4)); w/=w.x+w.y+w.z;
    vec2 gx=texture(uGrain,vL.yz*6.).xy*2.-1.,gy=texture(uGrain,vL.xz*6.).xy*2.-1.,gz=texture(uGrain,vL.xy*6.).xy*2.-1.;
    vec3 bump=vec3(0,gx.x,gx.y)*w.x+vec3(gy.x,0,gy.y)*w.y+vec3(gz.x,gz.y,0)*w.z;
    float z=vL.z, wrist=smoothstep(.010,0.,abs(z+.175)), arc=smoothstep(.0065,0.,abs(z-.045+vL.x*vL.x*2.2))*smoothstep(.02,.07,vLN.y)*smoothstep(.125,.105,vL.x);
    float hem=smoothstep(.006,0.,abs(z+.315));
    float seam=max(max(wrist*.8,arc),hem);
    n=normalize(n+normalize(mat3(uM)*(bump+1e-5))*length(bump)*.16);
    float ao=mix(.35,1.,vA)*(1.-seam*.55);
    if(z<-.362) ao*=.12;
    c=shade(vec3(.40,.006,.010),n,v,.30,.028,ao);
  }else if(uKind==1){ // tay áo
    c=shade(vec3(.013,.011,.026),n,v,1.,.01,1.);
  }else if(uKind==6){ // hạt tơ vàng ở đầu ngón, cắt mảng như dây
    float f=dot(n,v); c=mix(vec3(.05,.018,.0),mix(vec3(.95,.42,.02),vec3(1.7,1.45,.95),smoothstep(.80,.86,f)),smoothstep(.40,.48,f));
  }else if(uKind==7){ // cẳng tay trần, cùng màu da với bàn tay
    c=skin(mix(vec3(.66,.28,.17),vec3(.68,.29,.19),smoothstep(.1,-.8,vLN.y)),n,v,.58,vA);
  }else if(uKind==5){ // tay trần nắn được: móng theo vị trí từng ngón. Da mượt, lưng ngón không kẻ nếp, khớp chỉ ửng hồng nhẹ; phía lòng ngón còn nếp mờ
    vec3 a=mix(vec3(.66,.28,.17),vec3(.68,.29,.19),smoothstep(.1,-.8,vLN.y)); float j=0.,k=0.,nail=0.;
    for(int i=0;i<12;i++){ vec3 q=vL-uJp[i].xyz; float s=dot(q,uJd[i])/uJp[i].w,on=1.-smoothstep(1.15,1.6,length(q)/uJp[i].w); k=max(k,exp(-s*s*3.5)*on); j=max(j,exp(-s*s*90.)*on); }
    float in1=1.-smoothstep(-.55,-.05,vLN.y); a=mix(a,a*vec3(1.04,.92,.90),k*.35*(1.-in1)); j*=.30*in1;
    for(int i=0;i<5;i++){ vec3 q=vL-uNp[i]; float s=dot(q,uNd[i]),w=length(q-uNd[i]*s-uNn[i]*dot(q,uNn[i])); nail=max(nail,smoothstep(1.12,.90,length(vec2(w/uNw[i],(s-.002)/(uNw[i]*1.27))))*smoothstep(.35,.65,dot(vLN,uNn[i]))*step(0.,dot(q,uNn[i]))*step(dot(q,uNn[i]),.055)); } // chỉ phía có móng, kẻo màu móng in cả lên lòng bàn tay khi ngón cái gập sát vào
    vec3 th=vL-uNp[4]; float pm=smoothstep(-.35,-.75,vLN.y)*smoothstep(.034,.046,length(th-uNd[4]*clamp(dot(th,uNd[4]),-.10,0.))); vec2 q=vL.xz-vec2(.105,-.055); // đường chỉ tay, không kẻ đè lên ngón cái
    j=max(j,.75*pm*smoothstep(.0052,.0014,abs(length(q*vec2(1.,.82))-.098))*step(q.x,.0)*step(vL.z,.075)*smoothstep(-.145,-.105,vL.z));
    j=max(j,.70*pm*smoothstep(.0050,.0014,abs(vL.z-.060-.9*vL.x*vL.x+.20*vL.x))*smoothstep(-.115,-.09,vL.x)*smoothstep(.075,.045,vL.x));
    a=mix(a,vec3(.90,.58,.50),nail*.85); a*=1.-.34*j;
    c=skin(a,n,v,mix(.58,.34,nail),vA);
  }else{ // kim loại
    c=vec3(.80,.80,.86)*env(reflect(-v,n),.12)*.75+vec3(.05);
  }
  c*=1.-uDim; // tối đi theo màu của cảnh (đêm, dưới nước), để yên là 0
  if(uGlow.w>0.){vec3 l=uGlow.xyz-vW; float d=length(l); c+=uGlowC*uGlow.w*(.25+.75*max(dot(n,l/d),0.))/(.35+3.2*d*d)*(uKind==1?.35:1.)*.62;}
  o=vec4(tone(c)*uAlpha,uAlpha);
}`;
export const BG_VS=`#version 300 es
void main(){vec2 p=vec2((gl_VertexID<<1)&2,gl_VertexID&2);gl_Position=vec4(p*2.-1.,0,1);}`;
const BG_FS=`#version 300 es
precision highp float; out vec4 o; uniform vec2 uC,uRes; uniform float uRot,uHit,uRage,uWave; uniform vec2 uDark; // uDark: sàn đấu tối tới đâu, tối sầm thêm lúc parry chuẩn
void main(){
  vec2 d=gl_FragCoord.xy-uC; float r=length(d),m=min(uRes.x,uRes.y),a=atan(d.y,d.x)+uRot;
  float w=sin(a*17.)+.10+uHit*.35; float aa=17./max(r,1.)*1.1;
  float ray=smoothstep(-aa,aa,w);
  vec3 A=mix(vec3(.800,.798,.955),vec3(1.,.66,.60),uRage),B=mix(vec3(.918,.916,.992),vec3(1.,.90,.86),uRage);
  A=mix(A,mix(vec3(.060,.052,.150),vec3(.155,.018,.040),uRage),uDark.x);B=mix(B,mix(vec3(.115,.100,.265),vec3(.360,.050,.060),uRage),uDark.x);
  vec3 c=mix(A,B,ray); c=mix(c,B*(1.+uDark.x*.9),smoothstep(.55,.0,r/m)*.75);
  c*=1.-.13*smoothstep(.45,1.15,r/m); c=mix(c,mix(vec3(1),vec3(1.,.62,.36),uDark.x),uHit*.35*smoothstep(1.,.0,r/m)); c*=1.-.82*uDark.y;
  if(uWave>0.)c=mix(c,vec3(1),smoothstep(.13,.0,abs(r/m-uWave*1.7))*(1.-uWave));
  o=vec4(c,1);
}`;
export const STAR_VS=`#version 300 es
uniform vec4 uQ; out vec2 vP; void main(){vP=vec2(gl_VertexID&1,gl_VertexID>>1)*2.-1.;gl_Position=vec4(uQ.xy+vP*uQ.zw,0,1);}`;
const STAR_FS=`#version 300 es
precision highp float; in vec2 vP; out vec4 o; const vec3 GOLD=vec3(1.,.878,.349); uniform vec4 uS; uniform vec3 uTint; uniform sampler2D uTex; // uS: số thứ tự mẫu, góc xoay, lật gương, độ mờ; uTint: màu thay cho dải vàng
void main(){
  float c=cos(uS.y),s=sin(uS.y); vec2 p=mat2(c,s,-s,c)*vP; p.x*=uS.z; if(max(abs(p.x),abs(p.y))>.995)discard;
  vec2 q=vec2(mod(uS.x,3.),floor(uS.x/3.)); vec4 t=texture(uTex,(q+p*.5+.5)/vec2(3.,2.)); t.rgb+=(uTint-GOLD)*clamp((t.r-t.b)/(GOLD.r-GOLD.b),0.,1.); o=t*uS.w;
}`;
/* Shader dịch ở nền. program() chỉ ghi lại mã; queueProgs() mới đưa cho trình duyệt dịch, khi nào xong (P.ready) thì P.p và P.u mới có, trước đó p là null và u rỗng.
   Có KHR_parallel_shader_compile thì gửi đi hết một lượt rồi hỏi thăm, không chặn khung hình; không có thì mỗi lần dịch một cái, lúc rảnh.
   Chỉ số attribute gán sẵn bằng tên (aP 0, aN 1, aA 2, aC 3, aR 4) nên dựng lưới được cả khi shader chưa dịch xong */
export const PSC=gl.getExtension('KHR_parallel_shader_compile'),progQ=[],PROGS=[]; // PROGS: mọi program đã khai, để không cái nào bị bỏ quên không dịch
export function program(vs,fs,slow=false){const P={vs,fs,slow, // slow: shader dịch mất vài giây, luôn xếp cuối hàng
  h:null,sh:null,p:null,u:{},ready:false,failed:false,urgent:false};PROGS.push(P);return P}
function compileProg(P){ // chỉ gửi đi, không hỏi trạng thái nên không phải đợi
  if(P.h)return;const p=P.h=gl.createProgram();
  P.sh=[[gl.VERTEX_SHADER,P.vs],[gl.FRAGMENT_SHADER,P.fs]].map(([t,s])=>{const h=gl.createShader(t);gl.shaderSource(h,s);gl.compileShader(h);gl.attachShader(p,h);return h});
  ['aP','aN','aA','aC','aR'].forEach((a,i)=>gl.bindAttribLocation(p,i,a));gl.linkProgram(p);
}
function finishProg(P){ // đọc kết quả. Chưa xong mà gọi thì trình duyệt đứng đợi
  if(P.ready||P.failed||gl.isContextLost())return;const p=P.h;
  if(!gl.getProgramParameter(p,gl.LINK_STATUS)){P.failed=true;throw new Error('shader: '+[...P.sh.map(s=>gl.getShaderInfoLog(s)),gl.getProgramInfoLog(p)].filter(Boolean).join('\n'))}
  const u={};for(let i=0,n=gl.getProgramParameter(p,gl.ACTIVE_UNIFORMS);i<n;i++){const k=gl.getActiveUniform(p,i).name.replace('[0]','');u[k]=gl.getUniformLocation(p,k)}
  Object.assign(P,{p,u,ready:true,vs:null,fs:null,sh:null});
}
let progT=0;
export function queueProgs(list,front){ // xếp vào hàng dịch; front: chen lên đầu (đòn hay thế người chơi vừa bấm)
  const add=list.filter(P=>!P.ready&&!P.failed);
  if(front)for(const P of add.slice().reverse()){const i=progQ.indexOf(P);if(i>=0)progQ.splice(i,1);progQ.unshift(P)}
  else for(const P of add)if(!progQ.includes(P))progQ.push(P);
  if(PSC&&(boot.on||front))add.forEach(compileProg);
  clearTimeout(progT);progT=setTimeout(pumpProgs,0);
}
/* Lúc loading, queueProgs gửi dịch một lượt những shader cần để vào game. Phần còn lại (sau khi đã vào, hoặc boot.rest) thì pumpProgs gửi từng cái một, lúc người chơi không đấm */
export function pumpProgs(){
  if(!progQ.length)return;progT=setTimeout(pumpProgs,PSC?30:boot.on||progQ[0].urgent?0:120); // hẹn trước, lỗi dịch ném ra không làm đứng cả hàng
  const idle=boot.on||progQ[0].urgent||!game.busy&&performance.now()-game.last>=600;
  if(PSC){const sent=progQ.filter(P=>P.h);if(!sent.length){if(idle)compileProg(progQ[0]);return}
    perf.skip=Math.max(perf.skip,5); // còn đang dịch thì khung hình chậm chưa nói lên máy yếu
    for(const P of sent)if(gl.getProgramParameter(P.h,PSC.COMPLETION_STATUS_KHR)){progQ.splice(progQ.indexOf(P),1);finishProg(P)}return}
  if(!idle)return; // không có extension: đang đánh thì đợi
  const P=progQ.shift();perf.skip=Math.max(perf.skip,5);compileProg(P);finishProg(P);
}

export const isReady=o=>(o.progs||[]).every(P=>P.ready)&&!JOBS.some(j=>j.id===o.id)&&(!o.ready||o.ready()); // thế hoặc finisher đã dùng được chưa: progs là shader riêng, JOBS là lưới và tiếng đang dựng, ready() là thứ khác phải tải (ảnh)
export const hurry=o=>{queueProgs(o.progs||[],true);jobsFirst(o.id)}; // người chơi vừa bấm mà chưa xong: làm phần của nó trước
export function mesh(P,N,I,A){
  const vao=gl.createVertexArray();gl.bindVertexArray(vao);
  const attr=(i,d,n)=>{gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ARRAY_BUFFER,f32(d),gl.STATIC_DRAW);gl.enableVertexAttribArray(i);gl.vertexAttribPointer(i,n,gl.FLOAT,false,0,0)};
  attr(0,P,3);attr(1,N,3);if(A)attr(2,A,1);else gl.vertexAttrib1f(2,1);
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,u32(I),gl.STATIC_DRAW);
  return{vao,n:I.length};
}
export const keptMesh=(...a)=>{const d=kept(...a);return mesh(d.P,d.N,d.I,d.A)}; // lưới dựng ở luồng phụ, xem baker() trong src/engine/bake.ts
export const draw=m=>{gl.bindVertexArray(m.vao);gl.drawElements(gl.TRIANGLES,m.n,gl.UNSIGNED_INT,0)};
export const grid=(rows,cols,fn)=>{const P=[],N=[],I=[];for(let i=0;i<=rows;i++)for(let j=0;j<=cols;j++){const[p,n]=fn(i/rows,j/cols);P.push(...p);N.push(...n)}
  for(let i=0;i<rows;i++)for(let j=0;j<cols;j++){const a=i*(cols+1)+j,b=a+cols+1;I.push(a,b,a+1,b,b+1,a+1)}return mesh(P,N,I)};

/* Bao cát: tiện tròn từ biên dạng */
const bagShape=(()=>{
  const c=.085,pf=[];
  for(const r of[0,.12,.24])pf.push([r,-HALF,0,-1]);
  for(let i=0;i<=8;i++){const a=-Math.PI/2+i/8*Math.PI/2;pf.push([BR-c+c*Math.cos(a),-HALF+c+c*Math.sin(a),Math.cos(a),Math.sin(a)])}
  for(let i=1;i<64;i++)pf.push([BR,lerp(-HALF+c,HALF-c,i/64),1,0]);
  for(let i=0;i<=8;i++){const a=i/8*Math.PI/2;pf.push([BR-c+c*Math.cos(a),HALF-c+c*Math.sin(a),Math.cos(a),Math.sin(a)])}
  for(const r of[.24,.12,0])pf.push([r,HALF,0,1]);
  // bắt đầu từ mặt sau để đường nối nằm khuất
  return[pf.length-1,72,(u,v)=>{const q=pf[Math.round(u*(pf.length-1))],a=v*2*Math.PI+Math.PI,s=Math.sin(a),k=Math.cos(a);return[[q[0]*s,q[1],q[0]*k],[q[2]*s,q[3],q[2]*k]]}];
})();
export const bagMesh=grid(...bagShape);
/* Bao vỡ: chia vỏ bao thành các mảnh rách; phần cổ bao còn dính lại trên xích */
export const [stumpMesh,shardMesh]=(()=>{
  const[rows,cols,fn]=bagShape,seeds=[],TOP=.93;
  for(let i=0;i<9;i++)for(let j=0;j<6;j++){const a=(j+rnd(.1,.9)+(i%2)*.5)/6*2*Math.PI;seeds.push([BR*Math.sin(a),lerp(-HALF+.02,TOP,(i+rnd(.15,.85))/9),BR*Math.cos(a)])}
  seeds.push([.12,-HALF,.05],[-.15,-HALF,-.08]);
  const cells=seeds.map(()=>({P:[],N:[],c:[0,0,0],n:0})),stump={P:[],N:[],c:[0,0,0],n:0};
  const tri=(a,b,c)=>{
    const m=mul(add(add(a[0],b[0]),c[0]),1/3),g=Math.atan2(m[0],m[2]);let cell=stump;
    if(m[1]<TOP+.05*Math.sin(g*5+1)+.04*Math.sin(g*13)+rnd(-.02,.02)){let bd=9;seeds.forEach((q,i)=>{const d=len(sub(m,q))+rnd(0,.012);if(d<bd){bd=d;cell=cells[i]}})}
    for(const v of[a,b,c]){cell.P.push(...v[0]);cell.N.push(...v[1])}cell.c=add(cell.c,m);cell.n++};
  for(let i=0;i<rows;i++)for(let j=0;j<cols;j++){const a=fn(i/rows,j/cols),b=fn((i+1)/rows,j/cols),c=fn(i/rows,(j+1)/cols),d=fn((i+1)/rows,(j+1)/cols);tri(a,b,c);tri(b,d,c)}
  const build=list=>{const P=[],N=[],C=[];list.forEach((k,i)=>{if(!k.n)return;const c=mul(k.c,1/k.n);for(const x of k.P)P.push(x);for(const x of k.N)N.push(x);for(let j=0;j<k.n*3;j++)C.push(...c,i+1.37)});
    const m=mesh(P,N,Array.from({length:P.length/3},(_,i)=>i));gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(C),gl.STATIC_DRAW);gl.enableVertexAttribArray(3);gl.vertexAttribPointer(3,4,gl.FLOAT,false,0,0);return m};
  return[build([stump]),build(cells)];
})();
export const SAND=3200,DUST=44;
export const sandMesh=(()=>{const P=[],N=[];for(let i=0;i<SAND+DUST;i++){const a=rnd(0,6.283),q=Math.sqrt(Math.random())*(BR-.03);P.push(q*Math.sin(a),rnd(-HALF+.05,.95),q*Math.cos(a));N.push(rnd(-1,1),rnd(-1,1),rnd(-1,1))}return mesh(P,N,[0])})();
export const linkMesh=grid(28,8,(u,v)=>{ // mắt xích
  const a=u*2*Math.PI,s=.020,b=.024,t=.0085,cx=Math.cos(a),sz=Math.sin(a),off=sz>=0?s:-s,w=v*2*Math.PI;
  const n=[cx*Math.cos(w),Math.sin(w),sz*Math.cos(w)];return[[b*cx+t*n[0],t*n[1],b*sz+off+t*n[2]],n]});
export const armMesh=grid(1,28,(u,v)=>{const a=v*2*Math.PI,c=Math.cos(a),s=Math.sin(a);return[[c,s,u],[c,s,0]]});
export const ballMesh=grid(16,24,(u,v)=>{const a=v*2*Math.PI,b=u*Math.PI,n=[Math.sin(b)*Math.cos(a),Math.cos(b),Math.sin(b)*Math.sin(a)];return[n,n]});

/* Găng: khối SDF rồi dựng lưới bằng surface nets. x = phía ngón cái, y = mu bàn tay, z = hướng đấm */
//@dung luoi
export const packMesh=(P,N,I,A)=>({P:f32(P),N:f32(N),I:u32(I),A:f32(A)}); // lưới gọn lại thành mảng số có kiểu
export const root=(a,b,c=0)=>Math.sqrt(a*a+b*b+c*c); // Math.hypot chậm hơn nhiều khi gọi hàng trăm nghìn lần
export const smin=(a,b,k)=>{const h=Math.max(k-Math.abs(a-b),0)/k;return Math.min(a,b)-h*h*k*.25};
export const ell=(x,y,z,cx,cy,cz,rx,ry,rz)=>{x-=cx;y-=cy;z-=cz;const a=root(x/rx,y/ry,z/rz),b=root(x/rx/rx,y/ry/ry,z/rz/rz);return b<1e-6?-Math.min(rx,ry,rz):a*(a-1)/b};
export const cap=(x,y,z,A,B,r1,r2)=>{const bx=B[0]-A[0],by=B[1]-A[1],bz=B[2]-A[2],px=x-A[0],py=y-A[1],pz=z-A[2];
  const t=clamp((px*bx+py*by+pz*bz)/(bx*bx+by*by+bz*bz),0,1);return root(px-bx*t,py-by*t,pz-bz*t)-lerp(r1,r2,t)};
//@het
//@dung gang
const gloveSDF=(()=>{
  return(x,y,z)=>{
    let d=smin(ell(x,y,z,-.005,.018,.0,.158,.130,.225),ell(x,y,z,-.012,.022,.130,.176,.150,.160),.09);
    d=smin(d,cap(x,y,z,[-.095,-.080,.105],[.070,-.080,.110],.083,.083),.045);
    const th=smin(cap(x,y,z,[.085,-.020,-.125],[.178,-.022,.000],.058,.064),cap(x,y,z,[.178,-.022,.000],[.158,-.040,.135],.064,.056),.03);
    d=smin(d,th,.020);
    let c=cap(x,y*1.06,z,[0,0,-.10],[0,0,-.40],.108,.140);
    const e=-(z+.37);c=Math.max(c,e)+Math.max(0,.015-Math.abs(c-e))*.3;
    d=smin(d,c,.05);
    return d+.007*Math.exp(-(((z+.175)/.022)**2))+.003*Math.exp(-(((z+.315)/.020)**2));
  };
})();
const gloveData=()=>netData(gloveSDF,[-.27,-.24,-.41],[.29,.24,.34],.0125);
//@het

//@dung luoi
export function netData(sdf,mn,mx,c,e=.003){ // trả về lưới còn ở dạng mảng số: P điểm, N pháp tuyến, A bóng khe, I tam giác. e: tầm lấy pháp tuyến, lớn thì chỗ gập đổ bóng mềm hơn
  const n=mn.map((a,i)=>Math.ceil((mx[i]-a)/c)+1),[nx,ny,nz]=n;
  const F=new Float32Array(nx*ny*nz),ID=new Int32Array(nx*ny*nz).fill(-1),at=(x,y,z)=>x+nx*(y+ny*z);
  const S=4,far=c*S*1.6; // chia khối 4x4x4: khối nào nằm xa bề mặt thì khỏi tính từng điểm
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
//@het
baker('glove','toan luoi gang',gloveData);export let gloveMesh=null;later('glove',()=>{gloveMesh=keptMesh('glove')});

export const bagP=program(BAG_VS,BAG_FS),objP=program(OBJ_VS,OBJ_FS),bgP=program(BG_VS,BG_FS),starP=program(STAR_VS,STAR_FS),shardP=program(SHARD_VS,BAG_FS),sandP=program(SAND_VS,SAND_FS),bgVAO=gl.createVertexArray();

/* Vành gai lúc đấm trúng, kiểu truyện tranh: các mảng mực gai nhọn đứt đoạn, lót dải vàng bên trong, ở giữa để trống cho nắm đấm.
   Vẽ sẵn sáu mẫu bằng nét cong vào một tấm ảnh, lúc đấm chỉ việc dán lên và xoay ngẫu nhiên */
export const BURSTS=[[3,1,3,2],[2,3,1,3],[3,2,3,1],[1,3,2,3],[3,3,1,2],[2,2,3,2]]; // mỗi mẫu: số gai của từng mảng, giữa hai mảng là chỗ hở
export const burstTex=(()=>{
  const Z=640,cv=document.createElement('canvas');cv.width=Z*3;cv.height=Z*2;const g=cv.getContext('2d');let sd=11;const rn=(a,b)=>a+(sd=sd*16807%2147483647)/2147483647*(b-a),at=(r,a)=>[r*Math.cos(a),r*Math.sin(a)];
  BURSTS.forEach((groups,k)=>{
    g.setTransform(Z*.47,0,0,Z*.47,Z*(k%3+.5),Z*((k/3|0)+.5));g.lineJoin='miter';g.miterLimit=5;
    const gap=.62,step=2*Math.PI/(groups.reduce((a,b)=>a+b)+gap*groups.length),shapes=[];let a=rn(0,6);
    for(const n of groups){
      const t=[];for(let i=0;i<n;i++){t.push({a:a+rn(-.13,.13)*step,r:(n===1?.80:i===(n>>1)?.98:.88)*rn(.93,1.02)});a+=step}a+=gap*step;
      const p=t[0],q=t[n-1],e0=[p.a-step*(n===1?.50:.66),.60],e1=[q.a+step*(n===1?.50:.66),.60]; // hai đuôi nhọn
      // đường gai: từ đuôi này qua từng đỉnh tới đuôi kia, giữa hai đỉnh võng vào. k: thu ngắn đỉnh, v: chỗ võng, o: lệch
      const line=(k,v,o,back)=>{const P=[[e0[0],e0[1]],...t.map(s=>[s.a,s.r*k]),[e1[0],e1[1]]];if(back)P.reverse();
        P.forEach(([b,r],i)=>{const[x,y]=at(r,b),end=i===0||i===P.length-1,d=end?0:o;if(!i){if(!back)g.moveTo(x,y);return}
          const[b0]=P[i-1],tail=i===1||i===P.length-1,m=tail?lerp(i===1?b0:b,i===1?b:b0,.62):(b0+b)/2,[cx,cy]=at(tail?v+.10:v,m);g.quadraticCurveTo(cx+o,cy+o*1.3,x+d,y+d*1.3)})};
      shapes.push({ink(){g.beginPath();line(1,.40,0);line(.745,.335,0,true);g.closePath()},gold(){g.beginPath();line(.97,.42,0);line(.555,.215,.022,true);g.closePath()}});
    }
    g.strokeStyle='#fff';g.lineWidth=.034;for(const s of shapes){s.ink();g.stroke()} // viền trắng mảnh, để gai mực vẫn rõ trên bao đen
    g.fillStyle='#ffe059';for(const s of shapes){s.gold();g.fill()}g.fillStyle='#1b1730';for(const s of shapes){s.ink();g.fill()}
  });
  const t=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,t);gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,true);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,cv);gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,false);
  gl.generateMipmap(gl.TEXTURE_2D);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);return t;
})();

/* Vân da: các ô Voronoi lặp liền mạch, đổi sang normal map */
(()=>{
  const S=256,C=26,pts=[];for(let i=0;i<C*C;i++)pts.push([Math.random(),Math.random()]);
  const h=new Float32Array(S*S);
  for(let y=0;y<S;y++)for(let x=0;x<S;x++){const u=x/S*C,v=y/S*C,cx=u|0,cy=v|0;let a=9,b=9;
    for(let j=-1;j<2;j++)for(let i=-1;i<2;i++){const p=pts[((cy+j+C)%C)*C+(cx+i+C)%C],d=Math.hypot(cx+i+p[0]-u,cy+j+p[1]-v);if(d<a){b=a;a=d}else if(d<b)b=d}
    h[y*S+x]=Math.min((b-a)*1.6,.55)}
  const D=new Uint8Array(S*S*4),H=(x,y)=>h[((y+S)%S)*S+(x+S)%S];
  for(let y=0;y<S;y++)for(let x=0;x<S;x++){const dx=(H(x-1,y)-H(x+1,y))*1.6,dy=(H(x,y-1)-H(x,y+1))*1.6,l=Math.hypot(dx,dy,1),i=(y*S+x)*4;D[i]=(dx/l*.5+.5)*255;D[i+1]=(dy/l*.5+.5)*255;D[i+2]=(1/l*.5+.5)*255;D[i+3]=255}
  gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,gl.createTexture());
  gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,S,S,0,gl.RGBA,gl.UNSIGNED_BYTE,D);gl.generateMipmap(gl.TEXTURE_2D);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);
})();
export const decalTex=gl.createTexture();
gl.activeTexture(gl.TEXTURE1);gl.bindTexture(gl.TEXTURE_2D,decalTex);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,1,1,0,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array(4));
export const aniso=gl.getExtension('EXT_texture_filter_anisotropic');

