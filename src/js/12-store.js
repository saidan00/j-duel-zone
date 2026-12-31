/* ───────── Dựng sẵn và lưu lại ─────────
   Lưới bàn tay, đầu rồng và âm thanh đều do máy tự tính, cả chục giây. Lần đầu tính xong thì cất vào IndexedDB, lần sau lấy ra dùng.
   window.VAULT do đoạn mã nhỏ trong src/index.html mở trước khi game chạy: got là những gì đã cất, ver là dấu của đúng bản game này (sửa game là kho cũ tự bỏ) */
const vault=window.VAULT||{got:new Map(),ver:'',db:null},vaultNew=[],boot={on:true,t0:performance.now()}; // boot.on: màn hình loading còn đang che
const hasKept=k=>vault.got.has(k);
function stash(k,v){vaultNew.push([k,v]);return v} // v: mảng số, hoặc object/mảng chứa các mảng số
function kept(k,make){const v=vault.got.get(k);if(v===undefined)return stash(k,make());vault.got.delete(k);return v} // có trong kho thì lấy ra, không thì tính rồi cất. k phải đổi theo mọi thứ làm kết quả khác đi
const f32=a=>a instanceof Float32Array?a:new Float32Array(a),u32=a=>a instanceof Uint32Array?a:new Uint32Array(a),packMesh=(P,N,I,A)=>({P:f32(P),N:f32(N),I:u32(I),A:f32(A)}); // lưới gọn lại để cất
function flushVault(){ // cất theo từng đợt; hết chỗ hay trình duyệt không cho thì thôi, lần sau tính lại
  const l=vaultNew.splice(0);if(!vault.db||!l.length)return;
  try{const t=vault.db.transaction('kept','readwrite',{durability:'relaxed'}),s=t.objectStore('kept');for(const[k,v]of l)s.put(v,vault.ver+'|'+k)}catch(e){console.warn(e)}
}
/* Việc dựng sẵn: later(id,fn,w). id: finisher hay thế cần tới nó ('' là dùng chung), chưa xong thì đòn đó chưa ra được. fn trả về true nếu còn dở, sẽ được gọi tiếp. w: nặng chừng nào so với việc thường, để tính thanh tiến độ.
   Đang loading thì làm liền một mạch, vào game rồi thì làm lúc rảnh (bgJobs) */
const JOBS=[],jobSum={all:0,done:0};let jobT=0,jobWait=0;
function later(id,fn,w=1){JOBS.push({id,fn,w});jobSum.all+=w}
function jobStep(){const j=JOBS[0];let more=false;try{more=j.fn()===true}catch(e){console.error(e)}if(!more){JOBS.splice(JOBS.indexOf(j),1);jobSum.done+=j.w}}
const jobsFirst=id=>{const l=JOBS.filter(j=>j.id===id);if(l.length)JOBS.splice(0,JOBS.length,...l,...JOBS.filter(j=>j.id!==id))}; // người chơi vừa bấm đòn này
function bgJobs(){
  clearTimeout(jobT);if(boot.on)return;if(!JOBS.length){flushVault();return}
  jobT=setTimeout(()=>{
    if(game.busy||performance.now()-game.last<600&&++jobWait<40){jobT=setTimeout(bgJobs,70);return} // đang diễn đòn thì đợi; đang đấm thì đợi tối đa chừng bốn giây
    jobWait=0;const t=performance.now();jobStep();if(performance.now()-t>8)perf.skip=Math.max(perf.skip,5);if(vaultNew.length>8)flushVault();bgJobs();
  },30);
}
