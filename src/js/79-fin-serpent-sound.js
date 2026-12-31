/* ───── Tiếng của Aqua Serpent ─────
   Sáu đoạn dựng sẵn lúc rảnh, mỗi đoạn hai kênh trái phải, nối đuôi nhau theo đúng các mốc của AQ: seals (kết ấn, chạy song song với hình từ giây 0), gather (hút nước, tụ thành rồng, lao xuống hồ), rise (rồng lớn trồi lên, gầm, quật thân), pass (bay về phía mình, ào qua trên đầu rồi khuất ra sau lưng), rush (từ sau lưng phóng tới), hit (đâm trúng, nổ, nước rơi rồi lặng).
   Tiếng của từng ấn lấy giờ thẳng từ AQ.at và AQ.mv nên khớp từng cử động. Chỉ có tiếng động, không nhạc */
const AQ_SND={GAIN:{seals:.88,gather:.88,rise:1.08,pass:1.05,rush:1.12,hit:1.42},HALL:{seals:.16,gather:.16,rise:.24,pass:.20,rush:.10,hit:.30},LOUD:{seals:.085,gather:.17,rise:.27,pass:.24,rush:.28,hit:.50},WIN:{seals:[.62,1],gather:[.35,.85],rise:[0,.9],pass:[.15,.7],rush:[.2,.95],hit:[0,.16]},same:{},
  get LEN(){return this.L||(this.L={seals:AQ.PART+.40,gather:AQ.RISE-AQ.PART+.16,rise:AQ.GO-AQ.RISE+.22,pass:AQ.RUSH-AQ.GO+.12,rush:AQ.HIT-AQ.RUSH+.02,hit:AQ.OUT-AQ.HIT+.10})}};
