/* ───────── Điểm, combo, nộ ───────── */
// @ts-nocheck
import {$,REDUCED,clamp,rnd,store} from '../core/base.ts';
import {L,Rt,opts} from '../ui/actions.ts';
import {tr} from '../core/lang.ts';
import {add,mat,mul} from '../core/math.ts';
import {BR,hurry,isReady} from '../engine/webgl.ts';
import {project,pxPerUnit,view} from '../engine/view.ts';
import {LIFT,bag,dentI,dents,ko} from '../target/bag.ts';
import {hurtClear} from '../target/damage.ts';
import {target} from '../target/target.ts';
import {PRIORITY} from '../combat/events.ts';
import {battle} from './battle.ts';
import {requestPunch,throwPunch} from '../stances/hands.ts';
import {nextStance,stance,swap} from '../stances/stance.ts';
import {FX,audioOn,chainSound,fin,flashPad,hitSound,koSlamSound,koSound,pickFinisher,spawnFx,startFinisher,toast} from '../late.ts';
import {KO_HIT} from '../target/ko-sound.bake.ts';
export const game={hits:0,combo:0,best:store.get('best',0),last:-9,rage:0,keep:0,heat:0,time:0,stop:0,slow:1,shake:0,quake:0,kz:0,kv:0,kzTo:0,wave:0,flash:0,lean:0,script:[],busy:false,rot:.1,spin:0};
export const elHits=$('#hits'),elCombo=$('#combo'),elBest=$('#best');
export const showBest=()=>elBest.textContent=game.best>2?tr('best',game.best):'';
export function countHit(){
  game.hits++;elHits.textContent=game.hits;
  game.combo=performance.now()-game.last<1400?game.combo+1:1;game.last=performance.now();
  if(game.combo>game.best){game.best=game.combo;showBest()}
  if(game.combo>2){elCombo.textContent=`Combo ×${game.combo}`;elCombo.classList.add('on');
    if(!REDUCED)elCombo.animate([{transform:'scale(1.35)'},{transform:'scale(1)'}],{duration:160,easing:'ease-out'})}
}
/* Mọi cú trúng của người chơi đi qua đây: w điểm chạm, f hướng, p độ mạnh, c đòn đang ra, h tay (hoặc {pose} nếu không phải tay).
   Mục tiêu trả lời cú đó ra sao (resolve), rồi từng phần nghe và làm việc của mình, ngay trong khung hình này. Thứ tự theo PRIORITY: điểm đếm trước vì phần sau cần số combo */
