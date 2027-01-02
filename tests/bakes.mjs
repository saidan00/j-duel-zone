/* Are the baked items bit for bit the same as the original? Usage: node tests/bakes.mjs [--a=git:<ref>] [--b=<folder>]   (without --b it builds src/)
   Opens both versions, waits for baking to finish, reads every item in the IndexedDB store 'punchbag-kept'/'baked' and compares by kind (keys may differ because the code marks differ). Two passes:
   worker: before each item, the worker's Math.random is reseeded from kind + arguments; each item is also compared by exact kind + arguments
   in place:  Worker creation is blocked, everything is baked on the main thread (including a few items the normal build does not store). Math.random is fixed to one number, because the two versions bake in different orders */
import {join} from 'node:path';
import {ROOT,serve,open} from './lib.mjs';
const opt=(k,d)=>process.argv.find(a=>a.startsWith('--'+k+'='))?.slice(k.length+3)??d;
const A=opt('a','git:2ad4e69'),B=opt('b',''),BUILT=join(ROOT,'tests/.out/build-bakes-'+process.pid);
if(!B){const{build}=await import('vite');await build({root:ROOT,mode:'test',logLevel:'warn',build:{outDir:BUILT,emptyOutDir:true}})}

// runs in the page
function worker(){
  const seed=`{let a=1;Math.random=()=>{a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
addEventListener('message',({data})=>{const s=JSON.stringify([data.kind,data.args]);a=0x811c9dc5;for(let i=0;i<s.length;i++)a=Math.imul(a^s.charCodeAt(i),16777619)})}\n`;
  const B=window.Blob,W=window.Worker;window.Blob=class extends B{constructor(p,o){super(o?.type==='text/javascript'?[seed,...p]:p,o)}};
  window.__sent=[];window.Worker=class extends W{
    constructor(u){super(String(u).startsWith('blob:')?u:URL.createObjectURL(new B([seed+`importScripts(${JSON.stringify(new URL(u,document.baseURI).href)})`],{type:'text/javascript'})));this.addEventListener('message',({data})=>__sent.push([this.last.kind+' '+JSON.stringify(this.last.args),data.err??__digest(data.v)]))} // registered before the game's onmessage, so it reads first
    postMessage(m,t){this.last=m;super.postMessage(m,t)}
  };
}
function digest(){
  window.__digest=v=>{
    if(ArrayBuffer.isView(v)){const u=new Uint8Array(v.buffer,v.byteOffset,v.byteLength);let a=0x811c9dc5,b=5381;for(let i=0;i<u.length;i++){a=Math.imul(a^u[i],16777619);b=Math.imul(b,33)+u[i]|0}return v.constructor.name+':'+v.length+':'+(a>>>0).toString(16)+(b>>>0).toString(16)}
    if(v&&typeof v==='object')return(Array.isArray(v)?'[':'{')+Object.keys(v).map(k=>k+'='+__digest(v[k])).join(',')+'}';
    return JSON.stringify(v);
  };
}
const stored=()=>new Promise((ok,no)=>{const r=indexedDB.open('punchbag-kept',2);r.onerror=()=>no(r.error);r.onsuccess=()=>{const s=r.result.transaction('baked').objectStore('baked'),K=s.getAllKeys(),X=s.getAll();X.onsuccess=()=>ok(K.result.map((k,i)=>[k.split('|')[0],__digest(X.result[i])]))}});

async function read(url,mode){
  const errors=[],g=await open(url,{errors,init:`(${digest})();`+(mode==='main'?'window.Worker=undefined;Math.random=()=>.37;':`(${worker})();`)});
  try{
    await g.p.waitForTimeout(1500); // last batch of stores
    return{items:(await g.p.evaluate(stored)).map(x=>x.join(' ')).sort(),sent:await g.p.evaluate(()=>(window.__sent||[]).map(x=>x.join(' ')).sort()),errors};
  }finally{await g.close()}
}
const ADDED=['duelsnd ["alert"]','duelsnd ["dash"]','hand [[[-25,56,36],[-17,52,32],[-19,58,36],[-27,63,40]],[[0.084,-0.014,-0.05],[0.168,-0.006,0.012],[0.196,-0.058,0.076]],0,[2.2,2.2,2.2,2.2],[0.84,0.13]]','hand [[[-25,56,36],[-17,52,32],[-19,58,36],[-27,63,40]],[[0.084,-0.014,-0.05],[0.168,-0.006,0.012],[0.196,-0.058,0.076]],0,[2.2,2.2,2.2,2.2],[1.59,0.13]]']; // made on purpose after the original: kind and arguments as sent to the worker. Something lost or changed still fails, because the original item is then missing
const sa=await serve(A),sb=await serve(B||BUILT);let bad=0;
try{
  for(const mode of['worker','main']){
    const[a,b]=await Promise.all([read(sa.url,mode),read(sb.url,mode)]),kinds={};
    for(const x of a.items){const k=x.split(' ')[0];(kinds[k]??=[0,0,0])[0]++}
    for(const x of b.items){const k=x.split(' ')[0];(kinds[k]??=[0,0,0])[1]++}
    const diff=(p,q)=>{const l=[...q];return p.filter(x=>{const i=l.indexOf(x);if(i<0)return true;l.splice(i,1);return false})};
    const lost=diff(a.items,b.items),extra=diff(b.items,a.items),lostSent=diff(a.sent,b.sent),extraSent=diff(b.sent,a.sent).filter(x=>!ADDED.some(k=>x.startsWith(k+' '))),errors=[...a.errors,...b.errors];
    for(const k of ADDED){const i=extra.findIndex(x=>x.startsWith(k.split(' ')[0]+' '));if(i<0)errors.push('not made: '+k);else extra.splice(i,1)}
    const n=lost.length+extra.length+lostSent.length+extraSent.length+errors.length;if(n||!a.items.length)bad++;
    console.log((n?'FAIL ':'ok   ')+(mode==='main'?'in place':'worker')+': original store '+a.items.length+' items, new '+b.items.length+' items'+(mode==='worker'?'; sent to worker '+a.sent.length+'/'+b.sent.length+' items, matched by kind + arguments':''));
    console.log('      '+Object.entries(kinds).map(([k,[x,y]])=>k+' '+x+'/'+y).join(', '));
    for(const[t,l]of[['only in original',[...lost,...lostSent]],['only in new',[...extra,...extraSent]],['error',errors]])for(const x of l.slice(0,8))console.log('      '+t+': '+x.slice(0,200));
  }
}finally{sa.close();sb.close()}
console.log(bad?'FAIL':'all passed');process.exit(bad?1:0);
