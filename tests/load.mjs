/* Measures game load time, alternating the two versions to be fair: node tests/load.mjs [--a=git:ref] [--b=folder] [--n=runs]
   first visit: empty storage; second: reopen the page with storage filled. Measure only when the machine is idle */
import {chromium} from 'playwright-core';import {serve} from './lib.mjs';
const opt=(k,d)=>process.argv.find(a=>a.startsWith('--'+k+'='))?.slice(k.length+3)??d,W={a:opt('a','git:2ad4e69'),b:opt('b','dist')},N=+opt('n',3),out={a:[[],[]],b:[[],[]]},kb={};
for(let i=0;i<N;i++)for(const k of i%2?['b','a']:['a','b']){const s=await serve(W[k]),b=await chromium.launch({channel:'chrome',headless:true,args:['--mute-audio','--force_high_performance_gpu']}),c=await b.newContext({viewport:{width:960,height:540},serviceWorkers:'block'});
  for(const r of[0,1]){const p=await c.newPage(),t=Date.now();await p.goto(s.url);await p.waitForFunction(()=>!document.querySelector('#load'),null,{timeout:90000,polling:30});out[k][r].push(Date.now()-t);if(!r)kb[k]=await p.evaluate(()=>Math.round([...performance.getEntriesByType('navigation'),...performance.getEntriesByType('resource')].reduce((s,e)=>s+e.encodedBodySize,0)/1024));if(!r)await p.waitForTimeout(3500);await p.close()}
  await b.close();s.close()}
const med=l=>[...l].sort((x,y)=>x-y)[l.length>>1];for(const k of['a','b'])console.log(W[k].padEnd(14),'first',med(out[k][0]),'ms',JSON.stringify(out[k][0]),'| download',kb[k],'KB (compressed) | second',med(out[k][1]),'ms',JSON.stringify(out[k][1]));process.exit(0);
