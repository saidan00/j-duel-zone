/* ───────── Vòng lặp ───────── */
let prev=performance.now(),acc=0;
// Máy yếu thì hạ độ phân giải; nếu hạ mà không nhanh hơn (trình duyệt tự khoá 30fps) thì trả lại như cũ
const perf={skip:40,n:0,sum:0,was:0,q:1,done:false};
function adapt(raw){
  if(perf.done||perf.skip-->0)return;
  perf.sum+=raw;if(++perf.n<50)return;const avg=perf.sum/perf.n;perf.n=perf.sum=0;perf.skip=5;
  if(perf.was&&avg>perf.was*.9){view.q=perf.q;perf.done=true;resize()}
  else if(avg>.022&&view.q>.5){perf.was=avg;perf.q=view.q;view.q*=.78;resize()}
}
function tick(now){
  requestAnimationFrame(tick);
  const raw=Math.min((now-prev)/1000,.05);prev=now;
  adapt(raw);
  let dt=raw*game.slow;if(game.stop>0){game.stop-=raw;dt=raw*.05}
  game.time+=dt;stepFinisher(raw);
  for(const e of game.script)e.t-=raw;while(game.script.length&&game.script[0].t<=0)game.script.shift().fn();
  acc+=dt;while(acc>1/240){stepBag(1/240);acc-=1/240}
  stepLift(dt);stepHurt(dt);poseBag();if(ko.on)ko.t+=dt;
  game.quake*=Math.exp(-raw*(game.stop>0?.6:3.4));if(game.quake<.004)game.quake=0;
  game.kv+=((game.kzTo-game.kz)*240-game.kv*17)*raw;game.kz+=game.kv*raw;
  if(game.wave>0&&game.stop<=0&&(game.wave+=raw/.5)>1)game.wave=0;
  for(const h of hands)if(h.smear&&h.phase!=='out'&&(h.smear.a-=raw*9)<=0)h.smear=null;
  const decay=Math.exp(-raw*9);game.shake*=decay;game.flash*=Math.exp(-raw*8);game.lean*=Math.exp(-raw*6);
  game.spin=lerp(game.spin,game.busy&&!bag.move?1.6:.035,1-Math.exp(-raw*3));if(!REDUCED)game.rot+=game.spin*raw;
  game.heat=lerp(game.heat,game.busy&&!bag.move?1:Math.pow(game.rage/100,3)*.8,1-Math.exp(-raw*7));
  const s=opts.shake?game.shake*.05:0,t=now*.001;
  view.cam=[game.lean*.05+Math.sin(t*71)*s,Math.sin(t*89+1)*s,5-Math.min(game.flash,1)*(opts.shake?.10:0)];view.roll=opts.shake?game.lean*-.018:0;view.pitch=0;
  if(opts.shake){const q=game.quake,n=(a,b)=>Math.sin(t*a)*.62+Math.sin(t*b+1.7)*.38;
    view.cam[0]+=n(67,113)*q*.20;view.cam[1]+=n(79,127)*q*.24;view.cam[2]+=game.kz;view.roll+=n(59,101)*q*.045}
  if(fin.cur&&fin.cur.cam)fin.cur.cam();
  updateView(raw);
  stepSwap(raw);for(const s of STANCE_LIST)if(s.step&&s.busy())s.step(dt,raw);
  for(const h of hands)stepHand(h,dt,game.time);
  if(game.combo&&now-game.last>1400){game.combo=0;elCombo.classList.remove('on');store.set('best',game.best)}
  if(photo.dirty)buildDecal();
  for(let i=stars.length-1;i>=0;i--)if((stars[i].t+=raw)>stars[i].life)stars.splice(i,1);
  render();drawFx(raw);
}
glc.addEventListener('webglcontextlost',e=>{e.preventDefault();location.reload()});
addEventListener('resize',resize);
document.addEventListener('visibilitychange',()=>{if(document.hidden)store.set('best',game.best);prev=performance.now()});

// chạy trước các shader chỉ dùng lúc K.O, để lần đầu không bị khựng
function warmUp(){for(const s of STANCE_LIST)if(s.warm)s.warm();poseBag();ko.on=true;ko.M=mat([1,0,0],[0,1,0],[0,0,1],[0,0,0]);hands[1].smear={a:0,pts:[[0,0,0]]};render();ko.on=false;hands[1].smear=null;for(const s of STANCE_LIST)if(s.cool)s.cool();
  for(const f of Object.values(FINISHERS))if(f.warm){fin.cur=f;f.warm();render()}fin.cur=null;fin.t=0}
syncSound();applyLang();resize();view.inset=view.insetTo;updateView(0);
for(const h of hands)h.pose=idlePose(h,0);
warmUp();bag.w1[0]=.05;restorePhoto();requestAnimationFrame(tick);

setTimeout(()=>queueKit(opts.kit),300); // dựng bộ tiếng ngay sau khi hình đã hiện

/* Cài lên máy / chơi offline khi mở qua http(s) */
if(/^https?:$/.test(location.protocol)){
  for(const[r,h]of[['manifest','manifest.webmanifest'],['icon','icon-192.png?v=2'],['apple-touch-icon','icon-180.png?v=2']]){const l=document.createElement('link');l.rel=r;l.href=h;document.head.append(l)}
  if('serviceWorker'in navigator)navigator.serviceWorker.register('sw.js').catch(()=>{});
}
