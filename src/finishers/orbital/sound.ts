/* ───── Tiếng của Orbital Energy Sphere ─────
   Bốn đoạn dựng sẵn lúc rảnh, mỗi đoạn hai kênh trái phải: charge (tụ lực, chạy song song với hình từ giây 0), hit (chạm bao), fly (bao văng đi), boom (nổ ở xa). Tiếng chính của hit, fly, boom nằm ngay mẫu đầu tiên và được gọi trong đúng khung hình có việc đó, nên không lệch hình.
   Gió xoáy quay theo osTurn(), nhịp siêu trầm đập theo OS.PULSE, tiếng huýt nhỏ dần theo quãng đường osRun() của bao */
// @ts-nocheck
import {EARS,ac,firstMix,hall,hits,isFirst,laterSounds,live,takes} from '../../engine/audio.ts';
export {OS_STEEL,osPing,osWave} from './wave.bake.ts';
import {OS_SND} from './sound.bake.ts';
EARS.orb=k=>[k];
laterSounds('orbital',['charge','hit','fly','boom'].map(k=>'orb:'+k),10);
export function osPlay(k,at=0,K=OS_SND,id='orb:'){ // phát từ giây thứ at của đoạn. K, id: bộ đoạn của đòn khác cũng phát được. Trả về fade() để tắt giữa chừng và lag(): tiếng đang chạy trước hình bao nhiêu giây
  if(!live()||at>=K.LEN[k])return null;const b=[0,1].map(c=>takes(id+k+c)[0]),first=isFirst(),g=ac.createGain(),w=ac.createGain(),t=ac.currentTime+.003,v=K.GAIN[k]*(first?1.35:1);
  g.gain.setValueAtTime(at?.0001:v,t);if(at)g.gain.linearRampToValueAtTime(v,t+.02);w.gain.value=K.HALL[k];g.connect(first?firstMix:hits);if(!first){g.connect(w);w.connect(hall)}
  b.forEach((x,c)=>{const s=ac.createBufferSource(),p=ac.createStereoPanner?ac.createStereoPanner():ac.createGain();s.buffer=x;if(p.pan)p.pan.value=c?.95:-.95;s.connect(p);p.connect(g);s.start(t,at)});
  return{k,lag:f=>ac.currentTime-t+at-f,fade(d=.1){const n=ac.currentTime;g.gain.cancelScheduledValues(n);g.gain.setValueAtTime(v,n);g.gain.linearRampToValueAtTime(.0001,n+d)}};
}
