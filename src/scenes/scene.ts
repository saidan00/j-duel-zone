/* ───── Scene switching ─────
   Each mode is a scene: it has its own target, enter() sets up its part, exit() cleans up its part. Shared things (slow motion, shake, rage bar, scheduled jobs, hands) are cleaned by goTo(),
   so a new scene inherits nothing from the old one. To add a scene: addScene({...}), then goTo(id). tests/scene-leak.mjs switches back and forth 20 times to watch for leaks */
// @ts-nocheck
import {clamp} from '../core/base.ts';
import {releaseHold,setTarget,stage,steps,target} from '../target/target.ts';
import {hurtClear} from '../target/damage.ts';
import {clonePose,hands} from '../stances/hands.ts';
import {KINDS,swap} from '../stances/stance.ts';
import {elCombo,game,setRage} from './game.ts';
import {hurry} from '../engine/webgl.ts';
import {BOSSES} from '../bosses/catalog.ts';
const SCENES={};
export const scene={now:null};
/* {id, target, soft: two soft scenes share the bag, so nothing has to drop in between them, dark: how dark the background is, ready(): if it cannot be entered yet, returns the name of a hint in LANG, enter(), exit()}. target is a function returning the target */
export const addScene=s=>SCENES[s.id]=s;
for(const b of Object.values(BOSSES))addScene({id:b.id,ready(){hurry(b);return'duLoading'}}); // the boss's package has not arrived. Once it does, the boss declares the real scene over this
function clean(){
  releaseHold();game.script.length=0;game.slow=1;game.keep=0;game.combo=0;elCombo.classList.remove('on');setRage(0);hurtClear();
  for(const k of['stop','shake','quake','kz','kv','kzTo','wave','flash','lean'])game[k]=0;
  for(const h of hands){h.queue=h.smear=null;if(h.phase!=='idle'){h.cmd={kind:'straight',K:KINDS.straight,power:1,speed:1};h.from=clonePose(h.pose);h.phase='back';h.t=0}}
}
/** Switch to another scene. Returns null if done, or the name of a hint in LANG saying why it cannot switch yet */
export function goTo(id){
  const s=SCENES[id];if(game.busy||swap.to)return'duBusy';const no=s.ready&&s.ready();if(no)return no;
  const{broken,moving,flying}=target.body,same=scene.now.soft&&s.soft&&!broken&&!moving&&!flying;
  if(scene.now.exit)scene.now.exit();clean();
  scene.now=s;const t=s.target();setTarget(t);if(s.enter)s.enter();
  if(same)return null;game.busy=true;t.renew();return null; // game.busy unlocks itself once the new target has arrived
}
steps.push((dt,raw)=>{stage.dark=clamp(stage.dark+(scene.now.dark?raw:-raw)*3,0,1);stage.blink=Math.max(0,stage.blink-raw*(stage.blink>.5?2.6:4))});
