/* ───────── Vòng lặp ───────── */
// @ts-nocheck
import {$,REDUCED,lerp,store} from '../core/base.ts';
import {opts} from '../ui/actions.ts';
import {applyLang} from '../core/lang.ts';
import {JOBS,bgJobs,boot,crew,flushVault,jobStep,vaultNew} from '../engine/bake.ts';
import {mat} from '../core/math.ts';
import {PROGS,PSC,bagP,bgP,glc,gloveMesh,isReady,objP,progQ,pumpProgs,queueProgs,sandP,shardP,starP} from '../engine/webgl.ts';
import {resize,updateView,view} from '../engine/view.ts';
import {bag,ko,poseBag,stepBag,stepLift} from '../target/bag.ts';
import {hurtBag,hurtClear,hurtP,stepHurt} from '../target/damage.ts';
import {hands,idlePose,stepHand} from '../stances/hands.ts';
import {STANCES,STANCE_LIST,pickStance,setStance,stance,stepSwap,swap} from '../stances/stance.ts';
import {elCombo,game} from './game.ts';
import {steps,target} from '../target/target.ts';
import {drawFx,stars} from '../engine/fx.ts';
import {queueKit} from '../engine/audio.ts';
import {buildDecal,photo,restorePhoto} from '../target/photo.ts';
import {renderKeys,renderPads,syncSound,tellNews} from '../ui/input.ts';
import {pollPads} from '../ui/gamepad.ts';
import {fetchPack,onPack,retryPacks} from '../engine/packs.ts';
import {BOSSES} from '../bosses/catalog.ts';
import {scene} from './scene.ts';
import {render} from '../engine/render.ts';
import {FINISHERS,fin,stepFinisher} from '../finishers/finisher.ts';
export let prev=performance.now(),acc=0;
// Máy yếu thì hạ độ phân giải. Đo thời gian khung thật và so cùng loại cảnh với nhau (key: null là lúc rảnh, còn lại là đòn kết liễu); không bao giờ đổi cỡ giữa lúc diễn đòn.
// Hạ mà không nhanh hơn thì hạ thêm một nấc (vsync làm tròn nhịp nên một nấc có khi chưa đủ); vẫn không thì trả lại rồi đo lần nữa: vẫn chậm y vậy là trình duyệt tự khoá nhịp (nhớ vào lock), chậm hơn hẳn là do cảnh vừa nặng lên nên hạ tiếp.
// Loại cảnh đã khiến phải hạ mà chạy mượt đủ lâu thì nâng lại một nấc; nâng xong lại phải hạ thì lần sau chờ lâu gấp tám.
// Khung trên SLOW giây là đã thấy khựng (màn hình 60 Hz: rớt chừng một khung trong mười hai). Dưới SMOOTH là coi như mượt.
// Màn hình dọc nặng hơn màn hình ngang (bao và tay to hơn), nên mỗi hướng nhớ mức phân giải và số đo riêng, xem turnPerf().
const SLOW=.018,SMOOTH=.0175;
export const perf={skip:40,n:0,sum:0,top:0,top2:0,key:null,busy:false,trial:null,lock:new Map,why:null,calm:0,wait:1,up:false};
function setQ(q){view.q=q;perf.skip=Math.max(perf.skip,5);perf.calm=0;resize()}
function judge(key,avg){ // avg: thời gian khung trung bình của một cửa sổ đo
  const T=perf.trial,q=view.q;
  if(T&&T.key===key){perf.trial=null;
    if(T.back){if(avg>T.b*1.1)setQ(T.q*.78);else perf.lock.set(key,avg);return}
    if(avg>=T.a*.9&&avg>=SMOOTH){const more=!T.deep&&q>.5;perf.trial=more?{...T,deep:true}:{...T,back:true,b:avg};setQ(more?q*.78:T.q);return}}
  if(key&&perf.trial&&!perf.trial.key)return; // phép thử lúc rảnh dở dang thì xong nó đã (lúc rảnh sớm muộn cũng quay lại)
  if(avg>SLOW&&q>.5&&avg>1.2*Math.max(perf.lock.get(null)||0,perf.lock.get(key)||0)){
    if(perf.up){perf.wait*=8;perf.up=false}perf.why=key;perf.trial={key,q:perf.trial?perf.trial.q:q,a:avg};setQ(q*.78)} // phép thử dở dang của cảnh khác thì giữ mức gốc của nó
  else if(key===perf.why){if(q===1||avg>=SMOOTH)perf.calm=0;else if(++perf.calm>=perf.wait*(key?3:18)){perf.up=true;perf.trial=null;setQ(Math.min(1,q/.78))}}
}
const isTall=()=>innerHeight>innerWidth;let wasTall=isTall();const qBy=new Map;
function turnPerf(){ // vừa xoay máy: cất mức của hướng cũ, lấy lại mức của hướng mới (lần đầu thì từ 1), bỏ cửa sổ đang đo dở
  if(isTall()===wasTall)return;const{lock,why,calm,wait,up,trial}=perf;qBy.set(wasTall,{q:trial?trial.q:view.q,lock,why,calm,wait,up});wasTall=isTall();
  const{q,...s}=qBy.get(wasTall)||{q:1,lock:new Map,why:null,calm:0,wait:1,up:false};Object.assign(perf,s,{n:0,sum:0,top:0,top2:0,trial:null,skip:Math.max(perf.skip,20)});view.q=q;
}
function adapt(dt){ // cửa sổ lúc rảnh dài 50 khung; cả lượt diễn đòn là một cửa sổ, xét khi diễn xong
  if(game.busy!==perf.busy||!game.busy&&perf.n>=50){
    const{key,n}=perf,avg=(perf.sum-perf.top-perf.top2)/(n-2),done=!game.busy&&(perf.busy?key&&n>=40:n>=50); // bỏ hai khung lâu nhất: khựng một hai lần không tính
    perf.busy=game.busy;perf.n=perf.sum=perf.top=perf.top2=0;perf.key=null;if(done)judge(key,avg)}
  if(fin.cur)perf.key=fin.cur;
  if(perf.skip>0){perf.skip--;return}
  if(!(dt>0&&dt<1))return; // chuyển tab, máy ngủ
  perf.n++;perf.sum+=dt;if(dt>perf.top){perf.top2=perf.top;perf.top=dt}else if(dt>perf.top2)perf.top2=dt;
}
export function tick(now){
  requestAnimationFrame(tick);
  const real=(now-prev)/1000,raw=Math.min(real,.05);pollPads(now,(now+prev)/2);prev=now; // mô phỏng chỉ đi tối đa .05 giây một khung; adapt() đo thời gian thật
  adapt(real);
  let dt=raw*game.slow;if(game.stop>0){game.stop-=raw;dt=raw*.05}
  game.time+=dt;stepFinisher(raw);
  for(const e of game.script)e.t-=raw;while(game.script.length&&game.script[0].t<=0)game.script.shift().fn();
  acc+=dt;while(acc>1/240){stepBag(1/240);acc-=1/240}
  stepLift(dt);stepHurt(dt);for(const f of steps)f(dt,raw);poseBag();if(ko.on)ko.t+=dt;
  game.quake*=Math.exp(-raw*(game.stop>0?.6:3.4));if(game.quake<.004)game.quake=0;
  game.kv+=((game.kzTo-game.kz)*240-game.kv*17)*raw;game.kz+=game.kv*raw;
  if(game.wave>0&&game.stop<=0&&(game.wave+=raw/.5)>1)game.wave=0;
  for(const h of hands)if(h.smear&&h.phase!=='out'&&(h.smear.a-=raw*9)<=0)h.smear=null;
  const decay=Math.exp(-raw*9);game.shake*=decay;game.flash*=Math.exp(-raw*8);game.lean*=Math.exp(-raw*6);
  game.spin=lerp(game.spin,game.busy&&!bag.move?1.6:.035,1-Math.exp(-raw*3));if(!REDUCED)game.rot+=game.spin*raw;
  game.heat=lerp(game.heat,game.busy&&!bag.move?1:target.heat(),1-Math.exp(-raw*7));
  const s=opts.shake?game.shake*.05:0,t=now*.001;
  view.cam=[game.lean*.05+Math.sin(t*71)*s,Math.sin(t*89+1)*s,5-Math.min(game.flash,1)*(opts.shake?.10:0)];view.roll=opts.shake?game.lean*-.018:0;view.pitch=0;
  if(opts.shake){const q=game.quake,n=(a,b)=>Math.sin(t*a)*.62+Math.sin(t*b+1.7)*.38;
    view.cam[0]+=n(67,113)*q*.20;view.cam[1]+=n(79,127)*q*.24;view.cam[2]+=game.kz;view.roll+=n(59,101)*q*.045}
  if(target.camera&&!fin.cur)target.camera();
  if(fin.cur&&fin.cur.cam)fin.cur.cam();
  updateView(raw);
  stepSwap(raw);for(const s of STANCE_LIST)if(s.step&&s.busy())s.step(dt,raw);
  for(const h of hands)stepHand(h,dt,game.time);
  if(game.combo&&now-game.last>1400){game.combo=0;elCombo.classList.remove('on');store.set('best',game.best)}
  if(photo.dirty)buildDecal();
  for(let i=stars.length-1;i>=0;i--)if((stars[i].t+=raw)>stars[i].life)stars.splice(i,1);
  warmNext(now);render();drawFx(raw);
}
glc.addEventListener('webglcontextlost',e=>{e.preventDefault();location.reload()});
addEventListener('resize',()=>{turnPerf();resize()});
document.addEventListener('visibilitychange',()=>{if(document.hidden)store.set('best',game.best);prev=performance.now()});

