/* ───────── Dựng sẵn và lưu lại ─────────
   Lưới bàn tay, đầu rồng và âm thanh đều do máy tự tính, cả chục giây. Lần đầu tính xong thì cất vào IndexedDB, lần sau lấy ra dùng.
   window.VAULT do đoạn mã nhỏ trong src/index.html mở trước khi game chạy: got là những gì đã cất, code là mã của game, t0 là lúc màn hình loading hiện lên */
// @ts-nocheck
import {clamp} from '../core/base.ts';
import {game,perf} from '../late.ts';
import bakeBlocks from 'virtual:bake-blocks';
export const vault=window.VAULT||{got:new Map(),db:null,t0:performance.now()},vaultNew=[],boot={on:true,t0:vault.t0}; // boot.on: màn hình loading còn đang che
//@dung luoi
export const f32=a=>a instanceof Float32Array?a:new Float32Array(a),u32=a=>a instanceof Uint32Array?a:new Uint32Array(a);
//@het
/* Mã dựng hình và tiếng nằm giữa hai dòng //@dung <tên khối> và //@het trong các tệp src/js. baker(loại, các khối cần, hàm dựng) khai một loại đồ dựng sẵn.
   Luồng phụ chỉ nhận đúng các khối đó, nên hàm dựng không thể lén dùng thứ gì ở ngoài: thiếu khối thì báo lỗi ReferenceError ngay. Vì vậy dấu của một món = mã các khối + tham số là đủ:
   sửa khối hay tham số thì món đó tự dựng lại, sửa chỗ khác trong game thì đồ cũ vẫn dùng được. Thứ gì tính từ trạng thái game (cỡ màn hình, đường bay) thì phải đưa vào bằng tham số.
   Hàm dựng chỉ được trả về mảng số có kiểu (Float32Array...), hoặc object/mảng chứa chúng */
export const BAKES={};
const markOf=s=>{let a=0x811c9dc5,b=5381;for(let i=0;i<s.length;i++){const c=s.charCodeAt(i);a=Math.imul(a^c,16777619);b=Math.imul(b,33)+c|0}return(a>>>0).toString(36)+(b>>>0).toString(36)};
export function baker(kind,names,fn){const l=names.split(' '),miss=l.filter(n=>!bakeBlocks.some(b=>b[0]===n));if(miss.length)console.error('baker '+kind+': không có khối '+miss);
  const code=bakeBlocks.filter(b=>l.includes(b[0])).map(b=>b[1]).join('\n');BAKES[kind]={fn,code,mark:markOf(code+fn.name)}}
const bakeKey=(kind,args,n)=>kind+'|'+markOf(BAKES[kind].mark+JSON.stringify(args))+'#'+n;
/* Lấy một món: kind đã khai bằng baker, args là tham số cho hàm dựng, n là bản thứ mấy (tiếng có vài bản khác nhau).
   Gọi trong một việc của later() mà kho chưa có thì việc đó tạm nghỉ (ném WAIT), luồng phụ dựng xong thì chạy lại từ đầu. Vì vậy trong việc đó hãy gọi kept() trước rồi mới sửa trạng thái.
   Gọi ở ngoài later() thì dựng ngay tại chỗ */
