// @ts-nocheck
// Cửa cho bộ kiểm tra (chỉ có trong bản dựng --mode test): cùng hình dạng với tests/hook.js
import './late.ts';
import {duel,DU_MOVES,DU_HIT,duGo,duBeat,duGuard,duToggle,duBreak} from './bosses/wooden/duel.ts';
import {game,unleash,setRage,act} from './scenes/game.ts';
import {fin,FINISHERS} from './finishers/finisher.ts';
import {opts,ACTIONS} from './ui/actions.ts';
import {hands,requestPunch} from './stances/hands.ts';
import {bag} from './target/bag.ts';
import {bagTarget} from './target/bag-view.ts';
import {setTarget,target} from './target/target.ts';
import {view,fxc,resize} from './engine/view.ts';
import {perf,tick,loopTest} from './scenes/loop.ts';
import {boot,JOBS} from './engine/bake.ts';
import {KINDS,STANCES,pickStance,STANCE_LIST} from './stances/stance.ts';
import {glc,gl,isReady,hurry} from './engine/webgl.ts';
import {render} from './engine/render.ts';
window.TG={
  get duel(){return duel},get target(){return target},setTarget,bagTarget,game,fin,opts,hands,bag,view,perf,boot,KINDS,STANCES,FINISHERS,ACTIONS,glc,fxc,gl,tick,render,resize,isReady,hurry,unleash,setRage,requestPunch,act,pickStance,
  ready:()=>!boot.on&&!JOBS.length&&[...STANCE_LIST,...Object.values(FINISHERS)].every(isReady)&&isReady(duel),
  calm:loopTest.calm,clock:loopTest.clock,du:{DU_MOVES,DU_HIT,duGo,duBeat,duGuard,duToggle,duBreak},
};
