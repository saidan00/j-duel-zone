/* ───── Orbital Energy Sphere: tay phải kéo về bên hông, tụ một quả cầu năng lượng xoáy trên lòng bàn tay, đẩy thẳng vào bao. Bao lõm sâu, nhăn, gập quanh quả cầu, căng đứt xích rồi văng tít lên trời, đất cát trong rừng bị hất thành hai vách bụi dạt sang hai bên theo hướng đánh, cuối cùng nổ xanh trắng ở rất xa ─────
   Máy quay đứng yên từ đầu tới cuối, chỉ rung. Mọi mốc giờ là giây theo fin.t */
// @ts-nocheck
import {REDUCED,clamp,lerp,rnd} from '../../core/base.ts';
import {opts} from '../../ui/actions.ts';
import {later} from '../../engine/bake.ts';
import {add,cross,dot,len,m3m,m3tv,m3v,mat,mix3,mul,norm,rotAxis,sub} from '../../core/math.ts';
import {BG_VS,BH,BR,CHAIN,HALF,NOISE,STAR_VS,SWIVEL,bgVAO,gl,glc,grid,program} from '../../engine/webgl.ts';
import {view} from '../../engine/view.ts';
import {bag,dents,surface} from '../../target/bag.ts';
import {CUFF_MID,bareArm,drawHand,handAt,makeHand} from '../../stances/barehand.ts';
import {clonePose,hands,idlePose} from '../../stances/hands.ts';
import {countHit,game,knockOut,quake} from '../../scenes/game.ts';
import {linkAt} from '../../engine/render.ts';
import {addFinisher,ease,endFinisher,fin,freeHands,keep,overlay,takeHands} from '../finisher.ts';
import {spPx} from '../punch/sky.ts';
import {OSK,OS_N3,osBoomP,osDustP,osTarget} from './dust.ts';
import {OW,OW_TR,osEye,osForest,osForestReady,osLandP,owMergeP} from './forest.ts';
import {osPlay} from './sound.ts';
//@dung cau
export const OS={IGN:.34,FULL:1.62,GO:2.84,HIT:2.95,OFF:4.10,GLINT:5.19,BOOM:5.49,OUT:3.05,LATE:.60,Y:.12,V:105,ACC:.30,D:norm([.040,.108,-1]), // quả cầu nhen lên, đầy, đẩy tay, chạm bao, xích đứt bao văng đi, loé cuối trời, nổ, tan hết, chữ K.O dập xuống muộn hơn thường lệ; Y: chỗ trúng; V: tốc độ bao lúc xa, ACC: mất bao lâu mới đạt tốc độ đó; D: hướng đánh
  PULSE:[.95,1.35,1.69,1.98,2.21,2.39,2.53,2.64,2.73],GRIND:[.30,.56,.78,.95,1.07],RINGS:[1.6,5.5,14,30,58],ev:0,seed:1,k:1,th:0,from:null,C:null,F:null,hands:[],mesh:null,snd:[],rope:null,bits:[],tex:null,w:0,h:0}; // PULSE: các nhịp dội của quả cầu, tiếng siêu trầm cũng đập đúng các nhịp này; GRIND: lúc ghì, quả cầu dồn sức nghiến vào bao từng nhịp, càng lúc càng dồn dập (giây từ lúc trúng); RINGS: chỗ để lại vòng khí trên đường bay
const OS_TURN=(()=>{const a=[0];for(let i=0;i<1700;i++){const t=i/240,w=1.1+2.3*ease(t,OS.IGN,OS.FULL)+2.8*ease(t,OS.FULL,OS.GO)+1.6*ease(t,OS.HIT,OS.HIT+.1);a.push(a[i]+w/240)}return a})(); // quả cầu đã quay bao nhiêu vòng, càng lúc càng nhanh. Tiếng gió xoáy cũng đọc bảng này nên hình và tiếng quay cùng nhịp
export const osTurn=t=>{const x=clamp(t*240,0,OS_TURN.length-1.01),i=x|0;return lerp(OS_TURN[i],OS_TURN[i+1],x-i)};
//@het
const osPulse=t=>{let v=0;for(const p of OS.PULSE)if(t>=p)v+=Math.exp(-(t-p)*10);return Math.min(1.3,v)};
//@dung cau
export const osBeat=g=>{let v=0,s=g;for(const p of OS.GRIND)if(g>=p){v+=Math.exp(-(g-p)*11);s=g-p}return[Math.min(1.2,v),s]}; // lúc ghì: nhịp nghiến đang mạnh cỡ nào, đã bao lâu từ nhịp gần nhất
//@het
//@dung bam
export const osHash=n=>{const v=Math.sin(n*127.1+311.7)*43758.5453;return v-Math.floor(v)};
//@het
//@dung cau
export const osPower=t=>.08*ease(t,OS.IGN,OS.IGN+.2)+.52*ease(t,OS.IGN+.1,OS.FULL)+.40*ease(t,OS.FULL,OS.GO-.1); // 0 tới 1
//@het
const osWood=t=>.5*osPower(t)**1.2+.5*clamp((t-OS.IGN-.10)/(OS.GO-.30-OS.IGN),0,1); // khu rừng đã hiện mấy phần: lên theo năng lượng, trải đều suốt lúc tụ lực
const osWild=t=>ease(t,OS.FULL-.1,OS.GO-.15);
const osR=t=>(.022*ease(t,OS.IGN,OS.IGN+.10)+.150*ease(t,OS.IGN+.05,OS.FULL)+.040*ease(t,OS.FULL,OS.GO-.1))*(1+.045*osPulse(t)*(t<OS.GO?1:0)+.075*osBeat(t-OS.HIT)[0])*(1+.52*ease(t,OS.GO,OS.HIT))*(t<OS.OFF?1:1+4.5*ease(t,OS.OFF,OS.OFF+.10)); // tay vươn ra xa thì phóng quả cầu to thêm, để vẫn thấy rõ quanh bàn tay

/* ── Hình quả cầu ── */
const OS_ORB=`#version 300 es
precision highp float; in vec2 vP; out vec4 o; uniform vec4 uC,uK; uniform sampler2D uN; // uC: tâm (pixel), bán kính, đã tích bao nhiêu; uK: góc đã quay, hỗn loạn, nhịp đập, còn lại
${OS_N3}
const float TAU=6.2831853; const vec3 DEEP=vec3(.006,.045,.34),BLU=vec3(.02,.27,.98),CYA=vec3(.16,.78,.98),ICE=vec3(.80,.97,.99);
mat2 rot(float a){float c=cos(a),s=sin(a);return mat2(c,s,-s,c);}
vec4 flow(vec3 p,float i){ // một lớp dòng xoáy trên mặt cầu: sọc chạy vòng quanh trục, và những vệt sáng có đuôi quay theo
  p.yz=rot(.42-.95*i+.10*sin(uK.x*.11+i))*p.yz; p.xy=rot(.30+1.15*i)*p.xy; float dir=mod(i,2.)<.5?1.:-1.,sp=uK.x*(1.+.17*i),la=p.y+uK.y*.20*(n3(p*2.6+vec3(i*7.,uK.x*.10,0.))-.5),lo=atan(p.z,p.x)*dir-sp,w=lo-la*(2.2+.5*i),c=sqrt(max(1.-p.y*p.y,0.));
  vec3 g=vec3(cos(w)*.95,la*8.6+i*9.,sin(w)*.95); float n=n3(g*1.35)*.56+n3(g*2.9+5.)*.44,a=smoothstep(.50,.57,n)*.78,h=smoothstep(.67,.72,n),k=0.;
  for(int j=0;j<3;j++){ float f=float(j),d=abs(la-(f-1.)*.50-.12*sin(i*2.+f))/(.030+.050*c),t=fract(lo/TAU+f*.37+i*.23); k=max(k,(1.-smoothstep(.35,1.,d/(.25+.75*t)))*smoothstep(.30,.98,t)*(1.-smoothstep(.985,1.,t))); }
  vec3 col=mix(mix(BLU,CYA,smoothstep(.52,.64,n)),ICE,max(h,k)); return vec4(col,max(a,max(h,k))*smoothstep(.0,.25,c));
}
void main(){
  vec2 q=vP*3.4; float l=length(q),E=uC.w,aa=1.6/uC.z; vec4 r=vec4(0);
  if(l<1.+aa){
    float z=sqrt(max(1.-l*l,0.)); vec3 b=mix(BLU*1.05,DEEP,smoothstep(.25,1.,l)); b=mix(b,BLU*.75+CYA*.25,exp(-l*l*3.)*E); r=vec4(b,1.)*(.62+.34*E);
    vec4 f=flow(vec3(q,-z),0.); r.rgb+=f.rgb*f.a*.22; // mặt sau nhìn xuyên qua
    for(int i=3;i>=0;i--){ float R=1.-.17*float(i); if(l>=R)continue; vec4 s=flow(vec3(q,sqrt(R*R-l*l))/R,float(i)); float m=s.a*mix(.42,.95,step(float(i),.5))*(i==0?1.:.9); r.rgb=mix(r.rgb,s.rgb,m); r.a=max(r.a,m);
      if(i==2){ float g=exp(-l*l*(15.-10.*E))*(.55+.75*E+.35*uK.z); r.rgb=mix(r.rgb,ICE,min(g,1.)); r.rgb+=CYA*exp(-l*l*3.6)*.55*E*(1.+uK.z); } } // lõi nằm giữa các lớp dòng
    float e=smoothstep(.70,1.,l); r.rgb+=mix(BLU,CYA,e)*e*e*(.55+.6*E+.5*uK.z); r.rgb=mix(r.rgb,ICE,smoothstep(1.-3.4*aa,1.-1.5*aa,l)*(.35+.6*E)); r*=1.-smoothstep(1.-aa*.4,1.+aa,l); // viền sáng gọn, luôn tròn
  }
  float x=max(l-1.,0.); vec3 g=BLU*exp(-x*2.7)*(.55+.75*E+.5*uK.z)+CYA*exp(-x*8.)*.55*E+BLU*.16*E*exp(-x*1.05); g*=smoothstep(3.4,2.2,l); r.rgb+=(1.-r.a)*g; r.a=max(r.a,min(g.b,1.)*.45); o=r*uK.w;
}`;
const osOrbP=program(STAR_VS,OS_ORB);

