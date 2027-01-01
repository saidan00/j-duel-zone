/* Plugin cho Vite.
   build: có hai kiểu, cùng một nguồn.
     nhiều tệp (mặc định, vào dist/): phần chính, mỗi finisher, thế, boss một gói, ảnh và luồng phụ để riêng. Dùng cho trang công khai: lần đầu chỉ tải phần cần chơi ngay.
     một tệp (one: true, build.mjs dùng để ra index.html ở gốc): mọi thứ nhúng vào trang, mở thẳng bằng file:// cũng chạy.
   dev: trang nạp thẳng từng mô-đun, sửa gì trong src/ thì tải lại cả trang */
import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import {basename,dirname,extname,resolve,sep} from 'node:path';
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
const MIME:Record<string,string>={'.jpg':'image/jpeg','.png':'image/png','.webp':'image/webp'},BAKE='virtual:bake';
const sign=(s:string|Uint8Array)=>createHash('sha256').update(s).digest('hex').slice(0,8);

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
/** '@url tên-ảnh@' trong mã: địa chỉ của ảnh trong src/data. Bản một tệp thì là data:, bản nhiều tệp thì là assets/tên-dấu.đuôi, files nhận nội dung để ghi ra */
const urls=(code:string,files:Map<string,Uint8Array>|null)=>code.replace(/@url ([\w.-]+)@/g,(_,f:string)=>{
  const data=readFileSync(resolve(SRC,'data',f)),ext=extname(f);if(!files)return`data:${MIME[ext]};base64,`+data.toString('base64');
  const name=`assets/${basename(f,ext)}-${sign(data)}${ext}`;files.set(name,data);return name;
});
const embedData=():Plugin=>({name:'punching-bag-data',transform:(code,id)=>id.endsWith('.ts')&&code.includes('@b64 ')?{code:embed(code),map:null}:undefined});
/** Gói riêng luồng phụ thành một khối IIFE, để nhúng vào trang dưới dạng chữ rồi chạy từ Blob: mở bằng file:// vẫn được */
async function bakeWorker(minify:boolean){
  const r=await build({configFile:false,root:fileURLToPath(ROOT),logLevel:'silent',publicDir:false,plugins:[embedData()],
    build:{write:false,minify,modulePreload:false,rolldownOptions:{input:resolve(SRC,'engine/bake-worker.ts'),treeshake:false,output:{format:'iife',strict:true,codeSplitting:false}}}});
  const out=(Array.isArray(r)?r[0]!:r) as {output:{type:string,code?:string}[]},c=out.output.filter(x=>x.type==='chunk');
  if(c.length!==1)throw new Error('luồng phụ phải ra đúng một khối mã, đang là '+c.length);
  return c[0]!.code!;
}
const slot=(html:string,mark:string,body:string)=>{const p=html.split(mark);if(p.length!==2)throw new Error('thiếu chỗ chèn '+mark);return p[0]+body+p[1]};
const page=(js:string,preload='')=>slot(slot(slot(text('index.html'),'/*@css*/\n',text('style.css')),'/*@js*/\n',js),'<!--@preload-->\n',preload);
/* Bản nhiều tệp: báo trước cho trình duyệt tải phần chính cùng gói của thế và ba finisher đang chọn, khỏi đợi phần chính chạy rồi mới biết cần gì.
   Chỉ là gợi ý, sai cũng không hỏng: chọn sao cho giống src/ui/actions.ts */
const preloadScript=(packs:Record<string,string[]>,main:string)=>`<script>(()=>{const P=${JSON.stringify(packs)},g=k=>{try{return JSON.parse(localStorage.getItem('punchbag.'+k))}catch{}},o=g('save')?.opts||g('opts')||{};
for(const u of new Set([${JSON.stringify(main)},...[o.stance,...Array.isArray(o.fins)?o.fins:['punch','kame','blaze']].flatMap(i=>P[i]||[])])){const l=document.createElement('link');l.rel='modulepreload';l.href=u;document.head.append(l)}})()</script>\n`;

