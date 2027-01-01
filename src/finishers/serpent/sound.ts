/* ───── Tiếng của Aqua Serpent ─────
   Sáu đoạn dựng sẵn lúc rảnh, mỗi đoạn hai kênh trái phải, nối đuôi nhau theo đúng các mốc của AQ: seals (kết ấn, chạy song song với hình từ giây 0), gather (hút nước, tụ thành rồng, lao xuống hồ), rise (rồng lớn trồi lên, gầm, quật thân), pass (bay về phía mình, ào qua trên đầu rồi khuất ra sau lưng), rush (từ sau lưng phóng tới), hit (đâm trúng, nổ, nước rơi rồi lặng).
   Tiếng của từng ấn lấy giờ thẳng từ AQ.at và AQ.mv nên khớp từng cử động. Chỉ có tiếng động, không nhạc */
// @ts-nocheck
import {clamp} from '../../core/base.ts';
import {add,len,sub} from '../../core/math.ts';
import {EARS,laterSounds} from '../../engine/audio.ts';
import {playTake} from '../shared/play.ts';
import {adOn} from './dragon.ts';
import {aqSerpent} from './serpent.ts';
import {AQ} from './timing.bake.ts';
import {AQ_SND} from './sound.bake.ts';

/* Lúc phóng từ sau lưng tới thì đầu rồng ở đâu so với tai: gần cỡ nào, lệch bên nào, còn ở sau hay không. Tính ở đây rồi đưa vào làm tham số, vì đường bay (aqSerpent) tính từ trạng thái game, tệp dựng tiếng không với tới */
function aqRushPath(){const T=AQ.HIT-AQ.RUSH,N=48;return Array.from({length:N+1},(_,i)=>{const q=aqSerpent(AQ.RUSH+T*Math.min(.999,i/N)),p=sub(add(q.way?q.way(q.s):adOn(q.s),[0,0,0]),[0,0,5]),d=len(p);return{near:Math.max(1/(1+(d/2.6)**2),i/N>(AQ.BY-AQ.RUSH)/(AQ.HIT-AQ.RUSH)?.62:0),pan:clamp(p[0]/Math.max(d,.6)*1.3,-.9,.9),back:p[2]>0?1:0}})}
EARS.aqua=k=>k==='rush'?[k,aqRushPath()]:[k];
laterSounds('serpent',['seals','gather','rise','pass','rush','hit'].map(k=>'aqua:'+k),16);
export const aqCue=(k,at=0)=>{const c=playTake(k,at,AQ_SND,'aqua:');if(c)AQ.snd.push(c)},aqHush=d=>{for(const c of AQ.snd)c.fade(d);AQ.snd=[]};