/* ── Vệt sáng: mỗi hạt, mỗi khúc sét, mỗi khúc gió là một nét thuôn từ đuôi tới đầu, vẽ cả nghìn nét trong một lượt. Đuôi là chỗ hạt vừa đi qua nên tự có nhoè chuyển động ── */
export const osLineP=program(`#version 300 es
in vec4 aP,aN,aC; uniform vec2 uRes; out vec2 vL; out vec4 vC,vW; out float vS; // màu và độ đậm; nửa bề rộng ở đuôi, ở đầu, lõi trắng (âm là bụi đục), độ mềm; đuôi và đầu tính bằng pixel
void main(){ vec2 c=vec2(gl_VertexID&1,gl_VertexID>>1),d=aC.zw-aC.xy; float L=length(d),m=max(aN.x,aN.y)*(1.2+1.6*aN.w)+1.5; d=L>.01?d/L:vec2(1,0); vL=vec2(mix(-m,L+m,c.x),mix(-m,m,c.y)); vC=aP; vW=vec4(L,aN.xyz); vS=aN.w; gl_Position=vec4((aC.xy+d*vL.x+vec2(-d.y,d.x)*vL.y)/uRes*2.-1.,0,1); }`,`#version 300 es
precision highp float; in vec2 vL; in vec4 vC,vW; in float vS; out vec4 o;
void main(){ float k=vW.x>.5?clamp(vL.x/vW.x,0.,1.):1.,r=mix(vW.y,vW.z,k)+.4,e=length(vec2(vL.x-k*vW.x,vL.y))/r,a=mix(1.-smoothstep(.72,1.12,e),exp(-e*e*1.5),vS)*vC.a*mix(clamp(vW.y/max(vW.z,.01),.10,1.),1.,k); vec3 c=mix(vC.rgb,vec3(1.),max(vW.w,0.)*(1.-smoothstep(.20,.70,e))); o=vec4(c*a,a*(vW.w<0.?1.:.55)); }`);
const OSL={N:3200,n:0,d:null,vao:gl.createVertexArray(),buf:gl.createBuffer()};OSL.d=new Float32Array(OSL.N*12);
gl.bindVertexArray(OSL.vao);gl.bindBuffer(gl.ARRAY_BUFFER,OSL.buf);gl.bufferData(gl.ARRAY_BUFFER,OSL.d.byteLength,gl.DYNAMIC_DRAW);[0,1,3].forEach((l,i)=>{gl.enableVertexAttribArray(l);gl.vertexAttribPointer(l,4,gl.FLOAT,false,48,i*16);gl.vertexAttribDivisor(l,1)});gl.bindVertexArray(null);
export const osSeg=(a,b,w0,w1,c,al,core=0,soft=0)=>{ // a, b: hai điểm đã đổi ra pixel (spPx); w0, w1: nửa bề rộng theo đơn vị cảnh
  if(OSL.n>=OSL.N||al<=.004)return;const i=OSL.n++*12,d=OSL.d;d[i]=c[0];d[i+1]=c[1];d[i+2]=c[2];d[i+3]=al;d[i+4]=w0*a[2];d[i+5]=w1*b[2];d[i+6]=core;d[i+7]=soft;d[i+8]=a[0];d[i+9]=a[1];d[i+10]=b[0];d[i+11]=b[1]};
export function osLines(fn){
  OSL.n=0;fn();if(!OSL.n)return;gl.disable(gl.DEPTH_TEST);gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);gl.useProgram(osLineP.p);gl.uniform2f(osLineP.u.uRes,glc.width,glc.height);gl.bindVertexArray(OSL.vao);gl.bindBuffer(gl.ARRAY_BUFFER,OSL.buf);
  gl.bufferSubData(gl.ARRAY_BUFFER,0,OSL.d.subarray(0,OSL.n*12));gl.drawArraysInstanced(gl.TRIANGLE_STRIP,0,4,OSL.n);gl.disable(gl.BLEND);gl.enable(gl.DEPTH_TEST);
}
export const OC={blu:[.05,.40,1],cya:[.22,.80,1],ice:[.78,.95,1],air:[.74,.84,1],dust:[.66,.55,.39],smoke:[.30,.36,.62]};

