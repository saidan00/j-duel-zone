/* ───── The story ─────
   Four short lines for each boss, in pauses the game already has: as it enters and as phase 2 begins they pass by low on the screen (#duLine), beaten and lost they stand on those screens (ui/menu.ts).
   Listens to the events of the fight only, so no boss has to know about it: a new one just needs its lines in LANG (story). Without them nothing shows. Rules for telling it: docs/story.md */
import {$} from '../core/base.ts';
import {tr} from '../core/lang.ts';
import {PRIORITY} from '../combat/events.ts';
import {steps} from '../target/target.ts';
import {battle} from './battle.ts';
import {match} from './match.ts';
export type Moment='enter'|'two'|'beaten'|'lost';
/** Empty when this boss has no lines yet */
export const storyLine=(boss:string|undefined,when:Moment):string=>boss?tr<Record<string,Record<Moment,string>|undefined>>('story')[boss]?.[when]??'':'';
const AFTER_NAME=.8,STAY=3.2; // real seconds: its name leaves the screen first, then how long the line stays
const line=$('#duLine'),tip=$('#duTip'),box=$('#duel');
let when:Moment|null=null,up=false,t=0,hint=''; // when: the line waiting or on screen (up). t: below zero it still waits. hint: what the hint line said as the story line came up
const end=()=>{when=null;up=false;line.classList.remove('on');box.classList.remove('telling')};
const tell=(w:Moment,wait:number)=>{end();if(storyLine(match.boss?.key,w)){when=w;t=-wait}};
battle.on('round-start',()=>{if(match.greet)tell('enter',AFTER_NAME);else end();match.greet=false},PRIORITY.target+1); // after the boss has cleared its own hints
battle.on('phase-change',()=>{if(match.boss)tell('two',0)},PRIORITY.target+1);
for(const e of['finish-ready','lose'] as const)battle.on(e,end,PRIORITY.target+1);
steps.push((_dt:number,raw:number)=>{
  if(when===null)return;if(!match.boss){end();return}
  if(match.teaching||document.querySelector('dialog[open]'))return; // the tutorial cards and the pause menu come first
  t+=raw;
  if(!up){if(t<0)return;up=true;hint=tip.textContent!;line.textContent=storyLine(match.boss.key,when);line.classList.add('on');box.classList.add('telling')} // one text at a time: a hint already there waits behind it
  else if(t>STAY||tip.textContent&&tip.textContent!==hint)end(); // a new hint is about the attack coming right now: it wins
});
