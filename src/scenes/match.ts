/* ───── One boss fight, from the map to the results ─────
   Starts the boss's scene, counts what happens in it (combat/score.ts), and when the boss is finished grades it, saves the progress and goes back to the menu.
   A boss knows nothing about this: a fight opened straight with goTo() has no match around it and simply goes on to the next round */
import {store} from '../core/base.ts';
import {opts} from '../ui/actions.ts';
import {isReady} from '../engine/webgl.ts';
import {steps,target} from '../target/target.ts';
import {STANCES,locked,setStance,stance} from '../stances/stance.ts';
import {battle} from './battle.ts';
import {afterKO as after,game as shared} from './game.ts';
import {goTo} from './scene.ts';
import {home} from './home.ts';
import {fin} from '../finishers/finisher.ts';
import {renderKeys,renderPads} from '../ui/input.ts';
import {ROSTER} from '../bosses/catalog.ts';
import {lockedStances,readProgress,win} from '../bosses/progress.ts';
import {countAttack,createTally,grade} from '../combat/score.ts';
import {PRIORITY} from '../combat/events.ts';
import {TUNING} from '../combat/rules.ts';
import type {BossCard,Won} from '../bosses/progress.ts';
import type {Result} from '../combat/score.ts';
const game=shared as unknown as {busy:boolean;script:{t:number;fn:()=>void}[]},afterKO=after as unknown as {run:null|(()=>boolean)};
export interface Ending extends Result,Omit<Won,'progress'> { boss:BossCard }
export const match={
  boss:null as BossCard|null, // the boss being fought
  progress:readProgress(store.get<unknown>('progress',null)),
  tally:createTally(),live:false, // live: from the moment the boss lands until it is ready to be finished
  lost:false,                 // knocked down, choosing between trying again and leaving
  ended(_e:Ending){},         // ui/menu.ts
  lose(_on:boolean){},        // ui/menu.ts: show or hide the two buttons
};
const wear=(id:string)=>{const s=(STANCES as Record<string,{id:string}|undefined>)[id];if(s&&s!==stance&&isReady(s)){setStance(s);renderPads();renderKeys()}};
/* Anything that has to wait for a finisher or a falling target to end. A finisher that can be skipped is skipped */
let waiting:(()=>void)|null=null;
const whenFree=(fn:()=>void)=>{waiting=fn;const f=fin.cur as {skip?():void}|null;if(f?.skip&&fin.t>.2)f.skip()};
const lose=(on:boolean)=>{if(match.lost!==on){match.lost=on;match.lose(on)}};
/** Returns null once the fight has begun, or the name of a hint in LANG saying why not yet: ask again */
export function startFight(b:BossCard):string|null{
  const no=goTo(b.scene!);if(no)return no;
  again=false;lose(false);match.boss=b;match.live=false;match.tally=createTally();locked.clear();for(const id of lockedStances(ROSTER,match.progress))locked.add(id);
  if(locked.has((stance as unknown as {id:string}).id))wear('boxing');else renderPads();return null;
}
/** From the beginning, same boss */
export const retryFight=()=>whenFree(()=>{const b=match.boss;if(b)startFight(b)});
/** After losing: get up where you are, so the next try starts at once */
let again=false;
export function rematch(){if(!match.lost)return;lose(false);if(target.stuck)again=true;else retryFight()}
/** Back to the menu, from training or out of a fight */
export const goHome=()=>whenFree(()=>{const dark=!!match.boss;home.dark=dark;if(!goTo('home'))close()});
function close(){again=match.lost=false;match.boss=null;match.live=false;locked.clear();wear(opts.stance as string);renderPads()} // back to the stance chosen for training
afterKO.run=()=>{ // the boss is gone and the next one would drop in now
  const b=match.boss;if(!b)return false;
  if(fin.cur){game.script.push({t:.05,fn:()=>{afterKO.run!()}});return true} // let the finisher's own scene end first
  const r=grade(match.tally,b.par,TUNING.my),{progress,...won}=win(match.progress,b.key,r.rank,r.time);
  match.progress=progress;store.set('progress',progress);home.dark=true;game.busy=false;
  match.ended({...r,...won,boss:b});goTo('home');close();return true;
};
battle.on('round-start',()=>{match.tally=createTally();match.live=!!match.boss;again=false},PRIORITY.score);
battle.on('finish-ready',()=>{match.live=false},PRIORITY.score);
battle.on('lose',()=>{match.live=false;if(match.boss)lose(true)},PRIORITY.score);
battle.on('hit-resolved',e=>{if(match.live)match.tally=countAttack(match.tally,e)},PRIORITY.score);
steps.push((dt:number)=>{
  if(match.live&&!game.busy&&!document.querySelector('dialog[open]'))match.tally.time+=dt;
  if(again&&!document.querySelector('dialog[open]'))target.stuck!(); // the rules refuse for a moment after the fall, so keep asking until round-start
  if(waiting&&!game.busy&&!fin.cur){const fn=waiting;waiting=null;fn()}
});
/* Looking away is not losing: stop the fight when the page is hidden or the controller is gone */
const pause=()=>{if(match.boss&&!match.lost&&!document.querySelector('dialog[open]'))document.querySelector<HTMLElement>('#btnSet')!.click()};
document.addEventListener('visibilitychange',()=>{if(document.hidden)pause()});
addEventListener('gamepaddisconnected',pause);
