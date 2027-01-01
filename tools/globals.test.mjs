// Kiểm tra bộ phân tích tên toàn cục: node --test tools/globals.test.mjs
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {analyze} from './globals.mjs';

const run=(...codes)=>analyze(codes.map((code,i)=>({name:i+'.js',code:code+'\n'})));
const readBy=(r,n)=>r.names.find(x=>x.name===n).readBy;
const writes=r=>r.crossWrites.map(w=>w.name).sort();

test('tham số, destructuring, mặc định che tên toàn cục',()=>{
  const r=run('let a,b,c,d,e;','function f({a},[b],c=1,...d){a=b=c=d=1}\n(({x:e})=>{e=2})({});f()');
  assert.deepEqual(writes(r),[]);
});
test('mặc định của tham số và khoá tính toán đọc tên ngoài',()=>{
  const r=run('const a=1,k="x";','function f(p=a,{[k]:q}={}){var a=p+q;return a}f()');
  assert.deepEqual(readBy(r,'a'),['1.js']);assert.deepEqual(readBy(r,'k'),['1.js']);
});
test('catch, khối, for, switch, var được đưa lên',()=>{
  const r=run('let e,i,j,v;','try{}catch(e){e=1}\n{let i=0;i++}\nfor(let j=0;j<1;j++);\nswitch(1){case 1:let i;i=2}\nfunction g(){v=1;if(1){var v}}');
  assert.deepEqual(writes(r),[]);
});
test('function expression có tên và class có tên chỉ thấy bên trong',()=>{
  const r=run('let n,C;','const f=function n(){n=1};const K=class C{m(){return C}};f();new K');
  assert.deepEqual(writes(r),[]);assert.deepEqual(readBy(r,'C'),[]);
});
test('nhãn, khoá thuộc tính, thuộc tính không phải tham chiếu; dạng tắt thì có',()=>{
  const r=run('const a=1,b=2,c=3,d=4;','a:for(;;){break a}\nconst o={b:1,c(){},d};o.b;o.c()');
  for(const n of['a','b','c'])assert.deepEqual(readBy(r,n),[]);
  assert.deepEqual(readBy(r,'d'),['1.js']);
});
test('mọi kiểu ghi',()=>{
  const r=run('let a,b,c,d,e,f,g,h;','a=1;b++;c+=1;[d]=[1];({x:e=0}={});for(f in {});for(g of []);({h}={})');
  assert.deepEqual(writes(r),['a','b','c','d','e','f','g','h']);
  assert.deepEqual(r.names.find(x=>x.name==='a').readBy,[]);assert.deepEqual(readBy(r,'b'),['1.js']);
});
test('typeof, tên không khai báo, có sẵn, khai hai lần, không dùng',()=>{
  const r=run('var x;function y(){}','var x;typeof zz;Math.max(1);qq=1');
  assert.deepEqual(Object.keys(r.undeclared).sort(),['qq','zz']);
  assert.equal(r.duplicates[0].name,'x');assert.deepEqual(r.unused.map(u=>u.name).sort(),['x','y']);
});
test('lúc tải: lần theo lời gọi, IIFE, callback; hàm chỉ gán thì để sau',()=>{
  const r=run('function f(){A}\nconst o={m(){C}},run=cb=>cb();\nf();o.m();[1].map(x=>B);(()=>D)();run(()=>E);addEventListener("x",()=>L)',
    'const A=1,B=1,C=1,D=1,E=1,L=1;');
  assert.deepEqual(r.forward.filter(f=>f.beforeDefined).map(f=>f.name).sort(),['A','B','C','D','E']);
  assert.deepEqual(r.graph.full['0.js']['1.js'].sort(),['A','B','C','D','E','L']);
});
test('tệp gọi sau khi tên đã khai thì không phải dùng sớm',()=>{
  const r=run('function f(){return A}','const A=1;','f()');
  assert.equal(r.forward.length,1);assert.equal(r.forward[0].beforeDefined,false);
  assert.deepEqual(r.scc.load,[]);
});
test('thành phần liên thông mạnh đầy đủ và lúc tải',()=>{
  const r=run('function a(){b()}','function b(){a()}');
  assert.deepEqual(r.scc.full,[['0.js','1.js']]);assert.deepEqual(r.scc.load,[]);
});
test('khối //@dung: tên ngoài khối và khối phụ thuộc',()=>{
  const r=run('const out=1;\n//@dung p\nconst P=1;\n//@het','//@dung q\nfunction q(){return P+out+document}\n//@het\nfunction baker(){}\nbaker("k","q",q)');
  assert.deepEqual(r.blocks.outside.map(o=>o.name),['out']);
  assert.deepEqual(r.blocks.list.find(b=>b.block==='q').dependsOnBlocks,['p']);
  assert.deepEqual(r.blocks.bakers[0].missing,['p']);
  assert.deepEqual(r.blocks.workerUnsafe.map(o=>o.name),['document']);
});

test('vòng import làm const chạy trễ: báo nguy cơ TDZ của ESM',()=>{
  const r=run('const A=1;function later(){B}','const B=A;function g(){}');
  assert.deepEqual(r.esmHazards.map(z=>z.name),['A']);
});
