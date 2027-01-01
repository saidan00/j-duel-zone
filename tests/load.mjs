/* Đo thời gian vào game, xen kẽ hai bản để công bằng: node tests/load.mjs [--a=git:ref] [--b=thư mục] [--n=số lượt]
   lần đầu: kho lưu trống; lần hai: mở lại trang đã có kho. Chỉ đo khi máy rảnh */
import {chromium} from 'playwright-core';import {serve} from './lib.mjs';
const opt=(k,d)=>process.argv.find(a=>a.startsWith('--'+k+'='))?.slice(k.length+3)??d,W={a:opt('a','git:2ad4e69'),b:opt('b','dist')},N=+opt('n',3),out={a:[[],[]],b:[[],[]]},kb={};
for(let i=0;i<N;i++)for(const k of i%2?['b','a']:['a','b']){const s=await serve(W[k]),b=await chromium.launch({channel:'chrome',headless:true,args:['--mute-audio']}),c=await b.newContext({viewport:{width:960,height:540},serviceWorkers:'block'});
  for(const r of[0,1]){const p=await c.newPage(),t=Date.now();await p.goto(s.url);await p.waitForFunction(()=>!document.querySelector('#load'),null,{timeout:90000,polling:30});out[k][r].push(Date.now()-t);if(!r)kb[k]=await p.evaluate(()=>Math.round([...performance.getEntriesByType('navigation'),...performance.getEntriesByType('resource')].reduce((s,e)=>s+e.encodedBodySize,0)/1024));if(!r)await p.waitForTimeout(3500);await p.close()}
  await b.close();s.close()}
const med=l=>[...l].sort((x,y)=>x-y)[l.length>>1];for(const k of['a','b'])console.log(W[k].padEnd(14),'lần đầu',med(out[k][0]),'ms',JSON.stringify(out[k][0]),'| tải',kb[k],'KB (nén) | lần hai',med(out[k][1]),'ms',JSON.stringify(out[k][1]));process.exit(0);
