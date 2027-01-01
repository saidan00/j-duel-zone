// @ts-nocheck
export {clamp,lerp,rnd} from './num.bake.ts';
export const $=s=>document.querySelector(s);
export const REDUCED=matchMedia('(prefers-reduced-motion:reduce)').matches;

/* ───────── Lưu trữ ───────── */
export const store={
  get(k,d){try{const v=localStorage.getItem('punchbag.'+k);return v==null?d:JSON.parse(v)}catch{return d}},
  set(k,v){try{localStorage.setItem('punchbag.'+k,JSON.stringify(v));return true}catch{return false}},
  del(k){try{localStorage.removeItem('punchbag.'+k)}catch{}}
};

