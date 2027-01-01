import {upgrade} from './save.ts';
import {lerp} from './num.bake.ts';
export {clamp,lerp,rnd} from './num.bake.ts';
export const $=<T extends Element=HTMLElement>(s:string)=>document.querySelector(s) as T;
type Nest=number|Nest[];
export const mixN=<T extends Nest>(a:T,b:T,k:number):T=>(Array.isArray(a)?a.map((x,i)=>mixN(x,(b as Nest[])[i]!,k)):lerp(a as number,b as number,k)) as T; // trộn hai mảng lồng nhau cùng hình dạng
export const REDUCED=matchMedia('(prefers-reduced-motion:reduce)').matches;

/* ───────── Lưu trữ ───────── */
// Mọi thứ nằm trong một khối có số phiên bản (core/save.ts), riêng ảnh dán lên bao để ô rời vì nặng
const raw={
  get(k:string){try{const v=localStorage.getItem('punchbag.'+k);return v==null?undefined:JSON.parse(v)}catch{return undefined}},
  set(k:string,v:unknown){try{localStorage.setItem('punchbag.'+k,JSON.stringify(v));return true}catch{return false}},
  del(k:string){try{localStorage.removeItem('punchbag.'+k)}catch{}}
},APART=['photo'];
const load=()=>upgrade(raw.get('save'),raw.get);let save=load();
if((raw.get('save') as {v?:unknown}|undefined)?.v!==save.v&&Object.keys(save).length>1)raw.set('save',save); // vừa chuyển từ bản cũ
export const store={
  get<T>(k:string,d:T):T{return(APART.includes(k)?raw.get(k):save[k])??d},
  set(k:string,v:unknown){if(APART.includes(k))return raw.set(k,v);if(raw.get('save'))save=load();save={...save,[k]:v};return raw.set('save',save)}, // đọc lại trước khi ghi: thẻ khác có thể vừa lưu thứ khác
  del(k:string){if(APART.includes(k))raw.del(k)}
};

