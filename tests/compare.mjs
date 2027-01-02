/* Compares the version being edited with the original, frame by frame. Usage:
     npm test                         build src/ and compare with the original commit, and the scenes in CHANGED with a newer one
     npm test -- duel fin-kame        only some scenarios
     node tests/compare.mjs --a=git:<ref> --b=<folder>   pick the two versions (without --b it builds src/)    --save  save images to tests/.out    --portrait  portrait screen */
import {mkdir,writeFile} from 'node:fs/promises';import {existsSync,mkdirSync,renameSync,rmSync} from 'node:fs';import {execFileSync} from 'node:child_process';import {join} from 'node:path';
import {ROOT,serve,open,freeze} from './lib.mjs';import {SCENES} from './scenes.mjs';
/* Scenes that look different from the original on purpose. Every image of them is compared with the game at commit SINCE, scene lights included, so nothing is skipped and the limit stays as tight as for the others.
   After another change on purpose: look at the images (--save), commit the change, then put that commit in SINCE. All scenes here move to it together, so run them before you do: only the changed one may fail. A scene that changes for the first time is added here */
const SINCE='0046375',CHANGED={
  duel:'the boss has a new helmet, shoulder armor that follows its arms, its name written large, and reacts to every hit of a finisher; Hyperblast ends it',
  'fin-kame':'Hyperblast pushes from the right side with clawed hands',
  'fin-palms':'the formation lies right under the target, and the opening is longer',
  'fin-serpent':'the camera steps back when the big dragon rises, and the last flight is longer'};
/* The original lit every finisher like the gym. Against it, the scene lights (sun() and the lamps that came with them) are switched off, so everything else must still match to the pixel */
const gymLight=()=>{for(const f of Object.values(TG.FINISHERS))delete f.sun;for(const id of['kame','purple','spear','blaze'])delete TG.FINISHERS[id].lamp};
const argv=process.argv.slice(2),opt=(k,d)=>argv.find(a=>a.startsWith('--'+k+'='))?.slice(k.length+3)??d,has=k=>argv.includes('--'+k);
const A=opt('a','git:2ad4e69'),B=opt('b',''),lanes=+opt('lanes',3),size=has('portrait')?{w:390,h:780}:{w:960,h:540},names=argv.filter(a=>!a.startsWith('--')),todo=Object.keys(SCENES).filter(n=>!names.length||names.some(x=>n.startsWith(x)));
const OLD=A==='git:2ad4e69',BUILT=join(ROOT,'tests/.out/build-'+process.pid),newer=n=>OLD&&n in CHANGED;const weight=n=>/serpent|duel/.test(n)?3:/orbital|inferno|palms|punch/.test(n)?2:1;todo.sort((a,b)=>newer(a)-newer(b)||weight(b)-weight(a)); // those of CHANGED go last, together: they need another pair of pages
/** The test build of a commit after the module split, made once and kept in tests/.out. Several runs may make it at the same time: the first one to finish wins */
function builtAt(ref){
  const keep=join(ROOT,'tests/.out/base-'+ref),tmp=keep+'.'+process.pid,env={...process.env,GIT_INDEX_FILE:join(tmp,'index.tmp')};if(existsSync(join(keep,'index.html')))return keep;
  mkdirSync(tmp,{recursive:true});
  try{execFileSync('git',['read-tree',ref],{cwd:ROOT,env});execFileSync('git',['checkout-index','-a','--prefix='+tmp.replaceAll('\\','/')+'/'],{cwd:ROOT,env});
    execFileSync(process.execPath,[join(ROOT,'node_modules/vite/bin/vite.js'),'build','--mode','test','--outDir','out','--logLevel','error'],{cwd:tmp,stdio:'inherit'});
    try{renameSync(join(tmp,'out'),keep)}catch(e){if(!existsSync(join(keep,'index.html')))throw e}
  }finally{rmSync(tmp,{recursive:true,force:true})}
  return keep}
