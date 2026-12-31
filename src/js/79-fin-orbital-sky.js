/* ───── Orbital Energy Sphere, phần khí quyển: khối mây bị cuốn về bàn tay lúc tụ lực, rồi bị cú đánh xé làm hai vách theo đúng hướng đánh, và vụ nổ xanh trắng ở cuối đường ─────
   Mây dò theo tia ở nửa độ phân giải rồi phủ lên nền tia nắng có sẵn của game (chỗ mây rách thì nhìn thấy nền đó). Dùng chung ảnh nhiễu SP.tex với Punch Seriously. Đơn vị là đơn vị của cảnh */
const OS_N3=`float n3(vec3 x){vec3 p=floor(x),f=fract(x);f=f*f*(3.-2.*f);vec2 r=textureLod(uN,(p.xy+vec2(37.,17.)*p.z+f.xy+.5)/256.,0.).yx;return mix(r.x,r.y,f.z);}
float bil(vec3 q){return abs(n3(q)*2.-1.);}`;
const OS_SKY=`#version 300 es
precision highp float; out vec4 o; uniform vec2 uRes; uniform vec4 uV,uS,uB,uL,uE; uniform vec3 uO,uP,uD; uniform mat3 uAx; uniform sampler2D uN;
// uV: góc nhìn ngang, dọc, lệch khung, nhiễu khung hình; uS: mây dày cỡ nào, xoáy, hút vào, hạt; uB: giây từ lúc trúng, từ lúc bao bay đi (âm là chưa), độ nghiêng khe, trời sáng cỡ nào
// uL: quả cầu, độ sáng; uE: chỗ nổ, độ sáng; uP, uD: chỗ trúng và hướng đánh
${OS_N3}
const mat3 TILT=mat3(.72,.53,-.45,-.30,.82,.49,.63,-.22,.75); // xoay lưới nhiễu cho mây khỏi lộ các hàng ngang dọc
float burst(float t){return sqrt(t/(t+.055))*(1.-.12*exp(-pow((t-.26)/.12,2.)))+.13*log(1.+2.4*t);} // bung gần như tức thì, hơi bị hút ngược, rồi giãn chậm dần
vec2 turn(vec2 v,float a){float c=cos(a),s=sin(a);return vec2(c*v.x-s*v.y,s*v.x+c*v.y);}
vec4 dens(vec3 p,int n){ // x: dương là trong mây; y: gần mép rách; z: giây từ lúc sóng quét qua; w: như x nhưng bỏ chi tiết nhỏ, để tính sáng tối
  float dz=uO.z-p.z,L=-p.z,ed=0.,T=0.,cut=9.,wisp=-9.; vec3 q=p; vec2 c=uP.xy+uD.xy*(uP.z-p.z)/(-uD.z);
  float slab=min(min((L-5.)*.45,(88.-L)*.10),(8.6+1.6*n3(vec3(p.x*.11,L*.09,uS.w))-abs(p.y-c.y))*.42); if(slab<-.9)return vec4(slab,0.,0.,slab);
  if(uB.x<0.){ // chưa đánh: cả khối mây cuộn quanh đường nhìn đi qua quả cầu
    vec2 e=uO.xy+(uL.xy-uO.xy)*dz/(uO.z-uL.z),r=q.xy-e; float g=length(r)/dz; r=turn(r,uS.y*exp(-g*3.4))*(1.+uS.z*exp(-g*2.6)); q.xy=e+r;
  }else{
    vec2 v=turn(p.xy-c,-uB.z); float sg=v.x<0.?-1.:1.,a=abs(v.x),j=(n3(vec3(L*.13+sg*3.7+uS.w,v.y*.17,sg*5.+9.))-.5)*2.,t1=max(uB.x-L/230.+.018*j,0.),t2=uB.y<0.?0.:max(uB.y-L/300.+.02*j,0.); T=t1;
    float tb=1.-exp(-T*6.),big=n3(vec3(L*.045+sg*9.,uS.w,3.)); // mỗi bên rách một kiểu: chỗ khoét sâu, chỗ còn nhô ra
    float w=((2.1+.018*L)*burst(t1)*.62+(3.3+.125*L)*burst(t2)*step(1e-4,t2))*(1.+.50*j+.55*(big-.5)+.13*sg)+1.9*tb*(n3(vec3(L*.33-sg*4.,v.y*.36+2.,uS.w+T*.5))-.5); w=T>0.?max(w,.02):0.;
    float d=a-w,k=max(d,0.); if(T>0.){ ed=exp(-k/1.9)*tb; cut=d*.62;
      float roll=1.25*ed*(1.+.8*j); vec2 h=turn(vec2(d-.8,v.y-3.2*j),roll*exp(-pow(d-.8,2.)*.16)); // mép cuộn thành xoáy
      v=vec2(sg*(a-w*exp(-k/(3.5+7.*tb))),mix(v.y,h.y+3.2*j,ed)); q.xy=c+turn(v,uB.z); q.z=p.z+ed*(3.2*tb+1.6*T); // mây dồn lại ở mép, bị luồng gió kéo dọc theo hướng đánh
      if(d<.4&&T<.62){ vec3 g=vec3(p.xy*vec2(1.1,1.),p.z*.32+T*16.); wisp=(n3(g)-.5)*2.+(bil(g*2.7+3.)-.22)*1.2-.16-T*2.4-.9*(1.-smoothstep(.1,.9,a/(w+.01)))*smoothstep(0.,.08,T); wisp=min(wisp,slab); } } // mảng mây bị xé, bay dọc trong khe rồi tan
  }
  vec3 b=TILT*q*.15+vec3(uS.w*3.,uS.w,0.); float f=min(slab,.42)+uS.x+(n3(b)-.5)*1.55+(bil(b*2.9+3.1)-.22)*(.72+.35*ed),g0;
  f+=ed*.34*exp(-T*1.6); f=min(f,cut+(n3(b*3.1+7.)-.5)*1.1*min(1.,cut*.5+.7)); g0=max(f,wisp);
  if(n>2){ vec3 h=TILT*(p+vec3(0.,-.5*T*ed,1.4*T*ed))*.95+uS.w; float nr=smoothstep(34.,8.,dz); f+=(bil(h)-.22)*(.36+.40*ed+.16*nr)+(bil(h*2.3+1.3)-.22)*(.18+.22*ed+.18*nr); if(nr>0.)f+=(bil(h*5.1+4.)-.22)*(.10+.22*ed)*nr; }
  f-=ed*smoothstep(.12,1.7,T)*(.12+.95*smoothstep(.32,.04,bil(q*.62-T*.45))); // hơi nước giãn ra, mép rã thành từng cụm
  return vec4(max(f,wisp),ed,T,g0);
}
void main(){
  vec2 u=gl_FragCoord.xy/uRes*2.-1.; vec3 d=normalize(uAx*vec3(u.x*uV.x,(u.y-uV.z)*uV.y,-1.)); float t=(uO.z+5.)/max(-d.z,.2),T=1.; vec3 C=vec3(0);
  t+=(.25+.035*t)*fract(52.9829189*fract(dot(gl_FragCoord.xy+uV.w*5.588,vec2(.06711056,.00583715))));
  for(int i=0;i<64;i++){ vec3 p=uO+d*t; if(p.z<-88.)break; float h=.20+.030*t; vec4 m=dens(p,4); if(m.x<=0.){t+=max(h*.9,-m.x*1.15);continue;}
    vec2 c=uP.xy+uD.xy*(uP.z-p.z)/(-uD.z); vec3 G=vec3(normalize(c-p.xy+1e-3)*.55,-.30),K=normalize(vec3(-.52,.70,.22)+(uB.x<0.?vec3(0.):G*.55)); // nắng từ trên bên trái, sau khi rách thì thêm ánh trời hắt từ khe vào hai vách
    float l=clamp(.44+(m.w-dens(p+K*.95,2).w)*.62+(m.x-m.w)*.42,0.,1.); l=mix(l,smoothstep(.20,.80,l),.45); // m.x-m.w: gồ lên thì sáng, hõm vào thì tối
    vec3 a=mix(mix(vec3(.24,.33,.68),vec3(.52,.67,.97),smoothstep(0.,.48,l)),vec3(.96,.985,1.),smoothstep(.42,.92,l))*uB.w*mix(vec3(.42,.62,1.),vec3(1.),smoothstep(.25,.95,uB.w));
    vec3 e=uL.xyz-p; float q=length((p.xy-uO.xy)/(uO.z-p.z)-(uL.xy-uO.xy)/(uO.z-uL.z)); a+=uL.w*(vec3(.04,.30,1.)*exp(-q*3.6)*(.40+.95*l)+vec3(.45,.85,1.)*exp(-q*9.)*l*.8); // quả cầu hắt sáng lên mây
    a+=vec3(.30,.66,.98)*m.y*exp(-m.z*8.)*.55*step(0.,uB.x); // hơi nước loé trắng lúc bị nén
    if(uE.w>0.){ vec3 r=uE.xyz-p; float z=length(r); a+=uE.w*(vec3(.08,.46,.98)*(.20+1.1*l)*exp(-z*.022)+vec3(.55,.85,.98)*l*l*exp(-z*.05)*.8+vec3(.0,.05,.20)); }
    float al=1.-exp(-smoothstep(0.,.46+.9*m.y*smoothstep(.1,1.2,m.z),m.x)*h*2.0); C+=T*al*a; T*=1.-al; if(T<.03){T=0.;break;} t+=h; }
  o=vec4(C,1.-T);
}`;
const OS_BOOM=`#version 300 es
precision highp float; out vec4 o; uniform vec2 uRes,uAt; uniform vec4 uK; uniform sampler2D uN; const mat3 TILT=mat3(.72,.53,-.45,-.30,.82,.49,.63,-.22,.75); // uAt: tâm (0..1); uK: một đơn vị dài bao nhiêu pixel, giây từ lúc nổ, hạt, còn lại
${OS_N3}
vec3 heat(float h){ vec3 c=mix(vec3(.045,.055,.17),vec3(.05,.13,.52),smoothstep(.05,.22,h)); c=mix(c,vec3(.03,.36,1.),smoothstep(.22,.40,h)); c=mix(c,vec3(.24,.80,1.),smoothstep(.44,.60,h)); return mix(c,vec3(1.),smoothstep(.66,.86,h)); }
void main(){ // khối plasma dò theo tia: bung ra dữ dội, vỡ thành từng cụm rồi nguội thành khói xanh sẫm
  vec2 q=(gl_FragCoord.xy-uAt*uRes)/uK.x; float b=uK.y,g=1.-pow(1.-min(b/.60,1.),4.),R=.10+.50*g+.075*b; q/=R; float l2=dot(q,q); if(l2>1.85)discard;
  float z0=sqrt(1.85-l2),T=1.; vec3 C=vec3(0); float h=.085,s=-z0+h*fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
  for(int i=0;i<34;i++){ if(s>z0)break; vec3 p=vec3(q,s); float l=length(p); vec3 e=p/max(l,.01),n=TILT*(p*(2.7-.8*g)+vec3(.0,-b*.30,b*.18))+uK.z;
    float lob=.46+.62*n3(e*1.9+uK.z)+.36*n3(e*4.7-uK.z),k=n3(n)*.54+n3(n*2.3+4.)*.29+n3(n*5.1+1.)*.17,k2=n3(n*1.6+11.)*.55+n3(n*4.4+3.)*.30+n3(n*9.7)*.15,f=(lob-l)*1.35+(k-.52)*2.3-.10-3.*smoothstep(1.02,1.34,l); // lob: các tia bung xa gần khác nhau
    f-=smoothstep(.22,1.75,b)*(.42+2.1*smoothstep(.66,.40,k)); // ruột rỗng dần, chỉ còn lại từng cụm
    if(f>0.){ float al=1.-exp(-f*h*mix(17.,9.,smoothstep(.2,1.2,b))),t=1.20-l*.70-b*.40+(k2-.5)*2.6+.5*exp(-b*8.),vein=pow(1.-bil(n*1.25+uK.z*2.),9.)*(1.-smoothstep(1.3,2.2,b)); float up=.55+.45*clamp(e.y*.7+.5-(k-.5),0.,1.);
      vec3 c=heat(t)*mix(1.,up,smoothstep(.45,.15,t)); c=mix(c,mix(vec3(.10,.13,.34),vec3(.52,.64,.94),up*up),smoothstep(.34,.10,t)*smoothstep(.35,.95,b)); c+=vec3(.20,.72,.98)*vein*(1.4-.6*l); C+=T*al*c*(1.+.6*smoothstep(.7,1.,t)); T*=1.-al; if(T<.03)break; }
    s+=h; }
  o=vec4(C,1.-T)*uK.w;
}`;
const osSkyP=program(BG_VS,OS_SKY),osBoomP=program(BG_VS,OS_BOOM),OSK={map:null,fb:null,w:0,h:0,fr:0};
function osTarget(){ // ảnh mây dựng ở nửa độ phân giải, có kênh trong suốt
  spTarget();if(!OSK.map){OSK.map=gl.createTexture();OSK.fb=gl.createFramebuffer()}
  const k=Math.min(.5,(document.body.dataset.input==='touch'?520:800)/Math.max(glc.width,glc.height)),w=Math.max(2,glc.width*k|0),h=Math.max(2,glc.height*k|0);gl.activeTexture(gl.TEXTURE5);gl.bindTexture(gl.TEXTURE_2D,OSK.map);
  if(w!==OSK.w||h!==OSK.h){OSK.w=w;OSK.h=h;gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,w,h,0,gl.RGBA,gl.UNSIGNED_BYTE,null);for(const[a,b]of[[gl.TEXTURE_MIN_FILTER,gl.LINEAR],[gl.TEXTURE_MAG_FILTER,gl.LINEAR],[gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE]])gl.texParameteri(gl.TEXTURE_2D,a,b);
    gl.bindFramebuffer(gl.FRAMEBUFFER,OSK.fb);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,OSK.map,0)}
  gl.activeTexture(gl.TEXTURE0);
}