/* ── Nền, sóng xung kích, loé ── */
const OS_FX=`#version 300 es
precision highp float; out vec4 o; uniform vec2 uRes; uniform highp int uPass; uniform vec4 uA,uB,uH,uG,uO,uQ,uRg[5]; uniform float uSd; uniform sampler2D uSky;
// uA: chỗ trúng (pixel), một đơn vị ở đó dài bao nhiêu pixel, giây từ lúc trúng (âm là chưa); uB: bao đang ở đâu, bán kính, còn vệt bao nhiêu; uH: cuối đường bay, cỡ khung, giây từ lúc nổ
// uG: đã ghì được mấy phần, bỏ trống, loé cuối đường bay, còn lại; uO: quả cầu, bán kính, độ sáng; uQ: giây từ lúc bao bay đi, góc quả cầu, có khung mực chớp không; uRg: vòng khí (tâm, bán kính, tuổi 0..1)
${NOISE}
const vec3 BLU=vec3(.03,.33,.97),CYA=vec3(.22,.80,.98),ICE=vec3(.82,.96,.99); // không để kênh lam đúng bằng 1: trình dịch Metal gộp hằng số sai, mix() bỏ mất kênh đó và hình ngả vàng
void put(inout vec4 a,vec3 c,float m){ a=vec4(mix(a.rgb,c,m),max(a.a,m)); }
float streak(vec2 q,float n,float r0,float ln,float den,float sd){ float a=(atan(q.y,q.x)/6.2831853+.5)*n,k=floor(a),h=h1(k+sd),l=length(q),r=r0+ln*h1(k*3.1+sd); return step(1.-den,h)*smoothstep(r,r+.35,l)*(1.-smoothstep(.10,.5,abs(fract(a)-.5)/(.35+.65*smoothstep(r,r+1.2,l)))); }
void ring(inout vec4 r,vec2 q,float R,float w,float sd,float a){ // vành khí bị nén: mép trước sắc và trắng, phía sau loãng dần thành hơi, gợn không đều
  w=min(w,R*.32+.002); float l=length(q); vec2 e=q/max(l,1e-4); float n=vn(e*4.+sd)*.6+vn(e*11.-sd)*.4,O=R*(1.+.045*(n-.5)),x=(l-O)/w,m=smoothstep(.10,-.05,x)*exp(min(x,0.)*mix(1.5,3.4,n))*a*(.55+.45*vn(e*23.+sd*3.+l/w*.6)); r.rgb+=(1.-r.a)*BLU*.45*a*exp(-abs(x)*1.4); put(r,mix(CYA,vec3(1.),smoothstep(-.75,-.05,x)),m);
}
void main(){
  vec2 P=gl_FragCoord.xy; vec4 r=vec4(0); float S=uH.z,g=uA.w,b=uH.w,f=uQ.x,sd=floor(uSd*24.);
  if(uPass==0){ // phủ bụi đất và vụ nổ lên khu rừng
    vec2 U=P/uRes,z=.75/vec2(textureSize(uSky,0)); vec4 c=(texture(uSky,U+z*vec2(1,.5))+texture(uSky,U+z*vec2(-.5,1))+texture(uSky,U+z*vec2(-1,-.5))+texture(uSky,U+z*vec2(.5,-1)))*.25; r=c; float l=length(P-uH.xy)/S;
    if(b>=0.)r.rgb+=vec3(.05,.32,.98)*exp(-b*1.15)*(.08+1.0*exp(-l*2.9))*(1.-c.a*.55); o=r*uG.w; return;
  }
  if(uPass==1){
    if(uB.w>0.){ // vệt khí sau bao: lõi trắng xanh, hai mép xoáy, loe về phía mình
      vec2 A=uA.xy,d=uB.xy-A; float L=max(length(d),1.),u=dot(P-A,d)/(L*L),h=dot(P-A,vec2(-d.y,d.x))/L,k=clamp(u,0.,1.),z=1./mix(1./max(uA.z*.34,1.),1./max(uB.z*.75,1.),k),q=abs(h)/z,n=vn(vec2(h/z*3.,log(z)*6.+uSd*34.)),m=(1.-smoothstep(.50,1.15,q+.65*(n-.5)))*smoothstep(0.,.05,u)*smoothstep(1.02,.96,u)*uB.w*(.18+.82*k); r=vec4(mix(BLU*.6+CYA*.4,vec3(1),1.-smoothstep(.12,.62,q)),1.)*m; float e=length(P-uB.xy)/max(uB.z,S*.004); r+=vec4(ICE,0.)*exp(-e*e*.30)*uB.w*.55*smoothstep(.10,.40,f); }
    for(int i=0;i<5;i++){ vec4 y=uRg[i]; if(y.w<=0.||y.w>=1.)continue; vec2 q=(P-y.xy)/y.z; if(dot(q,q)>2.)continue; ring(r,q,1.,.42*(.35+y.w),float(i)*7.,(1.-y.w)*(1.-y.w)*.95); }
    if(uG.z>0.){ vec2 q=abs(P-uH.xy)/S; float k=.0017/(q.y+.0017)*exp(-q.x*8./uG.z)+.0017/(q.x+.0017)*exp(-q.y*12./uG.z)+exp(-dot(q,q)*8000.)*2.; r.rgb+=ICE*min(k,1.7)*uG.z; r.a=max(r.a,min(k*uG.z,1.)); }
    if(b>=0.){ // vụ nổ ở xa: tia toả, vành sóng, chớp. Khối plasma và khói nằm sẵn trong ảnh bụi
      vec2 q=(P-uH.xy)/S; float l=length(q),y=streak(q/.30,130.,.30,1.9*(1.-exp(-b*7.)),.46,3.)*(1.-smoothstep(.12,.50,b)); r.rgb+=mix(CYA,vec3(1),.5)*y*.8; r.a=max(r.a,y*.55);
      ring(r,q,2.6*(1.-exp(-b*2.4)),.24*exp(-b*1.2)+.02,2.,smoothstep(.02,.16,b)*(1.-smoothstep(.40,1.05,b))*.9); if(b>.07)ring(r,q,1.9*(1.-exp(-(b-.07)*2.2)),.12*exp(-b*1.2)+.012,9.,(1.-smoothstep(.35,.9,b))*.6);
      vec2 e=vec2(q.x*.97+q.y*.22,(q.y*.97-q.x*.22)*5.2); float x=(length(e)-(.10+1.75*(1.-exp(-b*3.6))))/(.34*exp(-b*1.2)),m=smoothstep(.06,-.04,x)*exp(min(x,0.)*2.6)*(.5+.5*vn(e*9.))*(1.-smoothstep(.35,.95,b)); r.rgb+=mix(BLU,ICE,smoothstep(-.35,0.,x))*m*.95; r.a=max(r.a,m*.4); // đĩa sóng nằm nghiêng
      float w=1.-smoothstep(.03,.15,b); r.rgb+=ICE*w*exp(-l*2.0)*1.8+vec3(.45,.82,.98)*exp(-abs(q.y)*70.)*exp(-abs(q.x)*1.3)*(1.-smoothstep(.05,.80,b))*.9; r.a=clamp(max(r.a,w*exp(-l*1.6)),0.,1.); }
    if(g>=0.&&f<.70){ vec2 q=(P-uA.xy)/S; float l=length(q),an=atan(q.y,q.x),c=1.-smoothstep(.0,.10,f); // chỗ chạm: quả cầu nghiến vào bao, khí nén phụt ra
      float w=sin(an*4.+log(l+.02)*7.5-uQ.y*1.6)*.5+.5,m=pow(w,5.)*smoothstep(.10,.17,l)*smoothstep(.62,.20,l)*c*smoothstep(0.,.03,g); put(r,mix(CYA,vec3(1),pow(w,14.)),m*.75);
      float z=streak(q/.26,96.,.42,1.3*(1.-exp(-g*12.)),.50,sd)*((c*.55+.45*exp(-g*9.))*exp(-g*2.4)+c*.36*smoothstep(.55,1.,uG.x)); r.rgb+=mix(CYA,vec3(1),.5)*z; r.a=max(r.a,z*.6); r.rgb+=BLU*exp(-l*4.5)*(.26*c+exp(-g*9.));
      ring(r,q,.08+2.3*(1.-exp(-g*3.1)),.26*exp(-g*1.8)+.015,1.,1.-smoothstep(.45,.95,g)); if(uQ.w>=0.)ring(r,q,.10+1.15*(1.-exp(-uQ.w*4.5)),.12*exp(-uQ.w*3.)+.010,uQ.w<0.?0.:8.,(1.-smoothstep(.06,.36,uQ.w))*(.35+.35*uG.x)*c); if(g>.10)ring(r,q,.06+1.6*(1.-exp(-(g-.10)*3.)),.13*exp(-g*2.),6.,(1.-smoothstep(.40,.85,g))*.7);
      if(f>=0.)ring(r,q,.10+3.0*(1.-exp(-f*3.6)),.30*exp(-f*2.)+.015,4.,1.-smoothstep(.35,.70,f)); }
    o=r*uG.w; return;
  }
  vec2 q=(P-uA.xy)/S; float l=length(q); // trên cùng: khung mực lúc chạm, gió quật lúc bao vọt đi, chớp
  if(uQ.z>.5&&g>=0.&&g<.085){ float iv=step(.042,g),a=(atan(q.y,q.x)/6.2831853+.5)*72.,k=floor(a),m=smoothstep(-.02,.02,l/.42-.74-1.0*h1(k+sd)*abs(fract(a)-.5)*2.); vec3 ink=vec3(.01,.03,.17); r=vec4(mix(mix(ink,vec3(1),iv),mix(vec3(1),ink,iv),m),1.)*m; r.rgb+=(1.-r.a)*CYA*.35; }
  if(f>=0.&&f<.75){ float h=abs(q.x)/max(l,1e-4),m=streak(q*vec2(.85,1.15)/.34,180.,.55,1.5,(.24+.46*h*h)*(1.-smoothstep(.08,.70,f)),sd); r+=vec4(ICE,1.)*m*(.28+.42*h); r.rgb+=ICE*exp(-f*16.)*.75*exp(-l*1.4); }
  if(b>=0.){ float w=b-.30,m=streak((P-uH.xy)/S/.34,180.,.35,1.4,.52*smoothstep(-.12,.02,w)*(1.-smoothstep(.08,.60,w)),sd); r+=vec4(ICE,1.)*max(m*.55,smoothstep(-.05,0.,w)*exp(-max(w,0.)*11.)*.22); }
  o=r*uG.w;
}`;
/* Khí bị nén bẻ cong mọi thứ phía sau: chép cả khung hình rồi vẽ lại, chỗ quả cầu và vành sóng đi qua thì lệch đi; lúc bao vọt đi thì nhoè toả từ cuối đường bay */
const OS_POST=`#version 300 es
precision highp float; out vec4 o; uniform vec2 uRes; uniform vec4 uO,uR1,uR2,uBl; uniform float uT; uniform sampler2D uSc; // uO: quả cầu, bán kính, mạnh; uR1, uR2: vành sóng (tâm, bán kính, mạnh); uBl: tâm nhoè, mạnh, cỡ khung
${NOISE}
vec2 lens(vec4 R,float w,vec2 P){ vec2 q=P-R.xy; float l=length(q),x=(l-R.z)/w; return -q/max(l,1.)*R.w*exp(-x*x)*(.35-x*.9); }
void main(){
  vec2 P=gl_FragCoord.xy,q=P-uO.xy,d=vec2(0); float l=length(q)/max(uO.z,1.),S=uBl.w;
  if(uO.w>0.&&l<4.6){ float a=atan(q.y,q.x),m=smoothstep(.85,1.1,l)*exp(-max(l-1.,0.)*1.05)*smoothstep(4.6,3.,l)*uO.w; vec2 e=q/max(length(q),1.),c=vec2(cos(a-uT*9.+l*1.6),sin(a-uT*9.+l*1.6)); float n=vn(c*2.4+l*2.5)-.5,k=vn(c*4.6-l*4.+9.)-.5; d+=uO.z*m*(e*n*.20+vec2(-e.y,e.x)*k*.18); }
  if(uR1.w!=0.)d+=lens(uR1,S*.075,P); if(uR2.w!=0.)d+=lens(uR2,S*.06,P);
  vec2 v=(P-uBl.xy),U=(P+d)/uRes; float s=uBl.z*smoothstep(.04,.75,length(v)/S); vec3 c=vec3(0);
  if(s>.0005){ float j=h2(P)-.5; for(int i=0;i<12;i++){ float k=(float(i)+j)/11.; c+=texture(uSc,U-v*s*k/uRes).rgb; } c/=12.; } else c=texture(uSc,U).rgb;
  float z=clamp(length(d)/S*26.,0.,1.); if(z>.03){ vec2 e=d*.12/uRes; c.r=mix(c.r,texture(uSc,U+e).r,z); c.b=mix(c.b,texture(uSc,U-e).b,z); } // tách màu nhẹ ở mép sóng
  o=vec4(c,1);
}`;
export const osFxP=program(BG_VS,OS_FX),osPostP=program(BG_VS,OS_POST);

