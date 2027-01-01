/* ───── Tiếng bao bị đấm bay của Punch Seriously: khí nén nổ trầm, gió rít ào qua, rồi tiếng cả khối bao vụt qua tai và tụt cao độ khi lao đi xa ─────
   Dựng sẵn thành sóng âm lúc rảnh, chỉ dùng tiếng ồn đã lọc và một nhịp siêu trầm, không có nốt nhạc nào nên không nghe như súng laser. Hai kênh trái phải nối tiếp nhau trong một mảng */
// @ts-nocheck
import {ac,firstMix,hall,hits,isFirst,laterSounds,live,takes} from '../../engine/audio.ts';
import {SPL} from './launch.bake.ts';
export {filtBy,gust} from './wind.bake.ts';
export {SPL} from './launch.bake.ts';
laterSounds('punch',['launch:go'],4);
export function spLaunch(){ // trả về fade() để tắt giữa chừng. Đi thẳng ra đường tiếng đấm, không qua bộ nén, cho khỏi bẹp tiếng nổ
  if(!live())return null;const b=takes('launch:go')[0],first=isFirst(),g=ac.createGain(),w=ac.createGain(),t=ac.currentTime+.003,v=first?1.3:.92;g.gain.value=v;w.gain.value=.20;g.connect(first?firstMix:hits);if(!first){g.connect(w);w.connect(hall)}
  for(const c of[0,1]){const s=ac.createBufferSource(),p=ac.createStereoPanner?ac.createStereoPanner():ac.createGain();s.buffer=b;if(p.pan)p.pan.value=c?.9:-.9;s.connect(p);p.connect(g);s.start(t,c*SPL.LEN,SPL.LEN)}
  return{fade(d=.1){const n=ac.currentTime;g.gain.setValueAtTime(v,n);g.gain.linearRampToValueAtTime(.0001,n+d)}};
}
