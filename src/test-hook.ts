// @ts-nocheck
// Cửa cho bộ kiểm tra (chỉ có trong bản dựng --mode test): cùng hình dạng với tests/hook.js
import './late.ts';
import {TUNING,startBeat} from './combat/rules.ts';
import {emitAll} from './combat/events.ts';
import {battle} from './scenes/battle.ts';
import {game,unleash,setRage,act} from './scenes/game.ts';
import {fin,FINISHERS} from './finishers/finisher.ts';
import {opts,ACTIONS,binds} from './ui/actions.ts';
import {hands,requestPunch} from './stances/hands.ts';
import {bag} from './target/bag.ts';
import {bagTarget} from './target/bag-view.ts';
import {setTarget,stage,steps,target} from './target/target.ts';
import {goTo,scene} from './scenes/scene.ts';
import {$,store} from './core/base.ts';
import {packsLeft} from './engine/packs.ts';
import {FX} from './engine/fx.ts';
import {view,fxc,resize} from './engine/view.ts';
import {perf,tick,loopTest} from './scenes/loop.ts';
import {boot,JOBS} from './engine/bake.ts';
import {KINDS,STANCES,pickStance,stance,STANCE_LIST} from './stances/stance.ts';
import {glc,gl,isReady,hurry} from './engine/webgl.ts';
import {render} from './engine/render.ts';
// Kịch bản viết cho bản gốc nên đặt thẳng duel.hp, duel.state... và gọi đòn là k, K: ở đây cho phép, ngoài game thì không
let duel=null,asked=false;const du={DU_MOVES:TUNING.combos,DU_HIT:TUNING.attacks,duToggle:()=>$('#btnDuel').onclick()};
async function openDuel(){ // boss là gói tải riêng: chỉ mở khi game đã tự tải xong, để không làm đổi thứ tự tải
  const{duGuard,duRig,duel:D}=await import('./bosses/wooden/duel.ts');duel=D;
for(const k of Object.keys(duel.s)){const n=k==='status'?'state':k,set=v=>{duel.s={...duel.s,[k]:v}};
  Object.defineProperty(duel,n,k==='seq'?{get:()=>duel.s.seq.map(b=>({...b,k:b.move,K:TUNING.attacks[b.move]})),set:l=>set(l.map(b=>({move:b.k,wind:b.wind,side:1})))}:{get:()=>duel.s[k],set})}
Object.defineProperty(duel,'seen',{get:()=>({parry:duel.parries})});
Object.assign(du,{duGuard,duRig,duGo(s){duel.state=s;duel.t=0},duBeat(){const{state,events}=startBeat(duel.s);duel.s=state;emitAll(battle,events);battle.flush()}});
}
window.TG={
  get duel(){return duel},get stance(){return stance},get target(){return target},setTarget,bagTarget,scene,goTo,stage,binds,store,FX,steps,game,fin,opts,hands,bag,view,perf,boot,KINDS,STANCES,FINISHERS,ACTIONS,glc,fxc,gl,tick,render,resize,isReady,hurry,unleash,setRage,requestPunch,act,pickStance,
  ready(){if(boot.on||JOBS.length||packsLeft()||![...STANCE_LIST,...Object.values(FINISHERS)].every(isReady))return false;if(!asked){asked=true;openDuel()}return!!duel&&isReady(duel)},
  calm:loopTest.calm,clock:loopTest.clock,du,
};
