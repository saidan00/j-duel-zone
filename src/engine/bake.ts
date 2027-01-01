/* ───────── Bake and store ─────────
   Hand meshes, the dragon head and the sounds are all computed by the machine, taking around ten seconds. After the first computation they are stored in IndexedDB and reused next time.
   window.VAULT is opened by the small snippet in src/index.html before the game runs: got is what has been stored, t0 is when the loading screen appeared */
// @ts-nocheck
import {clamp} from '../core/num.bake.ts';
import {game,perf} from '../late.ts';
import {makeWorker,marks} from 'virtual:bake';
import {packsLeft} from './packs.ts';
export {f32,u32} from './mesh.bake.ts';
export {marks};
let BAKES=null,asked=null; // the bake code is only loaded onto the main thread when the worker cannot do the job
const bakesHere=()=>asked||=import('./bakes.ts').then(m=>{BAKES=m.BAKES;for(const j of JOBS)if(!crew.ok||j.here)j.wait=j.sent=false;bgJobs()},e=>{console.warn(e);asked=null;setTimeout(bakesHere,5000)});
export const vault=window.VAULT||{got:new Map(),db:null,t0:performance.now()},vaultNew=[],boot={on:true,t0:vault.t0}; // boot.on: the loading screen is still up
/* The code that bakes visuals and sounds lives in *.bake.ts files: pure code that touches no DOM, WebGL, audio or game state (tools/check.mjs guards this), so the worker can run exactly those functions.
   Each kind of item is declared in engine/bakes.ts. An item's stamp = the source stamp of its kind (the bake file and every file it imports, computed by the plugin at build time) + arguments:
   changing the code or arguments rebakes that item; changing other parts of the game keeps the old items usable. Anything computed from game state (screen size, flight path) must be passed in as arguments */
const markOf=s=>{let a=0x811c9dc5,b=5381;for(let i=0;i<s.length;i++){const c=s.charCodeAt(i);a=Math.imul(a^c,16777619);b=Math.imul(b,33)+c|0}return(a>>>0).toString(36)+(b>>>0).toString(36)};
const bakeKey=(kind,args,n)=>kind+'|'+markOf(marks[kind]+JSON.stringify(args))+'#'+n;
/* Get an item: kind is declared in bakes.ts, args are the arguments for the bake function, n is which variant (sounds have several variants).
   When called inside a later() job and the store does not have it yet, the job is suspended (throws WAIT); once the worker has baked it, the job runs again from the start. So inside that job, call kept() before changing any state.
   When called outside later() it bakes on the spot, but the bake code may not have been loaded yet (throws NOT_YET): only sounds may be called that way, see takes() in audio.ts */
