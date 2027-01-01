/* ───── Trial fight: everything seen and heard ─────
   Only listens to the rules' events, then draws, plays sounds, shakes, slows time. Decides nothing about winning or losing, never changes duel.s.
   Hype levels: 1 punch lands · 2 parry · 3 perfect parry, posture break · 4 phase change · 5 finished with a finisher */
import {$,REDUCED,clamp,rnd} from '../../core/base.ts';
import {ACTIONS,binds,opts} from '../../ui/actions.ts';
import {tr} from '../../core/lang.ts';
import {add,mul} from '../../core/math.ts';
import {BR,bgVAO,gl,glc} from '../../engine/webgl.ts';
import {project,pxPerUnit,spPx,view} from '../../engine/view.ts';
import {stage} from '../../target/target.ts';
import {clonePose,hands} from '../../stances/hands.ts';
import {KINDS} from '../../stances/stance.ts';
import {PRIORITY} from '../../combat/events.ts';
import {TUNING} from '../../combat/rules.ts';
import {battle} from '../../scenes/battle.ts';
import {game,quake,setRage} from '../../scenes/game.ts';
import {DU_REST,duFist,duHash,duKick,duQuadP,duRig,duSet} from './body.ts';
import {DU_AT,DU_HEFT,DU_HOT,DU_TELL,duel} from './state.ts';
import {duHandsBack,duKnock,duRaise} from './guard.ts';
import {FX} from '../../engine/fx.ts';
import {live} from '../../engine/audio.ts';
import {osLines,osSeg} from '../../engine/lines.ts';
import {keyName} from '../../ui/input.ts';
import {duDuck,duPlay,duSongStop} from './sound.ts';
import {ease} from '../../core/num.bake.ts';
import type {Beat,CombatEvents,HitResolved,Side} from '../../combat/events.ts';
import type {Dot,Hand,Move,Program} from '../../target/types.ts';
import type {DuFx} from './types.ts';
type BossHit=HitResolved&{side:Side};
export const duEl={box:$('#duel'),hp:$('#duHp'),lag:$('#duLag'),post:$('#duPost'),my:$('#duMy'),st:$('#duSt'),mine:$('#duMine'),tip:$('#duTip'),end:$('#duEnd')};
const duTip=(s:string)=>{duEl.tip.textContent=s;duEl.tip.hidden=!s};

/* Graphics cards only really build a shader on its first draw (a hitch of up to .4 seconds on AMD), so warm up every effect off screen while the opponent is still falling; don't let it land on the first parry */
export function duWarm(){const at=()=>[0,-40,0];for(const k of[0,1,2])duel.fx.push({k,at,r:.1,t:0,life:.3,a:0,c:[1,1,1]});duel.fx.push({k:9,at,n:6,v:.1,c:[1,1,1],s:0,t:0,life:.3,sd:1});duel.lines=.01}
export function duFresh(){ // the body stands back in guard pose, turn off all unfinished effects
  Object.assign(duel,{white:0,crack:0,core:1,fist:[0,0],cz:0,czTo:0,cr:0,fx:[],hot:[...DU_HOT[0]]});
  duRig.x=[...DU_REST];duRig.v.fill(0);duRig.w=11;duSet({});duEl.end.hidden=true;duTip('')}

/* ── Tools ── */
function duWord(s:string,x:number,y:number,k:number,fill:string,life=.62){const c=project([x,y,0]);(FX as Dot[]).push({k:'word',s,x:clamp(c[0],view.W*.31,view.W*.69),y:Math.max(view.aR<.8?275:150,c[1]),size:Math.min(pxPerUnit(BR)*.46*k,view.W*.115*k),rot:rnd(-.08,.08),t:0,life,fill})}
function duFlash(at:readonly number[],o:Partial<DuFx>&{k:number}){duel.fx.push({at:()=>at,t:0,life:.3,a:0,c:[1,.75,.35],...o})}
export function duSparks(at:readonly number[],n:number,v:number,c:number[],s=0){duel.fx.push({k:9,at:()=>at,n,v,c,s,t:.035,life:.6,sd:Math.random()*99})}
function duSlow(k:number,t:number){if(REDUCED)k=Math.max(k,.6);game.slow=k;duel.slow=t} // t: real-world seconds
const duBuzz=(...a:number[])=>{if(navigator.vibrate&&document.body.dataset.input==='touch')navigator.vibrate(a)};

