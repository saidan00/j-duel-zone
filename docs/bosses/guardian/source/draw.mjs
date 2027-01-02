// Redraws the pictures of this folder's parent: node docs/bosses/guardian/source/draw.mjs [blueprint|blueprint-phase-2|moves|moves-phase-2] [folder] (needs Chrome). With names, joined by commas, only those; with a folder, the draft goes there
import {readFileSync,writeFileSync} from 'node:fs';import {fileURLToPath} from 'node:url';import {build} from 'vite';import {chromium} from 'playwright-core';
const here=fileURLToPath(new URL('.',import.meta.url)),read=f=>readFileSync(here+f,'utf8'),[,,only,to=here+'..']=process.argv;
const b=await chromium.launch({channel:'chrome',headless:true,args:['--force_high_performance_gpu']});
const made={},script=async f=>made[f]??=[await build({configFile:false,root:here,logLevel:'error',build:{write:false,minify:false,lib:{entry:here+f+'.ts',formats:['iife'],name:'B'}}})].flat()[0].output[0].code.replace(/<\/script/g,'<\\/script');
async function shoot(name,source,phase,change=h=>h,quality=.9){
  if(only&&!only.split(',').includes(name))return;const js=await script(source),html=change(read(source+'.html')).replace('<div id="bp">',`<body data-phase="${phase}"><div id="bp">`).replace('/*SCRIPT*/',()=>js);
  const p=await b.newPage({viewport:{width:2400,height:1560}});p.on('pageerror',e=>{throw e});await p.setContent(html);await p.waitForFunction(()=>document.body.dataset.ready,null,{timeout:60000});
  const png=(await p.locator('#bp').screenshot()).toString('base64');
  const webp=await p.evaluate(async([s,q])=>{const i=new Image();i.src='data:image/png;base64,'+s;await i.decode();const c=document.createElement('canvas');c.width=i.width;c.height=i.height;c.getContext('2d').drawImage(i,0,0);return c.toDataURL('image/webp',q)},[png,quality]);
  writeFileSync(to+'/'+name+'.webp',Buffer.from(webp.split(',')[1],'base64'));await p.close();
}
await shoot('blueprint','blueprint',1);
await shoot('blueprint-phase-2','blueprint',2,h=>h.replace('BOSS 2 BLUEPRINT','BOSS 2 BLUEPRINT, PHASE 2'));
await shoot('moves','moves',1,h=>h,.75); // many small pictures in one: smaller files, and the lines stay clean
await shoot('moves-phase-2','moves',2,h=>h,.75);
await b.close();process.exit();
