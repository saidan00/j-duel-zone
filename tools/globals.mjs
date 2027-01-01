// Phân tích tên toàn cục của src/js (một script ghép) trước khi tách thành ES module. Chỉ đọc.
// Chạy: node tools/globals.mjs [--json]
import {parse,getLineInfo} from 'acorn';
import {readFileSync,readdirSync,existsSync} from 'node:fs';
import {fileURLToPath,pathToFileURL} from 'node:url';

// Tên có sẵn của trình duyệt và JS (Node thiếu phần DOM nên khai thêm)
const BROWSER=`window self document navigator location localStorage sessionStorage indexedDB matchMedia innerWidth innerHeight devicePixelRatio screen
addEventListener removeEventListener requestAnimationFrame cancelAnimationFrame requestIdleCallback setTimeout clearTimeout setInterval clearInterval queueMicrotask
performance console alert Image Audio AudioContext webkitAudioContext OfflineAudioContext webkitOfflineAudioContext AudioBuffer Worker Blob File FileReader URL
createImageBitmap ImageData ImageBitmap OffscreenCanvas HTMLCanvasElement HTMLElement HTMLInputElement Element Node Event CustomEvent KeyboardEvent PointerEvent
MouseEvent MessageChannel ResizeObserver MutationObserver IntersectionObserver WebGLRenderingContext WebGL2RenderingContext Path2D DOMMatrix fetch Response Request
atob btoa getComputedStyle structuredClone TextDecoder TextEncoder DecompressionStream CompressionStream AbortController crypto history onmessage postMessage
importScripts scrollTo scrollX scrollY visualViewport caches CSS FontFace Option DataTransfer ClipboardItem PointerEvent WakeLock speechSynthesis`.split(/\s+/);
const BUILTIN=new Set([...Object.getOwnPropertyNames(globalThis),...BROWSER,'arguments','undefined']);
const NOT_IN_WORKER=new Set(('window document localStorage sessionStorage matchMedia innerWidth innerHeight devicePixelRatio screen addEventListener requestAnimationFrame '
  +'Image Audio AudioContext OfflineAudioContext HTMLCanvasElement HTMLElement getComputedStyle alert').split(' '));
const NOW_METHODS=new Set('map forEach filter reduce reduceRight some every find findIndex findLast findLastIndex flatMap sort toSorted replace replaceAll from'.split(' '));
const MUTATORS=new Set('push unshift splice set add delete pop shift append reverse fill'.split(' '));

const isFn=n=>!!n&&/Function(Expression|Declaration)$/.test(n.type);

/* ── Phạm vi ── */
class Scope{constructor(parent){this.parent=parent;this.names=new Map}
  add(name,info){let b=this.names.get(name);if(!b){b={name,scope:this,decls:[],fns:new Set,objs:[],makers:[]};this.names.set(name,b)}b.decls.push(info);return b}
  get(name){for(let s=this;s;s=s.parent){const b=s.names.get(name);if(b)return b}return null}}

const patternIds=(p,out=[])=>{if(!p)return out;switch(p.type){
  case'Identifier':out.push(p);break;case'ObjectPattern':p.properties.forEach(q=>patternIds(q.type==='RestElement'?q.argument:q.value,out));break;
  case'ArrayPattern':p.elements.forEach(e=>patternIds(e,out));break;case'RestElement':patternIds(p.argument,out);break;case'AssignmentPattern':patternIds(p.left,out)}return out};