if(!B){const{build}=await import('vite');await build({root:ROOT,mode:'test',logLevel:'warn',build:{outDir:BUILT,emptyOutDir:true}})}
const sa=await serve(A),sn=todo.some(newer)?await serve(builtAt(SINCE)):null,sb=await serve(B||BUILT),out=join(ROOT,'tests/.out');if(has('save'))await mkdir(out,{recursive:true});let bad=0;const t0=Date.now(),loads=[];
async function pair(late){ // late: against SINCE, not the original
  const ea=[],eb=[],[a,b]=await Promise.all([open((late?sn:sa).url,{...size,errors:ea}),open(sb.url,{...size,errors:eb})]);loads.push([a.loaded,a.full,b.loaded,b.full]);await Promise.all([freeze(a.p),freeze(b.p)]);if(OLD&&!late)await b.p.evaluate(gymLight);
  return{late,ea,eb,a,b,close:()=>Promise.all([a.close(),b.close()])};
}
async function lane(){
  let on=null;
  try{for(let n;n=todo.shift();){
    if(on?.late!==newer(n)){await on?.close();on=null;on=await pair(newer(n))}const{a,b,ea,eb}=on;
    const run=async x=>{await x.p.evaluate(k=>{TT.keep=k;TT.shots=[]},has('save'));const r=await x.p.evaluate(`(${SCENES[n].run.toString().replace(/^run/,'function run')})(${JSON.stringify(SCENES[n].arg??null)})`);return{r,s:await x.p.evaluate(()=>TT.shots)}};
    const[x,y]=await Promise.all([run(a),run(b)]);const notes=[];let worst=[0,''];
    if(JSON.stringify(x.r)!==JSON.stringify(y.r))notes.push('different result: '+JSON.stringify(x.r)+' / '+JSON.stringify(y.r));if(!y.r.ended&&!y.r.skip)notes.push('did not finish');if(y.r.gl?.length)notes.push('GL error '+y.r.gl);
    if(x.s.length!==y.s.length)notes.push('image count '+x.s.length+' / '+y.s.length);
    for(let i=0;i<Math.min(x.s.length,y.s.length);i++){const p=Buffer.from(x.s[i].rgb,'base64'),q=Buffer.from(y.s[i].rgb,'base64');let far=0;for(let j=0;j<p.length;j+=3)if(Math.abs(p[j]-q[j])+Math.abs(p[j+1]-q[j+1])+Math.abs(p[j+2]-q[j+2])>36)far++;const k=far/(p.length/3)*100;if(k>worst[0])worst=[k,x.s[i].name];
      if(has('save'))for(const[t,s]of[['a',x.s[i]],['b',y.s[i]]])await writeFile(join(out,s.name+'.'+t+'.jpg'),Buffer.from(s.jpg.split(',')[1],'base64'))}
    if(worst[0]>.05)notes.push('image off by '+worst[0].toFixed(2)+'% at '+worst[1]);if(eb.length>ea.length)notes.push('error: '+eb.slice(ea.length).join(' | '));
    if(notes.length)bad++;console.log((notes.length?'FAIL ':'ok    ')+n.padEnd(16)+String(x.s.length).padStart(3)+' images, largest difference '+worst[0].toFixed(2)+'% from '+(!OLD?A:on.late?SINCE:'the original')+(notes.length?'\n      '+notes.join('\n      '):''));
  }}finally{await on?.close()}
}
try{await Promise.all(Array.from({length:Math.min(lanes,todo.length)},lane))}finally{sa.close();sn?.close();sb.close()}
console.log(`${bad?bad+' scenarios failed':'all passed'}, ${((Date.now()-t0)/1000).toFixed(0)} s; game load original/new ${loads.map(l=>(l[0]/1000).toFixed(1)+'/'+(l[2]/1000).toFixed(1)).join(', ')} s`);process.exit(bad?1:0);
