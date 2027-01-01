/* ───── Đấu thử: luật đỡ, parry và các bậc hype ─────
   Chế độ riêng, bật bằng nút trên góc phải; tắt thì bao cát y như cũ. Thân đối thủ ở src/bosses/wooden/body.ts, tiếng ở src/bosses/wooden/sound.ts.
   Đối thủ đánh theo chuỗi nhịp: lấy đà (wind) → chớp sáng báo trước đúng DU.TELL giây → tung (strike) → chạm. Bấm đỡ sát lúc chạm là parry, giữ từ trước là đỡ.
   Bậc hype: 1 đấm trúng · 2 parry · 3 parry chuẩn, phá thế · 4 đổi giai đoạn · 5 kết liễu bằng finisher.
   duel.clk chạy theo giờ của cảnh (chậm khi quay chậm, gần đứng khi khựng hình), nên cửa sổ parry luôn khớp với hình đang thấy */
// @ts-nocheck
import {$,REDUCED,clamp,lerp,rnd} from '../../core/base.ts';
import {ACTIONS,binds,opts} from '../../ui/actions.ts';
import {tr} from '../../core/lang.ts';
import {add,m3tv,mix3,mul,norm,sub} from '../../core/math.ts';
import {BR,bgVAO,gl,glc,hurry,isReady} from '../../engine/webgl.ts';
import {measureInset,project,pxPerUnit,view} from '../../engine/view.ts';
import {LIFT,bag,pendulum,weigh} from '../../target/bag.ts';
import {setTarget,stage,steps} from '../../target/target.ts';
import {hurtClear} from '../../target/damage.ts';
import {clonePose,hands} from '../../stances/hands.ts';
import {KINDS,swap} from '../../stances/stance.ts';
import {DU_REST,duDraw,duFist,duHash,duKick,duP,duPoseBag,duQuadP,duRig,duSet,duSpring} from './body.ts';
import {game,quake,setRage} from '../../scenes/game.ts';
import {FX,audioOn,bagTarget,duDuck,duPlay,duSong,duSongStop,keyName,live,osLineP,osLines,osSeg,prev,spPx,toast} from '../../late.ts';
import {ease} from '../../core/num.bake.ts';
const DU={HP:420,MY:100,TELL:.27, // máu đối thủ, máu mình, chớp báo trước lúc chạm bao lâu
  EARLY:.17,PERF:.075,LATE:.055, // bấm sớm tối đa bao lâu còn là parry; trong khoảng này là chuẩn; bấm trễ vẫn tính
  SPAM:.26, // bấm dồn nhanh hơn mức này mà cú trước không trúng parry thì cú sau chỉ là đỡ
  AT:[.15,-.03,2.66]}; // nắm đấm của nó chạm tay mình ở đâu (x nhân với bên)
const DU_TELL={fast:[.16,.52,1],heavy:[1,.10,.05]}; // màu chớp báo và nắm đấm lúc lấy đà: đòn nhanh xanh dương, đòn nặng đỏ
export const DU_HIT={ // type: nhanh hay nặng, wind: lấy đà, strike: tung, dmg: máu mất, st: thể lực mất khi đỡ, post: thế của nó mất khi bị parry, w: độ nặng của lò xo lúc lấy đà
  jab:{type:'fast',wind:.52,strike:.11,dmg:9,st:12,post:15,w:15},
  hook:{type:'heavy',wind:.62,strike:.15,dmg:14,st:20,post:20,w:12},
  slam:{type:'heavy',wind:.98,strike:.16,dmg:24,st:38,post:30,w:8.5}
};
export const DU_MOVES={jab:['jab'],slam:['slam'],combo:['jab',['jab',.31],['hook',.44]],flurry:['jab',['jab',.25],['jab',.25],['slam',.70]],feint:[['slam',1.42]]}; // [đòn, lấy đà riêng]
const DU_TEACH=['jab','jab','slam','combo'],DU_BAG1=['jab','slam','combo','combo'],DU_BAG2=['combo','flurry','flurry','slam','feint'];
const DU_HOT=[[1,.36,.05],[1,.07,.04]];
export const duel={id:'duel',on:false,get progs(){return[duP,duQuadP,osLineP]},state:'idle',t:0,wait:1,clk:0,rate:1,raw:0,phase:1,round:0,hp:DU.HP,post:0,my:DU.MY,st:100,hype:0,
  seq:[],bi:0,bt:0,side:1,n:0,last:'',told:false,from:null,hit:null,press:-9,used:-9,spam:false,guard:false,hold:0,stun:0,quiet:0,
  hot:[...DU_HOT[0]],core:1,white:0,crack:0,fist:[0,0],glow:[DU_TELL.fast,DU_TELL.fast],slow:0,cz:0,czTo:0,cr:0,lines:0,fx:[],seen:{}};

