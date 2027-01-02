// @ts-nocheck
// A door for the tests (only in --mode test builds): same shape as tests/hook.js
import './late.ts';
import {FOES} from './combat/foes.ts';
import {attackOf,startBeat} from './combat/rules.ts';
import {emitAll} from './combat/events.ts';
import {battle} from './scenes/battle.ts';
import {game,unleash,setRage,press,release} from './scenes/game.ts';
import {fin,FINISHERS} from './finishers/finisher.ts';
import {opts,ACTIONS,binds,padBinds} from './ui/actions.ts';
import {device} from './ui/device.ts';
import {hands,requestPunch} from './stances/hands.ts';
import {bag} from './target/bag.ts';
import {bagTarget} from './target/bag-view.ts';
import {setTarget,stage,steps,target} from './target/target.ts';
import {goTo,scene} from './scenes/scene.ts';
import {home} from './scenes/home.ts';
import {match,startFight} from './scenes/match.ts';
import {audioOn} from './engine/audio.ts';
import {$,store} from './core/base.ts';
import {packsLeft} from './engine/packs.ts';
import {FX} from './engine/fx.ts';
import {view,fxc,resize} from './engine/view.ts';
import {perf,tick,loopTest} from './scenes/loop.ts';
import {boot,JOBS} from './engine/bake.ts';
import {KINDS,STANCES,pickStance,stance,STANCE_LIST} from './stances/stance.ts';
import {glc,gl,isReady,hurry} from './engine/webgl.ts';
import {render} from './engine/render.ts';
// The scenarios were written for the original, so they set duel.hp, duel.state... directly and call a move k, K: allowed here, not in the game
// The old version had one button per hand: act('jab') here is the same punch by the same hand
const OLD_SLOT={jab:['straight',0],cross:['straight',1],hookL:['hook',0],hookR:['hook',1],upL:['upper',0],upR:['upper',1],bodyL:['body',0],bodyR:['body',1]};
let duel=null,asked=false,drafts=null; // drafts: bosses still being built, loaded only when a test asks for one, so nothing changes for the others
async function draft(id){drafts??=import('./lab/drafts.ts');await drafts;while(goTo(id)==='duLoading')await new Promise(ok=>setTimeout(ok,50))} // ends in the scene of that boss
const du={DU_MOVES:FOES.wooden.combos,DU_HIT:FOES.wooden.attacks,duToggle:(id='duel')=>{audioOn();goTo(scene.now.id===id?'training':id)}};
async function openDuel(){ // the boss is a package: only open it once the game has loaded everything by itself, so the load order stays the same
  const{duGuard,duRig,duel:D}=await import('./bosses/wooden/duel.ts');duel=D;
for(const k of Object.keys(duel.s)){const n=k==='status'?'state':k,set=v=>{duel.s={...duel.s,[k]:v}};
  Object.defineProperty(duel,n,k==='seq'?{get:()=>duel.s.seq.map(b=>({...b,k:b.move,K:attackOf(duel.s,b.move)})),set:l=>set(l.map(b=>({move:b.k,wind:b.wind,side:1})))}:{get:()=>duel.s[k],set})}
Object.defineProperty(duel,'seen',{get:()=>({parry:duel.parries})});
Object.assign(du,{duGuard,duRig,duGo(s){duel.state=s;duel.t=0},duBeat(){const{state,events}=startBeat(duel.s);duel.s=state;emitAll(battle,events);battle.flush()}});
}
home.skip=!/[?&]menu\b/.test(location.search); // the scenarios start in training, like the original; only ?menu opens the menus
window.TG={
  draft,FOES,home,match,startFight,  get duel(){return duel},get stance(){return stance},get target(){return target},setTarget,bagTarget,scene,goTo,stage,binds,store,FX,steps,game,fin,opts,hands,bag,view,perf,boot,KINDS,STANCES,FINISHERS,ACTIONS,glc,fxc,gl,tick,render,resize,isReady,hurry,unleash,setRage,requestPunch,press,release,pickStance,padBinds,device,
  act(id){const k=OLD_SLOT[id];press(k?k[0]:id,k?{hand:k[1]}:{})},
  ready(){if(boot.on||JOBS.length||packsLeft()||![...STANCE_LIST,...Object.values(FINISHERS)].every(isReady))return false;if(!asked){asked=true;openDuel()}return!!duel&&isReady(duel)},
  calm:loopTest.calm,clock:loopTest.clock,du,
};
