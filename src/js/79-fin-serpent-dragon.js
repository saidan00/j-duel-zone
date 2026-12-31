/* ───── Aqua Serpent, phần con rồng: một dòng nước cuộn mang hình rồng ─────
   Thân là bó thớ nước dài, trơn bóng, chảy dọc mình và xoắn nhẹ, cuộn mãi về phía đuôi; đầu sáng hơn, gai và bờm là những ngọn nước vuốt ngược; vài tua nước tách khỏi thân rồi cuốn ra ngoài.
   Cả dòng chạy theo một đường cong (AD_WAY, rồi AD_RUN): đầu ở đâu trên đường thì thân nằm nối phía sau đúng quãng đó, nên trồi lên, cuộn vòng, lao đi đều liền một mạch */
/* Dùng chung cho cả đòn, đặt ở tệp nạp đầu tiên: độ sâu mặt hồ, hướng trăng, bảng màu nước */
const AQ_G=1.62,AQ_MOON=norm([.16,.235,-1]);
const AQ_COL=`const vec3 DEEP=vec3(.004,.030,.085),NAVY=vec3(.010,.120,.205),BLU=vec3(.022,.355,.530),CYA=vec3(.200,.760,.930),ICE=vec3(.780,.950,.985);`; // không để kênh nào đúng bằng 1, xem ghi chú ở OS_FX
const AD={LEN:33,way:null,head:[],jaw:null,tex:null,N:150,rows:20,TUA:8,d:null,eye:[.188,.150,.115]};
const AD_WAY=[[1.5,-8.5,-6.4],[1.35,-4.6,-5.0],[1.2,-1.9,-4.3],[1.3,.7,-4.2],[.5,2.7,-4.0],[-1.5,3.3,-4.0],[-3.5,2.2,-4.4],[-3.9,.2,-5.2],[-2.0,-.85,-6.0],[1.0,-.6,-6.6],[3.7,.3,-6.2],[4.6,2.0,-5.2],[3.6,2.75,-3.9],[2.0,1.05,-2.3], // trồi khỏi mặt hồ, vòng một vòng lớn sau lưng bao, đầu vươn ra bên phải bao
  [1.35,1.30,.4],[.45,1.50,3.0],[0,1.75,5.6],[0,2.2,9],[0,3.2,18],[0,6,60]], // rồi bay thẳng về phía mình, lướt ngay trên đầu ra sau lưng
  AD_RUN=[[0,4.4,56],[0,2.9,34],[0,1.9,18],[0,1.30,10.5],[-.04,.98,5],[-.30,.60,3.3],[.20,.30,1.9],[0,.13,.55],[.02,.10,-3.0],[.02,.4,-9]]; // từ ngay sau lưng mình phóng thẳng theo hướng nhìn, đâm vào bao
const adX=()=>clamp(view.tan*view.aR*9/5.6,.40,1); // màn hình dọc thì vòng cuộn hẹp lại, đầu rồng ngẩng lên phía trên bao
function adCurve(K){ // nối các điểm bằng Catmull-Rom rồi chia thành quãng đều nhau. mark: mỗi điểm nằm ở quãng nào
  const P=[],at=(i,t)=>{const a=K[Math.max(0,i-1)],b=K[i],c=K[i+1],d=K[Math.min(K.length-1,i+2)];return[0,1,2].map(j=>.5*(2*b[j]+(c[j]-a[j])*t+(2*a[j]-5*b[j]+4*c[j]-d[j])*t*t+(3*b[j]-a[j]-3*c[j]+d[j])*t*t*t))};
  const S=[0],Q=[at(0,0)],mark=[0];for(let i=0;i<K.length-1;i++){for(let k=1;k<=24;k++){const p=at(i,k/24);S.push(S[S.length-1]+len(sub(p,Q[Q.length-1])));Q.push(p)}mark.push(S[S.length-1])}
  const L=S[S.length-1],n=Math.ceil(L/.05);for(let i=0,j=0;i<=n;i++){const s=L*i/n;while(j<S.length-2&&S[j+1]<s)j++;P.push(mix3(Q[j],Q[j+1],clamp((s-S[j])/(S[j+1]-S[j]||1),0,1)))}
  const T0=norm(sub(P[0],P[1]));return{L,mark,on:s=>{if(s<0)return add(P[0],mul(T0,-s));const x=clamp(s/L,0,1)*n,i=Math.min(n-1,x|0);return mix3(P[i],P[i+1],x-i)}};
}
const adWay=()=>{const X=adX();if(!AD.way||Math.abs(AD.way.X-X)>.01){const v=(1-X)/.6,up=[[.30,2.5,-2.7],[.34,2.2,.4],[.18,1.9,3.0]];AD.way=adCurve(AD_WAY.map((p,i)=>{const q=i>13?p:[p[0]*X,p[1]+(i>2?.9*v:0),p[2]];return i>12&&i<16?mix3(q,up[i-13],v):q}));AD.way.X=X}return AD.way},adOn=s=>adWay().on(s),adRun=()=>AD.run||(AD.run=adCurve(AD_RUN));
const adRad=s=>s<0?.30:(.44+.38*ease(s,.2,7)-.20*ease(s,13,24)-.54*ease(s,23,AD.LEN))*(1+.05*Math.sin(s*1.9)); // to nhỏ dọc thân, tính từ cổ xuống đuôi

