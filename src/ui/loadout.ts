/* ───── What you fight with ─────
   One component, #loadout: two stance slots and a card for every stance, three finisher slots and a card for every finisher. ui/menu.ts puts it on the Skill screen or on the preparation screen.
   It edits the save directly: opts.bring (stances/bring.ts) and opts.fins. The stance picked last is also the one held in training, opts.stance */
import {$,el} from '../core/base.ts';
import {ACTIONS,opts as saved} from './actions.ts';
import {tr} from '../core/lang.ts';
import {hurry,isReady} from '../engine/webgl.ts';
import {stage,steps} from '../target/target.ts';
import {KINDS,STANCES,STANCE_LIST,pickStance} from '../stances/stance.ts';
import {looksOf,owned,putStance,stanceOf} from '../stances/bring.ts';
import {FINISHERS} from '../finishers/finisher.ts';
import {ROSTER} from '../bosses/catalog.ts';
import {lockedStances} from '../bosses/progress.ts';
import {bringing,match} from '../scenes/match.ts';
import {padEl,saveOpts} from './input.ts';
interface Stance { id:string; name:string; icon:string; look?:string; moves?:Record<string,[string,string]> }
interface Fin { id:string; name:string; random?:false; options?:string }
const opts=saved as unknown as {stance:string;bring?:string[];fins:string[]},stances=STANCE_LIST as Stance[],finishers=FINISHERS as Record<string,Fin|undefined>;
/* Captured from the actual scenes, 320x180. @url: see tools/vite-game.ts */
export const FIN_IMG:Record<string,string>={
  punch:'@url fin-punch.jpg@',
  kame:'@url fin-kame.jpg@',
  rush:'@url fin-rush.jpg@',
  purple:'@url fin-purple.jpg@',
  blaze:'@url fin-blaze.jpg@',
  spear:'@url fin-spear.jpg@',
  palms:'@url fin-palms.jpg@',
  orbital:'@url fin-orbital.jpg@',
  serpent:'@url fin-serpent.jpg@',
  inferno:'@url fin-inferno.jpg@',
  none:'@url fin-none.jpg@'
};
const pic=(src='')=>{const i=new Image();i.alt='';i.loading='lazy';i.src=src;i.draggable=false;return i};
const pressed=(e:Element,on:boolean)=>e.setAttribute('aria-pressed',String(on));

/* ── Stances ── */
const drawing=(d='')=>{const i=el('span','gicon');i.innerHTML=`<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${d}"/></svg>`;return i};
const LOCK='M6.5 11h11v9h-11zM8.5 11V8a3.5 3.5 0 0 1 7 0v3',redraw=(box:Element,d:string)=>box.querySelector('path')!.setAttribute('d',d);
const shape=(id:string)=>(STANCES as Record<string,Stance>)[id]!; // its moves are only there once the stance's package has arrived
const locks=()=>lockedStances(ROSTER,match.progress);
let slot=0,hand=''; // the slot being filled; a stance on its way to the hands, its package is still loading
function bring(list:string[],id?:string){opts.bring=list;saveOpts();if(id){hand=id;hurry(STANCES[id as keyof typeof STANCES]);take()}renderStances()}
const take=()=>{if(!stage.hands&&isReady(STANCES[hand as keyof typeof STANCES])){pickStance(hand);hand=''}};
const stanceSlots=[0,1].map(i=>{const b=el('button','sts',drawing(),el('b',''),el('span','elem',drawing(LOCK),el('span','')),el('i','',String(i+1))) as HTMLButtonElement;b.onclick=()=>{slot=i;renderStances()};return b});
const stanceCards=stances.filter(s=>!s.look).map(s=>{
  const b=el('button','stc',drawing(s.icon),el('b','',s.name),el('small','about'),el('small','mv'),el('small','mv heavy'),el('small','gift'),el('i','')) as HTMLButtonElement;
  b.dataset.s=s.id;b.onclick=()=>{const now=bringing();if(stanceOf(stances,now[slot]??'')!==s.id){const list=putStance(now,slot,s.id,stances);bring(list,list[slot])}};return b});
