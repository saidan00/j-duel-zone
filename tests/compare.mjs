/* Compares the version being edited with the original, frame by frame. Usage:
     npm test                         build src/ and compare with the original commit
     npm test -- duel fin-kame        only some scenarios
     node tests/compare.mjs --a=git:<ref> --b=<folder>   pick the two versions (without --b it builds src/)    --save  save images to tests/.out    --portrait  portrait screen */
import {mkdir,writeFile} from 'node:fs/promises';import {join} from 'node:path';
import {ROOT,serve,open,freeze} from './lib.mjs';import {SCENES} from './scenes.mjs';
const ALLOW={duel:4.5,'fin-palms':1}; // percent of pixels that may differ on purpose. fin-palms: the camera steps back more slowly. duel: the boss's shoulder armor follows its arms, in the original it was nearly still; and his name, written large as the fight opens, is a new one
const UNTIL={'fin-serpent':12,'fin-palms':1}; // scenes that play differently on purpose from some image on: only the images before that are compared. fin-palms: the formation lies right under the target, and the opening is longer. fin-serpent: the camera steps back when the big dragon rises, and the last flight is longer
/* The original lit every finisher like the gym. Against it, the scene lights (sun() and the lamps that came with them) are switched off, so everything else must still match to the pixel */
const gymLight=()=>{for(const f of Object.values(TG.FINISHERS))delete f.sun;for(const id of['kame','purple','spear','blaze'])delete TG.FINISHERS[id].lamp};
const argv=process.argv.slice(2),opt=(k,d)=>argv.find(a=>a.startsWith('--'+k+'='))?.slice(k.length+3)??d,has=k=>argv.includes('--'+k);
const A=opt('a','git:2ad4e69'),B=opt('b',''),lanes=+opt('lanes',3),size=has('portrait')?{w:390,h:780}:{w:960,h:540},names=argv.filter(a=>!a.startsWith('--')),todo=Object.keys(SCENES).filter(n=>!names.length||names.some(x=>n.startsWith(x)));
const OLD=A==='git:2ad4e69',BUILT=join(ROOT,'tests/.out/build-'+process.pid);const weight=n=>/serpent|duel/.test(n)?3:/orbital|inferno|palms|punch/.test(n)?2:1;todo.sort((a,b)=>!!UNTIL[a]-!!UNTIL[b]||weight(b)-weight(a)); // scenes in UNTIL go last: they end at another frame than the original, which shifts the clock of whatever follows on that page
if(!B){const{build}=await import('vite');await build({root:ROOT,mode:'test',logLevel:'warn',build:{outDir:BUILT,emptyOutDir:true}})}
const sa=await serve(A),sb=await serve(B||BUILT),out=join(ROOT,'tests/.out');if(has('save'))await mkdir(out,{recursive:true});let bad=0;const t0=Date.now(),loads=[];
async function lane(){
  const ea=[],eb=[],[a,b]=await Promise.all([open(sa.url,{...size,errors:ea}),open(sb.url,{...size,errors:eb})]);loads.push([a.loaded,a.full,b.loaded,b.full]);await Promise.all([freeze(a.p),freeze(b.p)]);if(OLD)await b.p.evaluate(gymLight);
  try{for(let n;n=todo.shift();){
    const run=async x=>{await x.p.evaluate(k=>{TT.keep=k;TT.shots=[]},has('save'));const r=await x.p.evaluate(`(${SCENES[n].run.toString().replace(/^run/,'function run')})(${JSON.stringify(SCENES[n].arg??null)})`);return{r,s:await x.p.evaluate(()=>TT.shots)}};
    const[x,y]=await Promise.all([run(a),run(b)]);const notes=[];let worst=[0,''];
    const until=OLD&&UNTIL[n]||1e9;if(until>1e8&&JSON.stringify(x.r)!==JSON.stringify(y.r))notes.push('different result: '+JSON.stringify(x.r)+' / '+JSON.stringify(y.r));if(!y.r.ended&&!y.r.skip)notes.push('did not finish');if(y.r.gl?.length)notes.push('GL error '+y.r.gl);
    if(until>1e8&&x.s.length!==y.s.length)notes.push('image count '+x.s.length+' / '+y.s.length);
    for(let i=0;i<Math.min(x.s.length,y.s.length,until);i++){const p=Buffer.from(x.s[i].rgb,'base64'),q=Buffer.from(y.s[i].rgb,'base64');let far=0;for(let j=0;j<p.length;j+=3)if(Math.abs(p[j]-q[j])+Math.abs(p[j+1]-q[j+1])+Math.abs(p[j+2]-q[j+2])>36)far++;const k=far/(p.length/3)*100;if(k>worst[0])worst=[k,x.s[i].name];
      if(has('save'))for(const[t,s]of[['a',x.s[i]],['b',y.s[i]]])await writeFile(join(out,s.name+'.'+t+'.jpg'),Buffer.from(s.jpg.split(',')[1],'base64'))}
    if(worst[0]>(ALLOW[n]??.05))notes.push('image off by '+worst[0].toFixed(2)+'% at '+worst[1]);if(eb.length>ea.length)notes.push('error: '+eb.slice(ea.length).join(' | '));
    if(notes.length)bad++;console.log((notes.length?'FAIL ':'ok    ')+n.padEnd(16)+String(Math.min(x.s.length,until)).padStart(3)+' images, largest difference '+worst[0].toFixed(2)+'%'+(notes.length?'\n      '+notes.join('\n      '):''));
  }}finally{await a.close();await b.close()}
}
try{await Promise.all(Array.from({length:Math.min(lanes,todo.length)},lane))}finally{sa.close();sb.close()}
console.log(`${bad?bad+' scenarios failed':'all passed'}, ${((Date.now()-t0)/1000).toFixed(0)} s; game load original/new ${loads.map(l=>(l[0]/1000).toFixed(1)+'/'+(l[2]/1000).toFixed(1)).join(', ')} s`);process.exit(bad?1:0);
