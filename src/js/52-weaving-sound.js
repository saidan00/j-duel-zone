/* ───────── Tiếng của bốn phép Spirit Weaving ─────────
   Mỗi phép ba tiếng: 0 kết ấn, 1 phóng đi, 2 trúng bao. Mô phỏng theo cách tiếng thật sinh ra: gió là luồng khí rít qua mép, nước là hàng trăm bọt khí nổi lên rồi vỡ,
   lửa là tiếng gầm phập phồng cộng than nổ lách tách, tơ là dây đàn căng (Karplus-Strong). Dựng sẵn thành sóng âm lúc rảnh, mỗi tiếng vài bản khác nhau cho khỏi lặp */
const wsLen=s=>s*KIT_SR|0;
const wsShape=(x,f)=>{for(let i=0;i<x.length;i++)x[i]*=f(i/KIT_SR);return x};
const hump=(a,d)=>t=>t<a?Math.sin(Math.PI/2*t/a)**2:Math.exp(-(t-a)/d); // vươn lên trong a giây rồi tắt dần theo d
const swell=(a,d)=>t=>t<a?(t/a)**2:Math.exp(-(t-a)/d); // dâng dần, cho lúc kết ấn
const flutter=(hz,k)=>{const v=Array.from({length:64},Math.random);return t=>{const p=t*hz,i=p|0,f=p-i;return 1-k*lerp(v[i%64],v[(i+1)%64],f*f*(3-2*f))}}; // phập phồng ngẫu nhiên hz lần mỗi giây, sâu k
const wsAir=(s,type,f0,f1,q,sweep,...env)=>wsShape(filt(noiseArr(wsLen(s)),type,f0,q,f1,sweep),t=>env.reduce((a,e)=>a*e(t),1));
function bubbles(o,n,at,f0,f1,v){ // mỗi bọt là một tiếng "tỏm" rất ngắn, bọt to thì trầm và ngân lâu, nổi lên thì cao độ nhích lên
  for(let i=0;i<n;i++){const s=wsLen(at()),f=f0*Math.pow(f1/f0,Math.random()),tau=clamp(13/f,.003,.035),up=rnd(2,16),g=v*rnd(.35,1)*Math.pow(f0/f,.35),m=Math.min(o.length-s,wsLen(tau*6));let ph=0;
    for(let j=0;j<m;j++){const t=j/KIT_SR;ph+=2*Math.PI*f*(1+up*t)/KIT_SR;o[s+j]+=Math.sin(ph)*g*Math.exp(-t/tau)*Math.min(1,t/.0008)}}
}
function crackle(o,n,at,v){ // than nổ: phần lớn rất nhỏ, thỉnh thoảng một tiếng to
  for(let i=0;i<n;i++){const s=wsLen(at()),m=Math.min(o.length-s,wsLen(rnd(.0015,.009))),w=2*Math.PI*rnd(900,4600)/KIT_SR,g=v*(.12+.88*Math.random()**4);for(let j=0;j<m;j++)o[s+j]+=((Math.random()*2-1)*.7+Math.sin(j*w)*.5)*Math.exp(-5*j/m)*g}
}
function pluck(s,f,tau,bright,glide){ // dây đàn: tiếng nhiễu chạy vòng trong một đoạn dài bằng một chu kỳ; glide: cao độ thay đổi theo thời gian
  const n=wsLen(s),y=new Float32Array(n),D=KIT_SR/f,g=Math.exp(-1/(f*tau)),x=Math.ceil(D),e=noiseArr(x),dc=e.reduce((a,b)=>a+b)/x;let lp=0; // trừ trung bình, kẻo năng lượng dồn hết vào dải trầm không nghe được
  for(let i=0;i<n;i++){const p=i-D/(glide?glide(i/KIT_SR):1),j=Math.floor(p),v=j<0?0:y[j]+(y[j+1]-y[j])*(p-j);lp+=(v-lp)*bright;y[i]=lp*g+(i<x?e[i]-dc:0)}return filt(y,'high',f*.7,.7);
}
const wsMix=(s,drive,...parts)=>{const o=new Float32Array(wsLen(s));for(const[x,g,at]of parts)typeof x==='function'?x(o):mixIn(o,x,g,at||0);return finish(o,drive,.95)};
const WS_MAKE={
  wind0:()=>wsMix(.26,1.1,[wsAir(.26,'band',650,2700,1.1,.2,swell(.17,.022),flutter(30,.35)),1],[wsAir(.26,'band',1500,3500,16,.2,swell(.17,.02)),2.6]), // hít vào
  wind1:()=>wsMix(.36,1.3,[wsAir(.36,'band',5800,760,1.2,.2,hump(.010,.075),flutter(40,.45)),1.2],[wsAir(.36,'band',4300,1450,13,.18,hump(.014,.06)),2.4],[wsAir(.36,'high',6000,6000,.7,0,hump(.004,.03)),.45]), // vút, có tiếng huýt mảnh của lưỡi gió
  wind2:()=>wsMix(.46,1.6,...[0,.032,.066].map((at,i)=>[wsAir(.14,'band',8400*rnd(.9,1.1),1500,1,.05,hump(.0012,.021)),[2.3,1.9,2.1][i],at]), // ba nhát chém liền nhau, đúng ba vết xước
    [wsAir(.2,'high',2600,2600,.7,0,hump(.002,.045),flutter(420,.92)),1.1,.004],[wsAir(.46,'band',1500,420,.9,.25,hump(.03,.09),flutter(26,.4)),.45],[pitch(PACK.a,1.22),.75],[boom(wsLen(.3),190,80,.02,.045),.35]),
  water0:()=>wsMix(.34,1.1,[wsAir(.3,'band',420,1300,1,.2,swell(.18,.03)),.30],[o=>bubbles(o,20,()=>.22*Math.random()**.7,320,1500,.34),1]), // nước dâng lên ùng ục
  water1:()=>wsMix(.44,1.2,[wsAir(.44,'band',650,2700,.8,.16,hump(.045,.10),flutter(55,.5)),1],[wsAir(.44,'high',4200,4200,.7,0,hump(.06,.08),flutter(160,.8)),.35],[o=>bubbles(o,40,()=>rnd(0,.28),700,3600,.22),1]), // quạt nước
  water2:()=>wsMix(1.05,1.6,[wsAir(.3,'low',7600,560,.8,.10,hump(.001,.034)),1.7],[wsAir(1.05,'band',1700,850,.5,.45,hump(.012,.15),flutter(90,.65)),1.9],[wsAir(1.05,'high',3800,3000,.7,.6,hump(.03,.18),flutter(210,.85)),.50], // bép, toé, rồi nhỏ giọt
    [o=>bubbles(o,130,()=>.012+.55*Math.random()**1.7,360,3000,.30),1],[o=>bubbles(o,24,()=>rnd(.20,.92),1400,4600,.16),1],[boom(wsLen(.5),160,68,.04,.08),.60],[pitch(PACK.b,.92),.50]),
  fire0:()=>wsMix(.5,1.4,[wsAir(.5,'low',230,900,.8,.3,swell(.30,.06),flutter(17,.55)),2.2],[boom(wsLen(.3),120,66,.05,.06),.26,.02],[wsAir(.5,'band',2500,2900,.6,.3,swell(.30,.04),flutter(60,.5)),.22],[o=>crackle(o,34,()=>.36*Math.random()**.6,.8),1]), // phừng lên trong tay
  fire1:()=>wsMix(.56,1.7,[wsAir(.56,'low',2700,280,.8,.35,hump(.018,.13),flutter(24,.5)),1.6],[wsAir(.56,'band',420,1400,.9,.2,hump(.03,.10),flutter(31,.5)),1],[wsAir(.3,'high',3500,3500,.7,0,hump(.008,.045)),.28],[o=>crackle(o,18,()=>rnd(0,.4),.7),1]), // cầu lửa bay
  fire2:()=>wsMix(1.55,2.3,[decay(noiseArr(wsLen(.1)),.004),2],[boom(wsLen(.9),180,50,.06,.17),1.9],[boom(wsLen(.9),96,58,.15,.16),.7],[wsAir(1.5,'low',9000,160,.7,.7,hump(.002,.15)),2.2], // nổ, gầm, rồi than lách tách
    [wsAir(1.55,'band',640,250,.7,1,hump(.05,.30),flutter(19,.6)),3.4],[o=>crackle(o,130,()=>.05+1.2*Math.random()**1.6,2.2),1],[pitch(PACK.b,.74),1.5],[pitch(PACK.a,.72),.9]),
  wire0:()=>wsMix(.34,1.1,...[2093,2349,2794,3136,3729].map((f,i)=>[pluck(.3,f*rnd(.99,1.01),.10,.95),.45+.06*i,i*.026]),[wsAir(.3,'band',3000,5400,28,.2,swell(.15,.03)),2.2]), // năm ngón khảy năm sợi
  wire1:()=>wsMix(.4,1.3,...[0,1,2,3,4].map(i=>[wsAir(.12,'band',2300*rnd(.9,1.1),7600,5,.05,hump(.012,.017)),1.5,i*.012]),[pluck(.36,2637,.11,.9),.55],[wsAir(.3,'band',1000,5200,1.4,.07,hump(.03,.028)),.8]), // năm sợi vụt ra
  wire2:()=>{const T=.035,creak=new Float32Array(wsLen(.16));let ph=0;for(let i=0;i<creak.length;i++){const t=i/KIT_SR;ph+=(70+170*Math.min(1,t/.07))*rnd(.7,1.3)/KIT_SR;if(ph>=1){ph-=1;creak[i]=rnd(.6,1)}} // dây siết da kêu cọt kẹt
    return wsMix(.85,1.8,[wsShape(filt(creak,'band',1100,4),hump(.03,.035)),9],...[[147,.26,1.5],[220.6,.22,1.4],[331.5,.18,1.2],[494,.14,.9]].map(([f,tau,g])=>[pluck(.8,f*rnd(.985,1.015),tau,.62,t=>1+.08*Math.exp(-t/.03)),g,T]), // giật căng: tưng
      [pluck(.6,1661,.15,.9),.45,T],[pluck(.6,2489,.13,.9),.35,T],[wsAir(.1,'band',5400,2100,1.4,.02,hump(.0008,.011)),1.8,T],[pitch(PACK.a,.84),.85,T],[boom(wsLen(.4),140,72,.03,.07),.5,T])}
};
MAKERS.weave={hit:k=>WS_MAKE[k]()};
setTimeout(()=>{KIT_JOBS.push(...Object.keys(WS_MAKE).flatMap(k=>(k.endsWith('2')?[k,k,k]:[k,k]).map(k=>'weave:'+k)));if(!kitBusy)idleKit()},1500);
const WS_GAIN={wind:[.16,.31,.68],water:[.24,.34,.70],fire:[.32,.44,.78],wire:[.18,.30,.74]},wsLast={}; // độ to của ba tiếng
function wvSnd(kind,i,pan=0,p=1){ // p: độ mạnh, chỉ dùng cho tiếng trúng
  if(!live())return;const l=takes('weave:'+kind+i);let n=Math.random()*l.length|0;if(l.length>1&&n===wsLast[kind+i])n=(n+1)%l.length;wsLast[kind+i]=n;
  const first=isFirst(),s=ac.createBufferSource(),g=ac.createGain(),w=ac.createGain(),q=ac.createStereoPanner?ac.createStereoPanner():ac.createGain();s.buffer=l[n];s.playbackRate.value=rnd(.95,1.06)*(p>2?.86:1);
  g.gain.value=WS_GAIN[kind][i]*(i===2?clamp(.72+.26*p,.72,1.5):1)*(first?.6:1);w.gain.value=i===2?.30:.18;if(q.pan)q.pan.value=pan*.6;s.connect(g);g.connect(q);q.connect(first?firstMix:hits);if(!first){g.connect(w);w.connect(room)}s.start();
}