/* ── Đường bay và dáng bao ── */
const osG=t=>t-OS.HIT,osF=t=>t-OS.OFF,osHeld=OS.OFF-OS.HIT;
const osPush=g=>.13*(1-Math.exp(-g/.035))+.50*Math.pow(clamp(g/osHeld,0,1),2.3); // lúc còn bị quả cầu ghì, cả bao bị đẩy lùi bao xa
//@dung cau
export const osRun=f=>f<=0?0:OS.V*(f-OS.ACC*(1-Math.exp(-f/OS.ACC))); // sau khi đứt xích: gia tốc dần chứ không vọt đi ngay
//@het
const OS_FAR=osRun(OS.BOOM-OS.OFF)+osPush(osHeld),osWhen=q=>{let a=0,b=2;for(let i=0;i<18;i++){const m=(a+b)/2;osRun(m)<q?a=m:b=m}return a}; // osWhen: bao mất bao lâu để đi được quãng q
const osAt=s=>add(OS.from?OS.from.p:[0,0,0],mul(OS.D,s));
const osSpot=()=>OS.from?OS.from.hit:surface(0,OS.Y); // chỗ trúng
function osPlace(t){ // đặt bao: ghì, rồi lao đi vừa xoay vừa kéo dài theo hướng bay. Máy quay chỉ vẽ tới 30 đơn vị nên xa hơn thì kéo lại gần và thu nhỏ đúng tỉ lệ, nhìn vẫn y như ở xa
  const g=osG(t),f=osF(t),s=osPush(Math.min(g,osHeld))+osRun(f),w=osAt(s),r=sub(w,view.cam),k=Math.min(1,22/len(r)),A=OS.from;let R;
  if(f<=0){const q=clamp(g/osHeld,0,1),j=(.004+.006*Math.exp(-g/.2)+.005*q)*Math.sin(t*131);R=m3m(rotAxis([1,0,0],-.05*q+j),m3m(rotAxis([0,1,0],.10*q*q+j),A.R))}
  else{const a=-15*(f-.10*(1-Math.exp(-f/.10))),st=1+.75*Math.exp(-f/.13)*(1-Math.exp(-f/.02)),lt=1/Math.sqrt(st),D=OS.D;R=m3m(rotAxis(norm([1,.20,.34]),a-.05),m3m(rotAxis([0,1,0],.10+5*f),A.R));
    for(let c=0;c<3;c++){const v=R.slice(c*3,c*3+3),d=dot(v,D),n=add(mul(v,lt),mul(D,d*(st-lt)));for(let i=0;i<3;i++)R[c*3+i]=n[i]}}
  OS.k=k;bag.tw=bag.twv=0;bag.bend=[0,0];bag.fly={p:add(view.cam,mul(r,k)),R:R.map(v=>v*k),k:1,far:k};
}
function osCrush(){ // 16 số cho BAG_VS
  const t=fin.t,g=osG(t)+.012,f=Math.max(0,osF(t)),on=f<=0,q=clamp(g/osHeld,0,1),[bv,bs]=osBeat(g),in1=1-Math.exp(-g/.016),ring=Math.exp(-g/.055)*Math.cos(g*62)*.20,rel=on?1:Math.exp(-f/.15)*Math.cos(f*21)+.22*Math.exp(-f/.8)*(1-Math.exp(-f/.1));
  const d=(.36*in1*(1+ring)+.07*q+.035*bv+(.006+.008*q)*Math.sin(t*150))*rel,th=(OS.th=(.50*(1-Math.exp(-g/.075))+.12*q+.035*bv)*(on?1:Math.exp(-f/.22)*Math.cos(f*15))),w=on?1-Math.exp(-g/.045):Math.exp(-f/.45),fr=on?bs*3.3:f*5.5,am=on?(bs<g?.050+.040*q:.100)*Math.exp(-bs/(bs<g?.20:.30))*in1:.115*Math.exp(-f/.16);
  const tw=on?.42*q*q:.42*Math.exp(-f/.12)+1.5*Math.sin(f*12)*Math.exp(-f/.45),whip=on?-.10*(1-Math.exp(-g/.07))+.26*q*q:.16*Math.exp(-f/.1)-.42*Math.sin(f*14)*Math.exp(-f/.38);
  return[...OS.C,d,...OS.F,.36,th,fr,am,w,tw,whip,0,OS.seed];
}
function osBend(p){ // điểm p ở đầu bao (toạ độ bao) nằm đâu sau khi thân cong, cùng công thức với crush() trong BAG_VS
  const H=norm([OS.F[0],0,OS.F[2]]),X=cross([0,1,0],H),s=p[1]-OS.C[1],h=Math.sqrt(s*s+.18),a=OS.th*s/h,u=dot(p,H);return add(add(mul(X,dot(p,X)),[0,OS.C[1]+s-(1-Math.cos(OS.th))*(s-.4243*Math.atan(s/.4243))+u*Math.sin(a),0]),mul(H,u*Math.cos(a)-Math.sin(OS.th)*(h-.4243)));
}
export const osBagMesh=()=>OS.mesh||(OS.mesh=(()=>{ // cùng biên dạng với bagMesh nhưng mịn gấp mấy lần cho nếp nhăn rõ
  const c=.085,L=[BR-c,c*Math.PI/2,BH-2*c],T=2*(L[0]+L[1])+L[2],pf=u=>{let s=u*T,m=1;if(s>T/2){s=T-s;m=-1}if(s<L[0])return[s,-HALF*m,0,-m];s-=L[0];if(s<L[1]){const a=s/c;return[BR-c+c*Math.sin(a),(-HALF+c-c*Math.cos(a))*m,Math.sin(a),-Math.cos(a)*m]}return[BR,(-HALF+c+s-L[1])*m,1,0]};
  return grid(176,168,(u,v)=>{const q=pf(u),a=v*2*Math.PI+Math.PI,s=Math.sin(a),k=Math.cos(a);return[[q[0]*s,q[1],q[0]*k],[q[2]*s,q[3],q[2]*k]]})})());

/* ── Xích: căng ra từng mắt, đứt phựt, khúc trên giật ngược lên rồi đung đưa, bốn dây ngắn quất theo sau bao ── */
const OS_LN=14,osTaut=(a,b,n,out,k=1)=>{const d=sub(b,a),st=Math.max(1,len(d)/n/.068);for(let i=0;i<n;i++){const m=linkAt(add(a,mul(d,(i+.5)/n)),d,(i%2)*Math.PI/2+.4,k);for(let j=8;j<11;j++)m[j]*=st/k*Math.min(1,k);out.push(m)}}; // mắt xích dài ra theo độ căng
function osLinks(out,pv,sw,gone){
  const t=fin.t,f=osF(t),k=OS.k;
  if(!gone&&k>.12){
    const top=osBend([0,HALF,0]),ax=norm(sub(osBend([0,HALF+.1,0]),top)),wp=v=>add(bag.pos,m3v(bag.M,v)),up=norm(m3v(bag.M,ax)),pull=f<0?norm(sub(pv,wp(top))):norm(add(mul(OS.D,-1),mul(up,.9*Math.exp(-f/.05)+.35*Math.sin(f*31)))),dir=norm(add(up,mul(pull,f<0?1.4:2.2*ease(f,0,.06)))); // khớp nối bị kéo về phía chỗ treo, bay đi rồi thì rớt lại phía sau
    const j=add(wp(top),mul(dir,SWIVEL*k*(f<0?1.10:1)));sw.splice(0,3,...j);for(let i=0;i<4;i++){const a=Math.PI/4+i*Math.PI/2;osTaut(wp(osBend([Math.sin(a)*(BR-.07),HALF,Math.cos(a)*(BR-.07)])),j,7,out,k)}
    if(f<0)osTaut(j,pv,OS_LN,out);else{const e=norm(add(dir,[.5*Math.sin(f*40),.5*Math.cos(f*33),0]));osTaut(j,add(j,mul(e,.20*k)),3,out,k)}
  }
  if(f>=0&&OS.rope){const n=OS.rope;for(let i=0;i<n.length-1;i++)out.push(linkAt(mul(add(n[i].p,n[i+1].p),.5),sub(n[i+1].p,n[i].p),(i%2)*Math.PI/2+.4));for(const b of OS.bits)if(f<b.life)out.push(linkAt(add(b.p,add(mul(b.v,f),[0,-6*f*f,0])),[Math.sin(b.w*f+b.r),Math.cos(b.w*f),Math.sin(b.w*f*.7)],b.r))}
}
function osSnap(){ // đứt ở gần khớp nối
  const pv=[0,HALF+CHAIN,0],n=OS_LN,sw=[];osLinks([],pv,sw,false);const d=sub(sw.length?sw:[0,HALF+SWIVEL,-.6],pv);
  OS.rope=Array.from({length:n-1},(_,i)=>{const p=add(pv,mul(d,i/n)),v=mul(add(mul(d,-5.5),[rnd(-1.2,1.2),1.5,3.2]),(i/n)**1.5/60);return{p,o:sub(p,v)}});OS.bits=Array.from({length:6},()=>({p:add(pv,mul(d,.95)),v:[rnd(-2.6,2.6),rnd(-.5,2.6),rnd(.2,3.4)],w:rnd(-24,24),r:rnd(0,6),life:rnd(.5,.9)}));
}
function osRope(raw){
  const n=OS.rope;if(!n)return;const pv=[0,HALF+CHAIN+bag.lift,0],m=Math.max(1,Math.round(raw*180));
  for(let s=0;s<m;s++){for(const q of n){const v=mul(sub(q.p,q.o),.992);q.o=q.p;q.p=add(add(q.p,v),[0,-9/180/180*3,0])}for(let k=0;k<6;k++){n[0].p=pv;for(let i=0;i<n.length-1;i++){const d=sub(n[i+1].p,n[i].p),l=len(d)||1,e=(l-.070)/l;if(i)n[i].p=add(n[i].p,mul(d,e*.5));n[i+1].p=sub(n[i+1].p,mul(d,e*(i?.5:1)))}}}
}