const empty=el('button','btn') as HTMLButtonElement;empty.id='stNone';empty.onclick=()=>bring(putStance(bringing(),1,'',stances));
$('#stSlots').append(...stanceSlots);$('#stanceCards').append(...stanceCards,empty);
let drawn=-1;const arrived=()=>stances.filter(s=>shape(s.id).moves).length;
function renderStances(){
  drawn=arrived();const shut=locks(),now=bringing(),one=owned(stances,shut).length<2;if(one)slot=0;
  stanceSlots.forEach((b,i)=>{
    const id=now[i],none=i===1&&one,name=b.querySelector('b')!,elem=b.querySelector<HTMLElement>('.elem')!;b.disabled=none;b.classList.toggle('none',!id);pressed(b,i===slot);
    redraw(b,id?shape(id).icon:none?LOCK:'M12 6v12M6 12h12');name.textContent=id?shape(id).name:tr(none?'locked':'skEmpty');
    elem.hidden=!id||id==='weaving';elem.lastElementChild!.textContent=tr('element');elem.title=tr('locked'); // elements open with boss 2; Spirit Weaving has one in every spell instead
  });
  const mine=now[slot],own=mine&&stanceOf(stances,mine);
  for(const c of stanceCards){
    const id=c.dataset.s!,[,,about,quick,heavy,gift,at]=c.children as unknown as HTMLElement[],moves=Object.values(shape(id).moves??{}),off=shut.includes(id);
    const names=(type:string)=>moves.filter(m=>((KINDS as Record<string,{type?:string}>)[m[0]]!.type??'fast')===type).map(m=>m[1]).join(', ');
    pressed(c,id===own);c.disabled=off||!mine&&id===stanceOf(stances,now[0]!);c.classList.toggle('off',off);about!.textContent=tr<Record<string,string>>('stanceAbout')[id]??'';
    quick!.textContent=names('fast');heavy!.textContent=names('heavy'); // told apart by a blue and a red dot, the colors of the boss's own tells
    gift!.textContent=off?tr('skTrainOnly'):'';at!.textContent=now.map((s,k)=>stanceOf(stances,s)===id?k+1:'').join('');
  }
  const looks=own?looksOf(stances,own):[],row=$('#stLook');row.hidden=looks.length<2;empty.hidden=slot!==1;empty.textContent=tr('skEmpty');pressed(empty,!mine);
  if(!row.hidden){const names=tr<Record<string,string>>('looks'),box=$('#looks');if(box.dataset.of!==own){box.dataset.of=own!;box.replaceChildren(...looks.map(id=>{const b=el('button','');b.dataset.look=id;b.onclick=()=>{const l=bringing();l[slot]=id;bring(l,id)};return b}))}
    for(const b of box.children as unknown as HTMLElement[]){b.textContent=names[b.dataset.look!]??'';pressed(b,b.dataset.look===mine)}}
}
steps.push(()=>{if(hand){if(stage.hands)hand='';else take()}if($('#loadout').offsetParent&&drawn!==arrived())renderStances()});

/* ── Finishers ── */
const list=(Object.values(finishers) as Fin[]).sort((a,b)=>Number(a.random===false)-Number(b.random===false)); // moves without a cutscene go last
opts.fins=['punch','kame','blaze'].map((d,i)=>opts.fins[i]==='random'||finishers[opts.fins[i]!]?opts.fins[i]!:d); // unknown names fall back to the default
const finPics=(id:string)=>(id==='random'?['punch','kame','rush','purple']:[id]).map(k=>pic(FIN_IMG[k])); // random: a collage of four pictures
const finName=(id:string)=>id==='random'?tr('finRandom'):finishers[id]!.name;
/** The button being assigned, counted from 0. Preview plays this one */
export let finSlot=0;
const finCards=[...list.map(f=>f.id),'random'].map(id=>{
  const b=el('button','fin'+(id==='random'?' any':''),...finPics(id),el('b',''),el('span',''));
  b.dataset.f=id;b.onclick=()=>{opts.fins[finSlot]=id;saveOpts();renderFins();const f=finishers[id];if(f)hurry(f)};return b});
const slots=opts.fins.map((_,i)=>{const b=el('button','fin',el('b','',String(i+1)),el('span',''));b.onclick=()=>{finSlot=i;renderFins()};return b});
$('#fins').append(...finCards);$('#slots').append(...slots);
const show=(box:HTMLElement,id:string)=>{if(box.dataset.f===id)return false;box.dataset.f=id;for(const i of box.querySelectorAll('img'))i.remove();box.prepend(...finPics(id));return true};
/** Pictures on the three buttons, both in play and here, and button numbers on the cards. A move's own options show only when that move can come out */
export function renderFins(){
  opts.fins.forEach((id,i)=>{
    const p=(padEl as Record<string,HTMLElement>)[(ACTIONS as {id:string;fin?:number}[]).find(a=>a.fin===i)!.id]!,s=p.querySelector('span')!;
    if(show(s,id))s.className=id==='random'?'any':'';p.title=finName(id);p.setAttribute('aria-label',finName(id));
    const b=slots[i]!;show(b,id);b.classList.toggle('any',id==='random');b.querySelector('span')!.textContent=finName(id);pressed(b,i===finSlot);
  });
  for(const c of finCards){const id=c.dataset.f!;pressed(c,id===opts.fins[finSlot]);c.querySelector('span')!.textContent=finName(id);c.querySelector('b')!.textContent=opts.fins.map((f,k)=>f===id?k+1:'').join(' ').trim()}
  for(const f of list)if(f.options)$('#'+f.options).hidden=!opts.fins.some(id=>id===f.id||id==='random'&&f.random!==false);
}
/** Call when the screen opens or the language changes */
export function renderLoadout(){for(const s of stances)if(!shape(s.id).moves)hurry(STANCES[s.id as keyof typeof STANCES]);renderStances();renderFins()}
