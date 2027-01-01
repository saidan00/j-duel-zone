/* ═════════ FINISHER ═════════
   Mỗi đòn kết là một khối độc lập, dùng được ở mọi thế, đăng ký bằng addFinisher({...}). Mỗi đòn là một gói tải riêng (engine/packs.ts): khai id và tên ở catalog.ts, rồi chép tệp của một đòn có sẵn mà sửa;
   thẻ chọn trong Cài đặt, ngẫu nhiên, bỏ qua và nút Xem thử tự nhận, không phải sửa chỗ khác.
     id           trùng với id ở catalog.ts. Ảnh minh hoạ lấy từ FIN_IMG[id] ở ui/settings.ts
     lead         số cú đấm dồn trước khi vào đòn (mặc định 10, 0 là vào thẳng)
     hud:false    ẩn điểm và nút trong lúc diễn          hands:false  ẩn hai tay của người chơi
     start()      bắt đầu                                step(raw)    mỗi khung hình, fin.t là số giây đã chạy
     skip()       người chơi bấm nút finisher lần nữa            pose(h)      tự đặt tay khi h.phase==='fin'
     drawBack()   vẽ sau bao    drawMid() trước bao, sau tay    draw3D(o) cùng lớp với tay    drawFront() trên cùng    draw2D() chữ
     covers()     (không bắt buộc) true khi khung hình này drawBack() tô đặc mọi điểm ảnh: khỏi vẽ nền phòng tập bên dưới
     cam()        dời máy quay của khung hình này (view.cam, view.roll, view.pitch)
     lit()        ánh sáng màu hắt từ dưới lên bao, trả về [đỏ, lục, lam, độ mạnh]
     lamp()       đèn màu đặt gần bao, trả về {at: [x, y, z, độ sáng], c: màu}
     crush()      bao đang bị ép méo: trả về {v: 16 số cho uCr trong BAG_VS, mesh: lưới bao mịn}, không méo thì null
     links(out,pv,sw,gone)  tự xếp mắt xích khi bao đã rời chỗ treo (target.body.flying): pv chỗ treo, sw khớp nối trên đầu bao, gone bao đã nổ
     rope         (không bắt buộc) dây xích vươn cao tới đâu, mặc định 4.6; máy quay ngước lên thì cho dài thêm
     sand:false   bao nổ mà không tung cát và bụi
     struck()     cú đấm của finalPunch() vừa chạm bao: đòn tự lo phần sau (rồi tự gọi defeat()), không có thì bao nổ tại chỗ
     progs        mọi shader mà đòn này dùng (mảng program). Chưa dịch xong thì đòn chưa ra được, người chơi thấy lời nhắn đang tải
     ready()      (không bắt buộc) ảnh hay dữ liệu riêng đã tải xong chưa; false thì đòn chưa ra được và chưa vẽ nháp
     warm()       đặt trạng thái để vẽ nháp một lần lúc rảnh, cho khỏi khựng; trả về hàm đặt lại như cũ nếu đã sửa gì ngoài fin.cur, fin.t
   Đòn không biết trước mặt là bao cát hay boss, và không đụng thẳng vào nó (tools/check.mjs canh):
     strike({at,dir,spot,dent,push,effect,solo:true,...})  một cú trúng (scenes/battle.ts, kiểu Hit). Cú giật liên tiếp thì thêm tap:true. Dùng tapHit() và soloHit() bên dưới cho gọn
     target.body, surface(ang,y)   nó đang ở đâu, chỉ đọc
     hold(tên)                     mượn quyền ghì, nhấc, hất nó đi (kiểu Hold ở target/target.ts); endFinisher() tự trả
   Đòn phải tự kết thúc: gọi finalPunch() (cú đấm tay phải) hoặc finalHit() (nổ bao ngay) hoặc defeat() nếu tự làm cú trúng, và endFinisher(). */
// @ts-nocheck
import {Rt} from '../ui/actions.ts';
import {bgVAO,gl,isReady} from '../engine/webgl.ts';
import {fill,packed} from '../engine/packs.ts';
import {releaseHold,surface} from '../target/target.ts';
import {clonePose,hands,moveHit,throwPunch} from '../stances/hands.ts';
import {KINDS} from '../stances/stance.ts';
import {strike} from '../scenes/battle.ts';
import {CATALOG} from './catalog.ts';
export {ease} from '../core/num.bake.ts';
export const FINISHERS={},fin={cur:null,t:0,hold:false,last:''}; // hold: giữ cú đấm cuối ở thế lấy đà cho tới khi cảnh diễn xong
for(const{load,...f}of CATALOG)FINISHERS[f.id]=load?packed(f,load):f;
export const addFinisher=f=>{fill(FINISHERS[f.id],f)}; // đổ vào thẻ đã khai ở catalog.ts
export function pickFinisher(id){
  if(id!=='random')return FINISHERS[id];
  const all=Object.values(FINISHERS).filter(f=>f.random!==false&&isReady(f)),l=all.filter(f=>f.id!==fin.last);return(l.length?l:all)[Math.random()*(l.length||all.length)|0]; // chỉ trong các đòn đã tải xong, không lặp đòn vừa ra
}
export function startFinisher(f){fin.cur=f;fin.t=0;fin.last=f.id;f.warmed=true;if(f.hud===false)document.body.classList.add('cut');f.start()}
export const keep=(o,...k)=>{const v=k.map(i=>o[i]);return()=>k.forEach((i,n)=>o[i]=v[n])}; // nhớ vài ô của o, gọi hàm trả về thì đặt lại (dùng cho warm)
export function stepFinisher(raw){if(fin.cur){fin.t+=raw;if(fin.cur.step)fin.cur.step(raw)}}
export function endFinisher(){fin.cur=null;fin.hold=false;releaseHold();document.body.classList.remove('cut')}
export function finalPunch(){throwPunch(Rt,'straight',{power:3.1,speed:1.75,force:true,final:true,aim:{ang:0,y:.30}})}
export function finalHit(ang,y,effect='blunt'){ // nổ bao mà không cần tay chạm
  const c={kind:'straight',K:KINDS.straight,power:3,final:true,ang,y,dent:.19},w=surface(ang,y),f=[0,.12,-.99];strike({...moveHit(c,w,f),push:2.2,effect});
}
/* Một cú trúng mà đòn tự lo tiếng, hình và máy quay. ang, y: trúng chỗ nào trên thân; dir: hướng; push: lực; at: điểm chạm nếu đã tính sẵn */
export const soloHit=(ang,y,dent,dir,push,o={})=>strike({move:fin.cur.id,by:'player',type:'heavy',effect:'blunt',at:o.at||surface(ang,y),dir,power:3,push,dent,spot:{ang,y},solo:true,...o});
export const tapHit=(ang,y,dent,dir,push,o={})=>soloHit(ang,y,dent,dir,push,{power:.3,tap:true,...o}); // chỉ làm thân giật lên, không đếm điểm
export const takeHands=()=>{for(const h of hands){h.from=clonePose(h.pose);h.phase='fin';h.queue=h.smear=null}},freeHands=()=>{for(const h of hands){h.cmd??={kind:'straight',K:KINDS.straight,power:1,speed:1};h.from=clonePose(h.pose);h.phase='back';h.t=0}};
export const overlay=fn=>{gl.disable(gl.DEPTH_TEST);gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);gl.bindVertexArray(bgVAO);fn();gl.drawArrays(gl.TRIANGLES,0,3);gl.disable(gl.BLEND);gl.enable(gl.DEPTH_TEST)}; // một lượt vẽ phủ kín màn hình