/* Card đồ hoạ chỉ thật sự dựng shader ở lần vẽ đầu (trên AMD khựng tới .4 giây), nên vẽ mồi mọi hiệu ứng ở ngoài khung hình lúc đối thủ còn đang rơi, đừng để rơi trúng cú parry đầu tiên */
function duWarm(){const at=()=>[0,-40,0];for(const k of[0,1,2])duel.fx.push({k,at,r:.1,t:0,life:.3,a:0,c:[1,1,1]});duel.fx.push({k:9,at,n:6,v:.1,c:[1,1,1],s:0,t:0,life:.3,sd:1});duel.lines=.01}
/* ── Vào, ra, hiệp mới ── */
const duEl={box:$('#duel'),hp:$('#duHp'),lag:$('#duLag'),post:$('#duPost'),my:$('#duMy'),st:$('#duSt'),mine:$('#duMine'),tip:$('#duTip'),end:$('#duEnd')};
export function duToggle(){
  audioOn();if(game.busy||swap.to){toast(tr('duBusy'));return}
  if(!duel.on&&!isReady(duel)){hurry(duel);toast(tr('duLoading'));return}
  duel.on=!duel.on;setTarget(duel.on?duTarget:bagTarget);document.body.classList.toggle('dueling',duel.on);duEl.box.hidden=!duel.on;$('#btnDuel').setAttribute('aria-pressed',duel.on);duGuard(false);duHandsBack();
  Object.assign(duel,{round:0,slow:0});game.slow=1;duel.n=0;duReset();measureInset();duSongStop();setRage(0);hurtClear();
  if(duel.on)duWarm();game.busy=true;bag.lift=LIFT;bag.lv=0;bag.move=-1; // đối thủ hay bao mới rơi xuống; stepLift() mở khoá khi chạm đất rồi gọi duLand()
}
function duReset(){Object.assign(duel,{state:'drop',t:0,phase:1,hp:DU.HP,post:0,my:DU.MY,st:100,hype:0,seq:[],hit:null,press:-9,used:-9,stun:0,white:0,crack:0,core:1,fist:[0,0],cz:0,czTo:0,cr:0,fx:[],hot:[...DU_HOT[0]]});
  duRig.x=[...DU_REST];duRig.v.fill(0);duRig.w=11;duSet({});duEl.end.hidden=true;duTip('')}
function duLand(){ // vừa chạm đất
  if(duel.state==='fin')duel.round++;duReset();setRage(0);duKick(1,-2.2);duKick(4,2.2);duGo('idle');duel.wait=1.1;
  duWord(duel.round?tr('duRound',duel.round+1):tr('duName'),0,.55,.9,'#fff');if(!duel.seen.parry)duTip(tr(document.body.dataset.input==='touch'?'duTipTouch':'duTipKeys',keyName(binds.guard)));
}
export const duGo=s=>{duel.state=s;duel.t=0};
const duTip=s=>{duEl.tip.textContent=s;duEl.tip.hidden=!s};
const duSpeed=()=>(duel.phase>1?1.14:1)*(1+Math.min(duel.round,5)*.06);

/* ── Tay mình lúc đỡ ── */
export function duGuard(on){
  const D=duel;if(!on){D.guard=false;return}
  if(D.state==='lose'){if(D.t>.5)duAgain();return}
  if(!D.on||game.busy||swap.to||D.stun>0)return;
  const now=D.clk+clamp((performance.now()-prev)/1000,0,.05)*D.rate; // tính cả phần lẻ từ khung hình trước tới lúc bấm
  D.spam=now-D.press<DU.SPAM&&D.used!==D.press;D.press=now;D.guard=true;D.hold=.15;
  for(const h of hands)duRaise(h);if(live())duPlay('raise',.5);if(D.hit)duResolve();
}
function duRaise(h){if(h.phase==='guard')return;h.phase='guard';h.queue=h.smear=null;h.gb=clonePose(h.pose);h.gk??=[0,0,0]}
function duHandsBack(){for(const h of hands)if(h.phase==='guard'){h.cmd={kind:'straight',K:KINDS.straight,power:1,speed:1};h.from=clonePose(h.pose);h.phase='back';h.t=0}}
export function duHand(h){ // gọi trong stepHand(): tay lên che mặt thật nhanh, trúng đòn thì bật đi rồi tự về
  const d=2.02,hh=view.tan*d,hw=hh*view.aR,s=h.s,raw=duel.raw,e=1-Math.exp(-raw*34),b=h.gb,low=1-clamp(duel.st/40,0,1);
  b.pos=mix3(b.pos,[s*Math.min(.235,hw*.48),(-.30-.16*low-(view.aR<.8?.20:0))*hh,5-d],e);b.f=norm(mix3(b.f,[-s*.20,.93,-.30],e));b.u=norm(mix3(b.u,[s*.50,.32,.80],e));
  h.gk=mul(h.gk,Math.exp(-raw*8.5));h.pose={pos:add(b.pos,h.gk),f:norm(add(b.f,[h.gk[0]*.9,0,-Math.abs(h.gk[1])*.6])),u:b.u};
}
const duKnock=(s,v)=>{for(const h of hands)if(h.phase==='guard'){const k=s===0||h.s===s?1:.35;h.gk=add(h.gk,mul([h.s*v[0],v[1],v[2]],k))}};

