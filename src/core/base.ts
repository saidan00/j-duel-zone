import {upgrade} from './save.ts';
import {lerp} from './num.bake.ts';
export {clamp,lerp,rnd} from './num.bake.ts';
export const $=<T extends Element=HTMLElement>(s:string)=>document.querySelector(s) as T;
export const el=(tag:string,cls:string,...kids:(Node|string)[]):HTMLElement=>{const e=document.createElement(tag);e.className=cls;e.append(...kids);return e};
type Nest=number|Nest[];
export const mixN=<T extends Nest>(a:T,b:T,k:number):T=>(Array.isArray(a)?a.map((x,i)=>mixN(x,(b as Nest[])[i]!,k)):lerp(a as number,b as number,k)) as T; // blend two nested arrays of the same shape
export const REDUCED=matchMedia('(prefers-reduced-motion:reduce)').matches;

/* ───────── Storage ───────── */
// Everything lives in one versioned block (core/save.ts); only the photo stuck on the bag has its own slot because it is heavy
const raw={
  get(k:string){try{const v=localStorage.getItem('punchbag.'+k);return v==null?undefined:JSON.parse(v)}catch{return undefined}},
  set(k:string,v:unknown){try{localStorage.setItem('punchbag.'+k,JSON.stringify(v));return true}catch{return false}},
  del(k:string){try{localStorage.removeItem('punchbag.'+k)}catch{}}
},APART=['photo'];
const load=()=>upgrade(raw.get('save'),raw.get);let save=load();
if((raw.get('save') as {v?:unknown}|undefined)?.v!==save.v&&Object.keys(save).length>1)raw.set('save',save); // just migrated from the old version
export const store={
  get<T>(k:string,d:T):T{return(APART.includes(k)?raw.get(k):save[k])??d},
  set(k:string,v:unknown){if(APART.includes(k))return raw.set(k,v);if(raw.get('save'))save=load();save={...save,[k]:v};return raw.set('save',save)}, // re-read before writing: another tab may have just saved something else
  del(k:string){if(APART.includes(k))raw.del(k)}
};