/* ── Bàn tay ── */
const OS_FING=[[[8,22,13],[9,25,15],[11,27,17],[15,25,15]],[[.082,-.018,-.055],[.160,-.050,.012],[.196,-.098,.088]],[1.25,1.1,1.15,1.2]],OS_TH=[.30,.66,1.02]; // các ngón khum quanh quả cầu; cổ tay ngửa: lúc nâng cầu, giữa chừng, lúc đẩy tới
const osHands=i=>{if(!OS.hands[i])OS.hands[i]=makeHand(OS_FING[0],OS_FING[1],.35,OS_FING[2],[OS_TH[i],.13]);return OS.hands[i]};
OS_TH.forEach((_,i)=>later('orbital',()=>{osHands(i)},3));later('orbital',()=>{osBagMesh()});
const osMix=(A,B,e)=>({pos:mix3(A.pos,B.pos,e),a:norm(mix3(A.a,B.a,e)),g:norm(mix3(A.g,B.g,e)),th:lerp(A.th,B.th,e)});
function osFrame(p){const i=p.th<.48?0:p.th<.84?1:2,b=OS_TH[i],e=norm(sub(p.g,mul(p.a,dot(p.g,p.a))));return{i,f:add(mul(p.a,-Math.cos(b)),mul(e,Math.sin(b))),u:add(mul(p.a,Math.sin(b)),mul(e,Math.cos(b)))}}
const osGrip=z=>lerp(1.18,1.0,clamp((z-.5)/2.2,0,1));
function osArm(t){ // tay phải: đưa ra trước, kéo về bên hông, run lên vì sức ép, đẩy thẳng tới, ghì vào bao, bao bật đi thì đẩy lút theo phương ngang rồi hạ xuống, ra khỏi khung hình. a: cổ tay về khuỷu, g: phía mu cẳng tay
  const at=(x,m,y,d,a,g,th)=>{const hh=view.tan*d,hw=hh*view.aR;return{pos:[Math.min(m,hw*x,Math.max(.12,hw-.27)),y*hh,5-d],a:norm(a),g:norm(g),th}},UP=[.10,-1,-.12];
  const A=at(.34,.40,-.56,2.45,[.36,-.66,.66],UP,.30),B=at(.52,.66,-.72,2.02,[.42,-.60,.68],UP,.30),w=osWild(t);let p=osMix(A,B,ease(t,.34,1.30));
  p.pos=add(p.pos,[0,-.03*w,.10*w+.07*ease(t,OS.GO-.24,OS.GO-.03)]);p.pos[1]-=1.5*view.tan*2.2*(1-ease(t,.04,.36));
  const q=(.0015+.0075*w)*(t<OS.GO?1:0);p.pos=add(p.pos,[Math.sin(t*83)*q,Math.sin(t*97)*q,Math.sin(t*71)*q]);if(t<OS.GO)return p;
  const g=osG(t),f=osF(t),K={a:norm([.36,-.50,.80]),g:norm([.04,.86,.50]),th:1.02},{u}=osFrame(K),R=osR(Math.min(t,OS.OFF)),sink=g<0?0:osPush(Math.min(g,osHeld))+.40*(1-Math.exp(-g/.016))*(1+.12*g/osHeld),c=add(osSpot(),mul(OS.D,sink-R*.62)); // tâm quả cầu lún vào bao
  K.pos=add(c,mul(u,R+.075));if(g>0&&f<0){const j=.004+.006*g/osHeld+.006*osBeat(g)[0];K.pos=add(K.pos,[Math.sin(t*140)*j,Math.sin(t*157)*j,0])}
  if(f<=0){const e=Math.pow(clamp((t-OS.GO)/(OS.HIT-OS.GO),0,1),1.7),m=osMix(p,K,e);m.pos=add(m.pos,[0,.10*Math.sin(Math.PI*e),0]);return m}
  const go=.78*(1-Math.exp(-f/.11)),dn=Math.pow(ease(f,.14,.82),1.25),lo=(2-view.k)*view.tan/view.k,F={pos:K.pos,a:norm([.20,-.24,.95]),g:norm([.03,.93,.36]),th:1.02},E={...at(.62,.74,0,2.9,[.24,-.30,.92],[.03,.90,.42],1.02)};E.pos[1]=-lo*2.9-.85; // go: còn đà nên lao thêm tới trước, giữ nguyên độ cao; dn: rồi mới chúi xuống. lo: mép dưới khung hình
  const m=osMix(osMix(K,F,ease(f,0,.16)),E,dn);m.pos=add(m.pos,[0,Math.sin(t*101)*Math.exp(-f*7)*.012,-go*(1-dn)]);return m;
}
function osHand(t){const p=osArm(t),F=osFrame(p),z=osGrip(p.pos[2]),x=cross(F.u,F.f);return{...p,...F,z,M:mat(mul(x,z),mul(F.u,z),mul(F.f,z),p.pos)}}
function osOrb(t){const h=osHand(t),R=osR(t);return{p:add(h.pos,add(mul(h.u,-(.062*h.z+R+.012)),mul(h.f,.055*h.z))),r:R,h}} // quả cầu nổi trên lòng bàn tay