/* ── Boss attacks ── */
function duBeat({index,move:k,type,side:s}:Beat){ // take the wind-up pose for this beat
  const D=duel;D.glow[s<0?0:1]=DU_TELL[type as keyof typeof DU_TELL];D.from=null;duRig.w=DU_HEFT[k as keyof typeof DU_HEFT]*(index?1.35:1);
  const F={[s<0?'L':'R']:k==='jab'?[s*.92,.50,-.02]:k==='hook'?[s*1.20,.30,.10]:[s*.46,1.52,-.20],[s<0?'R':'L']:k==='slam'?[-s*.16,1.44,-.06]:[-s*.24,.56,.62]};
  duSet({root:k==='slam'?[-s*.04,.10,-.34]:[s*.05,-.05,-.16],turn:k==='jab'?[s*.50,-.02,s*.04]:k==='hook'?[s*.82,.04,-s*.14]:[s*.14,-.30,0],head:k==='slam'?[-.10,0]:[.06,-s*(k==='hook'?.62:.38)],...F});
  if(live())duPlay(k==='slam'?'heave':'creak',k==='slam'?.7:.35,s*.4);
}
function duTell({type,side:s}:Beat){const D=duel,i=s<0?0:1;D.fx.push({k:0,at:()=>duFist(i),r:type==='heavy'?1.5:1.25,t:0,life:.27,a:s*.25,c:DU_TELL[type as keyof typeof DU_TELL]});if(live())duPlay('tell',type==='heavy'?.75:.5,s*.5,type==='heavy'?.72:1)}
function duSwing({move:k,side:s}:Beat){ // start the swing: remember where the fist is, duArm() in duel.ts carries it on
  const D=duel,i=s<0?0:1;D.from=duRig.x.slice(8+i*3,11+i*3);duRig.w=24;
    duSet({root:[s*.02,k==='slam'?-.10:-.04,k==='slam'?1.12:.98],turn:k==='jab'?[-s*.52,.24,0]:k==='hook'?[-s*.60,.20,s*.10]:[-s*.10,.50,0],head:k==='slam'?[-.25,0]:[-.10,s*.36],[s<0?'R':'L']:k==='slam'?[-s*.30,.30,.70]:[-s*.34,.34,.40]});
    if(live())duPlay('swing',k==='slam'?1:.7,s*.5,k==='slam'?.78:k==='hook'?.92:1.12)
}
function duOpen(){duRig.w=9;duSet({root:[0,-.06,.10],turn:[0,.22,0],head:[.18,0],L:[-.40,.10,.42],R:[.42,.12,.40]})} // combo over, flank open

