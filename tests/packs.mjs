/* Gói tải riêng và chơi lúc mất mạng: node tests/packs.mjs [bản --mode test] [bản thường, làm "bản mới" cho bài cập nhật]. Chừng một phút */
import {serve,open} from './lib.mjs';
const A=process.argv[2]||'tests/.out/build',B=process.argv[3]||'dist';let bad=0;
const say=(n,ok,x)=>{if(!ok)bad=1;console.log((ok?'đạt  ':'HỎNG ')+n+(x===undefined?'':': '+JSON.stringify(x)))};
const opts={stance:'weaving',fins:['orbital','spear','palms']},until=(p,f,a)=>p.waitForFunction(f,a,{timeout:60000,polling:100});
const hit=p=>p.evaluate(()=>{const a=TG.game.hits;let t=performance.now();TG.requestPunch(1,'straight');for(let i=0;i<90;i++)TG.tick(t+=16.7);return TG.game.hits-a});
const enter=(url,o)=>open(url,{...o,only:true});

const CASES={
  async 'hỏng một lần rồi tải lại được'(){
    const seen={};const s=await serve(A,{cut:f=>/weaving|orbital/.test(f)&&!(seen[f]=(seen[f]||0)+1,seen[f]>1)}),errors=[],g=await enter(s.url,{opts,errors});
    const r=await g.p.evaluate(()=>({stance:TG.STANCES.weaving.pack,opts:TG.stance.id}));say('hỏng một lần rồi tải lại được: vào game với đúng thế đã chọn',r.stance===null&&r.opts==='weaving'&&await hit(g.p)===1,r);await g.close();s.close()},
  async 'hỏng hẳn'(){
    let down=true;const s=await serve(A,{cut:f=>down&&/weaving|orbital|palms/.test(f)}),g=await enter(s.url,{opts});
    const r=await g.p.evaluate(()=>({weaving:!!TG.STANCES.weaving.pack,orbital:!!TG.FINISHERS.orbital.pack,luu:TG.opts.stance}));
    say('hỏng hẳn: vẫn vào game bằng Boxing, cài đặt giữ nguyên',r.weaving&&r.orbital&&r.luu==='weaving'&&await hit(g.p)===1,r);
    down=false;await g.p.evaluate(()=>dispatchEvent(new Event('online')));
    const ok=await until(g.p,()=>TG.ready()).then(()=>true,()=>false);const back=await g.p.evaluate(async()=>{let t=performance.now();for(let i=0;i<60&&TG.stance.id!=='weaving';i++){TG.tick(t+=33);await new Promise(r=>setTimeout(r,50))}return TG.stance.id});say('có mạng lại: tải đủ mọi gói, cầm lại thế đã chọn',ok&&back==='weaving',back);await g.close();s.close()},
  async 'mất mạng'(){
    let off=false;const s=await serve(A,{sw:true,cut:()=>off}),errors=[],g=await open(s.url,{opts,errors,sw:true});
    await until(g.p,async()=>{const r=await navigator.serviceWorker.getRegistration();return!!r?.active&&r.active.state==='activated'&&!!navigator.serviceWorker.controller});
    off=true;errors.length=0;await g.p.reload();await until(g.p,()=>document.querySelector('#load')===null);await g.p.addScriptTag({content:g.hook});
    const ok=await until(g.p,()=>TG.ready()).then(()=>true,()=>false),left=await g.p.evaluate(()=>[...Object.values(TG.STANCES),...Object.values(TG.FINISHERS)].filter(x=>x.pack).map(x=>x.id));
    const r=await g.p.evaluate(()=>{let t=performance.now();const fin=[];for(const id of['orbital','serpent']){TG.opts.fins=[id,id,id];TG.setRage(100);TG.unleash(0);let seen='không ra đòn';for(let i=0;i<4000&&TG.game.busy;i++){TG.tick(t+=33);if(TG.fin.cur)seen=TG.fin.cur.id}fin.push(seen)}TG.goTo('duel');for(let i=0;i<30;i++)TG.tick(t+=16.7);return{fin,scene:TG.scene.now.id}});
    say('mất mạng: mở lại được, đủ mọi gói, đánh được finisher và vào được trận',ok&&!left.length&&r.fin.join()==='orbital,serpent'&&r.scene==='duel'&&!errors.length,{left,...r,errors:errors.slice(0,3)});await g.close();s.close()},
  async 'cập nhật'(){
    let now=A;const s=await serve(()=>now,{sw:true}),g=await open(s.url,{sw:true}),ctl=()=>until(g.p,()=>!!navigator.serviceWorker.controller);await ctl();
    const old=await g.p.evaluate(()=>performance.getEntriesByType('resource').map(e=>new URL(e.name).pathname).filter(x=>/assets\/(main|test-hook|palms|duel)-/.test(x)));
    now=B;await g.p.evaluate(async()=>{const r=await navigator.serviceWorker.getRegistration();await r.update()});await until(g.p,async()=>(await caches.keys()).length===2&&!(await navigator.serviceWorker.getRegistration()).installing);
    const res=await g.p.evaluate(l=>Promise.all(l.map(u=>fetch(u).then(r=>r.status,()=>0))),old);say('cập nhật: thẻ đang mở vẫn lấy được gói của bản cũ',old.length>=3&&res.every(x=>x===200),{old:old.length,res});
    await g.p.reload();await until(g.p,()=>document.querySelector('#load')===null);say('cập nhật: mở lại là bản mới',await g.p.evaluate(()=>performance.getEntriesByType('resource').some(e=>/assets\/main-/.test(e.name))&&typeof TG==='undefined'));await g.close();s.close()},
};
const run=([n,f])=>f().catch(e=>say(n,false,String(e.stack||e).slice(0,500)));
const L=Object.entries(CASES);for(let i=0;i<L.length;i+=2)await Promise.all(L.slice(i,i+2).map(run)); // mỗi lúc hai trình duyệt
process.exit(bad);