// vẽ nháp trước khung đầu: thế đang dùng, bao vỡ và dấu hư chỉ hiện lúc đấm hay K.O, để lần đầu không bị khựng
function warmCore(){const undo=stance.warm&&stance.warm();hurtBag('slash',0,0,1,.1,.1,1);poseBag();ko.on=true;ko.M=mat([1,0,0],[0,1,0],[0,0,1],[0,0,0]);hands[1].smear={a:0,pts:[[0,0,0]]};render();ko.on=false;hands[1].smear=null;hurtClear();if(undo)undo();stance.warmed=true}
/* Vẽ nháp thế và finisher còn lại: mỗi lần một cái, lúc rảnh, ngay trước render() nên bị khung thật đè lên, không thấy */
let warmList=[],warmAt=0;
export const loopTest={calm(){warmList=[];warmAt=1e15},clock(t){prev=t}}; // cho bộ kiểm tra, xem src/test-hook.ts
function warmOne(){ // trả về false nếu chưa có cái nào sẵn sàng
  warmList=warmList.filter(x=>!x.warmed);const i=warmList.findIndex(isReady);if(i<0)return false;
  const x=warmList.splice(i,1)[0],isFin=FINISHERS[x.id]===x,t=fin.t;if(isFin)fin.cur=x;
  const undo=x.warm();render();fin.cur=null;fin.t=t;if(undo)undo();return x.warmed=true;
}
function warmNext(now){ // một lần nháp có thể làm khựng một khung: đòn và thế đang gán thì làm sớm, còn lại đợi lúc đang mở bảng Cài đặt, hoặc đã 2,5 giây không đấm
  if(!warmList.length||now<warmAt||game.busy||fin.cur||swap.to)return;
  const calm=$('dialog[open]')?0:warmList.some(x=>need.includes(x)&&isReady(x))?600:2500;if(performance.now()-Math.max(game.last,boot.in)<calm)return;
  if(warmOne()){warmAt=now+(calm>600?700:150);perf.skip=Math.max(perf.skip,5)}
}
// ready() của finisher vừa hỏi vừa khởi động việc tải (ảnh): hỏi ngay sau khung đầu, chưa xong thì hỏi lại. Chưa true thì warmNext chưa vẽ nháp đòn đó
const pollReady=list=>{const left=list.filter(x=>x.ready&&!x.ready());if(left.length)setTimeout(pollReady,100,left)};
syncSound();applyLang();resize();view.inset=view.insetTo;updateView(0);
for(const h of hands)h.pose=idlePose(h,0);
/* Màn hình loading: chỉ đợi những gì cần để chơi ngay (need): thế đang dùng và ba đòn đang gán, gồm shader, lưới và tiếng (lấy từ kho hoặc luồng phụ dựng, xem src/engine/bake.ts), rồi vẽ nháp từng cái.
   Gói, đòn và thế còn lại làm tiếp ở nền sau khi vào game. Quá 4 giây thì hiện nút Chơi luôn, chỉ cần core (shader dùng ngoài finisher, găng, shader và lưới của thế đang dùng) */