/** files: [{name, code}] theo đúng thứ tự ghép. extern: {tệp: nội dung} chỉ để ghi chú ai ngoài src/js dùng tên. */
export function analyze(files,{extern={},htmlIds=[]}={}){
  let code='';const starts=[];
  for(const f of files){starts.push(code.length);code+=f.code.replace(/\r\n/g,'\n')}
  const fileAt=pos=>{let lo=0,hi=starts.length-1;while(lo<hi){const m=lo+hi+1>>1;if(starts[m]<=pos)lo=m;else hi=m-1}return lo};
  const at=pos=>{const i=fileAt(pos);return{file:files[i].name,line:getLineInfo(code.slice(starts[i],pos),pos-starts[i]).line}};
  const where=pos=>{const p=at(pos);return p.file+':'+p.line};
  const ast=parse(code,{ecmaVersion:'latest',sourceType:'script'});

  const root=new Scope(null);
  const refs=[],calls=[],mutations=[],unresolvedCalls=[],winAccess=[],bindingOfDecl=new Map;

  /* khai báo trước (hoisting) */
  const declare=(scope,id,kind,extra={})=>{const b=scope.add(id.name,{pos:id.start,kind,...extra});bindingOfDecl.set(id,b);return b};
  const noteValue=(b,v)=>{if(!b||!v)return;
    if(isFn(v))b.fns.add(v);else if(v.type==='ObjectExpression'||v.type==='ClassExpression')b.objs.push(v);
    else if(v.type==='ConditionalExpression'){noteValue(b,v.consequent);noteValue(b,v.alternate)}
    else if(v.type==='LogicalExpression'){noteValue(b,v.left);noteValue(b,v.right)}
    else if(v.type==='AssignmentExpression')noteValue(b,v.right);
    else if(v.type==='CallExpression'&&v.callee.type==='Identifier')b.makers.push(v.callee)};
  function hoistVars(node,scope){ // mọi var trong thân hàm, không đi vào hàm con
    if(!node||typeof node.type!=='string'||isFn(node)||node.type==='StaticBlock')return;
    if(node.type==='VariableDeclaration'&&node.kind==='var')for(const d of node.declarations)for(const id of patternIds(d.id))declare(scope,id,'var');
    for(const k in node){const v=node[k];if(Array.isArray(v))v.forEach(c=>hoistVars(c,scope));else if(v&&typeof v.type==='string')hoistVars(v,scope)}}
  function hoistLexical(list,scope){
    for(const s of list){
      if(s.type==='VariableDeclaration'&&s.kind!=='var')for(const d of s.declarations)for(const id of patternIds(d.id))declare(scope,id,s.kind);
      else if(s.type==='FunctionDeclaration')declare(scope,s.id,'function').fns.add(s);
      else if(s.type==='ClassDeclaration')declare(scope,s.id,'class').objs.push(s)}}

  /* ── Duyệt ── fn: hàm đang bao (null là mã ngoài cùng) */
  const ref=(id,scope,fn,o={})=>{const b=scope.get(id.name);refs.push({name:id.name,b,pos:id.start,fn,read:true,write:false,...o});return b};
  function writeTo(p,scope,fn,compound){
    if(p.type==='Identifier')ref(p,scope,fn,{write:true,read:compound});
    else if(p.type==='ObjectPattern')for(const q of p.properties){if(q.type==='RestElement')writeTo(q.argument,scope,fn,false);else{if(q.computed)walk(q.key,scope,fn);writeTo(q.value,scope,fn,false)}}
    else if(p.type==='ArrayPattern')p.elements.forEach(e=>e&&writeTo(e,scope,fn,false));
    else if(p.type==='RestElement')writeTo(p.argument,scope,fn,false);
    else if(p.type==='AssignmentPattern'){writeTo(p.left,scope,fn,false);walk(p.right,scope,fn)}
    else{walk(p,scope,fn);noteMutation(p,scope,fn)}}
  const noteMutation=(target,scope,fn)=>{let o=target;while(o.type==='MemberExpression')o=o.object;
    if(o.type==='Identifier'){const b=scope.get(o.name);if(b&&b.scope===root)mutations.push({b,pos:target.start,fn})}};
  function declPattern(p,scope,fn){ // chỉ duyệt mặc định và khoá tính toán trong mẫu khai báo
    if(!p)return;if(p.type==='ObjectPattern')for(const q of p.properties){if(q.type==='RestElement')continue;if(q.computed)walk(q.key,scope,fn);declPattern(q.value,scope,fn)}
    else if(p.type==='ArrayPattern')p.elements.forEach(e=>declPattern(e,scope,fn));
    else if(p.type==='AssignmentPattern'){declPattern(p.left,scope,fn);walk(p.right,scope,fn)}}
  function func(node,scope){
    let s=scope;
    if(node.type==='FunctionExpression'&&node.id){s=new Scope(s);declare(s,node.id,'fname').fns.add(node)}
    const ps=new Scope(s);node.fnScope=ps;
    for(const p of node.params)for(const id of patternIds(p))declare(ps,id,'param');
    for(const p of node.params)declPattern(p,ps,node);
    if(node.body.type==='BlockStatement'){const body=new Scope(ps);hoistVars(node.body,body);hoistLexical(node.body.body,body);node.body.body.forEach(x=>walk(x,body,node))}
    else walk(node.body,ps,node)}
  function walk(n,scope,fn){
    if(!n)return;
    switch(n.type){
      case'Identifier':ref(n,scope,fn);return;
      case'FunctionDeclaration':case'FunctionExpression':case'ArrowFunctionExpression':func(n,scope);return;
      case'VariableDeclaration':for(const d of n.declarations){declPattern(d.id,scope,fn);
        if(d.id.type==='Identifier')noteValue(bindingOfDecl.get(d.id),d.init);walk(d.init,scope,fn)}return;
      case'AssignmentExpression':
        writeTo(n.left,scope,fn,n.operator!=='=');
        if(n.left.type==='Identifier')noteValue(scope.get(n.left.name),n.right);
        walk(n.right,scope,fn);return;
      case'UpdateExpression':writeTo(n.argument,scope,fn,true);return;
      case'UnaryExpression':
        if(n.operator==='typeof'&&n.argument.type==='Identifier'){ref(n.argument,scope,fn,{typeof:true});return}
        if(n.operator==='delete')noteMutation(n.argument,scope,fn);
        walk(n.argument,scope,fn);return;
      case'MemberExpression':
        if(n.object.type==='Identifier'&&/^(window|self|globalThis)$/.test(n.object.name)&&!scope.get(n.object.name))
          winAccess.push({name:n.computed?(n.property.type==='Literal'?String(n.property.value):'[tính toán]'):n.property.name,pos:n.start});
        walk(n.object,scope,fn);if(n.computed)walk(n.property,scope,fn);
        else if(n.property.type!=='PrivateIdentifier')calls.push({kind:'get',obj:n.object,prop:n.property.name,scope,fn});return;
      case'CallExpression':case'NewExpression':{
        calls.push({kind:'call',node:n,scope,fn});
        const c=n.callee;if(c.type==='MemberExpression'&&!c.computed&&MUTATORS.has(c.property.name))noteMutation(c.object,scope,fn);
        if(c.type==='MemberExpression'&&c.object.type==='Identifier'&&c.object.name==='Object'&&c.property.name==='assign'&&n.arguments[0])noteMutation(n.arguments[0],scope,fn);
        walk(c,scope,fn);n.arguments.forEach(a=>walk(a,scope,fn));return}
      case'TaggedTemplateExpression':calls.push({kind:'call',node:{callee:n.tag,arguments:[],start:n.start},scope,fn});break;
      case'Property':if(n.computed)walk(n.key,scope,fn);
        walk(n.value,scope,fn);return; // dạng tắt {a}: value chính là tên được đọc
      case'MethodDefinition':if(n.computed)walk(n.key,scope,fn);walk(n.value,scope,fn);return;
      case'PropertyDefinition':if(n.computed)walk(n.key,scope,fn);walk(n.value,scope,fn);return;
      case'ClassDeclaration':case'ClassExpression':{let s=scope;if(n.id){s=new Scope(scope);declare(s,n.id,'cname').objs.push(n)}
        walk(n.superClass,s,fn);n.body.body.forEach(m=>walk(m,s,fn));return}
      case'BlockStatement':case'StaticBlock':{const s=new Scope(scope);if(n.type==='StaticBlock')n.body.forEach(x=>hoistVars(x,s));
        hoistLexical(n.body,s);n.body.forEach(x=>walk(x,s,fn));return}
      case'SwitchStatement':{walk(n.discriminant,scope,fn);const s=new Scope(scope);hoistLexical(n.cases.flatMap(c=>c.consequent),s);
        for(const c of n.cases){walk(c.test,s,fn);c.consequent.forEach(x=>walk(x,s,fn))}return}
      case'ForStatement':case'ForInStatement':case'ForOfStatement':{const s=new Scope(scope),d=n.init||n.left;
        if(d&&d.type==='VariableDeclaration'&&d.kind!=='var')hoistLexical([d],s);
        if(n.type==='ForStatement'){walk(n.init,s,fn);walk(n.test,s,fn);walk(n.update,s,fn)}
        else{if(n.left.type==='VariableDeclaration')walk(n.left,s,fn);else writeTo(n.left,s,fn,false);walk(n.right,s,fn)}
        walk(n.body,s,fn);return}
      case'CatchClause':{const s=new Scope(scope);for(const id of patternIds(n.param))declare(s,id,'catch');declPattern(n.param,s,fn);walk(n.body,s,fn);return}
      case'LabeledStatement':walk(n.body,scope,fn);return;
      case'BreakStatement':case'ContinueStatement':case'MetaProperty':return;
    }
    for(const k in n){const v=n[k];if(Array.isArray(v))v.forEach(c=>c&&typeof c.type==='string'&&walk(c,scope,fn));else if(v&&typeof v.type==='string')walk(v,scope,fn)}
  }
  hoistVars(ast,root);hoistLexical(ast.body,root);ast.body.forEach(s=>walk(s,root,null));

  /* ── Lúc tải: hàm nào chạy khi script được đọc lần đầu ── */
  const byUnit=(list)=>{const m=new Map;for(const x of list){const k=x.fn||fileAt(x.pos??x.node?.start??x.obj.start);(m.get(k)||m.set(k,[]).get(k)).push(x)}return m};
  const refsBy=byUnit(refs),callsBy=byUnit(calls),mutBy=byUnit(mutations);
  const propsOf=(o,name)=>{const out=[];
    if(o.type==='ObjectExpression'){for(const p of o.properties)if(p.type==='Property'&&!p.computed&&(p.key.name??p.key.value)===name)out.push(p)}
    else for(const m of o.body.body)if(!m.computed&&m.key.name===name)out.push(m);return out};
  const fnsOfBinding=(b,seen=new Set)=>{if(!b||seen.has(b))return[];seen.add(b);const out=[...b.fns];
    for(const o of b.objs)if(/^Class/.test(o.type)){const c=o.body.body.find(m=>m.kind==='constructor');if(c)out.push(c.value);
      for(const m of o.body.body)if(m.type==='PropertyDefinition'&&isFn(m.value)&&!m.static)out.push(m.value)}
    for(const callee of b.makers){const s=bindingScopeFor(callee);for(const m of fnsOfBinding(s,seen))out.push(...returnedFns(m))}
    return out};
  const calleeBinding=new Map(refs.map(r=>[r.pos,r.b]));
  function bindingScopeFor(id){return calleeBinding.get(id.start)}
  const returnedFns=f=>{const out=[];const take=e=>{if(!e)return;if(isFn(e))out.push(e);else if(e.type==='ConditionalExpression'){take(e.consequent);take(e.alternate)}else if(e.type==='SequenceExpression')take(e.expressions.at(-1))};
    if(f.body.type!=='BlockStatement')take(f.body);
    else(function go(n){if(!n||typeof n.type!=='string'||isFn(n))return;if(n.type==='ReturnStatement')take(n.argument);
      for(const k in n){const v=n[k];if(Array.isArray(v))v.forEach(go);else if(v)go(v)}})(f.body);return out};
  const objFns=(expr,prop,get)=>{if(expr.type!=='Identifier')return null;const b=calleeBinding.get(expr.start);if(!b||!b.objs.length)return null;
    const out=[];for(const o of b.objs)for(const p of propsOf(o,prop)){if(get?p.kind==='get':isFn(p.value))out.push(p.value)}return out};
  const valueFns=e=>isFn(e)?[e]:e&&e.type==='Identifier'?fnsOfBinding(calleeBinding.get(e.start)):[];
  // tham số nào được hàm gọi ngay trong thân
  const paramCalls=f=>f.paramCalls||=(()=>{const set=new Set,idx=b=>f.params.findIndex(p=>patternIds(p).some(id=>bindingOfDecl.get(id)===b));
    for(const c of callsBy.get(f)||[]){if(c.kind!=='call')continue;const k=c.node.callee;
      if(k.type==='Identifier'){const i=idx(calleeBinding.get(k.start));if(i>=0)set.add(i)}
      else if(k.type==='MemberExpression'&&NOW_METHODS.has(k.property.name))for(const a of c.node.arguments)if(a.type==='Identifier'){const i=idx(calleeBinding.get(a.start));if(i>=0)set.add(i)}}
    return set})();
  const callees=c=>{
    if(c.kind==='get')return objFns(c.obj,c.prop,true)||[];
    const{callee,arguments:args}=c.node,out=[];let now=false;
    if(isFn(callee))out.push(callee);
    else if(callee.type==='Identifier'){out.push(...valueFns(callee));if(callee.name==='Promise')now=true}
    else if(callee.type==='MemberExpression'){
      const p=callee.computed?null:callee.property.name;
      if(p==='call'||p==='apply')out.push(...valueFns(callee.object));
      const own=p&&objFns(callee.object,p,false);
      if(own)out.push(...own);
      else{if(isFn(callee.object))out.push(callee.object);if(NOW_METHODS.has(p))now=true;
        else if(!isHost(callee.object)&&!(p in Array.prototype)&&!(p in String.prototype)&&p!=='call'&&p!=='apply')c.unknown=p||'[tính toán]'}}
    else if(callee.type==='ConditionalExpression')out.push(...valueFns(callee.consequent),...valueFns(callee.alternate));
    else if(callee.type==='LogicalExpression')out.push(...valueFns(callee.left),...valueFns(callee.right));
    if(now)for(const a of args)out.push(...valueFns(a));
    for(const f of [...out])for(const i of paramCalls(f))if(args[i])out.push(...valueFns(args[i]));
    return out};
  const isHost=o=>{while(o.type==='MemberExpression')o=o.object;return o.type==='Identifier'&&!calleeBinding.get(o.start)&&BUILTIN.has(o.name)};

  const loadRefs=new Map,loadMut=new Map,loadUnknown=new Map,loadFns=new Set;
  files.forEach((f,T)=>{const seen=new Set([T]),queue=[T];
    while(queue.length){const u=queue.pop();
      for(const r of refsBy.get(u)||[]){(loadRefs.get(r)||loadRefs.set(r,new Set).get(r)).add(T)}
      for(const m of mutBy.get(u)||[]){(loadMut.get(m)||loadMut.set(m,new Set).get(m)).add(T)}
      for(const c of callsBy.get(u)||[]){for(const g of callees(c))if(!seen.has(g)){seen.add(g);loadFns.add(g);queue.push(g)}
        if(c.unknown)loadUnknown.set(c,c.unknown)}}});

  /* ── Báo cáo ── */
  const idxOfBinding=b=>fileAt(b.decls[0].pos);
  const top=[...root.names.values()];
  const usesBy=new Map(top.map(b=>[b,[]]));for(const r of refs)if(r.b&&r.b.scope===root)usesBy.get(r.b).push(r);
  const uniq=l=>[...new Set(l)];
  const names=top.map(b=>{const u=usesBy.get(b),d=b.decls[0];return{name:b.name,file:at(d.pos).file,line:at(d.pos).line,kind:d.kind,
    readBy:uniq(u.filter(r=>r.read).map(r=>at(r.pos).file)),writtenBy:uniq(u.filter(r=>r.write).map(r=>at(r.pos).file))}});
  const crossWrites=top.map(b=>{const home=idxOfBinding(b),w=usesBy.get(b).filter(r=>r.write&&fileAt(r.pos)!==home);
    return w.length&&{name:b.name,file:files[home].name,kind:b.decls[0].kind,writes:w.map(r=>where(r.pos)),
      ownWrites:usesBy.get(b).filter(r=>r.write&&fileAt(r.pos)===home).map(r=>where(r.pos)),readers:uniq(usesBy.get(b).filter(r=>r.read).map(r=>at(r.pos).file))}}).filter(Boolean);

  const full=new Map,load=new Map,forward=[];
  const edge=(g,a,b,name)=>{if(a===b)return;const m=g.get(a)||g.set(a,new Map).get(a);(m.get(b)||m.set(b,new Set).get(b)).add(name)};
  for(const r of refs){if(!r.b||r.b.scope!==root)continue;const F=fileAt(r.pos),G=idxOfBinding(r.b);edge(full,F,G,r.name);
    const roots=loadRefs.get(r);if(!roots)continue;edge(load,F,G,r.name);
    const early=[...roots].filter(T=>G>T);
    if(early.length||G>F)forward.push({name:r.name,kind:r.b.decls[0].kind,defined:files[G].name,use:where(r.pos),typeof:!!r.typeof,
      runBy:[...roots].map(T=>files[T].name),beforeDefined:early.length>0})}
  const graph=g=>Object.fromEntries([...g].sort((a,b)=>a[0]-b[0]).map(([a,m])=>[files[a].name,Object.fromEntries([...m].sort((x,y)=>x[0]-y[0]).map(([b,s])=>[files[b].name,[...s]]))]));
  const scc=g=>{let n=0;const ix=[],low=[],st=[],on=[],out=[];
    const go=v=>{ix[v]=low[v]=n++;st.push(v);on[v]=true;for(const w of(g.get(v)||new Map).keys()){if(ix[w]===undefined){go(w);low[v]=Math.min(low[v],low[w])}else if(on[w])low[v]=Math.min(low[v],ix[w])}
      if(low[v]===ix[v]){const c=[];let w;do{w=st.pop();on[w]=false;c.push(w)}while(w!==v);if(c.length>1)out.push(c.sort((a,b)=>a-b).map(i=>files[i].name))}};
    files.forEach((_,i)=>ix[i]===undefined&&go(i));return out};

  const duplicates=top.filter(b=>b.decls.length>1).map(b=>({name:b.name,at:b.decls.map(d=>where(d.pos))}));
  const undeclared={};for(const r of refs)if(!r.b&&!BUILTIN.has(r.name))(undeclared[r.name]||=[]).push(where(r.pos)+(r.write?' (ghi)':'')+(r.typeof?' (typeof)':''));
  const externUse=name=>Object.entries(extern).filter(([,s])=>new RegExp('(?<![\\w$.])'+name.replace(/\$/g,'\\$')+'(?![\\w$])').test(s)).map(([f])=>f);
  const unused=top.filter(b=>!usesBy.get(b).some(r=>r.read)).map(b=>({name:b.name,at:where(b.decls[0].pos),written:usesBy.get(b).some(r=>r.write),mentionedIn:externUse(b.name)}));
  const shadowsBuiltin=top.filter(b=>BUILTIN.has(b.name)).map(b=>({name:b.name,at:where(b.decls[0].pos)}));
  const windowAccess=winAccess.map(w=>({name:w.name,at:where(w.pos),isTopName:root.names.has(w.name)}));

  /* khối //@dung */
  const blocks=[...code.matchAll(/^\/\/@dung (.*)$/gm)].map(m=>{const a=m.index+m[0].length;return{block:m[1].trim(),a,z:code.indexOf('\n//@het',a),at:where(m.index)}});
  const blockAt=pos=>blocks.find(k=>pos>k.a&&pos<k.z);
  const outside=[],deps={},workerUnsafe=[];
  for(const r of refs){const k=blockAt(r.pos);if(!k)continue;const d=deps[k.block]||={files:new Set,blocks:new Set};
    if(!r.b){if(NOT_IN_WORKER.has(r.name)||!BUILTIN.has(r.name))workerUnsafe.push({block:k.block,name:r.name,use:where(r.pos)});continue}
    if(r.b.scope!==root)continue;const defs=uniq(r.b.decls.map(x=>blockAt(x.pos)?.block));
    if(!defs[0])outside.push({block:k.block,name:r.name,use:where(r.pos),defined:where(r.b.decls[0].pos)});
    else{if(defs[0]!==k.block)d.blocks.add(defs[0]);const f=at(r.b.decls[0].pos).file;if(f!==at(r.pos).file)d.files.add(f)}}
  const bakers=[];
  for(const c of calls){if(c.kind!=='call'||c.node.callee.name!=='baker')continue;const[k,n,f]=c.node.arguments;
    if(k?.type!=='Literal'||n?.type!=='Literal')continue;const list=String(n.value).split(' '),fb=f&&calleeBinding.get(f.start);
    const needed=new Set,todo=[...list];while(todo.length){const x=todo.pop();if(needed.has(x))continue;needed.add(x);todo.push(...deps[x]?.blocks||[])}
    const fnBlock=fb&&blockAt(fb.decls[0].pos)?.block;
    bakers.push({kind:k.value,at:where(c.node.start),blocks:list,fn:f?.name,fnBlock:fnBlock||null,
      unknown:list.filter(x=>!blocks.some(b=>b.block===x)),missing:[...needed].filter(x=>!list.includes(x))})}
  const blockInfo=uniq(blocks.map(b=>b.block)).map(n=>({block:n,at:blocks.filter(b=>b.block===n).map(b=>b.at),
    dependsOnBlocks:[...deps[n]?.blocks||[]],dependsOnFiles:[...deps[n]?.files||[]]}));

  // init: tệp có mã ngoài cùng khởi phát việc dùng -> tệp khai tên. Đây mới là thứ ràng buộc thứ tự chạy mô-đun
  const init=new Map;for(const[r,roots]of loadRefs)if(r.b&&r.b.scope===root)for(const T of roots)edge(init,T,idxOfBinding(r.b),r.name);
  // Giả lập thứ tự ESM: main import mọi tệp theo số, mỗi tệp import (theo số) các tệp nó đọc tên
  const evalAt=[],visited=new Set;let tickN=0;
  const visit=v=>{if(visited.has(v))return;visited.add(v);[...(full.get(v)||new Map).keys()].sort((a,b)=>a-b).forEach(visit);evalAt[v]=tickN++};
  files.forEach((_,i)=>visit(i));
  const esmHazards=[];for(const[T,m]of init)for(const[G,set]of m)if(evalAt[G]>evalAt[T])
    for(const n of set){const k=root.names.get(n).decls[0].kind;if(k!=='function')esmHazards.push({name:n,kind:k,defined:files[G].name,neededBy:files[T].name})}
  const fnProps=new Set;(function go(n){if(!n||typeof n.type!=='string')return;if((n.type==='Property'||n.type==='MethodDefinition')&&!n.computed&&isFn(n.value))fnProps.add(n.key.name??n.key.value);
    if(n.type==='AssignmentExpression'&&n.left.type==='MemberExpression'&&isFn(n.right))fnProps.add(n.left.property.name);
    for(const k in n){if(k==='fnScope')continue;const v=n[k];if(Array.isArray(v))v.forEach(go);else if(v&&typeof v.type==='string')go(v)}})(ast);
  const loadMut2=new Map;for(const[m,roots]of loadMut){const o=idxOfBinding(m.b),F=fileAt(m.pos),by=[...roots].filter(T=>T!==o&&(F!==o||T<files.length-1));
    if(F===o&&!by.length)continue;const key=m.b.name+'@'+where(m.pos);loadMut2.set(key,{name:m.b.name,owner:files[o].name,at:where(m.pos),runBy:[...roots].map(T=>files[T].name)})}
  const order=files.map(f=>f.name);
  return{files:order,names,crossWrites,graph:{full:graph(full),load:graph(load),init:graph(init)},scc:{full:scc(full),load:scc(load),init:scc(init)},forward,esmHazards,
    esmEvalOrder:[...files.keys()].sort((a,b)=>evalAt[a]-evalAt[b]).map(i=>files[i].name),
    duplicates,undeclared,unused,shadowsBuiltin,windowAccess,
    htmlIdGlobals:Object.keys(undeclared).filter(n=>htmlIds.includes(n)),
    loadMutations:[...loadMut2.values()],
    loadUnknownCalls:[...loadUnknown].filter(([,p])=>fnProps.has(p)).map(([c,p])=>({method:p,at:where(c.node.start)})),
    blocks:{list:blockInfo,outside,workerUnsafe,bakers}};
}

