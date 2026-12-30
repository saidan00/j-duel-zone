/* ───────── Nút bấm ───────── */
const padEl={};
(()=>{
  const box=$('#pads'),mk=()=>{const d=document.createElement('div');d.className='cluster';return d},cl=[mk(),mk()];
  const rage=document.createElement('button');rage.id='rage';rage.innerHTML='<i></i><kbd></kbd><span data-t="unleash"></span>';padEl.rage=rage;
  for(const a of ACTIONS)if(stance.moves[a.id]){const[kind,name]=stance.moves[a.id],b=document.createElement('button');b.className='pad'+(a.hand===Rt?' flip':'');b.dataset.ta=a.id;
    b.innerHTML=`<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${KINDS[kind].glyph}"/></svg><kbd></kbd><span>${name}</span>`;padEl[a.id]=b;cl[a.hand].append(b)}
  box.append(cl[0],rage,cl[1]);
  for(const a of ACTIONS){const b=padEl[a.id];
    b.addEventListener('pointerdown',e=>{if(e.button)return;e.preventDefault();noteTouch(e);act(a)});
    b.addEventListener('click',e=>{if(e.detail===0)act(a)});b.addEventListener('contextmenu',e=>e.preventDefault())}
})();
const padT={};
function flashPad(id){const b=padEl[id];b.classList.add('hit');clearTimeout(padT[id]);padT[id]=setTimeout(()=>b.classList.remove('hit'),90)}
const NAMES={Space:'Space',ArrowLeft:'←',ArrowRight:'→',ArrowUp:'↑',ArrowDown:'↓',Enter:'Enter',Backspace:'⌫',Semicolon:';',Quote:"'",Comma:',',Period:'.',Slash:'/',Backslash:'\\',BracketLeft:'[',BracketRight:']',Minus:'-',Equal:'=',Backquote:'`',NumpadEnter:'Num ↵'};
const keyName=c=>!c?tr('keyNone'):c==='ShiftLeft'?tr('shiftL'):c==='ShiftRight'?tr('shiftR'):NAMES[c]||c.replace(/^Key|^Digit/,'').replace(/^Numpad/,'Num ');
let waiting=null;const KEY_ORDER=['jab','cross','hookL','hookR','upL','upR','bodyL','bodyR','rage'].map(id=>ACTIONS.find(a=>a.id===id));
function renderKeys(){
  for(const a of ACTIONS)padEl[a.id].querySelector('kbd').textContent=binds[a.id]?keyName(binds[a.id]):'–';
  $('#keys').replaceChildren(...KEY_ORDER.map(a=>{const d=document.createElement('div');d.className='bind';const s=document.createElement('span');s.textContent=tr(a.id);
    const b=document.createElement('button');b.textContent=waiting===a.id?tr('keyWait'):keyName(binds[a.id]);b.className=waiting===a.id?'wait':'';b.setAttribute('aria-label',tr('keyChange',tr(a.id)));
    b.onclick=()=>{waiting=waiting===a.id?null:a.id;renderKeys();$('#keys').children[KEY_ORDER.indexOf(a)].querySelector('button').focus()};d.append(s,b);return d}));
}
addEventListener('keydown',e=>{
  if(waiting){
    e.preventDefault();e.stopImmediatePropagation();if(e.repeat)return;const id=waiting,i=KEY_ORDER.findIndex(a=>a.id===id);
    if(e.code!=='Escape'){
      if(!e.code||/^(Meta|Control|Alt|Tab|CapsLock|Fn)/.test(e.code)){toast(tr('keyBad'));return}
      const other=ACTIONS.find(a=>a.id!==id&&binds[a.id]===e.code);if(other){binds[other.id]=binds[id];toast(tr('keySwap',tr(other.id)))}
      binds[id]=e.code;store.set('binds',binds);
    }
    waiting=null;renderKeys();$('#keys').children[i].querySelector('button').focus();return;
  }
  if(e.ctrlKey||e.metaKey||e.altKey||$('#settings').open)return;
  if(e.code==='Escape'&&!$('#sheet').hidden){toggleSheet(false);return}
  const f=document.activeElement;
  if(f&&f!==document.body&&f.matches(':focus-visible')&&(/^(Space|Enter)$/.test(e.code)&&f.matches('button')||/^Arrow/.test(e.code)&&f.matches('input')))return;
  const a=ACTIONS.find(a=>binds[a.id]===e.code);if(!a)return;
  e.preventDefault();if(!e.repeat)act(a);
},true);

