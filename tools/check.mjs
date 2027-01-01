/* Kiểm nhanh mã nguồn, vài giây: npm run check
   1. Tên thiếu hoặc nhập sai ở mọi tệp, kể cả tệp còn // @ts-nocheck (Vite không báo, chạy tới mới hỏng)
   2. Tổng số tên lấy ngược qua late.ts chỉ được giảm. Gỡ bớt được thì hạ LATE_MAX xuống theo
   3. combat/ là luật thuần: không nhập gì ở ngoài thư mục của nó
   5. finishers/ và stances/ chỉ biết target/target.ts, không biết trước mặt là bao cát hay boss nào
   4. Tệp *.bake.ts chạy cả ở luồng phụ: chỉ nhập *.bake.ts hoặc core/math.ts (cũng chỉ được nhập *.bake.ts)
   6. core/, combat/, target/ và bosses/ đã kiểm kiểu chặt: không được có // @ts-nocheck */
import {readFileSync,writeFileSync,mkdirSync,rmSync,readdirSync} from 'node:fs';import {spawnSync} from 'node:child_process';
import {join,dirname,resolve,posix} from 'node:path';import {fileURLToPath} from 'node:url';
const LATE_MAX=84;
const ROOT=resolve(fileURLToPath(new URL('..',import.meta.url))),TMP=join(ROOT,'tests/.out/check-'+process.pid),files=readdirSync(join(ROOT,'src'),{recursive:true}).filter(f=>f.endsWith('.ts')).map(f=>f.replaceAll('\\','/')),bad=[];
let late=0;
for(const f of files){
  const t=readFileSync(join(ROOT,'src',f),'utf8'),o=join(TMP,'src',f);mkdirSync(dirname(o),{recursive:true});writeFileSync(o,t.replace('// @ts-nocheck','//'));
  if(/^(core|combat|target|bosses)\//.test(f)&&t.includes('@ts-nocheck'))bad.push(f+': thư mục này kiểm kiểu chặt, không được dùng @ts-nocheck');
  for(const m of t.matchAll(/^import \{(.+?)\} from '[./]+\/late\.ts'/gm))late+=m[1].split(',').length;
  if(f.endsWith('.bake.ts')||f==='core/math.ts')for(const m of t.matchAll(/^(?:import|export)\s*(?:[\w$*{},\s]+?\bfrom\s*)?'([^']+)'|\bimport\(\s*'([^']+)'/gm)){const s=m[1]??m[2],p=s.startsWith('.')?posix.join(posix.dirname(f),s):s;if(!p.endsWith('.bake.ts')&&p!=='core/math.ts')bad.push(f+': tệp dựng không được nhập '+s)}
  if(/^(finishers|stances)\//.test(f)){for(const m of t.matchAll(/from '(.+?)'/g))if(/target\/(bag|damage|bag-view)\.ts|\/bosses\//.test(m[1]))bad.push(f+': đòn không được nhập '+m[1]);
    for(const m of t.matchAll(/^import \{(.+?)\} from/gm))for(const n of m[1].split(','))if(/^(bag|ko|dents|hole|duel|du[A-Z]\w*|hurtBag|punchHole)$/.test(n.trim()))bad.push(f+': đòn không được dùng '+n)}
  if(f.startsWith('combat/')&&!f.endsWith('.test.ts'))for(const m of t.matchAll(/from '(.+?)'/g))if(!/^\.\/[\w-]+\.ts$/.test(m[1]))bad.push(f+': combat không được nhập '+m[1]);
}
writeFileSync(join(TMP,'tsconfig.json'),JSON.stringify({extends:'../../../tsconfig.json',compilerOptions:{strict:false},include:['src']}));
const r=spawnSync(process.execPath,[join(ROOT,'node_modules/typescript/bin/tsc'),'-p',TMP,'--pretty','false'],{encoding:'utf8',cwd:ROOT,maxBuffer:1<<28});rmSync(TMP,{recursive:true,force:true});
const all=(r.stdout||'').split('\n').filter(l=>/error TS/.test(l));if(r.error||(!all.length&&r.status))bad.push('tsc không chạy được: '+(r.error||r.stdout+r.stderr));
// 1xxx: sai cú pháp; còn lại: tên không có, nhập không có, khai trùng, gán vào tên nhập hoặc hằng
bad.push(...all.filter(l=>/error TS(1\d{3}|2304|2305|2307|2308|2451|2300|2459|2552|2588|2632|2724):/.test(l)).map(l=>l.replace(/^.*?check-\d+[\\/]/,'')));
if(late>LATE_MAX)bad.push(`lấy ngược qua late.ts: ${late} tên, tối đa ${LATE_MAX}`);
console.log(bad.length?'HỎNG\n'+bad.join('\n'):`đạt: ${files.length} tệp, không thiếu tên; lấy ngược qua late.ts còn ${late} tên`);process.exit(bad.length?1:0);
