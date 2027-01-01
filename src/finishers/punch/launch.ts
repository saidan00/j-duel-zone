/* ───── Tiếng bao bị đấm bay của Punch Seriously: khí nén nổ trầm, gió rít ào qua, rồi tiếng cả khối bao vụt qua tai và tụt cao độ khi lao đi xa ─────
   Dựng sẵn thành sóng âm lúc rảnh, chỉ dùng tiếng ồn đã lọc và một nhịp siêu trầm, không có nốt nhạc nào nên không nghe như súng laser. Hai kênh trái phải nối tiếp nhau trong một mảng */
// @ts-nocheck
import {clamp,lerp} from '../../core/base.ts';
import {baker} from '../../engine/bake.ts';
import {KIT_SR,ac,boom,decay,filt,firstMix,hall,hits,isFirst,laterSounds,live,mixIn,noiseArr,takes} from '../../engine/audio.ts';
//@dung phong
export const SPL={LEAD:.09,LEN:1.35}; // tiếng gió dồn tới trước lúc bao văng đi bao lâu; dài bao nhiêu giây
//@het
//@dung gio
export function filtBy(x,type,fAt,q){ // như filt, nhưng tần số đi theo hàm fAt(giây)
  const y=new Float32Array(x.length),k=1/q;let a=0,b=0,a1,a2,a3;
  for(let i=0;i<x.length;i++){
    if(i%32===0){const g=Math.tan(Math.PI*clamp(fAt(i/KIT_SR),20,KIT_SR*.45)/KIT_SR);a1=1/(1+g*(g+k));a2=g*a1;a3=g*a2}
    const v3=x[i]-b,v1=a1*a+a2*v3,v2=b+a2*a+a3*v3;a=2*v1-a;b=2*v2-b;y[i]=type==='low'?v2:type==='band'?v1*k:x[i]-k*v1-v2;
  }return y;
}
export const gust=(n,f)=>{const y=filt(noiseArr(n),'low',f,.6);let m=0;for(const v of y)m+=v*v;m=1/Math.sqrt(m/n);for(let i=0;i<n;i++)y[i]=clamp(y[i]*m*.5,-1,1);return y}; // gió giật: dao động ngẫu nhiên chậm, từ -1 tới 1
const shape=(x,fn)=>{for(let i=0;i<x.length;i++)x[i]*=fn(i/KIT_SR);return x};
//@het
//@dung phong
function spFlyBy(n){ // khối bao lao từ sau lưng vụt qua bên phải rồi mất hút. Tính đường bay thật: tiếng phát ra ở đâu, mất bao lâu tới tai thì cao độ tự dâng lên rồi tụt xuống (hiệu ứng Doppler)
  const S=KIT_SR,C=340,B=17,T0=-.32,m=n+S*.3|0,src=new Float32Array(m),roar=noiseArr(m),low=gust(m,38);
  mixIn(src,filt(roar,'low',4200,.6),.16);for(const[f,q,g]of[[150,3,2.6],[268,4.5,3.1],[455,5,2.8],[790,5,2.0],[1390,4.5,1.2],[2600,3.5,.55]])mixIn(src,filt(filt(noiseArr(m),'band',f,q),'band',f*1.03,q*.6),g); // thân bao rẽ gió hú lên: các dải ồn hẹp, lệch nhau nên nghe ra cao độ tụt mà không thành nốt
  shape(src,t=>1+.38*Math.sin((t+T0)*2*Math.PI*8.5+1.1));for(let i=0;i<m;i++)src[i]*=1+.38*low[i]; // bao lộn vòng nên tiếng gió phập phồng
  const o=[new Float32Array(n),new Float32Array(n)];let z=-52,te=T0,pt=0,pr=0,pp=0,pz=0,ps=0,w=0,first=true,lp=[0,0]; // z: đã qua tai bao xa (mét, coi như bao to cỡ toa tàu nên lướt qua ở khoảng cách B), te: giờ phát ra tiếng
  for(let i=0;i<m;i++){
    const v=te<0?lerp(120,205,1+te/.32):205+100*(1-Math.exp(-te/.16)),r=Math.hypot(z,B),t=te+r/C-B/C+SPL.LEAD; // lao tới tai, rồi vẫn tăng tốc khi bay đi
    if(!first)for(let k=Math.max(0,Math.ceil(pt*S));k<=t*S&&k<n;k++){const u=(k/S-pt)/(t-pt),R=lerp(pr,r,u),j=lerp(ps,w,u),x=lerp(src[j|0],src[(j|0)+1],j%1),g=Math.pow(B/R,1.25)*Math.min(1,k/S/.05);lerpTo(k,x*g,R,lerp(pz,z,u))}
    first=false;pt=t;pr=r;pz=z;ps=w;z+=v/S;te+=1/S;w+=te<0?1:1/(1+.95*te); // càng xa tiếng hú càng chùng xuống
  }
  function lerpTo(k,x,R,zz){const a=1-Math.exp(-2*Math.PI*(500+15000/(1+(R/42)**2))/S),p=.62*B/R*(zz<0?1:.8);for(const c of[0,1]){lp[c]+=(x*(c?1+p:1-p)-lp[c])*a;o[c][k]=lp[c]}} // càng xa tiếng càng đục
  return o;
}
function makeLaunch(){
  const S=KIT_SR,n=SPL.LEN*S|0,A=SPL.LEAD,out=new Float32Array(n*2),fly=spFlyBy(n);
  // khí nén nổ: sóng áp suất hình chữ N như tiếng nổ siêu thanh (bật lên, tụt xuống, bật lại), thân nổ trầm và nhịp siêu trầm, dùng chung cho hai tai
  const blast=new Float32Array(n),N=.034*S|0,nw=new Float32Array(n);for(let i=0;i<N;i++)nw[i]=1-2*i/N;
  mixIn(blast,filt(nw,'low',1900,.6),1.15);const c=noiseArr(n);mixIn(blast,filt(decay(c,.0045),'high',900,.7),.9);mixIn(blast,filt(decay(c,.006),'high',700,.7),.55,.034);
  mixIn(blast,shape(filt(noiseArr(n),'low',3600,.8,95,.42),t=>Math.exp(-t/.17)*Math.min(1,t/.0015)),3.4);
  mixIn(blast,shape(filt(noiseArr(n),'band',74,.9),t=>Math.exp(-t/.30)*Math.min(1,t/.004)),3.2);mixIn(blast,boom(n,88,31,.10,.26),1.15);
  const echo=filt(blast,'low',620,.6);
  for(const s of[0,1]){
    const o=new Float32Array(n);mixIn(o,blast,1,A);mixIn(o,echo,.42,A+(s?.067:.083));mixIn(o,echo,.22,A+(s?.171:.149)); // dội lại từ mặt mây hai bên
    mixIn(o,fly[s],3.0);
    // gió ào qua người: hai tai hai luồng khác nhau, dâng vọt rồi lịm dần, giật từng cơn
    const g1=gust(n,24),g2=gust(n,7),up=t=>clamp(t/A,0,1),e=t=>t<A?.30*Math.pow(up(t),2.2):Math.exp(-(t-A)/.27)*Math.min(1,.30+(t-A)/.030);
    const w=filtBy(noiseArr(n),'band',t=>t<A?300+900*up(t)**2:240+3300*Math.exp(-((t-A-.02)**2)/(t<A+.02?.002:.030))+700*Math.exp(-(t-A)/.30),.95),h=filt(noiseArr(n),'high',4200,.6),b=filtBy(noiseArr(n),'band',t=>120+260*Math.exp(-Math.max(0,t-A)/.25),.8);
    for(let i=0;i<n;i++){const t=i/S,k=(1+.60*g1[i])*(1+.35*g2[i]);w[i]*=e(t)*k*1.55;h[i]*=(t<A?.10*up(t)**3:Math.exp(-(t-A)/.085))*.34*k;b[i]*=(t<A?0:Math.min(1,(t-A)/.10)*Math.exp(-(t-A)/.34))*(1+.5*g1[i])*1.9;out[s*n+i]=o[i]+w[i]+h[i]+b[i]}
  }
  let m=0;const i0=A*S|0,i1=(A+.25)*S|0;for(let i=i0;i<i1;i++)m+=out[i]**2+out[n+i]**2;m=Math.sqrt(m/(i1-i0)/2);for(let i=0;i<out.length;i++)out[i]=Math.tanh(out[i]/m*.66); // chỉnh theo độ to trung bình, để lần dựng nào cũng to như nhau, và ép nhẹ cho dày tiếng
  const f=S*.12;for(let i=0;i<out.length;i++)out[i]*=.98*Math.min(1,(n-i%n)/f);return out;
}
//@het
baker('launch','toan tieng gio phong',makeLaunch);laterSounds('punch',['launch:go'],4);
export function spLaunch(){ // trả về fade() để tắt giữa chừng. Đi thẳng ra đường tiếng đấm, không qua bộ nén, cho khỏi bẹp tiếng nổ
  if(!live())return null;const b=takes('launch:go')[0],first=isFirst(),g=ac.createGain(),w=ac.createGain(),t=ac.currentTime+.003,v=first?1.3:.92;g.gain.value=v;w.gain.value=.20;g.connect(first?firstMix:hits);if(!first){g.connect(w);w.connect(hall)}
  for(const c of[0,1]){const s=ac.createBufferSource(),p=ac.createStereoPanner?ac.createStereoPanner():ac.createGain();s.buffer=b;if(p.pan)p.pan.value=c?.9:-.9;s.connect(p);p.connect(g);s.start(t,c*SPL.LEN,SPL.LEN)}
  return{fade(d=.1){const n=ac.currentTime;g.gain.setValueAtTime(v,n);g.gain.linearRampToValueAtTime(.0001,n+d)}};
}