queueKit(opts.kit);
let want=STANCES[opts.stance];const order=[...new Set([want,...opts.fins.map(id=>FINISHERS[id]).filter(Boolean),...STANCE_LIST,...Object.values(FINISHERS)])]; // want: thế đã chọn. Gói của nó chưa về thì đang cầm tạm Boxing
let need=order.filter(x=>x===want||opts.fins.includes(x.id)),core=[],needProgs=[],needAll=0;const counted=new WeakSet,needJob=j=>j.id===''||j.id==='glove'||need.some(x=>x.id===j.id);
const needW=()=>JOBS.reduce((s,j)=>s+(needJob(j)?j.w:0),0),needPacks=()=>(PSC?need:order).filter(x=>x.pack&&x.pack.bad<2); // không có PSC thì mỗi shader dịch là một lần khựng, nên tải và dịch hết ở đây
function plan(){ // tính lại phải đợi những gì: gọi lúc đầu và mỗi khi một gói về, vì shader và việc dựng của đòn nằm trong gói
  core=[bagP,objP,bgP,starP,shardP,sandP,hurtP,...want.progs||[]];needProgs=[...new Set([...core,...(PSC?need:order).flatMap(x=>x.progs||[]),...PSC?[]:PROGS])];
  for(const j of JOBS)if(needJob(j)&&!counted.has(j)){counted.add(j);needAll+=j.w}
  const rank=id=>{const i=order.findIndex(x=>x.id===id);return id==='glove'?-2:i<0?.5:i};JOBS.sort((a,b)=>rank(a.id)-rank(b.id)||a.snd-b.snd); // găng, thế đang dùng, tiếng dùng chung, rồi theo thứ tự trên; lưới trước tiếng sau
  core.forEach(P=>P.urgent=true);queueProgs(needProgs); // core đứng đầu hàng; gửi cả loạt cùng lúc thì vào game sớm hơn là đợi core xong mới gửi tiếp (đã đo)
}
onPack(x=>{
  if(x===want){setStance(x);renderPads();renderKeys()}
  if(boot.on){plan();if(coreUp&&x.warm)warmList.push(x);return}
  queueProgs([...PROGS].sort((a,b)=>a.slow-b.slow));bgJobs();pollReady([x]);if(x.warm)warmList.push(x);if(x.id===opts.stance)backTo(x);
});
// Vào game rồi gói của thế đã chọn mới về: đợi lúc nghỉ tay ở phần luyện tập thì cầm lại, trừ khi người chơi đã chọn thế khác
function backTo(x){if(opts.stance!==x.id||stance===x)return;if(!isReady(x)||game.busy||swap.to||scene.now.id!=='training'||performance.now()-game.last<600)setTimeout(backTo,300,x);else pickStance(x.id)}
const getPack=x=>fetchPack(x).then(ok=>{if(!ok&&x.pack.bad<2)setTimeout(getPack,800,x)});
/* Vào game rồi mới tải nốt các gói khác, mỗi lần một gói, lúc không đánh, boss trước. Trình duyệt bật tiết kiệm dữ liệu thì chỉ tải khi người chơi chọn tới */
let restT=0,restWait=0;
function restPacks(){
  clearTimeout(restT);if(navigator.connection?.saveData&&!opts.fins.includes('random'))return;
  const left=[...Object.values(BOSSES),...order].filter(x=>x.pack),x=left.find(x=>!x.pack.bad);
  if(!x){if(left.some(x=>x.pack.bad<4))restT=setTimeout(()=>{const y=left.filter(x=>x.pack&&x.pack.bad<4).sort((a,b)=>a.pack.bad-b.pack.bad)[0];if(y)fetchPack(y).then(restPacks)},5000);return} // gói hỏng thì 5 giây sau thử lại, tối đa bốn lần. Có mạng lại (online) hay người chơi chọn tới thì lại thử
  if(game.busy||performance.now()-game.last<600&&++restWait<20){restT=setTimeout(restPacks,200);return}
  restWait=0;fetchPack(x).then(()=>{restT=setTimeout(restPacks,50)});
}
addEventListener('online',()=>{retryPacks();if(!boot.on)restPacks()});
let coreUp=false,loadIdle=0,loadPct=0;const loadChan=new MessageChannel(); // MessageChannel: nhường cho trình duyệt mà không bị bóp nhịp như setTimeout khi tab ẩn
const rankProg=P=>{const i=order.findIndex(x=>(x.progs||[]).includes(P));return(i<0?99:i)+(P.slow?200:0)}; // đòn đứng trước dịch trước, shader lâu nhất để cuối
function loadStep(){
  if(!boot.on)return;pollPads(performance.now(),0);const t=performance.now(),spare=()=>performance.now()-t<20;
  if(!crew.ok&&need!==order){need=order;plan();needPacks().forEach(getPack)} // luồng phụ hỏng giữa chừng
  if(want.pack&&want.pack.bad>1){need=need.filter(x=>x!==want);want=stance;plan()} // mất mạng giữa chừng: chơi tạm bằng Boxing, cài đặt vẫn nhớ thế đã chọn
  const packs=needPacks().length>0;
  if(!coreUp&&!want.pack&&core.every(P=>P.ready)&&gloveMesh&&!JOBS.some(j=>j.id===want.id&&!j.snd)){coreUp=true;updateView(0);warmCore();warmList=need.filter(x=>x.warm&&!x.warmed)}
  let work=false;while(spare()&&jobStep())work=true;if(vaultNew.length>8)flushVault();
  const jobs=JOBS.some(needJob),progs=needProgs.some(P=>!P.ready&&!P.failed),drawn=coreUp&&spare()&&warmOne(),all=need.filter(x=>x.warm).length||1;
  if(!packs&&!progs&&!boot.rest){boot.rest=true;progQ.push(...PROGS.filter(P=>!P.h&&!progQ.includes(P)).sort((a,b)=>rankProg(a)-rankProg(b)));pumpProgs()}
  const pct=(packs?.5:1)*(.4*needProgs.filter(P=>P.ready||P.failed).length/needProgs.length+.45*(1-needW()/needAll)+.15*(coreUp?1-warmList.length/all:0));
  if(pct>loadPct+.004){loadPct=pct;$('#loadBar').firstChild.style.transform='translateX('+(pct*100-100).toFixed(1)+'%)';$('#loadBar').setAttribute('aria-valuenow',Math.round(pct*100))}
  if(coreUp&&t-boot.t0>4000)$('#loadGo').hidden=false;
  if(coreUp&&!packs&&!jobs&&!progs&&!drawn){loadIdle||=t;if(need.every(x=>x.pack||isReady(x))||t-loadIdle>5000){enterGame();return}}else loadIdle=0; // chỉ còn đợi ảnh thì đợi tối đa 5 giây
  if(work||drawn)loadChan.port2.postMessage(0);else setTimeout(loadStep,12);
}
function enterGame(){
  if(!boot.on)return;boot.on=false;boot.in=performance.now();const el=$('#load');el.classList.add('out');document.body.classList.remove('loading');setTimeout(()=>el.remove(),400);
  updateView(0);bag.w1[0]=.05;prev=performance.now();warmAt=prev+500;requestAnimationFrame(tick);pollReady(order);warmList=order.filter(x=>x.warm&&!x.warmed);if(!boot.rest){boot.rest=true;queueProgs(order.flatMap(x=>x.progs||[]).concat(PROGS))}bgJobs();restT=setTimeout(restPacks,300);setTimeout(offline,1500);tellNews();
}
plan();needPacks().forEach(getPack);loadChan.port1.onmessage=loadStep;$('#loadGo').onclick=enterGame;restorePhoto();loadStep();

/* Cài lên máy / chơi offline khi mở qua http(s). sw.js lưu cả game, nên chỉ gọi sau khi vào game, để không giành mạng với lúc loading */
function offline(){if(/^https?:$/.test(location.protocol)&&'serviceWorker'in navigator)navigator.serviceWorker.register('sw.js').catch(()=>{})}
if(/^https?:$/.test(location.protocol)){
  for(const[r,h]of[['manifest','manifest.webmanifest'],['icon','icon-192.png?v=2'],['apple-touch-icon','icon-180.png?v=2']]){const l=document.createElement('link');l.rel=r;l.href=h;document.head.append(l)}
}