/* ── Result of each beat ── */
function duParry({move,side:s,perfect}:BossHit){
  const D=duel,i=s<0?0:1,at=[s*DU_AT[0],DU_AT[1]+.05,DU_AT[2]+.05],slam=move==='slam';if(D.parries===3)duTip('');D.white=perfect?.7:.4;
  duKnock(slam?0:s,slam?[.26,.34,-.30]:[.30,.20,-.34]);duKick(8+i*3,s*(slam?7:11),slam?11:7,perfect?-19:-13);duKick(3,s*(perfect?6:3.5));duKick(2,perfect?-5.5:-3.2);duKick(4,perfect?-4.5:-2.4);duKick(6,-2.5);
  duSparks(at,perfect?64:30,perfect?6.2:4,perfect?[1,.86,.50]:[1,.62,.22],s);duFlash(at,{k:2,r:perfect?.62:.42,life:.10,c:perfect?[.7,.88,1]:[1,.66,.26]});duFlash(at,{k:0,r:perfect?1.75:.95,life:perfect?.30:.20,a:rnd(-.5,.5),c:perfect?[.72,.88,1]:[1,.80,.42]});
  game.stop=Math.max(game.stop,perfect?.13:.075);game.flash=Math.max(game.flash,perfect?.25:.18);if(opts.shake)game.quake=Math.max(game.quake,perfect?.34:.18);
  const broke=D.state==='stag';
  if(perfect){D.fx.push({k:1,at:()=>at,r:2.5,t:0,life:.42,a:0,c:[.45,.72,1]});D.lines=1;stage.blink=1;if(!REDUCED){D.czTo=.52;D.cr=s*.085}duWord(tr('duPerfect'),-s*.98,.52,1.05,'#ffe15a');duBuzz(18,30,70);if(!broke)duSlow(.26,.36);if(live()){duDuck(.16,.42);duPlay('perfect',1.25)}}
  else{duWord(tr('duParry'),-s*.90,.40,.72,'#fff');duBuzz(28);if(live())duPlay('parry',1.35,s*.3,rnd(.97,1.05))}
}
function duBreak(){ // posture break: the whole armor cracks open, completely exposed
  const D=duel;D.fx=D.fx.filter(q=>q.k!==1);D.crack=1;duRig.w=6.5;duSet({root:[0,-.34,.10],turn:[0,.46,.06],head:[.55,.12],L:[-.50,-.42,.30],R:[.52,-.46,.26]});duKick(2,-5);duKick(1,-3);
  duSparks([0,.35,.7],90,5,[1,.55,.15]);D.fx.push({k:1,at:()=>[0,.3,.4],r:3.4,t:0,life:.6,a:0,c:[1,.6,.25]});stage.blink=1;game.flash=Math.max(game.flash,.35);D.lines=1;if(!REDUCED)D.czTo=.95;if(opts.shake)game.quake=Math.max(game.quake,.6);game.stop=Math.max(game.stop,.16);duSlow(.22,.62);
  for(let i=FX.length;i--;)if((FX as Dot[])[i].k==='word')FX.splice(i,1);duWord(tr('duBreak'),0,.62,1.35,'#ff5a4d',.95);duBuzz(40,30,120);if(live()){duDuck(.05,.8);duPlay('break',1.1)}
}
function duBlock({move,side:s}:BossHit){
  const at=[s*DU_AT[0],DU_AT[1],DU_AT[2]+.05];duKnock(move==='slam'?0:s,[.05,-.12,.20]);duFlash(at,{k:2,r:.34,life:.10,c:[1,.62,.30]});duSparks(at,9,1.7,[1,.7,.4],s);
  game.stop=Math.max(game.stop,.03);if(opts.shake)game.quake=Math.max(game.quake,move==='slam'?.4:.2);game.kv+=move==='slam'?1.6:.8;duKick(2,-1);duBuzz(20);if(live())duPlay('block',move==='slam'?1.1:.8,s*.3,move==='slam'?.82:1);
}
function duTired(){duKnock(0,[.5,-.35,.3]);duWord(tr('duTired'),0,.2,.85,'#cfcdf3');if(live())duPlay('hurt',.8,0,.8)}
function duHurt({move,side:s}:BossHit){
  const D=duel;
  game.stop=Math.max(game.stop,.06);if(opts.shake){quake(move==='slam'?.95:.6,move==='slam'?14:8);game.lean=clamp(game.lean-s*.9,-1,1)}if(!REDUCED)D.cr=-s*(move==='slam'?.10:.06);game.kv+=move==='slam'?4:2.4;
  for(const h of hands as unknown as Hand[])if(h.phase==='out'||h.phase==='hold'){h.cmd??={K:(KINDS as Record<string,Move>).straight};h.from=clonePose(h.pose);h.phase='back';h.t=0;h.queue=null} // hit while punching, so the punch is interrupted
  duEl.box.classList.remove('ouch');void duEl.box.offsetWidth;duEl.box.classList.add('ouch');duBuzz(90);if(live()){duPlay('hurt',move==='slam'?1.15:.9,s*.2,move==='slam'?.85:1);duDuck(.45,.3)}
}
function duLose(){duHandsBack();duSlow(.25,1);duRig.w=7;duSet({root:[0,.04,.20],turn:[0,-.08,0],head:[-.12,0],L:[-.52,-.10,.28],R:[.52,-.10,.28]});duSongStop();if(live())duPlay('fall',1);duEl.end.hidden=false;duEl.end.innerHTML='';const a=document.createElement('b'),c=document.createElement('span');a.textContent=tr('duLose');c.textContent=tr('duAgain');duEl.end.append(a,c);duTip('')}
function duPhase(){ // half health: phase change
  const D=duel;D.fist=[0,0];duRig.w=9;duSet({root:[0,-.22,-.05],turn:[0,.52,0],head:[.5,0],L:[-.20,.12,.52],R:[.20,.12,.52]});D.czTo=REDUCED?0:-.25;duTip('');if(live()){duDuck(.02,.75);duPlay('charge',.9)}
}
function duRoar(){const D=duel;duRig.w=19;duSet({root:[0,.10,.34],turn:[0,-.34,0],head:[-.38,0],L:[-1.02,.62,.20],R:[1.02,.62,.20]});D.hot=[...DU_HOT[1]];D.white=.45;D.core=2;stage.blink=1;game.flash=.5;D.lines=1.3;if(opts.shake)quake(1,14);game.kv+=5;duSlow(.35,.5);
  duSparks([0,.30,.5],110,6,[1,.25,.10]);D.fx.push({k:1,at:()=>[0,.3,.3],r:4.6,t:0,life:.8,a:0,c:[1,.22,.12]});duWord(tr('duPhase'),0,.60,1.25,'#ff5a4d',1.1);duBuzz(200);if(live())duPlay('roar',1.15);duKnock(0,[.25,-.2,.35])}