/* Bấm/kéo trên bao */
let drag=null;
glc.addEventListener('pointerdown',e=>{
  noteTouch(e);if(e.button)return;
  if(!$('#sheet').hidden&&photo.src){drag={id:e.pointerId,x:e.clientX,y:e.clientY};glc.setPointerCapture(e.pointerId);return}
  punchAt(e.clientX,e.clientY);
});
glc.addEventListener('pointermove',e=>{
  if(!drag||drag.id!==e.pointerId)return;const c=photo.cfg[photo.cfg.mode],k=pxPerUnit(BR);
  c.x+=(e.clientX-drag.x)/k;c.y-=(e.clientY-drag.y)/k;drag.x=e.clientX;drag.y=e.clientY;photo.dirty=true;
});
for(const t of['pointerup','pointercancel'])glc.addEventListener(t,e=>{if(drag&&drag.id===e.pointerId){drag=null;savePhotoCfg()}});
glc.addEventListener('contextmenu',e=>e.preventDefault());
document.addEventListener('gesturestart',e=>e.preventDefault());

/* Tự nhận cảm ứng hay bàn phím */
let touchSeen=matchMedia('(hover:none) and (pointer:coarse)').matches;
function applyInput(){
  document.body.dataset.input=opts.pads==='auto'?(touchSeen?'touch':'keys'):opts.pads;
  $('#dropNote').textContent=document.body.dataset.input==='touch'?tr('noteTouch'):tr('noteKeys',CTRL);
  document.querySelectorAll('#padMode button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.v===opts.pads));measureInset();
}
function noteTouch(e){if(e.pointerType==='touch'&&!touchSeen){touchSeen=true;applyInput()}}

/* Cài đặt */
const saveOpts=()=>store.set('opts',opts),dlg=$('#settings');
const SND=['<svg viewBox="0 0 24 24"><path d="M4 9.5v5h3.5L12 18.5v-13L7.5 9.5zM16 9l5 6M21 9l-5 6"/></svg>','<svg viewBox="0 0 24 24"><path d="M4 9.5v5h3.5L12 18.5v-13L7.5 9.5zM15.5 9a4.2 4.2 0 0 1 0 6M18.2 6.2a8.2 8.2 0 0 1 0 11.6"/></svg>'];
const syncSound=()=>{$('#btnSound').innerHTML=SND[+opts.sound];$('#btnSound').setAttribute('aria-pressed',opts.sound)};
$('#btnSound').onclick=()=>{opts.sound=!opts.sound;saveOpts();syncSound();if(opts.sound){audioOn();setTimeout(()=>hitSound('straight',.8,0),60)}};
$('#btnSet').onclick=()=>{waiting=null;renderKeys();dlg.showModal()};
$('#setX').onclick=()=>dlg.close();
dlg.addEventListener('cancel',e=>{if(waiting)e.preventDefault()});
dlg.addEventListener('close',()=>{waiting=null});
dlg.addEventListener('click',e=>{if(e.target===dlg)dlg.close()});
$('#resetKeys').onclick=()=>{waiting=null;Object.assign(binds,defaults());store.set('binds',binds);renderKeys()};
$('#padMode').onclick=e=>{const v=e.target.dataset.v;if(v){opts.pads=v;saveOpts();applyInput()}};
for(const[id,k]of[['#optShake','shake'],['#optWords','words'],['#optLine','line'],['#optBlaze','blazeVoice']]){$(id).checked=opts[k];$(id).onchange=e=>{opts[k]=e.target.checked;saveOpts();syncFin()}}
if(!['refined','first'].includes(opts.kit))opts.kit='refined';$('#optKit').value=opts.kit; // tên bộ tiếng cũ hoặc lạ thì về mặc định
$('#optKit').onchange=e=>{ // đổi xong đấm thử ba cú cho nghe
  opts.kit=e.target.value;saveOpts();queueKit(opts.kit);if(!opts.sound){toast(tr('soundOff'));return}
  audioOn();['straight','hook','upper'].forEach((k,i)=>setTimeout(()=>hitSound(k,.9,0),80+i*300));
};
// bấm chuột xong thì nhả focus, để Space vẫn là phím đấm
document.addEventListener('pointerup',()=>setTimeout(()=>{const f=document.activeElement;if(f&&f.matches('.tool,.sheet button,.sheet input,.pad,#rage'))f.blur()},0));
let toastT;function toast(s){const t=$('#toast');t.textContent=s;t.classList.add('on');clearTimeout(toastT);toastT=setTimeout(()=>t.classList.remove('on'),2400)}

