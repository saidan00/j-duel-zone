/* ───── The device in the player's hands ─────
   Which one was used last, what its buttons are called, and vibration. Ask label(id) whenever a button is named on screen */
import {ACT,binds,opts,padBinds} from './actions.ts';
import {tr} from '../core/lang.ts';
import {padKind,padLabel} from './pad-map.ts';
import type {PadKind} from './pad-map.ts';
type Kind='hand'|'pad'; // hand: keys, mouse or touch
export const device={
  now:'hand' as Kind,touch:matchMedia('(hover:none) and (pointer:coarse)').matches, // touch: a finger has touched the screen, or this is a phone
  kind:'xbox' as PadKind,pad:-1, // the controller used last: what its buttons are called, its index
  changed(){}, // ui/input.ts redraws the labels here
};
/** Call on every press. Only does work when the device changes */
export function using(now:Kind,o:{touch?:boolean;pad?:Gamepad}={}){
  const kind=o.pad?padKind(o.pad.id):device.kind;if(o.pad)device.pad=o.pad.index;
  if(now===device.now&&kind===device.kind&&!(o.touch&&!device.touch))return;
  device.now=now;device.kind=kind;if(o.touch)device.touch=true;device.changed();
}
/** A phone or tablet, even while it is played with a controller: render smaller */
export const handheld=()=>device.touch||document.body.dataset.input==='touch';

const NAMES:Record<string,string>={Space:'Space',ArrowLeft:'←',ArrowRight:'→',ArrowUp:'↑',ArrowDown:'↓',Enter:'Enter',Backspace:'⌫',Semicolon:';',Quote:"'",Comma:',',Period:'.',Slash:'/',Backslash:'\\',BracketLeft:'[',BracketRight:']',Minus:'-',Equal:'=',Backquote:'`',NumpadEnter:'Num ↵'};
export const keyName=(c?:string|null):string=>!c?tr('keyNone'):c==='ShiftLeft'?tr('shiftL'):c==='ShiftRight'?tr('shiftR'):NAMES[c]||c.replace(/^Key|^Digit/,'').replace(/^Numpad/,'Num ');
/** The button for an action on the device in use, empty when nothing is bound */
export const label=(id:string):string=>device.now==='pad'?padLabel(device.kind,padBinds,id):(binds as Record<string,string|null>)[id]?keyName((binds as Record<string,string|null>)[id]):'';
export const finLabels=()=>Object.values(ACT as Record<string,{id:string;fin?:number}>).filter(a=>a.fin!=null).map(a=>label(a.id)).filter(Boolean);

/** Which wording fits: a big on-screen button, a controller button or a key. Use as tr('duTip'+how()) */
export const how=():'Touch'|'Pad'|'Keys'=>device.now==='pad'?'Pad':document.body.dataset.input==='touch'?'Touch':'Keys';

/* ── Vibration ── opts.rumble turns all of it off */
/** Phone only: a pattern for navigator.vibrate */
const quiet=()=>/\b(learning|quiet)\b/.test(document.body.className); // tutorial clips are only to look at, a preview that was left is out of sight
export const vibrate=(p:number|number[])=>{if(opts.rumble&&!quiet()&&device.now!=='pad'&&document.body.dataset.input==='touch')navigator.vibrate?.(p)};
const LEVELS=[[0,0],[.12,.30],[.30,.45],[.55,.60],[.85,.80],[1,1]]; // level 1 to 5: [heavy motor, light motor]
let level=0,until=0;
/** Controller only. lv follows the hype tiers: 1 a hit, 2 a parry, 3 a perfect parry or taking a hit, 4 posture break, 5 finisher. A weaker one never cuts a stronger one short */
export function rumble(lv:number,ms:number){
  if(!opts.rumble||device.now!=='pad'||quiet())return;const now=performance.now();if(now<until&&lv<level)return;
  const m=(navigator.getGamepads?.()[device.pad] as Gamepad|null|undefined)?.vibrationActuator;if(!m?.playEffect)return;
  level=lv;until=now+(ms=Math.min(Math.max(ms,70),1500)); // motors need about 70 ms to be felt
  m.playEffect('dual-rumble',{duration:ms,strongMagnitude:LEVELS[lv]![0]!,weakMagnitude:LEVELS[lv]![1]!}).catch(()=>{});
}
/** Both: the same moment on a phone and on a controller */
export const buzz=(lv:number,...p:number[])=>{vibrate(p);rumble(lv,p.reduce((a,b)=>a+b,0))};
