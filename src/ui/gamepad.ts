/* ───── Controller ─────
   Browsers do not announce a button press, they only let us look once per frame. pollPads() runs at the top of every frame (scenes/loop.ts), finds what changed and turns it into the same press(id) and release(id) as every other device.
   Menus: the D-pad or left stick moves between items, the bottom button selects, the right one goes back, the right stick scrolls, LB and RB change tabs. Menu opens Settings or pauses a fight, View opens the Guide from the menus, the D-pad during play goes up to the buttons in the corner */
import {$,store} from '../core/base.ts';
import {ACTIONS,opts,padBinds,padDefaults} from './actions.ts';
import {tr} from '../core/lang.ts';
import {boot} from '../engine/bake.ts';
import {press,release} from '../scenes/game.ts';
import {audioOn,live} from '../engine/audio.ts';
import {B,bindable,nearest,padAction,padName,rebindPad} from './pad-map.ts';
import {device,using} from './device.ts';
import {actName,dlg,openMenu,toast} from './input.ts';
import {home} from '../scenes/home.ts';
import type {Dir,PadBinds} from './pad-map.ts';
const binds=padBinds as PadBinds,was=new Map<number,boolean[]>();let any=false; // was: buttons of each controller in the last frame. any: one is plugged in, otherwise do not even look
const sections=()=>{$('#padSec').hidden=!any};
addEventListener('gamepadconnected',()=>{any=true;sections();renderPadKeys();toast(tr('padOn'))});
addEventListener('gamepaddisconnected',e=>{was.delete(e.gamepad.index);any=was.size>0;release('guard');if(!any){browse(false);waitFor(null)}sections();toast(tr('padOff'))});

/* ── Menus ── */
let browsing=false; // the D-pad is on the buttons in the corner
const scope=():HTMLElement|null=>document.querySelector<HTMLElement>('dialog[open]')??(!$('#stances').hidden?$('#stances'):!$('#sheet').hidden?$('#sheet'):$('#menu').hidden?browsing||$('.tools').classList.contains('fan')?$('.tools'):null:$('#menu'));
const items=(s:HTMLElement)=>[...s.querySelectorAll<HTMLElement>('button,a[href],input,select,#guideBody')].filter(e=>e.getClientRects().length&&!(e as HTMLButtonElement).disabled);
const focus=(e?:HTMLElement)=>{e?.focus({preventScroll:true});e?.scrollIntoView({block:'nearest'})};
const enter=(s:HTMLElement)=>{const l=items(s);focus(l.find(e=>e.getAttribute('aria-checked')==='true')??l[0])};
function browse(on:boolean){browsing=on;if(on)enter($('.tools'));else(document.activeElement as HTMLElement|null)?.blur()}
function nudge(e:Element|null,d:1|-1){ // left and right on a slider or a list change its value
  if(e instanceof HTMLSelectElement)e.selectedIndex=(e.selectedIndex+d+e.options.length)%e.options.length;
  else if(e instanceof HTMLInputElement&&e.type==='range')e.value=String(+e.value+d*(+e.max-+e.min)/20);
  else return false;
  for(const t of['input','change'])e.dispatchEvent(new Event(t,{bubbles:true}));return true;
}
/** A row of Settings with a single control counts at its full width, or up and down would skip it for a wider control further on */
const area=(e:HTMLElement)=>{const r=e.closest('.opt');return r&&r.querySelectorAll('button,input,select').length===1?r:e};
function move(s:HTMLElement,d:Dir){
  const l=items(s),e=document.activeElement as HTMLElement,tall=d==='up'||d==='down',box=e.closest('#setBody,#loadout');
  if(!l.includes(e))return enter(s);if(!tall&&nudge(e,d==='right'?1:-1))return;
  if(e.id==='guideBody'&&tall){const y=e.scrollTop;e.scrollTop+=d==='down'?90:-90;if(e.scrollTop!==y)return}
  for(const c of box?[l.filter(x=>box.contains(x)),l]:[l]){ // first inside the scrolling part: what has scrolled away sits behind the header
    const n=nearest(c.map(x=>{const r=area(x).getBoundingClientRect();return{x:r.x,y:r.y,w:r.width,h:r.height}}),c.indexOf(e),d);if(n>=0)return focus(c[n]);
  }
}
function choose(s:HTMLElement){
  const e=document.activeElement as HTMLElement;if(!items(s).includes(e))return enter(s);
  if(nudge(e instanceof HTMLSelectElement?e:null,1))return;browsing=false;e.click();const n=scope();if(n&&!items(n).includes(document.activeElement as HTMLElement))enter(n);else if(!n)e.blur();
}
function back(s:HTMLElement){if(s instanceof HTMLDialogElement)s.close();else if(s.id==='sheet')$('#sheetX').click();else if(s.id==='stances')$('#btnStance').click();else if(s.classList.contains('fan'))$('#btnMore').click();else if(s.id==='menu'){s.querySelector<HTMLElement>('section:not([hidden]) [data-back]')?.click();return}browse(false)}
/** The arrow keys in ui/menu.ts move like the D-pad */
export const steerMenu=(d:Dir)=>{const s=scope();if(s)move(s,d)};
for(const d of document.querySelectorAll('dialog'))d.addEventListener('close',()=>{waitFor(null);if(device.now==='pad'&&!browsing&&$('#menu').hidden&&!$('dialog[open]'))browse(false)}); // browsing: this event comes late, the D-pad may already have moved on. The browser puts the focus back on the button that opened it: the next press is a punch again

