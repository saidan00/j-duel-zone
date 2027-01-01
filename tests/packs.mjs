/* Separate chunks and offline play: node tests/packs.mjs [--mode test build] [normal build, used as the "new version" in the update test]. About a minute */
import {serve,open} from './lib.mjs';
const A=process.argv[2]||'tests/.out/build',B=process.argv[3]||'dist';let bad=0;
const say=(n,ok,x)=>{if(!ok)bad=1;console.log((ok?'ok   ':'FAIL ')+n+(x===undefined?'':': '+JSON.stringify(x)))};
const opts={stance:'weaving',fins:['orbital','spear','palms']},until=(p,f,a)=>p.waitForFunction(f,a,{timeout:60000,polling:100});
const hit=p=>p.evaluate(()=>{const a=TG.game.hits;let t=performance.now();TG.requestPunch(1,'straight');for(let i=0;i<90;i++)TG.tick(t+=16.7);return TG.game.hits-a});
const enter=(url,o)=>open(url,{...o,only:true});

const CASES={
  async 'fails once then reloads'(){
    const seen={};const s=await serve(A,{cut:f=>/weaving|orbital/.test(f)&&!(seen[f]=(seen[f]||0)+1,seen[f]>1)}),errors=[],g=await enter(s.url,{opts,errors});
    const r=await g.p.evaluate(()=>({stance:TG.STANCES.weaving.pack,opts:TG.stance.id}));say('fails once then reloads: enters the game with the chosen stance',r.stance===null&&r.opts==='weaving'&&await hit(g.p)===1,r);await g.close();s.close()},
  async 'fails for good'(){
    let down=true;const s=await serve(A,{cut:f=>down&&/weaving|orbital|palms/.test(f)}),g=await enter(s.url,{opts});
    const r=await g.p.evaluate(()=>({weaving:!!TG.STANCES.weaving.pack,orbital:!!TG.FINISHERS.orbital.pack,saved:TG.opts.stance}));
    say('fails for good: still enters the game with Boxing, settings unchanged',r.weaving&&r.orbital&&r.saved==='weaving'&&await hit(g.p)===1,r);
    down=false;await g.p.evaluate(()=>dispatchEvent(new Event('online')));
    const ok=await until(g.p,()=>TG.ready()).then(()=>true,()=>false);const back=await g.p.evaluate(async()=>{let t=performance.now();for(let i=0;i<60&&TG.stance.id!=='weaving';i++){TG.tick(t+=33);await new Promise(r=>setTimeout(r,50))}return TG.stance.id});say('back online: loads every chunk, takes up the chosen stance again',ok&&back==='weaving',back);await g.close();s.close()},
  async 'offline'(){
    let off=false;const s=await serve(A,{sw:true,cut:()=>off}),errors=[],g=await open(s.url,{opts,errors,sw:true});
    await until(g.p,async()=>{const r=await navigator.serviceWorker.getRegistration();return!!r?.active&&r.active.state==='activated'&&!!navigator.serviceWorker.controller});
    off=true;errors.length=0;await g.p.reload();await until(g.p,()=>document.querySelector('#load')===null);await g.p.addScriptTag({content:g.hook});
    const ok=await until(g.p,()=>TG.ready()).then(()=>true,()=>false),left=await g.p.evaluate(()=>[...Object.values(TG.STANCES),...Object.values(TG.FINISHERS)].filter(x=>x.pack).map(x=>x.id));
    const r=await g.p.evaluate(()=>{let t=performance.now();const fin=[];for(const id of['orbital','serpent']){TG.opts.fins=[id,id,id];TG.setRage(100);TG.unleash(0);let seen='no move';for(let i=0;i<4000&&TG.game.busy;i++){TG.tick(t+=33);if(TG.fin.cur)seen=TG.fin.cur.id}fin.push(seen)}TG.goTo('duel');for(let i=0;i<30;i++)TG.tick(t+=16.7);return{fin,scene:TG.scene.now.id}});
    say('offline: reopens, has every chunk, plays finishers and enters the duel',ok&&!left.length&&r.fin.join()==='orbital,serpent'&&r.scene==='duel'&&!errors.length,{left,...r,errors:errors.slice(0,3)});await g.close();s.close()},
  async 'update'(){
    let now=A;const s=await serve(()=>now,{sw:true}),g=await open(s.url,{sw:true}),ctl=()=>until(g.p,()=>!!navigator.serviceWorker.controller);await ctl();
    const old=await g.p.evaluate(()=>performance.getEntriesByType('resource').map(e=>new URL(e.name).pathname).filter(x=>/assets\/(main|test-hook|palms|duel)-/.test(x)));
    now=B;await g.p.evaluate(async()=>{const r=await navigator.serviceWorker.getRegistration();await r.update()});await until(g.p,async()=>(await caches.keys()).length===2&&!(await navigator.serviceWorker.getRegistration()).installing);
    const res=await g.p.evaluate(l=>Promise.all(l.map(u=>fetch(u).then(r=>r.status,()=>0))),old);say('update: an open tab can still get the old version\'s chunks',old.length>=3&&res.every(x=>x===200),{old:old.length,res});
    await g.p.reload();await until(g.p,()=>document.querySelector('#load')===null);say('update: reopening gives the new version',await g.p.evaluate(()=>performance.getEntriesByType('resource').some(e=>/assets\/main-/.test(e.name))&&typeof TG==='undefined'));await g.close();s.close()},
};
const run=([n,f])=>f().catch(e=>say(n,false,String(e.stack||e).slice(0,500)));
const L=Object.entries(CASES);for(let i=0;i<L.length;i+=2)await Promise.all(L.slice(i,i+2).map(run)); // two browsers at a time
process.exit(bad);
