/* Worker: receives {kind,args}, bakes with the declared function and sends the result back. A plugin bundles this file into its own chunk, embedded in the page as text (virtual:bake) */
import {BAKES} from './bakes.ts';
const scope=self as unknown as {onmessage:(e:MessageEvent<{kind:keyof typeof BAKES,args:unknown[]}>)=>void,postMessage:(m:unknown,transfer:ArrayBufferLike[])=>void};
scope.onmessage=({data:{kind,args}})=>{
  let r:{v?:unknown,err?:string};
  try{r={v:(BAKES[kind] as (...a:unknown[])=>unknown)(...args)}}catch(e){r={err:String(e)}}
  const T=new Set<ArrayBufferLike>(),f=(x:unknown)=>{if(ArrayBuffer.isView(x))T.add(x.buffer);else if(x&&typeof x==='object')Object.values(x).forEach(f)};f(r.v);
  scope.postMessage(r,[...T]); // transfer the arrays, no copying
};
