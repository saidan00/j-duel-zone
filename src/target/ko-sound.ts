/* ───── Tiếng chữ K.O dập xuống, kiểu game đối kháng: gió rít dồn tới, rồi cùng một lúc bass đấm thẳng, thép va chan chát và khí nổ tung ra. Ngắn, gọn, không giọng nói, không nhạc ───── */
// @ts-nocheck
import {rnd} from '../core/base.ts';
import {baker} from '../engine/bake.ts';
import {KIT_SR,ac,boom,decay,filt,finish,firstMix,hall,hits,isFirst,laterSounds,live,mixIn,noiseArr,takes} from '../engine/audio.ts';
//@dung ko
export const KO_HIT=.20; // cú dập nằm ở giây thứ mấy trong tiếng, trước đó là gió dồn tới. koEnd() canh cho trùng lúc chữ chạm màn hình
function makeSlam(){
  const S=KIT_SR,n=.95*S|0,H=KO_HIT,o=new Float32Array(n),W=H*S|0,w=noiseArr(W);
  // gió dồn tới: rít cao dần, to dần thật gắt rồi bị cú dập chặt ngang
  const rush=filt(w,'band',420,1.1,5200,H),low=filt(noiseArr(W),'band',180,.8,700,H);for(let i=0;i<W;i++){const u=i/W,g=Math.pow(u,2.6)*Math.min(1,(W-i)/(.006*S));rush[i]*=g;low[i]*=g}mixIn(o,rush,1.9);mixIn(o,low,1.3);
  // bass: tụt cao độ thật nhanh nên nghe như bị nện vào ngực, tắt sớm cho gọn
  const bass=new Float32Array(n);mixIn(bass,boom(n,250,52,.026,.12),1.5);mixIn(bass,boom(n,140,84,.03,.07),.9);for(let i=0;i<n;i++)bass[i]=Math.tanh(bass[i]*1.6);mixIn(o,bass,1.55,H);
  // thép va: nhiều âm riêng lệch nhau như gõ đe, âm cao tắt trước, thêm tiếng chát lúc chạm
  const m=new Float32Array(n);for(const[r,g,t]of[[1,.75,.150],[1.39,.9,.125],[1.93,1,.105],[2.47,.85,.085],[3.18,.8,.068],[3.91,.62,.052],[4.83,.5,.040],[6.07,.36,.030]])for(const d of[.9988,1.0012]){const f=2*Math.PI*1130*r*d/S,p=rnd(0,6),k=1/(t*S);for(let i=0;i<n;i++)m[i]+=.5*g*Math.sin(f*i+p)*Math.exp(-i*k)}
  for(let i=0;i<n;i++)m[i]*=Math.min(1,i/16);mixIn(o,m,.62,H);mixIn(o,filt(decay(noiseArr(n),.009),'high',3000,.8),2.0,H);
  // khí nổ tung: ồn rộng quét từ cao xuống thấp, đầy trong một phần mười giây rồi bị cắt ngang, đúng kiểu máy thùng
  const b=filt(noiseArr(n),'low',7500,.8,420,.24),c=filt(noiseArr(n),'band',760,.6);for(let i=0;i<n;i++){const t=i/S,gate=t<.115?1:Math.exp(-(t-.115)/.030);b[i]*=Math.exp(-t/.075);c[i]*=gate*Math.min(1,t/.002)}mixIn(o,b,2.3,H);mixIn(o,c,2.4,H);
  mixIn(o,decay(filt(noiseArr(n),'band',260,.7),.11),1.0,H+.02); // chút dư âm trầm cho cú dập có sức nặng
  finish(o,1.9,.97);const f=.15*S;for(let i=0;i<n;i++)o[i]*=Math.min(1,(n-i)/f);return o;
}
//@het
baker('ko','toan tieng ko',makeSlam);laterSounds('',['ko:slam'],2);
export function koSlamSound(){
  if(!live())return;const s=ac.createBufferSource(),g=ac.createGain(),first=isFirst();s.buffer=takes('ko:slam')[0];g.gain.value=first?1.08:.84;s.connect(g);g.connect(first?firstMix:hits);
  if(!first){const w=ac.createGain();w.gain.value=.16;g.connect(w);w.connect(hall)}s.start(ac.currentTime+.002);
}
