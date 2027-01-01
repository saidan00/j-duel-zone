/* ═════════ THẾ ĐÁNH ═════════
   Mỗi thế là một khối độc lập, đăng ký bằng addStance({...}). Finisher không thuộc về thế nào, thế nào cũng dùng được hết.
   Thế mới là một gói tải riêng: khai id, tên và hình ở catalog.ts, thêm một dòng mô tả ở stanceAbout trong LANG. Bảng chọn, nút trên màn hình và bảng phím tự nhận.
     id           trùng với id ở catalog.ts
     kinds        các đòn của thế, xem bên dưới. Tên đòn không được trùng với thế khác, trừ khi dùng lại nguyên đòn của thế đó (src/stances/knuckle.ts)
     moves        ô bấm nào ra đòn nào và chữ trên nút: {jab:['straight','Jab'], ...}
     label(a)     tên ô trong bảng phím, không có thì tự ghép "tên đòn + trái/phải"
     aim(ang,y)   bấm thẳng vào bao thì ra đòn nào, trả về {kind, ang}
     lead         chuỗi đòn dồn trước khi vào finisher
     idle(h,t)    tư thế tay lúc nghỉ                draw(o,h,ball)   vẽ một tay
     fist(o,h,at) vẽ riêng nắm đấm tại điểm at, finisher nào đấm bằng tay thì dùng cái này
     arm(o,h)     vẽ cánh tay duỗi thẳng ra sau nắm đấm đó, dùng cùng fist()
     busy()       còn hiệu ứng riêng đang chạy không. Có thì step(dt,raw) và drawFx() (sau tay, trước bao) được gọi, kể cả khi đã đổi sang thế khác
     progs        shader riêng của thế; chưa dịch xong thì chưa đổi sang được
     warm()       bày sẵn hiệu ứng để vẽ nháp một lần lúc rảnh, trả về hàm dọn đi
   Mỗi đòn trong kinds:
     glyph, tint  nét vẽ trên nút, màu riêng của đòn (nút, sao va chạm), dot, fill: màu hạt và màu chữ
     out, back    thời gian vung ra và rút về (giây)    V  tốc độ tay, quyết định lực    tone  độ cao của tiếng
     ang, y       điểm chạm trên bao                    often  đòn ra liên tục, chữ chỉ hiện một nửa số lần
     effect       nhãn cách đánh (blunt, slash, burn, crush...), mục tiêu chọn phản ứng theo nhãn này. Mặc định blunt
     mark         dấu để lại trên bao: slash, blade, burn, coil (xem src/target/damage.ts)
     twist, pull  làm bao xoay, kéo bao về phía mình    rage   hệ số nộ (đòn chậm thì nhiều hơn 1)
     go(h,power), hit(p,pan)   tiếng riêng lúc ra đòn và lúc trúng, không có thì dùng tiếng đấm
   Đòn chạm bao bằng tay:
     contact(s)   hướng tay lúc chạm {f: hướng tới, u: mu bàn tay}, s là -1 tay trái, 1 tay phải
     path(s,a,b,power)  hai điểm uốn của đường tay từ a tới b
   Đòn phóng từ xa:
     cast(h,p,idle)     tự đặt tay (h.pose) khi p chạy từ 0 tới 1       release(h,c)  thả phép, lúc trúng tự gọi strike(moveHit(...))
     recoil(s)          tay giật đi đâu lúc rút về */
// @ts-nocheck
import {opts} from '../ui/actions.ts';
import {tr} from '../core/lang.ts';
import {add} from '../core/math.ts';
import {hurry,isReady} from '../engine/webgl.ts';
import {fill,packed} from '../engine/packs.ts';
import {clonePose,hands} from './hands.ts';
import {CATALOG} from './catalog.ts';
import {audioOn,burst,game,live,renderKeys,renderPads,saveOpts,syncStance,toast} from '../late.ts';
import {ease} from '../core/num.bake.ts';
export const KINDS={},STANCES={},STANCE_LIST=[];export let stance=null;export const setStance=s=>{stance=s};
for(const{load,...s}of CATALOG){STANCES[s.id]=load?packed(s,load):s;STANCE_LIST.push(s)}
export const addStance=s=>{const o=fill(STANCES[s.id],s);Object.assign(KINDS,o.kinds);stance??=o}; // đổ vào thẻ đã khai ở catalog.ts

/* Đổi thế: hai tay hạ xuống, khuất hẳn rồi mới đổi, sau đó đưa lên */
export const swap={to:null,t:0},SWAP_DOWN=.14,SWAP_UP=.24;
export function pickStance(id){
  if(!STANCES[id])return;
  if(id===(swap.to||stance.id)){if(opts.stance!==id){opts.stance=id;saveOpts()}return} // đang cầm tạm thế này vì thế đã chọn chưa tải xong: giờ là chọn thật
  if(game.busy){toast(tr('stanceBusy'));return}
  if(!isReady(STANCES[id])){hurry(STANCES[id]);toast(tr('stanceLoading'));return}
  opts.stance=id;saveOpts();audioOn();
  if(!swap.to){swap.t=0;for(const h of hands){h.from=clonePose(h.pose);h.phase='swap';h.t=0;h.queue=h.smear=null}if(live())burst('bandpass',1500,420,1.1,.30,.03,.12)}
  swap.to=id;syncStance();
}
export const nextStance=()=>pickStance(STANCE_LIST[(STANCE_LIST.indexOf(STANCES[swap.to]||stance)+1)%STANCE_LIST.length].id);
export function stepSwap(raw){
  if(!swap.to||(swap.t+=raw)<SWAP_DOWN)return;
  stance=STANCES[swap.to];swap.to=null;for(const h of hands)h.t=0;renderPads();renderKeys();
}
export function swapPose(h,idle){
  const e=swap.to?ease(swap.t,0,SWAP_DOWN):1-ease(h.t,0,SWAP_UP),from=swap.to?h.from:idle;
  h.pose=clonePose(from);h.pose.pos=add(from.pos,[0,-1.3*e,.1*e]);if(!swap.to&&e<=0)h.phase='idle';
}

