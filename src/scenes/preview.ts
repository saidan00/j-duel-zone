/* ───── Previewing a finisher ─────
   Plays one on the bag in training with everything else off the screen, then goes back to the menu it was asked from (ui/menu.ts). No rage needed */
import {opts} from '../ui/actions.ts';
import {hurry,isReady} from '../engine/webgl.ts';
import {steps} from '../target/target.ts';
import {swap} from '../stances/stance.ts';
import {mute} from '../engine/audio.ts';
import {FINISHERS,fin,stepFinisher} from '../finishers/finisher.ts';
import {afterKO as after,game as shared,setRage,unleash} from './game.ts';
import {goTo} from './scene.ts';
import {home} from './home.ts';
const game=shared as unknown as {busy:boolean;script:{t:number;fn:()=>void}[]},afterKO=after as unknown as {run:null|(()=>boolean)};
let on=false,slot=0,played=false,quit=false;
export const preview={get on(){return on}};
/** Returns null once it is on its way, or the name of a hint in LANG saying why not */
export function startPreview(i:number):string|null{
  const id=(opts as unknown as {fins:string[]}).fins[i]!,f=(FINISHERS as Record<string,object|undefined>)[id];
  if(f&&!isReady(f)){hurry(f);return'finLoading'}
  const no=goTo('training') as string|null;if(no)return no;
  on=true;slot=i;played=quit=false;return null;
}
/** Leave now. A finisher on stage has to end by itself to clean up: it does so fast, out of sight and out of hearing (body.quiet) */
export const stopPreview=()=>{if(!on||quit)return;quit=true;if(fin.cur)hide(true)};
const hide=(h:boolean)=>{document.body.classList.toggle('quiet',h);mute(h)};
function leave(){if(document.body.classList.contains('quiet'))hide(false);on=false;game.busy=false;home.dark=true;goTo('home')}
steps.push((_dt:number,raw:number)=>{
  if(!on)return;
  if(quit){for(let i=0;i<6&&fin.cur;i++){const cur=fin.cur as {skip?():void};if(cur.skip&&fin.t>.2)cur.skip();stepFinisher(raw)}if(!fin.cur)leave();return}
  if(played||home.up||home.k||game.busy||swap.to)return; // the bag has to come down first
  setRage(100);played=true;if(!unleash(slot))quit=true;
});
/* The new bag would drop in now */
const usual=afterKO.run;
afterKO.run=()=>{
  if(!on)return!!usual?.();
  if(fin.cur)game.script.push({t:.05,fn:()=>{afterKO.run!()}});else leave();return true; // let the finisher's own scene end first
};