export const NOT_YET={};const WAIT={},askedKeys=new Set,askedKinds=new Set;let jobNow=null;
export function kept(kind,args=[],n=0){
  const k=bakeKey(kind,args,n),v=vault.got.get(k);askedKeys.add(k);askedKinds.add(kind);
  if(v!==undefined){vault.got.delete(k);if(jobNow)jobNow.took.push([k,v]);return v}
  if(jobNow&&crew.ok&&!jobNow.here){jobNow.need={k,kind,args};throw WAIT}
  if(!BAKES){bakesHere();if(!jobNow)throw NOT_YET;jobNow.here=jobNow.sent=true;throw WAIT} // sent: do not hand it to the worker again
  const x=BAKES[kind](...args);if(!crew.ok)vaultNew.push([k,x]);return x; // while the worker is alive, only store what the worker baked
}
export function flushVault(){ // store in batches; if out of space or the browser refuses, give up, it is recomputed next time
  const l=vaultNew.splice(0);if(!vault.db||!l.length)return;
  try{const s=vault.db.transaction('baked','readwrite',{durability:'relaxed'}).objectStore('baked');for(const[k,v]of l)s.put(v,k)}catch(e){console.warn(e)}
}
function sweepVault(){if(packsLeft())return; // all jobs done: items nobody asked for belong to an old game version, drop them. Kinds never asked for are left alone (the sound kit not selected). And while packages are still not loaded we do not know what they need, so wait
  const old=[...vault.got.keys()].filter(k=>{const kind=k.split('|')[0];return!askedKeys.has(k)&&(!marks[kind]||askedKinds.has(kind))});for(const k of old)vault.got.delete(k);
  if(vault.db&&old.length)try{const s=vault.db.transaction('baked','readwrite').objectStore('baked');for(const k of old)s.delete(k)}catch(e){console.warn(e)}
}
/* Workers: at most three during loading, once in game only one works at a time. Shut down when all work is done. If the browser will not create them, crew.ok=false and everything is baked on the spot */
export const crew={ok:typeof Worker==='function',list:[]};
function crewDown(e){console.warn('worker failed, baking on the spot',e);if(e&&e.preventDefault)e.preventDefault();crew.ok=false;crew.list.splice(0).forEach(w=>w.terminate());for(const j of JOBS)j.wait=j.sent=false;bgJobs()}
function crewNext(){ // hand work to idle workers, in JOBS order
  if(!crew.ok)return;
  for(let i=0,max=boot.on?clamp((navigator.hardwareConcurrency||4)>>1,1,3):1;i<max;i++){
    const j=JOBS.find(j=>j.wait&&!j.sent);if(!j||!boot.on&&crew.list.some(w=>w.job))return;
    let w=crew.list.find(w=>!w.job);
    if(!w){if(crew.list.length>=max)return;
      try{w=makeWorker()}catch(e){crewDown(e);return}
      crew.list.push(w);w.onerror=crewDown;w.onmessage=({data:r})=>{const j=w.job,{k,kind}=j.need;w.job=null;j.wait=j.sent=false;
        if(r.err){console.error('baking '+kind+' in the worker: '+r.err);j.here=true}else{vault.got.set(k,r.v);vaultNew.push([k,r.v])}crewNext();bgJobs()}}
    w.job=j;j.sent=true;const{kind,args}=j.need;w.postMessage({kind,args});
  }
}
/* Bake jobs: later(id,fn,w). id: the finisher or stance that needs it ('' is shared); until done that move cannot be used. fn returns true if unfinished and will be called again. w: how heavy compared with a normal job, used to compute the progress bar.
   During loading they run back to back; once in game they run when idle (bgJobs) */
export const JOBS=[];let jobT=0,jobWait=0;
export function later(id,fn,w=1,snd=false){JOBS.push({id,fn,w,snd})} // snd: a sound baking job, queued after meshes
export function jobStep(){ // do one job; false if every job is waiting for the worker
  const j=JOBS.find(j=>!j.wait);if(!j)return false;let more=false;jobNow=j;j.took=[];
  try{more=j.fn()===true}catch(e){if(e===WAIT){j.wait=true;for(const[k,v]of j.took)vault.got.set(k,v);jobNow=null;crewNext();return true}console.error(e)}
  jobNow=null;if(!more)JOBS.splice(JOBS.indexOf(j),1);return true;
}
export const jobsFirst=id=>{const l=JOBS.filter(j=>j.id===id);if(l.length)JOBS.splice(0,JOBS.length,...l,...JOBS.filter(j=>j.id!==id))}; // the player just pressed this move
export function bgJobs(){
  clearTimeout(jobT);if(boot.on)return;
  if(!JOBS.length){flushVault();sweepVault();crew.list.splice(0).forEach(w=>w.terminate());return}
  if(JOBS.every(j=>j.wait)){crewNext();return} // the worker calls back here when it finishes an item
  jobT=setTimeout(()=>{
    if(game.busy||performance.now()-game.last<600&&++jobWait<40){jobT=setTimeout(bgJobs,70);return} // while a move is playing, wait; while punching, wait at most about four seconds
    jobWait=0;const t=performance.now();jobStep();if(performance.now()-t>8)perf.skip=Math.max(perf.skip,5);if(vaultNew.length>8)flushVault();bgJobs();
  },30);
}
