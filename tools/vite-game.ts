/* Plugin cho Vite.
   build: gói src/main.ts thành một khối mã rồi đặt vào src/index.html cùng style.css, ra một trang chơi được ngay, mở bằng file:// cũng chạy.
   dev: trang nạp thẳng từng mô-đun, sửa gì trong src/ thì tải lại cả trang */
import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import {dirname,resolve,sep} from 'node:path';
import {fileURLToPath} from 'node:url';
import {build,type Plugin} from 'vite';

const ROOT=new URL('../',import.meta.url),SRC=fileURLToPath(new URL('src/',ROOT));
const lf=(s:string)=>s.replace(/\r\n/g,'\n'); // git trên Windows đổi xuống dòng thành CRLF
const text=(p:string)=>lf(readFileSync(resolve(SRC,p),'utf8'));
// File tĩnh trang cần lúc chạy (xem src/scenes/loop.ts và sw.js); icon.svg chỉ là bản gốc của logo
const STATIC:Record<string,string>={
  'sw.js':'text/javascript','manifest.webmanifest':'application/manifest+json',
  'icon-180.png':'image/png','icon-192.png':'image/png','icon-512.png':'image/png'
};
const BAKE='virtual:bake';

const embed=(code:string)=>code.replace(/@b64 ([\w.-]+)@/g,(_,f)=>readFileSync(resolve(SRC,'data',f)).toString('base64'));
/** Mã nguồn của một tệp dựng và mọi tệp nó nhập, đúng như lúc dựng (đã nhúng dữ liệu @b64, đổi xuống dòng về LF) */
function closure(file:string,seen=new Map<string,string>()){
  if(seen.has(file))return seen;
  const s=embed(lf(readFileSync(file,'utf8')));seen.set(file,s);
  for(const m of s.matchAll(/^(?:import|export)\s*(?:[\w$*{},\s]+?\bfrom\s*)?'([^']+)'/gm)){
    if(!m[1]!.startsWith('.'))throw new Error(file+': tệp dựng chỉ được nhập tệp trong src/');
    closure(resolve(dirname(file),m[1]!),seen);
  }
  return seen;
}
/** Dấu của từng loại đồ dựng sẵn (xem src/engine/bake.ts): chỉ đổi khi mã mà hàm dựng của loại đó chạm tới đổi */
function bakeMarks(){
  const file=resolve(SRC,'engine/bakes.ts'),s=text('engine/bakes.ts'),from=new Map<string,string>(),marks:Record<string,string>={};
  for(const[,names,path]of s.matchAll(/^import \{([^}]*)\} from '([^']+)';/gm))for(const n of names!.split(','))from.set(n.trim(),resolve(dirname(file),path!));
  const list=/export const BAKES=\{([^}]*)\}/.exec(s);if(!list)throw new Error('bakes.ts: không thấy BAKES');
  for(const line of list[1]!.split(',').map(x=>x.trim()).filter(Boolean)){
    const[kind,fn]=line.split(':').map(x=>x.trim()),f=fn&&from.get(fn);
    if(!kind||!f)throw new Error('bakes.ts: mỗi dòng phải là loại:tênHàm nhập từ tệp dựng, đang là '+line);
    const h=createHash('sha256').update(fn);
    for(const[p,code]of[...closure(f)].map(([p,code])=>[p.slice(SRC.length).replaceAll('\\','/'),code]as const).sort((a,b)=>a[0]<b[0]?-1:1))h.update('\0'+p+'\0'+code);
    marks[kind]=h.digest('hex').slice(0,16);
  }
  return marks;
}
const embedData=():Plugin=>({name:'punching-bag-data',transform:(code,id)=>id.endsWith('.ts')&&code.includes('@b64 ')?{code:embed(code),map:null}:undefined});
/** Gói riêng luồng phụ thành một khối IIFE, để nhúng vào trang dưới dạng chữ rồi chạy từ Blob: mở bằng file:// vẫn được */
async function bakeWorker(){
  const r=await build({configFile:false,root:fileURLToPath(ROOT),logLevel:'silent',publicDir:false,plugins:[embedData()],
    build:{write:false,minify:false,modulePreload:false,rolldownOptions:{input:resolve(SRC,'engine/bake-worker.ts'),treeshake:false,output:{format:'iife',strict:true,codeSplitting:false}}}});
  const out=(Array.isArray(r)?r[0]!:r) as {output:{type:string,code?:string}[]},c=out.output.filter(x=>x.type==='chunk');
  if(c.length!==1)throw new Error('luồng phụ phải ra đúng một khối mã, đang là '+c.length);
  return c[0]!.code!;
}
const slot=(html:string,mark:string,body:string)=>{const p=html.split(mark);if(p.length!==2)throw new Error('thiếu chỗ chèn '+mark);return p[0]+body+p[1]};
const page=(js:string)=>slot(slot(text('index.html'),'/*@css*/\n',text('style.css')),'/*@js*/\n',js);

export function game({test=false}={}):Plugin{
  return{
    name:'punching-bag',enforce:'pre',
    config:()=>({build:{rolldownOptions:{input:resolve(SRC,test?'test-hook.ts':'main.ts'),treeshake:false,output:{format:'iife',strict:true,codeSplitting:false}},minify:false,modulePreload:false}}),
    resolveId:id=>id===BAKE?'\0'+BAKE:undefined,
    async load(id){
      if(id!=='\0'+BAKE)return;
      return'export const marks='+JSON.stringify(bakeMarks())+';\nexport const worker='+JSON.stringify(await bakeWorker())+';';
    },
    transform:embedData().transform,
    generateBundle(_,bundle){
      const c=Object.values(bundle).filter(x=>x.type==='chunk');if(c.length!==1)this.error('phải ra đúng một khối mã, đang là '+c.length);
      const js=(c[0] as {code:string}).code;if(js.includes('</script'))this.error('mã game chứa </script, sẽ làm đứt trang');
      for(const name of Object.keys(bundle))delete bundle[name];
      this.emitFile({type:'asset',fileName:'index.html',source:page(js)});
      for(const name of Object.keys(STATIC))this.emitFile({type:'asset',fileName:name,source:readFileSync(new URL(name,ROOT))});
    },
    configureServer(server){
      server.watcher.add(SRC);
      server.watcher.on('all',(event,file)=>{
        if(['add','change','unlink'].includes(event)&&resolve(file).startsWith(resolve(SRC)+sep)){server.moduleGraph.invalidateAll();server.ws.send({type:'full-reload',path:'*'})}
      });
      server.middlewares.use((req,res,next)=>{
        const path=(req.url??'/').split('?')[0].slice(1)||'index.html';
        try{
          let body:string|Buffer,type:string;
          if(path==='index.html'){
            body=page("import('/src/main.ts');\n").replace('<head>\n','<head>\n<script type="module" src="/@vite/client"></script>\n');
            type='text/html; charset=utf-8';
          }else if(Object.hasOwn(STATIC,path)){body=readFileSync(new URL(path,ROOT));type=STATIC[path]!}
          else return next();
          res.setHeader('content-type',type);res.setHeader('cache-control','no-cache');res.end(body);
        }catch(e){next(e)}
      });
    }
  };
}
