/* ───── Tiếng của Orbital Energy Sphere ─────
   Bốn đoạn dựng sẵn lúc rảnh, mỗi đoạn hai kênh trái phải: charge (tụ lực, chạy song song với hình từ giây 0), hit (chạm bao), fly (bao văng đi), boom (nổ ở xa). Tiếng chính của hit, fly, boom nằm ngay mẫu đầu tiên và được gọi trong đúng khung hình có việc đó, nên không lệch hình.
   Gió xoáy quay theo osTurn(), nhịp siêu trầm đập theo OS.PULSE, tiếng huýt nhỏ dần theo quãng đường osRun() của bao */
// @ts-nocheck
import {EARS,laterSounds} from '../../engine/audio.ts';
import {playTake} from '../shared/play.ts';
import {OS_SND} from './sound.bake.ts';
EARS.orb=k=>[k];
laterSounds('orbital',['charge','hit','fly','boom'].map(k=>'orb:'+k),10);
export const osPlay=(k,at=0)=>playTake(k,at,OS_SND,'orb:');