export function game({test=false,one=false}={}):Plugin{
  const files=new Map<string,Uint8Array>();let dev=false;
  return{
    name:'punching-bag',enforce:'pre',
    config(_,{command}){dev=command==='serve';return{base:'./',build:{rolldownOptions:{checks:{emptyImportMeta:!one},input:{main:resolve(SRC,test?'test-hook.ts':'main.ts')},treeshake:false,
      output:one?{format:'iife',strict:true,codeSplitting:false}:{format:'es',strict:true,entryFileNames:'assets/[name]-[hash].js',chunkFileNames:'assets/[name]-[hash].js'}},minify:!one,modulePreload:false}}},
    resolveId:id=>id===BAKE?'\0'+BAKE:undefined,
    async load(id){
      if(id!=='\0'+BAKE)return;
      const worker=await bakeWorker(!one),name=`assets/bake-${sign(worker)}.js`;let make=`new Worker(url||=URL.createObjectURL(new Blob([${JSON.stringify(worker)}],{type:'text/javascript'})))`;
      if(!one&&!dev){files.set(name,Buffer.from(worker));make=`new Worker(${JSON.stringify(name)})`} // địa chỉ tính từ trang
      return`export const marks=${JSON.stringify(bakeMarks())};\nlet url;export const makeWorker=()=>${make};`;
    },
    transform:(code,id)=>id.endsWith('.ts')&&/@(b64|url) /.test(code)?{code:urls(embed(code),one||dev?null:files),map:null}:undefined,
    generateBundle(_,bundle){
      const chunks=Object.values(bundle).filter(x=>x.type==='chunk'),main=chunks.find(c=>c.isEntry)!;let html:string;
      if(one){
        if(chunks.length!==1)this.error('phải ra đúng một khối mã, đang là '+chunks.length);if(main.code.includes('</script'))this.error('mã game chứa </script, sẽ làm đứt trang');
        for(const name of Object.keys(bundle))delete bundle[name];html=page(main.code);
      }else{
        const need=(f:string,seen=new Set<string>()):Set<string>=>{const c=chunks.find(c=>c.fileName===f);if(c&&!c.isEntry&&!seen.has(f)){seen.add(f);c.imports.forEach(i=>need(i,seen))}return seen};
        html=page(`import('./${main.fileName}').catch(LOADFAIL);\n`,preloadScript(Object.fromEntries(chunks.filter(c=>c.isDynamicEntry&&c.name!=='bakes').map(c=>[c.name,[...need(c.fileName)]])),main.fileName));
        for(const[fileName,source]of files)this.emitFile({type:'asset',fileName,source});
      }
      this.emitFile({type:'asset',fileName:'index.html',source:html});
      for(const name of Object.keys(STATIC))if(one||name!=='sw.js')this.emitFile({type:'asset',fileName:name,source:readFileSync(new URL(name,ROOT))});
      if(!one){ // sw.js biết đủ mọi tệp của bản này. Dấu của bản tính cả nội dung trang và chính sw.js
        const sw=lf(readFileSync(new URL('tools/sw-dist.js',ROOT),'utf8')),core=['./','index.html',...Object.keys(STATIC).filter(n=>n!=='sw.js'),main.fileName,...main.imports,...[...files.keys()].filter(f=>f.includes('/bake-')||/fin-(punch|kame|blaze)-/.test(f))];
        const rest=[...chunks.map(c=>c.fileName),...files.keys()].filter(f=>!core.includes(f)).sort(),list=(l:string[])=>JSON.stringify(l).slice(1,-1);
        this.emitFile({type:'asset',fileName:'sw.js',source:slot(slot(slot(sw,"'@build@'",JSON.stringify(sign(html+rest.join()+sw+Object.keys(STATIC).filter(n=>n!=='sw.js').map(n=>sign(readFileSync(new URL(n,ROOT))))))),"'@core@'",list(core)),"'@files@'",list(rest))});
      }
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
