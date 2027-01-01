// Opens a game version in Chrome, freezes clock and randomness, runs a scenario and returns frames
import {createServer} from 'node:http';import {gzipSync} from 'node:zlib';import {readFile} from 'node:fs/promises';import {existsSync} from 'node:fs';import {execFileSync} from 'node:child_process';
import {extname,join,resolve} from 'node:path';import {fileURLToPath} from 'node:url';import {chromium} from 'playwright-core';
export const ROOT=resolve(fileURLToPath(new URL('..',import.meta.url)));
const TYPE={'.html':'text/html; charset=utf-8','.js':'text/javascript','.css':'text/css','.json':'application/json','.webp':'image/webp','.png':'image/png','.jpg':'image/jpeg'};

/** Serves a game version: 'git:<ref>' is index.html at that commit, anything else is a folder on disk. Pass a function returning the folder to switch versions midway. */
export async function serve(what,{sw=false,cut,port=0,page}={}){ // sw: also serve the service worker. cut(path): return true to drop the connection, faking a network outage. page(html): change the page on its way out
  const at=()=>resolve(ROOT,typeof what==='string'?what:what()),one=typeof what==='string'&&what.startsWith('git:')?execFileSync('git',['show',what.slice(4)+':index.html'],{cwd:ROOT,maxBuffer:1<<28}):null,dir=one?null:at();
  if(dir&&!existsSync(join(dir,'index.html')))throw new Error('not found: '+dir+'/index.html');
  const s=createServer(async(q,r)=>{const p=decodeURIComponent(new URL(q.url,'http://x').pathname),f=p==='/'?'/index.html':p;if(cut?.(f))return q.socket.destroy();
    try{let b=one?(f==='/index.html'?one:null):await readFile(join(at(),f));if(!b||!sw&&/^\/(sw\.js|manifest)/.test(f))throw 0;if(page&&f==='/index.html')b=page(String(b));r.setHeader('content-type',TYPE[extname(f)]||'application/octet-stream');if(/^\.(html|js|css)$/.test(extname(f))){r.setHeader('content-encoding','gzip');r.end(gzipSync(b))}else r.end(b)}catch{r.statusCode=404;r.end()}});
  await new Promise(ok=>s.listen(port,'127.0.0.1',ok));return{url:`http://127.0.0.1:${s.address().port}/`,close:()=>s.close()};
}

// The game loop must not run on its own before freezing, or the initial state differs every time
const seed=()=>{window.requestAnimationFrame=()=>0;let a=1;window.__seed=s=>{a=s|0};Math.random=()=>{a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}};
/** Opens the game until everything is baked. opts is written into the player's settings before it runs. only: just wait for the loading screen to go. */
export async function open(url,{w=960,h=540,opts={},args=[],errors=[],init,sw=false,only=false}={}){
  const b=await chromium.launch({channel:'chrome',headless:true,args:['--mute-audio','--force_high_performance_gpu','--disable-gpu-watchdog','--autoplay-policy=no-user-gesture-required',...args]});
  const p=await(await b.newContext({viewport:{width:w,height:h},deviceScaleFactor:1,serviceWorkers:sw?'allow':'block'})).newPage();
  p.on('pageerror',e=>errors.push(String(e.stack||e).slice(0,400)));p.on('console',m=>{if(m.type()==='error'&&!/404/.test(m.text()))errors.push(m.text().slice(0,400))});
  await p.addInitScript(seed);await p.addInitScript(o=>localStorage.setItem('punchbag.opts',JSON.stringify(o)),{sound:false,aa:false,...opts});
  if(init)await p.addInitScript(init);
  const t=Date.now();await p.goto(url);
  await p.waitForFunction(()=>document.querySelector('#load')===null,null,{timeout:120000,polling:50});const loaded=Date.now()-t;
  const hook=await readFile(new URL('hook.js',import.meta.url),'utf8');await p.addScriptTag({content:hook});
  if(!only)await p.waitForFunction(()=>TG.ready(),null,{timeout:180000,polling:200});
  return{b,p,hook,loaded,full:Date.now()-t,errors,close:()=>b.close()};
}
/** Installs the fake clock and the control functions shared by all scenarios. */
export const freeze=p=>p.evaluate(async()=>{
  TG.calm();let clk=1e6;performance.now=()=>clk;TG.clock(clk);TG.perf.skip=1e9;TG.view.q=1;TG.resize();
  const c=document.createElement('canvas'),x=c.getContext('2d',{willReadFrequently:true});window.TT={
    step(n=1,d=1000/60){while(n--)TG.tick(clk+=d)},
    reset(s=7){__seed(s);TG.game.time=100;TG.game.rot=0;TG.game.last=-1e9},
    still(){ // clear leftover swing and shake. The original lets a new scene inherit these, the version with scenes/scene.ts does not, so comparing them needs a reset on scene change
      for(const k of['a1','w1','a2','w2','bend','bv'])TG.bag[k]=[0,0];TG.bag.tw=TG.bag.twv=0;for(const k of['stop','shake','quake','kz','kv','kzTo','wave','flash','lean'])TG.game[k]=0;TG.game.hits=0},
    shots:[],
    shot(name){TG.render();c.width=480;c.height=Math.round(480*TG.glc.height/TG.glc.width);x.drawImage(TG.glc,0,0,c.width,c.height);x.drawImage(TG.fxc,0,0,c.width,c.height);
      const d=x.getImageData(0,0,c.width,c.height).data,o=new Uint8Array(d.length/4*3);for(let i=0,j=0;i<d.length;i+=4){o[j++]=d[i];o[j++]=d[i+1];o[j++]=d[i+2]}
      let s='';for(let i=0;i<o.length;i+=32768)s+=String.fromCharCode(...o.subarray(i,i+32768));TT.shots.push({name,w:c.width,h:c.height,rgb:btoa(s),jpg:TT.keep?c.toDataURL('image/jpeg',.85):''})},
    idle(max=4000){while(TG.game.busy&&max--)TT.step(1,33)}
  };
});