/* ── Đòn đánh của đối thủ ── */
function duAttack(){
  const D=duel,l=D.phase>1?DU_BAG2:DU_BAG1;let m;if(D.n<DU_TEACH.length&&!D.round)m=DU_TEACH[D.n];else do m=l[Math.random()*l.length|0];while(m===D.last&&Math.random()<.7);
  D.n++;D.last=m;D.seq=DU_MOVES[m].map(b=>{const[k,w]=Array.isArray(b)?b:[b];return{k,K:DU_HIT[k],wind:w||DU_HIT[k].wind}});D.bi=0;D.side=Math.random()<.5?-1:1;duGo('atk');duBeat();
}
export function duBeat(){ // vào tư thế lấy đà của nhịp này
  const D=duel,b=D.seq[D.bi],s=b.s=D.side;D.side=-s;D.glow[s<0?0:1]=DU_TELL[b.K.type];D.bt=0;D.told=false;D.from=null;duRig.w=b.K.w*(D.bi?1.35:1);
  const F={[s<0?'L':'R']:b.k==='jab'?[s*.92,.50,-.02]:b.k==='hook'?[s*1.20,.30,.10]:[s*.46,1.52,-.20],[s<0?'R':'L']:b.k==='slam'?[-s*.16,1.44,-.06]:[-s*.24,.56,.62]};
  duSet({root:b.k==='slam'?[-s*.04,.10,-.34]:[s*.05,-.05,-.16],turn:b.k==='jab'?[s*.50,-.02,s*.04]:b.k==='hook'?[s*.82,.04,-s*.14]:[s*.14,-.30,0],head:b.k==='slam'?[-.10,0]:[.06,-s*(b.k==='hook'?.62:.38)],...F});
  if(live())duPlay(b.k==='slam'?'heave':'creak',b.k==='slam'?.7:.35,b.s*.4);
}
function duStepAtk(dt){
  const D=duel,b=D.seq[D.bi],i=b.s<0?0:1,K=b.K,end=b.wind+K.strike;D.bt+=dt*duSpeed();D.fist[i]=Math.max(D.fist[i],ease(D.bt,b.wind*.15,b.wind));
  if(!D.told&&D.bt>=end-DU.TELL*duSpeed()){D.told=true;D.fx.push({k:0,at:()=>duFist(i),r:K.type==='heavy'?1.5:1.25,t:0,life:.27,a:b.s*.25,c:DU_TELL[K.type]});if(live())duPlay('tell',K.type==='heavy'?.75:.5,b.s*.5,K.type==='heavy'?.72:1)}
  if(D.bt<b.wind)return -1;
  const to=()=>m3tv(bag.M,sub([b.s*DU.AT[0],DU.AT[1],DU.AT[2]],bag.pos));
  if(!D.from){D.from=duRig.x.slice(8+i*3,11+i*3);duRig.w=24;const s=b.s;
    duSet({root:[s*.02,b.k==='slam'?-.10:-.04,b.k==='slam'?1.12:.98],turn:b.k==='jab'?[-s*.52,.24,0]:b.k==='hook'?[-s*.60,.20,s*.10]:[-s*.10,.50,0],head:b.k==='slam'?[-.25,0]:[-.10,s*.36],[s<0?'R':'L']:b.k==='slam'?[-s*.30,.30,.70]:[-s*.34,.34,.40]});
    if(live())duPlay('swing',b.k==='slam'?1:.7,b.s*.5,b.k==='slam'?.78:b.k==='hook'?.92:1.12)}
  const p=clamp((D.bt-b.wind)/K.strike,0,1),e=Math.pow(p,1.9),A=D.from,T=to(),c=b.k==='hook'?[b.s*1.25,.10,1.35]:b.k==='slam'?[b.s*.20,1.55,1.15]:add(mix3(A,T,.5),[b.s*.10,-.02,0]),u=1-e;
  const P=[0,1,2].map(j=>u*u*A[j]+2*u*e*c[j]+e*e*T[j]);for(let j=0;j<3;j++){duRig.x[8+i*3+j]=P[j];duRig.v[8+i*3+j]=0}
  if(p>=1&&!D.hit){D.hit={b,i,at:D.clk};duResolve()}else if(D.hit&&D.clk-D.hit.at>=DU.LATE)duResolve(true);
  return D.state==='atk'&&D.seq[D.bi]===b?i:-1;
}
function duResolve(over){ // chạm rồi: parry, đỡ hay dính. over: đã hết phần châm chước bấm trễ
  const D=duel,{b,i,at}=D.hit,d=at-D.press;
  if(!D.spam&&D.press!==D.used&&d<=DU.EARLY&&d>=-DU.LATE){D.used=D.press;D.hit=null;duParry(b,i,Math.abs(d-.01)<=DU.PERF);return}
  if(D.guard||D.hold>0){D.hit=null;duBlock(b,i);return}
  if(over){D.hit=null;duHurt(b,i)}
}
function duNext(rest){ // sang nhịp kế, hết chuỗi thì hở sườn rest giây
  const D=duel;if(D.state!=='atk')return;if(++D.bi<D.seq.length){duBeat();return}duGo('open');D.wait=rest;duRig.w=9;duSet({root:[0,-.06,.10],turn:[0,.22,0],head:[.18,0],L:[-.40,.10,.42],R:[.42,.12,.40]})}

