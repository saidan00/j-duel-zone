/* ───────── Ô bấm và phím ───────── */
const L=0,Rt=1;
// Tám ô đòn và ô kết liễu. Mỗi ô ra đòn gì là do thế đang dùng quyết định (addStance), nên đổi thế không phải gán lại phím
const ACTIONS=[
  {id:'hookL', hand:L, key:'KeyD'},
  {id:'upL',   hand:L, key:'KeyR'},
  {id:'bodyL', hand:L, key:'KeyV'},
  {id:'jab',   hand:L, key:'KeyF'},
  {id:'upR',   hand:Rt,key:'KeyU'},
  {id:'hookR', hand:Rt,key:'KeyK'},
  {id:'cross', hand:Rt,key:'KeyJ'},
  {id:'bodyR', hand:Rt,key:'KeyN'},
  {id:'rage', key:'Space'}
];
const opts=Object.assign({sound:true,shake:!REDUCED,words:true,line:true,blazeVoice:true,kit:'refined',pads:'auto',lang:'vi'},store.get('opts',{}));
if(!opts.fin)opts.fin=opts.cut===false||(REDUCED&&opts.cut!==true)?'none':'punch';delete opts.cut; // bản cũ chỉ có công tắc bật tắt cảnh anime
const defaults=()=>Object.fromEntries(ACTIONS.map(a=>[a.id,a.key]));
const binds=Object.assign(defaults(),store.get('binds',{}));

