/* ───────── Ô bấm và phím ───────── */
// @ts-nocheck
import {REDUCED,store} from '../core/base.ts';
export const L=0,Rt=1;
// Tám ô đòn và ba nút finisher. Mỗi ô ra đòn gì là do thế đang dùng quyết định (addStance), nên đổi thế không phải gán lại phím.
// Ba nút finisher thì thế nào cũng như nhau, nút thứ mấy ra finisher nào nằm trong opts.fins
export const ACTIONS=[
  {id:'hookL', hand:L, key:'KeyD'},
  {id:'upL',   hand:L, key:'KeyR'},
  {id:'bodyL', hand:L, key:'KeyV'},
  {id:'jab',   hand:L, key:'KeyF'},
  {id:'upR',   hand:Rt,key:'KeyU'},
  {id:'hookR', hand:Rt,key:'KeyK'},
  {id:'cross', hand:Rt,key:'KeyJ'},
  {id:'bodyR', hand:Rt,key:'KeyN'},
  {id:'rage', fin:0,key:'Space'},
  {id:'rage2',fin:1,key:'KeyG'},
  {id:'rage3',fin:2,key:'KeyH'},
  {id:'guard',sys:true,guard:true,key:'KeyS'}, // đỡ và parry, chỉ dùng trong Đấu thử (src/bosses/wooden/duel.ts)
  {id:'stance',sys:true,key:'KeyQ'} // chuyển sang thế kế tiếp
];
export const opts=Object.assign({sound:true,shake:!REDUCED,words:true,line:true,showPads:true,showUlt:true,kit:'refined',pads:'auto',lang:'vi',stance:'boxing',aa:true},store.get('opts',{}));
if(!Array.isArray(opts.fins)){ // bản cũ chỉ có một finisher (opts.fin), bản cũ hơn nữa chỉ có công tắc cảnh anime (opts.cut): giữ lựa chọn đó ở nút đầu
  const first=opts.fin||(opts.cut===false||(REDUCED&&opts.cut!==true)?'none':'punch');opts.fins=[first,...['punch','kame','blaze'].filter(f=>f!==first)].slice(0,3);
}
delete opts.fin;delete opts.cut;
export const defaults=()=>Object.fromEntries(ACTIONS.map(a=>[a.id,a.key]));
export const binds=(()=>{const old=store.get('binds',{}),b=Object.assign(defaults(),old);
  for(const a of ACTIONS)if(!(a.id in old)&&Object.keys(old).some(k=>old[k]===a.key))b[a.id]=null;return b})(); // nút mới mà phím mặc định đã bị gán cho đòn khác thì để trống