/* ── Kết quả từng nhịp ── */
function duWord(s,x,y,k,fill,life=.62){const c=project([x,y,0]);FX.push({k:'word',s,x:clamp(c[0],view.W*.31,view.W*.69),y:Math.max(view.aR<.8?275:150,c[1]),size:Math.min(pxPerUnit(BR)*.46*k,view.W*.115*k),rot:rnd(-.08,.08),t:0,life,fill})}
function duFlash(at,o){duel.fx.push({at:()=>at,t:0,life:.3,a:0,c:[1,.75,.35],...o})}
function duSparks(at,n,v,c,s=0){duel.fx.push({k:9,at:()=>at,n,v,c,s,t:.035,life:.6,sd:Math.random()*99})}
function duSlow(k,t){if(REDUCED)k=Math.max(k,.6);game.slow=k;duel.slow=t} // t: giây ngoài đời
const duBuzz=(...a)=>{if(navigator.vibrate&&document.body.dataset.input==='touch')navigator.vibrate(a)};
function duParry(b,i,perfect){
  const D=duel,s=b.s,at=[s*DU.AT[0],DU.AT[1]+.05,DU.AT[2]+.05],last=D.bi===D.seq.length-1,slam=b.k==='slam';D.seen.parry=(D.seen.parry||0)+1;if(D.seen.parry===3)duTip('');
  D.hype=Math.min(99,D.hype+(perfect?24:13));D.quiet=0;D.st=Math.min(100,D.st+(perfect?40:18));D.post+=b.K.post*(perfect?1.7:1);D.white=perfect?.7:.4;
  duKnock(slam?0:s,slam?[.26,.34,-.30]:[.30,.20,-.34]);duKick(8+i*3,s*(slam?7:11),slam?11:7,perfect?-19:-13);duKick(3,s*(perfect?6:3.5));duKick(2,perfect?-5.5:-3.2);duKick(4,perfect?-4.5:-2.4);duKick(6,-2.5);
  duSparks(at,perfect?64:30,perfect?6.2:4,perfect?[1,.86,.50]:[1,.62,.22],s);duFlash(at,{k:2,r:perfect?.62:.42,life:.10,c:perfect?[.7,.88,1]:[1,.66,.26]});duFlash(at,{k:0,r:perfect?1.75:.95,life:perfect?.30:.20,a:rnd(-.5,.5),c:perfect?[.72,.88,1]:[1,.80,.42]});
  game.stop=Math.max(game.stop,perfect?.13:.075);game.flash=Math.max(game.flash,perfect?.25:.18);if(opts.shake)game.quake=Math.max(game.quake,perfect?.34:.18);
  const broke=D.post>=100;
  if(perfect){D.fx.push({k:1,at:()=>at,r:2.5,t:0,life:.42,a:0,c:[.45,.72,1]});D.lines=1;stage.blink=1;if(!REDUCED){D.czTo=.52;D.cr=s*.085}duWord(tr('duPerfect'),-s*.98,.52,1.05,'#ffe15a');duBuzz(18,30,70);if(!broke)duSlow(.26,.36);if(live()){duDuck(.16,.42);duPlay('perfect',1.25)}}
  else{duWord(tr('duParry'),-s*.90,.40,.72,'#fff');duBuzz(28);if(live())duPlay('parry',1.35,s*.3,rnd(.97,1.05))}
  setRage(D.hype);if(broke)duBreak();else duNext(perfect?1.25:.95);
}
export function duBreak(){ // phá thế: cả bộ giáp nứt toác, hở hoàn toàn
  const D=duel;duGo('stag');D.fx=D.fx.filter(q=>q.k!==1);D.post=0;D.crack=1;D.wait=3;D.hype=Math.min(99,D.hype+15);duRig.w=6.5;duSet({root:[0,-.34,.10],turn:[0,.46,.06],head:[.55,.12],L:[-.50,-.42,.30],R:[.52,-.46,.26]});duKick(2,-5);duKick(1,-3);
  duSparks([0,.35,.7],90,5,[1,.55,.15]);D.fx.push({k:1,at:()=>[0,.3,.4],r:3.4,t:0,life:.6,a:0,c:[1,.6,.25]});stage.blink=1;game.flash=Math.max(game.flash,.35);D.lines=1;if(!REDUCED)D.czTo=.95;if(opts.shake)game.quake=Math.max(game.quake,.6);game.stop=Math.max(game.stop,.16);duSlow(.22,.62);
  for(let i=FX.length;i--;)if(FX[i].k==='word')FX.splice(i,1);duWord(tr('duBreak'),0,.62,1.35,'#ff5a4d',.95);duBuzz(40,30,120);if(live()){duDuck(.05,.8);duPlay('break',1.1)}
}
function duBlock(b,i){
  const D=duel,s=b.s,at=[s*DU.AT[0],DU.AT[1],DU.AT[2]+.05];D.st-=b.K.st;D.my-=b.K.dmg*.15;duKnock(b.k==='slam'?0:s,[.05,-.12,.20]);duFlash(at,{k:2,r:.34,life:.10,c:[1,.62,.30]});duSparks(at,9,1.7,[1,.7,.4],s);
  game.stop=Math.max(game.stop,.03);if(opts.shake)game.quake=Math.max(game.quake,b.k==='slam'?.4:.2);game.kv+=b.k==='slam'?1.6:.8;duKick(2,-1);duBuzz(20);if(live())duPlay('block',b.k==='slam'?1.1:.8,s*.3,b.k==='slam'?.82:1);
  if(D.st<=0){D.st=0;D.stun=1;D.guard=false;D.hold=0;D.hype*=.6;duKnock(0,[.5,-.35,.3]);duWord(tr('duTired'),0,.2,.85,'#cfcdf3');if(live())duPlay('hurt',.8,0,.8)}
  setRage(D.hype);if(D.my<=0)duLose();else duNext(.62);
}
function duHurt(b,i){
  const D=duel,s=b.s,k=D.stun>0?1.3:1;D.my-=b.K.dmg*k;D.hype*=.45;D.quiet=0;D.post=Math.max(0,D.post-12);
  game.stop=Math.max(game.stop,.06);if(opts.shake){quake(b.k==='slam'?.95:.6,b.k==='slam'?14:8);game.lean=clamp(game.lean-s*.9,-1,1)}if(!REDUCED)D.cr=-s*(b.k==='slam'?.10:.06);game.kv+=b.k==='slam'?4:2.4;
  for(const h of hands)if(h.phase==='out'||h.phase==='hold'){h.cmd??={K:KINDS.straight};h.from=clonePose(h.pose);h.phase='back';h.t=0;h.queue=null} // đang đấm mà dính thì cú đấm bị ngắt
  duEl.box.classList.remove('ouch');void duEl.box.offsetWidth;duEl.box.classList.add('ouch');duBuzz(90);if(live()){duPlay('hurt',b.k==='slam'?1.15:.9,s*.2,b.k==='slam'?.85:1);duDuck(.45,.3)}
  setRage(D.hype);if(D.my<=0)duLose();else duNext(.5);
}
function duLose(){const D=duel;D.my=0;duGo('lose');D.guard=false;D.hold=0;duHandsBack();duSlow(.25,1);duRig.w=7;duSet({root:[0,.04,.20],turn:[0,-.08,0],head:[-.12,0],L:[-.52,-.10,.28],R:[.52,-.10,.28]});duSongStop();if(live())duPlay('fall',1);duEl.end.hidden=false;duEl.end.innerHTML='';const a=document.createElement('b'),c=document.createElement('span');a.textContent=tr('duLose');c.textContent=tr('duAgain');duEl.end.append(a,c);duTip('')}
function duAgain(){duel.round=0;game.slow=1;duReset();setRage(0);duGo('idle');duel.wait=1}
function duPhase(){ // nửa máu: đổi giai đoạn
  const D=duel;D.phase=2;D.post=0;D.hit=null;D.fist=[0,0];duGo('rage');duRig.w=9;duSet({root:[0,-.22,-.05],turn:[0,.52,0],head:[.5,0],L:[-.20,.12,.52],R:[.20,.12,.52]});D.czTo=REDUCED?0:-.25;duTip('');if(live()){duDuck(.02,.75);duPlay('charge',.9)}
}
function duRoar(){const D=duel;duRig.w=19;duSet({root:[0,.10,.34],turn:[0,-.34,0],head:[-.38,0],L:[-1.02,.62,.20],R:[1.02,.62,.20]});D.hot=[...DU_HOT[1]];D.white=.45;D.core=2;stage.blink=1;game.flash=.5;D.lines=1.3;if(opts.shake)quake(1,14);game.kv+=5;duSlow(.35,.5);
  duSparks([0,.30,.5],110,6,[1,.25,.10]);D.fx.push({k:1,at:()=>[0,.3,.3],r:4.6,t:0,life:.8,a:0,c:[1,.22,.12]});duWord(tr('duPhase'),0,.60,1.25,'#ff5a4d',1.1);duBuzz(200);if(live())duPlay('roar',1.15);duKnock(0,[.25,-.2,.35])}
