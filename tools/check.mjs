/* Quick source check, a few seconds: npm run check
   1. Missing names or wrong imports in every file, including files that still have // @ts-nocheck (Vite does not report them, they only fail when reached)
   2. The total number of names pulled back through late.ts may only go down. If you remove some, lower LATE_MAX to match
   3. combat/ is pure rules: imports nothing from outside its folder
   5. finishers/ and stances/ only know target/target.ts, not whether a bag or some boss is in front
   4. *.bake.ts files also run in the worker: import only *.bake.ts or core/math.ts (which may itself import only *.bake.ts)
   7. Nothing outside lab/ imports lab/: it must never reach the public game. test-hook.ts may: it is the entry of test builds only, in place of main.ts
   6. core/, combat/, target/, bosses/ and cloud/ are strictly type-checked: no // @ts-nocheck allowed */
import {readFileSync,writeFileSync,mkdirSync,rmSync,readdirSync} from 'node:fs';import {spawnSync} from 'node:child_process';
import {join,dirname,resolve,posix} from 'node:path';import {fileURLToPath} from 'node:url';
const LATE_MAX=48;
const ROOT=resolve(fileURLToPath(new URL('..',import.meta.url))),TMP=join(ROOT,'tests/.out/check-'+process.pid),files=readdirSync(join(ROOT,'src'),{recursive:true}).filter(f=>f.endsWith('.ts')).map(f=>f.replaceAll('\\','/')),bad=[];
let late=0;
for(const f of files){
  const t=readFileSync(join(ROOT,'src',f),'utf8'),o=join(TMP,'src',f);mkdirSync(dirname(o),{recursive:true});writeFileSync(o,t.replace('// @ts-nocheck','//'));
  if(/^(core|combat|target|bosses|cloud)\//.test(f)&&t.includes('@ts-nocheck'))bad.push(f+': this folder is strictly type-checked, @ts-nocheck is not allowed');
  for(const m of t.matchAll(/^import \{(.+?)\} from '[./]+\/late\.ts'/gm))late+=m[1].split(',').length;
  if(f.endsWith('.bake.ts')||f==='core/math.ts')for(const m of t.matchAll(/^(?:import|export)\s*(?:[\w$*{},\s]+?\bfrom\s*)?'([^']+)'|\bimport\(\s*'([^']+)'/gm)){const s=m[1]??m[2],p=s.startsWith('.')?posix.join(posix.dirname(f),s):s;if(!p.endsWith('.bake.ts')&&p!=='core/math.ts')bad.push(f+': a bake file must not import '+s)}
  if(/^(finishers|stances)\//.test(f)){for(const m of t.matchAll(/from '(.+?)'/g))if(/target\/(bag|damage|bag-view)\.ts|\/bosses\//.test(m[1]))bad.push(f+': a move must not import '+m[1]);
    for(const m of t.matchAll(/^import \{(.+?)\} from/gm))for(const n of m[1].split(','))if(/^(bag|ko|dents|hole|duel|du[A-Z]\w*|hurtBag|punchHole)$/.test(n.trim()))bad.push(f+': a move must not use '+n)}
  if(!f.startsWith('lab/')&&f!=='test-hook.ts'&&/['"][./\w-]*\/lab\//.test(t))bad.push(f+': the game must not import lab/');
  if(f.startsWith('combat/')&&!f.endsWith('.test.ts'))for(const m of t.matchAll(/from '(.+?)'/g))if(!/^\.\/[\w-]+\.ts$/.test(m[1]))bad.push(f+': combat must not import '+m[1]);
}
writeFileSync(join(TMP,'tsconfig.json'),JSON.stringify({extends:'../../../tsconfig.json',compilerOptions:{strict:false},include:['src']}));
const r=spawnSync(process.execPath,[join(ROOT,'node_modules/typescript/bin/tsc'),'-p',TMP,'--pretty','false'],{encoding:'utf8',cwd:ROOT,maxBuffer:1<<28});rmSync(TMP,{recursive:true,force:true});
const all=(r.stdout||'').split('\n').filter(l=>/error TS/.test(l));if(r.error||(!all.length&&r.status))bad.push('tsc could not run: '+(r.error||r.stdout+r.stderr));
// 1xxx: syntax errors; the rest: unknown name, missing import, duplicate declaration, assignment to an import or constant
bad.push(...all.filter(l=>/error TS(1\d{3}|2304|2305|2307|2308|2451|2300|2459|2552|2588|2632|2724):/.test(l)).map(l=>l.replace(/^.*?check-\d+[\\/]/,'')));
if(late>LATE_MAX)bad.push(`pulled back through late.ts: ${late} names, at most ${LATE_MAX}`);
console.log(bad.length?'FAIL\n'+bad.join('\n'):`ok: ${files.length} files, no missing names; ${late} names still pulled back through late.ts`);process.exit(bad.length?1:0);
