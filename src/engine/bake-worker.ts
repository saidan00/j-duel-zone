/* Luồng phụ: nhận {kind,args}, dựng bằng đúng hàm đã khai rồi gửi trả. Plugin gói riêng tệp này thành một khối mã, nhúng vào trang dưới dạng chữ (virtual:bake) */
import {BAKES} from './bakes.ts';
const scope=self as unknown as {onmessage:(e:MessageEvent<{kind:keyof typeof BAKES,args:unknown[]}>)=>void,postMessage:(m:unknown,transfer:ArrayBufferLike[])=>void};
scope.onmessage=({data:{kind,args}})=>{
  let r:{v?:unknown,err?:string};
  try{r={v:(BAKES[kind] as (...a:unknown[])=>unknown)(...args)}}catch(e){r={err:String(e)}}
  const T=new Set<ArrayBufferLike>(),f=(x:unknown)=>{if(ArrayBuffer.isView(x))T.add(x.buffer);else if(x&&typeof x==='object')Object.values(x).forEach(f)};f(r.v);
  scope.postMessage(r,[...T]); // chuyển hẳn mảng sang, không chép
};
