// Mốc giờ và đường cong của quả cầu, hình và tiếng cùng đọc. Mã thuần, chạy được cả ở luồng phụ: chỉ nhập từ tệp *.bake.ts (hoặc core/math.ts)
// @ts-nocheck
import {clamp,ease,lerp} from '../../core/num.bake.ts';
import {norm} from '../../core/math.ts';
export const OS={IGN:.34,FULL:1.62,GO:2.84,HIT:2.95,OFF:4.10,GLINT:5.19,BOOM:5.49,OUT:3.05,LATE:.60,Y:.12,V:105,ACC:.30,D:norm([.040,.108,-1]), // quả cầu nhen lên, đầy, đẩy tay, chạm bao, xích đứt bao văng đi, loé cuối trời, nổ, tan hết, chữ K.O dập xuống muộn hơn thường lệ; Y: chỗ trúng; V: tốc độ bao lúc xa, ACC: mất bao lâu mới đạt tốc độ đó; D: hướng đánh
  PULSE:[.95,1.35,1.69,1.98,2.21,2.39,2.53,2.64,2.73],GRIND:[.30,.56,.78,.95,1.07],RINGS:[1.6,5.5,14,30,58]}; // PULSE: các nhịp dội của quả cầu, tiếng siêu trầm cũng đập đúng các nhịp này; GRIND: lúc ghì, quả cầu dồn sức nghiến vào bao từng nhịp, càng lúc càng dồn dập (giây từ lúc trúng); RINGS: chỗ để lại vòng khí trên đường bay
const OS_TURN=(()=>{const a=[0];for(let i=0;i<1700;i++){const t=i/240,w=1.1+2.3*ease(t,OS.IGN,OS.FULL)+2.8*ease(t,OS.FULL,OS.GO)+1.6*ease(t,OS.HIT,OS.HIT+.1);a.push(a[i]+w/240)}return a})(); // quả cầu đã quay bao nhiêu vòng, càng lúc càng nhanh. Tiếng gió xoáy cũng đọc bảng này nên hình và tiếng quay cùng nhịp
export const osTurn=t=>{const x=clamp(t*240,0,OS_TURN.length-1.01),i=x|0;return lerp(OS_TURN[i],OS_TURN[i+1],x-i)};
export const osBeat=g=>{let v=0,s=g;for(const p of OS.GRIND)if(g>=p){v+=Math.exp(-(g-p)*11);s=g-p}return[Math.min(1.2,v),s]}; // lúc ghì: nhịp nghiến đang mạnh cỡ nào, đã bao lâu từ nhịp gần nhất
export const osPower=t=>.08*ease(t,OS.IGN,OS.IGN+.2)+.52*ease(t,OS.IGN+.1,OS.FULL)+.40*ease(t,OS.FULL,OS.GO-.1); // 0 tới 1
export const osRun=f=>f<=0?0:OS.V*(f-OS.ACC*(1-Math.exp(-f/OS.ACC))); // sau khi đứt xích: gia tốc dần chứ không vọt đi ngay
