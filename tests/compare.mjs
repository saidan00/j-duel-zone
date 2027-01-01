/* So bản đang sửa với bản gốc, từng khung hình. Dùng:
     npm test                         dựng src/ rồi so với commit gốc
     npm test -- duel fin-kame        chỉ vài kịch bản
     node tests/compare.mjs --a=git:<ref> --b=<thư mục>   chọn hai bản (không có --b thì tự dựng src/)    --save  lưu ảnh vào tests/.out    --portrait  màn dọc */
import {mkdir,writeFile} from 'node:fs/promises';import {join} from 'node:path';
import {ROOT,serve,open,freeze} from './lib.mjs';import {SCENES} from './scenes.mjs';
const argv=process.argv.slice(2),opt=(k,d)=>argv.find(a=>a.startsWith('--'+k+'='))?.slice(k.length+3)??d,has=k=>argv.includes('--'+k);
const A=opt('a','git:2ad4e69'),B=opt('b',''),lanes=+opt('lanes',3),size=has('portrait')?{w:390,h:780}:{w:960,h:540},names=argv.filter(a=>!a.startsWith('--')),todo=Object.keys(SCENES).filter(n=>!names.length||names.some(x=>n.startsWith(x)));
const BUILT=join(ROOT,'tests/.out/build-'+process.pid);const weight=n=>/serpent|duel/.test(n)?3:/orbital|inferno|palms|punch/.test(n)?2:1;todo.sort((a,b)=>weight(b)-weight(a));
if(!B){const{build}=await import('vite');await build({root:ROOT,mode:'test',logLevel:'warn',build:{outDir:BUILT,emptyOutDir:true}})}
const sa=await serve(A),sb=await serve(B||BUILT),out=join(ROOT,'tests/.out');if(has('save'))await mkdir(out,{recursive:true});let bad=0;const t0=Date.now(),loads=[];
async function lane(){
  const ea=[],eb=[],[a,b]=await Promise.all([open(sa.url,{...size,errors:ea}),open(sb.url,{...size,errors:eb})]);loads.push([a.loaded,a.full,b.loaded,b.full]);await Promise.all([freeze(a.p),freeze(b.p)]);
  try{for(let n;n=todo.shift();){
    const run=async x=>{await x.p.evaluate(k=>{TT.keep=k;TT.shots=[]},has('save'));const r=await x.p.evaluate(`(${SCENES[n].run.toString().replace(/^run/,'function run')})(${JSON.stringify(SCENES[n].arg??null)})`);return{r,s:await x.p.evaluate(()=>TT.shots)}};
    const[x,y]=await Promise.all([run(a),run(b)]);const notes=[];let worst=[0,''];
    if(JSON.stringify(x.r)!==JSON.stringify(y.r))notes.push('kết quả khác: '+JSON.stringify(x.r)+' / '+JSON.stringify(y.r));if(!y.r.ended&&!y.r.skip)notes.push('không kết thúc');if(y.r.gl?.length)notes.push('lỗi GL '+y.r.gl);
    if(x.s.length!==y.s.length)notes.push('số ảnh '+x.s.length+' / '+y.s.length);
    for(let i=0;i<Math.min(x.s.length,y.s.length);i++){const p=Buffer.from(x.s[i].rgb,'base64'),q=Buffer.from(y.s[i].rgb,'base64');let far=0;for(let j=0;j<p.length;j+=3)if(Math.abs(p[j]-q[j])+Math.abs(p[j+1]-q[j+1])+Math.abs(p[j+2]-q[j+2])>36)far++;const k=far/(p.length/3)*100;if(k>worst[0])worst=[k,x.s[i].name];
      if(has('save'))for(const[t,s]of[['a',x.s[i]],['b',y.s[i]]])await writeFile(join(out,s.name+'.'+t+'.jpg'),Buffer.from(s.jpg.split(',')[1],'base64'))}
    if(worst[0]>.05)notes.push('hình lệch '+worst[0].toFixed(2)+'% ở '+worst[1]);if(eb.length>ea.length)notes.push('lỗi: '+eb.slice(ea.length).join(' | '));
    if(notes.length)bad++;console.log((notes.length?'HỎNG ':'đạt   ')+n.padEnd(16)+String(x.s.length).padStart(3)+' ảnh, lệch nhiều nhất '+worst[0].toFixed(2)+'%'+(notes.length?'\n      '+notes.join('\n      '):''));
  }}finally{await a.close();await b.close()}
}
try{await Promise.all(Array.from({length:Math.min(lanes,todo.length)},lane))}finally{sa.close();sb.close()}
console.log(`${bad?bad+' kịch bản hỏng':'tất cả đạt'}, ${((Date.now()-t0)/1000).toFixed(0)} giây; vào game gốc/mới ${loads.map(l=>(l[0]/1000).toFixed(1)+'/'+(l[2]/1000).toFixed(1)).join(', ')} giây`);process.exit(bad?1:0);
