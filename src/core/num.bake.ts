// Toán nhỏ thuần dùng chung. Mã thuần, chạy được cả ở luồng phụ: chỉ nhập từ tệp *.bake.ts (hoặc core/math.ts)
// @ts-nocheck
export const clamp=(x,a,b)=>x<a?a:x>b?b:x, lerp=(a,b,t)=>a+(b-a)*t, rnd=(a,b)=>a+Math.random()*(b-a);
export const ease=(x,a=0,b=1)=>{x=clamp((x-a)/(b-a),0,1);return x*x*(3-2*x)};