const aqSame=(k,f)=>AQ_SND.same[k]||(AQ_SND.same[k]=f()); // phần trầm phải giống hệt ở hai tai thì mới chắc
const aqSide=(c,x)=>c?.5+.5*x:.5-.5*x; // độ to ở tai c khi tiếng nằm ở x (-1 trái, 1 phải)
function aqPlip(o,at,f,v){ // một giọt nước rơi: tiếng "tỏm" trong, cao độ vút lên rất nhanh
  const s=wsLen(at),m=Math.min(o.length-s,wsLen(.11));let p=0;for(let i=0;i<m;i++){const t=i/KIT_SR;p+=2*Math.PI*f*(1+9*t+60*t*t)/KIT_SR;o[s+i]+=Math.sin(p)*v*Math.exp(-t/.018)*Math.min(1,t/.0012)}
}
function aqSplash(o,at,v,big=1){ // một mảng nước đập xuống: bép, toé, rồi bọt
  const n=wsLen(.35+.4*big),z=new Float32Array(n);mixIn(z,wsShape(filt(noiseArr(n),'low',6200,.8,420,.10*big),hump(.002,.035*big)),1.5);mixIn(z,wsShape(filt(noiseArr(n),'band',1500/big**.5,.6,700,.3),(e=>t=>hump(.012,.11*big)(t)*e(t))(flutter(80,.6))),1.7);mixIn(z,wsShape(filt(noiseArr(n),'high',3600,.7),(e=>t=>hump(.02,.09*big)(t)*e(t))(flutter(190,.8))),.45);bubbles(z,26*big|0,()=>.01+.30*big*Math.random()**1.6,330/big**.5,2400,.20);mixIn(o,z,v,at);
}
function aqGrowl(n,T,f0,deep){ // tiếng gầm: chất lỏng bị ép qua cổ họng rất lớn. Xung trầm không đều, méo tiếng, qua ba khoang vang thay đổi theo lúc há miệng
  const x=new Float32Array(n),N=Math.min(n,wsLen(T));let p=0,j=1,k=1;const fl=flutter(26,.55),fl2=flutter(9,.35);
  for(let i=0;i<N;i++){const t=i/KIT_SR,q=t/T,f=f0*(1+.42*Math.sin(Math.PI*Math.min(1,q*1.25))-.30*q)*j;p+=f/KIT_SR;if(p>=1){p-=1;j=rnd(.90,1.10);k=rnd(.55,1)}x[i]=((1-p)**2.2*2-.62)*k+(Math.random()*2-1)*.42*(1-p)}
  const e=t=>{const q=t/T;return q>=1?0:Math.min(1,t/.09)*(1-q**2.6)*(.55+.45*fl(t))*fl2(t)},o=new Float32Array(n),op=t=>Math.sin(Math.PI*clamp(t/T,0,1)**.7);for(let i=0;i<n;i++)x[i]=Math.tanh(x[i]*2.4);
  for(const[a,b,q,g]of[[170,250,2.0,1.7],[420,420,2.6,1.25],[980,900,3.0,.62],[2100,900,1.6,.26]])mixIn(o,filtBy(x,'band',t=>(a+b*op(t))*deep,q),g);mixIn(o,filt(x,'low',150,.9),1.1);mixIn(o,filtBy(noiseArr(n),'band',t=>(500+1500*op(t))*deep,.8),.55);
  for(let i=0;i<n;i++)o[i]=Math.tanh(o[i]*1.5)*e(i/KIT_SR);return o;
}
const AQ_MAKE={ // mỗi yield là một chỗ nghỉ: dựng rải ra nhiều lượt ngắn để hình không giật
  *seals(c,n){
    const o=new Float32Array(n),S=KIT_SR,Q=AQ.at.length,end=AQ.PART+.10,cut=t=>t<end?1:Math.exp(-(t-end)/.07),pw=t=>aqPow(Math.min(t,AQ.PART-.001))/.80; // 0..1 theo từng ấn
    for(let i=0;i<Q;i++){if(i%4===3)yield;const T=AQ.at[i],m=AQ.mv[i],p=i/(Q-1),gap=(AQ.at[i+1]??AQ.PART)-T,key=AQ.SEQ[i].charCodeAt(0)+AQ.SEQ[i].length*7,tone=.88+.26*((key*37%19)/19),side=i%2?.55:-.55,L=i===Q-1;
      const a=wsLen(m+.09),sw=filtBy(noiseArr(a),'band',t=>(850+3100*Math.sin(Math.PI*clamp(t/(m+.05),0,1))**1.5)*tone,1.15),e=t=>{const q=clamp(t/(m+.03),0,1);return Math.sin(Math.PI*q**1.35)**2};yield;mixIn(o,wsShape(sw,e),(.62+.20*p)*aqSide(c,side)*1.5,Math.max(0,T-m)); // hai tay lướt qua không khí
      const cl=wsLen(m+.05);yield;mixIn(o,wsShape(filt(noiseArr(cl),'high',4300,.7),(f=>t=>Math.sin(Math.PI*clamp(t/(m+.02),0,1))*f(t))(flutter(95,.85))),.13*aqSide(c,-side)*1.5,Math.max(0,T-m)); // vải tay áo sột soạt
      for(let k=0,N=m>.075?5:3;k<N;k++)mixIn(o,decay(filt(noiseArr(wsLen(.02)),'band',rnd(2600,4600)*tone,1.6),.0016),(.34+.12*p)*aqSide(c,k%2?.4:-.4),T-m*(.42-.34*k/(N-1))+aqH(i*7+k)*.006*Math.min(1,m/.1)); // từng ngón gập vào chỗ
      mixIn(o,aqSame('tap'+i,()=>{const z=new Float32Array(wsLen(.16)),w=noiseArr(z.length);mixIn(z,decay(filt(w,'high',2100*tone,.8),.0026),1.5);mixIn(z,decay(filt(w,'band',1350*tone,1.1),.0085),1.5);mixIn(z,decay(filt(w,'band',520*tone,1.0),.016),.8);mixIn(z,boom(z.length,190*tone,95,.012,.024),.42);return z}),.80+.30*p+(L?.45:0),T); // khép ấn: chạm gọn, giòn
      if(i>1)mixIn(o,aqSame('sub'+i,()=>boom(wsLen(.42),88,41,.045*Math.min(1,gap/.112),.09*Math.min(1,gap/.112))),.10+.30*p+(L?.35:0),T); // năng lượng đập một nhịp theo mỗi ấn, ấn càng dày thì nhịp càng ngắn cho khỏi dính vào nhau
      if(i>1){const x=(aqH(i*3.1)-.5)*1.5;aqPlip(o,T+Math.min(.055,gap*.5)+.12*gap*aqH(i),760+1100*aqH(i*5.3),(.07+.16*p)*aqSide(c,x)*1.6);if(p>.45&&i%2)aqPlip(o,T+gap*.85,1200+1300*aqH(i*8.7),(.05+.10*p)*aqSide(c,-x)*1.6)}} // giọt nước rơi theo nhịp ấn
    yield;yield;bubbles(o,80,()=>lerp(AQ.at[2],AQ.PART+.05,Math.random()**.55),230,1000,.055); // sủi bọt khe khẽ, càng về sau càng dày
    const hum=new Float32Array(n);let a=0;for(let i=0;i<n;i++){const t=i/S,p=pw(t);a+=2*Math.PI*(43+24*p)/S;hum[i]=(Math.sin(a)+.50*Math.sin(2.004*a+c*.6)+.22*Math.sin(3.01*a+c)+.09*Math.sin(5.02*a))*(.018*ease(t,.3,1)+.165*p**1.35)*(1+.16*Math.sin(t*(20+14*p)))*(1+.45*aqTick(t))*cut(t)}mixIn(o,hum,1); // tiếng ù trầm lớn dần
    const s1=t=>.5+.5*Math.cos(t*(4+5*pw(t))+c*Math.PI);yield;mixIn(o,wsShape(filtBy(noiseArr(n),'band',t=>420+900*pw(t)+500*s1(t),1.3),t=>(.25+.75*s1(t))*.55*clamp((pw(t)-.35)/.65,0,1)**1.8*cut(t)),1.5); // nước bắt đầu xoay quanh tay
    yield;yield;mixIn(o,wsShape(filt(noiseArr(n),'low',130,.8),t=>.9*pw(t)**2*cut(t)),1.3);return o;
  },
  *gather(c,n){
    const o=new Float32Array(n),S=KIT_SR,P=AQ.PART,m=AQ.MASS-P,ey=AQ.EYES-P,dv=AQ.DIVE-P,sk=AQ.SINK-P,g=t=>clamp(t/dv,0,1),off=t=>1-ease(t,dv-.02,sk),f1=flutter(30,.5),f2=flutter(150,.7);let a=0;
    const turn=t=>t*(1.0+.75*t),s1=t=>.5+.5*Math.cos(turn(t)*6.283+c*Math.PI),s2=t=>.5+.5*Math.cos(-turn(t)*4.1+1.3+c*Math.PI);
    yield;yield;mixIn(o,wsShape(filtBy(noiseArr(n),'band',t=>520+1500*g(t),.7),t=>ease(t,0,.30)*(.30+.70*g(t))*f1(t)*off(t)),2.0); // nước ào về từ mọi phía
    yield;yield;mixIn(o,wsShape(filtBy(noiseArr(n),'band',t=>700+1900*g(t)*s1(t)+300*s1(t),1.5),t=>s1(t)**1.8*(.18+.82*g(t))*off(t)),2.1);yield;mixIn(o,wsShape(filtBy(noiseArr(n),'band',t=>1500+2600*g(t)*s2(t),1.9),t=>s2(t)**1.8*(.10+.60*g(t))*off(t)),1.6); // xoắn quanh tay, lượn tai này qua tai kia
    yield;yield;mixIn(o,wsShape(filt(noiseArr(n),'high',3900,.7),t=>f2(t)*(.10+.32*g(t))*off(t)),.8);
    yield;for(let i=0;i<13;i++)aqSplash(o,.02+.52*aqH(i*9.1),(.30+.22*aqH(i))*aqSide(c,i%2?.7:-.7)*1.5,.45+.4*aqH(i*3)); // từng vòi nước bật lên khỏi mặt hồ
    yield;yield;bubbles(o,260,()=>lerp(.05,sk,Math.random()**.8),240,1700,.15);
    yield;yield;mixIn(o,aqSame('deep',()=>{const z=filtBy(noiseArr(n),'low',t=>85+130*g(t),1.1);wsShape(z,t=>(.15+.85*g(t)**1.3)*(1-.35*ease(t,dv,sk)));mixIn(z,boom(wsLen(.8),84,36,.08,.22),.22,m);mixIn(z,boom(wsLen(.9),104,33,.10,.28),.42,ey);return z}),2.6); // ầm ì dưới đáy nước
    const tone=new Float32Array(n);for(let i=0;i<n;i++){const t=i/S,q=g(t),f=62*Math.pow(2,1.55*q**1.5)*(1+.004*Math.sin(t*33));a+=2*Math.PI*f*(c?1.003:.997)/S;tone[i]=(Math.sin(a)+.55*Math.sin(1.5*a+.4)+.40*Math.sin(2.003*a+c)+.16*Math.sin(3.01*a))*(.03+.15*q**1.5)*ease(t,.05,.5)*off(t)*(1+.25*Math.sin(t*(26+18*q)))}mixIn(o,tone,1); // sức mạnh dâng lên
    yield;yield;mixIn(o,aqSame('pup',()=>aqGrowl(wsLen(.75),.55,74,1.25)),.85,ey+.10); // rồng nhỏ há miệng gằn
    yield;yield;mixIn(o,wsShape(filtBy(noiseArr(n),'band',t=>700+2600*Math.exp(-(((t-dv-.10)/.10)**2)),1.1),t=>t<dv-.05?0:Math.sin(Math.PI*clamp((t-dv+.05)/(sk-dv+.10),0,1))**1.4),2.6); // vút xuống hồ
    yield;yield;aqSplash(o,sk,1.5,1.1);yield;mixIn(o,aqSame('sink',()=>boom(wsLen(.6),120,38,.06,.16)),.75,sk);yield;bubbles(o,60,()=>sk+.03+.30*Math.random(),160,700,.32);
    yield;yield;mixIn(o,wsShape(filt(noiseArr(n),'low',95,1.3),t=>t<sk?0:((t-sk)/(n/S-sk))**1.6),4.2);yield;mixIn(o,wsShape(filtBy(noiseArr(n),'band',t=>180+700*clamp((t-sk)/.4,0,1)**2,.9),t=>t<sk?0:((t-sk)/(n/S-sk))**2.2),1.7);return o; // lặng đi rồi đáy hồ rùng rùng dâng lên
  },
  *rise(c,n){
    const o=new Float32Array(n),S=KIT_SR,R=AQ.RISE,ro=AQ.ROAR-R,sl=AQ.SLAM-R,re=AQ.REAR-R,go=AQ.GO-R,f1=flutter(24,.45),f2=flutter(170,.7),f3=flutter(13,.5),duck=t=>1-.45*ease(t,ro-.05,ro+.12)*(1-ease(t,ro+.60,ro+.85)),out=t=>1-ease(t,go-.03,go+.10);
    yield;yield;mixIn(o,aqSame('erupt',()=>{const z=new Float32Array(n),w=noiseArr(n);mixIn(z,boom(n,130,33,.09,.42),1.9);mixIn(z,boom(n,70,27,.22,.70),.9);mixIn(z,decay(filt(w,'low',1500,.7),.05),1.8);mixIn(z,pitch(PACK.b,.52),1.0);for(let i=0;i<n;i++)z[i]=Math.tanh(z[i]*.8)*1.2;return z}),1); // mặt hồ vỡ tung
    yield;yield;mixIn(o,wsShape(filt(noiseArr(n),'low',8800,.8,420,1.5),t=>hump(.035,.42)(t)*f1(t)),3.4);yield;mixIn(o,wsShape(filt(noiseArr(n),'band',950,.6,520,1.4),t=>hump(.09,.60)(t)*f3(t)),2.8);
    yield;yield;mixIn(o,wsShape(filt(noiseArr(n),'band',1250,.55),t=>ease(t,.12,.6)*(.34+.10*Math.sin(t*3.1+c*2))*f1(t)*duck(t)*out(t)),2.0);yield;mixIn(o,wsShape(filt(noiseArr(n),'high',3300,.7),t=>ease(t,.05,.4)*.42*f2(t)*duck(t)*out(t)),1.0); // thác đổ liên tục từ thân rồng
    const w=t=>.5+.5*Math.cos(t*4.4+c*Math.PI);yield;mixIn(o,wsShape(filtBy(noiseArr(n),'band',t=>170+520*w(t),1.0),t=>ease(t,.1,.5)*(.25+.75*w(t)**1.6)*out(t)),2.6); // thân khổng lồ cuộn qua
    yield;yield;bubbles(o,320,()=>.05+(go-.05)*Math.random(),190,1700,.17);for(let i=0;i<16;i++)aqSplash(o,.30+(go-.55)*aqH(i*4.7+1),(.20+.28*aqH(i*2.9))*aqSide(c,aqH(i*6.1)*2-1)*1.5,.5+.6*aqH(i*8.3)); // từng mảng nước rơi xuống hồ
    yield;yield;mixIn(o,aqSame('roar',()=>aqGrowl(wsLen(1.35),1.18,47,.80)),2.0,ro-.04);yield;mixIn(o,aqSame('roar2',()=>aqGrowl(wsLen(1.35),1.10,70.5,1.06)),1.1,ro-.025);yield;mixIn(o,wsShape(filtBy(noiseArr(n),'band',t=>600+1500*Math.sin(Math.PI*clamp((t-ro)/.9,0,1)),1.2),t=>t<ro?0:Math.sin(Math.PI*clamp((t-ro)/.95,0,1))**.8*f1(t)),2.4); // gầm: tiếng cổ họng lẫn nước phun
    yield;yield;aqSplash(o,sl,2.3,1.6);yield;aqSplash(o,sl+.07+c*.02,1.1,1.2);yield;mixIn(o,aqSame('slam',()=>{const z=new Float32Array(wsLen(.75));mixIn(z,boom(z.length,125,29,.075,.34),2.2);mixIn(z,boom(z.length,58,25,.2,.4),.9);mixIn(z,decay(filt(noiseArr(z.length),'low',900,.7),.035),2);for(let i=0;i<z.length;i++)z[i]=Math.tanh(z[i]*.9)*1.35*Math.min(1,(z.length-i)/2000);return z}),1.35,sl); // cú quật: bass nện sâu
    yield;yield;mixIn(o,wsShape(filtBy(noiseArr(n),'band',t=>260+2100*clamp((t-re)/(go-re),0,1)**2,1.2),t=>t<re?0:clamp((t-re)/(go-re),0,1)**1.8*(t<go?1:Math.exp(-(t-go)/.02))),2.8);return o; // ngửa đầu, hút hơi lấy đà
  },
  *pass(c,n){ // rồng bay về phía mình: tiếng dồn tới, cả dòng nước ào qua trên đầu, rồi đục và xa dần ở sau lưng; lặng một nhịp, sau lưng bắt đầu rung lên
    const o=new Float32Array(n),P=AQ.PASS-AQ.GO,G=AQ.GONEBY-AQ.GO,E=AQ.RUSH-AQ.GO,f1=flutter(26,.45),f2=flutter(170,.7),f3=flutter(15,.4),come=t=>clamp(t/P,0,1)**2.2,over=t=>ease(t,P-.12,P+.04)*(1-ease(t,G-.22,G+.10)),lv=t=>t<P?.10+.90*come(t):1-.93*ease(t,P+.25,G+.12),side=t=>aqSide(c,.25*Math.sin(t*5)),swell=t=>t<G-.05?0:clamp((t-G+.05)/(E-G+.10),0,1)**1.7;
    mixIn(o,wsShape(filtBy(noiseArr(n),'band',t=>t<P?380+2700*come(t):420+2660*Math.exp(-(t-P)/.20),.85),t=>lv(t)*side(t)*f1(t)*1.5),4.6);yield;mixIn(o,wsShape(filtBy(noiseArr(n),'high',t=>t<P?4200:4200+2500*ease(t,P,G),.7),t=>over(t)*f2(t)*side(t)),1.5); // gió nước
    yield;mixIn(o,wsShape(filt(noiseArr(n),'band',1050,.55,480,G),t=>over(t)*f3(t)),3.2);yield;mixIn(o,aqSame('belly',()=>wsShape(filtBy(noiseArr(n),'low',t=>110+230*over(t),1.0),t=>(.25*come(t)+over(t))*f3(t))),4.2); // thân nước khổng lồ trườn qua ngay trên đầu
    yield;mixIn(o,aqSame('call',()=>aqGrowl(wsLen(.95),.80,56,.90)),1.9,.02);bubbles(o,150,()=>P-.05+(G-P+.1)*Math.random(),260,2100,.20);for(let i=0;i<7;i++)aqSplash(o,P+.02+.55*aqH(i*3.9),.42*aqSide(c,aqH(i*5.7)*2-1)*1.5,.5+.4*aqH(i));
    yield;mixIn(o,aqSame('behind',()=>{const z=filtBy(noiseArr(n),'low',t=>70+150*swell(t),1.3);let p=0;for(let i=0;i<n;i++){const t=i/KIT_SR,w=swell(t);p+=2*Math.PI*(36+26*w)/KIT_SR;z[i]=z[i]*5.0*w+.42*Math.sin(p)*w*(1+.3*Math.sin(t*41))}return z}),1);mixIn(o,wsShape(filtBy(noiseArr(n),'band',t=>160+620*swell(t),1.0),t=>swell(t)**1.5),2.4);return o; // sau lưng dâng lên
  },
  *rush(c,n){ // từ sau lưng phóng tới: đục và trầm lúc còn ở sau, vượt qua mình thì to và sáng nhất, rồi dồn hết về phía bao trước mặt
    const o=new Float32Array(n),T=AQ.HIT-AQ.RUSH,N=48,tb=Array.from({length:N+1},(_,i)=>{const q=aqSerpent(AQ.RUSH+T*Math.min(.999,i/N)),p=sub(add(q.way?q.way(q.s):adOn(q.s),[0,0,0]),view.cam),d=len(p);return{near:Math.max(1/(1+(d/2.6)**2),i/N>(AQ.BY-AQ.RUSH)/(AQ.HIT-AQ.RUSH)?.62:0),pan:clamp(p[0]/Math.max(d,.6)*1.3,-.9,.9),back:p[2]>0?1:0}}),at=(t,k)=>{const x=clamp(t/T,0,1)*N,i=Math.min(N-1,x|0);return lerp(tb[i][k],tb[i+1][k],x-i)},near=t=>at(t,'near'),side=t=>aqSide(c,at(t,'pan')),dull=t=>1-.55*at(t,'back');
    const u=t=>Math.min(1,t/.05)*(t>T-.022?Math.max(0,(T-t)/.022):1),pr=t=>.35+.65*(t/T)**1.5,f1=flutter(38,.45),f2=flutter(19,.4); // nín một nhịp cực ngắn ngay trước cú đâm
    yield;yield;mixIn(o,wsShape(filtBy(noiseArr(n),'band',t=>(420+3600*near(t))*dull(t)+900*(t/T)**3,.8),t=>u(t)*(.25+.95*near(t)+.45*(t/T)**3)*side(t)*f1(t)),6.2);yield;mixIn(o,wsShape(filtBy(noiseArr(n),'high',t=>2600+1500*(1-near(t)),.7),t=>u(t)*near(t)*side(t)*dull(t)),2.6);
    yield;yield;mixIn(o,aqSame('gale',()=>wsShape(filtBy(noiseArr(n),'low',t=>120+520*near(t),1.0),t=>u(t)*pr(t)*(.4+near(t))*f2(t))),4.6);yield;mixIn(o,aqSame('snarl',()=>aqGrowl(n,T+.02,64,.95)),2.4);yield;mixIn(o,wsShape(filtBy(noiseArr(n),'band',t=>300+3300*(t/T)**2.4,1.6),t=>u(t)*(t/T)**2.2),3.2); // gió bị nén, rít dồn lên tới lúc đâm
    yield;yield;bubbles(o,90,()=>T*Math.random(),300,2200,.22);return o;
  },
  *hit(c,n){
    const o=new Float32Array(n),S=KIT_SR,B=AQ.BOOM-AQ.HIT,end=n/S,f1=flutter(20,.45),f2=flutter(180,.6),f3=flutter(70,.6);
    yield;yield;mixIn(o,aqSame('crack',()=>{const m=new Float32Array(n),w=noiseArr(n);mixIn(m,filt(osWave(n,.030),'low',2700,.6),1.8);mixIn(m,filt(decay(w,.0042),'high',1500,.7),3.2);mixIn(m,filt(decay(w,.013),'band',2300,.7),1.7);mixIn(m,boom(n,190,40,.05,.24),1.9);mixIn(m,boom(n,88,29,.16,.62),1.15);mixIn(m,boom(n,340,90,.035,.10),1.4);mixIn(m,pitch(PACK.b,.54),1.9);mixIn(m,pitch(PACK.a,.58),1.5);
      for(let i=0;i<n;i++)m[i]=Math.tanh(m[i]*.66)*1.55;return m}),1); // chát, rồi bass nện
    yield;mixIn(o,aqSame('burst',()=>{const m=new Float32Array(n);mixIn(m,filt(osWave(wsLen(.3),.050),'low',1500,.6),1.2);mixIn(m,boom(n,118,27,.10,.80),1.75);mixIn(m,boom(n,60,24,.30,.95),.9);mixIn(m,filt(decay(noiseArr(n),.020),'low',2600,.7),1.8);mixIn(m,boom(n,82,26,.10,.60),.9,.27);for(let i=0;i<n;i++)m[i]=Math.tanh(m[i]*.66)*1.55;return m}),1,B); // nhịp hai: khối nước nổ lớn
    yield;yield;mixIn(o,wsShape(filt(noiseArr(n),'low',9500,.8,380,1.6),t=>Math.min(1,t/.002)*Math.exp(-t/.20)*f1(t)),4.6);yield;mixIn(o,wsShape(filt(noiseArr(n),'band',1000,.6,620,1),t=>hump(.03,.26)(t)*f3(t)),3.0);yield;mixIn(o,wsShape(filt(noiseArr(n),'high',3400,.7),t=>hump(.015,.26)(t)*f2(t)),1.5); // nước vỡ toé rộng
    yield;for(const[k,v,f]of[[.004,.42,2650],[.026,.26,3380],[.071,.16,2980]])mixIn(o,osPing(wsLen(.5),f,OS_STEEL,0,v),1,k+c*.003); // xích đứt
    yield;yield;mixIn(o,wsShape(filtBy(noiseArr(n),'band',t=>500+3000*Math.exp(-(((t-.30)/.11)**2)),.9),t=>Math.exp(-(((t-.31)/.12)**2))*(.7+.3*(c?1:-1)*Math.sin(t*14))),3.4); // màn sương ập qua hai tai
    const g=t=>Math.max(0,t-B);yield;mixIn(o,wsShape(filt(noiseArr(n),'low',7800,.8,260,2.4),t=>t<B?0:Math.min(1,g(t)/.02)*Math.exp(-g(t)/.55)*f1(t)),4.4);yield;mixIn(o,wsShape(filt(noiseArr(n),'band',780,.55,460,2.2),t=>t<B?0:hump(.10,.62)(g(t))*f3(t)),3.4); // cột nước bung lên rồi đổ xuống
    yield;yield;mixIn(o,wsShape(filt(noiseArr(n),'band',1500,.5,900,3),t=>t<B+.15?0:hump(.35,.75)(t-B-.15)*f2(t)*(1-ease(t,end-1.2,end-.35))),1.5);yield;mixIn(o,wsShape(filt(noiseArr(n),'high',3600,.7),t=>t<B?0:hump(.30,.70)(g(t))*f2(t)*(1-ease(t,end-1.2,end-.4))),.55);
    yield;for(let i=0;i<30;i++){const q=aqH(i*3.7+2),at=B+.18+2.2*q**1.5,v=(.95*Math.exp(-(at-B)/.75)+.06)*(.5+.6*aqH(i*5.1));yield;aqSplash(o,at,v*aqSide(c,aqH(i*7.9)*2-1)*1.5,.5+.9*aqH(i*2.3)*Math.exp(-(at-B)/1.4))} // từng mảng nước, mảnh vụn rơi lộp độp, xa dần
    yield;yield;bubbles(o,300,()=>B+.1+(end-B-.9)*Math.random()**1.5,320,2600,.17);for(let i=0;i<34;i++){const q=aqH(i*11.3+4),at=B+.75+(end-B-1.5)*q;aqPlip(o,at,700+1500*aqH(i*4.9),.13*(1-.75*q)*aqSide(c,aqH(i*13.7)*2-1)*1.6)} // giọt rơi lác đác
    yield;yield;mixIn(o,aqSame('under',()=>{const z=filt(noiseArr(n),'low',88,1.1),e=t=>ease(t,.05,.5)*(.30+.70*Math.exp(-t/1.1))*(1-ease(t,end-1.5,end-.10));let p=0;for(let i=0;i<n;i++){const t=i/S;p+=2*Math.PI*(38-3*t/end)/S;z[i]=(z[i]*2.4+.22*Math.sin(p)*(1+.3*Math.sin(t*17)))*e(t)}return z}),1);return o; // ầm ì trầm còn lại, lịm dần vào im lặng
  }
};
function*aqMake(id){ // kênh trái đo độ to rồi kênh phải dùng lại đúng mức đó, để hai tai cân nhau
  const k=id.slice(0,-1),c=+id.slice(-1),n=wsLen(AQ_SND.LEN[k]),o=yield*AQ_MAKE[k](c,n),M=AQ_SND.same;if(!M['g'+k]){const[a,b]=AQ_SND.WIN[k].map(q=>q*n|0);let m=0;for(let i=a;i<b;i++)m+=o[i]*o[i];M['g'+k]=AQ_SND.LOUD[k]/Math.sqrt(m/(b-a))}
  yield;const g=M['g'+k],f=KIT_SR*(k==='hit'?.35:k==='rush'?.004:.10);for(let i=0;i<n;i++)o[i]=Math.tanh(o[i]*g*1.06)*.97*Math.min(1,(n-i)/f);return o;
}
const AQ_GEN={},aqBuild=id=>{const g=AQ_GEN[id]=AQ_GEN[id]||aqMake(id);let r;do r=g.next();while(!r.done);return r.value}; // cần ngay thì dựng nốt phần còn lại trong một lượt
MAKERS.aqua={hit:aqBuild,ears:true};
for(const id of['seals','gather','rise','pass','rush','hit'].flatMap(k=>[k+0,k+1])){const s='aqua:'+id;later('serpent',()=>{ // mỗi lượt làm chừng 10 mili giây rồi nhường cho hình
  if(SND_KIT.raw[s])return;if(sndKept(s)){makeSound(s);return}const t=performance.now(),g=AQ_GEN[id]=AQ_GEN[id]||aqMake(id);
  while(performance.now()-t<10){const r=g.next();if(r.done){SND_KIT.raw[s]=[stash(sndKey(s),r.value)];return}}return true},8)}
const aqCue=(k,at=0)=>{const c=osPlay(k,at,AQ_SND,'aqua:');if(c)AQ.snd.push(c)},aqHush=d=>{for(const c of AQ.snd)c.fade(d);AQ.snd=[]};