function duFinish(){ // hết máu: im bặt, chờ finisher
  const D=duel;D.hp=0;D.hit=null;D.fist=[0,0];duGo('finish');D.crack=1;D.hype=100;setRage(100);duRig.w=6;duSet({root:[0,-.30,.02],turn:[0,.34,.05],head:[.50,.10],L:[-.50,-.44,.24],R:[.52,-.48,.20]});duKick(2,-4);duSlow(.20,.8);D.lines=1;if(!REDUCED)D.czTo=.45;game.flash=Math.max(game.flash,.6);if(opts.shake)game.quake=Math.max(game.quake,.5);
  duTip(tr(document.body.dataset.input==='touch'?'duFinTouch':'duFinKeys',ACTIONS.filter(a=>a.fin!=null&&binds[a.id]).map(a=>keyName(binds[a.id])).join(' / ')));duEl.tip.classList.add('hot');duBuzz(60,40,60,40,200);if(live()){duDuck(.0,1.4);duPlay('break',1,0,.8)}
}
const duDeaf=()=>['rage','finish','drop','lose'].includes(duel.state); // lúc này đấm không ăn thua
function duResolveHit(hit){ // tay mình đấm nó mất bao nhiêu máu, bao nhiêu thế
  hit=weigh(hit);  if(duDeaf())return{...hit,result:'hit',damage:0,posture:0,kill:!!hit.final};const open=duel.state==='open',stag=duel.state==='stag';
  return{...hit,result:'hit',damage:3*hit.power*(stag?2.3:open?1.35:.42),posture:(hit.speed>4.5?2.6:1.1)*(open?1.5:1)*(stag?0:1),kill:!!hit.final};
}
/* Cú trúng thuộc loại nào thì võ sĩ gỗ phản ứng ra sao. Chọn theo nhãn effect, không theo tên đòn; nhãn không có ở đây thì theo blunt.
   back: bật ngửa, twist: vặn người, chip: màu vụn bắn ra */