/* ── Các đám hạt. Vị trí tính thẳng từ thời gian nên không phải lưu gì, tua hay khựng đều đúng ── */
const osRise=t=>ease(t,OS.IGN,OS.IGN+.25)*(1-ease(t,OS.GO,OS.GO+.05));
function osGather(front){ // tụ lực: bụi và hạt sáng bị hút xoáy vào quả cầu, gió cuốn quanh bàn tay, tia điện, tia lửa văng ra. front: nửa nằm phía trước bàn tay
  const t=fin.t,on=osRise(t),O=osOrb(t),c=O.p,R=O.r,pw=osPower(t),w=osWild(t);if(on<=0)return;const P=spPx(c);
  for(let i=0,n=70+190*pw|0;i<n;i++){ // hút vào
    const T=lerp(.95,.42,pw)*(.7+.6*osHash(i)),x=(t+osHash(i*3)*9)/T,k=Math.floor(x),e=x-k;if(t-e*T<OS.IGN-.1)continue;const h=j=>osHash(i*7.3+k*1.7+j*31),r0=(.55+1.75*h(1)*(1+.5*w))*(1+.3*pw),a0=h(2)*6.283,z0=(h(3)-.42)*1.5,dusty=h(4)<.45;if((z0>.05)!==front)continue;
    const at=q=>{const m=Math.pow(1-q,1.35),r=R*.85+(r0-R)*m,a=a0-(1.1+3.2*w)*Math.pow(q,1.8)*1.5;return spPx([c[0]+Math.cos(a)*r,c[1]+Math.sin(a)*r*(.86+.14*q),c[2]+z0*m])},d=lerp(.05,.10,e)*(.6+.5*w)*(dusty?.45:1),b=at(e),a=at(Math.max(0,e-d)),al=on*Math.min(1,e*5)*(1-ease(e,.93,1));
    if(dusty)osSeg(a,b,.002,.0045+.004*h(5),OC.dust,al*.75,-1,.35);else{const c=h(6)<.5?OC.cya:OC.ice,s=.0030+.0026*h(5),m=w>.05?6:2;let q=a;for(let j=1;j<=m;j++){const p=j<m?at(Math.max(0,e-d*(1-j/m))):b;osSeg(q,p,s*(j-1)/m,s*j/m,c,al*(j/m)**1.3,.8,.2);q=p}} // vệt dài thì chia nhỏ cho cong theo vòng xoáy
  }
  for(let i=0;i<11;i++){ // lốc gió quanh cổ tay và bàn tay: những dải khí cong quay cùng nhịp quả cầu
    const v=ease(t,OS.IGN+.35+.09*i,OS.FULL+.05*i)*on;if(v<=0)continue;const y=lerp(-1.75,1.5,i/10),r=R*(1.32+.30*Math.abs(y)+.22*osHash(i+3))*(1+.18*w),a0=osTurn(t)*6.283*(.62+.25*osHash(i))+i*2.4,L=1.5+1.3*osHash(i+9),n=14,tl=.30+.10*Math.sin(i*5),al=(.20+.42*w)*v*(.6+.4*Math.sin(t*(5+i)+i));let q=null;
    for(let j=0;j<=n;j++){const a=a0-L*(1-j/n),x=Math.cos(a)*r,z=Math.sin(a)*r,b=spPx([c[0]+x+y*R*.22,c[1]+y*R*.95-x*tl+.02*Math.sin(a*3+i),c[2]+z]);if(q&&(z>0)===front)osSeg(q,b,.010*(j-1)/n*(.7+w),.010*j/n*(.7+w),i%3?OC.air:OC.cya,al*(j/n)*Math.min(1,(n+1-j)/3),.4,.75);q=b}
  }
  if(!front)return;
  const sd=Math.floor(t*22),arcs=pw<.12?0:2+5*pw+4*w|0;
  for(let i=0;i<arcs;i++){const h=j=>osHash(i*13.7+sd*3.1+j*17);if(h(0)<.25)continue;const a=h(1)*6.283,sp=(h(2)-.5)*2.2,r1=R*(1.25+(.5+.9*w)*h(3)),n=7;let q=null;for(let j=0;j<=n;j++){const e=j/n,r=lerp(R*.92,r1,Math.sin(e*Math.PI*.62)),b=a+sp*e,z=j&&j<n?(h(j+5)-.5)*R*.34:0,p=[P[0]+(Math.cos(b)*r-Math.sin(b)*z)*P[2],P[1]+(Math.sin(b)*r+Math.cos(b)*z)*P[2],P[2]];if(q){osSeg(q,p,.011,.011,OC.blu,.30*on,0,1);osSeg(q,p,.0030*(1-e*.6),.0030*(1-e*.7),OC.cya,on,1,0)}q=p}} // tia điện nhảy trên mặt cầu
  for(let i=0,n=8+30*pw|0;i<n;i++){const T=.22+.22*osHash(i+50),x=(t+osHash(i*5+2)*5)/T,k=Math.floor(x),e=x-k,h=j=>osHash(i*3.7+k*2.3+j*19),a=h(1)*6.283,v=R*(1.2+3*h(2)*(1+w)),at=q=>[P[0]+(Math.cos(a)*(R+v*q*.6)-Math.sin(a)*v*q)*P[2],P[1]+(Math.sin(a)*(R+v*q*.6)+Math.cos(a)*v*q-.25*q*q)*P[2],P[2]];osSeg(at(Math.max(0,e-.22)),at(e),.0006,.0028,OC.ice,on*(1-e)*.95,1,.1)} // tia lửa văng theo chiều quay
}
export const osThrow=(o,i,q,v,drag,grav,near=.30)=>{const at=x=>{const u=(1-Math.exp(-drag*x))/drag;return[o[0]+v[0]*u,o[1]+v[1]*u-grav*x*x,o[2]+v[2]*u]},b=at(q),a=at(Math.max(0,q-i));return b[2]>view.cam[2]-near||a[2]>view.cam[2]-near?null:[spPx(a),spPx(b)]}; // hạt bị ném đi có sức cản; i: đuôi dài bao nhiêu giây
function osBlast(){ // lúc trúng và lúc bao bật đi: khí nén quật bụi, vụn da và tia năng lượng ra mọi phía
  const t=fin.t,o=OS.from.hit;
  for(const[T0,n,vm,s0]of[[OS.HIT,300,1,0],[OS.OFF,230,1.35,900]]){const q=t-T0;if(q<=0||q>1.2)continue;const O=add(o,mul(OS.D,T0===OS.HIT?.05:.45));
    for(let i=0;i<n;i++){const h=j=>osHash(i*5.3+s0+OS.seed+j*23),life=.25+.75*h(1)**1.5;if(q>life)continue;const a=h(2)*6.283,el=h(3)*.9-.12,v=(5+21*h(4)**1.6)*vm,p=osThrow(O,.022+.02*h(5),q,[Math.cos(a)*v*(1-el*.4),Math.sin(a)*v*(1-el*.4),el*v*.55],4.2,h(6)<.4?2.2:.6);if(!p)continue;const k=1-(q/life)**2,ty=h(6);
      if(ty<.34)osSeg(p[0],p[1],.006,.014+.020*h(7),OC.dust,k*.50,-1,1);else if(ty<.44)osSeg(p[0],p[1],.004,.011,[.05,.05,.09],k,-1,0);else osSeg(p[0],p[1],.0006,.005+.004*h(7),ty<.75?OC.cya:OC.ice,k,1,.15)}}
  const g=osG(t);if(g>0&&osF(t)<0)for(let i=0;i<70;i++){const T=.12+.16*osHash(i),x=(t+osHash(i*3+1))/T,k=Math.floor(x),e=x-k,h=j=>osHash(i*7.1+k*1.9+j*13),a=h(1)*6.283,r=.26,v=6+9*h(2),c=add(o,mul(OS.D,osPush(g)+.05)),p=[c[0]+Math.cos(a)*r,c[1]+Math.sin(a)*r,c[2]+.10],l=osThrow(p,.02,e*T,[Math.cos(a)*v*.55-Math.sin(a)*v,Math.sin(a)*v*.55+Math.cos(a)*v,2+3*h(3)],5,1);if(l)osSeg(l[0],l[1],.0008,.0055,h(4)<.5?OC.ice:OC.cya,(1-e*e),1,.1)} // quả cầu nghiến vào bao, tia lửa bắn tiếp tuyến
}
const osHid=p=>{const d=5-p[2],x=(p[0]-view.cam[0])/d,K=clamp(OW.tw/.62,.62,1.05);return OW_TR.some(([u,z,r],i)=>d>z&&Math.abs(x-u*OW.tw*(i===1||i===2?1+1.1*(1.05-K):1))<r*K/z)}; // hạt bay ra sau thân cây gần thì khuất
function osDirt(){ // đất vụn, sỏi, cành lá bị cày tung lên dọc hai bên đường đánh, văng sang hai phía rồi rơi xuống
  const t=fin.t,A=osAt(0);
  for(const[T0,n,c0,v0,s0]of[[OS.HIT,260,230,.75,300],...OS.GRIND.map((p,i)=>[OS.HIT+p,46,230,.42+.07*i,4000+i*300]),[OS.OFF,620,300,1,2100]])for(let i=0;i<n;i++){const h=j=>osHash(i*4.7+s0+OS.seed+j*27),L=.4+24*h(1)**1.7,q=t-T0-L/c0-.05*h(9);if(q<=0||q>2.4)continue;const sg=h(2)<.5?-1:1,big=h(3)**5,v=(3.2+13*h(4)**1.5)*v0,up=(1.6+8.5*h(5)**1.6)*v0,o=[A[0]+OS.D[0]*L+sg*(.25+1.5*h(6)),-OW.G+.04,-L];
    const at=x=>{const u=(1-Math.exp(-1.25*x))/1.25;return[o[0]+sg*v*u,o[1]+up*u-4.6*x*x,o[2]-(1.5+7*h(7))*u]},b=at(q);if(b[1]<-OW.G||b[2]>view.cam[2]-1||osHid(b))continue;const a=at(Math.max(0,q-.008-.012*h(8))),k=Math.min(1,q*20),z=.007+.022*h(8)*h(8)+.055*big,c=h(10);
    osSeg(spPx(a),spPx(b),z*.7,z*(.8+.3*h(11)),c<.45?[.17,.12,.08]:c<.70?[.36,.27,.17]:c<.86?[.62,.51,.35]:c<.93?[.40,.38,.34]:[.20,.30,.11],k*.95,-1,big>.1?0:.25)}
}
function osTrail(){ // sau lưng bao: bốn dải năng lượng xoắn quanh đường bay
  const f=osF(fin.t);if(f<=.01||fin.t>=OS.BOOM)return;const s=Math.max(0,osRun(f)+osPush(osHeld)-.9),al=.8*ease(f,.01,.07)*(1-ease(f,.62,1.05)),n=96;if(al<=0)return;
  for(let i=0;i<4;i++){let q=null;for(let j=0;j<=n;j++){const e=j/n,x=s*Math.pow(e,1.7),a=e*15-f*34+i*1.571,r=lerp(.70,.54,e)*(1+.25*Math.sin(e*9+i)),w=add(osAt(x),[Math.cos(a)*r,Math.sin(a)*r,0]);if(w[2]>view.cam[2]-1){q=null;continue}const b=spPx(w);if(q)osSeg(q,b,.05*e,.05*(e+.04),i%2?OC.cya:OC.blu,al*(.15+.85*e),.75,.55);q=b}}
}
function osEmbers(){ // sau vụ nổ: hạt năng lượng văng ra, nhiều hạt vỡ tiếp thành hạt nhỏ hơn, chập chờn rồi tắt dần; tia điện sót lại
  const b=fin.t-OS.BOOM;if(b<0||b>OS.OUT)return;const E=add(view.cam,mul(norm(sub(osAt(OS_FAR),view.cam)),20)),fade=osFade(fin.t);
  for(let i=0;i<620;i++){const kid=i%3,p0=(i/3|0),h=j=>osHash(p0*3.9+OS.seed*2+j*29),c=j=>osHash(i*6.1+OS.seed+j*37),ts=.16+.34*h(1),big=h(2),life=(.55+2.2*c(1)**1.7)*(kid?.95:1);if(b>life||b<.015)continue;
    const a=h(3)*6.283,v=(3+19*h(4)**.8),z=(h(5)-.35)*22,V=[Math.cos(a)*v,Math.sin(a)*v*.92+.8,z],K=2.3,at=q=>{const u=(1-Math.exp(-K*q))/K;let x=E[0]+V[0]*u,y=E[1]+V[1]*u-.32*q*q,w=E[2]+V[2]*u;if(kid&&q>ts){const d=(1-Math.exp(-3*(q-ts)))/3,m=5.5;x+=(c(2)-.5)*2*m*d;y+=(c(3)-.5)*2*m*d;w+=(c(4)-.5)*m*d}return[x,y,w]};
    const w1=at(b),w0=at(Math.max(0,b-lerp(.055,.03,Math.min(1,b))));if(w1[2]>view.cam[2]-1||w0[2]>view.cam[2]-1)continue;const k=1-(b/life)**1.6,tw=b>.5?.45+.55*Math.sin(b*(14+20*c(5))+i):1,sz=(.030+.066*big)*(kid?.62:1)*(.40+.60*k);osSeg(spPx(w0),spPx(w1),sz*.12,sz,c(6)<.35?OC.ice:c(6)<.75?OC.cya:OC.blu,k*Math.max(.12,tw)*fade,1,.3);if(big>.72&&!kid)osSeg(spPx(w1),spPx(w1),sz*4,sz*4,OC.blu,k*.30*fade,0,1)}
  const P=spPx(E),sd=Math.floor(b*18),S=P[2]*7.4;if(b>.10&&b<1.7)for(let i=0;i<7;i++){const h=j=>osHash(i*17.3+sd*2.7+j*11);if(h(0)>.8*(1-b/1.8))continue;const a=h(1)*6.283,r0=S*(.05+.40*h(2)),L=S*(.12+.26*h(3)),x0=P[0]+Math.cos(a)*r0,y0=P[1]+Math.sin(a)*r0,d=h(4)*6.283;let q=null;for(let j=0;j<=8;j++){const e=j/8,o=j&&j<8?(h(j+6)-.5)*L*.42:0,p=[x0+Math.cos(d)*L*e-Math.sin(d)*o,y0+Math.sin(d)*L*e+Math.cos(d)*o,P[2]];if(q){osSeg(q,p,.075,.075,OC.blu,.30*fade,0,1);osSeg(q,p,.020,.020*(1-e*.7),OC.cya,.95*fade,1,.1)}q=p}} // điện dư loằng ngoằng quanh chỗ nổ
}

