/* Draws share.jpg, the picture a chat or social network shows under a link to the game: Woodclad winding up its jab, the player's gloves, the logo. Run: node tools/share.mjs
   Real frame of the fight from the Test Lab (dev server), put together at 1200 x 630. --try=Jab,Stand,Roar draws those poses (buttons of the lab) into tests/.out instead, to choose from.
   Draw it again when the logo or the body of boss 1 changes, and raise the ?v= in src/index.html: networks keep the old picture by its address */
import {createServer} from 'vite';import {chromium} from 'playwright-core';import {fileURLToPath} from 'node:url';import {mkdirSync,readFileSync,statSync} from 'node:fs';
const root=fileURLToPath(new URL('..',import.meta.url)),tries=process.argv.find(a=>a.startsWith('--try='))?.slice(6).split(','),T0=Date.now();
const W=1200,H=630,CX=835,WIDE=2*CX,ZOOM=1.2; // CX: where the boss stands, right of the logo. It is always in the middle of the game, so the game is drawn wider and its right side cut off. ZOOM: larger and cut off at the bottom, so face and fists still read in a small preview
const logo=/<defs>[\s\S]*?<\/defs>/.exec(readFileSync(root+'src/index.html','utf8'))[0];
const server=await createServer({root,logLevel:'error',server:{port:0,host:'127.0.0.1',hmr:false,watch:null}});await server.listen();
const b=await chromium.launch({channel:'chrome',headless:true,args:['--mute-audio','--force_high_performance_gpu','--autoplay-policy=no-user-gesture-required']});let bad=0;
try{
  const p=await b.newPage({viewport:{width:WIDE,height:H},deviceScaleFactor:2}),q=await b.newPage({viewport:{width:W,height:H}});p.setDefaultTimeout(60000);
  await p.addInitScript(()=>sessionStorage.setItem('lab','duel'));await p.goto(`http://127.0.0.1:${server.httpServer.address().port}/?lab`);await p.bringToFront();
  await p.waitForFunction(()=>document.querySelector('#lab .labHead b')?.textContent==='Ready',null,{polling:50});
  const gpu=await p.evaluate(async()=>{
    document.head.insertAdjacentHTML('beforeend','<style>body>*:not(canvas):not(#lab){visibility:hidden!important}#lab{opacity:0}</style>');
    const{gl}=await import('/src/engine/webgl.ts');return gl.getParameter(gl.getExtension('WEBGL_debug_renderer_info').UNMASKED_RENDERER_WEBGL)});
  for(const pose of tries||['Jab']){
    await p.bringToFront();
    await p.evaluate(async pose=>{
      const{clock}=await import('/src/lab/clock.ts'),{duel,DU_TELL}=await import('/src/bosses/wooden/state.ts'),{duFist}=await import('/src/bosses/wooden/body.ts'),wait=ms=>new Promise(f=>setTimeout(f,ms));
      duel.fx.length=0;clock.speed=1;[...document.querySelectorAll('#lab .labLooks button')].find(b=>b.textContent===pose).click();await wait(1500);
      if(pose==='Jab')duel.fx.push({k:0,at:()=>duFist(1),r:1.25,t:400,life:1000,a:.25,c:DU_TELL.fast}); // the blue flash of duTell() in show.ts, held still
      await wait(150);clock.speed=0;await wait(100)},pose);
    const game=(await p.screenshot()).toString('base64'),out=root+(tries?`tests/.out/share-${pose}.jpg`:'share.jpg');if(tries)mkdirSync(root+'tests/.out',{recursive:true});
    await q.setContent(`<body style="margin:0;overflow:hidden;background:#0d0b1a"><img style="position:absolute;left:${CX-CX*ZOOM}px;top:0;width:${WIDE*ZOOM}px" src="data:image/png;base64,${game}">
      <svg width="0" height="0" style="position:absolute">${logo}</svg><svg style="position:absolute;left:28px;top:128px;width:560px;height:318px" viewBox="0 0 500 284"><use href="#logo"/></svg>`);
    await q.evaluate(()=>document.querySelector('img').decode());await q.screenshot({path:out,type:'jpeg',quality:86});console.log(`${out}, ${Math.round(statSync(out).size/1024)} KB`);
  }
  console.log(`GPU: ${gpu}, ${((Date.now()-T0)/1000).toFixed(0)} s`);
}catch(e){bad=1;console.log('FAIL '+String(e).slice(0,400))}
await b.close();await server.close();process.exit(bad);
