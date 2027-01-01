/* ───── Chuyển màn ─────
   Mỗi chế độ là một màn: có mục tiêu riêng, enter() dựng phần của mình, exit() dọn phần của mình. Thứ dùng chung (quay chậm, rung, thanh nộ, việc hẹn giờ, tay) do goTo() dọn,
   nên màn mới không thừa hưởng gì của màn cũ. Thêm một màn: addScene({...}), rồi goTo(id). tests/scene-leak.mjs đổi qua lại 20 lần để canh rò */
// @ts-nocheck
import {clamp} from '../core/base.ts';
import {releaseHold,setTarget,stage,steps} from '../target/target.ts';
import {hurtClear} from '../target/damage.ts';
import {clonePose,hands} from '../stances/hands.ts';
import {KINDS,swap} from '../stances/stance.ts';
import {elCombo,game,setRage} from './game.ts';
import {hurry} from '../engine/webgl.ts';
import {BOSSES} from '../bosses/catalog.ts';
const SCENES={};
export const scene={now:null};
/* {id, target, dark: nền tối bao nhiêu, ready(): chưa vào được thì trả về tên câu nhắc trong LANG, enter(), exit()}. target là hàm trả về mục tiêu */
export const addScene=s=>SCENES[s.id]=s;
for(const b of Object.values(BOSSES))addScene({id:b.id,ready(){hurry(b);return'duLoading'}}); // gói của boss chưa về. Về rồi thì boss tự khai màn thật đè lên
function clean(){
  releaseHold();game.script.length=0;game.slow=1;game.keep=0;game.combo=0;elCombo.classList.remove('on');setRage(0);hurtClear();
  for(const k of['stop','shake','quake','kz','kv','kzTo','wave','flash','lean'])game[k]=0;
  for(const h of hands){h.queue=h.smear=null;if(h.phase!=='idle'){h.cmd={kind:'straight',K:KINDS.straight,power:1,speed:1};h.from=clonePose(h.pose);h.phase='back';h.t=0}}
}
/** Sang màn khác. Trả về null nếu xong, hoặc tên câu nhắc trong LANG vì sao chưa sang được */
export function goTo(id){
  const s=SCENES[id];if(game.busy||swap.to)return'duBusy';const no=s.ready&&s.ready();if(no)return no;
  if(scene.now.exit)scene.now.exit();clean();
  scene.now=s;const t=s.target();setTarget(t);if(s.enter)s.enter();
  game.busy=true;t.renew();return null; // mục tiêu mới vào chỗ xong thì tự mở khoá game.busy
}
steps.push((dt,raw)=>{stage.dark=clamp(stage.dark+(scene.now.dark?raw:-raw)*3,0,1);stage.blink=Math.max(0,stage.blink-raw*(stage.blink>.5?2.6:4))});