const DU_REACT={
  blunt:{back:1,twist:1},
  slash:{back:.7,twist:1.5,chip:[.75,.62,.40]},
  burn:{back:1.1,twist:.7,chip:[1,.45,.10]},
  crush:{back:-.6,twist:.8},
};
function duReact({effect,at:w,power:p,side:s=0,damage,posture}){ // gọi khi không phải lúc diễn finisher
  const D=duel;if(duDeaf())return;const stag=D.state==='stag',soft=D.state==='atk'?.25:stag?1.25:1;
  D.hp-=damage;D.post+=posture;D.hype=Math.min(stag?99:70,D.hype+(stag?1.6:.5));D.white=Math.max(D.white,stag?.55:.32);
  const{back:b,twist:q,chip}=DU_REACT[effect]||DU_REACT.blunt;duKick(2,-1.5*p*soft*b);duKick(4,-1.3*p*soft*b,s*.7*p*soft*q);duKick(3,s*1.1*p*soft*q);duKick(6,-2*p*soft*b,-s*1.6*p*soft*q);if(chip)duSparks(w,4,1.4,chip);if(stag)duSparks(w,7,2.2,[1,.55,.2]);
  setRage(D.hype);if(D.phase===1&&D.hp<=DU.HP/2){D.hp=DU.HP/2;duPhase()}else if(D.hp<=0)duFinish();else if(D.post>=100&&D.state!=='stag')duBreak();
}