/* ── Vẽ ── */
const osFade=t=>1-ease(t,OS.BOOM+OS.OUT-.75,OS.BOOM+OS.OUT-.08);
const osNight=t=>t<OS.OFF?.80*ease(t,.10,1.25)*(1-.30*ease(t,OS.HIT+.02,OS.HIT+.14)):t<OS.BOOM?.56*(1-ease(t,OS.OFF,OS.OFF+.20)):.80*ease(t,OS.BOOM+.02,OS.BOOM+.12)*(1-ease(t,OS.BOOM+1.35,OS.BOOM+2.5)); // 1 là tối nhất: rừng sẫm lại lúc tụ lực, bừng sáng lúc bao văng đi, sẫm lại lúc nổ cho năng lượng nổi bật
function osScene(){ // khu rừng, bụi đất, rồi vụ nổ
  const t=fin.t,g=osG(t),f=osF(t),b=t-OS.BOOM,O=osOrb(Math.min(t,OS.OFF)),w=osWild(t),pw=osPower(t),hit=osSpot(),far=OS.from?osAt(OS_FAR):add(hit,mul(OS.D,OS_FAR)),nt=osNight(t);osTarget();osForest();gl.activeTexture(gl.TEXTURE7);gl.bindTexture(gl.TEXTURE_2D,OW.tex);gl.activeTexture(gl.TEXTURE0);OSK.fr=(OSK.fr+1)%64;
  const put=(u,orb)=>{osEye(u);gl.uniform3fv(u.uP,hit);gl.uniform3fv(u.uD,OS.D);gl.uniform4f(u.uB,g<0?-1:g,f<0?-1:f,0,1-.42*nt);gl.uniform4f(u.uL,...O.p,orb);gl.uniform4f(u.uE,...far,b<0?0:2.0*Math.exp(-b*1.25)*Math.min(1,b/.02))},glow=g<0?.75*pw+.55*osPulse(t)*pw+.3*w:f<0?1.1:1.6*Math.exp(-f*9);
  gl.bindFramebuffer(gl.FRAMEBUFFER,OSK.fb);gl.viewport(0,0,OSK.w,OSK.h);gl.disable(gl.DEPTH_TEST);gl.disable(gl.BLEND);gl.bindVertexArray(bgVAO);const mixK=b>=0&&b<2.6||g>=0&&g<.05?1:g>.25&&f<0?.55:g>=0&&f<.35?.82:OS.fresh?1:g<0?lerp(.6,1,w):.72;OS.fresh=false;if(mixK<1){gl.enable(gl.BLEND);gl.blendColor(0,0,0,mixK);gl.blendFunc(gl.CONSTANT_ALPHA,gl.ONE_MINUS_CONSTANT_ALPHA)} // bụi đang trôi êm thì trộn với khung trước cho mịn
  const u=osDustP.u;gl.useProgram(osDustP.p);gl.uniform2f(u.uRes,OSK.w,OSK.h);put(u,glow);gl.uniform4f(u.uS,g<0?ease(t,.30,OS.FULL)*.7+.5*w:0,REDUCED?0:2.2*ease(t,OS.IGN,OS.FULL)+5.2*Math.pow(clamp((t-OS.FULL)/(OS.GO-OS.FULL),0,1),1.7)+.5*t,.10+.65*w,OS.seed);gl.drawArrays(gl.TRIANGLES,0,3);gl.disable(gl.BLEND);
  if(b>=0&&b<2.6){const q=osBoomP.u,e=spPx(far),k=OSK.w/glc.width,S=osFrameSize();gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);gl.useProgram(osBoomP.p);gl.uniform1i(q.uN,4);gl.uniform2f(q.uRes,OSK.w,OSK.h);gl.uniform2f(q.uAt,e[0]/glc.width,e[1]/glc.height);gl.uniform4f(q.uK,S*k*.72,b,OS.seed,1-ease(b,1.8,2.6));gl.drawArrays(gl.TRIANGLES,0,3);gl.disable(gl.BLEND)}
  gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.viewport(0,0,glc.width,glc.height);
  overlay(()=>{const u=osLandP.u;gl.useProgram(osLandP.p);gl.uniform2f(u.uRes,glc.width,glc.height);put(u,glow*(t<OS.IGN?0:1));gl.uniform4f(u.uK,nt,osFade(t),t,OS.seed);const c=spPx(O.p);gl.uniform4f(u.uF,c[0],c[1],OS.wood,osFrameSize())});osPass(0);
}
export const osFrameSize=()=>Math.min(glc.height,glc.width*1.5);
function osPass(pass){
  const t=fin.t;overlay(()=>{const u=osFxP.u,hit=spPx(osSpot()),far=spPx(add(view.cam,mul(OS.D,1e3))),f=osF(t),O=osOrb(Math.min(t,OS.OFF)),o=spPx(O.p),p=OS.from&&f>0?spPx(osAt(osRun(f)+osPush(osHeld))):hit;gl.useProgram(osFxP.p);gl.uniform1i(u.uPass,pass);gl.uniform1i(u.uSky,5);gl.uniform2f(u.uRes,glc.width,glc.height);gl.uniform1f(u.uSd,t);
    gl.uniform4f(u.uA,...hit,t<OS.HIT?-1:osG(t));gl.uniform4f(u.uB,p[0],p[1],p[2]*BR,f>0&&t<OS.BOOM?ease(f,0,.05)*(1-ease(f,.50,OS.GLINT-OS.OFF)):0);gl.uniform4f(u.uH,far[0],far[1],osFrameSize(),t<OS.BOOM?-1:t-OS.BOOM);
    gl.uniform4f(u.uG,clamp(osG(t)/osHeld,0,1),0,t<OS.GLINT||t>OS.BOOM?0:Math.sin(Math.PI*clamp((t-OS.GLINT)/(OS.BOOM-OS.GLINT),0,1))**.7,osFade(t)*(pass?1:ease(OS.wood,.25,.85)));gl.uniform4f(u.uO,o[0],o[1],O.r*o[2],osPower(t)*(1+.6*osPulse(t))*(t<OS.OFF?1:0));gl.uniform4f(u.uQ,f<0?-1:f,osTurn(t)*6.2831853,REDUCED?0:1,osG(t)>=OS.GRIND[0]?osBeat(osG(t))[1]:-1);
    gl.uniform4fv(u.uRg,OS.RINGS.flatMap((q,i)=>{const e=f-osWhen(q),c=spPx(OS.from?osAt(q):hit);return[c[0],c[1],Math.max(1,c[2]*(.9+.45*i+(1.7+1.9*i)*(1-Math.exp(-e*5)))),e<0||t>OS.BOOM+.2?0:e/(.55+.06*i)]}))});
}
function osBall(){ // quả cầu
  const t=fin.t;if(t<OS.IGN||t>OS.OFF+.12)return;const O=osOrb(t),c=spPx(O.p),r=O.r*c[2],k=3.4*r,u=osOrbP.u;if(r<.5)return;gl.disable(gl.DEPTH_TEST);gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);gl.useProgram(osOrbP.p);gl.bindVertexArray(bgVAO);gl.uniform1i(u.uN,4);
  gl.uniform4f(u.uQ,c[0]/glc.width*2-1,c[1]/glc.height*2-1,k/glc.width*2,k/glc.height*2);gl.uniform4f(u.uC,c[0],c[1],r,osPower(t));gl.uniform4f(u.uK,osTurn(t)*6.2831853,osWild(t),t<OS.HIT?osPulse(t):.45+.3*Math.sin(t*90)+.5*osBeat(osG(t))[0],(1-ease(t,OS.OFF,OS.OFF+.10))**2);gl.drawArrays(gl.TRIANGLE_STRIP,0,4);gl.disable(gl.BLEND);gl.enable(gl.DEPTH_TEST);
}
export function osGrab(r){ // chép khung hình đang có trên màn hình vào ảnh OS.tex, cắm ở ô 6. r=[x,y,rộng,cao]: chỉ chép ô này, ngoài ô vẫn là ảnh cũ nên lượt vẽ sau không được đọc ra ngoài
  const w=glc.width,h=glc.height;gl.activeTexture(gl.TEXTURE6);if(!OS.tex)OS.tex=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,OS.tex);if(OS.w!==w||OS.h!==h){OS.w=w;OS.h=h;gl.texImage2D(gl.TEXTURE_2D,0,gl.RGB8,w,h,0,gl.RGB,gl.UNSIGNED_BYTE,null);for(const[k,v]of[[gl.TEXTURE_MIN_FILTER,gl.LINEAR],[gl.TEXTURE_MAG_FILTER,gl.LINEAR],[gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE]])gl.texParameteri(gl.TEXTURE_2D,k,v)}
  const[x,y,cw,ch]=r||[0,0,w,h];gl.copyTexSubImage2D(gl.TEXTURE_2D,0,x,y,x,y,cw,ch);gl.activeTexture(gl.TEXTURE0);
}
function osBendAir(){ // chép khung hình vừa vẽ, vẽ lại có khúc xạ và nhoè
  const t=fin.t,g=osG(t),f=osF(t),b=t-OS.BOOM,S=osFrameSize(),w=glc.width,h=glc.height,orb=t>OS.IGN&&t<OS.OFF,A=t>=OS.OFF&&f<.9?[.10+3.0*(1-Math.exp(-f*3.6)),.075*(1-ease(f,.3,.8))]:g>0&&g<1?[.08+2.3*(1-Math.exp(-g*3.1)),.060*(1-ease(g,.3,.9))]:[0,0],B=b>0&&b<1.1?[2.6*(1-Math.exp(-b*2.4)),.045*(1-ease(b,.3,1))]:[0,0];
  const thrust=ease(t,OS.GO,OS.HIT)*(1-ease(t,OS.HIT,OS.HIT+.06)),bl=REDUCED?0:Math.max(.10*thrust,f>0?.17*Math.exp(-f/.13):0,b>.22?.07*Math.exp(-Math.abs(b-.32)/.10):0);if(!orb&&!A[1]&&!B[1]&&bl<.001)return;
  osGrab();
  const u=osPostP.u,O=osOrb(Math.min(t,OS.OFF)),o=spPx(O.p),hit=spPx(osSpot()),far=spPx(add(view.cam,mul(OS.D,1e3))),c=f>0?far:hit;gl.disable(gl.DEPTH_TEST);gl.useProgram(osPostP.p);gl.bindVertexArray(bgVAO);gl.uniform1i(u.uSc,6);gl.uniform2f(u.uRes,w,h);gl.uniform1f(u.uT,t);
  gl.uniform4f(u.uO,o[0],o[1],O.r*o[2],orb?osPower(t)*(.40+.45*osWild(t))*(1-.75*ease(t,OS.GO,OS.HIT)):0);gl.uniform4f(u.uR1,hit[0],hit[1],A[0]*S,A[1]*S);gl.uniform4f(u.uR2,far[0],far[1],B[0]*S,B[1]*S);gl.uniform4f(u.uBl,c[0],c[1],bl,S);gl.drawArrays(gl.TRIANGLES,0,3);gl.enable(gl.DEPTH_TEST);
}

