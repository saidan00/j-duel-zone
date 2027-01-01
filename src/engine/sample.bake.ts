// Tiếng đấm nhúng sẵn, đã giải nén. Mã thuần, chạy được cả ở luồng phụ: chỉ nhập từ tệp *.bake.ts (hoặc core/math.ts)
// @ts-nocheck
import {clamp} from '../core/num.bake.ts';
/* Bộ Refined style: trộn từ ba tiếng đấm trên Pixabay (Pixabay Content License), đã cắt gọn, đổi cao độ và lọc bớt dải siêu trầm.
   a: "Punch" của soraatwod, b: "Hard Punch SFX" của DRAGON-STUDIO, c: "Power Punch" của Universfield */
const PACK_SRC={
  a:'@b64 hit-a.adpcm@',
  b:'@b64 hit-b.adpcm@',
  c:'@b64 hit-c.adpcm@'
};
/* Tiếng nhúng sẵn được nén ADPCM (mỗi mẫu 4 bit) và game tự giải nén. Không dùng AAC/MP3 với decodeAudioData:
   có máy chạy Edge thiếu bộ giải mã AAC nên tiếng im lặng. Bước nhảy: 7·1,1^i, nửa byte thấp đi trước */
const STEP=Array.from({length:89},(_,i)=>Math.round(7*Math.pow(1.1,i))),STEP_ADJ=[-1,-1,-1,-1,2,4,6,8];
export function unpack(b64){
  const b=atob(b64),x=new Float32Array(b.length*2);let p=0,i=0;
  for(let k=0;k<x.length;k++){const c=b.charCodeAt(k>>1)>>(k&1?4:0)&15,m=c&7;p=clamp(p+(c&8?-1:1)*STEP[i]*(m+.5)/4,-32768,32767);i=clamp(i+STEP_ADJ[m],0,88);x[k]=p/32768}return x;
}
export const PACK={};for(const k in PACK_SRC)PACK[k]=unpack(PACK_SRC[k]);