/* ── Mỗi khung hình ── */
function duStep(dt,raw){
  const D=duel;D.raw=raw;stage.dark=clamp(stage.dark+(D.on?raw:-raw)*3,0,1);stage.blink=Math.max(0,stage.blink-raw*(stage.blink>.5?2.6:4));if(!D.on||document.querySelector('dialog[open]'))return; // mở bảng cài đặt thì trận đứng yên
  D.rate=raw>0?dt/raw:1;D.clk+=dt;D.t+=dt;D.hold=Math.max(0,D.hold-raw);D.stun=Math.max(0,D.stun-dt);
  if(D.slow>0&&(D.slow-=raw)<=0){D.czTo=0;if(!game.busy)game.slow=1}
  for(let i=D.fx.length-1;i>=0;i--)if((D.fx[i].t+=raw*(game.stop>0?.45:1))>D.fx[i].life)D.fx.splice(i,1);
  D.cz+=(D.czTo-D.cz)*(1-Math.exp(-raw*(D.czTo?16:6)));D.cr*=Math.exp(-raw*5.5);D.lines=Math.max(0,D.lines-raw*3.2);D.white*=Math.exp(-raw*11);
  const near=ease(D.post,45,100)*.75;D.crack=lerp(D.crack,D.state==='stag'||D.state==='finish'||D.state==='fin'?1:near,1-Math.exp(-raw*5));
  const on=D.state==='finish'?1.4+.9*Math.sin(D.t*9):D.state==='stag'?1.5+.6*Math.sin(D.t*14):D.state==='rage'&&D.t<.95?.15:1+.15*Math.sin(D.t*3);D.core=lerp(D.core,on,1-Math.exp(-raw*7));
  for(const i of[0,1]){const b=D.state==='atk'&&D.seq[D.bi];if(!(b&&(b.s<0?0:1)===i))D.fist[i]*=Math.exp(-raw*9)}
  if(game.busy){ // đang diễn finisher, bao nổ hoặc đối thủ mới đang rơi: đứng thẳng cho finisher nhắm
    if(D.state!=='fin'&&D.state!=='drop'){duGo('fin');D.guard=false;D.hold=0;D.czTo=0;D.fx=[];duEl.tip.classList.remove('hot');duTip('');duSongStop();duRig.w=9;duSet({turn:[0,0,0],head:[.35,0],L:[-.56,-.30,.20],R:[.56,-.30,.20]})}
    if(D.hold<=0)duHandsBack();duSpring(dt);duHud();return}
  let skip=-1;const sp=duSpeed();
  if(D.state==='atk')skip=duStepAtk(dt);
  else if(D.state==='idle'){const t=D.clk,b=Math.sin(t*3.1);duRig.w=8;duSet({root:[Math.sin(t*1.3)*.07,b*.022,Math.sin(t*1.9)*.04],turn:[Math.sin(t*1.3)*.10,.06+b*.012,Math.sin(t*1.3)*-.03],head:[.04,-Math.sin(t*1.3)*.08],L:[-.27,.50+b*.02,.60],R:[.27,.56-b*.02,.54]});if(D.t>=D.wait)duAttack()}
  else if(D.state==='open'){if(D.t>=D.wait/sp){duGo('idle');D.wait=rnd(.45,1)/sp*(D.phase>1?.65:1)}}
  else if(D.state==='stag'){duRig.to[0]=Math.sin(D.t*2.6)*.05;duRig.to[5]=.06+Math.sin(D.t*2.6)*.05;if(D.t>=D.wait){duGo('idle');D.wait=.8;duKick(1,2)}}
  else if(D.state==='rage'){if(D.t<.95){duRig.x[0]+=rnd(-.006,.006)}else if(!D.roared){D.roared=true;duRoar()}if(D.t>2){D.roared=false;D.czTo=0;duGo('idle');D.wait=.5}}
  else if(D.state==='finish'){duRig.to[0]=Math.sin(D.t*1.7)*.06;duRig.to[5]=.05+Math.sin(D.t*1.7)*.06}
  if(D.state!=='rage')D.roared=false;
  duSpring(dt,skip);
  D.quiet+=dt;if(D.quiet>2.5&&D.state!=='finish'&&D.state!=='stag'){D.hype=Math.max(0,D.hype-4*dt);setRage(D.hype)}if(D.quiet>2&&D.state!=='stag')D.post=Math.max(0,D.post-3.5*dt);
  const up=D.guard||D.hold>0;if(!up)D.st=Math.min(100,D.st+30*dt);else D.st=Math.min(100,D.st+7*dt);
  if(up){for(const h of hands)if(h.phase==='idle'||h.phase==='back')duRaise(h)}else duHandsBack();
  duSong();duHud();
}
const duHeat=()=>duel.state==='finish'?1:Math.max(duel.phase>1&&duel.core>.5?.72:0,Math.pow(duel.hype/100,1.6)*.6);
function duCam(){view.cam[2]-=duel.cz;view.cam[1]+=duel.cz*.05;if(opts.shake)view.roll+=duel.cr;if(duel.state==='lose'){const e=ease(duel.t,0,.35);view.cam[1]-=.55*e;view.pitch-=.10*e;if(opts.shake)view.roll+=.12*e}}
function duDrawFx(){ // tia lửa, chớp, vành sóng, vạch tốc độ: trên cả hai tay
  const D=duel;if(!D.fx.length&&D.lines<=0)return;
  osLines(()=>{
    for(const q of D.fx)if(q.k===9){const A=q.at(),H=j=>{const v=Math.sin((j+1)*12.9898+q.sd*7.7)*43758.5453;return v-Math.floor(v)},P=(d,t)=>{const u=(1-Math.exp(-4.2*t))/4.2;return[A[0]+d[0]*u,A[1]+d[1]*u-2.6*t*t,A[2]+d[2]*u]};
      for(let j=0;j<q.n;j++){const a=H(j)*6.283,r=.25+.95*H(j+200),v=q.v*r,d=[Math.cos(a)*v+q.s*v*.35,Math.sin(a)*v+.5,(H(j+400)-.35)*v*.7],L=q.life*(.35+.65*H(j+600)),k=q.t/L;if(k>=1)continue;const t1=q.t,t0=Math.max(0,t1-.045-.03*r);osSeg(spPx(P(d,t0)),spPx(P(d,t1)),.002,.017*(1.2-k),q.c,(1-k*k)*1.4,.8)}}
    if(D.lines>0&&!REDUCED){const W=glc.width,Hh=glc.height,c=spPx([0,.15,1.5]),R=Math.hypot(W,Hh)*.62,f=Math.floor(performance.now()/42);for(let j=0;j<46;j++){const h=duHash(j*3+f*17),a=(j+duHash(j+f*5))/46*6.283,r0=R*(.52+.34*h),x=Math.cos(a),y=Math.sin(a);osSeg([c[0]+x*r0,c[1]+y*r0,Hh*.5],[c[0]+x*R*1.35,c[1]+y*R*1.35,Hh*.5],.0004,.005+.010*duHash(j+f),[1,1,1],Math.min(1,D.lines)*.75,1)}}
  });
  const quads=D.fx.filter(q=>q.k<9);if(!quads.length)return;gl.disable(gl.DEPTH_TEST);gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);gl.useProgram(duQuadP.p);gl.bindVertexArray(bgVAO);
  for(const q of quads){const p=spPx(q.at()),r=q.r*p[2];gl.uniform4f(duQuadP.u.uQ,p[0]/glc.width*2-1,p[1]/glc.height*2-1,r/glc.width*2,r/glc.height*2);gl.uniform4f(duQuadP.u.uS,q.k,q.t/q.life,q.a,1);gl.uniform3fv(duQuadP.u.uC,q.c);gl.drawArrays(gl.TRIANGLE_STRIP,0,4)}
  gl.disable(gl.BLEND);gl.enable(gl.DEPTH_TEST);
}
const duSeen={};let duLagV=1;
function duHud(){const D=duel,set=(k,v)=>{v=Math.round(clamp(v,0,1)*400)/400;if(duSeen[k]!==v){duSeen[k]=v;duEl[k].style.transform=`scaleX(${v})`}};
  const hp=D.hp/DU.HP;duLagV=hp>duLagV?hp:duLagV+(hp-duLagV)*(1-Math.exp(-D.raw*3.5));set('hp',hp);set('lag',duLagV);set('post',D.state==='stag'?1:D.post/100);set('my',D.my/DU.MY);set('st',D.st/100);
  const c=(D.post>70||D.state==='stag'?'near ':'')+(D.my<30?'low ':'')+(D.st<35?'tired ':'')+(D.phase>1?'two ':'');if(duSeen.c!==c){duSeen.c=c;for(const k of['near','low','tired','two'])duEl.box.classList.toggle(k,c.includes(k+' '))}
  const y=Math.round(view.insetTo);if(duSeen.y!==y){duSeen.y=y;duEl.mine.style.bottom=y?y+10+'px':''}}
$('#btnDuel').onclick=duToggle;
for(const t of['blur','pagehide'])addEventListener(t,()=>duGuard(false));
const duStuck=()=>{if(duel.state==='lose'){if(duel.t>.5)duAgain();return true}return duel.stun>0||duel.state==='finish'}; // đang gục, hết sức, hoặc chờ kết liễu thì không đấm được
const duTarget={...pendulum,id:'wooden',training:false,resolve:duResolveHit,react:duReact,pose:duPoseBag,landed:duLand,draw:duDraw,drawFx:duDrawFx,camera:duCam,heat:duHeat,stuck:duStuck,guard:duGuard,guardPose:duHand,noFinisher:()=>duel.state==='finish'?null:'duNoFin'};
steps.push(duStep);
