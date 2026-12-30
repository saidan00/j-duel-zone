/* ───── Chọn finisher trong Cài đặt ───── */
const FIN_IMG={ // chụp từ chính cảnh trong game, 320x180
  punch:'data:image/jpeg;base64,@b64 fin-punch.jpg@',
  kame:'data:image/jpeg;base64,@b64 fin-kame.jpg@',
  rush:'data:image/jpeg;base64,@b64 fin-rush.jpg@',
  purple:'data:image/jpeg;base64,@b64 fin-purple.jpg@',
  blaze:'data:image/jpeg;base64,@b64 fin-blaze.jpg@',
  none:'data:image/jpeg;base64,@b64 fin-none.jpg@'
};
if(opts.fin!=='random'&&!FINISHERS[opts.fin])opts.fin='punch';
{
  const card=(id,name,pic)=>{const l=document.createElement('label'),i=document.createElement('input'),s=document.createElement('span');l.className='fin';i.type='radio';i.name='fin';i.value=id;i.checked=opts.fin===id;s.textContent=name;
    i.onchange=()=>{opts.fin=id;saveOpts();syncFin()};l.append(i,...pic,s);return l},img=id=>{const i=new Image();i.src=FIN_IMG[id]||'';i.alt='';return i};
  const all=Object.values(FINISHERS),any=card('random','',['punch','kame','rush','purple'].map(img));any.classList.add('any');any.classList.toggle('wide',all.length%2===0);any.querySelector('span').dataset.t='finRandom';
  $('#fins').append(...all.filter(f=>f.random!==false).map(f=>card(f.id,f.name,[img(f.id)])),...all.filter(f=>f.random===false).map(f=>card(f.id,f.name,[img(f.id)])),any);
}
function syncFin(){ // tuỳ chọn riêng chỉ hiện khi đòn đó có thể ra
  for(const f of Object.values(FINISHERS))if(f.options)$('#'+f.options).hidden=!(opts.fin===f.id||opts.fin==='random'&&f.random!==false);
}
syncFin();
$('#finTry').onclick=()=>{ // xem ngay, không cần đầy thanh nộ, xong trả lại thanh nộ như cũ
  if(game.busy){toast(tr('finBusy'));return}dlg.close();audioOn();const keep=game.rage;setTimeout(()=>{if(game.busy)return;setRage(100);unleash();game.keep=keep},180);
};

