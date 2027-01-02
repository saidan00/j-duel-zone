/* Takes pictures of a boss's body through the Test Lab, every side and every pose, one sheet for each phase in tests/.out: node tests/looks.mjs [scene id] [--portrait] [--docs] [--one="Phase=2,Side=Back,Pose=Stand"]
   --docs: larger sheets, saved as model.webp and model-phase-2.webp in docs/bosses/<scene id>/.
   The buttons come from looks in the boss's file (src/target/target.ts). Look at the sheets: nothing may sink into anything else, and face and hands stay free */
import {createServer} from 'vite';import {chromium} from 'playwright-core';import {fileURLToPath} from 'node:url';import {existsSync,mkdirSync,writeFileSync} from 'node:fs';
const root=fileURLToPath(new URL('..',import.meta.url)),argv=process.argv.slice(2),key=argv.find(a=>!a.startsWith('--'))||'guardian',one=argv.find(a=>a.startsWith('--one='))?.slice(6),tall=argv.includes('--portrait'),docs=argv.includes('--docs'),album=`${root}docs/bosses/${key}/`,out=root+'tests/.out/',errors=[],T0=Date.now();mkdirSync(out,{recursive:true});if(docs&&!existsSync(album)){console.log('FAIL there is no folder '+album);process.exit(1)}
const server=await createServer({root,logLevel:'error',server:{port:0,host:'127.0.0.1',hmr:false,watch:null}});await server.listen();
const b=await chromium.launch({channel:'chrome',headless:true,args:['--mute-audio','--force_high_performance_gpu','--autoplay-policy=no-user-gesture-required']}),p=await b.newPage({viewport:tall?{width:390,height:780}:{width:960,height:600},deviceScaleFactor:one?2:1});
p.on('pageerror',e=>errors.push(String(e.stack||e).slice(0,600)));p.on('console',m=>{if(m.type()==='error'&&!/404/.test(m.text()))errors.push(m.text().slice(0,600))});p.setDefaultTimeout(40000);let bad=0;
try{
  await p.addInitScript(k=>sessionStorage.setItem('lab',k),key);await p.goto(`http://127.0.0.1:${server.httpServer.address().port}/?lab`);
  await p.waitForFunction(()=>document.querySelector('#lab .labHead b')?.textContent==='Ready',null,{polling:50});
  const gpu=await p.evaluate(async()=>{const{gl}=await import('/src/engine/webgl.ts'),{stage}=await import('/src/target/target.ts');stage.hands=false;document.head.insertAdjacentHTML('beforeend','<style>body>*:not(canvas):not(#lab){visibility:hidden!important}#lab{opacity:0}</style>');return gl.getParameter(gl.getExtension('WEBGL_debug_renderer_info').UNMASKED_RENDERER_WEBGL)});
  const rows=await p.$$eval('#lab .labLooks>div',l=>l.map(r=>[...r.children].map(b=>b.textContent))),press=(r,t)=>p.evaluate(([r,t])=>[...document.querySelectorAll('#lab .labLooks>div')[r].children].find(b=>b.textContent===t).click(),[r,t]);
  const speed=v=>p.evaluate(async v=>{(await import('/src/lab/clock.ts')).clock.speed=v},v),shot=async(picks,name)=>{for(const[r,t]of picks)await press(r,t);await speed(3);await p.waitForTimeout(850);await speed(0);await p.waitForTimeout(60);return p.screenshot(name?{path:out+name}:{type:'jpeg',quality:88})};
  if(!rows.length){await shot([],`looks-${key}-one.png`);console.log('it offers no looks: one picture, tests/.out/looks-'+key+'-one.png')}
  else if(one){await shot(one.split(',').map(s=>{const t=s.split('=')[1];return[rows.findIndex(r=>r.includes(t)),t]}),`looks-${key}-one-${one.replace(/[^\w=]+/g,'-')}.png`);console.log('done')}
  else for(const phase of rows[0]){const list=[...rows[1].map(s=>[s,rows[2][0]]),...rows[2].slice(1).map(s=>[rows[1][0],s])],pics=[];
    for(const[side,pose]of list)pics.push([side+', '+pose,(await shot([[0,phase],[1,side],[2,pose]])).toString('base64')]);
    const q=await b.newPage({viewport:{width:tall?1180:docs?1920:1460,height:100}});await q.setContent('<body style="margin:0;background:#222;color:#fff;font:14px sans-serif;display:grid;gap:4px;grid-template-columns:repeat('+(tall?5:3)+',1fr)">'+pics.map(([t,d])=>`<div style="position:relative"><img style="width:100%;display:block" src="data:image/jpeg;base64,${d}"><b style="position:absolute;left:8px;top:6px">${t}</b></div>`).join(''));
    if(docs){const png=(await q.screenshot({fullPage:true})).toString('base64'),webp=await q.evaluate(async s=>{const i=new Image();i.src='data:image/png;base64,'+s;await i.decode();const c=document.createElement('canvas');c.width=i.width;c.height=i.height;c.getContext('2d').drawImage(i,0,0);return c.toDataURL('image/webp',.9)},png),f=`model${phase===rows[0][0]?'':'-phase-'+phase}.webp`;writeFileSync(album+f,Buffer.from(webp.split(',')[1],'base64'));await q.close();console.log('docs/bosses/'+key+'/'+f);continue}
    const f=`looks-${key}-${phase}${tall?'-portrait':''}.png`;await q.screenshot({path:out+f,fullPage:true});await q.close();console.log('tests/.out/'+f)}
  console.log('GPU: '+gpu);
}catch(e){bad=1;console.log('FAIL '+String(e).slice(0,400));await p.screenshot({path:out+'looks-fail.png'}).catch(()=>{})}
if(errors.length){bad=1;console.log('ERROR '+errors.slice(0,3).join('\n'))}
await b.close();await server.close();console.log((bad?'failed ':'ok ')+((Date.now()-T0)/1000).toFixed(0)+' s');process.exit(bad);
