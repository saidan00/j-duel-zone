// @ts-nocheck
export const $=s=>document.querySelector(s);
//@dung toan
export const clamp=(x,a,b)=>x<a?a:x>b?b:x, lerp=(a,b,t)=>a+(b-a)*t, rnd=(a,b)=>a+Math.random()*(b-a);
//@het
export const REDUCED=matchMedia('(prefers-reduced-motion:reduce)').matches;

/* ───────── Lưu trữ ───────── */
export const store={
  get(k,d){try{const v=localStorage.getItem('punchbag.'+k);return v==null?d:JSON.parse(v)}catch{return d}},
  set(k,v){try{localStorage.setItem('punchbag.'+k,JSON.stringify(v));return true}catch{return false}},
  del(k){try{localStorage.removeItem('punchbag.'+k)}catch{}}
};