/* ── Diễn biến ── */
const osCue=(k,at=0)=>{const c=osPlay(k,at);if(c)OS.snd.push(c)},osHush=d=>{for(const c of OS.snd)c.fade(d);OS.snd=[]};
const OS_EV=[ // [giây, việc cần làm]
  [0,()=>osCue('charge',fin.t)],
  [OS.IGN,()=>{game.flash=Math.max(game.flash,.30)}],
  [OS.FULL,()=>{game.flash=Math.max(game.flash,.40);if(opts.shake)game.quake=Math.max(game.quake,.30)}],
  [OS.GO,()=>{game.slow=1}],
  [OS.HIT,()=>{ // chạm: tiếng và nét lõm đầu tiên nằm trong cùng một khung hình
    const h=surface(0,OS.Y);OS.from={p:[...bag.pos],R:[...bag.M],hit:h};OS.C=m3tv(bag.M,sub(h,bag.pos));OS.F=norm(m3tv(bag.M,OS.D));for(const d of dents)d.a=d.v=0;osHush(.03);osCue('hit');countHit();quake(1.5,20);if(navigator.vibrate&&document.body.dataset.input==='touch')navigator.vibrate([150,30,960])}],
  [OS.OFF,()=>{osPlace(OS.OFF);osCrush();osSnap();osCue('fly');quake(1.6,22)}], // xích đứt, bao vọt đi
  [OS.BOOM,()=>{osPlace(OS.BOOM);bag.fly.k=1.35/OS.k;osHush(.12);osCue('boom');knockOut({late:OS.LATE,mute:true});game.slow=1;game.kz=game.kv=0;game.flash=0;game.stop=0;quake(.9,12);if(navigator.vibrate&&document.body.dataset.input==='touch')navigator.vibrate([70,180,560])}],
  [OS.BOOM+.30,()=>quake(1.5,18)] // sóng nổ dội về tới chỗ mình
];
addFinisher({id:'orbital',name:'Orbital Energy Sphere',hud:false,
  get hands(){return fin.t<.20}, // hai tay của thế đang dùng tụt xuống, tay trần đưa lên
  ready(){return osForestReady()}, // ảnh rừng của khung hình hiện tại đã nằm trên GPU chưa; chưa có thì bắt đầu giải mã
  start(){OS_TH.forEach((_,i)=>osHands(i));osBagMesh();Object.assign(OS,{fresh:true,wood:0,ev:0,seed:rnd(1,9),from:null,rope:null,bits:[],snd:[],k:1});game.slow=.35;game.kzTo=0;takeHands()},
  skip(){const t=fin.t,to=t<OS.GO-.12?OS.GO-.06:t>OS.HIT+.20&&t<OS.OFF-.15?OS.OFF-.05:t>OS.OFF+.10&&t<OS.BOOM-.12?OS.BOOM-.10:0;if(!to)return;osHush(.06);while(OS.ev<OS_EV.length&&OS_EV[OS.ev][0]<Math.min(to,OS.GO-.05))OS.ev++;fin.t=to;if(to<OS.GO)osCue('charge',to)}, // đang tụ lực thì tua tới cú đẩy, đang ghì thì tua tới lúc bao bật đi, bao đang bay thì tua tới lúc nổ
  pose(h){const e=ease(fin.t,0,.20);h.pose.pos=add(h.from.pos,[0,-1.3*e,.1*e])},
  cam(){game.heat*=1-ease(fin.t,0,.5)}, // nền trở về màu thường, không ngả đỏ như các đòn khác
  step(raw){
    const t=fin.t;OS.wood=Math.min(osWood(t),OS.wood+raw*5);while(OS.ev<OS_EV.length&&t>=OS_EV[OS.ev][0])OS_EV[OS.ev++][1]();
    if(t<OS.GO-.2&&OS.snd[0]&&Math.abs(OS.snd[0].lag(t))>.07){osHush(.03);osCue('charge',t)} // máy khựng làm hình chậm hơn tiếng thì chỉnh lại cho khớp
    if(t<OS.HIT){const k=Math.exp(-raw*5);for(let i=0;i<2;i++){bag.w1[i]*=k;bag.w2[i]*=k;bag.a1[i]*=k;bag.a2[i]*=k}bag.twv*=k;bag.tw*=k; // bao đứng yên chờ, chỉ lay nhẹ theo gió hút
      const w=osWild(t);if(w>0&&!REDUCED){bag.w2[0]+=Math.sin(t*23)*.35*w*raw*8;bag.w1[1]+=.5*w*raw}if(opts.shake)game.quake=Math.max(game.quake,(.05+.17*w)*osPower(t)+.14*osPulse(t)*osPower(t));return}
    if(t<OS.BOOM){osPlace(t);if(opts.shake)game.quake=Math.max(game.quake,t<OS.OFF?.20+.35*Math.exp(-osG(t)/.16)+.20*(osG(t)/osHeld)**2+.22*osBeat(osG(t))[0]:.50*Math.exp(-osF(t)*3))}
    if(t>=OS.OFF)osRope(raw);
    if(t>=OS.BOOM+OS.OUT){for(const h of hands)h.pose=clonePose({...h.pose,pos:add(idlePose(h,game.time).pos,[0,-1.2,.1])});freeHands();endFinisher()}
  },
  lamp(){const t=fin.t,f=osF(t);if(t>=OS.BOOM)return{at:[...osAt(0),1.2*Math.exp(-(t-OS.BOOM)*.8)],c:[.10,.48,1]};if(t<OS.IGN||f>.5)return null;const O=osOrb(Math.min(t,OS.OFF)),p=OS.k<1?bag.pos:f>0?sub(bag.pos,mul(OS.D,.7)):O.p;return{at:[...p,(.55*osPower(t)*(1+.8*osPulse(t))+1.1*ease(t,OS.GO,OS.HIT))*(f>0?Math.exp(-f*7):1)],c:[.10,.48,1]}},
  crush(){return OS.from&&fin.t<OS.BOOM?{v:osCrush(),mesh:osBagMesh()}:null},
  links:osLinks,sand:false, // nổ thành năng lượng, không tung cát
  drawBack:osScene,
  drawMid(){const t=fin.t;osPass(1);osLines(()=>{osTrail();if(t<OS.GO+.05)osGather(false);if(OS.from){osDirt();osBlast()}osEmbers()});if(t>=OS.GO+.05)osBall()},
  draw3D(o){
    const t=fin.t;if(t<.04||t>OS.OFF+.86)return;const O=osOrb(t),h=O.h,H=osHands(h.i),w0=handAt(h.M,H.w0),el=add(w0,mul(h.a,1.02*h.z)),sh=[.66,-1.75,5.5],I=t<OS.OFF?osPower(t)*(.27+.13*osPulse(t)+.20*ease(t,OS.GO,OS.HIT)):.9*Math.exp(-osF(t)*4),b=t-OS.BOOM;
    if(b>0)gl.uniform4f(o.uGlow,h.pos[0]-.3,h.pos[1]+.7,h.pos[2]-.7,1.1*Math.exp(-b*3));else gl.uniform4f(o.uGlow,...O.p,I);
    bareArm(o,h.M,el,sh,[-.34,.16,.95],[.05,.36,1],H.w0,CUFF_MID);gl.uniform3f(o.uGlowC,-.34,.16,.95);drawHand(o,H,h.M);gl.uniform4f(o.uGlow,0,0,0,0);
  },
  drawFront(){const t=fin.t;osBendAir();if(t<OS.GO+.05){osBall();osLines(()=>osGather(true))}osPass(2)},
  progs:[owMergeP,osOrbP,osLineP,osFxP,osPostP,osDustP,osBoomP,osLandP],
  warm(){const a=keep(OS,'from','C','F','seed','k','wood','fresh');OS.from={p:[0,0,0],R:[1,0,0,0,1,0,0,0,1],hit:[0,OS.Y,BR]};OS.C=[0,OS.Y,BR];OS.F=[0,0,-1];OS.seed=1;OS.k=1;OS.wood=1;fin.t=OS.OFF+.05;return a}
});
