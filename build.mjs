// Builds src/ into a single index.html that plays right away, also when opened directly via file://. Multi-file version for the public site: npm run build:dist. Needs npm install once. Run: node build.mjs   (add --check to only compare, not write)
import {readFileSync as read,writeFileSync,existsSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {build} from 'vite';
const lf=s=>s.replace(/\r\n/g,'\n'),out=new URL('index.html',import.meta.url); // git on Windows turns line endings into CRLF
const r=await build({mode:'one',root:fileURLToPath(new URL('.',import.meta.url)),logLevel:'warn',build:{write:false}});
const html=String([r].flat()[0].output.find(f=>f.fileName==='index.html').source),same=existsSync(out)&&lf(read(out,'utf8'))===html;
if(process.argv.includes('--check')){console.log(same?'index.html matches src/':'index.html does NOT match src/, run node build.mjs');process.exit(same?0:1)}
if(!same)writeFileSync(out,html);console.log((same?'unchanged':'wrote')+' index.html, '+Math.round(Buffer.byteLength(html)/1024)+' KB');
