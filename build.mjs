// Ghép src/ thành một file index.html chơi được ngay. Chạy: node build.mjs   (thêm --check để chỉ so, không ghi)
import {readFileSync as read,readdirSync,writeFileSync,existsSync} from 'node:fs';
const src=new URL('src/',import.meta.url),out=new URL('index.html',import.meta.url),lf=s=>s.replace(/\r\n/g,'\n'),text=p=>lf(read(new URL(p,src),'utf8')); // git trên Windows đổi xuống dòng thành CRLF
const js=readdirSync(new URL('js/',src)).filter(f=>f.endsWith('.js')).sort().map(f=>text('js/'+f)).join('') // theo số đầu tên file
  .replace(/@b64 ([\w.-]+)@/g,(_,f)=>read(new URL('data/'+f,src)).toString('base64'));
const slot=(html,mark,body)=>{const p=html.split(mark);if(p.length!==2)throw new Error('thiếu chỗ chèn '+mark);return p[0]+body+p[1]};
const html=slot(slot(text('index.html'),'/*@css*/\n',text('style.css')),'/*@js*/\n',js),same=existsSync(out)&&lf(read(out,'utf8'))===html;
if(process.argv.includes('--check')){console.log(same?'index.html khớp với src/':'index.html CHƯA khớp với src/, chạy node build.mjs');process.exit(same?0:1)}
if(!same)writeFileSync(out,html);console.log((same?'không đổi':'đã ghi')+' index.html, '+Math.round(Buffer.byteLength(html)/1024)+' KB');
