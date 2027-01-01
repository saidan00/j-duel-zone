/* ───── What you fight with ─────
   One component, #loadout: a card for every stance, the three finisher buttons and a card for every finisher. It sits on the Skill screen (ui/menu.ts) and edits the saved opts.stance and opts.fins directly */
import {$,el} from '../core/base.ts';
import {ACTIONS,opts as saved} from './actions.ts';
import {tr} from '../core/lang.ts';
import {hurry} from '../engine/webgl.ts';
import {steps} from '../target/target.ts';
import {KINDS,STANCES,STANCE_LIST,pickStance} from '../stances/stance.ts';
import {FINISHERS} from '../finishers/finisher.ts';
import {ROSTER} from '../bosses/catalog.ts';
import {lockedStances} from '../bosses/progress.ts';
import {match} from '../scenes/match.ts';
import {padEl,saveOpts} from './input.ts';
interface Stance { id:string; name:string; icon:string; moves?:Record<string,[string,string]> }
interface Fin { id:string; name:string; random?:false; options?:string }
const opts=saved as unknown as {stance:string;fins:string[]},stances=STANCE_LIST as Stance[],finishers=FINISHERS as Record<string,Fin|undefined>;
/* Captured from the actual scenes, 320x180. @url: see tools/vite-game.ts */
const FIN_IMG:Record<string,string>={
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
const stanceCards=stances.map(s=>{
  const i=el('span','gicon');i.innerHTML=`<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${s.icon}"/></svg>`;
  const b=el('button','stc',i,el('b','',s.name),el('small','about'),el('small','mv'),el('small','mv heavy'),el('small','gift'));
  b.dataset.s=s.id;b.onclick=()=>{pickStance(s.id);renderStances()};return b});
$('#stanceCards').append(...stanceCards);
const shape=(id:string)=>(STANCES as Record<string,Stance>)[id]!.moves; // only there once the stance's package has arrived
let drawn=-1;const arrived=()=>stances.filter(s=>shape(s.id)).length;
function renderStances(){
  drawn=arrived();const notYet=lockedStances(ROSTER,match.progress);
  for(const c of stanceCards){
    const id=c.dataset.s!,[,,about,quick,heavy,gift]=c.children as unknown as HTMLElement[],moves=Object.values(shape(id)??{});
    const names=(type:string)=>moves.filter(m=>((KINDS as Record<string,{type?:string}>)[m[0]]!.type??'fast')===type).map(m=>m[1]).join(', ');
    pressed(c,id===opts.stance);about!.textContent=tr<Record<string,string>>('stanceAbout')[id]??'';
    quick!.textContent=names('fast');heavy!.textContent=names('heavy'); // told apart by a blue and a red dot, the colors of the boss's own tells
    gift!.textContent=notYet.includes(id)?tr('skTrainOnly'):'';
  }
}
steps.push(()=>{if(!$('#mSkill').hidden&&drawn!==arrived())renderStances()});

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
export function renderLoadout(){for(const s of stances)if(!shape(s.id))hurry(s);renderStances();renderFins()}
