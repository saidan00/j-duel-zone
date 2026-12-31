/* ───── Orbital Energy Sphere, phần khu rừng: một trảng đất trống giữa rừng, thân cây cao, tán lá, bụi rậm, nắng lọt xuống nền đất ─────
   Rừng đứng yên nên chỉ vẽ một lần vào một tấm ảnh, kênh alpha giữ độ sâu. Mỗi khung hình chỉ đọc lại tấm này: rung máy thì gần xa lệch nhau đúng theo độ sâu, bụi luồn được trước sau thân cây, quả cầu và vụ nổ chiếu sáng được lên cây.
   Mặt đất nằm ở y = -OW.G. Mọi khoảng cách tính từ chỗ máy quay lúc đứng yên (0, 0, 5) */
const OW={G:1.6,tex:null,fb:null,w:0,h:0,rg:[0,0,0]}; // rg: ảnh phủ tới đâu (nửa bề ngang, đáy, đỉnh), tính bằng độ dốc của tia nhìn
const OW_TR=[[-.775,10.4,.50,2.3],[-.405,8.9,.30,4.1],[.500,9.1,.30,6.4],[-1.00,5.3,.40,1.2],[.915,6.7,.32,8.7]]; // cây gần: chỗ đứng theo bề ngang màn hình, cách máy quay bao xa, bán kính, hạt
const OS_WOOD=`#version 300 es
precision highp float; out vec4 o; uniform vec2 uRes; uniform vec4 uRg; uniform highp int uAA; // uRg: ảnh phủ nửa bề ngang bao nhiêu, đáy, đỉnh, nửa bề ngang màn hình
${NOISE}
const float G=${OW.G.toFixed(2)}; const vec2 VP=vec2(.040,.108); // VP: hướng bao bay, để thoáng cho thấy sâu vào rừng
const vec3 HAZE=vec3(.47,.67,.63);
vec3 C; float Z,PX; // màu và độ sâu đang vẽ, một pixel rộng bao nhiêu
mat2 rot(float a){float c=cos(a),s=sin(a);return mat2(c,s,-s,c);}
void lay(vec3 c,float a,float d){ C=mix(C,c,a); if(a>.5)Z=d; }
float cv(vec2 w,int k,float sd){ // tán lá dày tới đâu tại w (dương là có lá)
  float n=fb(w*.62+sd)*1.5+vn(w*1.7+sd*3.)*.5-1.;
  if(k==0)return n*1.75+(w.y-2.10)*.85+.55*pow(abs(w.x)/(uRg.w*7.6),2.)-.55*exp(-pow((w.x-.3)/1.6,2.))-.34; // tán gần: trùm mép trên, dày ở hai góc, thưa ở giữa
  if(k==1)return n*1.55+(w.y-2.35)*.85-.55*exp(-pow((w.x-.4)/1.7,2.));
  if(k==2)return (.42+.62*vn(vec2(w.x*.62+sd,3.))+.34*vn(vec2(w.x*1.9,sd))-.30*exp(-pow((w.x-.6)/2.2,2.))-(w.y+G))*1.7+n*.30; // bụi rậm dưới đất
  return (.62*exp(-pow((w.x-sd)/1.05,2.))+.30*exp(-pow((w.x-sd-1.2)/.7,2.))+.16*vn(w*2.3)-(w.y+G))*2.+n*.22-.12-.9*smoothstep(1.7,2.6,abs(w.x-sd-.4)); // một bụi riêng quanh x = sd
}
void leaves(vec2 w,float s,int k,float sd,vec3 dk,vec3 md,vec3 lt,float d,float fog){ // từng chiếc lá một, chiếc nào mọc ở chỗ dày mới vẽ; phía trên bên trái mỗi cụm hứng nắng
  if(cv(w,k,sd)<-.55||k>1&&w.y<-G-.05)return; vec2 p=w*s,c=floor(p); float best=-1.; vec3 col=dk; float a=0.,D0=cv(w,k,sd)+.10*(vn(w*s*.55)-.5),in0=smoothstep(.10,.24,D0)*(k>1?smoothstep(-G-.02,-G+.03,w.y):1.);
  if(in0>0.)lay(mix(mix(dk*.80,mix(dk,md,.62),smoothstep(.30,.72,vn(w*s*.30+sd)*.55+vn(w*s*.8)*.45)),HAZE*.72,fog),in0,d); // khối lá đặc phía trong
  for(int j=-1;j<2;j++)for(int i=-1;i<2;i++){ vec2 q=c+vec2(i,j); float h=h2(q+sd*1.7),h3=h2(q+sd+4.7); if(h<best)continue; vec2 m=q+.5+.75*(vec2(h3,h2(q+sd+9.1))-.5),v=m/s; float D=cv(v,k,sd); if(D<.10*h3-.02||k>1&&v.y<-G+.02)continue;
    vec2 e=rot(h3*6.2831853+.6*sin(v.x*2.))*(p-m); float t=e.x/.82,r=.36*(1.-t*t),x=abs(e.y)-r; if(abs(t)>1.||x>0.)continue;
    best=h; a=max(a,smoothstep(0.,-PX*d*s*1.2,x)); float L=clamp((D-cv(v+vec2(-.22,.34),k,sd))*1.7+.36+.34*(h2(q+2.3)-.5)-.26*smoothstep(.4,1.6,D)+(k>1?.95:.55)*(vn(v*(k>1?1.9:1.15)+sd*2.)-.45),0.,1.);
    col=mix(mix(dk,md,smoothstep(.05,.50,L)),lt,smoothstep(.55,1.,L))*(.86+.24*step(0.,e.y)); }
  if(a>0.)lay(mix(col,HAZE*.72,fog),a,d);
}
void trunk(vec2 w,float xc,float r,float d,float sd,float fog){ // thân cây: gốc loe ra thành rễ, vỏ nứt dọc, nắng lọt lốm đốm
  float y=w.y+G,bend=.035*sin(sd*7.)*y+r*.22*sin(y*.55+sd),R=r*(1.+.62*exp(-y/(r*1.25))+.42*exp(-y/(r*.42))-.10*smoothstep(1.,5.,y)),u=(w.x-xc-bend)/R; if(abs(u)>1.15)return;
  R*=1.+.05*(vn(vec2(y*2.2,sd+(u<0.?0.:9.)))-.5)+.22*exp(-y/(r*.5))*sin(u*6.+sd*3.); u=(w.x-xc-bend)/R; float foot=y+.05*r+.16*r*(abs(sin(u*4.2+sd))-.5)-.30*r*u*u*exp(-abs(y)/r),aw=PX*d;
  float a=smoothstep(aw,-aw,(abs(u)-1.)*R)*smoothstep(-aw,aw*2.,foot); if(a<=0.)return; float s=asin(clamp(u,-1.,1.));
  float n=fb(vec2(s*2.4+sd*5.,y*.42)),f=vn(vec2(s*11.+n*4.+sd*2.,y*1.0+n*2.)),g=vn(vec2(s*27.+n*7.,y*3.0+sd)),cr=smoothstep(.40,.18,f)*.75+smoothstep(.36,.14,g)*.40; // khe vỏ
  float l=clamp(.60-.52*u-.26*u*u+(n-.5)*.42,0.,1.),dp=smoothstep(.54,.70,fb(vec2(u*.55+sd*3.,y*.60+sd)+vec2(0.,.2*u)))*smoothstep(.95,.2,abs(u+.18));
  vec3 c=mix(vec3(.085,.110,.115),vec3(.335,.365,.300),smoothstep(.05,.75,l)); c=mix(c,vec3(.74,.77,.60),dp*(.34+.58*l)); c*=1.-.62*min(cr,1.); c+=vec3(.10,.12,.09)*smoothstep(.62,.80,f)*l;
  c=mix(c,vec3(.17,.26,.11),.60*exp(-y/(r*2.2))*smoothstep(.35,.7,vn(vec2(s*3.+sd,y*3.)))); c*=mix(.52,1.,smoothstep(-.05,.55*r+.2,y))*mix(1.,.55,smoothstep(1.7,3.3,w.y)); // rêu ở gốc, sẫm dần khi lên tán
  lay(mix(c,HAZE*.70,fog),a,d);
}
void limb(vec2 w,vec2 a,vec2 b,vec2 c,float r,float d,float fog){ // cành cong thuôn dần
  float m=1e3,k=0.; vec2 p=a; for(int i=1;i<=7;i++){ float t=float(i)/7.; vec2 q=mix(mix(a,b,t),mix(b,c,t),t),e=q-p,g=w-p; float h=clamp(dot(g,e)/dot(e,e),0.,1.),x=length(g-e*h)-r*(1.-.86*(t-(1.-h)/7.)); if(x<m){m=x;k=g.y-e.y*h;} p=q; }
  float aw=PX*d; if(m>aw)return; lay(mix(mix(vec3(.08,.10,.10),vec3(.36,.39,.31),smoothstep(-r*.4,r*.8,k+.3*r*(vn(w*14.)-.5))),HAZE*.7,fog),smoothstep(aw,-aw,m),d);
}
void ground(vec2 a,float d){ // nền đất: đất trống lẫn cỏ, bóng cây đổ thành dải ngang, vệt nắng
  vec2 q=vec2(a.x*d,d); float gr=smoothstep(.40,.60,fb(q*vec2(.34,.30)+vec2(3.7,1.2))+.16*(abs(q.x-.3)/(1.5+.18*d)-.62)),sh=smoothstep(.36,.62,fb(q*vec2(.30,.46)+9.)+.10*vn(q*vec2(1.6,2.6))),fine=vn(q*vec2(17.,11.)),mid=vn(q*vec2(5.2,3.6)),near=smoothstep(12.,4.5,d);
  float bl=vn(vec2(a.x*230.+1.6*vn(q*3.),a.y*30.))*.65+vn(vec2(a.x*110.+1.2*vn(q*2.),a.y*18.))*.35; // ngọn cỏ
  vec3 e=mix(vec3(.225,.215,.150),vec3(.565,.490,.335),sh)*(.84+.22*mid+.20*(fine-.5)*near),g=mix(vec3(.085,.205,.095),vec3(.390,.600,.230),sh)*(.80+.30*mid+.42*(bl-.5)*near);
  gr=clamp(gr+(bl-.5)*.55*near*gr*(1.-gr)*4.,0.,1.); vec3 c=mix(e,g,gr); vec2 k=floor(q*vec2(6.,5.)),f=fract(q*vec2(6.,5.))-.5; float h=h2(k),pb=smoothstep(.20*fract(h*31.)+.05,.02,length((f-.4*(vec2(h2(k+3.),h2(k+8.))-.5))*vec2(1.,1.5)))*step(.80,h)*(1.-gr); c=mix(c,mix(vec3(.30,.28,.22),vec3(.66,.61,.48),sh),pb*.7*near); // sỏi
  c=mix(c,HAZE*.80,smoothstep(9.,24.,d)*.38); lay(c,1.,d);
}
const vec4 TR[5]=vec4[5](${OW_TR.map(v=>`vec4(${v.map(x=>x.toFixed(3))})`)});
void tree(vec2 a,int i,float K){ vec4 t=TR[i]; vec2 w=a*t.y; float x=t.x*uRg.w*t.y*(i==1||i==2?1.+1.1*(1.05-K):1.),r=t.z*K; vec2 g=(vec2(w.x-x-r*.15,(-w.y-G)*3.))/r; lay(vec3(.035,.060,.040),.62*exp(-dot(g,g)*.30)*step(w.y,-G+r*.4),Z); // bóng ở gốc
  if(i<3){ for(int j=0;j<4;j++){ float f=float(j),s=mod(f+float(i),2.)<.5?-1.:1.,h=h1(t.w+f*3.),y=1.05+.52*f+.3*h; vec2 p=vec2(x+s*r*.4,y),e=p+vec2(s*(1.1+1.1*h)*K,.75+.55*h); limb(w,p,vec2(mix(p.x,e.x,.62),p.y+.16),e,r*(.34-.05*f),t.y,.10); limb(w,mix(p,e,.52)+vec2(0,-.06),mix(p,e,.6)+vec2(s*.35,.05),mix(p,e,.6)+vec2(s*.95*K,.55*h-.05),r*.13,t.y,.10); } }
  trunk(w,x,r,t.y,t.w,i<3?.09:0.); }
void scene(vec2 a){
  float K=clamp(uRg.w/.62,.62,1.05),gl=exp(-pow(abs(a.x-VP.x)/.125,2.))*smoothstep(.34,.10,a.y)*smoothstep(-.20,.02,a.y),up=smoothstep(.05,.42,a.y); C=mix(mix(vec3(.255,.415,.405),vec3(.10,.200,.165),up),vec3(.62,.80,.74),gl*.80); Z=90.;
  C+=vec3(.10,.14,.12)*pow(vn(vec2(a.x*13.+a.y*4.5,1.7)),2.)*(1.-up); // vệt nắng xiên trong sương
  const float D[6]=float[6](64.,50.,39.,31.,25.,20.);
  for(int i=0;i<6;i++){ float d=D[i],f=float(i),fg=mix(.80,.16,f/5.),s=1.75-.05*f; vec2 w=a*d; float k0=floor(w.x/s); // thân cây lùi dần vào sương, chừa lối ở giữa
    for(int j=-1;j<2;j++){ float k=k0+float(j),h=h1(k*3.1+f*17.),x=(k+.5+.62*(h1(k*5.7+f*9.)-.5))*s; if(h<.20||abs(x-VP.x*d)<(i<2?.012*d:1.0+.046*d))continue; float r=.15+.17*h1(k+f*31.),y=w.y+G,u=(w.x-x-.05*sin(k)*y*.4)/(r*(1.+.5*exp(-y/.5))); if(abs(u)>1.2)continue;
      float n=vn(vec2(u*2.+k*7.,y*.5+f)); vec3 c=mix(vec3(.040,.085,.105),vec3(.150,.225,.215),clamp(.55-.55*u+(n-.5)*.9,0.,1.)); c*=mix(1.,.55,smoothstep(.10,.34,a.y)); lay(mix(c,mix(HAZE*.62,HAZE*1.12,gl),i<2?mix(fg,.90,gl):fg),smoothstep(PX*d/r,-PX*d/r,abs(u)-1.)*step(-.1,y),d); }
    float cn=fb(w*vec2(.17,.21)+f*7.)*1.3+vn(w*.75+f*3.)*.35+(a.y-.235-.012*f)*5.5-.62-.45*gl; vec3 lf=mix(vec3(.030,.085,.060),vec3(.110,.235,.115),smoothstep(.30,.75,vn(w*2.1+f)*.6+vn(w*4.7)*.4)); lay(mix(lf,HAZE*.55,fg*.72),smoothstep(-.06,.12,cn+.22*(vn(w*3.3+f*5.)-.5)),d); }
  if(a.y<0.){ float d=G/-a.y; if(d<30.){ float e=smoothstep(30.,20.,d); vec3 B=C; float z=Z; ground(a,d); C=mix(B,C,e); if(e<.5)Z=z; } }
  leaves(a*18.5,9.5,2,4.,vec3(.060,.150,.085),vec3(.110,.250,.115),vec3(.230,.400,.180),18.5,.30); leaves(a*16.5,11.,2,11.,vec3(.058,.160,.066),vec3(.120,.290,.100),vec3(.300,.485,.175),16.5,.15);
  leaves(a*10.8,13.,1,2.,vec3(.040,.125,.066),vec3(.110,.285,.108),vec3(.330,.530,.190),10.8,.10);
  tree(a,0,K); { float x=.79*uRg.w*9.8; leaves(a*9.8,16.,3,x,vec3(.050,.150,.055),vec3(.110,.295,.085),vec3(.340,.560,.180),9.8,.03); } tree(a,1,K); tree(a,2,K);
  leaves(a*8.4,14.,1,7.,vec3(.034,.112,.052),vec3(.115,.305,.095),vec3(.390,.610,.200),8.4,.02);
  tree(a,3,K); tree(a,4,K); leaves(a*6.2,15.,0,5.,vec3(.024,.084,.040),vec3(.085,.235,.075),vec3(.310,.520,.160),6.2,0.);
  C+=vec3(.95,1.,.80)*.075*pow(vn(vec2((a.x+a.y*.42)*7.5+2.,.5)),3.)*smoothstep(-.32,.30,a.y)*smoothstep(.75,.05,abs(a.x-.10)); // vài dải nắng mờ
}
void main(){
  vec3 c=vec3(0); float z=0.; PX=(uRg.z-uRg.y)/uRes.y; int N=uAA; for(int i=0;i<N;i++){ vec2 j=(vec2(i%2,i/2)+.5)/2.-.5; if(N==1)j=vec2(0); vec2 u=(gl_FragCoord.xy+j)/uRes; scene(vec2((u.x*2.-1.)*uRg.x,mix(uRg.y,uRg.z,u.y))); c+=C; if(i==0)z=Z; }
  o=vec4(c/float(N),clamp(log2(z)/7.,0.,1.));
}`;
const osWoodP=program(BG_VS,OS_WOOD);
function osForest(){ // vẽ rừng nếu chưa có hoặc khung hình đã đổi cỡ. Phủ rộng hơn màn hình một chút để rung máy không lòi mép
  const x=view.tan*view.aR,b=-(2-view.k)*view.tan/view.k,t=view.tan,R=OW.rg,off=Math.abs(R[3]-x)/x>.02||b<R[1]+.03||t>R[2]-.03;gl.activeTexture(gl.TEXTURE7);
  if(!OW.tex){OW.tex=gl.createTexture();OW.fb=gl.createFramebuffer()}gl.bindTexture(gl.TEXTURE_2D,OW.tex);if(!off&&OW.w){gl.activeTexture(gl.TEXTURE0);return}
  const rg=OW.rg=[x*1.10+.03,b-.09,t+.09,x],touch=document.body.dataset.input==='touch',M=touch?1280:2048,k=Math.min(M/glc.width,M/glc.height,1.1),w=Math.max(2,glc.width*k|0),h=Math.max(2,Math.round(w*(rg[2]-rg[1])/(2*rg[0])));
  if(w!==OW.w||h!==OW.h){OW.w=w;OW.h=h;gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,w,h,0,gl.RGBA,gl.UNSIGNED_BYTE,null);for(const[a,v]of[[gl.TEXTURE_MIN_FILTER,gl.LINEAR],[gl.TEXTURE_MAG_FILTER,gl.LINEAR],[gl.TEXTURE_WRAP_S,gl.MIRRORED_REPEAT],[gl.TEXTURE_WRAP_T,gl.MIRRORED_REPEAT]])gl.texParameteri(gl.TEXTURE_2D,a,v)}
  gl.bindFramebuffer(gl.FRAMEBUFFER,OW.fb);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,OW.tex,0);gl.viewport(0,0,w,h);gl.disable(gl.DEPTH_TEST);gl.disable(gl.BLEND);gl.useProgram(osWoodP.p);gl.bindVertexArray(bgVAO);
  const u=osWoodP.u;gl.uniform2f(u.uRes,w,h);gl.uniform4f(u.uRg,...rg);gl.uniform1i(u.uAA,touch?2:4);gl.drawArrays(gl.TRIANGLES,0,3);gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.viewport(0,0,glc.width,glc.height);gl.activeTexture(gl.TEXTURE0);
}

