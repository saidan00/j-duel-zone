/* Plays every finisher on every opponent in the Test Lab (src/lab/) of the dev server, three times as fast: node tests/lab.mjs [finisher ids] [--who=guardian] [--look=2] [--save]   --who: only this opponent, by scene id (duel, guardian, training). --look: press this button of its looks first, such as phase 2. --save: pictures in tests/.out */
import {createServer} from 'vite';import {chromium} from 'playwright-core';import {fileURLToPath} from 'node:url';
const root=fileURLToPath(new URL('..',import.meta.url)),argv=process.argv.slice(2),only=argv.filter(a=>!a.startsWith('--')),save=argv.includes('--save'),one=argv.find(a=>a.startsWith('--who='))?.slice(6),dress=argv.find(a=>a.startsWith('--look='))?.slice(7),T0=Date.now(),errors=[];let bad=0;
const say=(ok,s)=>{if(!ok)bad++;console.log((ok?'ok    ':'FAIL  ')+s)};
const server=await createServer({root,logLevel:'error',server:{port:0,host:'127.0.0.1',hmr:false,watch:null}});await server.listen();
const b=await chromium.launch({channel:'chrome',headless:true,args:['--mute-audio','--force_high_performance_gpu','--autoplay-policy=no-user-gesture-required']}),p=await b.newPage({viewport:{width:900,height:560}});
p.on('pageerror',e=>errors.push(String(e.stack||e).slice(0,300)));p.setDefaultTimeout(30000);
const head=(s,timeout=30000)=>p.waitForFunction(s=>document.querySelector('#lab .labHead b')?.textContent===s,s,{timeout,polling:30});
try{
  const url=`http://127.0.0.1:${server.httpServer.address().port}/`;await p.goto(url);await p.waitForFunction(()=>!document.querySelector('#load'),null,{timeout:60000});
  say(await p.isVisible('#goLab'),'the opening screen has the button');if(save){await p.setViewportSize({width:900,height:760});await p.screenshot({path:root+'tests/.out/lab-menu.png'});await p.setViewportSize({width:900,height:560})}
  await p.click('#goLab');await head('Ready',60000);say(true,'boss ready '+((Date.now()-T0)/1000).toFixed(0)+' s');
  await p.evaluate(async()=>{(await import('/src/lab/clock.ts')).clock.speed=3}); // the game moves at most .05 s a frame: three times is the most it can follow
  const list=await p.$$eval('#lab .labFins button',l=>l.map(b=>b.dataset.fin)),[who,ids]=await p.$$eval('#lab>div:nth-child(2) button',l=>[l.map(b=>b.textContent),l.map(b=>b.dataset.v)]),plays=list.filter(f=>!only.length||only.includes(f));
  if(!plays.length)say(false,'no such finisher, there are: '+list.join(', '));if(one&&!ids.includes(one))say(false,`no opponent ${one}, there are: ${ids.join(', ')}`);
  for(let i=0;i<who.length;i++){if(one&&ids[i]!==one)continue;
    if(i){await p.click(`#lab>div:nth-child(2) button:nth-child(${i+1})`);await p.waitForTimeout(250);await head('Ready')}const late=[];
    if(dress&&!await p.evaluate(t=>{const b=[...document.querySelectorAll('#lab .labLooks button')].find(b=>b.textContent===t);b?.click();return!!b},dress)){say(false,who[i]+' has no look '+dress);continue}
    for(const f of plays){const n=errors.length;try{await p.click(`#lab [data-fin=${f}]`);await head('Playing');if(save&&(one||!i)){await p.waitForTimeout(900);await p.screenshot({path:`${root}tests/.out/lab-${f}.png`})}await head('Ready')}catch{late.push(f+' never ended')}if(errors.length>n)late.push(f+': '+errors[n])}
    say(!late.length,who[i]+': '+(late.join(' | ')||plays.length+' finishers play and come back'));
  }
  await p.click('#lab .labHead button:last-child');await p.waitForFunction(()=>!document.querySelector('#lab')&&!document.querySelector('#mHome').hidden||!document.querySelector('#mMap').hidden);say(true,'closing goes back to the menu');
  say(await p.evaluate(()=>!/"progress"|"wins"/.test(JSON.stringify(localStorage))),'nothing is written to the progress');
}catch(e){say(false,String(e).slice(0,300));await p.screenshot({path:root+'tests/.out/lab-fail.png'}).catch(()=>{})}
say(!errors.length,'no errors'+(errors[0]?': '+errors[0]:''));await b.close();await server.close();
console.log((bad?bad+' failed':'all passed')+' '+((Date.now()-T0)/1000).toFixed(0)+' s');process.exit(bad?1:0);
