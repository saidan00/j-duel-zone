/* Checks of the documents, part of npm run check. They are read by agents, so a wrong path or a dead link sends one the wrong way.
   1. Every relative link exists, and so does the heading behind a #
   2. Every path in backticks that starts with src/, tools/, tests/, docs/ or supabase/ exists (<id> and * stand for anything; demo is the example in the templates; what git ignores is skipped)
   3. Every document in docs/ starts with "Read when", is at most MAX characters long, and can be reached from CLAUDE.md */
import {existsSync,readFileSync,readdirSync} from 'node:fs';
import {dirname,join,posix,resolve} from 'node:path';import {fileURLToPath} from 'node:url';
const MAX=28000,ROOT=resolve(fileURLToPath(new URL('..',import.meta.url))),bad=[],text=f=>readFileSync(join(ROOT,f),'utf8').replaceAll('\r\n','\n');
const docs=readdirSync(join(ROOT,'docs'),{recursive:true}).map(f=>'docs/'+f.replaceAll('\\','/')).filter(f=>f.endsWith('.md')),all=['CLAUDE.md','README.md','supabase/README.md',...docs];
const noCode=t=>t.replace(/^```[\s\S]*?^```/gm,''),slug=h=>h.replace(/[`*]/g,'').replace(/\[([^\]]*)\]\([^)]*\)/g,'$1').trim().toLowerCase().replace(/[^\p{L}\p{N}\p{M} _-]/gu,'').replaceAll(' ','-');
const heads=new Map(all.map(f=>[f,new Set([...noCode(text(f)).matchAll(/^#+ (.+)$/gm)].map(m=>slug(m[1])))])),links=new Map;
for(const f of all){
  const t=text(f),to=[];links.set(f,to);
  for(const m of noCode(t).matchAll(/\]\(([^)\s]+)\)/g)){
    if(/^[a-z]+:/.test(m[1]))continue;
    const[p,h]=m[1].split('#'),g=p?posix.join(posix.dirname(f),p):f;
    if(!existsSync(join(ROOT,g)))bad.push(`${f}: dead link ${m[1]}`);
    else if(h&&g.endsWith('.md')&&!heads.get(g)?.has(h))bad.push(`${f}: no such heading ${m[1]}`);
    to.push(g);
  }
  for(const m of t.matchAll(/`((?:src|tools|tests|docs|supabase)\/[^`\s]*)`/g)){
    const p=m[1].replace(/[#:].*$/,'');
    if(/demo|\.out/.test(p))continue;
    const i=p.search(/[<*]/),q=i<0?p:dirname(p.slice(0,i)+'x');
    if(!existsSync(join(ROOT,q)))bad.push(`${f}: no such file ${p}`);
  }
}
const seen=new Set,walk=f=>{if(!seen.has(f)){seen.add(f);for(const g of links.get(f)??[])walk(g)}};walk('CLAUDE.md');
for(const f of docs){
  const t=text(f);
  if(t.length>MAX)bad.push(`${f}: ${t.length} characters, at most ${MAX}. Split it`);
  if(!seen.has(f))bad.push(`${f}: CLAUDE.md does not lead to it`);
  if(!f.startsWith('docs/bosses/')&&!t.slice(0,600).includes('**Read when:**'))bad.push(`${f}: does not say when to read it`);
}
console.log(bad.length?'FAIL documents\n'+bad.join('\n'):`ok: ${all.length} documents, links and paths exist`);process.exit(bad.length?1:0);