const WAIT={},askedKeys=new Set,askedKinds=new Set;let jobNow=null;
export function kept(kind,args=[],n=0){
  const k=bakeKey(kind,args,n),v=vault.got.get(k);askedKeys.add(k);askedKinds.add(kind);
  if(v!==undefined){vault.got.delete(k);if(jobNow)jobNow.took.push([k,v]);return v}
  if(jobNow&&crew.ok&&!jobNow.here){jobNow.need={k,kind,args};throw WAIT}
  const x=BAKES[kind].fn(...args);if(!crew.ok)vaultNew.push([k,x]);return x; // còn luồng phụ mà phải dựng ở đây thì không cất: ở đây hàm dựng thấy được cả game nên dấu chưa chắc đủ
}
export function flushVault(){ // cất theo từng đợt; hết chỗ hay trình duyệt không cho thì thôi, lần sau tính lại
  const l=vaultNew.splice(0);if(!vault.db||!l.length)return;
  try{const s=vault.db.transaction('baked','readwrite',{durability:'relaxed'}).objectStore('baked');for(const[k,v]of l)s.put(v,k)}catch(e){console.warn(e)}
}
function sweepVault(){ // mọi việc đã xong: món nào không ai hỏi tới là đồ của bản game cũ, bỏ đi. Loại chưa hỏi lần nào thì để yên (bộ tiếng đang không chọn)
  const old=[...vault.got.keys()].filter(k=>{const kind=k.split('|')[0];return!askedKeys.has(k)&&(!BAKES[kind]||askedKinds.has(kind))});for(const k of old)vault.got.delete(k);
  if(vault.db&&old.length)try{const s=vault.db.transaction('baked','readwrite').objectStore('baked');for(const k of old)s.delete(k)}catch(e){console.warn(e)}
}
/* Luồng phụ: tối đa ba luồng lúc loading, vào game rồi thì mỗi lúc chỉ một luồng làm. Xong hết việc thì tắt. Trình duyệt không cho tạo thì crew.ok=false, mọi thứ dựng tại chỗ */
export const crew={ok:typeof Worker==='function'&&bakeBlocks.length>0,list:[]};
const CREW_SRC=`const G={};onmessage=({data:{kind,code,name,args}})=>{let r;try{G[kind]=G[kind]||Function('"use strict";'+code+'\\nreturn '+name)();r={v:G[kind](...args)}}catch(e){r={err:String(e)}}
const T=new Set,f=x=>{if(ArrayBuffer.isView(x))T.add(x.buffer);else if(x&&typeof x==='object')Object.values(x).forEach(f)};f(r.v);postMessage(r,[...T])}`;
function crewDown(e){console.warn('luồng phụ hỏng, dựng tại chỗ',e);if(e&&e.preventDefault)e.preventDefault();crew.ok=false;crew.list.splice(0).forEach(w=>w.terminate());for(const j of JOBS)j.wait=j.sent=false;bgJobs()}
function crewNext(){ // giao việc cho luồng đang rảnh, theo thứ tự trong JOBS
  if(!crew.ok)return;
  for(let i=0,max=boot.on?clamp((navigator.hardwareConcurrency||4)>>1,1,3):1;i<max;i++){
    const j=JOBS.find(j=>j.wait&&!j.sent);if(!j||!boot.on&&crew.list.some(w=>w.job))return;
    let w=crew.list.find(w=>!w.job);
    if(!w){if(crew.list.length>=max)return;
      try{crew.url=crew.url||URL.createObjectURL(new Blob([CREW_SRC],{type:'text/javascript'}));w=new Worker(crew.url)}catch(e){crewDown(e);return}
      crew.list.push(w);w.onerror=crewDown;w.onmessage=({data:r})=>{const j=w.job,{k,kind}=j.need;w.job=null;j.wait=j.sent=false;
        if(r.err){console.error('dựng '+kind+' ở luồng phụ: '+r.err);j.here=true}else{vault.got.set(k,r.v);vaultNew.push([k,r.v])}crewNext();bgJobs()}}
    w.job=j;j.sent=true;const{kind,args}=j.need,b=BAKES[kind];w.postMessage({kind,code:b.code,name:b.fn.name,args});
  }
}
/* Việc dựng sẵn: later(id,fn,w). id: finisher hay thế cần tới nó ('' là dùng chung), chưa xong thì đòn đó chưa ra được. fn trả về true nếu còn dở, sẽ được gọi tiếp. w: nặng chừng nào so với việc thường, để tính thanh tiến độ.
   Đang loading thì làm liền một mạch, vào game rồi thì làm lúc rảnh (bgJobs) */
export const JOBS=[];let jobT=0,jobWait=0;
export function later(id,fn,w=1,snd=false){JOBS.push({id,fn,w,snd})} // snd: việc dựng tiếng, xếp sau lưới
export function jobStep(){ // làm một việc; false nếu việc nào cũng đang đợi luồng phụ
  const j=JOBS.find(j=>!j.wait);if(!j)return false;let more=false;jobNow=j;j.took=[];
  try{more=j.fn()===true}catch(e){if(e===WAIT){j.wait=true;for(const[k,v]of j.took)vault.got.set(k,v);jobNow=null;crewNext();return true}console.error(e)}
  jobNow=null;if(!more)JOBS.splice(JOBS.indexOf(j),1);return true;
}
export const jobsFirst=id=>{const l=JOBS.filter(j=>j.id===id);if(l.length)JOBS.splice(0,JOBS.length,...l,...JOBS.filter(j=>j.id!==id))}; // người chơi vừa bấm đòn này
export function bgJobs(){
  clearTimeout(jobT);if(boot.on)return;
  if(!JOBS.length){flushVault();sweepVault();crew.list.splice(0).forEach(w=>w.terminate());return}
  if(JOBS.every(j=>j.wait)){crewNext();return} // luồng phụ dựng xong một món thì gọi lại đây
  jobT=setTimeout(()=>{
    if(game.busy||performance.now()-game.last<600&&++jobWait<40){jobT=setTimeout(bgJobs,70);return} // đang diễn đòn thì đợi; đang đấm thì đợi tối đa chừng bốn giây
    jobWait=0;const t=performance.now();jobStep();if(performance.now()-t>8)perf.skip=Math.max(perf.skip,5);if(vaultNew.length>8)flushVault();bgJobs();
  },30);
}
