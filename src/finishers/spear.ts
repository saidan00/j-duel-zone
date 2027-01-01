/* ───── Thunder Spear: bàn tay trần duỗi thẳng năm ngón, sét xanh dương bọc kín quanh tay, rít như ngàn con chim, đâm xuyên bao ra tận sau lưng rồi rút từ từ, để lại đúng một lỗ ───── */
// @ts-nocheck
import {REDUCED,clamp,lerp,rnd} from '../core/base.ts';
import {opts} from '../ui/actions.ts';
import {baker,kept,later} from '../engine/bake.ts';
import {add,mix3,mul,norm,sub} from '../core/math.ts';
import {BG_VS,BR,NOISE,gl,glc,program} from '../engine/webgl.ts';
import {project,pxPerUnit,view} from '../engine/view.ts';
import {bag,surface} from '../target/bag.ts';
import {hole,punchHole} from '../target/damage.ts';
import {CUFF,FIST_WRIST_R,WRIST,bakedHand,bareArm,drawHand,handAt} from '../stances/barehand.ts';
import {clonePose,gloveScale,hands,idlePose,pushBag} from '../stances/hands.ts';
import {countHit,game,knockOut,quake} from '../scenes/game.ts';
import {FX,burstNo,stars} from '../engine/fx.ts';
import {KIT_SR,ac,burst,bus,cueSound,hitSound,koSound,live,tone} from '../engine/audio.ts';
import {gloveMat} from '../engine/render.ts';
import {addFinisher,ease,endFinisher,fin,freeHands,overlay,takeHands} from './finisher.ts';
const TS={TIP:.92,COCK:1.26,GO:1.52,HIT:1.64,SURGE:2.02,PULL:2.42,END:3.66,OUT:.36,Y:.20,R:.25,ev:0,tap:0,hit:false,pull:false,out:false,cues:[],hand:null,birds:null}; // giây: sét bọc kín tay, thu tay, lao tới, xuyên bao, sét dồn qua bao, bắt đầu rút, rút xong, tan; Y, R: độ cao và bán kính lỗ
const TS_FS=`#version 300 es
precision highp float; out vec4 o; uniform vec2 uRes; uniform vec4 uA,uB,uC,uS; uniform float uT,uIm,uBk; uniform highp int uPass;
// uA: cổ tay (tâm), cỡ bàn tay, đã tích bao nhiêu điện; uB: chóp sét trước đầu ngón, bề rộng lớp sét, tay chui vào bao từ khúc nào (0 là cổ tay, 1 là chóp); uBk: tay đã ló ra sau lưng bao
// uC: miệng lỗ, bán kính bao, đã đâm chưa; uS: nền tối, vệt lao, sét trên bao, còn lại; uIm: khung hình mực
${NOISE}
const vec3 INK=vec3(.012,.025,.13),BLU=vec3(.03,.27,1.),SKY=vec3(.36,.76,1.);
void put(inout vec4 a,vec3 c,float m){ a=vec4(mix(a.rgb,c,m),max(a.a,m)); }
float zg(float x){ float i=floor(x),f=x-i; return mix(h1(i),h1(i+1.),f)*2.-1.; } // đường gấp khúc
vec2 dir(float a){return vec2(cos(a),sin(a));}
void stroke(inout vec4 r,float e,float w,float ink){ // nét sét, e: khoảng cách tới tâm nét. Viền mực, xanh, xanh nhạt, lõi trắng. Trên da thì bỏ viền mực, kẻo giống vết nứt
  if(e>w*26.)return; r.rgb+=(1.-r.a)*BLU*.55*exp(-e/(w*6.)); put(r,INK,(1.-smoothstep(w*2.1,w*2.1+1.5,e))*ink);
  put(r,BLU,1.-smoothstep(w*1.5,w*1.5+1.3,e)); put(r,SKY,1.-smoothstep(w,w+1.2,e)); put(r,vec3(1.),1.-smoothstep(w*.5,w*.5+1.,e));
}
void arc(inout vec4 r,vec2 P,vec2 a,vec2 b,float amp,float w,float sd,float ink){ // một tia ngoằn ngoèo từ a tới b, nhọn dần
  vec2 d=b-a; float L=max(length(d),1.); d/=L; vec2 q=P-a; float s=dot(q,d)/L,k=clamp(s,0.,1.),h=dot(q,vec2(-d.y,d.x))-(zg(s*5.+sd)+.42*zg(s*14.+sd*2.+7.))*amp*L*smoothstep(0.,.12,k);
  stroke(r,abs(h)+L*3.*max(0.,max(-s,s-1.)),w*(1.-.75*k),ink);
}
vec3 axis(vec2 P){ vec2 d=uB.xy-uA.xy; float L=max(length(d),1.); d/=L; vec2 q=P-uA.xy; return vec3(dot(q,d)/L,dot(q,vec2(-d.y,d.x)),L); } // dọc theo tay (0 cổ tay, 1 chóp), lệch ngang, dài
float prof(float s){ return mix(.66,1.,smoothstep(-.10,.25,s))*(s<.5?1.:pow(max(1.-(s-.5)*2.,0.),.56)); } // lớp sét ôm cả bàn tay, chỉ thon lại ở đầu ngón
void sheath(inout vec4 r,vec2 P,float sd,float fl,float to){ // lớp sét bọc quanh tay, chỉ vẽ tới khúc "to"
  vec3 a=axis(P); float s=a.x,h=a.y,L=a.z,W=uB.z,sg=h<0.?20.:0.,k=clamp(s,0.,1.),w=W*prof(k)*(1.+.24*zg(s*8.-uT*30.+sg)+.22*zg(s*21.-uT*52.+sg*2.)),y=(s-.42)*L;
  float x=s<0.?length(vec2(h,s*L*.8))/(W*.66):s>1.?9.:abs(h)/max(w,.6); x=min(x,length(vec2(h,y))/(W*.94*(1.+.24*zg(atan(h,y)*4.+sd*5.)))); float m=1.-smoothstep(to-.05,to+.05,s);
  r.rgb+=BLU*.75*fl*m*exp(-max(length(vec2(h,(s-k)*L))-W*.8*prof(k),0.)/(W*.55));
  vec3 c=mix(vec3(.02,.15,.80),vec3(.05,.46,1.),vn(vec2(s*9.-uT*22.,h/W*3.))); c=mix(c,SKY,1.-smoothstep(.55,.63,x)); c=mix(c,vec3(1.),1.-smoothstep(.30,.36,x)); c=mix(c,vec3(.80,.94,1.),smoothstep(.86,.91,x));
  for(int i=0;i<4;i++){ float z=abs(h/max(w,1.)-zg(s*7.+float(i)*9.+sd*3.)*.95); c=mix(c,vec3(1.),1.-smoothstep(.03,.07,z)); }
  put(r,c,(1.-smoothstep(1.,1.05,x))*m);
}
void coils(inout vec4 r,vec2 P,float sd,float front,float w0){ // sét quấn vòng quanh tay; front: 1 là nửa vòng phía trước, -1 là nửa vòng khuất sau tay
  vec3 a=axis(P); float n=clamp(floor(a.z/uB.z*2.2),2.,5.); /* tay chĩa thẳng ra xa nên trông ngắn lại thì bớt vòng, kẻo che mất tay */ for(int i=0;i<5;i++){ float f=float(i); if(f>=n)break; float c=(f+h1(f*3.+sd*1.7))/n*1.02-.10,w=uB.z*prof(clamp(c,0.,.94))*1.16,u=a.y/max(w,1.); if(abs(u)>1.)continue;
    stroke(r,abs((a.x-c)*a.z-front*.42*w*sqrt(1.-u*u)-u*w*.9*(h1(f+sd)-.5)-zg(u*3.5+sd*3.+f*11.)*.17*w),w0*(1.15-.5*abs(u)),front<0.?1.:0.); }
}
void flare(inout vec4 r,vec2 q,float sd,float m){ // quầng sét toé ở miệng lỗ
  float l=length(q),x=l/(max(uS.z,.05)*.66*(1.+.80*pow(vn(q/max(l,.001)*5.+sd*3.7),2.))); r.rgb+=(1.-r.a)*BLU*.8*exp(-1.2*max(x-1.,0.))*uS.z*m;
  put(r,mix(mix(INK,BLU,1.-smoothstep(.93,1.,x)),mix(SKY,vec3(1.),1.-smoothstep(.50,.56,x)),1.-smoothstep(.72,.78,x)),(1.-smoothstep(1.06,1.10,x))*m);
}
void main(){
  vec2 P=gl_FragCoord.xy,mid=mix(uA.xy,uB.xy,.45); float S=min(uRes.x,uRes.y),sd=floor(uT*20.),T=S*.0030,fl=.70+.30*step(.45,h1(floor(uT*24.))); vec4 r=vec4(0);
  if(uPass==0){ // trời đêm xanh sẫm, sáng theo tay, bụi điện bay lên
    vec2 p=(P-uC.xy)/S; float l=length(p),bk=(atan(p.y,p.x)/6.2831853+.5)*84.,j=floor(bk);
    vec3 c=mix(vec3(.028,.080,.29),vec3(.006,.012,.062),smoothstep(.0,.85,l))+vec3(.015,.070,.27)*smoothstep(.40,.85,fb(p*2.4+vec2(uT*.5,-uT*.3)))*(.4+.9*uA.w);
    c+=vec3(.03,.28,1.)*exp(-length(P-mid)/S*3.4)*uA.w*fl*.85; vec2 g=vec2(p.x*9.,p.y*9.-uT*3.),k=floor(g); float h=h2(k);
    c+=SKY*step(.86,h)*smoothstep(.10*fract(h*37.)+.03,.0,length(fract(g)-.5-.3*(vec2(h2(k+3.),h2(k+7.))-.5)))*uA.w;
    float r0=.12+.5*h1(j+sd*1.3); c=mix(c,mix(SKY,vec3(1.),step(.7,h1(j+3.))),step(.45,h1(j+sd*2.1))*smoothstep(r0,r0+.25,l)*(1.-smoothstep(.15,.42,abs(fract(bk)-.5)))*uS.y*.85); // vệt lao tới
    r=vec4(c,1.);
    if(uC.w>.5&&uS.z>.02)for(int i=0;i<9;i++){ float f=float(i),a=(f+.8*h1(f+sd*3.))*.69813170; arc(r,P,uC.xy,uC.xy+dir(a)*uC.z*(1.25+.95*h1(f*3.+sd)),.12,T*(1.2+1.2*h1(f*5.+sd))*min(uS.z,1.3),f*9.+sd,1.); } // sét toé quanh lưng bao
    if(uIm>.5){ float t=abs(fract(bk)-.5)*2.,r1=.14+.60*pow(h1(j+sd*2.3),1.5),q=smoothstep(.0,.04,l-r1-.25*t); r=vec4(uIm>1.5?mix(vec3(.01,.03,.20),SKY,q):mix(vec3(1.),vec3(.02,.05,.24),q),1.); } // gai mực lúc xuyên trúng
    if(uBk>.5&&uB.z>1.){ vec4 t=vec4(0); sheath(t,P,sd,fl,2.); coils(t,P,sd,-1.,T); r=t+r*(1.-t.a); } // bàn tay ló ra sau lưng bao vẫn bọc sét
    r*=uS.x*uS.w;
  }else if(uPass==1){ // giữa bao và tay
    if(uB.z>1.&&uB.w>-.2){ sheath(r,P,sd,fl,uB.w); if(uB.w>1.)coils(r,P,sd,-1.,T); }
    if(uC.w>.5&&uS.z>.02){ // sét toé ở miệng lỗ và bò trên mặt bao
      for(int i=0;i<9;i++){ float f=float(i),a=(f+.8*h1(f+sd*2.))*.69813170; arc(r,P,uC.xy,uC.xy+dir(a)*uC.z*(.85+.60*h1(f*3.+sd*1.3)),.13,T*(1.+h1(f*5.+sd))*min(uS.z,1.2),f*13.+sd,1.); }
      flare(r,(P-uC.xy)/uC.z,sd,1.);
    }
    r*=uS.w;
  }else{ // phủ trên tay: ánh xanh, sét quấn quanh các ngón và những tia ngắn nhảy ra ngoài
    vec3 a=axis(P); float on=uA.w*uS.w,out1=smoothstep(1.0,1.06,abs(P.x-uC.x)/uC.z)*uBk,m=max(1.-smoothstep(uB.w-.04,uB.w+.04,a.x),out1); // m: chỉ vẽ ở khúc tay đang lộ ra, trước bao hoặc sau lưng bao
    r.rgb=BLU*.24*exp(-.85*length(P-mid)/max(uA.z,1.))*on*fl*m;
    if(on>.05&&m>.0&&length(P-mid)<uA.z*5.){ vec4 t=vec4(0); if(uB.z>1.)coils(t,P,sd,1.,T*.95*on);
      for(int i=0;i<9;i++){ float f=float(i),b=6.2831853*(f+h1(f*3.1+sd*1.3))/9.; if(h1(f*7.7+sd)<(.20+.45*on)*(1.-.55*uBk))arc(t,P,mid+dir(b)*uA.z*(.35+.5*h1(f+sd)),mid+dir(b+1.3*zg(f*5.+sd))*uA.z*(1.15+.75*h1(f*2.+sd*.7)),.20,T*.85*on,f*17.+sd,0.); }
      r+=t*m*(1.-r.a); r.a=max(r.a,t.a*m); }
    if(uC.w>.5&&uS.z>.02){ vec2 q=(P-uC.xy)/uC.z,e=normalize(uA.xy-uB.xy+.001); float h=dot(q,vec2(-e.y,e.x)); vec4 t=vec4(0); flare(t,q,sd,1.-smoothstep(-.02,.02,dot(q,e)-.16+.9*h*h)); r=t+r*(1.-t.a); } // nửa quầng sét phía trong trùm lên cánh tay, nên tay như ngập vào lỗ
  }
  o=r;
}`;
const tsP=program(BG_VS,TS_FS),TS_SKIN=[-.42,.10,.95];
const tsHand=()=>TS.hand||(TS.hand=bakedHand('@b64 spear.mesh@')); // bàn tay mũi giáo: năm ngón ép sát, tạc trong tools/hands.mjs
function tsLine(){ // đường đâm: E là miệng lỗ, f là hướng tay, M là giữa lòng bao, ngay trên trục lỗ nên tay lọt qua mà không cạ thành lỗ. Tay ngóc lên chừng 17 độ, dùng chung cho màn hình ngang và dọc. Tỉ lệ x:y của f quyết định cẳng tay nằm chéo ra sao trên màn hình, z quyết định đâm sâu hay ngóc lên: ngóc nhiều thì bàn tay ló ra sau lưng bao, nằm ngang hơn nữa thì cẳng tay to dần, che mất bao
  const E=surface(0,TS.Y);return{E,f:norm([-.13,.27,-.86]),M:sub(E,[0,0,BR])};
}
function tsPose(){ // tay phải: đưa lên tích điện, thu về lấy đà, đâm xuyên bao ra tận sau lưng, rồi rút từ từ
  const t=fin.t,d=2.2,hh=view.tan*d,hw=hh*view.aR,{E,f,M}=tsLine(),q=.003+.010*ease(t,.3,TS.GO)*(1-ease(t,TS.END-.2,TS.END)),n=k=>Math.sin(t*k)*q;
  const b=[Math.min(.50,hw*.74),-.44*hh,3.22],A={pos:[Math.min(.32,hw*.44),-.50*hh,2.80],f:[-.55,.74,-.38],u:[.34,.24,.90]},B={pos:b,f:norm(sub(E,b)),u:[.52,.80,.20]},C=k=>({pos:add(M,mul(f,k)),f,u:[.42,.46,.78]});
  const mix=(a,b,e)=>({pos:mix3(a.pos,b.pos,e),f:mix3(norm(a.f),norm(b.f),e),u:mix3(norm(a.u),norm(b.u),e)}),deep=1.36+.16*ease(t,TS.HIT,TS.SURGE);let p; // deep: lòng bàn tay cách giữa bao bao xa, ở mức này thì cả bàn tay ló ra sau lưng bao
  if(t<TS.GO)p=mix(A,B,ease(t,TS.COCK,TS.GO-.05));else if(t<TS.PULL)p=mix(B,C(deep),Math.pow(clamp((t-TS.GO)/(TS.HIT-TS.GO),0,1),1.6));
  else{const e=ease(t,TS.PULL,TS.END);p=C(lerp(deep,-1.16,e)+.012*Math.sin(t*34)*Math.sin(Math.PI*e));p.pos=add(p.pos,mul([.30,-1.5*hh,.50],ease(t,TS.END-.06,TS.END+TS.OUT-.04)))} // rút giật nhẹ từng chút như bị cát ghì lại, ra khỏi lỗ rồi mới hạ xuống
  p.pos=add(p.pos,[n(83),n(97)-1.6*hh*(1-ease(t,.04,.34)),n(71)]);p.f=norm(p.f);p.u=norm(p.u);return p;
}
function tsPass(pass){
  overlay(()=>{const u=tsP.u,t=fin.t,k=glc.width/view.W,px=p=>{const q=project(p);return[q[0]*k,(view.H-q[1])*k]},per=p=>(px(add(p,[.1,0,0]))[0]-px(p)[0])*10; // per: một đơn vị tại điểm đó dài bao nhiêu pixel
    const p=tsPose(),E=surface(0,TS.Y),z=gloveScale(p.pos[2]),hit=t>=TS.HIT,left=1-ease(t,TS.END-.40,TS.END+.24),fade=1-ease(t,TS.PULL+.45,TS.END+.05),charge=ease(t,.22,TS.TIP)*fade,grow=ease(t,.34,TS.TIP+.14)*fade,W=.228*z*per(p.pos)*grow*(1+.07*Math.sin(t*61));
    const wr=add(p.pos,mul(p.f,-.26*z)),tip=add(p.pos,mul(p.f,(.44+.27*grow+.05*Math.sin(t*47)*grow)*z)),a=sub(wr,bag.pos),d=sub(tip,wr),qa=d[0]*d[0]+d[2]*d[2],qb=a[0]*d[0]+a[2]*d[2],D=qb*qb-qa*(a[0]*a[0]+a[2]*a[2]-BR*BR),cut=D>0?Math.min(2,(-qb-Math.sqrt(D))/qa):2; // cut: tay chạm mặt trước của bao ở khúc nào
    const pulse=t<TS.SURGE?0:Math.exp(-(t-TS.SURGE)*7),im=t-TS.HIT;gl.useProgram(tsP.p);gl.uniform2f(u.uRes,glc.width,glc.height);gl.uniform4f(u.uA,...px(wr),.21*z*per(p.pos),charge);gl.uniform4f(u.uB,...px(tip),W,cut);gl.uniform1f(u.uBk,hit&&cut<1?1:0);gl.uniform4f(u.uC,...px(E),BR*per(E),hit?1:0);
    gl.uniform4f(u.uS,ease(t,0,.24)*.97,REDUCED?0:ease(t,TS.GO-.04,TS.GO+.04)*(1-ease(t,TS.HIT+.08,TS.HIT+.20)),hit?(.72+.45*pulse+.4*Math.exp(-im*9))*(1-ease(t,TS.PULL-.04,TS.PULL+.20)):0,left);
    gl.uniform1f(u.uT,t);gl.uniform1f(u.uIm,REDUCED||im<0||im>=.10?0:im<.05?1:2);gl.uniform1i(u.uPass,pass)});
}
/* Tiếng rít: 28 con chim, mỗi con chíp liên hồi theo nhịp và cao độ riêng, thêm tia điện lách tách và tiếng rè 100 Hz. Dựng sẵn thành một vòng lặp 2 giây */
//@dung chim
function tsBirds(){
  const n=KIT_SR*2,ch=[new Float32Array(n),new Float32Array(n)];
  for(let q=0;q<28;q++){const f=rnd(2500,6600),gap=rnd(.045,.10),pan=rnd(.1,.9),v=rnd(.5,1)*Math.sqrt(3200/f);
    for(let t=rnd(0,gap);t<2;t+=gap*rnd(.85,1.2)){if(Math.random()<.14)continue;const m=rnd(.020,.044)*KIT_SR|0,s=t*KIT_SR|0,f0=f*rnd(1.15,1.5),f1=f*rnd(.72,.95);let ph=0;
      for(let i=0;i<m;i++){const k=i/m,e=Math.sin(Math.PI*k),y=(Math.sin(ph)+.35*Math.sin(2*ph))*e*e*v,j=(s+i)%n;ph+=2*Math.PI*(f0+(f1-f0)*k)/KIT_SR;ch[0][j]+=y*(1-pan);ch[1][j]+=y*pan}}}
  for(let i=0;i<220;i++){const s=Math.random()*n|0,m=rnd(.002,.010)*KIT_SR|0,v=rnd(1,4),pan=Math.random();let o=0;for(let j=0;j<m;j++){const w=Math.random()*2-1,y=(w-o)*Math.exp(-5*j/m)*v;o=w;ch[0][(s+j)%n]+=y*(1-pan);ch[1][(s+j)%n]+=y*pan}}
  let pk=0;for(const c of ch)for(let i=0;i<n;i++){c[i]=Math.tanh(c[i]*.30*(.74+.26*Math.tanh(4*Math.sin(2*Math.PI*100*i/KIT_SR))));pk=Math.max(pk,Math.abs(c[i]))}
  for(const c of ch)for(let i=0;i<n;i++)c[i]*=.9/pk;return ch;
}
//@het
baker('birds','toan tieng chim',tsBirds);
later('spear',()=>{const c=kept('birds'),b=new(window.OfflineAudioContext||window.webkitOfflineAudioContext)(1,1,KIT_SR).createBuffer(2,c[0].length,KIT_SR);c.forEach((x,i)=>b.getChannelData(i).set(x));TS.birds=b},3);
const tsCue=fn=>{if(live())TS.cues.push(cueSound(fn))};
function tsSing(...pts){ // cho đàn chim rít theo các mốc [giây, độ to, tốc độ phát]
  if(!TS.birds)return;const t=ac.currentTime,s=ac.createBufferSource(),g=ac.createGain();s.buffer=TS.birds;s.loop=true;s.connect(g);g.connect(bus());
  pts.forEach(([at,v,r],i)=>{if(i){g.gain.linearRampToValueAtTime(v,t+at);s.playbackRate.linearRampToValueAtTime(r,t+at)}else{g.gain.setValueAtTime(v,t);s.playbackRate.setValueAtTime(r,t)}});s.start(t,Math.random()*2);s.stop(t+pts[pts.length-1][0]+.05);
}
const tsZap=(n,v,span)=>{for(let i=0;i<n;i++)burst('highpass',rnd(3200,6400),rnd(1800,2600),1.4,v*rnd(.5,1),.001,rnd(.012,.05),rnd(-.7,.7),i/n*span*rnd(.8,1.2))}; // tia điện nổ lách tách
const TS_EV=[ // [giây, việc cần làm]
  [.02,()=>tsCue(()=>{tsSing([0,.0001,.80],[.30,.50,.86],[TS.TIP,1.25,1],[TS.GO-.16,1.8,1.08],[TS.GO-.05,.30,1.12],[TS.GO+.05,.0001,1.12]);tone('sawtooth',50,104,TS.GO-.12,.10,.06);tone('sine',62,96,TS.GO-.12,.26,.06);burst('lowpass',150,620,.8,.34,TS.GO-.25,.12)})],
  [.28,()=>{game.flash=Math.max(game.flash,.35);tsCue(()=>{tsZap(12,.42,.55);burst('bandpass',900,5200,1.2,.45,.03,.18);tone('sine',140,52,.004,.42,.26)})}], // điện bén vào tay
  [TS.TIP,()=>{game.flash=Math.max(game.flash,.6);game.kzTo=-.12;game.kv-=1.2;if(opts.shake)game.quake=Math.max(game.quake,.38);tsCue(()=>{tone('sine',120,40,.004,.60,.32);tsZap(10,.40,.50)})}], // sét bọc kín tay
  [TS.COCK,()=>{game.kzTo=.20;tsCue(()=>burst('bandpass',2400,420,1.3,.42,.12,.10,.4))}],
  [TS.GO,()=>{game.slow=1;game.kzTo=-.40;tsCue(()=>{tsSing([0,.80,1.14],[TS.HIT-TS.GO,1.6,1.20],[TS.SURGE-TS.GO,1.3,1.10],[TS.SURGE-TS.GO+.05,1.7,1.24],[TS.PULL-TS.GO,1.3,1.14],[TS.END-TS.GO-.30,.50,.96],[TS.END-TS.GO+.10,.0001,.82]);burst('bandpass',700,5600,1,1.0,.10,.05,.2)})}],
  [TS.SURGE,()=>{game.flash=Math.max(game.flash,.75);game.stop=Math.max(game.stop,.04);if(opts.shake)game.quake=Math.max(game.quake,.70);tsCue(()=>{burst('highpass',7200,2200,.8,1.1,.001,.10);burst('lowpass',4200,130,.8,1.6,.003,.55);tone('sine',104,30,.004,1.3,.50);tsZap(9,.45,.28)})}] // sét dồn hết qua bao
];
function tsBoom(){koSound(0);burst('highpass',7600,1800,.8,1.1,.001,.09);burst('bandpass',2800,420,.9,.9,.002,.20);tone('sawtooth',420,60,.003,.18,.16);tsZap(10,.45,.40)} // tiếng nổ to như khi bao nổ, nổ ngay lúc xuyên qua, thêm tiếng sét đánh
function tsPull(){const T=TS.END-TS.PULL;burst('bandpass',380,980,1.3,.62,T*.7,T*.35);burst('highpass',4600,3200,.6,.11,.40,T+1.7);tsZap(12,.24,T)} // tay kéo sột soạt qua cát, cát chảy rì rào
addFinisher({id:'spear',name:'Thunder Spear',hud:false,
  get hands(){return fin.t<.20}, // hai tay của thế đang dùng tụt xuống, tay trần tích điện đưa lên
  start(){tsHand();Object.assign(TS,{ev:0,tap:0,hit:false,pull:false,out:false,cues:[]});game.slow=.35;game.kzTo=.12;takeHands()},
  skip(){if(fin.t<TS.GO-.08){for(const c of TS.cues)c.fade(.05);TS.cues=[];TS.ev=TS_EV.findIndex(e=>e[0]===TS.GO);fin.t=TS.GO-.06}},
  pose(h){const e=ease(fin.t,0,.20);h.pose.pos=add(h.from.pos,[0,-1.3*e,.1*e])},
  cam(){ // nghiêng người lúc tích điện, chúi tới theo mũi đâm, bật lại lúc rút tay
    if(REDUCED)return;const t=fin.t,back=1-ease(t,TS.PULL,TS.END),k=ease(t,TS.GO,TS.HIT+.03);view.cam[2]-=(.10*ease(t,.2,TS.COCK)+.24*k)*back;view.cam[0]-=.17*k*back;view.cam[1]-=.10*ease(t,.1,.7)*(1-k);view.roll+=(-.05*ease(t,.2,TS.COCK)*(1-k)+.035*k)*back;
  },
  step(raw){
    const t=fin.t;while(TS.ev<TS_EV.length&&t>=TS_EV[TS.ev][0])TS_EV[TS.ev++][1]();
    if(t<TS.END){const k=Math.exp(-raw*(t<TS.HIT?3:11));for(let i=0;i<2;i++){bag.w1[i]*=k;bag.w2[i]*=k;if(t<TS.HIT){bag.a1[i]*=k;bag.a2[i]*=k}}bag.twv*=k;if(t<TS.HIT)bag.tw*=k} // bao đứng yên lại chờ đâm (để rút tay ra là nhìn xuyên qua lỗ được), rồi bị ghim tại chỗ
    if(t<TS.HIT){if(opts.shake)game.quake=Math.max(game.quake,.16*ease(t,.25,TS.COCK));return}
    const E=surface(0,TS.Y),spark=n=>{const p=project(E),u=pxPerUnit(BR);for(let i=0;i<n;i++){const a=rnd(0,6.28),v=u*rnd(.9,2.6);FX.push({k:'dot',x:p[0],y:p[1],vx:Math.cos(a)*v,vy:Math.sin(a)*v-u*.5,r:u*rnd(.008,.018),t:0,life:rnd(.18,.42),fill:['#fff','#a9dcff','#4fa8ff'][i%3]})}};
    if(!TS.hit){ // xuyên qua: bao gần như không kịp văng đi
      TS.hit=true;const l=tsLine(),x=project(add(l.M,mul(l.f,BR*1.1))),v=pxPerUnit(BR);punchHole(0,TS.Y,TS.R,[0,0,-1]); // lỗ xuyên thẳng ra sau chứ không chếch theo tay: mắt ngang với bao, lỗ chếch lên thì thấy đáy lỗ như đang nhìn từ trên xuống
      for(let i=0;i<34;i++)FX.push({k:'dot',sand:true,x:x[0],y:x[1],vx:-v*rnd(.8,4.2),vy:v*rnd(-1.9,.5),r:v*rnd(.008,.020),t:0,life:rnd(.35,.75),fill:['#e9c587','#cf9f5c','#f6dfae'][i%3]}); // cát phụt ra sau lưng bao
      pushBag({ang:0,y:TS.Y,dent:.11},E,[0,.03,-1],.42,1);countHit();const p=project(E);stars.push({x:p[0],y:p[1],r:pxPerUnit(BR)*1.05,rot:rnd(0,6.28),n:burstNo(),t:0,life:.24,tint:[.36,.78,1]});spark(16);
      game.flash=1;game.stop=.12;quake(.95,12);hitSound('straight',2.4,0);if(live())tsBoom();if(navigator.vibrate&&document.body.dataset.input==='touch')navigator.vibrate([110,30,620]);
    }
    if(t<TS.END-.25)hole.glow=1.4;
    if(t<TS.PULL){if((TS.tap-=raw)<=0){TS.tap=.07;spark(3);pushBag({ang:0,y:TS.Y,dent:.03},E,[rnd(-.5,.5),0,rnd(-.6,.2)],.10,1);if(opts.shake)game.quake=Math.max(game.quake,.30)}} // bao giật giật theo dòng điện
    else if(!TS.pull){TS.pull=true;game.kzTo=0;hole.leak=TS.END-TS.PULL+2.6;if(live())tsPull()} // bắt đầu rút, cát chảy theo
    else if(t<TS.END){if((TS.tap-=raw)<=0){TS.tap=.11;pushBag({ang:0,y:TS.Y,dent:.02},E,[rnd(-.15,.15),0,.9],.09,1)}} // tay ghì bao theo một chút
    else if(!TS.out){TS.out=true;knockOut({pierce:true})}
    if(t>=TS.END+TS.OUT){for(const h of hands)h.pose=clonePose({...h.pose,pos:add(idlePose(h,game.time).pos,[0,-1.2,.1])});freeHands();endFinisher()}
  },
  drawBack(){tsPass(0)},
  drawMid(){tsPass(1)},
  draw3D(o){
    const H=TS.hand,t=fin.t;if(!H)return;const p=tsPose(),M=gloveMat({s:1,squash:0,pose:p}),w=handAt(M,WRIST),k=ease(t,TS.COCK,TS.GO),el=add(w,mix3([.32,-.60,.52],mul(p.f,-.85),k)),l=add(p.pos,mul(p.f,.10)),fl=Math.floor(t*24)%3?1:.62;
    gl.uniform4f(o.uGlow,l[0]-.10,l[1]+.10,l[2]+.24,ease(t,.22,TS.TIP)*(1-ease(t,TS.PULL+.45,TS.END+.05))*.75*fl); // sét hắt sáng lên tay: tay áo thêm xanh, da thì bớt đỏ cho ngả xanh chứ không cháy trắng
    bareArm(o,M,el,add(el,mul(norm(sub(el,w)),4.2)),TS_SKIN,[.08,.40,1],WRIST,CUFF,FIST_WRIST_R);gl.uniform3fv(o.uGlowC,TS_SKIN);drawHand(o,H,M);gl.uniform4f(o.uGlow,0,0,0,0);
  },
  drawFront(){tsPass(2)},
  progs:[tsP],
  warm(){fin.t=TS.TIP+.2}
});

