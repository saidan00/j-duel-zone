// Redraws both blueprints: node docs/bosses/swordsman/source/draw.mjs [folder for a draft] (needs Chrome)
import {readFileSync,writeFileSync} from 'node:fs';import {fileURLToPath} from 'node:url';import {resolve} from 'node:path';import {build} from 'vite';import {chromium} from 'playwright-core';
const here=fileURLToPath(new URL('.',import.meta.url)),read=f=>readFileSync(here+f,'utf8'),to=process.argv[2]?resolve(process.argv[2]):here+'..';
const made=await build({configFile:false,root:here,logLevel:'error',build:{write:false,minify:false,lib:{entry:here+'blueprint.ts',formats:['iife'],name:'B'}}}),js=[made].flat()[0].output[0].code.replace(/<\/script/g,'<\\/script');
const b=await chromium.launch({channel:'chrome',headless:true,args:['--force_high_performance_gpu']});
async function shoot(name,html,width,height,scale,select){
  const p=await b.newPage({viewport:{width,height},deviceScaleFactor:scale});p.on('pageerror',e=>{throw e});await p.setContent(html);if(select==='#bp')await p.waitForFunction(()=>document.body.dataset.ready,null,{timeout:60000});
  const png=(await p.locator(select).screenshot()).toString('base64');
  const webp=await p.evaluate(async s=>{const i=new Image();i.src='data:image/png;base64,'+s;await i.decode();const c=document.createElement('canvas');c.width=i.width;c.height=i.height;c.getContext('2d').drawImage(i,0,0);return c.toDataURL('image/webp',.9)},png);
  writeFileSync(to+'/'+name,Buffer.from(webp.split(',')[1],'base64'));await p.close();
}
const html=read('blueprint.html').replace('/*SCRIPT*/',()=>js);
await shoot('blueprint.webp',html,2400,1980,1,'#bp');
await shoot('blueprint-phase-2.webp',html.replace('<div id="bp">','<body data-phase="2"><div id="bp">').replace('BOSS 3 BLUEPRINT','BOSS 3 BLUEPRINT, PHASE 2'),2400,1980,1,'#bp');
await b.close();process.exit();
