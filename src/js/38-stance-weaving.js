/* ───── Spirit Weaving: tay trần kết ấn, phép bay từ tay tới bao. Wind nhanh, Water quét ngang, Fire chậm mà nổ to, Wire quấn bao rồi giật về ───── */
const WV={spells:[],puffs:[],hand:{}}; // spells: phép đang bay, puffs: chỗ trúng đang nổ, hand: các thế tay đã dựng lưới
const WV_EL={ // viền mực, màu chính, màu sáng
  wind: [[.00,.13,.09],[.03,.70,.43],[.56,1.,.76]],
  water:[[.01,.05,.26],[.03,.40,1.],[.45,.88,1.]],
  fire: [[.26,.00,.02],[1.,.26,.02],[1.,.77,.17]],
  wire: [[.24,.11,.00],[1.,.68,.06],[1.,.93,.55]]
};
const WV_TH=[.082,-.016,-.055]; // gốc ngón cái
const WV_SIGNS={ // [độ gập bốn ngón, ngón cái, độ xoè]
  relax:[[[8,20,12],[20,34,20],[30,42,24],[34,44,26]],[WV_TH,[.154,-.044,.020],[.200,-.074,.092]],[.75,.45,.50,.85]], // buông lỏng: ngón trỏ duỗi nhất, càng về ngón út càng gập
  seal: [[[2,4,2],[2,4,2],[84,98,60],[86,98,60]],[WV_TH,[.100,-.105,.026],[.012,-.142,.080]],[.08,.0,1,.6]], // kiếm ấn: hai ngón duỗi
  blade:[[[4,6,4],[4,6,4],[4,6,4],[4,6,4]],[WV_TH,[.138,-.030,.022],[.146,-.038,.104]],[.14,.10,.10,.14]],
  claw: [[[16,40,30],[18,44,30],[20,44,30],[22,46,30]],[WV_TH,[.168,-.056,.008],[.216,-.120,.070]],[1.3,1.2,1.2,1.3]],
  strum:[[[0,14,10],[0,15,10],[1,16,11],[3,18,12]],[WV_TH,[.172,-.034,.026],[.240,-.044,.096]],[1.45,1.2,1.7,1.5]], // xoè năm ngón giữ dây
  fist: [[[80,98,62],[80,98,62],[82,98,62],[84,98,62]],[WV_TH,[.112,-.088,.052],[.030,-.150,.108]],[.12,.1,.1,.12]]
};
const WV_GRIP={grip1:.25,grip2:.5,grip3:.75,fist:1,open1:.66,open2:.33}; // nắm chặt tới đâu
{ // grip1..3: từ xoè năm ngón (strum) nắm dần lại; open1..2: từ nắm mở ra dáng nghỉ
  const mixN=(a,b,k)=>Array.isArray(a)?a.map((x,i)=>mixN(x,b[i],k)):lerp(a,b,k);
  for(const n in WV_GRIP)if(n!=='fist')WV_SIGNS[n]=mixN(WV_SIGNS[n[0]==='g'?'strum':'relax'],WV_SIGNS.fist,WV_GRIP[n]);
}
const wvHand=n=>WV.hand[n]||(WV.hand[n]=makeHand(WV_SIGNS[n][0],WV_SIGNS[n][1],0,WV_SIGNS[n][2],true));
{const todo=Object.keys(WV_SIGNS),next=()=>{const n=todo.shift();if(n){wvHand(n);setTimeout(next,70)}};setTimeout(next,600)} // dựng dần lúc rảnh, để lần đầu đổi thế không khựng

const WV_VS=`#version 300 es
uniform vec2 uRes; uniform vec4 uQ,uX; uniform float uR; out vec2 vQ,vC; // uQ: tâm và trục bay (pixel); uX: nới ra sau, trước, hai bên; uR: bán kính
void main(){ vec2 c=vec2(gl_VertexID&1,gl_VertexID>>1); vC=c; vQ=vec2(mix(-uX.x,uX.y,c.x),mix(-uX.z,uX.z,c.y));
  gl_Position=vec4((uQ.xy+(uQ.zw*vQ.x+vec2(-uQ.w,uQ.z)*vQ.y)*uR)/uRes*2.-1.,0,1); }`;