function duFinish(){ // out of health: sudden silence, wait for the finisher
  const D=duel;D.fist=[0,0];D.crack=1;duRig.w=6;duSet({root:[0,-.30,.02],turn:[0,.34,.05],head:[.50,.10],L:[-.50,-.44,.24],R:[.52,-.48,.20]});duKick(2,-4);duSlow(.20,.8);D.lines=1;if(!REDUCED)D.czTo=.45;game.flash=Math.max(game.flash,.6);if(opts.shake)game.quake=Math.max(game.quake,.5);
  duTip(tr(document.body.dataset.input==='touch'?'duFinTouch':'duFinKeys',ACTIONS.filter(a=>a.fin!=null&&binds[a.id]).map(a=>keyName(binds[a.id])).join(' / ')));duEl.tip.classList.add('hot');duBuzz(60,40,60,40,200);if(live()){duDuck(.0,1.4);duPlay('break',1,0,.8)}
}
export function duGreet(){ // just touched down: announce its name or the round; if the player has never parried, remind them of the button
  duKick(1,-2.2);duKick(4,2.2);duWord(duel.round?tr('duRound',duel.round+1):tr('duName'),0,.55,.9,'#fff');if(!duel.parries)duTip(tr(document.body.dataset.input==='touch'?'duTipTouch':'duTipKeys',keyName(binds.guard)));
}
export function duGuardUp(){for(const h of hands as unknown as Hand[])duRaise(h);if(live())duPlay('raise',.5)}
export function duStand(){ // the finisher is about to play: stand straight so it can aim
  const D=duel;D.czTo=0;D.fx=[];duEl.tip.classList.remove('hot');duTip('');duSongStop();duRig.w=9;duSet({turn:[0,0,0],head:[.35,0],L:[-.56,-.30,.20],R:[.56,-.30,.20]})}

const on=<K extends keyof CombatEvents>(type:K,fn:(e:CombatEvents[K])=>void)=>battle.on(type,e=>{if(duel.on)fn(e)},PRIORITY.target);
on('beat-start',duBeat);on('tell',duTell);on('swing',duSwing);on('combo-end',duOpen);
on('hit-resolved',e=>{if(e.by==='boss')({parried:duParry,blocked:duBlock,hit:duHurt})[e.result as 'parried'|'blocked'|'hit'](e as BossHit)});
on('tired',duTired);on('posture-break',duBreak);on('phase-change',duPhase);on('roar',duRoar);on('finish-ready',duFinish);on('lose',duLose);
on('round-start',()=>{duFresh();setRage(0)});

