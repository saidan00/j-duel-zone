// Ghép src/ thành nội dung index.html. build.mjs và vite.config.ts dùng chung, để hai đường build luôn ra một bản.
import {readFileSync as read,readdirSync} from 'node:fs';

export const SRC=new URL('../src/',import.meta.url);
export const lf=s=>s.replace(/\r\n/g,'\n'); // git trên Windows đổi xuống dòng thành CRLF

const slot=(html,mark,body)=>{const p=html.split(mark);if(p.length!==2)throw new Error('thiếu chỗ chèn '+mark);return p[0]+body+p[1]};

export function assemble(src=SRC){
  const text=p=>lf(read(new URL(p,src),'utf8'));
  const js=readdirSync(new URL('js/',src)).filter(f=>f.endsWith('.js')).sort().map(f=>text('js/'+f)).join('') // theo số đầu tên file
    .replace(/@b64 ([\w.-]+)@/g,(_,f)=>read(new URL('data/'+f,src)).toString('base64'));
  return slot(slot(text('index.html'),'/*@css*/\n',text('style.css')),'/*@js*/\n',js);
}