/* ── Changing buttons ── */
let waiting:string|null=null;const ROWS=[...ACTIONS.filter(a=>a.pad!=null).map(a=>a.id),'burst'],rowName=(id:string)=>id==='burst'?tr('burst'):actName(ACTIONS.find(a=>a.id===id));
function waitFor(id:string|null){waiting=id;renderPadKeys();if(id)$('#padKeys').children[ROWS.indexOf(id)]!.querySelector('button')!.focus()}
function renderPadKeys(){
  $('#padKeys').replaceChildren(...ROWS.map(id=>{const d=document.createElement('div'),s=document.createElement('span'),b=document.createElement('button');d.className='bind';s.textContent=rowName(id);
    b.textContent=waiting===id?tr('padWait'):padName(device.kind,binds[id])||tr('keyNone');b.className=waiting===id?'wait':'';b.setAttribute('aria-label',tr('keyChange',rowName(id)));b.onclick=()=>waitFor(waiting===id?null:id);d.append(s,b);return d}));
}
function bind(b:number){
  const id=waiting!;if(b!==B.menu){if(!bindable(b)){toast(tr('padBad'));return}const other=rebindPad(binds,id,b);store.set('padBinds',binds);if(other)toast(tr('keySwap',rowName(other)))}
  waitFor(null);$('#padKeys').children[ROWS.indexOf(id)]!.querySelector('button')!.focus();device.changed();
}
$('#resetPad').onclick=()=>{Object.assign(binds,padDefaults());store.set('padBinds',binds);waitFor(null);device.changed()};
dlg.addEventListener('cancel',(e:Event)=>{if(waiting){e.preventDefault();waitFor(null)}});

/* ── Every frame ── */
let heard=false; // told once that the browser still blocks sound
function down(b:number,held:(b:number)=>boolean,at:number){
  audioOn();if(!heard&&opts.sound){heard=true;setTimeout(()=>{if(opts.sound&&!live())toast(tr('padSound'))},700)} // some browsers only allow sound after a key, click or touch
  if(boot.on){const go=$('#loadGo');if(b===B.ok&&!go.hidden)go.click();return}
  if(waiting&&!$('#padKeys').getClientRects().length)waitFor(null); // its tab was left
  if(waiting)return bind(b);
  const s=scope(),tabs=s&&(b===B.l1||b===B.r1)?[...s.querySelectorAll<HTMLElement>('.tabs>button')]:[];
  if(tabs.length){const t=tabs[tabs.findIndex(t=>t.getAttribute('aria-pressed')==='true')+(b===B.r1?1:-1)];if(t){t.click();focus(t)}return}
  if(b===B.menu||b===B.view){if(s&&s.id!=='menu')back(s);else if(b===B.menu)openMenu();else if(home.on)$('#goGuide').click();return}
  if(b>=B.up&&b<=B.right)return; // see steer()
  if(s){if(b===B.ok)choose(s);else if(b===B.back)back(s);return}
  const id=padAction(binds,b,held);if(id)press(id,{at});
}
let dir:Dir|null=null,again=0;
function steer(g:Gamepad,held:(b:number)=>boolean,now:number){ // D-pad or left stick: one step, then repeats while held
  const s=scope(),[x=0,y=0,,ry=0]=g.axes,far=dir?.35:.6,stick:Dir|null=!s||Math.max(Math.abs(x),Math.abs(y))<far?null:Math.abs(x)>Math.abs(y)?(x<0?'left':'right'):y<0?'up':'down';
  const d:Dir|null=held(B.up)?'up':held(B.down)?'down':held(B.left)?'left':held(B.right)?'right':stick;
  if(s&&Math.abs(ry)>.2)([...s.querySelectorAll('#setBody,#guideBody,#loadout')].find(e=>e.getClientRects().length)??s).scrollTop+=ry*16;
  if(d!==dir)again=now+380;else if(!d||now<again)return;else again=now+110;
  dir=d;if(!d||waiting||boot.on)return;using('pad',{pad:g});
  if(s)move(s,d);else if(!document.body.classList.contains('cut'))browse(true);
}
/** at: when a button seen now was most likely pressed: halfway between the last look and this one. The parry window counts from there */
export function pollPads(now:number,at:number){
  if(!any)return;
  for(const g of navigator.getGamepads()){
    if(!g?.connected)continue;const n=g.buttons.map(b=>b.pressed||b.value>.5),p=was.get(g.index),held=(b:number)=>!!n[b];was.set(g.index,n);if(!p)continue; // first look: the press that woke it up does nothing
    n.forEach((on,b)=>{if(on===!!p[b])return;if(on){using('pad',{pad:g});down(b,held,at)}else if(b===binds.guard)release('guard')});
    if(g.index===device.pad||device.pad<0||n.some(Boolean))steer(g,held,now);
  }
}
{const redraw=device.changed;device.changed=()=>{redraw();renderPadKeys()}}
renderPadKeys();sections();
