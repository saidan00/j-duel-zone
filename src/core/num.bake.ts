// Small shared pure math. Pure code, also runs in the worker: imports only from *.bake.ts files (or core/math.ts)
export const clamp=(x:number,a:number,b:number)=>x<a?a:x>b?b:x, lerp=(a:number,b:number,t:number)=>a+(b-a)*t, rnd=(a:number,b:number)=>a+Math.random()*(b-a);
export const ease=(x:number,a=0,b=1)=>{x=clamp((x-a)/(b-a),0,1);return x*x*(3-2*x)};
