/* ───── Tiếng chữ K.O dập xuống, kiểu game đối kháng: gió rít dồn tới, rồi cùng một lúc bass đấm thẳng, thép va chan chát và khí nổ tung ra. Ngắn, gọn, không giọng nói, không nhạc ───── */
// @ts-nocheck
import {ac,firstMix,hall,hits,isFirst,laterSounds,live,takes} from '../engine/audio.ts';
export {KO_HIT} from './ko-sound.bake.ts';
laterSounds('',['ko:slam'],2);
export function koSlamSound(){
  if(!live())return;const s=ac.createBufferSource(),g=ac.createGain(),first=isFirst();s.buffer=takes('ko:slam')[0];g.gain.value=first?1.08:.84;s.connect(g);g.connect(first?firstMix:hits);
  if(!first){const w=ac.createGain();w.gain.value=.16;g.connect(w);w.connect(hall)}s.start(ac.currentTime+.002);
}
