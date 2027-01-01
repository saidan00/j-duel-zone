/* ───── Chọn finisher trong Cài đặt ───── */
// @ts-nocheck
import {$} from '../core/base.ts';
import {ACTIONS,opts} from './actions.ts';
import {tr} from '../core/lang.ts';
import {game,setRage,unleash} from '../scenes/game.ts';
import {target} from '../target/target.ts';
import {audioOn} from '../engine/audio.ts';
import {dlg,padEl,saveOpts,toast} from './input.ts';
import {FINISHERS} from '../finishers/finisher.ts';
const FIN_IMG={ // chụp từ chính cảnh trong game, 320x180
  punch:'data:image/jpeg;base64,@b64 fin-punch.jpg@',
  kame:'data:image/jpeg;base64,@b64 fin-kame.jpg@',
  rush:'data:image/jpeg;base64,@b64 fin-rush.jpg@',
  purple:'data:image/jpeg;base64,@b64 fin-purple.jpg@',
  blaze:'data:image/jpeg;base64,@b64 fin-blaze.jpg@',
  spear:'data:image/jpeg;base64,@b64 fin-spear.jpg@',
  palms:'data:image/jpeg;base64,@b64 fin-palms.jpg@',
  orbital:'data:image/jpeg;base64,@b64 fin-orbital.jpg@',
  serpent:'data:image/jpeg;base64,@b64 fin-serpent.jpg@',
  inferno:'data:image/jpeg;base64,@b64 fin-inferno.jpg@',
  none:'data:image/jpeg;base64,@b64 fin-none.jpg@'
};
const FIN_LIST=Object.values(FINISHERS).sort((a,b)=>(a.random===false)-(b.random===false)); // đòn không có cảnh diễn đứng cuối
opts.fins=['punch','kame','blaze'].map((d,i)=>opts.fins[i]==='random'||FINISHERS[opts.fins[i]]?opts.fins[i]:d); // tên lạ thì về mặc định
export const el=(t,c,...k)=>{const e=document.createElement(t);e.className=c;e.append(...k);return e};
const finPic=id=>(id==='random'?['punch','kame','rush','purple']:[id]).map(k=>{const i=new Image();i.src=FIN_IMG[k]||'';i.alt='';i.draggable=false;return i}); // ngẫu nhiên thì ghép bốn hình
const finName=id=>id==='random'?tr('finRandom'):FINISHERS[id].name;let finSlot=0; // nút đang chọn để gán
{
  const card=id=>{const i=el('input','');i.type='radio';i.name='fin';i.value=id;i.onchange=()=>{opts.fins[finSlot]=id;saveOpts();renderFins()};return el('label','fin',i,...finPic(id),el('b',''),el('span',''))};
  const any=card('random');any.classList.add('any');any.classList.toggle('wide',FIN_LIST.length%2===0);
  $('#fins').append(...FIN_LIST.map(f=>card(f.id)),any);
  $('#slots').append(...opts.fins.map((_,i)=>{const b=el('button','',el('b','',i+1),el('span',''));b.onclick=()=>{finSlot=i;renderFins()};return b}));
}
export function renderFins(){ // hình trên ba nút, thẻ của nút đang chọn, số nút trên từng thẻ; tuỳ chọn riêng chỉ hiện khi đòn đó có thể ra
  opts.fins.forEach((id,i)=>{const p=padEl[ACTIONS.find(a=>a.fin===i).id],s=p.querySelector('span');if(p.dataset.f!==id){p.dataset.f=id;s.className=id==='random'?'any':'';s.replaceChildren(...finPic(id))}p.title=finName(id);p.setAttribute('aria-label',finName(id));const b=$('#slots').children[i];b.querySelector('span').textContent=finName(id);b.setAttribute('aria-pressed',i===finSlot)});
  for(const l of $('#fins').children){const i=l.querySelector('input');i.checked=i.value===opts.fins[finSlot];l.querySelector('span').textContent=finName(i.value);l.querySelector('b').textContent=opts.fins.map((f,k)=>f===i.value?k+1:'').join(' ').trim()}
  for(const f of FIN_LIST)if(f.options)$('#'+f.options).hidden=!opts.fins.some(id=>id===f.id||id==='random'&&f.random!==false);
}
$('#finTry').onclick=()=>{if(!target.training){toast(tr('duNoFin'));return} // xem ngay finisher của nút đang chọn, không cần đầy thanh nộ, xong trả lại thanh nộ như cũ
  if(game.busy){toast(tr('finBusy'));return}dlg.close();audioOn();const keep=game.rage;setTimeout(()=>{if(game.busy)return;setRage(100);if(unleash(finSlot))game.keep=keep;else setRage(keep)},180);
};

