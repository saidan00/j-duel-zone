// Ghép src/ thành một file index.html chơi được ngay. Chạy: node build.mjs   (thêm --check để chỉ so, không ghi)
import {readFileSync as read,writeFileSync,existsSync} from 'node:fs';
import {assemble,lf} from './tools/assemble.mjs';
const out=new URL('index.html',import.meta.url),html=assemble(),same=existsSync(out)&&lf(read(out,'utf8'))===html;
if(process.argv.includes('--check')){console.log(same?'index.html khớp với src/':'index.html CHƯA khớp với src/, chạy node build.mjs');process.exit(same?0:1)}
if(!same)writeFileSync(out,html);console.log((same?'không đổi':'đã ghi')+' index.html, '+Math.round(Buffer.byteLength(html)/1024)+' KB');
