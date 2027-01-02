// Redraws the pictures of this folder's parent: node docs/bosses/guardian/source/draw.mjs [blueprint|blueprint-phase-2|moves] (needs Chrome). With a name, only that one
import {readFileSync,writeFileSync} from 'node:fs';import {fileURLToPath} from 'node:url';import {build} from 'vite';import {chromium} from 'playwright-core';import {bend} from './bend.mjs';
const here=fileURLToPath(new URL('.',import.meta.url)),read=f=>readFileSync(here+f,'utf8');
const made=await build({configFile:false,root:here,logLevel:'error',build:{write:false,minify:false,lib:{entry:here+'blueprint.ts',formats:['iife'],name:'B'}}}),js=[made].flat()[0].output[0].code.replace(/<\/script/g,'<\\/script');
const b=await chromium.launch({channel:'chrome',headless:true,args:['--force_high_performance_gpu']});
async function shoot(name,html,width,height,scale,select){
  if(process.argv[2]&&name!==process.argv[2]+'.webp')return;
  const p=await b.newPage({viewport:{width,height},deviceScaleFactor:scale});p.on('pageerror',e=>{throw e});await p.setContent(html);if(select==='#bp')await p.waitForFunction(()=>document.body.dataset.ready,null,{timeout:60000});
  const png=(await p.locator(select).screenshot()).toString('base64');
  const webp=await p.evaluate(async s=>{const i=new Image();i.src='data:image/png;base64,'+s;await i.decode();const c=document.createElement('canvas');c.width=i.width;c.height=i.height;c.getContext('2d').drawImage(i,0,0);return c.toDataURL('image/webp',.9)},png);
  writeFileSync(here+'../'+name,Buffer.from(webp.split(',')[1],'base64'));await p.close();
}
const sheet=read('blueprint.html').replace('/*SCRIPT*/',()=>js);
await shoot('blueprint.webp',sheet,2400,1560,1,'#bp');
await shoot('blueprint-phase-2.webp',sheet.replace('<div id="bp">','<body data-phase="2"><div id="bp">').replace('BOSS 2 BLUEPRINT','BOSS 2 BLUEPRINT, PHASE 2'),2400,1560,1,'#bp');
const bird=bend(read('../../../../src/data/lac-bird.svg').match(/id="ink"[^>]* d="([^"]+)"/)[1],35/.076); // the eye and the tail slits are too small for this one
await shoot('moves.webp','<body style="margin:0;background:#fff;font-family:sans-serif;--text-primary:#111;--text-secondary:#555"><div id="all" style="padding:12px;background:#fff">'+read('moves.html').replace(/<h2.*?<\/h2>/,'').replace('/*BIRD*/',bird)+'</div>',820,1100,2,'#all');
await b.close();process.exit();