export function onHit(w,f,p,c,h){
  battle.emit('hit-resolved',target.resolve({move:c.kind,by:'player',type:c.K.type||'fast',at:w,dir:f,power:p,effect:c.K.effect||'blunt',final:!!c.final,side:h.s,speed:c.K.V,cmd:c,from:add(h.pose.pos,mul(f,.10))}));battle.flush();
}
battle.on('hit-resolved',({cmd})=>{countHit();if(!game.busy&&target.training)setRage(game.rage+(3.2+Math.min(game.combo,20)*.09)*(cmd.K.rage||1))},PRIORITY.score);
battle.on('hit-resolved',({power:p,dir,final})=>{
  game.stop=final?.20:game.combo>6?.012+.012*p:.016+.022*p;game.shake=Math.min(1.6,game.shake+(final?1.5:.22*p));game.flash=Math.min(1,game.flash+(final?1:.24*p));
  game.lean=clamp(game.lean+dir[0]*.5*p,-1,1);
},PRIORITY.camera);
battle.on('hit-resolved',({move,power:p,at,final})=>{
  hitSound(move,p,clamp(at[0]*1.4,-.8,.8));if(p>.8&&Math.random()<.6)chainSound(.25*p);
  if(navigator.vibrate&&document.body.dataset.input==='touch')navigator.vibrate(final?[140,30,90,30,160]:Math.round(10+14*p));
},PRIORITY.audio);
battle.on('hit-resolved',e=>spawnFx(e.at,e.power,e.cmd,e.from),PRIORITY.vfx);
battle.on('hit-resolved',e=>{if(target.react&&!game.busy)target.react(e)},PRIORITY.target);
battle.on('hit-resolved',e=>{if(!e.final)return;const f=fin.cur;f&&f.struck?f.struck():knockOut(e.cmd)},PRIORITY.finish);
export function setRage(v){
  game.rage=clamp(v,0,100);const b=$('#pads'),full=game.rage>=100;b.style.setProperty('--fill',game.rage/100);
  if(b.classList.contains('full')!==full){b.classList.toggle('full',full)}
}
export function unleash(slot){ // slot: nút finisher thứ mấy, đếm từ 0. Trả về true nếu ra đòn
  if(game.busy||swap.to)return;
  const no=target.noFinisher&&target.noFinisher();if(no){toast(tr(no));return}
  if(game.rage<100){toast(tr('rageLow',Math.floor(game.rage)));return}
  const f=pickFinisher(opts.fins[slot]);
  if(!f||!isReady(f)){if(f)hurry(f);toast(tr('finLoading'));return} // chưa tải xong: không tốn thanh nộ
  game.busy=true;let t=0;const n=f.lead??10,seq=n?stance.lead.slice(-n):[];
  seq.forEach((k,i)=>{game.script.push({t,fn:()=>throwPunch(i%2?Rt:L,k,{speed:1.45,power:.62,force:true})});t+=.1});
  t+=.12;game.script.push({t,fn:()=>startFinisher(f)});return true;
}
export function quake(v,px){ // rung nặng: cả cảnh lẫn chữ và nút trên màn hình
  if(!opts.shake)return;game.quake=Math.max(game.quake,v);
  for(const e of document.querySelectorAll('.score,.tools,#pads'))e.animate(Array.from({length:14},(_,i)=>{const k=px*Math.pow(1-i/13,1.6);return{transform:`translate(${rnd(-k,k)}px,${rnd(-k,k)}px)`}}),{duration:v*620});
}
export function knockOut(c){ // cú kết: bao nổ tung, chữ K.O dập xuống, rồi thả bao mới. c.pierce: bao còn nguyên, chỉ thủng một lỗ, nên chờ lâu hơn cho thấy lỗ. c.late: chữ K.O dập xuống muộn thêm bao nhiêu giây. c.mute: đòn tự lo tiếng nổ. Bao đang bay (bag.fly) thì nổ tại chỗ đang bay tới
  if(c.pierce){game.slow=1;setRage(game.keep);game.keep=0;koEnd(.52,-.62);return}
  ko.on=true;ko.t=0;ko.hit=[...dents[(dentI+5)%6].p];const k=bag.fly?bag.fly.k:1;ko.M=mat(mul(bag.M.slice(0,3),k),mul(bag.M.slice(3,6),k),mul(bag.M.slice(6,9),k),bag.pos);
  game.slow=.5;setRage(game.keep);game.keep=0;if(!c.mute)koSound(bag.fly?.05:.15);
  game.kz=bag.fly?.22:-.62;game.kv=0;game.kzTo=0;game.wave=.001;quake(1,16);koEnd(c.late||0);
}
function koEnd(d=0,y=.12){ // d: lùi lại bao nhiêu giây; y: chữ K.O nằm ngang đâu trên bao
  game.script.push({t:.66+d,fn:()=>{game.slow=1}},{t:1-KO_HIT+d,fn:koSlamSound},{t:.88+d,fn:()=>{
    FX.push({k:'ko',s:'K.O',x:view.W/2,y:project([0,y,0])[1],size:Math.min(pxPerUnit(BR)*1.15,view.W*.36),rot:-.07,t:0,life:1.35})}},
  {t:1+d,fn:()=>{quake(.55,8);game.flash=Math.max(game.flash,.45)}}, // chữ lao tới mất .12 giây: tiếng, rung và loé đều trúng lúc chữ chạm màn hình
  {t:1.82+d,fn:()=>{bag.move=1;bag.lv=0}},{t:2.42+d,fn:()=>{
    ko.on=false;bag.fly=null;hurtClear();for(const k of['a1','w1','a2','w2','bend','bv'])bag[k]=[0,0];bag.tw=bag.twv=bag.y=bag.vy=0;for(const d of dents)d.a=d.v=0;
    bag.lift=LIFT;bag.lv=0;bag.move=-1}});
}
export function act(a){
  audioOn();flashPad(a.id);if(a.guard){if(target.guard)target.guard(true);return}if(a.sys){nextStance();return}
  if(a.fin!=null){if(!fin.cur)unleash(a.fin);else if(fin.t>.2&&fin.cur.skip)fin.cur.skip();return} // bấm lần nữa để bỏ qua cảnh diễn
  if(target.stuck&&target.stuck())return;
  if(!game.busy&&!swap.to&&stance.moves[a.id])requestPunch(a.hand,stance.moves[a.id][0]);
}
let lastTap=Rt;
export function punchAt(x,y){ // bấm thẳng vào bao: đấm đúng chỗ đó
  audioOn();if(game.busy||swap.to||target.stuck&&target.stuck())return;
  const c=project(bag.pos),k=pxPerUnit(BR),lx=(x-c[0])/k,ly=clamp((c[1]-y)/k,-1.05,1.05),ang=Math.asin(clamp(lx/BR,-.95,.95));
  const i=Math.abs(lx)>.12?(lx<0?L:Rt):1-lastTap;lastTap=i;
  const m=stance.aim(ang,ly);requestPunch(i,m.kind,{aim:{ang:m.ang,y:ly}});
}

