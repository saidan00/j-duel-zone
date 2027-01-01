// Plugin cho Vite: trang game do assemble() ghép, KHÔNG đi qua bộ xử lý HTML/CSS/JS của Vite (mã trong text/plain phải giữ nguyên từng byte)
import {readFileSync} from 'node:fs';
import {resolve,sep} from 'node:path';
import {fileURLToPath} from 'node:url';
import type {Plugin} from 'vite';
import {assemble,SRC} from './assemble.mjs';

const ROOT=new URL('../',import.meta.url);
// File tĩnh trang cần lúc chạy (xem cuối src/js/90-loop.js và sw.js); icon.svg chỉ là bản gốc của logo
const STATIC:Record<string,string>={
  'sw.js':'text/javascript','manifest.webmanifest':'application/manifest+json',
  'icon-180.png':'image/png','icon-192.png':'image/png','icon-512.png':'image/png'
};
const ENTRY='virtual:game',RESOLVED='\0'+ENTRY;

export function game():Plugin{
  return{
    name:'punching-bag',
    // Vite bắt buộc có một entry: đưa module rỗng rồi bỏ chunk của nó đi
    config:()=>({build:{rolldownOptions:{input:ENTRY}}}),
    resolveId:id=>id===ENTRY?RESOLVED:undefined,
    load:id=>id===RESOLVED?'':undefined,
    generateBundle(_,bundle){
      for(const name of Object.keys(bundle))delete bundle[name];
      this.emitFile({type:'asset',fileName:'index.html',source:assemble()});
      for(const name of Object.keys(STATIC))this.emitFile({type:'asset',fileName:name,source:readFileSync(new URL(name,ROOT))});
    },
    configureServer(server){
      const src=resolve(fileURLToPath(SRC));
      server.watcher.add(src);
      server.watcher.on('all',(event,file)=>{
        if(['add','change','unlink'].includes(event)&&resolve(file).startsWith(src+sep))server.ws.send({type:'full-reload',path:'*'});
      });
      server.middlewares.use((req,res,next)=>{
        const path=(req.url??'/').split('?')[0].slice(1)||'index.html';
        try{
          let body:string|Buffer,type:string;
          if(path==='index.html'){
            body=assemble().replace('<head>\n','<head>\n<script type="module" src="/@vite/client"></script>\n');
            type='text/html; charset=utf-8';
          }else if(Object.hasOwn(STATIC,path)){body=readFileSync(new URL(path,ROOT));type=STATIC[path]!}
          else return next();
          res.setHeader('content-type',type);res.setHeader('cache-control','no-cache');res.end(body);
        }catch(e){next(e)}
      });
    }
  };
}
