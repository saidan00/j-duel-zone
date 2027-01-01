/* ───────── Nút bấm ───────── */
// @ts-nocheck
import {$,store} from '../core/base.ts';
import {ACTIONS,L,Rt,binds,defaults,opts} from './actions.ts';
import {tr} from '../core/lang.ts';
import {boot} from '../engine/bake.ts';
import {AA,BR,glc} from '../engine/webgl.ts';
import {measureInset,pxPerUnit} from '../engine/view.ts';
import {KINDS,STANCES,STANCE_LIST,pickStance,stance,swap} from '../stances/stance.ts';
import {act,game,punchAt,unleash} from '../scenes/game.ts';
import {goTo,scene} from '../scenes/scene.ts';
import {target} from '../target/target.ts';
import {audioOn,hitSound,queueKit} from '../engine/audio.ts';
import {CTRL,photo,savePhotoCfg,toggleSheet} from '../target/photo.ts';
const guardOff=()=>{if(target.guard)target.guard(false)};
export const padEl={stance:$('#btnStance')};
(()=>{
  const box=$('#pads'),mk=()=>{const d=document.createElement('div');d.className='cluster';return d},cl=[mk(),mk()];
  for(const a of ACTIONS)if(a.fin!=null){const b=document.createElement('button');b.className='ult u'+(a.fin+1);b.innerHTML='<span></span><kbd></kbd>';padEl[a.id]=b;cl[a.fin<2?L:Rt].append(b)} // nút 1 và 2 bên trái, nút 3 bên phải, để trống giữa màn hình cho hai tay
  for(const a of ACTIONS)if(a.hand!=null){const b=document.createElement('button');b.className='pad'+(a.hand===Rt?' flip':'');b.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true"><path/></svg><kbd></kbd><span></span>';padEl[a.id]=b;cl[a.hand].append(b)}
  const g=document.createElement('button');g.className='pad guard';g.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3l7.5 2.8v5.4c0 4.6-3 7.9-7.5 9.8-4.5-1.9-7.5-5.2-7.5-9.8V5.8z"/></svg><kbd></kbd><span data-t="guard"></span>';padEl.guard=g; // chỉ hiện trong Đấu thử
  const gA=ACTIONS.find(a=>a.guard);g.addEventListener('pointerdown',e=>{if(e.button)return;e.preventDefault();noteTouch(e);g.setPointerCapture(e.pointerId);act(gA)});for(const t of['pointerup','pointercancel'])g.addEventListener(t,()=>guardOff());g.addEventListener('contextmenu',e=>e.preventDefault());
  box.append(cl[0],g,cl[1]);
  for(const a of ACTIONS)if(!a.sys){const b=padEl[a.id];
    b.addEventListener('pointerdown',e=>{if(e.button)return;e.preventDefault();noteTouch(e);act(a)});
    b.addEventListener('click',e=>{if(e.detail===0)act(a)});b.addEventListener('contextmenu',e=>e.preventDefault())}
})();
if(!STANCES[opts.stance])opts.stance=stance.id; // thế đã chọn lần trước, loop.ts cầm lên khi gói của nó về tới
const actName=a=>a.hand==null?tr(a.id):stance.label?stance.label(a):tr(a.hand===L?'handL':'handR',stance.moves[a.id][1]);
export function renderPads(){ // hình và tên trên tám ô theo thế đang dùng
  for(const a of ACTIONS)if(a.hand!=null){const b=padEl[a.id],m=stance.moves[a.id];b.hidden=!m;if(!m)continue;const K=KINDS[m[0]],s=b.querySelector('svg');
    s.firstChild.setAttribute('d',K.glyph);s.style.color=K.tint?`rgb(${K.tint.map(v=>v*255|0)})`:'';b.querySelector('span').textContent=m[1];b.setAttribute('aria-label',actName(a))}
  syncStance();
}

/* Nút và bảng chọn thế đánh */
const stanceMenu=$('#stances'),stanceBtn=$('#btnStance');
function toggleStances(on){stanceMenu.hidden=!on;stanceBtn.setAttribute('aria-expanded',on)}
stanceMenu.append(...STANCE_LIST.map(s=>{const b=document.createElement('button');b.setAttribute('role','menuitemradio');b.dataset.s=s.id;
  b.innerHTML=`<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${s.icon}"/></svg><span>${s.name}</span><small></small>`;b.onclick=()=>{pickStance(s.id);toggleStances(false)};return b}));
export function syncStance(){ // đang đổi dở thì hiện luôn thế sắp tới
  const s=STANCES[swap.to]||stance;stanceBtn.querySelector('path').setAttribute('d',s.icon);stanceBtn.title=s.name;stanceBtn.setAttribute('aria-label',tr('stanceNow',s.name));
  for(const b of stanceMenu.children){b.setAttribute('aria-checked',b.dataset.s===s.id);b.querySelector('small').textContent=tr('stanceAbout')[b.dataset.s]||''}
}
stanceBtn.onclick=()=>toggleStances(stanceMenu.hidden);
document.addEventListener('pointerdown',e=>{if(!stanceMenu.hidden&&!e.target.closest('#stances,#btnStance'))toggleStances(false)},true);
stanceMenu.addEventListener('keydown',e=>{const d={ArrowDown:1,ArrowUp:-1}[e.key],l=[...stanceMenu.children];if(d){e.preventDefault();l[(l.indexOf(document.activeElement)+d+l.length)%l.length].focus()}});
const padT={};
export function flashPad(id){const b=padEl[id];b.classList.add('hit');clearTimeout(padT[id]);padT[id]=setTimeout(()=>b.classList.remove('hit'),90)}
const NAMES={Space:'Space',ArrowLeft:'←',ArrowRight:'→',ArrowUp:'↑',ArrowDown:'↓',Enter:'Enter',Backspace:'⌫',Semicolon:';',Quote:"'",Comma:',',Period:'.',Slash:'/',Backslash:'\\',BracketLeft:'[',BracketRight:']',Minus:'-',Equal:'=',Backquote:'`',NumpadEnter:'Num ↵'};
export const keyName=c=>!c?tr('keyNone'):c==='ShiftLeft'?tr('shiftL'):c==='ShiftRight'?tr('shiftR'):NAMES[c]||c.replace(/^Key|^Digit/,'').replace(/^Numpad/,'Num ');
function ultNote(){ // cách kết liễu khi đã ẩn nút finisher, theo loại máy và phím đang gán
  const k=ACTIONS.filter(a=>a.fin!=null&&binds[a.id]).map(a=>keyName(binds[a.id])).join(', ');
  $('#ultNote').textContent=document.body.dataset.input==='touch'?tr('ultTouch'):k?tr('ultKeys',k):tr('ultNone');
}
let waiting=null;const KEY_ORDER=['jab','cross','hookL','hookR','upL','upR','bodyL','bodyR','rage','rage2','rage3','stance','guard'].map(id=>ACTIONS.find(a=>a.id===id));
export function renderKeys(){
  for(const a of ACTIONS)if(padEl[a.id])padEl[a.id].querySelector('kbd').textContent=binds[a.id]?keyName(binds[a.id]):'–';
  $('#keys').replaceChildren(...KEY_ORDER.map(a=>{const d=document.createElement('div');d.className='bind';const s=document.createElement('span');s.textContent=actName(a);
    const b=document.createElement('button');b.textContent=waiting===a.id?tr('keyWait'):keyName(binds[a.id]);b.className=waiting===a.id?'wait':'';b.setAttribute('aria-label',tr('keyChange',actName(a)));
    b.onclick=()=>{waiting=waiting===a.id?null:a.id;renderKeys();$('#keys').children[KEY_ORDER.indexOf(a)].querySelector('button').focus()};d.append(s,b);return d}));ultNote();
}
addEventListener('keydown',e=>{
  if(boot.on)return;
  if(waiting){
    e.preventDefault();e.stopImmediatePropagation();if(e.repeat)return;const id=waiting,i=KEY_ORDER.findIndex(a=>a.id===id);
    if(e.code!=='Escape'){
      if(!e.code||/^(Meta|Control|Alt|Tab|CapsLock|Fn)/.test(e.code)){toast(tr('keyBad'));return}
      const other=ACTIONS.find(a=>a.id!==id&&binds[a.id]===e.code);if(other){binds[other.id]=binds[id];toast(tr('keySwap',actName(other)))}
      binds[id]=e.code;store.set('binds',binds);
    }
    waiting=null;renderKeys();$('#keys').children[i].querySelector('button').focus();return;
  }
  if(e.ctrlKey||e.metaKey||e.altKey||$('dialog[open]'))return; // đang mở Cài đặt hay Hướng dẫn thì phím không ra đòn
  if(e.code==='Escape'&&!stanceMenu.hidden){toggleStances(false);stanceBtn.focus();return}
  if(e.code==='Escape'&&!$('#sheet').hidden){toggleSheet(false);return}
  const f=document.activeElement;
  if(f&&f!==document.body&&f.matches(':focus-visible')&&(/^(Space|Enter)$/.test(e.code)&&f.matches('button')||/^Arrow/.test(e.code)&&f.matches('input')))return;
  const a=ACTIONS.find(a=>binds[a.id]===e.code);if(!a)return;
  e.preventDefault();if(!e.repeat)act(a);
},true);
addEventListener('keyup',e=>{if(e.code===binds.guard)guardOff()},true);

/* Bấm/kéo trên bao */
let drag=null,holdT; // holdT: đang giữ ngón tay trên bao
glc.addEventListener('pointerdown',e=>{
  if(target.guard&&e.button===2){act(ACTIONS.find(a=>a.guard));glc.setPointerCapture(e.pointerId);return} // chuột phải cũng là đỡ
  noteTouch(e);if(e.button)return;
  if(!$('#sheet').hidden&&photo.src){drag={id:e.pointerId,x:e.clientX,y:e.clientY};glc.setPointerCapture(e.pointerId);return}
  punchAt(e.clientX,e.clientY);
  if(e.pointerType==='touch'&&!opts.showUlt){clearTimeout(holdT);holdT=setTimeout(()=>{if(game.rage>=100)unleash(Math.random()*3|0)},420)} // ẩn nút finisher thì giữ tay trên bao để ra một trong ba đòn đã gán
});
glc.addEventListener('pointermove',e=>{
  if(!drag||drag.id!==e.pointerId)return;const c=photo.cfg[photo.cfg.mode],k=pxPerUnit(BR);
  c.x+=(e.clientX-drag.x)/k;c.y-=(e.clientY-drag.y)/k;drag.x=e.clientX;drag.y=e.clientY;photo.dirty=true;
});
for(const t of['pointerup','pointercancel'])glc.addEventListener(t,e=>{clearTimeout(holdT);if(e.button===2)guardOff();if(drag&&drag.id===e.pointerId){drag=null;savePhotoCfg()}});
glc.addEventListener('contextmenu',e=>e.preventDefault());
document.addEventListener('gesturestart',e=>e.preventDefault());

/* Tự nhận cảm ứng hay bàn phím */
let touchSeen=matchMedia('(hover:none) and (pointer:coarse)').matches;
export function applyInput(){
  document.body.dataset.input=opts.pads==='auto'?(touchSeen?'touch':'keys'):opts.pads;document.body.classList.toggle('no-pads',!opts.showPads);document.body.classList.toggle('no-ult',!opts.showUlt);
  $('#dropNote').textContent=document.body.dataset.input==='touch'?tr('noteTouch'):tr('noteKeys',CTRL);
  document.querySelectorAll('#padMode button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.v===opts.pads));ultNote();measureInset();
}
function noteTouch(e){if(e.pointerType==='touch'&&!touchSeen){touchSeen=true;applyInput()}}

/* Cài đặt */
export const saveOpts=()=>store.set('opts',opts),dlg=$('#settings');
export const syncSound=()=>{$('#optSound').checked=opts.sound;$('#optKit').disabled=!opts.sound};
$('#optSound').onchange=e=>{opts.sound=e.target.checked;saveOpts();syncSound();if(opts.sound){audioOn();setTimeout(()=>hitSound('straight',.8,0),60)}}; // bật lại thì đấm thử một cú cho nghe
$('#btnDuel').onclick=()=>{audioOn();const no=goTo(scene.now.id==='duel'?'training':'duel');if(no)toast(tr(no))};
$('#btnSet').onclick=()=>{waiting=null;renderKeys();dlg.showModal()};
$('#setX').onclick=()=>dlg.close();
dlg.addEventListener('cancel',e=>{if(waiting)e.preventDefault()});
dlg.addEventListener('close',()=>{waiting=null;if(opts.aa!==AA&&saveOpts()){store.set('best',game.best);location.reload()}}); // đổi khử răng cưa thì khung vẽ phải tạo lại từ đầu; không lưu được thì thôi, tải lại cũng vô ích
dlg.addEventListener('click',e=>{if(e.target===dlg)dlg.close()});
$('#resetKeys').onclick=()=>{waiting=null;Object.assign(binds,defaults());store.set('binds',binds);renderKeys()};
$('#padMode').onclick=e=>{const v=e.target.dataset.v;if(v){opts.pads=v;saveOpts();applyInput()}};
for(const[id,k]of[['#optShake','shake'],['#optWords','words'],['#optLine','line'],['#optShowPads','showPads'],['#optShowUlt','showUlt'],['#optAa','aa']]){$(id).checked=opts[k];$(id).onchange=e=>{opts[k]=e.target.checked;saveOpts();applyInput()}}
if(!['refined','first'].includes(opts.kit))opts.kit='refined';$('#optKit').value=opts.kit; // tên bộ tiếng cũ hoặc lạ thì về mặc định
$('#optKit').onchange=e=>{ // đổi xong đấm thử ba cú cho nghe
  opts.kit=e.target.value;saveOpts();queueKit(opts.kit);
  audioOn();['straight','hook','upper'].forEach((k,i)=>setTimeout(()=>hitSound(k,.9,0),80+i*300));
};
// bấm chuột xong thì nhả focus, để Space vẫn là phím đấm
document.addEventListener('pointerup',()=>setTimeout(()=>{const f=document.activeElement;if(f&&f.matches('.tool,.menu button,.sheet button,.sheet input,.pad,.ult'))f.blur()},0));
let toastT;export function toast(s){const t=$('#toast');t.textContent=s;t.classList.add('on');clearTimeout(toastT);toastT=setTimeout(()=>t.classList.remove('on'),2400)}

