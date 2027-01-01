// Dựng src/ thành một file index.html chơi được ngay, mở thẳng bằng file:// cũng chạy. Bản nhiều tệp cho trang công khai: npm run build:dist. Cần npm install một lần. Chạy: node build.mjs   (thêm --check để chỉ so, không ghi)
import {readFileSync as read,writeFileSync,existsSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {build} from 'vite';
const lf=s=>s.replace(/\r\n/g,'\n'),out=new URL('index.html',import.meta.url); // git trên Windows đổi xuống dòng thành CRLF
const r=await build({mode:'one',root:fileURLToPath(new URL('.',import.meta.url)),logLevel:'warn',build:{write:false}});
const html=String([r].flat()[0].output.find(f=>f.fileName==='index.html').source),same=existsSync(out)&&lf(read(out,'utf8'))===html;
if(process.argv.includes('--check')){console.log(same?'index.html khớp với src/':'index.html CHƯA khớp với src/, chạy node build.mjs');process.exit(same?0:1)}
if(!same)writeFileSync(out,html);console.log((same?'không đổi':'đã ghi')+' index.html, '+Math.round(Buffer.byteLength(html)/1024)+' KB');
