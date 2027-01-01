/* ───── Tiếng của Infernal Arrow ─────
   Ba đoạn dựng sẵn, mỗi đoạn hai kênh trái phải: charge (nhen lửa và nén, chạy song song với hình từ giây 0, có tiếng xé khung của cảnh cắt, lặng đi ngay trước lúc phóng), shot (phóng, mũi tên vụt đi), blast (nổ, rồi tàn lửa).
   Mốc giờ đọc thẳng từ IA nên khớp với hình */
// @ts-nocheck
import {EARS,laterSounds} from '../../engine/audio.ts';
export {IA,IA_SND,iaPow} from './sound.bake.ts';
import {IA} from './sound.bake.ts';
Object.assign(IA,{ev:0,seed:1,hand:[],snd:[]}); // phần đổi theo lúc diễn
EARS.inferno=k=>[k];
laterSounds('inferno',['charge','shot','blast'].map(k=>'inferno:'+k),10);
