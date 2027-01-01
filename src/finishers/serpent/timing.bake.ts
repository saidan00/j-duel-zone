// Mốc giờ kết ấn của Aqua Serpent. Mã thuần, chạy được cả ở luồng phụ: chỉ nhập từ tệp *.bake.ts (hoặc core/math.ts)
// @ts-nocheck
import {clamp,ease} from '../../core/num.bake.ts';
import {osHash} from '../orbital/hash.bake.ts';
export const AQ={SEQ:['rat','ox','tiger','hare','dragon','serpent','horse','ram','monkey','bird','dog','boar','bird','ram','tiger','monkey','horse','hare','dog','ox','serpent','bird','dragon','boar','tiger','ram','rat','horse','dragon','serpent'],at:[],mv:[], // thứ tự các ấn: đủ mười hai con giáp rồi lặp lại nhanh dần, giây ấn khép lại, mất bao lâu để chuyển sang
  FIRST:.50};
{let t=AQ.FIRST;const n=AQ.SEQ.length;for(let i=0;i<n;i++){const g=i?.056+.100*Math.pow(1-(i-1)/(n-2),1.6):.34;if(i)t+=g;AQ.at.push(t);AQ.mv.push(Math.min(.20,g*.66))}}
AQ.LAST=AQ.at[AQ.at.length-1];AQ.PART=AQ.LAST+.24; // ấn cuối ghì lại một nhịp rồi hai tay tách ra
AQ.MASS=AQ.PART+.55;AQ.SHAPE=AQ.PART+1.05;AQ.EYES=AQ.PART+1.50;AQ.DIVE=AQ.PART+2.05;AQ.SINK=AQ.DIVE+.30; // khối nước tụ lại, thành hình rồng, mắt sáng, lao xuống hồ, chạm mặt hồ
AQ.RISE=AQ.SINK+.34;AQ.UP=AQ.RISE+1.42;AQ.ROAR=AQ.UP-.18;AQ.SLAM=AQ.UP+.72;AQ.REAR=AQ.SLAM+.12;AQ.GO=AQ.REAR+.30;AQ.PASS=AQ.GO+.42;AQ.GONEBY=AQ.PASS+.62;AQ.RUSH=AQ.GONEBY+.26;AQ.BY=AQ.RUSH+.20;AQ.HIT=AQ.BY+.36; // ... rồi bay về phía mình, đầu lướt qua trên đầu, đuôi khuất hẳn, lặng một nhịp, từ sau lưng phóng tới, đầu vượt qua mình, đâm vào bao
AQ.BOOM=AQ.HIT+.44;AQ.GONE=AQ.HIT+.62;AQ.LATE=.70;AQ.OUT=AQ.HIT+3.88; // khối nước nổ lớn, bao khuất hẳn, chữ K.O dập muộn thêm, hết
export const aqN=t=>{let i=0;while(i<AQ.at.length&&AQ.at[i]<=t)i++;return i}; // đã khép được mấy ấn
export const aqPow=t=>{const i=aqN(t),n=AQ.at.length,a=i?AQ.at[i-1]:0,b=i<n?AQ.at[i]:AQ.PART,k=(i+clamp((t-a)/(b-a),0,1))/(n+1);return t<AQ.PART?.80*Math.pow(clamp(k,0,1),1.5):Math.min(1,.80+.20*ease(t,AQ.PART,AQ.DIVE))}; // năng lượng 0..1, lên theo từng ấn
export const aqTick=t=>{const i=aqN(t);return i&&t<AQ.PART+.3?Math.exp(-(t-AQ.at[i-1])*26):0}; // vừa khép ấn xong: 1 rồi tắt nhanh
export const aqH=osHash;
