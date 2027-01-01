/* ───────── Điểm, combo, nộ ───────── */
// @ts-nocheck
import {$,REDUCED,clamp,rnd,store} from '../core/base.ts';
import {ACT,L,Rt,opts} from '../ui/actions.ts';
import {tr} from '../core/lang.ts';
import {buzz,rumble} from '../ui/device.ts';
import {BR,hurry,isReady} from '../engine/webgl.ts';
import {project,pxPerUnit,view} from '../engine/view.ts';
import {target} from '../target/target.ts';
import {PRIORITY} from '../combat/events.ts';
import {TUNING,finisherGate,trainingRage} from '../combat/rules.ts';
import {battle} from './battle.ts';
import {nextHand,requestPunch,throwPunch} from '../stances/hands.ts';
import {nextStance,stance,swap} from '../stances/stance.ts';
import {FX,audioOn,chainSound,fin,flashPad,hitSound,koSlamSound,koSound,pickFinisher,spawnFx,startFinisher,toast} from '../late.ts';
import {KO_HIT} from '../target/ko-sound.bake.ts';
export const game={hits:0,combo:0,best:store.get('best',0),last:-9,rage:0,keep:0,heat:0,time:0,stop:0,slow:1,shake:0,quake:0,kz:0,kv:0,kzTo:0,wave:0,flash:0,lean:0,script:[],busy:false,rot:.1,spin:0};
export const elHits=$('#hits'),elCombo=$('#combo'),elBest=$('#best');
export const showBest=()=>elBest.textContent=game.best>2?tr('best',game.best):'';
function countHit(){
  game.hits++;elHits.textContent=game.hits;
  const now=performance.now();game.combo=now-game.last<TUNING.combo.window*1000?game.combo+1:1;game.last=now;
  if(game.combo>game.best){game.best=game.combo;showBest()}
  if(game.combo>2){elCombo.textContent=`Combo ×${game.combo}`;elCombo.classList.add('on');
    if(!REDUCED)elCombo.animate([{transform:'scale(1.35)'},{transform:'scale(1)'}],{duration:160,easing:'ease-out'})}
}
/* Ai nghe gì khi có cú trúng (strike() ở battle.ts). Điểm đếm trước vì phần sau cần số combo. Đòn solo tự lo tiếng, hình, máy quay; cú tap chỉ đẩy mục tiêu */
const mine=fn=>e=>{if(e.by==='player')fn(e)},full=fn=>mine(e=>{if(!e.solo)fn(e)}); // đòn của boss thì boss tự lo phần diễn
battle.on('hit-resolved',mine(e=>target.take(e)),PRIORITY.body);
battle.on('hit-resolved',mine(({cmd,tap})=>{if(tap)return;countHit();if(!game.busy&&target.training)setRage(trainingRage(game.rage,game.combo,cmd.K.rage))}),PRIORITY.score);
battle.on('hit-resolved',full(({power:p,dir,final})=>{
  game.stop=final?.20:game.combo>6?.012+.012*p:.016+.022*p;game.shake=Math.min(1.6,game.shake+(final?1.5:.22*p));game.flash=Math.min(1,game.flash+(final?1:.24*p));
  game.lean=clamp(game.lean+dir[0]*.5*p,-1,1);
}),PRIORITY.camera);
battle.on('hit-resolved',full(({move,power:p,at,final})=>{
  hitSound(move,p,clamp(at[0]*1.4,-.8,.8));if(p>.8&&Math.random()<.6)chainSound(.25*p);
  buzz(final?5:p>.8?2:1,...final?[140,30,90,30,160]:[Math.round(10+14*p)]);
}),PRIORITY.audio);
battle.on('hit-resolved',full(e=>spawnFx(e.at,e.power,e.cmd,e.from)),PRIORITY.vfx);
battle.on('hit-resolved',mine(e=>{if(target.react&&!game.busy)target.react(e)}),PRIORITY.target);
battle.on('hit-resolved',mine(e=>{if(!e.final)return;const f=fin.cur;f&&f.struck?f.struck():knockOut()}),PRIORITY.finish);
battle.on('finish',f=>knockOut(f));
export function setRage(v){
  game.rage=clamp(v,0,100);const b=$('#pads'),full=game.rage>=100;b.style.setProperty('--fill',game.rage/100);
  if(b.classList.contains('full')!==full){b.classList.toggle('full',full)}
}
export function unleash(slot){ // slot: nút finisher thứ mấy, đếm từ 0. Trả về true nếu ra đòn
  if(game.busy||swap.to)return;
  const no=target.noFinisher&&target.noFinisher();if(no){toast(tr(no));return}
  if(finisherGate(game.rage,null)==='rage-low'){toast(tr('rageLow',Math.floor(game.rage)));return}
  const f=pickFinisher(opts.fins[slot]);
  if(!f||!isReady(f)){if(f)hurry(f);toast(tr('finLoading'));return} // chưa tải xong: không tốn thanh nộ
  game.busy=true;let t=0;const n=f.lead??10,seq=n?stance.lead.slice(-n):[];
  seq.forEach((k,i)=>{game.script.push({t,fn:()=>throwPunch(i%2?Rt:L,k,{speed:1.45,power:.62,force:true})});t+=.1});
  t+=.12;game.script.push({t,fn:()=>startFinisher(f)});return true;
}
export function quake(v,px){ // a heavy shake: the scene, the score, the buttons and the controller
  rumble(v>=.8?5:v>=.5?4:3,v*520);
  if(!opts.shake)return;game.quake=Math.max(game.quake,v);
  for(const e of document.querySelectorAll('.score,.tools,#pads'))e.animate(Array.from({length:14},(_,i)=>{const k=px*Math.pow(1-i/13,1.6);return{transform:`translate(${rnd(-k,k)}px,${rnd(-k,k)}px)`}}),{duration:v*620});
}
function knockOut(c={}){ // c: xem Finish ở combat/events.ts. cú kết: bao nổ tung, chữ K.O dập xuống, rồi thả bao mới. c.pierce: bao còn nguyên, chỉ thủng một lỗ, nên chờ lâu hơn cho thấy lỗ. c.late: chữ K.O dập xuống muộn thêm bao nhiêu giây. c.mute: đòn tự lo tiếng nổ. Bao đang bay (bag.fly) thì nổ tại chỗ đang bay tới
  if(c.pierce){game.slow=1;setRage(game.keep);game.keep=0;koEnd(.52,-.62);return}
  target.shatter();const fly=target.body.flying;
  game.slow=.5;setRage(game.keep);game.keep=0;if(!c.mute)koSound(fly?.05:.15);
  game.kz=fly?.22:-.62;game.kv=0;game.kzTo=0;game.wave=.001;quake(1,16);koEnd(c.late||0);
}
function koEnd(d=0,y=.12){ // d: lùi lại bao nhiêu giây; y: chữ K.O nằm ngang đâu trên bao
  game.script.push({t:.66+d,fn:()=>{game.slow=1}},{t:1-KO_HIT+d,fn:koSlamSound},{t:.88+d,fn:()=>{
    FX.push({k:'ko',s:'K.O',x:view.W/2,y:project([0,y,0])[1],size:Math.min(pxPerUnit(BR)*1.15,view.W*.36),rot:-.07,t:0,life:1.35})}},
  {t:1+d,fn:()=>{quake(.55,8);game.flash=Math.max(game.flash,.45)}}, // chữ lao tới mất .12 giây: tiếng, rung và loé đều trúng lúc chữ chạm màn hình
  {t:1.82+d,fn:()=>target.leave()},{t:2.42+d,fn:()=>target.renew()});
}
/* Every device ends here: id is an action of ui/actions.ts. o.at: when it was really pressed (performance.now(), only the controller needs it), o.hand: this hand must punch */
export function press(id,o={}){
  const a=ACT[id];audioOn();flashPad(id);if(a.guard){if(target.guard)target.guard(true,o.at);return}if(a.sys){nextStance();return}
  if(a.fin!=null){if(!fin.cur)unleash(a.fin);else if(fin.t>.2&&fin.cur.skip)fin.cur.skip();return} // bấm lần nữa để bỏ qua cảnh diễn
  if(target.stuck&&target.stuck())return;
  if(!game.busy&&!swap.to&&stance.moves[id])requestPunch(nextHand(o.hand),stance.moves[id][0]);
}
export function release(id){if(ACT[id].guard&&target.guard)target.guard(false)}
export function punchAt(x,y){ // a tap right on the target: punch that spot. The middle takes turns, the sides use the hand on that side
  audioOn();if(game.busy||swap.to||target.stuck&&target.stuck())return;
  const c=project(target.body.pos),k=pxPerUnit(BR),lx=(x-c[0])/k,ly=clamp((c[1]-y)/k,-1.05,1.05),ang=Math.asin(clamp(lx/BR,-.95,.95));
  const m=stance.aim(ang,ly);requestPunch(nextHand(Math.abs(lx)>.12?(lx<0?L:Rt):undefined),m.kind,{aim:{ang:m.ang,y:ly}});
}