const WV_FS=`#version 300 es
precision highp float; in vec2 vQ,vC; out vec4 o; uniform highp int uK; uniform float uT,uP,uS; uniform vec3 uC[3]; // uP: tiến độ 0..1, uS: hạt ngẫu nhiên
${NOISE}
vec3 cel(float x){ vec3 c=mix(uC[0],uC[1],1.-smoothstep(.98,1.04,x)); c=mix(c,uC[2],1.-smoothstep(.68,.74,x)); return mix(c,vec3(1.),1.-smoothstep(.36,.42,x)); }
void put(inout vec4 a,vec3 c,float m){ a=vec4(mix(a.rgb,c,m),max(a.a,m)); }
void line(inout vec4 a,float d){ put(a,uC[0],1.-smoothstep(1.55,1.85,d)); put(a,uC[2],1.-smoothstep(.9,1.1,d)); put(a,vec3(1.),1.-smoothstep(.35,.5,d)); }
void drops(inout vec4 a,vec2 g,float on){ vec2 k=floor(g),f=fract(g)-.5; float h=h2(k+uS),r=.12+.20*fract(h*31.); float d=length(f-.3*(vec2(h2(k+3.),h2(k+7.))-.5))/r; float s=step(.62,h)*on; put(a,uC[0],(1.-smoothstep(1.25,1.4,d))*s); put(a,uC[2],(1.-smoothstep(.85,.95,d))*s); }
void main(){
  vec2 q=vQ,ec=min(vC,1.-vC); float ed=smoothstep(0.,.16,min(ec.x,ec.y)); vec4 r=vec4(0); /* ed: tắt dần quầng sáng ở mép ô vẽ */ float l=length(q),x=9.; vec2 d=q/max(l,.001);
  if(uK==0){ // gió: lưỡi liềm, ba vệt xoắn phía sau
    for(int i=0;i<3;i++){ float k=clamp(-q.x/3.4,0.,1.),y=.64*sin(q.x*2.1+uT*26.+float(i)*2.094)*(1.-.6*k); if(q.x<.1&&k<1.)line(r,abs(q.y-y)/(.085*(1.-k)+.004)); }
    x=1.+max(length(q-vec2(-.55,0.))-1.,.98-length(q-vec2(-1.06,0.)))/.26; put(r,cel(x),1.-smoothstep(1.24,1.36,x));
    r.rgb+=(1.-r.a)*uC[1]*.35*ed*exp(-1.6*max(x-1.,0.));
  }else if(uK==1){ // nước: lưỡi rộng nằm ngang, mép sau tung bọt
    vec2 p=vec2(q.x,q.y*.40); vec2 g=vec2(q.x*2.4+uT*9.,q.y*2.4),m=(floor(g)+.5-vec2(uT*9.,0.))/2.4; drops(r,g,smoothstep(-1.9,-.7,m.x)*step(m.x,-.3)*step(abs(m.y),1.8));
    float w=vn(vec2(q.y*3.2+uS,uT*11.)),v=vn(vec2(q.y*8.-uS,uT*17.)); x=1.+max(length(p-vec2(-.60,0.))-1.-.05*(v-.5),.90+.20*w+.10*v+.30*pow(abs(q.y)/2.1,4.)-length(p-vec2(-1.16,0.)))/.26; // hai đầu vuốt nhọn
    vec3 c=cel(x); c=mix(c,uC[2],(1.-smoothstep(.0,.03,abs(sin(q.y*1.7+q.x*7.+w*3.)*.25)))*step(x,.98)*.8); put(r,c,1.-smoothstep(1.22,1.34,x));
    r.rgb+=(1.-r.a)*uC[1]*.35*ed*exp(-1.6*max(x-1.,0.));
  }else if(uK==2){ // lửa: cầu lửa kéo đuôi
    float b=1.-smoothstep(-1.,.6,q.x),n=vn(vec2(q.x*2.1+uT*22.,q.y*2.6+uS))-.5,m=vn(vec2(q.x*4.6+uT*34.,q.y*5.+uS))-.5;
    x=length(vec2(q.x>0.?q.x:q.x*.36,q.y))/(.82*(1.+(.85*n+.50*m)*b+.18*m)); put(r,cel(x),1.-smoothstep(1.10,1.16,x));
    r.rgb+=(1.-r.a)*uC[1]*.55*ed*exp(-1.8*max(x-1.,0.));
  }else if(uK==3){ // nổ
    float R=.22+.78*(1.-pow(1.-uP,4.)); x=l/(R*(.60+.40*vn(d*2.6+uS)+.24*vn(d*6.5+uS+3.)));
    float h=fb(q*2.8+uS*7.)-(uP-.28)*1.15,g=max(x,x*.55+uP*.75); vec3 c=mix(uC[0],cel(g),smoothstep(.02,.05,h)); put(r,c,(1.-smoothstep(1.10,1.15,x))*smoothstep(-.03,.0,h));
    r.rgb+=(1.-r.a)*uC[1]*.7*ed*(1.-uP)*exp(-2.2*max(x-1.,0.));
  }else if(uK==4){ // nước toé
    float R=.25+.75*(1.-pow(1.-uP,3.)),k=vn(d*5.5+uS),O=R*(.50+.75*k*k+.10*vn(d*15.+uS)); x=1.+max(l-O,O*(.18+.95*uP)-l)/(.24*(1.-.6*uP)); put(r,cel(x),1.-smoothstep(1.22,1.34,x));
    drops(r,d*(2.6+uS*.1)+q*2.2-d*uP*2.5,step(l,R*1.35)*step(O,l)*(1.-smoothstep(.6,1.,uP)));
  }else if(uK==5){ // gió chém: ba nhát chéo
    for(int i=0;i<3;i++){ float fi=float(i),a=uS+fi*1.13,e=clamp(uP*6.-fi*.7,0.,1.); vec2 v=vec2(cos(a),sin(a)); float s=dot(q,v)/1.2,b=dot(q,vec2(-v.y,v.x))-.16*(s*s-.35)-.10*(fi-1.),w=.11*(1.-s*s)*(1.-uP*uP); if(abs(s)<1.&&s<e*2.-1.&&w>.002)line(r,abs(b)/w); }
  }else{ // gom phép trên tay: nhân sáng, vệt hút vào
    float P=max(uP,.02); x=l/(.46*P*(1.+.5*(vn(d*2.8+vec2(uT*7.,uS))-.5)+.3*(vn(d*7.-uT*9.)-.5)));
    float bk=(atan(q.y,q.x)/6.2831853+.5)*18.,j=floor(bk),z=1.35-fract(h1(j+uS)+uT*3.2)*.95; put(r,uC[2],step(.45,h1(j+5.))*(1.-smoothstep(.06,.16,abs(fract(bk)-.5)))*smoothstep(z-.02,z+.02,l)*(1.-smoothstep(z+.05,z+.32,l))*(1.-smoothstep(1.1,1.4,l))*P);
    put(r,cel(x),1.-smoothstep(1.12,1.20,x)); r.rgb+=(1.-r.a)*uC[1]*.55*ed*P*exp(-3.2*max(l-.46*P,0.));
  }
  o=r;
}`;
const wvP=program(WV_VS,WV_FS);
const wvBegin=()=>{gl.disable(gl.DEPTH_TEST);gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);gl.useProgram(wvP.p);gl.bindVertexArray(bgVAO);gl.uniform2f(wvP.u.uRes,glc.width,glc.height);gl.uniform1f(wvP.u.uT,game.time%60)};
const wvEnd=()=>{gl.disable(gl.BLEND);gl.enable(gl.DEPTH_TEST)};
function wvQuad(k,el,p,r,ax,ext,prog=0,seed=0){ // p: vị trí trong thế giới, r: bán kính, ax: trục trên màn hình
  const u=wvP.u,s=glc.width/view.W,q=project(p);gl.uniform1i(u.uK,k);gl.uniform4f(u.uQ,q[0]*s,(view.H-q[1])*s,ax[0],ax[1]);gl.uniform4f(u.uX,ext[0],ext[1],ext[2],0);gl.uniform1f(u.uR,r*pxPerUnit(p[2])*s);
  gl.uniform1f(u.uP,prog);gl.uniform1f(u.uS,seed);gl.uniform3fv(u.uC,WV_EL[el].flat());gl.drawArrays(gl.TRIANGLE_STRIP,0,4);
}
const wvAt=(M,p)=>[0,1,2].map(i=>M[12+i]+M[i]*p[0]+M[4+i]*p[1]+M[8+i]*p[2]);
const wvTip=h=>wvAt(gloveMat(h),h.cmd.K.tip); // chỗ phép rời tay