export function loadProject(rootDir=new URL('../',import.meta.url)){
  const dir=new URL('src/js/',rootDir),read=u=>readFileSync(u,'utf8');
  const files=readdirSync(dir).filter(f=>f.endsWith('.js')).sort().map(f=>({name:f,code:read(new URL(f,dir))}));
  const extern={};for(const p of['src/index.html','tests/hook.js','tests/scenes.mjs','tests/compare.mjs','tools/hands.mjs','tools/bake-forest.js']){const u=new URL(p,rootDir);if(existsSync(u))extern[p]=read(u)}
  const htmlIds=[...(extern['src/index.html']||'').matchAll(/\bid="([^"]+)"/g)].map(m=>m[1]);
  return analyze(files,{extern,htmlIds});
}

function text(r){
  const out=[],h=t=>out.push('\n## '+t),l=s=>out.push(s);
  h('1. Tên cấp cao nhất ('+r.names.length+')');for(const n of r.names)l(`${n.name} [${n.kind}] ${n.file}:${n.line} | đọc: ${n.readBy.join(' ')||'-'} | ghi: ${n.writtenBy.join(' ')||'-'}`);
  h('2. Bị ghi từ tệp khác ('+r.crossWrites.length+')');for(const w of r.crossWrites)l(`${w.name} (${w.file}) <- ${w.writes.join(', ')}`);
  for(const k of['full','load','init']){h('3. Đồ thị '+k);for(const[a,m]of Object.entries(r.graph[k]))l(a+' -> '+Object.entries(m).map(([b,s])=>b+'('+s.length+')').join(' '));
    h('3. Thành phần liên thông mạnh '+k);for(const c of r.scc[k])l('{'+c.join(' ')+'}')}
  h('3. Dùng lúc tải tên ở tệp sau ('+r.forward.length+')');for(const f of r.forward)l(`${f.beforeDefined?'TRƯỚC KHI KHAI':'theo chữ'}: ${f.name} [${f.kind}] ${f.use} -> ${f.defined}; chạy bởi ${f.runBy.join(' ')}`);
  h('3. Nguy cơ TDZ nếu chuyển thẳng sang ESM ('+r.esmHazards.length+')');for(const z of r.esmHazards)l(`${z.name} [${z.kind}] khai ở ${z.defined}, cần khi chạy ${z.neededBy}`);
  h('4. Khai hai lần');for(const d of r.duplicates)l(d.name+' '+d.at.join(', '));
  h('4. Không khai báo');for(const[n,a]of Object.entries(r.undeclared))l(n+' '+a.join(', '));
  h('4. Không ai đọc');for(const u of r.unused)l(`${u.name} ${u.at}${u.written?' (chỉ ghi)':''}${u.mentionedIn.length?' (có nhắc trong '+u.mentionedIn.join(' ')+')':''}`);
  h('4. Trùng tên có sẵn');for(const s of r.shadowsBuiltin)l(s.name+' '+s.at);
  h('Truy cập window./self.');for(const w of r.windowAccess)l(w.name+' '+w.at+(w.isTopName?' (TRÙNG TÊN TOÀN CỤC)':''));
  h('Lúc tải sửa đối tượng của tệp khác');for(const m of r.loadMutations)l(`${m.name} (${m.owner}) ${m.at}; chạy bởi ${m.runBy.join(' ')}`);
  h('Lúc tải gọi phương thức không lần theo được');for(const u of r.loadUnknownCalls)l(u.method+' '+u.at);
  h('5. Khối //@dung');for(const b of r.blocks.list)l(`${b.block}: khối ${b.dependsOnBlocks.join(' ')||'-'} | tệp ${b.dependsOnFiles.join(' ')||'-'}`);
  l('dùng tên ngoài khối: '+(r.blocks.outside.map(o=>o.block+':'+o.name+' '+o.use).join(', ')||'không'));
  l('không dùng được trong worker: '+(r.blocks.workerUnsafe.map(o=>o.block+':'+o.name+' '+o.use).join(', ')||'không'));
  for(const b of r.blocks.bakers)l(`baker ${b.kind} (${b.at}): ${b.blocks.join(' ')} | hàm ${b.fn} ở khối ${b.fnBlock}${b.missing.length?' | THIẾU '+b.missing:''}${b.unknown.length?' | KHÔNG CÓ '+b.unknown:''}`);
  return out.join('\n');
}

if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
  const r=loadProject();
  process.stdout.write(process.argv.includes('--json')?JSON.stringify(r,null,1)+'\n':text(r)+'\n');
}
