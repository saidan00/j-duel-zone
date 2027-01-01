/* ───── Đoạn kết của Punch Seriously: cú đấm hất bao bay tít tới chân trời, sóng xung kích xẻ đôi biển mây hai bên, để lại một đường trời trống, rồi bao nổ tung ở cuối đường ─────
   Mọi mốc giờ tính bằng giây từ lúc nắm đấm chạm bao (spT). Mây là khối thật, dò theo tia trong nửa độ phân giải; đơn vị mây bằng 12 đơn vị cảnh */
// @ts-nocheck
import {REDUCED,clamp,rnd} from '../../core/base.ts';
import {L,Rt,opts} from '../../ui/actions.ts';
import {add,len,m3m,mix3,mul,norm,rotAxis,sub} from '../../core/math.ts';
import {BG_VS,BR,NOISE,bgVAO,gl,glc,program} from '../../engine/webgl.ts';
import {fx,project,pxPerUnit,view} from '../../engine/view.ts';
import {hold,target} from '../../target/target.ts';
import {defeat} from '../../scenes/battle.ts';
import {blendPose,clonePose,hands,idlePose} from '../../stances/hands.ts';
import {game,quake} from '../../scenes/game.ts';
import {burst,chainSound,cueSound,live,tone} from '../../engine/audio.ts';
import {ease,endFinisher,fin,freeHands,overlay,takeHands} from '../finisher.ts';
import {SPL,spLaunch} from './launch.ts';
export const SP={OFF:.23,GLINT:1.24,BOOM:1.60,WAVE:.36,OUT:2.80,LATE:.55, V:150, D:[0,.0898,-.9960], t0:-1,ev:0,from:null,fist:null,left:null,debris:[],cues:[],seed:1,tex:null,fb:null,map:null,w:0,h:0,fr:0}; // hình khựng rồi bao văng đi, loé sáng cuối trời, nổ, sóng nổ dội tới máy quay (tính từ lúc nổ), tan hết (từ lúc nổ), chữ K.O dập xuống muộn hơn thường lệ bao lâu; V: tốc độ bao, D: hướng bay
export const spT=()=>SP.t0<0?-1:fin.t-SP.t0,spRun=t=>{const g=Math.max(0,t-SP.OFF);return SP.V*(g-.075*(1-Math.exp(-g/.075)))}; // bao đã đi được bao xa
const SP_FAR=spRun(SP.BOOM),SP_RINGS=[2.2,7,16,32,62,115]; // chỗ nổ; các vòng khí để lại dọc đường bay
const SP_SKY=`#version 300 es
precision highp float; out vec4 o; uniform vec2 uRes; uniform vec4 uV,uS; uniform float uFr; uniform mat3 uAx; uniform vec3 uO,uD; uniform sampler2D uN; // uV: góc nhìn ngang, dọc, lệch khung; uS: giây từ lúc bao bay, giây từ lúc nổ (âm là chưa), chỗ nổ xa bao nhiêu, hạt
float n3(vec3 x){vec3 p=floor(x),f=fract(x);f=f*f*(3.-2.*f);vec2 r=textureLod(uN,(p.xy+vec2(37.,17.)*p.z+f.xy+.5)/256.,0.).yx;return mix(r.x,r.y,f.z);}
float bil(vec3 q){return abs(n3(q)*2.-1.);}
const float FS=85.; // sóng xung kích chạy dọc đường bay nhanh gấp mấy lần bao: tới chân trời trong một phần ba giây
float burst(float t){return sqrt(t/(t+.10))*(1.-.13*exp(-pow((t-.36)/.15,2.)))+.16*log(1.+2.2*t);} // bung hết cỡ gần như tức thì, hãm lại vì sức cản, hơi bị hút ngược, rồi trôi chậm
vec2 since(float z,float j){return vec2(max(uS.x-z/FS+.020*j,0.),uS.y<0.?0.:max(uS.y-(uS.z-z)/FS+.03*j,0.));} // sóng cú đấm, sóng nổ đã quét qua quãng z bao lâu
vec2 roll(vec2 v,float R,float a){float k=max(0.,1.-dot(v,v)/(R*R));a*=k*k;float c=cos(a),n=sin(a);return vec2(c*v.x-n*v.y,n*v.x+c*v.y);} // cuộn một xoáy bán kính R quanh gốc
/* Trường mây tại p (p.y tính từ tầm mắt ra xa), dương là trong mây, âm thì càng xa mây; kèm độ gần mép, số giây từ lúc sóng quét qua, và trường mây khi chưa có chi tiết nhỏ.
   Sóng nổ khoét một rãnh trong tầng mây: mây bị nén thành bờ dày ở mép, mỗi chỗ văng xa gần khác nhau, luồng gió theo bao kéo mép trôi về phía trước và cuộn thành xoáy, rồi mép rã dần ra từng cụm */
vec4 dens(vec3 p,float s,int n){
  float z=-p.z,sg=p.x<0.?-1.:1.,sd=sg*3.7+s*5.3+uS.w*7.,m0=min(p.y-.40,2.9-p.y); if(m0<0.)return vec4(m0*2.-.05,0.,0.,m0*2.-.05);
  float j=(n3(vec3(z*.62+sd,p.y*.55,sd))-.5)*2.; vec2 T=since(z,j); float t=T.x,a=abs(p.x);
  float B=burst(t),B2=burst(T.y)*step(1e-4,T.y),tb=1.-exp(-t*6.),w=0.,b=0.,ed=0.,pu=0.,wisp=-1.,x0=a,z0=z,yy=p.y; 
  if(t>0.){
    w=(1.95*B*(1.+.55*j+.14*sg*sin(uS.w*9.))+1.7*B2*(1.+.35*j))*(1.+.12*(p.y-1.25)); w+=.80*tb*(n3(vec3(z*1.55-sd,p.y*1.1+3.,sd+t*.35))-.5); w=max(w,.02);
    if(t>.75&&a-w<-.65)return vec4(vec2((a-w+.25)*1.6,0.),t,(a-w+.25)*1.6); // giữa rãnh, đã quang
    float cz=1.12,i=floor(z/cz),h=fract(sin(i*12.99+sd*4.1)*437.58),zc=(i+.5+.16*(h-.5))*cz,yc=1.0+.75*fract(h*7.3),R=.46,ph=.5+.9*(fract(h*3.7)-.5); vec2 ax=vec2(cos(ph),sin(ph)),yz=vec2(yy-yc,z-zc); // xoáy cuộn ở mép: mỗi quãng một xoáy, trục và cỡ khác nhau
    float u=dot(yz,ax),k2=max(0.,1.-pow(dot(yz,vec2(-ax.y,ax.x))/R,2.)); vec2 v=roll(vec2(a-w-.12,u),R,(2.2+1.7*h)*tb*k2*k2); a=w+.12+v.x; yy+=(v.y-u)*ax.x; z0+=(v.y-u)*ax.y;
    vec2 q=roll(vec2(a-w-.30,yy-(1.30+.30*j)),.75,1.7*tb*(.7+.9*j)); a=w+.30+q.x; yy=q.y+1.30+.30*j; // cả bờ mây lật ra ngoài
    float d=a-w,D=max(d,0.); ed=exp(-D/.38); b=w/(w+.6)*exp(-D/.75);
    x0=a-w*exp(-D/(.65+1.9*tb)); z0-=.80*tb*exp(-D/.40)*(1.+.5*j); // nén chặt lúc đầu rồi giãn ra; mép bị kéo theo bao
    pu=exp(-pow((d-.25-t*6.)/.24,2.))*exp(-t*3.2); // gợn nén chạy tiếp ra ngoài trong tầng mây
    if(d<.25&&t<.75){ vec3 g=vec3(p.x/(w+.25)*2.1,yy*1.7,z*.55-t*3.4)+uS.w*5.+s*3.; wisp=(n3(g)-.5)*1.7+(bil(g*vec3(3.1,2.9,2.7))-.22)*1.2-.08-t*2.2-1.1*(1.-smoothstep(.15,.95,abs(p.x)/w))*smoothstep(0.,.05,t); wisp=min(wisp,min(yy-.70,2.4-yy)*1.4); } // mảng mây bị xé bay trong rãnh, tan nhanh
    a=d; }
  else a=3.;
  float kick=b*(1.+.9*exp(-t*3.5)),lo=yy-(.90-.22*kick-.14*pu),hi=1.95+.55*kick-yy,e=min(lo*1.15,hi),k=clamp(.5+.5*(a-e)/.5,0.,1.); e=mix(a,e,k)-.5*k*(1.-k);
  vec3 q=vec3(sg*x0,yy,-z0)+vec3(uS.w*3.,s*5.,uS.x*.04+.45*ed*(1.-exp(-t*2.2))); vec3 qd=mix(q,vec3(p.x-sg*w*.75,yy,p.z)+vec3(uS.w*3.,s*5.-.42*ed*(1.-exp(-t*2.)),.60*ed*(1.-exp(-t*2.))),smoothstep(0.,.25,t)); float turb=ed*tb,g0,f=e*1.55+(n3(q*1.25)-.5)*1.25+(bil(qd*2.5+3.1)-.22)*(.80+.55*turb)-.02; g0=max(f,wisp);
  // xoáy nhỏ (qd) sinh ra sau nên không bị kéo giãn như khối lớn (q)
  if(n>2)f+=(bil(qd*5.7+7.7)-.22)*(.36+.30*turb)+(bil(qd*12.3+1.3)-.22)*(.17+.14*turb);
  f-=ed*smoothstep(.08,1.2,t)*(.10+1.10*smoothstep(.30,.02,bil(qd*3.3-t*.35))); // rã dần thành từng cụm
  return vec4(min(max(f,wisp),(p.y-.40)*2.2),b+.5*pu,t,g0);
}
void main(){
  vec2 u=gl_FragCoord.xy/uRes*2.-1.; vec3 d=normalize(uAx*vec3(u.x*uV.x,(u.y-uV.z)*uV.y,-1.)),D=uD; float open=1.-exp(-16.*uS.x),g=max(dot(d,D),0.),s=d.y<0.?-1.:1.,k=abs(d.y);
  float Lb=uS.y<0.?0.:exp(-2.0*uS.y)*smoothstep(0.,.03,uS.y); vec3 E=D*uS.z,haze=mix(vec3(.60,.63,.82),vec3(.84,.92,1.),open);
  vec3 sky=s>0.?mix(mix(vec3(.70,.88,1.),vec3(.16,.50,.98),smoothstep(0.,.22,k)),vec3(.03,.20,.70),smoothstep(.12,.75,k)):mix(vec3(.58,.80,.96),vec3(.02,.22,.52),pow(smoothstep(0.,.42,k),.6)); sky=mix(haze,sky,open);
  vec3 q=d-D*dot(d,D); vec2 an=normalize(q.xy+1e-5); float ray=n3(vec3(an*4.5,uS.x*.5))*n3(vec3(an*11.+4.,3.5+uS.x*.3));
  sky+=vec3(1.,.96,.86)*open*(pow(g,900.)*.9+pow(g,60.)*.42+ray*pow(g,9.)*.50)+vec3(1.,.50,.20)*Lb*(pow(g,30.)*1.5+pow(g,6.)*.55);
  float iy=1./max(k,.0015),oy=uO.y*s,t=max((.40-oy)*iy,0.),t1=min((2.6-oy)*iy,30.); vec3 C=vec3(0); float T=1.,oc=-1.;
  t+=(.030+.012*t)*fract(52.9829189*fract(dot(gl_FragCoord.xy+uFr*5.588,vec2(.06711056,.00583715))));
  for(int i=0;i<72;i++){ if(t>t1)break; vec3 p=uO+d*t; p.y*=s; float h=.030+.012*t; vec4 m=dens(p,s,4); // ngoài mây thì bước theo khoảng cách tới mây, trong mây bước ngắn
    if(m.x<=0.){t+=max(h*.8,-m.x*.40);continue;}
    vec3 L=vec3(-sign(p.x)*.62*min(1.,m.z*20.),.55*s,-.40); if(oc<0.)oc=exp(-.95*smoothstep(0.,.45,dens(p+L*.50,s,2).x)); float l=clamp(.52+(m.w-dens(p+L*.20,s,2).w)*1.05,0.,1.)*oc*(.80+.24*m.y); l=mix(l,smoothstep(.26,.60,l),.55); // búi nào quay về phía nắng thì sáng
    vec3 c=mix(mix(vec3(.36,.40,.70),vec3(.68,.74,.96),smoothstep(0.,.5,l)),vec3(1.,.985,.95),smoothstep(.42,.90,l))*mix(.78,1.,open);
    c+=vec3(.50,.74,1.)*step(1e-4,m.z)*exp(-m.z*24.)*m.y*.70*smoothstep(1.,3.5,-p.z); // hơi nước loé trắng đúng lúc bị nén
    c+=Lb*(vec3(1.7,.72,.24)*exp(-.16*length(vec3(p.x,p.y*s,p.z)-E))*(.45+.8*l)+vec3(.20,.07,.02)); c=mix(c,haze+vec3(1.,.55,.25)*Lb*.5,1.-exp(-.0042*t*t));
    float ve=m.y*smoothstep(.12,1.1,m.z),a=1.-exp(-smoothstep(0.,.26+.75*ve,m.x)*h*22.*(1.-.45*ve)); // càng về sau mép càng loãng thành sương
     C+=T*a*c; T*=1.-a; if(T<.03){T=0.;break;} t+=h; }
  float far=smoothstep(.10,.0,k)*(1.-open*.72); C+=T*mix(sky,haze,far); o=vec4(C,1);
}`;
const SP_FS=`#version 300 es
precision highp float; out vec4 o; uniform vec2 uRes; uniform highp int uPass; uniform vec4 uA,uB,uH,uRg[6]; uniform vec3 uG; uniform float uSd; uniform sampler2D uSky;
// uA: tâm cú đấm, một đơn vị ở đó dài bao nhiêu pixel, giây từ lúc chạm; uB: bao đang ở đâu, bán kính, còn vệt khói bao nhiêu; uH: chân trời (chỗ nổ), cỡ khung, giây từ lúc nổ; uRg: vòng khí (tâm, bán kính, tuổi 0..1); uG: loé cuối trời, trời còn đậm, lặng
${NOISE}
vec3 heat(float h){ vec3 c=mix(vec3(.10,.07,.13),vec3(.42,.05,.06),smoothstep(.10,.16,h)); c=mix(c,vec3(.93,.24,.03),smoothstep(.27,.34,h)); c=mix(c,vec3(1.,.63,.09),smoothstep(.44,.51,h)); c=mix(c,vec3(1.,.93,.52),smoothstep(.62,.69,h)); return mix(c,vec3(1.),smoothstep(.80,.88,h)); }
void put(inout vec4 a,vec3 c,float m){ a=vec4(mix(a.rgb,c,m),max(a.a,m)); }
float streak(vec2 q,float n,float r0,float ln,float den,float sd){ // vệt tốc độ hướng ra ngoài tâm
  float a=(atan(q.y,q.x)/6.2831853+.5)*n,k=floor(a),h=h1(k+sd),l=length(q),r=r0+ln*h1(k*3.1+sd); return step(1.-den,h)*smoothstep(r,r+.35,l)*(1.-smoothstep(.10,.5,abs(fract(a)-.5)/(.35+.65*smoothstep(r,r+1.2,l))));
}
void main(){
  vec2 P=gl_FragCoord.xy; vec4 r=vec4(0); float t=uA.w,b=uH.w,S=uH.z;
  if(uPass==0){ // trời mây, và sóng xung kích của cú đấm bẻ cong cả khung hình khi quét qua
    float g=max(t-${SP.OFF.toFixed(2)},0.),l=length(P-uA.xy)/S,R=2.9*pow(g,.52),w=exp(-pow((l-R)/(.035+.30*g),2.))*step(.001,g)*exp(-g*6.5); vec2 e=(P-uA.xy)/max(length(P-uA.xy),1.);
    float bl=b<0.?0.:length(P-uH.xy)/S,BR=b*3.2,bw=b<0.?0.:exp(-pow((bl-BR)/(.03+.10*b),2.))*exp(-b*2.2); vec2 be=(P-uH.xy)/max(length(P-uH.xy),1.);
    vec2 U=(P-e*w*S*.13-be*bw*S*.05)/uRes,z=.75/vec2(textureSize(uSky,0)); vec3 c=(texture(uSky,U+z*vec2(1,.5)).rgb+texture(uSky,U+z*vec2(-.5,1)).rgb+texture(uSky,U+z*vec2(-1,-.5)).rgb+texture(uSky,U+z*vec2(.5,-1)).rgb)*.25; c+=vec3(.75,.88,1.)*(w*.7+bw*.55); o=vec4(c,1.)*uG.y; return;
  }
  if(uPass==1){
    if(uB.w>0.){ // vệt bao xé gió: lõi trắng, hai mép xoáy, loe dần về phía mình
      vec2 A=uA.xy,d=uB.xy-A; float L=max(length(d),1.),u=dot(P-A,d)/(L*L),v=dot(P-A,vec2(-d.y,d.x))/L,k=clamp(u,0.,1.),z=1./mix(1./max(uA.z*.40,1.),1./max(uB.z*.8,1.),k),q=abs(v)/z,n=vn(vec2(v/z*3.,log(z)*7.+t*30.));
      float m=(1.-smoothstep(.55,1.15,q+.55*(n-.5)))*smoothstep(0.,.03,u)*smoothstep(1.02,.97,u)*uB.w; r=vec4(mix(vec3(.72,.84,1.),vec3(1),1.-smoothstep(.2,.7,q)),1.)*m*(.35+.65*k);
      float h=length(P-uB.xy)/max(uB.z,S*.004); r+=vec4(1.,.97,.90,0.)*exp(-h*h*.35)*uB.w*.9*smoothstep(${SP.OFF.toFixed(2)},${(SP.OFF+.25).toFixed(2)},t); }
    for(int i=0;i<6;i++){ vec4 g=uRg[i]; if(g.w<=0.||g.w>=1.)continue; vec2 q=(P-g.xy)/g.z; float l=length(q); if(l>1.4)continue; vec2 e=q/max(l,1e-4); float f=float(i)*9.,n=vn(e*3.1+f)*.65+vn(e*8.3-f+g.w*2.)*.35,x=l-1.-.05*(n-.5); // vòng khí nén: mép ngoài sắc, bên trong loãng dần như hơi nước, tan từng mảng
      float m=smoothstep(.022,-.012,x)*exp(min(x,0.)*mix(11.,6.,g.w))*smoothstep(g.w*1.25-.40,g.w*1.25,n+.10+.35*vn(q*6.+f)); m*=(1.-g.w)*(.62+.38*smoothstep(-.06,0.,x)); r=vec4(r.rgb*(1.-m)+vec3(.97,.985,1.)*m,max(r.a,m)); }
    if(uG.x>0.){ vec2 q=abs(P-uH.xy)/S; float f=.0016/(q.y+.0016)*exp(-q.x*9./uG.x)+.0016/(q.x+.0016)*exp(-q.y*13./uG.x)+exp(-dot(q,q)*9000.)*2.; r.rgb+=vec3(1.,.98,.92)*min(f,1.6)*uG.x; r.a=max(r.a,min(f*uG.x,1.)); }
    if(b>=0.){ // nổ: quầng sáng, cầu lửa cuộn, vành sóng nằm ngang, tia lửa
      vec2 p=P-uH.xy,q=p/S; float l=length(q); vec2 d=q/max(l,1e-4); float gr=1.-pow(1.-min(b/.62,1.),4.),R=.075+.36*gr+.03*b;
      float rays=streak(q/.30,120.,.25,1.6*gr,.42,uSd)*(1.-smoothstep(.10,.42,b)); r.rgb+=vec3(1.,.80,.42)*(rays*.9+(1.-smoothstep(.0,.55,b))*exp(-l*3.4)*1.1); r.a=max(r.a,rays*.7);
      float pr=1.-pow(1.-min(b/.70,1.),3.); vec2 e=vec2(q.x,(q.y-.02*q.x)*4.6); float el=length(e),Rp=.12+1.35*pr,wp=.045+.10*pr,xe=abs(el-Rp+.05*(vn(e*7.)-.5))/wp; put(r,mix(vec3(1.,.52,.12),vec3(1.,.97,.86),1.-smoothstep(.15,.65,xe)),(1.-smoothstep(.55,1.,xe))*(1.-smoothstep(.35,.70,b))); // vành sóng dẹt cắt ngang trời
      vec2 y=q/R; float ly=length(y),lob=.64+.30*vn(d*1.9+uSd)+.30*vn(d*4.7-uSd+b*.5)+.12*vn(d*11.+uSd),x=ly/lob,bil=fb(y*(2.5-.8*b)+uSd+vec2(0,-b*.5)),fine=vn(y*(7.6-2.4*b)+uSd);
      float h=1.12-x*.62-b*.62+(bil-.5)*.95+(fine-.5)*.22+.30*exp(-b*9.),er=smoothstep(-.04,.10,bil+.20*fine-max(b-.60,0.)*.62-.06-.10*smoothstep(.5,1.,b)*x); vec3 c=heat(h);
      float cool=smoothstep(.36,.18,h)*smoothstep(.16,.60,b),lt=smoothstep(.40,.62,bil+.22*d.y*x+.10*(fine-.5)); c=mix(c,mix(vec3(.24,.17,.33),mix(vec3(.46,.38,.56),vec3(.86,.74,.80),lt),smoothstep(.30,.52,bil+.18*d.y*x)),cool*(.55+.45*smoothstep(.3,.9,b))); // nguội dần thành khói tím xám, phía trên hứng nắng
      float m=1.-smoothstep(.95,1.03,x); put(r,vec3(.09,.04,.10),(1.-smoothstep(1.05,1.10,x))*er*(1.-smoothstep(.25,.75,b))); put(r,c,m*er);
      float sr=b*3.2,sx=abs(l-sr)/(.010+.05*b); r.rgb+=vec3(.86,.94,1.)*(1.-smoothstep(.3,1.,sx))*exp(-b*3.); // sóng nổ dội về phía mình
      float fl=1.-smoothstep(.02,.13,b); r.rgb+=vec3(1.,.97,.90)*fl*exp(-l*2.2)*1.7; r.rgb+=vec3(1.,.86,.60)*exp(-abs(q.y)*70.)*exp(-abs(q.x)*1.3)*(1.-smoothstep(.05,.55,b)); r=vec4(r.rgb,clamp(max(r.a,fl*exp(-l*2.)),0.,1.)); }
    o=r; return;
  }
  vec2 q=(P-uA.xy)/S; float sd=floor(t*24.); // trên cùng: khung hình mực lúc chạm, gió rít lúc bao vọt đi, sóng nổ quật qua máy quay
  if(t<.10){ float inv=step(.05,t),l=length(q)/.42,a=(atan(q.y,q.x)/6.2831853+.5)*64.,k=floor(a),m=smoothstep(-.02,.02,l-.55-.9*h1(k+sd)*abs(fract(a)-.5)*2.); vec3 ink=vec3(.045,.03,.10); r=vec4(mix(vec3(1),ink,inv),1.)*m; r+=vec4(mix(ink,vec3(1),inv),1.)*m*step(.62,h1(k*1.7+sd))*smoothstep(.45,.2,abs(fract(a)-.5))*.0; }
  else if(t<${(SP.OFF+.62).toFixed(2)}){ float g=t-${SP.OFF.toFixed(2)},h=abs(q.x)/max(length(q),1e-4),m=streak(q*vec2(.8,1.25)/.34,170.,.50,1.5,(.22+.50*h*h)*smoothstep(-.01,.02,g)*(1.-smoothstep(.06,.55,g)),sd); r=vec4(1)*m*(.25+.45*h); } // gió tạt mạnh nhất sang hai bên
  if(b>=0.){ float w=b-${SP.WAVE.toFixed(2)},m=streak((P-uH.xy)/S/.34,170.,.35,1.4,.60*smoothstep(-.10,.02,w)*(1.-smoothstep(.08,.55,w)),sd); r=vec4(mix(vec3(1.,.93,.80),vec3(1),.5),1.)*max(m*.75,smoothstep(-.05,.0,w)*exp(-max(w,0.)*13.)*.30); }
  o=r;
}`;
export const spSkyP=program(BG_VS,SP_SKY),spP=program(BG_VS,SP_FS);
export function spTarget(){ // ảnh trời mây dựng ở nửa độ phân giải, nhiều nhất 760 pixel mỗi chiều (điện thoại 520); ảnh nhiễu hai kênh để dò mây ba chiều cho nhẹ
  if(!SP.tex){const n=256,v=new Uint8Array(n*n),D=new Uint8Array(n*n*4);for(let i=0;i<v.length;i++)v[i]=Math.random()*256;for(let y=0;y<n;y++)for(let x=0;x<n;x++){const i=(y*n+x)*4;D[i]=v[y*n+x];D[i+1]=v[((y-17+n)%n)*n+(x-37+n)%n];D[i+3]=255}
    SP.tex=gl.createTexture();gl.activeTexture(gl.TEXTURE4);gl.bindTexture(gl.TEXTURE_2D,SP.tex);gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,false);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,n,n,0,gl.RGBA,gl.UNSIGNED_BYTE,D);for(const k of[gl.TEXTURE_MIN_FILTER,gl.TEXTURE_MAG_FILTER])gl.texParameteri(gl.TEXTURE_2D,k,gl.LINEAR);
    SP.map=gl.createTexture();SP.fb=gl.createFramebuffer()}
  const k=Math.min(.5,(document.body.dataset.input==='touch'?520:760)*view.q/Math.max(glc.width,glc.height)),w=Math.max(2,glc.width*k|0),h=Math.max(2,glc.height*k|0);gl.activeTexture(gl.TEXTURE5);gl.bindTexture(gl.TEXTURE_2D,SP.map);
  if(w!==SP.w||h!==SP.h){SP.w=w;SP.h=h;gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,w,h,0,gl.RGBA,gl.UNSIGNED_BYTE,null);for(const[a,b]of[[gl.TEXTURE_MIN_FILTER,gl.LINEAR],[gl.TEXTURE_MAG_FILTER,gl.LINEAR],[gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE]])gl.texParameteri(gl.TEXTURE_2D,a,b);
    gl.bindFramebuffer(gl.FRAMEBUFFER,SP.fb);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,SP.map,0);gl.bindFramebuffer(gl.FRAMEBUFFER,null)}
  gl.activeTexture(gl.TEXTURE4);gl.bindTexture(gl.TEXTURE_2D,SP.tex);gl.activeTexture(gl.TEXTURE0);
}
export const spPx=p=>{const m=view.VP,w=Math.max(.2,m[3]*p[0]+m[7]*p[1]+m[11]*p[2]+m[15]);return[((m[0]*p[0]+m[4]*p[1]+m[8]*p[2]+m[12])/w*.5+.5)*glc.width,((m[1]*p[0]+m[5]*p[1]+m[9]*p[2]+m[13])/w*.5+.5)*glc.height,glc.height*view.k/(2*view.tan*w)]}; // pixel trên canvas WebGL, và một đơn vị ở đó dài bao nhiêu pixel
const spWhen=q=>{let g=q/SP.V;for(let i=0;i<8;i++)g=q/SP.V+.075*(1-Math.exp(-g/.075));return g}; // bao mất bao lâu để đi được quãng q
const spAt=s=>add(SP.from?SP.from.p:[0,0,0],mul(SP.D,s)); // điểm trên đường bay, cách chỗ bị đấm s
function spNear(s,lim=22){ // máy quay chỉ vẽ tới 30 đơn vị: xa hơn thì kéo lại gần và thu nhỏ đúng tỉ lệ, nhìn vẫn y như ở xa. Trả về vị trí và tỉ lệ
  const r=sub(spAt(s),view.cam),k=Math.min(1,lim/len(r));return{p:add(view.cam,mul(r,k)),k};
}
const spFade=t=>1-ease(t,SP.BOOM+SP.OUT-.62,SP.BOOM+SP.OUT-.06);
export function spSky(){ // nền trời, vẽ sau bao
  const t=spT();if(t<.05)return;spTarget(); // khung mực vừa đảo màu là đã ở giữa trời mây còn kín: thấy mây trước rồi mới thấy nó bị xé
  const u=spSkyP.u;
  gl.bindFramebuffer(gl.FRAMEBUFFER,SP.fb);gl.viewport(0,0,SP.w,SP.h);gl.disable(gl.DEPTH_TEST);gl.useProgram(spSkyP.p);gl.bindVertexArray(bgVAO);
  gl.uniform1i(u.uN,4);gl.uniform2f(u.uRes,SP.w,SP.h);gl.uniform4f(u.uV,view.tan*view.aR,view.tan/view.k,1-view.k,0);gl.uniformMatrix3fv(u.uAx,false,view.axes.flat());gl.uniform3fv(u.uO,mul(sub(view.cam,[0,0,5]),1/12));gl.uniform3fv(u.uD,SP.D);gl.uniform4f(u.uS,Math.max(0,t-SP.OFF),t<SP.BOOM?-9:t-SP.BOOM,SP_FAR/12,SP.seed);gl.uniform1f(u.uFr,SP.fr=(SP.fr+1)%64);
  const calm=ease(t,SP.OFF+.18,SP.OFF+.45)*(t<SP.BOOM?1:ease(t,SP.BOOM+.3,SP.BOOM+.6));if(calm>0){gl.enable(gl.BLEND);gl.blendColor(0,0,0,1-.55*calm);gl.blendFunc(gl.CONSTANT_ALPHA,gl.ONE_MINUS_CONSTANT_ALPHA)} // hết lúc bung thì trộn với khung trước cho mây mịn, không lấm tấm
  gl.drawArrays(gl.TRIANGLES,0,3);gl.disable(gl.BLEND);
  gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.viewport(0,0,glc.width,glc.height);spPass(0);
}
export function spPass(pass){
  const t=spT();if(t<0)return;
  overlay(()=>{const u=spP.u,S=Math.min(glc.height,glc.width*1.5),hit=spPx(spAt(0)),far=spPx(add(view.cam,mul(SP.D,1e3))),s=spRun(t),bag=spPx(spAt(s)),fly=t>SP.OFF&&t<SP.BOOM;gl.useProgram(spP.p);gl.uniform1i(u.uPass,pass);gl.uniform1i(u.uSky,5);gl.uniform2f(u.uRes,glc.width,glc.height);
    gl.uniform4f(u.uA,...hit,t);gl.uniform4f(u.uB,bag[0],bag[1],bag[2]*BR,fly?ease(t,SP.OFF,SP.OFF+.05)*(1-ease(t,SP.OFF+.55,SP.GLINT)):0);gl.uniform4f(u.uH,far[0],far[1],S,t<SP.BOOM?-1:t-SP.BOOM);gl.uniform1f(u.uSd,SP.seed);
    gl.uniform3f(u.uG,t<SP.GLINT||t>SP.BOOM?0:Math.sin(Math.PI*clamp((t-SP.GLINT)/(SP.BOOM-SP.GLINT),0,1))**.7,spFade(t),0);
    gl.uniform4fv(u.uRg,SP_RINGS.flatMap((q,i)=>{const e=t-SP.OFF-spWhen(q),p=spPx(spAt(q));return[p[0],p[1],Math.max(1,p[2]*(1.2+.5*i+(2.6+2.2*i)*(1-Math.exp(-e*5)))),e<0?0:e/(.50+.07*i)]}))});
}
/* Mảnh vỡ văng ra từ chỗ nổ, vài mảnh lao thẳng qua máy quay. Vẽ bằng canvas 2D, viền mực như mọi hạt khác */
function spDebris(){
  SP.debris=Array.from({length:54},(_,i)=>{const a=i/54*6.2831853+rnd(-.12,.12),near=i%6===0,v=rnd(16,44),n=rnd(5,8)|0;return{v:[Math.cos(a)*v*(near?.34:1),Math.sin(a)*v*(near?.30:.92)+1.5,near?rnd(46,66):rnd(-3,22)],r:near?rnd(.10,.20):rnd(.10,.30),rot:rnd(0,6.28),w:rnd(-11,11),life:near?.9:rnd(.7,1.35),hot:i%3===1,
    pts:Array.from({length:n},(_,j)=>{const q=j/n*6.2831853;return[Math.cos(q)*rnd(.6,1.1),Math.sin(q)*rnd(.6,1.1)]})}});
}
export function spDraw2D(){
  const b=spT()-SP.BOOM;if(b<=.05||b>1.4)return;const E=add(view.cam,mul(SP.D,20)),at=(d,q)=>{const u=(1-Math.exp(-2.6*q))/2.6;return add(E,[d.v[0]*u,d.v[1]*u-3.4*q*q,d.v[2]*u])};
  fx.setTransform(view.dpr,0,0,view.dpr,0,0);fx.lineJoin='round';
  for(const d of SP.debris){if(b>d.life)continue;const p=at(d,b);if(p[2]>view.cam[2]-.5)continue;const k=(1-(b/d.life)**3)*Math.min(1,(b-.05)/.06),a=project(p),r=d.r*pxPerUnit(p[2]);if(r>view.H)continue;
    const T=[.04,.09,.15].map(q=>at(d,Math.max(0,b-q))).map(q=>project(q)),dx=a[0]-T[2][0],dy=a[1]-T[2][1],L=Math.hypot(dx,dy)||1,nx=-dy/L*r*.8,ny=dx/L*r*.8,g=fx.createLinearGradient(a[0],a[1],T[2][0],T[2][1]); // đuôi lửa thuôn dần
    g.addColorStop(0,d.hot?'rgba(255,214,110,.95)':'rgba(255,150,60,.75)');g.addColorStop(.45,'rgba(236,84,30,.45)');g.addColorStop(1,'rgba(60,30,60,0)');fx.globalAlpha=k;fx.fillStyle=g;fx.beginPath();fx.moveTo(a[0]+nx,a[1]+ny);fx.quadraticCurveTo(T[0][0]+nx*.7,T[0][1]+ny*.7,T[2][0],T[2][1]);fx.quadraticCurveTo(T[0][0]-nx*.7,T[0][1]-ny*.7,a[0]-nx,a[1]-ny);fx.fill();
    fx.save();fx.translate(a[0],a[1]);fx.rotate(d.rot+d.w*b);fx.scale(r,r);fx.beginPath();d.pts.forEach(([x,y],i)=>i?fx.lineTo(x,y):fx.moveTo(x,y));fx.closePath();fx.lineWidth=.34;fx.strokeStyle='#120c1e';fx.stroke();fx.fillStyle=d.hot?'#ffb23c':'#3a334c';fx.fill();fx.clip();fx.fillStyle=d.hot?'#fff0b8':'#6a5f86';fx.fillRect(-1.2,-1.2,2.4,.95);fx.restore()}
  fx.globalAlpha=1;
}
const spCue=fn=>{if(live())SP.cues.push(cueSound(fn))},spStereo=(f0,f1,v,a,d,at=0)=>{burst('bandpass',f0,f1,.7,v,a,d,-.85,at);burst('bandpass',f0*1.13,f1*.9,.7,v,a,d,.85,at)}; // tiếng rộng hai bên
const SP_EV=[ // [giây từ lúc chạm, việc cần làm]
  [0,()=>spCue(()=>{tone('sine',170,38,.003,1.5,.20);burst('highpass',8200,2200,.8,1.2,.001,.07);burst('lowpass',7000,110,.8,1.7,.003,.22)})], // cú chạm gọn, chừa chỗ cho tiếng bao văng đi
  [SP.OFF-SPL.LEAD,()=>{const c=spLaunch();if(c)SP.cues.push(c)}],
  [SP.OFF,()=>{game.flash=1;game.kv-=5;quake(1.5,22);spCue(()=>chainSound(1))}], // bao đứt xích vút đi, mây rẽ ra hai bên
  [SP.GLINT,()=>{for(const c of SP.cues)c.fade(.22);SP.cues=[];spCue(()=>{tone('sine',3136,3130,.004,.20,.40);tone('sine',4698,4690,.004,.11,.32)})}], // lặng hẳn, chỉ còn một chấm loé
  [SP.BOOM,()=>{
    SP.grip.shards(3.4/SP.k);for(const c of SP.cues)c.fade(.05);SP.cues=[];spDebris();defeat({late:SP.LATE});game.flash=0;game.stop=0;
    if(live()){tone('sine',92,17,.005,1.7,1.9);burst('highpass',7600,1600,.8,.9,.001,.10);burst('lowpass',5600,80,.7,1.6,.012,1.9);for(let i=0;i<7;i++)burst('lowpass',1700,220,.8,.42,.004,.17,rnd(-.7,.7),.16+i*.08);spStereo(900,110,.95,.10,1.1,SP.WAVE-.10)}
    if(navigator.vibrate&&document.body.dataset.input==='touch')navigator.vibrate([60,220,520])}],
  [SP.BOOM+SP.WAVE,()=>{game.kv+=4.2;quake(1.7,24)}] // sóng nổ quật tới
];
export function spStruck(){ // nắm đấm vừa chạm bao, cú chốt (fin.cur.struck) gọi thay cho cú nổ tại chỗ
  Object.assign(SP,{t0:fin.t,ev:0,from:null,debris:[],cues:[],seed:rnd(1,9),k:1});SP.fist=clonePose(hands[Rt].pose);SP.left=clonePose(hands[L].pose);takeHands();SP.grip=hold('punch');SP.grip.bend(-.30);game.stop=SP.OFF+.03;game.kzTo=0;
  if(navigator.vibrate&&document.body.dataset.input==='touch')navigator.vibrate([170,40,260]);
}
export function spStep(){
  const t=spT();if(t<0)return;while(SP.ev<SP_EV.length&&t>=SP_EV[SP.ev][0]){if(t>=SP.OFF&&!SP.from)SP.from={p:[...target.body.pos],R:[...target.body.M]};if(t>=SP.BOOM&&!target.body.broken)spPlace(SP.BOOM);SP_EV[SP.ev++][1]()}
  if(t>=SP.OFF&&t<SP.BOOM){spPlace(t);if(opts.shake)game.quake=Math.max(game.quake,.55*Math.exp(-(t-SP.OFF)*3.2))}
  if(t>=SP.BOOM+SP.OUT){for(const h of hands)h.pose=clonePose({...h.pose,pos:add(idlePose(h,game.time).pos,[0,-1.2,.1])});freeHands();SP.t0=-1;endFinisher()}
}
function spPlace(t){const q=spNear(spRun(t));SP.k=q.k;SP.grip.fly({p:q.p,R:m3m(rotAxis(norm([1,.16,.30]),-17*Math.max(0,t-SP.OFF)),SP.from.R).map(v=>v*q.k),k:1,far:q.k})} // xoay tít về phía sau
export function spPose(h){ // bao văng đi thì nắm đấm còn đà nên lao thêm tới trước, rồi hạ xuống ra khỏi khung hình trước lúc loé cuối trời, tay kia rút xuống theo (cùng nhịp với osArm)
  const t=spT(),f=Math.max(0,t-SP.OFF),R=h.s>0,F=R?SP.fist:SP.left,go=R?.78*(1-Math.exp(-f/.11)):0,dn=Math.pow(ease(f,.14,.82),1.25),n=k=>Math.sin(t*k)*.016*Math.exp(-f*7);
  const hw=view.tan*2.9*view.aR,E=R?[Math.min(.74,hw*.62),0,2.1]:[...F.pos];E[1]=-(2-view.k)*view.tan/view.k*(5-E[2])-.85; // dưới mép khung hình
  h.pose.pos=add(mix3(F.pos,E,dn),[n(83),n(97),-go*(1-dn)]);blendPose(h,F,R?{f:norm([-.17,.30,-.94]),u:norm([.42,.84,.34])}:F,dn);
}
export function spCam(){ // chúi theo cú đấm, ngẩng lên nhìn theo bao, sóng nổ thì bật ngửa ra
  const t=spT();if(t<0)return;const up=ease(t,SP.OFF,SP.OFF+.45)*(1-ease(t,SP.BOOM+.75,SP.BOOM+1.7));view.pitch-=.062*up;if(REDUCED)return;const w=t-SP.BOOM-SP.WAVE;view.roll+=.030*Math.sin(t*2.1)*up;if(w>0)view.pitch-=.045*Math.exp(-w*5)*Math.sin(w*16);
}
