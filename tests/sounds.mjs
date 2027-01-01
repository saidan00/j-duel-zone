/* Turns sound on and compares every sound played with the original: node tests/sounds.mjs [--mode test build folder]
   Compares play counts and clip lengths, not waveforms (tests/bakes.mjs covers those) */
import {serve,open,freeze} from './lib.mjs';import {SCENES} from './scenes.mjs';
const[sa,sb]=await Promise.all([serve('git:2ad4e69'),serve(process.argv[2]||'tests/.out/build')]);let bad=0;const q=['duel','fin-spear','fin-punch','stance-weaving','fin-blaze','fin-orbital','fin-palms','fin-inferno','fin-rush','fin-kame','fin-purple','fin-serpent'];
const RETIMED={'fin-serpent':['b62621','b25577']}; // clips of the original that are longer on purpose now: each may be replaced by one clip of another length played as often. fin-serpent: the dragon flies past and then to the bag for longer
const init=()=>{window.__snd=[];Object.defineProperty(BaseAudioContext.prototype,'currentTime',{get:()=>performance.now()/1000}); // duel music follows the audio clock: make that follow the fake clock of freeze()
  for(const C of[AudioBufferSourceNode,OscillatorNode]){const s=C.prototype.start;C.prototype.start=function(...a){__snd.push(this.buffer?'b'+this.buffer.length:'o'+Math.round(this.frequency.value));return s.apply(this,a)}}};
await Promise.all([0,1].map(async()=>{const errors=[],o={w:200,h:120,init,opts:{sound:true}},[a,b]=await Promise.all([open(sa.url,o),open(sb.url,{...o,errors})]);await Promise.all([freeze(a.p),freeze(b.p)]);
  for(const x of[a,b])await x.p.evaluate(()=>{TT.shot=()=>{};TG.act('guard')}); // unlock audio
  await new Promise(r=>setTimeout(r,500));
  for(let n;n=q.shift();){const run=x=>x.p.evaluate(`(()=>{__snd=[];(${SCENES[n].run.toString().replace(/^run/,'function run')})(${JSON.stringify(SCENES[n].arg??null)});const c={};for(const k of __snd)c[k]=(c[k]||0)+1;return c})()`),[r,s]=await Promise.all([run(a),run(b)]),K=[...new Set([...Object.keys(r),...Object.keys(s)])],d=K.filter(k=>r[k]!==s[k]),sum=o=>Object.values(o).reduce((a,b)=>a+b,0);
    const old=RETIMED[n]||[],gone=d.filter(k=>r[k]&&!s[k]),came=d.filter(k=>s[k]&&!r[k]),swap=old.length&&gone.length===d.length-came.length&&gone.every(k=>old.includes(k))&&came.length===gone.length&&sum(r)===sum(s),ok=(!d.length||swap)&&sum(s)>0;if(!ok)bad=1;console.log((ok?'ok    ':'FAIL  ')+n.padEnd(16)+sum(r)+' / '+sum(s)+' sounds'+(d.length?' differ: '+d.slice(0,8).map(k=>k+' '+(r[k]||0)+'/'+(s[k]||0)).join(', '):''))}
  if(errors.length){bad=1;console.log('ERROR',errors.slice(0,4))}await a.close();await b.close()}));
sa.close();sb.close();console.log(bad?'DIFFERENCES FOUND':'all passed');process.exit(bad);