/* ── Đầu rồng ── x đối xứng, y lên trên, z hướng mõm, đầu dài chừng 1 đơn vị */
const adCone=(x,y,z,...p)=>{let d=9;for(let i=0;i<p.length-1;i++)d=Math.min(d,cap(x,y,z,p[i],p[i+1],p[i][3],p[i+1][3]));return d};
const AD_TOP=(X,y,z)=>{const x=Math.abs(X);
  let d=smin(ell(x,y,z,0,.10,-.14,.245,.205,.33),ell(x,y,z,0,.055,.30,.150,.105,.42),.14);d=smin(d,ell(x,y,z,.045,.075,.60,.105,.085,.115),.06); // sọ, mõm, chóp mũi
  d=smin(d,ell(x,y,z,.185,-.005,-.12,.115,.125,.20),.08); // gò má
  d=smin(d,cap(x,y,z,[.135,-.030,.02],[.090,-.030,.60],.052,.040),.05); // môi trên
  d=smin(d,adCone(x,y,z,[.085,.175,.30,.030],[.165,.245,.12,.052],[.265,.300,-.12,.040],[.330,.355,-.30,.008]),.035); // gờ mày vuốt ngược ra sau
  d=smin(d,adCone(x,y,z,[.0,.150,.42,.022],[.0,.215,.12,.034],[.0,.300,-.22,.034]),.05); // sống mũi lên trán
  d=smin(d,ell(x,y,z,.088,.128,.625,.040,.034,.052),.03);d=Math.max(d,-ell(x,y,z,.104,.124,.672,.024,.020,.030)); // lỗ mũi
  d=smin(d,-smin(-d,ell(x,y,z,...AD.eye,.085,.066,.085),.03),.001); // hốc mắt
  d=Math.max(d,-ell(x,y,z,0,-.105,.30,.088,.082,.36)); // vòm miệng
  d=smin(d,adCone(x,y,z,[.120,.270,-.18,.062],[.205,.455,-.44,.046],[.245,.560,-.78,.030],[.225,.690,-1.06,.005]),.04);d=smin(d,adCone(x,y,z,[.205,.455,-.44,.036],[.330,.585,-.60,.022],[.375,.735,-.72,.004]),.02); // sừng, có nhánh
  for(const[a,b,r]of[[[.255,.080,-.20],[.560,.200,-.60],.050],[[.265,-.030,-.20],[.620,-.040,-.52],.050],[[.235,-.120,-.16],[.520,-.270,-.42],.044]])d=smin(d,adCone(x,y,z,[...a,r],[(a[0]+b[0])*.52,(a[1]+b[1])*.5+.01,(a[2]+b[2])*.46,r*.8],[...b,.004]),.045); // vây má
  let t=adCone(x,y,z,[.098,-.055,.545,.027],[.104,-.150,.565,.017],[.100,-.215,.535,.002]);for(const[zz,l]of[[.42,.085],[.32,.075],[.22,.068],[.13,.060]])t=Math.min(t,adCone(x,y,z,[.116+.09*(.42-zz)*.3,-.055,zz,.019],[.118+.09*(.42-zz)*.3,-.055-l,zz-.008,.002]));return Math.min(d,smin(d,t,.012));
};
const AD_LOW=(X,y,z)=>{const x=Math.abs(X);
  let d=smin(ell(x,y,z,0,-.035,.24,.105,.040,.36),cap(x,y,z,[.150,-.010,-.10],[.078,-.022,.52],.058,.038),.05);d=smin(d,ell(x,y,z,0,-.040,.52,.095,.050,.075),.05);d=Math.max(d,-ell(x,y,z,0,.055,.26,.072,.062,.33)); // hàm dưới: hai thanh xương, cằm, lòng máng
  d=smin(d,ell(x,y,z,.165,-.01,-.13,.075,.085,.12),.05);d=smin(d,adCone(x,y,z,[0,-.065,.50,.040],[0,-.190,.44,.022],[0,-.330,.30,.003]),.03);d=smin(d,adCone(x,y,z,[.075,-.055,.36,.030],[.115,-.165,.24,.016],[.140,-.270,.06,.003]),.03);d=smin(d,adCone(x,y,z,[.130,-.045,.12,.030],[.200,-.135,-.03,.016],[.260,-.215,-.22,.003]),.03); // chòm râu gai dưới cằm
  d=smin(d,smin(ell(x,y,z,0,.012,.18,.050,.022,.26),ell(x,y,z,0,.030,.42,.040,.016,.08),.05),.02); // lưỡi
  let t=adCone(x,y,z,[.078,.010,.515,.022],[.080,.100,.530,.013],[.074,.150,.510,.002]);for(const[zz,l]of[[.40,.066],[.30,.060],[.20,.054]])t=Math.min(t,adCone(x,y,z,[.088+.12*(.4-zz)*.5,.012,zz,.016],[.088+.12*(.4-zz)*.5,.012+l,zz,.002]));return Math.min(d,smin(d,t,.012));
};
function adHalf(sdf,mn,mx,c,e){ // đầu rồng đối xứng nên chỉ dựng nửa bên phải rồi soi gương, đỡ một nửa thời gian
  const d=netData(sdf,[-2*c,mn[1],mn[2]],mx,c,e),n=d.P.length/3,P=[...d.P],N=[...d.N],I=[...d.I];for(let i=0;i<n;i++){P.push(-d.P[i*3],d.P[i*3+1],d.P[i*3+2]);N.push(-d.N[i*3],d.N[i*3+1],d.N[i*3+2])}for(const v of d.I)I.push(v+n);return mesh(P,N,I,[...d.A,...d.A]);
}
function adMeshes(i){ // dựng dần: bốn khúc của đầu trên (gối lên nhau hai ô lưới), hàm dưới, ống thân
  const c=.0165;[[0,38],[36,20],[54,20],[72,41]].forEach(([q,k],j)=>{if((i==null||i===j)&&!AD.head[j])AD.head[j]=adHalf(AD_TOP,[-.66,-.32,-1.10+q*c],[.66,.78,-1.10+(q+k)*c],c,.007)});if((i==null||i===4)&&!AD.jaw)AD.jaw=adHalf(AD_LOW,[-.32,-.37,-.28],[.32,.19,.64],.0145,.006);
  if((i==null||i===5)&&!AD.tube){AD.tube=grid(300,56,(u,v)=>[[u,v,0],[0,0,1]]);AD.thin=grid(60,12,(u,v)=>[[u,v,0],[0,0,1]])}
}
/* Thớ nước: nhiễu kéo rất dài theo dòng chảy, đỉnh tròn, khe sắc, ba cỡ chồng nhau. Lưới phồng lên theo thớ lớn, mặt cong và màu tính thêm thớ nhỏ, cùng một hàm nên khớp nhau */
const AD_FLOW=`uniform float uTm; uniform highp sampler2D uN;
${OS_N3}
vec2 spin(vec2 c,float a){ float x=cos(a),y=sin(a); return vec2(c.x*x-c.y*y,c.x*y+c.y*x); }
vec2 lane(vec2 c,float s){ return spin(c,s*.30-uTm*.45+(n3(vec3(s*.16-uTm*.35,2.7,uTm*.12))-.5)*2.2); } // cả bó thớ xoắn dần dọc thân
float bulk(vec2 c,float s){ return bil(vec3(c*1.15+3.,s*.085-uTm*.42))*.72+n3(vec3(c*1.9+8.,s*.17-uTm*.70))*.42; } // bó lớn
float silk(vec2 c,float s){ return bil(vec3(c*2.7+1.,s*.11-uTm*.55))*.50+bil(vec3(c*6.1+5.,s*.17-uTm*.85))*.32+bil(vec3(c*13.+2.,s*.26-uTm*1.25))*.18; } // sợi nhỏ`;
const AD_VS=`#version 300 es
precision highp float; precision highp sampler2D; in vec3 aP,aN; in float aA; uniform mat4 uVP,uM; uniform sampler2D uW; uniform highp int uKind,uRow; uniform vec2 uL; // uKind: 0 đầu và hàm, 1 thân, 2 tua nước. uW: bảng xương sống, mỗi hàng một dải: (tâm, bán kính), (phía lưng, quãng đường); uL: số đốt, phồng theo thớ mấy phần
out vec3 vW,vN,vL,vA,vT; out vec4 vS; out vec2 vC; // vA, vT: chiều quanh thân, chiều về đuôi; vS: quãng dọc thân, bán kính, -, bóng khe; vC: hướng quanh thân
${AD_FLOW}
vec4 rd(float u,int k){ float x=clamp(u,0.,1.)*(uL.x-1.),i=floor(x); ivec2 a=ivec2(int(i)*2+k,uRow),b=ivec2(int(min(i+1.,uL.x-1.))*2+k,uRow); return mix(texelFetch(uW,a,0),texelFetch(uW,b,0),x-i); }
vec4 C; vec3 T,U,X; float S;
void bone(float u){ float e=.7/(uL.x-1.); C=rd(u,0); vec4 h=rd(u,1); S=h.w; T=normalize(rd(u+e,0).xyz-rd(u-e,0).xyz); U=normalize(h.xyz-T*dot(h.xyz,T)); X=cross(U,T); }
vec3 skin(float a){ vec2 c=vec2(cos(a),sin(a)); float r=C.w,h=bulk(lane(c,S),S); return C.xyz+(X*c.x+U*c.y)*r*mix(1.,.62+.62*h,uL.y)*(1.+.05*sin(S*1.4-uTm*3.4)); }
void main(){
  if(uKind==0){ float back=smoothstep(.45,-.75,aP.z); vec3 j=vec3(n3(vec3(aP.xy*1.7,aP.z*1.6+uTm*1.1)),n3(vec3(aP.xy*1.7+7.,aP.z*1.6+uTm*1.1)),n3(vec3(aP.xy*1.7+3.,aP.z*1.6+uTm*1.1)))-.5; vec3 p=aP+j*.13*back; // nước đầu rồng gợn nhẹ, gai và sừng phất về sau
    vec4 w=uM*vec4(p,1); vW=w.xyz; vN=normalize(mat3(uM)*aN); vL=aP; vC=normalize(vec2(abs(aP.x)+.03,aP.y-.04)); vS=vec4(-aP.z*3.,length(uM[0].xyz),0.,aA); vA=normalize(mat3(uM)*vec3(-vC.y*sign(aP.x+1e-5),vC.x,0.)); vT=normalize(mat3(uM)*vec3(0,0,-1)); gl_Position=uVP*w; return; }
  float a=aP.y*6.2831853,du=(aP.x>.99?-1.:1.)*.5/(uL.x-1.); bone(aP.x); vec3 c0=C.xyz,t=T; vA=-X*sin(a)+U*cos(a); vT=t; vS=vec4(S,C.w,0.,1.); vC=vec2(cos(a),sin(a)); vec3 p=skin(a),q=skin(a+.06); bone(aP.x+du); vec3 m=skin(a),n=cross(q-p,m-p); n=length(n)>1e-9?normalize(n):normalize(p-c0+1e-5); if(dot(n,p-c0)<0.)n=-n;
  vW=p; vN=n; vL=p; gl_Position=uVP*vec4(p,1);
}`;
const AD_FS=`#version 300 es
precision highp float; precision highp int; in vec3 vW,vN,vL,vA,vT; in vec4 vS; in vec2 vC; out vec4 o; uniform vec2 uRes; uniform vec3 uCam; uniform mat3 uAx; uniform highp int uKind; uniform float uA,uLit; uniform vec4 uCl; uniform sampler2D uSc; // uA: đã thành hình mấy phần; uLit: sáng thêm; uCl: dưới độ cao này thì chìm trong hồ, khúc thân đã đâm vào bao thì tan rồi, đuôi tan từ quãng nào
${AD_FLOW}
const vec3 DEEP=vec3(.006,.085,.150),MID=vec3(.024,.300,.450),LITE=vec3(.300,.740,.860),ICE=vec3(.800,.960,.985),MOON=vec3(${AQ_MOON.map(v=>v.toFixed(4))});
void main(){
  if(vW.y<uCl.x||uKind==1&&vS.x<uCl.y)discard; vec3 d=vW-uCam,v=-normalize(d),n=normalize(vN),A=normalize(vA),B=normalize(vT); float dist=length(d),s=vS.x,al=1.; if(dot(n,v)<0.)n=-n; vec2 c=normalize(vC),c1=spin(c,.035); float h,ha,hs,k=uKind==0?1.:.0;
  if(uKind==0){ vec2 q=c*1.25; float z=s*1.25-uTm*.55; h=silk(q,z*2.4); ha=silk(c1*1.25,z*2.4); hs=silk(q,z*2.4+.25); }
  else{ float y=uKind==2?.42:1.; vec2 q=lane(c,s)*y,q1=lane(c1,s)*y; float z=uKind==2?s*1.3:s; h=silk(q,z); ha=silk(q1,z); hs=silk(q,z+.12); }
  n=normalize(n-A*(ha-h)/.035*(uKind==0?.20:uKind==2?.55:.34)-B*(hs-h)*.9); float rip=uKind==2?.5:n3(vec3(c*22.,s*1.3-uTm*3.)); n=normalize(n+A*(rip-.5)*.16);
  float nv=max(dot(n,v),0.),e=1.-nv,top=n.y*.5+.5,bk=pow(max(dot(-v,MOON),0.),3.); vec3 K=normalize(vec3(-.42,.78,.46)); float df=max(dot(n,K),0.),t=smoothstep(.10,.62,h);
  vec3 col=mix(DEEP,MID,t); col=mix(col,LITE,smoothstep(.42,.86,h+.16*(rip-.5))*(.30+.55*top)); if(uKind==0){ float ao=vS.w*vS.w; col=mix(mix(MID*.62,LITE,.18+.62*t),ICE,smoothstep(.45,.9,h)*(.25+.45*top)); col*=mix(vec3(.10,.22,.34),vec3(1.),ao); } else if(uKind==2)col=mix(col,LITE,.38);
  vec2 nn=vec2(dot(n,uAx[0]),dot(n,uAx[1])); vec3 bg=texture(uSc,gl_FragCoord.xy/uRes-nn*.05*vec2(uRes.y/uRes.x,1.)*min(1.6,7./dist)).rgb; // nước trong: cảnh phía sau hiện mờ và cong đi
  col=col*(.46+.62*df+.24*top)+bg*vec3(.35,.80,.95)*.26*(1.-t*.6); col+=mix(MID,LITE,.5)*(bk*.30*(1.-t*.5)+pow(e,2.6)*(.26+.30*top)); col+=LITE*uLit*.10;
  float g1=pow(max(dot(n,normalize(v+K)),0.),120.),g2=pow(max(dot(n,normalize(v+MOON)),0.),64.),g3=pow(max(dot(n,normalize(v+normalize(vec3(.7,.45,.55)))),0.),70.); col+=ICE*(smoothstep(.10,.42,g1)*.95+g2*.70+g3*.50)*(uKind==0?vS.w:1.); // vệt bóng loáng chạy dọc thớ nước
  float fl=smoothstep(.70,.84,n3(vec3(c*17.+4.,s*1.9-uTm*4.))*.6+n3(vec3(c*7.,s*.6-uTm*2.))*.4+.10*h); col=mix(col,ICE*(.55+.45*top),fl*.65);
  al*=smoothstep(.35,1.05,dist)*smoothstep(uCl.z,uCl.z-5.,uKind==1?s+4.*(h-.4):0.); if(uA<1.){ float m=n3(vW*2.6+vec3(0.,-uTm*1.6,0.))*.6+n3(vW*7.3+vec3(0.,-uTm*3.,0.))*.4; al*=smoothstep(.0,.12,uA*1.22-m); } if(al<.02)discard;
  col=mix(col,vec3(.030,.110,.150),(1.-exp(-max(dist-6.,0.)*.030))*.5); o=vec4(max(col,0.)*al,al);
}`;
const adP=program(AD_VS,AD_FS);
/* Mắt vàng, con ngươi dọc, quầng rất nhẹ */
const adEyeP=program(STAR_VS.replace('uniform vec4 uQ;','uniform vec4 uQ; uniform float uZ;').replace('uQ.zw,0,1)','uQ.zw,uZ,1)'),`#version 300 es
precision highp float; in vec2 vP; out vec4 o; uniform vec4 uK; // sáng, giờ, cỡ lõi, góc
void main(){ float l=length(vP),c=cos(uK.w),s=sin(uK.w); vec2 q=vec2(c*vP.x-s*vP.y,s*vP.x+c*vP.y); float core=exp(-pow(length(q*vec2(1.,1.35))/uK.z,2.)*1.4),slit=exp(-pow(q.x/(uK.z*.20),2.))*smoothstep(uK.z*1.05,uK.z*.4,abs(q.y)),g=exp(-l*7.5)*.42+exp(-abs(q.y)*34.)*exp(-abs(q.x)*3.4)*.5; vec3 k=mix(vec3(.80,.42,.03),vec3(.985,.93,.42),smoothstep(.25,.85,core))*core*1.35; k*=1.-.80*slit*smoothstep(.35,.8,core); o=vec4((k+vec3(.60,.40,.06)*g*.7)*uK.x*smoothstep(1.,.75,l),core*uK.x*.9); }`);
function adRow(row,P,n){ // ghi một dải xương sống vào bảng: P(i) trả về {p, r, u, s}
  const d=AD.d;for(let i=0;i<n;i++){const q=P(i),k=(row*AD.N*2+i*2)*4;d[k]=q.p[0];d[k+1]=q.p[1];d[k+2]=q.p[2];d[k+3]=q.r;d[k+4]=q.u[0];d[k+5]=q.u[1];d[k+6]=q.u[2];d[k+7]=q.s}
}
/* q: {s: đầu đang ở quãng nào trên đường bay, t, jaw: há mấy phần, look: quay mặt về phía máy quay mấy phần, eye: mắt sáng, a: thành hình mấy phần, k: cỡ, off: dời chỗ, way: đường riêng (rồng nhỏ lúc mới tụ), len, lit, cut, lake} */
function adPose(q){ // tính xương sống, chỗ và hướng của đầu
  const on=q.way||adOn,R=q.k||1,L=q.len||AD.LEN,t=q.t,N=AD.N,off=q.off||[0,0,0],wob=q.wob??1,at=s=>{const x=on(q.s-s*R);const a=on(q.s-s*R+.12),b=on(q.s-s*R-.12),T=norm(sub(a,b)),X=norm(cross([0,1,.02],T)),Y=cross(T,X),w=.17*wob*R*ease(s,.3,4)*(1-.3*ease(s,18,26));return add(add(x,off),add(mul(X,w*Math.sin(s*.85-t*4.2)),mul(Y,w*.7*Math.cos(s*.72-t*3.5))))};
  const h0=at(0),h1=at(.30*R/R),T=norm(sub(h0,at(.5))),to=norm(sub(q.aim||[view.cam[0]*.3,-.15,view.cam[2]],h0)),f=norm(mix3(T,to,q.look||0)),x0=norm(cross([.10*Math.sin(t*1.3)*wob,1,0],f)),u0=cross(f,x0),cr=Math.cos(q.roll||0),sr=Math.sin(q.roll||0),x=add(mul(x0,cr),mul(u0,sr)),u=sub(mul(u0,cr),mul(x0,sr)),k=1.72*R*(q.hk||1);
  const M=mat(mul(x,k),mul(u,k),mul(f,k),add(h0,mul(f,.10*k)));return{at,M,f,u,x,k,R,L,h:h0,q};
}
function adDraw(D,back=false){ // vẽ con rồng đã tính ở D. Cần gọi osGrab() trước để có khung hình phía sau mà khúc xạ
  adMeshes();const{q,at,M,f,u,x,k,R,L}=D,N=AD.N,t=q.t;if(!AD.d){AD.d=new Float32Array(N*2*AD.rows*4)}
  const p=AD.pts=Array.from({length:N},(_,i)=>at(L*Math.pow(i/(N-1),1.12)));let U=u;const hb=add(D.h,mul(f,-.20*k)); // gáy nối vào thân
  for(let i=0;i<6;i++){const e=1-ease(i,0,6);p[i]=mix3(p[i],add(hb,mul(f,-i*.16*R)),e)}
  adRow(0,i=>{const T=norm(sub(p[Math.max(0,i-1)],p[Math.min(N-1,i+1)]));let v=sub(U,mul(T,dot(U,T)));const cv=sub(add(p[Math.max(0,i-3)],p[Math.min(N-1,i+3)]),mul(p[i],2));v=add(v,add([0,.05,0],mul(cv,-1.1/R)));U=norm(sub(v,mul(T,dot(v,T))));const s=L*Math.pow(i/(N-1),1.12);return{p:p[i],r:adRad(s*AD.LEN/L)*R*(q.thin||1)*(i<3?.86+.05*i:1),u:U,s}},N);
  const root=v=>handAt(M,v),n=48; // râu dài và bờm: đầu gắn vào mặt, phần sau trôi theo thân
  const strand=(row,a,dir,Ln,r,w,ph)=>{const A=root(a),d0=norm(add(add(mul(x,dir[0]),mul(u,dir[1])),mul(f,dir[2])));adRow(row,i=>{const e=i/(n-1),s=e*Ln*k,b=at(s*.9/R),c=add(A,mul(d0,s*(1-.45*e))),m=ease(e,.05,1)*.62,z=add(mix3(c,add(b,add(mul(x,dir[0]*.55*k),mul(u,(dir[1]*.6+.1)*k))),m),add(mul(x,w*k*e*Math.sin(e*7-t*6+ph)),mul(u,w*k*e*Math.cos(e*6-t*5+ph*1.7))));return{p:z,r:r*k*Math.pow(1-e,.82),u,s:s*2+ph}},n)};
  strand(1,[.075,.06,.66],[.62,-.18,-.35],1.55,.024,.12,0);strand(2,[-.075,.06,.66],[-.62,-.18,-.35],1.55,.024,.12,2.2);
  [[.15,.22,-.26,.42,.62],[-.15,.22,-.26,-.42,.62],[0,.29,-.24,0,.95],[.24,.05,-.26,.85,.22],[-.24,.05,-.26,-.85,.22],[.20,-.10,-.22,.66,-.46],[-.20,-.10,-.22,-.66,-.46],[.10,.30,-.05,.22,.95],[-.10,.30,-.05,-.22,.95]].forEach((m,i)=>strand(3+i,m.slice(0,3),[m[3],m[4],-1.25],(.84+.22*Math.sin(i*2.1+1))*(q.mane||1),.072*(q.mane?.8:1),.040,i*1.3)); // bờm: những ngọn nước nhọn vuốt ngược
  if(q.run)for(let j=0;j<AD.TUA;j++){const h=i=>osHash(j*7.3+i*17),a0=j/AD.TUA*6.283+h(0)*.5,rr=1.15+.75*h(1);adRow(12+j,i=>{const e=i/(n-1)*q.run,z=lerp(4.9,.40,e),a=a0+e*3.4-t*2.6,r=rr*(1-.76*e**1.2);return{p:[Math.cos(a)*r,Math.sin(a)*r*.82+lerp(.08,AQ_Y,e),z],r:(.022+.050*h(2)**2)*(1-.45*e)*Math.min(1,(1-i/(n-1))*4+.02),u:[0,1,0],s:e*7-t*9}},n)} // những dòng nước xoắn ào từ sau lưng, lướt quanh mình rồi dồn cả vào bao
  else if(!q.dry)for(let j=0;j<AD.TUA;j++){const s0=5+j*3.1+.6*Math.sin(j*2.3),i0=Math.round((N-1)*Math.pow(clamp(s0/L,0,1),.893)),a=p[Math.min(N-1,i0)],b=p[Math.min(N-1,i0+3)],T=norm(sub(b,a)),w=j*2.4+t*.5,X=norm(cross([.1,1,.2],T)),Y=cross(T,X),o=add(mul(X,Math.cos(w)),mul(Y,Math.sin(w))),y=cross(T,o),l=(2.2+.9*Math.sin(j*1.7))*R,r=adRad(s0)*R;
    adRow(12+j,i=>{const e=i/(n-1),g=e*2.6+.5*Math.sin(t*2+j);return{p:add(add(a,mul(T,l*(e-.25*e*e))),add(mul(o,r*.38+l*.42*Math.sin(g*.9)*e),mul(y,l*.26*(1-Math.cos(g))*e))),r:r*.34*Math.pow(1-e,.8),u,s:e*5+j}},n)} // tua nước tách khỏi thân rồi cuốn ra ngoài
  gl.activeTexture(gl.TEXTURE7);if(!AD.tex){AD.tex=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,AD.tex);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA32F,N*2,AD.rows,0,gl.RGBA,gl.FLOAT,null);for(const a of[gl.TEXTURE_MIN_FILTER,gl.TEXTURE_MAG_FILTER])gl.texParameteri(gl.TEXTURE_2D,a,gl.NEAREST)}
  gl.bindTexture(gl.TEXTURE_2D,AD.tex);gl.texSubImage2D(gl.TEXTURE_2D,0,0,0,N*2,AD.rows,gl.RGBA,gl.FLOAT,AD.d);gl.activeTexture(gl.TEXTURE0);
  const c=adP.u,kind=(n,row,l,b)=>{gl.uniform1i(c.uKind,n);gl.uniform1i(c.uRow,row);gl.uniform2f(c.uL,l,b)};gl.useProgram(adP.p);gl.enable(gl.DEPTH_TEST);gl.uniformMatrix4fv(c.uVP,false,view.VP);gl.uniform1i(c.uW,7);gl.uniform1i(c.uN,4);gl.uniform1i(c.uSc,6);gl.uniform2f(c.uRes,glc.width,glc.height);gl.uniform3fv(c.uCam,view.cam);gl.uniformMatrix3fv(c.uAx,false,view.axes.flat());gl.uniform1f(c.uTm,t);gl.uniform1f(c.uA,q.a??1);gl.uniform1f(c.uLit,q.lit||0);gl.uniform4f(c.uCl,q.lake??-99,q.cut||0,q.tail??99,0);
  gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);if(!q.headless){const a=-(q.jaw||0)*.72,cs=Math.cos(a),sn=Math.sin(a),J=m3m([...M.slice(0,3),...M.slice(4,7),...M.slice(8,11)],[1,0,0,0,cs,-sn,0,sn,cs]);kind(0,0,N,0);gl.uniformMatrix4fv(c.uM,false,M);AD.head.forEach(draw);gl.uniformMatrix4fv(c.uM,false,mat(J.slice(0,3),J.slice(3,6),J.slice(6,9),handAt(M,[0,-.085,-.06])));draw(AD.jaw)}
  kind(1,0,N,1);draw(AD.tube);for(let i=q.headless?12:1;i<(q.dry?12:12+AD.TUA);i++){if(i>11&&!q.run&&q.cut&&5+(i-12)*3.1<q.cut+1)continue;kind(2,i,n,.35);draw(AD.thin)}gl.disable(gl.BLEND);
}
function adEyes(D,v){ // v: sáng cỡ nào
  if(v<=0)return;const{M,k,f}=D;gl.enable(gl.DEPTH_TEST);gl.depthMask(false);gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);gl.useProgram(adEyeP.p);gl.bindVertexArray(bgVAO);
  for(const s of[-1,1]){const p=handAt(M,[s*AD.eye[0],AD.eye[1],AD.eye[2]]),out=norm([0,1,2].map(i=>M[i]*s*.80+M[4+i]*.22+M[8+i]*.55)),to=norm(sub(view.cam,p)),vis=ease(dot(out,to),-.12,.28);if(vis<=0||p[2]>view.cam[2]-.3)continue;const c=spPx(p),r=.42*k*c[2]*(.7+.3*v),m=view.VP,z=Math.min(p[2]+.45*k,view.cam[2]-.2);gl.uniform1f(adEyeP.u.uZ,(m[10]*z+m[14])/(m[11]*z+m[15]));gl.uniform4f(adEyeP.u.uQ,c[0]/glc.width*2-1,c[1]/glc.height*2-1,r/glc.width*2,r/glc.height*2);gl.uniform4f(adEyeP.u.uK,v*vis*.62,fin.t,.120,s*.35);gl.drawArrays(gl.TRIANGLE_STRIP,0,4)}
  gl.disable(gl.BLEND);gl.depthMask(true);gl.enable(gl.DEPTH_TEST);
}