/* Mỗi khung hình: đọc tấm rừng, lệch theo độ sâu khi máy rung, chiếu ánh quả cầu và vụ nổ lên cây, cào mặt đất dọc theo cú đánh, lá rung khi sóng quét qua */
const OS_LAND=`#version 300 es
precision highp float; out vec4 o; uniform vec2 uRes; uniform vec4 uV,uRg,uB,uL,uE,uK,uF; uniform vec3 uO,uP,uD; uniform mat3 uAx; uniform sampler2D uN,uW; // uF: quả cầu (pixel), rừng đã hiện mấy phần, cỡ khung; uB: giây từ lúc trúng, từ lúc bao bay đi; uK: tối cỡ nào, hiện ra tới đâu, giờ, hạt; còn lại như OS_DUST
${OS_N3}
const float G=${OW.G.toFixed(2)};
vec4 at(vec2 a){return texture(uW,vec2(a.x/uRg.x*.5+.5,(a.y-uRg.y)/(uRg.z-uRg.y)));}
void main(){
  vec2 u=gl_FragCoord.xy/uRes*2.-1.; vec3 dv=uAx*vec3(u.x*uV.x,(u.y-uV.z)*uV.y,-1.); vec2 a=dv.xy/-dv.z,A=a; float dz=5.-uO.z,z=exp2(at(a).a*7.); A=(a*(z-dz)+uO.xy)/z; z=exp2(at(A).a*7.); A=(a*(z-dz)+uO.xy)/z;
  float L=z-5.,T=uB.x<0.?-1.:uB.x-max(L,0.)/230.; float Tq=uB.y-max(L,0.)/300.; if(Tq<0.)Tq=T; if(Tq>0.&&Tq<2.5){ float k=.013*exp(-Tq*2.2)*min(Tq*14.,1.)*smoothstep(-.02,.22,A.y); A+=k*(vec2(n3(vec3(A*24.,uK.z*8.)),n3(vec3(A*24.+40.,uK.z*8.)))-.5)*2.; } // tán lá rung bần bật rồi lặng
  vec4 s=at(A); vec3 c=s.rgb,p=vec3(A*z,5.-z); float gd=A.y<0.?1.-smoothstep(.02,.06,abs(z*-A.y/G-1.)):0.; if(gd>.5){z=G/-A.y;p=vec3(A*z,5.-z);}
  if(T>0.&&gd>0.){ float x=p.x-(uP.x+uD.x*(uP.z-p.z)/(-uD.z)),w=1.5*(1.-exp(-T*9.))+(uB.y<0.?0.:(2.6+.10*max(L,0.))*(1.-exp(-uB.y*6.))),f=x/(z*.30+1.2),n=n3(vec3(f*5.,z*.45,uK.w))*.40+n3(vec3(f*15.,z*1.1,uK.w+5.))*.30+n3(vec3(p.x*7.,z*5.,3.))*.30,m=gd*smoothstep(24.,11.,z)*smoothstep(1.1,.25,abs(x)/w+(n-.5)*1.3); // cỏ bị tróc, đất hằn vệt dọc hướng đánh
    c=mix(c,mix(vec3(.215,.165,.112),vec3(.420,.335,.225),smoothstep(.28,.72,n))*(.55+1.1*dot(c,vec3(.4))),m*.80); }
  c*=mix(vec3(1.),vec3(.42,.53,.66),uK.x); vec3 r=uL.xyz-p; float q=dot(r,r); c+=uL.w*(c*1.5+.030)*vec3(.12,.50,.98)*(2.4/(1.+q*.16)); // quả cầu soi lên thân cây và nền đất gần
  if(uE.w>0.){ float b=exp(-length(a-uD.xy/-uD.z)*2.0); c+=uE.w*(c*(.35+1.1*b)+.10*b*smoothstep(3.,40.,z))*vec3(.16,.62,.98); }
  float al=1.; if(uF.z<.999){ // năng lượng tụ tới đâu, rừng hiện ra tới đó: loang từ quả cầu ra ngoài, mới đầu chỉ là sương, rồi bóng cây xa, rồi mới rõ cây gần và màu lá
    vec2 v=(gl_FragCoord.xy-uF.xy)/uF.w; float l=length(v),n=n3(vec3(v*2.6,uK.z*.35+uK.w))*.6+n3(vec3(v*6.5+9.,uK.z*.5))*.4,q=clamp(.56*l+.08*smoothstep(26.,5.,z)+.56*(n-.42),0.,1.),k=clamp((uF.z*1.85-q)/.85,0.,1.); k=k*k*(3.-2.*k);
    vec3 fog=mix(vec3(.30,.47,.47),vec3(.50,.70,.68),smoothstep(-.35,.25,a.y)*exp(-abs(a.x-.04)*1.6))*mix(vec3(1.),vec3(.42,.53,.66),uK.x); c=mix(fog,c,smoothstep(.10,.95,k)); c+=vec3(.07,.34,.66)*k*(1.-k)*.55*uF.z; // mép loang ánh lên màu năng lượng
    al=smoothstep(0.,.60,k); float dk=.62*smoothstep(0.,.55,uF.z); c=c*al+(1.-al)*dk*vec3(.055,.085,.145); al+=(1.-al)*dk; } // chỗ rừng chưa tới thì nền cũ cũng tối dần
  o=vec4(c,al)*uK.y;
}`;
const osLandP=program(BG_VS,OS_LAND);
const osEye=u=>{gl.uniform4f(u.uV,view.tan*view.aR,view.tan/view.k,1-view.k,OSK.fr);gl.uniformMatrix3fv(u.uAx,false,view.axes.flat());gl.uniform3fv(u.uO,view.cam);gl.uniform4f(u.uRg,...OW.rg);gl.uniform1i(u.uN,4);gl.uniform1i(u.uW,7)}; // máy quay và hai tấm ảnh, dùng chung cho rừng và bụi
