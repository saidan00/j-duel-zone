// Mở một bản game trong Chrome, đóng băng đồng hồ và ngẫu nhiên, chạy kịch bản và trả về khung hình
import {createServer} from 'node:http';import {gzipSync} from 'node:zlib';import {readFile} from 'node:fs/promises';import {existsSync} from 'node:fs';import {execFileSync} from 'node:child_process';
import {extname,join,resolve} from 'node:path';import {fileURLToPath} from 'node:url';import {chromium} from 'playwright-core';
export const ROOT=resolve(fileURLToPath(new URL('..',import.meta.url)));
const TYPE={'.html':'text/html; charset=utf-8','.js':'text/javascript','.css':'text/css','.json':'application/json','.webp':'image/webp','.png':'image/png','.jpg':'image/jpeg'};

/** Phục vụ một bản game: 'git:<ref>' là index.html ở commit đó, còn lại là thư mục trên máy. Đưa một hàm trả về thư mục thì đổi bản giữa chừng được. */
export async function serve(what,{sw=false,cut}={}){ // sw: cho tải cả service worker. cut(đường dẫn): trả về true thì ngắt kết nối, giả mất mạng
  const at=()=>resolve(ROOT,typeof what==='string'?what:what()),one=typeof what==='string'&&what.startsWith('git:')?execFileSync('git',['show',what.slice(4)+':index.html'],{cwd:ROOT,maxBuffer:1<<28}):null,dir=one?null:at();
  if(dir&&!existsSync(join(dir,'index.html')))throw new Error('không thấy '+dir+'/index.html');
  const s=createServer(async(q,r)=>{const p=decodeURIComponent(new URL(q.url,'http://x').pathname),f=p==='/'?'/index.html':p;if(cut?.(f))return q.socket.destroy();
    try{const b=one?(f==='/index.html'?one:null):await readFile(join(at(),f));if(!b||!sw&&/^\/(sw\.js|manifest)/.test(f))throw 0;r.setHeader('content-type',TYPE[extname(f)]||'application/octet-stream');if(/^\.(html|js|css)$/.test(extname(f))){r.setHeader('content-encoding','gzip');r.end(gzipSync(b))}else r.end(b)}catch{r.statusCode=404;r.end()}});
  await new Promise(ok=>s.listen(0,'127.0.0.1',ok));return{url:`http://127.0.0.1:${s.address().port}/`,close:()=>s.close()};
}

// Vòng lặp của game không được tự chạy trước lúc đóng băng, nếu không trạng thái ban đầu mỗi lần một khác
const seed=()=>{window.requestAnimationFrame=()=>0;let a=1;window.__seed=s=>{a=s|0};Math.random=()=>{a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}};
/** Mở game tới lúc mọi thứ dựng xong. opts ghi vào cài đặt của người chơi trước khi chạy. only: chỉ đợi hết màn hình loading. */
export async function open(url,{w=960,h=540,opts={},args=[],errors=[],init,sw=false,only=false}={}){
  const b=await chromium.launch({channel:'chrome',headless:true,args:['--mute-audio','--disable-gpu-watchdog','--autoplay-policy=no-user-gesture-required',...args]});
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
/** Cài đồng hồ giả và các hàm điều khiển dùng chung cho mọi kịch bản. */
export const freeze=p=>p.evaluate(async()=>{
  TG.calm();let clk=1e6;performance.now=()=>clk;TG.clock(clk);TG.perf.skip=1e9;TG.view.q=1;TG.resize();
  const c=document.createElement('canvas'),x=c.getContext('2d',{willReadFrequently:true});window.TT={
    step(n=1,d=1000/60){while(n--)TG.tick(clk+=d)},
    reset(s=7){__seed(s);TG.game.time=100;TG.game.rot=0;TG.game.last=-1e9},
    still(){ // xoá đà lắc và rung còn lại. Bản gốc để màn mới thừa hưởng mấy thứ này, bản có scenes/scene.ts thì không, nên so hai bản phải đặt lại lúc đổi màn
      for(const k of['a1','w1','a2','w2','bend','bv'])TG.bag[k]=[0,0];TG.bag.tw=TG.bag.twv=0;for(const k of['stop','shake','quake','kz','kv','kzTo','wave','flash','lean'])TG.game[k]=0;TG.game.hits=0},
    shots:[],
    shot(name){TG.render();c.width=480;c.height=Math.round(480*TG.glc.height/TG.glc.width);x.drawImage(TG.glc,0,0,c.width,c.height);x.drawImage(TG.fxc,0,0,c.width,c.height);
      const d=x.getImageData(0,0,c.width,c.height).data,o=new Uint8Array(d.length/4*3);for(let i=0,j=0;i<d.length;i+=4){o[j++]=d[i];o[j++]=d[i+1];o[j++]=d[i+2]}
      let s='';for(let i=0;i<o.length;i+=32768)s+=String.fromCharCode(...o.subarray(i,i+32768));TT.shots.push({name,w:c.width,h:c.height,rgb:btoa(s),jpg:TT.keep?c.toDataURL('image/jpeg',.85):''})},
    idle(max=4000){while(TG.game.busy&&max--)TT.step(1,33)}
  };
});