/* ── Drawing ── */
export const duHeat=()=>duel.state==='finish'?1:Math.max(duel.phase>1&&duel.core>.5?.72:0,Math.pow(duel.hype/100,1.6)*.6);
export function duCam(){view.cam[2]-=duel.cz;view.cam[1]+=duel.cz*.05;if(opts.shake)view.roll+=duel.cr;if(duel.state==='lose'){const e=ease(duel.t,0,.35);view.cam[1]-=.55*e;view.pitch-=.10*e;if(opts.shake)view.roll+=.12*e}}
export function duDrawFx(){ // sparks, flashes, shockwave rings, speed lines: over both hands
  const D=duel;if(!D.fx.length&&D.lines<=0)return;
  osLines(()=>{
    for(const q of D.fx)if(q.k===9){const A=q.at(),H=(j:number)=>{const v=Math.sin((j+1)*12.9898+q.sd!*7.7)*43758.5453;return v-Math.floor(v)},P=(d:number[],t:number)=>{const u=(1-Math.exp(-4.2*t))/4.2;return[A[0]+d[0]*u,A[1]+d[1]*u-2.6*t*t,A[2]+d[2]*u]};
      for(let j=0;j<q.n!;j++){const a=H(j)*6.283,r=.25+.95*H(j+200),v=q.v!*r,d=[Math.cos(a)*v+q.s!*v*.35,Math.sin(a)*v+.5,(H(j+400)-.35)*v*.7],L=q.life*(.35+.65*H(j+600)),k=q.t/L;if(k>=1)continue;const t1=q.t,t0=Math.max(0,t1-.045-.03*r);osSeg(spPx(P(d,t0)),spPx(P(d,t1)),.002,.017*(1.2-k),q.c,(1-k*k)*1.4,.8)}}
    if(D.lines>0&&!REDUCED){const W=(glc as HTMLCanvasElement).width,Hh=(glc as HTMLCanvasElement).height,c=spPx([0,.15,1.5]),R=Math.hypot(W,Hh)*.62,f=Math.floor(performance.now()/42);for(let j=0;j<46;j++){const h=duHash(j*3+f*17),a=(j+duHash(j+f*5))/46*6.283,r0=R*(.52+.34*h),x=Math.cos(a),y=Math.sin(a);osSeg([c[0]+x*r0,c[1]+y*r0,Hh*.5],[c[0]+x*R*1.35,c[1]+y*R*1.35,Hh*.5],.0004,.005+.010*duHash(j+f),[1,1,1],Math.min(1,D.lines)*.75,1)}}
  });
  const quads=D.fx.filter(q=>q.k<9);if(!quads.length)return;gl.disable(gl.DEPTH_TEST);gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);gl.useProgram(duQuadP.p);gl.bindVertexArray(bgVAO);
  for(const q of quads){const p=spPx(q.at()),r=q.r!*p[2];gl.uniform4f((duQuadP as unknown as Program).u.uQ,p[0]/(glc as HTMLCanvasElement).width*2-1,p[1]/(glc as HTMLCanvasElement).height*2-1,r/(glc as HTMLCanvasElement).width*2,r/(glc as HTMLCanvasElement).height*2);gl.uniform4f((duQuadP as unknown as Program).u.uS,q.k,q.t/q.life,q.a,1);gl.uniform3fv((duQuadP as unknown as Program).u.uC,q.c);gl.drawArrays(gl.TRIANGLE_STRIP,0,4)}
  gl.disable(gl.BLEND);gl.enable(gl.DEPTH_TEST);
}
const duSeen:Record<string,number|string>={};let duLagV=1;
export function duHud(){const D=duel,set=(k:keyof typeof duEl,v:number)=>{v=Math.round(clamp(v,0,1)*400)/400;if(duSeen[k]!==v){duSeen[k]=v;duEl[k].style.transform=`scaleX(${v})`}};
  const hp=D.hp/TUNING.hp;duLagV=hp>duLagV?hp:duLagV+(hp-duLagV)*(1-Math.exp(-D.raw*3.5));set('hp',hp);set('lag',duLagV);set('post',D.state==='stag'?1:D.post/100);set('my',D.my/TUNING.my);set('st',D.st/100);
  const c=(D.post>70||D.state==='stag'?'near ':'')+(D.my<30?'low ':'')+(D.st<35?'tired ':'')+(D.phase>1?'two ':'');if(duSeen.c!==c){duSeen.c=c;for(const k of['near','low','tired','two'])duEl.box.classList.toggle(k,c.includes(k+' '))}
  const y=Math.round(view.insetTo);if(duSeen.y!==y){duSeen.y=y;duEl.mine.style.bottom=y?y+10+'px':''}}
