/* Proves that an edit changed comments only: node tools/same-code.mjs [base ref, default HEAD] [path prefixes...]
   Compares the syntax tree of every changed .ts, .js and .mjs file with the base version. Comments inside shader strings are ignored too.
   Changed plain strings (messages) are listed for review; any other difference fails. --left lists lines that still contain Vietnamese. */
import {execFileSync} from 'node:child_process';
import {readFileSync} from 'node:fs';
import {parseAst} from 'vite';
const args=process.argv.slice(2),left=args.includes('--left'),[base='HEAD',...only]=args.filter(a=>!a.startsWith('--'));
const git=(...a)=>execFileSync('git',a,{encoding:'utf8',maxBuffer:1<<28}),mine=f=>!only.length||only.some(p=>f.startsWith(p)),lf=s=>s.replace(/\r\n/g,'\n');
const VI=/[àáảãạăằắẳẵặâầấẩẫậèéẻẽẹêềếểễệìíỉĩịòóỏõọôồốổỗộơờớởỡợùúủũụưừứửữựỳýỷỹỵđ]/i;
if(left){
  let n=0;for(const f of git('ls-files').split('\n').filter(f=>/\.(ts|m?js|css|html|sh|md|ya?ml)$/.test(f)&&f!=='index.html'&&f!=='tools/same-code.mjs'&&mine(f)))lf(readFileSync(f,'utf8')).split('\n').forEach((l,i)=>{if(VI.test(l)){n++;console.log(f+':'+(i+1)+': '+l.trim().slice(0,160))}});
  console.log(n+' lines left');process.exit(0);
}
const isGlsl=s=>/\b(void main|uniform|vec[234]|float)\b/.test(s)&&s.includes(';'),glsl=s=>isGlsl(s)?s.replace(/\/\*[\s\S]*?\*\//g,'').replace(/\/\/[^\n]*/g,'').replace(/[ \t]+$/gm,'').replace(/\n+/g,'\n'):s;
const tree=(code,f)=>JSON.stringify(parseAst(lf(code),{lang:f.endsWith('.ts')?'ts':'js'}),(k,v)=>k==='start'||k==='end'||k==='range'||k==='loc'||k==='raw'||k==='hashbang'?undefined:typeof v==='string'?glsl(v):v);
const strings=(a,b,out)=>{ // walks two parsed trees side by side; true if only strings differ
  if(a===b)return true;if(typeof a==='string'&&typeof b==='string'){out.push([a,b]);return !isGlsl(a)} // a shader may change only in its comments
  if(!a||!b||typeof a!=='object'||typeof b!=='object')return false;const x=Object.keys(a),y=Object.keys(b);
  return x.length===y.length&&x.every(k=>k in b&&(a[k]===b[k]||(typeof a[k]!=='string'||['value','cooked'].includes(k))&&strings(a[k],b[k],out)));
};
let bad=0,n=0;
for(const f of git('diff','--name-only','--diff-filter=M',base).split('\n').filter(f=>/\.(ts|m?js)$/.test(f)&&mine(f))){
  n++;let a,b;try{a=tree(git('show',base+':'+f),f);b=tree(readFileSync(f,'utf8'),f)}catch(e){bad=1;console.log('FAIL '+f+': '+String(e).slice(0,300));continue}
  const out=[];if(a===b)console.log('same '+f);else if(strings(JSON.parse(a),JSON.parse(b),out)){console.log('text '+f);for(const[x,y]of out)console.log('     '+JSON.stringify(x).slice(0,140)+'\n  -> '+JSON.stringify(y).slice(0,140))}else{bad=1;console.log('FAIL '+f+': the code itself changed')}
}
console.log(bad?'FAILED':'ok, '+n+' files');process.exit(bad);
