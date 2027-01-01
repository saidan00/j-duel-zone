import {upgrade} from './save.ts';
import type {SaveData} from './save.ts';
import {lerp} from './num.bake.ts';
export {clamp,lerp,rnd} from './num.bake.ts';
export const $=<T extends Element=HTMLElement>(s:string)=>document.querySelector(s) as T;
export const el=(tag:string,cls:string,...kids:(Node|string)[]):HTMLElement=>{const e=document.createElement(tag);e.className=cls;e.append(...kids);return e};
type Nest=number|Nest[];
export const mixN=<T extends Nest>(a:T,b:T,k:number):T=>(Array.isArray(a)?a.map((x,i)=>mixN(x,(b as Nest[])[i]!,k)):lerp(a as number,b as number,k)) as T; // blend two nested arrays of the same shape
export const REDUCED=matchMedia('(prefers-reduced-motion:reduce)').matches;

/* ───────── Storage ───────── */
// Everything lives in one versioned block (core/save.ts). Apart from it: the photo stuck on the bag because it is heavy, and what the cloud save needs (cloud/cloud.ts): the session, saves waiting for their player, the sign-in under way
const raw={
  get(k:string){try{const v=localStorage.getItem('punchbag.'+k);return v==null?undefined:JSON.parse(v)}catch{return undefined}},
  set(k:string,v:unknown){try{localStorage.setItem('punchbag.'+k,JSON.stringify(v));return true}catch{return false}},
  del(k:string){try{localStorage.removeItem('punchbag.'+k)}catch{}}
},APART=['photo','session','parked','signin'];
const load=()=>upgrade(raw.get('save'),raw.get);let save=load();
if((raw.get('save') as {v?:unknown}|undefined)?.v!==save.v&&Object.keys(save).length>1)raw.set('save',save); // just migrated from the old version
export const store={
  get<T>(k:string,d:T):T{return(APART.includes(k)?raw.get(k):save[k])??d},
  set(k:string,v:unknown){if(APART.includes(k))return raw.set(k,v);if(store.closed)return false;store.read();save={...save,[k]:v};const ok=raw.set('save',save);store.onset();return ok}, // re-read before writing: another tab may have just saved something else
  /** The whole save as it is now, whichever tab wrote it */
  read():SaveData{if(raw.get('save'))save=load();return save},
  write(d:SaveData){save=d;return raw.set('save',d)},
  closed:false, // the save now belongs to somebody else and the page is about to reload: nothing of this game may be written any more
  onset(){},    // ui/account.ts: something was saved
  del(k:string){if(APART.includes(k))raw.del(k)}
};

