/* Plugin cho Vite.
   build: gói src/main.ts thành một khối mã rồi đặt vào src/index.html cùng style.css, ra một trang chơi được ngay, mở bằng file:// cũng chạy.
   dev: trang nạp thẳng từng mô-đun, sửa gì trong src/ thì tải lại cả trang */
import {readFileSync} from 'node:fs';
import {resolve,sep} from 'node:path';
import {fileURLToPath} from 'node:url';
import type {Plugin} from 'vite';

const ROOT=new URL('../',import.meta.url),SRC=fileURLToPath(new URL('src/',ROOT));
const lf=(s:string)=>s.replace(/\r\n/g,'\n'); // git trên Windows đổi xuống dòng thành CRLF
const text=(p:string)=>lf(readFileSync(resolve(SRC,p),'utf8'));
// File tĩnh trang cần lúc chạy (xem src/scenes/loop.ts và sw.js); icon.svg chỉ là bản gốc của logo
const STATIC:Record<string,string>={
  'sw.js':'text/javascript','manifest.webmanifest':'application/manifest+json',
  'icon-180.png':'image/png','icon-192.png':'image/png','icon-512.png':'image/png'
};
const BLOCKS='virtual:bake-blocks';

const embed=(code:string)=>code.replace(/@b64 ([\w.-]+)@/g,(_,f)=>readFileSync(resolve(SRC,'data',f)).toString('base64'));
/** Các khối //@dung … //@het: nguyên văn mã nguồn, để luồng phụ chạy riêng và để tính dấu của đồ đã cất (xem src/engine/bake.ts) */
function bakeBlocks(){
  const out:[string,string][]=[];
  for(const[,f]of text('late.ts').matchAll(/from '\.\/(.+?)'/g)){ // khối sau dùng khối trước nên phải theo thứ tự nạp
    const s='\n'+embed(text(f));
    for(let i=0;(i=s.indexOf('\n//@dung ',i))>=0;){const a=s.indexOf('\n',i+1),z=s.indexOf('\n//@het',i);if(z<0)throw new Error(f+': //@dung thiếu //@het');
      out.push([s.slice(i+9,a).trim(),s.slice(a,z).replace(/\bexport (?=(?:const|let|function|class)\b)/g,'')]);i=z}
  }
  return out;
}
const slot=(html:string,mark:string,body:string)=>{const p=html.split(mark);if(p.length!==2)throw new Error('thiếu chỗ chèn '+mark);return p[0]+body+p[1]};
const page=(js:string)=>slot(slot(text('index.html'),'/*@css*/\n',text('style.css')),'/*@js*/\n',js);

export function game({test=false}={}):Plugin{
  return{
    name:'punching-bag',enforce:'pre',
    config:()=>({build:{rolldownOptions:{input:resolve(SRC,test?'test-hook.ts':'main.ts'),treeshake:false,output:{format:'iife',strict:true,codeSplitting:false}},minify:false,modulePreload:false}}),
    resolveId:id=>id===BLOCKS?'\0'+BLOCKS:undefined,
    load:id=>id==='\0'+BLOCKS?'export default '+JSON.stringify(bakeBlocks()):undefined,
    transform:(code,id)=>id.endsWith('.ts')&&code.includes('@b64 ')?{code:embed(code),map:null}:undefined,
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