const wvFist=(h,at=h.pose.pos,k=1)=>gloveMat(h,add(at,mul(h.pose.f,.13*k*gloveScale(at[2])))); // nắm tay trần ngắn hơn găng nên đẩy tới trước cho chạm bao
function wvSign(h){ // tay đang ở thế nào
  const c=h.cmd;if(!c||h.phase==='idle'||h.phase==='swap')return'relax';
  const K=c.K;if(h.phase==='fin'||!K.cast)return h.phase==='back'&&h.t>K.back*.5?'relax':'fist';
  if(h.phase==='out')return h.t/(K.out/c.speed)<K.a?K.sign[0]:K.sign[1];
  if(typeof K.sign[2]==='function')return K.sign[2](h); // thế tay đổi dần theo thời gian
  return h.t<K.back*.12?K.sign[1]:h.t<K.back*.62?K.sign[2]:'relax';
}
const wvCast=(A,B)=>function(h,p,idle){ // về thế kết ấn A rồi bật sang B
  const a=this.a,hh=view.tan*2.25,hw=hh*view.aR,q=A(h.s,hh,hw,idle),b=B(h.s,hh,hw,idle);b.pos[0]+=Math.sin(h.cmd.ang)*.10;
  if(p<a){const e=ease(p/a);h.pose.pos=mix3(h.from.pos,q.pos,e);blendPose(h,h.from,q,e)}else{const e=Math.pow((p-a)/(1-a),1.6);h.pose.pos=mix3(q.pos,b.pos,e);blendPose(h,q,b,e)}
};
function wvRelease(h,c){
  h.el=c.kind;if(c.kind==='wire')for(const q of WV.spells)if(q.h===h&&q.k==='wire')q.t=Math.max(q.t,WV_WIRE.OFF);
  WV.spells.push({k:c.kind,h,s:h.s,c,a:wvTip(h),t:0,T:(c.K.fly||0)/c.speed,seed:rnd(1,9),hit:false});if(c.K.off&&live())c.K.off(h.s);
}
const WV_WIRE={ON:.07,PULL:.115,OFF:.27,END:.38}; // giây: tơ tới bao, giật, buông, tan hết
function wvHit(q){
  const c=q.c,K=c.K,w=surface(c.ang,c.y);q.hit=true;if(ko.on||bag.move)return; // bao đã nổ thì thôi
  if(K.pull)c.power*=clamp(1.15-bag.pos[2]*1.5,.2,1); // bao đang ở sát mình rồi thì kéo nhẹ lại
  const f=norm(K.push(q.s)),seed=rnd(1,9),v=.75+.25*c.power;hurtBag(K.mark,c.kind==='wire'?c.ang*.4:c.ang,c.y,seed,K.puff?WV_PUFF[c.kind].r*v*(K.mark==='burn'?.82:1):.4,c.power,q.s);
  onHit(w,f,impact(c,w,f,q.s),c,{pose:{pos:w}});if(K.puff)WV.puffs.push({k:c.kind,a:c.ang,y:c.y,t:0,seed,v});
}
/* Tơ vàng: năm sợi buộc vào năm đầu ngón, quấn ba vòng quanh bao. Là dải mỏng trong cảnh, vẽ sau bao và trước tay, nên ngón tay che đúng phần dây nằm sau nó */
function wvTips(h){const n=wvSign(h),N=wvHand(n).N,M=wvFist(h,h.pose.pos,WV_GRIP[n]||0);return[0,1,2,3,4].map(i=>wvAt(M,[0,1,2].map(j=>N.p[i*3+j]+N.d[i*3+j]*.022)))} // chóp ngón trỏ, giữa, áp út, út, cái theo thế tay đang hiện
const wvRope=program(`#version 300 es
in vec3 aP; uniform vec2 uRes; out float vS; void main(){vS=aP.z;gl_Position=vec4(aP.xy/uRes*2.-1.,0,1);}`,`#version 300 es
precision highp float; in float vS; out vec4 o; uniform vec3 uC[3];
void main(){float d=abs(vS),w=fwidth(vS)*1.2;vec3 c=mix(uC[1],uC[0],smoothstep(.56-w,.56+w,d));c=mix(vec3(1.,.97,.84),c,smoothstep(.22-w,.22+w,d));float a=1.-smoothstep(1.-w*1.5,1.,d);o=vec4(c*a,a);}`);
const wvRopeVao=gl.createVertexArray(),wvRopeBuf=gl.createBuffer();
gl.bindVertexArray(wvRopeVao);gl.bindBuffer(gl.ARRAY_BUFFER,wvRopeBuf);gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,3,gl.FLOAT,false,0,0);gl.bindVertexArray(null);
function wvStrand(pts,k,a0=.25){ // pts: các điểm trong thế giới; k: độ dày; a0: đầu dây to bao nhiêu so với thân. Phần gần mắt dày hơn một chút
  const s=glc.width/view.W,n=pts.length,q=pts.map(p=>{const a=project(p);return[a[0]*s,(view.H-a[1])*s,4*k*s*lerp(1,pxPerUnit(p[2])/pxPerUnit(BR),.35)]}),v=[];if(n<2)return;
  q.forEach((a,i)=>{const b=q[Math.max(0,i-1)],c=q[Math.min(n-1,i+1)],x=c[0]-b[0],y=c[1]-b[1],l=Math.hypot(x,y)||1,w=a[2]*Math.min(1,a0+i*.75,.25+(n-1-i)*.75);v.push(a[0]-y/l*w,a[1]+x/l*w,1,a[0]+y/l*w,a[1]-x/l*w,-1)});
  gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(v),gl.DYNAMIC_DRAW);gl.drawArrays(gl.TRIANGLE_STRIP,0,n*2);
}
function wvWires(q){
  const t=q.t,W=WV_WIRE,out=clamp((t-W.OFF)/(W.END-W.OFF),0,1),ext=clamp(t/W.ON,0,1),ten=ease(t,W.ON,W.PULL),wrap=ease(t,W.ON*.8,W.PULL),k=pxPerUnit(BR)/150*(1-out),c=q.c;if(k<=.02)return;
  if(q.h.cmd===c&&stance.id==='weaving')q.tips=wvTips(q.h);
  if(!q.tips)return;const ring=(r,g)=>surface(g+c.ang*.4,c.y+(r-1)*.21+.07*Math.sin(g*1.6+r*2));
  gl.useProgram(wvRope.p);gl.uniform2f(wvRope.u.uRes,glc.width,glc.height);gl.uniform3fv(wvRope.u.uC,WV_EL.wire.flat());gl.bindVertexArray(wvRopeVao);gl.bindBuffer(gl.ARRAY_BUFFER,wvRopeBuf);
  if(wrap>0&&!ko.on)for(let r=0;r<3;r++)wvStrand(Array.from({length:23},(_,j)=>ring(r,(j/22-.5)*3*wrap*(1-out))),k);
  q.tips.forEach((a,i)=>{const b=ring([1,2,2,1,0][i],q.s*[.55,1.05,.55,1.15,1.00][i]),j0=Math.round(out*20),l=[]; // buộc vào ba vòng quấn ở phía bên tay kéo, xếp theo độ cao đầu ngón để các sợi không bắt chéo
    for(let j=j0;j<=20;j++){const u=j/20*ext,m=Math.sin(u*Math.PI)*(1-ten),z=mix3(a,b,u);l.push([z[0]+m*.045*Math.sin(u*5+i*2+t*30),z[1]+m*(.06*Math.cos(u*4+i*1.7)+.03*(i-2)),z[2]])}wvStrand(l,k,out>0?.25:1)});
}
const wvPan=s=>s*.4;
const wvLoud=(refined,first,fn)=>{const g=ac.createGain(),c=cue;g.gain.value=isFirst()?first:refined;g.connect(bus());cue=g;fn();cue=c}; // tiếng trúng to ngang tiếng đấm của bộ âm thanh đang chọn
addStance({id:'weaving',name:'Spirit Weaving',icon:'M8.7 20.5c-2.3-1.2-3.7-3.4-3.7-6v-2.2a1.5 1.5 0 0 1 3 0M8 13V4.5a1.5 1.5 0 0 1 3 0V11M11 11V3.5a1.5 1.5 0 0 1 3 0V12M14 12.5a1.5 1.5 0 0 1 3 0v2.5c0 2.3-1 4.3-2.8 5.5M19.5 3v4M17.5 5h4',
  kinds:{
    wind:{mark:'slash',often:true,a:.42,sign:['seal','seal','seal'],tip:[.03,.0,.38],out:.125,back:.20,fly:.095,V:2.7,ang:.14,y:.36,tone:1.1,puff:true,tint:[.45,1,.72],dot:'#c9ffe2',fill:['#fff','#8dffc4','#2fe08f'],
      glyph:'M3 9h11a3 3 0 1 0-3-3M3 14h14.5a3 3 0 1 1-3 3M3 19h6',
      cast:wvCast((s,hh,hw,i)=>({pos:add(i.pos,[-s*.03,.17,.10]),f:[-s*.10,.98,.14],u:[s*.25,-.10,.96]}),(s,hh)=>({pos:[s*.25,-.34*hh,2.44],f:[-s*.14,.52,-.84],u:[s*.20,.80,.50]})),
      push:s=>[-s*.18,.12,-.96],release:wvRelease,
      go(h){if(live())burst('bandpass',800,2600,1.8,.20,.05,.05,wvPan(h.s))},off(s){burst('bandpass',5200,1300,1.4,.52,.004,.11,wvPan(s));burst('highpass',4200,7000,.8,.16,.01,.08,wvPan(s))},
      hit(p,pan){wvLoud(2.6,1.9,()=>{burst('highpass',3600,1500,.9,.95,.001,.06,pan);burst('bandpass',2100,520,1.1,.95,.002,.11,pan);tone('sine',210,64,.002,.55,.13)})}},
    water:{mark:'blade',twist:1.15,a:.45,sign:['blade','blade','blade'],tip:[.02,-.03,.36],out:.20,back:.28,fly:.12,V:4.7,ang:.40,y:.16,tone:.86,puff:true,rage:1.15,tint:[.40,.82,1],dot:'#bfeaff',fill:['#fff','#7fdcff','#2f9bff'],
      glyph:'M12 3.5c3.6 4.2 6.2 7.2 6.2 10.5a6.2 6.2 0 0 1-12.4 0c0-3.3 2.6-6.3 6.2-10.5zM9.3 14.5a2.8 2.8 0 0 0 2.7 2.7',
      cast:wvCast((s,hh,hw)=>({pos:[s*Math.min(.82,hw*.92),-.36*hh,2.74],f:[s*.50,.55,-.66],u:[s*.10,.75,.62]}),(s,hh)=>({pos:[-s*.02,-.44*hh,2.46],f:[-s*.80,.30,-.52],u:[0,.90,.42]})),
      push:s=>[-s*.80,.05,-.56],release:wvRelease,recoil:s=>[-s*.16,-.02,.02],
      go(h){if(live()){burst('bandpass',420,1500,1.2,.42,.12,.07,wvPan(h.s));tone('sine',330,620,.06,.07,.08)}},off(s){burst('lowpass',900,3000,.8,.62,.05,.10,wvPan(s))},
      hit(p,pan){wvLoud(1.8,.85,()=>{burst('lowpass',4200,320,.8,1.25,.003,.26,pan);burst('bandpass',1500,480,1.8,.85,.012,.24,pan);tone('sine',150,48,.003,.75,.20);for(let i=0;i<3;i++)burst('bandpass',rnd(900,1700),rnd(1900,2900),7,.40,.004,.05,pan,.07+i*.045)})}},
    fire:{mark:'burn',a:.62,sign:['claw','claw','claw'],tip:[.02,-.17,.12],out:.32,back:.32,fly:.13,V:6.8,ang:.08,y:-.04,tone:.72,puff:true,rage:1.7,tint:[1,.55,.12],dot:'#ffd27a',fill:['#fff','#ffcf3f','#ff5a1f'],
      glyph:'M12 21c-4 0-6.5-2.6-6.5-6 0-3.6 3.2-5.2 3.3-9.5 2.6 1.2 3.7 3.3 3.6 5.3 1-.5 1.6-1.5 1.7-2.8 2.5 1.7 4.4 4.1 4.4 7 0 3.4-2.5 6-6.5 6z',
      cast:wvCast((s,hh,hw)=>({pos:[s*Math.min(.36,hw*.52),-.66*hh,2.90],f:[-s*.42,.46,-.78],u:[s*.10,-.86,-.50]}),(s,hh)=>({pos:[s*.18,-.34*hh,2.30],f:[-s*.10,.93,-.34],u:[s*.05,.30,.95]})),
      push:s=>[-s*.08,.58,-.80],release:wvRelease,recoil:s=>[s*.06,.04,.24],
      go(h){if(live()){burst('lowpass',240,1700,.9,.75,.20,.10,wvPan(h.s));tone('sawtooth',62,170,.22,.10,.08);for(let i=0;i<4;i++)burst('highpass',rnd(2400,4600),2000,1.2,.16,.001,.03,wvPan(h.s),.04+i*.055)}},off(s){burst('bandpass',500,2400,.9,.85,.02,.14,wvPan(s))},
      hit(p,pan){wvLoud(.85,.5,()=>{tone('sine',150,30,.003,1.25,.48);burst('lowpass',5200,150,.7,1.6,.002,.46,pan);burst('bandpass',950,220,.9,1.0,.004,.34,pan);for(let i=0;i<4;i++)burst('highpass',rnd(2400,4200),1900,1,.26,.001,.04,rnd(-.5,.5),.06+i*.05)})}},
    wire:{mark:'coil',pull:true,a:.50,sign:['strum','strum',h=>h.t<.25?['strum','grip1','grip2','grip3','fist'][Math.round(4*ease(h.t,.06,.135))]:['fist','open1','open2','relax'][Math.round(3*ease(h.t,.25,.33))]],tip:[.0,-.02,.30],out:.15,back:.38,V:6.2,ang:.10,y:-.30,tone:.8,rage:1.3,tint:[1,.80,.22],dot:'#ffe9a0',fill:['#fff','#ffe15a','#ffb01a'],
      glyph:'M4 20 11.5 3.5M4 20 18 6M4 20l16.5-7.5M9.5 7.9c3.2.7 5.9 3.4 6.6 6.6',
      cast:wvCast((s,hh,hw,i)=>({pos:add(i.pos,[s*.08,.12,.16]),f:[s*.16,.97,.10],u:[s*.20,-.10,.96]}),(s,hh)=>({pos:[s*.27,-.32*hh,2.38],f:[-s*.12,.62,-.78],u:[s*.14,.76,.62]})),
      push:s=>[s*.22,.06,.95],release:wvRelease,recoil:s=>[s*.07,-.02,.58], // nắm chặt rồi giật về phía mình
      go(h){if(live())burst('bandpass',1200,3200,2.4,.20,.08,.05,wvPan(h.s))},off(s){for(let i=0;i<3;i++)burst('bandpass',rnd(4200,6400),rnd(2400,3400),9,.50,.002,.06,wvPan(s),i*.016);tone('triangle',1500,2900,.05,.14,.05)},
      hit(p,pan){wvLoud(1.9,.85,()=>{tone('triangle',740,700,.002,.34,.26);tone('triangle',1112,1060,.002,.20,.20);burst('bandpass',2600,700,3,.90,.002,.10,pan);tone('sine',170,58,.003,.85,.18);burst('lowpass',1400,240,.8,.85,.003,.14,pan)})}}
  },
  moves:{jab:['wind','Wind'],cross:['wind','Wind'],hookL:['water','Water'],hookR:['water','Water'],upL:['fire','Fire'],upR:['fire','Fire'],bodyL:['wire','Wire'],bodyR:['wire','Wire']},
  aim:(ang,y)=>Math.abs(ang)>.85?{kind:'water',ang:Math.sign(ang)*.95}:{kind:y>.62?'fire':y<-.45?'wire':'wind',ang},
  lead:['wind','wind','water','water','wind','wind','water','water','wind','wind'],
  idle(h,t){ // tay phải đưa lên trước, tay trái thấp và gần mình hơn, mỗi tay thở một nhịp
    const d=2.25,hh=view.tan*d,hw=hh*view.aR,s=h.s,r=s>0,b=Math.sin(t*1.5+h.i*1.9),c=Math.cos(t*1.05+h.i*2.3),k=Math.sin(t*.7+h.i*3.1);
    return{pos:[s*Math.min(r?.45:.50,hw*(r?.62:.68))+k*.006,(r?-.54:-.68)*hh+b*.015,5-d+(r?-.08:.08)+c*.012],
      f:norm([-s*(r?.20:.28)+.02*k,(r?.86:.76)+.02*c,-.50+.03*b]),u:norm([s*(r?.62:.54)+.03*k,.40,.68])};
  },
  fist(o,h,at){drawHand(o,wvHand('fist'),wvFist(h,at),5)},
  draw(o,h,ball){ // bend: cổ tay gập nhẹ, cẳng tay đi chéo ra ngoài; nắm đấm thì cổ tay thẳng
    const n=wvSign(h),fist=n==='fist',f=h.pose.f,g=gloveScale(h.pose.pos[2]),grip=WV_GRIP[n]||0,p=add(h.pose.pos,mul(f,.13*g*grip)),w=sub(p,mul(f,.245*g)),bend=h.bend=lerp(h.bend??1,1-grip,.3),el=add(w,mix3(add(mul(f,-.56),[h.s*.05,-.12,.08]),[h.s*.24,-.52,.30],bend*.6)),sh=[h.s*.66,-1.80,3.75],ar=.095*g;
    const c=h.cmd,cast=h.phase==='out'&&c.K.cast?clamp(h.t/(c.K.out/c.speed),0,1):0,kick=h.phase==='back'&&c.K.cast?Math.exp(-h.t*11):0,own=!fin.cur; // đang diễn finisher thì ánh sáng do finisher quyết
    if(own){const el=cast?c.kind:h.el||(h.s<0?'wind':'water'),q=wvAt(gloveMat(h),cast||kick?c.K.tip:[0,-.06,.30]);gl.uniform4f(o.uGlow,q[0],q[1],q[2]-.05,.05+.09*game.rage/100+.75*Math.max(cast,kick));gl.uniform3fv(o.uGlowC,WV_EL[el][1])}
    gl.uniform1i(o.uKind,1);armTube(o,w,el,ar);ball(el,ar*1.01);armTube(o,el,sh,ar);
    const orb=()=>{wvBegin();wvQuad(6,c.kind,wvTip(h),c.kind==='fire'?.26:.15,[0,1],[1.7,1.7,1.7],ease(cast,0,.6),h.s+2);wvEnd();gl.useProgram(objP.p)},on=cast>.08&&cast<1,back=c&&c.kind==='fire'&&gloveMat(h)[6]>.1; // lửa nằm trong lòng bàn tay: úp tay ra trước thì tay che lửa
    if(on&&back)orb();
    if(fist)this.fist(o,h);else drawHand(o,wvHand(n),wvFist(h,h.pose.pos,grip),5);
    if(h.smear){gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);h.smear.pts.forEach((q,i)=>{gl.uniform1f(o.uAlpha,h.smear.a*(.42-.07*i));this.fist(o,h,q)});gl.disable(gl.BLEND);gl.uniform1f(o.uAlpha,1)}
    const w0=WV.spells.find(q=>q.k==='wire'&&q.h===h&&q.c===c&&q.t<WV_WIRE.OFF);if(w0){gl.uniform1i(o.uKind,6);for(const p of wvTips(h))ball(p,.017*g)} // nút tơ ở từng đầu ngón
    if(own)gl.uniform4f(o.uGlow,0,0,0,0);
    if(on&&!back)orb();
  },
  busy:()=>WV.spells.length>0||WV.puffs.length>0,
  step(dt,raw){
    for(const q of WV.spells){q.t+=dt;const at=q.k==='wire'?WV_WIRE.PULL:q.T;if(!q.hit&&q.t>=at)wvHit(q)}
    WV.spells=WV.spells.filter(q=>q.k==='wire'?q.t<WV_WIRE.END:!q.hit);
    for(const p of WV.puffs)p.t+=fin.cur?raw*1.5:dt;WV.puffs=WV.puffs.filter(p=>p.t<WV_PUFF[p.k].life); // vào cảnh diễn thì game chạy chậm, cho tan nhanh kẻo vướng hình
  },
  drawFx(){
    wvBegin();for(const q of WV.spells)if(q.k==='wire')wvWires(q);wvBegin();
    for(const p of WV.puffs){const P=WV_PUFF[p.k];wvQuad(P.k,p.k,surface(p.a,p.y),P.r*p.v,[1,0],[1.5,1.5,1.5],p.t/P.life,p.seed)}
    for(const q of WV.spells){if(q.k==='wire')continue;
      const e=clamp(q.t/q.T,0,1),b=surface(q.c.ang,q.c.y),at=k=>mix3(q.a,b,k),A=project(at(Math.max(0,e-.15))),B=project(at(Math.min(1,e+.05))),d=[B[0]-A[0],A[1]-B[1]],n=Math.hypot(d[0],d[1]);let ax=n<1?[0,1]:[d[0]/n,d[1]/n];
      if(q.k==='water'){const m=[ax[0]*.35-q.s*.28,1],l=Math.hypot(...m);ax=[m[0]/l,m[1]/l]} // lưỡi nước nằm gần ngang, hơi nghiêng theo tay quạt
      q.k==='wind'?wvQuad(0,'wind',at(e),.20,ax,[3.5,.8,1.3],e,q.seed):q.k==='water'?wvQuad(1,'water',at(e),.27,ax,[2.2,.8,2.5],e,q.seed):wvQuad(2,'fire',at(e),.24,ax,[3.6,1.9,2.1],e,q.seed)}
    wvEnd();
  },
  warm(){for(const k of['wind','water','fire'])WV.puffs.push({k,a:0,y:0,t:.1,seed:1,v:1});hurtBag('slash',0,0,1,.1,.1,1);if(stance===this)wvHand('relax')},
  cool(){WV.puffs=[];hurtClear()}
});
const WV_PUFF={wind:{k:5,r:.52,life:.20},water:{k:4,r:.62,life:.30},fire:{k:3,r:.74,life:.42}}; // chỗ trúng: hình nào, to cỡ nào, bao lâu

