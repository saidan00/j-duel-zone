/* ───── Choosing finishers in Settings ───── */
// @ts-nocheck
import {$} from '../core/base.ts';
import {ACTIONS,opts} from './actions.ts';
import {tr} from '../core/lang.ts';
import {hurry} from '../engine/webgl.ts';
import {game,setRage,unleash} from '../scenes/game.ts';
import {target} from '../target/target.ts';
import {goTo,scene} from '../scenes/scene.ts';
import {audioOn} from '../engine/audio.ts';
import {dlg,padEl,saveOpts,toast} from './input.ts';
import {FINISHERS} from '../finishers/finisher.ts';
const FIN_IMG={ // captured from the actual in-game scenes, 320x180. @url: see tools/vite-game.ts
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
const FIN_LIST=Object.values(FINISHERS).sort((a,b)=>(a.random===false)-(b.random===false)); // moves without a cutscene go last
opts.fins=['punch','kame','blaze'].map((d,i)=>opts.fins[i]==='random'||FINISHERS[opts.fins[i]]?opts.fins[i]:d); // unknown names fall back to the default
export const el=(t,c,...k)=>{const e=document.createElement(t);e.className=c;e.append(...k);return e};
const finPic=id=>(id==='random'?['punch','kame','rush','purple']:[id]).map(k=>{const i=new Image();i.alt='';i.loading='lazy';i.src=FIN_IMG[k]||'';i.draggable=false;return i}); // random: a collage of four pictures
const finName=id=>id==='random'?tr('finRandom'):FINISHERS[id].name;let finSlot=0; // the button being assigned
{
  const card=id=>{const i=el('input','');i.type='radio';i.name='fin';i.value=id;i.onchange=()=>{opts.fins[finSlot]=id;saveOpts();renderFins();if(FINISHERS[id])hurry(FINISHERS[id])};return el('label','fin',i,...finPic(id),el('b',''),el('span',''))};
  const any=card('random');any.classList.add('any');any.classList.toggle('wide',FIN_LIST.length%2===0);
  $('#fins').append(...FIN_LIST.map(f=>card(f.id)),any);
  $('#slots').append(...opts.fins.map((_,i)=>{const b=el('button','',el('b','',i+1),el('span',''));b.onclick=()=>{finSlot=i;renderFins()};return b}));
}
export function renderFins(){ // pictures on the three buttons, the card of the selected button, button numbers on each card; a move's own options show only when that move can come out
  opts.fins.forEach((id,i)=>{const p=padEl[ACTIONS.find(a=>a.fin===i).id],s=p.querySelector('span');if(p.dataset.f!==id){p.dataset.f=id;s.className=id==='random'?'any':'';s.replaceChildren(...finPic(id))}p.title=finName(id);p.setAttribute('aria-label',finName(id));const b=$('#slots').children[i];b.querySelector('span').textContent=finName(id);b.setAttribute('aria-pressed',i===finSlot)});
  for(const l of $('#fins').children){const i=l.querySelector('input');i.checked=i.value===opts.fins[finSlot];l.querySelector('span').textContent=finName(i.value);l.querySelector('b').textContent=opts.fins.map((f,k)=>f===i.value?k+1:'').join(' ').trim()}
  for(const f of FIN_LIST)if(f.options)$('#'+f.options).hidden=!opts.fins.some(id=>id===f.id||id==='random'&&f.random!==false);
}
$('#finTry').onclick=()=>{if(!target.training){toast(tr('duNoFin'));return} // preview the selected button's finisher right away, no full rage bar needed, the rage bar is restored afterwards
  if(game.busy){toast(tr('finBusy'));return}dlg.close();audioOn();const far=scene.now.id==='home';if(far)goTo('training');const keep=game.rage;setTimeout(()=>{if(game.busy)return;setRage(100);if(unleash(finSlot))game.keep=keep;else setRage(keep)},far?900:180); // from the menu the bag has to come down first
};

